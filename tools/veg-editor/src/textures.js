// Canvas-drawn textures, built once at startup (no image files). Leaf / needle / petal cards are drawn in neutral
// greys so the per-instance colour tints them; alpha carries the silhouette.
import * as THREE from 'three';
import { Rng } from './rng.js';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

function leafPath(ctx, shape, len, wid, rng) {
  ctx.beginPath();
  if (shape === 'maple') {
    // palmate 5-lobed leaf, petiole at origin pointing -y, blade towards +y
    const N = 90, cy = len * 0.45;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2; // 0 = up
      const a = th - Math.PI; // lobe phase
      const lobes = Math.pow(Math.abs(Math.cos(a * 2.5)), 0.6);
      const tooth = 1 + 0.06 * Math.sin(th * 22);
      let r = len * (0.30 + 0.24 * lobes) * tooth;
      if (Math.abs(Math.sin(th / 2)) > 0.93) r *= 0.55; // notch at the petiole
      const x = Math.sin(th) * r * (wid / len) * 1.15, y = cy + Math.cos(th) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
  } else if (shape === 'oak') {
    const N = 40, pts = [];
    const lob = rng.range(3.5, 4.5), ph = rng.range(0, 1);
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.08)), 0.75) * (0.6 + 0.4 * t);
      const l = 0.72 + 0.28 * Math.sin((t * lob + ph) * Math.PI * 2);
      pts.push([wid * 0.5 * env * l, t * len]);
    }
    ctx.moveTo(0, 0);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(-pts[i][0] * 0.95, pts[i][1]);
  } else if (shape === 'grassblade') {
    ctx.moveTo(-wid / 2, 0); ctx.quadraticCurveTo(-wid * 0.3, len * 0.6, 0, len); ctx.quadraticCurveTo(wid * 0.3, len * 0.6, wid / 2, 0);
  } else { // ellipse-ish pointed leaf
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(wid * 0.65, len * 0.2, wid * 0.55, len * 0.8, 0, len);
    ctx.bezierCurveTo(-wid * 0.55, len * 0.8, -wid * 0.65, len * 0.2, 0, 0);
  }
  ctx.closePath();
}

function drawLeaf(ctx, x, y, ang, len, wid, shape, rng) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const v = rng.range(150, 238);
  leafPath(ctx, shape, len, wid, rng);
  const g = ctx.createLinearGradient(-wid / 2, 0, wid / 2, 0);
  g.addColorStop(0, grey(v * 0.82)); g.addColorStop(0.5, grey(Math.min(255, v * 1.05))); g.addColorStop(1, grey(v * 0.9));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = grey(v * 0.6, 0.55); ctx.lineWidth = 1; ctx.stroke();
  // veins
  ctx.strokeStyle = grey(v * 0.72, 0.6); ctx.lineWidth = Math.max(1, wid * 0.04);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len * (shape === 'maple' ? 0.75 : 0.92)); ctx.stroke();
  ctx.lineWidth = Math.max(0.6, wid * 0.02);
  if (shape === 'maple') {
    for (const a of [-1.2, -0.6, 0.6, 1.2]) { ctx.beginPath(); ctx.moveTo(0, len * 0.45); ctx.lineTo(Math.sin(a) * len * 0.42, len * 0.45 + Math.cos(a) * len * 0.42); ctx.stroke(); }
  } else {
    for (let t = 0.2; t < 0.85; t += 0.15) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, len * t); ctx.lineTo(s * wid * 0.32, len * (t + 0.12)); ctx.stroke(); }
  }
  ctx.restore();
}

/** a twig with a cluster of leaves; card pivot = bottom centre, twig grows up */
function clusterCard(shape, opts) {
  const S = 512, c = mk(S, S), ctx = c.getContext('2d'), rng = new Rng(opts.seed || 7, 3);
  ctx.lineCap = 'round';
  const twigs = [];
  const main = { x0: S / 2, y0: S, x1: S / 2 + rng.range(-30, 30), y1: S * 0.12 };
  twigs.push(main);
  for (let i = 0; i < opts.side; i++) {
    const t = rng.range(0.25, 0.75), s = i % 2 ? 1 : -1;
    const x0 = main.x0 + (main.x1 - main.x0) * t, y0 = main.y0 + (main.y1 - main.y0) * t;
    twigs.push({ x0, y0, x1: x0 + s * rng.range(120, 200), y1: y0 - rng.range(80, 190) });
  }
  ctx.strokeStyle = grey(95);
  for (const tw of twigs) { ctx.lineWidth = tw === main ? 7 : 4; ctx.beginPath(); ctx.moveTo(tw.x0, tw.y0); ctx.lineTo(tw.x1, tw.y1); ctx.stroke(); }
  const leaves = [];
  for (const tw of twigs) {
    const n = tw === main ? opts.perMain : opts.perSide;
    const dir = Math.atan2(tw.x1 - tw.x0, -(tw.y1 - tw.y0));
    for (let i = 0; i < n; i++) {
      const t = 0.3 + 0.7 * (i / Math.max(1, n - 1));
      const x = tw.x0 + (tw.x1 - tw.x0) * t, y = tw.y0 + (tw.y1 - tw.y0) * t;
      const ang = dir + (i % 2 ? 1 : -1) * rng.range(0.5, 1.1) + (i === n - 1 ? -Math.sign(dir || 1) * 0.6 : 0);
      leaves.push([x, y, ang + Math.PI, rng.range(0.8, 1.15)]);
    }
    leaves.push([tw.x1, tw.y1, dir + Math.PI + rng.range(-0.3, 0.3), 1.1]);
  }
  // sort so lower leaves are drawn first (upper overlap)
  leaves.sort((a, b) => b[1] - a[1]);
  for (const [x, y, a, k] of leaves) drawLeaf(ctx, x, y, a, opts.len * k, opts.wid * k, shape, rng);
  return c;
}

function needleCard() {
  const S = 512, c = mk(S, S), ctx = c.getContext('2d'), rng = new Rng(11, 5);
  ctx.lineCap = 'round';
  const shoot = (x0, y0, x1, y1, nl, w) => {
    ctx.strokeStyle = grey(110); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L;
    for (let d = 6; d < L; d += 2.2) {
      const x = x0 + dx * d, y = y0 + dy * d, tip = 1 - d / L;
      for (const s of [-1, 1]) {
        const a = s * rng.range(0.7, 1.15), len = nl * (0.55 + 0.45 * Math.min(1, tip * 3)) * rng.range(0.8, 1.1);
        const cx = Math.cos(a), sx = Math.sin(a);
        const nx = dx * cx - dy * sx, ny = dx * sx + dy * cx;
        ctx.strokeStyle = grey(rng.range(140, 230)); ctx.lineWidth = rng.range(1.6, 2.6);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + nx * len, y + ny * len); ctx.stroke();
      }
    }
  };
  shoot(S / 2, S, S / 2 + 10, 20, 50, 6);
  for (let i = 0; i < 9; i++) {
    const t = 0.1 + i * 0.09, s = i % 2 ? 1 : -1, y0 = S - (S - 20) * t;
    shoot(S / 2 + 5 * t, y0, S / 2 + s * rng.range(140, 220) * (1 - t * 0.5), y0 - rng.range(70, 140), 40, 3.5);
  }
  return c;
}

function flowerCard() {
  const S = 256, c = mk(S, S), ctx = c.getContext('2d'), rng = new Rng(5, 9);
  const n = 7;
  ctx.translate(S / 2, S / 2);
  for (let i = 0; i < n; i++) {
    ctx.save(); ctx.rotate((i / n) * Math.PI * 2 + rng.range(-0.12, 0.12));
    const v = rng.range(215, 255);
    ctx.beginPath(); ctx.ellipse(0, -S * 0.25, S * 0.11, S * 0.24, 0, 0, Math.PI * 2);
    const g = ctx.createLinearGradient(0, 0, 0, -S * 0.48); g.addColorStop(0, grey(v * 0.7)); g.addColorStop(0.4, grey(v)); g.addColorStop(1, grey(v * 0.92));
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = grey(v * 0.65, 0.5); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, S * 0.085, 0, Math.PI * 2); ctx.fillStyle = 'rgb(120,98,40)'; ctx.fill();
  for (let i = 0; i < 40; i++) { const a = rng.range(0, 6.28), r = rng.range(0, S * 0.08); ctx.fillStyle = grey(rng.range(40, 90)); ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 3, 3); }
  return c;
}

function barkCanvas() {
  const W = 256, H = 512, c = mk(W, H), ctx = c.getContext('2d'), rng = new Rng(3, 1);
  ctx.fillStyle = grey(178); ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2500; i++) { ctx.fillStyle = grey(rng.range(110, 190), 0.25); ctx.fillRect(rng.range(0, W), rng.range(0, H), rng.range(2, 8), rng.range(6, 30)); }
  ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) { // vertical fissures (wrap horizontally)
    let x = rng.range(0, W), y = rng.range(-40, H); const len = rng.range(60, 260);
    ctx.strokeStyle = grey(rng.range(45, 85), 0.85); ctx.lineWidth = rng.range(2, 6);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let d = 0; d < len; d += 12) { x += rng.range(-4, 4); y += 12; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // tile in y: copy top strip to bottom with fade
  return c;
}

function groundCanvas() {
  const S = 512, c = mk(S, S), ctx = c.getContext('2d'), rng = new Rng(21, 2);
  ctx.fillStyle = '#4d5a3a'; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) { // large soft blotches (wrapped)
    const x = rng.range(0, S), y = rng.range(0, S), r = rng.range(20, 70);
    const c = rng.next() < 0.25 ? '104,94,70' : rng.next() < 0.5 ? '62,80,46' : '88,102,64';
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, `rgba(${c},0.35)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
  for (let i = 0; i < 14000; i++) {
    const g = rng.range(0, 1);
    ctx.fillStyle = g < 0.12 ? `rgba(110,92,62,0.5)` : `rgba(${rng.range(62, 105) | 0},${rng.range(84, 120) | 0},${rng.range(50, 72) | 0},0.4)`;
    const x = rng.range(0, S), y = rng.range(0, S);
    ctx.fillRect(x, y, rng.range(1, 3), rng.range(2, 6));
  }
  return c;
}

let cache = null;
export function getTextures() {
  if (cache) return cache;
  const tex = (canvas, srgb = true, repeat = false) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  };
  const bark = barkCanvas();
  cache = {
    oak: tex(clusterCard('oak', { side: 6, perMain: 11, perSide: 6, len: 84, wid: 48, seed: 3 })),
    maple: tex(clusterCard('maple', { side: 6, perMain: 9, perSide: 5, len: 88, wid: 88, seed: 8 })),
    shrub: tex(clusterCard('ellipse', { side: 7, perMain: 14, perSide: 9, len: 54, wid: 28, seed: 4 })),
    needle: tex(needleCard()),
    flower: tex(flowerCard()),
    bark: tex(bark, true, true),
    barkBump: tex(bark, false, true),
    ground: tex(groundCanvas(), true, true),
  };
  return cache;
}
