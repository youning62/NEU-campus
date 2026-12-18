// Procedural textures + shared materials for the campus core.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../core/util.js';

const ATLAS_COLS = 8, ATLAS_ROWS = 2;
/** UV rect of window-atlas cell i: [u0, v0, u1, v1] (v up) */
export function cellUV(i) {
  const c = i % ATLAS_COLS, r = Math.floor(i / ATLAS_COLS);
  const pad = 0.002;
  return [c / ATLAS_COLS + pad, 1 - (r + 1) / ATLAS_ROWS + pad, (c + 1) / ATLAS_COLS - pad, 1 - r / ATLAS_ROWS - pad];
}
export const CELLS = {
  classic: [0, 1, 2, 3, 4, 5, 6, 7],
  modern: [8, 9, 10, 11],
  door: [12, 13],
  store: [14, 15],
};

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

// ---- brick: 512px = 2.4 m ----
const BRICK_M = 2.4;
function brickLayout(seed) {
  const r = rng(seed), bricks = [];
  const W = 512, cw = W / BRICK_M * 0.2032, ch = W / BRICK_M * 0.0677;
  const rows = Math.round(W / ch);
  const chh = W / rows;
  const cols = Math.round(W / cw), cww = W / cols;
  for (let y = 0; y < rows; y++) {
    const off = y % 2 ? cww / 2 : 0;
    // flemish-ish header courses every 6th row for 1930s look
    const header = y % 7 === 6;
    const bw = header ? cww / 2 : cww;
    const n = Math.round(W / bw);
    for (let x = -1; x < n; x++) bricks.push({ x: x * bw + off, y: y * chh, w: bw, h: chh, v: r(), v2: r() });
  }
  return bricks;
}
function brickCanvas(base, seed, { varAmt = 0.18, mortar = '#b9b0a2', dark = 0.0 } = {}) {
  const bricks = brickLayout(seed);
  const col = new THREE.Color(base);
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
    for (const b of bricks) {
      const c = col.clone();
      const f = 1 + (b.v - 0.5) * varAmt * 2 - (b.v2 > 0.93 ? 0.25 + dark : 0);
      c.multiplyScalar(f);
      const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h + (b.v2 - 0.5) * 0.02, hsl.s, hsl.l);
      g.fillStyle = '#' + c.getHexString();
      g.fillRect(b.x + 1.2, b.y + 1.1, b.w - 2.2, b.h - 2.0);
    }
    noise(g, 512, 512, 22, seed + 3);
  }, { repeat: [1 / BRICK_M, 1 / BRICK_M] });
}
let _brickBump = null;
function brickBump() {
  if (_brickBump) return _brickBump;
  const bricks = brickLayout(11);
  _brickBump = canvasTexture(512, 512, (g) => {
    g.fillStyle = '#404040'; g.fillRect(0, 0, 512, 512);
    for (const b of bricks) { g.fillStyle = '#d0d0d0'; g.fillRect(b.x + 1.2, b.y + 1.1, b.w - 2.2, b.h - 2.0); }
    noise(g, 512, 512, 30, 5);
  }, { repeat: [1 / BRICK_M, 1 / BRICK_M], srgb: false });
  return _brickBump;
}

// ---- stone blocks: 512px = sizeM ----
function stoneCanvas(base, seed, { sizeM = 3, bw = 1.5, bh = 0.6, joint = '#8d887d', amt = 14, speck = 0 } = {}) {
  const r = rng(seed);
  const px = 512 / sizeM;
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = joint; g.fillRect(0, 0, 512, 512);
    const rows = Math.round(sizeM / bh), cols = Math.round(sizeM / bw);
    const rh = 512 / rows, cw = 512 / cols;
    const c0 = new THREE.Color(base);
    for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
      const c = c0.clone().multiplyScalar(1 + (r() - 0.5) * 0.08);
      g.fillStyle = '#' + c.getHexString();
      const off = y % 2 ? cw / 2 : 0;
      g.fillRect(x * cw + off + 1.5, y * rh + 1.5, cw - 3, rh - 3);
    }
    noise(g, 512, 512, amt, seed + 1);
    if (speck) {
      for (let i = 0; i < 4000 * speck; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(30,30,30,0.35)' : 'rgba(255,255,255,0.3)';
        g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
      }
    }
  }, { repeat: [1 / sizeM, 1 / sizeM] });
}

function roofCanvas() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#5a5956'; g.fillRect(0, 0, 256, 256);
    noise(g, 256, 256, 26, 9, 2);
    g.strokeStyle = 'rgba(40,40,40,0.25)'; g.lineWidth = 1;
    for (let x = 0; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  }, { repeat: [1 / 8, 1 / 8] });
}

// ---- window atlas (1024 x 512, 8 x 2 cells of 128 x 256) ----
function drawPane(g, x, y, w, h, r, kind, lit) {
  if (lit === null) {
    // daytime reflection
    const gr = g.createLinearGradient(x, y, x + w * 0.3, y + h);
    gr.addColorStop(0, '#a9bccb'); gr.addColorStop(0.45, '#6f8394'); gr.addColorStop(1, '#3d4a55');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    // interior hints
    if (kind === 'blinds') {
      const bh = h * (0.25 + r() * 0.6);
      g.fillStyle = 'rgba(222,214,196,0.78)'; g.fillRect(x, y, w, bh);
      g.fillStyle = 'rgba(120,110,95,0.35)';
      for (let yy = y + 3; yy < y + bh; yy += 4) g.fillRect(x, yy, w, 1);
    } else if (kind === 'curtain') {
      g.fillStyle = 'rgba(200,190,170,0.6)'; g.fillRect(x, y, w * 0.28, h); g.fillRect(x + w * 0.72, y, w * 0.28, h);
    } else if (kind === 'dark') {
      g.fillStyle = 'rgba(15,20,25,0.45)'; g.fillRect(x, y, w, h);
    } else if (kind === 'lights') {
      g.fillStyle = 'rgba(20,24,28,0.35)'; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,250,235,0.55)'; g.fillRect(x + w * 0.2, y + 6, w * 0.6, 3);
    }
    // sky streak
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.beginPath(); g.moveTo(x, y + h * 0.55); g.lineTo(x + w, y + h * 0.2); g.lineTo(x + w, y + h * 0.35); g.lineTo(x, y + h * 0.7); g.fill();
  } else if (lit) {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, '#fff1cf'); gr.addColorStop(1, '#d9a35c');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (kind === 'blinds') {
      const bh = h * (0.25 + r() * 0.6);
      g.fillStyle = 'rgba(150,110,60,0.5)'; for (let yy = y + 3; yy < y + bh; yy += 4) g.fillRect(x, yy, w, 1.5);
    }
    if (kind === 'curtain') { g.fillStyle = 'rgba(190,120,60,0.8)'; g.fillRect(x, y, w * 0.28, h); g.fillRect(x + w * 0.72, y, w * 0.28, h); }
  } else {
    g.fillStyle = '#000'; g.fillRect(x, y, w, h);
  }
}

function windowAtlas(emissive) {
  const kinds = ['blinds', 'plain', 'curtain', 'blinds', 'lights', 'dark', 'blinds', 'plain'];
  const litMask = [1, 0, 0, 1, 0, 0, 0, 1, /* modern */ 1, 0, 1, 1, /* door */ 1, 1, /* store */ 1, 1];
  return canvasTexture(1024, 512, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 16; i++) {
      const r = rng(100 + i);
      const cx = (i % 8) * 128, cy = Math.floor(i / 8) * 256;
      const lit = emissive ? !!litMask[i] : null;
      const frame = emissive ? '#000' : i < 8 ? '#e9e6de' : '#2b2a28';
      g.fillStyle = frame; g.fillRect(cx, cy, 128, 256);
      const k = kinds[i % 8];
      if (i < 8) {
        // classic: transom (top 28%), two sashes with muntins
        const f = 7, tr = 256 * 0.28;
        drawPane(g, cx + f, cy + f, 128 - 2 * f, tr - f - 3, r, k === 'blinds' ? 'plain' : k, lit);
        drawPane(g, cx + f, cy + tr + 3, 128 - 2 * f, 256 - tr - f - 3, r, k, lit);
        if (!emissive) {
          g.fillStyle = frame;
          g.fillRect(cx + 62, cy + tr, 4, 256 - tr);
          g.fillRect(cx, cy + tr + (256 - tr) / 2 - 2, 128, 5);
          g.fillRect(cx + 42, cy, 3, tr); g.fillRect(cx + 83, cy, 3, tr);
          // sash shadow
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cx + f, cy + tr + (256 - tr) / 2 + 3, 128 - 2 * f, 3);
        }
      } else if (i < 12) {
        // modern: one big pane + low awning pane
        const f = 5;
        drawPane(g, cx + f, cy + f, 128 - 2 * f, 256 * 0.75 - f, r, ['blinds', 'plain', 'lights', 'blinds'][i - 8], lit);
        drawPane(g, cx + f, cy + 256 * 0.75 + 4, 128 - 2 * f, 256 * 0.25 - f - 4, r, 'plain', lit);
      } else if (i < 14) {
        // double door with transom: dark bronze frame
        const f = 8;
        drawPane(g, cx + f, cy + f, 128 - 2 * f, 56, r, 'lights', lit);
        drawPane(g, cx + f, cy + 72, 56 - f, 256 - 72 - f, r, 'dark', lit);
        drawPane(g, cx + 64 + 4, cy + 72, 56 - f, 256 - 72 - f, r, 'dark', lit);
        if (!emissive) {
          g.fillStyle = '#b89a5a'; g.fillRect(cx + 40, cy + 160, 3, 40); g.fillRect(cx + 85, cy + 160, 3, 40);
          g.fillStyle = frame; g.fillRect(cx + 60, cy + 64, 8, 192);
        }
      } else {
        // storefront: tall glass, thin frames
        const f = 4;
        drawPane(g, cx + f, cy + f, 128 - 2 * f, 256 - 2 * f, r, i === 14 ? 'lights' : 'plain', lit);
        if (!emissive) { g.fillStyle = frame; g.fillRect(cx, cy + 60, 128, 4); }
      }
    }
  }, { anisotropy: 8 });
}

// ---- curtain wall: tile = 3 m x 4 m ----
function curtainTex(emissive, { mull = '#3a3d40', spandrel = '#2c3135' } = {}) {
  const r = rng(emissive ? 77 : 78);
  return canvasTexture(256, 512, (g) => {
    // two columns of 1.5 m, floor 4 m: spandrel band bottom 0.9 m
    for (let c = 0; c < 2; c++) {
      const x = c * 128;
      if (emissive) {
        const lit = r() > 0.35;
        g.fillStyle = lit ? '#f3d8a8' : '#000'; g.fillRect(x, 0, 128, 512);
      } else {
        const gr = g.createLinearGradient(x, 0, x + 80, 512);
        gr.addColorStop(0, '#9fb6c6'); gr.addColorStop(0.5, '#647c8e'); gr.addColorStop(1, '#43535f');
        g.fillStyle = gr; g.fillRect(x, 0, 128, 512);
        g.fillStyle = 'rgba(255,255,255,0.10)';
        g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 128, 180); g.lineTo(x + 128, 230); g.lineTo(x, 350); g.fill();
      }
    }
    g.fillStyle = emissive ? '#000' : spandrel; g.fillRect(0, 512 - 115, 256, 115);
    g.fillStyle = emissive ? '#000' : mull;
    g.fillRect(0, 0, 5, 512); g.fillRect(251, 0, 5, 512); g.fillRect(125, 0, 6, 512);
    g.fillRect(0, 512 - 118, 256, 6); g.fillRect(0, 0, 256, 4);
    g.fillRect(0, 140, 256, 3);
    if (!emissive) noise(g, 256, 512, 8, 3);
  }, { repeat: [1 / 3, 1 / 4] });
}

function precastTex() {
  return stoneCanvas('#d9d4c8', 41, { sizeM: 3, bw: 3, bh: 1.5, joint: '#a9a497', amt: 10 });
}

function simpleTex(color, seed, amt = 20, size = 2, repeat = 1) {
  return canvasTexture(128, 128, (g) => { g.fillStyle = color; g.fillRect(0, 0, 128, 128); noise(g, 128, 128, amt, seed, size); }, { repeat: [repeat, repeat] });
}

function woodTex() {
  return canvasTexture(128, 128, (g) => {
    g.fillStyle = '#8a5f3a'; g.fillRect(0, 0, 128, 128);
    const r = rng(4);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,35,15,${0.1 + r() * 0.2})`; g.fillRect(r() * 128, 0, 1 + r() * 2, 128); }
  }, { repeat: [1, 1] });
}

function bannerTex() {
  return canvasTexture(128, 320, (g) => {
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, 128, 320);
    g.fillStyle = '#fff';
    // stylized N monogram
    g.font = 'bold 92px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', 64, 92);
    g.fillRect(24, 150, 80, 3);
    g.save(); g.translate(64, 238); g.font = 'bold 19px Helvetica, Arial, sans-serif';
    g.fillText('NORTHEASTERN', 0, -26); g.fillText('UNIVERSITY', 0, -2);
    g.font = 'italic 15px Georgia, serif'; g.fillText('Boston', 0, 26);
    g.restore();
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 6); g.fillRect(0, 314, 128, 6);
  }, { anisotropy: 4 });
}

/** Create all shared materials. */
export function createMaterials() {
  const bump = brickBump();
  const brick = (c, seed, o) => new THREE.MeshStandardMaterial({ map: brickCanvas(c, seed, o), bumpMap: bump, bumpScale: 1.2, roughness: 0.9 });
  const winMap = windowAtlas(false), winEm = windowAtlas(true);
  const curMap = curtainTex(false), curEm = curtainTex(true);
  const M = {
    brickRed: brick('#a8553a', 21),            // classic NEU orange-red
    brickDark: brick('#8a4232', 22, { mortar: '#9f978b' }), // Snell / Curry deep red
    brickTan: brick('#b07a55', 23, { mortar: '#c4bbad' }),  // buff / tan-red
    brickBrown: brick('#7d4a36', 24, { mortar: '#a39a8e' }),
    stone: new THREE.MeshStandardMaterial({ map: stoneCanvas('#cfc8b8', 31), roughness: 0.85 }),
    precast: new THREE.MeshStandardMaterial({ map: precastTex(), roughness: 0.8 }),
    granite: new THREE.MeshStandardMaterial({ map: stoneCanvas('#8f8d88', 33, { sizeM: 2, bw: 1, bh: 0.5, joint: '#5d5b57', amt: 30, speck: 1 }), roughness: 0.75 }),
    roof: new THREE.MeshStandardMaterial({ map: roofCanvas(), roughness: 0.95 }),
    metal: new THREE.MeshStandardMaterial({ map: simpleTex('#9da2a5', 6, 14), roughness: 0.55, metalness: 0.4 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x2c2a27, roughness: 0.5, metalness: 0.5 }),
    glass: new THREE.MeshStandardMaterial({ map: winMap, emissiveMap: winEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 }),
    curtain: new THREE.MeshStandardMaterial({ map: curMap, emissiveMap: curEm, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.2 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x5a4127, roughness: 0.4, metalness: 0.8 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.8 }),
    banner: new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.8 }),
    lampGlow: new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe2a8, emissiveIntensity: 0.2, roughness: 0.3 }),
    paving: new THREE.MeshStandardMaterial({ map: stoneCanvas('#b3aca0', 35, { sizeM: 2, bw: 0.6, bh: 0.6, joint: '#8a8479', amt: 18 }), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    brickPave: new THREE.MeshStandardMaterial({ map: brickCanvas('#8f4a36', 25, { mortar: '#7b7066' }), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    hedge: new THREE.MeshStandardMaterial({ map: simpleTex('#3f5a2a', 8, 50, 3, 0.5), roughness: 1 }),
    soil: new THREE.MeshStandardMaterial({ map: simpleTex('#4a3a2c', 12, 30, 2, 0.5), roughness: 1 }),
  };
  M.brickPave.map.repeat.set(1 / 2.4, 1 / 2.4);
  return M;
}
