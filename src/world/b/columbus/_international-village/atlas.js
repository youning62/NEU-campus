// International Village — two procedural facade atlases (1024², 2×2 tiles of 512 px each).
// A tile = `bays` bays × `rows` floors of one facade style (measured from Mapillary refs, see
// research/buildings/international-village/spec.md). Walls are cut into cells so each cell maps into its tile
// (repeat inside an atlas region), which keeps ALL tower/wing facades in 2 draw calls.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const T = 512;

// style definitions: tile (tx,ty) in the atlas, bay width (m), floor height (m), bays/rows per tile, window rules
export const STYLES = {
  // atlas A
  tan: { atlas: 'A', tx: 0, ty: 0, bay: 2.75, floor: 3.05, bays: 4, rows: 4, wall: '#a2704f', joint: 'rgba(60,40,20,0.28)', win: { w: 1.2, h: 1.55, sill: 0.85 }, stagger: 0.5, frame: '#d9d6cc', glass: ['#2a3a48', '#6f8aa0'] },
  rust: { atlas: 'A', tx: 1, ty: 0, bay: 3.1, floor: 3.1, bays: 4, rows: 4, wall: '#93533b', joint: 'rgba(40,15,10,0.25)', win: { w: 1.35, h: 1.6, sill: 0.8 }, jitter: [0.55, -0.35, 0.2, -0.6, 0.4, -0.15, 0.6, -0.5, 0.05, 0.35, -0.45, 0.25, -0.2, 0.5, -0.55, 0.1], frame: '#e6e3dc', glass: ['#2c3c4c', '#7f9ab0'] },
  precast: { atlas: 'A', tx: 0, ty: 1, bay: 2.35, floor: 3.05, bays: 4, rows: 4, wall: '#d8d4ca', joint: 'rgba(90,85,75,0.30)', win: { w: 1.15, h: 1.5, sill: 0.85 }, frame: '#b9bcbc', glass: ['#2b3d4e', '#7d97ad'] },
  charcoal: { atlas: 'A', tx: 1, ty: 1, bay: 3.0, floor: 3.05, bays: 4, rows: 4, wall: '#4b4e52', joint: 'rgba(20,20,22,0.45)', win: { w: 0.8, h: 1.5, sill: 0.85 }, pick: [[1], [1, 3], [1], [1]], frame: '#c9cccc', glass: ['#2b3a46', '#6f8798'] },
  // atlas B
  tremont: { atlas: 'B', tx: 0, ty: 0, bay: 1.7, floor: 3.0, bays: 4, rows: 4, wall: '#e6e7e4', joint: 'rgba(120,125,128,0.45)', slots: true, frame: '#8d9396', glass: ['#1f2f3c', '#5f7e94'] },
  greyslab: { atlas: 'B', tx: 1, ty: 0, bay: 3.8, floor: 3.05, bays: 4, rows: 4, wall: '#9a9e9f', joint: 'rgba(50,52,55,0.4)', win: { w: 0.9, h: 1.45, sill: 0.85 },
    // one tile = the whole 15.2 m Tremont end face: small windows left/right, a column of tall windows (f1_0 ref)
    wins: [[[3.0, 0.6, 1.1, 1.2], [7.6, 1.2, 2.2, 0.45], [12.5, 0.55, 1.1, 1.2]], [[3.0, 0.6, 1.1, 1.2], [7.6, 1.2, 2.2, 0.45]], [[3.0, 0.6, 1.1, 1.2], [7.6, 1.2, 2.2, 0.45], [12.5, 0.55, 1.1, 1.2]], [[7.6, 1.2, 2.2, 0.45], [12.5, 0.55, 1.1, 1.2]]], frame: '#dadcdc', glass: ['#2b3a46', '#6f8798'] },
  store: { atlas: 'B', tx: 0, ty: 1, bay: 1.6, floor: 5.5, bays: 4, rows: 1, store: true },
  curtain: { atlas: 'B', tx: 1, ty: 1, bay: 1.5, floor: 3.05, bays: 4, rows: 4, curtain: true },
};

function glassRect(g, x, y, w, h, R, cols) {
  const gr = g.createLinearGradient(x, y + h, x + w * 0.5, y);
  const k = 0.85 + R() * 0.3;
  const c0 = new THREE.Color(cols[0]).multiplyScalar(k), c1 = new THREE.Color(cols[1]).multiplyScalar(k);
  gr.addColorStop(0, '#' + c0.getHexString()); gr.addColorStop(1, '#' + c1.getHexString());
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (R() < 0.4) { g.fillStyle = R() < 0.5 ? 'rgba(228,220,198,0.7)' : 'rgba(175,170,158,0.65)'; g.fillRect(x, y, w, h * (0.2 + R() * 0.5)); }
}

function noise(g, x, y, w, h, base, R, amt, n) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  const c = new THREE.Color(base);
  for (let i = 0; i < n; i++) { g.fillStyle = '#' + c.clone().multiplyScalar(1 + (R() - 0.5) * 2 * amt).getHexString(); g.fillRect(x + R() * w, y + R() * h, 2 + R() * 9, 1 + R() * 4); }
}

// draw one style into its tile; push lit rects (atlas px) into `lit`
function drawTile(g, S, R, lit) {
  const X = S.tx * T, Y = S.ty * T;
  const px = T / (S.bays * S.bay), py = T / (S.rows * S.floor); // px per metre (u, v)
  g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip();
  const win = (x, y, w, h, frame, glass, mul = 0) => {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    glassRect(g, x, y, w, h, R, glass);
    lit.push([x, y, w, h]);
    g.fillStyle = frame; const f = 3;
    g.fillRect(x, y, w, f); g.fillRect(x, y + h - f, w, f); g.fillRect(x, y, f, h); g.fillRect(x + w - f, y, f, h);
    for (let k = 1; k <= mul; k++) g.fillRect(x + (w * k) / (mul + 1) - 1.5, y, 3, h);
  };
  if (S.store) {
    // ground-floor storefront: 5.5 m tall glass, transom at 3.4 m, dark head band, slim aluminium mullions
    noise(g, X, Y, T, T, '#3a4148', R, 0.04, 200);
    for (let b = 0; b < S.bays; b++) {
      const x = X + b * S.bay * px;
      const yT = Y + (S.floor - 3.4) * py, yH = Y + 0.45 * py;
      // lower glass (interior visible: warm dining-hall tones)
      const gr = g.createLinearGradient(x, Y + T, x, yT);
      gr.addColorStop(0, '#3b3530'); gr.addColorStop(0.5, '#56606a'); gr.addColorStop(1, '#7d93a6');
      g.fillStyle = gr; g.fillRect(x, yT, S.bay * px, Y + T - yT);
      if (R() < 0.6) { g.fillStyle = 'rgba(200,170,130,0.35)'; g.fillRect(x + 8, Y + T - 2.2 * py, S.bay * px - 16, 1.2 * py); }
      const gr2 = g.createLinearGradient(x, yT, x + 40, yH);
      gr2.addColorStop(0, '#5a7182'); gr2.addColorStop(1, '#a3b8c6');
      g.fillStyle = gr2; g.fillRect(x, yH, S.bay * px, yT - yH);
      lit.push([x + 4, yT + 4, S.bay * px - 8, Y + T - 0.5 * py - yT - 4, 'store']);   // lower glass (above the bulkhead)
      lit.push([x + 4, yH + 4, S.bay * px - 8, yT - yH - 8, 'transom']);
    }
    g.fillStyle = '#2e3236'; g.fillRect(X, Y + T - 0.5 * py, T, 0.5 * py);                  // dark bulkhead strip
    g.fillStyle = '#c9cdcf';
    for (let b = 0; b <= S.bays; b++) g.fillRect(X + b * S.bay * px - 3, Y, 6, T);
    g.fillRect(X, Y + (S.floor - 3.4) * py - 3, T, 6);
    g.fillStyle = '#d8dad8'; g.fillRect(X, Y, T, 0.45 * py);
    g.fillStyle = '#9a9ea0'; g.fillRect(X, Y + T - 0.12 * py, T, 0.12 * py);
  } else if (S.curtain) {
    noise(g, X, Y, T, T, '#40576a', R, 0.05, 100);
    for (let r = 0; r < S.rows; r++) for (let b = 0; b < S.bays; b++) {
      const x = X + b * S.bay * px, y = Y + T - (r + 1) * S.floor * py;
      glassRect(g, x, y, S.bay * px, S.floor * py, R, ['#36505f', '#9fb8c6']);
      lit.push([x + 3, y + 0.5 * py, S.bay * px - 6, S.floor * py - 0.6 * py]);
    }
    g.fillStyle = '#b8bec2';
    for (let b = 0; b <= S.bays; b++) g.fillRect(X + b * S.bay * px - 3, Y, 6, T);
    for (let r = 0; r <= S.rows; r++) { const y = Y + T - r * S.floor * py; g.fillStyle = '#56636c'; g.fillRect(X, y - 0.45 * py, T, 0.45 * py); g.fillStyle = '#b8bec2'; g.fillRect(X, y - 3, T, 6); }
  } else {
    noise(g, X, Y, T, T, S.wall, R, 0.035, 900);
    // panel joints: one per floor, vertical every 2 bays (offset half a bay)
    g.fillStyle = S.joint;
    for (let r = 0; r <= S.rows; r++) g.fillRect(X, Y + T - r * S.floor * py - 1, T, 2);
    const vj = S.slots ? 1 : 2;
    for (let b = 0; b <= S.bays; b += vj) g.fillRect(X + (b + (S.slots ? 0 : 0.5)) * S.bay * px - 1, Y, 2, T);
    // windows (shared with the 3D reveal geometry via winRects)
    for (const w of winRects(S)) {
      const x = X + w[0] * px, ww = (w[1] - w[0]) * px, y = Y + T - w[3] * py, h = (w[3] - w[2]) * py;
      win(x, y, ww, h, S.frame, S.glass, w[4]);
      if (w[5]) { g.fillStyle = '#d6b52c'; g.fillRect(x + ww + 5, y, 0.85 * px, h); }
      else if (!S.slots) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x - 3, y + h, ww + 6, 4); }
    }
  }
  g.restore();
}

/** window rectangles of a punched style, metres inside one tile (x from tile left, y from tile bottom):
 *  [x0, x1, y0, y1, mullions, yellowPanel] */
export function winRects(S) {
  const out = [];
  if (S.store || S.curtain) return out;
  for (let r = 0; r < S.rows; r++) {
    const fb = r * S.floor; // floor bottom
    if (S.slots) {
      const pat = [[1, 0, 1, 2], [0, 1, 2, 1], [1, 2, 0, 1], [2, 1, 1, 0]][r];
      for (let b = 0; b < S.bays; b++) {
        const kind = pat[b], ww = kind === 1 ? 0.9 : 0.62, x = b * S.bay + (S.bay - ww) * (kind === 2 ? 0.2 : 0.5);
        out.push([x, x + ww, fb + S.floor - 0.4 - 2.25, fb + S.floor - 0.4, 0, kind === 2 && r % 2 === 0]);
      }
    } else if (S.wins) {
      for (const [cx, w0, h0, sill] of S.wins[r]) out.push([cx - w0 / 2, cx + w0 / 2, fb + sill, fb + sill + h0, w0 > 1.1 ? 1 : 0, false]);
    } else {
      for (let b = 0; b < S.bays; b++) {
        if (S.pick && !S.pick[r].includes(b)) continue;
        let cx = (b + 0.5) * S.bay;
        if (S.stagger && r % 2) cx += S.stagger * S.bay * (b % 2 ? -0.5 : 0.5);
        if (S.jitter) cx += S.jitter[(r * 4 + b) % S.jitter.length] * (S.bay - S.win.w - 0.3) / 1.2;
        out.push([cx - S.win.w / 2, cx + S.win.w / 2, fb + S.win.sill, fb + S.win.sill + S.win.h, S.win.w > 1.4 ? 1 : 0, false]);
      }
    }
  }
  return out.map((w) => [Math.max(0, w[0]), Math.min(S.bays * S.bay, w[1]), w[2], w[3], w[4], w[5]]);
}

/** blank (window-free) v range inside a tile, as tile fractions — used for parapets / spandrel strips */
export function blankV(S) {
  if (S.store || S.curtain) return [0.0, 0.01];
  const sill = S.slots ? 0.35 : S.win.sill;
  return [0.004, (sill * 0.8) / (S.rows * S.floor)];
}

const CACHE = new Map();
export function atlasMaterial(atlas) {
  if (CACHE.has(atlas)) return CACHE.get(atlas);
  const R = rng(atlas === 'A' ? 1155 : 2009);
  const lit = [];
  const styles = Object.values(STYLES).filter((s) => s.atlas === atlas);
  const map = canvasTexture(2 * T, 2 * T, (g) => { for (const S of styles) drawTile(g, S, R, lit); });
  const emissiveMap = canvasTexture(2 * T, 2 * T, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 2 * T, 2 * T);
    const R2 = rng(atlas === 'A' ? 77 : 78);
    for (const [x, y, w, h, mode] of lit) {
      if (mode === 'store' || mode === 'transom') {
        // ground floor: varied interior intensity per module, darker transom, interior silhouettes
        const k = mode === 'store' ? 0.35 + R2() * 0.65 : 0.12 + R2() * 0.25, warm = R2() < 0.7;
        const gr = g.createLinearGradient(x, y + h, x, y);
        const c = (f) => (warm ? `rgb(${255 * k * f | 0},${200 * k * f | 0},${135 * k * f | 0})` : `rgb(${215 * k * f | 0},${228 * k * f | 0},${250 * k * f | 0})`);
        gr.addColorStop(0, c(0.55)); gr.addColorStop(0.6, c(1)); gr.addColorStop(1, c(0.8));
        g.fillStyle = gr; g.fillRect(x, y, w, h);
        if (mode === 'store') { g.fillStyle = 'rgba(0,0,0,0.55)'; for (let i = 0; i < 3; i++) if (R2() < 0.6) { const sx = x + R2() * (w - 14); g.fillRect(sx, y + h * (0.45 + R2() * 0.2), 8 + R2() * 18, h); } }
        continue;
      }
      if (R2() > 0.45 && !(w > 60 && h > 200)) continue; // curtain cells always lit
      const k = 0.45 + R2() * 0.55, warm = R2() < 0.78;
      g.fillStyle = warm ? `rgb(${255 * k | 0},${205 * k | 0},${140 * k | 0})` : `rgb(${205 * k | 0},${222 * k | 0},${255 * k | 0})`;
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  });
  const roughnessMap = canvasTexture(2 * T, 2 * T, (g) => {
    g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, 2 * T, 2 * T);
    g.fillStyle = '#2a2a2a'; for (const [x, y, w, h] of lit) g.fillRect(x, y, w, h);
  }, { srgb: false });
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap, roughnessMap, emissive: new THREE.Color(1, 0.88, 0.7), emissiveIntensity: 0, roughness: 1, metalness: 0.05 });
  m.name = 'iv-atlas-' + atlas;
  CACHE.set(atlas, m);
  return m;
}
