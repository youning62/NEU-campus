// Louis Prang St / Vancouver St buildings (Wentworth Institute of Technology residences), Fenway.
// Three OSM outlines, rebuilt from Mapillary street-level references (2017-2026) + BPDA massing:
//  * w29616550 "64 Louis Prang St" (BPDA BOS-DC0JW-SDXBD-7IHZW) = a row of five attached houses on the south side of
//    Louis Prang St from Vancouver St west to the public alley:
//      H1  corner house (3 st. + raised basement), flat 16.7 m Vancouver front with 5 window bays clustered at the
//          south end, painted white base, keystoned segmental heads, half-canted corner bay on Louis Prang;
//      H2  maroon-painted brick, canted bay; H1/H2 share a pair of arched doors;
//      H3  red-brown brick, canted bay + door;           H4 "66 LOUIS PRANG" red brick, canted bay + arched door;
//      H5  "68 LOUIS PRANG" 4 storeys, dark brown brick with tan keystones, canted corner bay on the alley corner,
//          18 m alley side with painted base and fire escape (BPDA 14.5-15 m; H1-H4 11.0-11.5 m).
//  * w29947325 7 Vancouver St (BPDA BOS-D9Y8C-5AAM0-ZGBYR, 13 m): narrow 2-bay brown brick house with a
//    rusticated limestone ground storey, pilastered entrance, round brick arches over the 2nd-floor windows,
//    balconette, heavy dark cornice.
//  * w29650869 (dormitory, 9-?? Vancouver St; no BPDA model): row of swell-front houses on the west side of Vancouver
//    St: flat S1 house + 1-storey storefront, bow pair, flat entrance pair, bow pair, flat entrance pair, N1 bow;
//    red-orange brick, cream lintels/sills, corbelled brick cornices, white sash windows, stoops.
// Spec + measurements: research/buildings/louis-prang-row/spec.md.
import { fenwayKit, yawTo } from './_kit/index.js';
import { footprintEdges } from '../../lib/facadeKit.js';
import { VKit, ribbon, flatPoly, signAtlas } from './_louis-prang-row/vkit.js';

export const meta = {
  name: 'Louis Prang St / Vancouver St buildings',
  zh: '路易斯·普朗街建筑群',
  region: 'fenway',
  sources: [
    'osm:w29616550', 'osm:w29947325', 'osm:w29650869',
    'bpda:BOS-DC0JW-SDXBD-7IHZW', 'bpda:BOS-D9Y8C-5AAM0-ZGBYR',
    'mapillary:2320198828831481', 'mapillary:1632866527810301', 'mapillary:935261423709948',
    'mapillary:780256772630806', 'mapillary:1512254814102105', 'mapillary:1136361479140893',
    'mapillary:1824670428843669', 'mapillary:1174478531803985', 'mapillary:461251091624929',
    'mapillary:1667772294812756', 'mapillary:1420094563614617', 'mapillary:1454701486127861',
    'mapillary:1041450871688481', 'mapillary:1870630054084997',
    'mapillary:2119359175385155', 'mapillary:1292159006389997', 'mapillary:1737391861436766',
    'mapillary:1022308684221127', 'mapillary:28862203253476476',
    'esri:world-imagery (reference only)', 'bpda:2023-ortho',
  ],
};
export const replaces = ['w29616550', 'w29947325', 'w29650869'];

// ------------------------------------------------------------------ palette (sampled, sunlit-equivalent tones)
const C = {
  H1: '#8e5646',        // corner house, red-brown brick
  H2: '#7b3a3c',        // maroon-painted brick
  H3: '#91583f',        // red-brown
  H4: '#9c5a46',        // 66 Louis Prang, red brick
  H5: '#6c4c43',        // 68 Louis Prang, dark brown brick
  REAR: '#87513f',
  DORM: '#a4705a',      // Vancouver St row, red-orange brick (sunlit #b08164 in 2026-11 pano)
  V7: '#6b4539',        // 7 Vancouver, dark brown brick
  STONE: '#b7ad9a',     // 7 Vancouver limestone
  STONE_D: '#a0957f',
  CREAM: '#d3c7ab',     // cream stone voussoirs / frieze (Louis Prang)
  LINTEL: '#e3d9c2',    // painted lintels / sills (Vancouver row)
  TAN: '#c2ae8c',       // 68 keystones
  WHITE: '#dcd9d0',     // painted bases
  GRANITE: '#8b8881',
  GREY: '#9a9893',
  CORNICE: '#3b322e',   // painted sheet-metal cornices
  FRAME_D: '#2c2724',
  FRAME_W: '#e6e4de',
  DOOR_D: '#1f1c1b',
  DOOR_RED: '#a8302a',
  DOOR_WHITE: '#e8e6e1',
  ROOF: '#4f4d4a',
  WOOD: '#5d554c',
  RAIL: '#1e1e1e',
  FASCIA: '#7b878e',
};

// ------------------------------------------------------------------ street frames
// Louis Prang St frontage of w29616550: u from the Vancouver corner westwards, d outward (north).
const LPA = [-603.5, 198.9], LPT = [-0.876529, -0.481348], LPO = [0.481348, -0.876529];
const LP = (u, d) => [LPA[0] + LPT[0] * u + LPO[0] * d, LPA[1] + LPT[1] * u + LPO[1] * d];
// Vancouver St frontage of w29650869: u from the south end northwards, d outward (east).
const DVA = [-636.5, 266.4], DVT = [0.414750, -0.909936], DVO = [0.909936, 0.414750];
const DV = (u, d) => [DVA[0] + DVT[0] * u + DVO[0] * d, DVA[1] + DVT[1] * u + DVO[1] * d];

// OSM rear outlines (kept as mapped)
const H_REAR = [[-610.7, 214.0], [-616.5, 211.4], [-618.2, 215.4], [-622.7, 214.1], [-617.8, 202.8], [-620.4, 202.2], [-624.3, 210.0],
  [-628.9, 208.5], [-624.0, 198.0], [-626.6, 196.8], [-630.5, 206.1], [-634.9, 204.1], [-634.6, 202.9]];
const P13 = [-641.0, 199.3], P14 = [-633.0, 182.7];
const D_REAR = [[-649.8, 256.3], [-653.4, 253.6], [-649.8, 249.4], [-641.7, 255.2], [-639.7, 252.6], [-648.3, 245.6], [-644.9, 241.0],
  [-646.4, 239.7], [-643.1, 235.3], [-634.4, 241.5], [-633.1, 237.9], [-642.3, 232.0], [-639.2, 227.4], [-640.2, 226.2], [-635.5, 220.2]];
const V7 = { a: [-617.3, 228.6], b: [-614.1, 222.3], c: [-628.6, 214.1], d: [-631.8, 220.4] };

// heights
const HT = { base: 1.0, top: 11.0 };            // H1-H4
const H5T = { base: 1.2, top: 14.3, par: 0.35 }; // H5
const DT = { base: 1.1, top: 11.0 };             // Vancouver row
const VT = { base: 1.0, g: 4.4, top: 12.4 };     // 7 Vancouver

// ------------------------------------------------------------------ Louis Prang front layout (u, d), east -> west
const BAY = 1.4, MAIN = 0.4;
const LP_PTS = [
  { u: 0, d: 0 }, { u: 1.45, d: 1.05 }, { u: 3.95, d: 1.05 }, { u: 4.6, d: MAIN },     // H1 half-canted corner bay
  { u: 9.1, d: MAIN }, { u: 10.15, d: BAY }, { u: 12.65, d: BAY }, { u: 13.7, d: MAIN }, // H1/H2 doors, H2 bay
  { u: 16.35, d: MAIN }, { u: 17.25, d: BAY }, { u: 19.15, d: BAY }, { u: 20.05, d: MAIN }, // H3 door + bay
  { u: 20.95, d: BAY }, { u: 22.85, d: BAY }, { u: 23.75, d: MAIN },                      // H4 bay
  { u: 26.6, d: MAIN },                                                                   // H4 / H5 party line
  { u: 29.4, d: MAIN }, { u: 30.54, d: BAY }, { u: 33.04, d: BAY }, { u: 33.66, d: 0 },   // H5 bay to the alley corner
];
const PARTY = 26.6;
const houseAt = (u) => (u < 6.85 ? 'H1' : u < 13.7 ? 'H2' : u < 20.05 ? 'H3' : u < PARTY ? 'H4' : 'H5');
const DOORS_LP = [
  { u: 5.65, h: 'H1', sign: 0 }, { u: 8.05, h: 'H2', sign: 0 }, { u: 15.0, h: 'H3', sign: 0 },
  { u: 25.8, h: 'H4', sign: 1 }, { u: 28.45, h: 'H5', sign: 2 },
];

// ------------------------------------------------------------------ Vancouver row layout (u from the south)
const D_BOWS = [[4.0, 8.15], [8.15, 12.3], [19.6, 23.8], [23.8, 28.0], [35.9, 39.78]];
const D_SAG = 1.1;
const D_DOORS = [
  { u: 2.2, col: C.DOOR_WHITE, surround: C.DOOR_RED, y: 0.45 },
  { u: 14.85, col: C.DOOR_RED, y: DT.base }, { u: 17.05, col: C.DOOR_D, y: DT.base },
  { u: 30.9, col: C.DOOR_RED, y: DT.base }, { u: 33.0, col: C.DOOR_WHITE, y: DT.base, sign: 3 },
];

export async function build(ctx) {
  const THREE = ctx.THREE;
  const K = fenwayKit(ctx);
  const kit = new VKit(ctx, { seed: 'louis-prang-row' });
  const bk = (role, col, kind = '') => kit.bucket(role, col, kind);
  const brick = (col) => bk('wall', col, 'brick');
  const plain = (col) => bk('trim', col);
  const metal = (col) => bk('frame', col);
  const signs = [];   // {F, u0, u1, y0, y1, w, i}
  const lamps = [];   // [x, y, z]

  // ---------------------------------------------------------------- generic helpers
  const frame = (a, b) => kit.frame(a, b);
  const win = (o) => ({ type: 'punched', recess: 0.14, frame: C.FRAME_D, glass: '#56646e', mullions: { v: 0, h: 1 }, sill_depth: 0.07, ...o });
  /** facade from a to b (a = left seen from outside), y0..y1 */
  const fac = (a, b, spec, y0, y1) => kit.facade(a, b, { lit: 0.38, ...spec }, { y0, y1 });
  const bays1 = (L, n = 1, first = 0, w = null) => ({ count: n, width: w || (L - 2 * first) / n, first_edge_x: first });
  /** thin paint/stone overlay strips on a facet between window holes (holes: [[u0,u1,y0,y1]]) */
  const paint = (F, b, y0, y1, holes, W = F.len, off = 0.012) => {
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      const cut = holes.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).sort((p, q) => p[0] - q[0]);
      let u = 0;
      for (const h of cut) { if (h[0] > u) kit.quad(F, b, 'n', u, h[0], ya, yb, 0, off); u = Math.max(u, h[1]); }
      if (u < W) kit.quad(F, b, 'n', u, W, ya, yb, 0, off);
    }
    kit.quad(F, b, 'u', 0, W, y1 - 0.001, y1, 0, off);
  };
  /** arched head for a rectangular opening: fills the upper corners with wall so the opening reads round-topped */
  const archFill = (F, b, uc, w, yTop, segs = 10) => {
    const r = w / 2, yc = yTop - r, N = [F.n[0], 0, F.n[1]];
    for (let k = 0; k < segs; k++) {
      const a0 = Math.PI * (k / segs), a1 = Math.PI * ((k + 1) / segs);
      const p = (a) => F.L(uc - Math.cos(a) * r, yc + Math.sin(a) * r, 0.004);
      const corner = k < segs / 2 ? F.L(uc - r, yTop, 0.004) : F.L(uc + r, yTop, 0.004);
      b.tri(corner, p(a1), p(a0), N, [0, 0], [0, 0], [0, 0]);
    }
  };
  /** voussoir ring (boxes on a semicircle / segment) */
  const voussoirs = (F, b, uc, r, yc, n, dep, sz, a0 = 0, a1 = Math.PI) => {
    for (let k = 0; k < n; k++) {
      const a = a0 + ((a1 - a0) * (k + 0.5)) / n, u = uc - Math.cos(a) * r, y = yc + Math.sin(a) * r;
      kit.fbox(F, b, u - sz / 2, u + sz / 2, y - sz / 2, y + sz / 2, 0, dep, 'nlrud');
    }
  };
  /** continuous arch ring (annulus r0..r1, semicircle centred uc,yc), face at w=dep + intrados soffit */
  const archBand = (F, b, uc, r0, r1, yc, dep, segs = 12) => {
    const N = [F.n[0], 0, F.n[1]];
    for (let k = 0; k < segs; k++) {
      const a0 = Math.PI * (k / segs), a1 = Math.PI * ((k + 1) / segs);
      const p = (a, r, w) => F.L(uc - Math.cos(a) * r, yc + Math.sin(a) * r, w);
      b.tri(p(a0, r0, dep), p(a1, r0, dep), p(a1, r1, dep), N, [0, 0], [1, 0], [1, 1]);
      b.tri(p(a0, r0, dep), p(a1, r1, dep), p(a0, r1, dep), N, [0, 0], [1, 1], [0, 1]);
      const am = (a0 + a1) / 2, ni = [Math.cos(am) * F.t[0], -Math.sin(am), Math.cos(am) * F.t[1]];
      b.tri(p(a0, r0, 0), p(a1, r0, 0), p(a1, r0, dep), ni, [0, 0], [1, 0], [1, 1]);
      b.tri(p(a0, r0, 0), p(a1, r0, dep), p(a0, r0, dep), ni, [0, 0], [1, 1], [0, 1]);
      const no = [-ni[0], -ni[1], -ni[2]];
      b.tri(p(a0, r1, 0), p(a1, r1, dep), p(a1, r1, 0), no, [0, 0], [1, 1], [1, 0]);
      b.tri(p(a0, r1, 0), p(a0, r1, dep), p(a1, r1, dep), no, [0, 0], [0, 1], [1, 1]);
    }
  };
  /** Louis Prang segmental-head decoration: brick arch band + cream "dotted" blocks + keystone */
  const lpHead = (F, uc, w, yh, wallCol, stone = C.CREAM) => {
    const s = plain(stone);
    kit.fbox(F, brick(wallCol), uc - w / 2 - 0.08, uc + w / 2 + 0.08, yh, yh + 0.26, 0, 0.025, 'nud');
    kit.fbox(F, s, uc - 0.11, uc + 0.11, yh - 0.02, yh + 0.36, 0, 0.06, 'nlrud');                  // keystone
    for (const f of [-0.5, -0.27, 0.27, 0.5]) kit.fbox(F, s, uc + f * w - 0.07, uc + f * w + 0.07, yh + 0.08, yh + 0.2, 0, 0.04, 'nlrud');
    kit.fbox(F, s, uc - w / 2 - 0.12, uc - w / 2 + 0.02, yh - 0.1, yh + 0.02, 0, 0.04, 'nlrud');      // springers
    kit.fbox(F, s, uc + w / 2 - 0.02, uc + w / 2 + 0.12, yh - 0.1, yh + 0.02, 0, 0.04, 'nlrud');
  };
  /** 68 Louis Prang: flat brick arch with tan keystone + end blocks */
  const h5Head = (F, uc, w, yh) => {
    const s = plain(C.TAN);
    kit.fbox(F, s, uc - 0.12, uc + 0.12, yh - 0.02, yh + 0.34, 0, 0.06, 'nlrud');
    kit.fbox(F, s, uc - w / 2 - 0.16, uc - w / 2 + 0.04, yh + 0.02, yh + 0.22, 0, 0.04, 'nlrud');
    kit.fbox(F, s, uc + w / 2 - 0.04, uc + w / 2 + 0.16, yh + 0.02, yh + 0.22, 0, 0.04, 'nlrud');
  };
  /** stoop: n risers up to height h, from the wall outward depth D, width u0..u1 in frame F (sidewalk at 0.15) */
  const stoop = (F, u0, u1, h, D, { landing = 0.7, rails = true, col = C.GRANITE } = {}) => {
    const n = Math.max(1, Math.round((h - 0.15) / 0.18)), rise = (h - 0.15) / n, run = (D - landing) / Math.max(1, n - 1);
    const s = plain(col), m = metal(C.RAIL);
    kit.fbox(F, s, u0, u1, 0, h, 0, landing, 'nlru');
    for (let k = 0; k < n - 1; k++) kit.fbox(F, s, u0, u1, 0, h - rise * (k + 1), landing + k * run, landing + (k + 1) * run, 'nlru');
    if (rails) {
      for (const u of [u0 + 0.05, u1 - 0.05]) {
        const yA = h + 0.9, yB = 0.15 + rise + 0.9, wA = landing, wB = D - run * 0.5;
        kit.fbox(F, m, u - 0.025, u + 0.025, h, yA, wA - 0.05, wA, 'nlrs');
        kit.fbox(F, m, u - 0.025, u + 0.025, 0.15, yB, wB - 0.05, wB, 'nlrs');
        const p = (w, y) => F.L(u, y, w);
        for (const sg of [1, -1]) {
          const N = [F.t[0] * sg, 0, F.t[1] * sg];
          m.tri(p(wA, yA - 0.05), p(wB, yB - 0.05), p(wB, yB + 0.01), N, [0, 0], [1, 0], [1, 1]);
          m.tri(p(wA, yA - 0.05), p(wB, yB + 0.01), p(wA, yA + 0.01), N, [0, 0], [1, 1], [0, 1]);
        }
        kit.fbox(F, m, u - 0.02, u + 0.02, yA - 0.04, yA + 0.01, 0, wA, 'nud');
      }
    }
    const P = (u, w) => { const p = F.L(u, 0, w); return [p[0], p[2]]; };
    const O = F.L(0, 0, 0);
    ctx.walkable.addFn([P(u0, 0), P(u1, 0), P(u1, D), P(u0, D)], (x, z) => {
      const w = (x - O[0]) * F.n[0] + (z - O[2]) * F.n[1];
      if (w <= landing) return h;
      const k = Math.min(n, Math.ceil((w - landing) / run - 1e-6));
      return Math.max(0.15, h - rise * k);
    });
  };

  // ================================================================= w29616550: Louis Prang row (H1..H5)
  const HCOL = { H1: C.H1, H2: C.H2, H3: C.H3, H4: C.H4, H5: C.H5 };
  const lpFloorsUp = [3.4, 3.3, 3.3];   // 1.0 -> 4.4 -> 7.7 -> 11.0
  const lpWin = (w) => win({ w, sill: 0.75, head: 2.9 });
  const lpUpperOv = (w) => ({ 1: { window: win({ w, sill: 0.7, head: 2.85 }) }, 2: { window: win({ w, sill: 0.8, head: 2.4 }) } });
  const h5FloorsUp = [3.2, 3.0, 3.0, 3.2, 0.7]; // 1.2 -> 4.4 -> 7.4 -> 10.4 -> 13.6 -> 14.3
  const h5Ov = (w) => ({ 0: { window: win({ w, sill: 0.75, head: 2.6 }) }, 4: { window: { type: 'none' } } });

  /** one front facet of an H house; kind = 'win' (n windows of width w) | 'blank' | 'door' (doors list in u) */
  const lpFacet = (p0, p1, house, { n = 1, w = 0.95, doors = [], paintBase = 0 } = {}) => {
    const a = LP(p0.u, p0.d), b = LP(p1.u, p1.d), F = frame(a, b), L = F.len, col = HCOL[house];
    const isH5 = house === 'H5', top = isH5 ? H5T.top : HT.top, base = isH5 ? H5T.base : HT.base;
    const wallSpec = { wall: { color: col, material: 'brick' }, trim: { color: isH5 ? C.TAN : C.CREAM } };
    const winsAt = [];
    if (doors.length) {
      // door piece: floor 0 runs from grade to the 2nd floor (door at grade + 1 step), windows above each door
      const ents = doors.map((d) => ({ x: d.x, w: 1.15, h: 3.25, type: 'door', recess: 0.45, glass: false, door: C.DOOR_D, steps: 0 }));
      const fl = isH5 ? [4.4, 3.0, 3.0, 3.2, 0.7] : [4.4, 3.3, 3.3];
      const ov = {};
      for (let k = 1; k < fl.length; k++) ov[k] = { window: win(isH5 ? { w: 0.9, sill: 0.6, head: 2.4 } : k === 1 ? { w: 0.9, sill: 0.7, head: 2.85 } : { w: 0.9, sill: 0.8, head: 2.4 }) };
      if (isH5) ov[4] = { window: { type: 'none' } };
      const bx = doors.map((d) => d.x);
      fac(a, b, { ...wallSpec, floor_heights: fl, base: { h: 0.45, color: C.GRANITE, depth: 0.05 },
        bays: { count: 1, width: 1.6, first_edge_x: bx[0] - 0.8 }, window: win({ w: 0.9 }), floor_overrides: ov, entrances: ents }, 0, top);
      return { F, doorsAt: bx, top };
    }
    // basement band (granite or painted) + upper floors
    const baseCol = paintBase ? C.WHITE : C.GRANITE;
    if (n > 0) {
      const bw = L / n;
      for (let k = 0; k < n; k++) winsAt.push(bw * (k + 0.5));
      fac(a, b, { wall: { color: baseCol, material: 'stucco' }, trim: { color: baseCol }, floor_heights: [base],
        bays: bays1(L, n), window: win({ w: Math.min(0.8, w), sill: 0.22, head: base - 0.2, mullions: { v: 0, h: 0 }, sill_depth: 0 }) }, 0, base);
      fac(a, b, { ...wallSpec, floor_heights: isH5 ? h5FloorsUp : lpFloorsUp, bays: bays1(L, n),
        window: isH5 ? win({ w, sill: 0.6, head: 2.4 }) : lpWin(w), floor_overrides: isH5 ? h5Ov(w) : lpUpperOv(w), lit: 0.4 }, base, top);
    } else {
      fac(a, b, { wall: { color: baseCol, material: 'stucco' }, window: { type: 'none' }, floor_heights: [base] }, 0, base);
      fac(a, b, { ...wallSpec, window: { type: 'none' }, floor_heights: [top - base] }, base, top);
    }
    return { F, winsAt, top, base, w };
  };

  // Front facets
  const lpFront = [];
  for (let i = 0; i < LP_PTS.length - 1; i++) {
    const p0 = LP_PTS[i], p1 = LP_PTS[i + 1], um = (p0.u + p1.u) / 2, house = houseAt(um);
    const len = Math.hypot(p1.u - p0.u, p1.d - p0.d), par = Math.abs(p1.d - p0.d) < 0.01;
    const ds = DOORS_LP.filter((d) => d.u > p0.u && d.u < p1.u && par && p0.d === MAIN);
    let r;
    const paintBase = house === 'H1' || house === 'H2';
    if (ds.length) {
      // split the flat at house party lines so each house keeps its own brick colour
      const cuts = [p0.u, ...[6.85, 13.7, PARTY].filter((c) => c > p0.u + 0.01 && c < p1.u - 0.01), p1.u];
      for (let k = 0; k < cuts.length - 1; k++) {
        const q0 = { u: cuts[k], d: MAIN }, q1 = { u: cuts[k + 1], d: MAIN }, hs = houseAt((cuts[k] + cuts[k + 1]) / 2);
        const dd = DOORS_LP.filter((d) => d.u > cuts[k] && d.u < cuts[k + 1]).map((d) => ({ ...d, x: d.u - cuts[k] }));
        if (!dd.length) { const rr = lpFacet(q0, q1, hs, { n: 0 }); lpFront.push({ ...rr, house: hs, q0, q1 }); continue; }
        // place each door + window column as its own narrow facet so the windows sit exactly above the doors
        let uu = cuts[k];
        for (const d of dd) {
          const ua = Math.max(uu, d.u - 0.8), ub = Math.min(cuts[k + 1], d.u + 0.8);
          if (ua > uu + 0.01) { const rr = lpFacet({ u: uu, d: MAIN }, { u: ua, d: MAIN }, hs, { n: 0, paintBase }); lpFront.push({ ...rr, house: hs }); }
          const rr = lpFacet({ u: ua, d: MAIN }, { u: ub, d: MAIN }, hs, { doors: [{ x: d.u - ua }] });
          lpFront.push({ ...rr, house: hs, door: d, ua });
          uu = ub;
        }
        if (cuts[k + 1] > uu + 0.01) { const rr = lpFacet({ u: uu, d: MAIN }, { u: cuts[k + 1], d: MAIN }, hs, { n: 0, paintBase }); lpFront.push({ ...rr, house: hs }); }
      }
      continue;
    }
    if (par && p0.d === MAIN) r = lpFacet(p0, p1, house, { n: 0, paintBase });                      // plain flat
    else if (len < 1.0) r = lpFacet(p0, p1, house, { n: 0, paintBase });                              // short return
    else if (par) r = lpFacet(p0, p1, house, { n: 1, w: house === 'H5' ? 1.05 : len > 2.2 ? 1.1 : 1.0, paintBase });   // bay front
    else r = lpFacet(p0, p1, house, { n: 1, w: house === 'H5' ? 0.62 : len > 1.7 ? 0.75 : 0.6, paintBase }); // canted side
    lpFront.push({ ...r, house });
  }
  // window head decorations (H1-H4: segmental heads floors 1-2; H5: keystones every floor) + painted bases
  for (const f of lpFront) {
    const { F, house } = f, col = HCOL[house];
    if (f.winsAt) {
      for (const uc of f.winsAt) {
        const w = f.w;
        if (house === 'H5') { for (const yh of [1.2 + 2.6, 4.4 + 2.4, 7.4 + 2.4, 10.4 + 2.4]) h5Head(F, uc, w, yh); }
        else { lpHead(F, uc, w, 1.0 + 2.9, col); lpHead(F, uc, w, 4.4 + 2.85, col); }
      }
      if (house === 'H1' || house === 'H2') paint(F, plain(C.WHITE), HT.base, 2.45, f.winsAt.map((uc) => [uc - f.w / 2, uc + f.w / 2, 1.75, 3.9]));
    }
    if (f.door) {
      // round-arched entry: semicircular head, 0.3 m cream stone surround (jambs + arch ring + keystone),
      // door recessed 0.45 m with an arched transom carrying the awning sign; shared stone stoop (Mapillary 935261423709948)
      const uc = f.door.u - f.ua, W = 1.15, r = W / 2, top = 3.25, yc = top - r;
      const sc = plain(house === 'H5' ? C.TAN : C.CREAM);
      archFill(F, brick(col), uc, W, top, 14);
      archBand(F, sc, uc, r, r + 0.3, yc, 0.07, 14);
      kit.fbox(F, sc, uc - r - 0.3, uc - r, 0.32, yc, 0, 0.07, 'nlr');
      kit.fbox(F, sc, uc + r, uc + r + 0.3, 0.32, yc, 0, 0.07, 'nlr');
      kit.fbox(F, sc, uc - r - 0.36, uc - r + 0.02, yc - 0.12, yc, 0, 0.1, 'nlrud');          // imposts
      kit.fbox(F, sc, uc + r - 0.02, uc + r + 0.36, yc - 0.12, yc, 0, 0.1, 'nlrud');
      kit.fbox(F, sc, uc - 0.13, uc + 0.13, top - 0.05, top + 0.36, 0, 0.11, 'nlrud');         // keystone
      kit.fbox(F, metal(C.DOOR_D), uc - r, uc + r, yc - 0.06, yc, -0.34, -0.3, 'nud');          // transom bar
      signs.push({ F, u0: uc - r + 0.02, u1: uc + r - 0.02, y0: yc, y1: top - 0.04, w: -0.31, i: f.door.sign, arch: true });
      if (house === 'H5') { for (const yh2 of [4.4 + 2.4, 7.4 + 2.4, 10.4 + 2.4]) h5Head(F, uc, 0.9, yh2); }
      else lpHead(F, uc, 0.9, 4.4 + 2.85, col);
      lamps.push(F.L(uc + r + 0.55, 3.0, 0.15));
      if (house === 'H1' || house === 'H2') paint(F, plain(C.WHITE), 0.45, 2.45, [[uc - r - 0.3, uc + r + 0.3, 0, 3.6]]);
    }
  }
  // stone stoops in front of the entries (shared by the paired 66/68 and H1/H2 doors)
  {
    const Fs = frame(LP(4.6, MAIN), LP(PARTY + 2.8, MAIN));
    for (const [ua, ub] of [[5.65 - 1.0, 8.05 + 1.0], [15.0 - 0.95, 15.0 + 0.95], [25.8 - 1.0, 28.45 + 1.0]]) {
      const u0 = ua - 4.6, u1 = ub - 4.6, s = plain(C.GRANITE);
      kit.fbox(Fs, s, u0, u1, 0, 0.32, 0, 0.55, 'nlru');
      kit.fbox(Fs, s, u0 - 0.1, u1 + 0.1, 0, 0.16, 0.55, 0.9, 'nlru');
      const P = (u, w) => { const p = Fs.L(u, 0, w); return [p[0], p[2]]; };
      ctx.walkable.addFlat([P(u0, 0), P(u1, 0), P(u1, 0.55), P(u0, 0.55)], 0.32);
    }
  }
  // continuous cream sill band at the H5 ground floor, frieze + cornices along the whole front
  const lpLine = (pts, d0 = 0) => pts.map((p) => LP(p.u, p.d + d0));
  {
    const ptsH = LP_PTS.filter((p) => p.u <= PARTY + 0.001);
    const lineH = lpLine(ptsH);
    ribbon(plain(C.CREAM), lineH, 10.25, 10.5, 0, 0.05);
    ribbon(metal(C.CORNICE), lineH, 10.62, 10.8, 0, 0.18);
    ribbon(metal(C.CORNICE), lineH, 10.8, 11.05, 0, 0.36);
    ribbon(metal(C.CORNICE), lineH, 11.05, 11.25, 0, 0.5);
    // modillion brackets under the cornice
    for (let i = 0; i < ptsH.length - 1; i++) {
      const a = LP(ptsH[i].u, ptsH[i].d), b = LP(ptsH[i + 1].u, ptsH[i + 1].d), F = frame(a, b);
      const n = Math.max(1, Math.round(F.len / 0.75));
      for (let k = 0; k <= n; k++) { const u = (F.len * k) / n; kit.fbox(F, metal(C.CORNICE), u - 0.05, u + 0.05, 10.5, 10.8, 0, 0.32, 'nlrd'); }
    }
    const ptsF = LP_PTS.filter((p) => p.u >= PARTY - 0.001);
    const line5 = lpLine([{ u: PARTY, d: MAIN }, ...ptsF.filter((p) => p.u > PARTY)]);
    ribbon(plain(C.TAN), lpLine([{ u: 29.25, d: MAIN }, ...ptsF.filter((p) => p.u > 29.25)]), 1.85, 1.95, 0, 0.08);   // stops at the 68 door surround
    ribbon(plain(C.TAN), [LP(PARTY, MAIN), LP(27.55, MAIN)], 1.85, 1.95, 0, 0.08);
    ribbon(plain(C.TAN), line5, 13.55, 13.7, 0, 0.06);
    ribbon(brick(C.H5), line5, 13.95, 14.1, 0, 0.08);
  }

  // Vancouver front of H1 (south end P0 = left seen from outside)
  {
    const a = H_REAR[0], b = LPA, F = frame(a, b), n = 5, bw = 2.12, x0 = 0.0;
    const bays = { count: n, width: bw, first_edge_x: x0 };
    fac(a, b, { wall: { color: C.WHITE, material: 'stucco' }, trim: { color: C.WHITE }, floor_heights: [HT.base], bays, window: win({ w: 0.75, sill: 0.22, head: 0.8, mullions: { v: 0, h: 0 }, sill_depth: 0 }) }, 0, HT.base);
    fac(a, b, { wall: { color: C.H1, material: 'brick' }, trim: { color: C.CREAM }, floor_heights: lpFloorsUp, bays, window: lpWin(0.9), floor_overrides: lpUpperOv(0.9) }, HT.base, HT.top);
    const cs = [];
    for (let k = 0; k < n; k++) { const uc = x0 + bw * (k + 0.5); cs.push(uc); lpHead(F, uc, 0.9, 1.0 + 2.9, C.H1); lpHead(F, uc, 0.9, 4.4 + 2.85, C.H1); }
    paint(F, plain(C.WHITE), HT.base, 2.45, cs.map((uc) => [uc - 0.45, uc + 0.45, 1.75, 3.9]));
    const line = [a, b];
    ribbon(plain(C.CREAM), line, 10.25, 10.5, 0, 0.05);
    ribbon(metal(C.CORNICE), line, 10.7, 11.0, 0, 0.25);
    ribbon(metal(C.CORNICE), line, 11.0, 11.2, 0, 0.38);
    lamps.push(F.L(12.5, 3.2, 0.15));
  }

  // H5 alley side (18.4 m, north end P14 = left seen from the alley): 7 window bays, painted base, fire escape
  {
    const a = P14, b = P13, F = frame(a, b), n = 7;
    const bays = { count: n, width: F.len / n, first_edge_x: 0 };
    fac(a, b, { wall: { color: C.WHITE, material: 'stucco' }, trim: { color: C.WHITE }, floor_heights: [H5T.base], bays, window: win({ w: 0.6, sill: 0.15, head: 0.95, type: 'arched', mullions: { v: 0, h: 0 }, sill_depth: 0 }) }, 0, H5T.base);
    fac(a, b, { wall: { color: C.H5, material: 'brick' }, trim: { color: C.TAN }, floor_heights: h5FloorsUp, bays, window: win({ w: 0.85, sill: 0.6, head: 2.4 }), floor_overrides: h5Ov(0.85) }, H5T.base, H5T.top);
    const cs = [];
    for (let k = 0; k < n; k++) { const uc = (F.len / n) * (k + 0.5); cs.push(uc); for (const yh of [1.2 + 2.6, 4.4 + 2.4, 7.4 + 2.4, 10.4 + 2.4]) h5Head(F, uc, 0.85, yh); }
    paint(F, plain(C.WHITE), H5T.base, 2.3, cs.map((uc) => [uc - 0.425, uc + 0.425, 1.95, 3.8]));
    ribbon(plain(C.TAN), [a, b], 13.55, 13.7, 0, 0.06);
    // fire escape over the two southern bays (platforms at floors 2-4 + stairs + drop ladder)
    const m = metal(C.RAIL), u0 = F.len - 5.0, u1 = F.len - 0.6, D = 1.0;
    for (const y of [4.4, 7.4, 10.4]) {
      kit.fbox(F, m, u0, u1, y - 0.06, y, 0, D, 'nlrud');
      kit.fbox(F, m, u0, u1, y + 0.95, y + 1.0, D - 0.04, D, 'nlrud');
      for (let u = u0; u <= u1 + 0.01; u += 0.25) kit.fbox(F, m, u - 0.012, u + 0.012, y, y + 0.95, D - 0.03, D - 0.01, 'n');
      kit.fbox(F, m, u0, u0 + 0.04, y + 0.95, y + 1.0, 0, D, 'lrud'); kit.fbox(F, m, u1 - 0.04, u1, y + 0.95, y + 1.0, 0, D, 'lrud');
    }
    const N = [0, 1, 0];
    for (const [ya, yb] of [[4.4, 7.4], [7.4, 10.4]]) {
      const pa = (u, y, w) => F.L(u, y, w);
      m.tri(pa(u1 - 0.2, ya, 0.2), pa(u0 + 0.6, yb, 0.2), pa(u0 + 0.6, yb, 0.75), N, [0, 0], [1, 0], [1, 1]);
      m.tri(pa(u1 - 0.2, ya, 0.2), pa(u0 + 0.6, yb, 0.75), pa(u1 - 0.2, ya, 0.75), N, [0, 0], [1, 1], [0, 1]);
    }
    kit.fbox(F, m, u1 - 0.6, u1 - 0.56, 2.0, 4.4, D - 0.2, D - 0.16, 'nlr'); kit.fbox(F, m, u1 - 0.16, u1 - 0.12, 2.0, 4.4, D - 0.2, D - 0.16, 'nlr');
    for (let y = 2.2; y < 4.4; y += 0.3) kit.fbox(F, m, u1 - 0.6, u1 - 0.12, y, y + 0.03, D - 0.2, D - 0.16, 'nu');
  }

  // rear / court walls + party wall of H5 above H4 + roofs
  const H14 = [LP(PARTY, MAIN), ...LP_PTS.filter((p) => p.u < PARTY).reverse().map((p) => LP(p.u, p.d)).slice(0, -1), LPA, ...H_REAR, LP(PARTY, -18.44)];
  // (LP_PTS reversed from the party line east to the corner; the corner LPA is P32)
  const H5R = [P14, ...LP_PTS.filter((p) => p.u > PARTY).reverse().slice(1).map((p) => LP(p.u, p.d)), LP(PARTY, MAIN), LP(PARTY, -18.44), P13];
  const rearSpec = (col, floors, base) => ({
    wall: { color: col, material: 'brick' }, trim: { color: C.CREAM }, floor_heights: floors,
    bays: { width: 2.9 }, window: win({ w: 0.8, sill: 0.75, head: 2.35, lintel: false }), parapet: { h: 0.35, coping: true },
    floor_overrides: { 0: { window: win({ w: 0.7, sill: 0.15, head: base - 0.15 }) } },
  });
  const near = (p, q, e = 0.3) => Math.hypot(p[0] - q[0], p[1] - q[1]) < e;
  const isFrontPt = (p, pts) => pts.some((q) => near(p, q, 0.05));
  const lpFrontPts = LP_PTS.map((p) => LP(p.u, p.d));
  for (const e of footprintEdges(H14)) {
    const fr = isFrontPt(e.a, lpFrontPts) && isFrontPt(e.b, lpFrontPts);
    if (fr) continue;
    if ((near(e.a, LPA) && near(e.b, H_REAR[0])) || (near(e.b, LPA) && near(e.a, H_REAR[0]))) continue;   // Vancouver front
    if (near(e.a, LP(PARTY, MAIN)) || near(e.b, LP(PARTY, MAIN))) continue;                                // party line
    if (e.len < 0.5) continue;
    fac(e.a, e.b, rearSpec(C.REAR, [HT.base, 3.4, 3.3, 3.3], HT.base), 0, HT.top);
  }
  for (const e of footprintEdges(H5R)) {
    const fr = isFrontPt(e.a, lpFrontPts) && isFrontPt(e.b, lpFrontPts);
    if (fr) continue;
    if ((near(e.a, P14) && near(e.b, P13)) || (near(e.a, P13) && near(e.b, P14))) continue;               // alley side done
    const party = (near(e.a, LP(PARTY, MAIN)) && near(e.b, LP(PARTY, -18.44))) || (near(e.b, LP(PARTY, MAIN)) && near(e.a, LP(PARTY, -18.44)));
    if (party) { fac(e.a, e.b, { wall: { color: C.H5, material: 'brick' }, window: { type: 'none' }, floor_heights: [H5T.top - HT.top], parapet: { h: H5T.par, coping: true } }, HT.top, H5T.top); continue; }
    fac(e.a, e.b, rearSpec(C.H5, [H5T.base, 3.2, 3.0, 3.0, 3.2], H5T.base), 0, H5T.top);
  }
  // H5 front parapet + coping (front facets end at the wall top)
  {
    const line = lpLine([{ u: PARTY, d: MAIN }, ...LP_PTS.filter((p) => p.u > PARTY)]);
    ribbon(brick(C.H5), line, H5T.top, H5T.top + H5T.par, -0.3, 0);
    ribbon(plain(C.GREY), line, H5T.top + H5T.par, H5T.top + H5T.par + 0.1, -0.35, 0.05);
    ribbon(brick(C.H5), [P14, P13], H5T.top, H5T.top + H5T.par, -0.3, 0);
    ribbon(plain(C.GREY), [P14, P13], H5T.top + H5T.par, H5T.top + H5T.par + 0.1, -0.35, 0.05);
  }
  const roofB = plain(C.ROOF);
  flatPoly(THREE, roofB, H14, HT.top + 0.02);
  flatPoly(THREE, roofB, H5R, H5T.top + 0.02);
  // rooftop: H5 stair bulkhead + hatch (BPDA 16.5 m), chimneys on the party walls of H1-H4
  const roofBox = (cx, cz, w, d, y0, y1, rot, col, kind = 'trim') => {
    const F = frame([cx - Math.cos(rot) * w / 2, cz - Math.sin(rot) * w / 2], [cx + Math.cos(rot) * w / 2, cz + Math.sin(rot) * w / 2]);
    kit.fbox(F, kind === 'brick' ? brick(col) : plain(col), 0, w, y0, y1, -d / 2, d / 2, 'nslrud');
  };
  const rotLP = Math.atan2(LPT[1], LPT[0]);
  roofBox(-631.0, 191.4, 2.6, 2.2, H5T.top, 16.5, rotLP, C.H5, 'brick');
  roofBox(-631.0, 191.4, 2.8, 2.4, 16.5, 16.62, rotLP, C.GREY);
  roofBox(-634.8, 197.2, 1.2, 1.2, H5T.top, 15.2, rotLP, C.GREY);
  for (const u of [6.85, 13.7, 20.05]) {
    const p = LP(u, -1.2);
    roofBox(p[0], p[1], 0.55, 1.1, HT.top, 12.4, rotLP + Math.PI / 2, C.REAR, 'brick');
    roofBox(p[0], p[1], 0.65, 1.2, 12.4, 12.5, rotLP + Math.PI / 2, C.GREY);
  }
  // wooden rear porches on H1's south wall (seen from Vancouver St through the gap to 7 Vancouver)
  {
    const a = H_REAR[0], b = H_REAR[1], F = frame(b, a);  // outward = south
    const wd = plain(C.WOOD);
    for (const y of [1.0, 4.4, 7.7]) {
      kit.fbox(F, wd, F.len - 3.2, F.len - 0.2, y - 0.15, y, 0, 2.0, 'nlrud');
      kit.fbox(F, wd, F.len - 3.2, F.len - 0.2, y + 0.95, y + 1.05, 1.92, 2.0, 'nlrud');
      for (let u = F.len - 3.2; u <= F.len - 0.19; u += 0.18) kit.fbox(F, wd, u - 0.025, u + 0.025, y, y + 0.95, 1.94, 1.98, 'nlr');
      kit.fbox(F, wd, F.len - 3.2, F.len - 3.12, y, y + 1.05, 0, 2.0, 'nlr');
    }
    for (const u of [F.len - 3.2, F.len - 0.28]) kit.fbox(F, wd, u, u + 0.08, 0, 10.0, 1.9, 2.0, 'nlr');
    kit.fbox(F, wd, F.len - 3.25, F.len - 0.15, 10.0, 10.15, 0, 2.1, 'nlrud');
  }

  // ================================================================= w29947325: 7 Vancouver St
  {
    const a = V7.a, b = V7.b, F = frame(a, b), L = F.len;   // 7.07 m, south bay window / north bay entrance
    const xS = 1.9, xN = 5.05, uSplit = 3.5;
    const pS = (u) => { const p = F.L(u, 0, 0); return [p[0], p[2]]; };
    const stone = { color: C.STONE_D, material: 'stucco' };
    const winV = (o) => win({ frame: C.FRAME_D, ...o });
    // south bay
    fac(pS(0), pS(uSplit), { wall: { color: C.GREY, material: 'stucco' }, floor_heights: [VT.base], bays: { count: 1, width: 1.2, first_edge_x: xS - 0.6 }, window: winV({ w: 0.9, sill: 0.2, head: 0.8, mullions: { v: 0, h: 0 }, sill_depth: 0 }) }, 0, VT.base);
    fac(pS(0), pS(uSplit), { wall: stone, trim: { color: C.STONE }, floor_heights: [VT.g - VT.base], bays: { count: 1, width: 1.2, first_edge_x: xS - 0.6 }, window: winV({ w: 1.0, sill: 0.8, head: 2.7, sill_depth: 0.09 }) }, VT.base, VT.g);
    // north bay with entrance (floor 0 = grade .. 4.4)
    fac(pS(uSplit), pS(L), { wall: stone, trim: { color: C.STONE }, floor_heights: [VT.g], window: { type: 'none' },
      entrances: [{ x: xN - uSplit, w: 1.3, h: 3.0, type: 'door', recess: 0.35, glass: false, door: C.DOOR_D, steps: 2, step_color: C.GRANITE }] }, 0, VT.g);
    // rustication courses over the stone storey (front)
    const st = plain(C.STONE);
    for (let y = VT.base + 0.05; y < VT.g - 0.2; y += 0.46) {
      for (const [ua, ub] of [[0, xS - 0.62], [xS + 0.62, uSplit], [uSplit, xN - 0.65 - 0.5], [xN + 0.65 + 0.5, L]]) if (ub > ua + 0.05) kit.fbox(F, st, ua, ub, y, y + 0.4, 0, 0.035, 'nud');
      if (y > VT.base + 2.7 || y < VT.base + 0.7) kit.fbox(F, st, xS - 0.62, xS + 0.62, y, y + 0.4, 0, 0.035, 'nud');
    }
    // pilasters + entablature around the door, balconette above
    kit.fbox(F, st, xN - 1.15, xN - 0.68, 0, 3.75, 0, 0.26, 'nlru');
    kit.fbox(F, st, xN + 0.68, xN + 1.15, 0, 3.75, 0, 0.26, 'nlru');
    kit.fbox(F, st, xN - 1.3, xN + 1.3, 3.75, 4.45, 0, 0.34, 'nlrud');
    signs.push({ F, u0: xN - 0.6, u1: xN + 0.6, y0: 2.35, y1: 2.95, w: -0.3, i: 3 });
    lamps.push(F.L(xN + 0.9, 3.3, 0.3));
    const m = metal(C.RAIL);
    kit.fbox(F, m, xN - 1.25, xN + 1.25, 5.35, 5.42, 0.05, 0.4, 'nlrud');
    for (let u = xN - 1.2; u <= xN + 1.21; u += 0.12) kit.fbox(F, m, u - 0.012, u + 0.012, 4.45, 5.35, 0.36, 0.38, 'n');
    // upper floors (brick): tall 2nd-floor windows under round brick arches, 3rd-floor windows, frieze zone
    const bw = xN - xS;
    fac(a, b, { wall: { color: C.V7, material: 'brick' }, trim: { color: C.STONE }, floor_heights: [3.7, 3.4, VT.top - 11.5],
      bays: { count: 2, width: bw, first_edge_x: xS - bw / 2 }, window: winV({ w: 1.1, sill: 0.55, head: 3.0, mullions: { v: 0, h: 1 } }),
      floor_overrides: { 1: { window: winV({ w: 1.0, sill: 0.6, head: 2.5 }) }, 2: { window: { type: 'none' } } } }, VT.g, VT.top);
  }

  // ================================================================= w29650869: Vancouver St row (dormitory)
  // front polyline (u increasing = south -> north), bows as 7-facet arcs with 3 window facets
  const bowPts = (u0, u1, s, fw = 1.0) => {
    const c = u1 - u0, R = (c * c / 4 + s * s) / (2 * s), phi = Math.asin(c / 2 / R), uc = (u0 + u1) / 2, dc = s - R;
    const om = 2 * Math.asin(Math.min(0.99, fw / 2 / R)), be = Math.max(0.04, (2 * phi - 3 * om) / 4);
    const scale = (2 * phi) / (3 * om + 4 * be);
    const ang = [be, om, be, om, be, om, be].map((x) => x * scale);
    const pts = []; let th = -phi;
    pts.push({ u: u0, d: 0, w: false });
    for (let k = 0; k < 7; k++) { th += ang[k]; pts.push({ u: uc + R * Math.sin(th), d: dc + R * Math.cos(th), w: k % 2 === 1 }); }
    pts[pts.length - 1] = { u: u1, d: 0, w: false };
    return pts;   // pts[i].w = facet (i-1 -> i) carries windows
  };
  const DPTS = [{ u: 0, d: 0, w: false }];
  for (const [u0, u1] of D_BOWS) {
    const last = DPTS[DPTS.length - 1];
    if (u0 > last.u + 0.01) DPTS.push({ u: u0, d: 0, w: false, flat: true });
    DPTS.push(...bowPts(u0, u1, D_SAG).slice(1));
  }
  const dWin = (o) => win({ frame: C.FRAME_W, glass: '#5a6872', lintel: true, sill_depth: 0.08, ...o });
  const dUpFl = [3.3, 2.9, 2.9, DT.top - DT.base - 9.1];
  const dOv = (w) => ({ 1: { window: dWin({ w, sill: 0.7, head: 2.4 }) }, 2: { window: dWin({ w, sill: 0.6, head: 2.3 }) }, 3: { window: { type: 'none' } } });
  const dSpec = { wall: { color: C.DORM, material: 'brick' }, trim: { color: C.LINTEL } };
  for (let i = 0; i < DPTS.length - 1; i++) {
    const p0 = DPTS[i], p1 = DPTS[i + 1], a = DV(p0.u, p0.d), b = DV(p1.u, p1.d), F = frame(a, b), L = F.len;
    const inN1 = p0.u >= 35.85;
    const baseCol = inN1 ? C.WHITE : C.DORM;
    const baseSpec = inN1 ? { wall: { color: C.WHITE, material: 'stucco' }, trim: { color: C.WHITE } } : dSpec;
    const flat = Math.abs(p1.d) < 0.01 && Math.abs(p0.d) < 0.01;
    const ds = D_DOORS.filter((d) => flat && d.u > p0.u && d.u < p1.u);
    if (flat && ds.length) {
      if (ds[0].y < DT.base) {
        // S1: door near grade -> split into [blank | door column | blank]
        const d = ds[0], ua = d.u - 0.8, ub = d.u + 0.8;
        const P = (u) => DV(u, 0);
        fac(P(p0.u), P(ua), { ...dSpec, window: { type: 'none' }, floor_heights: [DT.top] }, 0, DT.top);
        fac(P(ub), P(p1.u), { ...dSpec, window: { type: 'none' }, floor_heights: [DT.top] }, 0, DT.top);
        fac(P(ua), P(ub), { ...dSpec, floor_heights: [DT.base + 3.3 - d.y, 2.9, 2.9, DT.top - DT.base - 9.1], bays: bays1(1.6, 1), window: dWin({ w: 0.95 }),
          floor_overrides: dOv(0.95), entrances: [{ x: 0.8, w: 1.15, h: 2.75, type: 'door', recess: 0.3, glass: false, door: d.col, steps: 0 }] }, d.y, DT.top);
        kit.fbox(frame(P(ua), P(ub)), plain(C.GRANITE), 0, 1.6, 0, d.y, 0, 0.02, 'n');
        const Fd = frame(P(ua), P(ub));
        archFill(Fd, brick(C.DORM), 0.8, 1.15, d.y + 2.75);
        // painted red arched surround
        voussoirs(Fd, plain(d.surround), 0.8, 0.7, d.y + 2.75 - 0.575, 9, 0.04, 0.2);
        kit.fbox(Fd, plain(d.surround), 0.08, 0.2, d.y, d.y + 2.2, 0, 0.04, 'nlr'); kit.fbox(Fd, plain(d.surround), 1.4, 1.52, d.y, d.y + 2.2, 0, 0.04, 'nlr');
        stoop(Fd, 0.1, 1.5, d.y, 0.9, { rails: false });
        lamps.push(Fd.L(1.45, d.y + 2.3, 0.12));
        continue;
      }
      // flat entrance pair: basement band + upper floors with doors; windows above each door
      const xs = ds.map((d) => d.u - p0.u);
      fac(a, b, { ...dSpec, window: { type: 'none' }, floor_heights: [DT.base] }, 0, DT.base);
      // windows above the doors: emulate with a 2-bay layout centred on the doors
      const bw = xs[1] - xs[0], x0 = xs[0] - bw / 2;
      fac(a, b, { ...dSpec, floor_heights: dUpFl, bays: { count: 2, width: bw, first_edge_x: x0 }, window: dWin({ w: 0.95 }), floor_overrides: dOv(0.95),
        entrances: ds.map((d) => ({ x: d.u - p0.u, w: 1.1, h: 2.7, type: 'door', recess: 0.3, glass: false, door: d.col })) }, DT.base, DT.top);
      for (const d of ds) {
        const x = d.u - p0.u;
        archFill(F, brick(C.DORM), x, 1.1, DT.base + 2.7);
        voussoirs(F, plain(C.LINTEL), x, 0.66, DT.base + 2.7 - 0.55, 7, 0.04, 0.15);
        kit.fbox(F, plain(C.LINTEL), x - 0.12, x + 0.12, DT.base + 2.72, DT.base + 3.08, 0, 0.06, 'nlrud');
        if (d.sign != null) signs.push({ F, u0: x + 0.62, u1: x + 1.42, y0: DT.base + 2.75, y1: DT.base + 3.15, w: 0.08, i: 0 });
        lamps.push(F.L(x, DT.base + 2.95, 0.14));
      }
      stoop(F, xs[0] - 0.75, xs[1] + 0.75, DT.base, 2.0);
      // fire escape balconies over the north entrance pair (Mapillary 1022308684221127)
      if (p0.u > 27) {
        const m = metal(C.RAIL), u0 = xs[0] - 0.7, u1 = xs[1] + 0.7;
        for (const y of [4.4, 7.3]) {
          kit.fbox(F, m, u0, u1, y - 0.05, y, 0, 0.85, 'nlrud');
          kit.fbox(F, m, u0, u1, y + 0.9, y + 0.95, 0.81, 0.85, 'nlrud');
          for (let u = u0; u <= u1 + 0.01; u += 0.3) kit.fbox(F, m, u - 0.012, u + 0.012, y, y + 0.9, 0.82, 0.84, 'n');
        }
      }
      continue;
    }
    if (flat) {   // blank flat (between bows / end walls)
      const n = L > 3.0 ? Math.floor(L / 3.2) : 0;
      fac(a, b, { ...baseSpec, floor_heights: [DT.base], bays: bays1(L, Math.max(1, n)), window: n ? dWin({ w: 0.75, sill: 0.25, head: 0.85, lintel: false, sill_depth: 0 }) : { type: 'none' } }, 0, DT.base);
      fac(a, b, { ...dSpec, floor_heights: dUpFl, bays: bays1(L, Math.max(1, n)), window: n ? dWin({ w: 0.95, sill: 0.8, head: 2.6 }) : { type: 'none' }, floor_overrides: n ? dOv(0.95) : { 3: { window: { type: 'none' } } } }, DT.base, DT.top);
      continue;
    }
    // bow facet
    const hasW = p1.w;
    fac(a, b, { ...baseSpec, floor_heights: [DT.base], bays: bays1(L, 1), window: hasW ? dWin({ w: 0.62, sill: 0.25, head: 0.85, lintel: false, sill_depth: 0 }) : { type: 'none' } }, 0, DT.base);
    fac(a, b, { ...dSpec, floor_heights: dUpFl, bays: bays1(L, 1), window: hasW ? dWin({ w: Math.min(0.85, L - 0.12), sill: 0.8, head: 2.6 }) : { type: 'none' },
      floor_overrides: hasW ? dOv(Math.min(0.85, L - 0.12)) : { 3: { window: { type: 'none' } } } }, DT.base, DT.top);
  }
  // corbelled brick cornice + dark cap + cream water table along the whole Vancouver row front
  {
    const line = DPTS.map((p) => DV(p.u, p.d));
    ribbon(brick(C.DORM), line, 10.2, 10.38, 0, 0.07);
    ribbon(brick(C.DORM), line, 10.38, 10.56, 0, 0.14);
    ribbon(brick(C.DORM), line, 10.56, 10.82, 0, 0.21);
    for (let i = 0; i < DPTS.length - 1; i++) {   // dentils
      const F = frame(DV(DPTS[i].u, DPTS[i].d), DV(DPTS[i + 1].u, DPTS[i + 1].d)), n = Math.max(1, Math.round(F.len / 0.32));
      for (let k = 0; k < n; k++) { const u = (F.len * (k + 0.5)) / n; kit.fbox(F, brick(C.DORM), u - 0.09, u + 0.09, 10.0, 10.2, 0, 0.1, 'nlrd'); }
    }
    ribbon(metal(C.CORNICE), line, 10.82, 11.0, 0, 0.3);
    ribbon(plain(C.LINTEL), line, DT.base - 0.1, DT.base + 0.04, 0, 0.06);
  }
  // storefront addition in front of S1 / S2 (1 storey, brick base, glass, sign fascia)
  {
    const u0 = 3.2, u1 = 7.6, D = 2.6, H = 2.75;
    const a = DV(u0, D), b = DV(u1, D), F = frame(a, b);   // front face
    const fb = brick(C.DORM), g = bk('glassLit', '#5a6872'), m = metal(C.FRAME_D), fs = plain(C.FASCIA);
    kit.fbox(F, fb, 0, F.len, 0, 0.9, -D, 0, 'nlr');
    kit.quad(F, g, 'n', 0.6, F.len, 0.9, 2.05, -0.06, -0.06);
    for (const u of [0.6, 1.7, 2.6, 3.5, F.len - 0.04]) kit.fbox(F, m, u - 0.04, u + 0.04, 0.9, 2.05, -0.08, -0.02, 'nlr');
    kit.quad(F, g, 'n', 0.0, 0.6, 0.15, 2.05, -0.1, -0.1);      // door
    kit.fbox(F, m, 0, 0.06, 0.15, 2.05, -0.12, -0.05, 'nlr');
    // side faces glazed above the brick base
    const Fl = frame(DV(u0, 0), DV(u0, D)), Fr = frame(DV(u1, D), DV(u1, 0));
    for (const Fx of [Fl, Fr]) { kit.fbox(Fx, fb, 0, Fx.len, 0, 0.9, -0.3, 0, 'n'); kit.quad(Fx, g, 'n', 0.2, Fx.len - 0.1, 0.9, 2.05, -0.06, -0.06); kit.fbox(Fx, fs, 0, Fx.len, 2.05, H, -0.3, 0.06, 'n'); }
    kit.fbox(F, fs, -0.06, F.len + 0.06, 2.05, H, -0.1, 0.06, 'nlrud');
    const roof = [DV(u0, 0), DV(u0, D), DV(u1, D), DV(u1, 0)];
    flatPoly(THREE, plain(C.ROOF), roof, H + 0.005);
    ctx.colliders.addPolygon(roof, 0, H);
  }
  // rear / side walls of the row + roof
  const DRING = [DVA, ...D_REAR, DV(39.78, 0), ...DPTS.slice(1, -1).reverse().map((p) => DV(p.u, p.d))];
  {
    const frontPts = DPTS.map((p) => DV(p.u, p.d));
    for (const e of footprintEdges(DRING)) {
      if (isFrontPt(e.a, frontPts) && isFrontPt(e.b, frontPts)) continue;
      if (e.len < 0.5) continue;
      fac(e.a, e.b, rearSpec(C.REAR, [DT.base, 3.3, 2.9, 2.9], DT.base), 0, DT.top - 0.3);
    }
    flatPoly(THREE, plain('#a9a7a1'), DRING, DT.top - 0.28);   // light membrane roofs (BPDA 2023 ortho)
    // chimneys / roof hatches on the house party walls
    const rotD = Math.atan2(DVT[1], DVT[0]);
    for (const u of [4.0, 12.3, 19.6, 28.0, 35.9]) { const p = DV(u, -1.5); roofBox(p[0], p[1], 0.6, 1.2, DT.top - 0.3, 12.2, rotD, C.DORM, 'brick'); }
    for (const u of [9, 24, 33]) { const p = DV(u, -7); roofBox(p[0], p[1], 0.9, 0.9, DT.top - 0.3, DT.top + 0.35, rotD, C.GREY); }
  }

  // 7 Vancouver upper storeys, side walls, cornice, roof (after the dorm so `rearSpec` etc. exist)
  {
    const a = V7.a, b = V7.b, F = frame(a, b), xS = 1.9, xN = 5.05;
    const st = plain(C.STONE), wb = brick(C.V7);
    for (const xc of [xS, xN]) {
      const w = 1.1, yb = VT.g + 3.0, r = w / 2 + 0.12, yc = yb + 0.08;
      { const tb = brick('#4e2f26'), N = [F.n[0], 0, F.n[1]], c0 = F.L(xc, yc, 0.012);        // dark tympanum half-disc
        for (let k = 0; k < 14; k++) { const q = (a) => F.L(xc - Math.cos(a) * r, yc + Math.sin(a) * r, 0.012); tb.tri(c0, q(Math.PI * k / 14), q(Math.PI * (k + 1) / 14), N, [0, 0], [1, 0], [1, 1]); }
        kit.fbox(F, tb, xc - r, xc + r, yc - 0.08, yc, 0, 0.012, 'n'); }
      archBand(F, brick('#57352b'), xc, r, r + 0.23, yc, 0.05, 14);                // inner course
      archBand(F, brick('#4a2c23'), xc, r + 0.23, r + 0.46, yc, 0.09, 14);         // outer course
      kit.fbox(F, st, xc - 0.13, xc + 0.13, yc + r - 0.05, yc + r + 0.4, 0, 0.09, 'nlrud');
      kit.fbox(F, st, xc - r - 0.3, xc - r + 0.05, yc - 0.12, yc + 0.06, 0, 0.08, 'nlrud');
      kit.fbox(F, st, xc + r - 0.05, xc + r + 0.3, yc - 0.12, yc + 0.06, 0, 0.08, 'nlrud');
      kit.fbox(F, st, xc - 0.6, xc + 0.6, 8.1 + 3.1 - 0.0, 8.1 + 3.32, 0, 0.05, 'nlrd');
    }
    // frieze + heavy dark cornice with modillions, returning on the sides
    const fl = [V7.a, V7.b];
    ribbon(plain(C.STONE), fl, 11.55, 11.75, 0, 0.06);
    ribbon(metal(C.CORNICE), fl, 12.0, 12.4, 0, 0.3);
    ribbon(metal(C.CORNICE), fl, 12.4, 12.85, 0, 0.62);
    for (let k = 0; k <= 12; k++) { const u = (F.len * k) / 12; kit.fbox(F, metal(C.CORNICE), u - 0.06, u + 0.06, 11.8, 12.4, 0, 0.5, 'nlrd'); }
    // side walls
    const sideSpec = (n) => ({ wall: { color: C.V7, material: 'brick' }, trim: { color: C.STONE }, floor_heights: [VT.base, 3.4, 3.7, 3.4],
      bays: { count: n }, window: win({ w: 0.9, sill: 0.7, head: 2.5, lintel: true }), floor_overrides: { 0: { window: win({ w: 0.7, sill: 0.15, head: 0.8 }) } }, parapet: { h: 0.4, coping: true } });
    fac(V7.b, V7.c, sideSpec(5), 0, VT.top);
    fac(V7.c, V7.d, sideSpec(2), 0, VT.top);
    fac(V7.d, V7.a, sideSpec(4), 0, VT.top);
    ribbon(brick(C.V7), fl, VT.top, VT.top + 0.4, -0.3, 0);
    flatPoly(THREE, roofB, [V7.a, V7.b, V7.c, V7.d], VT.top + 0.02);
    roofBox((V7.c[0] + V7.d[0]) / 2 + 3, (V7.c[1] + V7.d[1]) / 2 + 0.5, 1.4, 1.6, VT.top, 14.4, Math.atan2(V7.c[1] - V7.b[1], V7.c[0] - V7.b[0]), C.V7, 'brick');
    ctx.colliders.addPolygon([V7.a, V7.b, V7.c, V7.d], 0, VT.top + 0.4);
  }

  // ---------------------------------------------------------------- signs (one atlas mesh) + lamps (one glow mesh)
  const atlas = signAtlas(THREE, [
    { title: 'WENTWORTH', sub: 'INSTITUTE OF TECHNOLOGY' },
    { title: '66 LOUIS PRANG', sub: 'WENTWORTH' },
    { title: '68 LOUIS PRANG', sub: 'WENTWORTH' },
    { title: '7 VANCOUVER', sub: 'Wentworth', stripe: false },
  ]);
  {
    const P = [], N = [], U = [];
    for (const s of signs) {
      const { F } = s, [v0, v1] = atlas.uv(s.i);
      const q = [F.L(s.u0, s.y0, s.w), F.L(s.u1, s.y0, s.w), F.L(s.u1, s.y1, s.w), F.L(s.u0, s.y1, s.w)];
      const uv = [[0, v0], [1, v0], [1, v1], [0, v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); N.push(F.n[0], 0, F.n[1]); U.push(...uv[k]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    const mesh = new THREE.Mesh(g, atlas.material); mesh.name = 'fenway:louis-prang-row:signs';
    mesh.matrixAutoUpdate = false; mesh.updateMatrix(); ctx.scene.add(mesh);
  }
  {
    const gs = lamps.map(([x, y, z]) => { const g = new THREE.BoxGeometry(0.16, 0.22, 0.16); g.translate(x, y, z); return g; });
    const merged = mergeBoxes(THREE, gs);
    const mesh = new THREE.Mesh(merged, K.M.glow); mesh.name = 'fenway:louis-prang-row:lamps';
    mesh.matrixAutoUpdate = false; mesh.updateMatrix(); ctx.scene.add(mesh);
  }

  // ---------------------------------------------------------------- flush + budget log
  const meshes = kit.flushV();
  let tris = 0; const by = [];
  for (const m of meshes) { const t = m.geometry.attributes.position.count / 3; tris += t; by.push(m.name.split(':').pop() + ':' + (t / 1000).toFixed(1)); }
  const draws = meshes.length + 2;
  const msg = `[fenway:louis-prang-row] draws ${draws} tris ${(tris / 1000).toFixed(1)}k ` + by.join(' ');
  if (draws > 12 || tris > 60000) console.warn(msg + '  OVER BUDGET (12 draws / 60k tris)'); else console.log(msg);

  // ---------------------------------------------------------------- colliders + label
  ctx.colliders.addPolygon(H14, 0, HT.top + 0.3);
  ctx.colliders.addPolygon(H5R, 0, H5T.top + H5T.par);
  ctx.colliders.addPolygon(DRING, 0, DT.top);
  const tp = LP(26.6, 9.5), tgt = LP(26.6, 0);
  K.label({
    name: meta.name, zh: meta.zh, poly: H14.concat(H5R),
    teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], tgt[0], tgt[1]) },
  });
  K.label({ name: '7 Vancouver Street', zh: '温哥华街7号', poly: [V7.a, V7.b, V7.c, V7.d], priority: 1 });
  K.label({ name: 'Vancouver Street residences (Wentworth)', zh: '温哥华街宿舍（温特沃斯）', poly: DRING, priority: 1 });
}

function mergeBoxes(THREE, gs) {
  const P = [], N = [];
  for (const g of gs) {
    const ng = g.toNonIndexed();
    P.push(...ng.attributes.position.array); N.push(...ng.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}
