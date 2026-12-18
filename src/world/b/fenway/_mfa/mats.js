// Private MFA materials (each replaces a kit material in the draw list, so the module stays at 12 draws):
//   mfaRoof     light grey / off-white membrane roofs (BPDA 2023 ortho: the MFA roofs read near-white), replaces kit 'roof'
//   mfaSeaGlass Foster + Partners sea-green glass (#7fb3a6) of the Art of the Americas pavilion, Shapiro roof and the
//               skylights: fine vertical mullions every 1.5 m, faint interior slabs/columns, light fritted top band;
//               tiled in metres (6 m x 22.4 m, v = 0 at grade), replaces kit 'americasGlass'
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

export function makeMfaMaterials(K) {
  const roofMap = canvasTexture(256, 256, (g, w, h) => {
    const r = rng(931);
    g.fillStyle = '#d3d2cc'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { const k = 196 + r() * 30; g.fillStyle = `rgba(${k},${k},${k - 4},0.35)`; g.fillRect(r() * w, r() * h, 6 + r() * 20, 3 + r() * 8); }
    g.fillStyle = 'rgba(150,150,145,0.55)';
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);   // membrane seams every 2 m
  }, { repeat: [1 / 8, 1 / 8] });
  K.addMaterial('mfaRoof', new THREE.MeshStandardMaterial({ map: roofMap, roughness: 0.92, metalness: 0 }), { shadow: true });

  const TW = 6, TH = 22.4;                          // tile size in metres (canvas 256 x 512)
  const draw = (lit) => (g, w, h) => {
    const r = rng(lit ? 778 : 777);
    const S = h / TH, Y = (m) => h - m * S;                      // metre above grade -> canvas y
    const px = w / TW;
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    else {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#a6cdc2'); gr.addColorStop(0.35, '#86b8ab'); gr.addColorStop(1, '#6fa497');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${200 + r() * 40},${235},${228},${0.06 + r() * 0.08})`; g.fillRect(i * 1.5 * px, 0, 1.5 * px, h); }
    }
    // interior: floor slabs and columns seen through the glass
    for (const y of [5.4, 10.6, 15.8]) {
      if (lit) { g.fillStyle = 'rgba(255,236,200,0.85)'; g.fillRect(0, Y(y - 0.2), w, Y(y - 4.4) - Y(y - 0.2)); continue; }
      g.fillStyle = 'rgba(52,84,78,0.55)'; g.fillRect(0, Y(y + 0.25), w, Y(y - 0.35) - Y(y + 0.25));
      g.fillStyle = 'rgba(232,244,240,0.35)'; g.fillRect(0, Y(y - 0.35), w, 2);
    }
    if (lit) { g.fillStyle = 'rgba(255,236,200,0.85)'; g.fillRect(0, Y(4.6), w, Y(0.6) - Y(4.6)); }
    else {
      g.fillStyle = 'rgba(60,96,88,0.30)'; g.fillRect(2.9 * px, Y(19.6), 0.35 * px, Y(0) - Y(19.6));   // interior column
      // fine vertical mullions every 1.5 m, thinner intermediates every 0.75 m, faint transoms every 2.6 m
      g.fillStyle = 'rgba(214,226,222,0.95)';
      for (let i = 0; i <= 4; i++) g.fillRect(i * 1.5 * px - 2, 0, 4, h);
      g.fillStyle = 'rgba(214,226,222,0.45)';
      for (let i = 0; i < 4; i++) g.fillRect((i + 0.5) * 1.5 * px - 1, 0, 2, h);
      g.fillStyle = 'rgba(214,226,222,0.55)';
      for (let y = 2.6; y < 19.6; y += 2.6) g.fillRect(0, Y(y), w, 2);
      // light fritted top band
      g.fillStyle = '#e4ece8'; g.fillRect(0, Y(TH), w, Y(19.7) - Y(TH));
      g.fillStyle = 'rgba(160,180,175,0.6)'; g.fillRect(0, Y(19.7), w, 2);
    }
  };
  const repeat = [1 / TW, 1 / TH];
  const map = canvasTexture(256, 512, draw(false), { repeat });
  const emi = canvasTexture(128, 256, draw(true), { repeat });
  K.addMaterial('mfaSeaGlass', new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: emi, emissiveIntensity: 0, roughness: 0.15, metalness: 0.2 }),
    { night: 0.9, shadow: false });
}
