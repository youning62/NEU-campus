// Private materials for the Wentworth Center for Engineering, Innovation & Sciences (CEIS, 2019).
// Colours sampled from sunlit Mapillary frames + Commons drone photo (research/buildings/wit-ceis/spec.md):
//   light grey metal rainscreen panels  sunlit #c5c6b8 / shade #929996  -> base [182,184,176]
//   fascia / mullions / fins / trellis   ~#8f918a (aluminium, mid grey)
//   soffit under the cantilevers        warm wood (sunlit ~#8a5530, shade #6b4025)
//   curtain wall                         sky-reflective blue (#2e6083 .. #5d8fb8), never near-black
//   penthouse screen                     perforated grey metal mesh (~#8e959a)
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

/** metal rainscreen: 0.9 m horizontal courses, ~3 m long panels with staggered joints. tile 6 x 3.6 m */
function panelTex() {
  const r = rng(8301);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(150,152,146)'; g.fillRect(0, 0, w, h);
    const rows = 4, cols = 2, rh = h / rows, cw = w / cols;
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * cw * 0.5;
      for (let i = -1; i <= cols; i++) {
        const f = 1 + (r() - 0.5) * 0.035;
        g.fillStyle = `rgb(${(182 * f) | 0},${(184 * f) | 0},${(176 * f) | 0})`;
        g.fillRect(i * cw + off + 2, j * rh + 2, cw - 4, rh - 4);
        const gr = g.createLinearGradient(0, j * rh, 0, (j + 1) * rh);
        gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.05)');
        g.fillStyle = gr; g.fillRect(i * cw + off + 2, j * rh + 2, cw - 4, rh - 4);
      }
    }
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 6, 1 / 3.6] });
}

/** curtain-wall glass: 4 x 4 lites per tile, sky-reflective blue gradient + interior hints; lit variant for night.
 *  tile = (mw*4) x (mh*4) m — the module draws real mullions on top, aligned to u = 0. */
function glassTex(mw, mh) {
  const r = rng(8302);
  const draw = (lit) => (g, w, h) => {
    const n = 4, cw = w / n, ch = h / n;
    g.fillStyle = lit ? '#000' : '#5b6a72'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const f = 0.88 + r() * 0.24;
      if (lit) {
        const on = r() < 0.7;
        g.fillStyle = on ? `rgb(${(246 * f) | 0},${(236 * f) | 0},${(206 * f) | 0})` : 'rgb(20,20,18)';
      } else {
        const gr = g.createLinearGradient(0, j * ch, 0, (j + 1) * ch);
        gr.addColorStop(0, `rgb(${(104 * f) | 0},${(146 * f) | 0},${(184 * f) | 0})`);
        gr.addColorStop(1, `rgb(${(52 * f) | 0},${(92 * f) | 0},${(126 * f) | 0})`);
        g.fillStyle = gr;
      }
      g.fillRect(i * cw + 1, j * ch + 1, cw - 2, ch - 2);
      if (!lit && r() < 0.35) { g.fillStyle = 'rgba(230,236,240,0.16)'; g.fillRect(i * cw + 1, j * ch + ch * 0.15, cw - 2, ch * 0.25); }
    }
  };
  const repeat = [1 / (mw * n4), 1 / (mh * n4)];
  return { map: canvasTexture(256, 256, draw(false), { repeat }), emissive: canvasTexture(128, 128, draw(true), { repeat }) };
}
const n4 = 4;

/** wood soffit: narrow boards running along the facade (tile 2 x 2 m) */
function woodTex() {
  const r = rng(8303);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(96,58,32)'; g.fillRect(0, 0, w, h);
    const n = 16, bh = h / n;
    for (let j = 0; j < n; j++) {
      const f = 0.85 + r() * 0.3;
      g.fillStyle = `rgb(${(156 * f) | 0},${(98 * f) | 0},${(56 * f) | 0})`;
      g.fillRect(0, j * bh + 1, w, bh - 2);
    }
    for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(60,30,10,0.12)'; g.fillRect(r() * w, r() * h, 6 + r() * 20, 1); }
  }, { repeat: [1 / 2, 1 / 2] });
}

/** perforated metal mechanical screen: vertical 1.0 m panels with fine perforation (tile 3 x 3 m) */
function meshTex() {
  const r = rng(8304);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(146,153,158)'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(40,46,52,0.45)';
    for (let y = 2; y < h; y += 5) for (let x = (y % 10) ? 2 : 4.5; x < w; x += 5) g.fillRect(x, y, 2.2, 2.2);
    g.fillStyle = 'rgb(112,118,122)';
    for (let k = 0; k <= 3; k++) g.fillRect((k * w) / 3 - 2, 0, 4, h);
    g.fillRect(0, h / 2 - 2, w, 4);
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(r() * w, r() * h, 3, 3); }
  }, { repeat: [1 / 3, 1 / 3] });
}

/** sign atlas (1024 x 512). Rects (UV, bottom-up v) exported in SIGN. */
export const SIGN = {
  name: [0, 0.75, 1, 1],          // "CENTER FOR / ENGINEERING, INNOVATION AND SCIENCES" (light letters on dark glass)
  red: [0, 0.25, 0.25, 0.75],     // red-orange Wentworth banner
  pale: [0.25, 0.25, 0.5, 0.75],  // pale grey banner panel
  wit: [0.5, 0.5, 1, 0.75],       // "WENTWORTH" canopy sign
};
function signTex() {
  return canvasTexture(1024, 512, (g, w, h) => {
    // name band on dark ground-floor glass
    g.fillStyle = '#23272a'; g.fillRect(0, 0, w, h * 0.25);
    g.fillStyle = '#e6e6e0'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.font = '600 34px Helvetica, Arial, sans-serif'; g.fillText('CENTER FOR', 24, 38);
    g.font = '600 44px Helvetica, Arial, sans-serif'; g.fillText('ENGINEERING, INNOVATION AND SCIENCES', 24, 92, w - 48);
    // red banner
    g.fillStyle = '#c4432c'; g.fillRect(0, h * 0.25, w * 0.25, h * 0.5);
    g.fillStyle = '#f1e9e2'; g.font = 'bold 46px Helvetica, Arial, sans-serif'; g.textAlign = 'center';
    g.save(); g.translate(w * 0.125, h * 0.5); g.rotate(-Math.PI / 2); g.fillText('WENTWORTH', 0, 0); g.restore();
    g.fillRect(w * 0.035, h * 0.29, w * 0.18, 6); g.fillRect(w * 0.035, h * 0.705, w * 0.18, 6);
    // pale banner with a graphic
    g.fillStyle = '#cdd3d2'; g.fillRect(w * 0.25, h * 0.25, w * 0.25, h * 0.5);
    g.fillStyle = '#3c4a55'; g.beginPath(); g.arc(w * 0.375, h * 0.43, 60, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c4432c'; g.fillRect(w * 0.3, h * 0.6, w * 0.15, 10);
    // WENTWORTH canopy sign
    g.fillStyle = '#2c2f31'; g.fillRect(w * 0.5, h * 0.25, w * 0.5, h * 0.25);
    g.fillStyle = '#f2f2ee'; g.font = 'bold 72px Helvetica, Arial, sans-serif'; g.textAlign = 'center';
    g.fillText('WENTWORTH', w * 0.75, h * 0.375 + 4, w * 0.46);
    g.fillStyle = '#555a5d'; g.fillRect(w * 0.5, h * 0.5, w * 0.5, h * 0.5); g.fillRect(0, h * 0.75, w * 0.5, h * 0.25);
  });
}

export const MOD = { east: 1.34, west: 1.31, atrium: 1.6, floor: 3.5 };

export function ceisMaterials(K) {
  if (!K.M.ceisPanel) {
    K.addMaterial('ceisPanel', std({ map: panelTex(), roughness: 0.55, metalness: 0.25 }));
    const gt = glassTex(1.0, 1.75);
    K.addMaterial('ceisGlass', std({ map: gt.map, emissive: 0xffffff, emissiveMap: gt.emissive, emissiveIntensity: 0, roughness: 0.08, metalness: 0.35, envMapIntensity: 2.5 }), { night: 0.85, shadow: false });
    K.addMaterial('ceisMetal', std({ color: 0x92958f, roughness: 0.42, metalness: 0.5 }));
    K.addMaterial('ceisWood', std({ map: woodTex(), roughness: 0.7 }), { shadow: false });
    K.addMaterial('ceisMesh', std({ map: meshTex(), roughness: 0.6, metalness: 0.35, side: THREE.DoubleSide }));
    const st = signTex(); st.anisotropy = 8;
    K.addMaterial('ceisSign', std({ map: st, roughness: 0.5, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0 }), { night: 0.35, shadow: false });
  }
  return K.M;
}
