// Classical architecture parts: columns (Ionic / Corinthian / Tuscan), entablatures, pediments,
// balustrades, domes, and a simple equestrian statue.
import { P3 } from './kit.js';

/** horizontal cylinder along unit axis A (in xz plane or any), center c */
export function hcyl(B, m, c, A, r, len, seg = 8) {
  // pick perpendicular basis
  const up = Math.abs(A[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const U = norm(cross(A, up)), V = cross(U, A);
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const o = (a, s) => [c[0] + (U[0] * Math.cos(a) + V[0] * Math.sin(a)) * r + A[0] * s * len / 2, c[1] + (U[1] * Math.cos(a) + V[1] * Math.sin(a)) * r + A[1] * s * len / 2, c[2] + (U[2] * Math.cos(a) + V[2] * Math.sin(a)) * r + A[2] * s * len / 2];
    const nm = (a) => [U[0] * Math.cos(a) + V[0] * Math.sin(a), U[1] * Math.cos(a) + V[1] * Math.sin(a), U[2] * Math.cos(a) + V[2] * Math.sin(a)];
    const p0 = o(a0, -1), p1 = o(a1, -1), p2 = o(a1, 1), p3 = o(a0, 1);
    B.quad(m, p0, p1, p2, p3, [0, 0], [1, 0], [1, 1], [0, 1], nm((a0 + a1) / 2));
    B.tri(m, c.map((v, k) => v + A[k] * len / 2), p3, p2, [0, 0], [1, 0], [1, 1], A);
    B.tri(m, c.map((v, k) => v - A[k] * len / 2), p0, p1, [0, 0], [1, 0], [1, 1], [-A[0], -A[1], -A[2]]);
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const L = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / L, a[1] / L, a[2] / L]; };

/**
 * Column standing at (x,z) from y0, total height H, shaft radius r.
 * order: 'ionic' | 'corinthian' | 'tuscan'. face: [nx,nz] direction the column front faces (for Ionic volutes).
 */
export function column(B, m, x, z, y0, H, r, { order = 'ionic', face = [0, 1], seg = 14, plinth = true } = {}) {
  const baseH = r * 1.0, capH = order === 'corinthian' ? r * 2.4 : order === 'ionic' ? r * 1.1 : r * 0.9;
  const sy0 = y0 + baseH, sy1 = y0 + H - capH;
  const rot = Math.atan2(face[0], face[1]);
  if (plinth) B.box(m, x, z, r * 2.7, r * 2.7, y0, y0 + r * 0.35, rot);
  B.lathe(m, x, z, [[r * 1.3, y0 + r * 0.35], [r * 1.32, y0 + r * 0.55], [r * 1.12, y0 + r * 0.7], [r * 1.18, y0 + r * 0.85], [r * 1.0, sy0]], seg);
  // shaft with entasis
  B.lathe(m, x, z, [[r, sy0], [r * 0.98, sy0 + (sy1 - sy0) * 0.35], [r * 0.86, sy1 - r * 0.15], [r * 0.95, sy1]], seg);
  if (order === 'corinthian') {
    B.lathe(m, x, z, [[r * 0.95, sy1], [r * 0.98, sy1 + capH * 0.3], [r * 1.25, sy1 + capH * 0.7], [r * 1.45, sy1 + capH * 0.85]], seg);
    B.box(m, x, z, r * 3.0, r * 3.0, sy1 + capH * 0.85, y0 + H, rot);
  } else if (order === 'ionic') {
    B.lathe(m, x, z, [[r * 0.95, sy1], [r * 1.25, sy1 + capH * 0.35], [r * 1.25, sy1 + capH * 0.55]], seg);
    // volutes: two bolsters along the face axis at each side
    const tx = face[1], tz = -face[0];
    const yv = sy1 + capH * 0.42;
    for (const s of [-1, 1]) hcyl(B, m, [x + tx * s * r * 1.15, yv, z + tz * s * r * 1.15], [face[0], 0, face[1]], r * 0.42, r * 2.3, 8);
    B.box(m, x, z, r * 2.9, r * 2.6, sy1 + capH * 0.62, y0 + H, rot);
  } else {
    B.lathe(m, x, z, [[r * 0.95, sy1], [r * 1.2, sy1 + capH * 0.5], [r * 1.2, sy1 + capH * 0.6]], seg);
    B.box(m, x, z, r * 2.6, r * 2.6, sy1 + capH * 0.6, y0 + H, rot);
  }
}

/** row of columns along edge frame E at offset d, positions us[] */
export function colonnade(B, m, E, us, d, y0, H, r, opts = {}) {
  for (const u of us) {
    const [x, , z] = P3(E, u, 0, d);
    column(B, opts.mat || m, x, z, y0, H, r, { face: [E.nx, E.nz], ...opts });
  }
}

/** entablature on edge frame: architrave / frieze / cornice from y, spanning u0..u1, from wall d0 to front d1 */
export function entablature(B, m, E, u0, u1, y, d0, d1, { h = 2.0, frieze = null } = {}) {
  const a = h * 0.32, f = h * 0.33, c = h - a - f;
  B.boxE(m, E, u0, u1, y, y + a * 0.5, d0, d1 - 0.05);
  B.boxE(m, E, u0 - 0.03, u1 + 0.03, y + a * 0.5, y + a, d0, d1);
  B.boxE(frieze || m, E, u0, u1, y + a, y + a + f, d0, d1 - 0.02);
  B.boxE(m, E, u0 - 0.15, u1 + 0.15, y + a + f, y + a + f + c * 0.4, d0, d1 + 0.2);
  B.boxE(m, E, u0 - 0.35, u1 + 0.35, y + a + f + c * 0.4, y + h, d0, d1 + 0.5);
}

/** triangular pediment over u0..u1 on edge frame E, base at y, between depths d0..d1; returns apex y */
export function pediment(B, m, E, u0, u1, y, d0, d1, { pitch = 0.42, roofMat = null, tympanum = null } = {}) {
  const half = (u1 - u0) / 2, uc = (u0 + u1) / 2, H = half * Math.tan(pitch);
  const ap = y + H;
  const n = [E.nx, 0, E.nz];
  // tympanum (recessed slightly)
  B.tri(tympanum || m, P3(E, u0 + 0.6, y + 0.25, d1 - 0.25), P3(E, u1 - 0.6, y + 0.25, d1 - 0.25), P3(E, uc, ap - 0.35, d1 - 0.25), [0, 0], [1, 0], [0.5, 1], n);
  B.tri(m, P3(E, u0, y, d0), P3(E, u1, y, d0), P3(E, uc, ap, d0), [0, 0], [1, 0], [0.5, 1], [-n[0], 0, -n[2]]);
  // horizontal cornice
  B.boxE(m, E, u0 - 0.3, u1 + 0.3, y - 0.05, y + 0.3, d0, d1 + 0.35);
  // raking cornices (sloped boxes)
  const L = Math.hypot(half, H) + 0.4;
  for (const s of [-1, 1]) {
    const dir = norm([E.tx * -s * half, H, E.tz * -s * half]); // from corner up to apex
    const c0 = P3(E, uc + s * half / 2, y + H / 2, (d0 + d1 + 0.35) / 2);
    const nrm = norm(cross(dir, [E.nx, 0, E.nz]));
    const up = nrm[1] > 0 ? nrm : [-nrm[0], -nrm[1], -nrm[2]];
    B.boxAxes(m, [c0[0] + up[0] * 0.25, c0[1] + up[1] * 0.25, c0[2] + up[2] * 0.25], dir, up, [E.nx, 0, E.nz], L / 2, 0.3, (d1 + 0.35 - d0) / 2);
    // roof slope behind
    if (roofMat) {
      B.quad(roofMat, P3(E, uc + s * (half + 0.3), y + 0.3, d0), P3(E, uc + s * (half + 0.3), y + 0.3, d1), P3(E, uc, ap + 0.5, d1), P3(E, uc, ap + 0.5, d0), [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]);
    }
  }
  // fill the gap between tympanum and raking cornice
  B.tri(m, P3(E, u0, y + 0.3, d1 - 0.25), P3(E, u0 + 0.6, y + 0.25, d1 - 0.25), P3(E, uc, ap - 0.35, d1 - 0.25), [0, 0], [1, 0], [0.5, 1], n);
  B.tri(m, P3(E, u1 - 0.6, y + 0.25, d1 - 0.25), P3(E, u1, y + 0.3, d1 - 0.25), P3(E, uc, ap - 0.35, d1 - 0.25), [0, 0], [1, 0], [0.5, 1], n);
  B.quad(m, P3(E, u0, y + 0.3, d1 - 0.25), P3(E, uc, ap - 0.35, d1 - 0.25), P3(E, uc, ap + 0.3, d1 - 0.25), P3(E, u0 - 0.2, y + 0.3, d1 - 0.25), [0, 0], [1, 0], [1, 1], [0, 1], n);
  B.quad(m, P3(E, uc, ap - 0.35, d1 - 0.25), P3(E, u1, y + 0.3, d1 - 0.25), P3(E, u1 + 0.2, y + 0.3, d1 - 0.25), P3(E, uc, ap + 0.3, d1 - 0.25), [0, 0], [1, 0], [1, 1], [0, 1], n);
  return ap;
}

/** balustrade along edge E from u0..u1 at height y, depth center d */
export function balustrade(B, m, E, u0, u1, y, d, { h = 1.0, sp = 0.32, pier = 3.0 } = {}) {
  B.boxE(m, E, u0, u1, y, y + 0.18, d - 0.25, d + 0.25);
  B.boxE(m, E, u0, u1, y + h - 0.16, y + h, d - 0.27, d + 0.27);
  const L = u1 - u0;
  const np = Math.max(1, Math.round(L / pier));
  for (let i = 0; i <= np; i++) { const u = u0 + (L * i) / np; B.boxE(m, E, Math.max(u0, u - 0.22), Math.min(u1, u + 0.22), y + 0.18, y + h - 0.16, d - 0.24, d + 0.24, { top: false, bottom: false }); }
  const nb = Math.floor(L / sp);
  for (let i = 0; i < nb; i++) {
    const u = u0 + (i + 0.5) * L / nb;
    const [x, , z] = P3(E, u, 0, d);
    B.lathe(m, x, z, [[0.07, y + 0.18], [0.11, y + 0.3], [0.06, y + 0.55], [0.09, y + h - 0.25], [0.07, y + h - 0.16]], 5);
  }
}

/** dome on drum. returns top y */
export function dome(B, x, z, y0, r, { drumH = 5, drumMat = 'granite', domeMat = 'copper', trim = 'granite', lantern = true, rise = 0.55, seg = 32, windows = 0 } = {}) {
  B.lathe(drumMat, x, z, [[r, y0], [r, y0 + drumH]], seg);
  B.lathe(trim, x, z, [[r, y0 + drumH], [r + 0.5, y0 + drumH + 0.2], [r + 0.6, y0 + drumH + 0.7], [r - 0.2, y0 + drumH + 0.8]], seg);
  const prof = [];
  const yb = y0 + drumH + 0.8, H = r * rise;
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; prof.push([Math.max(0.01, (r - 0.2) * Math.cos(a)), yb + H * Math.sin(a)]); }
  B.lathe(domeMat, x, z, prof, seg);
  // ribs
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (let k = 0; k < 9; k++) {
      const a0 = (k / 10) * Math.PI / 2, a1 = ((k + 1) / 10) * Math.PI / 2;
      const p0 = [x + Math.cos(a) * (r - 0.15) * Math.cos(a0), yb + H * Math.sin(a0), z + Math.sin(a) * (r - 0.15) * Math.cos(a0)];
      const p1 = [x + Math.cos(a) * (r - 0.15) * Math.cos(a1), yb + H * Math.sin(a1), z + Math.sin(a) * (r - 0.15) * Math.cos(a1)];
      const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      const dir = norm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
      const side = [-Math.sin(a), 0, Math.cos(a)];
      const out = norm(cross(side, dir));
      B.boxAxes(trim, [c[0] + out[0] * 0.06, c[1] + out[1] * 0.06, c[2] + out[2] * 0.06], dir, out, side, Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) / 2, 0.1, 0.14);
    }
  }
  let top = yb + H;
  if (lantern) {
    const lr = r * 0.16;
    B.lathe(trim, x, z, [[lr, top - 0.3], [lr, top + 2.2], [lr + 0.3, top + 2.4], [0.05, top + 3.6]], 12);
    top += 3.6;
  }
  return top;
}

/** "Appeal to the Great Spirit" (Cyrus Dallin, 1909): mounted figure, arms raised, on a granite pedestal */
export function appealStatue(B, x, z, faceAng) {
  const f = [Math.sin(faceAng), Math.cos(faceAng)]; // facing direction (x,z)
  const s = [f[1], -f[0]];
  const W = (a, b, y) => [x + f[0] * a + s[0] * b, y, z + f[1] * a + s[1] * b];
  // pedestal
  B.box('granite', x, z, 5.4, 2.8, 0, 0.5, faceAng + Math.PI / 2);
  B.box('granite', x, z, 4.8, 2.2, 0.5, 3.1, faceAng + Math.PI / 2);
  B.box('granite', x, z, 5.1, 2.5, 3.1, 3.4, faceAng + Math.PI / 2);
  const y0 = 3.4, m = 'bronze';
  const F = [f[0], 0, f[1]], S = [s[0], 0, s[1]], U = [0, 1, 0];
  const tilt = (v, k) => norm([v[0] + U[0] * k, v[1] + k, v[2] + U[2] * k]);
  // horse body
  B.boxAxes(m, W(0, 0, y0 + 1.75), F, U, S, 1.15, 0.42, 0.36);
  B.boxAxes(m, W(0.75, 0, y0 + 1.75), F, U, S, 0.5, 0.48, 0.4);
  B.boxAxes(m, W(-0.8, 0, y0 + 1.72), F, U, S, 0.45, 0.46, 0.4);
  // neck & head (lowered, as in Dallin's pose the horse stands calm)
  const nd = tilt(F, 1.1);
  B.boxAxes(m, W(1.35, 0, y0 + 2.25), nd, norm(cross(S, nd)), S, 0.55, 0.22, 0.2);
  B.boxAxes(m, W(1.75, 0, y0 + 2.45), tilt(F, -0.9), norm(cross(S, tilt(F, -0.9))), S, 0.42, 0.16, 0.15);
  // legs
  for (const [a, b] of [[0.8, 0.22], [0.8, -0.22], [-0.85, 0.22], [-0.85, -0.22]]) {
    const p = W(a, b, 0);
    B.cyl(m, p[0], p[2], y0, y0 + 1.45, 0.09, 0.13, 6, false);
  }
  // tail
  B.boxAxes(m, W(-1.35, 0, y0 + 1.3), tilt(F, -3), norm(cross(S, tilt(F, -3))), S, 0.5, 0.08, 0.1);
  // rider: torso leaning back, head tilted up, arms spread wide upward
  const back = tilt(F, -4.0);
  B.boxAxes(m, W(-0.05, 0, y0 + 2.6), norm([F[0] * -0.25, 1, F[2] * -0.25]), F, S, 0.48, 0.17, 0.24);
  const hp = W(-0.17, 0, y0 + 3.25);
  B.lathe(m, hp[0], hp[2], [[0.01, hp[1] - 0.15], [0.14, hp[1] - 0.05], [0.13, hp[1] + 0.1], [0.01, hp[1] + 0.2]], 8);
  for (const sd of [-1, 1]) {
    const dir = norm([S[0] * sd * 0.8 + F[0] * -0.1, 0.62, S[2] * sd * 0.8 + F[2] * -0.1]);
    const sh = W(-0.1, sd * 0.25, y0 + 2.95);
    const c = [sh[0] + dir[0] * 0.45, sh[1] + dir[1] * 0.45, sh[2] + dir[2] * 0.45];
    B.boxAxes(m, c, dir, norm(cross(F, dir)), norm(cross(dir, norm(cross(F, dir)))), 0.48, 0.06, 0.06);
    // legs of rider
    const lp = W(0, sd * 0.38, y0 + 1.95);
    B.boxAxes(m, lp, norm([F[0] * 0.3, -1, F[2] * 0.3]), F, S, 0.4, 0.08, 0.08);
  }
  void back;
}
