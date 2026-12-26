// Speare–Stetson Quad & Speare Place (斯皮尔-斯泰森庭院). SITE item: the open ground between Speare Hall, Stetson West
// and Stetson East. Layout comes from the BPDA 2023 ortho and the newer Esri imagery (reference only), measured in a frame
// aligned with Speare's north face: u = metres along it (W->E, 0 = Speare NW corner), v = metres north of it.
// Materials and details come from the Mapillary 2026-11-22 panorama sequence along Speare Place
// (research/buildings/speare-stetson-quad/refs). Elements:
//  - Speare Place pedestrian street: asphalt (≈6 m) with granite curbs, raised asphalt sidewalk + iron fence on a granite
//    base along the north side (west part), red-brick sidewalks on the south side, brick piers with lanterns at the
//    west entrance, terracotta planters in the roadway at both ends;
//  - the Speare plaza (u≈28): asphalt widened toward Speare's terrace stair (the 2023 compass-rose inlay was paved over
//    by 2026: plain asphalt in the 2026-11 panoramas and in Esri). It is framed by two curved red-brick retaining walls
//    with a concrete cap and round end posts, and has raised lawns behind them and a brick apron at the stair foot;
//  - the 5 m curbed asphalt drive from the plaza to the Stetson East court line (continues as stetson-east's court drive);
//  - NE lawn with its curving red-brick loop path, shrub bed, bike racks, bins, info totem, red Adirondack chairs;
//  - NW garden between Stetson West's pavilion and Stetson East's west wing: brick paths, lawns, shrub beds;
//  - smooth rounded deciduous trees placed crown by crown from the ortho, black lantern light poles (glow at night).
import { THREE, M, Batch, Frame, railing, label, Signs, finish } from './_kit/index.js';

export const meta = {
  name: 'Speare–Stetson Quad', zh: '斯皮尔-斯泰森庭院', region: 'north',
  sources: ['bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
    'mapillary:1187126350541681', 'mapillary:4112761445695815', 'mapillary:1847167363189684', 'mapillary:1478170017857722',
    'mapillary:1749528662802706', 'mapillary:2113854755905246', 'mapillary:1660391755868144', 'mapillary:2482225899185358',
    'mapillary:1877858566906059'],
};
export const replaces = [];
export const hidesAreas = [{ k: 'landuse=grass', near: [-50, -148], r: 10 }, { k: 'amenity=bicycle_parking', near: [-42, -134], r: 6 }];
// legacy ways redrawn here (unnamed footways match on name undefined; r small + near2 pin both ends)
export const hidesRoads = [
  { name: 'Speare Place', near: [-54.8, -124.1], r: 1.5 },                                   // both pedestrian segments
  { near: [-80.5, -109.9], r: 1, near2: [-58.5, -103.7] },                                   // path to Speare W wing door
  { near: [-105.1, -104.6], r: 1, near2: [-81.2, -126.9] },                                  // NW garden path
  { near: [-99.3, -112.6], r: 1, near2: [-96.0, -106.8] },                                   // NW steps
  { near: [-89.3, -110.5], r: 1, near2: [-83.2, -116.1] },                                   // NW link
  { near: [-95.8, -125.5], r: 1, near2: [-93.4, -114.2] },                                   // path from the pavilion corner
];

// ------------------------------------------------------------------------------------------------ frame
const O = [-71.7, -96.6], NE = [-19.0, -125.2];
const _L = Math.hypot(NE[0] - O[0], NE[1] - O[1]);
const T = [(NE[0] - O[0]) / _L, (NE[1] - O[1]) / _L], N = [T[1], -T[0]];        // N = north (away from Speare)
// Speare Hall was moved from its OSM outline onto the BPDA 3D Smart Model (speare-hall.js SHIFT): its north face now
// lies SPEARE_DV metres north of the frame's v = 0. The south band (beds, retaining walls, brick apron; v 0.25..11) is
// squeezed so it starts at the moved face; the sidewalks (v >= 11), Speare Place and everything north are unchanged.
const SPEARE_SHIFT = [-3.0, -0.1];
const SPEARE_DV = N[0] * SPEARE_SHIFT[0] + N[1] * SPEARE_SHIFT[1];
const warpV = (v) => (v < 0.25 || v >= 11 ? v : v + SPEARE_DV * (11 - v) / (11 - 0.25));
const U = (u, v0) => { const v = warpV(v0); return [O[0] + T[0] * u + N[0] * v, O[1] + T[1] * u + N[1] * v]; };
const UL = (pts) => pts.map(([u, v]) => U(u, v));
const STEM0 = [-66.03, -141.97], STEM_DIR = [-0.7699, -0.6382];   // stetson-east court drive start + its direction
const COURT = [[17.83, 31.17], [40.13, 46.49]];                   // Stetson East court line (W_SE -> E_SW) in u,v

// ------------------------------------------------------------------------------------------------ palette (sampled)
const ASPH = '#3a3a3c', ASPH_SW = '#48484a', CURB = '#a9a49b', BRICK = '#94584a', CONC = '#c4beb2', CAP = '#c9c5bb';
const WALLBRICK = '#8a4a3c', LAWN = '#5f7a40', LAWN2 = '#55703a', MULCH = '#4a3a2c', BARK = '#4b4036', IRON = '#24221f';
const GREENS = ['#5b6e41', '#4f633a', '#667345', '#6b6c3d', '#55683f', '#5f7044'];

let _s = 7;
const rnd = () => ((_s = (_s * 16807) % 2147483647) / 2147483647);

// ------------------------------------------------------------------------------------------------ helpers
function offsetLine(pts, d, endDir) {
  return pts.map((p, i) => {
    let dx, dz;
    if (endDir && i === pts.length - 1) [dx, dz] = endDir;
    else { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; dx = b[0] - a[0]; dz = b[1] - a[1]; }
    const L = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / L) * d, p[1] + (dx / L) * d];
  });
}
function ribbon(B, mat, color, pts, w, y, endDir) {
  const L = offsetLine(pts, w / 2, endDir), R = offsetLine(pts, -w / 2, endDir);
  for (let i = 0; i < pts.length - 1; i++) {
    B.wquad(mat, color, [L[i][0], y, L[i][1]], [L[i + 1][0], y, L[i + 1][1]], [R[i + 1][0], y, R[i + 1][1]], [R[i][0], y, R[i][1]]);
  }
}
/** granite curb along a world polyline (same section as stetson-east's drive curbs) */
function curb(B, pts, { y0 = 0.02, h = 0.13, t = 0.15, color = CURB } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const F = new Frame(pts[i], pts[i + 1]);
    if (F.len < 0.05) continue;
    B.box(M.stone, color, F, -0.01, F.len + 0.01, y0, y0 + h, -t / 2, t / 2, 'ftb');
  }
}
/** top face of a world polygon at y */
function fill(B, mat, color, poly, y) {
  const v = poly.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(v)) v.reverse();
  for (const t of THREE.ShapeUtils.triangulateShape(v, [])) {
    const p = [t[0], t[2], t[1]].map((k) => [v[k].x, y, v[k].y]);
    B.tri(mat, color, p[0], p[1], p[2]);
  }
}
/** vertical faces of a raised world polygon (outward) */
function sides(B, mat, color, poly, y0, y1) {
  let a2 = 0; for (let i = 0; i < poly.length; i++) { const q = poly[(i + 1) % poly.length]; a2 += poly[i][0] * q[1] - q[0] * poly[i][1]; }
  const ring = a2 > 0 ? poly.slice().reverse() : poly;   // Frame normal (-tz, tx) points outward for area < 0
  for (let i = 0; i < ring.length; i++) {
    const F = new Frame(ring[i], ring[(i + 1) % ring.length]);
    if (F.len < 0.02) continue;
    B.quad(mat, color, F, [[0, y0, 0], [F.len, y0, 0], [F.len, y1, 0], [0, y1, 0]]);
  }
}
/** Chaikin smoothing of an open (or closed) polyline */
function smooth(pts, it = 2, closed = false) {
  let p = pts;
  for (let k = 0; k < it; k++) {
    const q = closed ? [] : [p[0]];
    const n = closed ? p.length : p.length - 1;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _sc = new THREE.Vector3();
function put(B, mat, color, geo, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
  _q.setFromAxisAngle(_v.set(0, 1, 0), ry);
  _m.compose(new THREE.Vector3(x, y, z), _q, _sc.set(sx, sy, sz));
  B.geom(mat, color, geo, _m);
}
const G = {
  crown: (() => {   // smooth, gently lumpy sphere (no spikes)
    const g = new THREE.SphereGeometry(1, 14, 9);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const f = 1 + 0.06 * Math.sin(x * 3.1 + z * 1.7) * Math.cos(y * 2.3 - z * 1.3);
      p.setXYZ(i, x * f, y * f, z * f);
    }
    g.computeVertexNormals();
    return g;
  })(),
  shrub: (() => { const g = new THREE.SphereGeometry(1, 8, 5); g.computeVertexNormals(); return g; })(),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 6),
  cone: new THREE.CylinderGeometry(0.25, 1, 1, 10),
  globe: new THREE.SphereGeometry(1, 10, 7),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(0.36, 0.028, 5, 10, Math.PI),
};

/** deciduous tree: trunk + 3–4 overlapping smooth crown lobes */
function tree(B, ctx, x, z, r, y = 0.06) {
  const h = 3.4 + r * 0.7, col = GREENS[Math.floor(rnd() * GREENS.length)];
  put(B, M.smooth, BARK, G.cyl, x, y + h / 2, z, 0.16 + r * 0.03, h, 0.16 + r * 0.03);
  const top = h + r * 0.7;
  put(B, M.dark, col, G.crown, x, top, z, r, r * 0.72, r, rnd() * 6);
  for (let k = 0; k < 3; k++) {
    const a = rnd() * 6.28 + k * 2.1, d = r * 0.45, rr = r * (0.6 + rnd() * 0.15);
    put(B, M.dark, GREENS[Math.floor(rnd() * GREENS.length)], G.crown, x + Math.cos(a) * d, top - r * 0.15 + rnd() * r * 0.3, z + Math.sin(a) * d, rr, rr * 0.72, rr, rnd() * 6);
  }
  ctx.colliders.addCircle(x, z, 0.25, 0, h, 8);
}
function shrub(B, x, z, r, y, col) {
  put(B, M.dark, col || GREENS[Math.floor(rnd() * GREENS.length)], G.shrub, x, y + r * 0.45, z, r, r * 0.75, r, rnd() * 6);
}
/** scatter shrubs inside a world polygon */
function shrubs(B, poly, n, y, rMin = 0.45, rMax = 0.85, cols) {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  let k = 0, tries = 0;
  while (k < n && tries++ < n * 40) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
    if (!pip(x, z, poly)) continue;
    const r = rMin + rnd() * (rMax - rMin);
    if (edgeDist(x, z, poly) < r * 0.8) continue;
    shrub(B, x, z, r, y, cols && cols[Math.floor(rnd() * cols.length)]);
    k++;
  }
}
function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
function edgeDist(x, z, p) {
  let d = 1e9;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ex = b[0] - a[0], ez = b[1] - a[1], l2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / l2));
    d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t));
  }
  return d;
}
/** black quad light pole with a lantern head (glows at night) */
function lightPole(B, ctx, x, z, y = 0.15) {
  put(B, M.metal, IRON, G.cyl, x, y + 0.3, z, 0.13, 0.6, 0.13);
  put(B, M.metal, IRON, G.cyl, x, y + 2.0, z, 0.055, 3.4, 0.055);
  put(B, M.metal, IRON, G.cyl, x, y + 3.75, z, 0.1, 0.12, 0.1);
  put(B, M.glow, '#ffe4b0', G.globe, x, y + 4.05, z, 0.19, 0.27, 0.19);
  put(B, M.metal, IRON, G.cone, x, y + 4.42, z, 0.26, 0.22, 0.26);
  put(B, M.metal, IRON, G.cyl6, x, y + 4.6, z, 0.03, 0.16, 0.03);
  ctx.colliders.addCircle(x, z, 0.16, y, y + 4.5, 8);
}
/** brick gate pier with granite base/cap, red NEU plate and a lantern on top (Speare Place entrance, w2_along) */
function pier(B, ctx, x, z, ry) {
  put(B, M.stone, '#bdb8ae', G.box, x, 0.2, z, 0.85, 0.4, 0.85, ry);
  put(B, M.brick, '#8e4a3a', G.box, x, 0.4 + 0.75, z, 0.72, 1.5, 0.72, ry);
  put(B, M.stone, '#c8c3b8', G.box, x, 1.98, z, 0.86, 0.16, 0.86, ry);
  const s = Math.sin(ry), c = Math.cos(ry);
  put(B, M.smooth, '#c8102e', G.box, x + s * 0.37, 1.45, z + c * 0.37, 0.34, 0.42, 0.03, ry);
  put(B, M.metal, IRON, G.cyl, x, 2.16, z, 0.12, 0.2, 0.12);
  put(B, M.glow, '#ffe4b0', G.box, x, 2.5, z, 0.3, 0.46, 0.3, ry);
  put(B, M.metal, IRON, G.cone, x, 2.82, z, 0.26, 0.2, 0.26);
  ctx.colliders.addBox(x, z, 0.85, 0.85, ry, 0, 2.9);
}
/** terracotta planter on a black base with shrubs + white flowers (roadway planters, e2_ne / w2_along) */
function planter(B, ctx, x, z, ry) {
  put(B, M.smooth, '#26241f', G.box, x, 0.08, z, 1.2, 0.16, 1.2, ry);
  put(B, M.smooth, '#c27c5c', G.box, x, 0.16 + 0.42, z, 1.05, 0.84, 1.05, ry);
  put(B, M.smooth, '#b06c4e', G.box, x, 0.16 + 0.86, z, 1.14, 0.06, 1.14, ry);
  shrub(B, x, z, 0.45, 0.9, '#3f5e34');
  for (let k = 0; k < 4; k++) put(B, M.smooth, '#eeeee6', G.shrub, x + Math.cos(k * 1.6) * 0.33, 1.05, z + Math.sin(k * 1.6) * 0.33, 0.14, 0.09, 0.14);
  ctx.colliders.addBox(x, z, 1.2, 1.2, ry, 0, 1.1);
}
/** curved red-brick retaining wall with a light concrete cap; optional round end post at the last point */
function brickWall(B, ctx, pts, { h = 0.6, t = 0.35, post = false } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const F = new Frame(pts[i], pts[i + 1]);
    if (F.len < 0.02) continue;
    B.box(M.brick, WALLBRICK, F, -0.02, F.len + 0.02, 0, h, -t / 2, t / 2, 'fb');
    B.box(M.stone, CAP, F, -0.04, F.len + 0.04, h, h + 0.1, -t / 2 - 0.05, t / 2 + 0.05, 'fbtd');
  }
  if (post) {
    const p = pts[pts.length - 1];
    put(B, M.brick, WALLBRICK, G.cyl, p[0], h / 2, p[1], 0.4, h, 0.4);
    put(B, M.stone, CAP, G.cyl, p[0], h + 0.07, p[1], 0.48, 0.14, 0.48);
    ctx.colliders.addCircle(p[0], p[1], 0.45, 0, h + 0.15, 10);
  }
  ctx.colliders.addPolyline(pts, 0, h + 0.1);
}
/** iron picket fence on a low granite base (north side of Speare Place, w2_north) */
function fence(B, ctx, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const F = new Frame(pts[i], pts[i + 1]);
    if (F.len < 0.2) continue;
    B.box(M.stone, '#b9b4aa', F, 0, F.len, 0, 0.32, -0.16, 0.16, 'ftblr');
    railing(B, F, 0.06, F.len - 0.06, 0.32, { w: 0, h: 1.05, step: 0.14, color: IRON });
    for (let u = 0; u <= F.len + 0.01; u += F.len / Math.max(1, Math.round(F.len / 2.4))) B.box(M.metal, IRON, F, u - 0.035, u + 0.035, 0.32, 1.45, -0.035, 0.035);
    ctx.colliders.addPolyline([pts[i], pts[i + 1]], 0, 1.4);
  }
}
/** park bench: wooden slats on black frames; ry = facing direction (local +z) */
function bench(B, ctx, x, z, ry, y = 0.15) {
  const s = Math.sin(ry), c = Math.cos(ry), at = (lx, lz) => [x + c * lx + s * lz, z - s * lx + c * lz];
  for (let i = 0; i < 4; i++) { const [px, pz] = at(0, 0.18 - i * 0.11); put(B, M.smooth, '#8a6f52', G.box, px, y + 0.45, pz, 1.8, 0.04, 0.08, ry); }
  for (let i = 0; i < 2; i++) { const [px, pz] = at(0, -0.25 - i * 0.02); put(B, M.smooth, '#8a6f52', G.box, px, y + 0.62 + i * 0.13, pz, 1.8, 0.09, 0.03, ry); }
  for (const lx of [-0.75, 0.75]) { const [px, pz] = at(lx, 0); put(B, M.metal, IRON, G.box, px, y + 0.38, pz, 0.05, 0.76, 0.55, ry); }
  ctx.colliders.addBox(x, z, 1.85, 0.6, ry, y, y + 0.85);
}
/** red Adirondack chair (lawn, e1_lawn) */
function chair(B, x, z, ry, y = 0.06) {
  const s = Math.sin(ry), c = Math.cos(ry), at = (lx, lz) => [x + c * lx + s * lz, z - s * lx + c * lz];
  const R = '#c8102e';
  { const [px, pz] = at(0, 0.05); put(B, M.smooth, R, G.box, px, y + 0.33, pz, 0.62, 0.05, 0.55, ry); }
  { const [px, pz] = at(0, -0.3); _q.setFromAxisAngle(_v.set(1, 0, 0), -0.35); const g = G.box.clone(); g.scale(0.62, 0.75, 0.05); g.applyQuaternion(_q); g.rotateY(ry); g.translate(px, y + 0.68, pz); B.geom(M.smooth, R, g); }
  for (const lx of [-0.36, 0.36]) { const [px, pz] = at(lx, 0.05); put(B, M.smooth, R, G.box, px, y + 0.3, pz, 0.08, 0.6, 0.6, ry); put(B, M.smooth, R, G.box, px, y + 0.58, pz, 0.12, 0.04, 0.66, ry); }
}

// ------------------------------------------------------------------------------------------------ build
export async function build(ctx) {
  _s = 7;
  const B = new Batch();

  // ===================================================================== Speare Place pedestrian street (asphalt)
  const bandUV = [
    [-1.5, 19.0], [8, 19.0], [16, 19.0], [21.5, 19.1], [23.6, 19.7], [24.6, 21.4],       // north edge west part
    [30.4, 21.4], [31.6, 19.8], [40, 19.5], [52, 19.3], [60, 19.2], [66, 18.9], [70.5, 18.4],
    [70.5, 11.6], [64, 12.6], [60, 13.0],                                                  // east end (Opera Place)
    [33.8, 13.0], [34.0, 12.2], [34.3, 8.0], [34.5, 5.8], [23.8, 5.8], [23.6, 8.0], [23.4, 12.2], [23.2, 13.0], // plaza bulge
    [-1.5, 13.0]];
  fill(B, M.roof, ASPH, UL(bandUV), 0.03);
  // stair-foot apron (brick) in front of Speare's commons terrace, with a granite edge to the asphalt
  const apron = UL([[22.6, 0.15], [36.0, 0.15], [35.2, 5.8], [23.2, 5.8]]);
  fill(B, M.brick, BRICK, apron, 0.12);
  sides(B, M.brick, BRICK, apron, 0, 0.12);
  curb(B, UL([[23.8, 5.8], [34.5, 5.8]]), { y0: 0, h: 0.15, t: 0.2 });

  // raised sidewalks (top 0.15) with granite curbs at the street edge
  const swN = UL([[-1.5, 19.0], [21.5, 19.1], [23.4, 19.6], [24.5, 21.3], [24.55, 21.9], [-1.5, 21.6]]);
  fill(B, M.roof, ASPH_SW, swN, 0.15); sides(B, M.roof, ASPH_SW, swN, 0, 0.15);
  curb(B, UL([[-1.5, 19.0], [21.5, 19.1], [23.4, 19.6], [24.5, 21.3]]), { y0: 0, h: 0.16, t: 0.2 });
  const swNE = UL([[30.4, 21.4], [31.6, 19.8], [40, 19.5], [55.5, 19.25], [55.5, 22.0], [31.0, 22.0]]);
  fill(B, M.roof, ASPH_SW, swNE, 0.15); sides(B, M.roof, ASPH_SW, swNE, 0, 0.15);   // asphalt pad (c_east)
  curb(B, UL([[30.4, 21.4], [31.6, 19.8], [40, 19.5], [55.5, 19.25]]), { y0: 0, h: 0.16, t: 0.2 });
  // brick plaza at the east path end with two granite block benches (e2_ne)
  const pzE = UL([[55.5, 19.25], [60, 19.2], [61.0, 19.15], [61.2, 24.5], [55.5, 24.5]]);
  fill(B, M.brick, BRICK, pzE, 0.15); sides(B, M.brick, BRICK, pzE, 0, 0.15);
  curb(B, UL([[55.5, 19.25], [61.0, 19.15]]), { y0: 0, h: 0.16, t: 0.2 });
  for (const u of [56.6, 59.6]) {
    const [x, z] = U(u, 23.4), ry = Math.atan2(N[0], N[1]);
    put(B, M.stone, '#a8a49c', G.box, x, 0.15 + 0.23, z, 2.0, 0.46, 0.55, ry); ctx.colliders.addBox(x, z, 2.0, 0.55, ry, 0.15, 0.61);
  }
  const swS1 = UL([[0.0, 11.0], [23.6, 11.0], [23.2, 13.0], [-1.5, 13.0], [-1.5, 11.6]]);
  const swS2 = UL([[34.2, 11.0], [62.0, 11.0], [60, 13.0], [33.8, 13.0]]);
  for (const s of [swS1, swS2]) { fill(B, M.brick, BRICK, s, 0.15); sides(B, M.brick, BRICK, s, 0, 0.15); }
  curb(B, UL([[-1.5, 13.0], [23.2, 13.0]]), { y0: 0, h: 0.16, t: 0.2 });
  curb(B, UL([[33.8, 13.0], [60, 13.0]]), { y0: 0, h: 0.16, t: 0.2 });

  // ===================================================================== drive to the Stetson East court
  // replaces stetson-east's former quad-side stub: 5 m asphalt, granite curbs, meets the court drive at the court line
  const drv = [U(27.9, 18.0), U(27.49, 27.18), STEM0];
  ribbon(B, M.roof, ASPH, drv, 5.0, 0.03, STEM_DIR);
  const dc = [U(27.75, 21.4), U(27.49, 27.18), STEM0];
  curb(B, offsetLine(dc, 2.55, STEM_DIR)); curb(B, offsetLine(dc, -2.55, STEM_DIR));

  // ===================================================================== south side (Speare frontage)
  // west bed (mulch + shrubs), concrete path to the Speare W-wing door, raised lawn behind a curved brick wall
  const bedSW = UL([[0.3, 0.3], [14.0, 0.3], [14.0, 7.5], [2.3, 7.5], [2.3, 10.95], [0.3, 10.95]]);
  fill(B, M.dark, MULCH, bedSW, 0.11);
  shrubs(B, bedSW, 16, 0.11);
  const bedSW2 = UL([[2.3, 9.5], [16.1, 9.5], [16.1, 10.95], [2.3, 10.95]]);
  fill(B, M.dark, MULCH, bedSW2, 0.11); shrubs(B, bedSW2, 7, 0.11, 0.35, 0.6);
  ribbon(B, M.smooth, CONC, UL([[1.3, 11.0], [1.3, 8.5], [15.0, 8.5], [15.0, 0.2]]), 1.8, 0.13);
  const wallW = smooth(UL([[16.2, 0.3], [16.2, 10.8], [21.0, 10.8], [22.9, 11.4], [23.7, 12.4]]), 2);
  const wallWE = smooth(UL([[23.7, 12.4], [23.3, 8.0], [22.9, 3.0], [22.7, 0.3]]), 2);
  const lawnW = [...wallW, ...wallWE.slice(1)];
  fill(B, M.smooth, LAWN, lawnW, 0.45);
  ctx.walkable.addFlat(lawnW, 0.45);
  brickWall(B, ctx, wallW, { post: true }); brickWall(B, ctx, wallWE);
  // east: raised lawn behind the mirrored curved wall, then a shrub bed to the Speare E wing
  const wallE = smooth(UL([[34.4, 12.4], [34.6, 8.0], [35.2, 3.0], [35.6, 0.3]]), 2);
  const wallEN = smooth(UL([[34.4, 12.4], [35.4, 11.3], [37.2, 10.8], [44.0, 10.8], [44.0, 0.3]]), 2);
  const lawnE = [...wallEN, ...wallE.slice().reverse().slice(0, -1)];
  fill(B, M.smooth, LAWN, lawnE, 0.45);
  ctx.walkable.addFlat(lawnE, 0.45);
  brickWall(B, ctx, wallE.slice().reverse(), { post: true }); brickWall(B, ctx, wallEN);
  const bedSE = UL([[44.4, 0.3], [59.8, 0.3], [59.8, 10.95], [44.4, 10.95]]);
  fill(B, M.dark, MULCH, bedSE, 0.11);
  shrubs(B, bedSE, 22, 0.11, 0.45, 0.9, ['#56713d', '#4c6838', '#8a7a34', '#7a5a2e', '#4f6b3c']);
  // foundation shrubs on the raised lawns along the walls of Speare
  for (let u = 17.2; u < 22.2; u += 1.2) shrub(B, ...U(u, 1.0), 0.55, 0.45, '#3f5e34');
  for (let u = 36.4; u < 43.5; u += 1.2) shrub(B, ...U(u, 1.0), 0.55, 0.45, '#3f5e34');

  // ===================================================================== north-west garden (Stetson W pavilion / Stetson E W wing)
  const nw = UL([[-24.7, 21.6], [24.55, 21.9], [24.6, 35.8], [17.83, 31.17], [-0.3, 31.24], [-0.3, 36.9], [-5.8, 36.85], [-24.7, 36.95]]);
  fill(B, M.smooth, LAWN2, nw, 0.06);
  const P = [
    [[-8.8, 21.6], [-0.8, 22.4], [6.2, 22.9], [6.15, 31.0]],                   // to the W-wing south door
    [[-16.5, 21.6], [-16.6, 27.2], [-10.7, 25.8], [-4.5, 23.6], [-0.8, 22.4]], // steps -> diagonal walk
    [[-24.6, 23.6], [-16.6, 27.2]],                                            // toward Stetson West
    [[-10.7, 25.8], [-7.6, 30.3], [-6.7, 34.0], [-5.8, 36.8]],                 // pavilion corner
    [[6.15, 26.5], [14.0, 26.0], [20.5, 28.6], [24.5, 30.0]],                  // along the wing end to the drive
  ];
  for (const p of P) ribbon(B, M.brick, BRICK, smooth(UL(p), 2), 2.2, 0.12);
  // shrub beds
  const bedsNW = [
    UL([[-23.5, 22.4], [-17.8, 22.4], [-17.8, 25.2], [-23.5, 24.0]]),
    UL([[-15.2, 22.4], [-9.8, 22.4], [-10.5, 24.6], [-15.2, 25.8]]),
    UL([[-7.5, 22.8], [-1.5, 23.4], [-3.5, 25.0], [-7.8, 27.0]]),
    UL([[0.5, 24.0], [5.0, 24.2], [5.0, 30.8], [0.5, 30.8]]),
    UL([[7.4, 24.0], [23.2, 23.0], [23.2, 25.8], [7.4, 25.0]]),
    UL([[7.4, 27.6], [14.0, 27.3], [17.0, 29.6], [7.4, 30.8]]),
    UL([[-23.6, 31.0], [-12.0, 31.0], [-9.5, 36.3], [-23.6, 36.3]]),
  ];
  for (const b of bedsNW) { fill(B, M.dark, MULCH, b, 0.1); shrubs(B, b, Math.max(3, Math.round(Math.abs(polyArea(b)) / 3.2)), 0.1, 0.45, 0.95, ['#3f5e34', '#4c6838', '#56713d', '#7a4a32', '#8a7a34']); }
  // fence on a granite base along the north sidewalk, gaps for the walks; gate piers at the street entrance
  fence(B, ctx, UL([[-0.2, 21.8], [5.0, 21.85]]));
  fence(B, ctx, UL([[7.4, 21.9], [23.8, 22.0]]));
  pier(B, ctx, ...U(-1.0, 21.9), Math.atan2(-T[0], -T[1]));
  pier(B, ctx, ...U(-0.9, 11.9), Math.atan2(-T[0], -T[1]));

  // ===================================================================== north-east lawn
  const bedNE = UL([[31.0, 22.0], [55.5, 22.0], [55.5, 24.3], [31.0, 24.3]]);
  fill(B, M.dark, MULCH, bedNE, 0.1);
  shrubs(B, bedNE, 18, 0.1, 0.4, 0.8, ['#3f5e34', '#56713d', '#6b7a3a', '#8a7a34']);
  curb(B, [bedNE[2], bedNE[3]], { y0: 0, h: 0.14, t: 0.15, color: '#bdb8ae' });
  const lawnNE = smooth(UL([[30.8, 24.3], [55.4, 24.3], [55.6, 30], [54.8, 35], [51.6, 38.4], [46, 40.6], [40, 41.3], [35, 40.8], [31.9, 39.3], [30.8, 33]]), 2, true);
  fill(B, M.smooth, LAWN, lawnNE, 0.06);
  put(B, M.smooth, '#4d6a36', new THREE.CircleGeometry(1.6, 20).rotateX(-Math.PI / 2), ...[U(37.5, 33.5)[0], 0.068, U(37.5, 33.5)[1]]);
  // the curving brick loop path (N and E sides of the lawn), from the court line to the street
  const loop = smooth(UL([[31.3, 40.4], [33.4, 42.0], [37.5, 42.7], [42.5, 42.4], [47.5, 41.4], [52.5, 39.4], [55.8, 36.2], [56.4, 31], [56.2, 25.5], [57.0, 21.8]]), 3);
  ribbon(B, M.brick, BRICK, loop, 2.3, 0.12);
  // bed between the loop and the east buildings
  const bedE = UL([[57.3, 25.0], [58.0, 25.0], [58.3, 44.0], [55.0, 41.0]]);
  fill(B, M.dark, MULCH, bedE, 0.1); shrubs(B, bedE, 6, 0.1, 0.4, 0.75);
  // bike racks (OSM bicycle_parking), bins, info totem, chairs
  {
    const rot = Math.atan2(T[0], T[1]);   // loops in the u-direction plane? -> bikes park along v; loop plane spans v
    for (let k = 0; k < 9; k++) {
      const [x, z] = U(37.2 + k * 0.95, 20.9);
      const g = G.torus.clone(); g.rotateY(Math.atan2(N[0], N[1]) + Math.PI / 2); g.translate(x, 0.15 + 0.5, z); B.geom(M.metal, '#9ea2a5', g);
      for (const s of [-0.36, 0.36]) put(B, M.metal, '#9ea2a5', G.cyl6, x + N[0] * s, 0.15 + 0.25, z + N[1] * s, 0.028, 0.5, 0.028);
    }
    const [rx, rz] = U(41, 20.9); ctx.colliders.addBox(rx, rz, 8.8, 0.9, Math.atan2(-T[1], T[0]), 0.15, 1.0);
    void rot;
  }
  for (const [u, col] of [[34.6, '#2f8a5c'], [35.4, '#2f8a5c'], [36.2, '#2a2a2b']]) {
    const [x, z] = U(u, 21.25), ry = Math.atan2(N[0], N[1]);
    put(B, M.smooth, col, G.box, x, 0.15 + 0.55, z, 0.7, 1.1, 0.7, ry);
    put(B, M.smooth, '#1d1e1f', G.box, x, 0.15 + 1.13, z, 0.74, 0.06, 0.74, ry);
    ctx.colliders.addBox(x, z, 0.72, 0.72, ry, 0.15, 1.3);
  }
  const S = new Signs(512, 256);
  {
    const [x, z] = U(46.8, 21.1), ry = Math.atan2(-N[0], -N[1]);   // faces the street (south)
    put(B, M.smooth, '#1f2021', G.box, x, 0.15 + 0.06, z, 0.95, 0.12, 0.45, ry);
    put(B, M.smooth, '#c9cbcc', G.box, x, 0.15 + 1.05, z, 0.8, 1.7, 0.36, ry);
    put(B, M.smooth, '#1f2021', G.box, x, 0.15 + 2.08, z, 0.82, 0.38, 0.38, ry);
    put(B, M.smooth, '#c8102e', G.box, x, 0.15 + 2.42, z, 0.84, 0.3, 0.4, ry);
    const F = new Frame(U(46.8 - 0.4, 21.1 - 0.19), U(46.8 + 0.4, 21.1 - 0.19));   // normal = -N (street side)
    const r = S.text('INFORMATION', { font: '600 48px Helvetica, Arial, sans-serif', fg: '#2b2b2b', bg: '#d8dadb', h: 64 });
    S.quad(B, F, 0.4, 0.15 + 0.4, 0.12, r, { w: 0.01 });
    const map = S.draw(120, 160, (g, x0, y0) => { g.fillStyle = '#f2f2ef'; g.fillRect(x0, y0, 120, 160); g.strokeStyle = '#9a9a96'; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x0 + 8, y0 + 12 + k * 16); g.lineTo(x0 + 112, y0 + 20 + k * 15); g.stroke(); } g.fillStyle = '#c8102e'; g.fillRect(x0 + 60, y0 + 70, 14, 14); });
    S.quad(B, F, 0.4, 0.15 + 0.9, 0.95, map, { w: 0.01, wm: 0.62 });
    ctx.colliders.addBox(x, z, 0.85, 0.45, ry, 0.15, 2.6);
  }
  for (const [u, v, a] of [[41.5, 30.5, 0.6], [42.6, 31.4, 0.1], [47.5, 33.0, -0.4], [36.0, 28.0, 2.6]]) chair(B, ...U(u, v), Math.atan2(N[0], N[1]) + a);
  // benches along the north sidewalk west part, and on the east brick plaza side
  for (const u of [10.5, 17.5]) bench(B, ctx, ...U(u, 21.15), Math.atan2(-N[0], -N[1]));

  // ===================================================================== trees (crown by crown from the ortho / panoramas)
  const trees = [
    [-19.5, 29.5, 4.2], [-12.5, 27.0, 4.0], [-3.5, 25.8, 4.4], [2.6, 27.5, 3.4], [10.0, 28.6, 3.8], [16.2, 24.2, 3.2], [-15.0, 33.5, 3.4],
    [3.0, 4.5, 3.4], [9.0, 5.0, 3.0], [12.2, 2.8, 2.6], [19.4, 6.5, 2.8],
    [38.5, 6.5, 3.0], [47.5, 6.0, 3.2], [54.5, 6.8, 3.4], [58.2, 2.6, 2.6],
    [33.8, 30.0, 3.3], [44.6, 27.4, 3.6], [50.6, 35.4, 3.0], [57.6, 30.0, 2.8], [57.8, 40.0, 2.8],
  ];
  // trees now come from streetscape/greenery (LiDAR species crowns) via the zone's opt-in flag below; the list stays as reference
  if (new URLSearchParams(globalThis.location?.search || '').has('quadtrees')) for (const [u, v, r] of trees) tree(B, ctx, ...U(u, v), r, v > 0 && v < 11 && ((u > 16 && u < 23) || (u > 35 && u < 44)) ? 0.45 : 0.06);

  // ===================================================================== light poles, planters
  for (const [u, v] of [[4.5, 12.0], [19.0, 12.0], [39.5, 12.0], [54.5, 12.0], [-12.0, 22.6], [1.5, 20.9], [15.0, 20.9], [33.0, 21.2], [52.5, 21.2], [44.0, 43.8], [56.8, 26.5]]) {
    lightPole(B, ctx, ...U(u, v), v > 22.2 ? 0.12 : 0.15);
  }
  for (const [u, v] of [[2.8, 18.4], [3.2, 15.2], [66.0, 14.6], [66.3, 17.6]]) planter(B, ctx, ...U(u, v), Math.atan2(N[0], N[1]));

  // ===================================================================== keep-out for streetscape scatter, label
  const zone = UL([[-25, -0.2], [62, -0.2], [62, 47], [40.13, 46.49], [17.83, 31.17], [-0.3, 31.2], [-0.3, 37], [-25, 37]]);
  zone.trees = 'greenery'; // greenery plants LiDAR crowns inside (opt-in)
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  ctx.siteKeepOut.push(zone, UL([[60, 10], [72, 10], [72, 20], [60, 20]]));
  label(ctx, { name: 'Speare–Stetson Quad', zh: '斯皮尔-斯泰森庭院', poly: zone, view: U(20, 16), look: U(40, 30), kind: 'area', priority: 1 });

  finish(ctx, B, 'speare-stetson-quad');
}

function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
