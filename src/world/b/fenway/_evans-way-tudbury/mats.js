// Private materials + sign atlas for the Evans Way / Tudbury residence block (Wentworth, 30–48 Evans Way).
// Colours: Mapillary 2019-12 / 2020-01 street photos (overcast winter) and 2026-11 park panoramas, lifted to
// sunlit values and checked against in-game renders (research/buildings/evans-way-tudbury/spec.md).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';
import { SignAtlas } from '../_kit/index.js';

const clamp = (v) => Math.max(0, Math.min(255, v | 0));
/** running-bond brick; base rgb, mortar rgb, variation; optional burnt-header ratio; tile metres */
function brickTex(seed, base, mortar, { vari = 0.12, dark = 0.1, tile = 2.4, header = 0, banded = false } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${mortar.join(',')})`; g.fillRect(0, 0, w, h);
    const rows = 36, bw = w / 12, bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const hdr = header && row % header === 0, ww = hdr ? bw / 2 : bw, off = hdr ? 0 : (row % 2 ? bw / 2 : 0);
      for (let i = -1; i < (hdr ? 25 : 13); i++) {
        const k = r(), f = 1 + (r() - 0.5) * vari * 2;
        const m = k < dark ? 0.78 : k < dark * 2 ? 1.08 : 1;
        g.fillStyle = `rgb(${clamp(base[0] * f * m)},${clamp(base[1] * f * m)},${clamp(base[2] * f * m)})`;
        g.fillRect(i * ww + off + 1.2, row * bh + 1.2, ww - 2.4, bh - 2.2);
      }
      // banded (rusticated) brick base: a deep recessed joint every 6th course
      if (banded && row % 6 === 5) { g.fillStyle = 'rgba(20,12,10,0.55)'; g.fillRect(0, (row + 1) * bh - 3.5, w, 4); }
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / tile, 1 / tile] });
}
function stoneTex(seed, base, { joints = 0, tile = 2 } = {}) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * w, r() * h, 2, 2); }
    if (joints) { for (let j = 0; j < joints; j++) { const y = (j * h) / joints; g.fillStyle = 'rgba(52,48,42,0.55)'; g.fillRect(0, y, w, 7); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y + 7, w, 3); } }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(80,74,66,${r() * 0.04})`; g.fillRect(r() * w, r() * h, 6 + r() * 30, 4 + r() * 16); }
  }, { repeat: [1 / tile, 1 / tile] });
}

/** planting atlas, no repeat: u 0–.3 yellow-green (false cypress), .34–.63 blue-grey juniper,
 *  .67–.9 dark evergreen (yew / boxwood), .93–1 brown mulch */
export const GREEN = { yel: [0.01, 0.29], jun: [0.35, 0.62], dk: [0.68, 0.89], mulch: [0.965, 0.5] };
function greenTex(seed) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    const strips = [[0, 0.32, [122, 128, 54]], [0.32, 0.65, [86, 106, 102]], [0.65, 0.92, [44, 66, 38]], [0.92, 1, [62, 46, 36]]];
    for (const [a, b, c] of strips) {
      g.fillStyle = `rgb(${c.join(',')})`; g.fillRect(a * w, 0, (b - a) * w + 1, h);
      for (let i = 0; i < 900 * (b - a); i++) {
        const k = 0.7 + r() * 0.55, x = (a + r() * (b - a)) * w, y = r() * h, s = 2 + r() * 5;
        g.fillStyle = `rgb(${clamp(c[0] * k)},${clamp(c[1] * k)},${clamp(c[2] * k)})`;
        g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
      }
    }
  });
}

export const RECT = {};

/** 1/1 double-hung sash windows (white / bronze frames), sky-reflective glass, some blinds; 4x4 atlas + night */
function glassAtlas(seed) {
  const r = rng(seed);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ shade: r() < 0.4 ? 0.15 + r() * 0.55 : 0, k: 0.85 + r() * 0.3, lit: r() < 0.5, warm: r(), white: i % 2 === 0 });
  const draw = (night) => (g, w, h) => {
    const cw = w / 4, ch = h / 4;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * cw, y = Math.floor(i / 4) * ch, c = cells[i];
      g.fillStyle = night ? '#000' : c.white ? '#d9d6cc' : '#4a3f36'; g.fillRect(x, y, cw, ch);
      for (const [y0, y1] of [[0.05, 0.48], [0.53, 0.95]]) {
        const yy0 = y + ch * y0, yy1 = y + ch * y1;
        if (night) g.fillStyle = c.lit ? `rgb(${(235 * c.k) | 0},${(198 * c.k) | 0},${(140 + c.warm * 30) | 0})` : '#000';
        else {
          const gr = g.createLinearGradient(0, yy0, 0, yy1);
          gr.addColorStop(0, `rgb(${(168 * c.k) | 0},${(184 * c.k) | 0},${(198 * c.k) | 0})`);
          gr.addColorStop(1, `rgb(${(96 * c.k) | 0},${(110 * c.k) | 0},${(124 * c.k) | 0})`);
          g.fillStyle = gr;
        }
        g.fillRect(x + cw * 0.08, yy0, cw * 0.84, yy1 - yy0);
      }
      if (c.shade && !night) { g.fillStyle = 'rgba(222,216,200,0.92)'; g.fillRect(x + cw * 0.08, y + ch * 0.05, cw * 0.84, ch * 0.9 * c.shade); }
    }
  };
  return { map: canvasTexture(256, 256, draw(false)), emissive: canvasTexture(128, 128, draw(true)) };
}

export function ewMaterials(K) {
  if (K.M.ewBrickM) return K.M;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.88, ...o });
  // Red brick, all three red frontages (lead review 2026-12): dark brown / purple-brown, not orange-red.
  // Target render ~#5c4038 in shade, ~#7a5446 lit (Mapillary f7-M, f12, overview). Mortar kept dull so the
  // wall does not read pink-orange from a distance.
  // NE block ("Evans Way" hall) + side / rear common brick + SW end wall (one material, same brick in the photos)
  K.addMaterial('ewBrickN', std({ map: brickTex(7101, [124, 82, 70], [122, 110, 102], { vari: 0.1, dark: 0.1 }) }));
  K.addMaterial('ewBrickNB', std({ map: brickTex(7106, [124, 82, 70], [122, 110, 102], { vari: 0.1, dark: 0.1, banded: true }) }));
  // middle bay-front apartment block: same purple-brown, a touch warmer, slightly lighter mortar
  K.addMaterial('ewBrickM', std({ map: brickTex(7102, [126, 82, 68], [128, 116, 106], { vari: 0.12, dark: 0.1 }) }));
  // Evans Way frontages of the two south blocks: buff / tan brick
  K.addMaterial('ewBuff', std({ map: brickTex(7103, [182, 162, 130], [200, 192, 176], { vari: 0.07, dark: 0.06 }) }));
  // Huntington-end forecourt planting: foliage strips (u) + mulch swatch, sampled by explicit UVs in the module
  K.addMaterial('ewGreen', std({ map: greenTex(7110), roughness: 0.95 }));
  // limestone / cast stone / painted basement (one material)
  K.addMaterial('ewStone', std({ map: stoneTex(7105, [208, 198, 178]), roughness: 0.75 }));
  // rusticated limestone (block A ground floor): deep horizontal joints every 0.6 m (v = metres)
  K.addMaterial('ewStoneR', std({ map: stoneTex(7108, [206, 196, 176], { joints: 1, tile: 0.6 }), roughness: 0.78 }));
  // light grey membrane roofs (BPDA 2023 ortho)
  K.addMaterial('ewRoof', std({ map: stoneTex(7109, [190, 190, 186], { tile: 6 }), roughness: 0.95 }));
  const ga = glassAtlas(7107);
  K.addMaterial('ewGlass', std({ map: ga.map, emissive: 0xffffff, emissiveMap: ga.emissive, emissiveIntensity: 0, roughness: 0.15, metalness: 0.2 }), { night: 0.9, shadow: false });
  // signs: Wentworth wall letters (transparent), EVANS WAY entrance panel
  const A = new SignAtlas(1024);
  RECT.wit = A.add('WENTWORTH INSTITUTE OF TECHNOLOGY', { font: 'bold 54px Georgia, "Times New Roman", serif', fg: '#c9ccce', h: 80, pad: 8 });
  RECT.evans = A.add('EVANS WAY', { font: 'bold 60px Helvetica, Arial, sans-serif', fg: '#f3f3f0', bg: '#1f2a44', h: 130, pad: 30, sub: 'Wentworth Institute of Technology', subFont: '24px Helvetica, Arial, sans-serif' });
  { // red top stripe on the Evans Way panel
    const S = A.size, g = A.g, x0 = RECT.evans.u0 * S, x1 = RECT.evans.u1 * S, y0 = (1 - RECT.evans.v1) * S;
    g.fillStyle = '#c8102e'; g.fillRect(x0, y0, (x1 - x0) * 0.35, 14);
  }
  RECT.num = A.add('48', { font: 'bold 56px Georgia, serif', fg: '#2a2622', h: 70, pad: 10 });
  K.addMaterial('ewSign', std({ map: A.texture(), roughness: 0.55, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), { shadow: false });
  return K.M;
}
