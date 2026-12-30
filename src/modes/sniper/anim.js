// Animation helpers for 狙击对局 Sniper Duel: easing, critically-damped springs, and spline keyframe tracks.
// Everything is evaluated from an absolute time (seconds), so it is frame-rate independent: a track sampled at
// 30 fps and at 144 fps traces the same curve.
//
// Track = { dur, keys: [{ t, ...channels }] } where a channel is a number or an array of numbers (e.g. pos [x,y,z],
// rot [x,y,z] in radians). Between keys the value follows a centripetal-ish Catmull-Rom spline (C1-smooth through
// every key), with an optional per-key ease ('in', 'out', 'inout', 'lin') remapping the local segment time.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const smoother = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInCubic = (t) => Math.pow(clamp(t, 0, 1), 3);
export const easeOutBack = (t, s = 1.70158) => { t = clamp(t, 0, 1) - 1; return t * t * ((s + 1) * t + s) + 1; };
export const easeInOutSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));
const EASE = { lin: (t) => t, in: (t) => t * t, out: (t) => 1 - (1 - t) * (1 - t), inout: smooth, smooth: smoother, back: (t) => easeOutBack(t, 1.2) };

/** exponential approach: frame-rate independent `a -> b` with rate k (1/s) */
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

/** critically damped spring (one float). omega ~ stiffness in rad/s. */
export function spring(omega = 18) {
  return {
    x: 0, v: 0, omega,
    step(target, dt) {
      // analytic critically damped step (stable for any dt)
      const w = this.omega, x0 = this.x - target, v0 = this.v;
      const e = Math.exp(-w * dt);
      this.x = target + (x0 + (v0 + w * x0) * dt) * e;
      this.v = (v0 - (v0 + w * x0) * w * dt) * e;
      return this.x;
    },
    kick(dv) { this.v += dv; },
    reset(x = 0) { this.x = x; this.v = 0; },
  };
}

/** under-damped spring (bouncy, for the viewmodel recoil spring-forward) */
export function bouncy(omega = 30, zeta = 0.45) {
  return {
    x: 0, v: 0,
    step(target, dt) {
      // sub-step semi-implicit Euler: stable for dt up to 0.1 at these stiffnesses
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) { const a = -omega * omega * (this.x - target) - 2 * zeta * omega * this.v; this.v += a * h; this.x += this.v * h; }
      return this.x;
    },
    kick(dv) { this.v += dv; },
    reset(x = 0) { this.x = x; this.v = 0; },
  };
}

function cr(p0, p1, p2, p3, t) { // uniform Catmull-Rom
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** sample a track at time t into `out` (object of channel -> number | array). Missing channels in a key hold the
 *  previous key's value. Clamps outside [0, dur]. */
export function sample(track, t, out = {}) {
  const K = track.keys;
  if (!K._filled) fill(K);
  const n = K.length;
  if (t <= K[0].t) return copyKey(K[0], out);
  if (t >= K[n - 1].t) return copyKey(K[n - 1], out);
  let i = 0;
  while (i < n - 2 && t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1];
  let u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  u = (EASE[b.ease] || EASE.lin)(u);
  const p = K[Math.max(0, i - 1)], q = K[Math.min(n - 1, i + 2)];
  for (const ch of K._channels) {
    const av = a[ch], bv = b[ch], pv = p[ch], qv = q[ch];
    if (Array.isArray(av)) {
      let o = out[ch]; if (!o || o.length !== av.length) o = out[ch] = new Array(av.length);
      for (let j = 0; j < av.length; j++) o[j] = b.lin ? lerp(av[j], bv[j], u) : cr(pv[j], av[j], bv[j], qv[j], u);
    } else out[ch] = b.lin ? lerp(av, bv, u) : cr(pv, av, bv, qv, u);
  }
  return out;
}
function copyKey(k, out) {
  for (const ch of k._channels || []) out[ch] = Array.isArray(k[ch]) ? k[ch].slice() : k[ch];
  return out;
}
function fill(K) {
  const chans = new Set();
  for (const k of K) for (const c of Object.keys(k)) if (c !== 't' && c !== 'ease' && c !== 'lin' && c !== 'ev') chans.add(c);
  const ch = [...chans];
  for (let i = 0; i < K.length; i++) {
    for (const c of ch) if (K[i][c] === undefined) {
      // hold the previous value, or the next one for leading keys
      let j = i - 1; while (j >= 0 && K[j][c] === undefined) j--;
      if (j < 0) { j = i + 1; while (j < K.length && K[j][c] === undefined) j++; }
      const v = K[j][c]; K[i][c] = Array.isArray(v) ? v.slice() : v;
    }
    K[i]._channels = ch;
  }
  K._channels = ch; K._filled = true;
}

/** blend two sampled poses (same channels) -> out */
export function blendPose(a, b, w, out = {}) {
  for (const ch of Object.keys(b)) {
    const av = a[ch] ?? b[ch], bv = b[ch];
    if (Array.isArray(bv)) { const o = out[ch] || (out[ch] = new Array(bv.length)); for (let j = 0; j < bv.length; j++) o[j] = lerp(av[j] ?? bv[j], bv[j], w); }
    else out[ch] = lerp(av, bv, w);
  }
  return out;
}
export function clonePose(p) { const o = {}; for (const k of Object.keys(p)) o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return o; }

/** seeded PRNG (mulberry32) */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a0, b0) => a0 + (b0 - a0) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length) % arr.length];
  return f;
}
