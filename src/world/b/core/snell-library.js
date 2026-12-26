// Snell Library (1990) — 360 Huntington Ave. Light grey granite-aggregate precast, NW corner tower, double-height
// recessed entrances on the NW plaza and the west side, stepped (sawtooth) SE facade on the Orange Line cut.
// Spec + references: research/buildings/snell-library/spec.md
import * as THREE from 'three';
import { Kit, nightLit, frame } from './_kit/index.js';
import { getBpdaRaw } from '../../lib/bpda.js';
import PLAN from './_site/snell-undercroft-plan.json';

export const meta = {
  name: 'Snell Library', zh: '斯内尔图书馆', region: 'core',
  sources: [
    'bpda:BOS-VISND-88KMX-YAPUJ', 'osm:w29566437',
    'commons:File:Snell Library, Northeastern University.jpg',
    'commons:File:Snell Library - Northeastern University (54954549030).jpg',
    'commons:File:Snell Library entrance Boston MA 2023-06-26 15-40-37.jpg',
    'commons:File:Snell Library entrance Boston MA 2023-06-26 15-43-09.jpg',
    'commons:File:Northwest Corner of Snell Library, Northeastern University August 2025.jpg',
    'commons:File:West side of Snell Library, Northeastern University August 2025.jpg',
    'mapillary:4110086665720649',
    'bpda:ortho-2023', 'neu-arcgis:BikeRacks_Public', 'neu-arcgis:AccessibleEntrance', 'neu-arcgis:BlueLightPhones',
    'owner-photos:snell-30..47 (reference only, gitignored)',
  ],
};
export const replaces = ['w29566437'];

// ---- footprints (game metres) ----
// tower west/south sides and the main block's west face follow the BPDA massing / 2023 ortho roof edge: the OSM outline
// also takes in the open terrace and steps in front of the west arcade (~4.5 m), and has a 'corner block' that is open air.
const TOWER = [[68.2, 136.3], [65.3, 131.7], [64.0, 128.8], [61.2, 128.0], [60.8, 128.3], [59.8, 131.1], [61.1, 132.4], [64.2, 138.1]];
// NW wing: NE corner and north face on the BPDA Smart Model / 2023 ortho roof corner (111.43,112.66) -> (83.5,127.3); the OSM
// line (corner 110.7,112.0, kinks at 109.0,112.7 / 89.5,123.7 / 87.0,125.2) stood 0.3-1.1 m too far N (owner photo court-29,
// round 7: from the camera at 113.28,112.55 only the planter is visible where the OSM corner stood)
const NW_WING = [[111.43, 112.66], [115.1, 119.6], [87.5, 134.2], [83.5, 127.3]];
const ENTRY = [[83.5, 127.3], [87.5, 134.2], [72.2, 143.2], [68.2, 136.3]];
const NE_WING = [[139.7, 132.5], [142.1, 137.3], [146.7, 146.3], [149.5, 151.7], [143.0, 154.9], [133.3, 136.0]];
// SW wing: north + west walls on the BPDA Smart Model corners (NW 74.08,195.67 / SW 83.17,212.71, confirmed by the BPDA 2023
// ortho roof edge), 1-1.8 m SE of the OSM line; the east corners stay on the MAIN party wall (BPDA N / S edges extended)
const SW_WING = [[74.08, 195.67], [83.17, 212.71], [89.7, 209.2], [80.91, 192.0]];
const MAIN = [[89.5, 208.8], [80.3, 190.8], [76.9, 183.8], [80.1, 182.1], [72.6, 169.5], [69.6, 162.0], [73.1, 160.1], [61.9, 139.3], [64.2, 138.1], [68.2, 136.3],
  [72.2, 143.2], [87.5, 134.2], [115.1, 119.6], [125.9, 140.1], [133.3, 136.0], [143.0, 154.9], [144.5, 157.6], [136.9, 161.5],
  [138.1, 164.1], [131.0, 168.1], [131.9, 170.6], [125.6, 173.8], [126.4, 176.5], [120.0, 179.9], [121.8, 182.4], [114.2, 186.4],
  [115.0, 188.8], [107.9, 192.3], [109.2, 194.4], [102.2, 198.1], [103.5, 201.1]];
const OSM = [[82.0, 212.9], [72.3, 194.8], [80.3, 190.8], [76.9, 183.8], [80.1, 182.1], [72.6, 169.5], [69.0, 162.4], [55.6, 137.5], [61.4, 134.2], [59.8, 131.1], [60.8, 128.3], [61.2, 128.0], [64.0, 128.8], [65.3, 131.7], [68.2, 136.3], [87.0, 125.2], [89.5, 123.7], [109.0, 112.7], [110.7, 112.0], [112.0, 114.3], [125.9, 140.1], [139.7, 132.5], [142.1, 137.3], [146.7, 146.3], [149.5, 151.7], [143.0, 154.9], [144.5, 157.6], [136.9, 161.5], [138.1, 164.1], [131.0, 168.1], [131.9, 170.6], [125.6, 173.8], [126.4, 176.5], [120.0, 179.9], [121.8, 182.4], [114.2, 186.4], [115.0, 188.8], [107.9, 192.3], [109.2, 194.4], [102.2, 198.1], [103.5, 201.1]];

// ---- vertical structure (spec.md) ----
const T = 1.1;                 // entry terrace / ground floor level
const SOFFIT = 7.9;            // double-height colonnade soffit
const F2 = [6.2, 7.6], F3 = [10.0, 11.7], F4 = [14.8, 16.1], G = [1.7, 4.0];
const RIB = [9.9, 12.0];
const F2S = PLAN.levels.F2;    // underside of the floor-2 slab over the covered undercroft

// ---- ground level / open undercroft (plan in ./_site/snell-undercroft-plan.json, geometry in the .blend) ----
const FR = PLAN.frame;
/** plan (u, v) -> world [x, z] */
export const uvToXZ = (u, v) => [FR.o[0] + u * FR.u[0] + v * FR.v[0], FR.o[1] + u * FR.u[1] + v * FR.v[1]];
const W = (p) => uvToXZ(p[0], p[1]);
// outward normal, radians (atan2(x, z)): 'NW' = -v (plaza), 'NE' = -u (into the entrance void), 'W' = +u (west terrace)
const facingYaw = (f) => (f === 'NW' ? Math.atan2(-FR.v[0], -FR.v[1]) : f === 'NE' ? Math.atan2(-FR.u[0], -FR.u[1]) : Math.atan2(FR.u[0], FR.u[1]));
/** "Snell Library Classrooms | Lower Level" entrance in the undercroft (glass doors, closed), on the vestibule front that
 *  faces into the entrance void at its west end, right of the blue phone (owner photos snell-30/41/47). The basement classrooms
 *  behind it are lane B's (interiors); this shell only fixes where the door is. y = floor level, yaw = outward normal. */
export const LOWER_LEVEL_DOOR = (() => { const d = PLAN.lowerLevelDoor, [x, z] = W(d.uv); return { x, z, y: PLAN.levels.T, w: d.w, h: d.h, yaw: facingYaw(d.facing), label: d.label }; })();
/** second "Snell Library Classrooms" door of the same lower-level vestibule, on the west terrace (Commons ref 03). */
export const LOWER_LEVEL_DOOR_WEST = (() => { const d = PLAN.lowerLevelDoorWest, [x, z] = W(d.uv); return { x, z, y: PLAN.levels.T, w: d.w, h: d.h, yaw: facingYaw(d.facing), label: d.label }; })();

function pointInPoly(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

export async function build(ctx) {
  const K = new Kit(ctx, 'snell-library');
  // materials (≤ 12 draw calls incl. glass atlas + signs)
  const pre = K.stone('#aaa9a8', { bw: 3.0, bh: 2.05, speck: 4, vary: 0.035, joint: '#8e8d8c', rough: 0.92 });
  const plinth = K.stone('#5c5551', { bw: 1.2, bh: 0.55, rough: 0.35, vary: 0.04 });
  const granite = K.stone('#9a958f', { bw: 1.3, bh: 0.95, rough: 0.6, vary: 0.04 });   // r14: grey granite base (snell-33 north wall: ~0.62 x the precast; NE / E faces)
  const stair = K.stone('#a7a5a1', { bw: 1.6, bh: 0.16, sizeM: 3.2, vary: 0.05 });   // light grey granite (snell-42)
  const dark = K.metal('#2c2d2f', { rough: 0.5, metalness: 0.6 });
  const roofM = K.roofMat('#c9c8c3');
  const lampMat = new THREE.MeshStandardMaterial({ name: 'snell-lamp', color: '#e8e4da', emissive: new THREE.Color('#fff1d0'), emissiveIntensity: 0, roughness: 0.6 });
  nightLit(lampMat, 1.4, 0);
  const lamp = K.reg(lampMat, { shadow: false });
  const bronze = K.metal('#6e5236', { rough: 0.5, metalness: 0.45 });
  const cuts = [];   // collider carve-outs for walk-in entrance voids

  const OPEN = { depth: 0.28, reveal: pre };
  const masses = [];
  const mk = (poly, y1) => { const m = K.mass(poly, { y0: -2.0, y1, wall: pre }); m.zone(-2.0, T, granite);   // r14: grey granite base (snell-33), was the dark plinth stone   // r13k: walls reach down to the flattened basin (-1.44), not floating on y 0
   masses.push(m); return m; };
  const main = mk(MAIN, 20.4);
  const nwW = mk(NW_WING, 15.8);
  const ent = mk(ENTRY, 19.0);
  const neW = mk(NE_WING, 16.0);
  const swW = mk(SW_WING, 15.6);
  const tow = mk(TOWER, 22.8);
  // open ground storey: wall cut from 0 to y1 between world points p..q on mass m (the undercroft itself is in the .blend)
  const holes = [];
  const openGround = (m, p, q, y1) => {
    const i = m.edgeNear((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), a0 = m.sOf(i, p[0], p[1]), b0 = m.sOf(i, q[0], q[1]);
    const a = Math.max(0, Math.min(a0, b0)), b = Math.min(m.F[i].L, Math.max(a0, b0));
    m.opening(i, a, b, 0, y1, { depth: 0.001, type: null });
    holes.push({ m, i, a, b, y1 });
  };

  // edge + s-mapping helpers: E(m, p, q) -> {i, F, s(u)} where u = metres from world point p toward q along that edge
  const E = (m, p, q) => {
    const i = m.edgeNear((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), F = m.F[i];
    const sp = m.sOf(i, p[0], p[1]), sq = m.sOf(i, q[0], q[1]), sg = sq >= sp ? 1 : -1;
    return { i, F, m, L: Math.hypot(q[0] - p[0], q[1] - p[1]), s: (u) => sp + sg * u };
  };
  // window group: n lites of width w at pitch p, centred at u (along e), rows [[y0,y1]...]
  const group = (e, u, n, w, p, rows, type = 'silver1x1', sill = true) => {
    const s = e.s(u), s0 = s - ((n - 1) * p + w) / 2;
    for (const [y0, y1] of rows) {
      for (let k = 0; k < n; k++) e.m.opening(e.i, s0 + k * p, s0 + k * p + w, y0, y1, { ...OPEN, type });
      if (sill) K.box(pre, e.F, Math.min(s0, s0 + (n - 1) * p + w) - 0.15, Math.max(s0, s0 + (n - 1) * p + w) + 0.15, y0 - 0.14, y0, -0.01, 0.12);
    }
  };
  // continuous ribbon window u0..u1 with lites of ~module m
  const ribbon = (e, u0, u1, y0, y1, mod = 1.5, type = 'silver1x3') => {
    const a = Math.min(e.s(u0), e.s(u1)), b = Math.max(e.s(u0), e.s(u1));
    e.m.opening(e.i, a, b, y0, y1, { ...OPEN, depth: 0.3, type: null });
    const n = Math.max(1, Math.round((b - a) / mod)), du = (b - a) / n;
    for (let k = 0; k < n; k++) K.glass(e.F, a + k * du, a + (k + 1) * du, y0, y1, -0.3, type);
    K.box(pre, e.F, a - 0.1, b + 0.1, y0 - 0.16, y0, -0.01, 0.14);
  };
  const colliderBox = (F, s0, s1, d0, d1, y0, y1) => {
    const pts = [F.P(s0, 0, d0), F.P(s1, 0, d0), F.P(s1, 0, d1), F.P(s0, 0, d1)].map((p) => [p[0], p[2]]);
    ctx.colliders.addPolygon(pts, y0, y1);
  };
  // square column inside a recess (d negative = behind facade)
  const column = (e, u, d0, d1, y0, y1, w = 0.8) => {
    const s = e.s(u);
    K.box(pre, e.F, s - w / 2, s + w / 2, y0, y1, d0, d1);
    colliderBox(e.F, s - w / 2, s + w / 2, d0, d1, y0, y1);
  };
  // granite stair in front of the facade: n risers up to yTop, from u0..u1
  const steps = (e, u0, u1, n, yTop, run = 0.32) => {
    const a = Math.min(e.s(u0), e.s(u1)), b = Math.max(e.s(u0), e.s(u1)), rise = yTop / n, F = e.F;
    for (let k = 0; k < n; k++) K.box(stair, F, a, b, 0, yTop - k * rise, 0, (k + 1) * run, { bottom: false });
    const pts = [F.P(a, 0, 0), F.P(b, 0, 0), F.P(b, 0, n * run), F.P(a, 0, n * run)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFn(pts, (x, z) => { const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1]; return Math.max(0, Math.min(yTop, yTop - Math.floor(Math.max(0, d) / run) * rise)); });
    return { a, b, run: n * run };
  };
  // pipe railing along a frame line (s0..s1 at distance d), height h, with posts
  const rail = (F, s0, s1, d, y0, y1, h = 1.0) => {
    const L = s1 - s0;
    K.geom(dark, railGeom(F, s0, s1, d, y0, y1, h));
    const n = Math.max(1, Math.round(Math.abs(L) / 1.6));
    for (let k = 0; k <= n; k++) { const s = s0 + L * k / n, y = y0 + (y1 - y0) * k / n; K.box(dark, F, s - 0.025, s + 0.025, y, y + h, d - 0.025, d + 0.025, { bottom: false }); }
  };
  const railGeom = (F, s0, s1, d, y0, y1, h) => {
    const g = new THREE.BufferGeometry(), r = 0.03;
    const A = F.P(s0, y0 + h, d), B = F.P(s1, y1 + h, d);
    const pos = [], nor = [];
    const quad = (p0, p1, p2, p3, n) => { pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); for (let k = 0; k < 6; k++) nor.push(...n); };
    const up = [0, r, 0], out = [F.n[0] * r, 0, F.n[1] * r];
    const add = (p, v, sgn = 1) => [p[0] + v[0] * sgn, p[1] + v[1] * sgn, p[2] + v[2] * sgn];
    quad(add(A, up), add(B, up), add(add(B, up), out), add(add(A, up), out), [0, 1, 0]);
    quad(add(A, out), add(B, out), add(B, up), add(A, up), [F.n[0], 0, F.n[1]]);
    quad(add(A, out, -1), add(A, up), add(B, up), add(B, out, -1), [-F.n[0], 0, -F.n[1]]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    return g;
  };
  // double-height (or single) recessed colonnade/entrance: u0..u1, y T..top, depth dep
  const recess = (e, u0, u1, top, dep, { glassG = 'silver2x2', glass2 = 'silver2x2', two = true, doors = [], lamps = true } = {}) => {
    const a = Math.min(e.s(u0), e.s(u1)), b = Math.max(e.s(u0), e.s(u1));
    const panes = two ? [[T, 4.3, glassG], [5.1, 6.9, glass2]] : [[T, top - 0.3, glassG]];
    const spandrels = two ? [[4.3, 5.1, pre], [6.9, top, pre]] : [[top - 0.3, top, pre]];
    e.m.opening(e.i, a, b, T, top, { depth: dep, reveal: pre, panes, spandrels, lit: true });
    for (const [du, w] of doors) { const s = e.s(du); K.glass(e.F, s - w / 2, s + w / 2, T, T + 2.7, -dep + 0.04, 'door2', true); }
    if (two) K.box(pre, e.F, a, b, 4.3, 5.1, -dep, -dep + 0.35); // floor-2 slab edge
    if (lamps) { const n = Math.max(1, Math.round((b - a) / 3.2)); for (let k = 0; k < n; k++) { const s = a + (k + 0.5) * (b - a) / n; K.box(lamp, e.F, s - 0.2, s + 0.2, top - 0.04, top, -dep * 0.55 - 0.2, -dep * 0.55 + 0.2); } }
    return { a, b };
  };

  // raised light-metal letters: light face + dark offset copy behind reads as relief/shadow
  const letters = (F, s, y, text, h) => {
    const o = { h, font: 'Optima, Candara, "Segoe UI", Helvetica, sans-serif', weight: '600', spacing: 0.12 };
    K.sign(F, s + 0.035, y - 0.04, text, { ...o, color: '#4a4b4e', d: 0.03 });
    K.sign(F, s, y, text, { ...o, color: '#d9dbdd', d: 0.1, glow: true, glowColor: '#f4f0e6' });
  };
  // deep two-storey entrance void you can walk into: front plane (fascia above SOFFIT + columns), floor-2 glazing set
  // back upDep on a slab, ground-floor glass/doors dep back under a deep soffit with downlights.
  // openA: no reveal / collider on the u0 side, so the void runs on into the neighbouring open colonnade
  const entrance = (e, u0, u1, { dep = 5.0, upDep = 3.2, cols = [], colW = 0.85, doors = [], doorType = 'door2', surround = false, glassG = 'alu3x2', openA = false, openB = false, walk = true, faceFrom, f2Bands } = {}) => {
    const a = Math.min(e.s(u0), e.s(u1)), b = Math.max(e.s(u0), e.s(u1)), F = e.F;
    if (openA) {
      e.m.opening(e.i, a, b, T, SOFFIT, { depth: 0.001, type: null });
      K.glass(F, a, b, T, 4.5, -dep, glassG, true);
      K.box(pre, F, a, b, 4.5, SOFFIT, -dep - 0.02, -dep + 0.01);
      if (!openB) K.box(pre, F, b, b + 0.3, T, SOFFIT, -dep, 0);    // reveal on the u1 side only (openB: covered strip runs on)
      K.box(pre, F, a, b, SOFFIT, SOFFIT + 0.3, -dep, 0);           // deep soffit
    } else e.m.opening(e.i, a, b, T, SOFFIT, { depth: dep, reveal: pre, panes: [[T, 4.5, glassG]], spandrels: [[4.5, SOFFIT, pre]], lit: true });
    K.box(pre, F, a, b, 4.45, 5.05, -dep, -upDep);                 // floor-2 slab with upturn
    if (f2Bands) {
      // r13 (Commons 04): per bay a band of n lites (sill 5.6) with stone margins, stone everywhere else
      K.box(pre, F, a, b, 5.05, 5.6, -upDep - 0.1, -upDep);
      let s0 = a;
      for (const [u0b, u1b, nb] of f2Bands) {
        const ba = Math.min(e.s(u0b), e.s(u1b)), bb = Math.max(e.s(u0b), e.s(u1b)), dub = (bb - ba) / nb;
        if (ba > s0 + 0.01) K.box(pre, F, s0, ba, 5.6, 7.35, -upDep - 0.1, -upDep);
        for (let k = 0; k < nb; k++) K.glass(F, ba + k * dub, ba + (k + 1) * dub, 5.6, 7.35, -upDep - 0.06, 'silver2x2');
        for (let k = 0; k <= nb; k++) K.box(dark, F, ba + k * dub - 0.04, ba + k * dub + 0.04, 5.6, 7.35, -upDep - 0.1, -upDep - 0.02);
        s0 = bb;
      }
      if (b > s0 + 0.01) K.box(pre, F, s0, b, 5.6, 7.35, -upDep - 0.1, -upDep);
    } else {
      const n = Math.max(1, Math.round((b - a) / 1.5)), du = (b - a) / n;
      for (let k = 0; k < n; k++) K.glass(F, a + k * du, a + (k + 1) * du, 5.05, 7.35, -upDep - 0.06, 'silver2x2');
      for (let k = 0; k <= n; k++) K.box(dark, F, a + k * du - 0.04, a + k * du + 0.04, 5.05, 7.35, -upDep - 0.1, -upDep - 0.02);
    }
    K.box(pre, F, a, b, 7.35, SOFFIT, -dep, -upDep);               // head over floor-2 glass
    for (const [uu, w] of doors) {
      const s = e.s(uu), d0 = -dep + 0.02;
      K.glass(F, s - w / 2, s + w / 2, T, T + 2.7, d0 + 0.03, doorType, true);
      if (surround) {
        K.box(bronze, F, s - w / 2 - 0.3, s - w / 2, T, T + 3.2, d0, d0 + 0.14);
        K.box(bronze, F, s + w / 2, s + w / 2 + 0.3, T, T + 3.2, d0, d0 + 0.14);
        K.box(bronze, F, s - w / 2, s + w / 2, T + 2.7, T + 3.2, d0, d0 + 0.14);
      }
    }
    for (const u of cols) column(e, u, -colW - 0.1, -0.1, T, SOFFIT, colW);
    for (const dd of [1.1, 2.3]) { const nl = Math.max(1, Math.round((b - a) / 2.6)); for (let k = 0; k < nl; k++) { const s = a + (k + 0.5) * (b - a) / nl; K.box(lamp, F, s - 0.18, s + 0.18, SOFFIT - 0.03, SOFFIT, -dd - 0.18, -dd + 0.18); } }
    for (let k = 0; k < Math.max(1, Math.round((b - a) / 3)); k++) { const s = a + (k + 0.5) * (b - a) / Math.max(1, Math.round((b - a) / 3)); K.box(lamp, F, s - 0.18, s + 0.18, 4.42, 4.45, -dep + 0.6, -dep + 0.96); }
    const xz = (q) => [q[0], q[2]];
    if (walk !== false) ctx.walkable.addFlat([xz(F.P(a, 0, 0.01)), xz(F.P(b, 0, 0.01)), xz(F.P(b, 0, -dep)), xz(F.P(a, 0, -dep))], T);
    // faceFrom: the podium-face collider along the face starts at u = faceFrom (a stair runs in front of the rest)
    const fs = faceFrom === undefined ? null : [Math.min(e.s(faceFrom), e.s(u1)), Math.max(e.s(faceFrom), e.s(u1))];
    cuts.push({ m: e.m, i: e.i, a, b, dep, openA, openB, face: fs });
    return { a, b };
  };
  // dark granite cheek walls flanking a stair (s0/s1 = stair ends, run = stair depth)
  const cheeks = (F, s0, s1, run) => {
    for (const [c0, c1] of [[s0 - 0.55, s0], [s1, s1 + 0.55]]) {
      K.box(plinth, F, c0, c1, 0, T + 0.5, -0.02, run);
      colliderBox(F, c0, c1, 0, run, 0, T + 0.5);
    }
  };

  // =============================== NW facade (edge 7, plaza) ===============================
  // --- low wing: u from the NE corner (111.43,112.66) toward (83.5,127.3), 31.53 m, 5 bays x 6.31
  {
    const e = E(nwW, NW_WING[0], [83.5, 127.3]);
    const L = e.L, bw = L / 5;
    recess(e, 0.5, L - 0.5, 4.6, 2.6, { two: false, glassG: 'silver2x2' });
    // r14: the arcade terrace is reached from the ADA ramp head (u 0.5-2.2) and the 6-riser stair (u 20.4-31.2): cut the
    // mass wall below the recess (0..T on the face line, 0.2 m in front of the terrace edge) and keep the edge collider
    // only above the arcade (the terrace edge itself has PLAN colliders: terraceEdgeU, columns)
    { const a = Math.min(e.s(0.5), e.s(L - 0.5)), b = Math.max(e.s(0.5), e.s(L - 0.5)); e.m.opening(e.i, a, b, 0, T, { depth: 0.001, type: null }); holes.push({ m: e.m, i: e.i, a, b, y1: 4.6 }); }
    for (let k = 1; k < 5; k++) column(e, k * bw, -1.0, -0.2, T, 4.6, 0.75);
    // (terrace rail, ramp and walkable: undercroft plan / .blend)
    for (let k = 0; k < 5; k++) { group(e, (k + 0.5) * bw, 3, 1.3, 1.75, [F2]); group(e, (k + 0.5) * bw, 3, 1.3, 1.75, [F3]); }
    // pier lines (shallow vertical reveals between bays)
    for (let k = 1; k < 5; k++) K.box(pre, e.F, e.s(k * bw) - 0.3, e.s(k * bw) + 0.3, 4.6, 15.3, -0.01, 0.06);
    // NE end of the wing (on edge 6 line)
    const e2 = E(nwW, NW_WING[0], [115.1, 119.6]);
    group(e2, 4.0, 2, 1.3, 1.75, [F2, F3]);
  }
  // --- entrance block: u from (83.5,127.3) toward (68.2,136.3), 17.75 m
  {
    const e = E(ent, [83.5, 127.3], [68.2, 136.3]);
    // double-height void (0..SOFFIT) and, right of it, the floor-2-high opening in front of the Lower Level vestibule;
    // void, U-shaped floor-2 glazing, columns, steps and the #LIKEAHUSKY column are modelled in the .blend
    openGround(ent, W([31.2, 0]), W([33.7, 0]), F2S);   // arcade bay west of the void pier (owner photo snell-47)
    openGround(ent, W([33.7, 0]), W([46.7, 0]), SOFFIT);
    openGround(ent, W([46.7, 0]), [68.2, 136.3], F2S);
    // pier faces flanking the void (slightly projecting); the right pier is a free column below the soffit
    K.box(pre, e.F, e.s(1.7), e.s(2.4), 0, 19.0, -0.01, 0.12);
    K.box(pre, e.F, e.s(15.4), e.s(16.1), SOFFIT, 19.0, -0.01, 0.12);
    letters(e.F, e.s(8.9), 8.95, 'SNELL  LIBRARY', 0.55);
    K.box(pre, e.F, e.s(2.4), e.s(15.4), 7.85, 7.95, -0.01, 0.08); // soffit edge band
    ribbon(e, 2.9, 14.9, RIB[0], RIB[1]);
    group(e, 5.6, 4, 1.05, 1.6, [F4], 'silver1x1');
    group(e, 12.2, 4, 1.05, 1.6, [F4], 'silver1x1');
    group(e, 0.85, 1, 1.0, 1, [F2, F3], 'silver1x1');
    group(e, 16.9, 1, 0.9, 1, [F3], 'silver1x1');
    // wall-mounted floodlight on the parapet (visible in refs 00/01)
    K.box(dark, e.F, e.s(1.0) - 0.2, e.s(1.0) + 0.2, 19.0, 19.5, 0, 0.3);
  }
  // --- corner tower: glazed 2-storey base on N/NE faces, vertical glass slit on the north face
  {
    const eN = E(tow, [64.0, 128.8], [61.2, 128.0]);
    // full-height recessed glazed slot (1.2 m) up the middle of the north face, rows matching the panel joints
    const J = [7.6]; for (let y = 9.0; y < 22; y += 2.25) J.push(y); J.push(22.45);
    const eS = E(tow, [60.8, 128.3], [59.8, 131.1]);   // WNW face, faces the Commons camera (ref 01)
    const sc = (eS.s(0) + eS.s(2.97)) / 2, s0 = sc - 0.6, s1 = sc + 0.6;
    const slot = []; for (let k = 0; k < J.length - 1; k++) slot.push([J[k] + (k ? 0.06 : 0), J[k + 1] - 0.06, 'silver1x3']);
    eS.m.opening(eS.i, s0, s1, 7.6, 22.45, { depth: 0.45, reveal: pre, panes: slot, spandrels: J.slice(1, -1).map((y) => [y - 0.06, y + 0.06, dark]), lit: true, litPer: true });
    // glazed corner at the base: N face (full width, slot continues into it) + NE faces
    const baseP = [[T + 0.1, 4.5, 'silver2x2'], [4.5, 7.5, 'silver2x2']], BO = { depth: 0.15, reveal: dark, panes: baseP, lit: true };
    eN.m.opening(eN.i, Math.min(eN.s(0.0), eN.s(2.91)), Math.max(eN.s(0.0), eN.s(2.91)), T + 0.1, 7.5, BO);
    eS.m.opening(eS.i, Math.min(eS.s(0.0), eS.s(2.97)), Math.max(eS.s(0.0), eS.s(2.97)), T + 0.1, 7.5, BO);
    const eNE = E(tow, [65.3, 131.7], [64.0, 128.8]);
    eNE.m.opening(eNE.i, Math.min(eNE.s(0), eNE.s(3.18)), Math.max(eNE.s(0), eNE.s(3.18)), T + 0.1, 7.5, BO);
    const eNE2 = E(tow, [68.2, 136.3], [65.3, 131.7]);
    // r13f (snell-34): this face shows a one-storey shop window from the void pier on (the 2-storey glass is the corner only)
    eNE2.m.opening(eNE2.i, Math.min(eNE2.s(0.35), eNE2.s(3.95)), Math.max(eNE2.s(0.35), eNE2.s(3.95)), T + 0.1, T + 2.5, { depth: 0.15, reveal: dark, panes: [[T + 0.1, T + 2.5, 'silver2x2']], lit: true });
    // horizontal panel joints (projecting reveals) on every face, interrupted by the slot
    tow.F.forEach((F, i) => {
      if (F.L < 0.5) return;
      for (const y of J.slice(1, -1)) {
        if (i === eS.i) { K.box(pre, F, -0.04, s0, y - 0.06, y + 0.06, -0.01, 0.05); K.box(pre, F, s1, F.L + 0.04, y - 0.06, y + 0.06, -0.01, 0.05); }
        else K.box(pre, F, -0.04, F.L + 0.04, y - 0.06, y + 0.06, -0.01, 0.05);
      }
      K.box(pre, F, -0.05, F.L + 0.05, 7.5, 7.9, -0.01, 0.07);
    });
    // west face of the tower (BPDA: (61.1,132.4) -> (64.2,138.1)): one window column
    const eW = E(tow, [61.1, 132.4], [64.2, 138.1]);
    group(eW, 3.2, 1, 0.9, 1, [F3, F4], 'silver1x1');
    // main block's short NW face behind the tower: classroom porch under floor 2 (Commons ref 03, ref 01)
    openGround(main, [64.2, 138.1], [61.9, 139.3], F2S);
  }

  // =============================== W facade (edge 9, toward Snell Engineering) ===============================
  {
    // e1: BPDA roof edge (61.9,139.3) -> (73.1,160.1) = the west column line (u = 56 in the plan). Below the soffit the
    // facade is open: classroom porch (floor 2 above) then three double-height arcade bays (columns, terrace, glazing,
    // steps, ramp, planter in the .blend).
    const e1 = E(main, [61.9, 139.3], [73.1, 160.1]);
    // r13 (snell-45/46, Commons 04, isec-exp-22): the outer layer (columns u 55.5) runs to the floor-3 soffit; floor 2 is
    // a recessed inner layer (plan floor2Faces e1Inner, u 53.0) and the cafe sits under it -- open to SOFFIT here
    openGround(main, W([56.0, -0.5]), W([56.0, 4.4]), SOFFIT);
    openGround(main, W([56.0, 4.4]), W([56.0, 23.0]), SOFFIT);
    const sv = (v) => v + 0.55;     // e1 s from plan v
    const piers = [4.4, 10.6, 16.8, 22.55].map(sv);
    for (let k = 0; k < 3; k++) { const c = (piers[k] + piers[k + 1]) / 2; group(e1, c, 3, 1.3, 1.75, [F3]); group(e1, c, 4, 1.05, 1.5, [F4]); }
    group(e1, sv(1.9), 1, 1.0, 1, [F3, F4]);
    for (const sp of piers) K.box(pre, e1.F, e1.s(sp) - 0.45, e1.s(sp) + 0.45, SOFFIT, 17.0, -0.01, 0.07);
    K.box(pre, e1.F, e1.s(0.0), e1.s(e1.L), SOFFIT - 0.05, SOFFIT + 0.05, -0.01, 0.1);   // soffit edge band (r13: at the floor-3 soffit)
    // jog back out to the e2/e3 line (73.1,160.1) -> (69.6,162.0); open below floor 2 so the arcade runs on into e2
    const eJ = E(main, [73.1, 160.1], [69.6, 162.0]);
    openGround(main, [73.1, 160.1], [69.6, 162.0], F2S);
    group(eJ, 2.0, 1, 1.0, 1, [F3, F4]);
    // e2: (69.6,162.0) -> (72.6,169.5): double-height colonnade continuous with the west arcade and the e3 entrance
    // (owner photos snell-40/42, isec-exp-22, Commons ref 04); columns, terrace, glazing set back in the .blend
    const e2 = E(main, [69.6, 162.0], [72.6, 169.5]);
    openGround(main, [69.6, 162.0], [72.6, 169.5], SOFFIT);
    K.box(pre, e2.F, e2.s(0.0), e2.s(e2.L), SOFFIT - 0.05, SOFFIT + 0.05, -0.01, 0.1);   // soffit edge band
    group(e2, 4.0, 3, 1.3, 1.75, [F3]);
    group(e2, 4.0, 4, 1.05, 1.5, [F4]);
    // e3: (72.6,169.5) -> (80.1,182.1): main west entrance with SNELL LIBRARY (ref 04)
    const e3 = E(main, [72.6, 169.5], [80.1, 182.1]);
    // the double-height bay runs the whole e3 face to the jog corner (owner photo snell-42: tall pillar under the high
    // soffit, the one-storey canopy only beyond the jog pier; Commons ref 04). Round 7 (snell-42 at the pose_fit pose):
    // the ground-floor glass stands 8.5 m behind the BPDA roof edge (u 53.1) and the high bay reaches 7 m in, so the
    // floor-2 face above the far canopy shows over the deep covered terrace as in the photo
    // r13 (Commons 04, pose OK: soffit fascia u 61.7, floor-2 face top u 59.3-59.8): the inner layer is shallow -- floor-2
    // face 2.2 m behind the columns, doors/glass ~1 m further back under it (PLAN.e3)
    // r13 (snell-41 at the doors looking S, snell-42): the ground floor south of the door bay is a deep covered terrace
    // back to the r10 glass line (PLAN.e3.backU); only the door bay between the tall columns (s 0 .. doorBayV - 31)
    // comes forward to PLAN.e3.glassU (Commons 04: two bronze double doors with a fixed glass panel between them)
    entrance(e3, 0.0, e3.L, { dep: 61.6 - PLAN.e3.backU, upDep: 61.6 - PLAN.e3.floor2U, cols: [], doors: [], glassG: 'black2x2', openA: true, openB: true, walk: false, faceFrom: 9.0, f2Bands: [[0.9, 6.0, 6], [8.6, 13.7, 6]] });
    // r13i (owner: "still a step" at the e3 upper flight): the mass's plinth wall (0..T on the BPDA edge, u 61.58-61.50)
    // stood across the upper flight as a 0.48 m face from the landing to the terrace; cut it over the flight width
    // (plan v 31.2-38.0), the .blend stair + landing prisms fill the opening
    { const s0 = e3.s(31.2 - 31.0), s1 = e3.s(38.0 - 31.0); e3.m.opening(e3.i, Math.min(s0, s1), Math.max(s0, s1), 0, T, { depth: 0.001, type: null }); }
    {
      // r13b (owner on snell-42: doors at ~10 o'clock, wide covered terrace, no box on it): the doors stand ON the inner
      // glass line PLAN.e3.backU; positions from the Commons 04 door-frame rays at that depth (PLAN.e3.doors, plan v)
      const E3 = PLAN.e3, dB = -(61.6 - E3.backU), F = e3.F, ss = (v) => e3.s(v - 31.0);
      const rng = (v0, v1) => [Math.min(ss(v0), ss(v1)), Math.max(ss(v0), ss(v1))];
      const [a, b] = rng(E3.doorFrontV, E3.doorBayV), FT = T + E3.frameTop;
      K.box(pre, F, a, b, FT + 0.1, 4.45, dB - 0.02, dB + 0.3);                       // stone lintel band over the doors
      K.box(bronze, F, a, b, FT, FT + 0.1, dB - 0.02, dB + 0.16);                     // bronze head beam
      for (const [v0, v1] of [[31.0, E3.doorFrontV], [E3.doorBayV, E3.doorBayV + 0.5]]) { const [p0, p1] = rng(v0, v1); K.box(pre, F, p0, p1, T, 4.45, dB - 0.02, dB + 0.3); }
      for (const [vc, w] of E3.doors) {
        const [p0, p1] = rng(vc - w / 2, vc + w / 2), d0 = dB + 0.02;
        K.glass(F, p0 + 0.3, p1 - 0.3, T, FT - 0.35, d0 + 0.03, 'doorBronze2', true);
        K.box(bronze, F, p0, p0 + 0.3, T, FT, d0, d0 + 0.14);
        K.box(bronze, F, p1 - 0.3, p1, T, FT, d0, d0 + 0.14);
        K.box(bronze, F, p0 + 0.3, p1 - 0.3, FT - 0.35, FT, d0, d0 + 0.14);
      }
    }
    // two massive ~1.2 m square columns flank the doors and the letters (Commons ref 04: no middle column); regular
    // 7.1 m grid s 0.2 / 7.3 / (14.4 = jog corner). Located from owner photos snell-42 (column at the terrace edge with
    // the planter in front, none in the 3 m beside the camera) and isec-exp-22 (columns either side of the letters)
    // round 7: no ground column at s 0.2 -- at the snell-42 pose_fit pose (OK, 0.86 %) it would stand 7.5 m from the
    // camera at u 0.61-0.71 of the frame, where the photo shows the open stair; the pilaster above the soffit stays
    for (const u of [7.3]) { column(e3, u, -1.25, 0.05, T, SOFFIT, 1.2); K.box(stair, e3.F, e3.s(u - 0.7), e3.s(u + 0.7), 0, T + 0.35, -1.35, 0.15); }   // granite base block (snell-42), standing at the stair top edge
    for (const u of [0.2, 7.3]) K.box(pre, e3.F, e3.s(u - 0.6), e3.s(u + 0.6), SOFFIT, 20.4, -0.01, 0.12);
    // main steps run on from the e2 front flight (plan stairs e2Front, v 23-31) across the door bay; the planter in
    // front of the s 7.3 column is in the undercroft plan / .blend (south of it: the ISEC landscape planting bed)
    // round 9: the e3 steps are part of the plan fan stair e2e3Front (.blend + walkable in groundLevel)
    letters(e3.F, e3.s(3.75), 8.9, 'SNELL  LIBRARY', 0.45);   // ~0.45 m caps, centred on the door bay (ref 04)
    ribbon(e3, 1.0, 10.6, RIB[0], RIB[1]);
    group(e3, 3.1, 4, 1.05, 1.5, [F4]); group(e3, 8.5, 4, 1.05, 1.5, [F4]);
    group(e3, 13.2, 1, 1.0, 1, [F3, F4]);
    // south jog: (80.1,182.1)->(76.9,183.8) and (76.9,183.8)->(80.3,190.8): plain precast with a few lites
    const e4 = E(main, [76.9, 183.8], [80.3, 190.8]);
    // covered ground floor under the SW part, open to the jog and e4 by the elevator tower (snell-42, isec-exp-22);
    // depth estimated, interior (dark glazing, piers, downlights) in the .blend (PLAN.swCovered)
    openGround(main, [80.1, 182.1], [76.9, 183.8], F2S);
    openGround(main, [76.9, 183.8], [80.3, 190.8], F2S);
    group(e4, 3.9, 2, 1.3, 1.75, [F2, F3, F4]);
  }

  // =============================== SW low wing ===============================
  {
    // west wall: mesh-guarded light well between it and the ISEC deck's east edge, from the tower's SW corner (s -1.18, tower now parallel to the wing) to
    // the wing's SW corner (owner photo isec-exp-24; well in the .blend, same offsets as its LW_EDGE table)
    {
      const A = [74.08, 195.67], t = [0.47067, 0.88231], n = [-0.88231, 0.47067];
      const at = (s, o) => [A[0] + t[0] * s + n[0] * o, A[1] + t[1] * s + n[1] * o];
      const edge = [[-1.18, 1.58], [0, 1.71], [2, 1.92], [4, 2.13], [6, 2.31], [8, 2.46], [10, 2.56], [12, 2.62], [14.5, 2.67], [17.04, 2.66]];
      ctx.colliders.addPolyline([at(-1.18, 0), ...edge.map(([s, d]) => at(s, d - 0.15)), at(17.04, 0)], 0, 1.07);
      // the well floor is below grade and the engine's ground planes cover y < 0: as site-snell-curry-court does for its
      // sunken landing, the Snell GLB draws first (renderOrder -2) and an invisible depth cap over the well outline
      // (renderOrder -1, y 0.04) keeps the ground and paving layers off it
      const ring = [...edge.map(([s]) => at(s, 0.02)), ...edge.slice().reverse().map(([s, d]) => at(s, d - 0.15))];
      let capped = false;
      ctx.onUpdate(() => {
        if (capped) return;
        const roots = ctx.scene.children.filter((o) => o.userData.glb && /snell-library$/.test(o.userData.module || ''));
        if (!roots.length) return;
        capped = true;
        for (const r of roots) r.traverse((m) => { if (m.isMesh) m.renderOrder = -2; });
        const g = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, 0.04, 0);   // above site-core-paths' brick (0.028), which still runs to the old OSM wall line
        const cap = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
        cap.renderOrder = -1; cap.name = 'snell-library:lightwell-cap'; cap.userData.module = 'snell-library:cap';
        cap.matrixAutoUpdate = false; cap.updateMatrix(); cap.castShadow = false; cap.receiveShadow = false;
        ctx.scene.add(cap);
      });
    }
    const eN = E(swW, [80.91, 192.0], [74.08, 195.67]);
    group(eN, 3.9, 3, 1.3, 1.75, [G, F2, F3]);
    const eW = E(swW, [74.08, 195.67], [83.17, 212.71]);
    for (let k = 0; k < 3; k++) group(eW, 3.0 + k * 6.65, 3, 1.3, 1.75, [G, F2, F3]);
    const eS = E(swW, [83.17, 212.71], [89.7, 209.2]);
    group(eS, 3.7, 3, 1.3, 1.75, [G, F2, F3]);
  }

  // =============================== SSE sawtooth (rail side) ===============================
  {
    // walk the sawtooth from the SW wing to the NE wing (end of MAIN list, then its start)
    const saw = [[89.5, 208.8], [103.5, 201.1], [102.2, 198.1], [109.2, 194.4], [107.9, 192.3], [115.0, 188.8], [114.2, 186.4], [121.8, 182.4], [120.0, 179.9], [126.4, 176.5], [125.6, 173.8], [131.9, 170.6], [131.0, 168.1], [138.1, 164.1], [136.9, 161.5], [144.5, 157.6], [143.0, 154.9]];
    for (let k = 0; k < saw.length - 1; k++) {
      const p = saw[k], q = saw[k + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const e = E(main, p, q);
      if (L > 6) {
        const n = L > 12 ? 2 : 1;
        for (let j = 0; j < n; j++) group(e, L * (j + 0.5) / n, 3, 1.3, 1.75, [G, F2, F3, F4]);
      } else if (L > 2.4) {
        e.m.opening(e.i, Math.min(e.s(L / 2 - 0.3), e.s(L / 2 + 0.3)), Math.max(e.s(L / 2 - 0.3), e.s(L / 2 + 0.3)), 5.2, 16.1, { depth: 0.2, reveal: pre, type: 'silver1x3' });
      }
    }
    // NE wing SSE end
    const eS = E(neW, [149.5, 151.7], [143.0, 154.9]);
    group(eS, 3.6, 2, 1.3, 1.75, [G, F2, F3]);
  }

  // =============================== NE / service side ===============================
  {
    // NE wing ENE face: 5 structural bays (4.3 m) with pier lines, 3-lite groups per floor
    const e4 = E(neW, [139.7, 132.5], [149.5, 151.7]);
    for (let k = 0; k < 5; k++) group(e4, 2.16 + k * 4.3, 2, 1.3, 1.75, [G, F2, F3]);
    for (let k = 1; k < 5; k++) K.box(pre, e4.F, e4.s(k * 4.3) - 0.3, e4.s(k * 4.3) + 0.3, T, 15.2, -0.01, 0.06);
    const e5w = E(neW, [133.3, 136.0], [139.7, 132.5]);
    group(e5w, 3.6, 2, 1.3, 1.75, [F2, F3]);
    e5w.m.opening(e5w.i, Math.min(e5w.s(1.6), e5w.s(5.6)), Math.max(e5w.s(1.6), e5w.s(5.6)), 0.15, 4.0, { depth: 0.3, reveal: pre, type: 'louver' });
    // main block NNW face behind the NE wing (edge 5 west part): loading dock
    const e5 = E(main, [125.9, 140.1], [133.3, 136.0]);
    e5.m.opening(e5.i, Math.min(e5.s(1.2), e5.s(4.8)), Math.max(e5.s(1.2), e5.s(4.8)), 0.15, 4.2, { depth: 0.3, reveal: pre, type: 'louver' });
    group(e5, 6.4, 1, 1.0, 1, [F2, F3, F4]);
    K.box(dark, e5.F, e5.s(0.8), e5.s(5.2), 4.4, 4.6, 0, 1.6);  // dock canopy
    // main block NE face (115.1,119.6)->(125.9,140.1)  + its upper part above the NW wing
    const e6 = E(main, [115.1, 119.6], [125.9, 140.1]);
    for (let k = 0; k < 5; k++) group(e6, 2.33 + k * 4.66, 2, 1.3, 1.75, [G, F2, F3, F4]);
    for (let k = 1; k < 5; k++) K.box(pre, e6.F, e6.s(k * 4.66) - 0.3, e6.s(k * 4.66) + 0.3, T, 17.0, -0.01, 0.06);
    // main faces rising above the low wings (only the part above the wing roofs gets windows)
    const eA = E(main, [115.1, 119.6], [87.5, 134.2]);
    for (let k = 0; k < 5; k++) group(eA, 3.1 + k * 6.26, 3, 1.05, 1.5, [[16.6, 17.8]]);
  }

  // =============================== roofs ===============================
  const yMain = main.roof({ parapet: 0.9, coping: { mat: pre, h: 0.1, d: 0.06 }, mat: roofM });
  nwW.roof({ parapet: 0.9, coping: { mat: pre }, mat: roofM });
  ent.roof({ parapet: 1.0, coping: { mat: pre }, mat: roofM });
  neW.roof({ parapet: 0.9, coping: { mat: pre }, mat: roofM });
  swW.roof({ parapet: 0.9, coping: { mat: pre }, mat: roofM });
  tow.roof({ parapet: 0.7, coping: { mat: pre }, mat: roofM });

  // upper block / skylight ridge / penthouse straight from the BPDA massing (everything above the main roof)
  try {
    const raw = await getBpdaRaw('BOS-VISND-88KMX-YAPUJ');
    if (raw && raw.indices.length) addUpper(K, raw, { pre, glassRidge: dark, roofM, yMain });
  } catch (err) { console.warn('[b/core/snell-library] bpda upper block failed', err); }

  // rooftop units on the main roof (visible from Columbus Ave / aerial)
  for (const [x, z, w, d, h] of [[128.6, 155.0, 3.2, 2.2, 1.6], [121.0, 172.0, 2.6, 2.0, 1.4], [86.0, 196.0, 3.0, 2.2, 1.5]]) K.wbox(dark, x, z, w, d, yMain, h, -0.5);

  // PV arrays (BPDA/Esri aerials): rows of panels aligned with the building grid
  {
    const ux = 0.868, uz = -0.496, vx = 0.496, vz = 0.868, rot = Math.atan2(-uz, ux);
    const field = (cx, cz, lu, lv, y) => {
      const n = Math.floor(lv / 1.7);
      for (let k = 0; k < n; k++) { const t = -lv / 2 + (k + 0.5) * lv / n; K.wbox(dark, cx + vx * t, cz + vz * t, lu, 1.1, y + 0.3, 0.12, rot); }
    };
    field(89.5, 164.0, 9.5, 28, 25.0);     // upper block, west field
    field(110.5, 146.5, 12, 13, 25.0);     // upper block, north field
    field(125.5, 170.0, 8, 16, yMain);     // main roof, SE
    field(137.0, 147.5, 7, 15, yMain);     // main roof, NE
  }

  // Party walls between masses (lane B request, research/interiors/requests.md): an edge that coincides with an edge of
  // another mass is internal, so it is neither drawn nor a collider and the ground floor runs across mass boundaries.
  // Where the mass is taller than its neighbour, the part of that wall above the neighbour's roof stays as exterior wall.
  const shared = new Map();   // mass -> Map(edge index -> neighbour height)
  for (const A of masses) for (let i = 0; i < A.poly.length; i++) {
    const a = A.poly[i], b = A.poly[(i + 1) % A.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], off = (q) => Math.abs((q[0] - a[0]) * t[1] - (q[1] - a[1]) * t[0]);
    for (const B of masses) if (B !== A) for (let j = 0; j < B.poly.length; j++) {
      const c = B.poly[j], d = B.poly[(j + 1) % B.poly.length];
      if (off(c) > 0.3 || off(d) > 0.3) continue;
      const sc = (c[0] - a[0]) * t[0] + (c[1] - a[1]) * t[1], sd = (d[0] - a[0]) * t[0] + (d[1] - a[1]) * t[1];
      if (Math.min(L, Math.max(sc, sd)) - Math.max(0, Math.min(sc, sd)) < L - 0.5) continue;   // only whole-edge party walls
      if (!shared.has(A)) shared.set(A, new Map());
      shared.get(A).set(i, Math.max(shared.get(A).get(i) || 0, B.y1));
    }
  }
  const preBk = K.bk(pre);
  for (const [A, edges] of shared) for (const [i, hB] of edges) {
    A.hideEdges(i);
    if (A.y1 > hB + 0.05) { const F = A.F[i]; preBk.quad(F.P(0, hB, 0), F.P(F.L, hB, 0), F.P(F.L, A.y1, 0), F.P(0, A.y1, 0), F.N, [[0, hB], [F.L, hB], [F.L, A.y1], [0, A.y1]]); }
  }
  const isShared = (m, i) => shared.has(m) && shared.get(m).has(i);

  // colliders: masses (+ columns/steps registered above), outer edges only; an open ground storey (openGround) keeps
  // only the wall above its head
  for (const m of masses) {
    const mc = cuts.filter((c) => c.m === m);
    m.F.forEach((F, i) => {
      if (isShared(m, i)) return;
      const c = mc.find((q) => q.i === i), p = (s, d = 0) => { const q = F.P(s, 0, d); return [q[0], q[2]]; };
      if (c) {
        if (c.a > 0.01) ctx.colliders.addPolyline([F.a, p(c.a)], 0, m.y1);
        // openB: the rest of the edge is open below floor 2 (covered strip; its walls are PLAN colliders)
        ctx.colliders.addPolyline([p(c.b), F.b], c.openB ? F2S : 0, m.y1);
        const back = c.openA ? [p(c.a, -c.dep), p(c.b, -c.dep)] : [p(c.a), p(c.a, -c.dep), p(c.b, -c.dep)];
        ctx.colliders.addPolyline(c.openB ? back : [...back, p(c.b)], 0, m.y1);
        ctx.colliders.addPolyline(c.face ? [p(c.face[0]), p(c.face[1])] : [p(c.a), p(c.b)], 0, T);
        return;
      }
      const hs = holes.filter((h) => h.m === m && h.i === i).sort((x, y) => x.a - y.a);
      let s0 = 0;
      for (const h of hs) {
        if (h.a > s0 + 0.01) ctx.colliders.addPolyline([p(s0), p(h.a)], 0, m.y1);
        ctx.colliders.addPolyline([p(h.a), p(h.b)], h.y1, m.y1);
        s0 = Math.max(s0, h.b);
      }
      if (F.L > s0 + 0.01) ctx.colliders.addPolyline([p(s0), p(F.L)], 0, m.y1);
    });
  }
  groundLevel(ctx);
  K.label({ name: 'Snell Library', zh: '斯内尔图书馆', poly: OSM, teleport: { x: 62.0, z: 110.0, yaw: 213 } });
  K.finish();
}

// ------------------------------------------------------------------------------------------------------------------
// Ground level: colliders + walkables of the open undercroft, terraces, steps, ramps, planters and rails. The geometry of
// all of it is in assets/blender/core/snell-library.blend (built from the same plan by
// research/buildings/snell-library/undercroft/build_undercroft.py). Doors are closed glass; the interior is lane B's.
function groundLevel(ctx) {
  const L = PLAN.levels, T0 = L.T, C = ctx.colliders, Wk = ctx.walkable;
  const toUV = (x, z) => { const dx = x - FR.o[0], dz = z - FR.o[1]; return [dx * FR.u[0] + dz * FR.u[1], dx * FR.v[0] + dz * FR.v[1]]; };
  const P = (pts) => pts.map(W);
  const lvl = (k) => (k === 'soffit' ? L.soffit : k === 'F2' ? L.F2 : T0);
  // terrace level: covered floor + extra terraces (low-wing arcade, ramp landings)
  Wk.addFlat(P(PLAN.floor), T0);
  // r13i: interior floors at terrace level for the pedestrians (they follow OSM footways, incl. the low-wing arcade line
  // v ~2.7 just behind the arcade glass and the branch (37.1,2.8)->(38.2,16.2) into the library, and were drawn at grade,
  // 1 m below the floor): low-wing ground floor (Argo Tea) and the library ground floor behind the enclosure. Unreachable
  // for the player (enclosure / mass colliders).
  Wk.addFlat(P([[0.0, 3.5], [31.2, 2.35], [31.16, 7.76], [-0.05, 8.78]]), T0);
  Wk.addFlat(P([[31.2, 6.0], [38.85, 6.0], [38.85, 9.5], [48.0, 9.5], [49.3, 14.3], [45.7, 21.3], [45.7, 28.5], [53.1, 28.5], [53.1, 45.67], [31.2, 45.67]]), T0);
  for (const t of PLAN.terraceExtra) Wk.addFlat(P(t.p), T0);
  // r14: the low-wing ramp head (u 31.2-32.7 at T) is gone: the 6-riser stair runs on to the nwEast flight
  // r13 (terrain lane, site-snell-west-plaza): a stair / ramp whose foot is below grade must be a pit surface -- outside
  // a pit nothing below 0 wins, inside the plaza pit surfaces below 0.3 are ignored; overlapping pits: the highest wins
  // r13d: any stair / ramp reaching below GROUND_Y (0.3) is a pit surface, else its low end is ignored inside a plaza pit
  const reg = (minY) => (minY < 0.3 ? Wk.addPit.bind(Wk) : Wk.addFn.bind(Wk));
  // straight stairs: n risers from the top edge a..b down along `out`, n-1 treads of `run`
  for (const st of PLAN.stairs) {
    const ft = st.foot || 0, rise = (T0 - ft) / st.n, Lr = (st.n - 1) * st.run, o = st.out;   // r13: foot = real plaza height (DEM)
    const B0 = 0.2;   // r13: reach 0.2 m behind the top edge (the floor polygon edge is not exactly on it: no seam gap)
    const q = [[st.a[0] - o[0] * B0, st.a[1] - o[1] * B0], [st.b[0] - o[0] * B0, st.b[1] - o[1] * B0], [st.b[0] + o[0] * Lr, st.b[1] + o[1] * Lr], [st.a[0] + o[0] * Lr, st.a[1] + o[1] * Lr]];
    reg(ft)(P(q), (x, z) => {
      const [u, v] = toUV(x, z), d = (u - st.a[0]) * o[0] + (v - st.a[1]) * o[1];
      if (d < 0) return T0;
      const k = Math.floor(Math.max(0, d) / st.run);
      return k >= st.n - 1 ? ft : T0 - (k + 1) * rise;
    });
  }
  // fan stairs (round 9): n risers between a slanted top edge and the straight foot line u = footU
  for (const fs of PLAN.fanStairs || []) {
    const top = fs.top, ft = fs.foot || 0, TY = fs.topY ?? T0, rise = (TY - ft) / fs.n;   // r13: topY = flight from a landing
    const topU = (v) => { for (let i = 0; i < top.length - 1; i++) { const [ua, va] = top[i], [ub, vb] = top[i + 1]; if (v <= vb + 1e-6) return ua + (ub - ua) * Math.max(0, v - va) / (vb - va); } return top[top.length - 1][0]; };
    const v0 = top[0][1], v1 = top[top.length - 1][1];
    reg(ft)(P([...top, [fs.footU, v1], [fs.footU, v0]]), (x, z) => {
      const [u, v] = toUV(x, z), t0 = topU(v), f = (u - t0) / (fs.footU - t0);
      const k = Math.floor(Math.max(0, f) * (fs.n - 1));
      if (f < 0) return TY;
      return k >= fs.n - 1 ? ft : TY - (k + 1) * rise;
    });
  }
  // e3 door bay terrace, clipped at the fan stair top edge (round 9); r13: deep covered terrace south of the door bay
  { const E3 = PLAN.e3; Wk.addFlat(P([[E3.backU + 0.1, 30.6], [60.6, 30.6], [60.6, 38.0], [61.55, 38.0], [61.5, 45.67], [E3.backU + 0.1, 45.67]]), T0); }
  for (const ap of PLAN.aprons || []) reg(ap.y)(P(ap.p), ap.y + 0.02);   // r13e: apron at plaza level in front of the e3 lower flight
  for (const ld of PLAN.landings || []) Wk.addFlat(P(ld.p), ld.y);   // r13: e3 stair landing shared with the ADA ramp   // r13: clipped at the e3 flight top (v 31.2-37.7)
  for (const c of PLAN.stairCorners) {
    const ft = c.foot || 0, rise = (T0 - ft) / c.n, Lr = (c.n - 1) * c.run;
    const q = [c.c, [c.c[0] + c.du * Lr, c.c[1]], [c.c[0] + c.du * Lr, c.c[1] + c.dv * Lr], [c.c[0], c.c[1] + c.dv * Lr]];
    reg(ft)(P(q), (x, z) => {
      const [u, v] = toUV(x, z), d = Math.max((u - c.c[0]) * c.du, (v - c.c[1]) * c.dv);
      const k = Math.floor(Math.max(0, d) / c.run);
      return k >= c.n - 1 ? ft : T0 - (k + 1) * rise;
    });
  }
  // ramps: linear y0 (at a) -> y1 (at b), width w centred on a..b
  for (const r of PLAN.ramps) {
    const dx = r.b[0] - r.a[0], dv = r.b[1] - r.a[1], len = Math.hypot(dx, dv), t = [dx / len, dv / len], n = [-t[1], t[0]], h = r.w / 2, e = 0.2;   // r13: ends overlap 0.2 m (no seam gap)
    const A = [r.a[0] - t[0] * e, r.a[1] - t[1] * e], Bq = [r.b[0] + t[0] * e, r.b[1] + t[1] * e];
    const q = [[A[0] + n[0] * h, A[1] + n[1] * h], [Bq[0] + n[0] * h, Bq[1] + n[1] * h], [Bq[0] - n[0] * h, Bq[1] - n[1] * h], [A[0] - n[0] * h, A[1] - n[1] * h]];
    reg(Math.min(r.y0, r.y1))(P(q), (x, z) => { const [u, v] = toUV(x, z), s = Math.max(0, Math.min(len, (u - r.a[0]) * t[0] + (v - r.a[1]) * t[1])); return r.y0 + (r.y1 - r.y0) * s / len; });
  }
  // library enclosure (closed glass + doors) and the Lower Level vestibule
  C.addPolyline(P(PLAN.enclosure), 0, L.F2);
  C.addPolygon(P(PLAN.vestibule), 0, L.F2);
  // columns, #LIKEAHUSKY column
  for (const c of PLAN.columns) {
    const [u, v] = c.uv, hw = c.w / 2, hd = c.d / 2;
    C.addPolygon(P([[u - hw, v - hd], [u + hw, v - hd], [u + hw, v + hd], [u - hw, v + hd]]), 0, lvl(c.top));
  }
  { const [x, z] = W(PLAN.likeAHusky.uv); C.addCircle(x, z, PLAN.likeAHusky.r, 0, L.soffit, 10); }
  // podium faces where no stair / ramp meets the terrace
  // low-wing terrace edge on the BPDA north face (round 7); r14: from the ADA ramp head (level with the terrace) to the stair top
  { const te = (u) => 1.13 - (0.66 / 17.9) * (u - 0.5), [u0, u1] = PLAN.terraceEdgeU || [0.5, 18.4]; C.addPolyline(P([[u0, te(u0)], [u1, te(u1)]]), 0, T0); }
  for (const pp of PLAN.parapets || []) C.addPolygon(P(pp.p), pp.y0, pp.y1);   // r14: granite wall on the ramp's outer side
  { const nu = PLAN.nwPodiumU ?? 47.8; C.addPolyline(P([[nu - 0.55, -2.28], [nu - 0.55, 0.0], [49.1, 0.0]]), 0, T0); }   // r13f: NW stair E cheek (stair runs on to u 48.4)
  for (const sp of PLAN.steps || []) reg(sp.base)(P(sp.p), sp.y);   // r13f: NW low tread in front of the low-wing ramp podium
  for (const bn of PLAN.bins || []) { const [u, v] = bn.uv, hu = bn.d / 2, hv = bn.w / 2; C.addPolygon(P([[u - hu, v - hv], [u + hu, v - hv], [u + hu, v + hv], [u - hu, v + hv]]), bn.y ?? 0, (bn.y ?? 0) + bn.h); }   // r13f: Bigbelly pair
  // e2 colonnade podium, SW covered ground floor (back + end walls)
  for (const [a, b] of PLAN.podium) C.addPolyline(P([a, b]), 0, T0);
  // round 8: swCovered raised to T and joined to e3SouthCovered (one covered terrace, back glazing at v 54.3)
  { const q = PLAN.swCovered.p; Wk.addFlat(P([[q[0][0], q[0][1] - 0.3], q[1], q[2], [q[3][0] - 0.3, q[3][1]], [q[4][0] - 0.3, q[4][1] - 0.3]]), T0); C.addPolyline(P([q[3], q[2]]), 0, L.F2); }   // 0.3 m overlaps (no seam drop)
  { const q = PLAN.e3SouthCovered.p; Wk.addFlat(P([[q[0][0], q[0][1] - 0.4], [q[1][0], q[1][1] - 0.4], q[2], q[3]]), T0);   // 0.4 m overlap with the e3 recess floor (no seam drop)
    C.addPolyline(P([q[0], q[3], q[2]]), 0, L.F2); }
  // planters
  for (const p of PLAN.planters) { const y0 = p.base === 'T' ? T0 : typeof p.base === 'number' ? p.base : 0; C.addPolygon(P(p.p), y0, (p.base === 'T' ? T0 : T0) + p.h); }
  // rails (pipe / stainless): low walls the player can't cross
  for (const r of PLAN.rails) { const top = r.y === 'T' ? T0 : Math.max(r.y0, r.y1); C.addPolyline(P(r.p), r.y === 'T' ? 0 : Math.min(0, r.y0, r.y1), top + 1.0); }
  // bike racks
  for (const b of PLAN.bikeRacks) C.addPolyline(P([b.a, b.b]), b.y ?? 0, (b.y ?? T0) + 0.85);
}

function addUpper(K, raw, { pre, glassRidge, roofM, yMain }) {
  const dark = glassRidge;
  const P = raw.positions, I = raw.indices;
  const pre_ = [], ridge = [], flat = [];
  const inside = (x, z) => pointInPoly(x, z, MAIN) && !nearEdge(x, z, MAIN, 1.2);
  for (let t = 0; t < I.length; t += 3) {
    const v = [0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]);
    const ys = v.map((p) => p[1]), ymin = Math.min(...ys), ymax = Math.max(...ys);
    if (ymin < 19.0 || ymax < 21.0) continue;
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
    if (!inside(cx, cz)) continue;
    // normal
    const ax = v[1][0] - v[0][0], ay = v[1][1] - v[0][1], az = v[1][2] - v[0][2];
    const bx = v[2][0] - v[0][0], by = v[2][1] - v[0][1], bz = v[2][2] - v[0][2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    if (Math.abs(ny) < 0.2) {
      // wall: drop its low vertices onto the main roof so no gap shows under it
      for (const p of v) if (p[1] < 21.0) p[1] = yMain;
      pre_.push({ v, n: [nx, ny, nz], wall: true });
    } else if (ny > 0.97) flat.push({ v, n: [nx, ny, nz] });
    else ridge.push({ v, n: [nx, ny, nz] });
  }
  const geo = (tris, wallUV) => {
    const pos = [], nor = [], uv = [];
    for (const { v, n, wall } of tris) {
      for (const p of v) {
        pos.push(p[0], p[1] + 0.01, p[2]); nor.push(...n);
        if (wall && wallUV) { const hz = Math.hypot(n[0], n[2]) || 1; uv.push(p[0] * (-n[2] / hz) + p[2] * (n[0] / hz), p[1]); } else uv.push(p[0], -p[2]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  if (pre_.length) K.geom(pre, geo(pre_, true));
  // grouped punched windows on the top floor of the set-back block: one run per wall plane
  const planes = new Map();
  for (const { v, n } of pre_) {
    const hz = Math.hypot(n[0], n[2]) || 1, nx = n[0] / hz, nz = n[2] / hz;
    const off = v[0][0] * nx + v[0][2] * nz, key = `${Math.round(Math.atan2(nx, nz) * 30)}:${Math.round(off / 0.5)}`;
    let pl = planes.get(key); if (!pl) planes.set(key, (pl = { nx, nz, off, t0: 1e9, t1: -1e9, y1: 0 }));
    for (const p of v) { const t = -p[0] * nz + p[2] * nx; pl.t0 = Math.min(pl.t0, t); pl.t1 = Math.max(pl.t1, t); pl.y1 = Math.max(pl.y1, p[1]); }
  }
  for (const pl of planes.values()) {
    const L = pl.t1 - pl.t0;
    if (L < 7 || pl.y1 < 23.8) continue;
    const pt = (t) => [pl.nx * pl.off - pl.nz * t, pl.nz * pl.off + pl.nx * t];
    let F = frame(pt(pl.t0), pt(pl.t1));
    if (F.n[0] * pl.nx + F.n[1] * pl.nz < 0) F = frame(pt(pl.t1), pt(pl.t0));
    const ng = Math.max(1, Math.floor((L - 1.5) / 8.0)), gw = 4 * 1.05 + 3 * 0.5;
    for (let g = 0; g < ng; g++) {
      const c = L * (g + 0.5) / ng, s0 = c - gw / 2;
      for (let k = 0; k < 4; k++) K.glass(F, s0 + k * 1.55, s0 + k * 1.55 + 1.05, 21.5, 22.8, 0.03, 'silver1x1');
      K.box(pre, F, s0 - 0.15, s0 + gw + 0.15, 21.36, 21.5, 0, 0.12);
      K.box(dark, F, s0 - 0.05, s0 + gw + 0.05, 21.5, 22.8, 0, 0.02);
    }
  }
  if (flat.length) K.geom(roofM, geo(flat, false));
  if (ridge.length) K.geom(glassRidge, geo(ridge, false));
}

function nearEdge(x, z, poly, d) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
    if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < d) return true;
  }
  return false;
}
