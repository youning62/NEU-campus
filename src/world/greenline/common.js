// Shared helpers for the MBTA transit module: polyline paths, profile sweeps, batching, materials & textures.
import * as THREE from 'three';
import { canvasTexture, mergeGeometries } from '../../core/util.js';

export const MBTA_GREEN = '#00843d';
export const MBTA_ORANGE = '#ed8b00';

// ---------------------------------------------------------------- paths
/** Polyline with arc-length parametrisation. pts: [[x,z],...]. Left normal = (dz,-dx) (north of an eastbound line). */
export class Path {
  constructor(pts) {
    this.pts = dedupe(pts);
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]));
    this.length = this.cum[this.cum.length - 1];
  }
  seg(s) {
    const c = this.cum;
    if (s <= 0) return 0;
    if (s >= this.length) return c.length - 2;
    let lo = 0, hi = c.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; }
    return lo;
  }
  at(s) {
    const i = this.seg(s), a = this.pts[i], b = this.pts[i + 1];
    const L = this.cum[i + 1] - this.cum[i] || 1;
    const t = (s - this.cum[i]) / L;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz, nx: dz, nz: -dx };
  }
  /** at(s) written into o (perf pass: the trains place their cars with this every frame, without a new object) */
  atTo(s, o) {
    const i = this.seg(s), a = this.pts[i], b = this.pts[i + 1];
    const L = this.cum[i + 1] - this.cum[i] || 1;
    const t = (s - this.cum[i]) / L;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; o.dx = dx; o.dz = dz; o.nx = dz; o.nz = -dx;
    return o;
  }
  /** point at s, offset to the left by o */
  off(s, o) { const p = this.at(s); return [p.x + p.nx * o, p.z + p.nz * o]; }
  /** sub-polyline between s0 < s1 (includes interior vertices) */
  sub(s0, s1) {
    s0 = Math.max(0, s0); s1 = Math.min(this.length, s1);
    const out = [];
    const a = this.at(s0); out.push([a.x, a.z]);
    for (let i = 0; i < this.pts.length; i++) if (this.cum[i] > s0 + 0.05 && this.cum[i] < s1 - 0.05) out.push(this.pts[i].slice());
    const b = this.at(s1); out.push([b.x, b.z]);
    return out;
  }
  /** project a point -> {s, d (signed, + = left), dist} */
  project(x, z) {
    let best = { s: 0, d: 0, dist: Infinity };
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i];
      const ex = b[0] - a[0], ez = b[1] - a[1];
      const L2 = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
      const qx = a[0] + ex * t, qz = a[1] + ez * t;
      const dist = Math.hypot(x - qx, z - qz);
      if (dist < best.dist) {
        const L = Math.sqrt(L2);
        const d = ((x - qx) * (ez / L) + (z - qz) * (-ex / L));
        best = { s: this.cum[i - 1] + t * L, d, dist };
      }
    }
    return best;
  }
}

function dedupe(pts) {
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) out.push([p[0], p[1]]);
  }
  return out;
}

/** resample polyline every `step` meters (keeps corners) */
export function resample(pts, step) {
  const P = new Path(pts);
  const n = Math.max(1, Math.ceil(P.length / step));
  const out = [];
  for (let i = 0; i <= n; i++) { const p = P.at((i / n) * P.length); out.push([p.x, p.z]); }
  return out;
}

/** drop collinear vertices (greedy chord test in xz, plus height via yOf) -> long straight rails cost few triangles */
export function simplify(pts, yOf = null, tol = 0.012, maxLen = 24) {
  const ys = yOf ? pts.map((p) => yOf(p[0], p[1])) : null;
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let j = i + 1;
    for (let k = i + 2; k < pts.length; k++) {
      const [ax, az] = pts[i], [bx, bz] = pts[k], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      if (L > maxLen) break;
      let ok = true;
      for (let m = i + 1; m < k && ok; m++) {
        const t = ((pts[m][0] - ax) * dx + (pts[m][1] - az) * dz) / (L * L);
        if (Math.abs((pts[m][0] - ax) * dz - (pts[m][1] - az) * dx) / L > tol) ok = false;
        else if (ys && Math.abs(ys[i] + (ys[k] - ys[i]) * t - ys[m]) > tol) ok = false;
      }
      if (!ok) break;
      j = k;
    }
    out.push(pts[j]);
    i = j;
  }
  return out;
}

/** per-vertex mitered left normals */
function normals(pts) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    let ax, az, bx, bz;
    if (i > 0) { ax = p[0] - pts[i - 1][0]; az = p[1] - pts[i - 1][1]; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; }
    if (i < n - 1) { bx = pts[i + 1][0] - p[0]; bz = pts[i + 1][1] - p[1]; const l = Math.hypot(bx, bz) || 1; bx /= l; bz /= l; }
    if (i === 0) { ax = bx; az = bz; }
    if (i === n - 1) { bx = ax; bz = az; }
    let dx = ax + bx, dz = az + bz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const cos = dx * ax + dz * az;
    const sc = 1 / Math.max(0.35, cos);
    out.push([dz * sc, -dx * sc]);
  }
  return out;
}

export function offsetPts(pts, o) {
  const N = normals(pts);
  return pts.map((p, i) => [p[0] + N[i][0] * o, p[1] + N[i][1] * o]);
}

/**
 * Sweep a 2D profile [[offset(left+), y], ...] (ordered left -> over -> right for outward faces) along a polyline.
 * yFn(s) optional extra height along the path (for ramps). UV: u = along (m), v = along profile (m).
 */
export function sweep(pts, profile, { yFn = null, closed = false, uScale = 1 } = {}) {
  const N = normals(pts);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const prof = closed ? profile.concat([profile[0]]) : profile;
  const pv = [0];
  for (let k = 1; k < prof.length; k++) pv.push(pv[k - 1] + Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]));
  const pos = [], uv = [];
  const P = (i, k) => {
    const yo = yFn ? yFn(cum[i], i) : 0;
    return [pts[i][0] + N[i][0] * prof[k][0], prof[k][1] + yo, pts[i][1] + N[i][1] * prof[k][0]];
  };
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < prof.length - 1; k++) {
      const A = P(i, k), B = P(i + 1, k), C = P(i + 1, k + 1), D = P(i, k + 1);
      const ua = cum[i] * uScale, ub = cum[i + 1] * uScale, va = pv[k], vb = pv[k + 1];
      pos.push(...A, ...D, ...B, ...B, ...D, ...C);
      uv.push(ua, va, ua, vb, ub, va, ub, va, ua, vb, ub, vb);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Flat strip between offsets o1 (left) and o0 (right) at height y (+yFn). UV = world x,z */
export function strip(pts, oL, oR, y, { yFn = null, worldUV = true } = {}) {
  const g = sweep(pts, [[oL, y], [oR, y]], { yFn });
  if (worldUV) worldUVs(g);
  return g;
}

export function worldUVs(g, scale = 1) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * scale, -p.getZ(i) * scale);
  uv.needsUpdate = true;
  return g;
}

/** box between two points (x,y,z) with cross-section w x h (for poles, beams, wires) */
export function beam(a, b, w, h = w) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz);
  const g = new THREE.BoxGeometry(w, L, h);
  g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L));
  g.applyQuaternion(q);
  g.translate(a[0], a[1], a[2]);
  return g;
}

/** box with center & yaw (rotation about y), then optional extra rotation */
export function box(w, h, d, x, y, z, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}
export function cyl(r, h, x, y, z, seg = 8, r2 = r) {
  const g = new THREE.CylinderGeometry(r2, r, h, seg);
  g.translate(x, y + h / 2, z);
  return g;
}

/** transform a geometry built in a local frame (x along `dir`, z = right) to world */
export function place(g, x, y, z, rotY) {
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

/** rotation.y such that local +x points along (dx,dz) */
export const yawOf = (dx, dz) => Math.atan2(-dz, dx);

// ---------------------------------------------------------------- batching
/** Collects geometries per material key and merges them into one mesh each. */
export class Batch {
  constructor(remap = null) { this.groups = new Map(); this.remap = remap; }
  /** remap: {key: [targetKey, hexColour]} -> plain-colour keys are vertex-coloured into one shared material (fewer draws) */
  add(key, g) {
    if (!g) return;
    const rm = this.remap && this.remap[key];
    if (rm) { if (rm[1] != null) g = colored(g, rm[1]); key = rm[0]; }
    let a = this.groups.get(key); if (!a) this.groups.set(key, (a = [])); a.push(g); }
  flush(parent, mats, { renderOrder = 0 } = {}) {
    const meshes = [];
    for (const [key, list] of this.groups) {
      const m = mats[key];
      if (!m) { console.warn('[greenline] no material', key); continue; }
      const geoms = list.map((g) => {
        g = g.index ? g.toNonIndexed() : g;
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        if (!g.attributes.normal) g.computeVertexNormals();
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
        return g;
      });
      const merged = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, m.mat);
      mesh.castShadow = m.cast ?? false; mesh.receiveShadow = m.receive ?? true;
      mesh.renderOrder = renderOrder;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      mesh.name = 'greenline:' + key;
      if (Batch.stats) Batch.stats.push(key + ':' + Math.round(merged.attributes.position.count / 3000) + 'k');
      parent.add(mesh);
      meshes.push(mesh);
    }
    this.groups.clear();
    return meshes;
  }
}

// ---------------------------------------------------------------- textures
function noiseFill(g, w, h, base, vary, n, size, rnd) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const c = vary[(rnd() * vary.length) | 0];
    g.fillStyle = c;
    const s = size * (0.4 + rnd());
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, s, s * (0.6 + rnd() * 0.6), rnd() * 3, 0, Math.PI * 2); g.fill();
  }
}
function R(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function makeTextures() {
  const ballast = canvasTexture(256, 256, (g, w, h) => {
    const r = R(7);
    noiseFill(g, w, h, '#7d7770', ['#5f5a55', '#8f8a84', '#a19b93', '#6b6560', '#4f4a46', '#958576', '#b0aaa2'], 2600, 3.2, r);
  }, { repeat: [0.5, 0.5] });
  const grass = canvasTexture(256, 256, (g, w, h) => {
    const r = R(11);
    noiseFill(g, w, h, '#5d7a3a', ['#4f6b30', '#6c8a45', '#7a9650', '#58733a', '#455f2a', '#86a05a'], 3000, 2.2, r);
  }, { repeat: [0.25, 0.25] });
  const concrete = canvasTexture(256, 256, (g, w, h) => {
    const r = R(3);
    noiseFill(g, w, h, '#b4b0a8', ['#aaa69e', '#bdb9b1', '#a39f98', '#c2beb6'], 1800, 2, r);
    g.strokeStyle = 'rgba(70,65,60,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 1); g.lineTo(w, 1); g.moveTo(1, 0); g.lineTo(1, h); g.stroke();
  }, { repeat: [0.33, 0.33] });
  const pavers = canvasTexture(256, 256, (g, w, h) => {
    const r = R(5);
    g.fillStyle = '#8f8b86'; g.fillRect(0, 0, w, h);
    const cols = ['#9a958f', '#a8a39c', '#8a8580', '#b2ada5', '#938e88'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = cols[(r() * cols.length) | 0];
      const ox = (y % 2) * 32;
      g.fillRect(x * 64 + ox - 64 + 2, y * 32 + 2, 60, 28);
      g.fillRect(x * 64 + ox + 2, y * 32 + 2, 60, 28);
    }
  }, { repeat: [0.5, 0.5] });
  const tactile = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#e5b81c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c99c0f';
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(11 + x * 21.3, 11 + y * 21.3, 6, 0, 7); g.fill(); }
    g.fillStyle = '#f6d34a';
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.beginPath(); g.arc(10 + x * 21.3, 10 + y * 21.3, 3, 0, 7); g.fill(); }
  }, { repeat: [1.6, 1.6] });
  const tunnel = canvasTexture(128, 128, (g, w, h) => {
    const r = R(9);
    noiseFill(g, w, h, '#4a4844', ['#3c3a37', '#55524d', '#2e2c2a', '#5e5a54'], 600, 3, r);
  }, { repeat: [0.25, 0.25] });
  const brick = canvasTexture(256, 256, (g, w, h) => {
    const r = R(13);
    g.fillStyle = '#c9bfb2'; g.fillRect(0, 0, w, h);
    const cols = ['#8e3b2a', '#9b4430', '#7f3426', '#a54d36', '#87392a', '#934132'];
    for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) {
      g.fillStyle = cols[(r() * cols.length) | 0];
      g.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 16 + 1.5, 61, 13);
    }
  }, { repeat: [0.5, 0.5] });
  // track bed: ballast with sleepers. u = along track (one sleeper pitch 0.68 m), v = across the trackbed profile (3.32 m)
  const trackbed = canvasTexture(64, 256, (g, w, h) => {
    const r = R(17);
    noiseFill(g, w, h, '#77716a', ['#5f5a55', '#8f8a84', '#a19b93', '#6b6560', '#4f4a46', '#958576'], 900, 2.4, r);
    const y0 = (0.41 / 3.32) * h, y1 = (2.91 / 3.32) * h, tw = (0.24 / 0.68) * w;
    g.fillStyle = '#3b332c'; g.fillRect(0, y0, tw, y1 - y0);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(tw, y0, 3, y1 - y0);
    g.fillStyle = 'rgba(120,105,90,0.35)'; for (let i = 0; i < 40; i++) g.fillRect(r() * tw, y0 + r() * (y1 - y0), 1 + r() * 3, 1);
    g.fillStyle = '#2a2622'; for (const v of [0.94, 2.38]) g.fillRect(0, (v / 3.32) * h - 3, tw, 6);   // tie plates under the rails
  }, { repeat: [1 / 0.68, 1 / 3.32] });
  // weedy verge (pano 1619607619391454): patchy dry/green grass, bare dirt, leaf litter; 3 m per tile
  const verge = canvasTexture(512, 512, (g, w, h) => {
    const r = R(23);
    noiseFill(g, w, h, '#6f6a4c', ['#7b7550', '#5d6236', '#8a7c58', '#6a5a40', '#4f5a2c', '#97875e'], 2200, 9, r);
    for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? 'rgba(92,74,52,0.55)' : 'rgba(120,104,74,0.45)'; g.beginPath(); g.ellipse(r() * w, r() * h, 12 + r() * 40, 8 + r() * 26, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 2600; i++) {   // grass blades / weeds
      const x = r() * w, y = r() * h, l = 3 + r() * 9;
      g.strokeStyle = ['#56602c', '#7d8044', '#9a8f5a', '#46522a', '#b0a070'][(r() * 5) | 0]; g.lineWidth = 1 + r();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - l); g.stroke();
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = ['#8c5a2b', '#a8742e', '#6e4a2a'][(r() * 3) | 0]; g.fillRect(r() * w, r() * h, 3 + r() * 3, 2 + r() * 2); }
  }, { repeat: [1, 1] });
  return { ballast, grass, concrete, pavers, tactile, tunnel, brick, trackbed, verge };
}

/** MBTA "T" roundel: white disc, black ring, black T. */
export function tLogoTexture(size = 256) {
  return canvasTexture(size, size, (g, w) => {
    g.clearRect(0, 0, w, w);
    const c = w / 2, r = w * 0.47;
    g.fillStyle = '#111'; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(c, c, r * 0.86, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#111';
    g.fillRect(c - r * 0.58, c - r * 0.56, r * 1.16, r * 0.3);
    g.fillRect(c - r * 0.15, c - r * 0.56, r * 0.3, r * 1.22);
  }, { mipmaps: true });
}

/** station name sign: dark band, white Helvetica name, line-colour stripe, small T roundel on the left. */
export function stationSignTexture(name, lineColor = MBTA_GREEN, sub = '') {
  const H = 128;
  const tmp = document.createElement('canvas').getContext('2d');
  tmp.font = 'bold 70px Helvetica, Arial, sans-serif';
  const tw = tmp.measureText(name).width;
  const W = Math.min(1024, Math.ceil(tw + H * 1.4 + 40));
  const tex = canvasTexture(W, H, (g) => {
    g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, W, H);
    g.fillStyle = lineColor; g.fillRect(0, H - 16, W, 16);
    // roundel
    const c = H * 0.46, r = H * 0.36;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(c + 10, c, r, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(c + 10, c, r * 0.84, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(c + 10, c, r * 0.74, 0, 7); g.fill();
    g.fillStyle = '#111';
    g.fillRect(c + 10 - r * 0.45, c - r * 0.45, r * 0.9, r * 0.24);
    g.fillRect(c + 10 - r * 0.12, c - r * 0.45, r * 0.24, r * 0.95);
    g.fillStyle = '#fff'; g.font = 'bold 70px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle';
    g.fillText(name, H * 0.95 + 10, H * 0.44, W - H - 20);
    if (sub) { g.font = 'bold 22px Helvetica, Arial, sans-serif'; g.fillStyle = '#ddd'; }
  });
  return { tex, aspect: W / H };
}

/** LED destination sign atlas: rows of text in amber on black. */
export function destSignTexture(rows) {
  const W = 512, RH = 64;
  return canvasTexture(W, RH * rows.length, (g) => {
    g.fillStyle = '#050505'; g.fillRect(0, 0, W, RH * rows.length);
    rows.forEach((t, i) => {
      g.font = 'bold 44px "Courier New", monospace'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillStyle = '#ffb21e'; g.fillText(t, W / 2, RH * i + RH / 2 + 2, W - 20);
      // LED dot raster
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let x = 0; x < W; x += 4) g.fillRect(x, RH * i, 1, RH);
      for (let y = 0; y < RH; y += 4) g.fillRect(0, RH * i + y, W, 1);
    });
  });
}

/** merge geometries keeping a per-vertex colour attribute (for vertex-coloured vehicles) */
export function colored(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
export function mergeKeep(list) {
  const geoms = list.map((g) => {
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    return g;
  });
  return mergeGeometries(geoms);
}
