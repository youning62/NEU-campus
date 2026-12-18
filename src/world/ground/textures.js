// Procedural canvas textures for the ground (all tileable, world-meter UVs).
import * as THREE from 'three';
import { rng } from '../../core/util.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function toTex(c, metersX, metersY = metersX, { srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(1 / metersX, 1 / metersY);
  t.needsUpdate = true;
  return t;
}

/** tileable value noise field (size x size), octaves -> Float32Array in [0,1] */
export function noiseField(size, cells, octaves, seed) {
  // compute at reduced resolution when the finest octave is smooth enough, then upsample (tileable bilinear)
  const finest = cells << (octaves - 1);
  const res = Math.min(size, Math.max(64, finest * 4));
  if (res < size) {
    const lo = noiseFieldRaw(res, cells, octaves, seed);
    const out = new Float32Array(size * size), k = res / size;
    for (let y = 0; y < size; y++) {
      const gy = y * k, y0 = Math.floor(gy), fy = gy - y0, y1 = (y0 + 1) % res;
      for (let x = 0; x < size; x++) {
        const gx = x * k, x0 = Math.floor(gx), fx = gx - x0, x1 = (x0 + 1) % res;
        const a = lo[y0 * res + x0], b = lo[y0 * res + x1], c = lo[y1 * res + x0], d = lo[y1 * res + x1];
        out[y * size + x] = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
      }
    }
    return out;
  }
  return noiseFieldRaw(size, cells, octaves, seed);
}
function noiseFieldRaw(size, cells, octaves, seed) {
  const R = rng(seed);
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o;
    const grid = new Float32Array(n * n);
    for (let i = 0; i < grid.length; i++) grid[i] = R();
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * n, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
      const y1 = (y0 + 1) % n;
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * n, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
        const x1 = (x0 + 1) % n;
        const a = grid[y0 * n + x0], b = grid[y0 * n + x1], c = grid[y1 * n + x0], d = grid[y1 * n + x1];
        out[y * size + x] += amp * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy);
      }
    }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/** fill canvas from per-pixel function (x, y, i) -> [r,g,b] */
function fillPixels(c, fn) {
  const g = c.getContext('2d');
  const img = g.createImageData(c.width, c.height);
  const d = img.data;
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i++) {
    const [r, gg, b] = fn(x, y, i);
    d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return g;
}
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// wrap-aware drawing helper: draws fn at offsets so shapes crossing the edge tile seamlessly
function wrapDraw(w, h, x, y, r, fn) {
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
    if (x + ox < -r || x + ox > w + r || y + oy < -r || y + oy > h + r) continue;
    fn(x + ox, y + oy);
  }
}

export function asphaltTexture() {
  const S = 1024, c = makeCanvas(S, S);
  const n1 = noiseField(S, 8, 5, 11), n2 = noiseField(S, 64, 2, 12);
  const R = rng(13);
  const g = fillPixels(c, (x, y, i) => {
    const v = 58 + (n1[i] - 0.5) * 26 + (n2[i] - 0.5) * 14 + (R() - 0.5) * 22;
    return [clamp255(v), clamp255(v), clamp255(v + 2)];
  });
  // aggregate speckles
  for (let k = 0; k < 18000; k++) {
    const x = R() * S, y = R() * S, l = R();
    g.fillStyle = l > 0.6 ? `rgba(150,148,140,${0.25 + R() * 0.35})` : `rgba(18,18,20,${0.25 + R() * 0.3})`;
    g.fillRect(x, y, 1 + R() * 1.6, 1 + R() * 1.6);
  }
  // soft tar / wear blotches
  for (let k = 0; k < 40; k++) {
    const x = R() * S, y = R() * S, r = 30 + R() * 110, dark = R() < 0.6;
    wrapDraw(S, S, x, y, r, (px, py) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, dark ? 'rgba(20,20,22,0.16)' : 'rgba(130,128,120,0.10)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
  // cracks
  g.lineCap = 'round';
  for (let k = 0; k < 14; k++) {
    let x = R() * S, y = R() * S, a = R() * Math.PI * 2;
    g.strokeStyle = `rgba(14,14,15,${0.45 + R() * 0.35})`;
    g.lineWidth = 1 + R() * 1.5;
    const steps = 20 + R() * 60;
    for (let s = 0; s < steps; s++) {
      const nx = x + Math.cos(a) * 6, ny = y + Math.sin(a) * 6;
      wrapDraw(S, S, x, y, 10, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + nx - x, py + ny - y); g.stroke(); });
      x = (nx + S) % S; y = (ny + S) % S; a += (R() - 0.5) * 0.9;
    }
  }
  return toTex(c, 9);
}

export function paintTexture() {
  const S = 256, c = makeCanvas(S, S);
  const n = noiseField(S, 8, 4, 21), R = rng(22);
  fillPixels(c, (x, y, i) => {
    let v = 225 + (n[i] - 0.5) * 50 + (R() - 0.5) * 18;
    if (R() < 0.05) v -= 60; // worn specks
    return [clamp255(v), clamp255(v), clamp255(v)];
  });
  return toTex(c, 3, 3);
}

export function brickTexture() {
  // 90-degree herringbone of 20x10 cm pavers, 32 cells x 32 cells = 3.2 m
  const S = 1024, cell = 32, N = 32, c = makeCanvas(S, S), b = makeCanvas(S, S);
  const g = c.getContext('2d'), gb = b.getContext('2d');
  const R = rng(31);
  g.fillStyle = '#7d7266'; g.fillRect(0, 0, S, S); // mortar / sand joints
  gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
  const cols = [[132, 64, 48], [122, 58, 44], [138, 72, 54], [116, 56, 44], [128, 68, 52], [110, 54, 42], [140, 80, 60]];
  const brick = (x, y, w, h) => {
    const col = cols[Math.floor(R() * cols.length)];
    const f = 0.9 + R() * 0.18;
    const j = 2; // joint px
    wrapDraw(S, S, x, y, 80, (px, py) => {
      g.fillStyle = `rgb(${col[0] * f | 0},${col[1] * f | 0},${col[2] * f | 0})`;
      g.fillRect(px + j / 2, py + j / 2, w - j, h - j);
      gb.fillStyle = '#fff'; gb.fillRect(px + j / 2 + 1, py + j / 2 + 1, w - j - 2, h - j - 2);
    });
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const m = (((x - y) % 4) + 4) % 4;
    if (m === 0) brick(x * cell, y * cell, cell * 2, cell);
    else if (m === 3) brick(x * cell, y * cell, cell, cell * 2);
  }
  // grime / weathering
  const n = noiseField(S, 6, 4, 33);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < S * S; i++) {
    const k = 0.84 + n[i] * 0.3 + (R() - 0.5) * 0.05;
    d[i * 4] = clamp255(d[i * 4] * k); d[i * 4 + 1] = clamp255(d[i * 4 + 1] * k); d[i * 4 + 2] = clamp255(d[i * 4 + 2] * k);
  }
  g.putImageData(img, 0, 0);
  gb.filter = 'blur(1px)';
  gb.drawImage(b, 0, 0);
  return { map: toTex(c, 3.2), bump: toTex(b, 3.2, 3.2, { srgb: false }) };
}

export function graniteTexture() {
  const S = 256, c = makeCanvas(S, S);
  const n = noiseField(S, 4, 4, 41), R = rng(42);
  fillPixels(c, (x, y, i) => {
    let v = 150 + (n[i] - 0.5) * 30 + (R() - 0.5) * 40;
    const s = R();
    if (s < 0.06) v -= 70; else if (s > 0.97) v += 50;
    return [clamp255(v), clamp255(v), clamp255(v + 3)];
  });
  return toTex(c, 1.2);
}

export function concretePaverTexture() {
  // 60 x 60 cm slabs, 8x8 slabs = 4.8 m
  const S = 1024, N = 8, cs = S / N, c = makeCanvas(S, S), b = makeCanvas(S, S);
  const R = rng(51);
  const n = noiseField(S, 16, 4, 52);
  const tone = []; for (let k = 0; k < N * N; k++) tone.push((R() - 0.5) * 18);
  fillPixels(c, (x, y, i) => {
    const sx = Math.floor(x / cs), sy = Math.floor(y / cs);
    const lx = x - sx * cs, ly = y - sy * cs;
    const joint = lx < 2 || ly < 2;
    let v = 178 + tone[sy * N + sx] + (n[i] - 0.5) * 22 + (R() - 0.5) * 16;
    if (joint) v -= 55;
    return [clamp255(v), clamp255(v - 3), clamp255(v - 9)];
  });
  fillPixels(b, (x, y) => {
    const lx = x % cs, ly = y % cs;
    const v = lx < 3 || ly < 3 ? 0 : 255;
    return [v, v, v];
  });
  return { map: toTex(c, 4.8), bump: toTex(b, 4.8, 4.8, { srgb: false }) };
}

export function plazaPaverTexture() {
  // granite pavers 0.3 x 0.6 m running bond, warm grey; 16 rows x 8 cols = 4.8 m
  const S = 1024, rows = 16, cols = 8, rh = S / rows, cw = S / cols, c = makeCanvas(S, S), b = makeCanvas(S, S);
  const g = c.getContext('2d'), gb = b.getContext('2d');
  const R = rng(61);
  g.fillStyle = '#6d675f'; g.fillRect(0, 0, S, S);
  gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw / 2;
    for (let k = -1; k < cols; k++) {
      const x = k * cw + off, y = r * rh;
      const v = 150 + (R() - 0.5) * 34, warm = R() * 10;
      g.fillStyle = `rgb(${v + warm | 0},${v + warm * 0.6 | 0},${v - 4 | 0})`;
      g.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      gb.fillStyle = '#fff'; gb.fillRect(x + 3, y + 3, cw - 6, rh - 6);
    }
  }
  const n = noiseField(S, 8, 4, 62);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < S * S; i++) {
    const k = 0.85 + n[i] * 0.3 + (R() - 0.5) * 0.14;
    d[i * 4] = clamp255(d[i * 4] * k); d[i * 4 + 1] = clamp255(d[i * 4 + 1] * k); d[i * 4 + 2] = clamp255(d[i * 4 + 2] * k);
  }
  g.putImageData(img, 0, 0);
  return { map: toTex(c, 4.8), bump: toTex(b, 4.8, 4.8, { srgb: false }) };
}

export function grassTexture() {
  const S = 1024, c = makeCanvas(S, S);
  const n = noiseField(S, 6, 5, 71), n2 = noiseField(S, 24, 3, 72);
  const R = rng(73);
  const g = fillPixels(c, (x, y, i) => {
    const v = n[i], w = n2[i];
    return [clamp255(48 + v * 28 + w * 10), clamp255(62 + v * 30 + w * 10), clamp255(28 + v * 12)];
  });
  // blades
  for (let k = 0; k < 40000; k++) {
    const x = R() * S, y = R() * S;
    const l = 4 + R() * 9, a = -Math.PI / 2 + (R() - 0.5) * 1.6;
    const t = R();
    const col = t < 0.45 ? [42 + R() * 24, 60 + R() * 26, 24 + R() * 12] : t < 0.85 ? [68 + R() * 24, 84 + R() * 22, 38 + R() * 14] : [104 + R() * 28, 102 + R() * 20, 58 + R() * 18];
    g.strokeStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${0.55 + R() * 0.4})`;
    g.lineWidth = 1 + R() * 1.2;
    const ex = Math.cos(a) * l, ey = Math.sin(a) * l;
    wrapDraw(S, S, x, y, 14, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + ex, py + ey); g.stroke(); });
  }
  // clover / dry patches
  for (let k = 0; k < 40; k++) {
    const x = R() * S, y = R() * S, r = 10 + R() * 40, dry = R() < 0.4;
    wrapDraw(S, S, x, y, r, (px, py) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, dry ? 'rgba(140,130,70,0.22)' : 'rgba(40,80,25,0.22)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
  return toTex(c, 5);
}

export function turfTexture() {
  const S = 512, c = makeCanvas(S, S);
  const n = noiseField(S, 16, 3, 81), R = rng(82);
  fillPixels(c, (x, y, i) => {
    const stripe = Math.floor(x / (S / 2)) % 2 ? 1.07 : 0.94;
    const v = (0.9 + n[i] * 0.2 + (R() - 0.5) * 0.12) * stripe;
    return [clamp255(44 * v), clamp255(80 * v), clamp255(38 * v)];
  });
  return toTex(c, 10, 10);
}

export function speckleTexture(base, spread, seed, meters, cells = 16) {
  const S = 512, c = makeCanvas(S, S);
  const n = noiseField(S, cells, 4, seed), R = rng(seed + 1);
  fillPixels(c, (x, y, i) => {
    const k = 0.82 + n[i] * 0.36 + (R() - 0.5) * spread;
    return [clamp255(base[0] * k), clamp255(base[1] * k), clamp255(base[2] * k)];
  });
  return toTex(c, meters);
}

export function gravelTexture(seed = 91) {
  const S = 512, c = makeCanvas(S, S);
  const R = rng(seed);
  const g = fillPixels(c, () => { const v = 92 + R() * 30; return [v, v * 0.95, v * 0.88]; });
  for (let k = 0; k < 9000; k++) {
    const v = 60 + R() * 110, x = R() * S, y = R() * S, r = 1 + R() * 2.5;
    g.fillStyle = `rgb(${v | 0},${v * 0.96 | 0},${v * 0.9 | 0})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return toTex(c, 2);
}

export function waterNormalTexture() {
  const S = 512, c = makeCanvas(S, S);
  const n = noiseField(S, 8, 5, 101);
  const h = (x, y) => n[((y + S) % S) * S + ((x + S) % S)];
  fillPixels(c, (x, y) => {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 6, dy = (h(x, y + 1) - h(x, y - 1)) * 6;
    const L = Math.hypot(dx, dy, 1);
    return [clamp255((-dx / L * 0.5 + 0.5) * 255), clamp255((-dy / L * 0.5 + 0.5) * 255), clamp255((1 / L * 0.5 + 0.5) * 255)];
  });
  return toTex(c, 14, 14, { srgb: false });
}

export function baseLandTexture() {
  // muted urban ground: worn grass, dirt and gravel blend
  const S = 1024, c = makeCanvas(S, S);
  const n = noiseField(S, 6, 5, 111), m = noiseField(S, 3, 3, 112), R = rng(113);
  fillPixels(c, (x, y, i) => {
    const t = Math.min(1, Math.max(0, (m[i] - 0.35) * 2.2));
    const v = 0.85 + n[i] * 0.3 + (R() - 0.5) * 0.12;
    const gr = [88, 94, 66], di = [116, 110, 98];
    return [clamp255((gr[0] + (di[0] - gr[0]) * t) * v), clamp255((gr[1] + (di[1] - gr[1]) * t) * v), clamp255((gr[2] + (di[2] - gr[2]) * t) * v)];
  });
  return toTex(c, 24);
}

export function macroTexture() {
  const S = 256, c = makeCanvas(S, S);
  const n = noiseField(S, 4, 4, 121);
  fillPixels(c, (x, y, i) => { const v = clamp255(n[i] * 255); return [v, v, v]; });
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** atlas: left half = manhole cover (circle), right half = storm drain grate */
export function decalTexture() {
  const c = makeCanvas(256, 128), g = c.getContext('2d');
  const R = rng(201);
  // manhole
  g.fillStyle = '#2c2a28'; g.fillRect(0, 0, 128, 128);
  g.save(); g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#3a3734'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#262422'; g.lineWidth = 3;
  for (let k = -128; k < 128; k += 12) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k + 128, 0); g.lineTo(k, 128); g.stroke(); }
  g.restore();
  g.strokeStyle = '#4a4642'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#1e1c1a'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#4a4642'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillText('BOSTON', 64, 52); g.fillText('SEWER', 64, 84);
  // grate
  g.fillStyle = '#2a2826'; g.fillRect(128, 0, 128, 128);
  g.fillStyle = '#45413d'; g.fillRect(134, 10, 116, 108);
  g.fillStyle = '#0c0b0a';
  for (let k = 0; k < 9; k++) g.fillRect(140 + k * 12.5, 18, 6, 92);
  // grime
  for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(0,0,0,${R() * 0.25})`; g.fillRect(R() * 256, R() * 128, 2, 2); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
