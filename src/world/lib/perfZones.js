// Perf pass helpers (texShare.js, instBounds.js, greenline/trains.js): URL switches and the Snell exclusion.
//
// URL switches (every perf-pass behaviour has one; ?perfpass=0 turns all of them off at once):
//   perfOn('perftex')  -> false under ?perftex=0 or ?perfpass=0
//
// Snell Library is never touched by the perf pass: objects of the strict Snell modules (and pit-fill, ground,
// pit_* copies) and anything whose bounding sphere comes within MARGIN of zone X (tools/gate/snell-zones.json,
// copied to src/data/perf-zones.json) are skipped by every generic perf pass.
import Z from '../../data/perf-zones.json';

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const perfOn = (name) => Q.get('perfpass') !== '0' && Q.get(name) !== '0';
export const perfQ = Q;

const X = Z.X;
let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
for (const [x, z] of X) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
const MARGIN = 2;
const STRICT = new Set(Z.strictModules);

function inX(x, z) {
  let c = false;
  for (let i = 0, j = X.length - 1; i < X.length; j = i++) {
    const xi = X[i][0], zi = X[i][1], xj = X[j][0], zj = X[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
// squared distance from (x, z) to the X boundary
function d2X(x, z) {
  let best = Infinity;
  for (let i = 0, j = X.length - 1; i < X.length; j = i++) {
    const ax = X[j][0], az = X[j][1], bx = X[i][0], bz = X[i][1];
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    let t = L > 0 ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + dx * t - x, ez = az + dz * t - z, d = ex * ex + ez * ez;
    if (d < best) best = d;
  }
  return best;
}
/** true if a sphere (x, z = centre, r = radius, metres) comes within MARGIN of zone X */
export function touchesX(x, z, r) {
  const m = r + MARGIN;
  if (x + m < x0 || x - m > x1 || z + m < z0 || z - m > z1) return false;
  return inX(x, z) || d2X(x, z) <= m * m;
}
/** true for the strict Snell modules and the derived ground / pit-fill / pit_* objects */
export function snellModule(name) {
  if (!name) return false;
  return STRICT.has(name) || name === 'ground' || name === 'pit-fill' || name.startsWith('pit_') || name.startsWith('pit-');
}
/** the module tag of an object: its own userData.module or the nearest ancestor's */
export function moduleOf(o) {
  for (let p = o; p; p = p.parent) if (p.userData && p.userData.module) return p.userData.module;
  return '';
}
