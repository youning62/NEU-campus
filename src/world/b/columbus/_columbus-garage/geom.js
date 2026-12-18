// Private helpers for columbus-garage: flat-shaded triangle accumulator + procedural textures.
import { THREE, canvasTexture, rng } from '../_kit/index.js';

// ------------------------------------------------------------------ accumulator: triangles per material key
export function makeAcc(K) {
  const buf = new Map();
  const get = (key) => { let b = buf.get(key); if (!b) buf.set(key, (b = { pos: [], uv: [] })); return b; };
  const tri = (key, a, b, c, ua, ub, uc) => { const B = get(key); B.pos.push(...a, ...b, ...c); B.uv.push(...ua, ...ub, ...uc); };
  const quad = (key, p0, p1, p2, p3, u0 = [0, 0], u1 = [1, 0], u2 = [1, 1], u3 = [0, 1]) => { tri(key, p0, p1, p2, u0, u1, u2); tri(key, p0, p2, p3, u0, u2, u3); };
  // quad wound so that its face normal points along n
  const quadN = (key, n, p0, p1, p2, p3, u0, u1, u2, u3) => {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) quad(key, p0, p1, p2, p3, u0, u1, u2, u3);
    else quad(key, p0, p3, p2, p1, u0, u3, u2, u1);
  };
  /**
   * Prism over a convex 4-point ring (xz) from y0 to y1 (bottom ring may differ from top ring via ringTop).
   * uvSide(i, along0, along1, y) -> [u, v] ; caps get uvCap(x, z).
   * faces: bitmask-ish options {top, bottom, sides:[bool x4]}
   */
  const prism = (key, ring, y0, y1, { uvSide, uvCap, top = true, bottom = true, sides = [1, 1, 1, 1], keyTop = key, keyBottom = key } = {}) => {
    const cx = (ring[0][0] + ring[1][0] + ring[2][0] + ring[3][0]) / 4, cz = (ring[0][1] + ring[1][1] + ring[2][1] + ring[3][1]) / 4;
    const us = uvSide || ((i, a0, a1, y) => [a0, y]);
    const uc = uvCap || ((x, z) => [x, z]);
    for (let i = 0; i < 4; i++) {
      if (!sides[i]) continue;
      const a = ring[i], b = ring[(i + 1) % 4];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-4) continue;
      const mx = (a[0] + b[0]) / 2 - cx, mz = (a[1] + b[1]) / 2 - cz;
      quadN(key, [mx, 0, mz], [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], us(i, 0, 0, y0), us(i, 0, L, y0), us(i, 0, L, y1), us(i, 0, 0, y1));
    }
    const P = (p, y) => [p[0], y, p[1]];
    if (top) quadN(keyTop, [0, 1, 0], P(ring[0], y1), P(ring[1], y1), P(ring[2], y1), P(ring[3], y1), uc(...ring[0], 1), uc(...ring[1], 1), uc(...ring[2], 1), uc(...ring[3], 1));
    if (bottom) quadN(keyBottom, [0, -1, 0], P(ring[0], y0), P(ring[1], y0), P(ring[2], y0), P(ring[3], y0), uc(...ring[0], 0), uc(...ring[1], 0), uc(...ring[2], 0), uc(...ring[3], 0));
  };
  const flush = () => {
    for (const [key, B] of buf) {
      if (!B.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
      g.computeVertexNormals();
      K.add(key, g);
    }
    buf.clear();
  };
  return { tri, quad, quadN, prism, flush };
}

// ------------------------------------------------------------------ textures
// Precast atlas, one tile = 4 m wide. v regions (flipY): 0.50..1.00 = spandrel band (one spandrel, stretched to its
// height), 0.25..0.50 = darker base/plinth precast, 0.00..0.25 = plain precast (piers, parapet walls, towers).
export function precastTexture(base = [184, 160, 140]) {
  const W = 512, H = 512, R = rng(7951);
  return canvasTexture(W, H, (g) => {
    const col = (k, a = 1) => `rgba(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0},${a})`;
    // plain precast (rows 384..512) + base (256..384)
    g.fillStyle = col(1); g.fillRect(0, 384, W, 128);
    g.fillStyle = 'rgb(140,114,96)'; g.fillRect(0, 256, W, 128);
    // spandrel (rows 0..256): bottom = slab edge zone, groove, upper panel with chamfered cap
    g.fillStyle = col(0.97); g.fillRect(0, 0, W, 256);
    g.fillStyle = col(0.9); g.fillRect(0, 196, W, 60);          // slab-edge zone (bottom 0.33 m)
    g.fillStyle = col(0.62); g.fillRect(0, 192, W, 4);          // reveal above the slab edge
    g.fillStyle = col(0.55); g.fillRect(0, 104, W, 5);          // horizontal groove
    g.fillStyle = col(1.07); g.fillRect(0, 109, W, 3);
    g.fillStyle = col(1.1); g.fillRect(0, 0, W, 7);             // sunlit chamfer at the top edge
    g.fillStyle = col(0.8); g.fillRect(0, 7, W, 3);
    // exposed-aggregate speckle + weathering streaks everywhere
    for (let i = 0; i < 26000; i++) {
      const k = 0.85 + R() * 0.3, y = R() * H;
      g.fillStyle = col(k, y > 256 ? 0.03 : 0.16); g.fillRect(R() * W, y, 1 + R() * 1.5, 1 + R() * 1.5);
    }
    // weathering streaks (spandrels: short run-off below the cap; plain region: very faint)
    for (let i = 0; i < 46; i++) {
      const x = R() * W, w = 3 + R() * 9, h = 40 + R() * 150;
      const gr = g.createLinearGradient(0, 8, 0, 8 + h);
      gr.addColorStop(0, `rgba(70,52,42,${0.07 + R() * 0.07})`); gr.addColorStop(1, 'rgba(70,52,42,0)');
      g.fillStyle = gr; g.fillRect(x, 8, w, h);
    }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(70,52,42,${0.015 + R() * 0.02})`; g.fillRect(R() * W, 384, 4 + R() * 10, 128); }
    // panel joints: vertical every 4 m in spandrels, every tile in the plain region
    g.fillStyle = col(0.6, 0.9); g.fillRect(0, 0, 3, 256); g.fillStyle = col(1.08, 0.7); g.fillRect(3, 0, 2, 256);
    g.fillStyle = col(0.62, 0.5); g.fillRect(0, 300, W, 2);
    // faint panel joint every tile (= 4 m) in the plain region (towers / party wall)
    g.fillStyle = col(0.7, 0.6); g.fillRect(0, 384, 2, 128);
  }, { repeat: [1, 1] });
}

// Deck top: tile = 2.7 m (one stall, u) x 16.45 m (half-deck width, v). Stall lines from both edges, aisle in the middle.
export function deckTexture() {
  const W = 128, H = 512, R = rng(33);
  return canvasTexture(W, H, (g) => {
    g.fillStyle = '#8f8d88'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '60,60,58' : '170,168,160'},${0.05 + R() * 0.07})`; g.fillRect(R() * W, R() * H, 2, 2); }
    // oil/tyre darkening along the aisle centre
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0.36, 'rgba(40,40,40,0)'); grd.addColorStop(0.5, 'rgba(40,40,40,0.16)'); grd.addColorStop(0.64, 'rgba(40,40,40,0)');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(238,236,226,0.9)';
    const m = H / 16.45;
    g.fillRect(0, H - 5.4 * m, 4, 5.1 * m);       // stall line row 1 (from v=0.3 .. 5.4 m)
    g.fillRect(0, 0.3 * m, 4, 5.1 * m);           // row 2 (from the far edge)
  }, { repeat: [1, 1] });
}

// Ceiling (double-tee soffits + fluorescent fixtures): tile = 7.15 m (u) x 8 m (v). Returns {map, emissiveMap}.
export function ceilingTextures() {
  const W = 256, H = 256, R = rng(91);
  const lights = [];
  const map = canvasTexture(W, H, (g) => {
    g.fillStyle = '#9b9890'; g.fillRect(0, 0, W, H);
    // double-tee stems every 1.2 m across v
    const m = H / 8;
    for (let v = 0.6; v < 8; v += 1.2) { g.fillStyle = 'rgba(40,38,34,0.28)'; g.fillRect(0, v * m, W, 5); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, v * m + 5, W, 3); }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(50,48,44,${0.04 + R() * 0.05})`; g.fillRect(R() * W, R() * H, 2, 2); }
    // two fixtures per tile
    for (const [u, v] of [[0.25, 0.3], [0.75, 0.75]]) {
      const x = u * W - 22, y = v * H - 4;
      g.fillStyle = '#e9e6dc'; g.fillRect(x, y, 44, 8);
      lights.push([x, y, 44, 8]);
    }
  }, { repeat: [1, 1] });
  const emissiveMap = canvasTexture(W, H, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (const [x, y, w, h] of lights) {
      const grd = g.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, 46);
      grd.addColorStop(0, 'rgba(255,240,210,0.55)'); grd.addColorStop(1, 'rgba(255,240,210,0)');
      g.fillStyle = grd; g.fillRect(x - 40, y - 40, w + 80, h + 80);
      g.fillStyle = '#fff6e4'; g.fillRect(x, y, w, h);
    }
  }, { repeat: [1, 1] });
  return { map, emissiveMap };
}

// Red-painted steel grille (ground-floor openings): tile = 1 m (u) x 1 panel height (v). Alpha-tested.
// v 0..0.06 and 0.94..1 are solid rails; uv (0.5, 0.03) samples solid red (used for tower mullions).
export function grilleTexture() {
  const W = 128, H = 256;
  return canvasTexture(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#8a2a26';
    g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14); g.fillRect(0, H * 0.5 - 4, W, 8);
    for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 6, 0, 4, H);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 2, W, 3); g.fillRect(0, H - 12, W, 3);
  }, { repeat: [1, 1] });
}

// Tower glazing: tile = 1.4 m (u) x 1.55 m (v): glass with a light interior gradient. {map, emissiveMap}
export function towerGlassTextures() {
  const W = 128, H = 128;
  const map = canvasTexture(W, H, (g) => {
    const grd = g.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, '#c4d3db'); grd.addColorStop(0.5, '#a9bcc6'); grd.addColorStop(1, '#93a8b3');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(8, 6, 14, H - 12);
  }, { repeat: [1, 1] });
  const emissiveMap = canvasTexture(64, 64, (g) => { g.fillStyle = '#d8cbb0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff3d8'; g.fillRect(0, 20, 64, 8); }, { repeat: [1, 1] });
  for (const t of [map, emissiveMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}
