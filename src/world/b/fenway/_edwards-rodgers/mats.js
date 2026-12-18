// Private materials + sign atlas for Edwards/Rodgers Halls (Wentworth, 550/574 Huntington Ave).
// Colours: Commons DSC09936 (overcast, PD) + Mapillary 2026-11 panoramas, lifted to sunlit values.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';
import { SignAtlas } from '../_kit/index.js';

/** variegated red-orange common-bond brick (header course every 6th row, dark burnt headers) */
function brickTex(seed) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(150,142,130)'; g.fillRect(0, 0, w, h);
    const rows = 36, bw = w / 12, bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const hdr = row % 6 === 0, ww = hdr ? bw / 2 : bw, off = hdr ? 0 : (row % 2 ? bw / 2 : 0);
      for (let i = -1; i < (hdr ? 25 : 13); i++) {
        let base = [124, 92, 76];
        const k = r();
        if (k < 0.12) base = [92, 70, 62];          // burnt / dark
        else if (k < 0.24) base = [138, 102, 84];    // orange
        else if (hdr && k < 0.5) base = [98, 76, 66];
        const f = 1 + (r() - 0.5) * 0.16;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f) | 0})`;
        g.fillRect(i * ww + off + 1.2, row * bh + 1.2, ww - 2.4, bh - 2.2);
      }
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}
function stoneTex(seed, base) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 20; i++) { g.fillStyle = `rgba(70,66,60,${r() * 0.05})`; g.fillRect(r() * w, 0, 2 + r() * 5, h); }
  }, { repeat: [1 / 2, 1 / 2] });
}

export const RECT = {};

/** reflective 1/1 double-hung windows: dark bronze sash, sky-reflecting blue-grey glass; 4x4 atlas cells (+ night emissive) */
function glassAtlas(seed) {
  const r = rng(seed);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ shade: r() < 0.35 ? 0.2 + r() * 0.5 : 0, k: 0.85 + r() * 0.3, lit: r() < 0.5, warm: r() });
  const draw = (night) => (g, w, h) => {
    const cw = w / 4, ch = h / 4;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch, c = cells[i];
      g.fillStyle = night ? '#000' : '#3a332d'; g.fillRect(x, y, cw, ch);
      for (const [y0, y1] of [[0.05, 0.49], [0.53, 0.95]]) {
        const yy0 = y + ch * y0, yy1 = y + ch * y1;
        if (night) { g.fillStyle = c.lit ? `rgb(${(235 * c.k) | 0},${(200 * c.k) | 0},${(140 + c.warm * 30) | 0})` : '#000'; }
        else {
          const gr = g.createLinearGradient(0, yy0, 0, yy1);
          gr.addColorStop(0, `rgb(${(176 * c.k) | 0},${(192 * c.k) | 0},${(206 * c.k) | 0})`);
          gr.addColorStop(1, `rgb(${(112 * c.k) | 0},${(126 * c.k) | 0},${(140 * c.k) | 0})`);
          g.fillStyle = gr;
        }
        g.fillRect(x + cw * 0.07, yy0, cw * 0.86, yy1 - yy0);
      }
      if (c.shade && !night) { g.fillStyle = 'rgba(226,220,204,0.92)'; g.fillRect(x + cw * 0.07, y + ch * 0.05, cw * 0.86, ch * 0.9 * c.shade); }
    }
  };
  return { map: canvasTexture(256, 256, draw(false)), emissive: canvasTexture(128, 128, draw(true)) };
}

export function erMaterials(K) {
  if (K.M.erBrick) return K.M;
  K.addMaterial('erBrick', new THREE.MeshStandardMaterial({ map: brickTex(5501), roughness: 0.88 }));
  K.addMaterial('erStone', new THREE.MeshStandardMaterial({ map: stoneTex(5502, [185, 176, 160]), roughness: 0.75 }));   // buff cast stone / limestone
  K.addMaterial('erBase', new THREE.MeshStandardMaterial({ map: stoneTex(5503, [163, 154, 136]), roughness: 0.8 }));    // cream-painted basement
  const ga = glassAtlas(5504);
  K.addMaterial('erGlass', new THREE.MeshStandardMaterial({ map: ga.map, emissive: 0xffffff, emissiveMap: ga.emissive, emissiveIntensity: 0, roughness: 0.15, metalness: 0.2 }), { night: 0.9, shadow: false });
  // sign atlas: entrance transom signs, house number, red-painted west base, US flag
  const A = new SignAtlas(1024);
  RECT.rodgers = A.add('RODGERS HALL', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f2f0ea', bg: '#1d1c1b', h: 110, pad: 26, sub: 'WENTWORTH', subFont: 'bold 30px Helvetica, Arial, sans-serif' });
  RECT.edwards = A.add('EDWARDS HALL', { font: 'bold 64px Helvetica, Arial, sans-serif', fg: '#f2f0ea', bg: '#1d1c1b', h: 110, pad: 26, sub: 'WENTWORTH', subFont: 'bold 30px Helvetica, Arial, sans-serif' });
  RECT.n574 = A.add('574', { font: 'bold 60px Helvetica, Arial, sans-serif', fg: '#f4f2ec', bg: '#1d1c1b', h: 80, pad: 14 });
  RECT.red = A.add('', { bg: '#9c2f26', h: 96, pad: 60 });
  RECT.flag = A.add('', { bg: '#ffffff', h: 100, pad: 95 });
  { // US flag drawn into its rect
    const S = A.size, g = A.g, x0 = RECT.flag.u0 * S, x1 = RECT.flag.u1 * S, y0 = (1 - RECT.flag.v1) * S, y1 = (1 - RECT.flag.v0) * S;
    const sh = (y1 - y0) / 13;
    for (let i = 0; i < 13; i += 2) { g.fillStyle = '#b22234'; g.fillRect(x0, y0 + i * sh, x1 - x0, sh); }
    g.fillStyle = '#3c3b6e'; g.fillRect(x0, y0, (x1 - x0) * 0.4, sh * 7);
    g.fillStyle = '#fff'; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) g.fillRect(x0 + 5 + i * (x1 - x0) * 0.064, y0 + 4 + j * sh * 1.7, 3, 3);
  }
  K.addMaterial('erSign', new THREE.MeshStandardMaterial({ map: A.texture(), roughness: 0.6, side: THREE.DoubleSide }));
  return K.M;
}
