// 525 Huntington Avenue — Wentworth Institute of Technology student apartments (north side of Huntington Ave,
// between Vancouver St (west) and Louis Prang St (north); open plaza/courtyard toward Huntington).
// 7 storeys: brick ground floor + grey metal band at 4.1-4.6 m, 6 residential floors of punched windows
// (sea-green aluminium frames + spandrel panel) in tan multi-blend brick, silver-mullioned glass stacks on the
// corners / courtyard, projecting glass box bays on Vancouver St, "WENTWORTH" cast-stone parapet on the
// Huntington end of the east wing. Massing: BPDA BOS-Q2ME0-XRNWQ-8RY1K (roof 23.0 m, mech. penthouse ~26 m).
// Spec + sources: research/buildings/wit-525-huntington/spec.md
import { fenwayKit, edgeFrame, P3, yawTo } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { w525Materials } from './_wit-525-huntington/mats.js';
import { handTrees, latheCrown } from '../../lib/handTrees.js';

export const meta = {
  name: '525 Huntington Avenue',
  zh: '亨廷顿大道525号（温特沃斯学生公寓）',
  region: 'fenway',
  sources: [
    'bpda:BOS-Q2ME0-XRNWQ-8RY1K', 'osm:w190324997', 'bpda:ortho-2023',
    'mapillary:2400819714064709', 'mapillary:1586287239935595', 'mapillary:1828910095023154',
    'mapillary:29207183982280128', 'mapillary:2351744662226942', 'mapillary:1116315434525469',
    'mapillary:989135620900773', 'mapillary:28993754140246292', 'mapillary:1199606252390349',
    'mapillary:1203524342006571', 'mapillary:29134414959585888', 'mapillary:29485233737752865',
    'mapillary:2981662038734784', 'mapillary:745492202726861',
  ],
};
export const replaces = ['w190324997'];

// OSM w190324997 outline (ring order = facade order: looking from outside, a is left, b right)
const POLY = [[-593.9, 205.2], [-601.5, 221.2], [-599.5, 222.3], [-609.8, 239.5], [-621.1, 262.6], [-619.6, 265.7], [-614.4, 262.9], [-615.3, 261.7], [-596.9, 251.2], [-585.6, 233.3], [-575.4, 239.8], [-573.3, 241.2], [-572.3, 240.0], [-572.6, 239.1], [-559.1, 232.2], [-556.2, 227.6], [-563.3, 222.9], [-563.8, 223.7]];

const H0 = 4.6;      // 2nd floor level (top of metal band)
const BAND0 = 4.1;   // bottom of metal band
const FH = 3.0;      // residential floor height
const NF = 6;        // residential floors (2..7)
const TOP = 23.0;    // main roof / parapet (BPDA 23.0)
const WAIN = 0.5;    // dark brick water table
const MON = [-583.2, 242.8]; // monument centre: white ring in BPDA 2023 ortho at 0.07 m/px (research/buildings/wit-525-huntington/court.jpg)
// punched window: 1.85 wide, spandrel panel + glass from floor+0.55 to floor+2.75
const WW = 2.0, WY0 = 0.55, WY1 = 2.75, PITCH = 2.85;

// per edge (index i: POLY[i] -> POLY[i+1]); u in metres from a.
// glass: [u0, u1, type]  type: 'flush' (default, storefront below), 'box' (projecting 0.6 m box bay over brick
//   ground floor), 'bay' (0.25 m), 'full' (flush, glazed ground floor, no band break)
// gf: explicit ground-floor openings {t: 'store'|'garage'|'door', u0, u1}; auto = windows under bays
const L = (i) => Math.hypot(POLY[(i + 1) % POLY.length][0] - POLY[i][0], POLY[(i + 1) % POLY.length][1] - POLY[i][1]);
const EDGES = {
  0: { glass: [[0, 3.6], [14.4, L(0)]], clad: [[0, 3.6]] },                // Vancouver St, NW corner stack over grey metal-clad ground floor
  1: { glass: [[0, L(1)]] },
  2: { glass: [[9.4, 15.3, 'box']] },                                       // Vancouver St box bay (rect f1_0 9.1-15.0, f1_1 10.5-16.5)
  3: { glass: [[6.6, 11.4, 'full'], [17.3, 23.2, 'box']], gf: [{ t: 'door', u0: 7.4, u1: 10.6 }] }, // projected-tick read of f2_0
  4: { glass: [[0, L(4), 'full']] },                                        // SW tip (Vancouver/Huntington)
  5: { glass: [[0, L(5), 'full']] },
  6: { glass: [[0, L(6), 'full']] },
  7: { glass: [[0, 2.4, 'full']], piers: true },                            // west wing, Huntington end
  8: { glass: [[8.3, 12.8]], piers: true },                                 // courtyard (ESE) (rect f4_0 8.0-13.3, f4_1 8.4-12.7)
  9: { glass: [[5.9, L(9)]], gf: [{ t: 'store', u0: 0.7, u1: 5.4 }], canopy: [0.6, 5.6] }, // courtyard entry (rect f5_0 5.4, f5_2 6.4)
  10: { glass: [[0, L(10)]] }, 11: { glass: [[0, L(11)]] }, 12: { glass: [[0, L(12)]] },
  13: { glass: [[0, 2.6], [12.5, L(13)]], gf: [{ t: 'store', u0: 2.9, u1: 12.2 }], wentworth: [2.6, 12.5] },
  14: { glass: [[0, L(14)]] },
  15: {},
  16: {},
  17: {                                                                      // Louis Prang St (NNE)
    glass: [[15.2, 20.7, 'bay'], [30.8, L(17)]], clad: [[30.8, L(17)]], cladStore: [[32.3, 34.5]],
    gf: [{ t: 'store', u0: 0.6, u1: 4.2 }, { t: 'store', u0: 5.2, u1: 8.8 }, { t: 'store', u0: 9.9, u1: 13.6 }, { t: 'store', u0: 14.8, u1: 18.6 },
      { t: 'garage', u0: 19.6, u1: 22.6 }, { t: 'garage', u0: 24.1, u1: 27.1 }, { t: 'store', u0: 28.0, u1: 30.4 }],
    vents: [[19.1, 19.5], [22.7, 23.1], [23.6, 24.0], [27.2, 27.6]],
  },
};

export async function build(ctx) {
  const K = fenwayKit(ctx);
  w525Materials(K);
  const B = K.builder();
  const R = rng(525);
  const poly = POLY;
  const n = poly.length;

  for (let i = 0; i < n; i++) {
    const E = edgeFrame(poly[i], poly[(i + 1) % n]);
    if (E.L < 0.3) continue;
    const S = EDGES[i] || {};
    const glass = (S.glass || []).map(([u0, u1, t]) => ({ u0, u1, t: t || 'flush' }));
    const flush = glass.filter((g) => g.t === 'flush' || g.t === 'full');
    const proj = glass.filter((g) => g.t === 'box' || g.t === 'bay');
    // brick spans for upper windows (between any glass)
    const spans = brickSpans(E.L, glass);
    const upperHoles = [], groundHoles = [];
    const bayCentres = [];
    for (const [s0, s1] of spans) {
      const w = s1 - s0; if (w < 2.4) continue;
      const k = Math.max(1, Math.round(w / PITCH)), p = w / k, ww = Math.min(WW, p - 0.75);
      for (let j = 0; j < k; j++) bayCentres.push([s0 + p * (j + 0.5), ww]);
    }
    for (const [c, ww] of bayCentres) for (let f = 0; f < NF; f++) {
      const y = H0 + f * FH;
      upperHoles.push({ u0: c - ww / 2, u1: c + ww / 2, y0: y + WY0, y1: y + WY1, kind: 'win', cell: (R() * 4) | 0 });
    }
    for (const g of flush) upperHoles.push({ u0: g.u0, u1: g.u1, y0: H0, y1: TOP + 1, kind: 'stack' });
    // ground floor
    const clad = S.clad || [], inClad = (a, b) => clad.some(([c0, c1]) => b > c0 + 0.01 && a < c1 - 0.01);
    for (const g of flush) if (!inClad(g.u0, g.u1)) groundHoles.push({ u0: g.u0 + (g.u0 > 0.05 ? 0.25 : 0), u1: g.u1 - (g.u1 < E.L - 0.05 ? 0.25 : 0), y0: g.t === 'full' ? 0 : WAIN, y1: BAND0, kind: 'store' });
    if (S.gf) for (const o of S.gf) groundHoles.push({ u0: o.u0, u1: o.u1, y0: o.t === 'store' ? WAIN : 0, y1: o.t === 'garage' ? 3.3 : o.t === 'door' ? 3.0 : 3.75, kind: o.t });
    else for (const [c] of bayCentres) {
      const u0 = c - 1.15, u1 = c + 1.15;
      if (groundHoles.some((h) => h.u1 > u0 && h.u0 < u1)) continue;
      groundHoles.push({ u0, u1, y0: 0.75, y1: 3.65, kind: 'store' });
    }
    for (const [a, b] of S.cladStore || []) groundHoles.push({ u0: a, u1: b, y0: 0.3, y1: 3.7, kind: 'store', clad: true });
    // walls (grey metal panel cladding replaces brick under the NW glass corner)
    const mask = groundHoles.concat(clad.map(([a, b]) => ({ u0: a, u1: b, y0: -1, y1: 9 })));
    wallHoles(B, 'brickBrown', E, 0, WAIN, mask);
    wallHoles(B, 'w525Brick', E, WAIN, BAND0, mask);
    for (const [a, b] of clad) wallHoles(B, 'metal', E, 0, BAND0, groundHoles, a, b);
    wallHoles(B, 'w525Brick', E, H0, TOP, upperHoles);
    // band (metal) 4.1-4.6 + small drip
    B.boxE('metal', E, 0, E.L, BAND0, H0, 0, 0.1, { ends: false });
    B.boxE('metal', E, 0, E.L, BAND0 - 0.06, BAND0, 0.02, 0.14, { ends: false, top: false });
    // openings
    for (const h of upperHoles) if (h.kind === 'win') punched(B, E, h);
    for (const h of groundHoles) {
      if (h.kind === 'garage') { reveal(B, E, h, 0.18, 'w525Brick'); B.quad('metal', P3(E, h.u0, h.y0, -0.18), P3(E, h.u1, h.y0, -0.18), P3(E, h.u1, h.y1, -0.18), P3(E, h.u0, h.y1, -0.18), [h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1], [E.nx, 0, E.nz]); for (let k = 1; k < 11; k++) { const y = h.y0 + (h.y1 - h.y0) * k / 11; B.boxE('metal', E, h.u0, h.u1, y - 0.015, y + 0.015, -0.18, -0.16, { ends: false, bottom: false }); } }
      else storefront(B, E, h);
    }
    for (const g of flush) stack(B, E, g.u0, g.u1, H0, TOP, 0, g.u0 < 0.05, g.u1 > E.L - 0.05);
    for (const g of proj) stack(B, E, g.u0, g.u1, H0, TOP, g.t === 'box' ? 0.6 : 0.25, true, true);
    // brick piers (shadow lines every 2 bays seen on the Huntington-facing wings)
    if (S.piers) for (let j = 2; j < bayCentres.length; j += 2) {
      const u = (bayCentres[j - 1][0] + bayCentres[j][0]) / 2;
      B.boxE('w525Brick', E, u - 0.3, u + 0.3, H0, TOP, 0, 0.08, { bottom: false, top: false });
    }
    if (S.canopy) { // courtyard entrance canopy (dark metal + glass)
      const [c0, c1] = S.canopy;
      B.boxE('dark', E, c0, c1, 3.55, 3.75, 0, 2.2);
      for (const u of [c0 + 0.2, c1 - 0.2]) B.boxE('dark', E, u - 0.04, u + 0.04, 3.75, 4.1, 0.1, 1.9, { bottom: false });
    }
    if (S.vents) for (const [a, b] of S.vents) for (let k = 0; k < 11; k++) B.boxE('dark', E, a, b, 0.2 + k * 0.28, 0.32 + k * 0.28, 0, 0.03, { ends: false });
    if (S.wentworth) { // raised cast-stone parapet with carved WENTWORTH (top half of sign atlas)
      const [a, b] = S.wentworth, y0 = TOP - 0.35, y1 = TOP + 1.1;
      B.boxE('w525Brick', E, a, b, TOP, y1, -0.4, -0.02, { bottom: false });
      B.quad('w525Sign', P3(E, a, y0, 0.03), P3(E, b, y0, 0.03), P3(E, b, y1, 0.03), P3(E, a, y1, 0.03), [0, 0.5], [1, 0.5], [1, 1], [0, 1], [E.nx, 0, E.nz]);
      B.boxE('w525Sign', E, a - 0.02, a, y0, y1, -0.4, 0.03, { top: false, bottom: false });
      B.boxE('metal', E, a - 0.05, b + 0.05, y1, y1 + 0.1, -0.45, 0.08);
    }
  }
  // roof + coping
  B.flat('white', poly, TOP - 0.02); // white membrane roof (BPDA ortho)
  B.band('metal', poly, TOP - 0.05, TOP + 0.12, 0.06, { bottom: false });
  // mechanical penthouse (BPDA 25.5-26 m level) + rooftop units
  const ph = [[-600.0, 222.6], [-595.4, 213.3], [-584.6, 228.2], [-588.4, 234.2]];
  B.prism('metal', ph, TOP, 26.0, { top: true });
  B.band('metal', ph, 25.9, 26.1, 0.05, { bottom: false });
  for (const [x, z, w, d, h, ry] of [[-576.6, 234.6, 3.4, 2.0, 2.4, 0.56], [-570.2, 228.2, 3.0, 2.2, 2.6, 0.56], [-574.5, 221.0, 2.2, 1.6, 1.8, 0.56], [-597.0, 241.0, 2.4, 1.6, 2.0, 0.56], [-612.5, 250.0, 1.6, 1.2, 1.4, 0.45]]) B.box('metal', x, z, w, d, TOP, TOP + h, ry);
  // WENTWORTH plaza monument (curved granite wall, courtyard toward Huntington)
  monument(B, MON[0], MON[1]);
  const trees = courtyard(B, ctx);

  K.flush(B, 'wit-525-huntington', { maxDraws: 12, maxTris: 60000 });
  // the three courtyard trees: seasonal (lib/handTrees.js: own mesh, bare in winter), not in the evergreen 'hedge' mesh
  await handTrees(ctx, trees, { name: 'fenway:wit-525-huntington:trees', module: 'wit-525-huntington', sp: 'cherry' });
  K.collide(poly, 0, TOP + 1.2);
  ctx.colliders.addCircle(MON[0], MON[1], 2.3, 0, 1.3);
  const tp = [-566.5, 263.5];
  K.label({ name: meta.name, zh: meta.zh, poly, teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], -584, 240) } });
}

// ------------------------------------------------------------------ helpers
function brickSpans(L, glass) {
  const g = glass.slice().sort((a, b) => a.u0 - b.u0);
  const out = []; let u = 0;
  for (const s of g) { if (s.u0 > u + 0.01) out.push([u, s.u0]); u = Math.max(u, s.u1); }
  if (L > u + 0.01) out.push([u, L]);
  // keep a pier at both edge ends / next to glass
  return out.map(([a, b]) => [a + 0.35, b - 0.35]);
}

/** wall quads on edge frame E between y0..y1, leaving rectangular holes */
function wallHoles(B, mat, E, y0, y1, holes, ua = 0, ub = E.L) {
  const hs = holes.filter((h) => h.y1 > y0 + 1e-3 && h.y0 < y1 - 1e-3 && h.u1 > ua && h.u0 < ub);
  const U = new Set([ua, ub]), Y = new Set([y0, y1]);
  for (const h of hs) { U.add(Math.max(ua, h.u0)); U.add(Math.min(ub, h.u1)); Y.add(Math.max(y0, h.y0)); Y.add(Math.min(y1, h.y1)); }
  const us = [...U].sort((a, b) => a - b), ys = [...Y].sort((a, b) => a - b);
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

function reveal(B, E, h, r, mat) {
  const t = [E.tx, 0, E.tz];
  B.quad(mat, P3(E, h.u0, h.y0, 0), P3(E, h.u0, h.y0, -r), P3(E, h.u0, h.y1, -r), P3(E, h.u0, h.y1, 0), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], t);
  B.quad(mat, P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y1, 0), P3(E, h.u1, h.y1, -r), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], [-t[0], 0, -t[2]]);
  B.quad(mat, P3(E, h.u1, h.y1, 0), P3(E, h.u0, h.y1, 0), P3(E, h.u0, h.y1, -r), P3(E, h.u1, h.y1, -r), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, -1, 0]);
  if (h.y0 > 0.01) B.quad(mat, P3(E, h.u0, h.y0, 0), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y0, -r), P3(E, h.u0, h.y0, -r), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, 1, 0]);
}

function punched(B, E, h) {
  const r = 0.13;
  reveal(B, E, h, r, 'w525Brick');
  const c = h.cell, uv = (s, t) => [(c + 0.004 + s * 0.992) / 4, t];
  B.quad('w525Win', P3(E, h.u0, h.y0, -r), P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y1, -r), P3(E, h.u0, h.y1, -r), uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1), [E.nx, 0, E.nz]);
  // thin sea-green sill flashing
  B.boxE('w525Win', E, h.u0 - 0.03, h.u1 + 0.03, h.y0 - 0.05, h.y0, -0.02, 0.04, { bottom: false, ends: false });
}

function storefront(B, E, h) {
  const r = 0.15;
  reveal(B, E, h, r, h.y0 < 0.01 || h.clad ? 'metal' : 'w525Brick');
  // light storefront, 1.5 m mullion modules aligned to the opening, transom at 3.0 m (Huntington refs); v = y / 4.1
  const m = Math.max(1, Math.round((h.u1 - h.u0) / 1.5)), U = (u) => (u - h.u0) / (h.u1 - h.u0) * m;
  B.quad('w525Store', P3(E, h.u0, h.y0, -r), P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y1, -r), P3(E, h.u0, h.y1, -r), [U(h.u0), h.y0 / 4.1], [U(h.u1), h.y0 / 4.1], [U(h.u1), h.y1 / 4.1], [U(h.u0), h.y1 / 4.1], [E.nx, 0, E.nz]);
  if (h.kind === 'door') B.boxE('dark', E, h.u0, h.u1, h.y1, h.y1 + 0.12, -r, 0.05);
}

/** glass stack / box bay: curtain wall from y0..y1 at depth d (0 = flush in wall hole) */
function stack(B, E, u0, u1, y0, y1, d, capL, capR) {
  const w = u1 - u0, mods = Math.max(1, Math.round(w / 1.25));
  const nn = [E.nx, 0, E.nz], t = [E.tx, 0, E.tz];
  const U = (u) => ((u - u0) / w) * mods / 2, V = (y) => (y - y0) / FH;
  const gd = d > 0 ? d : -0.06;
  B.quad('w525Curtain', P3(E, u0, y0, gd), P3(E, u1, y0, gd), P3(E, u1, y1, gd), P3(E, u0, y1, gd), [U(u0), V(y0)], [U(u1), V(y0)], [U(u1), V(y1)], [U(u0), V(y1)], nn);
  if (d > 0) {
    const k = d / 1.25 / 2;
    B.quad('w525Curtain', P3(E, u0, y0, 0), P3(E, u0, y0, d), P3(E, u0, y1, d), P3(E, u0, y1, 0), [0, V(y0)], [k, V(y0)], [k, V(y1)], [0, V(y1)], [-t[0], 0, -t[2]]);
    B.quad('w525Curtain', P3(E, u1, y0, d), P3(E, u1, y0, 0), P3(E, u1, y1, 0), P3(E, u1, y1, d), [0, V(y0)], [k, V(y0)], [k, V(y1)], [0, V(y1)], t);
    B.boxE('metal', E, u0 - 0.05, u1 + 0.05, y0 - 0.65, y0 + 0.05, 0.08, d + 0.06); // soffit / sill fascia
  } else {
    // jamb returns in the brick hole
    B.quad('metal', P3(E, u0, y0, 0), P3(E, u0, y0, gd), P3(E, u0, y1, gd), P3(E, u0, y1, 0), [0, y0], [0.1, y0], [0.1, y1], [0, y1], t);
    B.quad('metal', P3(E, u1, y0, gd), P3(E, u1, y0, 0), P3(E, u1, y1, 0), P3(E, u1, y1, gd), [0, y0], [0.1, y0], [0.1, y1], [0, y1], [-t[0], 0, -t[2]]);
  }
  const fd = Math.max(d, 0);
  // slab edge bands every floor + cap
  for (let f = 1; f < NF; f++) { const y = y0 + f * FH; B.boxE('metal', E, u0, u1, y - 0.1, y + 0.1, fd - 0.02, fd + 0.05, { ends: false }); }
  B.boxE('metal', E, u0 - 0.04, u1 + 0.04, y1 - 0.05, y1 + 0.22, -0.3, fd + 0.08);
  // corner posts
  if (capL) B.boxE('metal', E, u0, u0 + 0.12, y0, y1, fd - 0.02, fd + 0.06, { top: false, bottom: false });
  if (capR) B.boxE('metal', E, u1 - 0.12, u1, y0, y1, fd - 0.02, fd + 0.06, { top: false, bottom: false });
}

/** curved light-granite "WENTWORTH" monument: base step + 150 deg curved wall, text on the outer face (facing S) */
function monument(B, x, z) {
  // ortho shows a near-closed white ring ~4.5 x 3.2 m: 300 deg wall open toward the entrance (NNW)
  const seg = 24, a0 = Math.PI * 0.5 - Math.PI * 0.83, a1 = Math.PI * 0.5 + Math.PI * 0.83; // around +z (south)
  const rot = -0.5; // turn toward Huntington (SSE)
  const P = (a, r, y) => [x + Math.cos(a + rot) * r, y, z + Math.sin(a + rot) * r];
  const ring = (r0, r1, y0, y1, mat, text) => {
    for (let i = 0; i < seg; i++) {
      const t0 = a0 + (a1 - a0) * i / seg, t1 = a0 + (a1 - a0) * (i + 1) / seg;
      const n0 = [Math.cos(t0 + rot), 0, Math.sin(t0 + rot)];
      const s0 = 1 - i / seg, s1 = 1 - (i + 1) / seg; // text runs left->right seen from outside
      const tx = text && Math.abs((t0 + t1) / 2 - Math.PI * 0.5) < Math.PI * 0.34, q0 = 0.5 + ((Math.PI * 0.5 - t0) / (Math.PI * 0.68)), q1 = 0.5 + ((Math.PI * 0.5 - t1) / (Math.PI * 0.68));
      const uvO = tx ? [[q0, 0], [q1, 0], [q1, 0.5], [q0, 0.5]] : [[0, y0], [1, y0], [1, y1], [0, y1]];
      B.quad(tx ? 'w525Sign' : mat, P(t0, r1, y0), P(t1, r1, y0), P(t1, r1, y1), P(t0, r1, y1), ...uvO, n0);
      B.quad(mat, P(t1, r0, y0), P(t0, r0, y0), P(t0, r0, y1), P(t1, r0, y1), [0, y0], [1, y0], [1, y1], [0, y1], [-n0[0], 0, -n0[2]]);
      B.quad(mat, P(t0, r1, y1), P(t1, r1, y1), P(t1, r0, y1), P(t0, r0, y1), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
    }
    for (const [a, s] of [[a0, -1], [a1, 1]]) {
      const tn = [-Math.sin(a + rot) * s, 0, Math.cos(a + rot) * s];
      B.quad(mat, P(a, r0, y0), P(a, r1, y0), P(a, r1, y1), P(a, r0, y1), [0, y0], [1, y0], [1, y1], [0, y1], tn);
    }
  };
  ring(1.45, 2.3, 0.15, 0.5, 'witTrim', false);
  ring(1.7, 2.05, 0.5, 1.25, 'witTrim', true);
}

/** courtyard landscaping (inside the lot, off the public sidewalk): planting beds with granite curbs, groundcover,
 *  shrubs and small trees, enclosed toward Huntington Ave by a black iron picket fence (lead review / BPDA ortho:
 *  dark planted area along the west-wing courtyard wall, brown paved walk curving to the entrance at the apex). */
function courtyard(B, ctx) {
  const E8 = edgeFrame(POLY[8], POLY[9]), E9 = edgeFrame(POLY[9], POLY[10]);
  const EF = edgeFrame(POLY[8], POLY[13]); // courtyard front line (n -> Huntington, inside = negative d)
  const xz = (p) => [p[0], p[2]];
  const bedA = [xz(P3(EF, 0.6, 0, -0.55)), xz(P3(E8, 16.6, 0, 0.3)), xz(P3(E8, 15.6, 0, 2.4)), xz(P3(EF, 6.4, 0, -0.55))];
  const bedB = [xz(P3(E9, 6.3, 0, 0.3)), xz(P3(E9, 11.6, 0, 0.3)), xz(P3(E9, 11.6, 0, 1.6)), xz(P3(E9, 6.3, 0, 1.6))];
  const R = rng(5251);
  for (const bed of [bedA, bedB]) {
    B.prism('witTrim', bed, 0, 0.32, { top: false });
    B.band('witTrim', bed, 0.26, 0.32, 0.02, { bottom: false, inset: 0.15 });
    B.flat('hedge', bed, 0.3);
  }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const shrub = (p, r, h) => B.lathe('hedge', p[0], p[1], [[0.02, 0.28], [r, 0.3 + h * 0.35], [r * 0.8, 0.3 + h * 0.8], [0.02, 0.3 + h]], 7);
  const trees = [];   // seasonal: trunk + crown go to lib/handTrees.js (bare treekit model inside, crown dropped in winter)
  const tree = (p, h) => {
    trees.push({ x: p[0], y: 0.3, z: p[1], h: h * 0.95, w: 2.3, crowns: [latheCrown(p[0], p[1], [[0.05, h * 0.42], [1.1, h * 0.55], [1.25, h * 0.75], [0.8, h * 0.93], [0.05, h]], 8)], blossom: 0.35 });
  };
  // shrubs: hedge row behind the fence + clumps along the walls
  for (let t = 0.08; t < 0.95; t += 0.11) shrub(lerp(lerp(bedA[0], bedA[3], t), lerp(bedA[1], bedA[2], t), 0.15), 0.45 + R() * 0.15, 0.7 + R() * 0.3);
  for (let t = 0.12; t < 0.95; t += 0.16) shrub(lerp(lerp(bedA[0], bedA[1], t), lerp(bedA[3], bedA[2], t), 0.3), 0.5 + R() * 0.2, 0.8 + R() * 0.4);
  for (let t = 0.1; t < 0.95; t += 0.2) shrub(lerp(lerp(bedB[3], bedB[2], t), lerp(bedB[0], bedB[1], t), 0.4), 0.4 + R() * 0.1, 0.6 + R() * 0.2);
  for (const [t, s] of [[0.3, 0.55], [0.55, 0.5], [0.8, 0.5]]) tree(lerp(lerp(bedA[0], bedA[1], t), lerp(bedA[3], bedA[2], t), s), 4.2 + R() * 0.8);
  // black iron picket fence (1.1 m): along the Huntington side and the walk side of bed A, front of bed B
  const fences = [[xz(P3(EF, 0.35, 0, -0.3)), xz(P3(EF, 6.7, 0, -0.3)), xz(P3(E8, 15.4, 0, 2.7)), xz(P3(E8, 16.9, 0, 0.0))],
    [xz(P3(E9, 6.1, 0, 0.0)), xz(P3(E9, 6.1, 0, 1.8)), xz(P3(E9, 11.9, 0, 1.8))]];
  for (const f of fences) {
    for (let i = 0; i < f.length - 1; i++) {
      const E = edgeFrame(f[i], f[i + 1]);
      for (const [y0, y1] of [[0.12, 0.17], [0.98, 1.03]]) B.boxE('dark', E, 0, E.L, y0, y1, -0.015, 0.015, { ends: false, bottom: y0 < 0.5 });
      const k = Math.max(1, Math.round(E.L / 0.13));
      for (let j = 0; j <= k; j++) { const u = E.L * j / k; B.boxE('dark', E, u - 0.01, u + 0.01, 0, j % Math.round(2.4 / 0.13) ? 1.12 : 1.2, -0.01, 0.01, { bottom: false, top: false, ends: false, back: true }); }
    }
    ctx.colliders.addPolyline(f, 0, 1.2);
  }
  for (const bed of [bedA, bedB]) ctx.colliders.addPolygon(bed, 0, 0.6);
  return trees;
}
