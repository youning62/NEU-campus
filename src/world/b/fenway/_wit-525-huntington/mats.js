// Private materials for 525 Huntington Ave (Wentworth student apartments, 2002-ish).
// Colours sampled from Mapillary refs (research/buildings/wit-525-huntington/spec.md).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

/** pale cream / buff brick (sunlit avg ~#ddd3bb), smooth blend, mortar close to brick; running bond; 1 tile = 2.4 m */
function brickTex() {
  const r = rng(5250);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(206,198,180)'; g.fillRect(0, 0, w, h);
    const rows = 36, cols = 12, bh = h / rows, bw = w / cols; // 2.4 m / 36 = 66 mm courses, 200 mm bricks
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const k = r();
        let c;
        if (k < 0.025) c = [184, 164, 132];         // rare darker units (<3 %)
        else if (k < 0.25) c = [224, 212, 186];     // light buff
        else c = [214, 200, 170];                    // cream body
        const f = 1 + (r() - 0.5) * 0.06;
        g.fillStyle = `rgb(${(c[0] * f) | 0},${(c[1] * f) | 0},${(c[2] * f) | 0})`;
        g.fillRect(i * bw + off + 1.0, row * bh + 1.0, bw - 2.0, bh - 1.8);
      }
    }
    for (let i = 0; i < 1200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.04)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

/** punched window atlas: 4 cells (u 0..1 -> 4 variants), each cell = whole opening:
 *  bottom 21 %: sea-green aluminium spandrel panel, above: green frame, 2 lites (left fixed, right casement) */
function windowAtlas(lit) {
  const r = rng(lit ? 77 : 76);
  return canvasTexture(lit ? 512 : 1024, lit ? 128 : 256, (g, W, H) => {
    const cw = W / 4;
    g.fillStyle = lit ? '#000' : '#b4cbc1'; g.fillRect(0, 0, W, H); // light sea-green frames
    for (let c = 0; c < 4; c++) {
      const x0 = c * cw, panelTop = H * 0.79, f = (v) => v * cw;
      const gx0 = x0 + f(0.045), gx1 = x0 + cw - f(0.045), gy0 = H * 0.035, gy1 = panelTop - H * 0.03;
      if (!lit) {
        // panel (lower part) with faint horizontal reveal line
        g.fillStyle = '#a9c3b8'; g.fillRect(x0 + f(0.02), panelTop, cw - f(0.04), H - panelTop - H * 0.01);
        g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x0 + f(0.02), panelTop + (H - panelTop) * 0.5, cw - f(0.04), 2);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x0, panelTop, cw, 2);
      }
      for (const [a, b] of [[gx0, x0 + cw * 0.5 - f(0.02)], [x0 + cw * 0.5 + f(0.02), gx1]]) {
        if (lit) {
          const on = (c === 0 || c === 2) ? r() < 0.85 : r() < 0.25;
          const k = 0.75 + r() * 0.25;
          g.fillStyle = on ? `rgb(${(250 * k) | 0},${(214 * k) | 0},${(150 * k) | 0})` : '#050505';
          g.fillRect(a, gy0, b - a, gy1 - gy0);
          continue;
        }
        const gr = g.createLinearGradient(0, gy0, 0, gy1);
        gr.addColorStop(0, '#c9d8df'); gr.addColorStop(0.45, '#8fa3ad'); gr.addColorStop(1, '#5a6a72');
        g.fillStyle = gr; g.fillRect(a, gy0, b - a, gy1 - gy0);
        // interior: blinds / curtains on some lites
        if (r() < 0.45) { const bh = (gy1 - gy0) * (0.2 + r() * 0.6); g.fillStyle = r() < 0.5 ? 'rgba(232,228,214,0.85)' : 'rgba(200,190,170,0.75)'; g.fillRect(a, gy0, b - a, bh); for (let y = gy0; y < gy0 + bh; y += 4) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(a, y, b - a, 1); } }
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(a, gy0); g.lineTo(a + (b - a) * 0.6, gy0); g.lineTo(a, gy0 + (gy1 - gy0) * 0.5); g.fill();
      }
      if (!lit) { g.fillStyle = '#a3bfb4'; g.fillRect(x0 + cw * 0.5 - f(0.02), 0, f(0.04), panelTop); g.fillRect(x0, panelTop - H * 0.03, cw, H * 0.03); }
    }
  }, { srgb: true });
}

/** glass stack / bay curtain wall: 1 tile = 2 modules wide x 1 floor (v=0 at floor line).
 *  slab spandrel 0-0.06, short lower lite to 0.25, tall lite to 0.95, spandrel to 1. Silver mullions. */
function curtainAtlas(lit) {
  const r = rng(lit ? 79 : 78);
  const S = lit ? 128 : 256;
  return canvasTexture(S, S, (g, W, H) => {
    const Y = (v) => H * (1 - v);
    g.fillStyle = lit ? '#000' : '#e4e7e7'; g.fillRect(0, 0, W, H);
    if (!lit) { g.fillStyle = '#a7b0b4'; g.fillRect(0, Y(1), W, Y(0.955) - Y(1)); g.fillRect(0, Y(0.06), W, Y(0) - Y(0.06)); }
    const m = W * 0.022;
    for (let i = 0; i < 2; i++) {
      const x0 = i * W / 2 + m, x1 = (i + 1) * W / 2 - m;
      for (const [v0, v1] of [[0.075, 0.24], [0.26, 0.94]]) {
        if (lit) {
          const on = r() < 0.6, k = 0.75 + r() * 0.25;
          g.fillStyle = on ? `rgb(${(245 * k) | 0},${(215 * k) | 0},${(160 * k) | 0})` : '#000';
          g.fillRect(x0, Y(v1), x1 - x0, Y(v0) - Y(v1)); continue;
        }
        const gr = g.createLinearGradient(0, Y(v1), 0, Y(v0));
        gr.addColorStop(0, '#e0eaf0'); gr.addColorStop(0.5, '#b9cad4'); gr.addColorStop(1, '#93a7b2'); // sky-reflecting blue-grey
        g.fillStyle = gr; g.fillRect(x0, Y(v1), x1 - x0, Y(v0) - Y(v1));
        if (v1 > 0.5 && r() < 0.35) { g.fillStyle = 'rgba(236,234,224,0.55)'; g.fillRect(x0, Y(v1), x1 - x0, (Y(v0) - Y(v1)) * (0.15 + r() * 0.4)); }
      }
      if (!lit) { g.fillStyle = '#eceeee'; g.fillRect(i * W / 2 + W / 4 - 1, Y(0.94), 2, Y(0.26) - Y(0.94)); } // centre vertical of tall lite
    }
  }, { srgb: true });
}

/** light storefront glazing: 1 tile = one 1.5 m mullion module (u) x 4.1 m (v = y / 4.1); silver-white frames,
 *  transom at 3.0 m, base rail; light sky-reflecting glass with faint interior */
function storeAtlas(lit) {
  const r = rng(lit ? 81 : 80), S = lit ? 128 : 256;
  return canvasTexture(S, S, (g, W, H) => {
    const Y = (y) => H * (1 - y / 4.1), m = W * 0.035;
    g.fillStyle = lit ? '#000' : '#dfe2e2'; g.fillRect(0, 0, W, H);
    for (const [y0, y1] of [[0.12, 2.95], [3.05, 4.0]]) {
      if (lit) { const k = 0.8 + r() * 0.2; g.fillStyle = `rgb(${(250 * k) | 0},${(225 * k) | 0},${(175 * k) | 0})`; g.fillRect(m, Y(y1), W - 2 * m, Y(y0) - Y(y1)); continue; }
      const gr = g.createLinearGradient(0, Y(y1), 0, Y(y0));
      gr.addColorStop(0, '#d3e0e7'); gr.addColorStop(0.55, '#a5b8c2'); gr.addColorStop(1, '#7d8f99');
      g.fillStyle = gr; g.fillRect(m, Y(y1), W - 2 * m, Y(y0) - Y(y1));
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(m, Y(y1)); g.lineTo(W * 0.7, Y(y1)); g.lineTo(m, Y((y0 + y1) / 2)); g.fill();
    }
  }, { srgb: true });
}

/** sign atlas: top half = parapet band (cream cast stone), bottom half = plaza monument (light granite) */
function signAtlas() {
  return canvasTexture(1024, 256, (g, W, H) => {
    const half = (y0, bg, fg, sh) => {
      g.fillStyle = bg; g.fillRect(0, y0, W, H / 2);
      const r = rng(y0 + 3); for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'; g.fillRect(r() * W, y0 + r() * H / 2, 2, 2); }
      g.font = '600 74px "Times New Roman", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const txt = 'W E N T W O R T H';
      g.fillStyle = sh; g.fillText(txt, W / 2 + 2, y0 + H / 4 + 3);
      g.fillStyle = fg; g.fillText(txt, W / 2, y0 + H / 4);
    };
    half(0, '#ddd2b8', '#5a5246', 'rgba(255,255,255,0.35)');
    half(H / 2, '#cfcdc6', '#4a4a48', 'rgba(255,255,255,0.4)');
  }, { srgb: true });
}

export function w525Materials(K) {
  if (K.M.w525Brick) return;
  K.addMaterial('w525Brick', std({ map: brickTex(), roughness: 0.9 }));
  const wl = windowAtlas(true);
  K.addMaterial('w525Win', std({ map: windowAtlas(false), emissive: 0xffffff, emissiveMap: wl, emissiveIntensity: 0, roughness: 0.25, metalness: 0.2 }), { night: 0.9, shadow: false });
  const cl = curtainAtlas(true), cm = curtainAtlas(false);
  for (const t of [cl, cm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  K.addMaterial('w525Curtain', std({ map: cm, emissive: 0xffffff, emissiveMap: cl, emissiveIntensity: 0, roughness: 0.15, metalness: 0.35 }), { night: 0.8, shadow: false });
  const sl = storeAtlas(true), sm = storeAtlas(false);
  for (const t of [sl, sm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  K.addMaterial('w525Store', std({ map: sm, emissive: 0xffffff, emissiveMap: sl, emissiveIntensity: 0, roughness: 0.12, metalness: 0.3 }), { night: 0.9, shadow: false });
  K.addMaterial('w525Sign', std({ map: signAtlas(), roughness: 0.75 }));
}
