// proceduralTextures.js
//
// Procedural PBR texture sets drawn once on an offscreen <canvas> at startup: asphalt, brick paving / brick wall,
// concrete/plaster. No per-frame shader noise: all noise is computed once in JS into pixel buffers, then uploaded as
// THREE.CanvasTexture (mipmapped, RepeatWrapping, max anisotropy).
//
// Each set has three material maps:
//   map           : colour (SRGBColorSpace)
//   bumpMap       : height (three reads the R channel)
//   roughnessMap  : roughness (three reads the G channel)
// With { pack: true } (the default) bump and roughness share ONE texture (R = height, G = roughness): the material
// still gets all three maps, but GPU memory drops from 3 to 2 textures per set. pack: false gives three textures.
//
// All patterns are seamless: periodic value noise on integer lattices, and every stamp (stone, pit, crack) wraps
// around the tile edges.
//
// Units: each set reports its physical tile size in metres (tileW, tileH). Give the geometry UVs in metres
// (metricBoxUV below), or use fitRepeat for plain 0..1 UVs, so the texture is never stretched.

import * as THREE from 'three';

// ---------------------------------------------------------------- utilities

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };

/**
 * Tileable fBm value noise on an S×S grid, range about -1..1.
 * px/py: lattice cells across the tile for the first octave (integers; px != py gives streaks).
 */
function fbm(S, rng, { px = 4, py = px, octaves = 5, gain = 0.5 } = {}) {
  const out = new Float32Array(S * S);
  let amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const gx = px << o, gy = py << o;
    if (gx > S || gy > S) break;
    const L = new Float32Array(gx * gy);
    for (let i = 0; i < L.length; i++) L[i] = rng() * 2 - 1;
    const sx = gx / S, sy = gy / S;
    for (let y = 0; y < S; y++) {
      const fy = y * sy, y0 = fy | 0, ty = fy - y0, wy = ty * ty * (3 - 2 * ty);
      const r0 = (y0 % gy) * gx, r1 = ((y0 + 1) % gy) * gx;
      const row = y * S;
      for (let x = 0; x < S; x++) {
        const fx = x * sx, x0 = fx | 0, tx = fx - x0, wx = tx * tx * (3 - 2 * tx);
        const xa = x0 % gx, xb = (x0 + 1) % gx;
        const a = L[r0 + xa] + (L[r0 + xb] - L[r0 + xa]) * wx;
        const b = L[r1 + xa] + (L[r1 + xb] - L[r1 + xa]) * wx;
        out[row + x] += amp * (a + (b - a) * wy);
      }
    }
    norm += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}

/** Stamp an irregular (elliptical, rotated) blob with wrap-around; fn(index, t) with t = 1 at the centre, 0 at the edge. */
function stamp(S, cx, cy, ra, rb, ang, fn) {
  const c = Math.cos(ang), s = Math.sin(ang), R = Math.ceil(Math.max(ra, rb));
  const ix = Math.round(cx), iy = Math.round(cy);
  for (let dy = -R; dy <= R; dy++) {
    const y = (((iy + dy) % S) + S) % S;
    for (let dx = -R; dx <= R; dx++) {
      const u = (dx * c + dy * s) / ra, v = (-dx * s + dy * c) / rb, d2 = u * u + v * v;
      if (d2 > 1) continue;
      fn(y * S + ((((ix + dx) % S) + S) % S), 1 - d2);
    }
  }
}

/** Random-walk crack with wrap-around and occasional branches. */
function crack(S, rng, x, y, steps, width, fn, depth = 0) {
  let a = rng() * Math.PI * 2;
  for (let i = 0; i < steps; i++) {
    a += (rng() - 0.5) * 0.7;
    x += Math.cos(a); y += Math.sin(a);
    const w = width * (0.6 + 0.4 * Math.sin((i / steps) * Math.PI)); // thinner at both ends
    stamp(S, x, y, w, w, 0, fn);
    if (depth < 2 && rng() < 0.004) crack(S, rng, x, y, (steps - i) * 0.5, width * 0.7, fn, depth + 1);
  }
}

function makeCanvas(S) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(S, S);
  const c = document.createElement('canvas'); c.width = c.height = S; return c;
}

const s2l = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const l2s = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
/** Linear mean colour of col (sRGB values) over pixels where sel(i) is true. */
function linMean(col, N, sel) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < N; i++) if (sel(i)) { r += s2l(clamp01(col[i * 3])); g += s2l(clamp01(col[i * 3 + 1])); b += s2l(clamp01(col[i * 3 + 2])); n++; }
  return n ? [r / n, g / n, b / n] : [0, 0, 0];
}
/** Scale the pixels selected by sel (linear-light gain per channel) so their linear mean matches target (hex, sRGB). */
function normalizeTo(col, N, sel, target) {
  if (!target) return;
  const t = new THREE.Color(target), tl = [t.r, t.g, t.b]; // THREE.Color(hex): linear working space
  for (let it = 0; it < 3; it++) { // clamping at 1 can leave a residue: iterate
    const m = linMean(col, N, sel), g = m.map((v, k) => tl[k] / Math.max(v, 1e-5));
    for (let i = 0; i < N; i++) if (sel(i)) for (let k = 0; k < 3; k++) col[i * 3 + k] = l2s(clamp01(s2l(clamp01(col[i * 3 + k])) * g[k]));
  }
}

/** Float buffers -> canvas textures. col: RGB 0..1 (sRGB values), h: height 0..1, r: roughness 0..1,
 *  b (optional): written to the packed texture's B channel (brick: joint mask). */
function toTextures(S, col, h, r, opt, b = null) {
  const aniso = opt.renderer ? opt.renderer.capabilities.getMaxAnisotropy() : (opt.anisotropy ?? 8);
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.repeat.set(1 / opt.tileW, 1 / opt.tileH); // metres -> tiles (UVs in metres)
    t.needsUpdate = true;
    return t;
  };
  const N = S * S;
  const cC = makeCanvas(S), gC = cC.getContext('2d'), iC = gC.createImageData(S, S), dC = iC.data;
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    dC[j] = clamp01(col[i * 3]) * 255; dC[j + 1] = clamp01(col[i * 3 + 1]) * 255; dC[j + 2] = clamp01(col[i * 3 + 2]) * 255; dC[j + 3] = 255;
  }
  gC.putImageData(iC, 0, 0);
  const map = tex(cC, true);

  if (opt.pack !== false) {
    const pC = makeCanvas(S), gP = pC.getContext('2d'), iP = gP.createImageData(S, S), dP = iP.data;
    for (let i = 0, j = 0; i < N; i++, j += 4) { dP[j] = clamp01(h[i]) * 255; dP[j + 1] = clamp01(r[i]) * 255; dP[j + 2] = b ? clamp01(b[i]) * 255 : 0; dP[j + 3] = 255; }
    gP.putImageData(iP, 0, 0);
    const packed = tex(pC, false);
    return { map, bumpMap: packed, roughnessMap: packed, tileW: opt.tileW, tileH: opt.tileH, mean: opt.mean || null };
  }
  const gray = (src) => {
    const c = makeCanvas(S), g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    for (let i = 0, j = 0; i < N; i++, j += 4) { const v = clamp01(src[i]) * 255; d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255; }
    g.putImageData(im, 0, 0);
    return tex(c, false);
  };
  return { map, bumpMap: gray(h), roughnessMap: gray(r), tileW: opt.tileW, tileH: opt.tileH };
}

function srgbOf(hex) { const c = new THREE.Color(hex); c.convertLinearToSRGB(); return [c.r, c.g, c.b]; }

// ---------------------------------------------------------------- asphalt

/**
 * Asphalt road surface.
 * tileW/tileH: physical size of one tile in metres (default one 3.5 m lane, square).
 * tracks: draw two worn wheel paths running along V (only meaningful when V runs along the lane).
 */
export function asphaltSet(o = {}) {
  const opt = { S: 1024, tileW: 3.5, tileH: 3.5, seed: 11, tone: '#57575a', tracks: false, cracks: 5, ...o };
  const { S } = opt, N = S * S, rng = mulberry32(opt.seed);
  const base = srgbOf(opt.tone);
  const col = new Float32Array(N * 3), h = new Float32Array(N), r = new Float32Array(N);
  const fLow = fbm(S, rng, { px: 3, octaves: 3 });
  const fMid = fbm(S, rng, { px: 16, octaves: 4 });
  const pxPerM = S / opt.tileW;

  // binder: dark, slightly mottled, fine grain
  for (let i = 0; i < N; i++) {
    const k = 1 + 0.07 * fLow[i] + 0.05 * fMid[i] + (rng() - 0.5) * 0.09;
    col[i * 3] = base[0] * k; col[i * 3 + 1] = base[1] * k; col[i * 3 + 2] = base[2] * k * 1.01;
    h[i] = 0.32 + 0.06 * fMid[i] + (rng() - 0.5) * 0.06;
    r[i] = 0.9 + 0.05 * fMid[i];
  }

  // aggregate: thousands of 2–8 mm stones, light grey-white and dark grey, partly exposed through the binder
  const stones = Math.round(N * 0.055);
  for (let n = 0; n < stones; n++) {
    const rad = (0.001 + rng() * rng() * 0.0035) * pxPerM; // 1–4.5 mm radius
    const light = rng() < 0.55;
    const tone = light ? 0.55 + rng() * 0.22 : 0.2 + rng() * 0.12;
    const tint = [tone * (0.98 + rng() * 0.04), tone, tone * (0.96 + rng() * 0.05)];
    const expose = 0.45 + rng() * 0.45, lift = 0.25 + rng() * 0.25;
    stamp(S, rng() * S, rng() * S, Math.max(0.6, rad), Math.max(0.6, rad * (0.55 + rng() * 0.45)), rng() * Math.PI, (i, t) => {
      const w = expose * Math.sqrt(t);
      col[i * 3] += (tint[0] - col[i * 3]) * w; col[i * 3 + 1] += (tint[1] - col[i * 3 + 1]) * w; col[i * 3 + 2] += (tint[2] - col[i * 3 + 2]) * w;
      h[i] = Math.max(h[i], 0.32 + lift * Math.sqrt(t));
      r[i] = Math.min(r[i], light ? 0.72 + 0.1 * (1 - t) : 0.82); // polished stone tops reflect a little
    });
  }

  // worn wheel paths along V: a little darker (rubber), smoother, flatter
  if (opt.tracks) {
    const streak = fbm(S, rng, { px: 48, py: 1, octaves: 3 });
    const wheel = [0.22, 0.78], sig = 0.06;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S; let w = 0;
      for (const c of wheel) for (const off of [-1, 0, 1]) { const d = (u - c - off) / sig; w += Math.exp(-0.5 * d * d); }
      w *= 0.75 + 0.25 * streak[y * S + x];
      if (w < 0.01) continue;
      const i = y * S + x;
      const k = 1 - 0.08 * w;
      col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k;
      r[i] -= 0.1 * w;
      h[i] = 0.32 + (h[i] - 0.32) * (1 - 0.35 * w);
    }
  }

  // a few hairline cracks: dark, recessed, fully matte
  for (let n = 0; n < opt.cracks; n++) {
    crack(S, rng, rng() * S, rng() * S, 150 + rng() * 450, 0.7 + rng() * 0.8, (i, t) => {
      const k = 1 - 0.45 * t; col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k;
      h[i] = Math.min(h[i], 0.32 - 0.25 * t); r[i] = 1;
    });
  }
  if (opt.target) normalizeTo(col, N, () => true, opt.target); // tone: linear mean = target (realism pass)
  opt.mean = { all: linMean(col, N, () => true) };
  return toTextures(S, col, h, r, opt);
}

// ---------------------------------------------------------------- brick

/**
 * Running-bond brick, for paving (default 200×100 mm units, 8 mm joints) or walls (pass unitW/unitH/joint).
 * The tile holds cols × rows units (rows must be even for a seamless running bond).
 * palette: [hueMin, hueMax] (deg), [satMin, satMax], [lightMin, lightMax], all low-saturation dark/rust/brown reds.
 */
export function brickSet(o = {}) {
  const opt = {
    S: 1024, cols: 8, rows: 16, unitW: 0.2, unitH: 0.1, joint: 0.008, seed: 23,
    hue: [6, 18], sat: [0.2, 0.32], light: [0.33, 0.43], mortar: '#9a9282', bevel: 0.006, ...o,
  };
  opt.tileW = opt.cols * opt.unitW; opt.tileH = opt.rows * opt.unitH;
  const { S, cols, rows } = opt, N = S * S, rng = mulberry32(opt.seed);
  const col = new Float32Array(N * 3), h = new Float32Array(N), r = new Float32Array(N), jm = new Float32Array(N);
  const bw = S / cols, bh = S / rows;
  const jx = (opt.joint * S) / opt.tileW, jy = (opt.joint * S) / opt.tileH;   // joint width in px
  const bev = (opt.bevel * S) / opt.tileW;                                       // rounded arris in px
  const fMid = fbm(S, rng, { px: 24, octaves: 4 });
  const fFine = fbm(S, rng, { px: 128, octaves: 2 });
  const fEdge = fbm(S, rng, { px: 96, octaves: 2 });
  const mortar = srgbOf(opt.mortar);

  // one colour, tilt and wear value per unit
  const units = cols * rows, uc = [], ut = new Float32Array(units), uw = new Float32Array(units);
  const tmp = new THREE.Color();
  for (let u = 0; u < units; u++) {
    const burnt = rng() < 0.06;
    tmp.setHSL(
      (opt.hue[0] + rng() * (opt.hue[1] - opt.hue[0])) / 360,
      opt.sat[0] + rng() * (opt.sat[1] - opt.sat[0]),
      (opt.light[0] + rng() * (opt.light[1] - opt.light[0])) * (burnt ? 0.72 : 1),
      THREE.SRGBColorSpace,
    );
    tmp.convertLinearToSRGB();
    uc.push([tmp.r, tmp.g, tmp.b]);
    ut[u] = (rng() - 0.5) * 0.08;  // slight height difference between units
    uw[u] = rng();                 // wear: smoother, slightly lighter top
  }

  for (let y = 0; y < S; y++) {
    const row = Math.floor(y / bh), ly = y - row * bh, off = row & 1 ? bw / 2 : 0;
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const xx = (x + off) % S, cIdx = Math.floor(xx / bw), lx = xx - cIdx * bw;
      const dx = Math.min(lx - jx / 2, bw - jx / 2 - lx), dy = Math.min(ly - jy / 2, bh - jy / 2 - ly);
      const d = Math.min(dx, dy) + fEdge[i] * 1.2; // px inside the brick (< 0 = joint); slightly ragged edges
      if (d < 0) {
        // cavity: the joint darkens towards the brick arrises (baked occlusion, reads as depth even in flat light)
        const ao = smooth(0, Math.max(1, Math.min(jx, jy) * 0.6), -d);
        const k = (1 + 0.06 * fMid[i] + 0.05 * fFine[i] + (rng() - 0.5) * 0.08) * (0.7 + 0.3 * ao);
        col[i * 3] = mortar[0] * k; col[i * 3 + 1] = mortar[1] * k; col[i * 3 + 2] = mortar[2] * k;
        h[i] = 0.08 + 0.06 * ao + 0.04 * fFine[i] + (rng() - 0.5) * 0.04;
        r[i] = 0.97 + 0.03 * rng();
        jm[i] = 1;
        continue;
      }
      const u = row * cols + cIdx, c = uc[u], b = smooth(0, bev, d);
      const k = (1 + 0.07 * fMid[i] + 0.04 * fFine[i] + (rng() - 0.5) * 0.05) * (0.86 + 0.14 * b) * (1 + 0.04 * uw[u] * b);
      col[i * 3] = c[0] * k; col[i * 3 + 1] = c[1] * k; col[i * 3 + 2] = c[2] * k;
      h[i] = 0.42 + 0.48 * b + ut[u] + 0.035 * fFine[i];
      r[i] = 0.86 + 0.05 * fMid[i] - 0.12 * uw[u] * b;
    }
  }

  // surface pits and chips: small dark recesses, matte
  const pits = Math.round(N / 700);
  for (let n = 0; n < pits; n++) {
    const rad = 0.5 + rng() * rng() * 2.2;
    stamp(S, rng() * S, rng() * S, rad, rad * (0.6 + rng() * 0.4), rng() * Math.PI, (i, t) => {
      const k = 1 - 0.18 * t; col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k;
      h[i] -= 0.16 * t; r[i] = Math.min(1, r[i] + 0.06 * t);
    });
  }
  // light efflorescence / dust specks
  const specks = Math.round(N / 2500);
  for (let n = 0; n < specks; n++) {
    stamp(S, rng() * S, rng() * S, 0.8 + rng() * 1.5, 0.8 + rng() * 1.5, 0, (i, t) => {
      const w = 0.25 * t; col[i * 3] += (0.62 - col[i * 3]) * w; col[i * 3 + 1] += (0.58 - col[i * 3 + 1]) * w; col[i * 3 + 2] += (0.52 - col[i * 3 + 2]) * w;
      r[i] = Math.min(1, r[i] + 0.05 * t);
    });
  }
  // tones (realism pass): face / joint linear means = target.face / target.joint (photo-matched single tint values)
  if (opt.target) { normalizeTo(col, N, (i) => jm[i] < 0.5, opt.target.face); normalizeTo(col, N, (i) => jm[i] > 0.5, opt.target.joint); }
  opt.mean = { all: linMean(col, N, () => true), face: linMean(col, N, (i) => jm[i] < 0.5), joint: linMean(col, N, (i) => jm[i] > 0.5) };
  return toTextures(S, col, h, r, opt, jm);
}

/** Brick wall preset: US modular face brick (about 203×57 mm + 10 mm joints), lighter mortar. */
export function brickWallSet(o = {}) {
  return brickSet({ unitW: 0.2032, unitH: 0.0677, joint: 0.01, cols: 8, rows: 24, mortar: '#a8a294', bevel: 0.004, seed: 31, ...o });
}

// ---------------------------------------------------------------- concrete / plaster

/** Concrete or plaster wall: sand grain, mottling, pores, faint vertical rain streaks. */
export function concreteSet(o = {}) {
  const opt = { S: 1024, tileW: 2, tileH: 2, seed: 41, tone: '#8d8a83', streaks: 0.5, pores: 1, ...o };
  const { S } = opt, N = S * S, rng = mulberry32(opt.seed);
  const base = srgbOf(opt.tone);
  const col = new Float32Array(N * 3), h = new Float32Array(N), r = new Float32Array(N);
  const fLow = fbm(S, rng, { px: 3, octaves: 3 });
  const fMid = fbm(S, rng, { px: 14, octaves: 4 });
  const fFine = fbm(S, rng, { px: 160, octaves: 2 });
  const streak = fbm(S, rng, { px: 40, py: 2, octaves: 3 });  // tall thin streaks along V
  const gate = fbm(S, rng, { px: 5, py: 3, octaves: 2 });

  for (let i = 0; i < N; i++) {
    const s = Math.max(0, streak[i] * 0.8 + gate[i] * 0.6 - 0.25) * opt.streaks;  // water runs: darker, a bit rougher
    const k = (1 + 0.07 * fLow[i] + 0.04 * fMid[i] + 0.03 * fFine[i] + (rng() - 0.5) * 0.07) * (1 - 0.16 * s);
    col[i * 3] = base[0] * k; col[i * 3 + 1] = base[1] * k; col[i * 3 + 2] = base[2] * k * (1 - 0.02 * s);
    h[i] = 0.5 + 0.08 * fMid[i] + 0.05 * fFine[i] + (rng() - 0.5) * 0.05;
    r[i] = 0.88 + 0.05 * fMid[i] + 0.04 * s;
  }
  // sand grains: tiny light and dark specks
  const grains = Math.round(N * 0.02);
  for (let n = 0; n < grains; n++) {
    const i = (rng() * N) | 0, v = rng() < 0.5 ? 0.85 : 1.15;
    col[i * 3] *= v; col[i * 3 + 1] *= v; col[i * 3 + 2] *= v; h[i] += (v - 1) * 0.3;
  }
  // air pores (bug holes): small dark recesses
  const pores = Math.round((N / 1100) * opt.pores);
  for (let n = 0; n < pores; n++) {
    const rad = 0.5 + rng() * rng() * 1.8;
    stamp(S, rng() * S, rng() * S, rad, rad * (0.7 + rng() * 0.3), rng() * Math.PI, (i, t) => {
      const k = 1 - 0.3 * t; col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k;
      h[i] -= 0.3 * t; r[i] = 1;
    });
  }
  if (opt.target) normalizeTo(col, N, () => true, opt.target);
  opt.mean = { all: linMean(col, N, () => true) };
  return toTextures(S, col, h, r, opt);
}

// ---------------------------------------------------------------- materials and helpers

const cache = new Map();

/** Cached texture set: build once, share across every material that uses the same key. */
export function getSet(kind, renderer, o = {}) {
  const key = kind + JSON.stringify(o);
  if (!cache.has(key)) {
    const f = { asphalt: asphaltSet, brick: brickSet, brickWall: brickWallSet, concrete: concreteSet }[kind];
    cache.set(key, f({ renderer, ...o }));
  }
  return cache.get(key);
}

/** Restrained default bump/roughness values per kind (tuned so it reads as grain, not plastic wrinkles). */
const DEFAULTS = {
  asphalt: { bumpScale: 0.035, roughness: 1 },
  brick: { bumpScale: 0.08, roughness: 1 },
  brickWall: { bumpScale: 0.07, roughness: 1 },
  concrete: { bumpScale: 0.03, roughness: 1 },
};

/** A MeshStandardMaterial with all three maps of a set. */
export function makeMaterial(kind, renderer, o = {}, matParams = {}) {
  const set = getSet(kind, renderer, o);
  return new THREE.MeshStandardMaterial({
    map: set.map, bumpMap: set.bumpMap, roughnessMap: set.roughnessMap, metalness: 0,
    ...DEFAULTS[kind], ...matParams,
  });
}

/**
 * Write UVs in metres by box projection (dominant normal axis), so one shared texture with
 * repeat = 1/tileSize fits every mesh at its true physical size, with no stretching and no per-mesh texture clones.
 */
export function metricBoxUV(geometry) {
  const p = geometry.attributes.position, n = geometry.attributes.normal;
  if (!n) geometry.computeVertexNormals();
  const nn = geometry.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; }        // floor / road: X,Z
    else if (ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; }               // wall facing X
    else { uv[i * 2] = x; uv[i * 2 + 1] = y; }                             // wall facing Z
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/**
 * For geometry with plain 0..1 UVs (e.g. PlaneGeometry): the repeat that matches its physical size.
 * Returns a material clone whose textures are clones; the image source is shared, so there is only one GPU upload.
 */
export function fitRepeat(material, widthM, heightM) {
  const m = material.clone(), done = new Map();
  for (const k of ['map', 'bumpMap', 'roughnessMap']) {
    const t = material[k]; if (!t) continue;
    if (!done.has(t)) {
      const c = t.clone();
      c.repeat.set(widthM * t.repeat.x, heightM * t.repeat.y); // t.repeat is 1/tile
      c.needsUpdate = true;
      done.set(t, c);
    }
    m[k] = done.get(t);
  }
  return m;
}

/**
 * Darker, dirtier wall base (splash-back / rising damp). One smoothstep on world height in the shader: no noise,
 * no extra texture. groundY: ground level in world units; height: grime height in metres.
 */
export function addBaseGrime(material, { groundY = 0, height = 1.2, strength = 0.22 } = {}) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.gGround = { value: groundY }; sh.uniforms.gHeight = { value: height }; sh.uniforms.gStrength = { value: strength };
    sh.vertexShader = 'varying float vGrimeY;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n  vGrimeY = (modelMatrix * vec4(transformed, 1.0)).y;');
    sh.fragmentShader = 'varying float vGrimeY;\nuniform float gGround, gHeight, gStrength;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n  diffuseColor.rgb *= 1.0 - gStrength * (1.0 - smoothstep(gGround, gGround + gHeight, vGrimeY));');
  };
  material.customProgramCacheKey = () => 'baseGrime';
  material.needsUpdate = true;
  return material;
}

/** Free every texture this module created (e.g. on scene teardown). */
export function disposeProceduralTextures() {
  for (const set of cache.values()) {
    new Set([set.map, set.bumpMap, set.roughnessMap]).forEach((t) => t && t.dispose && t.dispose());
  }
  cache.clear();
}
