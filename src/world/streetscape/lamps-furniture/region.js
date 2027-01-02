// lamps-furniture: west campus region gate (the Snell guard's own polygons, region-data.js REGION / EXCL).
// core(x, z, r, h): an item with origin (x, z), horizontal reach r and height h lies wholly inside the region, at least
// r + 0.3 m from its edge, and clear of the Snell exclusion X by max(r, h) + 1 m (so nothing of it reaches X, not even in
// the guard's 45 degree oblique renders). Only items that pass may be removed, retyped or added; everything else stays
// exactly as the legacy passes make it.
import { REGION, EXCL } from './region-data.js';

const ring = (f) => { const p = []; for (let i = 0; i + 1 < (f?.length || 0); i += 2) p.push([f[i] / 100, f[i + 1] / 100]); return p; };
const bbOf = (p) => p.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
export function pip(x, z, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function edgeD(x, z, P) {
  let m = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
    const d = Math.hypot(x - ax - ex * t, z - az - ez * t); if (d < m) m = d;
  }
  return m;
}

export function makeRegion() {
  const R = ring(REGION), X = ring(EXCL);
  const ok = R.length > 2 && X.length > 2;
  const bR = bbOf(R), bX = bbOf(X);
  const inRegion = (x, z) => ok && x > bR[0] && x < bR[2] && z > bR[1] && z < bR[3] && pip(x, z, R);
  const inX = (x, z) => ok && x > bX[0] && x < bX[2] && z > bX[1] && z < bX[3] && pip(x, z, X);
  const xDist = (x, z) => (x < bX[0] - 60 || x > bX[2] + 60 || z < bX[1] - 60 || z > bX[3] + 60 ? 60 : inX(x, z) ? -edgeD(x, z, X) : edgeD(x, z, X));
  const core = (x, z, r = 0.5, h = 0) => {
    if (!ok || !Number.isFinite(x) || !Number.isFinite(z) || !inRegion(x, z)) return false;
    if (edgeD(x, z, R) < r + 0.3) return false;
    return xDist(x, z) >= Math.max(r, h) + 1;
  };
  return { ok, R, X, bR, inRegion, inX, xDist, core, edgeD: (x, z) => edgeD(x, z, R) };
}
