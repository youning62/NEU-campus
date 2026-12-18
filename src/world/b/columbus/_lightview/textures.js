// Lightview: procedural textures (all canvas, no image files).
//  - brick(base): 512² tile = 4 m x 4 m running-bond brick (Columbus block / SE wing red-orange; south block tan)
//  - panel(): 512² tile = 6.0 m x 6.1 m white metal/fibre-cement panels (tower), joints per floor (3.05 m) + every 1.5 m
//  - glassAtlas(): 1024² = 8 x 8 cells of window "views" (frame + glass + blinds), with a matching emissive map:
//      rows 0-4  residential windows (cols 4-7 have a centre mullion), ~45 % lit at night
//      row 5     bay / corner glass (2 mullions + transom)
//      row 6     connector curtain wall (blue glass + spandrel), col 7 = grey louvre panel (south block)
//      row 7     ground-floor storefront / lobby (warm interior, always lit at night)
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const C = (hex) => new THREE.Color(hex);
const hex = (c) => '#' + c.getHexString();

export function brickTexture(base, seed = 1, { course = 9.75, len = 25.4 } = {}) {
  const R = rng(seed);
  const t = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = hex(C(base).multiplyScalar(0.72).lerp(C('#b9b2a6'), 0.35)); g.fillRect(0, 0, w, h); // mortar
    const rows = Math.round(h / course), ch = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * len * 0.5;
      for (let x = -len + off; x < w; x += len) {
        const c = C(base).multiplyScalar(0.84 + R() * 0.3);
        if (R() < 0.08) c.lerp(C('#5a2a1e'), 0.25);
        g.fillStyle = hex(c); g.fillRect(x + 1, r * ch + 1, len - 2, ch - 2);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 4, 1 / 4);
  return t;
}

export function panelTexture(G = 5.2) {
  const R = rng(742);
  const t = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#e9eae6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const v = 222 + R() * 26 | 0; g.fillStyle = `rgba(${v},${v},${v - 2},0.5)`; g.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 5); }
    // panel shading: every 1.5 m a slightly different tone
    for (let k = 0; k < 4; k++) for (let r = 0; r < 4; r++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '150,150,150'},${0.03 + R() * 0.04})`; g.fillRect(k * 128, r * 128, 128, 128); }
    g.fillStyle = 'rgba(105,110,114,0.55)';
    for (const fy of [0, 256]) g.fillRect(0, fy, w, 3);            // floor joints (2 floors per tile)
    for (const fy of [86, 342]) g.fillRect(0, fy, w, 1.5);         // mid joints
    for (let k = 0; k <= 4; k++) g.fillRect(k * 128, 0, 2, h);     // vertical joints 1.5 m
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 6.0, 1 / 6.1);
  t.offset.set(0, -G / 6.1 + 1 / 6.1 * 0); // floor joints line up with floor levels G + k * 3.05
  return t;
}

const N = 8, S = 128;
function glassGrad(g, x, y, w, h, R, c0, c1) {
  const gr = g.createLinearGradient(x, y + h, x + w * 0.35, y);
  const k = 0.85 + R() * 0.3;
  gr.addColorStop(0, hex(C(c0).multiplyScalar(k))); gr.addColorStop(1, hex(C(c1).multiplyScalar(k)));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  // diagonal sky reflection streak
  g.fillStyle = 'rgba(255,255,255,0.07)';
  g.beginPath(); g.moveTo(x + w * 0.2, y); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.25, y + h); g.lineTo(x - w * 0.1, y + h); g.fill();
}

export function glassAtlas() {
  const R = rng(744);
  const lit = []; // [x,y,w,h,mode]
  const map = canvasTexture(N * S, N * S, (g) => {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = c * S, y = r * S;
      if (r <= 4) {
        // residential window: dark frame, glass, optional blinds/curtain, lower vent transom
        g.fillStyle = '#34383c'; g.fillRect(x, y, S, S);
        glassGrad(g, x + 7, y + 7, S - 14, S - 14, R, '#2c3946', '#8ea4b6');
        if (R() < 0.45) { g.fillStyle = R() < 0.5 ? 'rgba(226,218,196,0.85)' : 'rgba(186,182,172,0.8)'; g.fillRect(x + 7, y + 7, S - 14, (S - 14) * (0.15 + R() * 0.5)); }
        if (R() < 0.25) { g.fillStyle = 'rgba(40,36,30,0.5)'; g.fillRect(x + 7 + R() * 60, y + S * 0.45, 20 + R() * 30, S * 0.48); }
        g.fillStyle = '#34383c';
        g.fillRect(x, y + S * 0.74, S, 6);                       // transom (lower vent panel)
        if (c >= 4) g.fillRect(x + S / 2 - 3, y, 6, S);           // centre mullion (wide windows)
        lit.push([x + 7, y + 7, S - 14, S - 14, 'win']);
      } else if (r === 5) {
        g.fillStyle = '#2b3036'; g.fillRect(x, y, S, S);
        glassGrad(g, x + 4, y + 4, S - 8, S - 8, R, '#22303c', '#7d95a8');
        if (R() < 0.4) { g.fillStyle = 'rgba(220,212,190,0.75)'; g.fillRect(x + 4, y + 4, S - 8, (S - 8) * (0.2 + R() * 0.4)); }
        g.fillStyle = '#2b3036'; g.fillRect(x + S / 2 - 3, y, 6, S); g.fillRect(x, y + S * 0.78, S, 5);
        lit.push([x + 4, y + 4, S - 8, S - 8, 'win']);
      } else if (r === 6 && c < 7) {
        // blue curtain wall: vision glass + light-blue spandrel band at the slab
        glassGrad(g, x, y, S, S, R, '#22405c', '#7aa2c4');
        g.fillStyle = 'rgba(160,190,214,0.55)'; g.fillRect(x, y + S * 0.8, S, S * 0.2);
        g.fillStyle = '#9fb1bf'; g.fillRect(x, y + S * 0.8 - 2, S, 4); g.fillRect(x, y, 3, S); g.fillRect(x + S - 3, y, 3, S);
        lit.push([x + 3, y + 2, S - 6, S * 0.78, 'cw']);
      } else if (r === 6) {
        // grey horizontal louvre / metal panel
        g.fillStyle = '#7f8487'; g.fillRect(x, y, S, S);
        g.fillStyle = '#5d6265'; for (let k = 4; k < S; k += 11) g.fillRect(x, y + k, S, 4);
        g.fillStyle = '#9da2a4'; g.fillRect(x, y, S, 3); g.fillRect(x, y + S - 3, S, 3);
      } else {
        // storefront / lobby: interior visible behind glass, dark aluminium frame, transom near top
        const gr = g.createLinearGradient(x, y + S, x, y);
        gr.addColorStop(0, '#3a332c'); gr.addColorStop(0.45, '#5e646a'); gr.addColorStop(1, '#8aa0b2');
        g.fillStyle = gr; g.fillRect(x, y, S, S);
        g.fillStyle = 'rgba(205,175,135,0.35)'; g.fillRect(x + 10, y + S * 0.55, S - 20, S * 0.25);
        for (let i = 0; i < 3; i++) if (R() < 0.6) { g.fillStyle = 'rgba(30,26,22,0.55)'; g.fillRect(x + R() * (S - 20), y + S * (0.5 + R() * 0.15), 8 + R() * 14, S); }
        g.fillStyle = '#2a2d30'; g.fillRect(x, y, 5, S); g.fillRect(x + S - 5, y, 5, S); g.fillRect(x, y + S * 0.22, S, 5); g.fillRect(x, y + S - 8, S, 8);
        lit.push([x + 5, y + S * 0.22 + 5, S - 10, S * 0.78 - 13, 'store']);
        lit.push([x + 5, y, S - 10, S * 0.22, 'transom']);
      }
    }
  });
  const emissiveMap = canvasTexture(N * S, N * S, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, N * S, N * S);
    const R2 = rng(77);
    for (const [x, y, w, h, mode] of lit) {
      if (mode === 'store' || mode === 'transom') {
        const k = mode === 'store' ? 0.75 + R2() * 0.25 : 0.3;
        const gr = g.createLinearGradient(x, y + h, x, y);
        gr.addColorStop(0, `rgb(${150 * k | 0},${118 * k | 0},${80 * k | 0})`); gr.addColorStop(0.5, `rgb(${255 * k | 0},${214 * k | 0},${160 * k | 0})`); gr.addColorStop(1, `rgb(${235 * k | 0},${210 * k | 0},${175 * k | 0})`);
        g.fillStyle = gr; g.fillRect(x, y, w, h);
        continue;
      }
      if (mode === 'cw' ? R2() > 0.7 : R2() > 0.45) continue;
      const k = 0.45 + R2() * 0.55, warm = R2() < 0.75;
      g.fillStyle = warm ? `rgb(${255 * k | 0},${204 * k | 0},${138 * k | 0})` : `rgb(${205 * k | 0},${222 * k | 0},${255 * k | 0})`;
      g.fillRect(x, y, w, h);
      if (mode === 'win' && R2() < 0.5) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y, w, h * (0.2 + R2() * 0.4)); } // blinds
    }
  });
  return { map, emissiveMap };
}

/** UV rect of an atlas cell (col c, row r from the top), slightly inset. */
export function cellUV(c, r) {
  const e = 1.5 / (N * S);
  return [c / N + e, 1 - (r + 1) / N + e, (c + 1) / N - e, 1 - r / N - e];
}

/** LIGHTVIEW fascia sign: logo mark + letters, transparent background. Returns {texture, aspect}. */
export function lightviewSign() {
  const W = 1024, H = 128;
  const tex = canvasTexture(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#3f4448'; g.fillStyle = '#3f4448'; g.lineWidth = 9;
    // logo: two interlocking chevrons (light rays) left of the word
    g.beginPath(); g.moveTo(20, 30); g.lineTo(60, 100); g.lineTo(100, 30); g.stroke();
    g.beginPath(); g.moveTo(52, 30); g.lineTo(92, 100); g.lineTo(132, 30); g.stroke();
    g.font = '600 88px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textBaseline = 'middle';
    const txt = 'LIGHTVIEW'; let x = 168;
    for (const ch of txt) { g.fillText(ch, x, H / 2 + 4); x += g.measureText(ch).width + 14; }
  });
  return { texture: tex, aspect: W / H };
}
