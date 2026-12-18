// Cyrus E. Dallin, "Appeal to the Great Spirit" (1909, bronze), Huntington forecourt.
// Pose from Commons "2018 Museum of Fine Arts Boston Huntington Avenue entrance.jpg" + Mapillary views:
// the pony stands four-square with its head and neck drooping low and forward; the bare-chested rider sits
// upright, leaning slightly back, face raised to the sky, both arms spread wide and a little forward, palms up;
// two long braids over the chest. Over life size (~3.3 m to the head). Granite pedestal: base course, tall
// plain die (1.8 x 3.4 m), moulded cap, bronze plinth; bronze plaque on the Huntington end.
import { W, V3, dirL, NN, TE } from './frame.js';

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** smooth ellipsoid with centre c and orthonormal axes X,Y,Z (radii rx, ry, rz) */
export function ellip(B, m, c, X, Y, Z, rx, ry, rz, su = 10, sv = 6) {
  const P = (th, ph) => {
    const cx = Math.cos(ph) * Math.cos(th), cy = Math.sin(ph), cz = Math.cos(ph) * Math.sin(th);
    const p = [c[0] + X[0] * cx * rx + Y[0] * cy * ry + Z[0] * cz * rz, c[1] + X[1] * cx * rx + Y[1] * cy * ry + Z[1] * cz * rz, c[2] + X[2] * cx * rx + Y[2] * cy * ry + Z[2] * cz * rz];
    const n = norm([X[0] * cx / rx + Y[0] * cy / ry + Z[0] * cz / rz, X[1] * cx / rx + Y[1] * cy / ry + Z[1] * cz / rz, X[2] * cx / rx + Y[2] * cy / ry + Z[2] * cz / rz]);
    return [p, n];
  };
  for (let j = 0; j < sv; j++) {
    const p0 = -Math.PI / 2 + Math.PI * j / sv, p1 = -Math.PI / 2 + Math.PI * (j + 1) / sv;
    for (let i = 0; i < su; i++) {
      const t0 = Math.PI * 2 * i / su, t1 = Math.PI * 2 * (i + 1) / su;
      const [a, na] = P(t0, p0), [b, nb] = P(t1, p0), [cc, nc] = P(t1, p1), [d, nd] = P(t0, p1);
      if (j > 0) B.triN(m, a, cc, b, na, nc, nb, [0, 0], [1, 1], [1, 0]);
      if (j < sv - 1) B.triN(m, a, d, cc, na, nd, nc, [0, 0], [0, 1], [1, 1]);
    }
  }
}

/** limb segment from p to q (world), radius r0 at p, r1 at q (approx: ellipsoid along the segment) */
function limb(B, m, p, q, r0, r1 = r0, su = 8) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d);
  const X = norm(d);
  const up = Math.abs(X[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const Z = norm(cross(X, up)), Y = cross(Z, X);
  const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  ellip(B, m, c, X, Y, Z, l / 2 + Math.min(r0, r1) * 0.6, (r0 + r1) / 2, (r0 + r1) / 2, su, 5);
}

export function buildStatue(B, ctx, a, d, env) {
  const G = 'mfaGranite', GS = 'mfaGraniteSmooth', m = 'bronze';
  const F = dirL(0, 1), S = dirL(1, 0), U = [0, 1, 0];
  const [x, z] = W(a, d);
  const rot = Math.atan2(NN[0], NN[1]);
  // pedestal (review r2: taller and more massive, ~3.05 m): plinth, moulded base, rough-dressed die, moulded cap
  B.box(GS, x, z, 2.6, 4.3, 0.0, 0.35, rot, { bottom: false });
  B.box(GS, x, z, 2.38, 4.08, 0.35, 0.6, rot, { bottom: false });
  B.box(G, x, z, 2.1, 3.8, 0.6, 2.55, rot, { bottom: false });
  B.box(GS, x, z, 2.3, 4.0, 2.55, 2.75, rot, { bottom: false });
  B.box(GS, x, z, 2.46, 4.16, 2.75, 3.05, rot, { bottom: false });
  if (env.sign) {
    const r = env.sign.plaque, w = 0.95, h = w / r.aspect, yb = 1.6;
    const c0 = W(a - w / 2, d + 3.8 / 2 + 0.012), c1 = W(a + w / 2, d + 3.8 / 2 + 0.012);
    B.quad('mfaSign', [c0[0], yb, c0[1]], [c1[0], yb, c1[1]], [c1[0], yb + h, c1[1]], [c0[0], yb + h, c0[1]], [r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1], [NN[0], 0, NN[1]]);
  }
  ctx.colliders.addBox(x, z, 2.6, 4.3, rot, 0, 3.05);
  const y0 = 3.05;
  // verdigris patina: the figure is drawn in the mfaSign atlas (no extra draw call); each vertex samples the
  // patina ramp by how much it faces up/out, so undersides and recesses read darker
  const pat = env.sign && env.sign.patina;
  const PB = pat ? {
    triN: (mm, p0, p1, p2, n0, n1, n2) => {
      const uv = (n, p) => { const k = Math.min(1, Math.max(0, 0.55 + 0.4 * n[1] + 0.06 * Math.sin(p[0] * 7.1 + p[2] * 5.3 + p[1] * 3.7))); return [pat.u0 + (pat.u1 - pat.u0) * k, pat.v]; };
      B.triN('mfaSign', p0, p1, p2, n0, n1, n2, uv(n0, p0), uv(n1, p1), uv(n2, p2));
    },
  } : B;
  // local statue point: f forward (+d), s right (+a), y up from the plinth
  // review r1: the masses read too thin at 40 m -> whole group 1.15x, every limb/body radius a further 1.3x
  const K = 1.15, RK = K * 1.3;
  const Pt = (f, s, y) => [x + (F[0] * f + S[0] * s) * K, y0 + y * K, z + (F[2] * f + S[2] * s) * K];
  const lb = (p, q, r0, r1 = r0, su = 8) => limb(PB, m, p, q, r0 * RK, r1 * RK, su);
  const dirFY = (f, y) => norm([F[0] * f, y, F[2] * f]);
  const E = (f, s, y, ax, rx, ry, rz, su, sv) => {
    const X = ax, Z = S, Y = norm(cross(Z, X));
    ellip(PB, m, Pt(f, s, y), X, Y, Z, rx * RK, ry * RK, rz * RK, su, sv);
  };
  // --- the pony
  E(0.0, 0, 1.33, F, 0.82, 0.33, 0.31, 12, 7);           // barrel
  E(0.62, 0, 1.36, dirFY(1, 0.25), 0.36, 0.37, 0.29, 10, 6); // chest
  E(-0.66, 0, 1.4, dirFY(1, -0.1), 0.38, 0.37, 0.32, 10, 6); // rump
  // neck drooping forward-down from the withers, head hanging low
  lb(Pt(0.62, 0, 1.58), Pt(1.24, 0, 0.9), 0.2, 0.13, 10);
  E(1.36, 0, 0.66, dirFY(0.4, -0.92), 0.26, 0.1, 0.09, 10, 6); // head
  for (const s of [-0.06, 0.06]) lb(Pt(1.22, s, 0.9), Pt(1.17, s * 1.6, 1.04), 0.03, 0.02, 5); // ears
  // mane line
  lb(Pt(0.55, 0, 1.68), Pt(1.12, 0, 1.06), 0.05, 0.04, 6);
  // legs: forearm/gaskin + cannon, slightly braced
  for (const s of [-0.15, 0.15]) {
    lb(Pt(0.6, s, 1.12), Pt(0.66, s, 0.55), 0.11, 0.075);
    lb(Pt(0.66, s, 0.55), Pt(0.7, s, 0.06), 0.06, 0.055);
    E(0.71, s, 0.04, F, 0.09, 0.05, 0.07, 6, 4);
    lb(Pt(-0.7, s, 1.2), Pt(-0.8, s, 0.6), 0.13, 0.08);
    lb(Pt(-0.8, s, 0.6), Pt(-0.74, s, 0.06), 0.06, 0.055);
    E(-0.73, s, 0.04, F, 0.09, 0.05, 0.07, 6, 4);
  }
  // tail hanging down
  lb(Pt(-1.02, 0, 1.5), Pt(-1.12, 0, 0.62), 0.07, 0.11, 7);
  // --- the rider (sitting at f -0.05)
  const hip = Pt(-0.08, 0, 1.75);
  E(-0.08, 0, 1.75, F, 0.2, 0.14, 0.2, 8, 5);                              // pelvis
  for (const s of [-1, 1]) {
    lb(Pt(-0.02, s * 0.17, 1.74), Pt(0.32, s * 0.36, 1.38), 0.1, 0.08); // thigh along the flank
    lb(Pt(0.32, s * 0.36, 1.38), Pt(0.22, s * 0.34, 0.88), 0.07, 0.05); // shin hanging
    E(0.27, s * 0.34, 0.84, F, 0.12, 0.04, 0.05, 6, 4);                        // foot
  }
  const tor = dirFY(-0.18, 1);
  ellip(PB, m, Pt(-0.13, 0, 2.17), tor, norm(cross(S, tor)), S, 0.38 * K, 0.15 * RK, 0.22 * RK, 10, 6); // torso, leaning back
  lb(Pt(-0.18, 0, 2.47), Pt(-0.2, 0, 2.6), 0.06, 0.06, 6);                          // neck
  const hd = dirFY(0.5, 0.86);                                                             // face raised to the sky
  ellip(PB, m, Pt(-0.22, 0, 2.72), hd, norm(cross(S, hd)), S, 0.14 * RK, 0.11 * RK, 0.105 * RK, 10, 6);
  // feather in the hair + braids over the chest
  lb(Pt(-0.3, 0, 2.78), Pt(-0.42, 0, 2.98), 0.02, 0.012, 5);
  for (const s of [-1, 1]) lb(Pt(-0.12, s * 0.09, 2.62), Pt(-0.02, s * 0.12, 2.1), 0.03, 0.025, 5);
  // arms spread wide, a little forward and up, palms up
  for (const s of [-1, 1]) {
    const sh = Pt(-0.14, s * 0.22, 2.4);
    const el = Pt(0.0, s * 0.58, 2.56), wr = Pt(0.1, s * 0.9, 2.78), hand = Pt(0.14, s * 1.02, 2.88);
    lb(sh, el, 0.075, 0.06);
    lb(el, wr, 0.055, 0.045);
    lb(wr, hand, 0.05, 0.035, 6);
  }
  void hip; void V3; void TE; void U;
  return { x, z };
}
