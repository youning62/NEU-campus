// West Village C (西村C楼) — 480 Parker St. Round-2 1:1 module (westvillage region).
// Spec: research/buildings/west-village-c/spec.md (+ facade-*.json). Massing: BPDA BOS-3O828-9M0Z6-YLTSY (this building only).
// The footprint is a boot: a long 5-storey slab on Ruggles St (SW), a 7-storey glazed-corner tower at the south tip, a west wing
// whose inner face bends in a concave curve around the WV quad (N), and a NE wing ending in a glass stair/lounge tower (screen to
// 28 m) with the "C" lobby on the quad. Uniform warm salmon cast stone with fine joints, light-grey precast window surrounds, light
// coping + thin dark metal eave, a set-back dark mansard over the SW slab (19 -> 22.5 m) and over the central spine (22.5 -> 25.5 m).
// Floors: ground 4.3 + 3.45 m (f6_0 rectification scaled to the BPDA 19.0 m eave).
// Main references: Mapillary f6_* (Ruggles St panos = SW face), f0_2 (tip tower), f4_3 (west corner); Commons "Northeastern
// University West Village C.jpg" (Edward Orde, CC BY-SA 4.0) = quad facade + glass tower. E face: no imagery (inferred).
// Facade campaign (2026-12): the game geometry is the GLB assets/glb/westvillage/west-village-c.glb, modelled in Blender by
// research/buildings/west-village-c/facades.py (real recessed openings, frames, mullions, sills). The meshes below are only the
// ?noglb fallback; colliders, labels and the teleport here stay authoritative.
import * as THREE from 'three';
import { getKit } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'West Village C', zh: '西村C楼', region: 'westvillage',
  sources: ['commons:File:Northeastern University West Village C.jpg (Edward Orde, CC BY-SA 4.0)',
    'mapillary:1803686000751436', 'mapillary:975845392049929', 'mapillary:2022946981891487', 'mapillary:1612559617277668',
    'mapillary:812524320797957', 'mapillary:2364475861127329', 'mapillary:28159817433694273', 'mapillary:1148107984618972',
    'mapillary:1637570061242309', 'mapillary:1675774607457542',
    'bpda:BOS-3O828-9M0Z6-YLTSY', 'bpda:ortho-2023', 'esri:world-imagery (reference only)'],
};
export const replaces = ['w29621703'];

// ------------------------------------------------------------------ palette (sampled; see spec.md)
const STONE = '#b26a50', STONE_DK = '#934f3d';   // red-brown cast stone with alternating darker courses (lead review r2)
const SURR = '#c9c5bb';                          // light grey precast window surrounds
const SASH = '#ecebe5';                          // white window frames
const GLASS = '#70858f';                         // pale, low-saturation glazing
const SF_FRAME = '#3a4046', SF_GLASS = '#34495a'; // storefront doors (dark frames, dark glass)
const TFRAME = '#e2e4e2', TFRIT = '#dcd7c2';      // tower top frit band + screen

// ------------------------------------------------------------------ vertical rhythm
const G = 4.3, FH = 3.45;
const Y = (f) => (f <= 0 ? 0 : G + (f - 1) * FH);      // base of floor f (0 = ground)
const T5 = Y(5), T6 = Y(6), T7 = Y(7);                  // 18.1 / 21.55 / 25.0 (top of 5th / 6th / 7th storey)
const SW_COPE = 19.0, MANS = 22.5, SPINE = 25.5, TIP_TOP = 25.5;
const COPE6 = 22.2, EAVE6 = 22.5, TOW_TOP = 25.5, SCREEN_TOP = 28.0, CANOPY_Y = 8.2;
const SW_SET = 2.5;                                      // mansard set-back on the SW slab (BPDA 19 m strip width)

// named footprint corners (OSM w29621703)
const TIP = [-266.3, 343.2], WC = [-304.8, 322.7], NWQ = [-296.7, 307.7], CW = [-292.1, 310.1], CE = [-275.3, 306.2],
  NEI = [-267.9, 290.2], NEO = [-249.2, 292.8], E2 = [-262.4, 335.9];
const TQ = [-270.93, 296.73], TE = [-254.34, 303.97];   // NE glass tower: end of its quad face / E face (BPDA 28 m block)
const T1 = [-272.04, 340.14], T2 = [-262.35, 332.5], T3 = [-268.3, 333.1];   // tip tower inner corners (BPDA 25.4 block)
// BPDA 25.4 m spine (top of the central mansard), tip block excluded
const SPINE_P = [[-285.7, 315.8], [-281.2, 315.4], [-276.9, 313.5], [-273.8, 311.2], [-271.6, 308.0], [-255.6, 303.6],
  [-260.3, 314.1], [-262.4, 319.3], [-264.0, 332.4], [-268.4, 333.0], [-281.7, 326.7]];

// ------------------------------------------------------------------ polyline helpers
function nearestIdx(p, q) { let b = 0, bd = 1e9; p.forEach((v, i) => { const d = Math.hypot(v[0] - q[0], v[1] - q[1]); if (d < bd) { bd = d; b = i; } }); return b; }
function pathBetween(ring, i, j, avoid) {
  const n = ring.length, fwd = [], bwd = [];
  for (let k = i; ; k = (k + 1) % n) { fwd.push(k); if (k === j) break; }
  for (let k = i; ; k = (k - 1 + n) % n) { bwd.push(k); if (k === j) break; }
  return (fwd.includes(avoid) ? bwd : fwd).map((k) => ring[k]);
}
function run(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L[L.length - 1];
  const at = (s) => {
    s = Math.max(0, Math.min(len, s));
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  };
  const sOf = (q) => { let best = 0, bd = 1e9; for (let s = 0; s <= len; s += 0.05) { const p = at(s), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = s; } } return best; };
  return { pts, len, at, sOf };
}
/** cast stone: one warm salmon tone, fine horizontal joints every 0.45 m (f6_0 rectification), faint alternate-course tone,
 *  faint staggered vertical joints every 1.5 m. Texture covers T x T m. */
function stoneTexture(T = 2.7) {
  const N = 512, px = N / T, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const course = 0.45 * px, joint = 1.5 * px;
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = new THREE.Color(STONE), dark = new THREE.Color(STONE_DK);
  for (let r = 0, y = 0; y < N - 0.5; r++, y += course) {
    const bc = r % 2 ? base : dark;
    for (let x = -(r % 2) * joint / 2; x < N; x += joint) {
      g.fillStyle = '#' + bc.clone().multiplyScalar(0.98 + R() * 0.04).getHexString();
      g.fillRect(x, y, joint, course);
      g.fillStyle = 'rgba(60,30,20,0.05)'; g.fillRect(x, y, 1, course);
    }
    g.fillStyle = 'rgba(60,30,20,0.14)'; g.fillRect(0, y, N, 1.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
  return t;
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-c');
  const fp = K.footprint('w29621703');
  if (!fp) { console.warn('[b/westvillage/west-village-c] footprint w29621703 missing'); return; }
  const P = fp.p;

  // ---- materials (own keys)
  const mStone = K.mat('wvcStone', { color: STONE, tex: 'plain', T: 2.7, rough: 0.86 });
  if (!mStone.userData.wvcTex) { if (mStone.map) mStone.map.dispose(); mStone.map = stoneTexture(); mStone.userData.wvcTex = true; mStone.needsUpdate = true; }
  K.mat('wvcTrim', { color: '#e4dfd4', rough: 0.75 });              // light/white coping, window frames, sills                 // light coping / precast ledges
  K.mat('wvcCap', { color: '#57504b', rough: 0.6, metal: 0.25 });     // dark grey-brown metal eave / mansards / canopy
  K.mat('wvcRoof', { color: '#4b4a47', rough: 0.95 });
  K.mat('wvcUnit', { color: '#d6d8d5', rough: 0.7, metal: 0.1 });    // light rooftop screen frame / units
  K.mat('wvcGlass', { color: '#34495a', rough: 0.12, metal: 0.35, emissive: '#7f98ad', dayGlow: 0.06, nightGlow: 0.45 }); // private dark reflective glass
  const S = 'wvcStone';

  // ---- atlas cells (openings include the precast surround)
  const win = (cw, ch, sur, mv, mh, glass = GLASS, frame = SASH) => K.cell({ cw, ch, wall: SURR, tex: 'plain',
    openings: [{ r: [sur, sur, cw - sur, ch - sur], frame, frameW: 0.05, mv, mh, glass, blinds: 0.4 }] });
  const W1 = { w: 1.55, h: 2.0, sill: 0.68, cell: win(1.55, 2.0, 0.13, 1, [0.62]), depth: 0.12 };   // 1.3 x 1.75 glass
  const W2 = { w: 2.1, h: 2.0, sill: 0.68, cell: win(2.1, 2.0, 0.13, 1, [0.62]), depth: 0.12 };     // 1.85 wide
  const W3 = { w: 2.65, h: 2.0, sill: 0.68, cell: win(2.65, 2.0, 0.13, 2, [0.62]), depth: 0.12 };   // 2.4 wide, 3-light
  const WG = { w: 1.6, h: 2.5, sill: 1.0, depth: 0.12, cell: K.cell({ cw: 1.6, ch: 2.5, wall: SURR, tex: 'plain',
    openings: [{ r: [0.13, 0.13, 1.47, 2.37], frame: SASH, frameW: 0.05, mv: 1, mh: [0.5], glass: GLASS, blinds: 0.3,
      spandrel: { color: '#c3cbb8', v0: 1.72, v1: 2.24 } }] }) };                                    // pale top panel (photo)
  const WB3 = { w: 3.1, h: 2.4, sill: 0.55, depth: 0.06, cell: win(3.1, 2.4, 0.08, 2, [0.3]) };        // quad-corner projecting bays
  const cTall = K.cell({ cw: 4.0, ch: 9.6, wall: SURR, tex: 'plain', openings: [{ r: [0.25, 0.25, 3.75, 9.35], frame: SASH, frameW: 0.06, mv: 3,
    mh: [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84], glass: GLASS, blinds: 0.15 }] });
  const cBand = K.cell({ type: 'glass', cw: 1.35, ch: 2.3, glass: GLASS, frame: SASH, frameW: 0.07, mv: 0, mh: [0.22], blinds: 0.35 });
  const cDoor2 = K.cell({ cw: 2.0, ch: 3.0, wall: SF_FRAME, tex: 'plain', openings: [{ r: [0.08, 0.0, 1.92, 2.3], kind: 'door', frame: SF_FRAME, mv: 1, mh: [] }, { r: [0.08, 2.4, 1.92, 2.92], glass: SF_GLASS, frame: SF_FRAME, mv: 1, mh: [] }] });
  const cMaroon = K.cell({ cw: 1.4, ch: 2.6, wall: SURR, tex: 'plain', openings: [{ r: [0.12, 0.0, 1.28, 2.45], kind: 'panel', color: '#8a4a48' }] });
  const cLouvre = K.cell({ cw: 1.5, ch: 3.2, wall: '#b9bdbd', tex: 'plain', openings: [{ r: [0.08, 0.0, 1.42, 2.3], kind: 'panel', color: '#a7acad' }, { r: [0.08, 2.4, 1.42, 3.12], kind: 'louver', color: '#9da2a3' }] });
  const cTowP = K.cell({ type: 'glass', cw: 1.5, ch: FH, glass: TFRIT, frame: TFRAME, frameW: 0.09, mv: 0, mh: [0.18, 0.36, 0.55, 0.74, 0.9], blinds: 0 });
  const cTowD = K.cell({ cw: 2.0, ch: 3.0, wall: SF_FRAME, tex: 'plain', openings: [{ r: [0.1, 0.0, 1.9, 2.4], kind: 'door', frame: SF_FRAME, mv: 1, mh: [] }, { r: [0.1, 2.5, 1.9, 2.95], glass: SF_GLASS, frame: SF_FRAME, mv: 1, mh: [] }] });
  const cScreen = K.cell({ type: 'glass', cw: 1.7, ch: 2.5, glass: '#e4dfca', frame: '#e8e9e6', frameW: 0.08, mv: 1, mh: [0.25, 0.5, 0.75] });

  // ---- edges
  /** chord a->b with outward normal w.r.t. polygon poly (default footprint); e.a is then the left end seen from outside */
  function E(a, b, poly = P) {
    let e = K.edge(a, b);
    if (pointInPoly(e.mid[0] + e.nx * 0.3, e.mid[1] + e.nz * 0.3, poly)) e = K.edge(b, a);
    return e;
  }
  /** E(a,b) but with the orientation (a stays a) forced; outward = side away from point `inside` */
  function Eo(a, b, inside) {
    const e = K.edge(a, b);
    if ((inside[0] - e.mid[0]) * e.nx + (inside[1] - e.mid[1]) * e.nz > 0) { e.nx = -e.nx; e.nz = -e.nz; e.angle = Math.atan2(e.nx, e.nz); }
    return e;
  }
  const sub = (e, u0, u1) => { const s = K.edge(K.at(e, u0), K.at(e, u1)); s.nx = e.nx; s.nz = e.nz; s.angle = e.angle; return s; };
  function chords(r, s0, s1, bw) {
    const n = Math.max(1, Math.round((s1 - s0) / bw)), out = [];
    for (let k = 0; k < n; k++) out.push(E(r.at(s0 + ((s1 - s0) * k) / n), r.at(s0 + ((s1 - s0) * (k + 1)) / n)));
    return out;
  }
  function slab(e, u0, u1, y0, y1, out, inset, k) {
    const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2);
    B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k);
  }
  /** private dark glass run with heavy dark mullions: verticals every `mod` m, horizontals at y list (absolute) */
  function glassRun(e, u0, u1, y0, y1, mod, hs = [], off = 0) {
    B.wall(e, u0, u1, y0, y1, 'wvcGlass', off);
    const n = Math.max(1, Math.round((u1 - u0) / mod));
    for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; slab(e, u - 0.06, u + 0.06, y0, y1, 0.1 + off, 0, 'wvcCap'); }
    for (const y of [y0, ...hs, y1]) slab(e, u0, u1, y - 0.05, y + 0.05, 0.08 + off, 0, 'wvcCap');
  }
  const SILL = { k: 'wvcTrim', h: 0.1, out: 0.1, ext: 0.12 };
  /** one opening (or solid) per floor on strip u0..u1 of edge e: winOf(f) -> win | null; floors f0..f1-1 */
  function strip(e, u0, u1, f0, f1, winOf, du = 0, litP = 0.38) {
    for (let f = f0; f < f1; f++) {
      const w = winOf(f), y0 = Y(f), y1 = Y(f + 1);
      if (!w) { B.wall(e, u0, u1, y0, y1, S); continue; }
      const dd = w.du ?? du;
      B.punched(e, { u0, u1, y0, y1, cols: 1, rows: 1, wall: S, win: { ...w, du: dd }, sill: SILL, litP });
      // light frame proud of the wall: jambs + head (the sill is the punched() ledge)
      const wu0 = u0 + (u1 - u0 - w.w) / 2 + dd, wu1 = wu0 + w.w, wy0 = y0 + (w.sill ?? 0.8), wy1 = Math.min(y1, wy0 + w.h);
      slab(e, wu0 - 0.11, wu0, wy0, wy1 + 0.12, 0.05, 0, 'wvcTrim'); slab(e, wu1, wu1 + 0.11, wy0, wy1 + 0.12, 0.05, 0, 'wvcTrim');
      slab(e, wu0 - 0.11, wu1 + 0.11, wy1, wy1 + 0.12, 0.06, 0, 'wvcTrim');
    }
  }
  /** columns on a straight run: cols [{u, win: f => win|null}], strips split at midpoints; floors 0..nf-1 */
  function columns(e, u0, u1, nf, cols, f0 = 0) {
    for (let i = 0; i < cols.length; i++) {
      const a = i === 0 ? u0 : (cols[i - 1].u + cols[i].u) / 2, b = i === cols.length - 1 ? u1 : (cols[i].u + cols[i + 1].u) / 2;
      strip(e, a, b, cols[i].f0 ?? f0, cols[i].nf ?? nf, cols[i].win, cols[i].u - (a + b) / 2);
    }
  }
  /** coping + thin dark eave on top of a wall run (y = top of the parapet) */
  function top(e, u0, u1, yWall, yCope, eave = true) {
    if (yCope > yWall) B.wall(e, u0, u1, yWall, yCope - 0.1, S);
    slab(e, u0 - 0.03, u1 + 0.03, yCope - 0.1, yCope + 0.02, 0.1, 0.3, 'wvcTrim');
    if (eave) slab(e, u0 - 0.05, u1 + 0.05, yCope + 0.02, yCope + 0.3, 0.18, 0.35, 'wvcCap');
  }
  /** glazed corner band: glass over u0..u1 for floors f0..f1-1 (spandrels stone, light ledge under each band) */
  function bands(e, u0, u1, f0, f1, cell = cBand, ledge = true) {
    const cols = Math.max(1, Math.round((u1 - u0) / 1.35));
    for (let f = f0; f < f1; f++) {
      const y0 = Y(f), ya = y0 + 0.85, yb = Y(f + 1) - 0.3;
      B.wall(e, u0, u1, y0, ya, S); B.wall(e, u0, u1, yb, Y(f + 1), S);
      B.grid(e, { u0, u1, y0: ya, y1: yb, cols, rows: 1, cell, off: -0.06, litP: 0.4 });
      // reveals top/bottom (band set 0.06 into the wall)
      if (ledge) slab(e, u0, u1, ya - 0.12, ya, 0.16, 0.06, 'wvcTrim');
    }
  }
  /** recessed entrance on edge e at u (center), w wide, door h, recess depth d; back = cell (w x h) */
  const lamps = [];
  function recess(e, uc, w, h, d, cell, wallKey = S, yTop = null) {
    const u0 = uc - w / 2, u1 = uc + w / 2;
    if (yTop !== null) B.wall(e, u0, u1, h, yTop, wallKey);
    const back = K.edge(K.at(e, u0, -d), K.at(e, u1, -d)); back.nx = e.nx; back.nz = e.nz; back.angle = e.angle;
    B.grid(back, { u0: 0, u1: w, y0: 0, y1: h, cols: 1, rows: 1, cell, off: 0, litP: 1 });
    slab(e, u0 - 0.15, u0, 0, h, 0, d, wallKey); slab(e, u1, u1 + 0.15, 0, h, 0, d, wallKey);   // jambs
    slab(e, u0, u1, h - 0.02, h + 0.15, 0, d, wallKey);                                          // soffit
    const [lx, lz] = K.at(e, uc, -d / 2); B.box(0.4, 0.05, 0.4, lx, h - 0.06, lz, e.angle, 'lamp');
    return { c: K.at(e, uc), nx: e.nx, nz: e.nz, tx: e.tx, tz: e.tz, hw: w / 2 + 0.05, d };
  }
  const notches = [];

  // ---- index runs
  const idx = (v) => nearestIdx(P, v);
  const iTIP = idx(TIP), iWC = idx(WC), iNWQ = idx(NWQ), iNEI = idx(NEI), iNEO = idx(NEO), iE2 = idx(E2);
  const quad = run(pathBetween(P, iNEI, iNWQ, iTIP));             // tower NW corner -> f4 -> curve -> straight -> NW/quad corner
  const east = run(pathBetween(P, iE2, iNEO, iWC));               // tip SE corner -> E face (convex) -> NE outer corner

  // ================================================================ SW FACE (Ruggles St; f6 rectified)
  const sw = E(WC, TIP);                                          // a = west corner (left seen from Ruggles St)
  const U_TIP = 37.1, U_BLK = 4.85;
  {
    const c = (u, upper, f0) => ({ u, win: (f) => (f === 0 ? WG : upper(f)), f0 });
    // west corner block (6 storeys, 3-light corner bay floors 2-5, solid 6th) + 5-storey slab
    // west corner: glazed bands wrapping the corner (floors 2-5, f4_3), solid raised 6th storey above
    strip(sw, 0, U_BLK, 0, 1, () => WG, 0.4);
    bands(sw, 0, 4.7, 1, 5); B.wall(sw, 4.7, U_BLK, Y(1), Y(5), S); B.wall(sw, 0, U_BLK, Y(5), T6, S);
    columns(sw, U_BLK, 12.8, 5, [c(6.7, () => W1), c(10.7, () => W1)]);
    // tall glazed bay u 12.9-16.8 over floors 3-5 (grey surround), punched below
    strip(sw, 12.8, 16.9, 0, 2, (f) => (f === 0 ? WG : W1));
    B.punched(sw, { u0: 12.8, u1: 16.9, y0: Y(2), y1: T5, cols: 1, rows: 1, wall: S, win: { w: 4.0, h: 9.6, sill: 0.15, depth: 0.14, cell: cTall }, litP: 0.4 });
    columns(sw, 16.9, U_TIP, 5, [c(18.9, () => W2), c(22.9, () => W2), c(26.8, () => W2), c(30.7, () => W3), c(34.5, () => W3)]);
    // parapet / coping
    top(sw, 0, U_BLK, T6, COPE6);
    top(sw, U_BLK, U_TIP, T5, SW_COPE, false);
    // mansard 19.0 -> 22.5, set back 2.5 m (dark metal), end wall against the corner block
    const yA = SW_COPE + 0.02;
    const pA0 = K.at(sw, U_BLK, -0.25), pA1 = K.at(sw, U_TIP, -0.25), pB0 = K.at(sw, U_BLK, -SW_SET), pB1 = K.at(sw, U_TIP, -SW_SET);
    {
      const pos = [pA0[0], yA, pA0[1], pA1[0], yA, pA1[1], pB1[0], MANS, pB1[1], pA0[0], yA, pA0[1], pB1[0], MANS, pB1[1], pB0[0], MANS, pB0[1]];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { g.index = null; const p2 = pos.slice(); for (let i = 0; i < p2.length; i += 9) for (let k = 0; k < 3; k++) { const t = p2[i + 3 + k]; p2[i + 3 + k] = p2[i + 6 + k]; p2[i + 6 + k] = t; } g.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g.computeVertexNormals(); }
      const uv = []; const pa = g.attributes.position.array; for (let i = 0; i < pa.length; i += 3) uv.push(pa[i] + pa[i + 2], pa[i + 1]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      B.add('wvcRoof', g);
      // corner block side wall facing +u above the slab (19 -> 22.5) + its roof patch
      const ew = Eo(K.at(sw, U_BLK, 0), K.at(sw, U_BLK, -SW_SET), K.at(sw, U_BLK - 1, -1));
      B.wall(ew, 0, SW_SET, T5, COPE6, S);
      slab(ew, -0.03, SW_SET, COPE6 - 0.1, COPE6 + 0.02, 0.1, 0.3, 'wvcTrim');
      B.flat([K.at(sw, 0, 0), K.at(sw, U_BLK, 0), K.at(sw, U_BLK, -SW_SET), K.at(sw, 0, -SW_SET)].map((p) => p), COPE6 - 0.05, 'wvcRoof');
    }

    // ---- south tip tower on the SW face: wide window column + glazed corner bands; ground storefront
    columns(sw, U_TIP, 39.6, 7, [c(38.3, () => W2)]);
    bands(sw, 39.6, sw.len, 1, 7);
    B.wall(sw, 39.6, sw.len, 0, 0.35, 'wvcTrim');
    glassRun(sw, 39.6, sw.len, 0.35, 3.75, 1.3, [2.8]);
    B.wall(sw, 39.6, sw.len, 3.75, G, S);
    slab(sw, 39.6, sw.len, 3.75, 3.87, 0.08, 0.05, 'alu');
    top(sw, U_TIP, sw.len, T7, TIP_TOP, true);
  }

  // ================================================================ SE FACE (tip, 8.3 m)
  const se = E(TIP, E2);
  {
    bands(se, 0, 5.5, 1, 7);
    B.wall(se, 0, 5.5, 0, 0.35, 'wvcTrim');
    glassRun(se, 0, 5.5, 0.35, 3.75, 1.3, [2.8]);
    B.wall(se, 0, 5.5, 3.75, G, S);
    slab(se, 0, 5.5, 3.75, 3.87, 0.08, 0.05, 'alu');
    strip(se, 5.5, se.len, 0, 7, (f) => (f === 0 ? null : W1), 0.15);
    // grey louvred service door (f0_2) on the ground of the last strip, wall lamp
    B.grid(se, { u0: 6.2, u1: 7.7, y0: 0, y1: 3.2, cols: 1, rows: 1, cell: cLouvre, off: 0.02 });
    { const [x, z] = K.at(se, 5.9, 0.12); lamps.push([x, z, 2.9, se.angle, 0.16]); }
    top(se, 0, se.len, T7, TIP_TOP, true);
  }

  // ================================================================ E FACE (Field St footway; no imagery -> inferred)
  {
    const sTip = east.sOf(T2), sTow = east.len - 12.3;
    // tip part (7 storeys)
    for (const e of chords(east, 0, sTip, 3.4)) { strip(e, 0, e.len, 0, 7, (f) => (f === 0 ? WG : W1)); top(e, 0, e.len, T7, TIP_TOP, true); }
    // 6-storey stretch, ~3 m bays
    for (const e of chords(east, sTip, sTow, 3.0)) { strip(e, 0, e.len, 0, 6, (f) => (f === 0 ? WG : W1)); top(e, 0, e.len, T6, COPE6); }
  }

  // ================================================================ NE GLASS TOWER (Commons photo; Esri)
  const TW = [NEI, NEO, TE, TQ];
  {
    const tq = Eo(NEI, TQ, TE), tn = Eo(NEO, NEI, TE), te = Eo(TE, NEO, TQ), ti = Eo(TQ, TE, NEO);
    const curtain = (e, cell, y0, y1, rows, litP = 0.45) => B.grid(e, { u0: 0, u1: e.len, y0, y1, cols: Math.max(1, Math.round(e.len / 1.5)), rows, cell, off: 0, litP });
    const tHs = []; for (let f = 1; f < 6; f++) tHs.push(Y(f) + 1.15, Y(f) + 2.3, Y(f + 1));
    for (const e of [tq, tn, te]) {
      glassRun(e, 0, e.len, G, Y(6), 1.5, tHs.filter((y) => y < Y(6) - 0.1));
      curtain(e, cTowP, Y(6), TOW_TOP, 1, 0.25);     // Y(6)..25.5 = 3.95 m top band (frit, light in the photo)
      slab(e, -0.04, e.len + 0.04, Y(6) - 0.08, Y(6) + 0.06, 0.1, 0.1, 'wvcCap');
    }
    // ground lobby: glazing all round, recessed double door on the quad face (walkable), downlights under the canopy
    glassRun(tn, 0, tn.len, 0, G, 1.35, [2.6]); glassRun(te, 0, te.len, 0, G, 1.35, [2.6]);
    const uDoor = 3.6;
    glassRun(tq, 0, uDoor - 1.15, 0, G, 1.25, [2.6]); glassRun(tq, uDoor + 1.15, tq.len, 0, G, 1.25, [2.6]);
    glassRun(tq, uDoor - 1.15, uDoor + 1.15, 3.15, G, 2.3, []);
    notches.push(recess(tq, uDoor, 2.0, 3.0, 0.9, cTowD, 'alu'));
    // signage: "C" (white on dark) right of the door, address plaque
    { const [x, z] = K.at(tq, uDoor + 1.55, 0.04); B.sign('C', { x, z, y: 2.2, rotY: tq.angle, h: 0.5, style: 'neuBlack' }); }
    { const [x, z] = K.at(tq, uDoor + 2.6, 0.04); B.sign('480 Parker Street Rear', { x, z, y: 2.15, rotY: tq.angle, h: 0.16, style: 'white' }); }
    // inner (south) face above the roofs
    curtain(ti, cTowP, COPE6 - 0.6, TOW_TOP, 1, 0.2);
    // rooftop screen 25.5 -> 28 (light frame + frit panels, open top), roof
    for (const e of [tq, tn, te, ti]) {
      B.grid(e, { u0: 0, u1: e.len, y0: TOW_TOP, y1: SCREEN_TOP, cols: Math.max(1, Math.round(e.len / 1.7)), rows: 1, cell: cScreen, off: 0, litP: 0 });
      slab(e, -0.06, e.len + 0.06, TOW_TOP - 0.15, TOW_TOP + 0.1, 0.12, 0.2, 'wvcUnit');
      slab(e, -0.06, e.len + 0.06, SCREEN_TOP - 0.18, SCREEN_TOP, 0.1, 0.25, 'wvcUnit');
    }
    B.flat(TW, TOW_TOP, 'wvcRoof');
    // rooftop units inside the solid screen frame
    B.roofUnits([[-259.5, 296.5, 3.2, 2.2, 1.6, tn.angle], [-264.5, 296.0, 2.0, 1.6, 1.2, tn.angle]], TOW_TOP, 'wvcUnit');
    // canopy at 8.2-8.5 m wrapping the NW corner (BPDA 8.5 m block): along the quad face 0..5.6, north face last 7.5 m
    {
      const D = 2.3, nq = tq, nn = tn;
      const ring = [K.at(nq, 5.6, 0), K.at(nq, 5.6, D), K.at(nq, -D, D), K.at(nn, nn.len + D, D), K.at(nn, nn.len - 7.5, D), K.at(nn, nn.len - 7.5, 0), NEI];
      const r2 = K.orientCW(ring);
      B.flat(r2, CANOPY_Y + 0.3, 'wvcCap'); B.flat(r2, CANOPY_Y, 'wvcCap', [], true);
      for (const e of K.edges(r2)) B.wall(e, 0, e.len, CANOPY_Y, CANOPY_Y + 0.3, 'wvcCap');
      for (const u of [1.2, 3.2, 5.0]) { const [x, z] = K.at(nq, u, 1.2); lamps.push([x, z, CANOPY_Y - 0.06, nq.angle, 0.45]); }
      for (const u of [2.0, 4.5, 7.0]) { const [x, z] = K.at(nn, nn.len - u, 1.2); lamps.push([x, z, CANOPY_Y - 0.06, nn.angle, 0.45]); }
    }
  }

  // ================================================================ QUAD FACADE (Commons photo)
  {
    const sT = quad.sOf(TQ), sCE = quad.sOf(CE), sCW = quad.sOf(CW), L = quad.len;
    const sDoor = (sCE + sCW) / 2 - 1.5, sSF1 = L - 6.6, sBay = L - 2.7;
    // tower junction strip
    for (const e of chords(quad, sT, sT + 2.2, 2.2)) {
      B.wall(e, 0, e.len, 0, G, S); strip(e, 0, e.len, 1, 6, () => W1); top(e, 0, e.len, T6, COPE6);
      const [lx, lz] = K.at(e, e.len / 2, 0.1); lamps.push([lx, lz, 3.0, e.angle, 0.16]);
    }
    // storefront (lounge) with upper punched floors
    const upper = (e) => { strip(e, 0, e.len, 1, 6, () => W1); top(e, 0, e.len, T6, COPE6); };
    const store = (e) => {
      B.wall(e, 0, e.len, 0, 0.3, 'wvcTrim');
      glassRun(e, 0, e.len, 0.3, 3.7, 1.25, [2.75]);
      slab(e, -0.02, e.len + 0.02, 3.7, 3.85, 0.08, 0.05, 'alu');
      B.wall(e, 0, e.len, 3.85, G, S);
    };
    for (const e of chords(quad, sT + 2.2, sDoor - 1.2, 2.9)) { store(e); upper(e); }
    {
      const e = E(quad.at(sDoor - 1.2), quad.at(sDoor + 1.2));
      B.wall(e, 0, 0.2, 0, G, S); B.wall(e, e.len - 0.2, e.len, 0, G, S);
      notches.push(recess(e, e.len / 2, 2.0, 3.0, 1.2, cDoor2, 'wvcTrim', G));
      upper(e);
    }
    for (const e of chords(quad, sDoor + 1.2, sSF1, 2.9)) { store(e); upper(e); }
    // west part: punched ground, maroon door + lamp, then the projecting glazed bay stack at the corner
    const wes = chords(quad, sSF1, sBay - 1.7, 2.9);
    wes.forEach((e, i) => {
      if (i === 0) {
        B.wall(e, 0, e.len, 2.6, G, S);
        const u0 = (e.len - 1.4) / 2; B.wall(e, 0, u0, 0, 2.6, S); B.wall(e, u0 + 1.4, e.len, 0, 2.6, S);
        B.grid(e, { u0, u1: u0 + 1.4, y0: 0, y1: 2.6, cols: 1, rows: 1, cell: cMaroon, off: 0.01 });
        slab(e, u0 - 0.15, u0 + 1.55, 2.62, 2.72, 0.5, 0, 'alu');
        const [lx, lz] = K.at(e, u0 - 0.4, 0.1); lamps.push([lx, lz, 2.1, e.angle, 0.16]);
      } else strip(e, 0, e.len, 0, 1, () => WG);
      upper(e);
    });
    {
      const e = E(quad.at(sBay - 1.7), quad.at(L));
      strip(e, 0, e.len, 0, 1, () => WG);
      const uc = e.len / 2 - 0.3;
      strip(e, 0, e.len, 1, 6, () => WB3, uc - e.len / 2);
      // projecting bay frame: precast fins + floor ledges, 0.45 m out
      for (let f = 1; f <= 6; f++) slab(e, uc - 1.75, uc + 1.75, Y(f) + 0.35, Y(f) + 0.55, 0.45, 0, 'wvcTrim');
      for (const s of [-1, 1]) slab(e, uc + s * 1.65 - 0.1, uc + s * 1.65 + 0.1, Y(1) + 0.35, Y(6) + 0.55, 0.45, 0, 'wvcTrim');
      top(e, 0, e.len, T6, COPE6);
    }
  }

  // ================================================================ NW FACE (Tavern Way; oblique views only)
  {
    const nw = E(NWQ, WC);                       // a = quad corner (left seen from Tavern Way)
    const c = (u, upper) => ({ u, win: (f) => (f === 0 ? WG : upper(f)) });
    columns(nw, 0, 12.4, 6, [c(1.9, () => WB3), c(5.3, () => W1), c(7.9, () => W1), c(10.4, () => W1)]);
    const uB = nw.len - 2.6;
    strip(nw, 12.4, nw.len, 0, 1, () => WG, 0.6);
    B.wall(nw, 12.4, uB, Y(1), Y(5), S); bands(nw, uB, nw.len, 1, 5); B.wall(nw, 12.4, nw.len, Y(5), T6, S);
    for (let f = 1; f <= 6; f++) slab(nw, 0.1, 3.7, Y(f) + 0.35, Y(f) + 0.55, 0.45, 0, 'wvcTrim');
    slab(nw, 3.5, 3.7, Y(1) + 0.35, Y(6) + 0.55, 0.45, 0, 'wvcTrim');
    top(nw, 0, nw.len, T6, COPE6);
  }

  // ================================================================ TIP TOWER inner walls (exposed above the roofs)
  {
    const tipPoly = [T1, TIP, E2, T2, T3];
    for (const [a, b] of [[T1, T3], [T3, T2]]) {
      const e = E(a, b, tipPoly);
      B.wall(e, 0, e.len, T5, T7, S);
      top(e, 0, e.len, T7, TIP_TOP, true);
    }
    B.flat(tipPoly, TIP_TOP - 0.1, 'wvcRoof');
    B.roofUnits([[-266.2, 338.2, 2.0, 1.6, 1.2, sw.angle]], TIP_TOP - 0.1);
  }

  // ================================================================ ROOFS
  {
    // 22.5 m roof: footprint minus the SW mansard strip
    const c0 = sw.nx * WC[0] + sw.nz * WC[1] - SW_SET;
    const roof = K.clipHalf(P, sw.nx, sw.nz, c0);
    B.flat(roof, COPE6 - 0.05, 'wvcRoof');
    // central spine mansard 22.5 -> 25.5
    const base = K.orientCW(SPINE_P);
    const ar = (p) => Math.abs(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0));
    let topR = K.offsetPoly(base, -1.1); if (ar(topR) > ar(base)) topR = K.offsetPoly(base, 1.1);
    const pos = [], n = base.length, y0 = COPE6 - 0.05;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a0 = base[i], b0 = base[j], a1 = topR[i], b1 = topR[j];
      pos.push(a0[0], y0, a0[1], b0[0], y0, b0[1], b1[0], SPINE, b1[1], a0[0], y0, a0[1], b1[0], SPINE, b1[1], a1[0], SPINE, a1[1]);
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const nrm = g.attributes.normal; let down = 0; for (let i = 0; i < nrm.count; i++) if (nrm.getY(i) < 0) down++;
    if (down > nrm.count / 2) {
      for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
      g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    }
    const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] + pos[i + 2], pos[i + 1]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    B.add('wvcRoof', g);
    B.flat(topR, SPINE, 'wvcRoof');
    // units on the spine (BPDA 27.5 / 27.8 boxes; Esri light unit) and roof hatches / small units on the 22.5 roof (Esri)
    B.roofUnits([[-264.9, 307.0, 2.2, 3.0, 2.0, 0.35], [-268.6, 317.4, 2.7, 3.2, 2.3, 0.4]], SPINE, 'wvcUnit');
    // light boxes / hatches from the BPDA 2023 ortho (true-ortho): spine (-279.5,322.5), (-276,319.5); low roof (-283.3,324.5) ...
    B.roofUnits([[-279.5, 322.5, 1.6, 1.6, 1.0, 0.45], [-276.0, 319.5, 1.2, 1.2, 0.9, 0.45], [-272.5, 323.5, 1.0, 1.0, 0.8, 0.45]], SPINE, 'wvcUnit');
    B.roofUnits([[-283.3, 324.5, 2.0, 1.8, 1.2, 0.5], [-292.0, 316.5, 1.0, 1.0, 0.8, 0.5], [-297.0, 313.0, 1.2, 1.0, 0.8, 0.5],
      [-288.5, 315.0, 0.9, 0.9, 0.7, 0.5]], COPE6 - 0.05, 'wvcUnit');
    // light paver walkways on the 22.5 m roof (ortho white lines)
    const walk = (a, b) => { const e = K.edge(a, b); B.flat(K.orientCW([K.at(e, 0, 0.45), K.at(e, e.len, 0.45), K.at(e, e.len, -0.45), K.at(e, 0, -0.45)]), COPE6 - 0.02, 'wvcTrim'); };
    walk([-295.5, 309.8], [-298.2, 319.8]); walk([-298.2, 319.8], [-287.5, 321.5]); walk([-287.5, 321.5], [-283.0, 319.8]);
  }

  // ---- lamps (night): [x, z, y, rotY, size]
  for (const [x, z, y, r, s = 0.35] of lamps) B.box(s, s > 0.3 ? 0.05 : 0.28, s > 0.3 ? s : 0.12, x, y, z, r, 'lamp');

  // ---- colliders: ground storey ring with the entrance recesses notched out (walkable to the doors), full above
  const colRing = notchRing(P, notches);
  ctx.colliders.addPolygon(colRing, 0, 3.0);
  ctx.colliders.addPolygon(P, 3.0, EAVE6);
  ctx.colliders.addPolygon(TW, 3.0, SCREEN_TOP);

  const res = B.flush();
  K.label({ name: 'West Village C', zh: '西村C楼', poly: P, teleport: { x: -282.0, z: 274.0, yaw: 180 } });
  console.log('[b/westvillage/west-village-c]', 'draw calls', res.drawCalls, 'tris', Math.round(res.tris));
}

/** insert rectangular notches (entrance recesses) into a ring: each n = {c, nx, nz (outward), tx, tz, hw, d} */
function notchRing(P, notches) {
  let ring = P.slice();
  for (const n of notches) {
    const rel = (v) => [(v[0] - n.c[0]) * n.tx + (v[1] - n.c[1]) * n.tz, (v[0] - n.c[0]) * n.nx + (v[1] - n.c[1]) * n.nz];
    // find the ring edge the door sits on (closest edge to c)
    let bi = -1, bd = 1e9;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((n.c[0] - a[0]) * dx + (n.c[1] - a[1]) * dz) / L2));
      const d = Math.hypot(a[0] + dx * t - n.c[0], a[1] + dz * t - n.c[1]);
      if (d < bd) { bd = d; bi = i; }
    }
    if (bi < 0 || bd > 1.5) continue;
    // remove vertices within the door span (near the facade), insert the notch between neighbours
    const keep = (v) => { const [u, w] = rel(v); return !(Math.abs(u) < n.hw && Math.abs(w) < 1.0); };
    const a = ring[bi], dirSign = Math.sign(rel(ring[(bi + 1) % ring.length])[0] - rel(a)[0]) || 1;
    const pt = (u, w) => [n.c[0] + n.tx * u + n.nx * w, n.c[1] + n.tz * u + n.nz * w];
    const notch = [pt(-n.hw * dirSign, 0), pt(-n.hw * dirSign, -n.d), pt(n.hw * dirSign, -n.d), pt(n.hw * dirSign, 0)];
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      if (keep(ring[i])) out.push(ring[i]);
      if (i === bi) out.push(...notch);
    }
    ring = out;
  }
  return ring;
}
