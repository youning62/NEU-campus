// Private materials + sign atlas for the MFA Garage (20 Museum Rd).
// Colours sampled from Mapillary 791196477234823 (2025-11 overcast pano, Museum Rd, rectified) and
// 914677746037672 (2019-12 sunlit, Louis Prang St), lifted to diffuse albedo; see research/buildings/mfa-garage/spec.md.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';
import { SignAtlas } from '../_kit/index.js';

/** red-brown running-bond brick (1990 garage, uniform modular brick, light grey mortar) */
function brickTex(seed) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(128,116,106)'; g.fillRect(0, 0, w, h);
    const rows = 36, bw = w / 12, bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i < 13; i++) {
        let base = [128, 78, 63];
        const k = r();
        if (k < 0.1) base = [100, 62, 52];
        else if (k < 0.22) base = [142, 90, 70];
        const f = 1 + (r() - 0.5) * 0.12;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f) | 0})`;
        g.fillRect(i * bw + off + 1.1, row * bh + 1.1, bw - 2.2, bh - 2.0);
      }
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 2.44, 1 / 2.44] });
}
function plainTex(seed, base, n = 2600, size = 2) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * w, r() * h, 2, 2); }
  }, { repeat: [1 / size, 1 / size] });
}
/** roof deck: broom-finished concrete with white stall lines. Tile = 2.6 m (u, along the garage) x 36.9 m (v, across) */
function deckTex(seed) {
  const r = rng(seed);
  return canvasTexture(64, 1024, (g, w, h) => {
    g.fillStyle = 'rgb(178,175,168)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(60,56,50,${0.04 + r() * 0.05})`; g.fillRect(0, r() * h, w, 3 + r() * 20); } // oil stains
    const m = h / 36.9;
    g.fillStyle = 'rgba(240,238,228,0.95)';
    for (const [a, b] of [[0, 5.3], [13.0, 18.3], [18.6, 23.9], [31.6, 36.9]]) g.fillRect(0, (36.9 - b) * m, 3, (b - a) * m);
  }, { repeat: [1 / 2.6, 1 / 36.9] });
}

/** window atlas 4x4 (cellUV): 0-3 Louis Prang / side glazing (sky-reflecting, light frame, balconette grille);
 *  4-7 Museum Rd open deck openings (dark interior, thin cream frame); 8-11 stair-tower glazing (grey-green, transom). */
function winAtlas(seed) {
  const r = rng(seed);
  const cells = []; for (let i = 0; i < 16; i++) cells.push({ k: 0.9 + r() * 0.2, lit: r() < 0.85, shade: r() });
  const draw = (night) => (g, w, h) => {
    const cw = w / 4, ch = h / 4;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch, c = cells[i], kind = i < 4 ? 0 : i < 8 ? 1 : 2;
      if (kind === 0) {
        g.fillStyle = night ? '#000' : '#d9d2c0'; g.fillRect(x, y, cw, ch);           // cream aluminium frame
        if (night) { g.fillStyle = c.lit ? '#d8e0e6' : '#1a1a1a'; g.fillRect(x + cw * 0.1, y + ch * 0.05, cw * 0.8, ch * 0.9); }
        else {
          const gr = g.createLinearGradient(0, y, 0, y + ch);
          gr.addColorStop(0, `rgb(${(214 * c.k) | 0},${(214 * c.k) | 0},${(208 * c.k) | 0})`);
          gr.addColorStop(0.6, `rgb(${(198 * c.k) | 0},${(192 * c.k) | 0},${(178 * c.k) | 0})`);
          gr.addColorStop(1, `rgb(${(150 * c.k) | 0},${(148 * c.k) | 0},${(140 * c.k) | 0})`);
          g.fillStyle = gr; g.fillRect(x + cw * 0.1, y + ch * 0.05, cw * 0.8, ch * 0.9);
          g.fillStyle = '#cfc8b6'; g.fillRect(x + cw * 0.1, y + ch * 0.52, cw * 0.8, ch * 0.035);  // meeting rail
          // balconette grille across the lower 24 %
          g.fillStyle = '#e4e2dc'; g.fillRect(x, y + ch * 0.74, cw, ch * 0.03); g.fillRect(x, y + ch * 0.95, cw, ch * 0.03);
          for (let k = 0; k < 7; k++) g.fillRect(x + cw * (0.06 + k * 0.145), y + ch * 0.74, cw * 0.03, ch * 0.24);
        }
      } else if (kind === 1) {
        g.fillStyle = night ? '#000' : '#cfc8b8'; g.fillRect(x, y, cw, ch);
        if (night) { g.fillStyle = `rgb(${(230 * c.k) | 0},${(236 * c.k) | 0},${(226 * c.k) | 0})`; g.fillRect(x + cw * 0.08, y + ch * 0.05, cw * 0.84, ch * 0.42); g.fillStyle = '#3a3c38'; g.fillRect(x + cw * 0.08, y + ch * 0.47, cw * 0.84, ch * 0.48); }
        else {
          g.fillStyle = '#1c1c1d'; g.fillRect(x + cw * 0.08, y + ch * 0.05, cw * 0.84, ch * 0.9);
          g.fillStyle = '#3b3c3c'; g.fillRect(x + cw * 0.08, y + ch * 0.05, cw * 0.84, ch * 0.16);  // deck soffit inside
          g.fillStyle = 'rgba(200,205,200,0.35)'; g.fillRect(x + cw * 0.3, y + ch * 0.12, cw * 0.4, ch * 0.03); // fixture
        }
      } else {
        g.fillStyle = night ? '#000' : '#d6d2c6'; g.fillRect(x, y, cw, ch);
        if (night) { g.fillStyle = c.lit ? '#f0e6cc' : '#111'; g.fillRect(x + cw * 0.1, y + ch * 0.07, cw * 0.8, ch * 0.86); }
        else {
          const gr = g.createLinearGradient(0, y, 0, y + ch);
          gr.addColorStop(0, `rgb(${(150 * c.k) | 0},${(160 * c.k) | 0},${(150 * c.k) | 0})`);
          gr.addColorStop(1, `rgb(${(104 * c.k) | 0},${(112 * c.k) | 0},${(104 * c.k) | 0})`);
          g.fillStyle = gr; g.fillRect(x + cw * 0.1, y + ch * 0.07, cw * 0.8, ch * 0.86);
          g.fillStyle = '#d6d2c6'; g.fillRect(x + cw * 0.1, y + ch * 0.34, cw * 0.8, ch * 0.04);
        }
      }
    }
  };
  return { map: canvasTexture(256, 256, draw(false)), emissive: canvasTexture(128, 128, draw(true)) };
}

export const RECT = {};

export function mgMaterials(K) {
  if (K.M.mgBrick) return K.M;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  K.addMaterial('mgBrick', std({ map: brickTex(7201), roughness: 0.9 }));
  K.addMaterial('mgStone', std({ map: plainTex(7202, [182, 174, 156]), roughness: 0.75 }));     // cast-stone base / coping / sills
  K.addMaterial('mgConc', std({ map: plainTex(7203, [176, 174, 168], 3000, 3), roughness: 0.9 })); // lot-line wall, deck soffits
  K.addMaterial('mgDeck', std({ map: deckTex(7204), roughness: 0.95 }), { shadow: true });
  const wa = winAtlas(7205);
  K.addMaterial('mgWin', std({ map: wa.map, emissive: 0xffffff, emissiveMap: wa.emissive, emissiveIntensity: 0, roughness: 0.2, metalness: 0.25 }), { night: 0.85, shadow: false });

  // matte garage interior seen through the portals (faint glow at night; ceiling fixtures use lampGlow)
  K.addMaterial('mgVoid', std({ color: 0x1d1d1e, emissive: 0xb8beb8, emissiveIntensity: 0, roughness: 1 }), { night: 0.22, shadow: false });
  // ---- sign atlas (one material, manual layout on a 1024 canvas): entrance bands, blade signs, clearance bars,
  // antenna panels, car paint
  const A = new SignAtlas(1024), g = A.g, SZ = 1024;
  const rect = (x, y, w, h) => ({ u0: (x + 1) / SZ, u1: (x + w - 1) / SZ, v0: 1 - (y + h - 1) / SZ, v1: 1 - (y + 1) / SZ, aspect: w / h, x, y, w, h });
  const text = (r, t, font, fg, bg, dy = 0.5) => { g.fillStyle = bg; g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, r.x + r.w / 2, r.y + r.h * dy + 2, r.w - 16); };
  const F = 'bold 46px Helvetica, Arial, sans-serif';
  RECT.exit = rect(180, 160, 300, 64); text(RECT.exit, 'EXIT ONLY', F, '#f4f4f0', '#1b1b1c');
  RECT.entrance = rect(490, 160, 300, 64); text(RECT.entrance, 'ENTRANCE', F, '#f4f4f0', '#1b1b1c');
  RECT.mfa = rect(180, 0, 840, 150); text(RECT.mfa, 'MFA Boston', 'bold 104px Helvetica, Arial, sans-serif', '#1d1d1f', '#f3f2ee');
  RECT.rates = rect(180, 240, 140, 300);
  {
    const r = RECT.rates; g.fillStyle = '#f1f0ea'; g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = '#b8272c'; g.fillRect(r.x + 10, r.y + 10, r.w - 20, 44);
    g.fillStyle = '#fff'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('mfa', r.x + r.w / 2, r.y + 33);
    g.fillStyle = '#333'; for (let k = 0; k < 11; k++) g.fillRect(r.x + 14, r.y + 74 + k * 20, (r.w - 28) * (k % 3 === 2 ? 0.6 : 0.9), 7);
  }
  RECT.dark = rect(800, 160, 60, 60); g.fillStyle = '#1b1b1c'; g.fillRect(800, 160, 60, 60);
  RECT.stripe = rect(330, 240, 240, 60);
  { const r = RECT.stripe; g.fillStyle = '#e8b81c'; g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = '#1a1a1a'; for (let x = r.x - 60; x < r.x + r.w; x += 40) { g.beginPath(); g.moveTo(x, r.y + r.h); g.lineTo(x + 20, r.y + r.h); g.lineTo(x + 60, r.y); g.lineTo(x + 40, r.y); g.fill(); } g.clearRect(r.x + r.w, r.y, 60, r.h); }
  // Louis Prang St blade: dark bronze panel, red "mfa" square, GARAGE, blue P, white arrow, "Entrance Museum Road"
  RECT.garage = rect(0, 0, 170, 600);
  {
    const R = RECT.garage, x0 = R.x, y0 = R.y, w = R.w, hh = R.h;
    g.fillStyle = '#2c2724'; g.fillRect(x0, y0, w, hh);
    g.fillStyle = '#b8272c'; g.fillRect(x0 + w * 0.22, y0 + hh * 0.04, w * 0.56, hh * 0.08);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 34px Georgia, serif'; g.fillText('mfa', x0 + w / 2, y0 + hh * 0.08);
    g.font = 'bold 28px Georgia, serif'; g.fillText('GARAGE', x0 + w / 2, y0 + hh * 0.16, w - 10);
    g.fillStyle = '#fff'; g.fillRect(x0 + w * 0.14, y0 + hh * 0.5, w * 0.72, hh * 0.14);
    g.fillStyle = '#1f4fa0'; g.fillRect(x0 + w * 0.18, y0 + hh * 0.51, w * 0.64, hh * 0.12);
    g.fillStyle = '#fff'; g.font = 'bold 64px Helvetica, Arial, sans-serif'; g.fillText('P', x0 + w / 2, y0 + hh * 0.575);
    g.font = 'bold 80px Helvetica, Arial, sans-serif'; g.fillText('\u2190', x0 + w / 2, y0 + hh * 0.73);
    g.font = '17px Helvetica, Arial, sans-serif'; g.fillText('Entrance', x0 + w / 2, y0 + hh * 0.85); g.fillText('Museum Road', x0 + w / 2, y0 + hh * 0.885);
  }
  const cols = [['red', '#a3322a'], ['carW', '#d9dadb'], ['carK', '#26282b'], ['carS', '#9a9ea2'], ['carR', '#8e1d22'], ['carB', '#2c4669'], ['glassCar', '#30363c'], ['tire', '#151515'], ['yellow', '#e8b81c']];
  cols.forEach(([k, c], i) => { RECT[k] = rect(0 + i * 50, 620, 40, 40); g.fillStyle = c; g.fillRect(i * 50, 620, 40, 40); });
  K.addMaterial('mgSign', std({ map: A.texture(), roughness: 0.55, side: THREE.DoubleSide }), { shadow: false });
  return K.M;
}
