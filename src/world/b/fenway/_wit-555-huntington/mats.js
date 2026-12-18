// Private materials for 555 Huntington Ave (Wentworth residence hall).
// Cream-buff face brick (Mapillary refs; region-lead review: ~#d9cdb2 sunlit) -> base [208,192,160] (renders ~#d9cdb2 in sun).
// Ground floor: slightly darker rusticated cast stone (w555Base).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

function brickTex(base, mortar, seed, { vari = 0.09, tile = 2.4 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${mortar.join(',')})`; g.fillRect(0, 0, w, h);
    const rows = 36, cols = 12, bw = w / cols, bh = h / rows;   // 0.2 m x 0.0667 m bricks (modular)
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const f = 1 + (r() - 0.5) * vari * 2, hue = (r() - 0.5) * 8;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.4) | 0})`;
        g.fillRect(i * bw + off + 1, row * bh + 1, bw - 2, bh - 1.8);
      }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / tile, 1 / tile] });
}

/** cast stone with horizontal rustication joints every 0.5 m and staggered vertical joints (tile 2.4 x 2 m) */
function stoneTex(base, seed) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) { const v = (r() - 0.5) * 24; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`; g.fillRect(r() * w, r() * h, 2, 2); }
    g.fillStyle = 'rgba(70,60,45,0.35)';
    for (let k = 0; k < 4; k++) { const y = (k * h) / 4; g.fillRect(0, y, w, 3); for (let x = (k % 2) * w / 4; x < w; x += w / 2) g.fillRect(x, y, 2, h / 4); }
  }, { repeat: [1 / 2.4, 1 / 2.0] });
}

/** registers the private materials once (names are prefixed so they never collide with other fenway modules) */
export function w555Materials(K) {
  if (!K.M.w555Brick) {
    K.addMaterial('w555Brick', new THREE.MeshStandardMaterial({ map: brickTex([208, 192, 160], [222, 214, 198], 5551), roughness: 0.88 }));
    K.addMaterial('w555Base', new THREE.MeshStandardMaterial({ map: stoneTex([196, 185, 160], 5552), roughness: 0.85 }));
    // patinated green standing-seam roof (aerial: grey-green; street: teal-green)
    K.addMaterial('w555Roof', new THREE.MeshStandardMaterial({ color: 0x5d8577, roughness: 0.55, metalness: 0.25 }));
  }
  return K.M;
}
