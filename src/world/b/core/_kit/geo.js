// Region `core` geometry helpers: triangle buckets (one merged mesh per material), edge frames, boxes.
import * as THREE from 'three';
import { signedArea, mergeGeometries } from '../../../../core/util.js';

/** Raw triangle accumulator for one material. */
export class Bucket {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.geoms = []; }
  /** quad a,b,c,d ([x,y,z]) facing n; uvs [[u,v]x4]. Winding fixed automatically. */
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
  tri(a, b, c, n, uvs) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const P = flip ? [a, c, b] : [a, b, c];
    const U = uvs ? (flip ? [uvs[0], uvs[2], uvs[1]] : uvs) : [[0, 0], [1, 0], [0, 1]];
    for (let i = 0; i < 3; i++) { this.pos.push(...P[i]); this.nrm.push(...n); this.uv.push(...U[i]); }
  }
  /** any THREE.BufferGeometry (indexed ok); extra attributes are dropped at flush */
  add(g) {
    if (!g) return;
    g = g.index ? g.toNonIndexed() : g;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    this.geoms.push(g);
  }
  get empty() { return !this.pos.length && !this.geoms.length; }
  get tris() { return this.pos.length / 9 + this.geoms.reduce((s, g) => s + g.attributes.position.count / 3, 0); }
  geometry() {
    const list = this.geoms.slice();
    if (this.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      list.push(g);
    }
    if (!list.length) return null;
    return list.length === 1 ? list[0] : mergeGeometries(list);
  }
}

/** Orient a footprint ring like lib/facadeKit.js footprintEdges / fetch_mapillary facades: walking a->b the outward
 *  normal is n = (-tz, tx), i.e. seen from OUTSIDE, a is the LEFT end (signedArea < 0 with x east / z south). */
export function orient(poly) {
  const p = poly.map((q) => [q[0], q[1]]);
  if (p.length > 2 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
  if (signedArea(p) > 0) p.reverse();
  return p;
}
/** drop near-duplicate and collinear vertices */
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
      if (lab < eps || (cross < 0.015 && abx * bcx + abz * bcz > 0)) { p.splice(i, 1); changed = true; break; }
    }
  }
  return p;
}
export function edgeNormal(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
}
/** miter offset (d > 0 outward) of an orient()ed polygon */
export function offsetPoly(poly, d) {
  const p = orient(poly), n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    const n1 = edgeNormal(a, b), n2 = edgeNormal(b, c);
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const cos = mx * n1[0] + mz * n1[1];
    const s = d / Math.max(cos, 0.3);
    out.push([b[0] + mx * s, b[1] + mz * s]);
  }
  return out;
}

/**
 * Edge frame from a to b; outward normal n = (-tz, tx) => seen from outside, a is the LEFT end and s grows to the right
 * (same convention as lib/facadeKit.js and measure.py's x). P(s, y, d): point s m along the edge, height y, d m outward.
 */
export function frame(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  const nx = -tz, nz = tx;
  return {
    a, b, L, t: [tx, tz], n: [nx, nz],
    P: (s, y, d = 0) => [a[0] + tx * s + nx * d, y, a[1] + tz * s + nz * d],
    N: [nx, 0, nz], T: [tx, 0, tz],
    angle: Math.atan2(nx, nz), // rotation.y so that local +z faces outward
  };
}

/** box in an edge frame: s0..s1 along, y0..y1 up, d0..d1 outward. uv in metres (u offset uo). */
export function frameBox(bk, F, s0, s1, y0, y1, d0, d1, { bottom = true, back = false, top = true, ends = true, uo = 0 } = {}) {
  const P = F.P, N = F.N, T = F.T;
  const NN = [-N[0], 0, -N[2]], TT = [-T[0], 0, -T[2]];
  const u0 = uo + s0, u1 = uo + s1;
  bk.quad(P(s0, y0, d1), P(s1, y0, d1), P(s1, y1, d1), P(s0, y1, d1), N, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
  if (back) bk.quad(P(s0, y0, d0), P(s1, y0, d0), P(s1, y1, d0), P(s0, y1, d0), NN, [[u1, y0], [u0, y0], [u0, y1], [u1, y1]]);
  if (top) bk.quad(P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, d1), P(s0, y1, d1), [0, 1, 0], [[u0, d0], [u1, d0], [u1, d1], [u0, d1]]);
  if (bottom) bk.quad(P(s0, y0, d0), P(s1, y0, d0), P(s1, y0, d1), P(s0, y0, d1), [0, -1, 0], [[u0, d0], [u1, d0], [u1, d1], [u0, d1]]);
  if (ends) {
    bk.quad(P(s0, y0, d0), P(s0, y0, d1), P(s0, y1, d1), P(s0, y1, d0), TT, [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]);
    bk.quad(P(s1, y0, d0), P(s1, y0, d1), P(s1, y1, d1), P(s1, y1, d0), T, [[d0, y0], [d1, y0], [d1, y1], [d0, y1]]);
  }
}

/** world box (centre x,z, base y0, rotation about Y), metre UVs */
export function boxGeom(w, h, d, x, y0, z, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, pos = g.attributes.position, nrm = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const ax = Math.abs(nrm.getX(i)), ay = Math.abs(nrm.getY(i));
    if (ay > 0.5) uv.setXY(i, px, pz); else if (ax > 0.5) uv.setXY(i, pz, py + h / 2); else uv.setXY(i, px, py + h / 2);
  }
  if (rotY) g.rotateY(rotY);
  g.translate(x, y0 + h / 2, z);
  return g;
}
export function cylGeom(rTop, rBot, h, x, y0, z, seg = 12, open = false) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open);
  g.translate(x, y0 + h / 2, z);
  return g;
}
/** apply position / Euler(YXZ) rotation / scale to a geometry (in place); returns it */
export function place(g, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m);
  return g;
}
/** extruded 2D profile (THREE.Shape points [[x,y]...]) swept along a straight line (for cornices / mouldings) */
export function profileSweep(F, s0, s1, profile, y0 = 0) {
  // profile: [[d, y], ...] outline in (outward d, up y) plane, open polyline from wall to wall
  const bk = new Bucket();
  for (let i = 0; i < profile.length - 1; i++) {
    const [d0, ya] = profile[i], [d1, yb] = profile[i + 1];
    const nd = yb - ya, ny = -(d1 - d0); // outward normal in (d, y)
    const l = Math.hypot(nd, ny) || 1;
    const n = [F.N[0] * nd / l, ny / l, F.N[2] * nd / l];
    const pa = F.P(s0, y0 + ya, d0), pb = F.P(s1, y0 + ya, d0), pc = F.P(s1, y0 + yb, d1), pd = F.P(s0, y0 + yb, d1);
    bk.quad(pa, pb, pc, pd, n, [[s0, ya], [s1, ya], [s1, yb], [s0, yb]]);
  }
  return bk.geometry();
}
