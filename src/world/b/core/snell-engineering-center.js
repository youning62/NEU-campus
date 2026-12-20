// Snell Engineering Center (George A. & Lorraine O. Snell Engineering Center, 1986) — round-2 1:1 module (core region).
// Spec & measurements: research/buildings/snell-engineering-center/spec.md.
// Speckled granite-aggregate precast slab, 4 storeys: continuous recessed ribbon windows (R2–R4) between flat panel bands
// with sloped soffits/sills; NE (Snell Library side) 2-storey loggia + lettered entrance on a raised terrace; SE (Egan
// courtyard) projecting glazed atrium over a dark "SNELL ENGINEERING CENTER" canopy, colonnade; NW (Churchill side)
// fluted service base with louvres and loading docks. Penthouses A/B + screened fan enclosure from BPDA / ortho.
// The SW side is the party wall with Dana Research Center (dana-research-center module): not emitted here.
import * as THREE from 'three';
import { Kit, nightLit, frameBox, offsetPoly, frame, winUV } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'Snell Engineering Center', zh: '斯内尔工程中心', region: 'core',
  sources: [
    'commons:File:Snell Engineering Center - Northeastern University (54954549090).jpg',
    'commons:File:Snell Engineering, Northeastern University.jpg',
    'commons:File:Snell Engineering Center.jpg',
    'commons:File:Snell Engineering Rear, Northeastern University.jpg',
    'mapillary:1658974562533787', 'mapillary:1125463970258660',
    'bpda:BOS-SOXGL-OGXZ7-W8RWJ', 'bpda:ortho-2023 (PDDL)', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w88147650'];

const POLY = [[17.7, 193.9], [2.4, 168.4], [1.0, 165.9], [40.8, 143.1], [57.1, 171.1], [33.3, 184.9]];
const TOP = 19.2, PAR = 1.0;                       // coping top / parapet (roof membrane 18.2)
const RIB = [[5.9, 7.5], [10.3, 11.9], [14.7, 16.3]]; // ribbon glass R2, R3, R4
const D = 0.55, CH_TOP = 0.35, CH_BOT = 0.25;      // ribbon recess and sloped soffit / sill heights
const TERR = 0.9;                                  // NE entry terrace level
const PH_A = [[15.8, 156.6], [32.4, 147.7], [42.1, 165.9], [25.4, 174.8]];
const PH_B = [[9.9, 174.5], [21.9, 168.1], [25.4, 174.8], [12.7, 179.8]];

let seed = 1986;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export async function build(ctx) {
  const K = new Kit(ctx, 'snell-engineering-center');
  const pc = K.reg(precastPanels());                                                                             // stack-bond precast 3.0 x 4.4 m
  const brick = K.brick('#b4b3ad', { mortar: '#a3a29c', vary: 0.06 });                                          // loggia back walls
  const conc = K.stone('#a9a7a0', { bw: 3, bh: 1, sizeM: 6, vary: 0.03 });                                       // terrace, planters, grooves
  const dark = K.metal('#3b3d40', { rough: 0.55, metalness: 0.4 });                                              // frames, canopy, doors
  const roofM = K.roofMat('#d6d6d0');                                                                            // white membrane (ortho)
  const lmet = K.metal('#c4c8c8', { rough: 0.6, metalness: 0.3 });                                               // fan enclosure, units
  const hedge = K.flat('#3d5530');
  const lampMat = new THREE.MeshStandardMaterial({ name: 'snell-eng-lamp', color: '#e8e4d8', emissive: '#ffe2b0', emissiveIntensity: 0, roughness: 0.4 });
  nightLit(lampMat, 2.0, 0.03);
  const lamp = K.reg(lampMat, { shadow: false });

  const m = K.mass(POLY, { y0: 0, y1: TOP, wall: pc, collide: false });
  const E = {
    ne: m.edgeNear(48.95, 157.1), nw: m.edgeNear(20.9, 154.5), w: m.edgeNear(1.7, 167.15),
    sw: m.edgeNear(10.05, 181.15), se: m.edgeNear(37.4, 182.5),
  };
  const FNE = m.F[E.ne], FNW = m.F[E.nw], FSE = m.F[E.se], FSW = m.F[E.sw];
  m.hideEdges(E.sw);                                                          // party wall with Dana

  const pane = () => (rnd() < 0.3 ? 'black1x2' : 'black1x1');
  const panes = (F, s0, s1, y0, y1, d, pw, type = null, lit = null) => {
    const n = Math.max(1, Math.round((s1 - s0) / pw)), w = (s1 - s0) / n;
    for (let k = 0; k < n; k++) K.glass(F, s0 + k * w, s0 + (k + 1) * w, y0, y1, d, type || pane(), lit);
  };

  // ---- ribbon window with sloped soffit / sill; mitre ends meet the next face's ribbon at a corner
  const ribbon = (i, s0, s1, [g0, g1], { m0 = false, m1 = false } = {}) => {
    const F = m.F[i], bk = K.bk(pc);
    const ys = g0 - CH_BOT, yh = g1 + CH_TOP;
    m.holes[i].push({ s0, s1, y0: ys, y1: yh });
    const i0 = m0 ? s0 + D : s0, i1 = m1 ? s1 - D : s1;
    let l = Math.hypot(CH_TOP, D);
    bk.quad(F.P(s0, yh, 0), F.P(s1, yh, 0), F.P(i1, g1, -D), F.P(i0, g1, -D), [F.N[0] * CH_TOP / l, -D / l, F.N[2] * CH_TOP / l], [[s0, yh], [s1, yh], [i1, g1 + 0.6], [i0, g1 + 0.6]]);
    l = Math.hypot(CH_BOT, D);
    bk.quad(F.P(s0, ys, 0), F.P(s1, ys, 0), F.P(i1, g0, -D), F.P(i0, g0, -D), [F.N[0] * CH_BOT / l, D / l, F.N[2] * CH_BOT / l], [[s0, ys], [s1, ys], [i1, g0 - 0.6], [i0, g0 - 0.6]]);
    const TN = [-F.T[0], 0, -F.T[2]];
    if (!m0) bk.quad(F.P(s0, ys, 0), F.P(s0, g0, -D), F.P(s0, g1, -D), F.P(s0, yh, 0), F.T, [[0, ys], [D, g0], [D, g1], [0, yh]]);
    if (!m1) bk.quad(F.P(s1, ys, 0), F.P(s1, g0, -D), F.P(s1, g1, -D), F.P(s1, yh, 0), TN, [[0, ys], [D, g0], [D, g1], [0, yh]]);
    panes(F, i0, i1, g0, g1, -D, 0.8, 'whiteB1x2');   // light aluminium frames, bright sky-reflecting glass (refs/03)
  };
  /** plain recessed opening filled with a row of panes */
  const win = (i, s0, s1, y0, y1, depth, pw, type = null, reveal = pc) => {
    m.opening(i, s0, s1, y0, y1, { depth, reveal });
    panes(m.F[i], s0, s1, y0, y1, -depth, pw, type);
  };

  // ================= NE face (Snell Library side): a = east corner, b = north corner
  {
    const i = E.ne, F = FNE, L = F.L;
    ribbon(i, 2.0, L, RIB[2], { m1: true });
    ribbon(i, 2.0, L, RIB[1], { m1: true });
    ribbon(i, 11.8, L, RIB[0], { m1: true });
    // two-storey loggia (columns s 0–0.9, 4.5–5.4, 10.9–11.8), light brick back wall with two window rows
    const LD = 2.4, LT = 7.6;
    for (const [a, b] of [[0.9, 4.5], [5.4, 10.9]]) {
      m.opening(i, a, b, TERR, LT, { depth: LD, reveal: pc });
      for (const [y0, y1] of [[TERR, 1.9], [3.6, 5.0], [6.6, LT]]) frameBox(K.bk(brick), F, a, b, y0, y1, -LD - 0.1, -LD, { ends: false, top: false, bottom: false });
      panes(F, a, b, 1.9, 3.6, -LD, 1.2);
      panes(F, a, b, 5.0, 6.6, -LD, 1.2);
      K.box(lamp, F, (a + b) / 2 - 0.3, (a + b) / 2 + 0.3, LT - 0.03, LT - 0.01, -1.5, -0.9);
    }
    // entrance bay s 11.8–19.3: recessed storefront, lettering band above
    const ED = 1.4;
    m.opening(i, 11.8, 19.3, TERR, 4.0, { depth: ED, reveal: pc });
    for (const [a, b] of [[11.8, 13.0], [17.6, 19.3]]) frameBox(K.bk(brick), F, a, b, TERR, 4.0, -ED - 0.1, -ED, { ends: false, top: false, bottom: false });
    K.glass(F, 13.0, 14.2, TERR, 4.0, -ED, 'storeAlu', true);
    K.glass(F, 14.2, 16.4, TERR, 4.0, -ED, 'door2', true);
    K.glass(F, 16.4, 17.6, TERR, 4.0, -ED, 'storeAlu', true);
    K.box(lamp, F, 14.6, 16.0, 3.97, 3.99, -1.0, -0.4);
    K.box(pc, F, 12.0, 19.1, 4.1, 5.5, -0.01, 0.08);
    K.sign(F, 15.55, 5.07, 'GEORGE A. & LORRAINE O. SNELL', { h: 0.24, color: '#4e4c47', font: 'Optima, Candara, "Gill Sans", sans-serif', weight: 'normal', spacing: 0.12, d: 0.1 });
    K.sign(F, 15.55, 4.58, 'ENGINEERING CENTER', { h: 0.24, color: '#4e4c47', font: 'Optima, Candara, "Gill Sans", sans-serif', weight: 'normal', spacing: 0.12, d: 0.1 });
    // ground-floor windows behind the planter
    win(i, 19.6, L - 0.4, 1.6, 3.6, 0.35, 1.2);

    // raised entry terrace (+0.9), 3 m deep, steps at the entrance, planter with hedge
    const TD = 3.0, xz = (s, d) => { const p = F.P(s, 0, d); return [p[0], p[2]]; };
    K.slab(conc, [xz(0, 0), xz(L, 0), xz(L, TD), xz(0, TD)], TERR);
    for (const [a, b] of [[0, 12.0], [19.0, L]]) K.box(conc, F, a, b, 0, TERR + 0.05, TD - 0.25, TD);
    K.box(conc, F, -0.25, 0, 0, TERR + 0.05, 0, TD); K.box(conc, F, L, L + 0.25, 0, TERR + 0.05, 0, TD);
    const RISE = 0.18, RUN = 0.35;
    for (let k = 0; k < 4; k++) K.box(conc, F, 12.0, 19.0, 0, TERR - (k + 1) * RISE, TD + k * RUN, TD + (k + 1) * RUN, { bottom: false });
    for (const s of [12.15, 18.85]) {                                       // handrails
      K.box(dark, F, s - 0.025, s + 0.025, TERR + 0.85, TERR + 0.9, TD - 0.2, TD + 0.05);
      for (let k = 0; k <= 4; k += 2) K.box(dark, F, s - 0.025, s + 0.025, TERR - k * RISE, TERR - k * RISE + 0.9, TD + k * RUN, TD + k * RUN + 0.05);
      for (let k = 0; k < 4; k++) K.box(dark, F, s - 0.025, s + 0.025, TERR - k * RISE + 0.85 - RISE / 2, TERR - k * RISE + 0.9 - RISE / 2, TD + k * RUN, TD + (k + 1) * RUN);
    }
    K.box(conc, F, 20.0, 31.8, TERR, TERR + 0.6, 1.4, 2.75);
    K.box(hedge, F, 20.1, 31.7, TERR + 0.6, TERR + 1.25, 1.5, 2.65);
    ctx.walkable.addFlat([xz(0, -2.4), xz(L, -2.4), xz(L, TD), xz(0, TD)], TERR);
    ctx.walkable.addFn([xz(12.0, TD), xz(19.0, TD), xz(19.0, TD + 4 * RUN), xz(12.0, TD + 4 * RUN)], (x, z) => {
      const d = (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1] - TD;
      return Math.max(0, TERR - Math.ceil(Math.max(0.001, d) / RUN) * RISE);
    });
    // colliders: wall line with loggia / entrance open, columns, terrace edge, planter
    const C = ctx.colliders;
    const seg = (a, b, d = 0, y0 = 0, y1 = TOP) => C.addPolyline([xz(a, d), xz(b, d)], y0, y1);
    const col = (a, b, d0 = -0.9, d1 = 0) => C.addPolyline([xz(a, d0), xz(b, d0), xz(b, d1), xz(a, d1), xz(a, d0)], 0, TOP);
    col(0, 0.9); col(4.5, 5.4); col(10.9, 11.8); seg(11.8, 19.3, -ED); seg(19.3, L);
    seg(0, 12.0, TD, 0, TERR); seg(19.0, L, TD, 0, TERR);
    C.addPolyline([xz(0, 0), xz(0, TD)], 0, TERR); C.addPolyline([xz(L, 0), xz(L, TD)], 0, TERR);
    C.addPolyline([xz(20.0, 1.4), xz(31.8, 1.4), xz(31.8, 2.75), xz(20.0, 2.75), xz(20.0, 1.4)], 0, TERR + 1.25);
    // ramp down along the terrace front (s 19.0 -> 31.4, d TD..TD+1.6) with sloped parapet, terrace parapet with the
    // anchor sculpture, stair cheek: geometry in the GLB (Blender fix_snell_eng_ne_*, photo12); logic here
    ctx.walkable.addFn([xz(19.0, TD), xz(31.4, TD), xz(31.4, TD + 1.6), xz(19.0, TD + 1.6)], (x, z) => {
      const s = (x - F.a[0]) * F.t[0] + (z - F.a[1]) * F.t[1];
      return Math.max(0, Math.min(TERR, TERR * (31.4 - s) / 12.4));
    });
    C.addPolyline([xz(19.0, TD + 1.75), xz(31.7, TD + 1.75), xz(31.7, TD)], 0, TERR + 1.0);
    C.addPolyline([xz(19.0, TD - 0.15), xz(31.9, TD - 0.15)], 0, TERR + 1.0);
    C.addPolyline([xz(11.6, TD + 1.4), xz(11.6, TD - 0.3)], 0, TERR + 1.0);
  }

  // ================= NW face (Churchill side): a = north corner, b = west end
  {
    const i = E.nw, F = FNW, L = F.L;
    for (const r of RIB) ribbon(i, 0, L - 1.3, r, { m0: true });
    // fluted service base, louvres / service door / high window at the N end, two loading docks at the W end
    m.opening(i, 2.0, 2.9, 0.8, 3.4, { type: 'louver', depth: 0.1 });
    m.opening(i, 5.0, 5.4, 2.4, 3.4, { type: 'louver', depth: 0.1 });
    m.opening(i, 5.8, 6.8, 0.15, 2.4, { depth: 0.08 }); K.box(dark, F, 5.8, 6.8, 0.15, 2.4, -0.1, -0.08);
    win(i, 5.6, 7.2, 3.5, 4.3, 0.12, 0.8, 'black3x1');
    for (let s = 8.4; s < 33.5; s += 1.2) K.box(pc, F, s - 0.06, s + 0.06, 0.15, 4.5, -0.01, 0.06, { bottom: false });
    K.box(conc, F, 0, L, 0, 0.15, -0.01, 0.04);
    for (const [a, b] of [[34.0, 38.0], [39.5, 43.5]]) {
      m.opening(i, a, b, 0.15, 4.2, { depth: 2.5, reveal: conc });
      K.glass(F, a, b, 0.15, 4.2, -2.5, 'louver', false);
      K.box(lamp, F, (a + b) / 2 - 0.2, (a + b) / 2 + 0.2, 4.0, 4.2, -0.1, 0.05);
    }
    ctx.colliders.addPolyline([F.P(0, 0, 0), F.P(L, 0, 0)].map((p) => [p[0], p[2]]), 0, TOP);
  }

  // ================= SE face (Egan courtyard): a = Dana junction, b = east corner
  {
    const i = E.se, F = FSE, L = F.L;
    for (const r of RIB) { ribbon(i, 0, 15.0, r); ribbon(i, 24.5, L, r); }
    // colonnade (columns 0.9 m) with tall dark storefront 1.8 m behind
    for (const [a, b] of [[1.1, 4.7], [5.6, 9.2], [10.1, 13.6]]) {
      m.opening(i, a, b, 0.15, 4.6, { depth: 1.8, reveal: pc });
      panes(F, a, b, 0.15, 4.4, -1.8, 1.2, 'black1x2');
      frameBox(K.bk(pc), F, a, b, 4.4, 4.6, -1.9, -1.8, { ends: false, top: false, bottom: false });
      K.box(lamp, F, (a + b) / 2 - 0.25, (a + b) / 2 + 0.25, 4.57, 4.59, -1.2, -0.6);
    }
    win(i, 25.0, L - 0.6, 1.2, 3.6, 0.3, 1.2);                                // inferred (no photo)
    // entrance storefront under the canopy
    m.opening(i, 15.0, 20.6, 0.15, 3.9, { depth: 0.4, reveal: dark });
    [[15.0, 16.1, 'storeAlu'], [16.1, 17.8, 'door2'], [17.8, 19.5, 'door2'], [19.5, 20.6, 'storeAlu']].forEach(([a, b, t]) => K.glass(F, a, b, 0.15, 3.9, -0.4, t, true));
    // canopy: dark fascia with lettering, lit soffit
    K.box(dark, F, 14.4, 21.6, 3.9, 5.0, 0, 2.6);
    K.box(lamp, F, 15.0, 21.0, 3.88, 3.9, 0.4, 2.2);
    K.sign(F, 18.2, 4.45, 'SNELL ENGINEERING CENTER', { h: 0.3, color: '#f1f1ee', d: 2.63, glow: true, spacing: 0.06 });
    K.box(lamp, F, 14.75, 15.05, 4.3, 4.6, 2.6, 2.63);                         // small red NEU badge (lit) at the left
    // projecting glazed atrium 5.0 -> 16.6 (front), sloped glass roof back to 17.6
    const A0 = 15.0, A1 = 20.6, AD = 0.7, AY0 = 5.0, AY1 = 16.6, AY2 = 17.6;
    const nr = 10, rh = (AY1 - AY0) / nr;
    for (let r = 0; r < nr; r++) panes(F, A0, A1, AY0 + r * rh, AY0 + (r + 1) * rh, AD, 0.7, 'navy1x1', true);
    const pA = (s, d) => [F.P(s, 0, d)[0], F.P(s, 0, d)[2]];
    const Fl = frame(pA(A0, 0), pA(A0, AD)), Fr = frame(pA(A1, AD), pA(A1, 0));
    for (let r = 0; r < nr; r++) { K.glass(Fl, 0, AD, AY0 + r * rh, AY0 + (r + 1) * rh, 0, 'navy1x1', true); K.glass(Fr, 0, AD, AY0 + r * rh, AY0 + (r + 1) * rh, 0, 'navy1x1', true); }
    const [u0, v0, u1, v1] = winUV('navy1x1', true), gb = K.bk(K.GLASS), sl = Math.hypot(AY2 - AY1, AD);
    for (let k = 0; k < 8; k++) {
      const a = A0 + k * (A1 - A0) / 8, b = A0 + (k + 1) * (A1 - A0) / 8;
      gb.quad(F.P(a, AY1, AD), F.P(b, AY1, AD), F.P(b, AY2, 0), F.P(a, AY2, 0), [F.N[0] * (AY2 - AY1) / sl, AD / sl, F.N[2] * (AY2 - AY1) / sl], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    }
    const db = K.bk(dark);
    db.tri(F.P(A0, AY1, 0), F.P(A0, AY1, AD), F.P(A0, AY2, 0), Fl.N); db.tri(F.P(A1, AY1, 0), F.P(A1, AY1, AD), F.P(A1, AY2, 0), Fr.N);
    for (const s of [A0, A1]) K.box(dark, F, s - 0.05, s + 0.05, AY0, AY1, AD - 0.05, AD + 0.03);
    K.box(dark, F, A0 - 0.05, A1 + 0.05, AY1 - 0.06, AY1, AD - 0.05, AD + 0.03);
    for (let k = 1; k < 8; k++) { const s = A0 + k * (A1 - A0) / 8; K.box(dark, F, s - 0.025, s + 0.025, AY0, AY1, AD, AD + 0.04, { bottom: false, top: false }); }
    // colliders: wall line except the colonnade (closed at the storefront), columns
    const xz = (s, d) => { const p = F.P(s, 0, d); return [p[0], p[2]]; };
    const C = ctx.colliders;
    C.addPolyline([xz(0, 0), xz(1.1, 0)], 0, TOP); C.addPolyline([xz(1.1, -1.8), xz(13.6, -1.8)], 0, TOP);
    for (const [a, b] of [[4.7, 5.6], [9.2, 10.1]]) C.addPolyline([xz(a, 0), xz(b, 0), xz(b, -1.8), xz(a, -1.8), xz(a, 0)], 0, TOP);
    C.addPolyline([xz(13.6, 0), xz(15.0, 0), xz(15.0, -0.4), xz(20.6, -0.4), xz(20.6, 0), xz(L, 0)], 0, TOP);
  }

  // ---- W stub collider, party-wall parapet strip above Dana's roof
  ctx.colliders.addPolyline([m.F[E.w].a, m.F[E.w].b], 0, TOP);
  K.box(pc, FSW, 0, FSW.L, 17.9, TOP, -0.4, -0.06, { bottom: false });

  // ---- grooves (mid-band joints, two lines in the top panel) on all exposed faces
  for (const i of [E.ne, E.nw, E.se, E.w]) for (const y of [18.35, 18.65]) K.box(conc, m.F[i], 0, m.F[i].L, y - 0.02, y + 0.02, 0, 0.006, { ends: false, top: false, bottom: false });

  // ---- roof, opaque core (solid shadow behind the recesses)
  const yR = m.roof({ parapet: PAR, mat: roofM, coping: { mat: pc, h: 0.12, d: 0.04 } });
  K.prism(pc, offsetPoly(m.poly, -2.6), 0.2, yR, { top: false });
  ctx.colliders.addPolygon(offsetPoly(m.poly, -2.4), 0, TOP);

  // ---- penthouse A (partial 5th storey, ribbon on NW / NE), penthouse B (louvres), screened fan enclosure, units
  const pa = K.mass(PH_A, { y0: yR, y1: 23.6, wall: pc, collide: false });
  for (const [x, z] of [[24.1, 152.15], [37.25, 156.8]]) {
    const j = pa.edgeNear(x, z), F = pa.F[j];
    pa.opening(j, 1.0, F.L - 1.0, 20.0, 21.4, { depth: 0.3 });
    panes(F, 1.0, F.L - 1.0, 20.0, 21.4, -0.3, 0.8);
  }
  pa.roof({ parapet: 0.5, mat: roofM, coping: { mat: pc, h: 0.08, d: 0.03 } });
  const pb = K.mass(PH_B, { y0: yR, y1: 23.8, wall: pc, collide: false });
  {
    const j = pb.edgeNear(19.05, 177.3), F = pb.F[j];
    for (let k = 0; k < 4; k++) { const s = 1.5 + k * (F.L - 3) / 4; pb.opening(j, s, s + 1.6, 19.4, 21.6, { type: 'louver', depth: 0.08, lit: false }); }
  }
  pb.roof({ parapet: 0, mat: dark });
  const F = FNE;
  K.box(lmet, F, 22.5, 27.8, yR, 22.4, -8.6, -5.8);                        // cooling tower (BPDA 22.6)
  { const c = F.P(25.15, 0, -7.2); K.cyl(dark, c[0], c[2], 1.3, 22.4, 0.5, 16); }
  for (const [s0, s1, d0, d1] of [[21.5, 31.0, -9.6, -9.5], [21.5, 31.0, -1.9, -1.8], [21.5, 21.6, -9.6, -1.8], [30.9, 31.0, -9.6, -1.8]]) K.box(lmet, F, s0, s1, yR, 21.0, d0, d1);
  for (const [x, z, w, d, y0] of [[39.3, 169.0, 2.4, 1.4, yR], [32.7, 171.9, 1.6, 1.6, yR], [35.1, 179.2, 2.8, 1.2, yR], [42.1, 163.5, 1.8, 1.2, yR], [26.0, 154.0, 2.6, 1.3, 23.1], [35.1, 161.0, 1.8, 1.8, 23.1]]) K.wbox(lmet, x, z, w, d, y0, 1.3, F.angle);

  K.label({ name: 'Snell Engineering Center', zh: '斯内尔工程中心', poly: m.poly, teleport: { x: 64.0, z: 176.0, yaw: 38 } });
  K.finish();
}

/** speckled granite-aggregate precast, stack bond: one panel per 3.0 m x 4.4 m (floor height) tile, joints #96958f */
function precastPanels() {
  const W = 256, H = 376, J = 3;
  const map = canvasTexture(W, H, (g) => {
    g.fillStyle = '#96958f'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b4b3ad'; g.fillRect(J, J, W - 2 * J, H - 2 * J);
    const r = rng(1986);
    for (let i = 0; i < 9000; i++) {
      const v = r();
      g.fillStyle = v < 0.45 ? 'rgba(70,70,68,0.28)' : v < 0.8 ? 'rgba(250,250,246,0.25)' : 'rgba(150,148,140,0.3)';
      g.fillRect(J + r() * (W - 2 * J), J + r() * (H - 2 * J), 1.3, 1.3);
    }
  }, { repeat: [1 / 3.0, 1 / 4.4] });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, name: 'snell-eng-precast' });
}
