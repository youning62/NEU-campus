// Geometry accumulator + polygon helpers for the campus core module.
import * as THREE from 'three';
import { signedArea, flatGeometry, addMerged, mergeGeometries } from '../../core/util.js';

/** Collects raw triangles + extra BufferGeometries for one material, merged into one mesh at the end. */
export class Bucket {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.geoms = []; }
  /** quad a,b,c,d (each [x,y,z]) with normal n ([x,y,z]); uvs [[u,v]x4]. Winding is fixed automatically to face n. */
  quad(a, b, c, d, n, uvs) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const P = flip ? [a, d, c, b] : [a, b, c, d];
    const U = uvs ? (flip ? [uvs[0], uvs[3], uvs[2], uvs[1]] : uvs) : [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(P[i][0], P[i][1], P[i][2]);
      this.nrm.push(n[0], n[1], n[2]);
      this.uv.push(U[i][0], U[i][1]);
    }
  }
  add(g) { if (g) this.geoms.push(g.index ? g.toNonIndexed() : g); }
  get empty() { return !this.pos.length && !this.geoms.length; }
  geometry() {
    const list = this.geoms.slice();
    if (this.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      list.push(g);
    }
    return list;
  }
}

/** Map of material-key -> Bucket */
export class Buckets {
  constructor() { this.map = new Map(); }
  get(k) { let b = this.map.get(k); if (!b) this.map.set(k, (b = new Bucket())); return b; }
  flush(scene, mats, opts = {}) {
    let n = 0;
    for (const [k, b] of this.map) {
      if (b.empty) continue;
      const m = mats[k];
      if (!m) { console.warn('campusCore: no material', k); continue; }
      const shadow = !(opts.noShadow || []).includes(k);
      addMerged(scene, b.geometry(), m, { castShadow: shadow, receiveShadow: true, name: 'campusCore-' + k });
      n++;
    }
    return n;
  }
}

/** Orient polygon so that edge normal (tz, -tx) points outward (signedArea > 0 in x/z). */
export function orient(poly) {
  const p = poly.map((q) => [q[0], q[1]]);
  if (signedArea(p) < 0) p.reverse();
  return p;
}

/** Vertical walls around a polygon with correct outward (or inward) normals + meter UVs. */
export function wallGeo(poly, y0, y1, inward = false) {
  const p = orient(poly);
  const bk = new Bucket();
  let u = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-4) continue;
    let n = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
    if (inward) n = [-n[0], 0, -n[2]];
    bk.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, [[u, y0], [u + L, y0], [u + L, y1], [u, y1]]);
    u += L;
  }
  return bk.geometry()[0];
}

/** remove near-duplicate / collinear vertices */
export function cleanPoly(poly, eps = 0.15) {
  let p = poly.slice();
  let changed = true;
  while (changed && p.length > 3) {
    changed = false;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
      const abx = b[0] - a[0], abz = b[1] - a[1], bcx = c[0] - b[0], bcz = c[1] - b[1];
      const lab = Math.hypot(abx, abz), lbc = Math.hypot(bcx, bcz);
      const cross = Math.abs(abx * bcz - abz * bcx) / (lab * lbc || 1);
      if (lab < eps || (cross < 0.02 && abx * bcx + abz * bcz > 0)) { p.splice(i, 1); changed = true; break; }
    }
  }
  return p;
}

/** Miter offset of a polygon (positive d = outward for any winding). */
export function offsetPoly(poly, d) {
  const p = orient(poly);
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    const n1 = edgeNormal(a, b), n2 = edgeNormal(b, c);
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const cos = mx * n1[0] + mz * n1[1];
    const s = d / Math.max(cos, 0.35);
    out.push([b[0] + mx * s, b[1] + mz * s]);
  }
  return out;
}
/** outward normal of edge a->b for an orient()ed polygon */
export function edgeNormal(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
}

/** A horizontal band (stone course) around a polygon: outer walls + top & bottom ring. */
export function bandGeoms(poly, y0, y1, d, { top = true, bottom = true } = {}) {
  const o = offsetPoly(poly, d);
  const inner = orient(poly);
  const res = [wallGeo(o, y0, y1)];
  if (top) res.push(flatGeometry(o, y1, [inner]));
  if (bottom && y0 > 0.05) res.push(flatGeometry(o, y0, [inner], true));
  return res;
}

/** Edge frame helper: point at (s along edge, y, d along outward normal) */
export function edgeFrame(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  const nx = tz, nz = -tx;
  return {
    a, b, L, t: [tx, tz], n: [nx, nz],
    P: (s, y, d = 0) => [a[0] + tx * s + nx * d, y, a[1] + tz * s + nz * d],
    N: [nx, 0, nz], T: [tx, 0, tz],
    angle: Math.atan2(nx, nz), // rotation.y so that local +z faces outward
  };
}

/** Box (in an edge's local frame): s0..s1 along, y0..y1 up, d0..d1 out. Adds 6 faces to bucket (UV meters). */
export function frameBox(bk, F, s0, s1, y0, y1, d0, d1, { bottom = true, back = false, uvScale = 1 } = {}) {
  const P = F.P, N = F.N, T = F.T, U = [0, 1, 0], D = [0, -1, 0];
  const NN = [-N[0], 0, -N[2]], TT = [-T[0], 0, -T[2]];
  const k = uvScale;
  // front
  bk.quad(P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1), N, [[s0 * k, y0 * k], [s1 * k, y0 * k], [s1 * k, y1 * k], [s0 * k, y1 * k]]);
  if (back) bk.quad(P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0), NN, [[s0 * k, y0 * k], [s1 * k, y0 * k], [s1 * k, y1 * k], [s0 * k, y1 * k]]);
  // top
  bk.quad(P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1), U, [[s0 * k, d0 * k], [s1 * k, d0 * k], [s1 * k, d1 * k], [s0 * k, d1 * k]]);
  if (bottom) bk.quad(P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1), D, [[s0 * k, d0 * k], [s1 * k, d0 * k], [s1 * k, d1 * k], [s0 * k, d1 * k]]);
  // sides
  bk.quad(P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0), TT, [[d0 * k, y0 * k], [d1 * k, y0 * k], [d1 * k, y1 * k], [d0 * k, y1 * k]]);
  bk.quad(P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0), T, [[d0 * k, y0 * k], [d1 * k, y0 * k], [d1 * k, y1 * k], [d0 * k, y1 * k]]);
}

/** World-axis box with rotation about Y (center x,z; base y0). */
export function boxGeom(w, h, d, x, y0, z, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  // meter UVs on box faces
  const uv = g.attributes.uv, pos = g.attributes.position, nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i));
    if (ay > 0.5) uv.setXY(i, px, pz); else if (ax > 0.5) uv.setXY(i, pz, py + h / 2); else uv.setXY(i, px, py + h / 2);
  }
  if (rotY) g.rotateY(rotY);
  g.translate(x, y0 + h / 2, z);
  return g.toNonIndexed();
}

export function cylGeom(rTop, rBot, h, x, y0, z, seg = 12, open = false) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
  g.translate(x, y0 + h / 2, z);
  return g.toNonIndexed();
}

/** transform geometry by position/rotation/scale */
export function place(g, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m);
  return g.index ? g.toNonIndexed() : g;
}

export { mergeGeometries };

export function polyArea(p) { return Math.abs(signedArea(p)); }

/** closest edge of a polygon to point; returns {i, s, dist, a, b} (oriented polygon edges) */
export function closestEdge(poly, x, z) {
  const p = orient(poly);
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const L2 = ex * ex + ez * ez;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
    const d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
    if (!best || d < best.dist) best = { i, s: t * Math.sqrt(L2), dist: d, a, b };
  }
  return best;
}
