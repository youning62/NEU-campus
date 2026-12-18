// Procedural textures for storefronts: packed sign atlases, interior atlas, awning fabric atlas.
import * as THREE from 'three';
import { rng } from '../../core/util.js';

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ---------------------------------------------------------------- sign atlas (shelf packer, multiple pages)
export class SignAtlas {
  constructor(size = 2048) { this.size = size; this.pages = []; this.newPage(); }
  newPage() {
    const c = mkCanvas(this.size, this.size);
    const g = c.getContext('2d');
    g.fillStyle = '#222'; g.fillRect(0, 0, this.size, this.size);
    this.cur = { c, g, x: 0, y: 0, rowH: 0, idx: this.pages.length };
    this.pages.push(this.cur);
  }
  /** reserve w x h px; returns {page, x, y, w, h, uv:[u0,v0,u1,v1]} */
  alloc(w, h) {
    w = Math.min(Math.ceil(w), this.size - 4); h = Math.ceil(h);
    let p = this.cur;
    if (p.x + w + 2 > this.size) { p.x = 0; p.y += p.rowH + 2; p.rowH = 0; }
    if (p.y + h + 2 > this.size) { this.newPage(); p = this.cur; }
    const r = { page: p.idx, g: p.g, x: p.x + 1, y: p.y + 1, w, h };
    p.x += w + 2; p.rowH = Math.max(p.rowH, h);
    const S = this.size, e = 0.5; // half-texel inset
    r.uv = [(r.x + e) / S, 1 - (r.y + h - e) / S, (r.x + w - e) / S, 1 - (r.y + e) / S];
    return r;
  }
  textures() { return this.pages.map((p) => toTex(p.c)); }
}

function fitFont(g, text, font, weight, maxW, maxH) {
  let size = maxH;
  g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(text).width;
  if (w > maxW) size = Math.max(8, size * maxW / w);
  g.font = `${weight} ${Math.floor(size)}px ${font}`;
  return size;
}

function heart(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath();
  g.moveTo(x, y + s * 0.3);
  g.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
  g.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  g.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  g.fill();
}

/** draw a fascia sign (background + text) into atlas rect r */
export function drawFascia(r, st, { mode = 'fascia' } = {}) {
  const { g, x, y, w, h } = r;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  const rr = rng(st.text + mode);
  // background
  g.fillStyle = st.bg; g.fillRect(x, y, w, h);
  if (mode === 'fascia') {
    // subtle panel shading + trim lines
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(0.5, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = grd; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y, w, Math.max(1, h * 0.04)); g.fillRect(x, y + h - Math.max(1, h * 0.04), w, Math.max(1, h * 0.04));
  }
  let tx = x + w / 2, avail = w * 0.86;
  if (st.stripes) { // 7-Eleven / BofA style bands at the bottom
    const n = st.stripes.length, bh = h * 0.09;
    st.stripes.forEach((c, i) => { g.fillStyle = c; g.fillRect(x, y + h - bh * (n - i) - h * 0.04, w, bh * 0.85); });
  }
  if (st.checker && mode === 'fascia') {
    const s = h / 4;
    for (let i = 0; i * s < w; i++) for (let j = 0; j < 1; j++) { g.fillStyle = (i % 2) ? '#c8102e' : '#fff'; g.fillRect(x + i * s, y + h - s * 0.6, s, s * 0.6); }
  }
  if (st.heart) { heart(g, x + h * 0.55, y + h * 0.22, h * 0.56, st.fg); tx += h * 0.35; avail -= h * 0.9; }
  const text = st.text;
  const mh = mode === 'blade' ? h * 0.42 : mode === 'valance' ? h * 0.62 : h * 0.56;
  const lines = mode === 'blade' ? splitLines(text) : [text];
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = Infinity;
  for (const L of lines) size = Math.min(size, fitFont(g, L, st.font, st.weight, avail, lines.length > 1 ? mh * 0.8 : mh));
  g.font = `${st.weight} ${Math.floor(size)}px ${st.font}`;
  const lh = size * 1.05;
  const y0 = y + h / 2 - (lh * (lines.length - 1)) / 2 + (st.stripes && mode === 'fascia' ? -h * 0.1 : 0) + size * 0.04;
  lines.forEach((L, i) => {
    const yy = y0 + i * lh;
    if (st.fg2 && mode !== 'valance') {
      // two-tone (Dunkin', Subway): color first half / second half
      const half = Math.ceil(L.length / 2);
      const a = L.slice(0, half), b = L.slice(half);
      const wa = g.measureText(a).width, wb = g.measureText(b).width;
      g.textAlign = 'left';
      g.fillStyle = st.fg; g.fillText(a, tx - (wa + wb) / 2, yy);
      g.fillStyle = st.fg2; g.fillText(b, tx - (wa + wb) / 2 + wa, yy);
      g.textAlign = 'center';
    } else {
      if (mode === 'fascia' && rr() < 0.5 && luminance(st.bg) < 0.3) { g.shadowColor = st.fg; g.shadowBlur = h * 0.06; }
      g.fillStyle = st.fg; g.fillText(L, tx, yy);
      g.shadowBlur = 0;
    }
  });
  if (mode === 'blade') { // border
    g.strokeStyle = st.fg; g.lineWidth = Math.max(2, h * 0.04); g.strokeRect(x + h * 0.07, y + h * 0.07, w - h * 0.14, h - h * 0.14);
  }
  g.restore();
}

function splitLines(text) {
  const words = text.split(/\s+/);
  if (words.length < 2 || text.length < 9) return [text];
  if (words.length === 2) return words;
  // balance into 2-3 lines
  const n = text.length > 22 ? 3 : 2, target = text.length / n, out = [];
  let cur = '';
  for (const wd of words) {
    if (cur && (cur.length + wd.length) > target * 1.15 && out.length < n - 1) { out.push(cur); cur = wd; }
    else cur = cur ? cur + ' ' + wd : wd;
  }
  out.push(cur);
  return out;
}
function luminance(hex) {
  const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

// ---------------------------------------------------------------- awning fabric atlas
// 18 swatches (6 cols x 3 rows), each 170 x 340 px. [base, stripe | null]
export const AWNINGS = [
  ['#1f4a33', null], ['#6e1a26', null], ['#1a2b52', null], ['#151515', null], ['#c8102e', null], ['#1f4a33', '#efe9dc'],
  ['#b5121b', '#f2efe8'], ['#2a4f8c', '#f1eee6'], ['#c46a1d', null], ['#7b6a4d', null], ['#d98aa6', '#fff6f0'], ['#3b6e6a', null],
  ['#e8a21a', '#c8102e'], ['#2a4f8c', null], ['#5a2b5e', null], ['#4b4b4b', '#d8d2c4'], ['#ff671f', '#da1884'], ['#2d6b3a', null],
];
export function awningAtlas() {
  const cols = 6, rows = 3, sw = 170, sh = 340;
  const c = mkCanvas(cols * sw, rows * sh), g = c.getContext('2d');
  const r = rng(77);
  const uvs = [];
  AWNINGS.forEach(([base, stripe], i) => {
    const x = (i % cols) * sw, y = Math.floor(i / cols) * sh;
    g.fillStyle = base; g.fillRect(x, y, sw, sh);
    if (stripe) {
      const n = 14, s = sw / n;
      g.fillStyle = stripe;
      for (let k = 1; k < n; k += 2) g.fillRect(x + k * s, y, s, sh);
    }
    // weave noise + soft vertical sag shading
    for (let k = 0; k < 900; k++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + r() * 0.05})`;
      g.fillRect(x + r() * sw, y + r() * sh, 1 + r() * 2, 1);
    }
    const grd = g.createLinearGradient(0, y, 0, y + sh);
    grd.addColorStop(0, 'rgba(0,0,0,0.18)'); grd.addColorStop(0.75, 'rgba(255,255,255,0.05)'); grd.addColorStop(0.78, 'rgba(0,0,0,0.25)'); grd.addColorStop(1, 'rgba(0,0,0,0.05)');
    g.fillStyle = grd; g.fillRect(x, y, sw, sh);
    // scalloped/straight valance edge marker line at 78%
    const W = cols * sw, H = rows * sh, e = 1;
    uvs.push({ u0: (x + e) / W, u1: (x + sw - e) / W, v0: 1 - (y + sh - e) / H, v1: 1 - (y + e) / H, vSplit: 1 - (y + sh * 0.78) / H });
  });
  return { texture: toTex(c), uvs };
}

// ---------------------------------------------------------------- interior atlas (4x4 tiles of 512)
const T = 512;
function drawRoom(g, x, y, r, { wall = '#efe6d8', floor = '#8a6a4a', ceil = '#f5f0e6', light = 'rgba(255,240,210,0.0)', lamps = 'pendant', lampCol = '#ffe2a8' } = {}) {
  // one-point perspective box: back wall rect, floor, ceiling, side walls
  const bx0 = x + T * 0.12, bx1 = x + T * 0.88, by0 = y + T * 0.16, by1 = y + T * 0.72;
  g.fillStyle = ceil; g.fillRect(x, y, T, T);
  g.fillStyle = shadeHex(wall, 0.82);
  g.beginPath(); g.moveTo(x, y); g.lineTo(bx0, by0); g.lineTo(bx0, by1); g.lineTo(x, y + T); g.fill();
  g.beginPath(); g.moveTo(x + T, y); g.lineTo(bx1, by0); g.lineTo(bx1, by1); g.lineTo(x + T, y + T); g.fill();
  g.fillStyle = floor;
  g.beginPath(); g.moveTo(x, y + T); g.lineTo(bx0, by1); g.lineTo(bx1, by1); g.lineTo(x + T, y + T); g.fill();
  // floor tiles lines
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
  for (let k = 1; k < 8; k++) { const f = k / 8; g.beginPath(); g.moveTo(bx0 + (bx1 - bx0) * f, by1); g.lineTo(x + T * f, y + T); g.stroke(); }
  g.fillStyle = wall; g.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
  // ceiling grid / lights
  if (lamps === 'pendant') {
    for (let k = 0; k < 4; k++) {
      const lx = x + T * (0.2 + k * 0.2), ly = y + T * 0.22;
      g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, y); g.lineTo(lx, ly); g.stroke();
      const rg = g.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, 60);
      rg.addColorStop(0, 'rgba(255,230,170,0.9)'); rg.addColorStop(1, 'rgba(255,230,170,0)');
      g.fillStyle = rg; g.fillRect(lx - 60, ly - 50, 120, 120);
      g.fillStyle = '#1b1b1b'; g.beginPath(); g.moveTo(lx - 14, ly + 10); g.lineTo(lx + 14, ly + 10); g.lineTo(lx + 6, ly - 4); g.lineTo(lx - 6, ly - 4); g.fill();
      g.fillStyle = lampCol; g.fillRect(lx - 10, ly + 9, 20, 4);
    }
  } else if (lamps === 'panel') {
    g.fillStyle = '#ffffff';
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) {
      const f = 0.25 + k * 0.25, jj = 0.04 + j * 0.06;
      g.fillRect(x + T * f - 40 + (f - 0.5) * 20, y + T * jj, 80, 10);
    }
  }
  if (light) { g.fillStyle = light; g.fillRect(x, y, T, T); }
  return { bx0, bx1, by0, by1 };
}
function shadeHex(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }
function shelfRow(g, x0, x1, ytop, ybot, r, colors) {
  g.fillStyle = '#d9d9d9'; g.fillRect(x0, ytop, x1 - x0, ybot - ytop);
  const n = 5, sh = (ybot - ytop) / n;
  for (let k = 0; k < n; k++) {
    const yy = ytop + k * sh;
    let xx = x0 + 2;
    while (xx < x1 - 4) {
      const w = 5 + r() * 12, h = sh * (0.45 + r() * 0.45);
      g.fillStyle = colors[Math.floor(r() * colors.length)];
      g.fillRect(xx, yy + sh - h - 3, Math.min(w, x1 - xx - 2), h);
      xx += w + 1;
    }
    g.fillStyle = '#9a9a9a'; g.fillRect(x0, yy + sh - 3, x1 - x0, 3);
  }
}
function person(g, x, y, s, r) {
  const shirt = ['#2b3a55', '#7a2e2e', '#333', '#4f6d3a', '#c9c2b0', '#6a4b7a'][Math.floor(r() * 6)];
  g.fillStyle = shirt; g.beginPath(); g.ellipse(x, y + s * 0.55, s * 0.22, s * 0.32, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = ['#e0b896', '#8d5a3b', '#c58c64', '#f1d0b5'][Math.floor(r() * 4)];
  g.beginPath(); g.arc(x, y + s * 0.12, s * 0.12, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2a1d16'; g.beginPath(); g.arc(x, y + s * 0.08, s * 0.12, Math.PI, 0); g.fill();
}
function tables(g, B, r, top = '#6b4a2f', chair = '#2a2a2a', n = 3) {
  for (let row = 0; row < 2; row++) for (let k = 0; k < n; k++) {
    const f = (k + 0.5) / n, sc = row ? 1.25 : 0.9;
    const tx = B.bx0 + (B.bx1 - B.bx0) * f + (row ? (f - 0.5) * 120 : 0), ty = row ? B.by1 + 120 : B.by1 + 30;
    if (r() < 0.6) person(g, tx + 26 * sc, ty - 60 * sc, 70 * sc, r);
    g.fillStyle = chair; g.fillRect(tx - 34 * sc, ty - 30 * sc, 10 * sc, 44 * sc); g.fillRect(tx + 24 * sc, ty - 30 * sc, 10 * sc, 44 * sc);
    g.fillStyle = top; g.beginPath(); g.ellipse(tx, ty - 8 * sc, 30 * sc, 8 * sc, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#222'; g.fillRect(tx - 2 * sc, ty - 8 * sc, 4 * sc, 32 * sc);
  }
}
function counter(g, B, col = '#4a3426', topCol = '#d8d2c8', h = 70) {
  const y = B.by1 - 4;
  g.fillStyle = col; g.fillRect(B.bx0 + 10, y - h, B.bx1 - B.bx0 - 20, h);
  g.fillStyle = topCol; g.fillRect(B.bx0 + 4, y - h - 6, B.bx1 - B.bx0 - 8, 8);
}
function menuBoards(g, B, n, bg = '#141414', fg = '#f4f0e6') {
  const w = (B.bx1 - B.bx0 - 40) / n;
  for (let k = 0; k < n; k++) {
    const x = B.bx0 + 20 + k * w;
    g.fillStyle = bg; g.fillRect(x + 4, B.by0 + 18, w - 8, 70);
    g.fillStyle = fg;
    for (let l = 0; l < 6; l++) g.fillRect(x + 12, B.by0 + 28 + l * 10, (w - 30) * (0.5 + ((k * 7 + l * 3) % 5) / 10), 3);
  }
}

export function interiorAtlas() {
  const S = T * 4, c = mkCanvas(S, S), g = c.getContext('2d');
  const r = rng(4242);
  const prod = ['#d62d2d', '#f2c230', '#2e7dd1', '#3fa34d', '#f08a24', '#ffffff', '#8e44ad', '#1a1a1a', '#e85d9e', '#7ec8e3'];
  const tile = (i, fn) => { const x = (i % 4) * T, y = Math.floor(i / 4) * T; g.save(); g.beginPath(); g.rect(x, y, T, T); g.clip(); fn(x, y);
    // depth vignette: darker edges / floor front, warm light pool in the middle
    const vg = g.createRadialGradient(x + T / 2, y + T * 0.45, T * 0.15, x + T / 2, y + T * 0.5, T * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,8,6,0.55)');
    g.fillStyle = vg; g.fillRect(x, y, T, T);
    const fg = g.createLinearGradient(0, y + T * 0.75, 0, y + T);
    fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = fg; g.fillRect(x, y + T * 0.75, T, T * 0.25);
    g.restore(); };
  // 0 cafe
  tile(0, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#d9c4a5', floor: '#6b4a32' }); menuBoards(g, B, 3); counter(g, B, '#3e2a1e', '#cfc6b8', 80);
    g.fillStyle = '#9a9a9a'; g.fillRect(B.bx0 + 40, B.by1 - 120, 50, 36); g.fillStyle = '#c0c0c0'; g.fillRect(B.bx0 + 110, B.by1 - 110, 28, 26); tables(g, B, r, '#7a5532', '#1e1e1e', 3); });
  // 1 restaurant
  tile(1, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#7a2d26', floor: '#3e2a1f', ceil: '#2b1d17', lampCol: '#ffcf80' });
    for (let k = 0; k < 3; k++) { g.fillStyle = '#c9a66b'; g.fillRect(B.bx0 + 30 + k * 110, B.by0 + 40, 70, 50); g.fillStyle = '#4d6b7a'; g.fillRect(B.bx0 + 36 + k * 110, B.by0 + 46, 58, 38); }
    tables(g, B, r, '#f4f1ea', '#3a2414', 3); g.fillStyle = 'rgba(255,170,80,0.12)'; g.fillRect(x, y, T, T); });
  // 2 fast food
  tile(2, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#f2f2f2', floor: '#b8b0a4', lamps: 'panel' });
    menuBoards(g, B, 4, '#c8102e', '#ffffff'); counter(g, B, '#8b1a1a', '#e8e8e8', 85);
    for (let k = 0; k < 3; k++) person(g, B.bx0 + 80 + k * 110, B.by1 - 150, 70, r); tables(g, B, r, '#e8c33a', '#c8102e', 2); });
  // 3 shelves (convenience / market)
  tile(3, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#f4f4f0', floor: '#cfcac0', lamps: 'panel' });
    shelfRow(g, B.bx0, B.bx1, B.by0 + 40, B.by1, r, prod);
    shelfRow(g, x + 20, x + 210, B.by1 - 40, y + T - 20, r, prod); shelfRow(g, x + 300, x + 492, B.by1 - 40, y + T - 20, r, prod); });
  // 4 clothes
  tile(4, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#ffffff', floor: '#d8d0c4', lamps: 'panel' });
    for (let row = 0; row < 2; row++) { const yy = row ? B.by1 + 40 : B.by0 + 60; g.fillStyle = '#888'; g.fillRect(B.bx0 + 10, yy, B.bx1 - B.bx0 - 20, 4);
      for (let k = 0; k < 22; k++) { g.fillStyle = ['#1b1b1b', '#e8e0d0', '#7a2e2e', '#2e4a7a', '#b8925a', '#5a5a5a'][Math.floor(r() * 6)]; g.fillRect(B.bx0 + 16 + k * 15, yy + 4, 13, 90 + r() * 40); } }
    for (const mx of [x + 60, x + 450]) { g.fillStyle = '#e8e2d8'; g.beginPath(); g.ellipse(mx, y + 270, 24, 60, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(mx, y + 195, 14, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(mx - 26, y + 250, 52, 70); } });
  // 5 salon / barber
  tile(5, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#f1ece6', floor: '#202020', lamps: 'panel' });
    for (let k = 0; k < 3; k++) { const mx = B.bx0 + 40 + k * 120; g.fillStyle = '#c6d6dc'; g.fillRect(mx, B.by0 + 30, 80, 110); g.strokeStyle = '#ddd'; g.lineWidth = 4; g.strokeRect(mx, B.by0 + 30, 80, 110);
      g.fillStyle = '#7a1c1c'; g.fillRect(mx + 15, B.by1 - 60, 50, 50); g.fillStyle = '#333'; g.fillRect(mx + 36, B.by1 - 10, 8, 30); if (r() < 0.7) person(g, mx + 40, B.by1 - 120, 80, r); } });
  // 6 bank
  tile(6, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#e9ecef', floor: '#bfc3c7', lamps: 'panel' });
    g.fillStyle = '#012169'; g.fillRect(B.bx0 + 60, B.by0 + 30, B.bx1 - B.bx0 - 120, 40); counter(g, B, '#5b6670', '#f0f0f0', 75);
    for (let k = 0; k < 2; k++) { g.fillStyle = '#3a3f45'; g.fillRect(x + 30 + k * 380, y + 230, 70, 160); g.fillStyle = '#6fa8dc'; g.fillRect(x + 42 + k * 380, y + 250, 46, 34); } });
  // 7 bar
  tile(7, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#2a1a12', floor: '#1e130d', ceil: '#140d09', lampCol: '#ffb84d' });
    for (let s = 0; s < 3; s++) for (let k = 0; k < 26; k++) { g.fillStyle = ['#e8b04a', '#6bbf59', '#c43c2c', '#f2f2f2', '#9b6b3a'][Math.floor(r() * 5)]; g.globalAlpha = 0.85; g.fillRect(B.bx0 + 12 + k * 13, B.by0 + 30 + s * 45, 8, 30); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(255,170,60,0.35)'; g.fillRect(B.bx0, B.by0 + 20, B.bx1 - B.bx0, 140);
    counter(g, B, '#4a2a18', '#8a5a34', 90); for (let k = 0; k < 6; k++) { g.fillStyle = '#111'; g.fillRect(B.bx0 + 30 + k * 60, B.by1 + 10, 6, 70); g.beginPath(); g.ellipse(B.bx0 + 33 + k * 60, B.by1 + 8, 16, 6, 0, 0, 7); g.fill(); if (r() < 0.5) person(g, B.bx0 + 33 + k * 60, B.by1 - 70, 80, r); } });
  // 8 books
  tile(8, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#5a3b26', floor: '#7a5a3a' });
    shelfRow(g, B.bx0, B.bx1, B.by0 + 10, B.by1, r, ['#7a2e2e', '#2e4a7a', '#3a5a2e', '#c9a66b', '#1a1a1a', '#e8e0d0', '#8a5a2e']);
    g.fillStyle = '#6b4a2f'; g.fillRect(x + 140, y + 380, 230, 50); for (let k = 0; k < 8; k++) { g.fillStyle = prod[Math.floor(r() * prod.length)]; g.fillRect(x + 150 + k * 27, y + 366, 22, 16); } });
  // 9 laundry
  tile(9, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#dfeef5', floor: '#c4ccd0', lamps: 'panel' });
    for (let row = 0; row < 2; row++) for (let k = 0; k < 6; k++) { const mx = B.bx0 + 10 + k * 62, my = B.by1 - 70 - row * 80; g.fillStyle = '#f4f4f4'; g.fillRect(mx, my, 56, 72); g.fillStyle = '#4a5560'; g.beginPath(); g.arc(mx + 28, my + 40, 20, 0, 7); g.fill(); g.fillStyle = '#9ec4d8'; g.beginPath(); g.arc(mx + 28, my + 40, 14, 0, 7); g.fill(); } });
  // 10 office / services
  tile(10, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#ecebe6', floor: '#8c8f93', lamps: 'panel' });
    counter(g, B, '#3a3f45', '#d0d0d0', 70); for (let k = 0; k < 3; k++) { g.fillStyle = '#2a2a2a'; g.fillRect(B.bx0 + 50 + k * 110, B.by1 - 110, 50, 34); } person(g, x + 120, y + 300, 110, r); person(g, x + 380, y + 310, 100, r); });
  // 11 bakery / ice cream
  tile(11, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#f7ece0', floor: '#d8c8b0', lampCol: '#fff0c8' });
    menuBoards(g, B, 2, '#2a2a2a'); g.fillStyle = '#eef6f8'; g.fillRect(B.bx0 + 10, B.by1 - 90, B.bx1 - B.bx0 - 20, 80);
    for (let k = 0; k < 16; k++) { g.fillStyle = ['#c98a4b', '#f2d6a2', '#7a3e1e', '#f4b6c2', '#ffffff', '#e8c070'][Math.floor(r() * 6)]; g.beginPath(); g.ellipse(B.bx0 + 30 + k * 22, B.by1 - 50 + (k % 2) * 20, 9, 6, 0, 0, 7); g.fill(); }
    g.fillStyle = '#8a5a3a'; g.fillRect(B.bx0 + 4, B.by1 - 12, B.bx1 - B.bx0 - 8, 12); tables(g, B, r, '#ffffff', '#c9a66b', 2); });
  // 12 pharmacy
  tile(12, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#ffffff', floor: '#e2e2e2', lamps: 'panel' });
    g.fillStyle = '#cc0000'; g.fillRect(B.bx0, B.by0 + 10, B.bx1 - B.bx0, 26);
    shelfRow(g, B.bx0, B.bx1, B.by0 + 44, B.by1, r, ['#ffffff', '#cc0000', '#2e7dd1', '#f2c230', '#e85d9e', '#3fa34d']);
    shelfRow(g, x + 30, x + 220, B.by1 - 20, y + T - 10, r, prod); shelfRow(g, x + 292, x + 482, B.by1 - 20, y + T - 10, r, prod); });
  // 13 phone / electronics
  tile(13, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#f5f5f5', floor: '#d6d6d6', lamps: 'panel' });
    for (let k = 0; k < 6; k++) { g.fillStyle = '#111'; g.fillRect(B.bx0 + 20 + k * 60, B.by0 + 50, 26, 46); g.fillStyle = ['#4a90e2', '#e2007a', '#50e3c2'][k % 3]; g.fillRect(B.bx0 + 23 + k * 60, B.by0 + 54, 20, 38); }
    g.fillStyle = '#e6e6e6'; g.fillRect(x + 110, y + 360, 290, 40); g.fillStyle = '#bdbdbd'; g.fillRect(x + 120, y + 400, 270, 90); person(g, x + 250, y + 260, 110, r); });
  // 14 florist
  tile(14, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#eef3e8', floor: '#9a8a70' });
    for (let k = 0; k < 120; k++) { const fx = x + r() * T, fy = B.by1 - 20 + r() * (T * 0.32); g.fillStyle = ['#3f7a2e', '#5a9a3a', '#e85d9e', '#f2c230', '#ffffff', '#d62d2d', '#9b59b6'][Math.floor(r() * 7)]; g.beginPath(); g.arc(fx, fy, 6 + r() * 10, 0, 7); g.fill(); } });
  // 15 music
  tile(15, (x, y) => { const B = drawRoom(g, x, y, r, { wall: '#3a2e28', floor: '#5a4030', lampCol: '#ffd27a' });
    for (let k = 0; k < 7; k++) { const gx = B.bx0 + 25 + k * 52, gy = B.by0 + 40; g.fillStyle = ['#c9762e', '#1a1a1a', '#b22222', '#e8d8b8'][k % 4]; g.beginPath(); g.ellipse(gx, gy + 70, 16, 22, 0, 0, 7); g.fill(); g.fillRect(gx - 3, gy, 6, 60); }
    g.fillStyle = '#111'; g.fillRect(x + 60, y + 360, 180, 90); g.fillStyle = '#eee'; for (let k = 0; k < 14; k++) g.fillRect(x + 64 + k * 12.5, y + 365, 10, 30); });
  return toTex(c);
}
export const INTERIOR_TILE_UV = (i) => {
  const cx = i % 4, cy = Math.floor(i / 4), e = 2 / (T * 4);
  return [cx / 4 + e, 1 - (cy + 1) / 4 + e, (cx + 1) / 4 - e, 1 - cy / 4 - e];
};
