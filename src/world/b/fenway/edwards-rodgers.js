// Edwards/Rodgers Halls — Wentworth Institute of Technology residence halls, 550/574 Huntington Ave (south side,
// between MassArt Tree House (west) and the WIT parking lot / Ladder 26 firehouse (east)).
// Two linked c.1910s five-storey apartment blocks forming an "E"/"π" plan: a 41 x 8.7 m front block on Huntington
// with two 12.3 m wings running 24.4 m back (6.3 m light court between them).
// Huntington front (Commons DSC09936 + Mapillary 2026-11 panoramas, rectified): variegated red-orange brick, buff
// cast-stone trim; cream-painted basement (2.5 m) with stone water table; belt course over the 1st floor; two
// quoined entrance pavilions (projecting 0.2 m, raised parapet) each with an arched stone portal (pilasters,
// entablature, two carved pedestals) — EDWARDS (east) and RODGERS HALL 574 (west); projecting corner towers at both
// ends (raised cornice); stone frieze + modillion cornice, brick parapet with stone coping.
// 22 window columns: [W n W n] [4] [6] [4] [n W n W]; 5 floors + basement. End walls blank but for one column of
// windows near the front; red-painted base on the west end. Flat roof 17.0 m, parapets 17.9 / 18.5 m (BPDA).
// Spec + measurements + sources: research/buildings/edwards-rodgers/spec.md
import { fenwayKit, edgeFrame, P3, holedWall, yawTo, signQuad } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { erMaterials, RECT } from './_edwards-rodgers/mats.js';

export const meta = {
  name: 'Edwards/Rodgers Halls',
  zh: '爱德华兹/罗杰斯楼',
  region: 'fenway',
  sources: [
    'bpda:BOS-98KZP-FZJHG-OBN2I', 'osm:w29650880', 'bpda:ortho-2023',
    'commons:File:Edward-Rogers Hall - Wentworth Institute of Technology - DSC09936.jpg',
    'mapillary:1420094563614617', 'mapillary:1166492832740661', 'mapillary:2013124852692150', 'mapillary:993787699943742',
    'mapillary:1863010235045862', 'mapillary:1637198224670968', 'mapillary:1471521064429940', 'mapillary:1117984397520260',
    'mapillary:1663653138480515', 'mapillary:467139834498630', 'mapillary:3560918277347768',
  ],
};
export const replaces = ['w29650880'];

// ---- local frame: u along the Huntington front from its EAST end, b = depth behind the front (m) -------------
const A0 = [-594.8, 287.9], A1 = [-630.7, 307.7];
const LEN = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]);            // 41.0
const T = [(A1[0] - A0[0]) / LEN, (A1[1] - A0[1]) / LEN], N = [-T[1], T[0]]; // N = outward (toward the avenue)
const L = (u, b) => [A0[0] + T[0] * u - N[0] * b, A0[1] + T[1] * u - N[1] * b];
const EF = (p, q) => edgeFrame(L(p[0], p[1]), L(q[0], q[1]));
const W = (poly) => poly.map(([u, b]) => L(u, b));

const D = 8.68;                         // front block depth
const EW = [5.1, 17.4], WW = [23.75, 36.45], BK = 33.08;   // wings (u ranges), rear line
const SILL = [3.05, 5.95, 8.9, 11.85, 14.8], WH = 1.7;      // window sills per floor, window height
const ROOF = 17.0, WROOF = 16.8, WPAR = 17.5;
const LOW = { cor: [17.0, 17.35], top: 17.9 }, HIGH = { cor: [17.4, 17.8], top: 18.5 };
// front segments [u0, u1, b (negative = projecting), raised]
const SEG = [[0, 3.45, -0.3, 1], [3.45, 6.3, 0, 0], [6.3, 14.4, -0.2, 1], [14.4, 26.6, 0, 0], [26.6, 34.7, -0.2, 1], [34.7, 37.55, 0, 0], [37.55, LEN, -0.3, 1]];
const PAV = [10.35, 30.65];             // pavilion / entrance centres (east = Edwards, west = Rodgers)
// front window columns [u, width, kind]  (k: 'p' pavilion with keystone)
const COLS = [];
for (const [u, w] of [[1.2, 1.05], [2.75, 0.6], [4.2, 1.05], [5.7, 0.6]]) { COLS.push([u, w, '']); COLS.push([LEN - u, w, '']); }
for (const c of PAV) for (const o of [-3, -1, 1, 3]) COLS.push([c + o, 1.0, 'p']);
for (let i = 0; i < 6; i++) COLS.push([15.92 + i * 1.833, 0.95, '']);

export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  erMaterials(K);
  const R = rng('edwards-rodgers');
  const BR = 'erBrick', ST = 'erStone';

  /** horizontal band u0..u1 on frame E, split around holes intersecting y0..y1 */
  function band(E, uA, uB, y0, y1, d, holes = [], mat = ST, opts = {}) {
    const cuts = holes.filter((h) => h.y0 < y1 - 1e-3 && h.y1 > y0 + 1e-3).map((h) => [h.u0, h.u1]).sort((a, b) => a[0] - b[0]);
    let u = uA;
    const emit = (a, b) => { if (b - a > 0.04) B.boxE(mat, E, a, b, y0, y1, 0, d, opts); };
    for (const [a, b] of cuts) { if (a > u) emit(u, Math.min(a, uB)); u = Math.max(u, b); }
    if (u < uB) emit(u, uB);
  }
  const win = (u, w, f, extra = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0: SILL[f], y1: SILL[f] + WH, ...extra });
  /** punched window dressing: stone sill + lintel (+ keystone) */
  function dress(E, h, key = false) {
    B.boxE(ST, E, h.u0 - 0.07, h.u1 + 0.07, h.y0 - 0.1, h.y0, -0.12, 0.06, { ends: true });
    B.boxE(ST, E, h.u0 - 0.13, h.u1 + 0.13, h.y1, h.y1 + 0.3, 0, 0.04, { bottom: true });
    if (key) B.boxE(ST, E, (h.u0 + h.u1) / 2 - 0.13, (h.u0 + h.u1) / 2 + 0.13, h.y1 - 0.05, h.y1 + 0.38, 0, 0.08);
  }
  /** wall face with windows. holes: {u0,u1,y0,y1,glass?}. Returns frame */
  function face(p, q, y0, y1, holes, { mat = BR, dressing = true, key = false } = {}) {
    const E = EF(p, q);
    const H = holes.map((h) => ({ glass: 'erGlass', cell: (R() * 16) | 0, ...h }));
    holedWall(B, mat, E, 0, y0, y1, H, { reveal: 0.16 });
    if (dressing) for (const h of H) if (h.glass === 'erGlass' && h.y0 > 2) dress(E, h, key || h.key);
    return E;
  }
  /** inner parapet face + coping on frame E between u0..u1 */
  function parapet(E, u0, u1, yRoof, yTop, out = 0.08) {
    B.quad(BR, P3(E, u1, yRoof, -0.3), P3(E, u0, yRoof, -0.3), P3(E, u0, yTop, -0.3), P3(E, u1, yTop, -0.3), [0, yRoof], [u1 - u0, yRoof], [u1 - u0, yTop], [0, yTop], [-E.nx, 0, -E.nz]);
    B.boxE(ST, E, u0 - out, u1 + out, yTop, yTop + 0.1, -0.36, out);
  }
  /** stepped stone cornice with modillions */
  function cornice(E, u0, u1, y0, y1, proj = 0.42, mods = true) {
    const h = y1 - y0;
    B.boxE(ST, E, u0 - 0.06, u1 + 0.06, y0, y0 + h * 0.4, 0, proj * 0.35);
    B.boxE(ST, E, u0 - proj * 0.5, u1 + proj * 0.5, y0 + h * 0.4, y1, 0, proj);
    if (mods) for (let u = u0 + 0.3; u < u1 - 0.15; u += 0.62) B.boxE(ST, E, u - 0.06, u + 0.06, y0 - 0.16, y0 + h * 0.4, proj * 0.35, proj * 0.85, { ends: true, top: false });
  }

  // ================================================================ Huntington front
  const segE = [];
  for (const [u0, u1, b, hi] of SEG) {
    const S = hi ? HIGH : LOW;
    const E = EF([u0, b], [u1, b]);
    const mine = COLS.filter(([u]) => u > u0 && u < u1);
    const H = [], Hb = [];
    for (const [u, w, k] of mine) {
      for (let f = 0; f < 5; f++) {
        if (f === 0 && PAV.some((c) => Math.abs(u - c) < 2)) continue;          // portal
        if (f === 0 && k === 'p') { const o = PAV.some((c) => u > c) ? 0.07 : -0.07; H.push(win(u - u0 + o, 0.82, f, { key: true })); continue; }
        H.push(win(u - u0, w, f, { key: k === 'p' }));
      }
      if (!PAV.some((c) => Math.abs(u - c) < 2) && w > 0.9) Hb.push({ u0: u - u0 - 0.38, u1: u - u0 + 0.38, y0: 0.85, y1: 1.45, glass: 'erGlass', cell: (R() * 16) | 0 });
    }
    const portal = PAV.filter((c) => c > u0 && c < u1).map((c) => ({ u0: c - u0 - 1.53, u1: c - u0 + 1.53, y0: 0, y1: 4.5, glass: '_skip' }));
    // basement (painted) + water table
    holedWall(B, 'erBase', E, 0, 0, 2.5, Hb.concat(portal), { reveal: 0.12 });
    B.boxE(ST, E, -0.02, E.L + 0.02, 2.5, 2.75, 0, 0.08);
    holedWall(B, BR, E, 0, 2.5, S.top, H.map((h) => ({ glass: 'erGlass', cell: (R() * 16) | 0, ...h })).concat(portal), { reveal: 0.16 });
    for (const h of H) dress(E, h, h.key);
    // belt course over the 1st floor, frieze, cornice, parapet
    band(E, 0, E.L, 5.1, 5.4, 0.1, H);
    if (hi && (u0 === 0 || u1 === LEN)) band(E, 0, E.L, 14.6, 14.75, 0.08, H); // tower top-floor sill band
    B.boxE(ST, E, 0, E.L, 16.72, S.cor[0], 0, 0.05, { ends: false });
    cornice(E, 0, E.L, S.cor[0], S.cor[1]);
    parapet(E, 0, E.L, ROOF, S.top);
    // quoins on pavilion edges (alternating long/short)
    if (hi && u0 > 1 && u1 < LEN - 1) {
      let i = 0;
      for (let y = 2.8; y < 16.6; y += 0.38, i++) {
        const l = i % 2 ? 0.34 : 0.56;
        B.boxE(ST, E, -0.03, l, y, y + 0.33, 0, 0.05);
        B.boxE(ST, E, E.L - l, E.L + 0.03, y, y + 0.33, 0, 0.05);
      }
    }
    segE.push({ E, u0, u1, b, S });
  }
  // returns between segments (short walls where the projection changes)
  for (let i = 0; i < SEG.length - 1; i++) {
    const [, u, b0, h0] = SEG[i], [, , b1, h1] = SEG[i + 1];
    const top = Math.max(h0 ? HIGH.top : LOW.top, h1 ? HIGH.top : LOW.top);
    const E = EF([u, b0], [u, b1]);
    B.quad('erBase', P3(E, 0, 0), P3(E, E.L, 0), P3(E, E.L, 2.5), P3(E, 0, 2.5), [0, 0], [E.L, 0], [E.L, 2.5], [0, 2.5], [E.nx, 0, E.nz]);
    B.quad(BR, P3(E, 0, 2.5), P3(E, E.L, 2.5), P3(E, E.L, top), P3(E, 0, top), [0, 2.5], [E.L, 2.5], [E.L, top], [0, top], [E.nx, 0, E.nz]);
  }
  // raised section parapet ends above the low parapets
  for (let i = 0; i < SEG.length - 1; i++) {
    const a = SEG[i], b = SEG[i + 1];
    if (a[3] === b[3]) continue;
    const u = a[1], bf = a[3] ? a[2] : b[2];
    const E = EF(a[3] ? [u, bf] : [u, 0.3], a[3] ? [u, 0.3] : [u, bf]);
    B.quad(BR, P3(E, 0, LOW.top), P3(E, E.L, LOW.top), P3(E, E.L, HIGH.top), P3(E, 0, HIGH.top), [0, 0], [E.L, 0], [E.L, 0.6], [0, 0.6], [E.nx, 0, E.nz]);
  }

  // ---------------------------------------------------------------- entrance portals
  for (const c of PAV) {
    const bF = -0.2, pd = 0.4;             // pavilion face, portal projection
    const PW = 2.25, AR = 1.5, YC = 2.9, TOP = 5.4;   // half width, arch radius (3.0 m opening), springing, surround top (= 2nd-storey sill line)
    const E = EF([c - PW, bF - pd], [c + PW, bF - pd]);
    const hc = PW;                         // local centre
    // arched opening through the carved stone surround (deep reveal back into the building)
    holedWall(B, ST, E, 0, 0, TOP - 0.7, [{ u0: hc - AR, u1: hc + AR, y0: 0, y1: YC + AR, arch: true, glass: 'erGlass', cell: 3 }], { reveal: 1.1 });
    // portal sides (thickness back to the pavilion face)
    const Es1 = EF([c - PW, bF], [c - PW, bF - pd]), Es2 = EF([c + PW, bF - pd], [c + PW, bF]);
    for (const Es of [Es1, Es2]) B.quad(ST, P3(Es, 0, 0), P3(Es, Es.L, 0), P3(Es, Es.L, TOP - 0.7), P3(Es, 0, TOP - 0.7), [0, 0], [pd, 0], [pd, TOP], [0, TOP], [Es.nx, 0, Es.nz]);
    for (const s of [-1, 1]) {
      const pc = hc + s * (AR + 0.4);
      B.boxE(ST, E, pc - 0.32, pc + 0.32, 0, YC + 0.6, 0, 0.1);                  // pilaster
      B.boxE(ST, E, pc - 0.36, pc + 0.36, YC + 0.6, YC + 0.8, 0, 0.17);         // capital
      B.boxE(ST, E, pc - 0.37, pc + 0.37, 0, 0.45, 0, 0.17);                      // plinth
      // pedestals over the entablature, between the 2nd-storey windows, carrying urns
      const qc = hc + s * 2.0;
      B.boxE(ST, E, qc - 0.38, qc + 0.38, TOP, TOP + 0.22, -0.05, 0.32);
      B.boxE(ST, E, qc - 0.27, qc + 0.27, TOP + 0.22, TOP + 1.3, -0.05, 0.24);
      B.boxE(ST, E, qc - 0.16, qc + 0.16, TOP + 0.42, TOP + 1.0, 0.24, 0.28);   // carved shield
      B.boxE(ST, E, qc - 0.34, qc + 0.34, TOP + 1.3, TOP + 1.43, -0.05, 0.29);
      const [x, , z] = P3(E, qc, 0, 0.13);
      const y = TOP + 1.43;
      B.lathe(ST, x, z, [[0.16, y], [0.12, y + 0.12], [0.27, y + 0.38], [0.25, y + 0.58], [0.13, y + 0.74], [0.09, y + 0.88], [0, y + 0.94]], 8); // urn
    }
    // keystone, entablature to the 2nd-storey sill line
    B.boxE(ST, E, hc - 0.26, hc + 0.26, YC + AR - 0.15, TOP - 0.7, 0, 0.18);
    B.boxE(ST, E, -0.05, E.L + 0.05, TOP - 0.7, TOP - 0.3, 0, 0.2);
    B.boxE(ST, E, -0.12, E.L + 0.12, TOP - 0.3, TOP, 0, 0.3);
    // archivolt ring (raised moulding following the arch) + jamb mouldings
    const Ks = 10;
    for (let k = 0; k < Ks; k++) {
      const a0 = Math.PI * k / Ks, a1 = Math.PI * (k + 1) / Ks, R0 = AR, R1 = AR + 0.36;
      const p = (a, r, d) => P3(E, hc + r * Math.cos(a), YC + r * Math.sin(a), d);
      B.quad(ST, p(a0, R0, 0.08), p(a0, R1, 0.08), p(a1, R1, 0.08), p(a1, R0, 0.08), [0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3], [E.nx, 0, E.nz]);
    }
    for (const s of [-1, 1]) B.boxE(ST, E, hc + s * (AR + 0.18) - 0.18, hc + s * (AR + 0.18) + 0.18, 0.5, YC, 0, 0.08);
    // door: dark door with sidelights + transom sign in the recess
    const dE = EF([c - AR, bF + 0.6], [c + AR, bF + 0.6]);
    B.boxE('dark', dE, 0.3, 2.7, 0, 2.7, 0, 0.06);
    for (const u of [0.62, 1.5, 2.38]) B.boxE('erGlass', dE, u - 0.24, u + 0.24, 1.0, 2.45, 0.06, 0.07);
    B.boxE('dark', dE, 0.05, 2.95, 2.7, 2.85, 0, 0.1);
    signQuad(B, 'erSign', dE, c > 20 ? RECT.rodgers : RECT.edwards, 1.5, 2.92, 0.55, 0.07);
    if (c > 20) signQuad(B, 'erSign', dE, RECT.n574, 1.5, 2.05, 0.2, 0.075);
    // two steps (granite) in front of the portal
    for (const [d0, d1, y] of [[0, 0.75, 0.32], [0.75, 1.15, 0.16]]) B.boxE(ST, E, hc - 1.85, hc + 1.85, 0, y, d0, d1);
    const st = [L(c - 1.85, bF - pd), L(c + 1.85, bF - pd), L(c + 1.85, bF - pd - 0.75), L(c - 1.85, bF - pd - 0.75)];
    ctx.walkable.addFlat(st, 0.32);
  }

  // ================================================================ end walls of the front block
  {
    // east end (facade 5): blank brick, one window column near the front corner; cream base near the front
    const H = []; for (let f = 0; f < 5; f++) H.push(win(D + 0.3 - 1.25, 0.7, f));
    const E = face([0, D], [0, -0.3], 0, LOW.top, H);
    B.boxE('erBase', E, E.L - 3.0, E.L, 0, 2.5, 0, 0.015, { ends: false });
    B.boxE(ST, E, E.L - 3.0, E.L, 2.5, 2.75, 0, 0.08);
    band(E, E.L - 3.0, E.L, 5.1, 5.4, 0.1, H);
    B.boxE(ST, E, E.L - 3.4, E.L, HIGH.cor[0], HIGH.cor[1], 0, 0.3);
    parapet(E, 0, E.L, ROOF, LOW.top);
    B.boxE(BR, E, E.L - 3.4, E.L, LOW.top + 0.1, HIGH.top, -0.3, 0);
    B.boxE(ST, E, E.L - 3.45, E.L, HIGH.top, HIGH.top + 0.1, -0.36, 0.06);
    // west end (facade 7): same, red-painted base panel behind the cream corner
    const Hw = []; for (let f = 0; f < 5; f++) Hw.push(win(1.25, 0.7, f));
    const Ew = face([LEN, -0.3], [LEN, D], 0, LOW.top, Hw);
    B.boxE('erBase', Ew, 0, 3.4, 0, 2.5, 0, 0.015, { ends: false });
    B.boxE(ST, Ew, 0, 3.4, 2.5, 2.75, 0, 0.08);
    band(Ew, 0, 3.4, 5.1, 5.4, 0.1, Hw);
    B.boxE(ST, Ew, 0, 3.4, HIGH.cor[0], HIGH.cor[1], 0, 0.3);
    parapet(Ew, 0, Ew.L, ROOF, LOW.top);
    B.boxE(BR, Ew, 0, 3.4, LOW.top + 0.1, HIGH.top, -0.3, 0);
    B.boxE(ST, Ew, 0, 3.45, HIGH.top, HIGH.top + 0.1, -0.36, 0.06);
    B.quad('erSign', P3(Ew, 3.6, 0, 0.03), P3(Ew, 8.5, 0, 0.03), P3(Ew, 8.5, 2.7, 0.03), P3(Ew, 3.6, 2.7, 0.03),
      [RECT.red.u0, RECT.red.v0], [RECT.red.u1, RECT.red.v0], [RECT.red.u1, RECT.red.v1], [RECT.red.u0, RECT.red.v1], [Ew.nx, 0, Ew.nz]);
  }

  // ================================================================ rear faces & wings
  const col = (u, w, f0 = 0, f1 = 4, out = []) => { for (let f = f0; f <= f1; f++) out.push(win(u, w, f)); return out; };
  const bsm = (u, w = 0.8) => ({ u0: u - w / 2, u1: u + w / 2, y0: 0.7, y1: 1.4 });
  function wingFace(p, q, cols, { stair = null, door = null } = {}) {
    const H = [];
    for (const c of cols) { if (Array.isArray(c)) { col(c[0], c[1], 0, 4, H); H.push(bsm(c[0], Math.min(0.8, c[1]))); } }
    if (stair != null) { // stair column: staggered half-landing windows + rear door at grade
      for (let f = 0; f < 4; f++) H.push({ u0: stair - 0.45, u1: stair + 0.45, y0: SILL[f] + 1.5, y1: SILL[f] + 2.8 });
    }
    if (door != null) H.push({ u0: door - 0.6, u1: door + 0.6, y0: 0, y1: 2.3, glass: '_skip' });
    const E = face(p, q, 0, WPAR, H);
    if (door != null) { B.boxE('dark', E, door - 0.55, door + 0.55, 0, 2.25, -0.16, -0.12); B.boxE(ST, E, door - 0.75, door + 0.75, 2.3, 2.5, 0, 0.12); }
    B.boxE(BR, E, -0.03, E.L + 0.03, 16.45, 16.7, 0, 0.1);   // corbel band
    parapet(E, 0, E.L, WROOF, WPAR, 0.06);
    return E;
  }
  // east wing east face (facade 4): rear blank pier, singles + pairs, fire escape at the front end
  const E4 = wingFace([EW[0], BK], [EW[0], D], [[3.9, 0.85], [5.4, 0.85], [6.85, 0.8], [7.75, 0.8], [9.25, 0.8], [10.15, 0.8], [11.7, 0.85], [13.7, 0.85], [15.8, 0.85], [17.9, 0.85], [20.0, 0.85], [22.6, 0.9]]);
  // west wing west face (facade 8): mirror
  const E8 = wingFace([WW[1], D], [WW[1], BK], [[1.8, 0.9], [4.4, 0.85], [6.5, 0.85], [8.6, 0.85], [10.7, 0.85], [12.7, 0.85], [14.25, 0.8], [15.15, 0.8], [16.65, 0.8], [17.55, 0.8], [19.0, 0.85], [20.5, 0.85]]);
  // rear ends (facades 3 and 0)
  wingFace([EW[1], BK], [EW[0], BK], [[1.5, 0.85], [3.5, 0.85], [8.8, 0.85], [10.8, 0.85]], { stair: 6.15, door: 6.15 });
  wingFace([WW[1], BK], [WW[0], BK], [[1.5, 0.85], [3.5, 0.85], [8.8, 0.85], [10.8, 0.85]], { stair: 6.15, door: 6.15 });
  // light-court faces
  const ccols = []; for (let i = 0; i < 9; i++) ccols.push([2.0 + i * 2.6, 0.8]);
  wingFace([WW[0], BK], [WW[0], D], ccols);
  wingFace([EW[1], D], [EW[1], BK], ccols);
  // front block rear faces: court back wall (with the 15.4 m stair projection) and the two jogs
  {
    const P0 = 18.2, P1 = 22.95, PB = D + 1.4;   // stair projection into the light court (BPDA 15.4 m)
    const E = face([P1, PB], [P0, PB], 0, 15.4, col(2.375, 0.8, 0, 4));
    face([P0, PB], [P0, D], 0, 15.4, []);
    face([P1, D], [P1, PB], 0, 15.4, []);
    B.flat('roof', W([[P0, D], [P1, D], [P1, PB], [P0, PB]]), 15.4);
    B.boxE(ST, E, -0.05, E.L + 0.05, 15.4, 15.5, -1.4, 0.06);
    const Hc = [];
    face([WW[0], D], [EW[1], D], 0, 15.4, Hc);
    const Eb = face([WW[0], D], [EW[1], D], 15.4, LOW.top, []);
    parapet(Eb, 0, Eb.L, ROOF, LOW.top);
    for (const [p, q] of [[[EW[0], D], [0, D]], [[LEN, D], [WW[1], D]]]) {
      const Ej = face(p, q, 0, LOW.top, col(2.55, 0.8, 0, 4));
      parapet(Ej, 0, Ej.L, ROOF, LOW.top);
    }
  }
  // fire escapes (black steel) at the front ends of both outer wing faces
  function fireEscape(E, u0, u1) {
    for (let f = 1; f < 5; f++) {
      const y = SILL[f] - 0.85;
      B.boxE('dark', E, u0, u1, y - 0.08, y, 0, 1.0);
      B.boxE('dark', E, u0, u1, y + 0.92, y + 0.97, 0.95, 1.0, { ends: true });
      for (const u of [u0, u1]) B.boxE('dark', E, u - 0.03, u + 0.03, y, y + 0.95, 0, 1.0, { top: false, bottom: false });
      for (let u = u0 + 0.6; u < u1 - 0.3; u += 0.6) B.boxE('dark', E, u - 0.02, u + 0.02, y, y + 0.95, 0.96, 1.0, { top: false, bottom: false });
      if (f < 4) { // stair to the next landing
        const yn = SILL[f + 1] - 0.85, a = u0 + 0.3, b = u1 - 0.4;
        const n = [E.nx, 0, E.nz];
        const p0 = P3(E, a, y, 0.15), p1 = P3(E, b, yn, 0.15), p2 = P3(E, b, yn, 0.75), p3 = P3(E, a, y, 0.75);
        B.quad('dark', p0, p1, p2, p3, [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
        B.quad('dark', p3, p2, p1, p0, [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
        void n;
      }
    }
    const yl = SILL[1] - 0.85; // drop ladder
    for (const u of [u1 - 0.55, u1 - 0.15]) B.boxE('dark', E, u - 0.02, u + 0.02, 2.4, yl, 0.82, 0.86);
  }
  fireEscape(E4, 21.2, E4.L - 0.2);
  fireEscape(E8, 0.2, 3.2);

  // ================================================================ roofs, party wall, stair bulkheads
  B.flat('roof', W([[0, 0], [LEN, 0], [LEN, D], [0, D]]), ROOF);
  B.flat('roof', W([[EW[0], D], [EW[1], D], [EW[1], BK], [EW[0], BK]]), WROOF);
  B.flat('roof', W([[WW[0], D], [WW[1], D], [WW[1], BK], [WW[0], BK]]), WROOF);
  B.prism(BR, W([[19.9, 0.3], [20.6, 0.3], [20.6, D - 0.3], [19.9, D - 0.3]]), ROOF, 18.4, { top: true, topMat: ST }); // party wall
  for (const [u0, u1, b0, b1, y, yp] of [[7.7, 10.1, 6.3, 8.6, 20.0, 21.0], [10.8, 14.4, 6.2, 8.6, 19.0, 19.9], [26.6, 30.0, 5.9, 8.4, 18.4, 19.3], [30.6, 33.6, 6.0, 8.4, 18.4, 19.2]]) {
    B.prism(BR, W([[u0, b0], [u1, b0], [u1, b1], [u0, b1]]), ROOF, y, { top: false });
    B.band(ST, W([[u0, b0], [u1, b0], [u1, b1], [u0, b1]]), y - 0.12, y, 0.05);
    const c = L((u0 + u1) / 2, (b0 + b1) / 2), q = W([[u0, b0], [u1, b0], [u1, b1], [u0, b1]]);
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; B.tri('metal', [a[0], y, a[1]], [b[0], y, b[1]], [c[0], yp, c[1]], [0, 0], [1, 0], [0.5, 1], [0, 1, 0]); }
  }
  // small rooftop vents / hatches on the wings
  for (const [u, b] of [[11.2, 20], [11.2, 28], [30.1, 20], [30.1, 28]]) { const [x, z] = L(u, b); B.box('metal', x, z, 1.0, 1.0, WROOF, WROOF + 0.7, -Math.atan2(T[1], T[0])); }

  // ================================================================ own-lot landscaping
  // front shrub bed along the middle section (between the pavilions) and east-end lawn with hedge + flagpole
  {
    const yaw = -Math.atan2(T[1], T[0]);
    for (let u = 15.0; u < 26.2; u += 1.4) { const [x, z] = L(u + 0.6, -0.75); B.box('hedge', x, z, 1.3 + R() * 0.2, 1.0, 0.15, 0.95 + R() * 0.25, yaw); }
    B.flat('lawn', W([[-3.3, 0.6], [-0.15, 0.6], [-0.15, D - 0.2], [-3.3, D - 0.2]]), 0.17);
    B.boxE(ST, EF([-3.3, D - 0.2], [-3.3, 0.6]), -0.1, D - 0.7, 0.0, 0.3, 0, 0.15);
    { const E = EF([-3.25, D - 0.4], [-3.25, 1.0]); B.boxE('hedge', E, 0, E.L, 0.17, 1.35, -1.1, 0, { back: true }); }
    const [fx, fz] = L(-1.7, 1.4);
    B.cyl('white', fx, fz, 0.17, 9.5, 0.07, 0.04, 8);
    B.cyl('metal', fx, fz, 9.5, 9.62, 0.08, 0.08, 8);
    const fE = edgeFrame([fx, fz], [fx + T[0], fz + T[1]]);
    B.quad('erSign', P3(fE, 0.05, 8.1, 0), P3(fE, 1.95, 8.1, 0), P3(fE, 1.95, 9.3, 0), P3(fE, 0.05, 9.3, 0),
      [RECT.flag.u0, RECT.flag.v0], [RECT.flag.u1, RECT.flag.v0], [RECT.flag.u1, RECT.flag.v1], [RECT.flag.u0, RECT.flag.v1], [fE.nx, 0, fE.nz]);
    ctx.colliders.addCircle(fx, fz, 0.15, 0, 9.5);
    ctx.colliders.addPolygon(W([[-3.3, 1.0], [-2.1, 1.0], [-2.1, D - 0.4], [-3.3, D - 0.4]]), 0, 1.35);
  }

  B.groups.delete('fenway|_skip');
  K.flush(B, 'edwards-rodgers', { maxDraws: 12, maxTris: 60000 });

  // ================================================================ colliders, label
  K.collide(W([[0, -0.3], [LEN, -0.3], [LEN, D], [0, D]]), 0, HIGH.top);
  K.collide(W([[EW[0], D], [EW[1], D], [EW[1], BK], [EW[0], BK]]), 0, WPAR);
  K.collide(W([[WW[0], D], [WW[1], D], [WW[1], BK], [WW[0], BK]]), 0, WPAR);
  K.collide(W([[18.2, D], [22.95, D], [22.95, D + 1.4], [18.2, D + 1.4]]), 0, 15.4);
  const ent = L(PAV[1], -0.6), tp = L(PAV[1] - 2, -17);
  const c = L(20.5, 14);
  K.label({ name: meta.name, zh: meta.zh, poly: W([[0, 0], [LEN, 0], [LEN, D], [WW[1], D], [WW[1], BK], [WW[0], BK], [WW[0], D], [EW[1], D], [EW[1], BK], [EW[0], BK], [EW[0], D], [0, D]]),
    x: c[0], z: c[1], teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ent[0], ent[1]) } });
}
