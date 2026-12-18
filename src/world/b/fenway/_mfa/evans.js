// Evans Wing (Guy Lowell, 1915) on the Fenway: 18 fluted Ionic columns screening the wall between two solid
// end blocks, plain entablature + attic (top 20.1 m, BPDA), podium with the central Fenway-entrance staircase.
// Column count/spacing measured on Mapillary 1151856823920531 (17 visible + 1 behind a tree, door in the middle bay).
import { holedWall, signQuad } from '../_kit/index.js';
import { W, V3, blk, flatL, gableRoof, dirL, NN } from './frame.js';
import { GR, GS, BZ, GL, hole, groundTrim, ionic, entab, baysAt } from './classic.js';
const G = 'mfaGraniteWarm';
import { face, run, plain } from './face.js';

export const EV = { a0: -48.4, a1: 45.5, endW: 10.0, front: -114.0, wall: -109.6, colD: -113.2, stylo: 2.0, colTop: 15.8, entTop: 18.0, top: 20.1, back: -86, axis: -1.45, sp: 4.1, n: 18 };

const nst_ = 13;

/** Boston cast-iron lamp post: fluted base, slim shaft, collar, acorn milk-glass globe (mfaSign patch) */
function lampPost(B, x, z, uv) {
  B.lathe(BZ, x, z, [[0.24, 0], [0.24, 0.5], [0.15, 0.62], [0.13, 1.1], [0.075, 1.25], [0.06, 3.5], [0.1, 3.6], [0.16, 3.72], [0.12, 3.8]], 10);
  const c = 4.18, R = 0.27, H = 0.42, N = 8;
  const ring = [[0.55, -H], [1.0, -0.15], [0.95, 0.15], [0.6, H * 0.8], [0.0, H]];
  for (let k = 0; k < ring.length - 1; k++) for (let i = 0; i < N; i++) {
    const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2;
    const p = (t, j) => [x + Math.cos(t) * R * ring[j][0], c + ring[j][1], z + Math.sin(t) * R * ring[j][0]];
    const n = (t, j) => { const ny = ring[j][1] / H; const l = Math.hypot(1, ny); return [Math.cos(t) / l, ny / l, Math.sin(t) / l]; };
    B.triN('mfaSign', p(t0, k), p(t1, k + 1), p(t1, k), n(t0, k), n(t1, k + 1), n(t1, k), uv, uv, uv);
    B.triN('mfaSign', p(t0, k), p(t0, k + 1), p(t1, k + 1), n(t0, k), n(t0, k + 1), n(t1, k + 1), uv, uv, uv);
  }
  B.lathe(BZ, x, z, [[0.0, c + H + 0.02], [0.06, c + H + 0.02], [0.03, c + H + 0.16], [0.0, c + H + 0.2]], 8);
}

export function buildEvans(B, ctx, env, walk) {
  const e = EV;
  const ea0 = e.a0 + e.endW, ea1 = e.a1 - e.endW; // colonnade zone a -38.4..35.5
  const fN = [-NN[0], -NN[1]];
  const cols = Array.from({ length: e.n }, (_, i) => e.axis + (i - (e.n - 1) / 2) * e.sp);

  // end blocks (flush with the colonnade front)
  for (const [a0, a1, x0, x1] of [[e.a0, ea0, 1, 0], [ea1, e.a1, 0, 1]]) {
    const F = face('N', a0, a1, e.front);
    B.boxE(GS, F.E, F.u(a1) - (x1 ? 0.15 : 0), F.u(a0) + (x0 ? 0.15 : 0), 0, 1.2, -0.3, 0.15, { back: false });
    holedWall(B, G, F.E, 0, 1.2, e.colTop, [], { u0: F.u(a1), u1: F.u(a0) });
    // recessed panel + small window
    const uc = (F.u(a0) + F.u(a1)) / 2;
    B.boxE(G, F.E, uc - 3.0, uc + 3.0, 5.5, 13.6, -0.3, -0.15, { back: false });
    for (const du of [-4.4, 4.4]) B.boxE(GS, F.E, uc + du - 0.4, uc + du + 0.4, 1.2, e.colTop, 0, 0.12, { back: false, top: false });
    // returns at the colonnade side (wall d -111.6 .. -114)
    const Fs = a0 < 0 ? face('E', e.front, e.wall, ea0) : face('W', e.front, e.wall, ea1);
    holedWall(B, G, Fs.E, 0, 0, e.colTop, [], { u0: 0, u1: Fs.L });
    // outer sides (a = -48.4 faces the Pei wing lawn, a = 45.5 the east link)
    const Fo = a0 < 0 ? face('W', e.front, e.front + 14.3, e.a0) : face('E', e.front, -100.4, e.a1);
    plain(B, Fo, Fo.c0, Fo.c1, 0, e.top, { m: G, x0: 1, x1: 0 });
    entab(B, Fo.E, 0, Fo.L, e.colTop, { e0: Fo.flip ? 0 : 1, e1: Fo.flip ? 1 : 0, k: 1.1, block: false, modillions: false });
    void x0;
  }

  // wall behind the colonnade: ground windows per bay, central bronze doors, blank gallery wall above
  {
    const F = face('N', ea0, ea1, e.wall);
    const holes = [], doors = [];
    for (let i = 0; i < cols.length - 1; i++) {
      const c = (cols[i] + cols[i + 1]) / 2;
      if (Math.abs(c - e.axis) < 0.5) doors.push(hole(F.u(c), 3.0, e.stylo, e.stylo + 4.2, { cell: 3 }));
      else holes.push(hole(F.u(c), 1.5, e.stylo + 0.9, e.stylo + 3.3));
    }
    for (const c of [cols[0] - 1.2, cols[cols.length - 1] + 1.2]) void c;
    // kit 'paving' granite (darker, jointed) reads as the shaded recessed wall behind the bright columns
    holedWall(B, 'paving', F.E, 0, 0, e.colTop, [...holes, ...doors], { reveal: 0.35, u0: F.u(ea1), u1: F.u(ea0) });
    for (const h of holes) groundTrim(B, F.E, h, { rev: 0.35, plain: true });
    for (const h of doors) {
      B.boxE(GS, F.E, h.u0 - 0.35, h.u1 + 0.35, h.y1, h.y1 + 0.45, 0, 0.18);
      const uc = (h.u0 + h.u1) / 2;
      B.boxE(BZ, F.E, uc - 0.05, uc + 0.05, h.y0, h.y1, -0.35, -0.28, { back: false });
      B.boxE(BZ, F.E, h.u0, h.u1, h.y0 + 3.0, h.y0 + 3.12, -0.35, -0.28, { back: false });
      // window above the door
      const w = hole(uc, 2.0, h.y1 + 1.2, h.y1 + 3.6);
      holedWall(B, G, { ...F.E, ax: F.E.ax + F.E.nx * 0.01, az: F.E.az + F.E.nz * 0.01 }, 0, h.y1 + 1.0, h.y1 + 3.8, [w], { reveal: 0.3, u0: uc - 1.2, u1: uc + 1.2 });
    }
  }

  // podium (stylobate) along the colonnade, with the central staircase
  {
    const stairA0 = e.axis - 6.6, stairA1 = e.axis + 6.6;  // three central bays (Mapillary 1151856823920531)
    blk(B, GS, ea0, ea1, e.front - 1.2, e.wall, 0, e.stylo, {});
    const nst = 13, rise = e.stylo / nst, tread = 0.38;
    for (let k = 0; k < nst; k++) {
      const dOut = e.front - 1.2 - (nst - k) * tread;
      blk(B, GS, stairA0, stairA1, dOut, dOut + tread + 0.01, 0, rise * (k + 1), { bottom: false });
      walk.flat([[stairA0, dOut], [stairA1, dOut], [stairA1, dOut + tread], [stairA0, dOut + tread]], rise * (k + 1));
    }
    // cheek walls of the staircase
    for (const s of [-1, 1]) {
      const a = s < 0 ? stairA0 - 0.9 : stairA1;
      blk(B, GS, a, a + 0.9, e.front - 1.2 - nst * tread - 0.3, e.front - 1.2, 0, e.stylo + 0.8, {});
      ctx.colliders.addPolygon([W(a, e.front - 1.2 - nst * tread - 0.3), W(a + 0.9, e.front - 1.2 - nst * tread - 0.3), W(a + 0.9, e.front - 1.2), W(a, e.front - 1.2)], 0, e.stylo + 0.8);
    }
    walk.flat([[ea0, e.front - 1.2], [ea1, e.front - 1.2], [ea1, e.wall], [ea0, e.wall]], e.stylo);
    // podium front is a 1.6 m wall except at the stairs: collide only there
    for (const [a0, a1] of [[ea0, stairA0 - 0.9], [stairA1 + 0.9, ea1]]) ctx.colliders.addPolygon([W(a0, e.front - 1.2), W(a1, e.front - 1.2), W(a1, e.front - 0.9), W(a0, e.front - 0.9)], 0, e.stylo);
  }

  // cast-iron lamp posts with milk-glass globes: pair at the foot of the stair, a row along the Fenway drive (BPDA 2023 ortho)
  if (env.sign && env.sign.globe) {
    const foot = e.front - 1.2 - nst_ * 0.38;
    const posts = [[e.axis - 8.2, foot - 0.6], [e.axis + 8.2, foot - 0.6], ...[-42, -26, -10, 8, 24, 40].map((a) => [a, -135])];
    for (const [a, d] of posts) lampPost(B, ...W(a, d), env.sign.globe);
  }
  // the 18 columns
  for (const c of cols) {
    const [x, z] = W(c, e.colD);
    ionic(B, GS, x, z, e.stylo, e.colTop - e.stylo, 0.86, fN, { fl: 24, seg: 24 });
    ctx.colliders.addCircle(x, z, 0.9, 0, e.colTop);
  }
  // entablature over the colonnade + end blocks, then the attic and its cornice
  {
    const F = face('N', e.a0, e.a1, e.front);
    const E = F.E, u0 = 0, u1 = F.L;
    // architrave + frieze spanning the colonnade (beam from the wall out over the columns)
    blk(B, GS, ea0, ea1, e.front - 0.15, e.wall, e.colTop, e.colTop + 0.75, {});
    blk(B, G, ea0, ea1, e.front - 0.05, e.wall, e.colTop + 0.75, e.entTop - 0.55, {});
    B.boxE(GS, E, u0, u1, e.entTop - 0.55, e.entTop - 0.3, -0.1, 0.35, { back: false });
    B.boxE(GS, E, u0 - 0.3, u1 + 0.3, e.entTop - 0.3, e.entTop + 0.15, -0.1, 0.95, { back: false });
    B.boxE(G, E, u0, u1, e.entTop + 0.15, e.top - 0.35, -0.3, 0.0, { back: false });
    B.boxE(GS, E, u0 - 0.1, u1 + 0.1, e.top - 0.35, e.top, -0.3, 0.3, { back: false });
    // carved relief panels on the end-block friezes
    for (const a of [e.a0 + e.endW / 2, e.a1 - e.endW / 2]) B.boxE(GS, E, F.u(a) - 2.2, F.u(a) + 2.2, e.colTop + 0.95, e.entTop - 0.75, 0, 0.1, { back: false });
    // ceiling of the colonnade
    flatL(B, GS, [[ea0, e.front], [ea1, e.front], [ea1, e.wall], [ea0, e.wall]], e.colTop - 0.01, null, true);
  }
  // banners between the central columns
  if (env.sign) {
    const E2 = face('N', ea0, ea1, e.colD - 0.1).E;
    [[e.axis + e.sp, 3], [e.axis + 2 * e.sp, 4]].forEach(([c, i]) => {
      const r = env.sign.banners[i], u = E2.L ? 0 : 0;
      void u;
      const F2 = face('N', ea0, ea1, e.colD - 0.1);
      const uu = F2.u(c), h = 7.0, w = h * r.aspect, y0 = 6.0;
      B.quad('mfaSign', [E2.ax + E2.tx * (uu - w / 2), y0, E2.az + E2.tz * (uu - w / 2)], [E2.ax + E2.tx * (uu + w / 2), y0, E2.az + E2.tz * (uu + w / 2)],
        [E2.ax + E2.tx * (uu + w / 2), y0 + h, E2.az + E2.tz * (uu + w / 2)], [E2.ax + E2.tx * (uu - w / 2), y0 + h, E2.az + E2.tz * (uu - w / 2)],
        [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1], [E2.nx, 0, E2.nz]);
    });
  }

  // Calderwood courtyard face of the Evans wing (d = -86, a -48.4..-9.4)
  {
    const F = face('S', -48.4, -9.4, e.back);
    run(B, F, -48.4, -9.4, baysAt(-28.9, 8, 4.4), { x0: 0, x1: 0 });
    plain(B, F, -48.4, -9.4, 15.4, e.top, { m: G });
  }
  // roof: flat, long hipped skylight monitors, the low copper dome of the Fenway rotunda
  flatL(B, 'mfaRoof', [[e.a0, e.front + 0.3], [e.a1, e.front + 0.3], [e.a1, e.back], [e.a0, e.back]], e.top - 0.02);
  for (const [a0, a1] of [[-38, -8], [4, 38]]) {   // BPDA 2023 ortho: two long glazed monitors d -100..-92
    blk(B, 'mfaRoof', a0, a1, -100.5, -91.5, e.top, e.top + 0.6, { bottom: false });
    gableRoof(B, 'mfaSeaGlass', G, a0, a1, -100.5, -91.5, e.top + 0.6, 1.6, 'a');
  }
  {
    const [x, z] = W(-2.25, -90.5);
    B.lathe(G, x, z, [[4.8, e.top], [4.8, e.top + 1.6], [5.1, e.top + 1.75], [4.6, e.top + 1.9]], 28);
    const prof = []; for (let i = 0; i <= 6; i++) { const t = (i / 6) * Math.PI / 2; prof.push([Math.max(0.05, 4.5 * Math.cos(t)), e.top + 1.9 + 1.9 * Math.sin(t)]); }
    B.lathe('copper', x, z, prof, 28);
  }
  return cols;
}
void V3; void GR; void GL; void dirL; void signQuad;
