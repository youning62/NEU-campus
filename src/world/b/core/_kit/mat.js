// Region `core` shared materials & procedural textures (owned by the core region lead).
// Everything is cached at module level so all core buildings share textures/materials.
//   brick(hex, opts)  stone(hex, opts)  precast(hex, opts)  metal(hex, opts)  flat(hex, opts)  roof(hex)
//   GLASS (window atlas, see WIN below)  -> one shared material, night-lit via emissive map.
import * as THREE from 'three';
import { canvasTexture, rng, hashStr } from '../../../../core/util.js';

const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

function noise(g, w, h, amt, seed, size = 1) {
  const r = rng(seed);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const v = (r() - 0.5) * amt;
    for (let yy = 0; yy < size && y + yy < h; yy++) for (let xx = 0; xx < size && x + xx < w; xx++) {
      const i = ((y + yy) * w + x + xx) * 4;
      d[i] += v; d[i + 1] += v; d[i + 2] += v;
    }
  }
  g.putImageData(img, 0, 0);
}
const hex = (c) => '#' + c.getHexString();

// ---------------------------------------------------------------- brick
// 512 px = 2.4 m; modular brick 203 x 57 mm + 10 mm joint (3 courses = 0.2 m)
const BRICK_M = 2.4;
/** brick material. opts: mortar (hex), vary (0..1 per-brick tone variance), bond 'running'|'common' (header course every 6th), stack */
export function brick(base, { mortar = null, vary = 0.12, bond = 'running', rough = 0.88, bumpy = true } = {}) {
  const key = `brick:${base}:${mortar}:${vary}:${bond}`;
  return once(key, () => {
    const col = new THREE.Color(base);
    const mort = mortar ? new THREE.Color(mortar) : col.clone().lerp(new THREE.Color('#c9c3b6'), 0.55);
    const seed = hashStr(key);
    const W = 512, px = W / BRICK_M;
    const ch = px * 0.0667, rows = Math.round(W / ch), chh = W / rows;
    const cw = px * 0.213, cols = Math.round(W / cw), cww = W / cols;
    const r = rng(seed);
    const bricks = [];
    for (let y = 0; y < rows; y++) {
      const header = bond === 'common' && y % 6 === 5;
      const bw = header ? cww / 2 : cww;
      const off = bond === 'stack' ? 0 : (y % 2 ? bw / 2 : 0);
      const n = Math.round(W / bw);
      for (let x = -1; x < n; x++) bricks.push({ x: x * bw + off, y: y * chh, w: bw, h: chh, v: r(), v2: r(), v3: r() });
    }
    const jw = Math.max(1.4, px * 0.010), jh = Math.max(1.4, px * 0.010);
    const map = canvasTexture(W, W, (g) => {
      g.fillStyle = hex(mort); g.fillRect(0, 0, W, W);
      for (const b of bricks) {
        const c = col.clone().multiplyScalar(1 + (b.v - 0.5) * vary * 2 - (b.v2 > 0.95 ? 0.12 : 0));
        const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h + (b.v3 - 0.5) * 0.015, hsl.s * (0.92 + b.v3 * 0.16), hsl.l);
        g.fillStyle = hex(c);
        g.fillRect(b.x + jw / 2, b.y + jh / 2, b.w - jw, b.h - jh);
      }
      noise(g, W, W, 14, seed + 3);
    }, { repeat: [1 / BRICK_M, 1 / BRICK_M] });
    let bump = null;
    if (bumpy) bump = once('brickbump:' + bond, () => canvasTexture(W, W, (g) => {
      g.fillStyle = '#303030'; g.fillRect(0, 0, W, W);
      g.fillStyle = '#d8d8d8';
      for (const b of bricks) g.fillRect(b.x + jw / 2, b.y + jh / 2, b.w - jw, b.h - jh);
    }, { repeat: [1 / BRICK_M, 1 / BRICK_M], srgb: false }));
    return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.6, roughness: rough, metalness: 0, name: key });
  });
}

// ---------------------------------------------------------------- dressed stone / limestone / granite
export function stone(base, { bw = 1.5, bh = 0.6, joint = null, speck = 0, rough = 0.82, sizeM = 3, vary = 0.06 } = {}) {
  const key = `stone:${base}:${bw}:${bh}:${speck}:${joint}`;
  return once(key, () => {
    const seed = hashStr(key), r = rng(seed);
    const c0 = new THREE.Color(base);
    const jc = joint ? joint : hex(c0.clone().multiplyScalar(0.8));
    const map = canvasTexture(512, 512, (g) => {
      g.fillStyle = jc; g.fillRect(0, 0, 512, 512);
      const rows = Math.max(1, Math.round(sizeM / bh)), cols = Math.max(1, Math.round(sizeM / bw));
      const rh = 512 / rows, cw = 512 / cols;
      for (let y = 0; y < rows; y++) for (let x = -1; x < cols + 1; x++) {
        const c = c0.clone().multiplyScalar(1 + (r() - 0.5) * vary * 2);
        g.fillStyle = hex(c);
        const off = y % 2 ? cw / 2 : 0;
        g.fillRect(x * cw + off + 1.2, y * rh + 1.2, cw - 2.4, rh - 2.4);
      }
      noise(g, 512, 512, 10, seed + 1);
      for (let i = 0; i < 6000 * speck; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(20,20,20,0.35)' : 'rgba(255,255,255,0.3)';
        g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
      }
    }, { repeat: [1 / sizeM, 1 / sizeM] });
    return new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, name: key });
  });
}

/** smooth precast concrete / cast stone panels (joints every pw x ph metres) */
export function precast(base, { pw = 3, ph = 1.2, rough = 0.85 } = {}) {
  return stone(base, { bw: pw, bh: ph, sizeM: Math.max(pw, ph) * 2, vary: 0.025, rough, joint: hex(new THREE.Color(base).multiplyScalar(0.86)) });
}

/** plain coloured material (metal panels, coping, frames, canopies, doors) */
export function metal(base, { rough = 0.45, metalness = 0.55 } = {}) {
  const key = `metal:${base}:${rough}:${metalness}`;
  return once(key, () => new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness, name: key }));
}
export function flat(base, { rough = 0.9, side = THREE.FrontSide } = {}) {
  const key = `flat:${base}:${rough}:${side}`;
  return once(key, () => new THREE.MeshStandardMaterial({ color: base, roughness: rough, metalness: 0, side, name: key }));
}
/** membrane / gravel roof */
export function roof(base = '#8a8984') {
  const key = `roof:${base}`;
  return once(key, () => {
    const map = canvasTexture(256, 256, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      noise(g, 256, 256, 18, 9, 2);
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
      for (let x = 0; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    }, { repeat: [1 / 8, 1 / 8] });
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95, name: key });
  });
}

// ---------------------------------------------------------------- window atlas
// 1024 x 1024; 16 x 8 cells of 64 x 128 (each drawn at 128 x 128 and squeezed horizontally). Rows 0-3 = 64 window
// types (lit at night), rows 4-7 = same types unlit. Append new types at the END (order = atlas slot).
// Each type: { c: columns, r: rows, frame: hex, fw: frame px, mw: mullion px, glass: 'sky'|'grey'|'green'|'dark'|'blue',
//              tr: transom fraction (top row height) , door: true (bottom panel/handles), louver: true, panel: hex (opaque) }
export const WIN = {
  steel3x5: { c: 3, r: 5, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },      // 1930s steel sash (Ell/Richards/Hayden...)
  steel3x4: { c: 3, r: 4, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },
  steel2x4: { c: 2, r: 4, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },
  steel4x5: { c: 4, r: 5, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },
  steel3x3: { c: 3, r: 3, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },
  steel2x3: { c: 2, r: 3, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },
  alu1x2: { c: 1, r: 2, frame: '#3a3a38', fw: 8, mw: 5, glass: 'grey', tr: 0.33 },   // modern replacement, dark bronze
  alu2x2: { c: 2, r: 2, frame: '#3a3a38', fw: 8, mw: 5, glass: 'grey', tr: 0.33 },
  alu1x1: { c: 1, r: 1, frame: '#3a3a38', fw: 8, mw: 5, glass: 'grey' },
  alu2x1: { c: 2, r: 1, frame: '#3a3a38', fw: 8, mw: 5, glass: 'grey' },
  alu3x2: { c: 3, r: 2, frame: '#3a3a38', fw: 8, mw: 5, glass: 'grey', tr: 0.3 },
  white1x2: { c: 1, r: 2, frame: '#e6e4de', fw: 9, mw: 6, glass: 'sky' },          // double hung white
  white2x2: { c: 2, r: 2, frame: '#e6e4de', fw: 9, mw: 6, glass: 'sky' },
  silver1x1: { c: 1, r: 1, frame: '#a9adb0', fw: 6, mw: 4, glass: 'blue' },        // curtain wall
  silver2x2: { c: 2, r: 2, frame: '#a9adb0', fw: 5, mw: 4, glass: 'blue' },
  silver1x3: { c: 1, r: 3, frame: '#a9adb0', fw: 5, mw: 4, glass: 'blue' },
  green1x1: { c: 1, r: 1, frame: '#5b6b66', fw: 6, mw: 4, glass: 'green' },
  green2x2: { c: 2, r: 2, frame: '#5b6b66', fw: 5, mw: 4, glass: 'green' },
  dark1x1: { c: 1, r: 1, frame: '#202020', fw: 5, mw: 4, glass: 'dark' },
  black2x2: { c: 2, r: 2, frame: '#1e1f20', fw: 6, mw: 5, glass: 'grey', tr: 0.3 },
  door2: { c: 2, r: 2, frame: '#2e2f30', fw: 8, mw: 8, glass: 'grey', tr: 0.24, door: true },   // double glass door + transom
  door1: { c: 1, r: 2, frame: '#2e2f30', fw: 8, mw: 8, glass: 'grey', tr: 0.24, door: true },
  doorBronze2: { c: 2, r: 2, frame: '#5a4a35', fw: 9, mw: 9, glass: 'grey', tr: 0.26, door: true },
  doorWood2: { c: 2, r: 1, frame: '#4a3020', fw: 10, mw: 8, glass: 'panel', panel: '#5a3a24', door: true },
  storeAlu: { c: 3, r: 2, frame: '#7d8185', fw: 6, mw: 5, glass: 'grey', tr: 0.22 },
  louver: { c: 1, r: 1, frame: '#55575a', fw: 6, mw: 0, glass: 'panel', panel: '#6a6c6e', louver: true },
  spandrelDark: { c: 1, r: 1, frame: '#2a2c2e', fw: 3, mw: 0, glass: 'panel', panel: '#3a3e42' },
  spandrelGrey: { c: 1, r: 1, frame: '#55595d', fw: 3, mw: 0, glass: 'panel', panel: '#6d7277' },
  steel4x3: { c: 4, r: 3, frame: '#4d5660', fw: 7, mw: 3, glass: 'sky' },
  bronze1x3: { c: 1, r: 3, frame: '#4a3d2e', fw: 7, mw: 5, glass: 'grey' },
  bronze2x1: { c: 2, r: 1, frame: '#4a3d2e', fw: 7, mw: 5, glass: 'grey' },
  bronze1x1: { c: 1, r: 1, frame: '#4a3d2e', fw: 7, mw: 5, glass: 'grey' },
  // light-grey painted steel sash (Ell Hall & the 1930s-50s NEU group as they read today), frame #a3a8ad
  steelL2x5: { c: 2, r: 5, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL3x5: { c: 3, r: 5, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL3x6: { c: 3, r: 6, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL2x4: { c: 2, r: 4, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL3x4: { c: 3, r: 4, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL3x3: { c: 3, r: 3, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL2x3: { c: 2, r: 3, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL4x5: { c: 4, r: 5, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL2x2: { c: 2, r: 2, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  steelL3x2: { c: 3, r: 2, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'sky' },
  white3x2: { c: 3, r: 2, frame: '#e6e4de', fw: 9, mw: 6, glass: 'sky' },
  white2x3: { c: 2, r: 3, frame: '#e6e4de', fw: 9, mw: 6, glass: 'sky' },
  black1x1: { c: 1, r: 1, frame: '#1e1f20', fw: 6, mw: 5, glass: 'grey' },
  black1x2: { c: 1, r: 2, frame: '#1e1f20', fw: 6, mw: 5, glass: 'grey', tr: 0.3 },
  black3x1: { c: 3, r: 1, frame: '#1e1f20', fw: 6, mw: 5, glass: 'grey' },
  // bright sky-reflecting glass (sunny-side facades that read light in photos), white / light frames
  whiteB2x2: { c: 2, r: 2, frame: '#eceae5', fw: 8, mw: 6, glass: 'bright' },
  whiteB1x2: { c: 1, r: 2, frame: '#eceae5', fw: 8, mw: 6, glass: 'bright' },
  whiteB2x3: { c: 2, r: 3, frame: '#eceae5', fw: 8, mw: 6, glass: 'bright' },
  whiteB3x2: { c: 3, r: 2, frame: '#eceae5', fw: 8, mw: 6, glass: 'bright' },
  whiteB1x1: { c: 1, r: 1, frame: '#eceae5', fw: 8, mw: 6, glass: 'bright' },
  steelB3x5: { c: 3, r: 5, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'bright' },
  steelB2x5: { c: 2, r: 5, frame: '#a3a8ad', fw: 7, mw: 4, glass: 'bright' },
  panelPale: { c: 1, r: 1, frame: '#eceae5', fw: 6, mw: 0, glass: 'panel', panel: '#b9cfcf' },   // pale translucent/opaque spandrel glass
  // blue reflective glass in dark navy frames (Egan / 1990s-2000s NEU precast group)
  navy1x1: { c: 1, r: 1, frame: '#1d2733', fw: 6, mw: 4, glass: 'reflect' },
  navy1x2: { c: 1, r: 2, frame: '#1d2733', fw: 6, mw: 4, glass: 'reflect', tr: 0.3 },
  navy3x2: { c: 3, r: 2, frame: '#1d2733', fw: 5, mw: 4, glass: 'reflect', tr: 0.3 },
  navyDoor2: { c: 2, r: 2, frame: '#1d2733', fw: 8, mw: 8, glass: 'reflect', tr: 0.22, door: true },
};
const WIN_KEYS = Object.keys(WIN);
if (WIN_KEYS.length > 64) throw new Error('core kit: too many window types');

/** UV rect of a window type: [u0, v0, u1, v1]; lit=false -> unlit copy */
export function winUV(type, lit = true) {
  let i = WIN_KEYS.indexOf(type);
  if (i < 0) i = 0;
  const c = i % 16, r = Math.floor(i / 16) + (lit ? 0 : 4);
  const pu = 0.002, pv = 0.0015;
  return [c / 16 + pu, 1 - (r + 1) / 8 + pv, (c + 1) / 16 - pu, 1 - r / 8 - pv];
}

const GLASS = {
  sky: ['#aab4bb', '#6d777e', '#3b4146'],   // neutral: reflection of sky/buildings over a dark interior
  grey: ['#9aa6ae', '#5f6b74', '#323a41'],
  blue: ['#a8c2d6', '#6c8aa3', '#34495c'],
  green: ['#a9c3bb', '#6f8d86', '#38504b'],
  dark: ['#5d666d', '#353c42', '#1d2226'],
  bright: ['#c9d6df', '#8fa3b1', '#5e707c'],
  reflect: ['#b2cee4', '#7098bc', '#486c90'],  // reflective blue (sky mirror)
};

function drawCell(g, x0, y0, S, T, lit, r) {
  const fw = T.fw, mw = T.mw;
  g.fillStyle = T.frame; g.fillRect(x0, y0, S, S);
  const inner = [x0 + fw, y0 + fw, S - 2 * fw, S - 2 * fw];
  // row heights (top transom optional)
  const rowsH = [];
  if (T.tr) { rowsH.push(T.tr); for (let k = 1; k < T.r; k++) rowsH.push((1 - T.tr) / (T.r - 1)); }
  else for (let k = 0; k < T.r; k++) rowsH.push(1 / T.r);
  let yy = inner[1];
  for (let rr = 0; rr < T.r; rr++) {
    const hh = rowsH[rr] * inner[3];
    for (let cc = 0; cc < T.c; cc++) {
      const pw = inner[2] / T.c;
      const px = inner[0] + cc * pw + (cc ? mw / 2 : 0), py = yy + (rr ? mw / 2 : 0);
      const w = pw - (cc ? mw / 2 : 0) - (cc < T.c - 1 ? mw / 2 : 0);
      const h = hh - (rr ? mw / 2 : 0) - (rr < T.r - 1 ? mw / 2 : 0);
      if (T.glass === 'panel') {
        g.fillStyle = lit === null ? T.panel : '#000';
        g.fillRect(px, py, w, h);
        if (T.louver && lit === null) {
          g.fillStyle = 'rgba(0,0,0,0.35)';
          for (let k = 0; k < h; k += 6) g.fillRect(px, py + k, w, 2.5);
        }
        if (T.door && lit === null) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px + w * 0.15, py + h * 0.1, w * 0.7, h * 0.35); g.fillRect(px + w * 0.15, py + h * 0.55, w * 0.7, h * 0.35); }
        continue;
      }
      if (lit === null) {
        const c = GLASS[T.glass] || GLASS.sky;
        // mostly flat pane (reflection of sky/buildings), slight per-pane tone; whole-window variation comes from lit/unlit halves
        const t = r();
        // per-pane tone variance: moderate for punched sash, small for curtain-wall glass (big panes -> patchwork otherwise)
        const varAmt = (T.glass === 'blue' || T.glass === 'green' || T.glass === 'dark' || T.glass === 'reflect') ? 0.25 : 0.6;
        const base = new THREE.Color(c[1]).lerp(new THREE.Color(t < 0.5 ? c[0] : c[2]), Math.abs(t - 0.5) * varAmt);
        g.fillStyle = hex(base); g.fillRect(px, py, w, h);
        // interior variety (photos mix bright reflections, dark open interiors and cream/yellow blinds)
        if (T.glass === 'sky' || T.glass === 'bright' || T.glass === 'grey') {
          const q = r();
          // subtle: at campus viewing distances big contrasts read as black/yellow patches
          if (q < 0.08) { g.fillStyle = 'rgba(28,32,35,0.45)'; g.fillRect(px, py, w, h); }
          else if (q < 0.20) { g.fillStyle = r() < 0.4 ? 'rgba(222,212,178,0.42)' : 'rgba(232,229,218,0.42)'; g.fillRect(px, py, w, h * (0.3 + r() * 0.6)); }
        } else if (r() < 0.12) { g.fillStyle = 'rgba(225,222,210,0.12)'; g.fillRect(px, py, w, h * (0.2 + r() * 0.6)); }
      } else {
        if (lit) {
          const v = 0.55 + r() * 0.45;
          g.fillStyle = `rgb(${Math.round(255 * v)},${Math.round(214 * v)},${Math.round(150 * v)})`;
        } else g.fillStyle = '#000';
        g.fillRect(px, py, w, h);
      }
    }
    yy += hh;
  }
  if (T.door && T.glass !== 'panel' && lit === null) {
    // push bars
    g.fillStyle = '#b8b8b8';
    const by = y0 + S * 0.62;
    for (let cc = 0; cc < T.c; cc++) { const pw = inner[2] / T.c; g.fillRect(inner[0] + cc * pw + pw * 0.15, by, pw * 0.7, 3); }
  }
}

export const GLASS_MAT = () => once('glassAtlas', () => {
  const S = 128;
  const tmp = document.createElement('canvas'); tmp.width = S; tmp.height = S;
  const tg = tmp.getContext('2d');
  const cell = (g, k, col, row, lit, r) => { tg.clearRect(0, 0, S, S); drawCell(tg, 0, 0, S, WIN[k], lit, r); g.drawImage(tmp, 0, 0, S, S, col * 64, row * S, 64, S); };
  const map = canvasTexture(1024, 1024, (g) => {
    const r = rng(77);
    for (let half = 0; half < 2; half++) WIN_KEYS.forEach((k, i) => cell(g, k, i % 16, Math.floor(i / 16) + half * 4, null, r));
  }, { anisotropy: 8 });
  const emi = canvasTexture(1024, 1024, (g) => {
    const r = rng(78);
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    WIN_KEYS.forEach((k, i) => cell(g, k, i % 16, Math.floor(i / 16), true, r));
  });
  return new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.18, metalness: 0.35, name: 'core-glass' });
});

// ---------------------------------------------------------------- night binding
const bound = new WeakSet();
const nightMats = new Set();
/** register a material whose emissiveIntensity = base + night * k */
export function nightLit(mat, k = 1, base = 0) { mat.userData.night = { k, base }; nightMats.add(mat); return mat; }
export function bindNight(ctx) {
  if (bound.has(ctx)) return;
  bound.add(ctx);
  nightLit(GLASS_MAT(), 0.95, 0);
  ctx.time.onChange((t) => {
    for (const m of nightMats) m.emissiveIntensity = m.userData.night.base + t.night * m.userData.night.k;
  });
}
