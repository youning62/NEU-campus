// Shillman Hall (115 Forsyth St, 1995) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/shillman-hall/spec.md + facade-*.json.
// Massing: BPDA BOS-LLS4J-CR9R8-IYHO5 (roof 18.5 m over the arc/core, wings ~17.5 m with sunken mech wells at 14 m,
//   two brick towers 20.5 m) + OSM w29574944 footprint: L-plan whose SE corner is a 66 deg arc (centre (-93.65,235.90),
//   r 30.21) facing Centennial Common / Forsyth St.
// Facades (Commons 2007/2008/Piotrus + Mapillary 2017-2026): the arc is a light precast frame with blue curtain glass
//   (12 bays x 3 panes, 3 storeys x 3 pane rows) over a 1.4 m fascia ("SHILLMAN HALL") on round precast columns in
//   front of a recessed red-brick ground storey; precast attic band with "NORTHEASTERN UNIVERSITY". At both ends a
//   precast pier with a narrow window strip, then a red-brick tower (seal + "ROBERT J. SHILLMAN HALL"). Wings: red brick
//   with precast bands (base, thick band over the ground storey, two thin bands), sparse white-framed windows.
import * as THREE from 'three';
import { getKit } from './_kit/index.js';
import { clipLine } from '../../campusSouth/kit.js';

export const meta = {
  name: 'Shillman Hall', zh: '希尔曼楼', region: 'westvillage',
  sources: [
    'commons:File:Shillman Hall 2007.jpg (J82554l, CC BY-SA 3.0)',
    'commons:File:Shillman Hall 2008.jpg (public domain)',
    'commons:File:Shillman Hall 02, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'commons:File:Shillman Hall 03, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'commons:File:Shillman Hall 04, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'commons:File:Shillman Hall, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'mapillary:29372103415746208', 'mapillary:1425762522635642', 'mapillary:2255213315375023', 'mapillary:1111958331660328',
    'mapillary:1876768356678756', 'mapillary:1024375277378832', 'mapillary:1438893677916920', 'mapillary:1895603718756648',
    'mapillary:1682582116778942', 'mapillary:1148531837581180', 'mapillary:926861284742111',
    'bpda:BOS-LLS4J-CR9R8-IYHO5', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29574944'];

// ---------------------------------------------------------------- measured constants (spec.md)
const BRICK = '#8a4a3e';    // red-brown brick (sunlit r01 #74453f / 03 #886965, game-lit a little brighter)
const PRECAST = '#d2d3cf';  // light grey precast (attic band #d1d4d3, piers, columns, bands)
const GLASS = '#3f6f90';    // blue reflective curtain glass (r01 #417aa2, 03 #46748e)
const FRAME = '#e6e9e8';    // white mullions / window frames
const BRONZE = '#8a6f5c';   // cast seal
const LETTER = { color: '#3b3530', font: '600 46px Georgia, "Times New Roman", serif' };
const C = [-93.65, 235.90], R = 30.21, TH0 = 83.24, TH1 = 17.14;     // arc (deg, game x/z)
const COL_H = 4.0, FAS = 5.4, CW_TOP = 16.3, TOP = 18.5, WING = 17.5, TOWER = 20.5;
const STOREY = (CW_TOP - FAS) / 3, BAYS = 12, PANES = 3, RECESS = 2.5;
const BANDS = [[4.7, 5.15, 0.08], [9.4, 9.65, 0.05], [13.6, 13.85, 0.05]];
const WIN_LV = [[1.4, 3.3], [6.1, 8.0], [10.5, 12.4], [14.6, 16.3]];
const PIER_LV = [[0.9, 3.7], [5.8, 8.7], [9.5, 12.4], [13.2, 15.9], [16.6, 17.9]];

// footprint lines (OSM w29574944)
const Ex = (z) => -64.8 + (244.8 - z) * (1.4 / 22.7);       // east face
const Sz = (x) => 265.9 + (x + 90.1) * (1.2 / 21.2);        // south face (west wing)
const F3x = (z) => -82.9 + (z - 221.0) * (-1.2 / 19.9);     // north wing, yard (west) face
const F4z = (x) => 246.0 + (x + 89.8) * (1.2 / 20.4);       // west wing, yard (north) face
const E = (z) => [Ex(z), z], S = (x) => [x, Sz(x)];
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- geometry accumulator (one BufferGeometry per key)
class Acc {
  constructor() { this.m = new Map(); }
  b(k) { if (!this.m.has(k)) this.m.set(k, { p: [], n: [], uv: [] }); return this.m.get(k); }
  tri(k, a, b, c, n, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    const B = this.b(k); B.p.push(...a, ...b, ...c); B.n.push(...n, ...n, ...n); B.uv.push(...ua, ...ub, ...uc);
  }
  /** quad from 4 points (p0..p3 in order around), normal n, metre uvs uv0..uv3 */
  quad(k, P, n, UV) { UV = UV || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(k, P[0], P[1], P[2], n, UV[0], UV[1], UV[2]); this.tri(k, P[0], P[2], P[3], n, UV[0], UV[2], UV[3]); }
  flushTo(B) {
    for (const [k, { p, n, uv }] of this.m) {
      if (!p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      B.add(k, g);
    }
    this.m.clear();
  }
}

// straight facade frame: a = left end seen from outside; outward n = (-t.z, t.x)
function frame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), t = [dx / len, dz / len], n = [-t[1], t[0]];
  return { a, b, len, t, n, angle: Math.atan2(n[0], n[1]), L: (u, y, w = 0) => [a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w], P: (u, w = 0) => [a[0] + t[0] * u + n[0] * w, a[1] + t[1] * u + n[1] * w] };
}
/** axis-aligned (facade frame) face: 'n' out, 's' in, 'l' (-t), 'r' (+t), 'u', 'd' */
function face(A, k, F, f, u0, u1, y0, y1, w0, w1) {
  const { L, t, n } = F;
  if (f === 'n' || f === 's') {
    const w = f === 'n' ? w1 : w0, N = f === 'n' ? [n[0], 0, n[1]] : [-n[0], 0, -n[1]];
    A.quad(k, [L(u0, y0, w), L(u1, y0, w), L(u1, y1, w), L(u0, y1, w)], N, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
  } else if (f === 'l' || f === 'r') {
    const u = f === 'l' ? u0 : u1, N = f === 'l' ? [-t[0], 0, -t[1]] : [t[0], 0, t[1]];
    A.quad(k, [L(u, y0, w0), L(u, y0, w1), L(u, y1, w1), L(u, y1, w0)], N, [[w0, y0], [w1, y0], [w1, y1], [w0, y1]]);
  } else {
    const y = f === 'u' ? y1 : y0, N = f === 'u' ? [0, 1, 0] : [0, -1, 0];
    A.quad(k, [L(u0, y, w0), L(u1, y, w0), L(u1, y, w1), L(u0, y, w1)], N, [[u0, w0], [u1, w0], [u1, w1], [u0, w1]]);
  }
}
function fbox(A, k, F, u0, u1, y0, y1, w0, w1, faces = 'nlrud') { for (const f of faces) face(A, k, F, f, u0, u1, y0, y1, w0, w1); }
/** wall u0..u1 x y0..y1 (w = 0) with rectangular holes [[ua,ub,ya,yb], ...] */
function wallHoles(A, k, F, u0, u1, y0, y1, holes) {
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
  for (let i = 0; i < ys.length - 1; i++) {
    const ya = ys[i], yb = ys[i + 1];
    const cut = holes.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).map((h) => [h[0], h[1]]).sort((p, q) => p[0] - q[0]);
    let u = u0;
    for (const [ha, hb] of cut) { if (ha > u) face(A, k, F, 'n', u, ha, ya, yb, 0, 0); u = Math.max(u, hb); }
    if (u < u1) face(A, k, F, 'n', u, u1, ya, yb, 0, 0);
  }
}
/** punched window in a hole: reveals (wall key), glass, white frame + mullions, precast sill */
function windowIn(A, F, [ua, ub, ya, yb], { wallKey = 'shBrick', recess = 0.15, mv = 1, mh = [], sill = true, lit = false, glass } = {}) {
  face(A, wallKey, F, 'r', ua - 0.001, ua, ya, yb, -recess, 0);
  face(A, wallKey, F, 'l', ub, ub + 0.001, ya, yb, -recess, 0);
  face(A, wallKey, F, 'u', ua, ub, ya - 0.001, ya, -recess, 0);
  face(A, wallKey, F, 'd', ua, ub, yb, yb + 0.001, -recess, 0);
  face(A, glass || (lit ? 'shGlassLit' : 'shGlass'), F, 'n', ua, ub, ya, yb, -recess, -recess);
  const fw = 0.07, d0 = -recess, d1 = -recess + 0.06;
  fbox(A, 'shFrame', F, ua, ub, ya, ya + fw, d0, d1, 'nu'); fbox(A, 'shFrame', F, ua, ub, yb - fw, yb, d0, d1, 'nd');
  fbox(A, 'shFrame', F, ua, ua + fw, ya, yb, d0, d1, 'nr'); fbox(A, 'shFrame', F, ub - fw, ub, ya, yb, d0, d1, 'nl');
  for (let i = 1; i <= mv; i++) { const u = ua + ((ub - ua) * i) / (mv + 1); fbox(A, 'shFrame', F, u - 0.03, u + 0.03, ya, yb, d0, d1, 'nlr'); }
  for (const f of mh) { const y = ya + (yb - ya) * f; fbox(A, 'shFrame', F, ua, ub, y - 0.03, y + 0.03, d0, d1, 'nud'); }
  if (sill) fbox(A, 'shPrecast', F, ua - 0.06, ub + 0.06, ya - 0.08, ya, -recess, 0.05, 'nlru');
}

// ---------------------------------------------------------------- curved curtain run (polyline with mitred offsets)
function makeRun(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const nrm = [];
  for (let i = 0; i < pts.length - 1; i++) { const d = L[i + 1] - L[i]; nrm.push([-(pts[i + 1][1] - pts[i][1]) / d, (pts[i + 1][0] - pts[i][0]) / d]); }
  const vn = pts.map((_, i) => {
    const a = nrm[Math.max(0, i - 1)], b = nrm[Math.min(nrm.length - 1, i)];
    const m = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...m), c = (m[0] * a[0] + m[1] * a[1]) / l;
    return [m[0] / l / c, m[1] / l / c];
  });
  const tot = L[L.length - 1];
  const seg = (s) => { let i = 0; while (i < pts.length - 2 && L[i + 1] <= s) i++; return i; };
  /** point at s, pushed off metres outward (mitred, continuous) */
  const Q = (s, off = 0, i = seg(s)) => {
    const t = (s - L[i]) / (L[i + 1] - L[i]);
    const p = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    const n = [vn[i][0] + (vn[i + 1][0] - vn[i][0]) * t, vn[i][1] + (vn[i + 1][1] - vn[i][1]) * t];
    return [p[0] + n[0] * off, p[1] + n[1] * off];
  };
  /** pieces [s_a, s_b, segIndex] covering s0..s1 split at polyline vertices */
  const pieces = (s0, s1) => {
    const out = []; let a = s0;
    while (a < s1 - 1e-6) { const i = seg(a + 1e-6); const b = Math.min(s1, L[i + 1]); out.push([a, b, i]); a = b; }
    return out;
  };
  return { pts, L, tot, nrm, Q, pieces, seg };
}
const v3 = (p, y) => [p[0], y, p[1]];
/** vertical face along the run at offset off */
function rq(A, k, Rn, s0, s1, y0, y1, off) {
  for (const [a, b, i] of Rn.pieces(s0, s1)) {
    const pa = Rn.Q(a, off, i), pb = Rn.Q(b, off, i), n = Rn.nrm[i];
    A.quad(k, [v3(pa, y0), v3(pb, y0), v3(pb, y1), v3(pa, y1)], [n[0], 0, n[1]], [[a, y0], [b, y0], [b, y1], [a, y1]]);
  }
}
/** horizontal strip along the run between offsets oA..oB at height y, facing up (dir 1) or down (-1) */
function hq(A, k, Rn, s0, s1, oA, oB, y, dir) {
  for (const [a, b, i] of Rn.pieces(s0, s1)) {
    const p = [Rn.Q(a, oA, i), Rn.Q(b, oA, i), Rn.Q(b, oB, i), Rn.Q(a, oB, i)];
    A.quad(k, p.map((q) => v3(q, y)), [0, dir, 0], p.map((q) => [q[0], q[1]]));
  }
}
/** horizontal bar along the run (front at oB, top & bottom) */
function hbar(A, k, Rn, s0, s1, y0, y1, oA, oB) { rq(A, k, Rn, s0, s1, y0, y1, oB); hq(A, k, Rn, s0, s1, oA, oB, y1, 1); hq(A, k, Rn, s0, s1, oA, oB, y0, -1); }
/** vertical bar (box) at s */
function vbar(B, k, Rn, s, w, y0, y1, oA, oB) {
  const i = Rn.seg(Math.min(s, Rn.tot - 1e-4)), n = Rn.nrm[i], c = Rn.Q(s, (oA + oB) / 2);
  B.box(w, y1 - y0, oB - oA, c[0], y0, c[1], Math.atan2(n[0], n[1]), k);
}
/** individual letters spread along the run (curved lettering) */
function letters(B, Rn, text, sC, y0, h, slot, off, style) {
  const n = text.length, s0 = sC - (n * slot) / 2;
  for (let j = 0; j < n; j++) {
    const ch = text[j]; if (ch === ' ') continue;
    const s = s0 + (j + 0.5) * slot, i = Rn.seg(s), nn = Rn.nrm[i], p = Rn.Q(s, off);
    B.sign(ch, { x: p[0], y: y0, z: p[1], rotY: Math.atan2(nn[0], nn[1]), h, style, off: 0.01 });
  }
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('shillman-hall'), A = new Acc();
  const fp = K.footprint('w29574944');
  if (!fp) { console.warn('[b/westvillage/shillman-hall] footprint missing'); return; }
  const R0 = K.rng(4211);

  // ---- materials (shared through the region kit cache; private keys)
  K.mat('shBrick', { tex: 'brick', color: BRICK, T: 2, mortar: '#b8ada0' });
  K.mat('shPrecast', { tex: 'stone', color: PRECAST, T: 6, course: 1.5, joint: 3.0, rough: 0.8 });
  K.mat('shFrame', { color: FRAME, rough: 0.45, metal: 0.3 });
  K.mat('shBronze', { color: BRONZE, rough: 0.5, metal: 0.5 });
  const gU = K.mat('shGlass', { color: GLASS, rough: 0.15, metal: 0.1 });
  const gL = K.mat('shGlassLit', { color: GLASS, rough: 0.15, metal: 0.1 });
  const sky = new THREE.Color(GLASS).lerp(new THREE.Color('#a9c3d8'), 0.5), warm = new THREE.Color('#ffd49a');
  gU.emissive = sky.clone(); gL.emissive = sky.clone(); gU.emissiveIntensity = gL.emissiveIntensity = 0.2;
  ctx.time.onChange((t) => {
    gU.emissiveIntensity = 0.2 * (1 - 0.85 * t.night);
    gL.emissive.copy(sky).lerp(warm, t.night); gL.emissiveIntensity = 0.2 * (1 - t.night) + 1.0 * t.night;
  });
  const litKey = (p = 0.4) => (R0() < p ? 'shGlassLit' : 'shGlass');

  // ================================================================ 1. curved curtain facade (SE)
  const arc = [];
  const nA = Math.ceil((TH0 - TH1) / 1.5);
  for (let i = 0; i <= nA; i++) { const th = (TH0 + ((TH1 - TH0) * i) / nA) * D2R; arc.push([C[0] + R * Math.cos(th), C[1] + R * Math.sin(th)]); }
  const RUN = makeRun([S(-95.4), ...arc, E(241.6)]);
  const BAY = RUN.tot / BAYS, PANE = BAY / PANES;
  const OG = -0.12, OF = 0.15;                     // glass plane, frame/fascia face
  // glass (per pane, per storey; random lit share at night)
  for (let p = 0; p < BAYS * PANES; p++) for (let f = 0; f < 3; f++) rq(A, litKey(0.45), RUN, p * PANE, (p + 1) * PANE, FAS + f * STOREY, FAS + (f + 1) * STOREY, OG);
  // horizontal members: heavy at storey lines, thin transoms at 1/3, 2/3 of each storey
  for (let f = 1; f < 3; f++) hbar(A, 'shFrame', RUN, 0, RUN.tot, FAS + f * STOREY - 0.14, FAS + f * STOREY + 0.14, OG, OF - 0.03);
  for (let f = 0; f < 3; f++) for (const q of [1 / 3, 2 / 3]) hbar(A, 'shFrame', RUN, 0, RUN.tot, FAS + (f + q) * STOREY - 0.035, FAS + (f + q) * STOREY + 0.035, OG, OG + 0.1);
  // vertical members: heavy precast-look fins at bay lines, slim mullions between panes
  for (let p = 0; p <= BAYS * PANES; p++) {
    const s = p * PANE;
    if (p % PANES === 0) vbar(B, 'shFrame', RUN, s, 0.32, FAS, CW_TOP, OG, OF);
    else vbar(B, 'shFrame', RUN, s, 0.08, FAS, CW_TOP, OG, OG + 0.12);
  }
  // fascia (4.0-5.4) and attic band (16.3-18.5), soffit under the fascia back to the recessed ground wall
  rq(A, 'shPrecast', RUN, 0, RUN.tot, COL_H, FAS, OF);
  hq(A, 'shPrecast', RUN, 0, RUN.tot, OG, OF, FAS, 1);
  rq(A, 'shPrecast', RUN, 0, RUN.tot, CW_TOP, TOP, OF);
  hq(A, 'shPrecast', RUN, 0, RUN.tot, -0.4, OF, TOP, 1);
  hq(A, 'shPrecast', RUN, 0, RUN.tot, OG, OF, CW_TOP, -1);
  hbar(A, 'shPrecast', RUN, 0, RUN.tot, TOP, TOP + 0.12, -0.3, OF + 0.05);      // coping
  hq(A, 'shPrecast', RUN, 0, RUN.tot, -RECESS, OF, COL_H, -1);
  letters(B, RUN, 'NORTHEASTERN   UNIVERSITY', RUN.tot / 2, 16.45, 1.9, 1.02, OF, LETTER);
  letters(B, RUN, 'SHILLMAN HALL', RUN.tot / 2, 4.25, 0.9, 0.5, OF, LETTER);
  // recessed ground storey: brick wall at -RECESS with white-framed windows (one per bay), glazed entrance in the middle
  const OW = -RECESS;
  rq(A, 'shBrick', RUN, 0, RUN.tot, 0.6, COL_H, OW);
  rq(A, 'shPrecast', RUN, 0, RUN.tot, 0, 0.6, OW + 0.04);
  const ent0 = 5 * BAY, ent1 = 7 * BAY;
  for (let b = 0; b < BAYS; b++) {
    const s0 = b * BAY;
    if (b === 5 || b === 6) continue;
    const wa = s0 + 0.55, wb = s0 + BAY - 0.55, ya = 0.65, yb = 3.25;
    rq(A, litKey(0.6), RUN, wa, wb, ya, yb, OW + 0.03);
    hbar(A, 'shFrame', RUN, wa, wb, ya, ya + 0.08, OW, OW + 0.08); hbar(A, 'shFrame', RUN, wa, wb, yb - 0.08, yb, OW, OW + 0.08);
    hbar(A, 'shFrame', RUN, wa, wb, 2.35, 2.42, OW, OW + 0.08);
    for (const f of [0, 1 / 3, 2 / 3, 1]) vbar(B, 'shFrame', RUN, wa + (wb - wa) * f, 0.08, ya, yb, OW, OW + 0.1);
  }
  // entrance storefront (2 bays): full-height glass, door leaves, transom at 2.5
  rq(A, 'shGlassLit', RUN, ent0, ent1, 0.0, COL_H - 0.3, OW + 0.03);
  hbar(A, 'shFrame', RUN, ent0, ent1, 2.45, 2.55, OW, OW + 0.1);
  hbar(A, 'shFrame', RUN, ent0, ent1, COL_H - 0.4, COL_H - 0.3, OW, OW + 0.1);
  for (let k = 0; k <= 8; k++) vbar(B, 'shFrame', RUN, ent0 + ((ent1 - ent0) * k) / 8, 0.1, 0, COL_H - 0.3, OW, OW + 0.12);
  for (const s of [ent0 + BAY * 0.5, ent0 + BAY * 1.5]) { const p = RUN.Q(s, OW + 0.15); B.box(1.6, 0.04, 0.3, p[0], 0.15, p[1], 0, 'shPrecast'); }
  // round precast columns at the bay lines (not at the entrance centre line)
  const cols = [];
  for (let b = 1; b < BAYS; b++) if (b !== 6) cols.push(RUN.Q(b * BAY, -0.55));
  for (const [x, z] of cols) {
    B.cyl(0.4, 0.4, COL_H, x, 0, z, 16, 'shPrecast');
    B.box(0.95, 0.25, 0.95, x, 0, z, 0, 'shPrecast');
    ctx.colliders.addCircle(x, z, 0.45, 0, COL_H);
  }
  // soffit downlights
  for (let b = 0; b < BAYS; b++) { const p = RUN.Q((b + 0.5) * BAY, -1.2); B.box(0.35, 0.04, 0.35, p[0], COL_H - 0.04, p[1], 0, 'lamp'); }

  // ================================================================ 2. precast piers with window strips
  function pier(a, b, top) {
    const F = frame(a, b), w = 0.95, ua = (F.len - w) / 2, ub = ua + w;
    const lv = PIER_LV.filter(([, y1]) => y1 < top - 0.3);
    const holes = lv.map(([y0, y1]) => [ua, ub, y0, y1]);
    wallHoles(A, 'shPrecast', F, 0, F.len, 0, top, holes);
    for (const h of holes) windowIn(A, F, h, { wallKey: 'shPrecast', mv: 0, mh: [0.33, 0.66], sill: false, lit: R0() < 0.45 });
    fbox(A, 'shPrecast', F, -0.05, F.len + 0.05, top, top + 0.12, -0.3, 0.05, 'nud');
    return F;
  }
  pier(E(241.6), E(239.0), TOP);
  pier(S(-98.0), S(-95.4), TOP);

  // ================================================================ 3. brick towers (seal + name) 20.5 m
  function tower(a, b, depth, top, name) {
    const F = frame(a, b), O = 0.6, W = F.len;
    // walls: front, returns, back (above the roofs)
    fbox(A, 'shBrick', F, 0, W, 0, top, -depth, O, 'nlr');
    face(A, 'shBrick', F, 's', 0, W, WING - 0.1, top, -depth, -depth);
    face(A, 'roofMembrane', F, 'u', 0, W, top, top, -depth, O);
    fbox(A, 'shPrecast', F, -0.06, W + 0.06, top - 0.2, top + 0.06, -depth - 0.06, O + 0.08, 'nlrud');   // coping
    fbox(A, 'shPrecast', F, -0.05, W + 0.05, 0, 0.9, -0.2, O + 0.05, 'nlru');                            // base
    for (const [y0, y1, d] of BANDS) fbox(A, 'shPrecast', F, -d, W + d, y0, y1, -0.2, O + d, 'nlrud');
    // seal: bronze disc with raised rim, centre 17.0 m
    const c = F.P(W / 2, O), ang = F.angle;
    for (const [r, d] of [[1.3, 0.08], [1.05, 0.14], [0.55, 0.18]]) {
      const g = new THREE.CylinderGeometry(r, r, d, 28); g.rotateX(Math.PI / 2); g.rotateY(ang);
      g.translate(c[0] + F.n[0] * d / 2, 17.0, c[1] + F.n[1] * d / 2); B.add('shBronze', g.toNonIndexed());
    }
    const p = F.P(W / 2, O);
    B.sign(name, { x: p[0], y: 11.4, z: p[1], rotY: ang, h: 0.62, style: LETTER, off: 0.02 });
    ctx.colliders.addPolygon([F.P(0, O), F.P(W, O), F.P(W, -depth), F.P(0, -depth)], 0, top);
    return F;
  }
  tower(E(239.0), E(229.0), 7, TOWER, 'ROBERT J. SHILLMAN HALL');
  tower(S(-105.0), S(-98.0), 7, TOWER, 'ROBERT J. SHILLMAN HALL');

  // ================================================================ 4. brick wing walls (bands, sparse windows)
  /** brick run a->b, height top; o.win = [u, w] columns (4 levels), o.pier = [u0, u1] precast strip, o.door = u */
  function brickRun(a, b, top, o = {}) {
    const F = frame(a, b), W = F.len, holes = [], wins = [];
    for (const [u, w] of o.win || []) for (const [li, [y0, y1]] of WIN_LV.entries()) {
      if (y1 > top - 0.6 || (o.levels && !o.levels.includes(li))) continue;
      const h = [u - w / 2, u + w / 2, y0, y1]; holes.push(h); wins.push(h);
    }
    if (o.door != null) holes.push([o.door - 0.95, o.door + 0.95, 0, 2.6]);
    const [p0, p1] = o.pier || [W, W];
    if (o.pier) {
      const pw = 0.95, ua = (p0 + p1 - pw) / 2;
      const ph = PIER_LV.filter(([, y1]) => y1 < top - 0.3).map(([y0, y1]) => [ua, ua + pw, y0, y1]);
      const PF = { ...F };
      wallHoles(A, 'shPrecast', F, p0, p1, 0, top, ph);
      for (const h of ph) windowIn(A, PF, h, { wallKey: 'shPrecast', mv: 0, mh: [0.33, 0.66], sill: false, lit: R0() < 0.45 });
      fbox(A, 'shPrecast', F, p0, p1, 0, top, 0, 0.04, 'lr');
    }
    const spans = o.pier ? [[0, p0], [p1, W]].filter(([x0, x1]) => x1 - x0 > 0.05) : [[0, W]];
    for (const [x0, x1] of spans) {
      wallHoles(A, 'shBrick', F, x0, x1, 0, top, holes.filter((h) => h[0] >= x0 && h[1] <= x1));
      fbox(A, 'shPrecast', F, x0 - 0.05, x1 + 0.05, 0, 0.9, -0.1, 0.05, 'nu');
      for (const [y0, y1, d] of BANDS) if (y1 < top - 0.5) fbox(A, 'shPrecast', F, x0 - d, x1 + d, y0, y1, -0.1, d, 'nud');
    }
    fbox(A, 'shPrecast', F, -0.06, W + 0.06, top - 0.22, top + 0.06, -0.3, 0.06, 'nud');                  // coping
    face(A, 'shPrecast', F, 'u', 0, W, top + 0.06, top + 0.06, -0.3, 0.06);
    for (const h of wins) windowIn(A, F, h, { mv: 1, lit: R0() < 0.4 });
    if (o.door != null) {
      const u = o.door;
      face(A, 'mech', F, 'n', u - 0.95, u + 0.95, 0, 2.6, -0.12, -0.12);
      face(A, 'shBrick', F, 'r', u - 0.951, u - 0.95, 0, 2.6, -0.12, 0); face(A, 'shBrick', F, 'l', u + 0.95, u + 0.951, 0, 2.6, -0.12, 0);
      face(A, 'shBrick', F, 'd', u - 0.95, u + 0.95, 2.6, 2.601, -0.12, 0);
      fbox(A, 'shPrecast', F, u - 1.1, u + 1.1, 2.6, 2.85, 0, 0.08, 'nlrud');
      const lp = F.P(u, 0.12); B.box(0.18, 0.25, 0.12, lp[0], 2.95, lp[1], F.angle, 'lamp');
    }
    return F;
  }
  const NW = [-82.9, 221.0], NE = [-63.4, 222.1], WN = [-110.2, 244.8], WS = [-111.3, 264.7];
  brickRun(E(229.0), NE, WING, { win: [[3.4, 1.3]] });                                   // east face, north of the tower (f1_0)
  brickRun(NE, NW, WING, { win: [[4.0, 1.3]], pier: [17.0, 19.55] });                   // north face (f2_0, f4_0)
  brickRun(NW, [F3x(236), 236], WING, { win: [[9.0, 1.3]], door: 4.0 });               // yard (west) face of the north wing (no photo)
  brickRun([F3x(236), 236], [-84.1, 240.9], TOP, {});                                   // core, yard side (no photo)
  brickRun([-84.1, 240.9], [-89.5, 240.6], TOP, { win: [[2.7, 1.3]] });                 // inner corner (no photo)
  brickRun([-89.5, 240.6], [-89.8, 246.0], TOP, {});
  brickRun([-89.8, 246.0], [-100, F4z(-100)], TOP, { win: [[5.1, 1.3]], door: 1.6 });  // west wing yard face, core part (no photo)
  brickRun([-100, F4z(-100)], WN, WING, { win: [[5.0, 1.3]] });                         // west wing yard face (no photo)
  brickRun(WN, WS, WING, { win: [[16.0, 1.3]] });                                       // west face (f5_0, far)
  brickRun(WS, S(-105.0), WING, { win: [[3.0, 1.3]], levels: [0] });                    // south face west of the tower (r04)
  // the straight curtain stubs between pier and arc are part of RUN

  // ================================================================ 5. roofs: core 18.5, wings 17.5 with sunken mech wells (BPDA 14 m)
  const ring = fp.p;
  const lN = [E(236), [F3x(236), 236]], lW = [[-100, F4z(-100)], S(-100)];
  const core = clipLine(clipLine(ring, lN[0], lN[1], -1), lW[0], lW[1], -1);
  const wingN = clipLine(ring, lN[0], lN[1], 1), wingW = clipLine(ring, lW[0], lW[1], 1);
  const wellN = [[-82.0, 222.6], [-66.2, 223.5], [-66.6, 229.4], [-81.6, 228.6]];
  const wellW = [[-109.6, 247.5], [-101.6, 247.9], [-102.4, 262.4], [-110.4, 262.0]];
  B.flat(core, TOP, 'roofMembrane');
  B.flat(wingN, WING, 'roofMembrane', [wellN]);
  B.flat(wingW, WING, 'roofMembrane', [wellW]);
  // step walls core -> wings (facing the wing roofs)
  for (const [a, b] of [[lN[0], lN[1]], [lW[0], lW[1]]]) {
    const F = frame(a, b);
    face(A, 'shBrick', F, 'n', 0, F.len, WING, TOP, 0, 0);
    fbox(A, 'shPrecast', F, 0, F.len, TOP, TOP + 0.12, -0.2, 0.06, 'nu');
  }
  // wells: inner walls (facing inward), floor, air handlers / units (Esri: white AHU in the north well, L-shaped in the west)
  for (const w of [wellN, wellW]) {
    for (let i = 0; i < 4; i++) { const F = frame(w[i], w[(i + 1) % 4]); face(A, 'shBrick', F, 'n', 0, F.len, 14.0, WING, 0, 0); }
    B.flat(w, 14.0, 'roofMembrane');
  }
  B.roofUnits([[-74.5, 225.7, 14.0, 3.2, 3.0, -0.057], [-68.6, 226.5, 2.0, 2.4, 2.2, -0.057], [-80.0, 226.0, 2.4, 2.0, 1.8, -0.057]], 14.0, 'mech');
  B.roofUnits([[-107.4, 254.5, 2.4, 12.5, 2.8, -0.055], [-104.0, 249.5, 4.6, 2.4, 2.4, -0.055]], 14.0, 'mech');
  // main roof items (2023 ortho / Esri): round vents, small units, hatch; flue stack on the west wing (r04)
  for (const [x, z] of [[-87.5, 241.8], [-89.7, 247.8], [-86.8, 249.6]]) B.cyl(0.45, 0.45, 0.8, x, TOP, z, 12, 'mech');
  B.roofUnits([[-88.4, 245.0, 1.6, 1.2, 1.0, 0], [-78.0, 246.0, 1.2, 1.2, 0.9, 0]], TOP, 'mech');
  B.cyl(0.65, 0.65, 4.2, -108.6, WING, 245.9, 16, 'shPrecast');

  // ================================================================ 6. yard infill (BPDA check 2026-12-21): BPDA BOS-LLS4J-CR9R8-IYHO5 has a
  // one-storey part (roof 4.9-5.0 m) filling the inner corner of the L with a diagonal NW face (-101.5,241.1)->(-87.7,229.6).
  // GLB: object fix_shillman_yard_infill (brick, precast base + coping, two service doors). Here: ?noglb massing + collider.
  const YARD = [[-101.55, 241.1], [-87.7, 229.6], [-83.3, 229.6], [-83.6, 240.9], [-89.2, 240.7], [-89.5, 246.3], [-101.75, 245.6]];
  B.prism(YARD, 0, 5.0, 'shBrick', 'roofMembrane');

  // ================================================================ flush, colliders, label
  A.flushTo(B);
  const r = B.flush();
  // ground storey collider follows the recessed wall under the colonnade; upper floors the full footprint
  const inner = [];
  for (let p = 0; p <= BAYS * PANES; p++) inner.push(RUN.Q(p * PANE, OW));
  const gpoly = [...inner, E(239.0), NE, NW, [-84.1, 240.9], [-89.5, 240.6], [-89.8, 246.0], WN, WS, S(-98)];
  ctx.colliders.addPolygon(gpoly, 0, COL_H);
  ctx.colliders.addPolygon(ring, COL_H, TOP);
  ctx.colliders.addPolygon(YARD, 0, 5.0);
  K.label({ name: 'Shillman Hall', zh: '希尔曼楼', poly: ring, teleport: { x: -46, z: 291, yaw: 41 } });
  console.log('[b/westvillage/shillman-hall]', 'draw calls', r.drawCalls, 'tris', Math.round(r.tris));
}
