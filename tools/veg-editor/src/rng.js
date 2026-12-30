// Deterministic PRNG (mulberry32). Every generator draws ONLY from an rng seeded with params.seed (plus fixed salts),
// so type + params + seed -> identical plant.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed, salt = 0) { this.r = mulberry32((seed * 2654435761) ^ (salt * 40503)); }
  next() { return this.r(); }
  range(a, b) { return a + (b - a) * this.r(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  sign() { return this.r() < 0.5 ? -1 : 1; }
  gauss() { const u = Math.max(1e-9, this.r()), v = this.r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  pick(arr) { return arr[Math.floor(this.r() * arr.length) % arr.length]; }
  /** random unit vector [x, y, z] */
  unit() { const z = this.range(-1, 1), a = this.range(0, Math.PI * 2), s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; }
}
