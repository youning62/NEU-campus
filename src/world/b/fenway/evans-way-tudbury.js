// Evans Way / Tudbury residence block — Wentworth Institute of Technology residence halls, 30–48 Evans Way
// (OSM "Evans Way-Tudbury", one outline for four attached buildings on the east side of Evans Way between Louis
// Prang St (north-east) and Huntington Ave (south-west), facing Evans Way Park).
// The brief's "(MassArt)" is not borne out by the references: the NE block carries bronze letters
// "WENTWORTH INSTITUTE OF TECHNOLOGY" and an "EVANS WAY / Wentworth" entrance panel (Mapillary 2019-12/2020-01).
// Evans Way frontage, NE -> SW (s = metres from the Louis Prang corner along the OSM front line):
//   N  s 0–31.8   "Evans Way" hall: 6-storey red brick, banded (rusticated) brick base storey, two stone belt
//                 courses, plain 1/1 windows (singles + pairs), arched stone entrance at s 24.6, brick elevator
//                 tower (23.7 m) and stair bulkhead on the roof; NE wing steps down to 13.3 m at the rear.
//   M  s 31.8–63.5 c.1910s apartment block: orange-red brick, cream cast-stone trim, painted white basement,
//                 four three-sided bays, two pedimented entrances, 7 levels (basement + 6), roof 18.8 m, skylight.
//   A  s 63.5–100.5 buff brick, rusticated limestone raised ground floor, central two-column porch + two
//                 pedimented side doors, 3 upper floors, frieze + modillion cornice, 17.2 m.
//   B  s 100.5–143.1 buff brick, 4 storeys (tall ground floor), stone belt + cornice, two entrances with arched
//                 stair windows above, 15.8 m; rear wings + end wall in dark common brick.
// Side / rear walls: common brick with plain punched windows. Heights: BPDA BOS-AK5EP-QBLTA-65THE (LOD 1.5).
// Spec + measurements + sources: research/buildings/evans-way-tudbury/spec.md
import { fenwayKit, edgeFrame, P3, holedWall, yawTo, signQuad, column } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { ewMaterials, RECT, GREEN } from './_evans-way-tudbury/mats.js';

export const meta = {
  name: 'Evans Way / Tudbury Residence Halls (Wentworth)',
  zh: '埃文斯路/塔德伯里宿舍（温特沃斯理工）',
  region: 'fenway',
  sources: [
    'bpda:BOS-AK5EP-QBLTA-65THE', 'osm:w29614453', 'bpda:ortho-2023',
    'mapillary:1126487093348934', 'mapillary:1686882119866155', 'mapillary:1860103875039906', 'mapillary:4470967573233691',
    'mapillary:1319561373639927', 'mapillary:1151983587564479', 'mapillary:1497726152250930', 'mapillary:2370987963753347',
    'mapillary:2971700409859191', 'mapillary:4607307899551471', 'mapillary:1814760806725347',
    'mapillary:1899909160186443', 'mapillary:506780683682012', 'mapillary:311857610378479', 'mapillary:852440882293588',
    'mapillary:276719920807710', 'mapillary:288084226191418', 'mapillary:1444118879259856', 'mapillary:1109862226188245',
    'mapillary:1137569672211691', 'mapillary:2263614918371217', 'mapillary:3121710921499691', 'mapillary:1043903522079300',
    'mapillary:1676402107355012', 'mapillary:3765509766937359', 'mapillary:1824670428843669',
  ],
};
export const replaces = ['w29614453'];

// ---- local frame: s along the Evans Way front from the Louis Prang (NE) corner, b = depth behind the front ----
const A0 = [-656.3, 169.7], A1 = [-738.7, 286.7];
const LEN = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]);              // 143.1
const T = [(A1[0] - A0[0]) / LEN, (A1[1] - A0[1]) / LEN], N = [-T[1], T[0]]; // N = outward (toward Evans Way)
const L = (s, b) => [A0[0] + T[0] * s - N[0] * b, A0[1] + T[1] * s - N[1] * b];
const EF = (p, q) => edgeFrame(L(p[0], p[1]), L(q[0], q[1]));
const W = (poly) => poly.map(([s, b]) => L(s, b));

// building splits along the front and heights (BPDA)
const SN = 31.8, SM = 63.5, SA = 100.5, SB = LEN;
const H = { N: 18.6, Nw: 18.6, P: 21.6, M: 18.8, A: 17.2, B: 15.8, Bw: 15.0 };
// window sills per floor + window height
const FN = { sills: [0.9, 4.4, 7.3, 10.2, 13.1, 16.0], h: 1.55 };
const FM = { sills: [0.6, 2.95, 5.85, 8.45, 11.05, 13.65, 16.25], h: [1.3, 1.6, 1.5, 1.5, 1.5, 1.5, 1.45] };
const FA = { sills: [1.8, 5.9, 9.0, 12.1], h: [2.2, 1.75, 1.75, 1.7] };
const FB = { sills: [1.6, 5.6, 8.7, 11.8], h: [2.5, 1.6, 1.6, 1.6] };

export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  ewMaterials(K);
  const R = rng('evans-way-tudbury');
  const ST = 'ewStone', GL = 'ewGlass';
  const cell = () => (R() * 16) | 0;
  const hole = (u, w, y0, h, x = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1: y0 + h, glass: GL, cell: cell(), ...x });

  /** wall run p->q (s,b) with holes (u from p) */
  function wall(mat, p, q, y0, y1, holes = [], reveal = 0.18) {
    const E = EF(p, q);
    holedWall(B, mat, E, 0, y0, y1, holes, { reveal });
    return E;
  }
  /** stone sill + flat lintel (optional keystone) */
  function dress(E, h, { lintel = 0.24, key = false, sill = true, ears = 0.1 } = {}) {
    if (sill) B.boxE(ST, E, h.u0 - 0.07, h.u1 + 0.07, h.y0 - 0.09, h.y0, -0.1, 0.06, { ends: true });
    if (lintel) B.boxE(ST, E, h.u0 - ears, h.u1 + ears, h.y1, h.y1 + lintel, 0, 0.04, { bottom: true });
    if (key) B.boxE(ST, E, (h.u0 + h.u1) / 2 - 0.12, (h.u0 + h.u1) / 2 + 0.12, h.y1 - 0.04, h.y1 + lintel + 0.08, 0, 0.07);
  }
  /** horizontal band split around holes */
  function band(E, uA, uB, y0, y1, d, holes = [], mat = ST) {
    const cuts = holes.filter((h) => h.y0 < y1 - 1e-3 && h.y1 > y0 + 1e-3).map((h) => [h.u0, h.u1]).sort((a, b) => a[0] - b[0]);
    let u = uA;
    const emit = (a, b) => { if (b - a > 0.04) B.boxE(mat, E, a, b, y0, y1, 0, d); };
    for (const [a, b] of cuts) { if (a > u) emit(u, Math.min(a, uB)); u = Math.max(u, b); }
    if (u < uB) emit(u, uB);
  }
  /** cornice: frieze step + projecting crown (+ modillions) */
  function cornice(E, u0, u1, y0, y1, proj, { mods = false, ends = true } = {}) {
    const h = y1 - y0;
    B.boxE(ST, E, u0, u1, y0, y0 + h * 0.4, 0, proj * 0.4, { ends });
    B.boxE(ST, E, u0 - (ends ? proj * 0.3 : 0), u1 + (ends ? proj * 0.3 : 0), y0 + h * 0.4, y1, 0, proj, { ends });
    if (mods) for (let u = u0 + 0.3; u < u1 - 0.15; u += 0.6) B.boxE(ST, E, u - 0.06, u + 0.06, y0 - 0.15, y0 + h * 0.4, proj * 0.4, proj * 0.85, { ends: true, top: false });
  }
  /** black pipe handrail descending from the door (y top) to the walk, `out` metres from the wall */
  function rail(E, u, y, out, h) {
    const n = Math.max(2, Math.round(out / 0.6) + 1);
    for (let i = 0; i < n; i++) { const d = (out * i) / (n - 1), yy = y - (y * i) / (n - 1); B.boxE('dark', E, u - 0.02, u + 0.02, 0, yy + h, d - 0.02, d + 0.02, { bottom: false }); }
    const p0 = P3(E, u, y + h, 0), p1 = P3(E, u, h * 0.9, out);
    const q = (dy) => [p0, p1].map((p) => [p[0], p[1] + dy, p[2]]);
    const [a, b] = q(0), [c, d] = q(0.05);
    B.quad('dark', a, b, d, c, [0, 0], [1, 0], [1, 1], [0, 1], [E.tx, 0, E.tz]);
    B.quad('dark', b, a, c, d, [0, 0], [1, 0], [1, 1], [0, 1], [-E.tx, 0, -E.tz]);
  }
  const coping = (E, u0, u1, y, out = 0.06) => B.boxE(ST, E, u0 - out, u1 + out, y, y + 0.1, -0.32, out);
  /** generic rear/side windows: columns every `sp` m (optional pairs), for the given floors */
  function autoHoles(len, F, { sp = 3.0, w = 0.85, pair = false, margin = 1.2, floors = null, skip = [] } = {}) {
    const out = [];
    const n = Math.max(0, Math.floor((len - 2 * margin) / sp));
    const u0 = (len - n * sp) / 2;
    const fl = floors || F.sills.map((_, i) => i);
    for (let i = 0; i <= n; i++) {
      const u = u0 + i * sp;
      if (u < margin - 0.3 || u > len - margin + 0.3 || skip.some((s) => Math.abs(s - u) < 1)) continue;
      for (const f of fl) {
        const hh = Array.isArray(F.h) ? F.h[f] : F.h;
        if (pair) { out.push(hole(u - w / 2 - 0.06, w, F.sills[f], hh)); out.push(hole(u + w / 2 + 0.06, w, F.sills[f], hh)); }
        else out.push(hole(u, w, F.sills[f], hh));
      }
    }
    return out;
  }

  // ================================================================ N — "Evans Way" hall (s 0–31.8)
  {
    const fh = FN.h;
    const COLS = [[2.6, 'p'], [6.3, 's'], [9.2, 's'], [13.4, 'p'], [17.9, 's'], [20.7, 's'], [24.6, 'p'], [28.3, 's']];
    const ARCH = 24.6;
    const holes = [];
    for (const [u, k] of COLS) for (let f = 0; f < 6; f++) {
      if (f === 0 && u === ARCH) continue;
      if (k === 'p') { holes.push(hole(u - 0.5, 0.9, FN.sills[f], fh)); holes.push(hole(u + 0.5, 0.9, FN.sills[f], fh)); }
      else holes.push(hole(u, 0.95, FN.sills[f], fh));
    }
    const door = { u0: ARCH - 1.2, u1: ARCH + 1.2, y0: 0, y1: 3.25, arch: true, glass: '_skip' };
    const base = holes.filter((h) => h.y0 < 3.3).concat([door]);
    const E = wall('ewBrickNB', [0, 0], [SN, 0], 0, 3.4, base);
    wall('ewBrickN', [0, 0], [SN, 0], 3.4, H.N, holes.filter((h) => h.y0 > 3.3), 0.16);
    for (const h of holes) dress(E, h, { lintel: 0, sill: true });
    band(E, -0.02, SN, 3.4, 3.65, 0.09, holes);
    band(E, -0.02, SN, 6.4, 6.6, 0.07, holes);
    band(E, -0.02, SN, 17.75, 17.95, 0.06, holes);
    coping(E, 0, SN, H.N);
    // arched stone entrance: voussoir ring, keystone, recessed doors, EVANS WAY panel
    const AR = 1.2, YC = 3.25 - AR;
    for (let k = 0; k < 10; k++) {
      const a0 = Math.PI * k / 10, a1 = Math.PI * (k + 1) / 10;
      const p = (a, r) => P3(E, ARCH + r * Math.cos(a), YC + r * Math.sin(a), 0.07);
      B.quad(ST, p(a0, AR), p(a0, AR + 0.38), p(a1, AR + 0.38), p(a1, AR), [0, 0], [0.4, 0], [0.4, 0.4], [0, 0.4], [E.nx, 0, E.nz]);
    }
    B.boxE(ST, E, ARCH - 0.2, ARCH + 0.2, YC + AR - 0.05, YC + AR + 0.5, 0, 0.12);
    for (const s of [-1, 1]) B.boxE(ST, E, ARCH + s * (AR + 0.19) - 0.2, ARCH + s * (AR + 0.19) + 0.2, 0, YC, 0, 0.07);
    const dE = EF([ARCH - AR, 1.0], [ARCH + AR, 1.0]);
    B.boxE('dark', dE, 0.25, 2.15, 0, 2.35, 0, 0.05);
    B.boxE(GL, dE, 0.45, 1.1, 0.9, 2.2, 0.05, 0.06); B.boxE(GL, dE, 1.3, 1.95, 0.9, 2.2, 0.05, 0.06);
    B.boxE(GL, dE, 0.25, 2.15, 2.4, 3.0, 0, 0.03);
    signQuad(B, 'ewSign', E, RECT.evans, ARCH + 0.55, 1.75, 0.6, 0.12);
    B.boxE('dark', E, ARCH + 1.35, ARCH + 1.45, 2.3, 2.42, 0, 0.35);      // panel bracket
    B.boxE('glow', E, ARCH - 0.12, ARCH + 0.12, 2.75, 2.95, 0.6, 0.75);   // arch lantern
    // bronze wall letters near the NE corner, between the 1st and 2nd floor windows
    signQuad(B, 'ewSign', E, RECT.wit, 7.6, 6.08, 0.3, 0.04);
    // NE end on Louis Prang St (facade 6): front part full height, rear part (b 10.9–18.2) stepped down
    const H6 = [];
    for (const [u, k, top] of [[1.6, 's', 6], [4.6, 'p', 6], [8.7, 'p', 6], [11.7, 'p', 6], [14.3, 's', 6], [16.7, 's', 6]]) for (let f = 0; f < top; f++) {
      if (k === 'p') { H6.push(hole(u - 0.5, 0.9, FN.sills[f], fh)); H6.push(hole(u + 0.5, 0.9, FN.sills[f], fh)); } else H6.push(hole(u, 0.95, FN.sills[f], fh));
    }
    const E6 = EF([0, 18.2], [0, 0]);
    holedWall(B, 'ewBrickNB', E6, 0, 0, 3.4, H6.filter((h) => h.y0 < 3.3), { reveal: 0.18 });
    holedWall(B, 'ewBrickN', E6, 0, 3.4, H.Nw, H6.filter((h) => h.y0 > 3.3), { reveal: 0.16, u1: 7.3 });
    holedWall(B, 'ewBrickN', E6, 0, 3.4, H.N, H6.filter((h) => h.y0 > 3.3), { reveal: 0.16, u0: 7.3 });
    for (const h of H6) dress(E6, h, { lintel: 0 });
    band(E6, 0, 18.2, 3.4, 3.65, 0.09, H6); band(E6, 0, 18.2, 6.4, 6.6, 0.07, H6);
    coping(E6, 0, 7.3, H.Nw); coping(E6, 7.3, 18.2, H.N);
    // rear faces (public alley side): banded base + plain windows
    const rear = (p, q, top, opts) => {
      const Er = EF(p, q), hs = autoHoles(Er.L, FN, opts).filter((h) => h.y1 < top - 0.6);
      holedWall(B, 'ewBrickNB', Er, 0, 0, 3.4, hs.filter((h) => h.y0 < 3.3), { reveal: 0.18 });
      holedWall(B, 'ewBrickN', Er, 0, 3.4, top, hs.filter((h) => h.y0 > 3.3), { reveal: 0.16 });
      for (const h of hs) dress(Er, h, { lintel: 0 });
      band(Er, 0, Er.L, 3.4, 3.65, 0.09, hs); band(Er, 0, Er.L, 6.4, 6.6, 0.07, hs);
      coping(Er, 0, Er.L, top);
      return Er;
    };
    rear([0, 18.2], [11.5, 18.2], H.Nw, { sp: 2.9, pair: true, w: 0.85 });
    rear([11.5, 18.2], [11.5, 10.9], H.Nw, { sp: 3.0 });
    rear([SN, 10.9], [11.5, 10.9], H.N, { sp: 3.1, pair: false, w: 0.95 });
    B.flat('ewRoof', W([[0, 0], [SN, 0], [SN, 10.9], [0, 10.9]]), H.N);
    B.flat('ewRoof', W([[0, 10.9], [11.5, 10.9], [11.5, 18.2], [0, 18.2]]), H.Nw);
    // set-back top storey (penthouse) over the NE wing: brick, windows all round (Mapillary f3/f6 + ortho_N; BPDA 21.6)
    {
      const P = [[1.0, 6.9], [11.5, 6.9], [11.5, 14.2], [1.0, 14.2]];
      for (let i = 0; i < 4; i++) {
        const Ep = EF(P[i], P[(i + 1) % 4]);
        const hs = []; for (let u = 1.4; u < Ep.L - 0.9; u += 2.6) hs.push(hole(u, 0.95, H.N + 0.9, 1.45));
        holedWall(B, 'ewBrickN', Ep, 0, H.N, H.P, hs, { reveal: 0.14 });
        for (const h of hs) dress(Ep, h, { lintel: 0 });
        coping(Ep, 0, Ep.L, H.P);
      }
      B.flat('ewRoof', W(P), H.P);
    }
    // rooftop: brick elevator / stair tower (23.7 m) and stair bulkhead (21.6 m), BPDA
    B.prism('ewBrickN', W([[25.8, 2.3], [31.0, 2.3], [31.0, 8.4], [25.8, 8.4]]), H.N, 23.6, { top: true, topMat: 'ewRoof' });
    B.band(ST, W([[25.8, 2.3], [31.0, 2.3], [31.0, 8.4], [25.8, 8.4]]), 23.6, 23.75, 0.06);
    for (const [s, b] of [[4, 4], [19, 6.5], [21.5, 3.5]]) { const [x, z] = L(s, b); B.box('ewRoof', x, z, 1.2, 1.2, H.N, H.N + 0.9, -Math.atan2(T[1], T[0])); }
  }

  // ================================================================ M — bay-front apartment block (s 31.8–63.5)
  {
    const BAYS = [35.5, 45.5, 50.3, 60.3], BW = 2.0, BF = 1.2, BP = 0.8;
    const ENT = [40.5, 55.3];
    const COLS = [32.7, 38.7, 40.5, 42.3, 53.5, 55.3, 57.1, 62.9];
    const fh = (f) => FM.h[f];
    const u = (s) => s - SN;
    const holes = [], bHoles = [];
    for (const c of COLS) for (let f = 1; f < 7; f++) {
      if (f === 1 && ENT.includes(c)) continue;
      holes.push(hole(u(c), 0.95, FM.sills[f], fh(f)));
    }
    for (const c of COLS.filter((c) => !ENT.includes(c)).concat(BAYS)) bHoles.push(hole(u(c), 0.9, FM.sills[0], fh(0)));
    for (const c of ENT) bHoles.push({ u0: u(c) - 0.8, u1: u(c) + 0.8, y0: 0, y1: 2.7, glass: '_skip' });
    // white-painted basement (full length), brick above between the bays
    const E = wall(ST, [SN, 0], [SM, 0], 0, 2.4, bHoles, 0.15);
    const segs = [[0, u(BAYS[0] - BW)]];
    for (let i = 0; i < BAYS.length - 1; i++) segs.push([u(BAYS[i] + BW), u(BAYS[i + 1] - BW)]);
    segs.push([u(BAYS[3] + BW), SM - SN]);
    for (const [a, b] of segs) holedWall(B, 'ewBrickM', E, 0, 2.4, H.M, holes, { reveal: 0.16, u0: a, u1: b });
    for (const h of holes) dress(E, h, { lintel: 0.26, ears: 0.12 });
    B.boxE(ST, E, -0.02, E.L, 2.25, 2.45, 0, 0.08);                       // basement cap
    // canted bays: three faces, windows on every floor above the basement
    const bayFaces = [];
    for (const c of BAYS) {
      const pts = [[c - BW, 0], [c - BF, -BP], [c + BF, -BP], [c + BW, 0]];
      for (let i = 0; i < 3; i++) {
        const Eb = EF(pts[i], pts[i + 1]);
        const w = i === 1 ? 1.25 : 0.62;
        const hs = []; for (let f = 1; f < 7; f++) hs.push(hole(Eb.L / 2, w, FM.sills[f], fh(f)));
        holedWall(B, 'ewBrickM', Eb, 0, 2.4, H.M, hs, { reveal: 0.14 });
        for (const h of hs) dress(Eb, h, { lintel: 0.26, ears: i === 1 ? 0.12 : 0.04 });
        bayFaces.push(Eb);
      }
      B.flat(ST, W(pts), 2.4, null, true);                                   // soffit
      B.flat('ewRoof', W(pts), H.M);
    }
    // continuous stone courses: F1 entablature, F6 sill band, cornice (wall runs + bay faces)
    const runs = segs.map(([a, b]) => [E, a, b]).concat(bayFaces.map((Eb) => [Eb, 0, Eb.L]));
    for (const [Ex, a, b] of runs) {
      B.boxE(ST, Ex, a, b, 4.85, 5.35, 0, 0.16, { ends: false });
      B.boxE(ST, Ex, a, b, 5.35, 5.5, 0, 0.22, { ends: false });
      B.boxE(ST, Ex, a, b, 16.1, 16.25, 0, 0.07, { ends: false });
      cornice(Ex, a, b, 18.0, 18.5, 0.38, { ends: false });
      B.boxE(ST, Ex, a, b, H.M, H.M + 0.08, -0.3, 0.05, { ends: false });
    }
    // pedimented entrances (white surround spanning basement + 1st floor)
    for (const c of ENT) {
      const uc = u(c);
      for (const s of [-1, 1]) {
        B.boxE(ST, E, uc + s * 1.2 - 0.2, uc + s * 1.2 + 0.2, 0, 4.85, 0, 0.3);
        B.boxE(ST, E, uc + s * 1.2 - 0.26, uc + s * 1.2 + 0.26, 4.5, 4.85, 0, 0.36);
      }
      B.boxE(ST, E, uc - 1.0, uc + 1.0, 2.7, 4.85, -0.05, 0.12);            // panel over the door
      B.boxE(GL, E, uc - 0.55, uc + 0.55, 2.95, 4.5, 0.12, 0.13);             // window in the surround
      B.boxE('dark', E, uc - 0.75, uc + 0.75, 0, 2.6, -0.4, -0.35);           // recessed door
      B.boxE(GL, E, uc - 0.6, uc + 0.6, 2.62, 2.7, -0.15, -0.1);
      // pediment on the entablature
      const yb = 5.5, yt = 6.45, hw = 1.65, d0 = 0.05, d1 = 0.34;
      const P = (uu, y, d) => P3(E, uu, y, d);
      B.quad(ST, P(uc - hw, yb, d1), P(uc + hw, yb, d1), P(uc, yt, d1), P(uc, yt, d1), [0, 0], [1, 0], [0.5, 1], [0.5, 1], [E.nx, 0, E.nz]);
      for (const s of [-1, 1]) {
        const a = P(uc + s * hw, yb, d1), b = P(uc, yt, d1), cc = P(uc, yt, d0), d = P(uc + s * hw, yb, d0);
        B.quad(ST, a, b, cc, d, [0, 0], [1, 0], [1, 0.2], [0, 0.2], [0, 1, 0]);
      }
      B.boxE('glow', E, uc + 0.95, uc + 1.1, 2.3, 2.55, 0.3, 0.42);
    }
    // basement front steps-down light wells are flush in reality: nothing projects
    // rear wing (red brick, plain windows), M rear beyond the wing
    const rearM = (p, q, opts = {}) => {
      const Er = EF(p, q), hs = autoHoles(Er.L, FM, { sp: 2.9, w: 0.9, ...opts });
      holedWall(B, 'ewBrickM', Er, 0, 0, H.M, hs, { reveal: 0.16 });
      for (const h of hs) dress(Er, h, { lintel: 0, sill: true });
      coping(Er, 0, Er.L, H.M);
    };
    rearM([SM, 10.95], [60.8, 10.95], { margin: 0.9 });
    rearM([60.8, 10.95], [60.8, 24.5]);
    rearM([60.8, 24.5], [SN, 24.5], { sp: 3.2 });
    rearM([SN, 24.5], [SN, 10.9]);
    B.flat('ewRoof', W([[SN, 0], [SM, 0], [SM, 10.95], [60.8, 10.95], [60.8, 24.5], [SN, 24.5]]), H.M);
    // raised party wall between N and M (20.0 m) and the exposed side above block A
    B.prism('ewBrickM', W([[30.9, 0.3], [SN, 0.3], [SN, 24.2], [30.9, 24.2]]), H.N, 20.0, { top: true, topMat: ST });
    { const Es = EF([SM, 10.95], [SM, 0]); holedWall(B, 'ewBrickM', Es, 0, H.A, H.M, [], {}); coping(Es, 0, Es.L, H.M); }
    // barrel skylight (BPDA 21.0 m) + chimney
    {
      const s0 = 43.9, s1 = 48.9, b0 = 15.4, b1 = 18.1, bc = (b0 + b1) / 2, r = (b1 - b0) / 2;
      B.prism('ewRoof', W([[s0, b0], [s1, b0], [s1, b1], [s0, b1]]), H.M, H.M + 0.6, { top: false });
      const n = 8;
      for (let i = 0; i < n; i++) {
        const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n;
        const pa = (s, a) => { const [x, z] = L(s, bc - r * Math.cos(a)); return [x, H.M + 0.6 + r * 0.8 * Math.sin(a), z]; };
        B.quad(GL, pa(s0, a0), pa(s1, a0), pa(s1, a1), pa(s0, a1), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
      }
      for (const s of [s0, s1]) for (let i = 0; i < n; i++) {
        const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n;
        const pa = (a) => { const [x, z] = L(s, bc - r * Math.cos(a)); return [x, H.M + 0.6 + r * 0.8 * Math.sin(a), z]; };
        const [cx, cz] = L(s, bc);
        B.tri('ewRoof', [cx, H.M + 0.6, cz], pa(a0), pa(a1), [0, 0], [1, 0], [0, 1], [T[0] * (s === s0 ? -1 : 1), 0, T[1] * (s === s0 ? -1 : 1)]);
      }
      B.prism('ewBrickM', W([[63.3, 12.5], [64.5, 12.5], [64.5, 13.8], [63.3, 13.8]]), H.M, 20.2, { top: true, topMat: 'dark' });
      for (const [s, b] of [[36, 6], [55, 6], [40, 20], [54, 21]]) { const [x, z] = L(s, b); B.box('ewRoof', x, z, 1.0, 1.0, H.M, H.M + 0.8, -Math.atan2(T[1], T[0])); }
    }
  }

  // ================================================================ A — buff brick, limestone ground floor (s 63.5–100.5)
  {
    const u = (s) => s - SM;
    const C0 = 82.7, DOORS = [70.5, 94.9];
    const COLS = [[65.6, 's'], [68.0, 's'], [70.5, 's'], [72.9, 's'], [76.1, 's'], [79.5, 'p'], [82.7, 's'], [85.9, 'p'], [89.3, 's'], [92.5, 's'], [94.9, 's'], [97.4, 's']];
    const g = [], up = [];
    for (const [c, k] of COLS) {
      if (c !== C0 && !DOORS.includes(c)) g.push(hole(u(c), k === 'p' ? 1.9 : 1.05, FA.sills[0], FA.h[0]));
      for (let f = 1; f < 4; f++) {
        if (k === 'p') { up.push(hole(u(c) - 0.5, 0.9, FA.sills[f], FA.h[f])); up.push(hole(u(c) + 0.5, 0.9, FA.sills[f], FA.h[f])); }
        else up.push(hole(u(c), 1.0, FA.sills[f], FA.h[f]));
      }
    }
    const doors = DOORS.map((c) => ({ u0: u(c) - 0.65, u1: u(c) + 0.65, y0: 0.9, y1: 3.3, glass: '_skip' }));
    doors.push({ u0: u(C0) - 0.85, u1: u(C0) + 0.85, y0: 0.9, y1: 3.6, glass: '_skip' });
    const E = wall('ewStoneR', [SM, 0], [SA, 0], 0, 5.0, g.concat(doors), 0.2);
    wall('ewBuff', [SM, 0], [SA, 0], 5.0, H.A, up, 0.16);
    for (const h of up) dress(E, h, { lintel: 0.22, ears: 0.1 });
    for (const h of g) B.boxE(ST, E, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.1, h.y0, 0, 0.08);
    // rusticated courses (raised blocks, deep joints) + water table, cornice over the ground floor
    B.boxE(ST, E, -0.02, E.L, 0, 0.6, 0, 0.08);
    B.boxE(ST, E, -0.02, E.L, 5.0, 5.3, 0, 0.18);
    band(E, 0, E.L, 14.7, 15.0, 0.06, up);
    cornice(E, 0, E.L, 15.5, 16.3, 0.62, { mods: true });
    coping(E, 0, E.L, H.A);
    // side doors with pediment hoods; stone steps
    const steps = (uc, w, n, out) => {
      for (let i = 0; i < n; i++) B.boxE(ST, E, uc - w / 2, uc + w / 2, 0, 0.9 - i * (0.9 / n), 0, out - i * (out / n));
      ctx.walkable.addFlat(W([[SM + uc - w / 2, 0], [SM + uc + w / 2, 0], [SM + uc + w / 2, -out / n], [SM + uc - w / 2, -out / n]]), 0.9);
      for (const s of [-1, 1]) rail(E, uc + s * (w / 2 - 0.05), 0.9, out, 0.95);
    };
    for (const c of DOORS) {
      const uc = u(c);
      B.boxE('dark', E, uc - 0.6, uc + 0.6, 0.9, 3.1, -0.3, -0.25);
      B.boxE(GL, E, uc - 0.6, uc + 0.6, 3.12, 3.3, -0.22, -0.2);
      for (const s of [-1, 1]) B.boxE(ST, E, uc + s * 0.82 - 0.17, uc + s * 0.82 + 0.17, 0.9, 3.55, 0, 0.14);
      B.boxE(ST, E, uc - 1.05, uc + 1.05, 3.55, 3.75, 0, 0.26);
      const yb = 3.75, yt = 4.35, hw = 1.05, P = (uu, y, d) => P3(E, uu, y, d);
      B.quad(ST, P(uc - hw, yb, 0.26), P(uc + hw, yb, 0.26), P(uc, yt, 0.26), P(uc, yt, 0.26), [0, 0], [1, 0], [0.5, 1], [0.5, 1], [E.nx, 0, E.nz]);
      for (const s of [-1, 1]) B.quad(ST, P(uc + s * hw, yb, 0.26), P(uc, yt, 0.26), P(uc, yt, 0), P(uc + s * hw, yb, 0), [0, 0], [1, 0], [1, 0.2], [0, 0.2], [0, 1, 0]);
      steps(uc, 1.8, 4, 1.4);
      B.boxE('glow', E, uc - 0.1, uc + 0.1, 3.0, 3.2, 0.3, 0.42);
    }
    // central porch: two Tuscan columns carrying an entablature / balcony
    {
      const uc = u(C0);
      B.boxE('dark', E, uc - 0.8, uc + 0.8, 0.9, 3.4, -0.35, -0.3);
      B.boxE(GL, E, uc - 0.8, uc + 0.8, 3.42, 3.6, -0.25, -0.22);
      for (const s of [-1, 1]) {
        const [x, , z] = P3(E, uc + s * 1.55, 0, 1.5);
        B.box(ST, x, z, 0.6, 0.6, 0.9, 1.15, -Math.atan2(T[1], T[0]));
        column(B, ST, x, z, 1.15, 2.95, 0.22, { order: 'tuscan', face: [E.nx, E.nz], seg: 16 });
        B.boxE(ST, E, uc + s * 1.55 - 0.25, uc + s * 1.55 + 0.25, 0.9, 4.1, 0, 0.1);   // responding pilaster
      }
      B.boxE(ST, E, uc - 2.0, uc + 2.0, 4.1, 4.6, 0, 1.85);
      B.boxE(ST, E, uc - 2.1, uc + 2.1, 4.6, 4.75, 0, 1.95);
      for (const s of [-1, 1]) { B.boxE('dark', E, uc + s * 2.0 - 0.03, uc + s * 2.0 + 0.03, 5.62, 5.68, 0, 1.9, { ends: true }); for (let d = 0.4; d < 1.9; d += 0.5) B.boxE('dark', E, uc + s * 2.0 - 0.02, uc + s * 2.0 + 0.02, 4.75, 5.62, d - 0.02, d + 0.02); }
      B.boxE('dark', E, uc - 2.0, uc + 2.0, 5.62, 5.68, 1.86, 1.92);
      for (let k = -1.6; k <= 1.61; k += 0.4) B.boxE('dark', E, uc + k - 0.02, uc + k + 0.02, 4.75, 5.62, 1.87, 1.91);
      for (let i = 0; i < 5; i++) B.boxE(ST, E, uc - 1.9, uc + 1.9, 0, 0.9 - i * 0.18, 1.85 + 0.0, 1.85 + 1.5 - i * 0.3, { back: false });
      ctx.walkable.addFlat(W([[C0 - 1.9, -1.85], [C0 + 1.9, -1.85], [C0 + 1.9, 0], [C0 - 1.9, 0]]), 0.9);
      ctx.walkable.addFlat(W([[C0 - 1.9, -2.15], [C0 + 1.9, -2.15], [C0 + 1.9, -1.85], [C0 - 1.9, -1.85]]), 0.72);
      ctx.colliders.addPolygon(W([[C0 - 1.7, -1.75], [C0 - 1.4, -1.75], [C0 - 1.4, -1.25], [C0 - 1.7, -1.25]]), 0, 4.1);
      ctx.colliders.addPolygon(W([[C0 + 1.4, -1.75], [C0 + 1.7, -1.75], [C0 + 1.7, -1.25], [C0 + 1.4, -1.25]]), 0, 4.1);
      B.boxE('glow', E, uc - 0.15, uc + 0.15, 3.85, 4.05, 0.6, 0.9);
    }
    // rear (dark common brick, plain windows)
    { const Er = EF([SA, 10.95], [SM, 10.95]); const hs = autoHoles(Er.L, FA, { sp: 3.0, w: 0.85, floors: [0, 1, 2, 3] });
      holedWall(B, 'ewBrickN', Er, 0, 0, H.A, hs, { reveal: 0.16 }); for (const h of hs) dress(Er, h, { lintel: 0 }); coping(Er, 0, Er.L, H.A); }
    { const Es = EF([SA, 0], [SA, 10.95]); holedWall(B, 'ewBrickN', Es, 0, H.B, H.A, [], {}); coping(Es, 0, Es.L, H.A); }
    B.flat('ewRoof', W([[SM, 0], [SA, 0], [SA, 10.95], [SM, 10.95]]), H.A);
    for (const [s, b] of [[72, 6], [90, 5]]) { const [x, z] = L(s, b); B.box('ewRoof', x, z, 1.4, 1.0, H.A, H.A + 0.9, -Math.atan2(T[1], T[0])); }
  }

  // ================================================================ B — buff brick, 4 storeys (s 100.5–143.1)
  {
    const u = (s) => s - SA;
    const DOORS = [111.7, 135.0];
    const COLS = [103.5, 105.4, 107.3, 109.4, 111.7, 114.2, 116.25, 118.3, 120.8, 123.2, 125.6, 128.1, 130.3, 132.5, 135.0, 137.5, 139.6, 141.7];
    const hs = [];
    for (const c of COLS) {
      if (DOORS.includes(c)) {
        hs.push({ u0: u(c) - 0.7, u1: u(c) + 0.7, y0: 0.6, y1: 3.4, glass: '_skip' });
        hs.push(hole(u(c), 1.2, 5.0, 3.5, { arch: true }));                       // arched stair window
        continue;
      }
      for (let f = 0; f < 4; f++) hs.push(hole(u(c), f ? 0.88 : 1.05, FB.sills[f], FB.h[f]));
    }
    const E = wall('ewBuff', [SA, 0], [SB, 0], 0, H.B, hs, 0.17);
    for (const h of hs) if (h.glass === GL && !h.arch) dress(E, h, { lintel: h.y0 < 3 ? 0.25 : 0.2, ears: 0.06 });
    for (const h of hs) if (h.arch) { B.boxE(ST, E, h.u0 - 0.07, h.u1 + 0.07, h.y0 - 0.09, h.y0, -0.1, 0.06); }
    B.boxE(ST, E, -0.02, E.L + 0.02, 0, 0.8, 0, 0.07);                           // granite water table
    band(E, -0.02, E.L + 0.02, 4.6, 4.9, 0.12, hs);
    band(E, 0, E.L, 13.8, 14.0, 0.05, hs);
    cornice(E, 0, E.L, 14.3, 14.85, 0.4);
    coping(E, 0, E.L, H.B);
    for (const c of DOORS) {
      const uc = u(c);
      B.boxE('dark', E, uc - 0.65, uc + 0.65, 0.6, 3.2, -0.3, -0.25);
      B.boxE(GL, E, uc - 0.65, uc + 0.65, 3.22, 3.4, -0.22, -0.2);
      for (const s of [-1, 1]) B.boxE(ST, E, uc + s * 0.85 - 0.15, uc + s * 0.85 + 0.15, 0.6, 3.6, 0, 0.1);
      B.boxE(ST, E, uc - 1.05, uc + 1.05, 3.6, 3.95, 0, 0.2);
      // arch ring of the stair window
      const R0 = 0.6, yc = 8.5 - R0;
      for (let k = 0; k < 8; k++) {
        const a0 = Math.PI * k / 8, a1 = Math.PI * (k + 1) / 8, p = (a, r) => P3(E, uc + r * Math.cos(a), yc + r * Math.sin(a), 0.05);
        B.quad(ST, p(a0, R0), p(a0, R0 + 0.2), p(a1, R0 + 0.2), p(a1, R0), [0, 0], [0.2, 0], [0.2, 0.2], [0, 0.2], [E.nx, 0, E.nz]);
      }
      for (let i = 0; i < 3; i++) B.boxE(ST, E, uc - 1.0, uc + 1.0, 0, 0.6 - i * 0.2, 0, 1.2 - i * 0.4);
      for (const s of [-1, 1]) rail(E, uc + s * 0.95, 0.6, 1.2, 0.9);
      ctx.walkable.addFlat(W([[SA + uc - 1, -0.4], [SA + uc + 1, -0.4], [SA + uc + 1, 0], [SA + uc - 1, 0]]), 0.6);
      B.boxE('glow', E, uc - 0.1, uc + 0.1, 3.0, 3.2, 0.25, 0.37);
    }
    // SW end wall (facade 8, blank common brick, buff return at the cornice) + rear wings
    { const Ee = EF([SB, 0], [SB, 10.9]); holedWall(B, 'ewBrickN', Ee, 0, 0, 14.0, [], {}); B.boxE('ewBuff', Ee, -0.01, Ee.L, 14.0, H.B, 0, 0.02, { ends: false });
      cornice(Ee, 0, 1.2, 14.3, 14.85, 0.4); coping(Ee, 0, Ee.L, H.B); }
    const FBr = { sills: [1.2, 4.6, 7.7, 10.8], h: 1.35 };
    const rearB = (p, q, top, opts = {}) => {
      const Er = EF(p, q), hh = autoHoles(Er.L, FBr, { sp: 2.6, w: 0.62, pair: true, margin: 1.4, ...opts });
      holedWall(B, 'ewBrickN', Er, 0, 0, top, hh, { reveal: 0.14 });
      for (const h of hh) B.boxE(ST, Er, h.u0 - 0.04, h.u1 + 0.04, h.y0 - 0.07, h.y0, 0, 0.05);
      coping(Er, 0, Er.L, top);
    };
    rearB([SB, 10.9], [137.8, 10.9], H.B, { margin: 0.8 });
    rearB([137.8, 10.9], [138.9, 22.5], H.Bw, { sp: 3.6 });
    rearB([138.9, 22.5], [132.7, 23.0], H.Bw, { margin: 1.0 });
    rearB([132.7, 23.0], [126.3, 23.15], H.Bw, { margin: 1.0 });
    rearB([126.3, 23.15], [126.0, 15.6], H.Bw);
    rearB([126.0, 15.6], [116.3, 15.6], H.B);
    rearB([116.3, 15.6], [116.3, 24.45], H.B);
    rearB([116.3, 24.45], [105.2, 24.45], H.B);
    rearB([105.2, 24.45], [105.2, 10.95], H.B);
    rearB([105.2, 10.95], [SA, 10.95], H.B, { margin: 1.0 });
    { const Ex = EF([126.0, 10.9], [137.8, 10.9]); holedWall(B, 'ewBrickN', Ex, 0, H.Bw, H.B, [], {}); }  // step above the lower wing
    B.flat('ewRoof', W([[SA, 0], [SB, 0], [SB, 10.9], [126.0, 10.9], [126.0, 15.6], [116.3, 15.6], [116.3, 24.45], [105.2, 24.45], [105.2, 10.95], [SA, 10.95]]), H.B);
    B.flat('ewRoof', W([[126.0, 10.9], [137.8, 10.9], [138.9, 22.5], [132.7, 23.0], [126.3, 23.15]]), H.Bw);
    for (const [s, b] of [[110, 18], [121, 6], [132, 17], [140, 5]]) { const [x, z] = L(s, b); B.box('ewRoof', x, z, 1.3, 1.1, s === 132 ? H.Bw : H.B, (s === 132 ? H.Bw : H.B) + 0.9, -Math.atan2(T[1], T[0])); }
  }

  // ================================================================ Huntington-end forecourt (Mapillary f12, 2026-11)
  // Planted forecourt between the SW end wall and the Evans Way / Huntington corner: a brick path on the OSM
  // footway line (Huntington corner -> Evans Way sidewalk), two granite-curbed shrub beds either side of it
  // (yellow-green false cypress + blue-grey spreading juniper + dark yews) and a curbed hedge bed at the wall foot.
  {
    const GR = 'ewGreen';
    // path line from the f12 photo: from the Huntington corner sidewalk toward the back corner of the SW end wall,
    // then a short leg along the wall to the Evans Way sidewalk (the OSM footway further east is not built here)
    const P0 = [168.2, 26.2], P1 = [146.5, 11.6];
    const PL = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), pu = [(P1[0] - P0[0]) / PL, (P1[1] - P0[1]) / PL], pp = [-pu[1], pu[0]];
    const PT = (t, o) => [P0[0] + pu[0] * t + pp[0] * o, P0[1] + pu[1] * t + pp[1] * o];   // path-local -> (s,b); +o = Evans Way side
    const walk = [[169.0, 27.6], P0, P1, [146.7, -6.8]];
    for (let i = 0; i < walk.length - 1; i++) {
      const [a, b] = [walk[i], walk[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), q = [-(b[1] - a[1]) / d * 1.2, (b[0] - a[0]) / d * 1.2];
      const ex = i > 0 ? 1.2 : 0, e = [(b[0] - a[0]) / d * ex, (b[1] - a[1]) / d * ex];
      const poly = [[a[0] - e[0] + q[0], a[1] - e[1] + q[1]], [b[0] + q[0], b[1] + q[1]], [b[0] - q[0], b[1] - q[1]], [a[0] - e[0] - q[0], a[1] - e[1] - q[1]]];
      B.flat('ewBrickN', W(poly), 0.04 + i * 0.003);
      ctx.walkable.addFlat(W(poly), 0.04);
    }
    // rounded bed outline in path-local (t,o) -> (s,b)
    const bedTO = (t0, t1, o0, o1, rr) => {
      const out = [], arc = (ct, co, a0) => { for (let k = 0; k <= 5; k++) { const a = a0 + (k / 5) * Math.PI / 2; out.push(PT(ct + Math.cos(a) * rr, co + Math.sin(a) * rr)); } };
      arc(t1 - rr, o1 - rr, 0); arc(t0 + rr, o1 - rr, Math.PI / 2); arc(t0 + rr, o0 + rr, Math.PI); arc(t1 - rr, o0 + rr, 1.5 * Math.PI);
      return out;
    };
    const mulch = (sbPoly, y) => {
      const pts = W(sbPoly).map(([x, z]) => new K.THREE.Vector2(x, z));
      const tr = K.THREE.ShapeUtils.triangulateShape(pts, []), uv = GREEN.mulch;
      for (const t of tr) { const [a, b, c] = t.map((k) => pts[k]); B.tri(GR, [a.x, y, a.y], [b.x, y, b.y], [c.x, y, c.y], uv, uv, uv, [0, 1, 0]); }
    };
    const bed = (sbPoly) => { B.band('ewStone', W(sbPoly), 0, 0.2, 0.2); mulch(sbPoly, 0.13); ctx.colliders.addPolygon(W(sbPoly), 0, 0.2); };
    const bedA = bedTO(0.8, 20.5, 1.6, 6.0, 1.8), bedB = bedTO(1.0, 21.0, -10.0, -1.6, 2.4);
    const bedC = [[143.25, -1.2], [145.0, -1.2], [145.0, 10.0], [143.25, 10.0]];
    bed(bedA); bed(bedB); bed(bedC);
    // smooth rounded shrub: lumpy ellipsoid, 20 segments x 8 rings, smooth normals, foliage strip UVs (mirrored 2x round)
    const shrub = (sb, r, h, strip, seed) => {
      const [cx, cz] = L(sb[0], sb[1]), SEG = 20, RG = 8, f0 = -0.32 * Math.PI, sf0 = Math.sin(f0);
      const ph = seed * 1.7, ring = [];
      for (let j = 0; j <= RG; j++) {
        const f = f0 + (j / RG) * (Math.PI / 2 - f0), row = [];
        for (let i = 0; i <= SEG; i++) {
          const a = (i / SEG) * Math.PI * 2, lump = 1 + 0.06 * Math.sin(3 * a + ph) + 0.04 * Math.sin(5 * a + ph * 2.3);
          const rr = r * Math.cos(f) * lump, y = 0.1 + h * (Math.sin(f) - sf0) / (1 - sf0);
          const n = [Math.cos(f) * Math.cos(a) / r, Math.sin(f) / h * 0.9, Math.cos(f) * Math.sin(a) / r], nl = Math.hypot(...n);
          row.push({ p: [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr], n: n.map((v) => v / nl), t: [strip[0] + (strip[1] - strip[0]) * (1 - Math.abs(((i * 4 / SEG) % 2) - 1)), 0.05 + 0.9 * (j / RG)] });
        }
        ring.push(row);
      }
      for (let j = 0; j < RG; j++) for (let i = 0; i < SEG; i++) {
        const A_ = ring[j][i], B_ = ring[j][i + 1], C_ = ring[j + 1][i + 1], D_ = ring[j + 1][i];
        B.triN(GR, A_.p, C_.p, B_.p, A_.n, C_.n, B_.n, A_.t, C_.t, B_.t);
        B.triN(GR, A_.p, D_.p, C_.p, A_.n, D_.n, C_.n, A_.t, D_.t, C_.t);
      }
    };
    const S = [
      // bed A (left in f12, Evans Way side): big yellow-green false cypress by the corner, yews, a juniper
      [PT(4.4, 3.9), 2.2, 2.4, GREEN.yel], [PT(8.8, 4.4), 1.3, 1.8, GREEN.dk], [PT(12.6, 3.8), 1.8, 2.0, GREEN.yel],
      [PT(16.4, 3.8), 1.8, 0.9, GREEN.jun], [PT(19.2, 4.2), 1.0, 1.3, GREEN.dk], [PT(1.9, 4.4), 0.9, 1.0, GREEN.dk],
      // bed B (right in f12, Huntington side): broad low blue-grey junipers, yews behind
      [PT(4.6, -4.4), 2.6, 1.2, GREEN.jun], [PT(8.0, -7.2), 2.6, 1.25, GREEN.jun], [PT(11.6, -4.2), 2.4, 1.15, GREEN.jun],
      [PT(15.6, -6.6), 2.2, 1.1, GREEN.jun], [PT(18.4, -3.6), 1.2, 1.6, GREEN.dk], [PT(19.0, -8.0), 1.3, 1.8, GREEN.dk],
      [PT(3.4, -8.2), 1.3, 1.5, GREEN.yel], [PT(12.4, -8.4), 1.1, 1.4, GREEN.dk],
    ];
    S.forEach(([sb, r, h, st], k) => shrub(sb, r, h, st, k + 1));
    for (let b = 0.2; b < 10; b += 1.6) shrub([144.15, b], 0.85, 1.35 + 0.15 * Math.sin(b), GREEN.dk, b * 3);
  }

  B.groups.delete('fenway|_skip');
  K.flush(B, 'evans-way-tudbury', { maxDraws: 12, maxTris: 60000 });

  // ================================================================ colliders, label
  K.collide(W([[0, 0], [SN, 0], [SN, 10.9], [11.5, 10.9], [11.5, 18.2], [0, 18.2]]), 0, H.N);
  K.collide(W([[SN, -0.8], [SM, -0.8], [SM, 10.95], [60.8, 10.95], [60.8, 24.5], [SN, 24.5]]), 0, H.M);
  K.collide(W([[SM, 0], [SA, 0], [SA, 10.95], [SM, 10.95]]), 0, H.A);
  K.collide(W([[SA, 0], [SB, 0], [SB, 10.9], [137.8, 10.9], [138.9, 22.5], [132.7, 23.0], [126.3, 23.15], [126.0, 15.6], [116.3, 15.6], [116.3, 24.45], [105.2, 24.45], [105.2, 10.95], [SA, 10.95]]), 0, H.B);
  const ent = L(82.7, 0), tp = L(82.7, -21.5), c = L(72, 8);
  K.label({
    name: meta.name, zh: meta.zh,
    poly: W([[0, 0], [SB, 0], [SB, 10.9], [137.8, 10.9], [138.9, 22.5], [126.3, 23.15], [126.0, 15.6], [116.3, 15.6], [116.3, 24.45], [105.2, 24.45], [105.2, 10.95], [60.8, 10.95], [60.8, 24.5], [SN, 24.5], [SN, 10.9], [11.5, 10.9], [11.5, 18.2], [0, 18.2]]),
    x: c[0], z: c[1], teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ent[0], ent[1]) },
  });
}
