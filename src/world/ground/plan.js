// Ground planning: turns OSM roads/areas into non-overlapping 2D layers (ExPolygons) + marking polygons.
// Pure data (no THREE / DOM) so it can be profiled in node.
import {
  opEx, C, SC, toPath, fromPath, orient, areaPaths, union, diff, inter, offset, bufferLine, toEx, rectPath,
  pathsBBox, vertexNormals, offsetLine, ribbonPoly, disc, dashes, segQuad, orientedRect, SegGrid, segDist, BoxGrid,
} from './geom2d.js';

const VEH = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link', 'busway', 'road']);
const MAJOR = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const SIDEWALKED = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
const DEFAULT_W = { motorway: 11, trunk: 14, primary: 14, secondary: 12, tertiary: 11, unclassified: 9, residential: 9, living_street: 6, service: 5, busway: 7, road: 8 };

const GRASS_K = new Set(['landuse=grass', 'leisure=park', 'leisure=garden', 'landuse=recreation_ground', 'landuse=forest', 'natural=wood', 'natural=grass',
  'landuse=flowerbed', 'landuse=allotments', 'landuse=village_green', 'natural=grassland', 'natural=scrub', 'landuse=meadow', 'leisure=dog_park']);
const PLAZA_K = new Set(['highway=pedestrian', 'leisure=common', 'man_made=courtyard', 'leisure=outdoor_seating', 'landuse=traffic_island', 'man_made=bridge']);

const isOneway = (r) => r.oneway === 'yes' || r.oneway === '-1' || r.oneway === 'reversible' || r.t === 'motorway' || r.t === 'motorway_link';
const P0 = (q) => orient(toPath(q), true);
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const median = (arr) => { const s = arr.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

function cleanPts(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) if (dist2(pts[i], out[out.length - 1]) > 0.05) out.push(pts[i]);
  return out;
}

// ---------------------------------------------------------------- per-road curb fixes (roads-markings agent)
// Measured on the BPDA 2023 ortho (straightened strips, .agent/roads-markings/strip-*.jpg) where the OSM-calibrated
// constant curb offset is wrong. side 'R'/'L' = right/left of the way's travel direction; prof = [[x, offset m], ...]
// piecewise linear in x (constant default outside). Ways are densified to <= 4 m so the curb follows the profile.
const CURB_FIX = [
  // Huntington Ave outbound, north curb in front of 309-315 Huntington: ortho curb 4.2 m (OSM-calibrated 4.9 m)
  { name: 'Huntington Avenue', near: [147.1, -137.8], side: 'R', prof: [[114, 4.9], [127, 4.2], [161, 4.2], [172, 4.9]] },
];
// constant curb offsets measured on the groundplan + 2023 ortho (raw OSM width calibration too narrow)
const WIDTH_FIX = [
  { name: 'Burke Street', near: [296.4, 242.7], left: 3.8, right: 3.2 },
  { name: 'Benton Street', near: [380.5, 269], left: 3.5, right: 3.5 },
];
// Engine 37 (Huntington Ave at Wentworth): flush asphalt driveway apron (curb cut) across the sidewalk in front of the
// apparatus bays, concrete sidewalk either side (fenway lead relay). Frame: front wall A_FE -> A_FW, n = toward the road.
const E37 = { o: [-563.7, 277.2], t: [-0.8755, 0.4832], n: [-0.4832, -0.8755] };
const e37 = (u0, u1, d0, d1) => [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => [E37.o[0] + E37.t[0] * u + E37.n[0] * d, E37.o[1] + E37.t[1] * u + E37.n[1] * d]);
// fenced asphalt lot north of WIT (fenway lead, research/buildings/wit-ira-allen/compare-north.png; ortho z-wit2):
// was base land; no stall paint visible on the ortho -> plain asphalt (road layer), no stalls
const LOT_POLYS = [[[-376, 364.4], [-339.2, 370], [-344.8, 385.2], [-355.2, 390], [-366.4, 383.6], [-378.4, 376.4]]];
// Ryder Hall surroundings (ryder data agent; research/buildings/site-ryder): BPDA groundplan polygons by id
// (research/streets/groundplan.json), all inside x -163..-68, z 372..436, north-west of the Ruggles busway wall line and
// of TERRAIN's scope line CUT (research/buildings/site-ryder/terrain.py).
// 'pathFill' / 'bedFill' / 'swFill' are drawn last and only where no other layer is: nothing else is re-noded.
//  RYD_LOT    Parking 1121 + the strip by the facade x -111.3..-102.25 (hatched staging area): ONE plain lot surface
//             (parking layer), no generated stalls (the site-ryder module paints the real stalls), replaces OSM 'Ryder Lot'
//  RYD_ENTR   Parking 1120 (entrance kerb cut, z 377.6..390.4) extended 2.6 m west to the Leon St carriageway (road layer)
//  RYD_APRON  concrete apron between the south facade and the lot (Sidewalk 8732 + two pads): raised concrete sidewalk;
//             ground.js draws its granite kerb along the lot edge (the site module draws no kerb there)
//  RYD_GREEN  lawn bank between Sidewalk 8853 (Leon / Ruggles St), the stair (Sidewalk 8602) and the lot (grass layer)
//  RYD_ISLAND kerbed lawn nose (-158,389)->(-153.6,405) = RYD_GREEN north of z 406.5, cut out of the sidewalk paving
//  RYD_WALK   walkway along the busway wall, stair foot -> Ryder SE corner -> east walk (Sidewalks 8855 + 8851): concrete
//             path layer (y 0.05, no kerb); x -104.95..-70.5, z 372.05..413.65, nowhere south-east of the busway line;
//             'pathFill': paves only the bare base ground left after every other layer (the OSM path bands and the plaza
//             tip keep their exact outlines, so nothing outside changes by re-noding)
//  RYD_FACADE_E strip along the south facade east of the lot (Sidewalks 8709 + 8712): asphalt, lot surface (parking layer)
//  RYD_BED_E / RYD_BED_W planting beds between the facade strip, the lot and the walkway: kerbed soil ('yard') at sidewalk
//             height; streetscape greenery plants the shrubs (RYD_BEDS)
//  RYD_STAIRTOP raised concrete sidewalk south-east of the stair top, between the stair-top connector / Ruggles St sidewalk
//             and SITE's retaining wall on CUT (TERRAIN's drape lifts it)
// The OSM service loop through the lot (first node on Leon St) stays in the road graph but is not drawn (RYD_SVC).
const RYD_LOT = [[-102.8, 384.55], [-102.25, 380], [-102.25, 378.64], [-111.3, 377.64], [-111.3, 381.3], [-111.7, 383.45], [-123.8, 381.9],
  [-123.95, 383.2], [-124.1, 383.5], [-124.3, 383.8], [-124.55, 384], [-125.15, 384.25], [-130.15, 383.65], [-130.75, 383.25], [-131.15, 382.65],
  [-131.2, 382.3], [-130.65, 378.45], [-130.7, 378.25], [-131.05, 378], [-137.6, 377.1], [-148.3, 375.75], [-148.85, 379.6], [-148.95, 379.95],
  [-149.15, 380.3], [-149.65, 380.8], [-150.35, 381.05], [-156.05, 380.4], [-156.65, 380.3], [-157.05, 380.15], [-156.85, 389.25], [-156.2, 389.8],
  [-155.8, 390.85], [-155.8, 391.25], [-156.6, 397.85], [-156.65, 398.7], [-156.5, 400.3], [-156.1, 401.9], [-155.45, 403.4], [-154.4, 404.55],
  [-153.15, 405.5], [-152.45, 405.9], [-151.75, 406.2], [-151, 406.45], [-149.35, 406.8], [-147.7, 407.05], [-136.65, 408.4], [-136.35, 408.5],
  [-136.05, 408.7], [-135.8, 408.95], [-135.45, 409.55], [-135.35, 409.9], [-135.65, 412.35], [-135.6, 412.5], [-135.25, 412.75], [-124.65, 415.4],
  [-121.7, 415.8], [-115, 408.45], [-114.2, 407.95], [-113.75, 407.8], [-112.75, 407.65], [-112.3, 407.65], [-111.8, 407.75], [-111.35, 407.9],
  [-107.4, 409.7], [-105.15, 407.3], [-97.2, 396.95], [-95.85, 386.9], [-102.9, 386.15]];
const RYD_ENTR = [[-161.6, 377.6], [-162.9, 390.4], [-160.2, 390.15], [-159.9, 389.8], [-159.2, 389.3], [-158.35, 389.05], [-157.5, 389],
  [-157.05, 389.1], [-156.85, 389.25], [-157.05, 380.15], [-157.7, 379.85], [-158.4, 379.15], [-158.65, 378.75], [-159, 377.85]];
// apron: facade line (0.3 m under the OSM facade) -> lot north edge (RYD_LOT[4..28]) -> Leon sidewalk edge (Sidewalk 8849);
// = Sidewalk 8732 plus the two unlabelled concrete pads between it and the lot (x -157..-148 and x -131..-124, BPDA ortho)
const RYD_APRON = [[-157.3, 372.54], [-111.3, 377.64], ...RYD_LOT.slice(4, 29), [-157.3, 376], [-157.3, 374.45]];
// island: west side = Sidewalk 8853 inner edge, east side = the lot edge (RYD_LOT[29..42]), cut at z 406.5
const RYD_ISLAND = [[-157.2, 389.45], [-157.8, 390], [-158.05, 390.35], [-158.25, 390.75], [-158.35, 391.15], [-158.9, 395.2], [-158.9, 397.15],
  [-159, 399.1], [-159.2, 401], [-159.45, 402.9], [-160.33, 406.5], [-150.76, 406.5], ...RYD_LOT.slice(29, 42).reverse()];
// green: the island's west side, the rest of the Sidewalk 8853 inner edge to the stair top, the stair NW edge, the lot edge back
const RYD_GREEN = [...RYD_ISLAND.slice(0, 10), [-161, 409.25], [-161.1, 409.85], [-161.15, 411], [-161.05, 411.6], [-160.7, 412.7],
  [-160.15, 413.75], [-159.75, 414.2], [-159.1, 414.75], [-158.4, 415.2], [-139, 425.05], [-131.35, 429.05], [-123.8, 433.45], [-121.3, 434.8],
  [-115.95, 427.45], [-104.95, 411.95], ...RYD_LOT.slice(29, 64).reverse()];
// lawns drawn here that OSM does not tag as park / grass (streetscape's onPark misses them): trees and props inside stand at
// grade (y 0), not at sidewalk height, and get no sidewalk pit. Read by streetscape greenery + lamps-furniture.
export const LAWN_Y0 = [RYD_GREEN];
// walkway: Sidewalk 8855 + Sidewalk 8851 + the 0.75 m slit between them at the z 372.05 tile seam. The 8855 SE edge
// (-70.5,372.1)->(-80.7,385.1)->(-89.95,397.1)->(-102.6,413.65) is the NW face of the site-ryder busway wall (the wall's shadow
// on the 2023 ortho runs along it), its SW edge the stair foot (Sidewalk 8602). Concrete: sunlit parts as bright as the
// busway platform / apron on the 2023 ortho.
const RYD_WALK = [[-78.9, 372.05], [-82.75, 372.05], [-83.7, 379.1], [-83.95, 380.8], [-84, 380.8], [-84.25, 382.7], [-84.6, 385.25],
  [-86.9, 388.15], [-87.05, 388.15], [-95.85, 386.9], [-96.1, 388.6], [-88.05, 389.4], [-87.95, 389.4], [-104.95, 411.95], [-102.6, 413.65],
  [-89.95, 397.1], [-80.7, 385.1], [-70.5, 372.1]];   // 223.1 m²
// facade strip: Sidewalks 8709 + 8712 with the north edge (groundplan footprint) moved 0.3 m under the OSM facade like RYD_LOT;
// darker than the lot on the 2023 ortho -> asphalt
const RYD_FACADE_E = [[-84, 380.67], [-102.25, 378.64], [-102.25, 380], [-102.8, 384.55], [-101.45, 384.6], [-101.3, 383.05], [-101.25, 382.9],
  [-101.15, 381.8], [-90.2, 382.65], [-84.25, 382.7], [-84, 380.8]];   // 52.9 m²
// planting beds: the two patches the ground plan left bare (facade strip / lot / walkway spur / OSM path bands). 2023 ortho:
// soil / mulch texture with leafless shrubs, neither the flat tone of lawn nor paving; the walkway photo (Commons, June 2026)
// shows the west one as a shrub bed behind a low kerb and fence; Esri: shrubs + soil in both
const RYD_BED_E = [[-84.25, 382.7], [-90.2, 382.65], [-101.15, 381.8], [-101.25, 382.9], [-101.3, 383.05], [-101.45, 384.6], [-102.8, 384.55],
  [-102.9, 386.15], [-97.91, 386.68], [-95.67, 386.18], [-95.32, 386.15], [-86.73, 386.7], [-84.33, 383.26]];   // 68.0 m²
const RYD_BED_W = [[-88.6, 389.34], [-95.36, 388.67], [-96.11, 388.84], [-97.2, 396.95], [-105.15, 407.3], [-107.4, 409.7], [-104.95, 411.95],
  [-100.64, 406.23]];   // 93.5 m²
export const RYD_BEDS = [RYD_BED_E, RYD_BED_W];
// stair top, south-east side: from the stair footprint (terrain.json stair.poly, the busway wall + pier) SSW between the
// stair-top connector / Ruggles St north sidewalk and CUT, 3 cm inside both (SITE's retaining wall stands on CUT, its face
// 0.05 m inside; so the drape has no vertex on a crease). Concrete slabs at landing level (stair photo, right of the pier).
// Ring reaches 0.3 m into the neighbouring sidewalks; swFill keeps only the bare part (about 49 m²).
const RYD_STAIRTOP = [[-111.6, 425.82], [-116.24, 432.54], [-115.57, 432.98], [-111.65, 435.92], [-110.53, 430.99], [-103.8, 416.2],
  [-106.96, 420.58], [-107.64, 420.09]];
const RYD_SVC = (rd) => rd.t === 'service' && dist2(rd.pts[0], [-163.7, 382.4]) < 1 && rd.pts.some((p) => dist2(p, [-121.6, 407.3]) < 1);
// Centennial Common lawn north of Ryder (OSM landuse=grass, first node (-109.9,321.5)): south edge on groundplan lawn bed
// Sidewalk 3543 (z ~330.3) instead of the OSM z 328.2, so the asphalt walk sits on the groundplan band z 330.3..333.6
// (same edit as b/core/_site/data.js cc.lawns[3]). Replaces the OSM vertices strictly between `from` and `to`.
const AREA_FIX = [{ k: 'landuse=grass', first: [-109.9, 321.5], from: [-110.4, 326.9], to: [-79.4, 324.2],
  run: [[-110.2, 327.55], [-109.95, 328.15], [-109.45, 328.6], [-108.9, 329.05], [-108.35, 329.4], [-107.75, 329.7], [-107.1, 329.95],
    [-106.4, 330.1], [-105.75, 330.2], [-103.7, 330.25], [-101.7, 330.3], [-99.65, 330.25], [-97.6, 330.15], [-95.6, 329.95], [-93.55, 329.7],
    [-91.55, 329.4], [-89.95, 329.05], [-88.4, 328.6], [-86.8, 328.1], [-85.3, 327.55], [-83.75, 326.9], [-82.25, 326.25], [-80.75, 325.5]] }];
const DRIVE_CUTS = [e37(0.15, 14.35, -0.3, 9), ...LOT_POLYS, RYD_ENTR];
const CONC_POLYS = [e37(-14, 30, -0.5, 9)];
// Front yards: the public sidewalk stops at the yard fence; behind it a soil / planting surface (plan.yard).
// 'along': fence = first facade hit outward from the curb minus `yard` (same rule as streetscape/fences-railings
// runs.js ststephen-n / -s, so paving and fence agree); gaps = stoop walks (paved, gapW wide).
const YARDS = []; // St Stephen N/S yards (yard 1.9 / 1.7 m) dropped by the r2 scope triage; the mechanism stays
// Fenway Center SE narthex front (north lead; ortho strip-fc): planted bed + iron fence 2.0 m in front of the OSM
// narthex wall (134.1,-239)-(127.4,-231.6), joined to the NE fence start (132.92,-240.08) (fenway-center spec r2)
const YARD_POLYS = [[[132.92, -240.08], [135.58, -237.66], [128.88, -230.26], [127.4, -231.6], [134.1, -239]]];
const profAt = (prof, x) => {
  if (x <= prof[0][0]) return prof[0][1];
  for (let k = 1; k < prof.length; k++) if (x <= prof[k][0]) { const [x0, a] = prof[k - 1], [x1, b] = prof[k]; return a + (b - a) * (x - x0) / (x1 - x0); }
  return prof[prof.length - 1][1];
};
function densify(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.ceil(dist2(a, b) / step);
    for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
/** ribbon with per-vertex left/right offsets (arrays), flat caps */
export function varRibbon(pts, L, R) {
  const ns = vertexNormals(pts), A = [], B = [];
  for (let i = 0; i < pts.length; i++) {
    const [rx, rz, s] = ns[i], p = pts[i];
    A.push([p[0] + rx * R[i] * s, p[1] + rz * R[i] * s]);
    B.push([p[0] - rx * L[i] * s, p[1] - rz * L[i] * s]);
  }
  return A.concat(B.reverse());
}
/** offset line with per-vertex offsets (positive = right) */
export function varOffsetLine(pts, off) {
  const ns = vertexNormals(pts);
  return pts.map((p, i) => [p[0] + ns[i][0] * off[i] * ns[i][2], p[1] + ns[i][1] * off[i] * ns[i][2]]);
}

export function planGround(data, { log = () => {}, buildings = null } = {}) {
  const T0 = Date.now();
  // ---------------------------------------------------------------- roads
  const roads = [];
  for (const r of data.roads) {
    if (r.tunnel || !VEH.has(r.t) || r.p.length < 2) continue;
    if (r.t === 'service' && /parking|drive/.test(r.service || '')) { /* keep */ }
    const pts = cleanPts(r.p);
    if (pts.length < 2) continue;
    let W = r.w || DEFAULT_W[r.t] || 8;
    if (r.t === 'service') W = Math.min(Math.max(W, 3.5), 8);
    if (r.t === 'residential' || r.t === 'unclassified') W = Math.min(W, 16);
    roads.push({ src: r, pts, t: r.t, name: r.name || null, W, oneway: isOneway(r), rev: r.oneway === '-1', major: MAJOR.has(r.t),
      left: W / 2, right: W / 2, dual: null, swL: 0, swR: 0, calL: null, calR: null });
  }
  // node degree map
  const nodeKey = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
  const nodes = new Map();
  roads.forEach((rd, i) => rd.pts.forEach((p, j) => {
    const k = nodeKey(p);
    let n = nodes.get(k); if (!n) nodes.set(k, (n = { p, refs: [] }));
    n.refs.push({ i, j });
  }));

  // grids
  const owGrid = new SegGrid(30), swGrid = new SegGrid(25), roadGrid = new SegGrid(30);
  roads.forEach((rd, i) => {
    for (let k = 1; k < rd.pts.length; k++) {
      roadGrid.add(rd.pts[k - 1], rd.pts[k], i);
      if (rd.oneway && rd.name) owGrid.add(rd.pts[k - 1], rd.pts[k], i);
    }
  });
  const sidewalkWays = data.roads.filter((r) => r.t === 'footway' && r.fw === 'sidewalk' && !r.tunnel);
  for (const s of sidewalkWays) for (let k = 1; k < s.p.length; k++) swGrid.add(s.p[k - 1], s.p[k], s);

  // sample a polyline every `step` meters -> [{p, dir, rn}]
  const sampleLine = (pts, step) => {
    const out = [];
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k];
      const L = dist2(a, b); if (L < 0.5) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      const n = Math.max(1, Math.round(L / step));
      for (let s = 0; s < n; s++) {
        const t = (s + 0.5) / n;
        out.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: [dx, dz], rn: [-dz, dx] });
      }
    }
    return out;
  };

  // dual carriageway detection
  roads.forEach((rd, i) => {
    if (!rd.oneway || !rd.name) return;
    const smp = sampleLine(rd.pts, 6);
    const ds = [], sides = [];
    for (const s of smp) {
      let best = null;
      owGrid.query(s.p[0], s.p[1], rd.W, (seg) => {
        if (seg.item === i) return;
        const o = roads[seg.item];
        if (o.name !== rd.name) return;
        const ex = seg.b[0] - seg.a[0], ez = seg.b[1] - seg.a[1], L = Math.hypot(ex, ez) || 1;
        const dot = (ex * s.dir[0] + ez * s.dir[1]) / L;
        if (dot > -0.8) return;
        const q = segDist(s.p, seg.a, seg.b);
        if (q.d < 3 || q.d > rd.W * 0.95) return;
        if (!best || q.d < best.d) best = q;
      });
      if (best) {
        ds.push(best.d);
        sides.push(Math.sign((best.qx - s.p[0]) * s.rn[0] + (best.qz - s.p[1]) * s.rn[1]));
      }
    }
    if (smp.length && ds.length >= Math.max(1, smp.length * 0.4)) {
      const sep = median(ds);
      const side = sides.reduce((a, b) => a + b, 0) >= 0 ? 1 : -1;
      rd.dual = { sep, side };
    }
  });

  // sidewalk calibration (per side curb offset from OSM sidewalk centerlines)
  roads.forEach((rd) => {
    if (!SIDEWALKED.has(rd.t)) return;
    const smp = sampleLine(rd.pts, 5);
    const dl = [], dr = [];
    const maxD = (rd.dual ? (rd.W - rd.dual.sep) / 2 : rd.W / 2) + 6;
    for (const s of smp) {
      let bl = null, br = null;
      swGrid.query(s.p[0], s.p[1], maxD, (seg) => {
        const ex = seg.b[0] - seg.a[0], ez = seg.b[1] - seg.a[1], L = Math.hypot(ex, ez) || 1;
        if (Math.abs((ex * s.dir[0] + ez * s.dir[1]) / L) < 0.92) return;
        const q = segDist(s.p, seg.a, seg.b);
        if (q.d < 2.6 || q.d > maxD) return;
        // perpendicular-ish
        const vx = q.qx - s.p[0], vz = q.qz - s.p[1];
        const side = vx * s.rn[0] + vz * s.rn[1];
        if (Math.abs(side) < q.d * 0.9) return;
        if (side > 0) { if (!br || q.d < br) br = q.d; } else if (!bl || q.d < bl) bl = q.d;
      });
      if (bl) dl.push(bl); if (br) dr.push(br);
    }
    if (smp.length) {
      if (dl.length >= smp.length * 0.35) rd.calL = median(dl);
      if (dr.length >= smp.length * 0.35) rd.calR = median(dr);
    }
  });

  // final widths
  for (const rd of roads) {
    const W = rd.W;
    const swDefault = rd.major ? 3.6 : 2.8;
    let cw = W;
    if (rd.dual) {
      cw = Math.min(14, Math.max(6.5, W - rd.dual.sep));
      const inner = rd.dual.sep / 2 + 0.4;
      let outer = cw / 2;
      const cal = rd.dual.side > 0 ? rd.calL : rd.calR;
      if (cal) outer = Math.min(Math.max(cal - 1.5, cw / 2 - 2), cw / 2 + 3);
      if (rd.dual.side > 0) { rd.right = inner; rd.left = outer; rd.swL = cal ? Math.max(swDefault, cal + 1.6 - outer) : swDefault; rd.swR = 0; }
      else { rd.left = inner; rd.right = outer; rd.swR = cal ? Math.max(swDefault, cal + 1.6 - outer) : swDefault; rd.swL = 0; }
      rd.cw = cw;
      rd.cwOuter = outer;
    } else {
      const fit = (cal) => (cal ? Math.min(Math.max(cal - 1.5, 2.6), W / 2 + 3) : W / 2);
      rd.left = fit(rd.calL); rd.right = fit(rd.calR);
      if (rd.t === 'service') { rd.left = rd.right = W / 2; }
      rd.swL = rd.calL ? Math.max(swDefault, rd.calL + 1.6 - rd.left) : swDefault;
      rd.swR = rd.calR ? Math.max(swDefault, rd.calR + 1.6 - rd.right) : swDefault;
      rd.cw = rd.left + rd.right;
    }
    if (!SIDEWALKED.has(rd.t)) { rd.swL = rd.swR = 0; }
    rd.swL = Math.min(rd.swL, 7); rd.swR = Math.min(rd.swR, 7);
  }

  for (const f of WIDTH_FIX) {
    const rd = roads.find((r) => r.name === f.name && r.pts.some((p) => dist2(p, f.near) < 3));
    if (!rd) continue;
    const dl = f.left - rd.left, dr = f.right - rd.right;
    rd.left = f.left; rd.right = f.right; rd.swL = Math.max(1.6, rd.swL - dl); rd.swR = Math.max(1.6, rd.swR - dr); rd.cw = rd.left + rd.right;
  }
  // curb fixes -> per-vertex offsets rd.leftAt / rd.rightAt (constant arrays for all other roads)
  for (const f of CURB_FIX) {
    const rd = roads.find((r) => r.name === f.name && r.pts.some((p) => dist2(p, f.near) < 3));
    if (!rd) continue;
    rd.pts = densify(rd.pts, 4);
    const base = f.side === 'R' ? rd.right : rd.left;
    rd.fix = { side: f.side, off: rd.pts.map((p) => profAt(f.prof, p[0])), base };
  }
  for (const rd of roads) {
    rd.leftAt = rd.pts.map(() => rd.left); rd.rightAt = rd.pts.map(() => rd.right);
    if (rd.fix) (rd.fix.side === 'R' ? rd.rightAt : rd.leftAt).splice(0, rd.pts.length, ...rd.fix.off);
  }

  // caps & junction discs
  const isJunctionEnd = (rd, j) => nodes.get(nodeKey(rd.pts[j])).refs.length > 1;
  const roadPolys = []; // {paths, bb, i, svc}
  const swPolys = [], widePolys = [];
  const junctionDiscs = [];
  roads.forEach((rd, i) => {
    const n = rd.pts.length;
    const cs = isJunctionEnd(rd, 0) ? 'flat' : 'round', ce = isJunctionEnd(rd, n - 1) ? 'flat' : 'round';
    rd.capS = cs; rd.capE = ce;
    const ring = rd.fix ? varRibbon(rd.pts, rd.leftAt, rd.rightAt) : ribbonPoly(rd.pts, rd.left, rd.right, cs, ce);
    const paths = [orient(toPath(ring), true)];
    // sharp interior bends: add a disc
    const ns = vertexNormals(rd.pts);
    for (let j = 1; j < n - 1; j++) if (ns[j][3] < 0.85) {
      const off = (rd.right - rd.left) / 2;
      paths.push(orient(toPath(disc(rd.pts[j][0] + ns[j][0] * off, rd.pts[j][1] + ns[j][1] * off, (rd.left + rd.right) / 2, 14)), true));
    }
    rd.paths = paths;
    rd.bb = pathsBBox(paths);
    if (RYD_SVC(rd)) rd.noDraw = true; // Ryder Lot service loop: the lot surface is RYD_LOT
    else roadPolys.push({ paths, bb: rd.bb, i });
    if (rd.swL > 0 || rd.swR > 0) {
      const sring = rd.fix ? varRibbon(rd.pts, rd.leftAt.map((v) => v + rd.swL), rd.rightAt.map((v) => v + rd.swR)) : ribbonPoly(rd.pts, rd.left + rd.swL, rd.right + rd.swR, cs, ce);
      const sp = [orient(toPath(sring), true)];
      swPolys.push({ paths: sp, bb: pathsBBox(sp) });
      const ext = rd.major ? 4.5 : 2.5;
      const wring = ribbonPoly(rd.pts, rd.left + (rd.swL ? rd.swL + ext : 0), rd.right + (rd.swR ? rd.swR + ext : 0), cs, ce);
      const wp = [orient(toPath(wring), true)];
      widePolys.push({ paths: wp, bb: pathsBBox(wp) });
    }
  });
  for (const [, nd] of nodes) {
    if (nd.refs.length < 2 || nd.refs.every(({ i }) => roads[i].noDraw)) continue;
    let rmin = Infinity, rmax = 0, swmin = Infinity;
    for (const { i } of nd.refs) {
      const rd = roads[i];
      const h = rd.dual ? rd.cwOuter : (rd.left + rd.right) / 2;
      rmin = Math.min(rmin, h); rmax = Math.max(rmax, h);
      swmin = Math.min(swmin, Math.min(rd.swL || 0, rd.swR || 0) || 0);
    }
    const ps = [orient(toPath(disc(nd.p[0], nd.p[1], rmin, 20)), true)];
    junctionDiscs.push({ paths: ps, bb: pathsBBox(ps) });
  }
  log(`roads ${roads.length}, dual ${roads.filter((r) => r.dual).length}, calibrated ${roads.filter((r) => r.calL || r.calR).length}, ${Date.now() - T0} ms`);

  const out0 = {};
  // ---------------------------------------------------------------- other inputs
  // cutS / cutP: local cut-outs from the sidewalk paving / the path layer (Ryder island / lot)
  // pathFill / bedFill / swFill: path paving / kerbed planting soil / concrete sidewalk drawn last, only where no other
  // layer is (Ryder walkway, beds, stair top)
  const items = { yard: [], conc: [], sidewalkFoot: [], islands: [], paths: [], plazas: [], plazaArea: [], water: [], grass: [], wetland: [], parking: [], pitch: [], track: [], playground: [], sand: [], dirt: [], rail: [], cutS: [], cutP: [], pathFill: [], bedFill: [], swFill: [] };
  const add = (kind, paths, extra = {}) => { if (paths.length) items[kind].push({ paths, bb: pathsBBox(paths), ...extra }); };
  for (const r of data.roads) {
    if (r.tunnel || r.p.length < 2) continue;
    if (r.t === 'footway' && r.fw === 'sidewalk') {
      let p = r.p;
      // Speare Place west entrance: the OSM sidewalk's last leg (-89.3,-110.5)->(-80.5,-109.9) cuts into the Speare Place
      // mouth (north lead); stop at (-89.3,-110.5)
      if (dist2(p[0], [-141.4, -83.5]) < 1 && dist2(p[p.length - 1], [-80.5, -109.9]) < 1) p = p.slice(0, -1);
      add('sidewalkFoot', bufferLine(p, Math.max(1.4, (r.w || 2.8) / 2)));
    }
    else if (r.t === 'footway' && r.fw === 'traffic_island') add('islands', bufferLine(r.p, 1.2));
    else if (r.t === 'pedestrian') add('plazas', bufferLine(r.p, Math.max(2, (r.w || 5) / 2)));
    else if ((r.t === 'footway' && r.fw !== 'crossing' && r.fw !== 'indoor') || r.t === 'path' || r.t === 'cycleway' || r.t === 'steps' || r.t === 'bridleway') {
      const w = r.t === 'cycleway' ? Math.min(r.w || 2.4, 3.5) : Math.min(r.w || 2.2, 6);
      add('paths', bufferLine(r.p, Math.max(0.9, w / 2)), { surf: r.surf });
    }
  }
  for (const a of data.areas) {
    if (a.p.length < 3) continue;
    const k = a.k;
    let kind = null;
    if (k === 'natural=water' || k === 'leisure=swimming_pool' && false) kind = 'water';
    else if (k === 'natural=wetland') kind = 'wetland';
    else if (k === 'amenity=parking') kind = /garage/i.test(a.name || '') || (a.name === 'Ryder Lot' && dist2(a.p[0], [-156.9, 384.8]) < 2) ? null : 'parking';
    else if (k === 'leisure=pitch') kind = 'pitch';
    else if (k === 'leisure=track') kind = 'track';
    else if (k === 'leisure=playground') kind = 'playground';
    else if (k === 'natural=sand') kind = 'sand';
    else if (k === 'landuse=construction') kind = 'dirt';
    else if (k === 'landuse=railway') kind = 'rail';
    else if (PLAZA_K.has(k)) kind = 'plazaArea';
    else if (GRASS_K.has(k)) kind = 'grass';
    if (!kind) continue;
    let pts = a.p;
    for (const f of AREA_FIX) {
      if (k !== f.k || dist2(pts[0], f.first) > 0.2) continue;
      const i0 = pts.findIndex((q) => dist2(q, f.from) < 0.2), i1 = pts.findIndex((q) => dist2(q, f.to) < 0.2);
      if (i0 >= 0 && i1 > i0) pts = [...pts.slice(0, i0 + 1), ...f.run, ...pts.slice(i1)];
    }
    add(kind, areaPaths(pts, a.holes), { a });
  }
  // Ryder Hall surroundings (see RYD_* above)
  add('parking', [P0(RYD_LOT)]); // no `a`: plain surface, no generated stalls
  add('parking', [P0(RYD_FACADE_E)]); add('pathFill', [P0(RYD_WALK)]);
  add('bedFill', RYD_BEDS.map(P0)); add('swFill', [P0(RYD_STAIRTOP)]);
  add('sidewalkFoot', [P0(RYD_APRON)]); add('conc', [P0(RYD_APRON)]);
  add('grass', [P0(RYD_GREEN)]);
  add('cutS', [P0(RYD_ISLAND), P0(RYD_LOT)]); add('cutP', [P0(RYD_LOT)]); // no Leon sidewalk ribbon over the lot edge
  // concrete sidewalk zones (rebuilt streets: Forsyth St south of Huntington, Columbus Ave along ISEC/EXP)
  const CONC = [
    { name: 'Forsyth Street', test: (p) => p[1] > 15 },
    { name: 'Columbus Avenue', test: (p) => p[0] > 30 && p[0] < 210 && p[1] > 300 && p[1] < 470 },
  ];
  for (const rd of roads) {
    const c = CONC.find((q) => q.name === rd.name);
    if (!c || !rd.pts.every(c.test)) continue;
    add('conc', [orient(toPath(ribbonPoly(rd.pts, rd.left + rd.swL + 1.5, rd.right + rd.swR + 1.5, 'round', 'round')), true)]);
  }

  for (const poly of CONC_POLYS) add('conc', [P0(poly)]);
  // front yards
  {
    const blds = (buildings || data.buildings.filter((b) => !b.far)).map((b) => ({ b, bb: { minX: Math.min(...b.p.map((q) => q[0])), maxX: Math.max(...b.p.map((q) => q[0])), minZ: Math.min(...b.p.map((q) => q[1])), maxZ: Math.max(...b.p.map((q) => q[1])) } }));
    const facadeHit = (x, z, dx, dz, maxT) => {
      let best = null;
      const ex0 = Math.min(x, x + dx * maxT), ex1 = Math.max(x, x + dx * maxT), ez0 = Math.min(z, z + dz * maxT), ez1 = Math.max(z, z + dz * maxT);
      for (const { b, bb } of blds) {
        if (bb.maxX < ex0 || bb.minX > ex1 || bb.maxZ < ez0 || bb.minZ > ez1) continue;
        const p = b.p;
        for (let i = 0; i < p.length; i++) {
          const a = p[i], c = p[(i + 1) % p.length], ex = c[0] - a[0], ez = c[1] - a[1];
          const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
          const t = ((a[0] - x) * ez - (a[1] - z) * ex) / den, u = ((a[0] - x) * dz - (a[1] - z) * dx) / den;
          if (t > 0 && t < maxT && u >= 0 && u <= 1 && (best == null || t < best.t)) best = { t, b };
        }
      }
      return best;
    };
    const COMPASS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
    for (const Yd of YARDS) {
      const sv = COMPASS[Yd.side];
      const [ax, az] = Yd.a, [bx, bz] = Yd.b, abx = bx - ax, abz = bz - az, L2 = abx * abx + abz * abz;
      const quads = [];
      for (const rd of roads) {
        if (rd.name !== Yd.road) continue;
        let prev = null;
        for (let k = 1; k < rd.pts.length; k++) {
          const p0 = rd.pts[k - 1], p1 = rd.pts[k], L = dist2(p0, p1); if (L < 0.01) continue;
          const ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
          for (const sd of [1, -1]) { // right / left curb
            const ox = -uz * sd, oz = ux * sd;
            if (ox * sv[0] + oz * sv[1] < 0.25) continue;
            const off = sd > 0 ? rd.right : rd.left;
            prev = null;
            for (let sAl = 0; sAl <= L; sAl += 1) {
              const cx = p0[0] + ux * sAl + ox * off, cz = p0[1] + uz * sAl + oz * off;
              const t = ((cx - ax) * abx + (cz - az) * abz) / L2;
              const perp = Math.abs((cx - ax) * abz - (cz - az) * abx) / Math.sqrt(L2);
              const h = t >= -0.01 && t <= 1.01 && perp < 30 ? facadeHit(cx, cz, ox, oz, 18) : null;
              if (!h || h.t > 10 || (Yd.skip && Yd.skip.test(h.b.name || ''))) { prev = null; continue; }
              const d = Math.max(0.6, h.t - Yd.yard);
              const cur = { f: [cx + ox * d, cz + oz * d], w: [cx + ox * (h.t + 0.4), cz + oz * (h.t + 0.4)], t: h.t };
              if (prev && Math.abs(prev.t - cur.t) < 1.2) quads.push([prev.f, cur.f, cur.w, prev.w]);
              prev = cur;
            }
          }
        }
      }
      if (!quads.length) continue;
      let yp = union(quads.map((q) => orient(toPath(q), true)));
      // stoop walks stay paved
      const cuts = [];
      for (const g of Yd.gaps || []) {
        const ux = abx / Math.sqrt(L2), uz = abz / Math.sqrt(L2);
        const ox = -uz * Math.sign(-uz * sv[0] + ux * sv[1] || 1), oz = ux * Math.sign(-uz * sv[0] + ux * sv[1] || 1);
        const hw = (Yd.gapW || 1.7) / 2;
        cuts.push(orient(toPath([[g[0] - ux * hw - ox * 6, g[1] - uz * hw - oz * 6], [g[0] + ux * hw - ox * 6, g[1] + uz * hw - oz * 6], [g[0] + ux * hw + ox * 6, g[1] + uz * hw + oz * 6], [g[0] - ux * hw + ox * 6, g[1] - uz * hw + oz * 6]]), true));
      }
      if (cuts.length) yp = diff(yp, cuts);
      if (yp.length) add('yard', yp);
    }
    for (const poly of YARD_POLYS) add('yard', [P0(poly)]);
  }
  for (const poly of DRIVE_CUTS) { const ps = [P0(poly)]; roadPolys.push({ paths: ps, bb: pathsBBox(ps), i: -1 }); }

  // index everything
  const LAYERS = { roads: roadPolys, sidewalks: swPolys, wide: widePolys, junctions: junctionDiscs, ...items };
  const grids = {};
  for (const [k, list] of Object.entries(LAYERS)) {
    const g = new BoxGrid(100);
    for (const it of list) g.add(it.bb, it);
    grids[k] = g;
  }

  // road paint (crosswalks, stop bars, lane lines, bus/bike lanes, curb ramps) lives in ./markings/ (roads-markings);
  // only parking stalls + pitch lines stay here. plan.white = parking stalls, plan.yellow = [] (kept for compatibility).
  const whiteRaw = [], yellowRaw = [], whiteEx = [];
  out0.crossings = data.roads.filter((r) => r.t === 'footway' && r.fw === 'crossing' && !r.tunnel);
  out0.grids = grids; out0.roadGrid = roadGrid; out0.nodes = nodes; out0.nodeKey = nodeKey;

  // parking stalls & pitch lines
  const pitchLines = [];
  const minRect = (poly) => {
    let best = null;
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k], b = poly[(k + 1) % poly.length];
      const L = dist2(a, b); if (L < 1) continue;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const p of poly) {
        const u = p[0] * ux + p[1] * uz, v = -p[0] * uz + p[1] * ux;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      const area = (u1 - u0) * (v1 - v0);
      if (!best || area < best.area) best = { area, ux, uz, u0, u1, v0, v1 };
    }
    if (!best) return null;
    if (best.u1 - best.u0 < best.v1 - best.v0) { // make u the long axis
      const { ux, uz, u0, u1, v0, v1 } = best;
      best = { area: best.area, ux: -uz, uz: ux, u0: v0, u1: v1, v0: -u1, v1: -u0 };
    }
    return best;
  };
  const fromUV = (r, u, v) => [u * r.ux - v * r.uz, u * r.uz + v * r.ux];
  for (const it of items.parking) {
    const a = it.a;
    if (!a) continue;
    let area = 0; { const p = a.p; for (let k = 0; k < p.length; k++) { const q = p[(k + 1) % p.length]; area += p[k][0] * q[1] - q[0] * p[k][1]; } area = Math.abs(area / 2); }
    if (area < 250 || area > 40000) continue;
    const r = minRect(a.p); if (!r) continue;
    const quads = [];
    const MOD = 17.4;
    for (let v = r.v0 + 0.8; v + 5 < r.v1; v += MOD) {
      for (let u = r.u0 + 1; u < r.u1 - 1; u += 2.7) quads.push(segQuad(fromUV(r, u, v), fromUV(r, u, Math.min(v + 10.4, r.v1 - 0.8)), 0.1));
      if (v + 10.4 < r.v1) quads.push(segQuad(fromUV(r, r.u0 + 1, v + 5.2), fromUV(r, r.u1 - 1, v + 5.2), 0.1));
    }
    if (!quads.length) continue;
    const near = [];
    for (const rp of grids.roads.query(it.bb.minX, it.bb.minZ, it.bb.maxX, it.bb.maxZ)) near.push(...rp.paths);
    const clip = diff(offset(it.paths, -0.8, false), near);
    whiteEx.push(...opEx('inter', quads.map((q) => orient(toPath(q), true)), clip).ex);
  }
  for (const it of items.pitch) {
    const a = it.a;
    const r = minRect(a.p); if (!r) continue;
    const Lu = r.u1 - r.u0, Lv = r.v1 - r.v0;
    if (Lu < 8 || Lv < 5) continue;
    const ins = Math.min(2, Lv * 0.06);
    const u0 = r.u0 + ins, u1 = r.u1 - ins, v0 = r.v0 + ins, v1 = r.v1 - ins, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    const q = [];
    const L = (ua, va, ub, vb) => q.push(segQuad(fromUV(r, ua, va), fromUV(r, ub, vb), 0.12));
    L(u0, v0, u1, v0); L(u1, v0, u1, v1); L(u1, v1, u0, v1); L(u0, v1, u0, v0);
    L(um, v0, um, v1);
    if (Lu > 50 && Lv > 30) {
      const R = Math.min(9.15, Lv / 7);
      const circ = [];
      for (let k = 0; k <= 32; k++) circ.push(fromUV(r, um + Math.cos(k / 32 * Math.PI * 2) * R, vm + Math.sin(k / 32 * Math.PI * 2) * R));
      for (let k = 1; k < circ.length; k++) q.push(segQuad(circ[k - 1], circ[k], 0.12));
      const bd = Math.min(16.5, Lu * 0.15), bw = Math.min(40.3, Lv * 0.6) / 2;
      const gd = Math.min(5.5, Lu * 0.05), gw = Math.min(18.3, Lv * 0.3) / 2;
      for (const [ue, sg] of [[u0, 1], [u1, -1]]) {
        L(ue, vm - bw, ue + sg * bd, vm - bw); L(ue + sg * bd, vm - bw, ue + sg * bd, vm + bw); L(ue + sg * bd, vm + bw, ue, vm + bw);
        L(ue, vm - gw, ue + sg * gd, vm - gw); L(ue + sg * gd, vm - gw, ue + sg * gd, vm + gw); L(ue + sg * gd, vm + gw, ue, vm + gw);
      }
    } else if (Lu > 18) {
      // basketball / tennis-ish: service boxes
      L(u0 + Lu * 0.25, v0 + Lv * 0.15, u0 + Lu * 0.25, v1 - Lv * 0.15); L(u1 - Lu * 0.25, v0 + Lv * 0.15, u1 - Lu * 0.25, v1 - Lv * 0.15);
      L(u0 + Lu * 0.25, vm, u1 - Lu * 0.25, vm);
    }
    pitchLines.push(...opEx('inter', q.map((x) => orient(toPath(x), true)), it.paths).ex);
  }
  log(`stalls/pitches, ${Date.now() - T0} ms`);

  // ---------------------------------------------------------------- tiles
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const list of Object.values(LAYERS)) for (const it of list) {
    minX = Math.min(minX, it.bb.minX); minZ = Math.min(minZ, it.bb.minZ); maxX = Math.max(maxX, it.bb.maxX); maxZ = Math.max(maxZ, it.bb.maxZ);
  }
  const TS = 160;
  const out = { road: [], sidewalk: [], plaza: [], path: [], water: [], grass: [], wetland: [], parking: [], pitch: [], track: [], playground: [], sand: [], dirt: [], rail: [],
    sidewalkConc: [], yard: [], raisedRings: [], lowRings: [], white: [], yellow: [], pitchLines: [], tileEdges: [] };
  const gather = (k, x0, z0, x1, z1) => {
    const res = [];
    for (const it of grids[k].query(x0, z0, x1, z1)) {
      if (it.bb.maxX < x0 || it.bb.minX > x1 || it.bb.maxZ < z0 || it.bb.minZ > z1) continue;
      res.push(...it.paths);
    }
    return res;
  };
  for (let tx = Math.floor(minX / TS) * TS; tx < maxX; tx += TS) {
    for (let tz = Math.floor(minZ / TS) * TS; tz < maxZ; tz += TS) {
      const x0 = tx, z0 = tz, x1 = tx + TS, z1 = tz + TS;
      const g = (k) => gather(k, x0, z0, x1, z1);
      const rect = [rectPath(tx, tz, tx + TS, tz + TS)];
      const roadsIn = g('roads');
      const U = {};
      for (const k of ['yard', 'conc', 'sidewalks', 'wide', 'sidewalkFoot', 'islands', 'plazas', 'plazaArea', 'paths', 'water', 'grass', 'wetland', 'parking', 'pitch', 'track', 'playground', 'sand', 'dirt', 'rail', 'cutS', 'cutP', 'pathFill', 'bedFill', 'swFill']) {
        const src = g(k);
        U[k] = src.length ? inter(src, rect) : [];
      }
      if (!roadsIn.length && !U.grass.length && !U.water.length && !U.paths.length && !U.plazas.length && !U.plazaArea.length) continue;
      const tile = [tx, tz, tx + TS, tz + TS];
      const emit = (k, r) => { for (const e of r.ex) out[k].push(e); return r.paths; };
      // close the road union (dilate+erode) so street corners get a ~3 m curb radius
      const CR = 3;
      let Rm = inter([...roadsIn, ...g('junctions')], [rectPath(tx - 12, tz - 12, tx + TS + 12, tz + TS + 12)]);
      Rm = offset(offset(Rm, CR, false), -CR, true);
      const Rr = opEx('inter', Rm, rect);
      const R = emit('road', Rr);
      let SB = [...U.sidewalks, ...U.sidewalkFoot, ...U.islands];
      if (U.wide.length) {
        const blockers = [...U.grass, ...U.parking, ...U.water, ...U.pitch, ...U.track, ...U.playground, ...U.sand, ...U.wetland, ...U.rail, ...U.dirt, ...U.plazaArea];
        SB = SB.concat(diff(U.wide, blockers));
      }
      const Sr = opEx('diff', SB, U.cutS.length ? [...R, ...U.cutS] : R);
      let S, Syard = [];
      let Sw = Sr;
      if (U.yard.length) { // front yards replace the sidewalk paving behind the fence line
        const Yr = opEx('inter', Sr.paths, U.yard);
        Syard = emit('yard', Yr);
        Sw = opEx('diff', Sr.paths, U.yard);
      }
      if (U.conc.length) {
        S = Sw.paths;
        const Sc = opEx('inter', S, U.conc), Sb = opEx('diff', S, U.conc);
        for (const e of Sb.ex) out.sidewalk.push(e);
        for (const e of Sc.ex) out.sidewalkConc.push(e);
      } else S = emit('sidewalk', Sw);
      S = S.concat(Syard);
      for (const e of Sr.ex) out.raisedRings.push({ rings: [e.outer, ...e.holes], tile });
      const P = emit('plaza', opEx('diff', U.plazas, [...R, ...S]));
      const F = emit('path', opEx('diff', U.paths, U.cutP.length ? [...R, ...S, ...P, ...U.cutP] : [...R, ...S, ...P]));
      const taken = [...R, ...S, ...P, ...F];
      const take = (k, outKey = k) => {
        if (!U[k].length) return;
        const r = opEx('diff', U[k], taken);
        for (const q of emit(outKey, r)) taken.push(q);
      };
      take('water'); take('pitch'); take('track'); take('playground'); take('sand'); take('parking');
      take('wetland'); take('grass');
      if (U.plazaArea.length) {
        const r = opEx('diff', U.plazaArea, taken);
        for (const q of emit('plaza', r)) taken.push(q);
      }
      take('dirt'); take('rail');
      // fills, last (nothing else is computed after them): each covers only what is still bare, in this order
      const fill = (k, outKey, raised = false, minA = 0) => {
        if (!U[k].length) return;
        const r = opEx('diff', U[k], taken);
        for (const e of r.ex) {
          if (minA && Math.abs(C.Clipper.Area(toPath(e.outer))) / (SC * SC) < minA) continue; // rounding slivers (no kerbs on them)
          out[outKey].push(e);
          if (raised) out.raisedRings.push({ rings: [e.outer, ...e.holes], tile });
        }
        for (const q of r.paths) taken.push(q);
      };
      fill('pathFill', 'path'); fill('bedFill', 'yard', true, 0.2); fill('swFill', 'sidewalkConc', false, 0.2);
    }
  }
  log(`tiles done, ${Date.now() - T0} ms`);
  const simple = (paths) => paths.filter((q) => q.length >= 3 && C.Clipper.Orientation(q)).map((q) => ({ outer: fromPath(q), holes: [] }));
  out.white = simple(whiteRaw).concat(whiteEx);
  out.yellow = simple(yellowRaw);
  out.pitchLines = pitchLines;
  // street furniture decals: manhole covers along centerlines, storm drain grates at curbs
  const decals = [];
  roads.forEach((rd, idx) => {
    if (rd.t === 'service' && rd.W < 6) return;
    let acc = 0;
    const L = rd.pts.reduce((s2, p, k) => (k ? s2 + dist2(p, rd.pts[k - 1]) : 0), 0);
    if (L < 30) return;
    const R2 = (n) => { const x = Math.sin(idx * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    let nextM = 12 + R2(1) * 20, nextD = 8 + R2(2) * 20, k2 = 0;
    for (let k = 1; k < rd.pts.length; k++) {
      const a = rd.pts[k - 1], b = rd.pts[k];
      const sl = dist2(a, b); if (sl < 0.01) continue;
      const ux = (b[0] - a[0]) / sl, uz = (b[1] - a[1]) / sl, rx = -uz, rz = ux;
      const ang = Math.atan2(uz, ux);
      while (nextM < acc + sl) {
        const t = nextM - acc;
        if (nextM > 10 && nextM < L - 10) {
          const off = (rd.right - rd.left) / 2 + (R2(k2++) - 0.5) * Math.min(4, rd.cw * 0.4);
          decals.push([a[0] + ux * t + rx * off, a[1] + uz * t + rz * off, ang, 0]);
        }
        nextM += 35 + R2(k2++) * 45;
      }
      while (rd.t !== 'service' && nextD < acc + sl) {
        const t = nextD - acc;
        if (nextD > 6 && nextD < L - 6) {
          for (const sd of rd.oneway && rd.dual ? [rd.dual.side > 0 ? -1 : 1] : [-1, 1]) {
            const off = sd > 0 ? rd.right - 0.32 : -rd.left + 0.32;
            decals.push([a[0] + ux * t + rx * off, a[1] + uz * t + rz * off, ang, 1]);
          }
        }
        nextD += 45 + R2(k2++) * 40;
      }
      acc += sl;
    }
  });
  out.decals = decals;
  out.bounds = { minX, minZ, maxX, maxZ };
  out.roads = roads;
  Object.assign(out, out0);
  log(`total ${Date.now() - T0} ms`);
  return out;
}
