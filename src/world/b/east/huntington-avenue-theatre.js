// Huntington Avenue Theatre (Boston University Theatre), 264 Huntington Ave — J. William Beal / 1925; home of the
// Huntington Theatre Company, renovated and reopened 2022 (QMG / The Lyra tower built on the former side lot).
// Georgian-revival front on Huntington Ave (faces NW): limestone ground storey on a 1.25 m plinth with two bowed
// glazed porches (4 Ionic columns, French doors, white iron balconies on top), central terrace with stone / iron
// balustrades, poster aedicules, wall lanterns and a thin dark canopy; upper storey of red-brown brick panels between
// fluted limestone Corinthian pilasters, oculi in square cartouches and arched-pediment French windows in the side
// bays, a 12.8 x 5.5 m orange "THE HUNTINGTON" banner with bronze letters "THE HUNTINGTON THEATRE" above, modillion
// cornice and balustrade (top 17.4 m). Behind: auditorium roof (BPDA, 15.5–18 m), brick fly tower 25 m with smoke
// hatches, vertical blade sign at the SW corner and a sidewalk pylon. w181035325 = low brick service wing behind
// 270-280 Huntington (BPDA 12.5–13 m, rooftop units).
// Research: research/buildings/huntington-avenue-theatre/ (spec.json, spec.md, compare-*.png).
import { eastKit, edgeFrame, P3, yawTo, getBpdaRaw, holedWall, column, balustrade, hcyl, cellUV } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'Huntington Avenue Theatre', zh: '亨廷顿大道剧院', region: 'east',
  sources: [
    'mapillary:1816623242955314', 'mapillary:29054900724179209', 'mapillary:1146094708142155', 'mapillary:1951180749582693',
    'mapillary:2470145013517941', 'mapillary:1903682523946736', 'mapillary:1594902742407939', 'mapillary:1816382303826915',
    'mapillary:2381243906009805', 'mapillary:1124655070283043', 'mapillary:1069034073502530', 'mapillary:6150179158340810',
    'bpda:BOS-9RAC9-G86RH-OPXNE', 'bpda:BOS-V8FPV-7UK12-DFA55', 'esri:aerial (reference only)',
  ],
};
export const replaces = ['w181035324', 'w181035325'];

// ---- measured layout (metres; facade u from the NE corner, see spec.md) ----
const Y = {
  plinth: 1.25, porchTop: 4.8, porchEnt: 5.45, porchCor: 5.7, canopy: 5.95,
  gCorn0: 6.55, gCorn1: 6.95, pilCap: 14.0, archi: 14.6, frieze: 15.05, corn0: 15.6, corn1: 16.45, balTop: 17.4,
  winSill: 6.05, winHead: 8.6, ocu: 12.3, cwin0: 3.25, cwin1: 4.65, roofFront: 15.9,
};
const PIL_W = 0.85, PIL_D = 0.28;
const MULTI = [0, 3, 6, 9, 12, 15];

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const BRICK = K.mat('brick', '#8a5e50');     // red-brown brick (shaded refs #5e4e4a–#634b44, lifted to sunlit; kit detail darkens)
  const LIME = K.mat('limestone', '#d3c9b5');  // limestone (shaded #807d71–#857e74 -> sunlit)
  const ROOFW = K.mat('plain', '#cfd0cb');     // white membrane roofs (Esri aerial)
  const GLASS = 'glassW';
  const WHITE = K.paint('#ebe8e0'), BRONZE = K.paint('#2f2a25'), DARK = K.paint('#262626'), HVAC = K.paint('#9a9c9c');
  const HATCH = K.paint('#7d5c47'), POSTER = K.paint('#d8c45c'), SOFFIT = K.paint('#fff0c8'), BLACK = K.paint('#141414');

  const osm = K.osm('w181035324');
  const poly = osm ? osm.p : [[282.4, -223.5], [307.3, -201.5], [324.1, -220.9], [300.0, -243.2]];
  // corners: A = W (front, SW end), Bc = S (rear, SW), C = E (rear, NE), D = N (front, NE end)
  const [A, Bc, C, D] = poly;
  const F = { hunt: edgeFrame(D, A), sw: edgeFrame(A, Bc), rear: edgeFrame(Bc, C), ne: edgeFrame(C, D) };
  const E = F.hunt, L = E.L, UC = L / 2;
  let cellN = 0;
  const cell = () => MULTI[(cellN++ * 5) % MULTI.length];

  // ------------------------------------------------------------------ helpers
  const ring = (m, Fr, u, y, r0, r1, d0, d1, { seg = 16, sy = 1, a0 = 0, a1 = Math.PI * 2 } = {}) => {
    const n = [Fr.nx, 0, Fr.nz];
    for (let i = 0; i < seg; i++) {
      const t0 = a0 + (a1 - a0) * i / seg, t1 = a0 + (a1 - a0) * (i + 1) / seg;
      const p = (a, r, d) => P3(Fr, u + Math.cos(a) * r, y + Math.sin(a) * r * sy, d);
      B.quad(m, p(t0, r0, d1), p(t0, r1, d1), p(t1, r1, d1), p(t1, r0, d1), [0, 0], [1, 0], [1, 1], [0, 1], n);
      const am = (t0 + t1) / 2, on = [Fr.tx * Math.cos(am), Math.sin(am), Fr.tz * Math.cos(am)];
      B.quad(m, p(t0, r1, d0), p(t1, r1, d0), p(t1, r1, d1), p(t0, r1, d1), [0, 0], [1, 0], [1, 1], [0, 1], on);
    }
  };
  const disc = (m, Fr, u, y, r, d, c, seg = 14) => {
    const n = [Fr.nx, 0, Fr.nz], uv = (s, t) => cellUV(c, 0.5 + s * 0.5, 0.5 + t * 0.5);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      B.tri(m, P3(Fr, u, y, d), P3(Fr, u + Math.cos(a0) * r, y + Math.sin(a0) * r, d), P3(Fr, u + Math.cos(a1) * r, y + Math.sin(a1) * r, d),
        uv(0, 0), uv(Math.cos(a0), Math.sin(a0)), uv(Math.cos(a1), Math.sin(a1)), n);
    }
  };
  /** vertical lettering (reads top -> bottom) on frame Fr, centred at u, bottom y0, height H, offset d */
  const vText = (mat, Fr, rect, u, y0, H, d) => {
    const W = H / rect.aspect, ul = u - W / 2, ur = u + W / 2, y1 = y0 + H;
    B.quad(mat, P3(Fr, ul, y0, d), P3(Fr, ur, y0, d), P3(Fr, ur, y1, d), P3(Fr, ul, y1, d),
      [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1], [rect.u0, rect.v0], [Fr.nx, 0, Fr.nz]);
  };
  /** white iron railing along a polyline of (u,d) points in frame Fr, from y0 to y0+h */
  const railing = (Fr, pts, y0, h = 0.95, sp = 0.13, sw = WHITE) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const p = P3(Fr, pts[i][0], 0, pts[i][1]), q = P3(Fr, pts[i + 1][0], 0, pts[i + 1][1]);
      const S = edgeFrame([p[0], p[2]], [q[0], q[2]]);
      if (S.L < 0.01) continue;
      K.pbox(B, sw, S, 0, S.L, y0 + h - 0.06, y0 + h, -0.03, 0.03, { bottom: false });
      K.pbox(B, sw, S, 0, S.L, y0 + 0.06, y0 + 0.11, -0.02, 0.02, { top: false, bottom: false });
      const n = Math.max(1, Math.round(S.L / sp));
      for (let k = 0; k < n; k++) { const uu = (k + 0.5) * S.L / n; K.pbox(B, sw, S, uu - 0.011, uu + 0.011, y0, y0 + h - 0.06, -0.011, 0.011, { top: false, bottom: false }); }
    }
    for (const pt of [pts[0], pts[pts.length - 1]]) K.pbox(B, sw, Fr, pt[0] - 0.04, pt[0] + 0.04, y0, y0 + h + 0.03, pt[1] - 0.04, pt[1] + 0.04, { bottom: false });
  };

  // ------------------------------------------------------------------ Huntington Ave facade
  const pilU = [0.4, 5.91, L - 5.91, L - 0.4];          // pilaster centres (corner pilasters 0.8 wide)
  const sideU = [(0.8 + 5.91 - PIL_W / 2) / 2, L - (0.8 + 5.91 - PIL_W / 2) / 2]; // side-bay centres (3.15 / L-3.15)
  const holesG = [], holesU = [];
  for (const uc of sideU) { const h = { u0: uc - 0.7, u1: uc + 0.7, y0: Y.winSill, y1: Y.winHead, glass: GLASS, cell: cell() }; holesG.push(h); holesU.push(h); }
  for (const uc of [UC - 5.1, UC + 5.1]) holesG.push({ u0: uc - 0.8, u1: uc + 0.8, y0: Y.cwin0, y1: Y.cwin1, glass: GLASS, cell: cell() });
  holedWall(B, LIME, E, 0, 0, Y.gCorn1, holesG, { reveal: 0.22, revealMat: LIME, u0: 0, u1: L });
  holedWall(B, BRICK, E, 0, Y.gCorn1, Y.archi, holesU, { reveal: 0.22, revealMat: LIME, u0: 0, u1: L });

  // plinth band + ground-storey cornice (with dentils), interrupted by the side-bay French windows
  B.boxE(LIME, E, -0.05, L + 0.05, 0, Y.plinth, 0, 0.14, { bottom: false });
  B.boxE(LIME, E, -0.05, L + 0.05, Y.plinth, Y.plinth + 0.12, 0, 0.2, { bottom: false });
  const corniceRuns = [[-0.05, sideU[0] - 1.0], [sideU[0] + 1.0, sideU[1] - 1.0], [sideU[1] + 1.0, L + 0.05]];
  for (const [a, b] of corniceRuns) {
    B.boxE(LIME, E, a, b, Y.gCorn0 - 0.4, Y.gCorn0, 0, 0.12, { bottom: false });            // frieze band
    B.boxE(LIME, E, a, b, Y.gCorn0, Y.gCorn0 + 0.12, 0, 0.22);
    for (let u = a + 0.15; u < b - 0.1; u += 0.28) B.boxE(LIME, E, u - 0.07, u + 0.07, Y.gCorn0 + 0.12, Y.gCorn0 + 0.24, 0.12, 0.3, { bottom: true, top: false }); // dentils
    B.boxE(LIME, E, a, b, Y.gCorn0 + 0.24, Y.gCorn1, 0, 0.38);
  }
  // pilasters (fluted Corinthian, standing on the ground-storey cornice)
  for (const u of pilU) {
    const w = u === pilU[0] || u === pilU[3] ? 0.8 : PIL_W;
    B.boxE(LIME, E, u - w / 2 - 0.06, u + w / 2 + 0.06, Y.gCorn1, Y.gCorn1 + 0.45, 0, PIL_D + 0.06, { bottom: false });
    B.boxE(LIME, E, u - w / 2, u + w / 2, Y.gCorn1 + 0.45, Y.pilCap, 0, PIL_D, { bottom: false, top: false });
    for (let k = 1; k < 5; k++) { const uu = u - w / 2 + (w * k) / 5; K.pbox(B, K.paint('#bdb5a5'), E, uu - 0.025, uu + 0.025, Y.gCorn1 + 0.6, Y.pilCap - 0.15, PIL_D, PIL_D + 0.005, { top: false, bottom: false, ends: false }); } // flute shadows
    B.boxE(LIME, E, u - w / 2 - 0.02, u + w / 2 + 0.02, Y.pilCap, Y.pilCap + 0.38, 0, PIL_D + 0.08);       // capital bell (acanthus)
    for (const s of [-1, 1]) hcyl(B, LIME, P3(E, u + s * (w / 2 - 0.02), Y.pilCap + 0.42, PIL_D + 0.02), [E.nx, 0, E.nz], 0.12, 0.2, 6);
    B.boxE(LIME, E, u - w / 2 - 0.12, u + w / 2 + 0.12, Y.pilCap + 0.42, Y.archi, 0, PIL_D + 0.14);         // abacus
  }
  // entablature: architrave, frieze (louvred vents), modillion cornice; returns 1 m along both side walls
  const ent = (Fr, u0, u1) => {
    B.boxE(LIME, Fr, u0, u1, Y.archi, Y.archi + 0.2, 0, 0.24);
    B.boxE(LIME, Fr, u0, u1, Y.archi + 0.2, Y.frieze, 0, 0.3);
    B.boxE(LIME, Fr, u0, u1, Y.frieze, Y.corn0, 0, 0.22, { bottom: false });
    B.boxE(LIME, Fr, u0, u1, Y.corn0, Y.corn0 + 0.22, 0, 0.45);
    for (let u = u0 + 0.25; u < u1 - 0.1; u += 0.6) B.boxE(LIME, Fr, u - 0.09, u + 0.09, Y.corn0 + 0.22, Y.corn0 + 0.48, 0.45, 0.88, { top: false });
    B.boxE(LIME, Fr, u0, u1, Y.corn0 + 0.48, Y.corn1 - 0.1, 0, 0.98);
    B.boxE(LIME, Fr, u0, u1, Y.corn1 - 0.1, Y.corn1, 0, 1.04);
  };
  ent(E, -1.04, L + 1.04);
  ent(F.sw, 0, 1.0); ent(F.ne, F.ne.L - 1.0, F.ne.L);
  for (const u of [UC - 4.2, UC + 4.2]) K.pbox(B, DARK, E, u - 0.6, u + 0.6, Y.frieze + 0.1, Y.corn0 - 0.08, 0.22, 0.23, { ends: false }); // frieze vents
  // balustrade on the cornice (piers over the pilasters), returning along the sides
  const bd = 0.45;
  balustrade(B, LIME, E, -0.4, pilU[1], Y.corn1, bd, { h: Y.balTop - Y.corn1, sp: 0.3, pier: 6 });
  balustrade(B, LIME, E, pilU[1], pilU[2], Y.corn1, bd, { h: Y.balTop - Y.corn1, sp: 0.3, pier: 7.3 });
  balustrade(B, LIME, E, pilU[2], L + 0.4, Y.corn1, bd, { h: Y.balTop - Y.corn1, sp: 0.3, pier: 6 });
  balustrade(B, LIME, F.sw, 0.4, 1.6, Y.corn1, -0.1, { h: Y.balTop - Y.corn1, sp: 0.3, pier: 2 });
  balustrade(B, LIME, F.ne, F.ne.L - 1.6, F.ne.L - 0.4, Y.corn1, -0.1, { h: Y.balTop - Y.corn1, sp: 0.3, pier: 2 });

  // side bays: arched-pediment French windows (to the porch balconies) + oculi in square cartouches
  for (const uc of sideU) {
    B.boxE(LIME, E, uc - 0.95, uc - 0.7, Y.winSill, Y.winHead, 0, 0.14, { bottom: false });
    B.boxE(LIME, E, uc + 0.7, uc + 0.95, Y.winSill, Y.winHead, 0, 0.14, { bottom: false });
    B.boxE(LIME, E, uc - 1.05, uc + 1.05, Y.winHead, Y.winHead + 0.42, 0, 0.22);
    for (const s of [-1, 1]) B.boxE(LIME, E, uc + s * 1.0 - 0.13, uc + s * 1.0 + 0.13, Y.winHead - 0.6, Y.winHead + 0.42, 0, 0.3); // consoles
    B.boxE(LIME, E, uc - 1.2, uc + 1.2, Y.winHead + 0.42, Y.winHead + 0.55, 0, 0.34);
    const yp = Y.winHead + 0.55;
    ring(LIME, E, uc, yp, 0.0, 0.9, 0, 0.06, { seg: 10, sy: 0.85, a1: Math.PI });                     // tympanum
    ring(LIME, E, uc, yp, 0.9, 1.18, 0, 0.3, { seg: 10, sy: 0.85, a1: Math.PI });                     // segmental pediment
    B.boxE(LIME, E, uc - 0.22, uc + 0.22, yp + 0.55, yp + 1.15, 0.05, 0.36);                           // cartouche / keystone
    B.boxE(LIME, E, uc - 0.55, uc + 0.55, yp + 0.12, yp + 0.4, 0.04, 0.12);                            // shell panel
    // oculus
    const yo = Y.ocu;
    B.boxE(LIME, E, uc - 0.9, uc + 0.9, yo - 0.9, yo + 0.9, 0, 0.08);
    ring(LIME, E, uc, yo, 0.44, 0.76, 0.08, 0.24, { seg: 16 });
    ring(LIME, E, uc, yo, 0.38, 0.46, 0.08, 0.14, { seg: 12 });
    disc(GLASS, E, uc, yo, 0.45, 0.1, 4, 12);
    for (const [su, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.boxE(LIME, E, uc + su * 0.68 - 0.14, uc + su * 0.68 + 0.14, yo + sy * 0.68 - 0.14, yo + sy * 0.68 + 0.14, 0.08, 0.2);
    B.boxE(LIME, E, uc - 0.3, uc + 0.3, yo + 0.85, yo + 1.2, 0.04, 0.2); // crest
    B.boxE(LIME, E, uc - 0.2, uc + 0.2, yo - 1.25, yo - 0.85, 0.04, 0.16); // drop
  }

  // bowed glazed porches on the plinth (2026 renovation): 4 Ionic columns, French doors, balcony railing on top
  const porch = (uc) => {
    const hw = 2.3, dp = 1.35, N = 12;
    const arc = (k, ex = 0, ed = 0) => { const t = Math.PI * k / N; return [uc - (hw + ex) * Math.cos(t), (dp + ed) * Math.sin(t)]; };
    const W = (p, y = 0) => P3(E, p[0], y, p[1]);
    // plinth (stone base) with white railing
    const base = []; for (let k = 0; k <= N; k++) base.push(arc(k, 0.5, 0.6));
    const basePoly = base.map((p) => { const q = W(p); return [q[0], q[2]]; });
    B.prism(LIME, basePoly, 0, Y.plinth, { top: true });
    railing(E, base.map((p, k) => { const t = Math.PI * k / N; return [p[0] + 0.12 * Math.cos(t), p[1] - 0.12 * Math.sin(t)]; }).slice(1, N), Y.plinth, 1.0);
    // glazed bow: French doors with transoms between white frames
    const g0 = Y.plinth + 0.05, g1 = Y.porchTop - 0.08, tr = 3.75;
    for (let k = 0; k < N; k++) {
      const p = W(arc(k), 0), q = W(arc(k + 1), 0);
      const S = edgeFrame([p[0], p[2]], [q[0], q[2]]);
      B.quad(GLASS, P3(S, 0, g0, -0.02), P3(S, S.L, g0, -0.02), P3(S, S.L, g1, -0.02), P3(S, 0, g1, -0.02), cellUV(MULTI[k % 6], 0, 0), cellUV(MULTI[k % 6], 1, 0), cellUV(MULTI[k % 6], 1, 1), cellUV(MULTI[k % 6], 0, 1), [S.nx, 0, S.nz]);
      K.pbox(B, WHITE, S, 0, S.L, tr - 0.05, tr + 0.05, -0.02, 0.03, { ends: false });
      K.pbox(B, WHITE, S, 0, S.L, g0, g0 + 0.35, -0.02, 0.02, { ends: false });
      K.pbox(B, WHITE, S, -0.04, 0.04, g0, g1, -0.03, 0.03, { top: false, bottom: false });
    }
    // columns
    for (const k of [1.7, 4.6, 7.4, 10.3]) {
      const p = W(arc(k, 0, 0.12));
      column(B, LIME, p[0], p[2], Y.plinth, Y.porchTop - Y.plinth, 0.15, { order: 'ionic', face: [E.nx, E.nz], seg: 10 });
    }
    // entablature + cornice + flat roof + balcony railing
    for (let k = 0; k < N; k++) {
      const p = W(arc(k), 0), q = W(arc(k + 1), 0);
      const S = edgeFrame([p[0], p[2]], [q[0], q[2]]);
      B.boxE(LIME, S, -0.02, S.L + 0.02, Y.porchTop, Y.porchEnt, -0.1, 0.3, { ends: false });
      B.boxE(LIME, S, -0.04, S.L + 0.04, Y.porchEnt, Y.porchCor, -0.1, 0.45, { ends: false });
    }
    const top = []; for (let k = 0; k <= N; k++) top.push(arc(k, 0.2, 0.42));
    B.flat(LIME, top.map((p) => { const q = W(p); return [q[0], q[2]]; }).reverse(), Y.porchCor + 0.001);
    railing(E, top.map((p, k) => { const t = Math.PI * k / N; return [p[0] + 0.08 * Math.cos(t), p[1] - 0.08 * Math.sin(t)]; }), Y.porchCor, 0.95);
    return basePoly;
  };
  const porchPolys = sideU.map(porch);

  // central terrace (raised plinth) with stone balustrade + white iron railing, poster aedicules, lanterns, canopy
  const tA = sideU[0] + 2.8, tB = sideU[1] - 2.8, tD = 1.7;
  B.boxE(LIME, E, tA, tB, 0, Y.plinth, 0, tD, { bottom: false });
  B.boxE(LIME, E, tA, tB, Y.plinth - 0.1, Y.plinth, tD - 0.02, tD + 0.06, { bottom: false, ends: false });
  const posterU = [UC - 4.1, UC + 4.1];
  balustrade(B, LIME, E, tA, posterU[0] - 0.7, Y.plinth, tD - 0.2, { h: 0.95, sp: 0.3, pier: 4 });
  balustrade(B, LIME, E, posterU[1] + 0.7, tB, Y.plinth, tD - 0.2, { h: 0.95, sp: 0.3, pier: 4 });
  railing(E, [[posterU[0] + 0.7, tD - 0.15], [posterU[1] - 0.7, tD - 0.15]], Y.plinth, 1.0);
  for (const u of posterU) {
    B.boxE(LIME, E, u - 0.7, u + 0.7, Y.plinth, Y.plinth + 0.35, tD - 0.75, tD - 0.05);                 // pedestal
    B.boxE(LIME, E, u - 0.62, u + 0.62, Y.plinth + 0.35, Y.plinth + 2.25, tD - 0.6, tD - 0.25);         // aedicule frame
    K.pbox(B, POSTER, E, u - 0.45, u + 0.45, Y.plinth + 0.55, Y.plinth + 2.05, tD - 0.25, tD - 0.23, {}, 'paintGlow');
    B.boxE(LIME, E, u - 0.75, u + 0.75, Y.plinth + 2.25, Y.plinth + 2.4, tD - 0.65, tD - 0.18);
    const yb = Y.plinth + 2.4, n = [E.nx, 0, E.nz];
    B.tri(LIME, P3(E, u - 0.75, yb, tD - 0.18), P3(E, u + 0.75, yb, tD - 0.18), P3(E, u, yb + 0.42, tD - 0.18), [0, 0], [1, 0], [0.5, 0.4], n);
    B.quad(LIME, P3(E, u - 0.75, yb, tD - 0.18), P3(E, u, yb + 0.42, tD - 0.18), P3(E, u, yb + 0.42, tD - 0.65), P3(E, u - 0.75, yb, tD - 0.65), [0, 0], [1, 0], [1, 1], [0, 1], [-E.tx * 0.5, 0.85, -E.tz * 0.5]);
    B.quad(LIME, P3(E, u, yb + 0.42, tD - 0.18), P3(E, u + 0.75, yb, tD - 0.18), P3(E, u + 0.75, yb, tD - 0.65), P3(E, u, yb + 0.42, tD - 0.65), [0, 0], [1, 0], [1, 1], [0, 1], [E.tx * 0.5, 0.85, E.tz * 0.5]);
  }
  // window frames (dark bronze two-leaf casements) + centre plaque
  for (const uc of [UC - 5.1, UC + 5.1]) {
    K.pbox(B, BRONZE, E, uc - 0.04, uc + 0.04, Y.cwin0, Y.cwin1, -0.2, -0.16, { top: false, bottom: false });
    B.boxE(LIME, E, uc - 0.95, uc + 0.95, Y.cwin0 - 0.12, Y.cwin0, 0, 0.12);
    B.boxE(LIME, E, uc - 0.95, uc + 0.95, Y.cwin1, Y.cwin1 + 0.2, 0, 0.1);
  }
  K.pbox(B, DARK, E, UC - 0.55, UC + 0.55, 3.35, 3.75, 0, 0.04);
  // wall lanterns on stems
  for (const u of [UC - 4.35, UC - 1.45, UC + 1.45, UC + 4.35]) {
    K.pbox(B, BRONZE, E, u - 0.03, u + 0.03, 3.7, 4.7, 0.18, 0.24, { bottom: false });
    K.pbox(B, BRONZE, E, u - 0.04, u + 0.04, 3.95, 4.03, 0, 0.24);
    const [x, , z] = P3(E, u, 0, 0.21);
    B.cyl('lampGlow', x, z, 4.72, 5.12, 0.1, 0.13, 6, false);
    const nc = B.acc('paint').u.length; B.cyl('paint', x, z, 5.12, 5.3, 0.15, 0.02, 6, false); K.repaint(B, BRONZE, nc);
    K.pbox(B, BRONZE, E, u - 0.08, u + 0.08, 4.66, 4.72, 0.13, 0.29);
  }
  // thin dark marquee canopy with a lit soffit and tie rods (between the porches)
  {
    const a = sideU[0] + 2.75, b = sideU[1] - 2.75, dC = 1.25;
    K.pbox(B, DARK, E, a, b, Y.canopy, Y.canopy + 0.2, 0, dC);
    K.pq(B, SOFFIT, P3(E, a + 0.1, Y.canopy - 0.005, 0.15), P3(E, b - 0.1, Y.canopy - 0.005, 0.15), P3(E, b - 0.1, Y.canopy - 0.005, dC - 0.1), P3(E, a + 0.1, Y.canopy - 0.005, dC - 0.1), [0, -1, 0], 'paintGlow');
    for (let u = a + 0.6; u < b; u += (b - a - 1.2) / 4) {
      const p0 = P3(E, u, Y.canopy + 0.2, dC - 0.1), p1 = P3(E, u, Y.gCorn1 + 0.55, 0.05);
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], len = Math.hypot(dx, dy, dz);
      const X = [dx / len, dy / len, dz / len], Zt = [E.tx, 0, E.tz];
      const Yv = [X[1] * Zt[2] - X[2] * Zt[1], X[2] * Zt[0] - X[0] * Zt[2], X[0] * Zt[1] - X[1] * Zt[0]];
      const n0 = B.acc('paint').u.length;
      B.boxAxes('paint', [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], X, Yv, Zt, len / 2, 0.02, 0.02);
      K.repaint(B, DARK, n0);
    }
  }
  // banner (orange vinyl in a dark frame) + bronze letters + light bar above
  {
    const bw = 12.8, bh = 5.5, by = 7.75;
    K.pbox(B, BLACK, E, UC - bw / 2 - 0.1, UC + bw / 2 + 0.1, by - 0.1, by + bh + 0.1, 0, 0.08);
    const banner = K.sign('', { h: 276, w: 640, draw: drawBanner });
    K.signAt(B, banner, E, UC, by, bh, 0.085, true);
    const let_ = K.sign('THE HUNTINGTON THEATRE', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#2c2924', h: 80, pad: 8, letterSpacing: 3 });
    const lh = Math.min(0.62, 11.5 / let_.aspect);
    K.signAt(B, let_, E, UC, 13.62, lh, 0.05, false);
    K.pbox(B, DARK, E, UC - 5.0, UC + 5.0, Y.archi - 0.12, Y.archi + 0.02, 0.5, 0.62);       // flood-light bar
    for (let u = UC - 4.6; u <= UC + 4.7; u += 2.3) K.pbox(B, DARK, E, u - 0.03, u + 0.03, Y.archi - 0.08, Y.archi - 0.02, 0, 0.55);
  }
  // vertical blade sign at the SW corner and a sidewalk pylon in front of the SW porch
  {
    const u = L - 0.12, y0 = 9.6, y1 = 15.4, w = 1.05;
    const S = { ax: E.ax + E.tx * u, az: E.az + E.tz * u, tx: E.nx, tz: E.nz, nx: -E.tx, nz: -E.tz, L: 0 };
    const S2 = { ax: S.ax, az: S.az, tx: -S.tx, tz: -S.tz, nx: -S.nx, nz: -S.nz, L: 0 };
    K.pbox(B, BLACK, S, 0.25, 0.25 + w, y0, y1, -0.09, 0.09, {}, 'paintGlow');
    for (const yy of [y0 + 0.6, y1 - 0.6]) K.pbox(B, DARK, S, 0, 0.3, yy - 0.06, yy + 0.06, -0.05, 0.05);
    const t = K.sign('THE HUNTINGTON THEATRE', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f1eee6', bg: '#141414', h: 96, pad: 18, letterSpacing: 4 });
    const H = Math.min(y1 - y0 - 0.4, (w * 0.75) * t.aspect);
    vText('signGlow', S, t, 0.25 + w / 2, (y0 + y1) / 2 - H / 2, H, 0.095);
    vText('signGlow', S2, t, -(0.25 + w / 2), (y0 + y1) / 2 - H / 2, H, 0.095);
    // pylon (black post, white panel, vertical lettering on both faces)
    const pu = sideU[1] + 2.0, pd = 2.55, ph = 3.4;
    const [px, , pz] = P3(E, pu, 0, pd);
    const Pf = { ax: px, az: pz, tx: E.nx, tz: E.nz, nx: -E.tx, nz: -E.tz, L: 0 };
    const Pb = { ax: px, az: pz, tx: -E.nx, tz: -E.nz, nx: E.tx, nz: E.tz, L: 0 };
    K.pbox(B, BLACK, Pf, -0.24, 0.24, 0.15, 0.15 + ph, -0.11, 0.11);
    K.pbox(B, WHITE, Pf, -0.15, 0.15, 0.55, 0.15 + ph - 0.25, -0.115, 0.115, {}, 'paintGlow');
    const tp = K.sign('THE HUNTINGTON THEATRE', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#141414', bg: '#ebe8e0', h: 96, pad: 18 });
    const Hp = Math.min(ph - 0.9, 0.27 * tp.aspect);
    vText('signGlow', Pf, tp, 0, 0.55 + (ph - 0.65 - Hp) / 2, Hp, 0.118);
    vText('signGlow', Pb, tp, 0, 0.55 + (ph - 0.65 - Hp) / 2, Hp, 0.118);
    ctx.colliders.addBox(px, pz, 0.5, 0.25, Math.atan2(E.tx, E.tz), 0, 3.6);
  }

  // ------------------------------------------------------------------ side / rear walls, fly tower, roofs (BPDA)
  let raw = null;
  try { raw = await getBpdaRaw('w181035324'); } catch (e) { console.warn('[east:huntington-avenue-theatre] bpda failed', e); }
  const tris = []; // BPDA upward roof triangles whose centroid lies inside the theatre footprint
  if (raw && raw.indices.length) {
    const P = raw.positions, I = raw.indices;
    for (let t = 0; t < I.length; t += 3) {
      const v = [0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 1], P[I[t + k] * 3 + 2]]);
      const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
      if (!pointInPoly(cx, cz, poly)) continue;
      tris.push(v);
    }
  }
  const depth = (x, z) => -((x - E.ax) * E.nx + (z - E.az) * E.nz); // metres behind the Huntington facade
  const topAt = (x, z) => {
    let best = -1;
    for (const v of tris) {
      const [a, b, c] = v;
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
      const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      const l3 = 1 - l1 - l2;
      if (l1 >= -1e-4 && l2 >= -1e-4 && l3 >= -1e-4) best = Math.max(best, l1 * a[1] + l2 * b[1] + l3 * c[1]);
    }
    return best;
  };
  const wallTop = (x, z) => {
    if (depth(x, z) < 3.0) return Y.balTop - 0.05;
    const t = topAt(x, z);
    return (t > 0 ? t : 16) + 0.55;   // parapet above the roof
  };
  for (const Fr of [F.sw, F.rear, F.ne]) {
    const n = Math.max(1, Math.ceil(Fr.L / 1.0)), du = Fr.L / n;
    const tops = [];
    for (let i = 0; i < n; i++) {
      const um = (i + 0.5) * du, [x, , z] = P3(Fr, um, 0, -0.7);
      tops.push(Math.round(wallTop(x, z) * 4) / 4);
    }
    // merge equal-height runs
    let i0 = 0;
    for (let i = 1; i <= n; i++) {
      if (i < n && Math.abs(tops[i] - tops[i0]) < 0.01) continue;
      const u0 = i0 * du, u1 = i * du, h = tops[i0];
      B.quad(BRICK, P3(Fr, u0, 0), P3(Fr, u1, 0), P3(Fr, u1, h), P3(Fr, u0, h), [u0, 0], [u1, 0], [u1, h], [u0, h], [Fr.nx, 0, Fr.nz]);
      B.boxE(LIME, Fr, u0, u1, h - 0.1, h + 0.06, -0.35, 0.05, { ends: true });
      i0 = i;
    }
  }
  // roofs: own flat roof behind the front balustrade, BPDA faces elsewhere (auditorium slopes, fly tower, penthouse)
  {
    const p = (u, d) => { const q = P3(E, u, 0, -d); return [q[0], q[2]]; };
    B.flat(ROOFW, [p(0, 0.2), p(L, 0.2), p(L, 2.8), p(0, 2.8)], Y.roofFront);
  }
  const n0 = poly.length;
  const clamp = (x, z) => {
    if (pointInPoly(x, z, poly)) return [x, z];
    let best = null, bd2 = Infinity;
    for (let i = 0; i < n0; i++) {
      const a = poly[i], b = poly[(i + 1) % n0], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const px = a[0] + dx * t, pz = a[1] + dz * t, d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd2) { bd2 = d; best = [px, pz]; }
    }
    return best;
  };
  const distEdge = (x, z) => {
    let bd2 = Infinity;
    for (let i = 0; i < n0; i++) {
      const a = poly[i], b = poly[(i + 1) % n0], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      bd2 = Math.min(bd2, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z));
    }
    return bd2;
  };
  for (const v of tris) {
    const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const Ln = Math.hypot(nx, ny, nz); if (Ln < 1e-6) continue;
    nx /= Ln; ny /= Ln; nz /= Ln;
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
    const ymax = Math.max(v[0][1], v[1][1], v[2][1]);
    if (ny >= 0.5) {
      if (ymax < 13 || depth(cx, cz) < 2.7) continue;
      const q = v.map(([x, y, z]) => { const [a, b] = clamp(x, z); return [a, y + 0.03, b]; });
      B.tri(ROOFW, q[0], q[1], q[2], [q[0][0], -q[0][2]], [q[1][0], -q[1][2]], [q[2][0], -q[2][2]], [nx, ny, nz]);
    } else if (ny < -0.5) {
      continue;
    } else if (distEdge(cx, cz) > 1.0 && ymax > 16) {
      const tx = -nz, tz = nx, ymin = Math.min(v[0][1], v[1][1], v[2][1]);
      const q = v.map(([x, y, z]) => [x, Math.max(y, 14.5), z]);
      B.tri(ymin > 26.5 ? ROOFW : BRICK, q[0], q[1], q[2], [q[0][0] * tx + q[0][2] * tz, q[0][1]], [q[1][0] * tx + q[1][2] * tz, q[1][1]], [q[2][0] * tx + q[2][2] * tz, q[2][1]], [nx, 0, nz]);
    }
  }
  // fly-tower roof: four smoke hatches round the central vent housing (Esri aerial), small rooftop units
  {
    const at = (u, d) => { const q = P3(E, u, 0, -d); return [q[0], q[2]]; };
    for (const [u, d] of [[8.2, 24.0], [18.2, 24.0], [8.2, 30.5], [18.2, 30.5]]) {
      const [x, z] = at(u, d), y = Math.max(topAt(x, z), 24.4);
      K.pboxW(B, HATCH, x, z, 1.8, 1.8, y, y + 0.55, Math.atan2(E.tx, E.tz));
    }
    for (const [u, d, w, dd, h] of [[3.5, 3.6, 2.2, 1.4, 1.1], [22.4, 4.2, 1.6, 1.2, 0.9], [5.0, 18.0, 2.4, 1.6, 1.3]]) {
      const [x, z] = at(u, d), y = Math.max(topAt(x, z), Y.roofFront);
      K.pboxW(B, HVAC, x, z, w, dd, y, y + h, Math.atan2(E.tx, E.tz));
    }
  }

  // ------------------------------------------------------------------ w181035325: low brick service wing (BPDA 12.5–13 m)
  const rb = K.osm('w181035325');
  const rpoly = rb ? rb.p : [[268.6, -178.9], [278.3, -170.1], [306.5, -200.8], [296.9, -209.6]];
  const RH = 12.8;
  {
    const rp = rpoly.slice();
    const sa = rp.reduce((s, p, i) => { const q = rp[(i + 1) % rp.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    if (sa > 0) rp.reverse();
    for (let i = 0; i < rp.length; i++) {
      const Fr = edgeFrame(rp[i], rp[(i + 1) % rp.length]);
      const mid = P3(Fr, Fr.L / 2, 0, 0.3);
      if (pointInPoly(mid[0], mid[2], poly)) continue; // shared wall with the theatre
      B.quad(BRICK, P3(Fr, 0, 0), P3(Fr, Fr.L, 0), P3(Fr, Fr.L, RH), P3(Fr, 0, RH), [0, 0], [Fr.L, 0], [Fr.L, RH], [0, RH], [Fr.nx, 0, Fr.nz]);
      B.boxE(LIME, Fr, 0, Fr.L, RH - 0.1, RH + 0.06, -0.3, 0.05, { ends: true });
    }
    B.flat(ROOFW, rp, RH - 0.25);
    // rooftop units seen in the aerial (grey boxes on the NE half)
    const ax = edgeFrame(rpoly[3], rpoly[0]); // along the wing, from the theatre end
    for (const [u, d, w, dd, h] of [[4, 4, 3.2, 2.2, 1.6], [8.5, 5.5, 2.4, 2.4, 1.3], [13, 4.5, 2.0, 1.6, 1.1], [22, 6, 2.6, 2.0, 1.2], [31, 5, 1.6, 1.6, 1.0]]) {
      const [x, , z] = P3(ax, u, 0, -d);
      if (!pointInPoly(x, z, rpoly)) continue;
      K.pboxW(B, HVAC, x, z, w, dd, RH - 0.25, RH - 0.25 + h, Math.atan2(ax.tx, ax.tz));
    }
  }

  K.flush(B, 'huntington-avenue-theatre', { maxDraws: 12, maxTris: 60000 });

  // ------------------------------------------------------------------ colliders, label
  K.collide(poly, 0, 25.5);
  K.collide(rpoly, 0, RH);
  {
    const p = (u, d) => { const q = P3(E, u, 0, d); return [q[0], q[2]]; };
    K.collide([p(tA, 0), p(tB, 0), p(tB, tD), p(tA, tD)], 0, Y.plinth + 1.0);
    for (const pp of porchPolys) K.collide(pp, 0, Y.porchCor);
  }
  const [tx, , tz] = P3(E, UC, 0, 8.5);
  const [ex, , ez] = P3(E, UC, 0, 0);
  const [lx, , lz] = P3(E, UC, 0, -12);
  K.label({ name: 'Huntington Avenue Theatre', zh: '亨廷顿大道剧院', poly, x: lx, z: lz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
}

/** the 2026 season banner: orange field, stacked yellow "THE HUNT ING TON", white/yellow tagline, figure with raised arms */
function drawBanner(g, x, y, w, h) {
  g.save();
  g.fillStyle = '#e2602f'; g.fillRect(x, y, w, h);
  g.fillStyle = '#f2d33c'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = 'bold 58px Helvetica, Arial, sans-serif';
  const L = ['THE', 'HUNT', 'ING', 'TON'];
  L.forEach((s, i) => g.fillText(s, x + 22, y + 64 + i * 58));
  g.font = 'bold 26px Helvetica, Arial, sans-serif';
  const rows = [[['fierce ', '#ffffff'], ['artistry,', '#f2d33c']], [['unparalleled ', '#ffffff'], ['storytelling', '#f2d33c']], [['unforgettable ', '#ffffff'], ['experiences', '#f2d33c']]];
  rows.forEach((r, i) => { let xx = x + 205; for (const [s, c] of r) { g.fillStyle = c; g.fillText(s, xx, y + 108 + i * 36); xx += g.measureText(s).width; } });
  // figure (actor with arms raised) on the right
  const fx = x + w * 0.79, fy = y + h * 0.36;
  g.strokeStyle = '#d9d2c4'; g.lineCap = 'round'; g.lineWidth = 16;
  g.beginPath(); g.moveTo(fx - 18, fy + 10); g.lineTo(fx - 90, fy - 50); g.moveTo(fx + 18, fy + 10); g.lineTo(fx + 85, fy - 40); g.stroke();
  g.fillStyle = '#e8e2d2'; g.fillRect(fx - 26, fy, 52, 80);
  g.fillStyle = '#8a8f8c'; g.fillRect(fx - 24, fy + 80, 20, 86); g.fillRect(fx + 4, fy + 80, 20, 86);
  g.fillStyle = '#c9a487'; g.beginPath(); g.arc(fx, fy - 18, 17, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8e8e2'; g.beginPath(); g.arc(fx, fy - 26, 15, Math.PI, 0); g.fill();
  g.restore();
}
