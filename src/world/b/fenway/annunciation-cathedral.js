// Annunciation Greek Orthodox Cathedral of New England — 514 Parker St at Ruggles St (Ralph Adams Cram, 1923;
// completed by H. Demoorjian). Neoclassical: buff brick with white cast-stone trim, rusticated ground storey on a
// raised basement, four corner towers with copper cupolas, pedimented N/S arms with giant pilasters, Parker St
// (west) front with a two-column Ionic loggia between paired pilasters, three arched verdigris doors over a wide
// flight of steps, central drum + copper dome, low east wing with an apse.
// Plan measured from the BPDA 2023 true ortho (the OSM outline w29559357 is ~25 % too small) and photos;
// heights from BPDA BOS-EGHST-FJFIJ-YD1VF (cornice 16.3, pediments 19.5-19.8, drum 22.5, dome 25.3 m) and the
// frontal Commons photo of the west front. Spec: research/buildings/annunciation-cathedral/spec.md
import { fenwayKit, edgeFrame, P3, column, yawTo, cw } from './_kit/index.js';
import { acMaterials } from './_annunciation-cathedral/mats.js';
import { handTrees, latheCrown } from '../../lib/handTrees.js';

export const meta = {
  name: 'Annunciation Greek Orthodox Cathedral of New England',
  zh: '新英格兰天使报喜希腊东正教主教座堂',
  region: 'fenway',
  sources: [
    'osm:w29559357', 'bpda:BOS-EGHST-FJFIJ-YD1VF', 'bpda:ortho-2023',
    'commons:File:Annunciation Greek Orthodox Cathedral of New England 01.jpg',
    'commons:File:Annunciation Greek Orthodox Cathedral of New England 02.jpg',
    'commons:File:Annunciation Cathedral Boston.JPG',
    'mapillary:1334946514757344', 'mapillary:40523610153953329', 'mapillary:1502983526222367', 'mapillary:813052781320715',
    'mapillary:29567282542889090', 'mapillary:1339451644582604', 'mapillary:1070235722741419', 'mapillary:2290210811428485',
    'mapillary:2035810573801901', 'mapillary:1442636637522819', 'mapillary:1854177385633191', 'mapillary:1017575603833382',
  ],
};
export const replaces = ['w29559357'];

// ---- local frame: u along the nave (ESE), v across (SSW); origin = dome centre. Streets: Parker St at u≈-32,
// Ruggles St at v≈-27 (both parallel to the axes).
const C = [-349.68, 354.47], U = [0.90414, 0.42723], V = [-0.42723, 0.90414];
const W = (u, v) => [C[0] + u * U[0] + v * V[0], C[1] + u * U[1] + v * V[1]];
const LU = (x, z) => (x - C[0]) * U[0] + (z - C[1]) * U[1];
const LV = (x, z) => (x - C[0]) * V[0] + (z - C[1]) * V[1];
const EF = (a, b) => edgeFrame(W(a[0], a[1]), W(b[0], b[1]));
const WP = (pts) => pts.map(([u, v]) => W(u, v));

// ---- dimensions (m)
const HU = 15.75, HV = 11.0;        // main block half sizes (towers at the corners, 5.5 m square)
const TW = 5.5;                     // tower width
const AH = 5.5, AV = 13.5;          // N/S arms: u in [-AH, AH], front at v = ±AV
const PF = -18.0, PV = 7.4;         // west portico front u, half width
const LV4 = 4.17;                   // loggia opening half width (between inner pilasters)
const EW = 19.0;                    // low east wing front u
const FL = 2.6;                     // ground floor level (top of west steps)
const WT0 = 2.1, WT1 = 2.6;         // white water table
const SC0 = 6.6, SC1 = 6.95;        // string course
const AR0 = 14.8, AR1 = 15.05;      // architrave band
const CO0 = 15.6, TOP = 16.3;       // cornice
const P_MAIN = [[HU, -HV], [AH, -HV], [AH, -AV], [-AH, -AV], [-AH, -HV], [-HU, -HV], [-HU, -PV], [PF, -PV], [PF, PV], [-HU, PV], [-HU, HV], [-AH, HV], [-AH, AV], [AH, AV], [AH, HV], [HU, HV]];
const P_COR = [[HU, -HV], [AH, -HV], [AH, -AV], [-AH, -AV], [-AH, -HV], [-HU, -HV], [-HU, HV], [-AH, HV], [-AH, AV], [AH, AV], [AH, HV], [HU, HV]];
const P_LOW = [[EW, -HV], [AH, -HV], [AH, -AV], [-AH, -AV], [-AH, -HV], [-HU, -HV], [-HU, -PV], [PF, -PV], [PF, PV], [-HU, PV], [-HU, HV], [-AH, HV], [-AH, AV], [AH, AV], [AH, HV], [EW, HV]];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  acMaterials(K);
  const B = K.builder();
  const G = geo(B);

  // ================= walls: runs (a, b in local u,v; outward = right of a->b on the map) =================
  const tower = (a, b, o = {}) => ({ a, b, kind: 'tower', ...o });
  const runs = [
    // north (Ruggles St)
    tower([HU, -HV], [HU - TW, -HV]),
    { a: [HU - TW, -HV], b: [AH, -HV], kind: 'bay' },
    { a: [AH, -HV], b: [AH, -AV], kind: 'ret' },
    { a: [AH, -AV], b: [-AH, -AV], kind: 'armN' },
    { a: [-AH, -AV], b: [-AH, -HV], kind: 'ret' },
    { a: [-AH, -HV], b: [-HU + TW, -HV], kind: 'bay' },
    tower([-HU + TW, -HV], [-HU, -HV]),
    // west (Parker St): tower faces beside the portico
    tower([-HU, -HV], [-HU, -PV], { niche: true, c: (HV - PV) / 2 }),
    tower([-HU, PV], [-HU, HV], { niche: true, c: (HV - PV) / 2 }),
    // south (parking lot)
    tower([-HU, HV], [-HU + TW, HV]),
    { a: [-HU + TW, HV], b: [-AH, HV], kind: 'bay' },
    { a: [-AH, HV], b: [-AH, AV], kind: 'ret' },
    { a: [-AH, AV], b: [AH, AV], kind: 'armS' },
    { a: [AH, AV], b: [AH, HV], kind: 'ret' },
    { a: [AH, HV], b: [HU - TW, HV], kind: 'bay' },
    tower([HU - TW, HV], [HU, HV]),
    // east, above the low wing
    tower([HU, HV], [HU, HV - TW], { y0: SC1, east: true }),
    { a: [HU, HV - TW], b: [HU, -HV + TW], kind: 'eastC', y0: SC1 },
    tower([HU, -HV + TW], [HU, -HV], { y0: SC1, east: true }),
    // low east wing
    { a: [EW, -HV], b: [HU, -HV], kind: 'wingEnd', y1: SC0 },
    { a: [EW, HV], b: [EW, -HV], kind: 'wingE', y1: SC0 },
    { a: [HU, HV], b: [EW, HV], kind: 'wingEnd', y1: SC0 },
    // portico sides (full height to the entablature)
    { a: [-HU, -PV], b: [PF, -PV], kind: 'pside', y1: 15.55 },
    { a: [PF, PV], b: [-HU, PV], kind: 'pside', y1: 15.55 },
    // portico front, ground storey + solid flanks of the loggia
    { a: [PF, -PV], b: [PF, PV], kind: 'pfront', y1: 8.25 },
    { a: [PF, -PV], b: [PF, -LV4], kind: 'pflank', y0: 8.25, y1: 15.55 },
    { a: [PF, LV4], b: [PF, PV], kind: 'pflank', y0: 8.25, y1: 15.55 },
    { a: [PF, -LV4], b: [-HU, -LV4], kind: 'lside', y0: 8.25, y1: 15.55 },
    { a: [-HU, LV4], b: [PF, LV4], kind: 'lside', y0: 8.25, y1: 15.55 },
    { a: [-HU, -LV4], b: [-HU, LV4], kind: 'lback', y0: 8.25, y1: 15.55 },
  ];
  for (const R of runs) buildRun(G, R);

  // ================= horizontal bands & cornices =================
  const PL = WP(P_LOW), PC = WP(P_COR);
  B.band('acTrim', PL, WT0, WT1, 0.09);
  B.band('acTrim', PL, SC0, SC1, 0.1);
  B.band('acTrim', PC, AR0, AR1, 0.05);
  B.band('acTrim', PC, CO0, 15.85, 0.22);
  B.band('acTrim', PC, 15.85, TOP, 0.55, { inset: 0.4 });
  dentils(B, PC, 15.4, CO0, 0.16);
  B.flat('roof', PC, TOP - 0.04);
  // low wing roof + coping
  const wing = WP([[HU, -HV], [EW, -HV], [EW, HV], [HU, HV]]);
  B.flat('roof', wing, SC1 + 0.2);
  B.band('acTrim', wing, SC1, SC1 + 0.3, 0.06, { inset: 0.25 });

  // ================= N / S arms: pilasters, pediments =================
  for (const s of [-1, 1]) {
    const E = s < 0 ? EF([AH, -AV], [-AH, -AV]) : EF([-AH, AV], [AH, AV]);
    const us = s < 0 ? [0.45, 3.82, 7.18, 10.55] : [0.45, 10.55];
    for (const u of us) pilaster(B, E, u, 0.9, SC1, AR0);
    bigPediment(B, E, 0, 2 * AH, TOP, 19.4, 0.55, AV + 1, 'acBrick');
    // return pilasters wrapping the arm corners (front end of each return = the end at |v| = AV)
    for (const [a, b] of s < 0 ? [[[AH, -HV], [AH, -AV]], [[-AH, -AV], [-AH, -HV]]] : [[[-AH, HV], [-AH, AV]], [[AH, AV], [AH, HV]]]) {
      const Er = EF(a, b);
      pilaster(B, Er, Math.abs(b[1]) === AV ? Er.L - 0.45 : 0.45, 0.9, SC1, AR0);
    }
  }

  // ================= west portico =================
  portico(B, G);
  steps(B, ctx);

  // ================= roofs =================
  const slope = (19.8 - TOP) / (AH + 0.3);
  gable(B, 'v', 0, AH + 0.3, -AV - 0.6, AV + 0.6, TOP, 19.8);               // N-S transept
  gable(B, 'u', 0, 4.75 + 0.3, -HU, HU + 0.3, TOP, TOP + (4.75 + 0.3) * slope); // nave
  gable(B, 'u', 0, PV + 0.35, PF - 0.55, -13.0, 17.1, 19.45);                  // portico
  // east gable end of the nave (brick triangle + raking coping)
  {
    const E = EF([HU, 4.75], [HU, -4.75]), ap = TOP + 4.75 * slope;
    B.tri('acBrick', P3(E, 0, TOP), P3(E, E.L, TOP), P3(E, E.L / 2, ap), [0, TOP], [E.L, TOP], [E.L / 2, ap], [E.nx, 0, E.nz]);
    rake(B, E, -0.3, E.L + 0.3, TOP, ap + 0.15, -0.2, 0.25, 0.3);
  }

  // ================= towers: attic + cupola =================
  for (const [cu, cv] of [[-HU + TW / 2, -HV + TW / 2], [HU - TW / 2, -HV + TW / 2], [-HU + TW / 2, HV - TW / 2], [HU - TW / 2, HV - TW / 2]]) {
    // square attic stage (own cornice, small paired windows on every face), round drum with oculi, copper dome
    // (Commons 01/02: stage ~1.9 m above the main cornice, drum ≈ 0.75 x tower width, dome top ≈ 21.3 m)
    const h = TW / 2 - 0.3, AT1 = 18.2;
    const at = WP([[cu - h, cv - h], [cu + h, cv - h], [cu + h, cv + h], [cu - h, cv + h]]);
    B.prism('acBrick', at, TOP, AT1, { top: true });
    B.band('acTrim', at, TOP + 0.05, TOP + 0.3, 0.06);
    B.band('acTrim', at, AT1 - 0.35, AT1 - 0.12, 0.12);
    B.band('acTrim', at, AT1 - 0.12, AT1 + 0.12, 0.3);
    dentils(B, at, AT1 - 0.5, AT1 - 0.35, 0.1);
    for (let k = 0; k < 4; k++) {
      const c = [[cu - h, cv - h], [cu + h, cv - h], [cu + h, cv + h], [cu - h, cv + h]];
      const E = EF(c[(k + 1) % 4], c[k]); // outward faces (ring is clockwise in local frame -> reverse)
      for (const du of [-0.32, 0.32]) rectOpening(B, E, { u0: E.L / 2 + du - 0.16, u1: E.L / 2 + du + 0.16, y0: 16.85, y1: 17.55, cell: 2, r: 0.1, frame: 0.07 }, 'acBrick');
    }
    const [x, z] = W(cu, cv), RD = 2.05, D0 = AT1 + 0.12, D1 = D0 + 1.25;
    B.cyl('acBrick', x, z, D0, D1, RD, RD, 28, false);
    B.lathe('acTrim', x, z, [[RD + 0.02, D0], [RD + 0.12, D0], [RD + 0.12, D0 + 0.2], [RD + 0.02, D0 + 0.25]], 28);
    B.lathe('acTrim', x, z, [[RD + 0.02, D1 - 0.08], [RD + 0.25, D1], [RD + 0.25, D1 + 0.22], [RD - 0.2, D1 + 0.25]], 28);
    for (let k = 0; k < 4; k++) { // oculi (cross-shaped lights / clock) on the drum
      const a = Math.atan2(U[1], U[0]) + k * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a);
      const E = { ax: x + nx * (RD + 0.01), az: z + nz * (RD + 0.01), tx: -nz, tz: nx, nx, nz, L: 0 };
      disc(B, 'acTrim', E, 0, (D0 + D1) / 2 + 0.05, 0.4, 0.04, 14);
      disc(B, 'acWin', E, 0, (D0 + D1) / 2 + 0.05, 0.25, 0.06, 14, [0.09, 0.75]);
    }
    domeShell(B, 'acCopper', x, z, D1 + 0.22, RD - 0.1, 1.75, 24);
    const top = D1 + 0.22 + 1.75;
    B.cyl('acCopper', x, z, top - 0.05, top + 0.2, 0.18, 0.1, 8, true);
    cross(B, x, z, top + 0.15, 0.85, cu, cv);
  }

  // ================= central drum + dome =================
  {
    const [x, z] = W(0, 0), R = 4.9;
    B.cyl('acBrick', x, z, TOP, 22.3, R, R, 36, false);
    B.lathe('acTrim', x, z, [[R + 0.02, 19.75], [R + 0.12, 19.75], [R + 0.12, 19.95], [R + 0.02, 19.95]], 36);
    B.lathe('acTrim', x, z, [[R + 0.02, 22.05], [R + 0.25, 22.15], [R + 0.3, 22.55], [4.5, 22.6]], 36);
    const n = 12, a0 = Math.atan2(U[1], U[0]);
    for (let k = 0; k < n; k++) {
      const a = a0 + (k + 0.5) * Math.PI * 2 / n, nx = Math.cos(a), nz = Math.sin(a);
      const E = { ax: x + nx * (R + 0.01), az: z + nz * (R + 0.01), tx: -nz, tz: nx, nx, nz, L: 0 };
      archFlat(B, E, -0.4, 0.4, 20.15, 21.75, 0, 0.13);
      const am = a + Math.PI / n; // pilaster strips between windows
      const E2 = { ax: x + Math.cos(am) * R, az: z + Math.sin(am) * R, tx: -Math.sin(am), tz: Math.cos(am), nx: Math.cos(am), nz: Math.sin(am), L: 0 };
      B.boxE('acTrim', E2, -0.22, 0.22, 19.95, 22.05, -0.05, 0.12, { bottom: false });
    }
    domeShell(B, 'acCopper', x, z, 22.55, 4.6, 2.75, 36);
    B.cyl('acCopper', x, z, 25.25, 25.55, 0.35, 0.25, 10, true);
    cross(B, x, z, 25.5, 1.3, 0, 0);
  }

  // ================= east apse (half cylinder on the low wing) =================
  {
    const R = 3.4, y0 = SC1 + 0.2, y1 = 10.8, seg = 14;
    const P = (a, r, y) => { const [x, z] = W(HU + Math.cos(a) * r, Math.sin(a) * r); return [x, y, z]; };
    for (let i = 0; i < seg; i++) {
      const a0 = -Math.PI / 2 + Math.PI * i / seg, a1 = -Math.PI / 2 + Math.PI * (i + 1) / seg;
      const am = (a0 + a1) / 2, [nx0, nz0] = [Math.cos(am) * U[0] + Math.sin(am) * V[0], Math.cos(am) * U[1] + Math.sin(am) * V[1]];
      B.quad('acBrick', P(a0, R, y0), P(a1, R, y0), P(a1, R, y1), P(a0, R, y1), [a0 * R, y0], [a1 * R, y0], [a1 * R, y1], [a0 * R, y1], [nx0, 0, nz0]);
      B.quad('acTrim', P(a0, R + 0.25, y1), P(a1, R + 0.25, y1), P(a1, R + 0.25, y1 + 0.35), P(a0, R + 0.25, y1 + 0.35), [0, 0], [1, 0], [1, 1], [0, 1], [nx0, 0, nz0]);
      B.quad('acTrim', P(a0, R, y1), P(a1, R, y1), P(a1, R + 0.25, y1), P(a0, R + 0.25, y1), [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
      B.quad('acTrim', P(a0, R + 0.25, y1 + 0.35), P(a1, R + 0.25, y1 + 0.35), P(a1, R - 0.1, y1 + 0.35), P(a0, R - 0.1, y1 + 0.35), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
      for (let j = 0; j < 6; j++) { // quarter-sphere copper roof
        const b0 = Math.PI / 2 * j / 6, b1 = Math.PI / 2 * (j + 1) / 6, Rr = R - 0.05, yb = y1 + 0.35, Hr = 2.3;
        const q = (a, b) => P(a, Rr * Math.cos(b), yb + Hr * Math.sin(b));
        const bm = (b0 + b1) / 2;
        B.quad('acCopper', q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1), [a0 * R, b0 * 3], [a1 * R, b0 * 3], [a1 * R, b1 * 3], [a0 * R, b1 * 3], [nx0 * Math.cos(bm), Math.sin(bm), nz0 * Math.cos(bm)]);
      }
    }
    for (const a of [-0.9, 0, 0.9]) {
      const [x, z] = W(HU + Math.cos(a) * (R + 0.01), Math.sin(a) * (R + 0.01));
      const nx = Math.cos(a) * U[0] + Math.sin(a) * V[0], nz = Math.cos(a) * U[1] + Math.sin(a) * V[1];
      archFlat(B, { ax: x, az: z, tx: -nz, tz: nx, nx, nz, L: 0 }, -0.42, 0.42, 7.6, 9.9, 0, 0.14);
    }
  }

  const trees = site(B, ctx);

  K.flush(B, 'annunciation-cathedral', { maxDraws: 12, maxTris: 60000 });
  // the two street trees: seasonal (lib/handTrees.js: own mesh, bare in winter), not in the evergreen 'hedge' mesh
  await handTrees(ctx, trees, { name: 'fenway:annunciation-cathedral:trees', module: 'annunciation-cathedral', sp: 'linden' });

  // ================= colliders, walkable, label =================
  ctx.colliders.addPolygon(WP(P_MAIN), 0, 26);
  ctx.colliders.addPolygon(wing, 0, SC1 + 0.3);
  const tp = W(-27.5, 1.5);
  K.label({ name: meta.name, zh: meta.zh, poly: WP(P_MAIN), teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ...W(0, 0)) } });
}

// =====================================================================================================
// facade runs
// =====================================================================================================
function geo(B) { return { B }; }

function buildRun(G, R) {
  const { B } = G;
  const E = EF(R.a, R.b), L = E.L;
  const y0 = R.y0 ?? 0, y1 = R.y1 ?? CO0;
  const holes = [];   // {u0,u1,y0,y1, type:'rect'|'arch', cell, r, frame, ...}
  const extra = [];   // post-wall decorations
  const c = L / 2;
  const add = (o) => holes.push(o);
  const basement = (us, w = 0.7) => { for (const u of us) add({ u0: u - w / 2, u1: u + w / 2, y0: 0.55, y1: 1.6, cell: 2, r: 0.12 }); };
  const slits = (uc, ya, yb, n = 3, w = 0.24, sp = 0.5) => { for (let k = 0; k < n; k++) { const u = uc + (k - (n - 1) / 2) * sp; add({ u0: u - w / 2, u1: u + w / 2, y0: ya, y1: yb, cell: 2, r: 0.12, nosill: true }); } };
  const sq = (u, w, ya, yb, cell = 0) => add({ u0: u - w / 2, u1: u + w / 2, y0: ya, y1: yb, cell, r: 0.14, frame: 0.12 });
  const arch = (u, w, ya, yb, o = {}) => add({ type: 'arch', u0: u - w / 2, u1: u + w / 2, y0: ya, y1: yb, cell: 0, r: 0.16, frame: 0.14, ...o });

  switch (R.kind) {
    case 'tower': {
      const uc = R.c ?? c;
      if (!R.east) {
        basement([uc]);
        add({ u0: uc - 0.4, u1: uc + 0.4, y0: 4.8, y1: 6.2, cell: 2, r: 0.14 });
        for (const du of [-0.4, 0.4]) add({ u0: uc + du - 0.19, u1: uc + du + 0.19, y0: 2.85, y1: 3.85, cell: 2, r: 0.12 });
        // aedicule: glazed arched window (N/S) or blind white niche (W)
        arch(uc, 0.95, 8.0, 10.35, { cell: R.niche ? -1 : 0, frame: 0.1 });
        extra.push(() => aedicule(B, E, uc, 2.0, 7.45, 10.5));
      }
      slits(uc, 12.7, 13.7);
      break;
    }
    case 'bay': {
      basement([0.9, c, L - 0.9]);
      add({ u0: c - 1.3, u1: c + 1.3, y0: 3.4, y1: 5.8, cell: 1, r: 0.16, sillW: true });
      for (const u of [1.35, L - 1.35]) { arch(u, 1.4, 7.6, 10.65, { key: true }); sq(u, 1.25, 12.4, 13.6); }
      break;
    }
    case 'ret':
      add({ u0: c - 0.4, u1: c + 0.4, y0: 3.6, y1: 5.0, cell: 2, r: 0.14 });
      break;
    case 'armN': case 'armS': {
      const bays = [2.13, 5.5, 8.87];
      basement(bays);
      for (const u of bays) {
        if (R.kind === 'armN' && u === 5.5) continue;
        add({ u0: u - 0.45, u1: u + 0.45, y0: 3.2, y1: 4.8, cell: 2, r: 0.14, frame: 0.1 });
      }
      if (R.kind === 'armN') { // central door with transom, white surround and hood
        add({ u0: 4.8, u1: 6.2, y0: FL, y1: 5.2, cell: 3, r: 0.25, nosill: true });
        add({ u0: 4.8, u1: 6.2, y0: 5.32, y1: 5.9, cell: 2, r: 0.2, nosill: true });
        extra.push(() => {
          B.boxE('acTrim', E, 4.5, 4.8, FL, 6.0, 0, 0.12); B.boxE('acTrim', E, 6.2, 6.5, FL, 6.0, 0, 0.12);
          B.boxE('acTrim', E, 4.8, 6.2, 5.2, 5.32, -0.2, 0.12, { ends: false });
          B.boxE('acTrim', E, 4.5, 6.5, 5.9, 6.05, 0, 0.12, { ends: false });
          B.boxE('acTrim', E, 4.3, 6.7, 6.05, 6.35, 0, 0.35);
          pedHood(B, E, 5.5, 2.2, 6.35, 0.4, 0.35);
        });
      }
      bays.forEach((u, i) => {
        sq(u, 1.3, 7.9, 10.5);
        sq(u, 1.2, 12.4, 13.5);
        extra.push(() => {
          B.boxE('acTrim', E, u - 0.8, u + 0.8, 10.62, 10.8, 0, 0.2);
          if (i === 1) pedHood(B, E, u, 1.75, 10.8, 0.45, 0.2); else B.boxE('acTrim', E, u - 0.85, u + 0.85, 10.8, 10.98, 0, 0.26);
          if (R.kind === 'armN') disc(B, 'acTrim', E, u, 7.45, 0.24, 0.05, 12);
        });
      });
      break;
    }
    case 'eastC':
      break;
    case 'wingE': {
      const n = 8;
      for (let k = 0; k < n; k++) { const u = (k + 0.5) * L / n; add({ u0: u - 0.45, u1: u + 0.45, y0: 3.4, y1: 5.0, cell: 2, r: 0.14, frame: 0.1 }); basement([u], 0.6); }
      break;
    }
    case 'wingEnd':
      add({ u0: c - 0.45, u1: c + 0.45, y0: 3.4, y1: 5.0, cell: 2, r: 0.14, frame: 0.1 });
      break;
    case 'pside':
      break;
    case 'pfront': {
      for (const dv of [-3.3, 0, 3.3]) {
        const u = c + dv;
        arch(u, 2.08, FL, 6.15, { cell: 3, r: 0.45, frame: 0.34, key: true, nosill: true, door: true });
      }
      for (const u of [1.5, L - 1.5]) add({ u0: u - 0.25, u1: u + 0.25, y0: 3.6, y1: 5.0, cell: 2, r: 0.12 });
      extra.push(() => {
        for (const u of [0.55, 1.6 + 0.48, L - 2.08, L - 0.55, c - 1.65, c + 1.65]) disc(B, 'acTrim', E, u, 7.4, 0.22, 0.05, 12);
        B.boxE('acTrim', E, -0.05, L + 0.05, 7.95, 8.25, 0, 0.14, { ends: true });
      });
      break;
    }
    case 'pflank':
      extra.push(() => { // paired pilasters on the solid loggia flanks
        const outerFirst = R.a[1] === -PV;
        const p1 = outerFirst ? [0, 1.05] : [L - 1.05, L], p2 = outerFirst ? [L - 1.08, L] : [0, 1.08];
        for (const [a, b] of [p1, p2]) pilasterAB(B, E, a, b, 8.25, 15.55, 0.15);
      });
      break;
    case 'lside':
      break;
    case 'lback': {
      for (const dv of [-2.95, 0, 2.95]) {
        const u = c + dv;
        sq(u, 1.35, 8.6, 10.75);
        extra.push(() => {
          B.boxE('acTrim', E, u - 0.85, u + 0.85, 10.87, 11.05, 0, 0.2);
          if (dv === 0) pedHood(B, E, u, 1.8, 11.05, 0.5, 0.2); else B.boxE('acTrim', E, u - 0.9, u + 0.9, 11.05, 11.25, 0, 0.26);
          // quatrefoil-ringed oculus
          disc(B, 'acTrim', E, u, 13.65, 0.62, 0.05, 16);
          for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; disc(B, 'acTrim', E, u + Math.cos(a) * 0.55, 13.65 + Math.sin(a) * 0.55, 0.2, 0.05, 8); }
          disc(B, 'acWin', E, u, 13.65, 0.44, 0.08, 16, [0.09, 0.75]);
        });
      }
      break;
    }
  }

  // wall faces by material band
  const bandsY = R.kind === 'lback' || R.kind === 'lside' || R.kind === 'pflank'
    ? [['acBrick', y0, y1]]
    : [['acBrick', 0, WT0], ['acRustic', WT1, SC0], ['acBrick', SC1, y1]];
  for (const [m, a, b] of bandsY) {
    const ya = Math.max(a, y0), yb = Math.min(b, y1);
    if (yb > ya + 1e-3) wallHoles(B, m, E, ya, yb, holes);
  }
  for (const h of holes) {
    const wm = h.y1 <= WT0 ? 'acBrick' : h.y1 <= SC0 + 0.01 ? 'acRustic' : 'acBrick';
    if (h.type === 'arch') archOpening(B, E, h, wm); else rectOpening(B, E, h, wm);
  }
  for (const f of extra) f();
}

/** wall quads on edge frame E between y0..y1, leaving rectangular holes (arched holes are cut to their bounding box) */
function wallHoles(B, mat, E, y0, y1, holes, ua = 0, ub = E.L) {
  const hs = holes.filter((h) => h.y1 > y0 + 1e-3 && h.y0 < y1 - 1e-3 && h.u1 > ua && h.u0 < ub);
  const Us = new Set([ua, ub]), Ys = new Set([y0, y1]);
  for (const h of hs) { Us.add(Math.max(ua, h.u0)); Us.add(Math.min(ub, h.u1)); Ys.add(Math.max(y0, h.y0)); Ys.add(Math.min(y1, h.y1)); }
  const us = [...Us].sort((a, b) => a - b), ys = [...Ys].sort((a, b) => a - b);
  const nn = [E.nx, 0, E.nz];
  for (let j = 0; j < ys.length - 1; j++) {
    const yb = ys[j], yt = ys[j + 1], yc = (yb + yt) / 2;
    if (yt - yb < 1e-4) continue;
    let run = null;
    const fl = (ue) => { if (run === null) return; B.quad(mat, P3(E, run, yb), P3(E, ue, yb), P3(E, ue, yt), P3(E, run, yt), [run, yb], [ue, yb], [ue, yt], [run, yt], nn); run = null; };
    for (let i = 0; i < us.length - 1; i++) {
      const uc = (us[i] + us[i + 1]) / 2;
      if (hs.some((h) => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1)) fl(us[i]);
      else if (run === null) run = us[i];
    }
    fl(us[us.length - 1]);
  }
}

const cellUV = (cell, s, t) => [(cell + 0.01 + s * 0.98) / 4, t];

function rectOpening(B, E, h, wm) {
  const r = h.r, t = [E.tx, 0, E.tz], nn = [E.nx, 0, E.nz];
  B.quad(wm, P3(E, h.u0, h.y0, 0), P3(E, h.u0, h.y0, -r), P3(E, h.u0, h.y1, -r), P3(E, h.u0, h.y1, 0), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], t);
  B.quad(wm, P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y1, 0), P3(E, h.u1, h.y1, -r), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], [-t[0], 0, -t[2]]);
  B.quad(wm, P3(E, h.u1, h.y1, 0), P3(E, h.u0, h.y1, 0), P3(E, h.u0, h.y1, -r), P3(E, h.u1, h.y1, -r), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, -1, 0]);
  B.quad(h.nosill ? wm : 'acTrim', P3(E, h.u0, h.y0, 0), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y0, -r), P3(E, h.u0, h.y0, -r), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, 1, 0]);
  B.quad('acWin', P3(E, h.u0, h.y0, -r), P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y1, -r), P3(E, h.u0, h.y1, -r), cellUV(h.cell, 0, 0), cellUV(h.cell, 1, 0), cellUV(h.cell, 1, 1), cellUV(h.cell, 0, 1), nn);
  if (h.frame) {
    const f = h.frame;
    B.boxE('acTrim', E, h.u0 - f, h.u0, h.y0, h.y1 + f, 0, 0.06, { bottom: false });
    B.boxE('acTrim', E, h.u1, h.u1 + f, h.y0, h.y1 + f, 0, 0.06, { bottom: false });
    B.boxE('acTrim', E, h.u0, h.u1, h.y1, h.y1 + f, 0, 0.06, { ends: false });
  }
  if (!h.nosill) B.boxE('acTrim', E, h.u0 - 0.08 - (h.frame || 0), h.u1 + 0.08 + (h.frame || 0), h.y0 - 0.1, h.y0, -0.02, 0.1);
}

/** round-arched opening: rectangular wall hole (u0..u1, y0..y1) with spandrels refilled, arched reveal and glass */
function archOpening(B, E, h, wm) {
  const r = h.r, N = 10, R = (h.u1 - h.u0) / 2, cu = (h.u0 + h.u1) / 2, ys = h.y1 - R;
  const t = [E.tx, 0, E.tz], nn = [E.nx, 0, E.nz];
  const pts = []; for (let k = 0; k <= N; k++) { const a = Math.PI - Math.PI * k / N; pts.push([cu + R * Math.cos(a), ys + R * Math.sin(a)]); }
  // spandrels at the wall plane
  for (let k = 0; k < N; k++) {
    const corner = k < N / 2 ? [h.u0, h.y1] : [h.u1, h.y1];
    const p0 = pts[k], p1 = pts[k + 1];
    B.tri(wm, P3(E, corner[0], corner[1]), P3(E, p0[0], p0[1]), P3(E, p1[0], p1[1]), [corner[0], corner[1]], p0, p1, nn);
  }
  // reveals
  B.quad(wm, P3(E, h.u0, h.y0, 0), P3(E, h.u0, h.y0, -r), P3(E, h.u0, ys, -r), P3(E, h.u0, ys, 0), [0, h.y0], [r, h.y0], [r, ys], [0, ys], t);
  B.quad(wm, P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y0, 0), P3(E, h.u1, ys, 0), P3(E, h.u1, ys, -r), [0, h.y0], [r, h.y0], [r, ys], [0, ys], [-t[0], 0, -t[2]]);
  for (let k = 0; k < N; k++) {
    const p0 = pts[k], p1 = pts[k + 1], mu = (p0[0] + p1[0]) / 2 - cu, my = (p0[1] + p1[1]) / 2 - ys;
    B.quad(wm, P3(E, p0[0], p0[1], 0), P3(E, p0[0], p0[1], -r), P3(E, p1[0], p1[1], -r), P3(E, p1[0], p1[1], 0), [0, 0], [r, 0], [r, 0.3], [0, 0.3], [-E.tx * mu, -my, -E.tz * mu]);
  }
  if (!h.nosill) B.quad('acTrim', P3(E, h.u0, h.y0, 0), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y0, -r), P3(E, h.u0, h.y0, -r), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
  // glass / door / blind niche
  const gm = h.cell < 0 ? 'acTrim' : 'acWin', hh = h.y1 - h.y0;
  const uv = (u, y) => h.cell < 0 ? [u, y] : cellUV(h.cell, (u - h.u0) / (h.u1 - h.u0), (y - h.y0) / hh);
  B.quad(gm, P3(E, h.u0, h.y0, -r), P3(E, h.u1, h.y0, -r), P3(E, h.u1, ys, -r), P3(E, h.u0, ys, -r), uv(h.u0, h.y0), uv(h.u1, h.y0), uv(h.u1, ys), uv(h.u0, ys), nn);
  for (let k = 0; k < N; k++) B.tri(gm, P3(E, cu, ys, -r), P3(E, pts[k][0], pts[k][1], -r), P3(E, pts[k + 1][0], pts[k + 1][1], -r), uv(cu, ys), uv(...pts[k]), uv(...pts[k + 1]), nn);
  // archivolt + jambs
  if (h.frame) {
    const f = h.frame, d = 0.07;
    B.boxE('acTrim', E, h.u0 - f, h.u0, h.y0, ys, 0, d, { bottom: !!h.door, top: false });
    B.boxE('acTrim', E, h.u1, h.u1 + f, h.y0, ys, 0, d, { bottom: !!h.door, top: false });
    for (let k = 0; k < N; k++) {
      const a0 = Math.PI - Math.PI * k / N, a1 = Math.PI - Math.PI * (k + 1) / N;
      const q = (a, rr, dd) => P3(E, cu + rr * Math.cos(a), ys + rr * Math.sin(a), dd);
      B.quad('acTrim', q(a0, R, d), q(a1, R, d), q(a1, R + f, d), q(a0, R + f, d), [0, 0], [1, 0], [1, 1], [0, 1], nn);
      const am = (a0 + a1) / 2;
      B.quad('acTrim', q(a0, R + f, 0), q(a0, R + f, d), q(a1, R + f, d), q(a1, R + f, 0), [0, 0], [1, 0], [1, 1], [0, 1], [E.tx * Math.cos(am), Math.sin(am), E.tz * Math.cos(am)]);
    }
    if (h.key) B.boxE('acTrim', E, cu - 0.17, cu + 0.17, h.y1 - 0.08, h.y1 + f + 0.14, 0, d + 0.05);
  }
}

/** flat arched window (no wall hole) – for curved walls */
function archFlat(B, E, u0, u1, y0, y1, d, f) {
  const N = 8, R = (u1 - u0) / 2, cu = (u0 + u1) / 2, ys = y1 - R, nn = [E.nx, 0, E.nz];
  const uv = (u, y) => cellUV(0, (u - u0) / (u1 - u0), (y - y0) / (y1 - y0));
  B.quad('acWin', P3(E, u0, y0, d + 0.02), P3(E, u1, y0, d + 0.02), P3(E, u1, ys, d + 0.02), P3(E, u0, ys, d + 0.02), uv(u0, y0), uv(u1, y0), uv(u1, ys), uv(u0, ys), nn);
  for (let k = 0; k < N; k++) {
    const a0 = Math.PI - Math.PI * k / N, a1 = Math.PI - Math.PI * (k + 1) / N;
    const p0 = [cu + R * Math.cos(a0), ys + R * Math.sin(a0)], p1 = [cu + R * Math.cos(a1), ys + R * Math.sin(a1)];
    B.tri('acWin', P3(E, cu, ys, d + 0.02), P3(E, ...p0, d + 0.02), P3(E, ...p1, d + 0.02), uv(cu, ys), uv(...p0), uv(...p1), nn);
    const q = (a, rr) => P3(E, cu + rr * Math.cos(a), ys + rr * Math.sin(a), d + 0.04);
    B.quad('acTrim', q(a0, R), q(a1, R), q(a1, R + f), q(a0, R + f), [0, 0], [1, 0], [1, 1], [0, 1], nn);
  }
  B.boxE('acTrim', E, u0 - f, u0, y0 - 0.1, ys, d, d + 0.05, { bottom: false });
  B.boxE('acTrim', E, u1, u1 + f, y0 - 0.1, ys, d, d + 0.05, { bottom: false });
  B.boxE('acTrim', E, u0 - f - 0.05, u1 + f + 0.05, y0 - 0.15, y0, d, d + 0.1);
}

/** white aedicule frame: colonnettes, sill on brackets, pediment */
function aedicule(B, E, uc, w, yb, yt) {
  const hw = w / 2;
  B.boxE('acTrim', E, uc - hw + 0.05, uc + hw - 0.05, yb, yb + 0.18, 0, 0.22);           // sill
  for (const s of [-1, 1]) {
    B.boxE('acTrim', E, uc + s * (hw - 0.3) - 0.12, uc + s * (hw - 0.3) + 0.12, yb - 0.4, yb, 0, 0.16); // brackets
    B.boxE('acTrim', E, uc + s * (hw - 0.3) - 0.13, uc + s * (hw - 0.3) + 0.13, yb + 0.18, yt - 0.35, 0, 0.18); // colonnettes
    B.boxE('acTrim', E, uc + s * (hw - 0.3) - 0.18, uc + s * (hw - 0.3) + 0.18, yt - 0.5, yt - 0.35, 0, 0.22);
  }
  B.boxE('acTrim', E, uc - hw, uc + hw, yt - 0.35, yt - 0.12, 0, 0.24);
  pedHood(B, E, uc, w + 0.1, yt - 0.12, 0.5, 0.26);
}

/** small triangular pediment hood (window heads) */
function pedHood(B, E, uc, w, y, h, d) {
  const hw = w / 2, nn = [E.nx, 0, E.nz];
  B.boxE('acTrim', E, uc - hw, uc + hw, y, y + 0.1, 0, d);
  const a = P3(E, uc - hw, y + 0.1, d), b = P3(E, uc + hw, y + 0.1, d), c = P3(E, uc, y + 0.1 + h, d);
  const a0 = P3(E, uc - hw, y + 0.1, 0), b0 = P3(E, uc + hw, y + 0.1, 0), c0 = P3(E, uc, y + 0.1 + h, 0);
  B.tri('acTrim', a, b, c, [0, 0], [1, 0], [0.5, 1], nn);
  B.quad('acTrim', a0, a, c, c0, [0, 0], [d, 0], [d, 1], [0, 1], [-E.tx * h, hw, -E.tz * h]);
  B.quad('acTrim', b, b0, c0, c, [0, 0], [d, 0], [d, 1], [0, 1], [E.tx * h, hw, E.tz * h]);
}

function pilaster(B, E, u, w, y0, y1) { pilasterAB(B, E, u - w / 2, u + w / 2, y0, y1, 0.2); }
function pilasterAB(B, E, a, b, y0, y1, d) {
  B.boxE('acTrim', E, a - 0.06, b + 0.06, y0, y0 + 0.35, 0, d + 0.07, { bottom: false });  // base
  B.boxE('acTrim', E, a, b, y0 + 0.35, y1 - 0.42, 0, d, { top: false, bottom: false });     // shaft
  B.boxE('acTrim', E, a - 0.05, b + 0.05, y1 - 0.42, y1 - 0.25, 0, d + 0.05);               // necking
  B.boxE('acTrim', E, a - 0.13, b + 0.13, y1 - 0.25, y1, 0, d + 0.12);                      // capital
}

/** disc facing the frame normal at (u,y), depth d out of the wall. uvC: fixed uv (window atlas cell) */
function disc(B, m, E, u, y, r, d, n, uvC = null) {
  const nn = [E.nx, 0, E.nz], c = P3(E, u, y, d);
  for (let k = 0; k < n; k++) {
    const a0 = k * Math.PI * 2 / n, a1 = (k + 1) * Math.PI * 2 / n;
    const p0 = P3(E, u + r * Math.cos(a0), y + r * Math.sin(a0), d), p1 = P3(E, u + r * Math.cos(a1), y + r * Math.sin(a1), d);
    B.tri(m, c, p0, p1, uvC || [0, 0], uvC || [Math.cos(a0) * r, Math.sin(a0) * r], uvC || [Math.cos(a1) * r, Math.sin(a1) * r], nn);
    if (!uvC) B.quad(m, P3(E, u + r * Math.cos(a0), y + r * Math.sin(a0), 0), P3(E, u + r * Math.cos(a1), y + r * Math.sin(a1), 0), p1, p0, [0, 0], [1, 0], [1, d], [0, d], [E.tx * Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2), E.tz * Math.cos((a0 + a1) / 2)]);
  }
}

/** raking cornice pair on frame E from (u0,yb) to apex (uc, ya) to (u1,yb) */
function rake(B, E, u0, u1, yb, ya, d0, d1, th) {
  const uc = (u0 + u1) / 2;
  for (const [ua, ub] of [[u0, uc], [u1, uc]]) {
    const p0 = [ua, yb], p1 = [ub, ya];
    const du = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(du, dy);
    const dir = [E.tx * du / L, dy / L, E.tz * du / L];
    let up = [-E.tx * dy / L * Math.sign(du), Math.abs(du) / L, -E.tz * dy / L * Math.sign(du)];
    const mid = P3(E, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (d0 + d1) / 2);
    const c = [mid[0] + up[0] * th / 2, mid[1] + up[1] * th / 2, mid[2] + up[2] * th / 2];
    B.boxAxes('acTrim', c, dir, up, [E.nx, 0, E.nz], L / 2 + 0.12, th / 2, (d1 - d0) / 2);
  }
}

/** big pediment on frame E over u0..u1: tympanum (recessed), raking cornices (with dentils), sits on the band cornice */
function bigPediment(B, E, u0, u1, yb, ya, over, depth, tymp) {
  const uc = (u0 + u1) / 2, nn = [E.nx, 0, E.nz];
  const a = P3(E, u0 - over + 0.35, yb, 0.05), b = P3(E, u1 + over - 0.35, yb, 0.05), c = P3(E, uc, ya - 0.3, 0.05);
  B.tri(tymp, a, b, c, [u0, yb], [u1, yb], [uc, ya], nn);
  rake(B, E, u0 - over, u1 + over, yb, ya + 0.05, -0.1, 0.55, 0.42);
  rake(B, E, u0 - over + 0.2, u1 + over - 0.2, yb - 0.12, ya - 0.2, 0.05, 0.3, 0.2);
  void depth;
}

/** gable roof along axis 'u' (ridge parallel to u) or 'v'; centred on c (other axis), half-width hw, from s0..s1 */
function gable(B, axis, c, hw, s0, s1, ye, yr) {
  const P = (s, o, y) => { const [x, z] = axis === 'u' ? W(s, c + o) : W(c + o, s); return [x, y, z]; };
  for (const sgn of [-1, 1]) {
    const nrm = axis === 'u' ? [V[0] * sgn, 0, V[1] * sgn] : [U[0] * sgn, 0, U[1] * sgn];
    const k = (yr - ye) / hw, L = Math.hypot(1, k);
    const n = [nrm[0] * k / L, 1 / L, nrm[2] * k / L];
    B.quad('acCopper', P(s0, sgn * hw, ye), P(s1, sgn * hw, ye), P(s1, 0, yr), P(s0, 0, yr), [s0, 0], [s1, 0], [s1, hw * L], [s0, hw * L], n);
  }
  // standing-seam ribs
  const nr = Math.floor((s1 - s0) / 0.9);
  void nr;
}

function domeShell(B, m, x, z, yb, r, h, seg) {
  const prof = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push([Math.max(0.02, r * Math.cos(a)), yb + h * Math.sin(a)]); }
  B.lathe(m, x, z, prof, seg);
}

/** Orthodox-style copper cross: post + bar, oriented across the nave */
function cross(B, x, z, y0, h, cu, cv) {
  void cu; void cv;
  const E = { ax: x, az: z, tx: V[0], tz: V[1], nx: U[0], nz: U[1], L: 0 };
  B.boxE('acCopper', E, -0.05, 0.05, y0, y0 + h, -0.05, 0.05, { back: true });
  B.boxE('acCopper', E, -h * 0.28, h * 0.28, y0 + h * 0.62, y0 + h * 0.72, -0.05, 0.05, { back: true });
}

// =====================================================================================================
// west portico: loggia columns, entablature, pediment
// =====================================================================================================
function portico(B) {
  // loggia floor & ceiling
  const fl = WP([[PF, -LV4], [-HU, -LV4], [-HU, LV4], [PF, LV4]]);
  B.flat('acTrim', fl, 8.25);
  B.flat('acTrim', fl, 15.55, null, true);
  for (const dv of [-1.6, 1.6]) {
    const [x, z] = W(PF + 0.62, dv);
    B.box('acTrim', x, z, 1.25, 1.25, 8.25, 8.55, Math.atan2(U[0], U[1]));
    column(B, 'acTrim', x, z, 8.55, 15.55 - 8.55, 0.47, { order: 'ionic', face: [-U[0], -U[1]], seg: 14, plinth: false });
  }
  // entablature block (architrave / frieze / cornice) around the portico
  const pr = WP([[PF, -PV], [-HU, -PV], [-HU, PV], [PF, PV]]);
  B.prism('acBrick', pr, 15.95, 16.6, { top: false });
  B.band('acTrim', pr, 15.55, 15.95, 0.06, { top: false });
  dentils(B, pr, 16.42, 16.6, 0.14);
  B.band('acTrim', pr, 16.6, 16.8, 0.25);
  B.band('acTrim', pr, 16.8, 17.1, 0.6, { inset: 0.3 });
  B.flat('roof', pr, 17.05);
  // pediment: cream stone tympanum, raking cornices; base = the 17.1 cornice
  const E = EF([PF, -PV], [PF, PV]);
  bigPediment(B, E, 0, 2 * PV, 17.1, 19.15, 0.6, 0, 'acTrim');
  cross(B, ...W(PF - 0.1, 0), 19.45, 0.75, 0, 0);
}

/** west steps (14 risers, walkable), granite cheek walls, handrails, lift shelter; north stoop */
function steps(B, ctx) {
  const N = 14, rise = (FL - 0.15) / N, u0 = PF - 3.9, tread = 3.9 / N, hv = 5.3;
  for (let i = 0; i < N; i++) {
    const a = u0 + i * tread, y = 0.15 + rise * (i + 1);
    const p = WP([[a, -hv], [PF, -hv], [PF, hv], [a, hv]]);
    B.prism('granite', p, y - rise, y, { top: true, walls: true });
  }
  const polyS = WP([[u0, -hv], [PF + 0.02, -hv], [PF + 0.02, hv], [u0, hv]]);
  ctx.walkable.addFn(polyS, (x, z) => { const u = LU(x, z); const k = Math.min(N, Math.max(0, Math.ceil((u - u0) / tread - 1e-6))); return 0.15 + rise * k; });
  // cheek walls (sloped top) + handrails
  for (const s of [-1, 1]) {
    const va = s * hv, vb = s * (hv + 0.5);
    const yA = 0.95, yB = FL + 0.9;
    const P = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };
    const outN = [V[0] * s, 0, V[1] * s];
    B.quad('granite', P(u0, vb, 0), P(PF, vb, 0), P(PF, vb, yB), P(u0, vb, yA), [u0, 0], [PF, 0], [PF, yB], [u0, yA], outN);
    B.quad('granite', P(u0, va, 0), P(PF, va, 0), P(PF, va, yB), P(u0, va, yA), [u0, 0], [PF, 0], [PF, yB], [u0, yA], [-outN[0], 0, -outN[2]]);
    B.quad('granite', P(u0, va, yA), P(PF, va, yB), P(PF, vb, yB), P(u0, vb, yA), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
    B.quad('granite', P(u0, va, 0), P(u0, va, yA), P(u0, vb, yA), P(u0, vb, 0), [0, 0], [1, 0], [1, 1], [0, 1], [-U[0], 0, -U[1]]);
    ctx.colliders.addPolygon(WP([[u0, va], [PF, va], [PF, vb], [u0, vb]]), 0, 2.2);
  }
  for (const v of [-4.85, -1.65, 1.65, 4.85]) rail(B, u0 + 0.2, PF - 0.2, v, (u) => 0.15 + rise * Math.min(N, Math.ceil((u - u0) / tread)));
  // wheelchair lift shelter on the south side of the steps
  {
    const a = u0 + 0.3, b = PF - 0.1, v0 = hv + 0.6, v1 = 8.3;
    B.prism('dark', WP([[a, v0], [b, v0], [b, v1], [a, v1]]), 3.55, 3.8, { top: true, bottom: true });
    for (const [u, v] of [[a, v0], [a, v1], [b - 0.1, v1]]) B.box('dark', ...W(u + 0.05, v - 0.05 * Math.sign(v)), 0.08, 0.08, 0, 3.55);
    B.prism('granite', WP([[PF - 1.5, v0 + 0.3], [PF - 0.1, v0 + 0.3], [PF - 0.1, v1 - 0.3], [PF - 1.5, v1 - 0.3]]), 0, FL, { top: true });
    ctx.colliders.addPolygon(WP([[a, v0], [b, v0], [b, v1], [a, v1]]), 0, 3.8);
  }
  // north stoop: landing at the arm door, 14 steps descending west along the facade, white cheek wall
  {
    const vF = -AV, vO = -AV - 1.3, ua = -0.95, ub = 0.95, n = N, tr = 0.28, ue = ua - n * tr;
    B.prism('granite', WP([[ua, vO], [ub, vO], [ub, vF], [ua, vF]]), 0, FL, { top: true });
    for (let i = 0; i < n; i++) {
      const a = ue + i * tr, y = 0.15 + rise * (i + 1);
      B.prism('granite', WP([[a, vO], [ua, vO], [ua, vF], [a, vF]]), Math.max(0, y - rise), y, { top: true });
    }
    // parapet / cheek wall (white) on the outer side and around the landing
    const P = (u, v, y) => { const [x, z] = W(u, v); return [x, y, z]; };
    const vo2 = vO - 0.25, yA = 0.9, yB = FL + 0.9;
    B.quad('acTrim', P(ue, vo2, 0), P(ua, vo2, 0), P(ua, vo2, yB), P(ue, vo2, yA), [0, 0], [1, 0], [1, 1], [0, 1], [-V[0], 0, -V[1]]);
    B.quad('acTrim', P(ue, vo2, yA), P(ua, vo2, yB), P(ua, vO, yB), P(ue, vO, yA), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
    B.quad('acTrim', P(ue, vO, 0), P(ue, vO, yA), P(ue, vo2, yA), P(ue, vo2, 0), [0, 0], [1, 0], [1, 1], [0, 1], [-U[0], 0, -U[1]]);
    B.prism('acTrim', WP([[ua, vo2], [ub + 0.25, vo2], [ub + 0.25, vF], [ub, vF], [ub, vO], [ua, vO]]), 0, yB, { top: true });
    ctx.colliders.addPolygon(WP([[ue, vo2], [ub + 0.25, vo2], [ub + 0.25, vO], [ue, vO]]), 0, yB);
    ctx.walkable.addFlat(WP([[ua, vO], [ub, vO], [ub, vF], [ua, vF]]), FL);
    ctx.walkable.addFn(WP([[ue, vO], [ua, vO], [ua, vF], [ue, vF]]), (x, z) => { const u = LU(x, z); return 0.15 + rise * Math.min(n, Math.max(0, Math.ceil((u - ue) / tr - 1e-6))); });
  }
}

function rail(B, ua, ub, v, yf) {
  const h = 0.95, pts = [];
  for (let u = ua; u <= ub + 1e-6; u += (ub - ua) / 3) pts.push([u, yf(u) + h]);
  for (const [u, y] of pts) B.box('dark', ...W(u, v), 0.05, 0.05, y - h, y);
  const a = W(ua, v), b = W(ub, v), ya = yf(ua) + h, yb = yf(ub) + h;
  const dx = b[0] - a[0], dz = b[1] - a[1], dy = yb - ya, L = Math.hypot(dx, dy, dz);
  const dir = [dx / L, dy / L, dz / L], side = [V[0], 0, V[1]];
  const up = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]];
  const upn = up[1] < 0 ? up.map((q) => -q) : up;
  B.boxAxes('dark', [(a[0] + b[0]) / 2, (ya + yb) / 2, (a[1] + b[1]) / 2], dir, upn, side, L / 2, 0.025, 0.025);
}

/** dentil row under a cornice, along the outline of poly (world) */
function dentils(B, poly, y0, y1, out) {
  const p = cw(poly);
  for (let i = 0; i < p.length; i++) {
    const E = edgeFrame(p[i], p[(i + 1) % p.length]);
    const n = Math.floor(E.L / 0.3);
    for (let k = 0; k < n; k++) { const u = (k + 0.5) * E.L / n; B.boxE('acTrim', E, u - 0.07, u + 0.07, y0, y1, 0, out, { top: false }); }
  }
}

// =====================================================================================================
// site: lawns, arborvitae, trees, iron fence with brick gate posts
// =====================================================================================================
function site(B, ctx) {
  const FW = -22.0, FN = -18.4, FE = 21.3, FS = 22.0; // FE: west curb of Annunciation Rd (u≈29, 15 m wide)
  B.flat('lawn', WP([[FW, FN], [FE, FN], [FE, -AV], [FW, -AV]]), 0.16);
  B.flat('lawn', WP([[FW, -AV], [-HU, -AV], [-HU, -5.85], [FW, -5.85]]), 0.16);
  B.flat('lawn', WP([[EW, -AV], [FE, -AV], [FE, 16], [EW, 16]]), 0.16);
  B.flat('lawn', WP([[AH, -AV], [EW, -AV], [EW, -HV], [AH, -HV]]), 0.16);
  // arborvitae along the Ruggles St side
  const shrub = (u, v, h, r) => { const [x, z] = W(u, v); B.lathe('hedge', x, z, [[0.05, 0.16], [r, 0.16 + h * 0.2], [r * 0.85, 0.16 + h * 0.55], [0.05, 0.16 + h]], 7); };
  for (const u of [-9.6, -8.2, -6.6, 6.6, 8.2, 9.6]) shrub(u, -HV - 0.75, 2.1 + (u % 2) * 0.2, 0.45);
  for (const u of [-5.2, 2.2, 3.5, 4.8]) shrub(u, -AV - 0.8, 2.4, 0.5);
  for (const u of [-14.5, -12.5, 12.0, 14.0]) shrub(u, -HV - 0.75, 1.9, 0.45);
  // two large street trees on the NE corner of the lawn (Mapillary f0)
  // seasonal: trunk + crowns go to lib/handTrees.js (bare treekit model inside, crowns dropped in winter)
  const trees = [];
  const blob = (x, z, yc, rx, ry) => { // smooth ellipsoid crown, 16 segments
    const prof = []; for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + Math.PI * i / 8; prof.push([Math.max(0.02, rx * Math.cos(t)), yc + ry * Math.sin(t)]); }
    return latheCrown(x, z, prof, 16);
  };
  const tree = (u, v, h) => {
    const [x, z] = W(u, v);
    const [x2, z2] = W(u + 1.1, v - 0.8);
    trees.push({ x, y: 0.16, z, h: h * 0.94, w: 5.2, crowns: [blob(x, z, h * 0.66, 2.9, h * 0.3), blob(x2, z2, h * 0.58, 2.0, h * 0.22)], blossom: 0 });
    ctx.colliders.addCircle(x, z, 0.3, 0, 3);
  };
  tree(16.3, -17.2, 10.5); tree(20.2, -14.2, 11);
  // fence: 1.6 m spear pickets, rails, posts every 2.4 m
  const lines = [
    [[FW, -6.1], [FW, FN], [FE, FN], [FE, 16]],
    [[FW, 6.1], [FW, FS]],
  ];
  for (const ln of lines) {
    for (let i = 0; i < ln.length - 1; i++) {
      const E = EF(ln[i], ln[i + 1]);
      for (const [y0, y1] of [[0.25, 0.3], [1.42, 1.47]]) B.boxE('dark', E, 0, E.L, y0, y1, -0.015, 0.015, { ends: false, back: true });
      const k = Math.max(1, Math.round(E.L / 0.13));
      for (let j = 0; j <= k; j++) {
        const u = E.L * j / k, post = j % 18 === 0;
        const w = post ? 0.04 : 0.011;
        B.boxE('dark', E, u - w, u + w, 0.16, post ? 1.7 : 1.62, -w, w, { bottom: false, top: post, ends: true, back: true });
      }
    }
    ctx.colliders.addPolyline(WP(ln), 0, 1.6);
  }
  // low granite wall under the fence on the east side (raised lawn)
  { const E = EF([FE, FN], [FE, 16]); B.boxE('granite', E, 0, E.L, 0, 0.5, -0.18, 0.18, { back: true }); }
  // buff brick gate posts with stone cap and ball finial at the Parker St steps
  for (const s of [-1, 1]) {
    const [x, z] = W(FW, s * 6.2), rot = Math.atan2(U[0], U[1]);
    B.box('acBrick', x, z, 0.62, 0.62, 0, 1.95, rot);
    B.box('acTrim', x, z, 0.78, 0.78, 1.95, 2.12, rot);
    B.lathe('acTrim', x, z, [[0.12, 2.12], [0.1, 2.2], [0.2, 2.3], [0.21, 2.42], [0.12, 2.55], [0.02, 2.6]], 8);
    ctx.colliders.addBox(x, z, 0.62, 0.62, rot, 0, 2.1);
  }
  return trees;
}
