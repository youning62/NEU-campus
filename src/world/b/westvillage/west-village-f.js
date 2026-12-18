// West Village F (西村F楼) — 40 / 40A Leon St. Round-2 1:1 module (westvillage region).
// Spec: research/buildings/west-village-f/spec.md (+ facade-*.json). Massing: BPDA BOS-ZMWU4-UJG6F-BOO55 (main) +
// BOS-7PRK4-ANC11-PBZSD (10 m glass podium on Leon St).
// Plan: a curved north wing on Field St (north bar 8 storeys / 28.2 m, lawn bar 7 storeys / 25 m) + a south slab
// (8 storeys, 27.5 m, penthouses) joined by a low glazed entrance link ("40"). Buff/sand cast-stone ashlar (this is the
// BUFF variant of the WV house style, not salmon - sampled in the sunlit Commons photo), punched aluminium windows with
// a pale sidelight + grey-teal bottom panel, blue reflective curtain glass on Leon St (glass podium, set-back glass
// bay, full-height glass column), the O'Bryant Institute corner glass box, a 5-bay colonnade of slanted wedge piers on
// the lawn face, a tall stone stair tower at the east end of the south slab.
import * as THREE from 'three';
import { getKit } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'West Village F', zh: '西村F楼', region: 'westvillage',
  sources: [
    'commons:File:West Village F, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'commons:File:West Village F Entrance, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    "commons:File:John D O'Bryant African American Institute.jpg (Piotrus, CC BY-SA 2.5)",
    'mapillary:1629599392298434', 'mapillary:2449767532097054', 'mapillary:3010315709316000',
    'mapillary:1139963055483779', 'mapillary:1527031929274422', 'mapillary:1165991885884490',
    'mapillary:4592057387703850', 'mapillary:4016744995086670', 'mapillary:292921582387638',
    'mapillary:1407864606213979', 'mapillary:2652313031882619', 'mapillary:1008818028937685',
    'bpda:BOS-ZMWU4-UJG6F-BOO55', 'bpda:BOS-7PRK4-ANC11-PBZSD', 'bpda:ortho-2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w240326472'];

// ------------------------------------------------------------------ palette (sampled; see spec.md)
const STONE = '#cbbd9f';            // buff cast stone (sunlit #c2b59a..#c5b9a9, pier faces #cfc6ae)
const FRAME = '#b9bfc0';            // light silver aluminium frames
const GLASS = '#34444b';            // punched-window glass
const PANEL = '#62777d';            // grey-teal bottom panel / sidelight
const SIDE = '#71878e';
const CW_GLASS = '#4a6a85', CW_FRAME = '#c3c8ca';   // blue reflective curtain glass, light mullions
const CW_DARK = '#38505f';

// ------------------------------------------------------------------ vertical rhythm
const G = 4.5, FH = 3.15;
const FL = (k) => (k <= 1 ? 0 : G + (k - 2) * FH);   // base of storey k (1 = ground)
const H_N = 28.2, H_L = 25.0, H_S = 27.5, H_T = 28.0, H_POD = 10.2, H_LINK = 11.0;

// footprint (OSM w240326472) named points
const P_ = {
  0: [-187.3, 269.1], 1: [-188.0, 278.6], 2: [-194.9, 278.7], 3: [-203.4, 278.3], 4: [-210.3, 277.7], 5: [-218.5, 276.6],
  6: [-226.4, 275.2], 7: [-222.3, 266.0], 8: [-214.5, 267.2], 9: [-208.5, 267.8], 10: [-204.6, 262.8], 11: [-210.4, 262.5],
  12: [-218.3, 261.6], 13: [-214.3, 251.6], 14: [-209.0, 251.9], 15: [-208.9, 250.3], 16: [-209.8, 250.1], 17: [-210.8, 246.5],
  18: [-201.4, 244.0], 19: [-189.0, 240.0], 20: [-179.4, 235.7], 21: [-171.1, 231.5], 22: [-161.8, 225.7], 23: [-159.5, 223.9],
  24: [-157.6, 235.5], 25: [-158.9, 236.6], 26: [-158.1, 237.6], 27: [-159.8, 259.9], 28: [-163.1, 261.2], 29: [-164.3, 258.5],
  30: [-172.2, 260.4], 31: [-180.7, 261.7], 32: [-188.8, 262.4], 33: [-196.1, 262.9], 34: [-197.2, 268.9],
};
// BPDA 28.2 / 25.0 step line (west -> east)
const DL = [[-209.8, 250.1], [-201.3, 251.6], [-192.4, 251.6], [-186.2, 250.7], [-181.6, 249.5]];

/** cast-stone ashlar: buff, ~0.6 m courses, irregular block lengths, per-block tone (covers T x T m) */
function stoneTexture(T = 4.8) {
  const N = 512, px = N / T, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = new THREE.Color(STONE), warm = new THREE.Color('#d3bf93'), pale = new THREE.Color('#d6ccb6');
  const course = 0.6 * px, rows = Math.round(N / course), ch = N / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * ch;
    let x = -R() * 1.2 * px;
    while (x < N) {
      const w = (0.9 + R() * 0.9) * px;
      const t = R(), col = base.clone();
      if (t < 0.25) col.lerp(warm, 0.35 + R() * 0.4); else if (t < 0.45) col.lerp(pale, 0.4 + R() * 0.4);
      col.multiplyScalar(0.96 + R() * 0.07);
      g.fillStyle = '#' + col.getHexString();
      // wrap horizontally so the texture tiles
      g.fillRect(x, y, w, ch); if (x + w > N) g.fillRect(x - N, y, w, ch); if (x < 0) g.fillRect(x + N, y, w, ch);
      g.fillStyle = 'rgba(70,55,35,0.16)'; g.fillRect(x, y, 1.2, ch); if (x < 0) g.fillRect(x + N, y, 1.2, ch);
      x += w;
    }
    g.fillStyle = 'rgba(70,55,35,0.2)'; g.fillRect(0, y, N, 1.3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
  return t;
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-f');
  const fp = K.footprint('w240326472');
  if (!fp) { console.warn('[b/westvillage/west-village-f] footprint w240326472 missing'); return; }
  const P = fp.p;

  // ---- materials (own keys)
  const mStone = K.mat('wvfStone', { color: STONE, tex: 'plain', T: 4.8, rough: 0.86 });
  if (!mStone.userData.wvfTex) { if (mStone.map) mStone.map.dispose(); mStone.map = stoneTexture(); mStone.userData.wvfTex = true; mStone.needsUpdate = true; }
  K.mat('wvfCope', { color: '#a9aba6', rough: 0.55, metal: 0.3 });
  K.mat('wvfRoof', { color: '#5b5b58', rough: 0.95 });
  K.mat('wvfUnit', { color: '#c9cbc8', rough: 0.7, metal: 0.15 });
  const S = 'wvfStone';

  // ---- atlas cells
  const WIN = { w: 1.9, h: 1.8, sill: 0.7 };            // lawn / slab type: sidelight + main pane + bottom panel
  const cWin = K.cell({ cw: 1.9, ch: 1.8, wall: FRAME, tex: 'plain', openings: [
    { r: [0.04, 0.34, 0.44, 1.76], kind: 'panel', color: SIDE },
    { r: [0.48, 0.34, 1.86, 1.76], glass: GLASS, frame: FRAME, frameW: 0.04, mv: 0, mh: [], blinds: 0.3 },
    { r: [0.04, 0.04, 1.86, 0.3], kind: 'panel', color: PANEL }] });
  const WIN_N = { w: 1.15, h: 1.85, sill: 0.7 };        // north face: tall single window with top hopper
  const cWinN = K.cell({ cw: 1.15, ch: 1.85, wall: FRAME, tex: 'plain', openings: [
    { r: [0.05, 0.05, 1.1, 1.8], glass: GLASS, frame: FRAME, frameW: 0.05, mv: 0, mh: [0.74], blinds: 0.4 }] });
  const WIN_G = { w: 1.5, h: 2.7, sill: 0.5 };          // tall ground-floor window, 2 lights
  const cWinG = K.cell({ cw: 1.5, ch: 2.7, wall: FRAME, tex: 'plain', openings: [
    { r: [0.06, 0.06, 1.44, 2.64], glass: GLASS, frame: FRAME, frameW: 0.05, mv: 1, mh: [0.8], blinds: 0.25 }] });
  const cCW = K.cell({ type: 'glass', cw: 1.5, ch: 3.4, glass: CW_GLASS, frame: CW_FRAME, frameW: 0.07, mv: 0, mh: [0.5] });
  const cCWlow = K.cell({ type: 'glass', cw: 1.5, ch: 4.5, glass: CW_DARK, frame: CW_FRAME, frameW: 0.07, mv: 0, mh: [0.62, 0.86] });
  const cCWband = K.cell({ type: 'glass', cw: 1.3, ch: FH, glass: CW_GLASS, frame: CW_FRAME, frameW: 0.07, mv: 0, mh: [0.22, 0.95] });
  const cStrip = K.cell({ type: 'glass', cw: 1.4, ch: 7.0, glass: '#5d7a84', frame: FRAME, frameW: 0.05, mv: 0, mh: [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84] });
  const cRecWin = K.cell({ type: 'glass', cw: 1.4, ch: 2.2, glass: GLASS, frame: FRAME, frameW: 0.06, mv: 0, mh: [0.45] });
  const cStore = K.cell({ type: 'glass', cw: 1.4, ch: 4.3, glass: '#42565e', frame: FRAME, frameW: 0.06, mv: 0, mh: [0.78] });
  const cDoors = K.cell({ cw: 3.2, ch: 4.3, wall: FRAME, tex: 'plain', openings: [
    { r: [0.08, 0.0, 1.58, 2.6], kind: 'door', frame: FRAME, mv: 1, mh: [] },
    { r: [1.62, 0.0, 3.12, 2.6], kind: 'door', frame: FRAME, mv: 1, mh: [] },
    { r: [0.08, 2.7, 3.12, 4.22], glass: '#42565e', frame: FRAME, mv: 1, mh: [] }] });
  const cLobby2 = K.cell({ type: 'glass', cw: 1.4, ch: 4.0, glass: '#4f6670', frame: FRAME, frameW: 0.06, mv: 0, mh: [] });
  const cCorner = K.cell({ type: 'glass', cw: 3.4, ch: 2.2, glass: GLASS, frame: FRAME, frameW: 0.06, mv: 3, mh: [0.22] });
  const cPanel2 = K.cell({ type: 'glass', cw: 3.8, ch: 2 * FH, glass: CW_GLASS, frame: CW_FRAME, frameW: 0.07, mv: 2, mh: [0.18, 0.5, 0.68] });

  // ---- edge helpers
  /** outward edge a->b of the footprint (swaps so that a is the left end seen from outside) */
  function E(a, b, poly = P) {
    let e = K.edge(a, b);
    if (pointInPoly(e.mid[0] + e.nx * 0.3, e.mid[1] + e.nz * 0.3, poly)) e = K.edge(b, a);
    return e;
  }
  /** edge whose outward normal points toward `toward` (swaps endpoints to keep the winding) */
  function ET(a, b, toward) {
    let e = K.edge(a, b);
    if ((toward[0] - e.mid[0]) * e.nx + (toward[1] - e.mid[1]) * e.nz < 0) e = K.edge(b, a);
    return e;
  }
  const W = (e, u0, u1, y0, y1, k = S) => { if (u1 - u0 > 1e-3 && y1 - y0 > 1e-3) B.wall(e, u0, u1, y0, y1, k); };
  function slab(e, u0, u1, y0, y1, out, inset, k) {
    const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2);
    B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k);
  }
  /** parapet from y0 to top + thin metal coping */
  function parapet(e, y0, top, u0 = 0, u1 = e.len) {
    W(e, u0, u1, y0, top);
    slab(e, u0 - 0.02, u1 + 0.02, top - 0.12, top + 0.04, 0.06, 0.25, 'wvfCope');
  }
  /** punched storeys k0..k1 on e (u0..u1), `cols` auto from bay */
  function rows(e, u0, u1, k0, k1, bay, win, cell, litP = 0.35) {
    if (u1 - u0 < 1.0 || k1 < k0) { W(e, u0, u1, FL(k0), FL(k1 + 1)); return; }
    const cols = Math.max(1, Math.round((u1 - u0) / bay));
    if ((u1 - u0) / cols < win.w + 0.3) { W(e, u0, u1, FL(k0), FL(k1 + 1)); return; }
    B.punched(e, { u0, u1, y0: FL(k0), y1: FL(k1 + 1), cols, rows: k1 - k0 + 1, wall: S, win: { ...win, cell, depth: 0.15 }, litP });
  }
  /** punched cells centred at given u positions (each cell spans to the midpoints), storeys k0..k1 */
  function rowsAt(e, u0, u1, centres, k0, k1, win, cell) {
    const cs = centres.filter((c) => c - win.w / 2 > u0 + 0.15 && c + win.w / 2 < u1 - 0.15).sort((a, b) => a - b);
    if (!cs.length) { W(e, u0, u1, FL(k0), FL(k1 + 1)); return; }
    let prev = u0;
    cs.forEach((c, i) => {
      const nxt = i < cs.length - 1 ? (c + cs[i + 1]) / 2 : u1;
      const half = Math.min(c - prev, nxt - c);
      W(e, prev, c - half, FL(k0), FL(k1 + 1));
      B.punched(e, { u0: c - half, u1: c + half, y0: FL(k0), y1: FL(k1 + 1), cols: 1, rows: k1 - k0 + 1, wall: S, win: { ...win, cell, depth: 0.15 } });
      W(e, c + half, nxt, FL(k0), FL(k1 + 1));
      prev = nxt;
    });
  }
  /** curtain wall cells on e */
  function curtain(e, u0, u1, y0, y1, cell, mod = 1.5, rowsN = 1, litP = 0.45) {
    if (u1 - u0 < 0.05) return;
    B.grid(e, { u0, u1, y0, y1, cols: Math.max(1, Math.round((u1 - u0) / mod)), rows: rowsN, cell, off: 0, litP });
  }
  /** generic face: ground windows + punched upper storeys up to storey kTop + parapet to `top` */
  function generic(e, kTop, top, o = {}) {
    const L = e.len;
    if (L < 2.4) { W(e, 0, L, 0, top); slab(e, -0.02, L + 0.02, top - 0.12, top + 0.04, 0.06, 0.25, 'wvfCope'); return; }
    const win = o.win || WIN_N, cell = o.cell || cWinN, bay = o.bay || 2.8;
    if (o.ground === 'wall') W(e, 0, L, 0, G); else rows(e, 0, L, 1, 1, o.gbay || 3.2, WIN_G, cWinG, 0.4);
    rows(e, 0, L, 2, kTop, bay, win, cell);
    parapet(e, FL(kTop + 1), top);
  }
  /** custom tri-prism geometry: wedge pier on e from u0..u1, projecting `out` at grade, flush at height `h` */
  function wedge(e, u0, u1, out, h) {
    const p = (u, o, y) => { const [x, z] = K.at(e, u, o); return [x, y, z]; };
    const A0 = p(u0, out, 0), A1 = p(u1, out, 0), T0 = p(u0, 0, h), T1 = p(u1, 0, h), B0 = p(u0, 0, 0), B1 = p(u1, 0, 0);
    const pos = [], uv = [];
    const tri = (a, b, c, n) => {
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { const t = b; b = c; c = t; }
      for (const q of [a, b, c]) { pos.push(...q); uv.push(q[0] * e.tx + q[2] * e.tz, q[1]); }
    };
    const fn = [e.nx * h, out, e.nz * h];                // sloped front face normal (approx)
    tri(A0, A1, T1, fn); tri(A0, T1, T0, fn);
    tri(B0, A0, T0, [-e.tx, 0, -e.tz]); tri(B1, T1, A1, [e.tx, 0, e.tz]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    B.add(S, g);
    ctx.colliders.addPolyline([K.at(e, u0, out * 0.5), K.at(e, u1, out * 0.5)], 0, 1.5);
  }

  // ==================================================================== polygons
  const p = (i) => P_[i];
  const e3 = E(p(27), p(26));                                 // Leon St face, a = south end
  const P3 = (u) => K.at(e3, u, 0);
  const U_SB0 = 12.9, U_SB1 = 21.6, SB = 2.6;                  // upper set-back zone on Leon St
  const Bp = P3(U_SB0), Ap = P3(U_SB1), B2 = K.at(e3, U_SB0, -SB), A2 = K.at(e3, U_SB1, -SB);
  const C = P3(1.5);                                          // wing upper mass meets Leon St above the corner box
  const N28 = [p(17), p(18), p(19), p(20), p(21), p(22), p(23), p(24), p(25), p(26), Ap, A2, ...DL.slice().reverse()];
  const W25 = [p(10), p(11), p(12), p(13), p(14), p(15), p(16), p(17), p(18), p(19), p(20), p(21), p(22), p(23), p(24), p(25), p(26),
    Ap, A2, B2, Bp, C, p(29), p(30), p(31), p(32), p(33)];
  const POD = [Bp, Ap, A2, B2];
  const BOX = [p(27), p(28), p(29), C];
  const LINK = [p(9), p(10), p(33), p(34)];
  const SLAB = [p(0), p(1), p(2), p(3), p(4), p(5), p(6), p(7), p(8), p(9), p(34)];
  const inN28 = (x, z) => pointInPoly(x, z, N28);

  // ==================================================================== NORTH FACE (Field St, curved; 8 storeys)
  for (let i = 17; i < 22; i++) {
    const e = E(p(i), p(i + 1));
    generic(e, 8, H_N, { bay: 2.75 });
  }
  { // NE corner chamfer (2.9 m): L3 corner window wraps from the Leon St face
    const e = E(p(22), p(23));
    W(e, 0, e.len, 0, FL(3)); W(e, 0, 0.3, FL(3), FL(4));
    B.grid(e, { u0: 0.3, u1: e.len, y0: FL(3) + 0.6, y1: FL(3) + 2.8, cols: 1, rows: 1, cell: cCorner, off: 0.01, litP: 0.4 });
    W(e, 0.3, e.len, FL(3), FL(3) + 0.6); W(e, 0.3, e.len, FL(3) + 2.8, FL(4));
    rows(e, 0, e.len, 4, 8, 2.75, WIN_N, cWinN);
    parapet(e, FL(9), H_N);
  }
  // west end of the north bar + west stub
  for (const [a, b] of [[16, 17], [15, 16], [14, 15], [13, 14], [12, 13]]) {
    const e = E(p(a), p(b));
    const hi = inN28(e.mid[0] - e.nx * 0.5, e.mid[1] - e.nz * 0.5);
    generic(e, hi ? 8 : 7, hi ? H_N : H_L, { bay: 2.8 });
  }
  // wing faces toward the gap / slab (not visible from public paths)
  for (const [a, b] of [[10, 11], [11, 12]]) generic(E(p(a), p(b)), 7, H_L, { bay: 2.8, ground: 'wall' });

  // ==================================================================== LEON ST NORTH BLOCK (facade 4, 11.75 m, a = south)
  {
    const e = E(p(24), p(23)), L = e.len;
    // vertical glass bay at the south edge, L3..L8 (4-pane bands), stone below
    W(e, 0, 2.6, 0, FL(3));
    curtain(e, 0, 2.6, FL(3), FL(9), cCWband, 1.3, 6);
    parapet(e, FL(9), H_N, 0, 2.6);
    // ground: 2 tall windows; L2 two windows; L3 two windows + 4-light corner window; blank above
    rowsAt(e, 2.6, L, [5.2, 8.4], 1, 1, WIN_G, cWinG);
    rowsAt(e, 2.6, L, [5.2, 8.0], 2, 2, WIN_N, cWinN);
    rowsAt(e, 2.6, 8.2, [4.6, 6.6], 3, 3, { w: 1.15, h: 1.85, sill: 0.6 }, cWinN);
    W(e, 8.2, L, FL(3), FL(3) + 0.6); W(e, 8.2, L, FL(3) + 2.8, FL(4));
    B.grid(e, { u0: 8.2, u1: L, y0: FL(3) + 0.6, y1: FL(3) + 2.8, cols: 1, rows: 1, cell: cCorner, off: 0.01, litP: 0.4 });
    W(e, 2.6, L, FL(4), FL(9));
    parapet(e, FL(9), H_N, 2.6, L);
  }
  // glass column in the notch (24-25-26), full height
  for (const [a, b] of [[24, 25], [25, 26]]) {
    const e = E(p(a), p(b));
    curtain(e, 0, e.len, 0, G, cCWlow, 1.5, 1, 0.6);
    curtain(e, 0, e.len, G, FL(9), cCWband, 1.3, 7);
    slab(e, -0.02, e.len + 0.02, H_N - 1.65, H_N, 0.02, 0.2, 'wvfCope');
  }

  // ==================================================================== LEON ST FACE (facade 3): glass podium + upper
  {
    const e = e3, L = e.len;
    curtain(e, 0, L, 0, G, cCWlow, 1.5, 1, 0.65);
    curtain(e, 0, L, G, H_POD, cCW, 1.5, 2, 0.5);
    slab(e, -0.02, L + 0.02, G - 0.12, G + 0.04, 0.12, 0.05, 'alu');
    slab(e, -0.02, L + 0.02, H_POD - 0.25, H_POD + 0.08, 0.1, 0.1, 'wvfCope');
    // etched "Northeastern University" on the glass near the south end (f3_0)
    { const [x, z] = K.at(e, 6.5, 0.02); B.sign('Northeastern University', { x, z, y: 2.5, rotY: e.angle, h: 0.32, style: { color: '#e8eef0', font: '500 42px Georgia, serif' } }); }
    // south part above the podium: stone with 2 vertical glass strips, 25 m
    W(e, C ? 1.5 : 0, 3.0, H_POD, FL(8));
    curtain(e, 3.0, 4.4, H_POD, FL(8), cCWband, 1.4, 4);
    W(e, 4.4, 8.5, H_POD, FL(8));
    curtain(e, 8.5, 9.9, H_POD, FL(8), cCWband, 1.4, 4);
    W(e, 9.9, U_SB0, H_POD, FL(8));
    parapet(e, FL(8), H_L, 1.5, U_SB0);
    // north end above the podium = 28 m bar flank
    W(e, U_SB1, L, H_POD, FL(9)); parapet(e, FL(9), H_N, U_SB1, L);
    // set-back glass bay (10.2 -> 25) + stone flanks
    const eb = ET(B2, A2, K.at(e, 16, 5));
    curtain(eb, 0, eb.len, H_POD, FL(8), cCWband, 1.3, 4);
    parapet(eb, FL(8), H_L);
    const fs = ET(Bp, B2, K.at(e, U_SB0 + 3, -1));            // faces north (the 25 m block's flank)
    W(fs, 0, fs.len, H_POD, H_L);
    const fn = ET(Ap, A2, K.at(e, U_SB1 - 3, -1));            // faces south (28 m bar flank)
    W(fn, 0, fn.len, H_POD, H_N);
    B.flat(POD, H_POD, 'wvfRoof');
  }

  // ==================================================================== O'BRYANT CORNER GLASS BOX (SE notch, 10.2 m)
  {
    const es = E(p(27), p(28)), ew = E(p(28), p(29));
    for (const e of [es, ew]) {
      curtain(e, 0, e.len, 0, G, cCWlow, 1.4, 1, 0.7);
      curtain(e, 0, e.len, G, H_POD, cCW, 1.4, 2, 0.5);
      slab(e, -0.02, e.len + 0.02, H_POD - 0.25, H_POD + 0.08, 0.1, 0.1, 'wvfCope');
    }
    // double door + small canopy on the south face (Commons lawn photo)
    B.grid(es, { u0: (es.len - 3.2) / 2, u1: (es.len + 3.2) / 2, y0: 0, y1: G - 0.2, cols: 1, rows: 1, cell: cDoors, off: 0.02, litP: 0.8 });
    slab(es, (es.len - 3.6) / 2, (es.len + 3.6) / 2, 2.9, 3.05, 0.9, 0, 'alu');
    { const [x, z] = K.at(es, es.len / 2, -0.05); B.sign("JOHN D. O'BRYANT", { x, z, y: 3.55, rotY: es.angle, h: 0.3, style: 'bronze' });
      B.sign('AFRICAN AMERICAN INSTITUTE', { x, z, y: 3.2, rotY: es.angle, h: 0.28, style: 'bronze' }); }
    B.flat(BOX, H_POD, 'wvfRoof');
    // wing face above the box: SE corner glass bay L4..L7
    const eu = ET(p(29), C, K.at(es, 1, 3));
    W(eu, 0, eu.len, H_POD, FL(4)); W(eu, 0, eu.len - 2.4, FL(4), FL(8));
    curtain(eu, eu.len - 2.4, eu.len, FL(4), FL(8), cCWband, 1.2, 4);
    parapet(eu, FL(8), H_L);
  }

  // ==================================================================== LAWN FACE (S face of the wing, 32 m, a = west)
  {
    const pts = [p(33), p(32), p(31), p(30), p(29)];
    const chords = []; let s = 0;
    for (let i = 0; i < pts.length - 1; i++) { const e = E(pts[i], pts[i + 1]); chords.push({ e, s0: s, s1: s + e.len }); s += e.len; }
    const LEN = s;
    const winS = Array.from({ length: 10 }, (_, c) => 1.6 + 2.85 * c);       // window columns (global s)
    const REC = [16.3, 19.3, 22.3, 25.3, 28.1], RW = 1.6, RD = 1.2, RT = 10.0, PW = 1.4;
    const BAY0 = 30.4;                                                     // SE corner glass bay from here (L4-L7)
    for (const { e, s0, s1 } of chords) {
      const L = e.len, loc = (g) => g - s0;
      const uBay = Math.min(L, Math.max(0, BAY0 - s0));
      // upper storeys L4..L7 + parapet
      rowsAt(e, 0, uBay, winS.map(loc), 4, 7, WIN, cWin);
      if (uBay < L) curtain(e, uBay, L, FL(4), FL(8), cCWband, 1.25, 4);
      parapet(e, FL(8), H_L);
      // base 0..10.8
      if (s0 === 0) {                                     // in the notch: glazed 2-storey entrance lobby "40"
        curtain(e, 0, L - 3.4, 0, 4.3, cStore, 1.4, 1, 0.8);
        B.grid(e, { u0: L - 3.4, u1: L - 0.2, y0: 0, y1: 4.3, cols: 1, rows: 1, cell: cDoors, off: 0, litP: 0.9 });
        W(e, L - 0.2, L, 0, 4.3);
        W(e, 0, L, 4.3, 4.6);
        curtain(e, 0, L, 4.6, 8.6, cLobby2, 1.4, 1, 0.7);
        W(e, 0, L, 8.6, FL(4));
        // canopy with fins (Commons entrance photo)
        slab(e, -0.3, L + 0.3, 4.3, 4.5, 2.4, 0, 'wvfCope');
        for (let u = 0.3; u < L; u += 1.2) slab(e, u - 0.04, u + 0.04, 4.5, 4.62, 2.3, 0, 'alu');
        for (const u of [L - 2.6, L - 1.0]) { const [x, z] = K.at(e, u, 1.2); B.box(0.35, 0.04, 0.35, x, 4.26, z, e.angle, 'lamp'); }
        { const [x, z] = K.at(e, L - 1.8, 0.03); B.sign('40', { x, z, y: 3.25, rotY: e.angle, h: 0.45, style: { color: '#c9cdcf', font: 'bold 48px Helvetica, Arial, sans-serif' } }); }
        { const [x, z] = K.at(e, L - 4.6, 0.03); B.sign('WEST VILLAGE F', { x, z, y: 2.0, rotY: e.angle, h: 0.18, style: 'white' }); }
        continue;
      }
      // stone base with recesses
      const recs = REC.map(loc).filter((c) => c - RW / 2 >= 0 && c + RW / 2 <= L);
      let prev = 0;
      const solid = (u0, u1) => {
        if (u1 - u0 < 0.05) return;
        // ground tall windows + L3 windows on the plain stretches (west of the colonnade)
        if (s0 + u1 <= 15.0 && u1 - u0 > 2.0) {
          rowsAt(e, u0, u1, winS.map(loc), 1, 1, WIN_G, cWinG);
          W(e, u0, u1, FL(2), FL(3));
          rowsAt(e, u0, u1, winS.map(loc), 3, 3, WIN, cWin);
        } else W(e, u0, u1, 0, FL(4));
      };
      for (const c of recs) {
        const ua = c - RW / 2, ub = c + RW / 2;
        solid(prev, ua);
        W(e, ua, ub, RT, FL(4));
        // jambs, soffit, back wall
        const jl = ET(K.at(e, ua, 0), K.at(e, ua, -RD), K.at(e, c, -RD / 2));
        const jr = ET(K.at(e, ub, 0), K.at(e, ub, -RD), K.at(e, c, -RD / 2));
        W(jl, 0, jl.len, 0, RT); W(jr, 0, jr.len, 0, RT);
        B.flat([K.at(e, ua, 0), K.at(e, ub, 0), K.at(e, ub, -RD), K.at(e, ua, -RD)], RT, S, [], true);
        const eb = ET(K.at(e, ua, -RD), K.at(e, ub, -RD), K.at(e, c, 2));
        B.grid(eb, { u0: 0, u1: eb.len, y0: 0, y1: 7.0, cols: 1, rows: 1, cell: cStrip, off: 0, litP: 0.5 });
        W(eb, 0, eb.len, 7.0, 7.6);
        B.ledge(eb, 0, eb.len, 7.0, 7.6, 0.6, S);
        B.grid(eb, { u0: 0, u1: eb.len, y0: 7.6, y1: 9.8, cols: 1, rows: 1, cell: cRecWin, off: 0, litP: 0.4 });
        W(eb, 0, eb.len, 9.8, RT);
        // wedge pier right of the recess
        const pb = Math.min(L, ub + PW);
        if (pb - ub > 0.4) wedge(e, ub, pb, 0.8, 7.0);
        prev = ub;
      }
      solid(prev, L);
    }
    void LEN;
  }

  // ==================================================================== LINK ("40" entrance lobby, east face) + glass stair box
  {
    const e = E(p(33), p(34));
    curtain(e, 0, e.len, 0, 4.3, cStore, 1.4, 1, 0.8);
    W(e, 0, e.len, 4.3, 4.6);
    curtain(e, 0, e.len, 4.6, 8.6, cLobby2, 1.4, 1, 0.7);
    parapet(e, 8.6, H_LINK);
    generic(E(p(9), p(10)), 3, H_LINK, { ground: 'wall' });
    B.flat(LINK, H_LINK, 'wvfRoof');
    // glazed stair / bridge box (BPDA 23.3) between wing and tower
    const sb = [[-201.4, 263.6], [-198.4, 263.6], [-198.4, 268.6], [-201.4, 268.6]];
    for (const ed of K.edges(sb)) curtain(ed, 0, ed.len, H_LINK, 23.3, cCWband, 1.5, 4, 0.3);
    B.flat(sb, 23.3, 'wvfRoof');
  }

  // ==================================================================== SOUTH SLAB
  {
    // tower east face (facade 14, a = south)
    {
      const e = E(p(1), p(0)), L = e.len;
      // ground: entrance (glass + door) at the south end with a canopy; small window at the north end
      curtain(e, 0.4, 4.2, 0, 3.6, cStore, 1.3, 1, 0.8); W(e, 0, 0.4, 0, 3.6); W(e, 0.4, 4.2, 3.6, G);
      slab(e, -0.2, 4.4, 3.6, 3.85, 1.6, 0, 'wvfCope');
      { const [x, z] = K.at(e, 2.3, 0.8); B.box(0.3, 0.04, 0.3, x, 3.58, z, e.angle, 'lamp'); }
      rowsAt(e, 4.2, L, [7.6], 1, 1, WIN_G, cWinG);
      W(e, 0, 4.2, G, FL(3));
      // narrow vertical glass strip at the south edge, L2..L7
      curtain(e, 0, 1.2, FL(2), FL(8), cCWband, 1.2, 6);
      W(e, 4.2, L, G, FL(3));
      // 2 two-storey glazed panels L3-L4 and L5-L6 (u 1.4-5.2)
      W(e, 1.2, 1.4, FL(3), FL(8));
      curtain(e, 1.4, 5.2, FL(3), FL(7), cPanel2, 3.8, 2, 0.4);
      W(e, 1.4, 5.2, FL(7), FL(8));
      W(e, 5.2, L, FL(3), FL(8));
      W(e, 0, L, FL(8), FL(9));
      parapet(e, FL(9), H_T);
    }
    // tower north face (in the notch, above the link) + slab south face
    generic(E(p(34), p(0)), 8, H_T, { ground: 'wall', win: WIN, cell: cWin, bay: 3.0 });
    const south = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6]];
    for (const [a, b] of south) {
      const e = E(p(a), p(b)), L = e.len, isTower = a === 1, isVC = a === 2 || a === 3;
      if (isVC) {   // visitor centre / ground-floor glazing (signage is the shop block's)
        W(e, 0, 0.3, 0, G); W(e, L - 0.3, L, 0, G);
        curtain(e, 0.3, L - 0.3, 0.25, 4.1, cStore, 1.4, 1, 0.7);
        W(e, 0.3, L - 0.3, 0, 0.25); W(e, 0.3, L - 0.3, 4.1, G);
        slab(e, 0.2, L - 0.2, 4.1, 4.25, 0.15, 0.05, 'alu');
      } else rows(e, 0, L, 1, 1, 2.2, WIN_G, cWinG, 0.4);
      if (isTower) {        // vertical glazed bay at the tower
        rows(e, 0, L - 3.2, 2, 8, 2.8, WIN, cWin);
        W(e, L - 3.2, L - 0.6, FL(2), FL(3));
        curtain(e, L - 3.2, L - 0.6, FL(3), FL(9), cCWband, 1.3, 6);
        W(e, L - 0.6, L, FL(2), FL(9));
        parapet(e, FL(9), H_T);
      } else { rows(e, 0, L, 2, 8, 2.8, WIN, cWin); parapet(e, FL(9), H_S); }
    }
    for (const [a, b] of [[6, 7], [7, 8], [8, 9]]) generic(E(p(a), p(b)), 8, H_S, { win: WIN, cell: cWin, bay: 2.9, ground: a === 6 ? undefined : 'wall' });
    // roofs: slab 27.5, tower part 28.0 (step wall), penthouses (BPDA 30.5 W / 33 E)
    const TW = [p(0), p(1), K.at(E(p(1), p(2)), 6.9 - 0.0, 0), [-195.0, 269.0]];
    B.flat(SLAB, H_S, 'wvfRoof');
    B.flat(TW, H_T + 0.01, 'wvfRoof');
    { const ew = ET(TW[2], TW[3], [-200, 274]); W(ew, 0, ew.len, H_S, H_T + 0.04); }
    const pens = [
      { poly: [[-221.5, 268.4], [-211.5, 267.6], [-211.0, 274.4], [-220.0, 275.4]], h: 30.6 },
      { poly: [[-202.0, 273.4], [-191.0, 273.2], [-191.0, 277.2], [-202.0, 277.6]], h: 33.0 },
    ];
    for (const pe of pens) {
      for (const ed of K.edges(pe.poly)) { W(ed, 0, ed.len, H_S, pe.h); slab(ed, -0.02, ed.len + 0.02, pe.h - 0.1, pe.h + 0.04, 0.05, 0.2, 'wvfCope'); }
      B.flat(pe.poly, pe.h, 'wvfRoof');
    }
    B.roofUnits([[-206.5, 274.0, 2.4, 1.6, 1.4, 0.05], [-196.0, 270.8, 1.6, 1.6, 1.2, 0.05], [-189.4, 270.6, 1.2, 1.4, 3.8, 0]], H_S, 'wvfUnit');
    ctx.colliders.addPolygon(SLAB, 0, H_T);
    ctx.colliders.addPolygon(LINK, 0, H_LINK);
  }

  // ==================================================================== WING ROOFS + step walls + equipment
  B.flat(W25, H_L, 'wvfRoof');
  B.flat(N28, H_N, 'wvfRoof');
  { // 25 -> 28.2 step along DL (+ the short piece A2 -> DL start)
    const line = [A2, ...DL.slice().reverse()];
    for (let i = 0; i < line.length - 1; i++) {
      const e = ET(line[i], line[i + 1], [-185, 258]);
      W(e, 0, e.len, H_L, H_N - 0.12);
      slab(e, -0.02, e.len + 0.02, H_N - 0.12, H_N + 0.04, 0.06, 0.25, 'wvfCope');
    }
  }
  B.roofUnits([
    [-178.0, 240.5, 3.0, 2.2, 1.6, -0.43], [-190.5, 245.0, 2.4, 2.0, 1.4, -0.3], [-168.5, 235.5, 1.8, 1.8, 1.2, -0.55],
  ], H_N, 'wvfUnit');
  B.roofUnits([[-175.5, 254.5, 2.2, 1.6, 1.1, -0.15], [-205.0, 256.5, 1.6, 1.6, 1.0, 0.05]], H_L, 'wvfUnit');
  ctx.colliders.addPolygon(W25, 0, H_N);
  ctx.colliders.addPolygon(BOX, 0, H_POD);
  ctx.colliders.addPolygon(POD, 0, H_POD);

  const res = B.flush();
  K.label({ name: 'West Village F', zh: '西村F楼', poly: P, teleport: { x: -162.0, z: 290.0, yaw: 36 } });
  console.log('[b/westvillage/west-village-f]', 'draw calls', res.drawCalls, 'tris', Math.round(res.tris));
}
