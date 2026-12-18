// Private materials for the Wentworth Institute historic core (Wentworth / Williston / Dobbs / Watson halls).
// Brick colours from references (research/buildings/wentworth-quad/spec.md):
//   Wentworth, Williston, Dobbs, links, power plant: brown iron-spot brick (overcast close-up #554a47, sunlit ~#8d7e6b)
//     -> base [124, 100, 80], darker header courses every 6th row.
//   Watson Hall: lighter buff / tan brick (drone photo, quad photo) -> base [168, 142, 108].
// Carved-letter frieze / plaques: one small canvas atlas (wqSign).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

function brickTex(base, mortar, seed, { vari = 0.12, tile = 2.4, header = 6, dark = 0.78 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${mortar.join(',')})`; g.fillRect(0, 0, w, h);
    const rows = 36, cols = 12, bw = w / cols, bh = h / rows;      // 0.2 m x 0.0667 m modular courses
    for (let row = 0; row < rows; row++) {
      const hdr = header && row % header === 0;
      const ww = hdr ? bw / 2 : bw, off = hdr ? 0 : row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= (hdr ? cols * 2 : cols); i++) {
        const f = (1 + (r() - 0.5) * vari * 2) * (hdr ? dark : 1), hue = (r() - 0.5) * 10;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.4) | 0})`;
        g.fillRect(i * ww + off + 1, row * bh + 1, ww - 2, bh - 1.8);
      }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / tile, 1 / tile] });
}

/** sign atlas rows (v ranges, 0..1 bottom-up): returned so the module can map quads onto them */
export const SIGN_ROWS = {
  frieze: [0.75, 1.0],     // "WENTWORTH INSTITUTE" incised in the Wentworth Hall frieze
  hall: [0.5, 0.75],       // "WENTWORTH HALL" door plaque
  gate: [0.25, 0.5],       // corner sign block
  plate: [0.0, 0.25],      // Wentworth seal (centre 0.39..0.61 in u)
};

function signTex() {
  return canvasTexture(1024, 512, (g, w, h) => {
    const R = rng(77);
    const stone = (y0, y1) => {
      g.fillStyle = '#cfc8b8'; g.fillRect(0, y0, w, y1 - y0);
      for (let i = 0; i < 1500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'; g.fillRect(R() * w, y0 + R() * (y1 - y0), 2, 2); }
    };
    const rowH = h / 4;
    for (let k = 0; k < 4; k++) stone(k * rowH, (k + 1) * rowH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const carve = (text, y, font, spacing) => {
      g.font = font;
      if ('letterSpacing' in g) g.letterSpacing = spacing + 'px';
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillText(text, w / 2 + 1.5, y + 1.5, w - 30);
      g.fillStyle = '#2f2a24'; g.fillText(text, w / 2, y, w - 30);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    };
    // frieze quad is ~15.6:1 while the atlas row is 8:1 -> draw condensed by 1/1.95 and letter-spaced to fill
    {
      const sx = 1 / 1.95, target = (w - 40) / sx, text = 'WENTWORTH INSTITUTE';
      g.save(); g.translate(w / 2, rowH * 0.54); g.scale(sx, 1);
      g.font = '500 84px Georgia, "Times New Roman", serif';
      const tw = g.measureText(text).width, sp = Math.max(0, (target - tw) / text.length);
      if ('letterSpacing' in g) g.letterSpacing = sp + 'px';
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillText(text, 2 + sp / 2, 2);
      g.fillStyle = '#2f2a24'; g.fillText(text, sp / 2, 0);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.restore();
    }
    // plaque: dark bronze panel with light letters
    g.fillStyle = '#2a2622'; g.fillRect(260, rowH + 22, w - 520, rowH - 44);
    g.font = 'bold 52px Georgia, serif'; g.fillStyle = '#e8dfc8'; g.fillText('WENTWORTH HALL', w / 2, rowH * 1.5, w - 560);
    carve('WENTWORTH INSTITUTE OF TECHNOLOGY', rowH * 2.42, 'bold 50px Georgia, "Times New Roman", serif', 3);
    g.font = '36px Georgia, serif'; g.fillStyle = '#7a1420'; g.fillText('FOUNDED 1904', w / 2, rowH * 2.8);
    // row 'plate': Wentworth seal (red shield on gold ring) for the door transom
    { const cx = w / 2, cy = rowH * 3.5, R = rowH * 0.44;
      g.fillStyle = '#2a2622'; g.fillRect(cx - R * 1.6, cy - R * 1.1, R * 3.2, R * 2.2);
      g.fillStyle = '#c9a85a'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#8a1424'; g.beginPath(); g.moveTo(cx - R * 0.55, cy - R * 0.6); g.lineTo(cx + R * 0.55, cy - R * 0.6); g.lineTo(cx + R * 0.55, cy + R * 0.1); g.quadraticCurveTo(cx, cy + R * 0.85, cx - R * 0.55, cy + R * 0.1); g.closePath(); g.fill();
      g.fillStyle = '#e8dfc8'; g.fillRect(cx - R * 0.08, cy - R * 0.5, R * 0.16, R * 0.9); g.fillRect(cx - R * 0.4, cy - R * 0.2, R * 0.8, R * 0.14); }
  });
}

export function wqMaterials(K) {
  if (!K.M.wqBrick) {
    const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o });
    K.addMaterial('wqBrick', std({ map: brickTex([122, 90, 74], [150, 140, 128], 9101) }));
    K.addMaterial('wqBuff', std({ map: brickTex([168, 142, 108], [190, 182, 164], 9102, { dark: 0.85 }) }));
    // grey slate (refs read mid grey #7c8086 overcast; kit 'slate' is much darker) - 0.3 x 0.2 m courses
    K.addMaterial('wqSlate', std({ map: canvasTexture(256, 256, (g, w, h) => {
      const r = rng(9103);
      g.fillStyle = '#4c5260'; g.fillRect(0, 0, w, h);
      const rows = 16, cols = 10, bh = h / rows, bw = w / cols;
      for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
        const v = 96 + (r() - 0.5) * 20;
        g.fillStyle = `rgb(${v | 0},${(v + 8) | 0},${(v + 22) | 0})`;
        g.fillRect(i * bw + (j % 2) * bw / 2 + 1, j * bh + 1, bw - 2, bh - 2);
      }
    }, { repeat: [1 / 3.0, 1 / 3.2] }), roughness: 0.7 }));
    // limestone / cast stone trim: greyer than kit witTrim (refs sunlit ~#c2bcae, overcast #948b82)
    // limestone / cast stone: rendered warm grey ~#aaa395 (base [170,163,150]; lead review); ashlar courses 0.62 m with visible joints
    K.addMaterial('wqStone', std({ map: canvasTexture(512, 512, (g, w, h) => {
      const r = rng(9104);
      g.fillStyle = '#aaa396'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * w, r() * h, 2, 2); }
      const rows = 4, ch = h / rows;                       // tile 2.48 m -> 0.62 m courses, 1.24 m blocks
      for (let j = 0; j < rows; j++) {
        g.fillStyle = `rgba(${150 + r() * 30 | 0},${145 + r() * 25 | 0},${130 + r() * 20 | 0},0.18)`; g.fillRect(0, j * ch, w, ch);
        g.fillStyle = 'rgba(52,46,40,0.95)'; g.fillRect(0, j * ch, w, 5);
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, j * ch + 5, w, 3);
        for (let k = 0; k < 2; k++) { const x = ((k + (j % 2) * 0.5) * w) / 2; g.fillStyle = 'rgba(52,46,40,0.9)'; g.fillRect(x, j * ch, 5, ch); }
      }
    }, { repeat: [1 / 2.48, 1 / 2.48] }), roughness: 0.78 }));
    // smooth dressed limestone for column shafts, capitals, cartouches (no ashlar joints -> reads as round drums)
    K.addMaterial('wqColumn', std({ map: canvasTexture(256, 256, (g, w, h) => {
      const r = rng(9105);
      g.fillStyle = '#b3ac9e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 2, 2); }
      g.fillStyle = 'rgba(70,64,56,0.18)'; g.fillRect(0, 0, w, 2);                    // faint drum joint every 1.6 m
    }, { repeat: [1 / 1.6, 1 / 1.6] }), roughness: 0.65 }));
    const st = signTex(); st.anisotropy = 8;
    K.addMaterial('wqSign', std({ map: st, roughness: 0.75 }), { shadow: false });
  }
  return K.M;
}
