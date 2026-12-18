// Private materials for the Back Bay Fens gatehouses (Stony Brook Gatehouse + Fens Gatehouse #1).
// Colours sampled from SUNLIT reference areas (Commons "Stony Brook Gatehouse, Boston MA" 2012, John Phelan,
// CC BY-SA 3.0; "Newer Stony Brook Gatehouse, July 2021", Pi.1415926535, CC BY-SA 4.0) — see spec.md.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const rgb = (c, f = 1) => `rgb(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;

/** Irregular coursed rubble / random ashlar as on both gatehouses (Commons 2012 + 2021, fenway lead review r1):
 *  muted brown / rust / tan stones with ~35 % grey, low saturation and low contrast, course heights and stone
 *  lengths varying stone by stone, small stones packed between the large ones, thin darker red-brown joints. */
function ashlarTex(seed, T = 3.6) {
  const r = rng(seed);
  const warm = [[128, 104, 88], [136, 100, 80], [148, 128, 108], [118, 96, 82], [142, 116, 96], [124, 108, 96], [152, 134, 116], [112, 90, 78]];
  const grey = [[120, 114, 107], [108, 103, 98], [128, 121, 113], [114, 108, 102], [100, 96, 92]];
  const pick = () => (r() < 0.36 ? grey : warm)[(r() * 5) | 0] || warm[0];
  const S = 1024, px = S / T, j = 1.6; // joint half-width ~1.1 cm
  return canvasTexture(S, S, (g, w, h) => {
    g.fillStyle = 'rgb(104,78,66)'; g.fillRect(0, 0, w, h); // thin dark red-brown mortar
    const stone = (x0, y0, ww, hh) => {
      for (const ox of [0, -S, S]) {
        const X = x0 + ox + j, Y = y0 + j, W = ww - 2 * j, H = hh - 2 * j;
        if (X > S || X + W < 0 || W < 2 || H < 2) continue;
        const c = pick(), f = 0.94 + r() * 0.12;
        g.fillStyle = rgb(c, f); g.fillRect(X, Y, W, H);
        // gentle rock-face shading (low contrast)
        g.fillStyle = 'rgba(255,250,240,0.06)'; g.fillRect(X, Y, W, Math.min(4, H / 4));
        g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(X, Y + H - 3, W, 3);
        for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '240,230,215' : '50,40,34'},${0.03 + r() * 0.05})`; g.fillRect(X + r() * Math.max(1, W - 10), Y + r() * Math.max(1, H - 8), 4 + r() * 16, 3 + r() * 9); }
      }
    };
    let y = 0;
    while (y < S - 1) {
      let ch = (0.22 + r() * 0.34) * px; if (S - y - ch < 0.2 * px) ch = S - y;
      let x = -r() * 0.5 * px;
      while (x < S) {
        const bw = (0.25 + r() * 0.95) * px, q = r();
        if (q < 0.22 && ch > 0.3 * px) {            // two smaller stones stacked in the course
          const sp = ch * (0.35 + r() * 0.3), bw2 = bw * (0.6 + r() * 0.5);
          stone(x, y, bw, sp); stone(x, y + sp, bw2, ch - sp);
          if (bw2 < bw) stone(x + bw2, y + sp, bw - bw2, ch - sp);
        } else if (q < 0.34) {                       // small packing stone(s) between large ones
          const sw = (0.12 + r() * 0.16) * px;
          stone(x, y, sw, ch * (0.4 + r() * 0.3)); stone(x, y + ch * 0.55, sw, ch * 0.45);
          x += sw; continue;
        } else stone(x, y, bw, ch * (0.86 + r() * 0.14));   // slightly short stones leave ragged bed joints
        x += bw;
      }
      y += ch;
    }
    for (let i = 0; i < 16000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.045)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
  }, { repeat: [1 / T, 1 / T] });
}

/** Rock-faced grey granite in regular courses (water table, quoins, surrounds, steps). */
function graniteTex(seed, { T = 2.4, rows = 6, base = [118, 117, 114] } = {}) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(150,147,140)'; g.fillRect(0, 0, w, h); // joints
    const bh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = -r() * 40;
      while (x < w) {
        const bw = 40 + r() * 70;
        g.fillStyle = rgb(base, 0.8 + r() * 0.32);
        for (const ox of [0, -w]) g.fillRect(x + ox + 1.5, row * bh + 1.5, bw - 3, bh - 3);
        x += bw;
      }
    }
    for (let i = 0; i < 6000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,20,24,0.16)' : 'rgba(255,255,255,0.14)'; g.fillRect(r() * w, r() * h, 1.4, 1.4); }
  }, { repeat: [1 / T, 1 / T] });
}

/** Weathered shingle / slate roof: thin courses, staggered butt joints. */
function shingleTex(seed, base) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = rgb(base, 0.8); g.fillRect(0, 0, w, h);
    const rows = 16, bh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = (row % 2) * 9 - 18;
      while (x < w) { const bw = 12 + r() * 16; g.fillStyle = rgb(base, 0.85 + r() * 0.3); g.fillRect(x + 0.8, row * bh, bw - 1.6, bh - 1.4); x += bw; }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, row * bh + bh - 1.6, w, 1.6);
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

function woodTex(seed, base, size = 1.2) {
  const r = rng(seed);
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = rgb(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(0, r() * h, w, 1 + r() * 2); }
    for (let i = 0; i < 800; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.2, 1.2); }
  }, { repeat: [1 / size, 1 / size] });
}

function gravelTex(seed) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(150,144,134)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 90 + r() * 120; g.fillStyle = `rgb(${v | 0},${(v * 0.96) | 0},${(v * 0.9) | 0})`; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
  }, { repeat: [1 / 1.5, 1 / 1.5] });
}

/** Sign atlas (512 x 512): regions in UV space, used with explicit UVs by the module.
 *  A: wall plaque (dark green, "SHATTUCK VISITOR CENTER")   B: Emerald Necklace info board (maroon)
 *  C: interpretive lectern panel face (green, map + text)    D: vertical "VISITOR CENTER" door-side sign */
export const ATLAS = {
  plaque: [0, 0.75, 0.5, 1.0],
  board: [0.5, 0.5, 1.0, 1.0],
  panel: [0, 0.5, 0.5, 0.75],
  vert: [0, 0, 0.125, 0.5],
  black: [0.9, 0.02, 0.98, 0.1],
};
function signAtlas() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#151515'; g.fillRect(0, 0, w, h);
    // A plaque: top-left 256 x 128 (canvas y 0..128)
    g.fillStyle = '#1f4a34'; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#d9d2b8'; g.lineWidth = 4; g.strokeRect(8, 8, 240, 112);
    g.fillStyle = '#efe9d2'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 30px Georgia, serif'; g.fillText('SHATTUCK', 128, 40);
    g.font = 'bold 22px Georgia, serif'; g.fillText('VISITOR CENTER', 128, 72);
    g.font = '15px Georgia, serif'; g.fillText('Emerald Necklace Conservancy', 128, 100);
    // C interpretive panel: 256 x 128 at canvas y 128..256
    g.fillStyle = '#245a3c'; g.fillRect(0, 128, 256, 128);
    g.fillStyle = '#d8d0b0'; g.fillRect(12, 140, 110, 104);
    g.fillStyle = '#7fa0b8'; g.beginPath(); g.moveTo(20, 230); g.bezierCurveTo(50, 170, 80, 220, 112, 150); g.lineTo(112, 160); g.bezierCurveTo(80, 230, 50, 180, 24, 240); g.fill();
    g.fillStyle = '#e8e2cc'; g.textAlign = 'left'; g.font = 'bold 15px sans-serif'; g.fillText('THE BACK BAY FENS', 132, 150);
    g.fillStyle = 'rgba(232,226,204,0.7)'; for (let i = 0; i < 7; i++) g.fillRect(132, 166 + i * 11, 110 - (i % 3) * 12, 4);
    // B maroon board: right half top (canvas x 256..512, y 0..256)
    g.fillStyle = '#7a2a3c'; g.fillRect(256, 0, 256, 256);
    g.fillStyle = '#8e3a4e'; g.fillRect(270, 14, 228, 228);
    g.fillStyle = '#efe6e0'; g.textAlign = 'center'; g.font = 'bold 22px Georgia, serif';
    g.fillText('THE EMERALD', 384, 50); g.fillText('NECKLACE', 384, 78);
    g.fillStyle = '#3f7a4a'; g.beginPath(); g.ellipse(384, 150, 70, 50, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#efe6e0'; g.font = '14px sans-serif'; g.fillText('Shattuck Visitor Center', 384, 222);
    // D vertical door sign: canvas x 0..64, y 256..512
    g.fillStyle = '#1c1c1c'; g.fillRect(0, 256, 64, 256);
    g.save(); g.translate(32, 384); g.rotate(-Math.PI / 2); g.fillStyle = '#f2f0e8'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('VISITOR CENTER', 0, 0); g.restore();
  }, {});
}

export function gatehouseMaterials(K) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o });
  const add = (n, m, o) => K.addMaterial(n, m, o);
  add('fgAshlar', std({ map: ashlarTex(9101) }));
  add('fgGranite', std({ map: graniteTex(9102), roughness: 0.82 }));
  add('fgRoof', std({ map: shingleTex(9103, [104, 100, 98]), roughness: 0.9 }));     // SB slate / dark shingle
  add('fgRoofWood', std({ map: shingleTex(9108, [98, 90, 82]), roughness: 0.95 }));  // GH#1 weathered wood shingle
  add('fgRedWood', std({ map: woodTex(9104, [136, 58, 40]), roughness: 0.7 }));     // SB rafter tails, soffit, sash
  add('fgBrownWood', std({ map: woodTex(9105, [92, 80, 70]), roughness: 0.8 }));   // GH#1 weathered rafter tails / soffit
  add('fgGlass', std({ color: 0x2c2a2a, roughness: 0.15, metalness: 0.4 }));      // GH#1 (unoccupied service bldg)
  add('fgGlassLit', std({ color: 0x2e2c2b, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.15, metalness: 0.4 }), { night: 0.9, shadow: false });
  add('fgGreen', std({ color: 0x24432f, roughness: 0.5, metalness: 0.3 }));         // fountain, lectern frames
  add('fgSign', std({ map: signAtlas(), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 }), { shadow: false });
  add('fgGravel', std({ map: gravelTex(9107), roughness: 1 }), { shadow: false });
  return K.M;
}
