// Private materials for the Annunciation Greek Orthodox Cathedral (514 Parker St, Ralph Adams Cram 1923).
// Colours sampled from sunlit Commons photos (research/buildings/annunciation-cathedral/spec.md):
//   buff brick #d6b88c (sunlit, Commons 02 tower face), white cast stone #f4f4f5, verdigris copper #87b8b8,
//   doors painted verdigris #4c5348, dark window glass #37434a / oculi #1d2938.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

/** buff tan brick, running bond, 1 tile = 2.4 m (36 courses). rustic: deep recessed joint every 6 courses (0.4 m) */
function brickTex(seed, rustic) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(206,194,170)'; g.fillRect(0, 0, w, h);
    const rows = 36, cols = 12, bh = h / rows, bw = w / cols;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const k = r();
        let c;
        if (k < 0.08) c = [178, 148, 108];        // darker flashed units
        else if (k < 0.3) c = [214, 190, 150];    // light buff
        else c = [200, 174, 132];                  // tan body
        const f = 1 + (r() - 0.5) * 0.08;
        g.fillStyle = `rgb(${(c[0] * f) | 0},${(c[1] * f) | 0},${(c[2] * f) | 0})`;
        g.fillRect(i * bw + off + 1.1, row * bh + 1.0, bw - 2.2, bh - 2.0);
      }
    }
    if (rustic) for (let row = 0; row < rows; row += 6) { // recessed band joint (shadow on top edge of the band below)
      g.fillStyle = 'rgba(70,56,38,0.85)'; g.fillRect(0, row * bh - 1, w, 4);
      g.fillStyle = 'rgba(255,245,225,0.18)'; g.fillRect(0, row * bh + 3, w, 1.5);
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

function plainTex(base, seed, amt, size) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${amt})` : `rgba(255,255,255,${amt})`; g.fillRect(r() * w, r() * h, 1.8, 1.8); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(40,50,50,${r() * 0.05})`; g.fillRect(r() * w, 0, 2 + r() * 5, h); }
  }, { repeat: [1 / size, 1 / size] });
}

/** window atlas, 4 cells across (u 0..1 -> cell c = [c/4, (c+1)/4]); each cell = whole opening, v 0 = sill.
 *  0: white-framed double-hung (upper / arched / aedicule windows)   1: dark multi-pane tripartite (ground floor)
 *  2: dark 1-over-1 (small ground / basement windows)               3: verdigris panelled double door (never lit) */
function windowAtlas(lit) {
  const r = rng(lit ? 2302 : 2301);
  const W = lit ? 512 : 1024, H = lit ? 128 : 256;
  return canvasTexture(W, H, (g) => {
    const cw = W / 4;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const lite = (x, y, w, h, warm = 1) => {
      if (lit) {
        const on = r() < 0.9, k = 0.7 + r() * 0.3;
        g.fillStyle = on ? `rgb(${(255 * k) | 0},${(200 * k * warm) | 0},${(130 * k * warm) | 0})` : '#080604';
        g.fillRect(x, y, w, h); return;
      }
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#4f5d66'); gr.addColorStop(0.5, '#34414a'); gr.addColorStop(1, '#262f36');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.55, y); g.lineTo(x, y + h * 0.45); g.fill();
    };
    // 0 white double-hung, 2 sashes
    {
      const x0 = 0, f = cw * 0.06;
      if (!lit) { g.fillStyle = '#e6e3da'; g.fillRect(x0, 0, cw, H); }
      lite(x0 + f, f, cw - 2 * f, H / 2 - f * 1.3);
      lite(x0 + f, H / 2 + f * 0.3, cw - 2 * f, H / 2 - f * 1.3);
      if (!lit) { g.fillStyle = '#e6e3da'; g.fillRect(x0 + cw / 2 - 2, 0, 4, H); }
    }
    // 1 dark tripartite multi-pane
    {
      const x0 = cw, f = cw * 0.04;
      if (!lit) { g.fillStyle = '#2a2826'; g.fillRect(x0, 0, cw, H); }
      const colsX = [0, 0.28, 0.72, 1];
      for (let c = 0; c < 3; c++) {
        const a = x0 + f + (cw - 2 * f) * colsX[c], b = x0 + f + (cw - 2 * f) * colsX[c + 1];
        for (let j = 0; j < 4; j++) { const y0 = f + (H - 2 * f) * j / 4; lite(a + 2, y0 + 2, b - a - 4, (H - 2 * f) / 4 - 4, 0.9); }
      }
    }
    // 2 dark 1-over-1
    {
      const x0 = cw * 2, f = cw * 0.07;
      if (!lit) { g.fillStyle = '#2b2b2a'; g.fillRect(x0, 0, cw, H); }
      lite(x0 + f, f, cw - 2 * f, H / 2 - f * 1.2);
      lite(x0 + f, H / 2 + f * 0.2, cw - 2 * f, H / 2 - f * 1.2);
    }
    // 3 door: verdigris painted panels with round bosses (W doors)
    if (!lit) {
      const x0 = cw * 3;
      g.fillStyle = '#44503f'; g.fillRect(x0, 0, cw, H);
      for (const lx of [x0 + 6, x0 + cw / 2 + 3]) {
        const lw = cw / 2 - 9;
        g.fillStyle = '#4b5a4d'; g.fillRect(lx, 6, lw, H - 12);
        for (let j = 0; j < 4; j++) {
          const py = 12 + j * (H - 24) / 4, ph = (H - 24) / 4 - 8;
          g.fillStyle = '#3d4a3d'; g.fillRect(lx + 6, py, lw - 12, ph);
          g.fillStyle = '#55675a'; g.fillRect(lx + 9, py + 3, lw - 18, ph - 6);
          g.fillStyle = '#4a5a4c'; g.beginPath(); g.arc(lx + lw / 2, py + ph / 2, Math.min(lw, ph) * 0.28, 0, Math.PI * 2); g.fill();
        }
      }
      g.fillStyle = '#26302a'; g.fillRect(x0 + cw / 2 - 2, 0, 4, H);
    }
  }, {});
}

export function acMaterials(K) {
  if (K.M.acBrick) return;
  K.addMaterial('acBrick', std({ map: brickTex(2311, false) }));
  K.addMaterial('acRustic', std({ map: brickTex(2312, true) }));
  K.addMaterial('acTrim', std({ map: plainTex([236, 234, 226], 2313, 0.035, 3), roughness: 0.65 }));
  K.addMaterial('acCopper', std({ map: plainTex([122, 168, 160], 2314, 0.06, 4), roughness: 0.55, metalness: 0.15 }));
  const mapW = windowAtlas(false), emW = windowAtlas(true);
  K.addMaterial('acWin', std({ map: mapW, emissive: 0xffffff, emissiveMap: emW, emissiveIntensity: 0, roughness: 0.25, metalness: 0.2 }), { night: 0.95, shadow: false });
}
