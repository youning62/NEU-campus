// site-core shared helpers: materials (cached), raised brick plaza slabs, curbs, props (benches, lamps, bins,
// bollards, fences, shrubs, hedges, bike racks). Everything goes through the core Kit buckets (one mesh per material).
import * as THREE from 'three';
import { flatGeometry, canvasTexture, rng, ribbonGeometry } from '../../../../core/util.js';
import * as M from '../_kit/mat.js';
import { frame, frameBox, boxGeom, place } from '../_kit/geo.js';

const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

function noisy(base, spots, seed, size = 256, rep = 4) {
  return canvasTexture(size, size, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, size, size);
    const r = rng(seed);
    for (const [col, n, s0, s1] of spots) {
      g.fillStyle = col;
      for (let i = 0; i < n; i++) { const s = s0 + r() * (s1 - s0); g.beginPath(); g.arc(r() * size, r() * size, s, 0, 6.283); g.fill(); }
    }
  }, { repeat: [1 / rep, 1 / rep] });
}

/** Materials used by the site modules (sampled from the Commons photos in research/buildings/site-core/refs). */
export const MAT = {
  // red clay brick pavers, running bond (Krentzman / Centennial walks); polygonOffset so it wins over the ground's
  // sidewalk / path layers where it overlaps them
  pave: () => once('pave', () => {
    const m = M.brick('#8f4c3c', { mortar: '#9a8c7c', vary: 0.2, bumpy: false, rough: 0.92 }).clone();
    m.name = 'site-brick-pave'; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
    return m;
  }),
  asphalt: () => once('asph', () => new THREE.MeshStandardMaterial({ name: 'site-asphalt-walk', map: noisy('#4b4c4d', [['#3f4041', 900, 0.6, 1.4], ['#5a5b5c', 700, 0.5, 1.2]], 11), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })),
  granite: () => once('gran', () => { const m = M.stone('#b3b0a8', { bw: 1.5, bh: 0.35, speck: 0.8, vary: 0.04, sizeM: 3 }); return m; }),
  brickWall: () => M.brick('#8e4a36', { mortar: '#b9ad9c', vary: 0.16 }),
  hedge: () => once('hedge', () => new THREE.MeshStandardMaterial({ name: 'site-hedge', map: noisy('#2f4a24', [['#24391c', 1800, 0.8, 2.2], ['#3f5f2e', 1400, 0.7, 1.8], ['#4c6e36', 400, 0.5, 1.2]], 21, 256, 2.5), roughness: 0.95 })),
  // planting bed: dark mulch with low flowering plants (petunias / impatiens / white begonias)
  bed: () => once('bed', () => new THREE.MeshStandardMaterial({ name: 'site-bed', map: noisy('#3a2a1e', [['#2e4a24', 2400, 1, 3], ['#c8245a', 500, 0.8, 1.6], ['#f0eef0', 500, 0.8, 1.6], ['#d94f8a', 300, 0.8, 1.4]], 31, 256, 3), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
  black: () => M.metal('#1c1d1e', { rough: 0.5, metalness: 0.4 }),
  alu: () => M.metal('#a7abae', { rough: 0.4, metalness: 0.6 }),
  wood: () => once('wood', () => new THREE.MeshStandardMaterial({ name: 'site-bench-wood', color: '#8d7c66', roughness: 0.85 })),
  bronze: () => M.metal('#5b4630', { rough: 0.45, metalness: 0.7 }),
  concrete: () => M.stone('#c9c6bd', { bw: 2, bh: 2, vary: 0.03, sizeM: 4 }),
  glow: () => once('glow', () => M.nightLit(new THREE.MeshStandardMaterial({ name: 'site-lamp-glow', color: '#f4efe2', emissive: '#ffd9a0', emissiveIntensity: 0.05, roughness: 0.3 }), 2.6, 0.05)),
};

/** point in polygon */
export function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}
const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

/** walls of a ring: outward = away from the ring interior when solid=true (outer ring), or into the hole (holes) */
function ringWalls(bk, ring, y0, y1, faceOut) {
  const ccw = area(ring) > 0; // in (x,z) with z south: area>0 means clockwise when viewed from above (+y)
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
    let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; // left normal (frame convention n = (-tz, tx))
    // for a polygon with area<0 (frame-oriented) n points outward
    if (ccw) { nx = -nx; nz = -nz; }
    if (!faceOut) { nx = -nx; nz = -nz; }
    bk.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [nx, 0, nz], [[0, y0], [L, y0], [L, y1], [0, y1]]);
  }
}

/** raised paved slab: polys [{o:[[x,z]..], h:[[...]]}] top at y, with side faces (holes get no faces when holeSides=false) */
export function slab(K, mat, polys, y, { sides = true, holeSides = false, y0 = 0 } = {}) {
  const bk = K.bk(mat);
  for (const P of polys) {
    bk.add(flatGeometry(P.o, y, P.h || []));
    if (sides) {
      ringWalls(bk, P.o, y0, y, true);
      if (holeSides) for (const h of P.h || []) ringWalls(bk, h, y0, y, false);
    }
  }
}

/** granite (or other) curb along a closed ring or open polyline: width w centred at `off` m outward of the line, top y */
export function curb(K, mat, pts, { w = 0.3, y = 0.3, closed = true, off = 0, gaps = null } = {}) {
  const bk = K.bk(mat);
  const p = pts.slice();
  if (closed && area(p) > 0) p.reverse();             // frame orientation: n points outward
  const n = p.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = p[i], b = p[(i + 1) % n];
    const F = frame(a, b);
    if (F.L < 0.05) continue;
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if (gaps && gaps.some(([gx, gz, gr]) => Math.hypot(mx - gx, mz - gz) < gr)) continue;
    frameBox(bk, F, -0.01, F.L + 0.01, -0.05, y, off - w / 2, off + w / 2, { bottom: false });
  }
}

/** flat ring band (annulus / elliptical) at y */
export function ellipse(cx, cz, rx, rz, rot = 0, n = 48) {
  const out = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, z = Math.sin(a) * rz; out.push([cx + x * c - z * s, cz + x * s + z * c]); }
  return out;
}
export function arcPts(cx, cz, r, a0, a1, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return out;
}

/** world-UV ribbon for walks */
export function walkRibbon(pts, w, y) {
  const g = ribbonGeometry(pts, w, y);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i), -p.getZ(i));
  return g;
}

// ------------------------------------------------------------------ props (geometry in world space)
/** NEU quad bench: 4 wooden seat slats + 3 back slats on light-grey aluminium end frames with arms (Krentzman type).
 *  (x,z) = centre, ry = rotation (local +z = the side people sit facing), y = base height */
export function bench(K, wood, metal, x, z, ry, y = 0.15, L = 1.85) {
  const bw = K.bk(wood), bm = K.bk(metal);
  const P = (g, lx, ly, lz, rx = 0) => place(g, 0, 0, 0, 0, 1, 1, 1, rx, 0).translate(lx, ly, lz);
  const put = (bk, g) => { g.rotateY(ry); g.translate(x, y, z); bk.add(g); };
  for (let i = 0; i < 4; i++) put(bw, P(new THREE.BoxGeometry(L, 0.035, 0.085), 0, 0.44, 0.2 - i * 0.1));
  for (let i = 0; i < 3; i++) put(bw, P(new THREE.BoxGeometry(L, 0.085, 0.03), 0, 0.6 + i * 0.12, -0.2 - i * 0.022, 0.18));
  for (const sx of [-L / 2 + 0.12, L / 2 - 0.12]) {
    put(bm, P(new THREE.BoxGeometry(0.05, 0.44, 0.05), sx, 0.22, 0.2));
    put(bm, P(new THREE.BoxGeometry(0.05, 0.86, 0.05), sx, 0.43, -0.22, 0.16));
    put(bm, P(new THREE.BoxGeometry(0.05, 0.04, 0.48), sx, 0.42, 0));
    put(bm, P(new THREE.BoxGeometry(0.05, 0.035, 0.42), sx, 0.66, 0.05));
    put(bm, P(new THREE.BoxGeometry(0.04, 0.22, 0.04), sx, 0.55, 0.23));
  }
  K.ctx.colliders.addBox(x, z, L, 0.6, ry, y, y + 0.85);
}

/** black campus lamp post with lantern head (Krentzman / Ell forecourt type), ~4.3 m */
export function lamp(K, black, glow, x, z, y = 0.15) {
  const bb = K.bk(black), bg = K.bk(glow);
  const c = (rt, rb, h, y0, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + y0 + h / 2, z);
  bb.add(c(0.17, 0.21, 0.45, 0)); bb.add(c(0.11, 0.16, 0.25, 0.45)); bb.add(c(0.055, 0.075, 3.0, 0.7, 8));
  bb.add(c(0.12, 0.07, 0.18, 3.7)); // fitter
  bg.add(c(0.2, 0.15, 0.5, 3.88, 10)); // lantern glass
  bb.add(c(0.27, 0.22, 0.06, 4.38)); bb.add(new THREE.ConeGeometry(0.24, 0.3, 10).translate(x, y + 4.59, z)); bb.add(c(0.025, 0.04, 0.16, 4.74, 6));
  K.ctx.colliders.addCircle(x, z, 0.22, y, y + 4.6, 8);
}

/** twin waste/recycling station (grey enclosures) */
export function bins(K, metal, black, x, z, ry, y = 0.15) {
  for (const o of [-0.36, 0.36]) {
    const ox = Math.cos(ry) * o, oz = -Math.sin(ry) * o;
    K.bk(metal).add(boxGeom(0.66, 1.2, 0.66, x + ox, y, z + oz, ry));
    K.bk(black).add(boxGeom(0.4, 0.06, 0.02, x + ox + Math.sin(ry) * 0.335, y + 1.0, z + oz + Math.cos(ry) * 0.335, ry));
  }
  K.ctx.colliders.addBox(x, z, 1.45, 0.7, ry, y, y + 1.3);
}

/** bollard (black, ~0.9 m) */
export function bollard(K, black, x, z, y = 0.15) {
  K.bk(black).add(new THREE.CylinderGeometry(0.1, 0.11, 0.9, 10).translate(x, y + 0.45, z));
  K.bk(black).add(new THREE.SphereGeometry(0.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + 0.9, z));
  K.ctx.colliders.addCircle(x, z, 0.12, y, y + 1, 6);
}

/** inverted-U bike rack row along direction ry */
export function racks(K, black, x, z, ry, n = 5, y = 0.15, pitch = 0.9) {
  const bk = K.bk(black);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * pitch;
    const cx = x + Math.cos(ry) * o, cz = z - Math.sin(ry) * o;
    const g = new THREE.TorusGeometry(0.33, 0.025, 6, 12, Math.PI);
    g.translate(0, 0.55, 0);
    const legs = [new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6).translate(-0.33, 0.275, 0), new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6).translate(0.33, 0.275, 0)];
    for (const q of [g, ...legs]) { q.rotateY(ry + Math.PI / 2); q.translate(cx, y, cz); bk.add(q); }
  }
  K.ctx.colliders.addBox(x, z, n * pitch, 0.8, ry, y, y + 0.9);
}

/** black steel picket fence along a polyline (posts every ~2.4 m, pickets every 0.13 m) */
export function fence(K, black, pts, { h = 0.95, y = 0.15, collide = true } = {}) {
  const bk = K.bk(black);
  for (let i = 0; i < pts.length - 1; i++) {
    const F = frame(pts[i], pts[i + 1]);
    if (F.L < 0.2) continue;
    frameBox(bk, F, 0, F.L, y + h - 0.06, y + h - 0.02, -0.02, 0.02, {});
    frameBox(bk, F, 0, F.L, y + 0.1, y + 0.14, -0.02, 0.02, {});
    for (let s = 0.06; s < F.L; s += 0.13) frameBox(bk, F, s - 0.009, s + 0.009, y, y + h, -0.009, 0.009, { bottom: false, ends: true, top: true });
    for (let s = 0; s <= F.L + 0.01; s += F.L / Math.max(1, Math.round(F.L / 2.4))) frameBox(bk, F, s - 0.03, s + 0.03, y, y + h + 0.06, -0.03, 0.03, { bottom: false });
    if (collide) K.ctx.colliders.addPolyline([pts[i], pts[i + 1]], y, y + h);
  }
}

/** low rounded shrub blob (deformed icosahedron) */
export function shrub(K, mat, x, z, r, h, seed, y = 0) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position, R = rng(seed), map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(k)) map.set(k, 0.82 + R() * 0.3);
    const f = map.get(k);
    p.setXYZ(i, p.getX(i) * f * r, Math.max(-0.1, p.getY(i)) * f * h * 0.55 + h * 0.45, p.getZ(i) * f * r);
  }
  g.computeVertexNormals();
  // planar uvs in metres (hedge texture)
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) + p.getZ(i) * 0.5; uv[i * 2 + 1] = p.getY(i); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.translate(x, y, z);
  K.bk(mat).add(g);
}

/** clipped hedge along a polyline: box segments of width w, height h */
export function hedge(K, mat, pts, { w = 0.9, h = 1.0, y = 0 } = {}) {
  const bk = K.bk(mat);
  for (let i = 0; i < pts.length - 1; i++) {
    const F = frame(pts[i], pts[i + 1]);
    if (F.L < 0.05) continue;
    frameBox(bk, F, -w * 0.3, F.L + w * 0.3, y, y + h, -w / 2, w / 2, { bottom: false });
  }
}

/** register keep-out polygons so legacy random scatter (streetscape trees/benches/lamps) can skip real site layouts */
export function keepOut(ctx, polys) {
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  for (const p of polys) ctx.siteKeepOut.push(p);
}

export { frame, frameBox, boxGeom, place };
