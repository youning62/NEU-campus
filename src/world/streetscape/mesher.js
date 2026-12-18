// Tiny vertex-coloured geometry builder: every prop is assembled from primitives with a colour each,
// then merged into one BufferGeometry (position/normal/color[/uv]) so a prop type = one InstancedMesh.
import * as THREE from 'three';
import { mergeGeometries } from '../../core/util.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

export class Mesher {
  constructor() { this.parts = []; }
  add(g, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, order = 'XYZ' } = {}) {
    g = g.index ? g.toNonIndexed() : g;
    _e.set(rx, ry, rz, order); _q.setFromEuler(_e); _s.set(sx, sy, sz); _p.set(x, y, z);
    _m.compose(_p, _q, _s); g.applyMatrix4(_m);
    const n = g.attributes.position.count, c = new THREE.Color(color), arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'uv'].includes(k)) g.deleteAttribute(k);
    this.parts.push(g);
    return g;
  }
  box(w, h, d, color, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, o); }
  /** box whose bottom sits at o.y */
  boxB(w, h, d, color, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, o); }
  cyl(rt, rb, h, color, o = {}, seg = 8, open = false) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(0, h / 2, 0), color, o); }
  sphere(r, color, o = {}, ws = 8, hs = 6) { return this.add(new THREE.SphereGeometry(r, ws, hs), color, o); }
  lathe(pts, color, o = {}, seg = 10) { return this.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), color, o); }
  torus(R, r, arc, color, o = {}, rs = 5, ts = 10) { return this.add(new THREE.TorusGeometry(R, r, rs, ts, arc), color, o); }
  merge(m) { for (const g of m.parts) this.parts.push(g.clone()); return this; }
  geometry() {
    const g = mergeGeometries(this.parts);
    g.computeBoundingSphere();
    return g;
  }
}
