// roads-markings: pure 2D planning of road paint (no THREE; runs in node for testing).
// Inputs: planGround() result (roads with per-vertex curb offsets leftAt/rightAt, crossings, sidewalk ExPolygons).
// Output layers (ExPolygons {outer, holes} in metres [x, z]):
//   white / yellow  - lane lines, centre lines, crosswalks, stop bars, lettering, bike symbols (road level)
//   red             - bus/bike lane paint, Huntington crosswalk fill (road level)
//   green           - Columbus Ave cycle track paint (sidewalk level)
//   pads            - curb ramp aprons + tactile pads [{q: 4 corners, kind: 'apron'|'pad'}] (sidewalk level)
// Sources: BPDA 2023 ortho (straightened strips), BPDA groundplan Pave_Mrk_*, Mapillary 2026-11 panos (see notes.md).
import { opEx, toPath, orient, union, diff, ribbonPoly, dashes, segQuad, orientedRect, BoxGrid, pathsBBox, disc } from '../geom2d.js';
import { varOffsetLine } from '../plan.js';

const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const P = (q) => orient(toPath(q), true);

// ---------------------------------------------------------------- stroke font (unit box: x 0..1 across, y 0..1 along)
const GLYPH = {
  B: [[0, 0, 0, 1], [0, 1, 0.7, 1], [0.7, 1, 0.9, 0.85], [0.9, 0.85, 0.9, 0.65], [0.9, 0.65, 0.7, 0.5], [0, 0.5, 0.75, 0.5], [0.75, 0.5, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.8, 0], [0.8, 0, 0, 0]],
  U: [[0, 1, 0, 0.15], [0, 0.15, 0.2, 0], [0.2, 0, 0.8, 0], [0.8, 0, 1, 0.15], [1, 0.15, 1, 1]],
  S: [[1, 0.9, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.85], [0, 0.85, 0, 0.65], [0, 0.65, 0.15, 0.5], [0.15, 0.5, 0.85, 0.5], [0.85, 0.5, 1, 0.35], [1, 0.35, 1, 0.15], [1, 0.15, 0.85, 0], [0.85, 0, 0.15, 0], [0.15, 0, 0, 0.1]],
  O: [[0.15, 0, 0.85, 0], [0.85, 0, 1, 0.15], [1, 0.15, 1, 0.85], [1, 0.85, 0.85, 1], [0.85, 1, 0.15, 1], [0.15, 1, 0, 0.85], [0, 0.85, 0, 0.15], [0, 0.15, 0.15, 0]],
  N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  L: [[0, 1, 0, 0], [0, 0, 1, 0]],
  Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]],
  I: [[0.5, 0, 0.5, 1]],
  K: [[0, 0, 0, 1], [1, 1, 0, 0.45], [0.3, 0.6, 1, 0]],
  E: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0.5, 0.75, 0.5]],
  T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]],
  P: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0.8, 1, 1, 0.85], [1, 0.85, 1, 0.65], [1, 0.65, 0.8, 0.5], [0.8, 0.5, 0, 0.5]],
};

/** frame along a polyline: point + unit tangent at distance s */
function frameAt(pl, s) {
  let acc = 0;
  for (let k = 1; k < pl.length; k++) {
    const a = pl[k - 1], b = pl[k], L = dist2(a, b);
    if (L < 1e-6) continue;
    if (acc + L >= s || k === pl.length - 1) {
      const t = Math.min(1, Math.max(0, (s - acc) / L));
      return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] };
    }
    acc += L;
  }
  return null;
}
/** solid line split into <= step pieces (dashes() with a ~0 gap can stall on float rounding) */
function chunks(pl, step) {
  const out = [];
  for (let k = 1; k < pl.length; k++) {
    const a = pl[k - 1], b = pl[k], n = Math.max(1, Math.ceil(dist2(a, b) / step));
    for (let j = 0; j < n; j++) out.push([[a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], [a[0] + (b[0] - a[0]) * (j + 1) / n, a[1] + (b[1] - a[1]) * (j + 1) / n]]);
  }
  return out;
}
const plLen = (pl) => pl.reduce((s, p, k) => (k ? s + dist2(p, pl[k - 1]) : 0), 0);

/** local -> world: origin p, forward f (travel direction), right r = (-f.z, f.x) */
const L2W = (p, f) => (x, y) => [p[0] + -f[1] * x + f[0] * y, p[1] + f[0] * x + f[1] * y];

/** word(s) painted in a lane: lines[] read in travel direction (first line farthest), letter height h along road */
function lettering(out, p, f, lines, h = 2.4, w = 0.75, st = 0.16, lineGap = 1.4, gap = 0.25) {
  const W = L2W(p, f);
  lines.forEach((txt, li) => {
    const y0 = li * (h + lineGap) - ((lines.length - 1) * (h + lineGap)) / 2 - h / 2;
    const tw = txt.length * w + (txt.length - 1) * gap;
    [...txt].forEach((ch, ci) => {
      const x0 = -tw / 2 + ci * (w + gap);
      for (const [ax, ay, bx, by] of GLYPH[ch] || []) out.push(segQuad(W(x0 + ax * w, y0 + ay * h), W(x0 + bx * w, y0 + by * h), st));
    });
  });
}

/** bicycle symbol (MUTCD-ish, 1.8 m long) */
function bike(out, p, f) {
  const W = L2W(p, f), R = 0.36, st = 0.09;
  for (const cy of [-0.6, 0.6]) {
    const c = [];
    for (let k = 0; k <= 16; k++) c.push(W(Math.cos(k / 16 * Math.PI * 2) * R, cy + Math.sin(k / 16 * Math.PI * 2) * R));
    for (let k = 1; k < c.length; k++) out.push(segQuad(c[k - 1], c[k], st));
  }
  const seg = (a, b) => out.push(segQuad(W(...a), W(...b), st));
  // frame: rear hub -> pedals -> seat tube, top tube, down tube, fork, bars, saddle
  seg([0, -0.6], [0, -0.05]); seg([0, -0.05], [-0.08, 0.35]); seg([-0.08, 0.35], [0, 0.6]);
  seg([0, -0.05], [0.0, -0.25]); seg([0, -0.25], [-0.06, 0.32]);
  seg([-0.2, 0.42], [0.16, 0.42]); seg([-0.14, -0.3], [0.14, -0.3]);
}

/** bike symbol followed by two chevrons ahead (Huntington bike lanes, Mapillary 1711545483733730) */
function bikeChev(out, p, f) {
  bike(out, p, f);
  const W = L2W(p, f);
  for (const y of [1.6, 2.5]) { out.push(segQuad(W(-0.55, y), W(0, y + 0.55), 0.15)); out.push(segQuad(W(0, y + 0.55), W(0.55, y), 0.15)); }
}

/** lane-use arrow (travel direction f), ~4.5 m: kind S straight, L / R turn, B bike symbol + arrow ahead */
function arrow(out, p, f, kind = 'S') {
  const W = L2W(p, f);
  if (kind === 'B') {
    bike(out, [p[0] - f[0] * 1.2, p[1] - f[1] * 1.2], f);
    out.push(segQuad(W(0, 0.6), W(0, 1.9), 0.12));
    out.push([W(-0.3, 1.9), W(0.3, 1.9), W(0, 2.7)]);
    return;
  }
  if (kind === 'S') {
    out.push(segQuad(W(0, -2.2), W(0, 1.0), 0.18));
    out.push([W(-0.45, 1.0), W(0.45, 1.0), W(0, 2.3)]);
    return;
  }
  const t = kind === 'R' ? 1 : -1; // local +x = right of travel
  out.push(segQuad(W(0, -2.2), W(0, 0.3), 0.18));
  out.push(segQuad(W(0, 0.3), W(t * 0.35, 0.95), 0.18));
  out.push(segQuad(W(t * 0.35, 0.95), W(t * 0.75, 1.1), 0.18));
  out.push([W(t * 0.7, 0.6), W(t * 0.7, 1.6), W(t * 1.5, 1.1)]);
}

// ---------------------------------------------------------------- Huntington Ave profile (BPDA 2023 ortho strips)
// zones by x: station (Northeastern stop, no parking: bus/bike lane 0-4.9 m from curb), mfa (x < -330: dashed red
// blocks), else parking lane 0-2.5 m + bus/bike lane 2.5-6.0 m with red blocks.
// red bus/bike blocks measured on the BPDA 2023 ortho: centre (any point on the lane), length along the road
const HUNT_RED = [
  { c: [0, -64], len: 18 }, { c: [-51, -38.4], len: 20 }, { c: [-12.6, -29.4], len: 15 }, { c: [37.8, -57.5], len: 13 },
  { c: [112.4, -118.9], len: 17 }, { c: [64.7, -93.6], len: 17 }, { c: [116, -101], len: 10 },
  { c: [76, -78], len: 12 }, // campus side by the quad gateway: "BUS" lettering in owner photo 5
  { c: [-487, 228], len: 18 }, { c: [-440, 202], len: 18 },
];
// OSM crossings that sit off the painted crosswalk in the 2023 ortho: near = OSM hit point, to = ortho centre
const CROSS_FIX = [
  { near: [13.4, -67.2], to: [20.4, -72] }, // Huntington outbound at Forsyth St / Opera Pl (red stamped crosswalk)
  // Forsyth St ladder at z 128: the ortho band lies 0.2-0.65 m north of the OSM way (brightness profiles along both
  // kerbs and the centreline); 0.3 m keeps both region curb ramps (ground/surfaces.json osm@-67.8,127.1) inside the paint
  { near: [-73.5, 129.3], to: [-73.61, 129.02] },
];
// crossings the 2023 ortho shows painted but OSM lacks (line drawn curb to curb across the road centreline)
const XWALK_ADD = [
  [[120.3, 363.2], [136.5, 378.7]], // Columbus Ave NE leg at Melnea Cass / Ruggles St
  [[116, 394], [133.5, 381.4]], // Melnea Cass Blvd SE leg
  [[106.9, 383.9], [116.7, 393.3]], // Columbus Ave SW leg
];
// OSM crossings with no paint in the ortho / Mapillary: Museum Rd mouth at Huntington is a granite-sett apron
// (Mapillary 1123071553670904, ortho z-mfa) - no ladder, no stop bar, flush so no ramps
const XWALK_DROP = [[-464.7, 180.2]];
// green bike conflict box across the Columbus NE leg at Melnea (ortho c-melnea2)
const GREEN_ROAD = [[[125.8, 364.3], [128.3, 362.9], [131.1, 367.4], [128.6, 369.2]]];
// footprints standing on the cycle track: no paint under them (lamps-furniture: Ruggles T Bluebikes dock)
const GREEN_CUTS = [[[87.2, 401.5], [102.6, 384.0], [100.6, 382.3], [85.3, 399.7]]];
// Columbus Ave cycle-track paint zones on the NW sidewalk (bbox x0,z0,x1,z1): SW of Melnea, ISEC plaza front
const GREEN_ZONES = [[40, 370, 122, 440], [178, 250, 250, 306]];
// lane-use arrows / bike symbols measured on the BPDA 2023 ortho (z-g*, z-m3, z-f*, z-c1 crops): centre, rough
// heading (snapped to the nearest carriageway), kind S/L/R/B
const ARROWS = [
  // Huntington outbound approaching Gainsborough St
  { c: [229.2, -199.2], h: [-1, 1], k: 'S' }, { c: [233.6, -213.4], h: [-1, 1], k: 'S' },
  // Huntington inbound approaching Gainsborough St: right-turn arrows in the curb lane, straight in lane 2
  { c: [213.6, -167.8], h: [1, -1], k: 'R' }, { c: [205.6, -159], h: [1, -1], k: 'R' }, { c: [197.8, -159.6], h: [1, -1], k: 'S' },
  // Huntington outbound approaching Forsyth St: right-turn arrows between the red bus-lane blocks
  { c: [-99.95, -9.6], h: [-1, 1], k: 'R' }, { c: [-89.6, -15.9], h: [-1, 1], k: 'R' },
  // Huntington inbound approaching Forsyth St: left-turn lane by the reservation, straight in the curb lane
  { c: [-131.3, 36.6], h: [1, -1], k: 'L' }, { c: [-142, 42.2], h: [1, -1], k: 'L' },
  { c: [-152.8, 47.9], h: [1, -1], k: 'S' }, // (a 2nd straight arrow at (-135.9,44.4) lies outside the game's curb)
  // Columbus Ave SW-bound bike lane approaching Melnea: bike symbol + arrow
  { c: [133.2, 360.2], h: [-1, 1], k: 'B' }, { c: [145.6, 350.8], h: [-1, 1], k: 'B' },
];
// BUS STOP kerb stencils, only where the 2023 ortho shows them (placed.json stops checked on bsheet*.jpg crops):
// letter-block centres measured on the ortho; travel direction = -upstream of the stop; red = red box behind them
const BUS_STOP_MARKS = [
  // scope (streetscape lead r2 triage): campus stops only. None of them (41391 Opera Pl, 31391 / 91317 Gainsborough,
  // 61391 Forsyth Way) shows kerb text on the ortho; their red BUS ONLY boxes are HUNT_RED. Off-campus stencils seen
  // and not painted: 71317 Huntington @ Parker (-257.4,103)/(-252.6,100.8)/(-248.4,98.6), 71391 @ Louis Prang.
]
// paint is generated within FAR m of the campus focus (the map reaches ~1.4 km; beyond that it is sub-pixel anyway)
const FOCUS = [0, 150], FAR = 950;
const huntZone = (x) => (x < -330 ? 'mfa' : x > -75 && x < 57 ? 'station' : x > 225 ? 'east' : 'park');

export function planMarkings(data, plan, log = () => {}) {
  const T0 = Date.now();
  const roads = plan.roads;
  const out = { whiteLift: [], yellowLift: [], white: [], yellow: [], red: [], redLane: [], green: [], greenRoad: [], greenPath: [], pads: [] };
  const crossZones = [];
    const hits = [];
  const crossByRoad = new Map();

  // sidewalk index (for ramp placement)
  const swGrid = new BoxGrid(60);
  for (const ex of [...plan.sidewalk, ...(plan.sidewalkConc || [])]) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of ex.outer) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    swGrid.add({ minX: x0, minZ: z0, maxX: x1, maxZ: z1 }, ex);
  }
  const inRing = (pt, r) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > pt[1]) !== (r[j][1] > pt[1]) && pt[0] < (r[j][0] - r[i][0]) * (pt[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    }
    return c;
  };
  const onSidewalk = (pt) => {
    for (const ex of swGrid.query(pt[0], pt[1], pt[0], pt[1])) if (inRing(pt, ex.outer) && !ex.holes.some((h) => inRing(pt, h))) return true;
    return false;
  };

  // ---------------------------------------------------------------- crosswalks, stop bars, curb ramps
  const segInter = (a, b, c, d) => {
    const r1x = b[0] - a[0], r1z = b[1] - a[1], r2x = d[0] - c[0], r2z = d[1] - c[1];
    const den = r1x * r2z - r1z * r2x;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c[0] - a[0]) * r2z - (c[1] - a[1]) * r2x) / den;
    const u = ((c[0] - a[0]) * r1z - (c[1] - a[1]) * r1x) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return { t, u, p: [a[0] + r1x * t, a[1] + r1z * t] };
  };
  // road segment grid on the (possibly densified) road polylines
  const segIdx = new BoxGrid(40);
  roads.forEach((rd, i) => {
    for (let k = 1; k < rd.pts.length; k++) {
      const a = rd.pts[k - 1], b = rd.pts[k];
      segIdx.add({ minX: Math.min(a[0], b[0]), minZ: Math.min(a[1], b[1]), maxX: Math.max(a[0], b[0]), maxZ: Math.max(a[1], b[1]) }, { i, k });
    }
  });
  // west-campus street pass (ground/region.js): crosswalks the 2023 ortho shows that OSM lacks. They are painted along
  // their own line (skewed to the road where the ortho band is) and without stop bars (none in the ortho there)
  const REGX = ((plan.region && plan.region.xwalks) || []).map((x) => ({ p: x.p, reg: true }));
  for (const cr of [...(plan.crossings || []), ...XWALK_ADD.map((p) => ({ p })), ...REGX]) {
    for (let k = 1; k < cr.p.length; k++) {
      const a = cr.p[k - 1], b = cr.p[k];
      const cand = segIdx.query(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]));
      for (const { i, k: sk } of cand) {
        const rd = roads[i];
        if ((rd.t === 'service' && rd.W < 6) || rd.t === 'living_street') continue;
        if (Math.hypot(a[0] - FOCUS[0], a[1] - FOCUS[1]) > FAR + 100) continue;
        const h = segInter(a, b, rd.pts[sk - 1], rd.pts[sk]);
        if (!h) continue;
        if (XWALK_DROP.some((d) => dist2(d, h.p) < 4)) continue;
        const list = crossByRoad.get(i) || [];
        if (list.some((q) => dist2(q, h.p) < 5)) continue;
        list.push(h.p); crossByRoad.set(i, list);
        const fx = CROSS_FIX.find((f) => dist2(f.near, h.p) < 3);
        if (fx) { // slide along the road to the ortho position
          const A = rd.pts[sk - 1], Bp = rd.pts[sk], L = dist2(A, Bp), ux = (Bp[0] - A[0]) / L, uz = (Bp[1] - A[1]) / L;
          const d = (fx.to[0] - h.p[0]) * ux + (fx.to[1] - h.p[1]) * uz;
          h.p = [h.p[0] + ux * d, h.p[1] + uz * d];
        }
        hits.push({ rd, i, k: sk, p: h.p, cd: [(b[0] - a[0]) / dist2(a, b), (b[1] - a[1]) / dist2(a, b)], reg: !!cr.reg });
      }
    }
  }
  const perRoad = new Map(); // road index -> {W:[],Y:[],R:[]} raw quads, clipped to its own ribbon later
  const bucket = (i) => { let b = perRoad.get(i); if (!b) perRoad.set(i, (b = { W: [], Y: [], R: [], X: [], C: [], RC: [], RL: [] })); return b; };
  for (const h of hits) {
    const { rd, p: [cx, cz] } = h;
    const a = rd.pts[h.k - 1], b = rd.pts[h.k];
    const L = dist2(a, b), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, rx = -uz, rz = ux;
    const left = Math.max(rd.leftAt[h.k - 1], rd.leftAt[h.k]), right = Math.max(rd.rightAt[h.k - 1], rd.rightAt[h.k]);
    const hunt = rd.name === 'Huntington Avenue';
    const major = rd.major || rd.cw >= 10;
    const style = hunt ? 'hunt' : major ? 'ladder' : 'continental';
    const CW = hunt ? 4.0 : major ? 3.6 : 3.0;
    const B = bucket(h.i);
    const lo = -left - 0.3, hi = right + 0.3;
    // point at offset o across the road on the crossing line (region crosswalks follow their skew, others run square)
    const cdr0 = h.cd[0] * rx + h.cd[1] * rz, skw = h.reg && Math.abs(cdr0) >= 0.5 ? (h.cd[0] * ux + h.cd[1] * uz) / cdr0 : 0;
    const at = (o) => [cx + rx * o + ux * o * skw, cz + rz * o + uz * o * skw];
    if (style === 'hunt') {
      // red stamped crosswalk between two white edge lines (ortho: Forsyth/Opera Pl, Gainsborough)
      for (const s of [-1, 1]) {
        const ox = cx + ux * s * (CW / 2 - 0.15), oz = cz + uz * s * (CW / 2 - 0.15);
        B.C.push(segQuad([ox + rx * lo, oz + rz * lo], [ox + rx * hi, oz + rz * hi], 0.3));
      }
      B.RC.push(orientedRect(cx + rx * (lo + hi) / 2, cz + rz * (lo + hi) / 2, ux, uz, CW / 2 - 0.32, (hi - lo) / 2));
    } else {
      for (let o = lo + 0.3; o < hi; o += 1.2) { const q = at(o); B.C.push(orientedRect(q[0], q[1], ux, uz, CW / 2 - (style === 'ladder' ? 0.35 : 0), 0.3)); }
      if (style === 'ladder') for (const s of [-1, 1]) {
        const ox = ux * s * (CW / 2 - 0.15), oz = uz * s * (CW / 2 - 0.15), q0 = at(lo), q1 = at(hi);
        B.C.push(segQuad([q0[0] + ox, q0[1] + oz], [q1[0] + ox, q1[1] + oz], 0.3));
      }
    }
    // stop bars
    const stopD = CW / 2 + 1.2;
    const span = (dsn) => {
      if (rd.dual) return rd.dual.side > 0 ? [-left, Math.min(right, -left + rd.cw)] : [Math.max(-left, right - rd.cw), right];
      if (rd.oneway) return [-left, right];
      const c0 = (right - left) / 2;
      return dsn > 0 ? [c0, right] : [-left, c0];
    };
    if (rd.t !== 'service' && !h.reg) for (const dsn of rd.oneway ? [rd.rev ? -1 : 1] : [1, -1]) {
      const [o0, o1] = span(dsn);
      const bx = cx - ux * dsn * stopD, bz = cz - uz * dsn * stopD;
      B.C.push(segQuad([bx + rx * (o0 + 0.3), bz + rz * (o0 + 0.3)], [bx + rx * (o1 - 0.3), bz + rz * (o1 - 0.3)], 0.45));
    }
    crossZones.push({ paths: [P(orientedRect(cx, cz, ux, uz, stopD + 0.8 + Math.abs(skw) * (Math.max(left, right) + 2), Math.max(left, right) + 2))] });
    // curb ramps: where the crossing meets each curb (outer sides only on dual carriageways)
    const cdr = h.cd[0] * rx + h.cd[1] * rz;
    if (Math.abs(cdr) < 0.3) continue;
    for (const side of [-1, 1]) {
      if (rd.dual && side === (rd.dual.side > 0 ? 1 : -1)) continue; // reservation side
      const off = side > 0 ? right : -left;
      const t = off / cdr;
      const ex = cx + h.cd[0] * t, ez = cz + h.cd[1] * t; // curb point on the crossing line
      const nx = rx * side, nz = rz * side; // outward (toward sidewalk)
      const probe = [ex + nx * 1.2, ez + nz * 1.2];
      if (!onSidewalk(probe)) continue;
      if (plan.region && plan.region.inCM(ex + nx * 0.6, ez + nz * 0.6)) continue; // real ramp + pad there (region.js)
      const hw = Math.min(CW / 2, 1.5);
      const ctr = (d0, d1) => [ex + nx * (d0 + d1) / 2, ez + nz * (d0 + d1) / 2];
      const rect = (d0, d1, w) => { const [qx, qz] = ctr(d0, d1); return orientedRect(qx, qz, ux, uz, w, (d1 - d0) / 2); };
      out.pads.push({ q: rect(0.22, 1.9, hw + 0.45), kind: 'apron' });
      out.pads.push({ q: rect(0.25, 0.86, hw), kind: 'pad', red: hunt });
    }
  }
  log(`crossings ${hits.length} ${Date.now() - T0} ms`);
  const zoneGrid = new BoxGrid(100);
  for (const z of crossZones) zoneGrid.add(pathsBBox(z.paths), z);

  // ---------------------------------------------------------------- lane lines per road
  roads.forEach((rd, i) => {
    const tr = Date.now();
    try { laneRoad(rd, i); } finally { if (Date.now() - tr > 300) log(`slow road ${rd.name} ${Date.now() - tr} ms`); }
  });
  function laneRoad(rd, i) {
    if (rd.t === 'service' || rd.t === 'living_street' || rd.cw < 6) return;
    if (!rd.pts.some((p) => Math.hypot(p[0] - FOCUS[0], p[1] - FOCUS[1]) < FAR)) return; // triangle budget: campus +- ~1 km
    const len = plLen(rd.pts);
    if (len < 8) return;
    const B = bucket(i);
    const n = rd.pts.length;
    const line = (offs, w, list, dash = null, keep = null) => {
      const pl = varOffsetLine(rd.pts, Array.isArray(offs) ? offs : rd.pts.map(() => offs));
      const pieces = dash ? dashes(pl, dash[0], dash[1], dash[2] || 0) : chunks(pl, 4);
      for (const [p0, p1] of pieces) {
        if (keep && !keep([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2])) continue;
        list.push(segQuad(p0, p1, w));
      }
      return pl;
    };
    const residential = rd.t === 'residential' || rd.t === 'unclassified';
    if (rd.name === 'Huntington Avenue' && rd.dual) {
      const s = rd.dual.side > 0 ? -1 : 1; // outer curb side (right positive)
      // lane lines follow the calibrated (unfixed) curb so local curb fixes (CURB_FIX) don't bend them
      const curb = rd.pts.map(() => (s > 0 ? rd.right : rd.left));
      const at = (d) => curb.map((c) => s * (c - d));
      const outbound = rd.pts[rd.pts.length - 1][0] < rd.pts[0][0];
      // owner photo 5 (2026-12-20): on the campus (south, inbound) side along Krentzman Quad / Dodge Hall there is no
      // parking lane: one travel lane by the reservation and a continuous red BUS lane at the curb (bike symbols)
      const zn = (p) => { const z = huntZone(p[0]); return z === 'park' && !outbound && p[0] < 125 ? 'station' : z; };
      // travel direction for symbols: right-hand traffic -> outer lane on the right of travel
      const fdir = s > 0 ? 1 : -1;
      line(at(2.5), 0.12, B.W, null, (p) => ['park', 'mfa'].includes(zn(p)));
      line(at(6.0), 0.12, B.W, [3, 3], (p) => ['park', 'mfa'].includes(zn(p)));
      line(at(4.9), 0.15, B.W, [3, 3], (p) => zn(p) === 'station');
      if (rd.cw > 11) line(at(6.0 + 3.4), 0.12, B.W, [3, 9], (p) => zn(p) === 'east');
      // red paint: solid blocks at the real positions (bus stops, ortho 2023) with lettering; MFA outbound = dashed
      // red blocks 4.5 m / 9 m with bike symbols in the gaps (ortho a-hunt-mfa); bike symbols every ~60 m elsewhere
      const mid = (z) => (z === 'station' ? [0.3, 4.6] : [2.65, 5.85]);
      const plS = varOffsetLine(rd.pts, at(2.45)), plP = varOffsetLine(rd.pts, at(4.25));
      const block = (sAl, blockLen, z, letters) => {
        const [d0, d1] = mid(z);
        const pl = z === 'station' ? plS : plP;
        const a0 = frameAt(pl, sAl - blockLen / 2), a1 = frameAt(pl, sAl + blockLen / 2);
        if (!a0 || !a1) return;
        const f = [a1.p[0] - a0.p[0], a1.p[1] - a0.p[1]], fl = Math.hypot(f[0], f[1]); if (fl < 1) return;
        const fu = [f[0] / fl, f[1] / fl];
        const c = [(a0.p[0] + a1.p[0]) / 2, (a0.p[1] + a1.p[1]) / 2];
        B.R.push(orientedRect(c[0], c[1], fu[0], fu[1], fl / 2, (d1 - d0) / 2));
        if (letters) lettering(B.X, c, [fu[0] * fdir, fu[1] * fdir], letters, 2.0, 0.7, 0.15);
      };
      // project explicit blocks onto this carriageway
      const sOf = (c) => {
        let best = null, acc = 0;
        for (let k = 1; k < rd.pts.length; k++) {
          const a = rd.pts[k - 1], b = rd.pts[k], L = dist2(a, b); if (L < 1e-6) continue;
          const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / (L * L)));
          const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const side = ((c[0] - q[0]) * -(b[1] - a[1]) + (c[1] - q[1]) * (b[0] - a[0])) / L; // right positive
          const d = dist2(c, q);
          if (!best || d < best.d) best = { d, s: acc + t * L, side };
          acc += L;
        }
        return best;
      };
      {
        const plA = { station: varOffsetLine(rd.pts, at(0.25)), park: varOffsetLine(rd.pts, at(2.6)) };
        const plB = { station: varOffsetLine(rd.pts, at(4.82)), park: varOffsetLine(rd.pts, at(5.92)) };
        for (const z of ['station']) {
          const A = plA[z], Bq = plB[z];
          for (let k = 1; k < A.length; k++) {
            const m = Math.max(1, Math.ceil(dist2(rd.pts[k - 1], rd.pts[k]) / 4));
            const lerp = (P0, P1, t) => [P0[0] + (P1[0] - P0[0]) * t, P0[1] + (P1[1] - P0[1]) * t];
            for (let j = 0; j < m; j++) {
              const a0 = lerp(A[k - 1], A[k], j / m), a1 = lerp(A[k - 1], A[k], (j + 1) / m);
              if (zn(a0) !== z) continue;
              B.RL.push([a0, a1, lerp(Bq[k - 1], Bq[k], (j + 1) / m), lerp(Bq[k - 1], Bq[k], j / m)]);
            }
          }
        }
      }
      for (const bl of HUNT_RED) {
        const r = sOf(bl.c);
        if (!r || r.d > 8 || s * r.side < -1 || r.s < 3 || r.s > len - 3) continue;
        const z = zn(bl.c);
        block(r.s, bl.len, z, z === 'station' && bl.c[0] < 57 ? ['BIKE', 'ONLY'] : ['BUS', 'ONLY']);
      }
      for (let sAl = 10; sAl < len - 10; sAl += 4.5) {
        const fr = frameAt(rd.pts, sAl), z = zn(fr.p);
        if (z === 'mfa' && outbound) {
          // dashed red only east of the Louis Prang stop box (2023 ortho v-mfaw: plain lanes west of x -572, X boxes)
          if (Math.round(sAl / 4.5) % 2 === 0) { if (fr.p[0] > -572) block(sAl, 4.5, z, null); }
          else if (Math.round(sAl / 4.5) % 4 === 1) { const b2 = frameAt(plP, sAl); if (b2) bikeChev(B.X, b2.p, [b2.u[0] * fdir, b2.u[1] * fdir]); }
        } else if (z !== 'east' && Math.round(sAl / 4.5) % 14 === 7 && !HUNT_RED.some((bl) => dist2(bl.c, fr.p) < bl.len / 2 + 14)) {
          const b2 = frameAt(z === 'station' ? plS : plP, sAl); if (b2) bikeChev(B.X, b2.p, [b2.u[0] * fdir, b2.u[1] * fdir]);
        }
      }
    } else if (rd.dual) {
      const s = rd.dual.side; const outer = rd.cwOuter, cw = rd.cw;
      const innerEdge = s > 0 ? -outer + cw : outer - cw;
      const outerEdge = s > 0 ? -outer : outer;
      const toward = s > 0 ? 1 : -1;
      line(innerEdge - toward * 0.35, 0.12, B.Y);
      const park = cw >= 9.5 ? 2.4 : 0;
      const usable = cw - park - 0.5;
      const lanes = Math.max(1, Math.floor(usable / 3.1));
      const lw = usable / lanes;
      const start = innerEdge - toward * 0.5;
      for (let k = 1; k < lanes; k++) line(start - toward * k * lw, 0.12, B.W, [3, 9]);
      if (park) line(outerEdge + toward * park, 0.12, B.W);
    } else if (!rd.oneway) {
      const c0 = (rd.right - rd.left) / 2;
      const cw = rd.cw;
      const forsyth = rd.name === 'Forsyth Street' && rd.pts.every((p) => p[1] > 15);
      if (forsyth) {
        // rebuilt Forsyth St, straightened 2023 ortho strip (strip-forsyth): bike-lane lines 1.95 m off the east curb
        // and 2.1 m off the west curb, double yellow centred between them (0.9-1.0 m west of the OSM centreline).
        // Bike symbols only in the west (southbound) lane, 0.9 m off the curb: ortho s~52 m from Huntington,
        // Mapillary 1148047130948716 (symbol by the west curb)
        const wl = -rd.left + 1.95, wr = rd.right - 2.1, cy = (wl + wr) / 2;
        line(cy - 0.15, 0.11, B.Y); line(cy + 0.15, 0.11, B.Y);
        line(wr, 0.13, B.W); line(wl, 0.13, B.W);
        const pl = varOffsetLine(rd.pts, rd.pts.map(() => rd.right - 0.9));
        const first = dist2(rd.pts[0], [-111.8, 23.3]) < 1 ? 52 : 32;
        for (let sAl = first; sAl < len - 8; sAl += 45) { const fr = frameAt(pl, sAl); if (fr) arrow(B.X, fr.p, fr.u, 'B'); }
      } else if (rd.name === 'Leon Street' && rd.pts.some((p) => dist2(p, [-163.7, 382.4]) < 1)) {
        // Leon St along Ryder Hall (way through the Ryder Lot entrance node): double yellow on the carriageway centre from
        // south of the ENTER/ONLY stencils (z ~367) to the Ruggles St stop bar (BPDA 2023 ortho; Mapillary 2930600660606347)
        const keep = (p) => p[1] > 367 && p[1] < 405;
        line(c0 - 0.15, 0.11, B.Y, null, keep); line(c0 + 0.15, 0.11, B.Y, null, keep);
      } else if (!(residential && cw < 10.5)) {
        line(c0 - 0.15, 0.11, B.Y); line(c0 + 0.15, 0.11, B.Y);
        const park = cw >= 13 ? 2.4 : 0;
        const half = cw / 2 - park;
        const lanes = Math.max(1, Math.floor(half / 3.1));
        const lw = half / lanes;
        for (const sgn of [-1, 1]) {
          for (let k = 1; k < lanes; k++) line(c0 + sgn * k * lw, 0.12, B.W, [3, 9]);
          if (park && rd.major) line(c0 + sgn * half, 0.12, B.W);
        }
      }
    } else {
      const cw = rd.cw;
      if (cw >= 6.5 && !(residential && cw < 9)) {
        const park = cw >= 11 ? 4.8 : cw >= 8.5 ? 2.4 : 0;
        const usable = cw - park;
        const lanes = Math.max(1, Math.floor(usable / 3.1));
        const lw = usable / lanes;
        const start = -rd.left + (park >= 4.8 ? 2.4 : 0);
        for (let k = 1; k < lanes; k++) line(start + k * lw, 0.12, B.W, [3, 9]);
        if (park && rd.major) {
          if (park >= 4.8) line(-rd.left + 2.4, 0.12, B.W);
          line(rd.right - 2.4, 0.12, B.W);
        }
      }
    }
    // Columbus Ave by ISEC / EXP: green two-way cycle track on the NW sidewalk (2023 ortho)
    if (rd.name === 'Columbus Avenue') {
      const a = rd.pts[0], b = rd.pts[n - 1];
      const rx = -(b[1] - a[1]), rz = b[0] - a[0];
      const side = rx * -1 + rz * -1 > 0 ? 1 : -1; // side whose normal points NW
      const rect = ([x0, z0, x1, z1]) => P([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
      const touches = ([x0, z0, x1, z1]) => rd.pts.some((p) => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1);
      if (touches(GREEN_ZONES[0])) { // SW of Melnea: green strip 0.7-2.7 m behind the NW curb, on the sidewalk
        const o0 = side > 0 ? rd.right + 0.7 : -rd.left - 0.7, o1 = side > 0 ? rd.right + 2.7 : -rd.left - 2.7;
        const strip = opEx('inter', [P(varRibbonSide(rd.pts, o0, o1))], [rect(GREEN_ZONES[0])]).ex.map((e) => P(e.outer));
        if (strip.length) out.green.push(...opEx('diff', opEx('inter', strip, swPaths(rd.bb)).paths, GREEN_CUTS.map(P)).ex);
      }
      if (touches(GREEN_ZONES[1]) && rd.t === 'primary') { // ISEC plaza: two-way track 13.6-16.0 m NW of the centreline
        const strip = opEx('inter', [P(varRibbonSide(rd.pts, side * 13.6, side * 16.0))], [rect(GREEN_ZONES[1])]).ex.map((e) => P(e.outer));
        const paths = [];
        for (const ex of plan.path || []) if (ex.outer.some(([x, z]) => x > 170 && x < 260 && z > 240 && z < 315)) { paths.push(P(ex.outer)); for (const h of ex.holes) paths.push(orient(toPath(h), false)); }
        if (strip.length && paths.length) out.greenPath.push(...opEx('inter', strip, paths).ex);
      }
    }
  }
  function varRibbonSide(pts, o0, o1) {
    const A = varOffsetLine(pts, pts.map(() => o0)), Bq = varOffsetLine(pts, pts.map(() => o1));
    return A.concat(Bq.reverse());
  }
  function swPaths(bb) {
    const r = [];
    for (const ex of swGrid.query(bb.minX - 5, bb.minZ - 5, bb.maxX + 5, bb.maxZ + 5)) { r.push(P(ex.outer)); for (const h of ex.holes) r.push(orient(toPath(h), false)); }
    return r;
  }

  log(`lanes ${Date.now() - T0} ms`);
  // Speare Place mouth (north lead, compare-speare-place-entry.png): yellow hatched no-parking box on the asphalt,
  // north side of the road end at (-87.2,-106.6)
  {
    const rd = roads.find((r) => r.name === 'Speare Place' && r.pts.some((p) => dist2(p, [-87.2, -106.6]) < 1));
    if (rd) {
      const n = rd.pts.length, endAtLast = dist2(rd.pts[n - 1], [-87.2, -106.6]) < 1;
      const a = endAtLast ? rd.pts[n - 2] : rd.pts[1], e = endAtLast ? rd.pts[n - 1] : rd.pts[0];
      const L = dist2(a, e), ux = (e[0] - a[0]) / L, uz = (e[1] - a[1]) / L; // toward the mouth
      const nx = uz, nz = -ux; // left of travel toward the mouth = north side here
      const side = endAtLast ? rd.leftAt[n - 1] : rd.rightAt[0];
      const Q = (s, o) => [e[0] - ux * s + nx * o, e[1] - uz * s + nz * o];
      const s0 = 1.5, s1 = 7.5, o0 = side - 2.6, o1 = side - 0.35;
      const B = bucket(roads.indexOf(rd));
      const box = [Q(s0, o0), Q(s1, o0), Q(s1, o1), Q(s0, o1)];
      for (let k = 0; k < 4; k++) B.Y.push(segQuad(box[k], box[(k + 1) % 4], 0.12));
      const hatch = [];
      for (let s = s0 - 3; s < s1; s += 1.0) hatch.push(segQuad(Q(s, o0), Q(s + 2.2, o1), 0.12));
      B.Y.push(...opEx('inter', hatch.map(P), [P(box)]).ex.map((x) => x.outer));
    }
  }

  // lane-use arrows: snap to the nearest carriageway containing the point, heading along it (sign from h)
  for (const a of ARROWS) {
    let best = null;
    roads.forEach((r, ri) => {
      if (r.t === 'service' || !r.bb || a.c[0] < r.bb.minX - 20 || a.c[0] > r.bb.maxX + 20 || a.c[1] < r.bb.minZ - 20 || a.c[1] > r.bb.maxZ + 20) return;
      for (let k = 1; k < r.pts.length; k++) {
        const p0 = r.pts[k - 1], p1 = r.pts[k], L = dist2(p0, p1); if (L < 1e-6) continue;
        const ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L;
        const t = Math.max(0, Math.min(L, (a.c[0] - p0[0]) * ux + (a.c[1] - p0[1]) * uz));
        const side = (a.c[0] - p0[0]) * -uz + (a.c[1] - p0[1]) * ux; // right positive
        const d = dist2(a.c, [p0[0] + ux * t, p0[1] + uz * t]);
        const inside = side > -r.leftAt[k] - 0.5 && side < r.rightAt[k] + 0.5;
        if (inside && (!best || d < best.d)) best = { d, ri, u: [ux, uz] };
      }
    });
    if (!best) { log(`arrow ${a.c} has no road`); continue; }
    const sg = best.u[0] * a.h[0] + best.u[1] * a.h[1] >= 0 ? 1 : -1;
    arrow(bucket(best.ri).X, a.c, [best.u[0] * sg, best.u[1] * sg], a.k);
  }
  out.greenRoad.push(...opEx('union', GREEN_ROAD.map(P), []).ex);
  // BUS STOP stencils (+ red box), assigned to the nearest road like the arrows
  for (const bs of BUS_STOP_MARKS) {
    const f = [-bs.up[0], -bs.up[1]];
    const c0 = bs.c[1];
    let best = null;
    roads.forEach((r, ri) => {
      if (r.t === 'service' || !r.bb || c0[0] < r.bb.minX - 20 || c0[0] > r.bb.maxX + 20 || c0[1] < r.bb.minZ - 20 || c0[1] > r.bb.maxZ + 20) return;
      for (let k = 1; k < r.pts.length; k++) {
        const p0 = r.pts[k - 1], p1 = r.pts[k], L = dist2(p0, p1); if (L < 1e-6) continue;
        const ux = (p1[0] - p0[0]) / L, uz = (p1[1] - p0[1]) / L, t = Math.max(0, Math.min(L, (c0[0] - p0[0]) * ux + (c0[1] - p0[1]) * uz));
        const side = (c0[0] - p0[0]) * -uz + (c0[1] - p0[1]) * ux, d = dist2(c0, [p0[0] + ux * t, p0[1] + uz * t]);
        if (side > -r.leftAt[k] - 0.5 && side < r.rightAt[k] + 0.5 && (!best || d < best.d)) best = { d, ri };
      }
    });
    if (!best) { log(`bus stop ${bs.id} has no road`); continue; }
    const Bk = bucket(best.ri);
    for (const c of bs.c) lettering(Bk.X, c, f, ['BUS', 'STOP'], 0.55, 0.26, 0.07, 0.25, 0.07);
    if (bs.red) {
      const { a, b } = bs.red, L = dist2(a, b), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
      Bk.R.push(orientedRect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ux, uz, L / 2, 1.3));
    }
  }

  // "DON'T BLOCK THE BOX" X boxes on Huntington in front of Engine 37 (2023 ortho), white, clipped to the asphalt
  for (const box of [[[-587.2, 274], [-571.2, 265.2], [-568, 271.2], [-584, 279.6]], [[-595.2, 257.6], [-580, 250], [-576.8, 253.2], [-593.6, 262.4]]]) {
    const c = [(box[0][0] + box[2][0]) / 2, (box[0][1] + box[2][1]) / 2];
    const segD = (r) => Math.min(...r.pts.slice(1).map((b, k) => { const a = r.pts[k], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / L2));
      return dist2(c, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }));
    const rd = roads.filter((r) => r.name === 'Huntington Avenue').sort((a, b) => segD(a) - segD(b))[0];
    if (!rd) continue;
    const Bk = bucket(roads.indexOf(rd));
    for (let k = 0; k < 4; k++) Bk.C.push(segQuad(box[k], box[(k + 1) % 4], 0.2));
    Bk.C.push(segQuad(box[0], box[2], 0.2), segQuad(box[1], box[3], 0.2));
  }

  // ---------------------------------------------------------------- clip per road: own ribbon minus crossing roads / zones
  for (const [i, Bk] of perRoad) {
    const rd = roads[i];
    const bb = rd.bb;
    const mask = [];
    for (const o of roads) {
      if (o === rd || !o.bb) continue;
      if (o.bb.maxX < bb.minX || o.bb.minX > bb.maxX || o.bb.maxZ < bb.minZ || o.bb.minZ > bb.maxZ) continue;
      if (o.name && rd.name && o.name === rd.name) continue;
      if (o.t === 'service' && o.W < 7) continue;
      if (!o.name || !rd.name) {
        const ends = [rd.pts[0], rd.pts[rd.pts.length - 1]], oends = [o.pts[0], o.pts[o.pts.length - 1]];
        if (o.t === rd.t && ends.some((e) => oends.some((f) => dist2(e, f) < 0.2))) continue;
      }
      mask.push(P(ribbonPoly(o.pts, o.left + 1.2, o.right + 1.2, o.capS, o.capE)));
    }
    const zmask = mask.slice();
    for (const z of zoneGrid.query(bb.minX, bb.minZ, bb.maxX, bb.maxZ)) zmask.push(...z.paths);
    // lane paint (W/Y/X) avoids crossing roads and crosswalk zones; crosswalk pieces only clip to the own ribbon
    const own = rd.paths;
    const split = (list) => list.map(P);
    if (Bk.W.length || Bk.X.length) {
      if (Bk.W.length) out.white.push(...opEx('inter', diff(union(split(Bk.W)), zmask), own).ex);
      if (Bk.X.length) out.white.push(...opEx('inter', diff(union(split(Bk.X)), mask), own).ex);
    }
    if (Bk.Y.length) out.yellow.push(...opEx('inter', diff(union(split(Bk.Y)), rd.name === 'Speare Place' ? [] : zmask), own).ex);
    if (Bk.R.length) out.red.push(...opEx('inter', diff(union(split(Bk.R)), zmask), own).ex);
    if (Bk.RL.length) out.redLane.push(...opEx('inter', diff(union(split(Bk.RL)), [...zmask, ...split(Bk.R)]), own).ex);
    if (Bk.C.length) out.white.push(...opEx('inter', union(split(Bk.C)), own).ex);
    if (Bk.RC.length) out.red.push(...opEx('inter', union(split(Bk.RC)), own).ex);
  }
  // drop collinear vertices (chunked solid lines -> long quads) to save triangles
  const clean = (r) => {
    if (r.length <= 4) return r;
    const o = [];
    for (let k = 0; k < r.length; k++) {
      const a = o.length ? o[o.length - 1] : r[r.length - 1], b = r[k], c = r[(k + 1) % r.length];
      const cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const L = dist2(a, c) || 1;
      if (Math.abs(cr) / L > 0.004) o.push(b);
    }
    return o.length >= 3 ? o : r;
  };
  for (const k of ['white', 'yellow', 'red', 'redLane', 'green', 'greenRoad', 'greenPath']) out[k] = out[k].map((e) => ({ outer: clean(e.outer), holes: e.holes.map(clean) }));
  log(`clip done ${Date.now() - T0} ms`);
  // ---------------------------------------------------------------- Green Line rail crossings: greenline draws the
  // concrete panels (+-1.4 m about each track, y 0.05) and leaves the paint to us. Copies of lane / crosswalk paint
  // that falls on the panels, plus the crosswalk edge lines carried across the reservation, go to *Lift layers
  // (rendered just above the panels).
  {
    const mainT = (data.rails || []).filter((r) => r.t === 'light_rail' && !r.tunnel && (r.name === 'Green Line (E)' || r.service === 'siding') && r.p.every((p) => p[1] > -200 && p[0] < 400));
    const panel = mainT.map((t) => P(ribbonPoly(t.p, 1.45, 1.45)));
    const resv = mainT.map((t) => P(ribbonPoly(t.p, 2.65, 2.65)));
    const toPaths = (list) => { const r = []; for (const e of list) { r.push(P(e.outer)); for (const h of e.holes) r.push(orient(toPath(h), false)); } return r; };
    // only paint whose bbox touches a track ribbon (intersecting all ~10k paint polygons costs ~1 s)
    const tb = mainT.map((t) => ({ x0: Math.min(...t.p.map((q) => q[0])) - 3, x1: Math.max(...t.p.map((q) => q[0])) + 3, z0: Math.min(...t.p.map((q) => q[1])) - 3, z1: Math.max(...t.p.map((q) => q[1])) + 3 }));
    const near = (list) => list.filter((e) => { const xs = e.outer.map((q) => q[0]), zs = e.outer.map((q) => q[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      return tb.some((b) => !(x1 < b.x0 || x0 > b.x1 || z1 < b.z0 || z0 > b.z1)); });
    const nw = near(out.white), ny = near(out.yellow);
    out.whiteLift = panel.length && nw.length ? opEx('inter', toPaths(nw), panel).ex : [];
    out.yellowLift = panel.length && ny.length ? opEx('inter', toPaths(ny), panel).ex : [];
    log(`rail lift ${nw.length}+${ny.length} candidates ${Date.now() - T0} ms`);
    const edges = [];
    for (const cr of plan.crossings || []) {
      let hit = false;
      for (const t of mainT) {
        for (let i = 1; i < t.p.length && !hit; i++) for (let j = 1; j < cr.p.length && !hit; j++) if (segInter(t.p[i - 1], t.p[i], cr.p[j - 1], cr.p[j])) hit = true;
        if (hit) break;
      }
      if (!hit) continue;
      // Huntington-style crossing (4.0 m): two 0.3 m white edge lines
      edges.push(P(ribbonPoly(cr.p, -1.7, 2.0)), P(ribbonPoly(cr.p, 2.0, -1.7)));
    }
    if (edges.length) {
      const onResv = opEx('inter', union(edges), resv).ex;
      const xs = onResv.flatMap((e) => e.outer.map((q) => q[0])), zs = onResv.flatMap((e) => e.outer.map((q) => q[1]));
      const eb = { minX: Math.min(...xs) - 1, maxX: Math.max(...xs) + 1, minZ: Math.min(...zs) - 1, maxZ: Math.max(...zs) + 1 };
      const roadsP = [];
      for (const rd of roads) if (rd.paths && rd.bb && !(rd.bb.maxX < eb.minX || rd.bb.minX > eb.maxX || rd.bb.maxZ < eb.minZ || rd.bb.minZ > eb.maxZ)) roadsP.push(...rd.paths);
      out.whiteLift.push(...opEx('diff', toPaths(onResv), roadsP).ex);
    }
    out.stats_rail = { tracks: mainT.length, edges: edges.length / 2 };
  }
  // west-campus street pass: painted marks measured on the 2023 ortho (Leon St yellow hump bars)
  for (const m of (plan.region && plan.region.marks) || []) (m.c === 'yellow' ? out.yellow : out.white).push({ outer: m.q, holes: [] });
  out.stats = { crossings: hits.length, pads: out.pads.length };
  return out;
}
