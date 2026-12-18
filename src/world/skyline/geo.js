// Lightweight geometry accumulator for the skyline: one buffer per material, with per-vertex colour.
// Avoids allocating thousands of BufferGeometries (1000+ far buildings).
import * as THREE from 'three';
import { signedArea } from '../../core/util.js';

export class GeoBuf {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = []; }
  get count() { return this.pos.length / 3; }
  _v(x, y, z, nx, ny, nz, u, v, c) {
    this.pos.push(x, y, z); this.nrm.push(nx, ny, nz); this.uv.push(u, v); this.col.push(c.r, c.g, c.b);
  }
  /** vertical walls of a ring between y0..y1. u = meters along perimeter (+u0) * us, v = y (+v0). */
  wall(poly, y0, y1, c, { u0 = 0, us = 1, v0 = 0, closed = true } = {}) {
    const pts = poly.slice();
    if (signedArea(pts) > 0) pts.reverse();
    let u = u0;
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
      const L = Math.hypot(x2 - x1, z2 - z1);
      if (L < 1e-3) continue;
      const nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
      const ua = u * us, ub = (u + L) * us, va = y0 + v0, vb = y1 + v0;
      this._v(x1, y0, z1, nx, 0, nz, ua, va, c); this._v(x2, y0, z2, nx, 0, nz, ub, va, c); this._v(x2, y1, z2, nx, 0, nz, ub, vb, c);
      this._v(x1, y0, z1, nx, 0, nz, ua, va, c); this._v(x2, y1, z2, nx, 0, nz, ub, vb, c); this._v(x1, y1, z1, nx, 0, nz, ua, vb, c);
      u += L;
    }
    return u;
  }
  /** wall between two rings of same length (taper / setback), ring b at y1 */
  loft(ra, rb, y0, y1, c, { u0 = 0, v0 = 0 } = {}) {
    let a = ra, b = rb;
    if (signedArea(a) > 0) { a = a.slice().reverse(); b = b.slice().reverse(); }
    let u = u0;
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const [x1, z1] = a[i], [x2, z2] = a[j], [x3, z3] = b[j], [x4, z4] = b[i];
      const L = Math.hypot(x2 - x1, z2 - z1);
      if (L < 1e-3) continue;
      // normal from cross product of edge and up-ish
      const ex = x2 - x1, ez = z2 - z1, ux = x4 - x1, uy = y1 - y0, uz = z4 - z1;
      // outward normal = (e x up), e = (ex,0,ez), up = (ux,uy,uz)
      let nx = -ez * uy, ny = ez * ux - ex * uz, nz = ex * uy;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const va = y0 + v0, vb = y1 + v0;
      this._v(x1, y0, z1, nx, ny, nz, u, va, c); this._v(x2, y0, z2, nx, ny, nz, u + L, va, c); this._v(x3, y1, z3, nx, ny, nz, u + L, vb, c);
      this._v(x1, y0, z1, nx, ny, nz, u, va, c); this._v(x3, y1, z3, nx, ny, nz, u + L, vb, c); this._v(x4, y1, z4, nx, ny, nz, u, vb, c);
      u += L;
    }
  }
  /** horizontal polygon (holes optional) at y, facing up (or down) */
  flat(poly, y, c, holes = [], down = false) {
    let outer = poly.map(([x, z]) => new THREE.Vector2(x, z));
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    const hs = (holes || []).filter((h) => h.length >= 3).map((h) => {
      const v = h.map(([x, z]) => new THREE.Vector2(x, z));
      if (!THREE.ShapeUtils.isClockWise(v)) v.reverse();
      return v;
    });
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(outer, hs); } catch (e) { return; }
    const all = outer.concat(...hs);
    for (const t of tris) {
      const idx = down ? t : [t[0], t[2], t[1]];
      for (const i of idx) this._v(all[i].x, y, all[i].y, 0, down ? -1 : 1, 0, all[i].x, all[i].y, c);
    }
  }
  /** pyramid roof from ring at y0 to apex (ax, ay, az) */
  pyramid(poly, y0, ax, ay, az, c) {
    const pts = poly.slice();
    if (signedArea(pts) > 0) pts.reverse();
    for (let i = 0; i < pts.length; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
      const e = new THREE.Vector3(x2 - x1, 0, z2 - z1), f = new THREE.Vector3(ax - x1, ay - y0, az - z1);
      const n = new THREE.Vector3().crossVectors(f, e).normalize();
      if (n.y < 0) n.negate();
      this._v(x1, y0, z1, n.x, n.y, n.z, 0, y0, c); this._v(x2, y0, z2, n.x, n.y, n.z, 1, y0, c); this._v(ax, ay, az, n.x, n.y, n.z, 0.5, ay, c);
    }
  }
  /** append an arbitrary (non-indexed or indexed) BufferGeometry with a single colour */
  geom(g, c, { uvScale = 1 } = {}) {
    const gg = g.index ? g.toNonIndexed() : g;
    const p = gg.attributes.position.array, n = gg.attributes.normal ? gg.attributes.normal.array : null, t = gg.attributes.uv ? gg.attributes.uv.array : null;
    const cnt = p.length / 3;
    for (let i = 0; i < cnt; i++) {
      this._v(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n ? n[i * 3] : 0, n ? n[i * 3 + 1] : 1, n ? n[i * 3 + 2] : 0, t ? t[i * 2] * uvScale : 0, t ? t[i * 2 + 1] * uvScale : 0, c);
    }
  }
  box(w, h, d, x, y, z, rotY, c, uvScale = 1) {
    const g = new THREE.BoxGeometry(w, h, d);
    // world-ish UVs in meters for boxes
    const uv = g.attributes.uv, nn = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i));
      const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h;
      uv.setXY(i, uv.getX(i) * sx * uvScale, uv.getY(i) * sy * uvScale + (ay > 0.5 ? 0 : y - h / 2));
    }
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    this.geom(g, c);
  }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
  toMesh(parent, material, { castShadow = false, receiveShadow = false, name } = {}) {
    if (!this.pos.length) return null;
    const m = new THREE.Mesh(this.toGeometry(), material);
    m.castShadow = castShadow; m.receiveShadow = receiveShadow;
    if (name) m.name = name;
    m.matrixAutoUpdate = false; m.updateMatrix();
    parent.add(m);
    return m;
  }
}

/** polygon helpers */
export function scalePoly(poly, s, cx, cz) {
  return poly.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s]);
}
export function polyCentroidArea(poly) {
  let a = 0, x = 0, z = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
    const cr = x1 * z2 - x2 * z1;
    a += cr; x += (x1 + x2) * cr; z += (z1 + z2) * cr;
  }
  a /= 2;
  if (Math.abs(a) < 1e-6) {
    let sx = 0, sz = 0; for (const p of poly) { sx += p[0]; sz += p[1]; }
    return { x: sx / poly.length, z: sz / poly.length, area: 0 };
  }
  return { x: x / (6 * a), z: z / (6 * a), area: Math.abs(a) };
}
/** rectangle ring centred at (cx,cz), size w (local x) × d (local z), rotated by rotY (three.js rotation.y) */
export function rectPoly(cx, cz, w, d, rotY = 0, chamfer = 0) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const hw = w / 2, hd = d / 2, k = chamfer;
  const local = k > 0
    ? [[-hw + k, -hd], [hw - k, -hd], [hw, -hd + k], [hw, hd - k], [hw - k, hd], [-hw + k, hd], [-hw, hd - k], [-hw, -hd + k]]
    : [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  // rotation.y by a: x' = x cos a + z sin a ; z' = -x sin a + z cos a
  return local.map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]);
}
export function circlePoly(cx, cz, r, n = 24, a0 = 0) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return out;
}
