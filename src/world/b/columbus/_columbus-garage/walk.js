// Shared walk-route data + helpers (garage frame) for columbus-garage.js and columbus-garage-bridge.js.
// Geometry for the route lives in Blender (assets/blender/columbus/columbus-garage-walk.blend and
// columbus-garage-bridge.blend), generated from the same walk.json, so colliders here stay in step with it.
import C from './walk.json';

export { C };
export const { O, U, N, F, OFF, BY } = C;
/** local (s along the SW face, d inward) -> world [x, z] */
export const W = (s, d) => [O[0] + U[0] * s + N[0] * d, O[1] + U[1] * s + N[1] * d];
export const ring = (s0, s1, d0, d1) => [W(s0, d0), W(s1, d0), W(s1, d1), W(s0, d1)];
const L = (x, z) => { const rx = x - O[0], rz = z - O[1]; return [rx * U[0] + rz * U[1], rx * N[0] + rz * N[1]]; };
const lerpC = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
/** player yaw that faces along local direction (ds, dd) */
export const yawAlong = (ds, dd) => { const fx = U[0] * ds + N[0] * dd, fz = U[1] * ds + N[1] * dd; return Math.atan2(-fx, -fz); };

/**
 * Frame of the far (Curry-side) straight stair: Q(t, u) -> world [x, z]; t along the flight from the landing edge
 * (t = 0 at the top point, t = L at the foot), u across (+u = right of a walker going down). h(t) = walking height.
 */
export function stairFrame(sf = C.stairF) {
  const T = W(sf.top[0], sf.top[1]), Fo = sf.foot;
  const L = Math.hypot(Fo[0] - T[0], Fo[1] - T[1]), a = [(Fo[0] - T[0]) / L, (Fo[1] - T[1]) / L], p = [-a[1], a[0]];
  const Q = (t, u) => [T[0] + a[0] * t + p[0] * u, T[1] + a[1] * t + p[1] * u];
  // optional upper flight (deck -> intermediate platform at yPlat): upN risers from t = up0, 0.30 m treads
  const yP = sf.yPlat ?? BY, up1 = sf.upN ? sf.up0 + (sf.upN - 1) * 0.3 : -1;
  // yF = grade at the foot (repair r7: the drive was lowered with the Curry red box)
  const yF = sf.yFoot ?? 0;
  const h = (t) => (sf.upN && t <= sf.up0 ? BY : sf.upN && t < up1 ? BY - (BY - yP) * (t - sf.up0) / (up1 - sf.up0)
    : t <= sf.land ? yP : t >= L ? yF : yF + (yP - yF) * (L - t) / (L - sf.land));
  return { T, L, a, p, Q, h, yP, yF, up1, tread: (L - sf.land) / (sf.n - 1), rise: (yP - yF) / sf.n, upRise: sf.upN ? (BY - yP) / sf.upN : 0 };
}

export function helpers(ctx) {
  // walkable polygons are padded by PAD so that a player pressed against a side wall (its centre briefly crosses the
  // surface edge before the collider pushes it back) never loses the floor; overlaps between levels > 0.55 m apart are safe
  const PAD = 0.3;
  const flat = (s0, s1, d0, d1, y) => ctx.walkable.addFlat(ring(Math.min(s0, s1) - PAD, Math.max(s0, s1) + PAD, Math.min(d0, d1) - PAD, Math.max(d0, d1) + PAD), y);
  // slope along d: y = yA at dA .. yB at dB (clamped beyond the ends)
  const slopeD = (s0, s1, dA, dB, yA, yB) => ctx.walkable.addFn(ring(Math.min(s0, s1) - PAD, Math.max(s0, s1) + PAD, Math.min(dA, dB) - PAD, Math.max(dA, dB) + PAD), (x, z) => lerpC(yA, yB, (L(x, z)[1] - dA) / (dB - dA)));
  const slopeS = (sA, sB, d0, d1, yA, yB) => ctx.walkable.addFn(ring(Math.min(sA, sB) - PAD, Math.max(sA, sB) + PAD, Math.min(d0, d1) - PAD, Math.max(d0, d1) + PAD), (x, z) => lerpC(yA, yB, (L(x, z)[0] - sA) / (sB - sA)));
  const wall = (pts, y0, y1) => ctx.colliders.addPolyline(pts.map(([s, d]) => W(s, d)), y0, y1);
  // side wall of a sloped run along d (stepped colliders, 3 m pieces): top = run height + h
  const sideD = (s, dA, dB, yA, yB, h = 1.1, y0 = 0) => {
    const n = Math.max(1, Math.ceil(Math.abs(dB - dA) / 3));
    for (let k = 0; k < n; k++) {
      const a = dA + (dB - dA) * k / n, b = dA + (dB - dA) * (k + 1) / n;
      const ytop = Math.max(lerpC(yA, yB, (a - dA) / (dB - dA)), lerpC(yA, yB, (b - dA) / (dB - dA))) + h;
      wall([[s, a], [s, b]], y0, ytop);
    }
  };
  return { flat, slopeD, slopeS, wall, sideD };
}
