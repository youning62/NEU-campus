// Procedural textures for st-cyprians-church (all canvas; uv in metres, 1 tile = 2 m unless noted).
import { canvasTexture, rng } from '../../../../core/util.js';

const rep = { repeat: [0.5, 0.5] };

/** running-bond brick, coloured (material colour white). 2 m tile: 26 courses of 7.7 cm, 8.6 bricks of 23 cm */
export function brickTex(base, mortar, seed = 3, vary = 0.12) {
  return canvasTexture(512, 512, (g, w, h) => {
    const R = rng(seed);
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const rows = 26, ch = h / rows, bw = w / 8.7;
    const [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16));
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw * 0.5;
      for (let x = -bw + off; x < w; x += bw) {
        const k = 1 + (R() - 0.5) * 2 * vary, warm = (R() - 0.5) * 14;
        g.fillStyle = `rgb(${Math.min(255, r0 * k + warm) | 0},${Math.min(255, g0 * k) | 0},${Math.min(255, b0 * k - warm * 0.5) | 0})`;
        g.fillRect(x + 1.2, r * ch + 1.2, bw - 2.4, ch - 2.4);
      }
    }
  }, rep);
}

/** asphalt / slate shingles: 14 cm courses, staggered tabs (u along the eave, v up the slope) */
export function shingleTex() {
  return canvasTexture(512, 512, (g, w, h) => {
    const R = rng(11);
    g.fillStyle = '#9a9184'; g.fillRect(0, 0, w, h);
    const rows = 14, ch = h / rows, tw = w / 6;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * tw * 0.5;
      for (let x = -tw + off; x < w; x += tw) {
        const v = 128 + (R() - 0.5) * 40;
        g.fillStyle = `rgb(${v + 14 | 0},${v + 6 | 0},${v - 4 | 0})`;
        g.fillRect(x + 1, r * ch, tw - 2, ch - 2);
      }
      g.fillStyle = 'rgba(30,28,26,0.45)'; g.fillRect(0, r * ch + ch - 3, w, 3);
    }
    for (let i = 0; i < 1800; i++) { const v = R() * 255; g.fillStyle = `rgba(${v},${v},${v},0.08)`; g.fillRect(R() * w, R() * h, 2, 2); }
  }, rep);
}

/** leaded stained glass (diamond quarries + jewel colours). Day map (dark, slightly reflective) + emissive map. 1 m tile */
export function stainedTex() {
  const cols = ['#7a1f2b', '#1f3f7a', '#c8a032', '#2f6a3a', '#8a4a9a', '#b8642a', '#3a6aa8'];
  const draw = (night) => (g, w, h) => {
    const R = rng(21);
    g.fillStyle = '#141414'; g.fillRect(0, 0, w, h);
    const n = 6, cw = w / n, chh = h / (n * 1.6);
    for (let j = -1; j < n * 1.6 + 1; j++) for (let i = -1; i <= n; i++) {
      const cx = i * cw + (j % 2 ? cw / 2 : 0), cy = j * chh;
      const c = cols[(R() * cols.length) | 0];
      g.fillStyle = c; g.globalAlpha = night ? 0.95 : 0.55;
      g.beginPath(); g.moveTo(cx, cy - chh + 2); g.lineTo(cx + cw / 2 - 2, cy); g.lineTo(cx, cy + chh - 2); g.lineTo(cx - cw / 2 + 2, cy); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    if (!night) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.15)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  };
  const o = { repeat: [1, 1] };
  return { map: canvasTexture(256, 256, draw(false), o), em: canvasTexture(256, 256, draw(true), o) };
}

/** fibre-cement panels with a joint grid (panel pw x ph m) on a 2 m tile */
export function panelTex(base, pw = 1.0, ph = 0.5, seed = 5, joint = 'rgba(60,60,60,0.35)') {
  return canvasTexture(256, 256, (g, w, h) => {
    const R = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const nx = Math.round(2 / pw), ny = Math.round(2 / ph);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = (R() - 0.5) * 0.06; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect((i * w) / nx, (j * h) / ny, w / nx, h / ny); }
    g.fillStyle = joint;
    for (let j = 0; j < ny; j++) g.fillRect(0, (j * h) / ny, w, 1.5);
    for (let i = 0; i < nx; i++) g.fillRect((i * w) / nx, 0, 1.5, h);
  }, rep);
}
