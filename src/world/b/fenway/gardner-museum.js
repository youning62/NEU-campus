// Isabella Stewart Gardner Museum, 25 Evans Way (Fenway).
//  * Fenway Court (1901-03, Willard T. Sears for I. S. Gardner): 4-storey tan-brick Venetian palazzo block
//    25 x 48.8 m, deep bracketed eaves (soffit 19.8 m), low red-tile hipped roof ring around the glass-roofed
//    courtyard (gable ridge 25.9 m, BPDA), tall brick chimneys, dark downspouts with diagonal runs, the north
//    facade's raised-brick "Y" with the oriel, carved entrance surround, Venetian arched window groups /
//    iron balconies / oriel on Palace Rd; 2-storey low east wing (10 m) + Monk's Garden wall along Evans Way.
//  * Renzo Piano wing (2012): copper-clad + glass volumes (19-21.5 m, BPDA), horizontal glass fins on the
//    Palace Rd facade and the stair bay on Evans Way, glass lobby with glass canopy on Evans Way, long
//    greenhouse with sloping glass roof, glass link to the palace.
// Local frame: s along the north facade (east), t along the Palace Rd facade (south), origin = NW corner of the palace.
// Spec + sources: research/buildings/gardner-museum/spec.md
import { fenwayKit, edgeFrame, P3, holedWall, windowTrim, yawTo } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { gardnerMaterials } from './_gardner-museum/mats.js';

export const meta = {
  name: 'Isabella Stewart Gardner Museum',
  zh: '伊莎贝拉·斯图尔特·加德纳博物馆',
  region: 'fenway',
  sources: [
    'osm:w29650851', 'bpda:BOS-G4BFZ-Q4PRF-CY5LK', 'bpda:BOS-IAPA9-QZWQE-W4R6A', 'bpda:BOS-1SRE1-UYCF0-4HP70', 'bpda:BOS-5EXLX-GTRHJ-L1GCF', 'bpda:ortho-2023',
    'commons:File:Isabella Stewart Gardner Museum original building "Fenway Court".jpg', 'commons:File:ISGardnerMuseum.JPG',
    'commons:File:2012 GardnerMuseum Boston USA 3.jpg', 'commons:File:2012 GardnerMuseum Boston USA 4.jpg',
    'commons:File:Isabella Stewart Gardner Museum New Wing.jpg', 'commons:File:20180527 - 05 - Boston, MA (Isabella Stewart Gardner Museum).jpg',
    'commons:File:2012 GardnerMuseum Boston USA 2.jpg',
    'mapillary:29222380657381800', 'mapillary:2466317677439524', 'mapillary:2363871934426331', 'mapillary:1188810840498095',
    'mapillary:2360981038033374', 'mapillary:268176655038891', 'mapillary:224209112836040', 'mapillary:1756219408123818',
    'mapillary:443770954882420',
  ],
};
export const replaces = ['w29650851'];

// ---- local frame ---------------------------------------------------------------------------------------
const O = [-803.9, 101.0], S = [0.8975, 0.4407], T = [-0.4415, 0.8973];
const W = (s, t) => [O[0] + S[0] * s + T[0] * t, O[1] + S[1] * s + T[1] * t];
const W3 = (s, t, y) => { const p = W(s, t); return [p[0], y, p[1]]; };
const FN = (sa, ta, sb, tb) => edgeFrame(W(sa, ta), W(sb, tb));
/** outward faces of a rectangle: n (t0, a = east end), w (s0, a = north end), s (t1, a = west end), e (s1, a = south end) */
const faces = (s0, t0, s1, t1) => ({ n: FN(s1, t0, s0, t0), w: FN(s0, t0, s0, t1), s: FN(s0, t1, s1, t1), e: FN(s1, t1, s1, t0) });
const rect = (s0, t0, s1, t1) => [W(s0, t0), W(s1, t0), W(s1, t1), W(s0, t1)];

// palace
const PS = 25, PT = 48.8, EAVE = 19.8, OVH = 1.0, RIDGE_IN = 22.1, INSET = 5.5;
const LW = { s0: 25, s1: 31.7, t0: 1.6, t1: 48.8, h: 9.7 };   // low east wing
// Piano wing (BPDA BOS-IAPA9: west block 21-22 m, NE block 20 m, rest 19 m)
const PW = { s0: 2.1, s1: 36.9, t0: 63.4, t1: 95.1 };
const GF = 4.6;                                             // Piano wing ground-floor (lobby) height
const FLOORS = [GF, 8.8, 13.0, 17.2];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  gardnerMaterials(K);
  const B = K.builder();
  const R = rng(1903);
  const up = [0, 1, 0];
  const flat = (m, s0, t0, s1, t1, y, down = false) => B.flat(m, rect(s0, t0, s1, t1), y, null, down);
  const wq = (m, E, u0, u1, y0, y1, d = 0) => B.quad(m, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [u0, y0], [u1, y0], [u1, y1], [u0, y1], [E.nx, 0, E.nz]);
  const pipe = (E, u0, y0, u1, y1, r = 0.065, d = 0.12, m = 'dark', rz = r) => {
    const du = u1 - u0, dy = y1 - y0, L = Math.hypot(du, dy) || 1e-6;
    const X = [E.tx * du / L, dy / L, E.tz * du / L], N = [E.nx, 0, E.nz];
    const Z = [X[1] * N[2] - X[2] * N[1], X[2] * N[0] - X[0] * N[2], X[0] * N[1] - X[1] * N[0]];
    B.boxAxes(m, P3(E, (u0 + u1) / 2, (y0 + y1) / 2, d), X, N, Z, L / 2 + (rz === r ? r : 0), r, rz);
  };
  /** brick wall with recessed multi-pane windows; win: {c, w, y0, y1, arch?, glass?} */
  const palaceWall = (E, y0, y1, wins, { trim = true, u0 = 0, u1 = E.L } = {}) => {
    const holes = wins.map((o) => ({ u0: o.c - o.w / 2, u1: o.c + o.w / 2, y0: o.y0, y1: o.y1, arch: !!o.arch, glass: o.glass || 'gWin', cell: o.glass ? -1 : (R() * 16) | 0 }));
    holedWall(B, 'gBrick', E, 0, y0, y1, holes, { reveal: 0.24, u0, u1 });
    if (trim) for (const h of holes) if (h.glass === 'gWin') windowTrim(B, 'gTrim', E, h, 'none');
  };

  // ======================================================================================================
  // PALACE (Fenway Court)
  // ======================================================================================================
  const PF = faces(0, 0, PS, PT);
  // ---- north facade (u from the east end; Y centred at 12.5) ----
  {
    const E = PF.n, cs = [2.5, 5.9, 9.3, 15.7, 19.1, 22.5];
    const wins = [];
    for (const c of cs) {
      if (Math.abs(c - 10.5) > 2.2) wins.push({ c, w: 1.3, y0: 0.9, y1: 2.5 });       // basement
      wins.push({ c, w: 1.7, y0: 4.4, y1: 8.55 });                                        // 1st floor (gallery)
      wins.push({ c, w: 1.7, y0: 10.7, y1: 14.8 });                                       // 2nd floor
    }
    for (const c of [2.9, 6.2, 18.8, 22.1]) wins.push({ c, w: 1.35, y0: 16.9, y1: 19.2 }); // top floor
    palaceWall(E, 0, EAVE, wins);
    // balconettes on the top-floor windows (wrought iron, lower half)
    for (const c of [2.9, 6.2, 18.8, 22.1]) railing(B, E, c - 0.75, c + 0.75, 16.9, 17.75, 0.02, 0.22);
    // raised-brick "Y" (hides the downspouts): two arms from the eave converging at 13.5 m, stem down to the door
    const Yc = 12.5;
    for (const sg of [-1, 1]) pipe(E, Yc + sg * 3.7, EAVE, Yc + sg * 0.2, 13.4, 0.11, 0.11, 'gBrickY', 0.62);
    B.boxE('gBrickY', E, Yc - 0.55, Yc + 0.55, 4.95, 13.6, 0, 0.2, { bottom: false });
    B.boxE('gTrim', E, Yc - 0.35, Yc + 0.35, 11.2, 12.2, 0.2, 0.26);                   // carved plaques on the stem
    B.boxE('gTrim', E, Yc - 0.3, Yc + 0.3, 7.6, 8.4, 0.2, 0.26);
    // oriel (3-sided bay window) on the Y, corbelled stone base
    oriel(B, E, 10.7, 14.3, 16.1, 19.6, 0.9);
    // small arched stone niches on the top floor
    for (const c of [7.75, 17.2]) B.boxE('gTrim', E, c - 0.25, c + 0.25, 17.6, 18.4, 0, 0.04);
    // entrance: carved stone surround (St George relief lintel) + door, and the grey vestibule box to its west
    const dc = 10.5;
    B.boxE('gTrim', E, dc - 1.2, dc + 1.2, 0, 4.9, 0, 0.3);
    B.boxE('gTrim', E, dc - 1.3, dc + 1.3, 3.8, 4.95, 0.3, 0.4);
    B.boxE('door', E, dc - 0.7, dc + 0.7, 0, 3.0, 0.3, 0.32, { top: false, bottom: false, ends: false });
    // downspouts: verticals near the corners, diagonal run to the corner
    pipe(E, 4.6, EAVE, 4.6, 10.9); pipe(E, 4.6, 10.9, 0, 9.6);
    pipe(E, 20.4, EAVE, 20.4, 10.9); pipe(E, 20.4, 10.9, 25, 9.6);
  }
  // ---- west facade, Palace Road (u = t from the north corner) ----
  {
    const E = PF.w, wins = [];
    for (const c of [2.9, 6.6, 10.5, 17.9, 25.2, 32.5, 45.2]) wins.push({ c, w: 1.1, y0: 1.0, y1: 2.6 });
    for (const c of [2.6, 10.4, 17.6, 24.9, 31.75]) wins.push({ c, w: 1.7, y0: 4.4, y1: 8.7 });
    for (let k = 0; k < 5; k++) wins.push({ c: 39.6 + k * 1.55, w: 1.15, y0: 4.7, y1: 8.4, arch: true });   // Venetian arched group
    for (const c of [2.5, 10.1, 17.2, 24.1, 31.1]) wins.push({ c, w: 1.6, y0: 10.7, y1: 14.8 });
    for (let k = 0; k < 4; k++) wins.push({ c: 40.4 + k * 1.05, w: 0.72, y0: 10.7, y1: 13.9, arch: true }); // lancets
    for (const c of [2.5, 8.0, 11.75, 16.75, 23.6, 30.5, 44.5]) wins.push({ c, w: 1.15, y0: 16.8, y1: 19.2 });
    wins.push({ c: 39.8, w: 1.6, y0: 0, y1: 2.8, arch: true, glass: 'door' });                           // arched side door
    palaceWall(E, 0, EAVE, wins);
    for (const [a, b] of [[7.25, 11.25], [22.6, 26.9]]) balcony(B, E, a, b, 16.3, 0.9);
    oriel(B, E, 36.6, 43.25, 15.8, 19.6, 1.0);
    // stone frames of the arched groups
    B.boxE('gTrim', E, 38.8, 47.3, 4.45, 4.6, 0, 0.08); B.boxE('gTrim', E, 39.8, 44.9, 10.45, 10.6, 0, 0.08);
    // downspouts
    pipe(E, 0, 9.6, 4.5, 8.8); pipe(E, 4.5, EAVE, 4.5, 4.8); pipe(E, 4.5, 4.8, 21.0, 2.5);
    pipe(E, 20.6, EAVE, 20.6, 2.5); pipe(E, 21.0, 2.5, 34.6, 3.6); pipe(E, 34.9, EAVE, 34.9, 3.4); pipe(E, 21.0, 2.5, 21.0, 0);
  }
  // ---- south facade (garden between palace and Piano wing; u = s from the west) ----
  {
    const E = PF.s, wins = [];
    for (const c of [3, 6.5, 10, 13.5]) { wins.push({ c, w: 1.5, y0: 4.4, y1: 8.5 }); wins.push({ c, w: 1.5, y0: 10.7, y1: 14.8 }); wins.push({ c, w: 1.1, y0: 1.0, y1: 2.5 }); }
    for (const c of [17, 21.5]) wins.push({ c, w: 1.5, y0: 10.7, y1: 14.8 });
    for (const c of [3, 7, 13.5, 17, 21.5]) wins.push({ c, w: 1.2, y0: 16.9, y1: 19.2 });
    palaceWall(E, 0, EAVE, wins);
    pipe(E, 15.6, EAVE, 15.6, 0);
  }
  // ---- east facade above the low wing (u from the south end) ----
  {
    const E = PF.e, wins = [];
    for (let c = 2.8; c < 46; c += 4.4) { wins.push({ c, w: 1.5, y0: 11.0, y1: 14.8 }); wins.push({ c, w: 1.15, y0: 16.9, y1: 19.2 }); }
    palaceWall(E, LW.h, EAVE, wins);
    palaceWall(E, 0, LW.h, [], { u0: PT - LW.t0, u1: PT });
    pipe(E, 24.4, EAVE, 24.4, LW.h);
  }
  // ---- eaves: fascia, soffit, brackets ----
  {
    const outer = [[-OVH, -OVH], [PS + OVH, -OVH], [PS + OVH, PT + OVH], [-OVH, PT + OVH]].map(([s, t]) => W(s, t));
    B.flat('dark', outer, EAVE, [rect(0, 0, PS, PT)], true);                             // soffit
    for (const E of [PF.n, PF.w, PF.s, PF.e]) {
      B.boxE('dark', E, -OVH, E.L + OVH, EAVE, EAVE + 0.32, OVH - 0.06, OVH, { top: false, bottom: false });
      for (let u = 0.6; u < E.L; u += 1.15) B.boxE('dark', E, u - 0.08, u + 0.08, EAVE - 0.38, EAVE, 0, OVH - 0.1, { top: false });
    }
  }
  // ---- red-tile hipped roof ring around the flat lead roofs + glass courtyard gable ----
  {
    const y0 = EAVE + 0.3, y1 = RIDGE_IN;
    const o = [-OVH, -OVH, PS + OVH, PT + OVH], i = [INSET, INSET, PS - INSET, PT - INSET];
    const ring = [[o[2], o[1], o[0], o[1], i[0], i[1], i[2], i[1]], [o[0], o[1], o[0], o[3], i[0], i[3], i[0], i[1]],
      [o[0], o[3], o[2], o[3], i[2], i[3], i[0], i[3]], [o[2], o[3], o[2], o[1], i[2], i[1], i[2], i[3]]];
    for (const [as, at, bs, bt, cs, ct, ds, dt] of ring) {
      const A = W3(as, at, y0), Bq = W3(bs, bt, y0), C = W3(cs, ct, y1), D = W3(ds, dt, y1);
      const ex = Bq[0] - A[0], ez = Bq[2] - A[2], L = Math.hypot(ex, ez), tx = ex / L, tz = ez / L;
      const uv = (p) => [(p[0] - A[0]) * tx + (p[2] - A[2]) * tz, Math.hypot(Math.abs((p[0] - A[0]) * tz - (p[2] - A[2]) * tx), p[1] - y0)];
      B.quad('gTile', A, Bq, C, D, uv(A), uv(Bq), uv(C), uv(D), up);
      // hip ridge caps
      B.boxAxes('gTile', [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2 + 0.05, (A[2] + D[2]) / 2], norm([D[0] - A[0], D[1] - A[1], D[2] - A[2]]), [0, 1, 0], norm([-(D[2] - A[2]), 0, D[0] - A[0]]), Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]) / 2, 0.1, 0.14);
    }
    // flat lead roof inside the ring (hole for the courtyard skylight)
    const cy = { s0: 6.5, s1: 18.5, t0: 15, t1: 36 };
    B.flat('roof', rect(i[0], i[1], i[2], i[3]), y1, [rect(cy.s0, cy.t0, cy.s1, cy.t1)]);
    for (const E of Object.values(faces(i[0], i[1], i[2], i[3]))) B.boxE('gTile', E, 0, E.L, y1 - 0.05, y1 + 0.25, -0.25, 0.05, { bottom: false, ends: false });
    // courtyard: glass gable roof (ridge along t, 25.9 m), low curb, vertical glass gable ends
    const yr = 25.9, ye = y1 + 0.35, sm = (cy.s0 + cy.s1) / 2;
    const CF = faces(cy.s0, cy.t0, cy.s1, cy.t1);
    for (const E of Object.values(CF)) B.boxE('white', E, 0, E.L, y1, ye, -0.05, 0.25, { bottom: false, ends: false });
    const g = (s, t, y) => W3(s, t, y);
    const glassQ = (a, b, c, d) => {
      const uv = (p) => [p[0] * 0.5 + p[2] * 0.2, p[1] + p[2] * 0.3];
      B.quad('americasGlass', a, b, c, d, uv(a), uv(b), uv(c), uv(d), up);
    };
    glassQ(g(cy.s0, cy.t0, ye), g(cy.s0, cy.t1, ye), g(sm, cy.t1, yr), g(sm, cy.t0, yr));
    glassQ(g(cy.s1, cy.t1, ye), g(cy.s1, cy.t0, ye), g(sm, cy.t0, yr), g(sm, cy.t1, yr));
    for (const tt of [cy.t0, cy.t1]) B.tri('americasGlass', g(cy.s0, tt, ye), g(cy.s1, tt, ye), g(sm, tt, yr), [0, ye], [12, ye], [6, yr], tt === cy.t0 ? [-T[0], 0, -T[1]] : [T[0], 0, T[1]]);
    for (let t = cy.t0; t <= cy.t1 + 0.01; t += 3.0) {                       // steel rafters over the glass
      for (const [sa, sb] of [[cy.s0, sm], [cy.s1, sm]]) {
        const A = g(sa, t, ye + 0.05), Bq = g(sb, t, yr + 0.05), X = norm([Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]]);
        B.boxAxes('white', [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2, (A[2] + Bq[2]) / 2], X, [T[0], 0, T[1]], norm(cross(X, [T[0], 0, T[1]])), Math.hypot(Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]) / 2, 0.06, 0.08);
      }
    }
    B.boxAxes('white', W3(sm, (cy.t0 + cy.t1) / 2, yr + 0.08), [T[0], 0, T[1]], [0, 1, 0], [S[0], 0, S[1]], (cy.t1 - cy.t0) / 2, 0.1, 0.12);
    // roof hatch boxes / skylight on the lead roof (aerial)
    B.box('roof', ...W(12.5, 9.5), 2.4, 1.6, y1, y1 + 0.9, rotOf());
    B.box('roof', ...W(12.5, 40), 3.2, 2.0, y1, y1 + 0.9, rotOf());
  }
  // ---- chimneys (tan brick, stone caps) ----
  for (const [s, t, w, top] of [[19.8, 2.4, 0.8, 23.2], [16.8, 2.4, 0.95, 25.6], [10.5, 2.4, 0.95, 25.8], [1.9, 4.6, 1.5, 26.4], [1.9, 32.5, 0.95, 25.2], [1.9, 38.8, 0.95, 25.4], [1.9, 41.6, 0.9, 24.8], [23.2, 30, 0.9, 24.6], [23.2, 44, 0.9, 24.6]]) {
    const [x, z] = W(s, t);
    B.box('gBrick', x, z, w, w, EAVE + 0.4, top, rotOf(), { bottom: false });
    B.box('gTrim', x, z, w + 0.16, w + 0.16, top, top + 0.18, rotOf());
  }

  // ---- low east wing (2 storeys, flat roof, parapet coping) ----
  {
    const F = faces(LW.s0, LW.t0, LW.s1, LW.t1);
    palaceWall(F.n, 0, LW.h, [{ c: 1.9, w: 1.5, y0: 3.4, y1: 7.6 }, { c: 4.8, w: 1.5, y0: 3.4, y1: 7.6 }, { c: 1.9, w: 1.2, y0: 0.8, y1: 2.0 }, { c: 4.8, w: 1.2, y0: 0.8, y1: 2.0 }], { u1: LW.s1 - LW.s0 });
    const ew = [];
    for (let c = 2.2; c < LW.t1 - LW.t0 - 1; c += 3.9) { ew.push({ c, w: 1.5, y0: 3.4, y1: 7.6 }); ew.push({ c, w: 1.2, y0: 0.8, y1: 2.0 }); }
    palaceWall(F.e, 0, LW.h, ew);
    palaceWall(F.s, 0, LW.h, [{ c: 3.3, w: 1.4, y0: 3.4, y1: 7.6 }]);
    for (const E of [F.n, F.e, F.s]) B.boxE('gTrim', E, -0.12, E.L + 0.12, LW.h, LW.h + 0.3, -0.3, 0.12, { ends: false, bottom: false });
    flat('roof', LW.s0, LW.t0, LW.s1, LW.t1, LW.h - 0.1);
    B.box('white', ...W(27.6, 25), 1.2, 18, LW.h - 0.1, LW.h + 0.8, rotOf());              // roof skylight strip (aerial)
    pipe(F.n, 0.3, LW.h, 0.3, 0);
  }

  // ---- Monk's Garden wall along Evans Way (BPDA ortho: curved NE corner, ~3.6 m tan brick) ----
  const gardenWall = [[-776.0, 117.0], [-771.6, 119.3], [-768.8, 122.9], [-767.5, 127.2], [-767.5, 131.2], [-785.8, 174.8]];
  {
    const H = 3.6, th = 0.45;
    for (let k = 0; k < gardenWall.length - 1; k++) {
      const E = edgeFrame(gardenWall[k + 1], gardenWall[k]);
      B.boxE('gBrick', E, 0, E.L + (k < gardenWall.length - 2 ? 0.2 : 0), 0, H, -th / 2, th / 2, { back: true, bottom: false });
      B.boxE('gTrim', E, -0.05, E.L + 0.05, H, H + 0.1, -th / 2 - 0.04, th / 2 + 0.04, { bottom: false });
    }
  }
  // ---- wrought-iron fence along the north (The Fenway) and west (Palace Rd) fronts ----
  const fenceN = [W(LW.s1 + 0.5, -3.0), W(-2.2, -3.0)], fenceW = [W(-2.2, -3.0), W(-2.2, 30)];
  for (const [a, b] of [fenceN, fenceW]) ironFence(B, edgeFrame(a, b));

  // ======================================================================================================
  // RENZO PIANO WING
  // ======================================================================================================
  {
    const H1 = 21.5, H2 = 20, H3 = 19.2;
    const v1 = { s1: 17, t1: 90 }, v2 = { s0: 24, t1: 80 };
    const F = faces(PW.s0, PW.t0, PW.s1, PW.t1);
    // ground floor: recessed glazing (0.9 m) under the volumes, soffit
    const gi = 0.9, G = faces(PW.s0 + 0.3, PW.t0 + gi, PW.s1 - gi, PW.t1 - gi);
    for (const E of Object.values(G)) { wq('americasGlass', E, 0, E.L, 0, GF); for (let u = 1.5; u < E.L; u += 3) B.boxE('dark', E, u - 0.04, u + 0.04, 0, GF, 0, 0.06, { top: false, bottom: false }); }
    B.flat('white', rect(PW.s0, PW.t0, PW.s1, PW.t1), GF, [rect(PW.s0 + 0.3, PW.t0 + gi, PW.s1 - gi, PW.t1 - gi)], true);
    flat('white', PW.s0 + 0.3, PW.t0 + gi, PW.s1 - gi, PW.t1 - gi, 0.05);
    // -- west (Palace Rd): glass curtain wall with horizontal glass fins + cable hangers, 5 levels
    {
      const E = F.w;
      wq('americasGlass', E, 0, v1.t1 - PW.t0, GF, H1); wq('americasGlass', E, v1.t1 - PW.t0, E.L, GF, H3);
      B.boxE('white', E, 0, E.L, GF - 0.35, GF, 0, 0.25, { ends: false });
      for (const y of [...FLOORS, H3 - 0.2]) fins(B, E, 0, E.L, y, 1.35);
      fins(B, E, 0, v1.t1 - PW.t0, H1 - 0.15, 1.35);
      for (let u = 0.2; u < E.L; u += 3.0) B.boxE('dark', E, u - 0.02, u + 0.02, GF, u < v1.t1 - PW.t0 ? H1 : H3, 1.3, 1.34, { top: false, bottom: false });
    }
    // -- north (palace garden): copper with glazed bands; NE block copper with vertical glass strips
    {
      const E = F.n, L = E.L; // u from the east end
      const segs = [[0, PW.s1 - v2.s0, H2], [PW.s1 - v2.s0, PW.s1 - v1.s1, H3], [PW.s1 - v1.s1, L, H1]];
      const holes = [];
      for (const [a, b] of [[PW.s1 - v1.s1 + 1.2, L - 1.2]]) for (const y of [9.6, 13.8]) holes.push({ u0: a, u1: b, y0: y, y1: y + 2.2 });
      for (const c of [1.4, 2.6]) holes.push({ u0: c - 0.35, u1: c + 0.35, y0: GF + 0.6, y1: H2 - 1.2 });
      holes.push({ u0: PW.s1 - v1.s1 - 6.4, u1: PW.s1 - v1.s1 - 0.4, y0: GF + 0.4, y1: H3 - 1.0 });
      for (const [a, b, h] of segs) cladWall(B, E, a, b, GF, h, holes);
    }
    // -- east (Evans Way): copper box with art banner (north part), glass + fins + external stair (south part)
    {
      const E = F.e, L = E.L; // u from the south end
      const uc = PW.t1 - 82; // copper starts here (from south)
      cladWall(B, E, uc, PW.t1 - v2.t1, GF, H3, []);
      cladWall(B, E, PW.t1 - v2.t1, L, GF, H2, []);
      B.boxE('white', E, L - 2.0 - 4.8, L - 2.0, 7.2, 17.6, 0.05, 0.3);                    // art banner (Facade series)
      B.boxE('dark', E, L - 2.15 - 4.8, L - 1.85, 7.05, 7.2, 0.05, 0.35);
      wq('americasGlass', E, 0, uc, GF, H3 - 0.4);
      for (const y of [GF + 0.1, 9.2, 13.6, H3 - 0.4]) fins(B, E, -0.6, uc + 0.3, y, 1.6);
      for (let u = 0.2; u < uc; u += 2.4) B.boxE('dark', E, u - 0.02, u + 0.02, GF, H3 - 0.4, 1.55, 1.59, { top: false, bottom: false });
      stair(B, E, 1.0, uc - 1.0, GF + 0.1, 13.6, 0.4, 1.4);
      B.boxE('dark', E, 0, uc, H3 - 0.4, H3, -0.1, 0.1);
    }
    // -- south (parking court): copper with two glazed bands, glass corner
    {
      const E = F.s, L = E.L; // u from the west end
      const holes = [];
      for (const y of [9.4, 13.6]) holes.push({ u0: 2.5, u1: L - 9, y0: y, y1: y + 2.0 });
      holes.push({ u0: L - 6.5, u1: L - 0.6, y0: GF + 0.3, y1: H3 - 1.0 });
      cladWall(B, E, 0, L, GF, H3, holes);
    }
    // -- roof steps (west block 21.5 m, NE block 20 m), white membrane, skylights, rooftop units
    const V1 = faces(PW.s0, PW.t0, v1.s1, v1.t1), V2 = faces(v2.s0, PW.t0, PW.s1, v2.t1);
    cladWall(B, V1.e, 0, V1.e.L, H3, H1, []); cladWall(B, V1.s, 0, V1.s.L, H3, H1, []);
    cladWall(B, V2.w, 0, V2.w.L, H3, H2, []); cladWall(B, V2.s, 0, V2.s.L, H3, H2, []);
    flat('white', PW.s0, PW.t0, PW.s1, PW.t1, H3);
    flat('white', PW.s0, PW.t0, v1.s1, v1.t1, H1);
    flat('white', v2.s0, PW.t0, PW.s1, v2.t1, H2);
    for (const [E, h] of [[V1.n, H1], [V1.w, H1], [V1.e, H1], [V1.s, H1], [V2.n, H2], [V2.e, H2], [V2.w, H2], [V2.s, H2], [F.s, H3], [F.e, H3]]) B.boxE('dark', E, 0, E.L, h, h + 0.25, -0.12, 0.04, { bottom: false, ends: false });
    for (const [s0, t0, s1, t1, y] of [[6.5, 67, 12.5, 73, H1], [28, 68, 34, 74, H2]]) {
      flat('americasGlass', s0, t0, s1, t1, y + 0.45);
      for (const E of Object.values(faces(s0, t0, s1, t1))) wq('white', E, 0, E.L, y, y + 0.45);
    }
    for (const [s, t, w, d, h, y] of [[10, 80, 4, 2.4, 1.6, H1], [14, 84, 2.2, 2.2, 1.4, H1], [21, 75, 3.0, 4.5, 1.8, H3], [24, 88, 2.4, 2.4, 1.2, H3], [31, 86, 3.4, 2.0, 1.3, H3], [7, 86, 2.0, 1.6, 1.1, H1]]) {
      const [x, z] = W(s, t); B.box('roof', x, z, w, d, y, y + h, rotOf());
    }
  }
  // ---- glass link to the palace (s 18.1..24.6) ----
  {
    const F = faces(18.1, PT, 24.6, PW.t0), h = 4.6;
    for (const E of [F.w, F.e]) { wq('americasGlass', E, 0, E.L, 0, h); for (let u = 1.5; u < E.L; u += 1.5) B.boxE('dark', E, u - 0.03, u + 0.03, 0, h, 0, 0.05, { top: false, bottom: false }); }
    flat('white', 17.8, PT, 24.9, PW.t0, h + 0.3);
    for (const E of [F.w, F.e]) B.boxE('white', E, -0.1, E.L + 0.1, h, h + 0.3, -0.1, 0.2, { ends: false, bottom: false });
  }
  // ---- glass lobby + canopy on Evans Way, bridge to the main block ----
  {
    const L = { s0: 42.8, s1: 51.3, t0: 69.7, t1: 99.2 }, h = GF;
    const F = faces(L.s0, L.t0, L.s1, L.t1);
    for (const E of [F.n, F.e, F.w]) {
      wq('americasGlass', E, 0, E.L, 0, h);
      for (let u = 1.5; u < E.L; u += 3) B.boxE('dark', E, u - 0.04, u + 0.04, 0, h, 0, 0.08, { top: false, bottom: false });
    }
    const BR = faces(PW.s1 - 0.9, 79.3, L.s0, 85.7);
    for (const E of [BR.n, BR.s]) wq('americasGlass', E, 0, E.L, 0, h);
    // canopy: glass deck on steel beams, projecting 2.2 m over the Evans Way walk
    const c = { s0: PW.s1 - 0.9, s1: 53.5, t0: 69.7, t1: 99.2 };
    const deck = [W(L.s0, c.t0), W(c.s1, c.t0), W(c.s1, c.t1), W(L.s0, c.t1), W(L.s0, 85.7), W(c.s0, 85.7), W(c.s0, 79.3), W(L.s0, 79.3)];
    B.flat('gFin', deck, h + 0.45);
    for (const E of Object.values(faces(L.s0, c.t0, c.s1, c.t1))) B.boxE('dark', E, 0, E.L, h + 0.25, h + 0.5, -0.12, 0.0, { ends: false });
    for (let t = c.t0 + 1.5; t < c.t1; t += 3) B.boxAxes('dark', W3((L.s0 + c.s1) / 2, t, h + 0.32), [S[0], 0, S[1]], [0, 1, 0], [T[0], 0, T[1]], (c.s1 - L.s0) / 2, 0.12, 0.05);
    for (let t = c.t0 + 2; t < c.t1; t += 6.0) { const [x, z] = W(c.s1 - 0.6, t); B.cyl('dark', x, z, 0, h + 0.25, 0.09, 0.09, 8, false); }
    flat('roof', L.s0 + 0.2, L.t0 + 0.2, L.s1 - 0.2, L.t1 - 0.2, 0.06);
  }
  // ---- greenhouse along Evans Way: white service spine + sloping glass roof ----
  {
    const g = { s0: 39.5, sp: 43.5, s1: 52, t0: 99.2, t1: 135.4 }, hs = 8.4, ylo = 3.0, yhi = 8.0;
    const SP = faces(g.s0, g.t0, g.sp, g.t1);
    for (const E of [SP.n, SP.w, SP.s]) wq('white', E, 0, E.L, 0, hs);
    wq('white', SP.e, 0, SP.e.L, yhi, hs);
    flat('white', g.s0, g.t0, g.sp, g.t1, hs);
    B.boxE('dark', SP.w, 0, SP.w.L, hs, hs + 0.2, -0.1, 0.05, { bottom: false, ends: false });
    const GH = faces(g.sp, g.t0, g.s1, g.t1);
    wq('gTrim', GH.e, 0, GH.e.L, 0, 0.45); wq('gFin', GH.e, 0, GH.e.L, 0.45, ylo);
    for (let u = 0; u <= GH.e.L + 0.01; u += 1.5) B.boxE('white', GH.e, u - 0.04, u + 0.04, 0.45, ylo, 0, 0.08, { bottom: false });
    // sloped roof glass + rafters + the green gutter line half-way
    const A = W3(g.s1, g.t0, ylo), Bq = W3(g.s1, g.t1, ylo), C = W3(g.sp, g.t1, yhi), D = W3(g.sp, g.t0, yhi);
    B.quad('gFin', A, Bq, C, D, [0, 0], [36, 0], [36, 10], [0, 10], up);
    const slope = norm([D[0] - A[0], D[1] - A[1], D[2] - A[2]]), SL = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]);
    for (let t = g.t0; t <= g.t1 + 0.01; t += 1.5) {
      const p = W3(g.s1, t, ylo), q = W3(g.sp, t, yhi);
      B.boxAxes('white', [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.04, (p[2] + q[2]) / 2], slope, norm(cross([T[0], 0, T[1]], slope)), [T[0], 0, T[1]], SL / 2, 0.05, 0.04);
    }
    for (const f of [0, 0.5, 1]) {
      const p = W3(g.s1 + (g.sp - g.s1) * f, (g.t0 + g.t1) / 2, ylo + (yhi - ylo) * f + 0.08);
      B.boxAxes(f === 0.5 ? 'gCopper' : 'white', p, [T[0], 0, T[1]], [0, 1, 0], [S[0], 0, S[1]], (g.t1 - g.t0) / 2, 0.08, 0.12);
    }
    for (const [E, tt] of [[GH.n, g.t0], [GH.s, g.t1]]) {                                // glass end walls (trapezoids)
      const a = W3(g.s1, tt, 0), b = W3(g.sp, tt, 0), c = W3(g.sp, tt, yhi), d = W3(g.s1, tt, ylo);
      B.quad('gFin', a, b, c, d, [0, 0], [8.5, 0], [8.5, yhi], [0, ylo], null);
      for (let u = 0; u <= E.L + 0.01; u += 1.7) { const y = E === GH.n ? yhi + (ylo - yhi) * (u / E.L) : ylo + (yhi - ylo) * (u / E.L); B.boxE('white', E, u - 0.04, u + 0.04, 0, y, 0, 0.06, { bottom: false }); }
    }
    flat('roof', g.sp + 0.1, g.t0 + 0.1, g.s1 - 0.1, g.t1 - 0.1, 0.06);
    // planting beds inside (read through the glass)
    for (let t = g.t0 + 2; t < g.t1 - 1; t += 2.6) { const [x, z] = W(g.sp + 2.5 + (R() * 3), t); B.cyl('gCopper', x, z, 0, 0.9 + R() * 0.9, 0.7 + R() * 0.3, 0.35, 8, true); }
  }

  K.flush(B, 'gardner-museum', { maxDraws: 12, maxTris: 100000 });

  // ---- colliders, walkable, label ----
  K.collide(rect(0, 0, PS, PT), 0, EAVE + 2);
  K.collide(rect(LW.s0, LW.t0, LW.s1, LW.t1), 0, LW.h);
  K.collide(rect(18.1, PT, 24.6, PW.t0), 0, 5);
  K.collide(rect(PW.s0, PW.t0, PW.s1, PW.t1), 0, 21.5);
  K.collide(rect(42.8, 69.7, 51.3, 99.2), 0, 5);
  K.collide(rect(PW.s1, 79.3, 42.8, 85.7), 0, 5);
  K.collide(rect(39.5, 99.2, 52, 135.4), 0, 8.4);
  ctx.colliders.addPolyline(gardenWall, 0, 3.7);
  ctx.colliders.addPolyline(fenceN, 0, 1.9); ctx.colliders.addPolyline(fenceW, 0, 1.9);
  const [tx, tz] = W(61, 84), [lx, lz] = W(47, 84);
  K.label({
    name: 'Isabella Stewart Gardner Museum', zh: '伊莎贝拉·斯图尔特·加德纳博物馆',
    poly: [W(0, 0), W(LW.s1, 0), W(LW.s1, PT), W(52, 69.7), W(52, 136.9), W(39.4, 135.4), W(PW.s0, PW.t1), W(PW.s0, PW.t0), W(0, PT)],
    x: (W(16, 60))[0], z: (W(16, 60))[1],
    teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, lx, lz) },
  });

  // ---- helpers (closures over B) ----
  function rotOf() { return Math.atan2(-S[1], S[0]); }
}

// ---------------------------------------------------------------------------------------------------------
const norm = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** wrought-iron railing on frame E (bars every 0.13 m) */
function railing(B, E, u0, u1, y0, y1, d0, d1) {
  B.boxE('dark', E, u0, u1, y1 - 0.05, y1, d0, d1);
  B.boxE('dark', E, u0, u1, y0, y0 + 0.04, d0, d1, { top: false });
  for (let u = u0 + 0.06; u < u1; u += 0.13) B.boxE('dark', E, u - 0.012, u + 0.012, y0, y1, d1 - 0.03, d1, { top: false, bottom: false });
}
/** iron balcony: slab + railing on three sides */
function balcony(B, E, u0, u1, y, d) {
  B.boxE('dark', E, u0, u1, y - 0.12, y, 0, d);
  railing(B, E, u0, u1, y, y + 1.0, d - 0.04, d);
  for (const u of [u0, u1 - 0.03]) for (let dd = 0.1; dd < d; dd += 0.13) B.boxE('dark', E, u, u + 0.03, y, y + 1.0, dd - 0.012, dd + 0.012, { top: false, bottom: false });
  B.boxE('dark', E, u0, u0 + 0.04, y + 0.95, y + 1.0, 0, d); B.boxE('dark', E, u1 - 0.04, u1, y + 0.95, y + 1.0, 0, d);
}
/** projecting bay window on a stone corbel */
function oriel(B, E, u0, u1, y0, y1, d) {
  const ch = 1.1;
  B.boxE('gTrim', E, u0 + 0.25, u1 - 0.25, y0, y0 + ch * 0.45, 0, d * 0.6);
  B.boxE('gTrim', E, u0, u1, y0 + ch * 0.45, y0 + ch, 0, d);
  B.boxE('gTrim', E, u0 - 0.05, u1 + 0.05, y1 - 0.2, y1, 0, d + 0.05);
  const gw = y1 - 0.2 - (y0 + ch);
  B.boxE('dark', E, u0 + 0.05, u1 - 0.05, y0 + ch, y1 - 0.2, 0, d - 0.06, { top: false, bottom: false });
  // glazing: three front lights + side lights, frame mullions
  const n = Math.max(2, Math.round((u1 - u0) / 1.2));
  for (let k = 0; k < n; k++) {
    const a = u0 + 0.12 + k * (u1 - u0 - 0.24) / n, b = a + (u1 - u0 - 0.24) / n - 0.12;
    B.quad('gWin', P3(E, a, y0 + ch + 0.1, d - 0.05), P3(E, b, y0 + ch + 0.1, d - 0.05), P3(E, b, y1 - 0.3, d - 0.05), P3(E, a, y1 - 0.3, d - 0.05), [0.25 * (k % 4), 0.5], [0.25 * (k % 4) + 0.245, 0.5], [0.25 * (k % 4) + 0.245, 0.745], [0.25 * (k % 4), 0.745], [E.nx, 0, E.nz]);
  }
  void gw;
}
/** horizontal glass fin (louvre shelf) projecting d from the wall: glass blade, white steel nose, dark brackets */
function fins(B, E, u0, u1, y, d) {
  B.boxE('gFin', E, u0, u1, y - 0.03, y + 0.03, 0.12, d, { ends: false });
  B.boxE('white', E, u0, u1, y - 0.05, y + 0.07, d - 0.08, d);
  B.boxE('dark', E, u0, u1, y - 0.12, y - 0.03, 0.05, 0.25, { ends: false });
  for (let u = u0 + 0.75; u < u1; u += 1.5) B.boxE('dark', E, u - 0.025, u + 0.025, y - 0.22, y - 0.03, 0.1, d - 0.05, { top: false });
}
/** copper rain-screen wall between u0..u1, y0..y1 on frame E with glazed openings (curtainG) */
function cladWall(B, E, u0, u1, y0, y1, holes) {
  const hs = holes.filter((h) => h.u1 > u0 && h.u0 < u1 && h.y1 > y0 && h.y0 < y1).map((h) => ({ ...h, u0: Math.max(u0, h.u0), u1: Math.min(u1, h.u1), y0: Math.max(y0, h.y0), y1: Math.min(y1, h.y1) }));
  const U = [...new Set([u0, u1, ...hs.flatMap((h) => [h.u0, h.u1])])].sort((a, b) => a - b);
  const Y = [...new Set([y0, y1, ...hs.flatMap((h) => [h.y0, h.y1])])].sort((a, b) => a - b);
  const n = [E.nx, 0, E.nz];
  for (let j = 0; j < Y.length - 1; j++) {
    const yb = Y[j], yt = Y[j + 1], yc = (yb + yt) / 2;
    let run = null;
    const fl = (ue) => { if (run === null) return; B.quad('gCopper', P3(E, run, yb), P3(E, ue, yb), P3(E, ue, yt), P3(E, run, yt), [run, yb], [ue, yb], [ue, yt], [run, yt], n); run = null; };
    for (let i = 0; i < U.length - 1; i++) {
      const uc = (U[i] + U[i + 1]) / 2;
      if (hs.some((h) => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1)) fl(U[i]); else if (run === null) run = U[i];
    }
    fl(U[U.length - 1]);
  }
  for (const h of hs) {
    const d = -0.15;
    B.quad('americasGlass', P3(E, h.u0, h.y0, d), P3(E, h.u1, h.y0, d), P3(E, h.u1, h.y1, d), P3(E, h.u0, h.y1, d), [h.u0, h.y0], [h.u1, h.y0], [h.u1, h.y1], [h.u0, h.y1], n);
    B.boxE('dark', E, h.u0, h.u1, h.y0 - 0.05, h.y0, d, 0.02, { ends: false });
    B.boxE('dark', E, h.u0, h.u1, h.y1, h.y1 + 0.05, d, 0.02, { ends: false });
    B.boxE('dark', E, h.u0 - 0.05, h.u0, h.y0, h.y1, d, 0.02, { top: false, bottom: false });
    B.boxE('dark', E, h.u1, h.u1 + 0.05, h.y0, h.y1, d, 0.02, { top: false, bottom: false });
  }
}
/** exterior steel stair (zig-zag flights + landings) in front of a glass bay */
function stair(B, E, u0, u1, y0, y1, d0, d1) {
  const nF = Math.round((y1 - y0) / 4.3);
  const fh = (y1 - y0) / nF;
  for (let k = 0; k < nF; k++) {
    const ya = y0 + k * fh, yb = ya + fh, rev = k % 2 === 1;
    const ua = rev ? u1 - 1.2 : u0 + 1.2, ub = rev ? u0 + 1.2 : u1 - 1.2;
    const A = P3(E, ua, ya, (d0 + d1) / 2), Bp = P3(E, ub, yb, (d0 + d1) / 2);
    const X = norm([Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]]), N = [E.nx, 0, E.nz];
    B.boxAxes('dark', [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, (A[2] + Bp[2]) / 2], X, N, cross(X, N), Math.hypot(Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]) / 2, (d1 - d0) / 2, 0.12);
    B.boxE('dark', E, rev ? u0 : u1 - 1.4, rev ? u0 + 1.4 : u1, yb - 0.12, yb, d0, d1);
    B.boxE('gFin', E, u0, u1, yb, yb + 1.05, d1 - 0.02, d1, { top: false, bottom: false });
  }
}
/** wrought-iron picket fence (1.85 m) along frame E */
function ironFence(B, E) {
  const h = 1.85;
  B.boxE('dark', E, 0, E.L, 0.12, 0.17, -0.03, 0.03, { ends: false });
  B.boxE('dark', E, 0, E.L, h - 0.22, h - 0.17, -0.03, 0.03, { ends: false });
  for (let u = 0; u <= E.L; u += 2.4) B.boxE('dark', E, u - 0.05, u + 0.05, 0, h + 0.1, -0.05, 0.05, { bottom: false });
  for (let u = 0.07; u < E.L; u += 0.14) B.boxE('dark', E, u - 0.011, u + 0.011, 0.12, h, -0.011, 0.011, { top: false, bottom: false });
}
