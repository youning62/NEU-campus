// 555 Huntington Avenue — Wentworth Institute of Technology residence hall, north side of Huntington Ave
// between Louis Prang St (east, row houses abut) and the Ruggles St / Parker St walk (west).
// Massing (BPDA BOS-53V0X-3MTEO-QVX3F + Mapillary): 6-storey buff-brick slab (cornice 19.0-19.8 m) with a set-back
// attic under a patinated-green standing-seam pitched roof (ridge ~28 m), between two towers:
//   west tower: 8 storeys, glazed lounge stacks, flared cornice to 30.0 m + parapet/mechanical to ~32.4 m;
//               main entrance on its SW face (double glass doors between sconces).
//   east tower: 7 storeys + cast-stone bands + brick attic, stepped brick cornice to 26.6 m, penthouse ~29.3 m.
// Slab front (Huntington): 3 x 13.1 m modules, each with a full-height glazed oriel (floors 2-6), paired punched
// windows, recessed vertical joints; rusticated (banded) brick on floors 1-2; dark brick plinth + cast-stone band.
// Spec + measurements + sources: research/buildings/wit-555-huntington/spec.md
import { fenwayKit, edgeFrame, P3, holedWall, yawTo } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { w555Materials } from './_wit-555-huntington/mats.js';

export const meta = {
  name: '555 Huntington Avenue',
  zh: '亨廷顿大道555号（温特沃斯宿舍）',
  region: 'fenway',
  sources: [
    'bpda:BOS-53V0X-3MTEO-QVX3F', 'osm:w29717955', 'bpda:ortho-2023',
    'mapillary:3229470803920026', 'mapillary:2399660127512857', 'mapillary:2591824837957356',
    'mapillary:2205084756778729', 'mapillary:3152852758253894', 'mapillary:1139201482340856',
    'mapillary:1635414454184756', 'mapillary:2806846289689807', 'mapillary:1855621155861363',
    'mapillary:2154544595146863', 'mapillary:1852770395902492', 'mapillary:461301268294020',
    'mapillary:1137569672211691', 'mapillary:1632866527810301',
  ],
};
export const replaces = ['w29717955'];

// ---- local frame: u along the Huntington (slab) front from its west end, b = depth behind it (m) --------------
const A0 = [-687.7, 300.4], A1 = [-640.6, 275.0];
const LEN = Math.hypot(A1[0] - A0[0], A1[1] - A0[1]);
const T = [(A1[0] - A0[0]) / LEN, (A1[1] - A0[1]) / LEN], N = [-T[1], T[0]]; // N = outward (toward the avenue)
const L = (u, b) => [A0[0] + T[0] * u - N[0] * b, A0[1] + T[1] * u - N[1] * b];
const EF = (p, q) => edgeFrame(L(p[0], p[1]), L(q[0], q[1]));

// floor lines (m): ground 4.0, then 3.0 m residential floors
const FL = [0, 4.0, 7.0, 10.0, 13.0, 16.0, 19.0, 22.0, 25.0];
const SLAB_TOP = 19.0, CORN = 19.8;          // slab wall top, cornice top (BPDA ledge 19.3-19.9)
const WT_TOP = 27.9, WT_CORN = 30.0;         // west tower (BPDA 29.7-30.0, upper 31.8-32.7)
const ET_TOP = 25.4, ET_CORN = 26.6;         // east tower (BPDA front ledge 26.5-26.8)
const XU = -0.61;                            // west-tower / slab junction (OSM jog)
const EU = 46.5;                             // slab / east-tower junction (rectified f1)

// volumes in local (u,b), ring order = facade order (outside to the right when walking p -> q)
const SLAB = [[XU, 0], [EU, 0], [EU, 20.87], [-5.52, 21.16], [-5.87, 18.39], [-12.15, 17.92], [-12.21, 15.9], [XU, 15.9]];
const WTOW = [[-14.64, -0.40], [XU, -0.92], [XU, 15.9], [-12.21, 15.9], [-20.36, 14.5]];
const ETOW = [[EU, 0], [53.51, 0], [61.20, 5.62], [54.29, 20.83], [EU, 20.87]];
const OSM_RING = [[-700.4, 307.7], [-712.5, 297.3], [-706.0, 292.2], [-706.9, 290.4], [-701.6, 287.0], [-702.6, 284.4], [-649.8, 256.3], [-636.5, 266.4], [-640.6, 275.0], [-687.7, 300.4], [-687.8, 301.5]];

const sill = (f) => (f === 0 ? [1.15, 3.45] : [FL[f] + 0.8, FL[f] + 2.4]);
const pair = (c, w = 0.7, g = 0.4) => [[c - g / 2 - w, c - g / 2], [c + g / 2, c + g / 2 + w]];

export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  w555Materials(K);
  const R = rng('wit-555-huntington');
  const BR = 'w555Brick', BASE = 'w555Base';

  // ---------------------------------------------------------------- generic helpers
  /** horizontal band from uA..uB on frame E, split around openings that intersect y0..y1 */
  function band(E, uA, uB, y0, y1, d, holes, mat = BR, ends = true) {
    const cuts = holes.filter((h) => h.y0 < y1 - 1e-3 && h.y1 > y0 + 1e-3).map((h) => [h.u0, h.u1]).sort((a, b) => a[0] - b[0]);
    let u = uA;
    const emit = (a, b) => { if (b - a > 0.05) B.boxE(mat, E, a, b, y0, y1, 0, d, { ends }); };
    for (const [a, b] of cuts) { if (a > u) emit(u, Math.min(a, uB)); u = Math.max(u, b); }
    if (u < uB) emit(u, uB);
  }
  /** curtain-wall infill of an opening: glass + silver mullions + spandrel bands at floor lines */
  function curtain(E, h, { mod = 1.5, d = -0.12, door = null } = {}) {
    const n = [E.nx, 0, E.nz];
    const v = (y) => ((y % 3.0) + 3.0) % 3.0 * (3.4 / 3.0) + Math.floor(y / 3.0) * 3.4;
    B.quad('curtainG', P3(E, h.u0, h.y0, d), P3(E, h.u1, h.y0, d), P3(E, h.u1, h.y1, d), P3(E, h.u0, h.y1, d),
      [h.u0, v(h.y0)], [h.u1, v(h.y0)], [h.u1, v(h.y1)], [h.u0, v(h.y1)], n);
    const k = Math.max(1, Math.round((h.u1 - h.u0) / mod)), du = (h.u1 - h.u0) / k;
    for (let i = 0; i <= k; i++) { const x = h.u0 + i * du; B.boxE('metal', E, x - 0.045, x + 0.045, h.y0, h.y1, d, d + 0.09, { bottom: false }); }
    B.boxE('metal', E, h.u0, h.u1, h.y0, h.y0 + 0.08, d, d + 0.09, { ends: false });
    for (const fl of FL) if (fl > h.y0 + 0.5 && fl < h.y1 - 0.3) B.boxE('metal', E, h.u0, h.u1, fl - 0.12, fl + 0.38, d, d + 0.05, { ends: false });
    for (const fl of FL) if (fl + 1.15 > h.y0 + 0.5 && fl + 1.15 < h.y1 - 0.3 && fl > 0) B.boxE('metal', E, h.u0, h.u1, fl + 1.1, fl + 1.16, d, d + 0.07, { ends: false });
    if (door) { // double glass entrance door with transom bar
      const [c, w, hh] = door;
      B.boxE('dark', E, c - w / 2 - 0.06, c + w / 2 + 0.06, hh, hh + 0.12, d, d + 0.14);
      for (const x of [c - w / 2, c, c + w / 2]) B.boxE('dark', E, x - 0.05, x + 0.05, h.y0, hh, d, d + 0.14, { bottom: false });
      B.boxE('dark', E, c - w / 2, c + w / 2, 0.95, 1.02, d, d + 0.16, { ends: false }); // push bars
    }
  }
  /** one wall face p->q (local coords) with openings; returns frame */
  function face(p, q, y0, y1, holes, { rustic = 0, sills = true, base = true, sillFrom = 1, stoneBands = [], skip = [] } = {}) {
    const E = EF(p, q);
    const H = holes.map((h) => ({ ...h, glass: h.k === 'win' ? 'glassW' : '_skip', cell: (R() * 16) | 0 }));
    if (y0 < 0.5 && y1 > FL[1] + 0.5) { // darker rusticated cast-stone ground floor, brick above
      const clip = (ya, yb) => H.filter((h) => h.y1 > ya + 1e-3 && h.y0 < yb - 1e-3).map((h) => ({ ...h, y0: Math.max(h.y0, ya), y1: Math.min(h.y1, yb) }));
      holedWall(B, BASE, E, 0, y0, FL[1], clip(y0, FL[1]), { reveal: 0.15 });
      holedWall(B, BR, E, 0, FL[1], y1, clip(FL[1], y1), { reveal: 0.15 });
    } else holedWall(B, BR, E, 0, y0, y1, H, { reveal: 0.15 });
    for (const h of holes) {
      if (h.k === 'cw') curtain(E, h, h.opt || {});
      else if (h.k === 'recess') B.quad(BR, P3(E, h.u0, h.y0, -0.15), P3(E, h.u1, h.y0, -0.15), P3(E, h.u1, h.y1, -0.15), P3(E, h.u0, h.y1, -0.15), [h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1], [E.nx, 0, E.nz]);
      else if (h.k === 'win') B.boxE('trim', E, h.u0 - 0.04, h.u1 + 0.04, h.y0 - 0.07, h.y0, -0.15, 0.04, { ends: false });
    }
    const blk = holes.concat(skip);
    if (base && y0 < 0.5) {
      band(E, 0, E.L, -0.25, 0.62, 0.05, blk, 'brickDark');
      band(E, 0, E.L, 0.62, 1.05, 0.08, blk, 'trim');
    }
    for (let y = 1.5; y < rustic - 0.2; y += 0.5) band(E, 0, E.L, y, y + 0.1, 0.035, blk, y < FL[1] && y0 < 0.5 ? BASE : BR, false);
    if (sills) for (let f = sillFrom; f < FL.length; f++) {
      const y = FL[f] + 0.66;
      if (y > y0 + 0.3 && y < y1 - 0.5 && y > rustic) band(E, 0, E.L, y, y + 0.12, 0.04, blk, BR, false);
    }
    for (const [a, b] of stoneBands) band(E, 0, E.L, a, b, 0.08, blk.filter((h) => h.k !== 'win'), 'trim');
    return E;
  }
  const win = (u0, u1, f, k = 'win') => { const [a, b] = sill(f); return { u0, u1, y0: a, y1: b, k }; };
  const cols = (spans, f0, f1, out = []) => { for (const [a, b] of spans) for (let f = f0; f <= f1; f++) out.push(win(a, b, f)); return out; };
  const cw = (u0, u1, y0, y1, opt) => ({ u0, u1, y0, y1, k: 'cw', opt });
  /** stepped cornice along a face (3 tiers) */
  function cornice(E, u0, u1, y0, y1, proj, mat = 'trim') {
    const h = y1 - y0;
    B.boxE(mat, E, u0 - proj * 0.25, u1 + proj * 0.25, y0, y0 + h * 0.35, 0, proj * 0.3);
    B.boxE(mat, E, u0 - proj * 0.6, u1 + proj * 0.6, y0 + h * 0.35, y0 + h * 0.7, 0, proj * 0.65);
    B.boxE(mat, E, u0 - proj, u1 + proj, y0 + h * 0.7, y1, 0, proj);
  }
  const W = (poly) => poly.map(([u, b]) => L(u, b));

  // ---------------------------------------------------------------- slab: Huntington front
  {
    const H = [], oriels = [];
    for (const m0 of [0, 13.1, 26.2]) {
      if (m0 === 0) { // ground-floor lounge storefront next to the west tower (green-tinted glazing in refs)
        cols([...pair(2.6), ...pair(5.8)], 1, 5, H); cols([[11.025, 11.775]], 0, 5, H);
        H.push(cw(0.4, 7.0, 0.65, 3.6, { mod: 1.65 }));
      } else cols([...pair(m0 + 2.6), ...pair(m0 + 5.8), [m0 + 11.025, m0 + 11.775]], 0, 5, H);
      const c = m0 + 9.05; oriels.push(c);
      if (m0 === 26.2) H.push({ u0: c - 0.6, u1: c + 0.6, y0: 0, y1: 2.9, k: 'cw', opt: { mod: 0.6, door: [c, 1.2, 2.3] } });
      else cols(pair(c, 0.6, 0.3), 0, 0, H);
    }
    cols([[39.85, 40.55], ...pair(41.85, 0.6, 0.3), ...pair(44.9, 0.6, 0.3)], 0, 5, H);
    for (const x of [13.1, 26.2, 39.3]) H.push({ u0: x - 0.15, u1: x + 0.15, y0: 1.05, y1: SLAB_TOP, k: 'recess' });
    const skip = oriels.map((c) => ({ u0: c - 1.08, u1: c + 1.08, y0: FL[1], y1: SLAB_TOP }));
    const E = face([XU, 0], [EU, 0], 0, SLAB_TOP, H, { rustic: 7.0, skip });
    cornice(E, 0, E.L, SLAB_TOP, CORN, 0.9);
    // full-height glazed oriels (floors 2-6), 2.0 m wide, 0.55 m deep, silver frames
    for (const c of oriels) {
      const u0 = c - 1.0, u1 = c + 1.0, d = 0.55, y0 = FL[1] + 0.25, y1 = SLAB_TOP;
      const n = [E.nx, 0, E.nz], t = [E.tx, 0, E.tz];
      B.quad('curtainG', P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [u0, y0 * 1.13], [u1, y0 * 1.13], [u1, y1 * 1.13], [u0, y1 * 1.13], n);
      B.quad('curtainG', P3(E, u0, y0, 0), P3(E, u0, y0, d), P3(E, u0, y1, d), P3(E, u0, y1, 0), [0, y0], [d, y0], [d, y1], [0, y1], [-t[0], 0, -t[2]]);
      B.quad('curtainG', P3(E, u1, y0, d), P3(E, u1, y0, 0), P3(E, u1, y1, 0), P3(E, u1, y1, d), [0, y0], [d, y0], [d, y1], [0, y1], t);
      for (const x of [u0, c, u1]) B.boxE('metal', E, x - 0.06, x + 0.06, y0, y1, d - 0.06, d + 0.03, { bottom: false });
      B.boxE('metal', E, u0 - 0.06, u0 + 0.06, y0, y1, 0, d, { bottom: false });
      B.boxE('metal', E, u1 - 0.06, u1 + 0.06, y0, y1, 0, d, { bottom: false });
      for (let f = 1; f <= 5; f++) { const y = FL[f]; B.boxE('metal', E, u0 - 0.05, u1 + 0.05, Math.max(y0, y - 0.05), y + 0.75, 0, d + 0.05); }
      B.boxE('metal', E, u0 - 0.1, u1 + 0.1, y0 - 0.35, y0, 0, d + 0.1);            // soffit / base pan
    }
  }
  // ---------------------------------------------------------------- slab: rear (north, service side) + west stubs
  {
    const H = [];
    for (let k = 0; k < 16; k++) cols(pair(1.6 + 3.25 * k, 0.65, 0.35), 0, 5, H);
    const E = face([EU, 20.87], [-5.52, 21.16], 0, SLAB_TOP, H, { rustic: 4.0 });
    cornice(E, 0, E.L, SLAB_TOP, CORN, 0.6);
    face([-5.52, 21.16], [-5.87, 18.39], 0, CORN, []);
    const E2 = face([-5.87, 18.39], [-12.15, 17.92], 0, CORN, cols(pair(3.1, 0.65, 0.35), 0, 5));
    face([-12.15, 17.92], [-12.21, 15.9], 0, CORN, []);
    B.boxE('trim', E2, -0.1, E2.L + 0.1, CORN - 0.15, CORN + 0.05, -0.3, 0.06);
  }
  B.flat('roof', W(SLAB), CORN - 0.01);

  // ---------------------------------------------------------------- slab attic + green pitched roof
  {
    const bF = 1.0, bR = 19.9, eaveB = 0.55, eaveY = 22.45, ridge0 = 9.5, ridge1 = 10.5, ridgeY = 27.8, rearB = 20.3, rearY = 23.6;
    const yAt = (b) => (b <= ridge0 ? eaveY + (b - eaveB) * (ridgeY - eaveY) / (ridge0 - eaveB) : b <= ridge1 ? ridgeY : ridgeY - (b - ridge1) * (ridgeY - rearY) / (rearB - ridge1));
    const yF = yAt(bF), yR = yAt(bR);
    // front attic: light cast-stone piers every ~2 m with dark glazing between
    const Hf = []; for (let x = XU + 0.3; x + 1.9 < EU; x += 2.03) Hf.push({ u0: x + 0.3, u1: x + 1.75, y0: 20.05, y1: 21.75, k: 'win' });
    const Ef = EF([XU, bF], [EU, bF]);
    holedWall(B, 'trim', Ef, 0, CORN, yF, Hf.map((h) => ({ ...h, glass: 'glassW', cell: (R() * 16) | 0 })), { reveal: 0.12 });
    B.boxE('w555Roof', Ef, -0.2, Ef.L + 0.2, yF - 0.35, yF + 0.05, 0, 0.5);       // green fascia
    const Hr = []; for (let x = 0.6; x + 1.6 < EU - XU; x += 3.25) Hr.push({ u0: x, u1: x + 1.3, y0: 20.2, y1: 21.8, k: 'win' });
    const Er = EF([EU, bR], [XU, bR]);
    holedWall(B, BR, Er, 0, CORN, yR, Hr.map((h) => ({ ...h, glass: 'glassW', cell: (R() * 16) | 0 })), { reveal: 0.12 });
    B.boxE('w555Roof', Er, -0.2, Er.L + 0.2, yR - 0.3, yR + 0.05, 0, 0.4);
    // roof planes (front slope, ridge flat, rear slope)
    const prof = [[eaveB, eaveY], [ridge0, ridgeY], [ridge1, ridgeY], [rearB, rearY]];
    for (let i = 0; i < prof.length - 1; i++) {
      const [b0, y0] = prof[i], [b1, y1] = prof[i + 1];
      const p = (u, b, y) => { const [x, z] = L(u, b); return [x, y, z]; };
      B.quad('w555Roof', p(XU, b0, y0), p(EU, b0, y0), p(EU, b1, y1), p(XU, b1, y1), [0, 0], [EU - XU, 0], [EU - XU, b1 - b0], [0, b1 - b0], [0, 1, 0]);
    }
    // standing-seam ribs (every 2 m, low) + ridge cap
    const Eridge = EF([XU, ridge0 - 0.2], [EU, ridge0 - 0.2]);
    B.boxE('w555Roof', Eridge, 0, Eridge.L, ridgeY, ridgeY + 0.5, -1.4, 0);
    // gable end walls (brick) at both ends
    const gable = [[bF, CORN], [bR, CORN], [bR, yR], [ridge1, ridgeY], [ridge0, ridgeY], [bF, yF]];
    for (const [u, sgn] of [[EU, 1], [XU, -1]]) {
      const pts = gable.map(([b, y]) => { const [x, z] = L(u, b); return [x, y, z]; });
      for (let i = 1; i < pts.length - 1; i++) B.tri(BR, pts[0], pts[i], pts[i + 1], [0, 0], [1, 0], [1, 1], [T[0] * sgn, 0, T[1] * sgn]);
    }
  }

  // ---------------------------------------------------------------- west tower (8 storeys, entrance on SW face)
  {
    const yT = FL[8];
    // Huntington face: glazed lounge stack + two slot windows
    const Hh = [cw(2.3, 8.0, 0.9, yT, { mod: 1.43 })];
    for (const c of [9.3, 11.0]) { Hh.push({ u0: c - 0.5, u1: c + 0.5, y0: 1.15, y1: 3.6, k: 'win' }); for (let f = 1; f <= 7; f++) Hh.push({ u0: c - 0.25, u1: c + 0.25, y0: FL[f] + 0.5, y1: FL[f] + 2.6, k: 'win' }); }
    const Eh = face(WTOW[0], WTOW[1], 0, WT_TOP, Hh, { rustic: 3.7, sillFrom: 9, stoneBands: [[3.75, 4.35]] });
    // jog + east side above the slab roof
    face([XU, -0.92], [XU, 0], 0, CORN, [], { sills: false });
    const Ee = face([XU, 0], [XU, 15.9], CORN, WT_TOP, [], { base: false, sills: false });
    const Ere = face(WTOW[2], WTOW[3], CORN, WT_TOP, cols([...pair(2.9, 0.65, 0.35), ...pair(6.4, 0.65, 0.35), ...pair(9.6, 0.65, 0.35)], 7, 7), { base: false, sills: false });
    // NW face (toward the neighbouring brick dorm): one glazed stack
    const Enw = face(WTOW[3], WTOW[4], 0, WT_TOP, [cw(2.9, 5.4, 0.9, yT, { mod: 1.25 })], { rustic: 3.7, sillFrom: 9, stoneBands: [[3.75, 4.35]] });
    // SW face (main entrance): three glazed bays, entrance doors in the middle one
    const Esw = face(WTOW[4], WTOW[0], 0, WT_TOP, [
      cw(2.2, 4.6, 0.65, 3.7, { mod: 1.2 }), cw(2.2, 4.6, 4.4, yT, { mod: 1.2 }),
      { u0: 5.8, u1: 8.4, y0: 0, y1: 3.7, k: 'cw', opt: { mod: 1.3, door: [7.1, 1.8, 2.55] } }, cw(5.8, 8.4, 4.4, yT, { mod: 1.3 }),
      cw(9.6, 14.2, 0.65, 3.7, { mod: 1.53 }), cw(9.6, 14.2, 4.4, yT, { mod: 1.53 }),
    ], { rustic: 3.7, sillFrom: 9, stoneBands: [[3.75, 4.35]] });
    // entrance: wall lanterns + banner brackets on the piers beside the doors
    for (const x of [5.2, 9.0]) {
      B.boxE('dark', Esw, x - 0.11, x + 0.11, 2.7, 3.2, 0, 0.2); B.boxE('glow', Esw, x - 0.08, x + 0.08, 2.76, 3.14, 0.2, 0.22);
      B.boxE('dark', Esw, x - 0.04, x + 0.04, 6.55, 6.62, 0, 0.85, { ends: true });           // bracket arm
      B.boxE('dark', Esw, x - 0.04, x + 0.04, 4.75, 4.8, 0, 0.85);                            // lower arm
      B.boxE('dark', Esw, x - 0.015, x + 0.015, 4.8, 6.55, 0.2, 0.82);                        // banner
    }
    // landscape at the entrance: shrub beds along the base + round raised tree planter (Mapillary 2154544595146863)
    for (const [a, b] of [[0.4, 5.3], [9.3, 15.5]]) {
      B.boxE('brickDark', Esw, a, b, -0.1, 0.3, 0.3, 1.7);
      for (let u = a + 0.45; u < b - 0.3; u += 0.9) { const hgt = 0.6 + R() * 0.35; B.boxE('hedge', Esw, u - 0.42, u + 0.42, 0.3, 0.3 + hgt, 0.4 + R() * 0.1, 1.55); }
    }
    {
      const pc = P3(Esw, 7.1, 0, 6.0);
      B.cyl('trim', pc[0], pc[2], -0.1, 0.45, 1.75, 1.75, 20, false);
      B.cyl('brickDark', pc[0], pc[2], 0.4, 0.42, 1.55, 1.55, 20, true);
      B.cyl('dark', pc[0], pc[2], 0.42, 3.4, 0.16, 0.12, 6, false);
      B.lathe('hedge', pc[0], pc[2], [[0.01, 2.6], [1.6, 3.4], [2.1, 4.6], [1.7, 5.8], [0.9, 6.6], [0.01, 6.9]], 9);
      ctx.colliders.addCircle(pc[0], pc[2], 1.75, 0, 3.0);
    }
    for (const [E, u0, u1] of [[Eh, 0, Eh.L], [Esw, 0, Esw.L], [Enw, 0, Enw.L], [Ere, 0, Ere.L], [Ee, 0, Ee.L]]) {
      B.boxE('trim', E, u0, u1, FL[8] + 0.05, FL[8] + 0.45, 0, 0.08);                 // band over top floor
      cornice(E, u0, u1, WT_TOP, WT_CORN, 1.1);
    }
    // parapet / mechanical screen (set back ~0.6 m) + roof + units (BPDA upper level 31.8-32.7)
    const cx = -9.45, cb = 7.5;
    const scr = W([[-14.2, 0.2], [-1.3, -0.3], [-1.3, 15.2], [-12.0, 15.2], [-19.4, 14.0]]);
    B.flat('roof', W(WTOW), WT_CORN - 0.02);
    B.prism('trim', scr, WT_CORN, 31.3, { top: true, topMat: 'roof' });
    for (const [u, b, w, d, h] of [[cx - 1.5, cb - 1, 5.5, 4.0, 1.1], [cx + 3.2, cb + 3.5, 2.4, 2.4, 0.9], [cx - 4.5, cb + 3.5, 2.0, 3.0, 0.8]]) {
      const [x, z] = L(u, b); B.box('metal', x, z, w, d, 31.3, 31.3 + h, Math.atan2(T[1], T[0]) * -1);
    }
  }

  // ---------------------------------------------------------------- east tower (7 storeys + attic, Louis Prang St end)
  {
    const stone = [[FL[6] - 0.25, FL[6] + 0.3], [FL[7], FL[7] + 0.6]];
    const yT = FL[7];
    const opt = { rustic: 4.0, sillFrom: 2, stoneBands: stone };
    const Ef = face(ETOW[0], ETOW[1], 0, ET_TOP, [cw(1.5, 3.5, 1.05, yT, { mod: 1.0 }), cw(5.9, 6.85, FL[1], yT, { mod: 0.95 })], opt);
    const Hs = [cw(0.15, 0.95, FL[1], yT, { mod: 0.8 })];
    for (const c of [3.4, 6.55]) { for (const [a, b] of pair(c, 0.75, 0.45)) { Hs.push({ u0: a, u1: b, y0: 1.15, y1: 3.6, k: 'win' }); cols([[a, b]], 1, 6, Hs); } }
    const Es = face(ETOW[1], ETOW[2], 0, ET_TOP, Hs, opt);
    const He = []; for (const c of [2.9, 6.4, 10.1, 13.7]) cols(pair(c, 0.7, 0.4), 0, 6, He);
    const Ene = face(ETOW[2], ETOW[3], 0, ET_TOP, He, opt);
    const Hb = []; for (const c of [2.2, 5.6]) cols(pair(c, 0.65, 0.35), 0, 6, Hb);
    const Eb = face(ETOW[3], ETOW[4], 0, ET_TOP, Hb, opt);
    // slab-side wall above the slab cornice (attic / roof abut it)
    const Ew = face([EU, 20.87], [EU, 0], CORN, ET_TOP, [], { base: false, sills: false, stoneBands: [stone[1]] });
    for (const E of [Ef, Es, Ene, Eb, Ew]) cornice(E, 0, E.L, ET_TOP, ET_CORN, 0.8, BR);
    B.flat('roof', W(ETOW), ET_CORN - 0.02);
    const ph = W([[48.3, 5.5], [56.2, 5.5], [55.0, 18.6], [48.3, 18.6]]);
    B.prism(BR, ph, ET_CORN, 29.3, { top: true, topMat: 'roof' });
    B.band('trim', ph, 29.1, 29.4, 0.12);
    for (const [u, b, w, d, h] of [[51.0, 2.3, 2.6, 1.6, 1.2], [57.0, 13.0, 1.6, 2.4, 1.0]]) {
      const [x, z] = L(u, b); B.box('metal', x, z, w, d, ET_CORN, ET_CORN + h, -Math.atan2(T[1], T[0]));
    }
  }

  B.groups.delete('fenway|_skip');
  K.flush(B, 'wit-555-huntington', { maxDraws: 12, maxTris: 60000 });

  // ---------------------------------------------------------------- colliders, label
  K.collide(W(SLAB), 0, CORN);
  K.collide(W(WTOW), 0, WT_CORN);
  K.collide(W(ETOW), 0, ET_CORN);
  // teleport: on the plaza in front of the SW entrance (west tower), looking at the doors
  const ent = L(-20.36 + (7.1 / 15.96) * (-14.64 + 20.36), 14.5 + (7.1 / 15.96) * (-0.40 - 14.5));
  const Esw = EF(WTOW[4], WTOW[0]);
  const tp = [ent[0] + Esw.nx * 16, ent[1] + Esw.nz * 16];
  const c = L(23, 10);
  K.label({ name: meta.name, zh: meta.zh, poly: OSM_RING, x: c[0], z: c[1], teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ent[0], ent[1]) } });
}
