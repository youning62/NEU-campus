// Guy Lowell's 1907-09 building on Huntington Ave: connecting wings, end pavilions with pedimented
// frontispieces, the central temple-front pavilion (4 Ionic columns in antis), side / back ranges,
// court roofs, central axis wing with the rotunda roof. Local frame: see frame.js.
import { pediment, signQuad } from '../_kit/index.js';
import { W, V3, blk, flatL, hipRoof, gableRoof, quadL, dirL, TE, NN } from './frame.js';
import { G, GR, GS, BZ, GL, Y, hole, upperTrim, groundTrim, entab, baysAt, ionic, acroterion, fretParapet, console_, channels } from './classic.js';
import { face, run, plain } from './face.js';
import { holedWall } from '../_kit/index.js';

export const DIM = {
  wingFace: 0, cpOut: 9.4, cpIn: 7.3, cpOutD: 3.0, cpInD: 5.4, porchBack: 2.0, colD: 4.6,
  pavIn: 35, pavFr: 46.2, pavOut: 75.75, frontD: 28.8, frontiD: 32.2,
  floor: 1.45, stylo0: 7.6, stylo1: 8.4, colTop: 18.2, entTop: 20.6, apex: 22.9,
  roofY: Y.block, ridge: 2.2,
};

export function buildLowell(B, ctx, env) {
  const D = DIM;
  const S = [-1, 1];

  // ------------------------------------------------------------- connecting wings (7 bays each)
  for (const s of S) {
    const a0 = s < 0 ? -D.pavIn : D.cpOut, a1 = s < 0 ? -D.cpOut : D.pavIn;
    const F = face('S', a0, a1, 0);
    run(B, F, a0, a1, baysAt((a0 + a1) / 2, 7, 3.6), { x0: 0, x1: 0 });
  }

  // ------------------------------------------------------------- end pavilions
  for (const s of S) {
    const A = (v) => s * v;
    const lo = (p, q) => [Math.min(A(p), A(q)), Math.max(A(p), A(q))];
    // inner side face (toward the forecourt): loggia near the wing, 3 bays, frontispiece return
    {
      const F = face(s > 0 ? 'W' : 'E', 0, D.frontiD, A(D.pavIn));
      // ground storey & upper storey with windows at d 12.6, 16.8, 21.0; loggia d 0.6..9.0 handled separately
      run(B, F, 9.0, D.frontiD, [12.6, 16.8, 21.0], s > 0 ? { x0: 0, x1: 1 } : { x0: 0, x1: 1 });
      loggia(B, F, 0, 9.0, [3.0, 6.6]);
    }
    // frontispiece front
    {
      const [a0, a1] = lo(D.pavIn, D.pavFr);
      const F = face('S', a0, a1, D.frontiD);
      frontispiece(B, F, a0, a1);
    }
    // frontispiece outer return (d 28.8..32.2)
    {
      const F = face(s > 0 ? 'E' : 'W', D.frontD, D.frontiD, A(D.pavFr));
      run(B, F, D.frontD, D.frontiD, [], s > 0 ? { x0: 0, x1: 1 } : { x0: 0, x1: 1 });
    }
    // pavilion front: 6 bays
    {
      const [a0, a1] = lo(D.pavFr, D.pavOut);
      const F = face('S', a0, a1, D.frontD);
      run(B, F, a0, a1, baysAt((a0 + a1) / 2, 6, 4.9), s > 0 ? { x0: 0, x1: 1 } : { x0: 1, x1: 0 });
    }
    // outer side: 6 bays
    {
      const F = face(s > 0 ? 'E' : 'W', 0, D.frontD, A(D.pavOut));
      run(B, F, 0, D.frontD, baysAt(D.frontD / 2, 6, 4.5), { x0: 1, x1: 1 });
    }
    // pavilion back (faces the low west block / the east court)
    {
      const [a0, a1] = lo(D.pavFr + (s > 0 ? 4.1 : 0), D.pavOut);
      const F = face('N', a0, a1, 0);
      run(B, F, a0, a1, baysAt((a0 + a1) / 2, s > 0 ? 5 : 6, 4.6), s > 0 ? { x0: 0, x1: 1 } : { x0: 1, x1: 0 });
    }
    // pavilion roof: hipped, with a glazed ridge skylight
    {
      const [a0, a1] = lo(D.pavFr, D.pavOut);
      hipRoof(B, 'mfaRoof', a0 - 0.2, a1 + 0.2, -0.2, D.frontD + 0.2, D.roofY, D.ridge);
      blk(B, 'mfaSeaGlass', a0 + 4.5, a1 - 4.5, D.frontD / 2 - 2.6, D.frontD / 2 + 2.6, D.roofY + D.ridge - 0.9, D.roofY + D.ridge + 0.25, { bottom: false });
      flatL(B, 'mfaRoof', [[a0, 0], [a1, 0], [a1, D.frontD], [a0, D.frontD]], D.roofY - 0.05);
    }
    // side range roof (a 35..46.2, d -45..28.8)
    {
      const [a0, a1] = lo(D.pavIn, D.pavFr);
      hipRoof(B, 'mfaRoof', a0 - 0.2, a1 + 0.2, -45.2, D.frontD + 0.2, D.roofY, D.ridge);
    }
  }

  // east extension of the side range (a 46.2..50.3, d -45..0) + its east face toward the east lawn
  {
    const F = face('E', -22.8, 0, 50.3);
    run(B, F, -22.8, 0, baysAt(-11.4, 4, 4.6), { x0: 0, x1: 1 });
    flatL(B, 'mfaRoof', [[46.2, -45], [50.3, -45], [50.3, 0], [46.2, 0]], D.roofY);
  }

  // ------------------------------------------------------------- front / back ranges, courts
  for (const s of S) {
    const a0 = s < 0 ? -D.pavIn : D.cpOut, a1 = s < 0 ? -D.cpOut : D.pavIn;
    hipRoof(B, 'mfaRoof', a0, a1, -10.5, 0.3, D.roofY, D.ridge);
    hipRoof(B, 'mfaRoof', a0, a1, -45.2, -34.5, D.roofY, D.ridge);
    // court: lower roof with gallery skylight monitors, inner walls of the ranges above it
    const yc = 13.6;
    flatL(B, 'mfaRoof', [[a0, -34.5], [a1, -34.5], [a1, -10.5], [a0, -10.5]], yc);
    // one large hipped gallery skylight per court (BPDA 2023 ortho: glazed a ±13..±37, d -30..-15)
    {
      const ac0 = a0 + 2.0, ac1 = a1 - 2.0;
      blk(B, 'mfaRoof', ac0, ac1, -31, -14, yc, yc + 0.6, { bottom: false });
      hipRoof(B, 'mfaSeaGlass', ac0 + 0.2, ac1 - 0.2, -30.8, -14.2, yc + 0.6, 2.6);
    }
    plain(B, face('N', a0, a1, -10.5), a0, a1, yc, D.roofY);
    plain(B, face('S', a0, a1, -34.5), a0, a1, yc, D.roofY);
  }
  // court side walls (a = ±35 inner faces of side ranges, ±9.4 faces of the axis wing above the courts)
  plain(B, face('E', -34.5, -10.5, -D.pavIn), -34.5, -10.5, 13.6, D.roofY);
  plain(B, face('W', -34.5, -10.5, D.pavIn), -34.5, -10.5, 13.6, D.roofY);

  // ------------------------------------------------------------- central axis wing + rotunda roof
  const yA = 20.3;
  {
    // side walls above the front ranges / courts (d -48..0 at a = ±9.4)
    for (const s of S) {
      const F = face(s > 0 ? 'E' : 'W', -48, 0, s * D.cpOut);
      plain(B, F, -48, 0, Y.top, yA, { ent: null });
      entab(B, F.E, F.u(0) < F.u(-48) ? F.u(0) : F.u(-48), F.u(0) < F.u(-48) ? F.u(-48) : F.u(0), yA - 2.0, { e0: 0, e1: 0, block: false });
    }
    hipRoof(B, 'mfaRoof', -D.cpOut - 0.4, D.cpOut + 0.4, -48.4, 2.2, yA, 3.6);
    // rotunda: square drum rising through the ridge, pyramidal lead roof, glazed lantern (BPDA apex 28.9 m)
    const r0 = -44, r1 = -31.5, h0 = 21.5, h1 = 25.7;
    for (const [k, F] of [['S', face('S', -6.5, 6.5, r1)], ['N', face('N', -6.5, 6.5, r0)], ['E', face('E', r0, r1, 6.5)], ['W', face('W', r0, r1, -6.5)]]) {
      const holes = [];
      for (const c of [-3.2, 0, 3.2]) holes.push(hole(F.L / 2 + c, 1.4, h0 + 1.3, h1 - 1.0));
      holedWall(B, G, F.E, 0, h0, h1, holes, { reveal: 0.3, u0: 0, u1: F.L });
      entab(B, F.E, 0, F.L, h1 - 0.9, { e0: 1, e1: 1, k: 0.5, block: false, modillions: false });
      void k;
    }
    hipRoof(B, 'mfaRoof', -7.0, 7.0, r0 - 0.5, r1 + 0.5, h1 + 0.1, 2.4);
    blk(B, 'mfaSeaGlass', -2.2, 2.2, (r0 + r1) / 2 - 2.2, (r0 + r1) / 2 + 2.2, h1 + 1.7, h1 + 3.1, { bottom: false });
    blk(B, BZ, -2.4, 2.4, (r0 + r1) / 2 - 2.4, (r0 + r1) / 2 + 2.4, h1 + 3.1, h1 + 3.2);
    // central link to the Evans wing (behind the rotunda, between Calderwood and Shapiro courtyards)
    flatL(B, 'mfaRoof', [[-D.cpOut, -86], [D.cpOut, -86], [D.cpOut, -48], [-D.cpOut, -48]], 20.0);
    const Fw = face('W', -86, -48, -D.cpOut);
    run(B, Fw, -86, -48, baysAt(-67, 8, 4.4), { x0: 0, x1: 0, top: 20.0 });
    plain(B, Fw, -86, -48, Y.block, 20.0);
  }

  // ------------------------------------------------------------- Calderwood courtyard faces (Lowell back range)
  {
    const F = face('N', -48.5, -D.pavIn, -45.2);
    run(B, F, -48.5, -D.pavIn, baysAt(-41.75, 3, 4.2), { x0: 0, x1: 0 });
    const F2 = face('N', -D.pavIn, -D.cpOut, -45.2);
    run(B, F2, -D.pavIn, -D.cpOut, baysAt(-22.2, 6, 4.1), { x0: 0, x1: 0 });
  }

  centralPavilion(B, ctx, env);
}

// ------------------------------------------------------------- loggia: 2 Ionic columns in antis, upper storey
function loggia(B, F, c0, c1, cols) {
  const E = F.E;
  const ua = Math.min(F.u(c0), F.u(c1)), ub = Math.max(F.u(c0), F.u(c1));
  const rec = 1.8;
  const uA0 = ua + 0.7, uA1 = ub - 0.7; // antae inner faces
  // plinth, rusticated ground storey with one window, belt
  const gh = [hole((ua + ub) / 2, 1.95, 1.7, 5.0)];
  B.boxE(GS, E, ua, ub, 0, Y.plinth, -0.3, 0.14, { back: false });
  holedWall(B, GR, E, 0, Y.plinth, Y.belt0, gh, { reveal: 0.35, u0: ua, u1: ub });
  channels(B, E, ua, ub, Y.plinth, Y.belt0, gh);
  groundTrim(B, E, gh[0], { rev: 0.35 });
  B.boxE(GS, E, ua, ub, Y.belt0, Y.belt1, -0.3, 0.2, { back: false });
  // antae
  B.boxE(G, E, ua, uA0, Y.belt1, Y.arch, -0.3, 0.0, { back: false, top: false });
  B.boxE(G, E, uA1, ub, Y.belt1, Y.arch, -0.3, 0.0, { back: false, top: false });
  for (const u of [uA0, uA1]) B.boxE(G, E, u - 0.01, u + 0.01, Y.belt1, Y.arch, -rec, 0, {});
  // recessed back wall with a window, ceiling
  const wh = hole((ua + ub) / 2, 1.8, 7.7, 11.6);
  holedWall(B, G, { ...E, ax: E.ax - E.nx * rec, az: E.az - E.nz * rec }, 0, Y.belt1, Y.arch, [wh], { reveal: 0.25, u0: uA0, u1: uA1 });
  B.boxE(GS, E, uA0, uA1, Y.arch - 0.3, Y.arch, -rec, 0, { top: false });
  // balustrade between the antae
  fretParapet(B, E, uA0, uA1, Y.belt1, 0.9, -0.35, 0.05);
  for (const c of cols) {
    const u = F.u(c);
    const p = [E.ax + E.tx * u - E.nx * 0.55, E.az + E.tz * u - E.nz * 0.55];
    ionic(B, GS, p[0], p[1], Y.belt1, Y.arch - Y.belt1, 0.36, [E.nx, E.nz], { fl: 16, seg: 14 });
  }
  entab(B, E, ua, ub, Y.arch, { e0: 0, e1: 0 });
}

// ------------------------------------------------------------- frontispiece: in-antis loggia + balcony + pediment
function frontispiece(B, F, a0, a1) {
  const E = F.E, L = F.L, uc = L / 2;
  const rec = 1.2;
  B.boxE(GS, E, -0.14, L + 0.14, 0, Y.plinth, -0.3, 0.14, { back: false });
  const gw = hole(uc, 1.95, 1.7, 5.0);
  holedWall(B, GR, E, 0, Y.plinth, Y.belt0, [gw], { reveal: 0.35, u0: 0, u1: L });
  channels(B, E, 0, L, Y.plinth, Y.belt0, [gw]);
  groundTrim(B, E, gw, { rev: 0.35 });
  B.boxE(GS, E, -0.2, L + 0.2, Y.belt0, Y.belt1, -0.3, 0.2, { back: false });
  // balcony on two carved consoles
  for (const du of [-2.6, 2.6]) console_(B, E, uc + du, 4.9, Y.belt0, 0.85, 0.5);
  B.boxE(GS, E, uc - 3.1, uc + 3.1, Y.belt0 - 0.05, Y.belt1, 0, 0.95);
  fretParapet(B, E, uc - 3.0, uc + 3.0, Y.belt1, 0.95, 0.4, 0.85);
  // antae piers + recessed loggia
  const p0 = uc - 2.85, p1 = uc + 2.85;
  B.boxE(G, E, 0, p0, Y.belt1, Y.arch, -0.3, 0.0, { back: false, top: false });
  B.boxE(G, E, p1, L, Y.belt1, Y.arch, -0.3, 0.0, { back: false, top: false });
  for (const u of [p0, p1]) B.boxE(GS, E, u - 0.32, u, Y.belt1, Y.arch, 0, 0.08, { back: false, top: false, bottom: false }); // anta pilasters
  for (const u of [p0, p1]) B.boxE(GS, E, u, u + 0.32, Y.belt1, Y.arch, 0, 0.08, { back: false, top: false, bottom: false });
  for (const u of [p0, p1]) B.boxE(G, E, u - 0.01, u + 0.01, Y.belt1, Y.arch, -rec, 0, {});
  const wh = hole(uc, 1.95, 7.9, 12.0);
  const Eb = { ...E, ax: E.ax - E.nx * rec, az: E.az - E.nz * rec };
  holedWall(B, G, Eb, 0, Y.belt1, Y.arch, [wh], { reveal: 0.3, u0: p0, u1: p1 });
  upperTrim(B, Eb, wh, { hood: true, rev: 0.3 });
  B.boxE(GS, E, p0, p1, Y.arch - 0.3, Y.arch, -rec, 0, { top: false });
  for (const du of [-1.75, 1.75]) {
    const u = uc + du, p = [E.ax + E.tx * u - E.nx * 0.35, E.az + E.tz * u - E.nz * 0.35];
    ionic(B, GS, p[0], p[1], Y.belt1 + 0.95, Y.arch - Y.belt1 - 0.95, 0.36, [E.nx, E.nz], { fl: 16, seg: 14 });
  }
  const yt = entab(B, E, 0, L, Y.arch, { e0: 1, e1: 1, block: false });
  // pediment with acroteria (gable roof back to the side range)
  const ap = pediment(B, GS, E, 0, L, yt, -3.6, 0.6, { pitch: 0.3, roofMat: 'mfaRoof', tympanum: G });
  const P = (u, y, d) => [E.ax + E.tx * u + E.nx * d, y, E.az + E.tz * u + E.nz * d];
  const f = [E.nx, E.nz];
  let q = P(uc, ap + 0.2, 0.4); acroterion(B, GS, q[0], q[2], q[1], 1.3, f);
  for (const u of [-0.1, L + 0.1]) { q = P(u, yt + 0.25, 0.4); acroterion(B, GS, q[0], q[2], q[1], 0.95, f, { half: u < 1 ? 1 : -1 }); }
}

// ------------------------------------------------------------- central temple-front pavilion
function centralPavilion(B, ctx, env) {
  const D = DIM;
  const f = [NN[0], NN[1]];
  // outer parts (a ±7.3..9.4, face d 3.0): rusticated to the stylobate, ashlar with a sunk panel above
  for (const s of [-1, 1]) {
    const a0 = s < 0 ? -D.cpOut : D.cpIn, a1 = s < 0 ? -D.cpIn : D.cpOut;
    const F = face('S', a0, a1, D.cpOutD);
    const E = F.E, L = F.L;
    B.boxE(GS, E, s < 0 ? -0.14 : 0, s < 0 ? L : L + 0.14, 0, Y.plinth, -0.3, 0.14, { back: false });
    holedWall(B, GR, E, 0, Y.plinth, D.stylo0, [], { u0: 0, u1: L });
    channels(B, E, 0, L, Y.plinth, D.stylo0, [], 0.68);
    B.boxE(GS, E, s < 0 ? -0.2 : 0, s < 0 ? L : L + 0.2, D.stylo0, D.stylo1, -0.3, 0.22, { back: false });
    holedWall(B, G, E, 0, D.stylo1, D.colTop, [], { u0: 0, u1: L });
    B.boxE(G, E, 0.35, L - 0.35, D.stylo1 + 0.8, D.colTop - 1.2, -0.3, -0.12, { back: false }); // sunk panel
    entab(B, E, 0, L, D.colTop, { e0: s < 0 ? 1 : 0, e1: s < 0 ? 0 : 1, k: 1.0, block: false });
    // outer returns (a = ±9.4 from the wing face d 0 to 3.0)
    const Fr = face(s < 0 ? 'W' : 'E', 0, D.cpOutD, s * D.cpOut);
    B.boxE(GS, Fr.E, 0, Fr.L, 0, Y.plinth, -0.3, 0.14, { back: false });
    holedWall(B, GR, Fr.E, 0, Y.plinth, D.stylo0, [], { u0: 0, u1: Fr.L });
    holedWall(B, G, Fr.E, 0, D.stylo0, D.colTop, [], { u0: 0, u1: Fr.L });
    entab(B, Fr.E, 0, Fr.L, D.colTop, { e0: s < 0 ? 0 : 1, e1: s < 0 ? 1 : 0, block: false });
    // corner acroterion on the outer part
    const q = V3(s * (D.cpOut - 0.3), D.cpOutD + 0.2, D.colTop + 2.0);
    acroterion(B, GS, q[0], q[2], q[1], 1.0, f, { half: s < 0 ? 1 : -1 });
    // inner returns (a = ±7.3 from d 3.0 to 5.4)
    const Fi = face(s < 0 ? 'W' : 'E', D.cpOutD, D.cpInD, s * D.cpIn);
    holedWall(B, GR, Fi.E, 0, Y.plinth, D.stylo0, [], { u0: 0, u1: Fi.L });
    holedWall(B, G, Fi.E, 0, D.stylo0, D.colTop, [], { u0: 0, u1: Fi.L });
    B.boxE(GS, Fi.E, 0, Fi.L, 0, Y.plinth, -0.3, 0.14, { back: false });
  }
  // inner block ground storey (face d 5.4): 3 bronze doors at the landing (y 1.45)
  {
    const F = face('S', -D.cpIn, D.cpIn, D.cpInD);
    const E = F.E, L = F.L, uc = L / 2;
    const doors = [
      { u0: uc - 1.35, u1: uc + 1.35, y0: D.floor, y1: D.floor + 4.7 },
      { u0: uc - 4.15 - 0.95, u1: uc - 4.15 + 0.95, y0: D.floor, y1: D.floor + 3.6 },
      { u0: uc + 4.15 - 0.95, u1: uc + 4.15 + 0.95, y0: D.floor, y1: D.floor + 3.6 },
    ].map((h, i) => ({ ...h, glass: GL, cell: [3, 6, 9][i] }));
    B.boxE(GS, E, 0, L, 0, Y.plinth, -0.3, 0.14, { back: false });
    holedWall(B, GR, E, 0, Y.plinth, D.stylo0, doors, { reveal: 0.6, u0: 0, u1: L });
    channels(B, E, 0, L, Y.plinth, D.stylo0, doors.map((h) => ({ ...h, u0: h.u0 - 0.3, u1: h.u1 + 0.3, y1: h.y1 + 0.3 })), 0.68);
    for (const h of doors) {
      const uc2 = (h.u0 + h.u1) / 2;
      B.boxE(BZ, E, h.u0, h.u1, h.y1 - 0.9, h.y1 - 0.78, -0.6, -0.5, { back: false });
      B.boxE(BZ, E, uc2 - 0.05, uc2 + 0.05, h.y0, h.y1 - 0.9, -0.6, -0.5, { back: false });
      B.boxE(BZ, E, h.u0, h.u1, h.y0, h.y0 + 0.9, -0.6, -0.52, { back: false }); // bronze kick panels
      B.boxE(GS, E, h.u0 - 0.3, h.u0, h.y0, h.y1 + 0.3, -0.02, 0.12, { back: false, bottom: false });
      B.boxE(GS, E, h.u1, h.u1 + 0.3, h.y0, h.y1 + 0.3, -0.02, 0.12, { back: false, bottom: false });
      B.boxE(GS, E, h.u0 - 0.3, h.u1 + 0.3, h.y1, h.y1 + 0.3, -0.02, 0.12, { back: false });
    }
    // carved cartouche panels above the side doors
    for (const du of [-4.15, 4.15]) B.boxE(GS, E, uc + du - 0.8, uc + du + 0.8, D.floor + 3.95, D.floor + 4.75, 0, 0.12, { back: false });
    // stylobate / balcony slab with the central carved ornament
    B.boxE(GS, E, -0.25, L + 0.25, D.stylo0, D.stylo1, -3.4, 0.35);
    B.boxE(GS, E, uc - 2.6, uc + 2.6, D.stylo0 - 0.6, D.stylo1 + 0.5, 0.0, 0.55, { back: false });
    B.boxE(BZ, E, uc - 1.6, uc + 1.6, D.stylo0 - 0.4, D.stylo1 + 0.3, 0.55, 0.62, { back: false });
    // upper porch: back wall (d 2.0) with 3 tall openings, antae, ceiling
    const Eb = face('S', -D.cpIn, D.cpIn, D.porchBack).E;
    const wins = [-3.95, 0, 3.95].map((c) => hole(uc + c, 2.1, D.stylo1 + 0.6, D.colTop - 1.6));
    holedWall(B, G, Eb, 0, D.stylo1, D.colTop, wins, { reveal: 0.3, u0: 0.55, u1: L - 0.55 });
    for (const h of wins) upperTrim(B, Eb, h, { hood: false, rev: 0.3 });
    for (const [u0, u1] of [[0, 0.55], [L - 0.55, L]]) B.boxE(G, E, u0, u1, D.stylo1, D.colTop, -(D.cpInD - D.porchBack), 0, { back: false });
    B.boxE(GS, E, 0.55, L - 0.55, D.colTop - 0.25, D.colTop, -(D.cpInD - D.porchBack), 0, { top: false });
    // 4 fluted Ionic columns in antis
    for (const c of [-5.9, -1.95, 1.95, 5.9]) {
      const [x, z] = W(c, D.colD);
      ionic(B, GS, x, z, D.stylo1, D.colTop - D.stylo1, 0.68, f, { fl: 24, seg: 24 });
      ctx.colliders.addCircle(x, z, 0.75, D.stylo1, D.colTop);
    }
    // entablature with the incised inscription, pediment, acroteria
    const yt = entab(B, E, -0.1, L + 0.1, D.colTop, { e0: 1, e1: 1, k: 1.2, block: false });
    if (env.sign) {
      const r = env.sign.inscription;
      signQuad(B, 'mfaSign', E, r, uc, D.colTop + 0.62, 0.62, 0.105);
    }
    const ap = pediment(B, GS, E, -0.2, L + 0.2, yt, -(D.cpInD + 0.5), 0.6, { pitch: 0.29, roofMat: 'copper', tympanum: G });
    const P = (u, y, d) => [E.ax + E.tx * u + E.nx * d, y, E.az + E.tz * u + E.nz * d];
    let q = P(uc, ap + 0.15, 0.45); acroterion(B, GS, q[0], q[2], q[1], 1.6, f);
    for (const u of [-0.3, L + 0.3]) { q = P(u, yt + 0.25, 0.45); acroterion(B, GS, q[0], q[2], q[1], 1.1, f, { half: u < 1 ? 1 : -1 }); }
    // exhibition banners between the columns (current: "Maverick" / painting / "Kings")
    if (env.sign) {
      const bans = env.sign.banners;
      [-3.93, 0, 3.93].forEach((c, i) => {
        const r = bans[i];
        const E2 = face('S', -D.cpIn, D.cpIn, D.colD + 0.05).E;
        const h = 7.7, w = h * r.aspect;
        const u = uc + c, y0 = 9.4;
        B.quad('mfaSign', [E2.ax + E2.tx * (u - w / 2), y0, E2.az + E2.tz * (u - w / 2)], [E2.ax + E2.tx * (u + w / 2), y0, E2.az + E2.tz * (u + w / 2)],
          [E2.ax + E2.tx * (u + w / 2), y0 + h, E2.az + E2.tz * (u + w / 2)], [E2.ax + E2.tx * (u - w / 2), y0 + h, E2.az + E2.tz * (u - w / 2)],
          [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1], [E2.nx, 0, E2.nz]);
        B.boxE(BZ, E2, u - w / 2 - 0.1, u + w / 2 + 0.1, y0 + h, y0 + h + 0.08, -0.04, 0.04);
        B.boxE(BZ, E2, u - w / 2 - 0.05, u + w / 2 + 0.05, y0 - 0.06, y0, -0.03, 0.03);
      });
    }
    // two white flag poles leaning out from the balcony
    for (const s of [-1, 1]) {
      const p0 = V3(s * 4.0, D.cpInD + 0.4, D.stylo1 + 0.3), p1 = V3(s * 4.6, D.cpInD + 5.0, D.stylo1 + 5.6);
      const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      const dvec = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l, (p1[2] - p0[2]) / l];
      const side = [TE[0], 0, TE[1]];
      const up = [dvec[1] * side[2] - dvec[2] * side[1], dvec[2] * side[0] - dvec[0] * side[2], dvec[0] * side[1] - dvec[1] * side[0]];
      B.boxAxes(GS, c, dvec, side, up, l / 2, 0.05, 0.05);
    }
  }
  // roof of the pavilion between pediment and the axis roof: copper flat behind the pediment
  flatL(B, 'copper', [[-D.cpOut, -0.2], [D.cpOut, -0.2], [D.cpOut, D.cpOutD], [-D.cpOut, D.cpOutD]], D.colTop + 2.0);
  quadL(B, 'mfaRoof', [[-D.cpOut, 2.2, 20.3], [D.cpOut, 2.2, 20.3], [D.cpOut, 0, 20.3], [-D.cpOut, 0, 20.3]], [0, 1, 0]);
}
