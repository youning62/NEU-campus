// 50–58 Gainsborough St (盖恩斯伯勒街50-58号): Queen Anne commercial row, 3 storeys, red brick, on the SW side of
// Gainsborough St between Private Alley 234 (beside the Huntington corner block) and St. Stephen St.
// Round-2 1:1 module. Spec: research/buildings/gainsborough-50-58/spec.md.
// Ground storey: shopfront shells under a continuous brownstone sign band + sheet-metal cornice (signs/awnings/POIs
// belong to sb-gainsborough-corner). Floors 2–3: two-storey canted bays with copper hoods (50/52/54), a one-storey
// oriel and a front gable at 58, floor-3 fire-escape balconies, corbelled frieze + crenellated brick parapet.
// One-storey annex along St. Stephen St (BPDA, not in OSM) with a roof deck; one-storey rear additions (BPDA).
import { M, Frame, Batch, edgesOf, wallWithOpenings, windowAt, doorAt, glass, railing, fireEscape, flatRoof,
  roofBox, cylinder, chimney, lamp, collide, label, finish, seed, THREE } from './_kit/index.js';

export const meta = {
  name: '50–58 Gainsborough St', zh: '盖恩斯伯勒街50-58号', region: 'north',
  sources: ['mapillary:1179772841397395', 'mapillary:1653779189817698', 'mapillary:951016305441905',
    'mapillary:314631596704801', 'mapillary:581708492744598', 'mapillary:141200047991745', 'mapillary:1117342202102619',
    'mapillary:137952241642549', 'mapillary:1184301172010461', 'mapillary:753921148505240', 'mapillary:2208856716398641',
    'bpda:BOS-4ETQ3-8982E-K95O3'],
};
export const replaces = ['r15661298', 'r15661299', 'r15661300', 'r15661301'];

const C = {
  brick: '#ab5a43', rear: '#9c5240', brown: '#8a7563', trim: '#33261f', cornice: '#4a5a50', copper: '#5f8a76',
  shop: '#1f1d1b', iron: '#1f1e1c', roof: '#3d3b38', bulk: '#b8ab8c', bulkRoof: '#8f8775', deck: '#7a6650',
  coping: '#3a3633', door: '#3a2620',
};
// heights (spec.md)
const SHOP_T = 4.0, BAND_T = 4.9, CORN_T = 5.35, S2 = 6.0, H2 = 1.9, S3 = 8.85, H3 = 1.7;
const BAY_T = 10.75, FRIEZE = 11.05, PAR = 11.9, MERLON = 12.2, ROOF = 11.9, ANNEX = 5.55;
const BAY_D = 0.8;

// fronts (u from the SE end as seen from the street); bay = [u0,u1] two-storey canted bay; oriel = one storey
const HOUSES = [
  { n: '50', a: [176.1, -216.2], b: [171.6, -220.2], bay: [0.85, 3.0], flat: [4.5], esc: [3.4, 5.7],
    shop: [0.3, 4.35], door: 5.35 },
  { n: '52', a: [171.6, -220.2], b: [166.4, -224.7], bay: [3.3, 5.55], flat: [1.65], esc: [0.35, 2.95],
    shop: [1.6, 6.6], door: 0.85 },
  { n: '54', a: [166.4, -224.7], b: [161.5, -229.3], bay: [0.1, 3.25], flat: [4.95], esc: [3.65, 6.3],
    shop: [0.3, 4.85], door: 5.75 },
  { n: '58', a: [161.5, -229.3], b: [156.8, -233.6], oriel: [3.4, 5.6], flat: [1.6], flat3: [1.6, 4.5],
    shop: [0.3, 6.1], gable: 14.3 },
];
const MAIN = [[176.1, -216.2], [171.6, -220.2], [166.4, -224.7], [161.5, -229.3], [156.8, -233.6], [147.8, -223.7],
  [152.5, -219.4], [157.5, -214.9], [162.6, -210.3], [167.0, -206.2]];
// one-storey annex along St. Stephen St (BPDA 5.4–5.75 m), chamfered corner
const ANNEX_P = [[156.8, -233.6], [157.8, -233.5], [155.8, -235.3], [153.3, -235.0], [142.5, -222.9], [145.1, -218.0],
  [148.2, -222.6], [147.8, -223.7]];
// one-storey rear additions (BPDA)
const REAR = [
  { p: [[152.5, -219.4], [149.2, -214.0], [154.1, -209.5], [157.5, -214.9]], h: 4.7 },
  { p: [[157.5, -214.9], [154.1, -209.5], [159.1, -204.6], [162.6, -210.3]], h: 5.9 },
];
const near = (p, q, d = 0.3) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
const onSeg = (F, a, b) => (near(F.a, a) && near(F.b, b)) || (near(F.a, b) && near(F.b, a));

// ------------------------------------------------------------------------------------------------ parts
const win = (B, F, u, y, h, w = 0.95) => windowAt(B, F, u, y, { w, h, style: 'dhDark', frame: C.trim, depth: 0.16,
  lintel: 'flat', lintelColor: C.brown, lintelH: 0.22, sill: { color: C.brown, h: 0.1, proj: 0.07, ext: 0.06 } });

/** storefront: opening + recessed glazing (stall riser, transom, mullions); optional door panel index */
function storefront(B, F, ops, s0, s1, { doorAt: dI = -1 } = {}) {
  const y0 = 0.15, y1 = SHOP_T - 0.05, d = 0.3, tr = 3.25;
  ops.push({ u0: s0, u1: s1, y0, y1, depth: d });
  const n = Math.max(1, Math.round((s1 - s0) / 1.25));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
    if (i === dI) glass(B, F, a + 0.06, b - 0.06, y0 + 0.02, tr - 0.05, -d + 0.03, 'door');
    else glass(B, F, a, b, y0 + 0.5, tr - 0.05, -d + 0.03, 'store');
    glass(B, F, a, b, tr + 0.05, y1, -d + 0.03, 'store');
  }
  for (let i = 0; i <= n; i++) { const m = s0 + ((s1 - s0) * i) / n; B.box(M.smooth, C.shop, F, m - 0.05, m + 0.05, y0, y1, -d + 0.01, -d + 0.09, 'flr'); }
  B.box(M.smooth, C.shop, F, s0, s1, y0, y0 + 0.5, -d + 0.01, -d + 0.07, 'ft');
  B.box(M.smooth, C.shop, F, s0, s1, tr - 0.05, tr + 0.05, -d + 0.01, -d + 0.09, 'ftd');
  B.box(M.stone, C.brown, F, s0, s1, y0, y0 + 0.04, -d, 0, 't');
}
/** sign band + sheet-metal shop cornice over [u0,u1] */
function shopCornice(B, F, u0, u1) {
  B.box(M.stone, C.brown, F, u0, u1, SHOP_T, BAND_T, -0.01, 0.14, 'ftd');
  B.box(M.smooth, C.cornice, F, u0, u1, BAND_T, BAND_T + 0.14, -0.01, 0.3, 'fd');
  B.box(M.smooth, C.cornice, F, u0, u1, BAND_T + 0.14, CORN_T - 0.12, -0.01, 0.55, 'fd');
  B.box(M.smooth, C.cornice, F, u0, u1, CORN_T - 0.12, CORN_T, -0.01, 0.92, 'ftd');
}
/** small copper pediment hood centred at u (base y, width w) */
function hood(B, F, u, y, w) {
  const a = u - w / 2, b = u + w / 2, t = y + 0.12, ap = t + 0.42, p = 0.16;
  B.box(M.metal, C.copper, F, a, b, y, t, 0, p, 'ftdlr');
  B.tri(M.metal, C.copper, F.p(a, t, p), F.p(b, t, p), F.p(u, ap, p));
  B.quad(M.metal, C.copper, F, [[a - 0.04, t - 0.01, p + 0.03], [u, ap + 0.02, p + 0.03], [u, ap + 0.02, 0], [a - 0.04, t - 0.01, 0]]);
  B.quad(M.metal, C.copper, F, [[u, ap + 0.02, p + 0.03], [b + 0.04, t - 0.01, p + 0.03], [b + 0.04, t - 0.01, 0], [u, ap + 0.02, 0]]);
}
/** canted bay on wall F between u0..u1, depth D, from y0 to y1, windows per floor [sill,h]; returns facet frames */
function cantedBay(B, F, u0, u1, y0, y1, floors, { D = BAY_D, c = 0.5, hip = false } = {}) {
  const P = [F.xz(u0, 0), F.xz(u0 + c, D), F.xz(u1 - c, D), F.xz(u1, 0)];
  const fs = [new Frame(P[0], P[1]), new Frame(P[1], P[2]), new Frame(P[2], P[3])];
  fs.forEach((Fa, k) => {
    const ops = [], w = k === 1 ? Math.min(1.3, Fa.len - 0.4) : Math.min(0.6, Fa.len - 0.3);
    for (const [s, h] of floors) ops.push(win(B, Fa, Fa.len / 2, s, h, w));
    wallWithOpenings(B, Fa, 0, Fa.len, y0, y1, ops, { mat: M.brick, color: C.brick, depth: 0.16 });
    B.box(M.stone, C.brown, Fa, -0.02, Fa.len + 0.02, y0, y0 + 0.25, -0.01, 0.05, 'ft');               // base course
    B.box(M.smooth, C.trim, Fa, -0.05, Fa.len + 0.05, y1, y1 + 0.25, -0.02, 0.12, 'ftd');                 // cap cornice
  });
  const P3 = (q, y) => [q[0], y, q[1]];
  const top = y1 + 0.25;
  if (!hip) {                                                                                            // flat top
    B.tri(M.roof, C.roof, P3(P[0], top), P3(P[2], top), P3(P[1], top));
    B.tri(M.roof, C.roof, P3(P[0], top), P3(P[3], top), P3(P[2], top));
  } else {                                                                                               // hipped roof to the wall
    const r = 0.55, Q = [F.xz(u0 + 0.3, 0), F.xz(u1 - 0.3, 0)];
    const ins = (q) => P3(q, top + r);
    B.wquad(M.roof, C.roof, P3(P[1], top), P3(P[2], top), ins(Q[1]), ins(Q[0]));
    B.tri(M.roof, C.roof, P3(P[0], top), P3(P[1], top), ins(Q[0]));
    B.tri(M.roof, C.roof, P3(P[2], top), P3(P[3], top), ins(Q[1]));
  }
  return fs;
}
/** corbel frieze + crenellated brick parapet along u0..u1 of F */
function roofline(B, F, u0, u1) {
  B.box(M.stone, C.brown, F, u0, u1, FRIEZE, FRIEZE + 0.15, -0.01, 0.1, 'ftd');
  const n = Math.max(1, Math.round((u1 - u0) / 0.42));
  for (let j = 0; j < n; j++) { const u = u0 + ((u1 - u0) * (j + 0.5)) / n; B.box(M.brick, C.brick, F, u - 0.1, u + 0.1, FRIEZE + 0.15, FRIEZE + 0.5, -0.01, 0.12, 'fdlr'); }
  B.box(M.brick, C.brick, F, u0, u1, FRIEZE + 0.5, FRIEZE + 0.62, -0.01, 0.16, 'ftd');
  const m = Math.max(1, Math.round((u1 - u0) / 0.6));
  for (let j = 0; j < m; j++) { const u = u0 + ((u1 - u0) * (j + 0.5)) / m; B.box(M.brick, C.brick, F, u - 0.16, u + 0.16, PAR, MERLON, -0.25, 0.06, 'ftlr'); }
  B.quad(M.brick, C.brick, F, [[u1, ROOF, -0.25], [u0, ROOF, -0.25], [u0, PAR, -0.25], [u1, PAR, -0.25]]);
  B.box(M.stone, C.coping, F, u0, u1, PAR - 0.04, PAR, -0.25, 0.04, 't');
}

export async function build(ctx) {
  seed(5058);
  const B = new Batch();
  const fronts = [];

  // ---------------------------------------------------------------- Gainsborough fronts
  for (const H of HOUSES) {
    const F = new Frame(H.a, H.b); fronts.push(F);
    const L = F.len;
    // ground storey
    {
      const ops = [];
      storefront(B, F, ops, H.shop[0], H.shop[1], { doorAt: H.n === '58' ? 4 : 1 });
      if (H.door != null) ops.push(doorAt(B, F, H.door, 0.15, { w: 0.95, h: 3.0, transom: 0.55, color: C.door, depth: 0.35 }));
      wallWithOpenings(B, F, 0, L, 0, SHOP_T, ops, { mat: M.brick, color: C.brick, depth: 0.3 });
      shopCornice(B, F, 0, L);
      for (const u of [H.shop[0] - 0.15, H.shop[1] + 0.15]) if (u > 0.2 && u < L - 0.2) lamp(B, F, u, 2.7, { s: 0.8 });
    }
    // upper storeys
    {
      const ops = [];
      const bay = H.bay || H.oriel;
      for (const u of H.flat) ops.push(win(B, F, u, S2, H2));
      for (const u of (H.flat3 || H.flat)) ops.push(win(B, F, u, S3, H3));
      // wall: skip behind the bay (bay facets close it)
      if (bay) {
        const yb = H.bay ? BAY_T + 0.25 : S3 - 0.5;
        wallWithOpenings(B, F, 0, bay[0], CORN_T, PAR, ops, { mat: M.brick, color: C.brick, depth: 0.16 });
        wallWithOpenings(B, F, bay[1], L, CORN_T, PAR, ops, { mat: M.brick, color: C.brick, depth: 0.16 });
        wallWithOpenings(B, F, bay[0], bay[1], yb, PAR, ops, { mat: M.brick, color: C.brick, depth: 0.16 });
      } else wallWithOpenings(B, F, 0, L, CORN_T, PAR, ops, { mat: M.brick, color: C.brick, depth: 0.16 });
      if (H.bay) {
        const fs = cantedBay(B, F, H.bay[0], H.bay[1], CORN_T, BAY_T, [[S2, H2], [S3, H3]]);
        hood(B, fs[1], fs[1].len / 2, S2 + H2 + 0.12, Math.min(1.6, fs[1].len + 0.1));
      }
      if (H.oriel) cantedBay(B, F, H.oriel[0], H.oriel[1], CORN_T, S3 - 0.75, [[S2, H2]], { hip: true });
      // band between floors (brownstone string course at floor 3 sill level, flat parts)
      for (const [a, b] of bay ? [[0, bay[0]], [bay[1], L]] : [[0, L]]) if (b - a > 0.05) B.box(M.stone, C.brown, F, a, b, S3 - 0.32, S3 - 0.16, -0.01, 0.06, 'ftd');
      roofline(B, F, 0, L);
      if (H.esc) fireEscape(B, F, H.esc[0], H.esc[1], [S3 - 0.1], { d: 0.85, color: C.iron });
    }
    // 58: front gable with raking coping + chimney at its NW foot
    if (H.gable) {
      const um = L / 2;
      B.tri(M.brick, C.brick, F.p(0, MERLON, 0), F.p(L, MERLON, 0), F.p(um, H.gable, 0));
      B.tri(M.brick, C.brick, F.p(L, MERLON, -0.3), F.p(0, MERLON, -0.3), F.p(um, H.gable, -0.3));
      B.box(M.brick, C.brick, F, 0, L, PAR, MERLON, -0.3, 0, 'b');
      const rk = (ua, ya, ub, yb) => {
        const Lr = Math.hypot(ub - ua, yb - ya), nx = -(yb - ya) / Lr, ny = (ub - ua) / Lr;
        B.quad(M.stone, C.brown, F, [[ua, ya, 0.1], [ub, yb, 0.1], [ub + nx * 0.22, yb + ny * 0.22, 0.1], [ua + nx * 0.22, ya + ny * 0.22, 0.1]]);
        B.quad(M.stone, C.brown, F, [[ub + nx * 0.22, yb + ny * 0.22, 0.1], [ub + nx * 0.22, yb + ny * 0.22, -0.35], [ua + nx * 0.22, ya + ny * 0.22, -0.35], [ua + nx * 0.22, ya + ny * 0.22, 0.1]]);
      };
      rk(-0.1, MERLON, um, H.gable); rk(um, H.gable, L + 0.1, MERLON);
      // corbelled brick band across the gable base and a small round vent
      B.box(M.stone, C.brown, F, 0.3, L - 0.3, MERLON + 0.35, MERLON + 0.5, 0, 0.08, 'ftd');
      const [cx, cz] = F.xz(L - 0.45, -0.6);
      chimney(B, cx, cz, ROOF, 3.3, { w: 0.7, d: 0.9, rot: Math.atan2(-F.tz, F.tx), color: C.rear });
    }
  }
  const F58 = fronts[3];

  // ---------------------------------------------------------------- 58 side wall on St. Stephen (above the annex)
  const FS = new Frame([156.8, -233.6], [147.8, -223.7]);
  {
    const ops = [];
    for (const u of [1.5, 4.3, 8.5, 11.3]) { ops.push(win(B, FS, u, S2, H2)); ops.push(win(B, FS, u, S3, H3)); }
    wallWithOpenings(B, FS, 0, FS.len, ANNEX - 0.1, PAR, ops, { mat: M.brick, color: C.brick, depth: 0.16 });
    B.box(M.stone, C.brown, FS, 0, FS.len, S3 - 0.32, S3 - 0.16, -0.01, 0.06, 'ftd');
    roofline(B, FS, 0, FS.len);
    for (const u of [6.4, 12.9]) {                                                         // chimney piers
      B.box(M.brick, C.brick, FS, u - 0.4, u + 0.4, ANNEX, 13.4, -0.4, 0.22, 'ftlr');
      B.box(M.stone, C.coping, FS, u - 0.48, u + 0.48, 13.4, 13.55, -0.48, 0.3, 'ftdlr');
    }
  }
  // ---------------------------------------------------------------- annex (one storey, St. Stephen)
  {
    for (const F of edgesOf(ANNEX_P)) {
      if (onSeg(F, [147.8, -223.7], [156.8, -233.6])) continue;                            // against 58's side wall
      const ops = [];
      const isFront = onSeg(F, [157.8, -233.5], [155.8, -235.3]), isCham = onSeg(F, [155.8, -235.3], [153.3, -235.0]);
      const isNW = onSeg(F, [153.3, -235.0], [142.5, -222.9]);
      if (isFront) storefront(B, F, ops, 0.2, F.len - 0.2);
      else if (isCham) { storefront(B, F, ops, 0.2, F.len - 0.2, { doorAt: 1 }); }
      else if (isNW) {
        for (const u of [3.6, 7.4, 11.2]) ops.push(windowAt(B, F, u, 2.7, { w: 1.5, h: 0.85, style: 'fixed', lights: [2, 1], frame: C.trim, depth: 0.15, lintel: 'none', sill: { color: C.brown } }));
        ops.push(doorAt(B, F, 9.3, 0.15, { w: 1.0, h: 2.3, color: C.door, depth: 0.25 }));
      }
      wallWithOpenings(B, F, 0, F.len, 0, ANNEX, ops, { mat: M.brick, color: isFront || isCham ? C.brick : C.rear, depth: 0.25 });
      if (isFront || isCham) shopCornice(B, F, 0, F.len);
      else B.box(M.smooth, C.coping, F, -0.05, F.len + 0.05, ANNEX - 0.3, ANNEX, -0.02, 0.1, 'ftd');
      B.quad(M.brick, C.rear, F, [[F.len, ANNEX - 0.2, -0.25], [0, ANNEX - 0.2, -0.25], [0, ANNEX, -0.25], [F.len, ANNEX, -0.25]]);
    }
    flatRoof(B, ANNEX_P, ANNEX - 0.2, { color: C.roof });
    // timber roof deck + railing outside 58's floor 2 (Gainsborough end)
    const FN = new Frame([153.3, -235.0], [142.5, -222.9]);
    const deck = [[157.8, -233.5], [155.8, -235.3], [153.3, -235.0], FN.xz(4.6, 0), FS.xz(4.0, 0), [156.8, -233.6]];
    flatRoof(B, deck, ANNEX - 0.1, { color: C.deck });
    railing(B, FN, 0.05, 4.6, ANNEX - 0.1, { w: -0.15, h: 1.0, color: C.iron, step: 0.12 });
    railing(B, new Frame([155.8, -235.3], [153.3, -235.0]), 0.05, 2.45, ANNEX - 0.1, { w: -0.15, h: 1.0, color: C.iron, step: 0.12 });
    railing(B, new Frame([157.8, -233.5], [155.8, -235.3]), 0.3, 2.6, ANNEX - 0.1, { w: -0.15, h: 1.0, color: C.iron, step: 0.12 });
  }
  // ---------------------------------------------------------------- rear additions
  for (const R of REAR) {
    for (const F of edgesOf(R.p)) {
      if (onSeg(F, R.p[0], R.p[3])) continue;                                               // against the rear wall
      if (R.h < 5 && onSeg(F, [157.5, -214.9], [154.1, -209.5])) continue;                  // shared with the taller one
      const ops = [];
      if (F.len > 5) { ops.push(windowAt(B, F, F.len * 0.3, 1.2, { w: 1.0, h: 1.5, style: 'dhDark', frame: C.trim, lintel: 'soldier', brickColor: C.rear, sill: { color: C.brown } })); ops.push(doorAt(B, F, F.len * 0.7, 0.0, { w: 0.95, h: 2.2, color: C.door, depth: 0.2 })); }
      wallWithOpenings(B, F, 0, F.len, 0, R.h, ops, { mat: M.brick, color: C.rear });
      B.box(M.smooth, C.coping, F, 0, F.len, R.h, R.h + 0.1, -0.25, 0.04, 'ftd');
      B.quad(M.brick, C.rear, F, [[F.len, R.h - 0.3, -0.25], [0, R.h - 0.3, -0.25], [0, R.h, -0.25], [F.len, R.h, -0.25]]);
    }
    flatRoof(B, R.p, R.h - 0.3, { color: C.roof });
  }
  // ---------------------------------------------------------------- rear walls + alley side of 50
  {
    const rears = [[[147.8, -223.7], [152.5, -219.4]], [[152.5, -219.4], [157.5, -214.9]], [[157.5, -214.9], [162.6, -210.3]], [[162.6, -210.3], [167.0, -206.2]]];
    rears.forEach(([a, b], k) => {
      const F = new Frame(a, b), ops = [];
      for (const u of [F.len * 0.3, F.len * 0.72]) { for (const y of [S2, S3]) ops.push(windowAt(B, F, u, y, { w: 0.9, h: 1.6, style: 'dhDark', frame: C.trim, lintel: 'soldier', brickColor: C.rear, sill: { color: C.brown } })); }
      const y0 = k === 1 ? 4.7 : k === 2 ? 5.9 : 0;
      if (k === 3) { ops.push(windowAt(B, F, F.len * 0.3, 1.3, { w: 0.9, h: 1.5, style: 'dhDark', frame: C.trim, lintel: 'soldier', brickColor: C.rear, sill: false })); ops.push(doorAt(B, F, F.len * 0.72, 0, { w: 0.95, h: 2.2, color: C.door })); }
      wallWithOpenings(B, F, 0, F.len, y0, PAR + 0.1, ops, { mat: M.brick, color: C.rear });
      B.box(M.smooth, C.coping, F, 0, F.len, PAR + 0.1, PAR + 0.2, -0.25, 0.04, 'ftd');
      B.quad(M.brick, C.rear, F, [[F.len, ROOF, -0.25], [0, ROOF, -0.25], [0, PAR + 0.1, -0.25], [F.len, PAR + 0.1, -0.25]]);
      if (k === 0 || k === 3) fireEscape(B, F, F.len * 0.42, F.len * 0.42 + 2.6, [S2 - 0.15, S3 - 0.15], { d: 0.9, color: C.iron });
    });
    const FA = new Frame([167.0, -206.2], [176.1, -216.2]), ops = [];
    for (const u of [3.2, 6.6, 10.0]) for (const y of [S2, S3]) ops.push(win(B, FA, u, y, y === S2 ? H2 : H3));
    ops.push(doorAt(B, FA, 5.0, 0.0, { w: 0.95, h: 2.3, color: C.door, depth: 0.25 }));
    ops.push(windowAt(B, FA, 9.0, 1.6, { w: 0.8, h: 1.2, style: 'dhDark', frame: C.trim, lintel: 'soldier', brickColor: C.rear, sill: false }));
    wallWithOpenings(B, FA, 0, FA.len, 0, PAR + 0.1, ops, { mat: M.brick, color: C.rear });
    B.box(M.smooth, C.coping, FA, 0, FA.len, PAR + 0.1, PAR + 0.2, -0.25, 0.04, 'ftd');
    B.quad(M.brick, C.rear, FA, [[FA.len, ROOF, -0.25], [0, ROOF, -0.25], [0, PAR + 0.1, -0.25], [FA.len, PAR + 0.1, -0.25]]);
    // front-corner return: sign band / cornice / frieze wrap 1 m onto the alley side
    shopCornice(B, FA, FA.len - 1.0, FA.len);
    roofline(B, FA, FA.len - 1.0, FA.len);
    fireEscape(B, FA, 6.9, 9.4, [S2 - 0.15, S3 - 0.15], { d: 0.9, color: C.iron });
  }
  // ---------------------------------------------------------------- roof: deck, bulkheads, vents
  flatRoof(B, MAIN, ROOF, { color: C.roof });
  const rot = Math.atan2(-F58.tz, F58.tx);
  for (const [x, z] of [[167.25, -216.6], [159.65, -223.65]]) {
    roofBox(B, x, z, ROOF, 2.4, 2.4, 14.2 - ROOF, { rot, color: C.bulk });
    const g = new THREE.CylinderGeometry(0.55, 1.95, 1.15, 4, 1, false); g.deleteAttribute('uv');
    const m = new THREE.Matrix4().makeRotationY(rot + Math.PI / 4); m.setPosition(x, 14.2 + 0.575, z);
    B.geom(M.roof, C.bulkRoof, g, m);
  }
  for (const [x, z] of [[172.0, -212.5], [163.0, -219.0], [155.0, -226.5], [168.5, -211.0]]) cylinder(B, x, z, ROOF, 0.15, 0.7, { color: '#9a9a96', seg: 8 });
  roofBox(B, 161.0, -215.5, ROOF, 1.3, 0.9, 0.5, { rot, color: '#a9aba7' });

  // ---------------------------------------------------------------- colliders, label
  collide(ctx, MAIN, PAR + 0.2);
  collide(ctx, ANNEX_P, ANNEX);
  for (const R of REAR) collide(ctx, R.p, R.h);
  const F52 = fronts[1];
  label(ctx, { name: meta.name, zh: meta.zh, poly: MAIN, view: F52.xz(F52.len / 2, 9), look: F52.xz(F52.len / 2, 0) });
  finish(ctx, B, 'gainsborough-50-58');
}
