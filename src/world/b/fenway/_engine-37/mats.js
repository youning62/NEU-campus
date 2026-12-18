// Private materials for Boston Fire Department Engine 37 / Ladder 26 (560 Huntington Ave).
// Colours: Mapillary refs (research/buildings/engine-37/spec.md). The front faces NNW and is always in shade in the
// refs; the WSW wall is blown out to cream where sunlit (its shadowed part is the same red brick), so albedos were
// derived from shaded samples x ~1.6 (= stone pilaster shade #827765 -> sunlit buff ~#cdbfa3).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

/** red-brown face brick, light buff mortar, running bond; 1 tile = 2.4 m (36 courses of 67 mm) */
function brickTex() {
  const r = rng(3726);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(172,160,140)'; g.fillRect(0, 0, w, h);
    const rows = 36, cols = 12, bh = h / rows, bw = w / cols;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const k = r();
        let c = [146, 90, 70];
        if (k < 0.18) c = [124, 72, 56]; else if (k < 0.32) c = [160, 104, 80]; else if (k < 0.36) c = [104, 62, 52];
        const f = 1 + (r() - 0.5) * 0.12;
        g.fillStyle = `rgb(${(c[0] * f) | 0},${(c[1] * f) | 0},${(c[2] * f) | 0})`;
        g.fillRect(i * bw + off + 1.1, row * bh + 1.1, bw - 2.2, bh - 2.0);
      }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

/** buff cast stone / limestone trim, faint grain + weathering */
function stoneTex() {
  const r = rng(3727);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(204,190,164)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,50,40,0.07)' : 'rgba(255,255,255,0.07)'; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(70,64,56,${r() * 0.05})`; g.fillRect(r() * w, 0, 2 + r() * 5, h); }
  }, { repeat: [1 / 3, 1 / 3] });
}

/** window atlas, 4 cells across (u 0..1 -> cell c = u*4), v 0..1 = whole opening.
 *  0: 1-over-1 double-hung (3rd floor)   1: 2x2 casement/transom with pale shades (2nd floor, under awnings)
 *  2: double-hung with blinds            3: small 2-over-2 (ground floor / stair) */
function windowAtlas(lit) {
  const r = rng(lit ? 3731 : 3730);
  return canvasTexture(lit ? 512 : 1024, lit ? 256 : 512, (g, W, H) => {
    const cw = W / 4, fr = '#1d1e20';
    g.fillStyle = lit ? '#000' : fr; g.fillRect(0, 0, W, H);
    const pane = (x0, y0, x1, y1, shade = 0, light = 0.8) => {
      if (lit) {
        const on = r() < light, k = 0.75 + r() * 0.25;
        g.fillStyle = on ? `rgb(${(250 * k) | 0},${(212 * k) | 0},${(150 * k) | 0})` : '#040404';
        g.fillRect(x0, y0, x1 - x0, y1 - y0); return;
      }
      const gr = g.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, '#6f8596'); gr.addColorStop(0.5, '#3c4e5c'); gr.addColorStop(1, '#222c34');   // shaded glass reflecting sky
      g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (shade) { const sh = (y1 - y0) * shade; g.fillStyle = 'rgba(214,226,206,0.92)'; g.fillRect(x0, y0, x1 - x0, sh); }
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * 0.55, y0); g.lineTo(x0, y0 + (y1 - y0) * 0.45); g.fill();
    };
    const m = (c) => c * cw;
    // 0: 1/1 double hung, meeting rail at 0.5
    { const x0 = m(0) + cw * 0.07, x1 = m(1) - cw * 0.07; pane(x0, H * 0.04, x1, H * 0.48, r() * 0.3); pane(x0, H * 0.52, x1, H * 0.96, 0); }
    // 1: casement 2 cols x 2 rows, pale green shades on the lower lites (Mapillary 1639214034565641)
    { const xm = m(1) + cw / 2; for (const [a, b] of [[m(1) + cw * 0.06, xm - cw * 0.025], [xm + cw * 0.025, m(2) - cw * 0.06]]) { pane(a, H * 0.04, b, H * 0.46, 0.85); pane(a, H * 0.5, b, H * 0.96, 0.9); } }
    // 2: double hung with blinds half down
    { const x0 = m(2) + cw * 0.07, x1 = m(3) - cw * 0.07; pane(x0, H * 0.04, x1, H * 0.48, 0.6); pane(x0, H * 0.52, x1, H * 0.96, 0.1); }
    // 3: 2-over-2
    { const x0 = m(3) + cw * 0.08, x1 = m(4) - cw * 0.08, xm = (x0 + x1) / 2; for (const [a, b] of [[x0, xm - 4], [xm + 4, x1]]) { pane(a, H * 0.05, b, H * 0.48, 0, 0.5); pane(a, H * 0.52, b, H * 0.95, 0, 0.5); } }
  }, { srgb: true });
}

/** door / sign atlas 1024 x 512 (u right, v up; canvas y down -> v = 1 - y/512)
 *  top row (canvas y 0..256): apparatus doors ENGINE 37 | LADDER 26 | HUNTINGTON AVE (256 px each), side door + fanlight (768..896),
 *    flat fire red (896..1024, y 0..128), gold (896..1024, y 128..256)
 *  bottom row (y 256..512): signboard (0..320 x 256..448), plaques (320..1024: 3 rows of 64 px; ENGINE 37, LADDER 26, HUNTINGTON AVE),
 *    crest shields 'B' (320..448 x 448..512 ... ), awning fabric (y 448..512, x 448..1024) */
export const DOOR_UV = {
  door: (i) => [i * 0.25, 0.5, (i + 1) * 0.25, 1.0],
  side: [0.75, 0.5, 0.875, 1.0],
  red: [0.885, 0.76, 0.99, 0.99],
  gold: [0.885, 0.52, 0.99, 0.74],
  sign: [0.0, 0.125, 0.3125, 0.5],
  plaque: (i) => [0.3125, 0.5 - (i + 1) * 0.125, 1.0, 0.5 - i * 0.125],
  crest: [0.035, 0.0, 0.09, 0.125],
  fabric: [0.44, 0.005, 0.99, 0.12],
  yellow: [0.14, 0.01, 0.3, 0.11],
};
function doorAtlas(lit) {
  return canvasTexture(lit ? 512 : 1024, lit ? 256 : 512, (g, W, H) => {
    const s = W / 1024;
    g.save(); g.scale(s, s);
    const RED = '#c42a1c', GOLD = '#e8bf52';
    g.fillStyle = lit ? '#000' : RED; g.fillRect(0, 0, 1024, 512);
    // apparatus doors: sectional overhead doors, 7 panel courses, glazed course of 3 x 2 lites
    const words = [['ENGINE', '37'], ['LADDER', '26'], ['HUNTINGTON', 'AVE']];
    for (let i = 0; i < 3; i++) {
      const x0 = i * 256;
      if (!lit) {
        g.fillStyle = RED; g.fillRect(x0, 0, 256, 256);
        for (let k = 1; k < 7; k++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x0, k * 36.5, 256, 2); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x0, k * 36.5 + 2, 256, 1.5); }
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, 0, 4, 256); g.fillRect(x0 + 252, 0, 4, 256);
      }
      // glass: 3 x 2 lites from y 86 to 146 (= 1.25..2.1 m up a 3.6 m door, Mapillary 1639214034565641)
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
        const gx = x0 + 18 + c * 75, gy = 92 + r * 32;
        if (lit) { g.fillStyle = '#f2d9a0'; g.fillRect(gx, gy, 70, 28); continue; }
        const gr = g.createLinearGradient(0, gy, 0, gy + 28); gr.addColorStop(0, '#b4c0c6'); gr.addColorStop(1, '#6b767c');
        g.fillStyle = '#2a2a2a'; g.fillRect(gx - 3, gy - 3, 76, 34); g.fillStyle = gr; g.fillRect(gx, gy, 70, 28);
      }
      if (!lit) {
        g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `bold ${i === 2 ? 30 : 38}px "Times New Roman", Georgia, serif`;
        g.strokeStyle = 'rgba(60,20,0,0.8)'; g.lineWidth = 2;
        g.strokeText(words[i][0], x0 + 128, 58); g.fillText(words[i][0], x0 + 128, 58);
        g.font = 'bold 38px "Times New Roman", Georgia, serif';
        g.strokeText(words[i][1], x0 + 128, 186); g.fillText(words[i][1], x0 + 128, 186);
      }
    }
    // side door (768..896): red steel door with lite, arched fanlight above (top 28 %)
    if (!lit) {
      g.fillStyle = '#b02a1c'; g.fillRect(768, 0, 128, 256);
      g.fillStyle = '#1d1e20'; g.fillRect(768, 0, 128, 54);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(776, 60, 112, 3);
      g.fillStyle = '#d9c9a0'; g.fillRect(800, 110, 64, 62); g.fillStyle = '#3a3836'; g.fillRect(804, 114, 56, 54);
      g.fillStyle = '#c8c0b0'; g.fillRect(870, 168, 10, 4);
      g.fillStyle = GOLD; g.fillRect(896, 128, 128, 128);
    }
    { // fanlight (radial muntins)
      g.fillStyle = lit ? '#f0d090' : '#4a5a64'; g.beginPath(); g.ellipse(832, 52, 60, 50, 0, Math.PI, 0); g.fill();
      if (!lit) { g.strokeStyle = '#d8c8a8'; g.lineWidth = 3; for (let k = 1; k < 6; k++) { const a = Math.PI + (Math.PI * k) / 6; g.beginPath(); g.moveTo(832, 52); g.lineTo(832 + Math.cos(a) * 60, 52 + Math.sin(a) * 50); g.stroke(); } }
    }
    if (!lit) {
      // signboard: BOSTON FIRE / ENGINE 37 (emblem) LADDER 26 / DEPARTMENT
      g.fillStyle = '#b8401f'; g.fillRect(0, 256, 320, 192);
      g.strokeStyle = GOLD; g.lineWidth = 5; g.strokeRect(8, 264, 304, 176);
      g.fillStyle = GOLD; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 40px "Times New Roman", Georgia, serif'; g.fillText('BOSTON FIRE', 160, 300);
      g.font = 'bold 20px "Times New Roman", Georgia, serif'; g.fillText('ENGINE', 62, 346); g.fillText('LADDER', 258, 346);
      g.font = 'bold 30px "Times New Roman", Georgia, serif'; g.fillText('37', 62, 376); g.fillText('26', 258, 376);
      for (let k = 0; k < 9; k++) { const a = Math.PI + (Math.PI * k) / 8; g.fillRect(160 + Math.cos(a) * 34 - 2, 384 + Math.sin(a) * 34 - 2, 4, 4); g.beginPath(); g.moveTo(160, 384); g.lineTo(160 + Math.cos(a) * 30, 384 + Math.sin(a) * 30); g.lineWidth = 3; g.strokeStyle = GOLD; g.stroke(); }
      g.font = 'bold 22px "Times New Roman", Georgia, serif'; g.fillText('DEPARTMENT', 160, 420);
      // plaques: dark bronze with light letters (under the 2nd-floor balconettes)
      const pl = ['ENGINE 37', 'LADDER 26', 'HUNTINGTON AVE'];
      for (let i = 0; i < 3; i++) {
        const y0 = 256 + i * 64;
        g.fillStyle = '#3a3532'; g.fillRect(320, y0, 704, 64);
        g.fillStyle = '#ece6d6'; g.font = 'bold 44px Arial, Helvetica, sans-serif'; g.fillText(pl[i], 672, y0 + 34);
      }
      // crest: red shield with gold 'B'
      g.fillStyle = '#8e1c1a'; g.fillRect(0, 448, 128, 64);
      g.fillStyle = '#c22b22'; g.beginPath(); g.moveTo(40, 452); g.lineTo(88, 452); g.lineTo(88, 482); g.quadraticCurveTo(64, 508, 40, 482); g.closePath(); g.fill();
      g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke();
      g.fillStyle = GOLD; g.font = 'italic bold 30px Georgia, serif'; g.fillText('B', 64, 476);
      // yellow (pier bases, apron lines)
      g.fillStyle = '#d8b02a'; g.fillRect(144, 452, 160, 56);
      // awning fabric: deep red, faint vertical seams
      g.fillStyle = '#9c2a2c'; g.fillRect(448, 448, 576, 64);
      for (let x = 448; x < 1024; x += 24) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, 448, 2, 64); }
    } else {
      // lit signboard (floodlit) -> faint
      g.fillStyle = '#5a3a18'; g.fillRect(0, 256, 320, 192);
    }
    g.restore();
  }, { srgb: true });
}

/** driveway apron asphalt (worn, oil stains) */
function asphaltTex() {
  const r = rng(3728);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(58,60,60)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const k = 40 + r() * 50; g.fillStyle = `rgba(${k | 0},${k | 0},${(k + 2) | 0},0.5)`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(20,20,20,0.18)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 20, 6 + r() * 12, r() * 3, 0, Math.PI * 2); g.fill(); }
  }, { repeat: [1 / 4, 1 / 4] });
}

export function e37Materials(K) {
  if (K.M.e37Brick) return;
  K.addMaterial('e37Asph', std({ map: asphaltTex(), roughness: 0.95 }));
  K.addMaterial('e37Brick', std({ map: brickTex(), roughness: 0.9 }));
  K.addMaterial('e37Stone', std({ map: stoneTex(), roughness: 0.75 }));
  K.addMaterial('e37Win', std({ map: windowAtlas(false), emissive: 0xffffff, emissiveMap: windowAtlas(true), emissiveIntensity: 0, roughness: 0.2, metalness: 0.25 }), { night: 0.85, shadow: false });
  K.addMaterial('e37Door', std({ map: doorAtlas(false), emissive: 0xffffff, emissiveMap: doorAtlas(true), emissiveIntensity: 0, roughness: 0.55, metalness: 0.1 }), { night: 0.9 });
}
