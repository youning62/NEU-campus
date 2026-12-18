// Modern parts: Art of the Americas Wing (Foster + Partners, 2010: granite cubes with staggered glazed slots,
// the full-height glass pavilion on Forsyth Way, the glass-roofed Shapiro Family Courtyard), and the
// Linde Family Wing (I. M. Pei West Wing, 1981: smooth ashlar granite, glazed barrel-vault galleria,
// saw-tooth gallery skylights, the recessed west entrance). Heights from BPDA BOS-3E07U-O3HT3-8U178 / BOS-PH17J-IAH3T-N1LR7.
import { holedWall } from '../_kit/index.js';
import { W, V3, P3, blk, flatL, gableRoof, quadL, dirL } from './frame.js';
import { G, GS, BZ, GL, hole, baysAt } from './classic.js';
import { face, run, plain } from './face.js';

const AG = 'mfaSeaGlass';

/** granite cube face (Foster): large light warm granite panels with subtle joints, long continuous glazed
 *  bands (light reflective sea-green glass, few slim mullions) per storey (review r2) */
function fosterFace(B, F, c0, c1, h, pattern) {
  const ua = Math.min(F.u(c0), F.u(c1)), ub = Math.max(F.u(c0), F.u(c1));
  const E = F.E, L = ub - ua, rev = 0.3;
  const holes = [];
  for (const [f0, f1, y0, y1] of pattern) holes.push({ u0: ua + L * f0, u1: ua + L * f1, y0, y1, glass: GL, cell: -1 });
  B.boxE(GS, E, ua, ub, 0, 1.3, -0.3, 0.12, { back: false });
  holedWall(B, GS, E, 0, 1.3, h, holes, { reveal: rev, u0: ua, u1: ub });
  const f = { back: false, top: false, bottom: false, ends: false };
  for (const hl of holes) {
    // glass pane in front of the hole's glass, sampling one mullion-free pane of the sea-glass texture
    const d = -rev + 0.02, n = [E.nx, 0, E.nz];
    B.quad(AG, P3(E, hl.u0, hl.y0, d), P3(E, hl.u1, hl.y0, d), P3(E, hl.u1, hl.y1, d), P3(E, hl.u0, hl.y1, d), [0.12, 16.0], [0.62, 16.0], [0.62, 19.3], [0.12, 19.3], n);   // lighter upper part of the glass ramp
    const nm = Math.max(1, Math.round((hl.u1 - hl.u0) / 5.2));
    for (let i = 1; i < nm; i++) { const u = hl.u0 + (hl.u1 - hl.u0) * i / nm; B.boxE(GS, E, u - 0.06, u + 0.06, hl.y0, hl.y1, -rev, -rev + 0.12, f); }
  }
  // subtle horizontal reveals and vertical panel joints, interrupted by the glazed bands
  const cutAt = (u, y) => holes.some((hl) => u > hl.u0 - 0.05 && u < hl.u1 + 0.05 && y > hl.y0 - 0.05 && y < hl.y1 + 0.05);
  for (const y of [5.6, 10.6, 15.6]) {
    let a0 = ua;
    const segs = [];
    for (const hl of holes.filter((hl) => y > hl.y0 - 0.05 && y < hl.y1 + 0.05).sort((p, q) => p.u0 - q.u0)) { segs.push([a0, hl.u0]); a0 = hl.u1; }
    segs.push([a0, ub]);
    for (const [s0, s1] of segs) if (s1 - s0 > 0.1) B.boxE(BZ, E, s0, s1, y - 0.025, y + 0.025, -0.015, 0.004, f);
  }
  for (let u = ua + 4.4; u < ub - 1; u += 4.4) {
    let y = 1.3;
    const ys = [];
    for (const hl of holes.filter((hl) => u > hl.u0 - 0.05 && u < hl.u1 + 0.05).sort((p, q) => p.y0 - q.y0)) { ys.push([y, hl.y0]); y = hl.y1; }
    ys.push([y, h]);
    for (const [y0, y1] of ys) if (y1 - y0 > 0.1 && !cutAt(u, (y0 + y1) / 2)) B.boxE(BZ, E, u - 0.018, u + 0.018, y0, y1, -0.015, 0.004, f);
  }
  B.boxE(GS, E, ua - 0.05, ub + 0.05, h, h + 0.35, -0.3, 0.05, { back: false });
}
// long continuous glazed bands, one per storey band (2010 Commons view from the Fenway; Mapillary 2224351608482175)
const STRIPS = {
  a: [[0.04, 0.96, 16.9, 19.5], [0.04, 0.7, 11.9, 14.5], [0.3, 0.96, 6.9, 9.5], [0.55, 0.96, 2.0, 4.6]],
  b: [[0.04, 0.96, 16.9, 19.5], [0.3, 0.96, 11.9, 14.5], [0.04, 0.7, 6.9, 9.5], [0.04, 0.45, 2.0, 4.6]],
};

export function buildAmericas(B, ctx) {
  const H = 22.4;
  // south cube a 74.4..95.5, d -44.7..-22.8
  blk(B, GS, 74.4, 95.5, -44.7, -22.8, H - 0.1, H, { bottom: false });
  fosterFace(B, face('S', 74.4, 95.5, -22.8), 74.4, 95.5, H, STRIPS.a);
  fosterFace(B, face('E', -44.7, -22.8, 95.5), -44.7, -22.8, H, STRIPS.b);
  plain(B, face('W', -44.7, -22.8, 74.4), -44.7, -22.8, 15.4, H, { m: GS });
  // north cube a 74.4..95.5, d -112.8..-90.1
  blk(B, GS, 74.4, 95.5, -112.8, -90.1, H - 0.1, H, { bottom: false });
  fosterFace(B, face('N', 74.4, 95.5, -112.8), 74.4, 95.5, H, STRIPS.a);
  fosterFace(B, face('E', -112.8, -90.1, 95.5), -112.8, -90.1, H, STRIPS.b);
  plain(B, face('W', -112.8, -100.4, 74.4), -112.8, -100.4, 0, H, { m: GS });
  plain(B, face('W', -100.4, -90.1, 74.4), -100.4, -90.1, 13.5, H, { m: GS });
  blk(B, 'mfaRoof', 80, 86, -106, -100, H, H + 2.2, { bottom: false }); // rooftop plant
  // central gallery block a 50..87, d -90..-44.7 (granite, skylit roof band)
  blk(B, GS, 50, 87, -90.1, -44.7, H - 0.1, H, { bottom: false });
  // skylight field over the central galleries (BPDA 2023 ortho: glazed a 45..92, d -78..-58), mullion ribs
  blk(B, AG, 50.2, 86.8, -78, -58, H, H + 0.6, { bottom: false });
  for (let a = 52; a < 86; a += 3) blk(B, GS, a - 0.08, a + 0.08, -78, -58, H + 0.6, H + 0.72, { bottom: false });
  plain(B, face('E', -90.1, -84.7, 87), -90.1, -84.7, 0, H, { m: GS });
  plain(B, face('E', -50.2, -44.7, 87), -50.2, -44.7, 0, H, { m: GS });
  plain(B, face('S', 50.3, 74.4, -44.7), 50.3, 74.4, 15.4, H, { m: GS });
  plain(B, face('N', 45.5, 74.4, -90.1), 45.5, 74.4, 13.5, H, { m: GS });
  // recessed glass joints in the notches (a 87..95.5)
  for (const [d0, d1] of [[-50.2, -44.7], [-90.1, -84.7]]) {
    const F = face(d1 > -60 ? 'N' : 'S', 87, 95.5, d1 > -60 ? -50.2 + 5.5 : -84.7 - 5.4);
    void F; void d0;
  }
  plain(B, face('N', 87, 95.5, -44.7), 87, 95.5, 0, H, { m: AG });
  plain(B, face('S', 87, 95.5, -90.1), 87, 95.5, 0, H, { m: AG });
  // east glass pavilion on Forsyth Way (a 87..95.5, d -84.7..-50.2), 0..21 m
  {
    const Hg = 21.2;
    blk(B, GS, 87, 95.7, -84.9, -50.0, 0, 0.6, {});
    const F = face('E', -84.7, -50.2, 95.5);
    holedWall(B, AG, F.E, 0, 0.6, Hg, [], { u0: 0, u1: F.L });
    for (let u = 1.5; u < F.L - 0.2; u += 1.5) B.boxE(GS, F.E, u - 0.035, u + 0.035, 0.6, Hg - 1.5, 0, 0.16, { back: false, bottom: false });
    B.boxE(GS, F.E, -0.1, F.L + 0.1, Hg - 1.5, Hg + 0.3, -0.05, 0.12, { back: false });  // light top band
    for (const [k, d] of [['N', -84.7], ['S', -50.2]]) {
      const Fs = face(k, 87, 95.5, d);
      holedWall(B, AG, Fs.E, 0, 0.6, Hg, [], { u0: 0, u1: Fs.L });
      B.boxE(GS, Fs.E, -0.1, Fs.L + 0.1, Hg - 1.5, Hg + 0.3, -0.05, 0.12, { back: false });
    }
    flatL(B, AG, [[87, -84.7], [95.5, -84.7], [95.5, -50.2], [87, -50.2]], Hg + 0.31);
  }
  // low granite plinth wall along the Forsyth Way sidewalk (in front of the pavilion)
  blk(B, GS, 97.2, 97.75, -88, -47, 0, 1.15, {});
  // south link a 50.3..74.4, d -44.7..-22.8 (15.4 m, rooftop air handlers) and its lawn face
  blk(B, GS, 50.3, 74.4, -44.7, -22.8, 15.3, 15.4, { bottom: false });
  fosterFace(B, face('S', 50.3, 74.4, -22.8), 50.3, 74.4, 15.4, [[0.08, 0.3, 2.0, 4.6], [0.4, 0.62, 2.0, 4.6], [0.72, 0.94, 2.0, 4.6], [0.08, 0.94, 7.0, 13.6]]);
  for (let i = 0; i < 4; i++) blk(B, 'mfaRoof', 53 + i * 5.2, 57 + i * 5.2, -40, -33, 15.4, 17.6, { bottom: false });
  // north link a 45.5..74.4, d -100.4..-90.1 (13.5 m)
  blk(B, GS, 45.5, 74.4, -100.4, -90.1, 13.4, 13.5, { bottom: false });
  fosterFace(B, face('N', 45.5, 74.4, -100.4), 45.5, 74.4, 13.5, [[0.06, 0.94, 7.2, 11.8], [0.1, 0.3, 1.8, 4.6], [0.7, 0.9, 1.8, 4.6]]);
  // Shapiro Family Courtyard: glass roof (a 9.4..50, d -86..-45.2) at 21 m on steel trusses, glazed clerestories
  {
    const y = 21.0;
    flatL(B, AG, [[9.4, -86], [50, -86], [50, -45.2], [9.4, -45.2]], y);
    for (let a = 12; a < 50; a += 4.6) blk(B, GS, a - 0.12, a + 0.12, -86, -45.2, y - 0.9, y + 0.05, { bottom: false });
    blk(B, GS, 9.4, 50, -66, -65.4, y - 0.9, y + 0.05, { bottom: false });
    plain(B, face('S', 9.4, 50, -45.2), 9.4, 50, 15.4, y, { m: AG });
    plain(B, face('N', 9.4, 45.5, -86), 9.4, 45.5, 20.1, y, { m: AG });
    plain(B, face('E', -86, -45.2, 9.4), -86, -45.2, 20.0, y, { m: AG });
    plain(B, face('W', -86, -45.2, 50), -86, -45.2, 21.0, H, { m: GS });
  }
}

export function buildPei(B, ctx) {
  const Hw = 14.6, He = 15.5;
  // west gallery block a -90.9..-77.5, d -99.7..-29.4
  blk(B, 'mfaRoof', -90.9, -77.5, -99.7, -29.4, Hw - 0.1, Hw, { bottom: false });
  const Fw = face('W', -99.7, -29.4, -90.9);
  B.boxE(GS, Fw.E, 0, Fw.L, 0, 0.9, -0.3, 0.1, { back: false });
  holedWall(B, G, Fw.E, 0, 0.9, Hw, [], { u0: 0, u1: Fw.L });
  for (const y of [4.6, 9.8]) B.boxE(BZ, Fw.E, 0, Fw.L, y - 0.05, y + 0.05, -0.05, 0.0, { back: false, top: false, bottom: false });
  B.boxE(GS, Fw.E, -0.1, Fw.L + 0.1, Hw - 0.5, Hw, -0.3, 0.12, { back: false });
  // saw-tooth gallery skylights (north-facing glass)
  for (let d = -96; d < -33; d += 7.6) {
    const P = (a, dd, y) => [a, dd, y];
    const a0 = -89.9, a1 = -78.5;
    quadL(B, AG, [P(a0, d, Hw), P(a1, d, Hw), P(a1, d, Hw + 2.4), P(a0, d, Hw + 2.4)], dirL(0, -1));
    quadL(B, 'mfaRoof', [P(a0, d, Hw + 2.4), P(a1, d, Hw + 2.4), P(a1, d + 4.6, Hw), P(a0, d + 4.6, Hw)], dirL(0, 0.9, 1));
    for (const a of [a0, a1]) B.tri('mfaRoof', V3(a, d, Hw), V3(a, d, Hw + 2.4), V3(a, d + 4.6, Hw), [0, 0], [0, 2.4], [4.6, 0], dirL(a === a0 ? -1 : 1, 0));
  }
  // west entrance (south face d -29.4): deep recess with glazing under a granite lintel band
  {
    const F = face('S', -90.9, -77.5, -29.4);
    holedWall(B, G, F.E, 0, 0, Hw, [{ u0: 1.5, u1: F.L - 0.5, y0: 0, y1: 4.4, glass: AG, cell: -1 }], { reveal: 4.5, u0: 0, u1: F.L });
    const Eb = { ...F.E, ax: F.E.ax - F.E.nx * 4.45, az: F.E.az - F.E.nz * 4.45 };
    B.boxE(GS, F.E, -0.1, F.L + 0.1, Hw - 0.5, Hw, -0.3, 0.12, { back: false });
    for (let u = 3; u < F.L - 1; u += 2.2) B.boxE(BZ, Eb, u - 0.04, u + 0.04, 0.15, 4.4, 0, 0.06, { back: false });
  }
  // galleria: glazed barrel vault a -77.5..-70 along d -97..-22.7
  {
    const a0 = -77.5, a1 = -70, ac = (a0 + a1) / 2, r = (a1 - a0) / 2, y0 = Hw, d0 = -97, d1 = -22.7;
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const t0 = Math.PI * i / segs, t1 = Math.PI * (i + 1) / segs;
      const p = (t, d) => [ac + Math.cos(t) * r, d, y0 + Math.sin(t) * r * 0.75];
      quadL(B, AG, [p(t0, d1), p(t1, d1), p(t1, d0), p(t0, d0)], dirL(Math.cos((t0 + t1) / 2), 0, Math.sin((t0 + t1) / 2)), [[0, 0], [r * 0.4, 0], [r * 0.4, (d1 - d0) / 6], [0, (d1 - d0) / 6]]);
    }
    for (let d = d0 + 3; d < d1; d += 3) {
      for (let i = 0; i < segs; i++) {
        const t0 = Math.PI * i / segs, t1 = Math.PI * (i + 1) / segs;
        const q = (t) => V3(ac + Math.cos(t) * (r + 0.05), d, y0 + Math.sin(t) * (r + 0.05) * 0.75);
        const A = q(t0), Bq = q(t1), c = [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2, (A[2] + Bq[2]) / 2];
        const l = Math.hypot(Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]);
        const dv = [(Bq[0] - A[0]) / l, (Bq[1] - A[1]) / l, (Bq[2] - A[2]) / l], along = dirL(0, 1);
        const up = [dv[1] * along[2] - dv[2] * along[1], dv[2] * along[0] - dv[0] * along[2], dv[0] * along[1] - dv[1] * along[0]];
        B.boxAxes(BZ, c, dv, up, along, l / 2, 0.05, 0.06);
      }
    }
    // gable ends: glass half-discs
    for (const d of [d0, d1]) {
      for (let i = 0; i < segs; i++) {
        const t0 = Math.PI * i / segs, t1 = Math.PI * (i + 1) / segs;
        B.tri(AG, V3(ac, d, y0), V3(ac + Math.cos(t0) * r, d, y0 + Math.sin(t0) * r * 0.75), V3(ac + Math.cos(t1) * r, d, y0 + Math.sin(t1) * r * 0.75), [0, 0], [1, 0], [1, 1], dirL(0, d === d1 ? 1 : -1));
      }
    }
    // galleria south front at d -22.7 (glass wall to the eaves)
    const Fs = face('S', a0, a1, d1);
    holedWall(B, AG, Fs.E, 0, 3.2, y0, [], { u0: 0, u1: Fs.L });
    blk(B, GS, a0, a1, d1 - 0.2, d1 + 0.2, y0 - 0.4, y0, {});
    flatL(B, 'mfaRoof', [[a0, d0], [a1, d0], [a1, d1], [a0, d1]], y0 - 0.02);
  }
  // east gallery block a -70..-48.5, d -99.7..-29.4 (courtyard face on Calderwood at a -48.5)
  blk(B, 'mfaRoof', -70, -48.5, -99.7, -29.4, He - 0.1, He, { bottom: false });
  for (let i = 0; i < 4; i++) {
    blk(B, 'mfaRoof', -66, -52, -94 + i * 14, -88 + i * 14, He, He + 0.5, { bottom: false });
    gableRoof(B, AG, null, -66, -52, -94 + i * 14, -88 + i * 14, He + 0.5, 1.2, 'a');
  }
  {
    const F = face('E', -87.5, -45.2, -48.5);
    const holes = baysAt(F.L / 2, 6, 6.2).map((u) => hole(u, 2.4, 1.0, 3.8));
    holedWall(B, G, F.E, 0, 0, He, holes, { reveal: 0.3, u0: 0, u1: F.L });
    B.boxE(GS, F.E, -0.1, F.L + 0.1, He - 0.5, He, -0.3, 0.12, { back: false });
    plain(B, face('N', -70, -48.5, -99.7), -70, -48.5, 0, He);
    plain(B, face('N', -90.9, -70, -99.7), -90.9, -70, 0, Hw);
    plain(B, face('W', -99.7, -87.5, -48.5), -99.7, -87.5, 14.5, He);
    plain(B, face('W', -45.2, -29.4, -48.5), -45.2, -29.4, Y_LOWELL, He);
  }
  // low block a -75.75..-46.2, d -29.4..0 (3.2 m) and the east block's south face above it
  {
    blk(B, GS, -75.75, -46.2, -29.4, 0, 3.1, 3.2, { bottom: false });
    const Fw2 = face('W', -29.4, 0, -75.75);
    holedWall(B, G, Fw2.E, 0, 0, 3.2, baysAt(Fw2.L / 2, 5, 5.4).map((u) => hole(u, 2.8, 0.6, 2.8)), { reveal: 0.25, u0: 0, u1: Fw2.L });
    B.boxE(GS, Fw2.E, -0.1, Fw2.L + 0.1, 2.9, 3.3, -0.3, 0.1, { back: false });
    plain(B, face('S', -70, -48.5, -29.4), -70, -48.5, 3.2, He);
    plain(B, face('S', -77.5, -70, -29.4), -77.5, -70, 3.2, Hw);
    plain(B, face('S', -90.9, -77.5, -29.4), -90.9, -77.5, Hw - 0.01, Hw);
  }
}
const Y_LOWELL = 15.4;
void W; void run; void GL;
