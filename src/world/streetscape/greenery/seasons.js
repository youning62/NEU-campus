// Seasons for the greenery street trees (seasons agent, 2026-12-23; state: src/core/season.js).
//   spring : fresh light green; cherries / small ornamentals blossom pink or white (some magnolia-pink), part of the
//            upright class (Callery pears) white
//   summer : the authored species colours (COLS in index.js)
//   autumn : per-archetype yellow / orange / red / russet mix, crowns a little thinner (higher alpha cut-off)
//   winter : deciduous species switch to bare treekit models (lib/bareTrees.js) and bare impostors; spruce stays,
//            slightly darker
// Colours are instance colours (they only tint foliage on the leafy models: treegeo.js tintVertex).
import * as THREE from 'three';
import { ARCH, NCELL } from './treegeo.js';
import { rng, canvasTexture } from '../../../core/util.js';

export const EVERGREEN_ARCH = new Set([6]);
const C = (h) => new THREE.Color(h);
const SPRING = [C(0xa9d062), C(0x9cc95a), C(0xb4d76e), C(0x92c052)];
const BLOSSOM = { pink: [C(0xf6bccb), C(0xf2aabf), C(0xf8c9d5)], white: [C(0xfbf6f4), C(0xf4efe8)], magnolia: [C(0xf3cfd8), C(0xe8a8bd)] };
// autumn palettes per archetype (honeylocust, plane, upright, oval, vase, small, conifer, oak, willow)
const AUTUMN = [
  [0xe6c23c, 0xf0d050, 0xd9b030], [0xc8a24c, 0xb8903e, 0xd4b058], [0xc04a2a, 0xb6402a, 0xd0602e, 0xe0a030], [0xf0b42c, 0xf08a28, 0xd8481e, 0xe8c040, 0xc83420],
  [0xd8742c, 0xe8962e, 0xc8562a, 0xe0b03a], [0xd8602a, 0xe8902c, 0xc84428], null, [0xa8562c, 0x9a6232, 0xb8742e, 0x8c4a2a], [0xc8c050, 0xd8c860],
].map((l) => l && l.map(C));

const h01 = (it, k) => { const v = Math.sin((it.x * 12.9898 + it.z * 78.233 + k * 37.719) * 0.731) * 43758.5453; return v - Math.floor(v); };

/** season colour of a tree item into `out` (it.c0 = its authored summer colour, it.a = archetype) */
export function treeColor(it, s, out) {
  const a = it.a, j = 0.9 + h01(it, 1) * 0.2;
  if (EVERGREEN_ARCH.has(a)) return out.copy(it.c0).multiplyScalar(s === 'winter' ? 0.86 : s === 'spring' ? 1.04 : 1);
  if (s === 'summer') return out.copy(it.c0);
  if (s === 'winter') return out.setScalar(j);                   // bare models: neutral bark / twig jitter
  if (s === 'spring') {
    const r = h01(it, 2);
    if (a === 5 && r < 0.8) { const l = r < 0.42 ? BLOSSOM.pink : r < 0.66 ? BLOSSOM.white : BLOSSOM.magnolia; return out.copy(l[Math.floor(h01(it, 3) * l.length)]).multiplyScalar(0.96 + h01(it, 4) * 0.08); }
    if (a === 2 && r < 0.22) return out.copy(BLOSSOM.white[Math.floor(h01(it, 3) * 2)]);      // Callery pears
    return out.copy(SPRING[Math.floor(h01(it, 3) * SPRING.length)]).multiplyScalar(j);
  }
  const l = AUTUMN[a] || AUTUMN[3], r = h01(it, 5);
  if (r < 0.12) return out.copy(it.c0).lerp(l[0], 0.5).multiplyScalar(j);   // a few late trees, still turning
  return out.copy(l[Math.floor(h01(it, 6) * l.length)]).multiplyScalar(j * 1.25); // the grey foliage texture darkens: lift
}
/** alpha cut-off of the leafy tree material per season (leaf cards only; crowns' lumps are opaque) */
export const LEAF_ALPHA = { spring: 0.52, summer: 0.45, autumn: 0.6, winter: 0.45 };

/** winter impostor atlas: the summer atlas with every deciduous cell (and the top view) repainted as a bare crown */
export function bareImpostorAtlas(summer) {
  return canvasTexture(NCELL * 128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    if (summer?.image) g.drawImage(summer.image, 0, 0, w, h);
    g.lineCap = 'round';
    for (let i = 0; i < NCELL; i++) {
      const a = i < ARCH.length ? ARCH[i] : null, ox = i * 128, R = rng(500 + i);
      if (a && a.conifer) continue;
      g.clearRect(ox, 0, 128, 256);
      const br = (x, y, ang, L, wdt, lv, col) => {
        const ex = x + Math.cos(ang) * L, ey = y - Math.sin(ang) * L;
        g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
        if (lv <= 0) return;
        const n = lv > 2 ? 3 : 2;
        for (let k = 0; k < n; k++) br(x + (ex - x) * (0.5 + R() * 0.5), y + (ey - y) * (0.5 + R() * 0.5), ang + (R() - 0.5) * 1.3, L * (0.5 + R() * 0.25), Math.max(0.8, wdt * 0.62), lv - 1, col);
      };
      if (!a) { // top view: radial limbs and a twig haze
        for (let k = 0; k < 9; k++) br(64, 128, k / 9 * 6.283 + R() * 0.4, 26 + R() * 16, 3, 3, 'rgba(112,102,92,0.95)');
        continue;
      }
      const sx = 120 / a.W0, sy = 250 / a.H0, X = (m) => 64 + m * sx, Y = (m) => 253 - m * sy;
      g.fillStyle = '#5a5048'; g.fillRect(X(-a.trunkR * 1.2), Y(a.trunkH + 0.4), a.trunkR * 2.4 * sx, (a.trunkH + 0.4) * sy);
      // scaffold limbs from the crown base, fanning to the crown envelope, then fine twigs (grey-brown haze)
      const n = a.vase ? 6 : 5;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, ang = Math.PI / 2 + (t - 0.5) * (a.vase ? 1.5 : 1.9) + (R() - 0.5) * 0.25;
        const L = Math.hypot(a.rx * 0.9 * sx, (a.cy + a.ry * 0.6 - a.trunkH) * sy) * (0.55 + R() * 0.2);
        br(X(0), Y(a.trunkH), ang, L, Math.max(2, a.trunkR * sx * 1.1), 4, `rgba(${98 + R() * 16 | 0},${90 + R() * 14 | 0},${82 + R() * 12 | 0},0.95)`);
      }
    }
  }, { srgb: true });
}
