// Procedural textures + a tiny geometry accumulator for the Renaissance Park Garage (private helper).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const wrap = (t, rx = 1, ry = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };

/** beige precast; 1 tile = one bay x one level: joints at the tile's left & bottom edge + a reveal at 0.42 height */
export function precastTex() {
  return wrap(canvasTexture(512, 512, (g, w, h) => {
    const R = rng(31);
    g.fillStyle = '#cfc2ae'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(120,108,90,0.06)' : 'rgba(255,250,240,0.07)'; g.fillRect(R() * w, R() * h, 2 + R() * 5, 2 + R() * 5); }
    // weathering streaks
    for (let i = 0; i < 26; i++) { const x = R() * w; g.fillStyle = 'rgba(90,82,70,0.05)'; g.fillRect(x, 0, 3 + R() * 10, h); }
    g.fillStyle = 'rgba(70,62,52,0.55)';
    g.fillRect(0, h - 4, w, 4);            // horizontal joint (bottom)
    g.fillRect(0, 0, 3, h);                // vertical joint (left)
    g.fillStyle = 'rgba(80,72,60,0.35)';
    g.fillRect(0, h * 0.58, w, 3);         // reveal line
  }));
}

/** running-bond brick, 1 tile = 2 m x 2 m */
export function brickTex() {
  return wrap(canvasTexture(512, 512, (g, w, h) => {
    const R = rng(77);
    g.fillStyle = '#9a8d80'; g.fillRect(0, 0, w, h);
    const rows = 26, ch = h / rows, bw = w / 10;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw / 2;
      for (let x = -bw + off; x < w; x += bw) {
        const k = 0.85 + R() * 0.3;
        g.fillStyle = `rgb(${(142 * k) | 0},${(80 * k) | 0},${(64 * k) | 0})`;
        g.fillRect(x + 1.5, r * ch + 1.5, bw - 3, ch - 3);
      }
    }
  }));
}

/** dark garage opening infill: left half = vertical-bar grille, right half = expanded-metal mesh. 1 tile = 1 m.
 *  Returned emissiveMap = dim warm garage light behind (night). Use uv.x in [0,0.5) / [0.5,1) per region (no wrap in u). */
export function grilleTex() {
  const draw = (lit) => (g, w, h) => {
    g.fillStyle = lit ? '#6a5a40' : '#1b1e20'; g.fillRect(0, 0, w, h);
    if (!lit) {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(70,72,70,0.25)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
    // bars (left half)
    g.fillStyle = lit ? '#000' : '#6b7074';
    for (let i = 0; i < 6; i++) g.fillRect((i + 0.5) * (w / 2) / 6 - 3, 0, 6, h);
    g.fillRect(0, 0, w / 2, 5); g.fillRect(0, h - 5, w / 2, 5);
    // mesh (right half): lighter field (daylight through the expanded metal)
    if (!lit) { g.fillStyle = '#3a4044'; g.fillRect(w / 2, 0, w / 2, h); }
    g.strokeStyle = lit ? 'rgba(0,0,0,0.85)' : 'rgba(178,184,188,0.85)'; g.lineWidth = 2.5;
    for (let i = -16; i < 32; i++) {
      g.beginPath(); g.moveTo(w / 2 + i * 16, 0); g.lineTo(w / 2 + i * 16 + h * 0.5, h); g.stroke();
      g.beginPath(); g.moveTo(w / 2 + i * 16 + h * 0.5, 0); g.lineTo(w / 2 + i * 16, h); g.stroke();
    }
    g.clearRect(w / 2 - 1, 0, 2, h);
  };
  const map = canvasTexture(256, 256, draw(false));
  const emissiveMap = canvasTexture(256, 256, draw(true));
  map.wrapT = emissiveMap.wrapT = THREE.RepeatWrapping;
  return { map, emissiveMap };
}

/** concrete deck: stall lines along the half-deck edges; uv: u = s / 2.7 (one stall), v in 0..1 across a half deck */
export function deckTex() {
  return wrap(canvasTexture(256, 512, (g, w, h) => {
    const R = rng(5);
    g.fillStyle = '#8f8d88'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '60,60,58' : '170,168,160'},0.08)`; g.fillRect(R() * w, R() * h, 3 + R() * 8, 3 + R() * 8); }
    g.fillStyle = 'rgba(70,68,64,0.25)'; g.fillRect(0, h * 0.36, w, h * 0.28);   // tyre-worn aisle
    g.fillStyle = '#e8e6dc';
    g.fillRect(0, 0, 5, h * 0.3); g.fillRect(0, h * 0.7, 5, h * 0.3);
    g.fillRect(0, h * 0.3, w, 3); g.fillRect(0, h * 0.7 - 3, w, 3);
  }));
}

/** deck soffit (double-tee ribs + light fixtures); emissiveMap lights only the fixtures */
export function ceilTex() {
  const draw = (lit) => (g, w, h) => {
    g.fillStyle = lit ? '#000' : '#7d7c78'; g.fillRect(0, 0, w, h);
    if (!lit) { g.fillStyle = 'rgba(40,40,38,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(i * w / 4, 0, 8, h); }
    g.fillStyle = lit ? '#fff4dc' : '#f2efe6';
    g.fillRect(w * 0.42, h * 0.45, w * 0.16, h * 0.1);
  };
  return { map: wrap(canvasTexture(128, 128, draw(false))), emissiveMap: wrap(canvasTexture(128, 128, draw(true))) };
}

/** metal atlas 1024²: A (0-.5, 0-.5) plain panel w/ joints, B (.5-1, 0-.5) louvre screen, C (0-.5, .5-1) sunburst emblem,
 *  D (.5-1, .5-1) tower cap (stainless panels with dark louvre slot). v measured from the bottom (three.js uv). */
export function metalAtlas() {
  const map = canvasTexture(1024, 1024, (g, w, h) => {
    const H = h / 2, W = w / 2;
    // canvas y grows downwards: region with v in [0,.5] is the canvas' lower half
    const R = rng(9);
    // A: panel (lower-left)
    g.fillStyle = '#bcc5ca'; g.fillRect(0, H, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${0.05 * R()})`; g.fillRect(R() * W, H + R() * H, 6, 6); }
    g.fillStyle = 'rgba(70,80,86,0.6)'; g.fillRect(0, H, W, 3); g.fillRect(0, h - 3, W, 3); g.fillRect(0, H, 3, H); g.fillRect(W - 3, H, 3, H);
    g.fillStyle = 'rgba(70,80,86,0.35)'; g.fillRect(W / 2 - 1, H, 2, H);
    // B: louvre screen (lower-right)
    g.fillStyle = '#cfd4d5'; g.fillRect(W, H, W, H);
    for (let y = H; y < h; y += 11) { g.fillStyle = 'rgba(80,90,94,0.45)'; g.fillRect(W, y, W, 3); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(W, y + 3, W, 2); }
    g.fillStyle = 'rgba(90,100,104,0.7)'; g.fillRect(W, H, 6, H); g.fillRect(w - 6, H, 6, H); g.fillRect(W + W / 2 - 2, H, 4, H);
    g.fillStyle = '#e6e9e9'; g.fillRect(W, H, W, 8);
    // C: sunburst emblem on panel (upper-left)
    g.fillStyle = '#bcc5ca'; g.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.5;
    g.strokeStyle = '#eef1f2'; g.lineWidth = 7;
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); g.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240); g.stroke(); }
    g.fillStyle = '#e8ecee'; g.beginPath(); g.ellipse(cx, cy - 40, 52, 52, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(cx - 44, cy - 40, 88, 150);
    g.fillStyle = '#c3ccd1'; g.fillRect(cx - 30, cy + 30, 60, 10); g.fillRect(cx - 30, cy + 60, 60, 10);
    g.fillStyle = 'rgba(70,80,86,0.5)'; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3);
    // D: tower cap (upper-right)
    g.fillStyle = '#c9d0d3'; g.fillRect(W, 0, W, H);
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(90,100,106,0.45)'; g.fillRect(W + (i * W) / 6, 0, 3, H); }
    g.fillStyle = 'rgba(90,100,106,0.45)'; g.fillRect(W, H * 0.5, W, 3);
    g.fillStyle = '#3b4248'; g.fillRect(W + W * 0.12, H * 0.22, W * 0.76, H * 0.1);
  });
  return map;
}
export const MA = { A: [0, 0, 0.5, 0.5], B: [0.5, 0, 1, 0.5], C: [0, 0.5, 0.5, 1], D: [0.5, 0.5, 1, 1] };

/** glass atlas 512x1024: top half (v .5-1) = stair-tower curtain wall module, bottom half (v 0-.5) = storefront module.
 *  Each module region = one tile. frame colours differ (tower: light grey w/ maroon accents; storefront: teal). */
export function glassAtlas() {
  const draw = (lit) => (g, w, h) => {
    const H = h / 2;
    // tower module (canvas top half): clear, light glass (f1 refs ~#9fb4bc) showing the lit stair inside, light frames
    g.fillStyle = lit ? '#6a5838' : '#9fb4bc'; g.fillRect(0, 0, w, H);
    if (!lit) {
      const gr = g.createLinearGradient(0, 0, w * 0.6, H); gr.addColorStop(0, 'rgba(225,238,242,0.45)'); gr.addColorStop(0.5, 'rgba(160,185,192,0.05)'); gr.addColorStop(1, 'rgba(70,90,96,0.25)');
      g.fillStyle = gr; g.fillRect(0, 0, w, H);
      g.fillStyle = 'rgba(80,100,104,0.35)'; g.fillRect(w * 0.15, H * 0.55, w * 0.7, H * 0.06);   // landing slab behind
    }
    // stair stringer + handrail seen through the glass (green-grey steel, maroon rail)
    g.strokeStyle = lit ? '#ffe2b0' : '#5f7a74'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(0, H * 0.85); g.lineTo(w, H * 0.25); g.stroke();
    g.strokeStyle = lit ? '#ffe2b0' : '#8a4048'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, H * 0.62); g.lineTo(w, H * 0.02); g.stroke();
    g.fillStyle = lit ? '#000' : '#dfe3e3';
    g.fillRect(0, 0, w, 12); g.fillRect(0, 0, 10, H); g.fillRect(w - 10, 0, 10, H); g.fillRect(w / 2 - 4, 0, 8, H);
    g.fillRect(0, H * 0.5 - 3, w, 6);
    // storefront module (canvas bottom half)
    g.fillStyle = lit ? '#a08a60' : '#3f5a60'; g.fillRect(0, H, w, H);
    if (!lit) { const gr = g.createLinearGradient(0, H, w * 0.3, h); gr.addColorStop(0, 'rgba(170,200,205,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, H, w, H); }
    g.fillStyle = lit ? '#000' : '#1f6a63';
    g.fillRect(0, H, w, 16); g.fillRect(0, h - 20, w, 20); g.fillRect(0, H, 16, H); g.fillRect(w - 16, H, 16, H);
    g.fillRect(0, H + H * 0.28, w, 12);
  };
  return { map: canvasTexture(256, 512, draw(false)), emissiveMap: canvasTexture(256, 512, draw(true)) };
}
export const GA = { tower: [0, 0.5, 1, 1], store: [0, 0, 1, 0.5] };

// ------------------------------------------------------------------ accumulator: one BufferGeometry per material key
export function makeAcc() {
  const B = new Map();
  const bk = (key) => { let b = B.get(key); if (!b) B.set(key, (b = { p: [], n: [], uv: [] })); return b; };
  /** triangle with explicit normal; winding fixed to agree with n */
  function tri(key, a, b, c, n, ua = [0, 0], ub = [0, 0], uc = [0, 0]) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (!n) { const L = Math.hypot(...cr) || 1; n = [cr[0] / L, cr[1] / L, cr[2] / L]; }
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    const o = bk(key);
    o.p.push(...a, ...b, ...c); o.n.push(...n, ...n, ...n); o.uv.push(...ua, ...ub, ...uc);
  }
  function quad(key, p0, p1, p2, p3, n, u0, u1, u2, u3) { tri(key, p0, p1, p2, n, u0, u1, u2); tri(key, p0, p2, p3, n, u0, u2, u3); }
  /** flat polygon (convex or simple fan-able from centroid is NOT assumed: ear clipping via THREE.ShapeUtils) at height fn */
  function poly(key, pts, yFn, up = true, uvFn = (x, z) => [x, z]) {
    const v2 = pts.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(v2, []);
    for (const [i, j, k] of tris) {
      const P = [i, j, k].map((q) => [pts[q][0], yFn(pts[q][0], pts[q][1]), pts[q][1]]);
      const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], e2 = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const L = Math.hypot(...n) || 1; n = n.map((c) => c / L); if ((n[1] < 0) === up) n = n.map((c) => -c);
      tri(key, P[0], P[1], P[2], n, uvFn(pts[i][0], pts[i][1]), uvFn(pts[j][0], pts[j][1]), uvFn(pts[k][0], pts[k][1]));
    }
  }
  function geometries() {
    const out = [];
    for (const [key, o] of B) {
      if (!o.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
      out.push([key, g]);
    }
    B.clear();
    return out;
  }
  return { tri, quad, poly, geometries };
}
