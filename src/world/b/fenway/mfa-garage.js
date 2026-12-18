// MFA Garage — Museum of Fine Arts parking structure, 20 Museum Rd (between Museum Rd (north) and Louis Prang St
// (south), behind 491–497 Huntington Ave; SMFA across the service lane to the west).
// A ~1990 six-level split-level parking deck dressed as a red-brick warehouse block, 37.5 x 59.2 m:
//  - Museum Rd (N, 30.1 m, entrance front, Mapillary 2025-11 pano rectified): three bays of paired openings on the east
//    part, a pilastered centre with three segmental-arched vehicle portals (EXIT ONLY · ENTRANCE · ENTRANCE, yellow
//    clearance bars), paired openings over them, an 8-light attic row over a corbel band, white "MFA Boston" blade sign;
//    NW stair tower at the west end with triple grey-green windows (hip roof, 23.0 m).
//  - Louis Prang St (S, 32.1 m, Mapillary 2019-12 rectified): SW stair tower (hip roof 23.4 m, single windows, red-painted
//    cellular panels) + four groups of four tall windows (balconette grilles) on five levels, dark "mfa GARAGE / P ←
//    Entrance Museum Road" blade sign, cast-stone base.
//  - West (59.2 m, facing the SMFA lane): same 4-window groups.  East (49 m) is a blank light concrete lot-line wall
//    (Esri / BPDA ortho); the NE corner is set back 4.5 m from Museum Rd with a small hip-roofed E stair tower.
//  - Roof: split-level parking deck (west half higher), central step wall, light poles, a few parked cars.
// Heights: BPDA BOS-C61Z8-9BNT3-BPZIW (towers 23.4 / 23.0 / 20.6 m, roofs 16–19 m) + photo-measured window rows.
// Spec + measurements + sources: research/buildings/mfa-garage/spec.md
import { fenwayKit, edgeFrame, P3, holedWall, yawTo, signQuad } from './_kit/index.js';
import { rng } from '../../../core/util.js';
import { mgMaterials, RECT } from './_mfa-garage/mats.js';

export const meta = {
  name: 'MFA Garage',
  zh: '波士顿美术馆停车楼',
  region: 'fenway',
  sources: [
    'bpda:BOS-C61Z8-9BNT3-BPZIW', 'bpda:BOS-IODNT-JIE6R-AVJHC', 'osm:w29863834', 'bpda:ortho-2023', 'esri:world-imagery (reference only)',
    'mapillary:791196477234823', 'mapillary:1301804956888758', 'mapillary:1184386462009907', 'mapillary:914677746037672',
    'mapillary:931635604352364', 'mapillary:1041450871688481', 'mapillary:1512254814102105', 'mapillary:2932033300324888',
    'mapillary:206032227797081',
  ],
};
export const replaces = ['w29863834'];
export const hidesAreas = [{ name: 'MFA Garage', k: 'amenity=parking', near: [-554, 177], r: 25 }];

// ---- local frame: c = across (east), s = along (south) from the NW corner on Museum Rd ---------------------------
const O = [-559.1, 136.0];
const S = [-0.5252, 0.8510], C = [0.8510, 0.5252];
const L = (c, s) => [O[0] + C[0] * c + S[0] * s, O[1] + C[1] * c + S[1] * s];
const W = (poly) => poly.map(([c, s]) => L(c, s));
const LEN = 59.2;
// footprint (c,s), outward-consistent order: Museum Rd, west, Louis Prang, SE jog, east, NE notch
const RING = [[30.1, 0], [0, 0], [0, LEN], [32.1, LEN], [32.1, 53.45], [37.5, 53.45], [37.5, 4.5], [30.1, 4.5]];
const TOP = (s) => 18.4 + 1.1 * s / LEN;            // parapet top (Museum Rd 18.4 -> Louis Prang 19.5)
const DECK_W = (s) => 17.2 + 0.9 * s / LEN;         // west half roof deck
const DECK_E = (s) => 16.2 + 1.6 * s / LEN;         // east half roof deck (split level)
const CDIV = 18.6;                                  // split line
const BASE = 0.45;                                  // cast-stone base course
// window rows
const ROW_G = [2.8, 6.3, 9.8, 13.3, 16.8], H_G = 1.9, W_G = 0.78;           // Louis Prang / west glazing
const ROW_N = [2.2, 5.5, 9.0, 12.3, 15.7], H_N = 1.25, W_N = 0.62;          // Museum Rd openings (east part)
const ROW_NC = [5.3, 8.6, 11.9], H_NC = 1.3;                                // Museum Rd centre over the portals
const ROW_T = [1.8, 5.0, 8.2, 11.5, 14.7, 17.9], H_T = 1.2;                 // NW stair tower
const ARCH = [13.6, 17.7, 21.7], ARCH_W = 3.1, ARCH_SPR = 2.9, ARCH_TOP = 3.6;
// towers: [c0, c1, s0, s1, eave, ridge]
const T_NW = [0, 5.4, 0, 5.4, 20.2, 23.0], T_SW = [0, 5.2, 55.9, 60.1, 20.8, 23.4], T_E = [30.3, 35.8, 3.0, 6.0, 19.3, 20.6];

export async function build(ctx) {
  const K = fenwayKit(ctx); const B = K.builder();
  mgMaterials(K);
  const R = rng('mfa-garage');
  const BR = 'mgBrick', ST = 'mgStone', WIN = 'mgWin', SG = 'mgSign';
  const cell = (k) => k * 4 + ((R() * 4) | 0);
  const EF = (p, q) => edgeFrame(L(p[0], p[1]), L(q[0], q[1]));
  const sAt = (E, u) => { const x = E.ax + E.tx * u, z = E.az + E.tz * u; return (x - O[0]) * S[0] + (z - O[1]) * S[1]; };
  const signUV = (r) => [(r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2];

  /** solid-colour box from the sign atlas (cars, panels, bars) */
  function cbox(rect, c, X, Z, hx, hy, hz) {
    const t = signUV(rect), Y = [0, 1, 0];
    const P = (a, b, d) => [c[0] + X[0] * a + Z[0] * d, c[1] + b, c[2] + X[2] * a + Z[2] * d];
    const F = [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], X], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1], [-X[0], 0, -X[2]]],
      [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1], Y], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], Z], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], [-Z[0], 0, -Z[2]]]];
    for (const [a, b, cc, d, n] of F) {
      const q = [a, b, cc, d].map((v) => P(v[0] * hx, v[1] * hy, v[2] * hz));
      B.quad(SG, q[0], q[1], q[2], q[3], t, t, t, t, n);
    }
  }
  /** horizontal band split around holes */
  function band(E, uA, uB, y0, y1, d, holes = [], mat = BR) {
    const cuts = holes.filter((h) => h.y0 < y1 - 1e-3 && h.y1 > y0 + 1e-3).map((h) => [h.u0, h.u1]).sort((a, b) => a[0] - b[0]);
    let u = uA;
    const emit = (a, b) => { if (b - a > 0.04) B.boxE(mat, E, a, b, y0, y1, 0, d); };
    for (const [a, b] of cuts) { if (a > u) emit(u, Math.min(a, uB)); u = Math.max(u, b); }
    if (u < uB) emit(u, uB);
  }
  /** cast-stone sill under a window */
  const sill = (E, h) => B.boxE(ST, E, h.u0 - 0.06, h.u1 + 0.06, h.y0 - 0.09, h.y0, -0.12, 0.05);

  /**
   * Main wall run p->q (c,s): base course, brick (or concrete) wall with holes up to the sloped parapet, stone coping,
   * inner parapet face. u0/u1 restrict the run (tower spans are skipped).
   */
  function wall(p, q, holes, { mat = BR, u0 = 0, u1 = null, base = true, sills = true, reveal = 0.22, yStart = null } = {}) {
    const E = EF(p, q); u1 = u1 ?? E.L;
    const t0 = TOP(sAt(E, u0)), t1 = TOP(sAt(E, u1)), ymin = Math.min(t0, t1);
    const n = [E.nx, 0, E.nz];
    const y0 = yStart ?? (base ? BASE : 0);
    if (yStart !== null) base = false;
    const H = holes.filter((h) => h.u1 > u0 && h.u0 < u1);
    holedWall(B, mat, E, 0, y0, ymin, H.filter((h) => h.y1 > y0), { reveal, u0, u1 });
    if (t0 !== t1) B.quad(mat, P3(E, u0, ymin), P3(E, u1, ymin), P3(E, u1, t1), P3(E, u0, t0), [u0, ymin], [u1, ymin], [u1, t1], [u0, t0], n);
    if (base) band(E, u0, u1, 0, BASE, 0.05, H, ST);
    if (sills) for (const h of H) if (h.y0 > 1 && !h.noSill) sill(E, h);
    // coping (sloped) + inner parapet face
    const cp = (u, y, d) => P3(E, u, y, d);
    B.quad(ST, cp(u0, t0 - 0.12, 0.06), cp(u1, t1 - 0.12, 0.06), cp(u1, t1, 0.06), cp(u0, t0, 0.06), [u0, 0], [u1, 0], [u1, 0.12], [u0, 0.12], n);
    B.quad(ST, cp(u0, t0, 0.06), cp(u1, t1, 0.06), cp(u1, t1, -0.36), cp(u0, t0, -0.36), [u0, 0], [u1, 0], [u1, 0.4], [u0, 0.4], [0, 1, 0]);
    const d0 = DECK_E(sAt(E, u0)) - 0.2, d1 = DECK_E(sAt(E, u1)) - 0.2;
    B.quad(mat, cp(u1, d1, -0.36), cp(u0, d0, -0.36), cp(u0, t0, -0.36), cp(u1, t1, -0.36), [u1, d1], [u0, d0], [u0, t0], [u1, t1], [-n[0], 0, -n[2]]);
    return E;
  }
  /** 4-window groups (Louis Prang / west): returns holes */
  function groups(centres, rows = ROW_G, h = H_G, w = W_G) {
    const H = [];
    for (const cu of centres) for (const o of [-1.92, -0.64, 0.64, 1.92]) for (const y of rows) H.push({ u0: cu + o - w / 2, u1: cu + o + w / 2, y0: y, y1: y + h, glass: WIN, cell: cell(0) });
    return H;
  }
  /** wall-pack light: dark housing + glowing lens */
  function wallPack(E, u, y) {
    B.boxE('dark', E, u - 0.17, u + 0.17, y, y + 0.26, 0, 0.22);
    B.quad('lampGlow', P3(E, u - 0.13, y - 0.005, 0.02), P3(E, u + 0.13, y - 0.005, 0.02), P3(E, u + 0.13, y - 0.005, 0.2), P3(E, u - 0.13, y - 0.005, 0.2), [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
  }

  // ================================================================ Museum Rd front (F1), u from the east end
  {
    const p = RING[0], q = RING[1];
    const H = [];
    for (const cu of [1.4, 5.4, 9.4]) for (const y of ROW_N) for (const o of [-0.59, 0.59]) H.push({ u0: cu + o - W_N / 2, u1: cu + o + W_N / 2, y0: y, y1: y + H_N, glass: WIN, cell: cell(1) });
    for (const cu of ARCH) for (const y of ROW_NC) for (const o of [-0.59, 0.59]) H.push({ u0: cu + o - W_N / 2, u1: cu + o + W_N / 2, y0: y, y1: y + H_NC, glass: WIN, cell: cell(1) });
    for (let k = 0; k < 8; k++) { const cu = 13.5 + k * 1.39; H.push({ u0: cu - 0.47, u1: cu + 0.47, y0: 15.0, y1: 16.65, glass: WIN, cell: cell(1) }); }
    const portals = ARCH.map((cu) => ({ u0: cu - ARCH_W / 2, u1: cu + ARCH_W / 2, y0: 0, y1: ARCH_TOP }));
    // east part full height; centre from the arch crowns up; piers between the portals below
    const E = wall(p, q, H, { u0: 0, u1: 11.7 });
    wall(p, q, H, { u0: 11.7, u1: 24.7, yStart: ARCH_TOP });
    {
      const cuts = [11.7]; for (const h of portals) cuts.push(h.u0, h.u1); cuts.push(24.7);
      for (let i = 0; i < cuts.length; i += 2) {
        holedWall(B, BR, E, 0, BASE, ARCH_TOP, [], { u0: cuts[i], u1: cuts[i + 1] });
        B.boxE(ST, E, cuts[i], cuts[i + 1], 0, BASE, 0, 0.05);
      }
    }
    for (const h of portals) {
      const uc = (h.u0 + h.u1) / 2, R2 = ARCH_W / 2, rise = ARCH_TOP - ARCH_SPR, rad = (R2 * R2 + rise * rise) / (2 * rise), yc = ARCH_TOP - rad;
      const a0 = Math.asin(R2 / rad), K2 = 10, n = [E.nx, 0, E.nz];
      const arc = []; for (let k = 0; k <= K2; k++) { const a = -a0 + (2 * a0 * k) / K2; arc.push([uc + rad * Math.sin(a), yc + rad * Math.cos(a)]); }
      for (let k = 0; k < K2; k++) {
        const [ua, ya] = arc[k], [ub, yb] = arc[k + 1], corner = k < K2 / 2 ? [h.u0, ARCH_TOP] : [h.u1, ARCH_TOP];
        B.tri(BR, P3(E, corner[0], corner[1], 0.002), P3(E, ua, ya, 0.002), P3(E, ub, yb, 0.002), [corner[0], corner[1]], [ua, ya], [ub, yb], n);
        // rowlock arch ring (slightly proud) + intrados
        const ro = 0.24;
        const ra = [uc + (rad + ro) * Math.sin(-a0 + (2 * a0 * k) / K2), yc + (rad + ro) * Math.cos(-a0 + (2 * a0 * k) / K2)];
        const rb = [uc + (rad + ro) * Math.sin(-a0 + (2 * a0 * (k + 1)) / K2), yc + (rad + ro) * Math.cos(-a0 + (2 * a0 * (k + 1)) / K2)];
        B.quad(BR, P3(E, ua, ya, 0.03), P3(E, ub, yb, 0.03), P3(E, rb[0], rb[1], 0.03), P3(E, ra[0], ra[1], 0.03), [0, 0], [0.3, 0], [0.3, 0.24], [0, 0.24], n);
        B.quad(BR, P3(E, ub, yb, 0.03), P3(E, ua, ya, 0.03), P3(E, ua, ya, -0.5), P3(E, ub, yb, -0.5), [ub, 0.1], [ua, 0.1], [ua, 0.63], [ub, 0.63], [0, -1, 0]);
      }
      // jamb reveals deeper than the window reveal
      B.quad(BR, P3(E, h.u0, 0, 0), P3(E, h.u0, 0, -0.5), P3(E, h.u0, ARCH_SPR, -0.5), P3(E, h.u0, ARCH_SPR, 0), [0, 0], [0.3, 0], [0.3, 3], [0, 3], [E.tx, 0, E.tz]);
      B.quad(BR, P3(E, h.u1, 0, -0.5), P3(E, h.u1, 0, 0), P3(E, h.u1, ARCH_SPR, 0), P3(E, h.u1, ARCH_SPR, -0.5), [0, 0], [0.3, 0], [0.3, 3], [0, 3], [-E.tx, 0, -E.tz]);
      // entrance band sign at the springing, clearance bar, striped corner guards
      B.quad(SG, P3(E, h.u0, 2.5, -0.3), P3(E, h.u1, 2.5, -0.3), P3(E, h.u1, ARCH_SPR + 0.1, -0.3), P3(E, h.u0, ARCH_SPR + 0.1, -0.3), ...Array(4).fill(signUV(RECT.dark)), n);
      signQuad(B, SG, E, uc === ARCH[0] ? RECT.exit : RECT.entrance, uc, 2.56, 0.34, -0.29);
      const bar = RECT.stripe;
      B.quad(SG, P3(E, h.u0 + 0.15, 2.12, -0.7), P3(E, h.u1 - 0.15, 2.12, -0.7), P3(E, h.u1 - 0.15, 2.27, -0.7), P3(E, h.u0 + 0.15, 2.27, -0.7), [bar.u0, bar.v0], [bar.u1, bar.v0], [bar.u1, bar.v1], [bar.u0, bar.v1], n);
      for (const ug of [h.u0 - 0.16, h.u1]) B.quad(SG, P3(E, ug, 0.15, 0.01), P3(E, ug + 0.16, 0.15, 0.01), P3(E, ug + 0.16, 1.1, 0.01), P3(E, ug, 1.1, 0.01), [bar.u0, bar.v0], [bar.u0 + (bar.u1 - bar.u0) * 0.2, bar.v0], [bar.u0 + (bar.u1 - bar.u0) * 0.2, bar.v1], [bar.u0, bar.v1], n);
    }
    // portal interior: concrete floor, dark deck soffit (glows at night), back wall
    {
      const ua = ARCH[0] - ARCH_W / 2 - 0.4, ub = ARCH[2] + ARCH_W / 2 + 0.4, D = -7.5;
      const dk = [0.375, 0.6], lt = [0.375, 0.6875];   // dark interior / ceiling-light points of window-atlas cell 5
      B.quad('mgVoid', P3(E, ua, 0.16, -0.5), P3(E, ub, 0.16, -0.5), P3(E, ub, 0.16, D), P3(E, ua, 0.16, D), dk, dk, dk, dk, [0, 1, 0]);
      B.quad('mgConc', P3(E, ua, 0.16, 0), P3(E, ub, 0.16, 0), P3(E, ub, 0.16, -0.5), P3(E, ua, 0.16, -0.5), [ua, 0], [ub, 0], [ub, 0.5], [ua, 0.5], [0, 1, 0]);
      B.quad('mgVoid', P3(E, ub, ARCH_TOP + 0.1, -0.5), P3(E, ua, ARCH_TOP + 0.1, -0.5), P3(E, ua, ARCH_TOP + 0.1, D), P3(E, ub, ARCH_TOP + 0.1, D), lt, lt, lt, lt, [0, -1, 0]);
      B.quad('mgVoid', P3(E, ua, 0.16, D), P3(E, ub, 0.16, D), P3(E, ub, ARCH_TOP + 0.1, D), P3(E, ua, ARCH_TOP + 0.1, D), dk, dk, dk, dk, [E.nx, 0, E.nz]);
      for (const [u, s] of [[ua, 1], [ub, -1]]) B.quad('mgVoid', P3(E, u, 0.16, -0.5), P3(E, u, 0.16, D), P3(E, u, ARCH_TOP + 0.1, D), P3(E, u, ARCH_TOP + 0.1, -0.5), dk, dk, dk, dk, [E.tx * s, 0, E.tz * s]);
      for (const u of [ARCH[0] + ARCH_W / 2 + 0.5, ARCH[1] + ARCH_W / 2 + 0.45]) {
        const y0 = 0.16, y1 = ARCH_TOP + 0.1, d0 = D + 0.5, d1 = -0.9, Q = (a2, b2, c2, d2, n) => B.quad('mgVoid', a2, b2, c2, d2, dk, dk, dk, dk, n);
        Q(P3(E, u - 0.25, y0, d1), P3(E, u + 0.25, y0, d1), P3(E, u + 0.25, y1, d1), P3(E, u - 0.25, y1, d1), [E.nx, 0, E.nz]);
        Q(P3(E, u + 0.25, y0, d1), P3(E, u + 0.25, y0, d0), P3(E, u + 0.25, y1, d0), P3(E, u + 0.25, y1, d1), [E.tx, 0, E.tz]);
        Q(P3(E, u - 0.25, y0, d0), P3(E, u - 0.25, y0, d1), P3(E, u - 0.25, y1, d1), P3(E, u - 0.25, y1, d0), [-E.tx, 0, -E.tz]);
      } // interior columns (dark)
      for (const cu of ARCH) for (const d of [-1.6, -4.5]) B.boxE('lampGlow', E, cu - 0.6, cu + 0.6, ARCH_TOP - 0.02, ARCH_TOP + 0.08, d - 0.1, d + 0.1, { top: false });
    }
    // pilasters framing the centre, corbel band, wall packs, blade sign + rates panel
    for (const [a, b] of [[11.3, 11.75], [24.2, 24.7]]) B.boxE(BR, E, a, b, BASE, TOP(0) - 0.12, 0, 0.24);
    band(E, 11.7, 24.2, 14.45, 14.7, 0.08, [], BR);
    band(E, 11.7, 24.2, 14.7, 14.8, 0.12, [], BR);
    for (const u of [15.65, 23.4]) wallPack(E, u, 4.15);
    wallPack(E, 6.0 + 1.4, 3.6);
    {
      const u = 19.7, y0 = 4.3, y1 = 7.6, d0 = 0.12, d1 = 1.12, r = RECT.mfa;
      for (const s of [-1, 1]) { // two faces of the blade (text reads upward)
        const o = s * 0.05;
        const a = P3(E, u + o, y0, d0), b = P3(E, u + o, y0, d1), c = P3(E, u + o, y1, d1), d = P3(E, u + o, y1, d0);
        if (s > 0) B.quad(SG, a, b, c, d, [r.u0, r.v1], [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [E.tx, 0, E.tz]);
        else B.quad(SG, b, a, d, c, [r.u0, r.v0], [r.u0, r.v1], [r.u1, r.v1], [r.u1, r.v0], [-E.tx, 0, -E.tz]);
      }
      B.boxE('dark', E, u - 0.06, u + 0.06, y0 - 0.05, y1 + 0.05, 0, d0, {});
      signQuad(B, SG, E, RECT.rates, u, 1.3, 1.35, 0.03);
    }
  }
  // ================================================================ NE notch walls, east lot-line wall, SE jog
  wall(RING[7], RING[0], []);                                                                    // N2 (faces east)
  {
    const H = []; for (const y of ROW_N) for (const o of [-0.59, 0.59]) H.push({ u0: 1.2 + o - W_N / 2, u1: 1.2 + o + W_N / 2, y0: y, y1: y + H_N, glass: WIN, cell: cell(1) });
    wall(RING[6], RING[7], H);                                                                   // N1 (faces Museum Rd, set back)
  }
  {
    const E = wall(RING[5], RING[6], [], { mat: 'mgConc', base: false });                        // east lot-line wall
    for (let u = 6.1; u < E.L - 1; u += 6.1) B.boxE('mgConc', E, u - 0.04, u + 0.04, 0, TOP(53) - 0.12, -0.02, 0.012); // panel joints
  }
  wall(RING[4], RING[5], groups([2.7]).filter((h) => h.u0 > 0.3 && h.u1 < 5.1));                  // J2 (faces SSW)
  wall(RING[3], RING[4], []);                                                                     // J1 (faces east)

  // ================================================================ Louis Prang St (F3) — u = c
  {
    const H = groups([11.7, 17.6, 23.5, 29.4]);
    const E = wall(RING[2], RING[3], H, { u0: T_SW[1], u1: 32.1 });
    for (const u of [16.0, 27.0]) wallPack(E, u + 0.65, 4.6);
    // red-painted cellular antenna panels over group 1 + mounts
    for (const u of [9.9, 11.1, 12.3]) {
      const c = P3(E, u, 17.7, 0.42);
      cbox(RECT.red, c, [E.tx, 0, E.tz], [E.nx, 0, E.nz], 0.17, 0.75, 0.07);
      B.boxE('dark', E, u - 0.03, u + 0.03, 17.2, 17.3, 0, 0.36);
    }
    // blade sign: dark bronze "mfa GARAGE / P / <- Entrance Museum Road", projecting 1 m
    {
      const u = 8.6, y0 = 4.1, y1 = 7.5, d0 = 0.15, d1 = 1.15, r = RECT.garage;
      for (const s of [-1, 1]) {
        const o = s * 0.05;
        const a = P3(E, u + o, y0, d0), b = P3(E, u + o, y0, d1), c = P3(E, u + o, y1, d1), d = P3(E, u + o, y1, d0);
        if (s < 0) B.quad(SG, a, b, c, d, [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1], [-E.tx, 0, -E.tz]);
        else B.quad(SG, b, a, d, c, [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1], [E.tx, 0, E.tz]);
      }
      B.boxE('dark', E, u - 0.07, u + 0.07, y0 - 0.04, y1 + 0.04, 0, d0, {});
    }
  }
  // ================================================================ west wall (F2) — u = s
  {
    const cs = []; for (let k = 0; k < 8; k++) cs.push(9.9 + k * 5.9);
    const E = wall(RING[1], RING[2], groups(cs), { u0: T_NW[3], u1: T_SW[2] });
    for (const u of [13.0, 30.7, 48.4]) wallPack(E, u, 4.6);
  }

  // ================================================================ stair towers
  function tower([c0, c1, s0, s1, eave, ridge], faces) {
    const ring = [[c1, s0], [c0, s0], [c0, s1], [c1, s1]];
    for (let i = 0; i < 4; i++) {
      const E = EF(ring[i], ring[(i + 1) % 4]);
      const f = faces[i] || {};
      const H = (f.holes || []).map((h) => ({ glass: WIN, ...h }));
      holedWall(B, BR, E, 0, f.base === false ? 0 : BASE, eave - 0.35, H, { reveal: 0.2 });
      if (f.base !== false) band(E, 0, E.L, 0, BASE, 0.05, H, ST);
      for (const h of H) if (h.y0 > 1) sill(E, h);
      B.boxE(ST, E, -0.05, E.L + 0.05, eave - 0.35, eave, 0, 0.1, { ends: true });       // cast-stone eave band
      (f.extra || (() => {}))(E);
    }
    // hip roof with 0.3 m overhang, ridge along c
    const o = 0.3, A = [c0 - o, s0 - o], Bq = [c1 + o, s0 - o], Cq = [c1 + o, s1 + o], D = [c0 - o, s1 + o];
    const sm = (s0 + s1) / 2, half = Math.max(0.3, ((c1 - c0) - (s1 - s0)) / 2), cm = (c0 + c1) / 2;
    const r0 = [cm - half, sm], r1 = [cm + half, sm];
    const P = (cs, y) => { const w = L(cs[0], cs[1]); return [w[0], y, w[1]]; };
    const up = [0, 1, 0];
    const roofQ = (a, b, c, d) => B.quad('slate', P(a, eave), P(b, eave), P(c, ridge), P(d, ridge), [0, 0], [Math.hypot(b[0] - a[0], b[1] - a[1]), 0], [3, 3], [0, 3], up);
    roofQ(Bq, A, r0, r1);                                    // north slope
    roofQ(D, Cq, r1, r0);                                    // south slope
    B.tri('slate', P(A, eave), P(D, eave), P(r0, ridge), [0, 0], [s1 - s0, 0], [(s1 - s0) / 2, 3], up);
    B.tri('slate', P(Cq, eave), P(Bq, eave), P(r1, ridge), [0, 0], [s1 - s0, 0], [(s1 - s0) / 2, 3], up);
    B.flat('slate', [A, Bq, Cq, D].map((p) => L(p[0], p[1])), eave, null, true);
  }
  const tri3 = (cu, rows, w = 0.75) => { const H = []; for (const y of rows) for (const o of [-1, 0, 1]) H.push({ u0: cu + o - w / 2, u1: cu + o + w / 2, y0: y, y1: y + H_T, cell: cell(2) }); return H; };
  // NW tower: Museum Rd face = F1 u 24.7..30.1 (tower u 0..5.4 from its east corner), west face = F2 u 0..5.4
  tower(T_NW, [
    { holes: tri3(3.3, ROW_T.slice(1)).concat([0, 1, 2, 3, 4].map((k) => ({ u0: 0.6 + k * 1.0, u1: 1.2 + k * 1.0, y0: ROW_T[0], y1: ROW_T[0] + H_T, cell: cell(2) }))) },
    { holes: tri3(2.7, ROW_T) },
    {}, {},
  ]);
  // SW tower: west face single tall windows, south face blank with red antenna panels
  const swWin = ROW_G.map((y) => ({ u0: 1.55, u1: 2.65, y0: y, y1: y + 1.5, cell: cell(0) }));
  tower(T_SW, [
    {}, { holes: swWin, extra: (E) => { for (const u of [0.9, 2.1, 3.3]) cbox(RECT.red, P3(E, u, 19.4, 0.2), [E.tx, 0, E.tz], [E.nx, 0, E.nz], 0.19, 0.7, 0.07); } },
    { extra: (E) => { for (const u of [1.3, 2.6, 3.9]) cbox(RECT.red, P3(E, u, 19.4, 0.2), [E.tx, 0, E.tz], [E.nx, 0, E.nz], 0.19, 0.7, 0.07); } },
    {},
  ]);
  // E tower in the NE notch
  tower(T_E, [{ holes: [0, 1, 2, 3].map((k) => ({ u0: 2.3, u1: 3.2, y0: 2.6 + k * 4.0, y1: 3.9 + k * 4.0, cell: cell(2) })) }, {}, {}, {}]);

  // ================================================================ roof decks (split level), step wall, poles, cars
  {
    const deck = (poly, fn) => {
      const pts = poly.map(([c, s]) => [c, s]);
      const tris = ctx.THREE.ShapeUtils.triangulateShape(pts.map(([c, s]) => new ctx.THREE.Vector2(c, s)), []);
      for (const t of tris) {
        const v = t.map((i) => { const [c, s] = pts[i]; const w = L(c, s); return { p: [w[0], fn(s), w[1]], uv: [s, c - 0.3] }; });
        B.tri('mgDeck', v[0].p, v[1].p, v[2].p, v[0].uv, v[1].uv, v[2].uv, [0, 1, 0]);
      }
    };
    deck([[0.35, 0.35], [CDIV, 0.35], [CDIV, 58.85], [0.35, 58.85]], DECK_W);
    deck([[CDIV, 4.85], [37.15, 4.85], [37.15, 53.1], [31.75, 53.1], [31.75, 58.85], [CDIV, 58.85]], DECK_E);
    deck([[CDIV, 0.35], [29.75, 0.35], [29.75, 4.85], [CDIV, 4.85]], DECK_E);
    // step wall between the halves (concrete) with a 1.0 m upstand along the high side
    const E = EF([CDIV, 58.85], [CDIV, 0.35]);   // faces east (toward the low half)
    const yb = (u) => DECK_E(sAt(E, u)), yt = (u) => DECK_W(sAt(E, u)) + 1.0;
    const nE = [E.nx, 0, E.nz];
    B.quad('mgConc', P3(E, 0, yb(0)), P3(E, E.L, yb(E.L)), P3(E, E.L, yt(E.L)), P3(E, 0, yt(0)), [0, 0], [E.L, 0], [E.L, 2], [0, 2], nE);
    B.quad('mgConc', P3(E, E.L, yt(E.L) - 1.0, -0.25), P3(E, 0, yt(0) - 1.0, -0.25), P3(E, 0, yt(0), -0.25), P3(E, E.L, yt(E.L), -0.25), [0, 0], [E.L, 0], [E.L, 1], [0, 1], [-nE[0], 0, -nE[2]]);
    B.quad('mgConc', P3(E, 0, yt(0)), P3(E, E.L, yt(E.L)), P3(E, E.L, yt(E.L), -0.25), P3(E, 0, yt(0), -0.25), [0, 0], [E.L, 0], [E.L, 0.25], [0, 0.25], [0, 1, 0]);
    // light poles along the step wall (two heads each)
    for (const s of [12, 24, 36, 48]) {
      const w = L(CDIV - 0.6, s), y0 = DECK_W(s);
      B.cyl('dark', w[0], w[1], y0, y0 + 6.2, 0.09, 0.07, 8, false);
      for (const sg of [-1, 1]) {
        const h = L(CDIV - 0.6 + sg * 0.7, s);
        B.box('dark', h[0], h[1], 0.5, 0.3, y0 + 6.05, y0 + 6.25, Math.atan2(C[0], C[1]));
        B.box('lampGlow', h[0], h[1], 0.4, 0.22, y0 + 6.0, y0 + 6.05, Math.atan2(C[0], C[1]));
      }
      ctx.colliders.addCircle(w[0], w[1], 0.12, y0, y0 + 6.2);
    }
    // parked cars on the top deck (Esri / BPDA ortho show a handful)
    const cars = [[2.9, 21.5, 'carW'], [2.9, 27.0, 'carS'], [15.9, 33.0, 'carK'], [21.4, 12.0, 'carW'], [34.5, 22.0, 'carB'], [34.5, 40.5, 'carS'], [21.4, 50.0, 'carR'], [15.9, 54.5, 'carK']];
    for (const [c, s, col] of cars) {
      const deckY = c < CDIV ? DECK_W(s) : DECK_E(s);
      const w = L(c, s), X = [C[0], 0, C[1]], Z = [S[0], 0, S[1]];
      cbox(RECT[col], [w[0], deckY + 0.62, w[1]], X, Z, 2.2, 0.32, 0.88);
      const cab = [w[0] + C[0] * 0.15, deckY + 1.18, w[1] + C[1] * 0.15];
      cbox(RECT.glassCar, cab, X, Z, 1.2, 0.25, 0.8);
      cbox(RECT.tire, [w[0], deckY + 0.17, w[1]], X, Z, 1.6, 0.17, 0.8);
    }
  }

  K.flush(B, 'mfa-garage', { maxDraws: 12, maxTris: 50000 });

  // ================================================================ colliders, label
  K.collide(W(RING), 0, TOP(LEN));
  for (const t of [T_NW, T_SW, T_E]) K.collide(W([[t[1], t[2]], [t[0], t[2]], [t[0], t[3]], [t[1], t[3]]]), 0, t[5]);
  const ent = L(30.1 - 17.7, 0), tp = L(30.1 - 17.7, -15);
  K.label({ name: meta.name, zh: meta.zh, poly: W(RING), teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ent[0], ent[1]) } });
}
