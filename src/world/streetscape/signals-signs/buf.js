// Vertex buffer accumulator for signals-signs: every part is written in world space with a vertex colour and
// atlas UVs (untextured parts sample the atlas' white texel), so a whole area merges into ONE mesh per material.
import * as THREE from 'three';
import { geoBounds } from '../../lib/instBounds.js'; // perf pass: same sphere, no per-vertex garbage (?perfband=0 = three's)

function part(g) {
  g = g.index ? g.toNonIndexed() : g;
  return { p: g.attributes.position.array.slice(), n: g.attributes.normal.array.slice(), u: g.attributes.uv.array.slice() };
}
function flip(pt) { // reversed winding + flipped normals (inside of open shells)
  const p = new Float32Array(pt.p.length), n = new Float32Array(pt.n.length), u = new Float32Array(pt.u.length);
  for (let t = 0; t < pt.p.length / 9; t++) for (let k = 0; k < 3; k++) {
    const s = t * 3 + (2 - k), d = t * 3 + k;
    for (let c = 0; c < 3; c++) { p[d * 3 + c] = pt.p[s * 3 + c]; n[d * 3 + c] = -pt.n[s * 3 + c]; }
    u[d * 2] = pt.u[s * 2]; u[d * 2 + 1] = pt.u[s * 2 + 1];
  }
  return { p, n, u };
}
const visorG = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
export const PARTS = {
  cyl8: part(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0)),
  cylT: part(new THREE.CylinderGeometry(0.72, 1, 1, 10).translate(0, 0.5, 0)),
  box: part(new THREE.BoxGeometry(1, 1, 1)),
  visor: part(visorG), visorIn: flip(part(visorG)),
  disc: part(new THREE.CircleGeometry(1, 10)),
  plane: part(new THREE.PlaneGeometry(1, 1)),
};

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();

export class Buf {
  constructor(atlas) { this.atlas = atlas; this.P = []; this.N = []; this.U = []; this.C = []; this.count = 0; }
  _add(pt, m, color, uv) {
    _n.getNormalMatrix(m); _c.set(color);
    const e = m.elements, ne = _n.elements, [wu, wv] = this.atlas.white;
    const nv = pt.p.length / 3;
    for (let i = 0; i < nv; i++) {
      const x = pt.p[i * 3], y = pt.p[i * 3 + 1], z = pt.p[i * 3 + 2];
      this.P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      const a = pt.n[i * 3], b = pt.n[i * 3 + 1], c = pt.n[i * 3 + 2];
      let nx = ne[0] * a + ne[3] * b + ne[6] * c, ny = ne[1] * a + ne[4] * b + ne[7] * c, nz = ne[2] * a + ne[5] * b + ne[8] * c;
      const l = Math.hypot(nx, ny, nz) || 1; this.N.push(nx / l, ny / l, nz / l);
      if (uv) this.U.push(uv[0] + (uv[2] - uv[0]) * pt.u[i * 2], uv[1] + (uv[3] - uv[1]) * pt.u[i * 2 + 1]); else this.U.push(wu, wv);
      this.C.push(_c.r, _c.g, _c.b);
    }
    this.count += nv;
  }
  _m(x, y, z, ry, sx, sy, sz) { _e.set(0, ry, 0); _q.setFromEuler(_e); return _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); }
  /** vertical part with its base at y */
  cyl(pt, x, y, z, r, h, color) { this._add(pt, this._m(x, y, z, 0, r, h, r), color); }
  box(x, y, z, w, h, d, ry, color) { this._add(PARTS.box, this._m(x, y, z, ry, w, h, d), color); }
  /** cylinder part from p0 (base, radius r) to p1 */
  seg(pt, p0, p1, r, color) {
    _d.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); const L = _d.length(); if (L < 1e-4) return;
    _q.setFromUnitVectors(_up, _d.multiplyScalar(1 / L));
    this._add(pt, _m.compose(_v.set(p0[0], p0[1], p0[2]), _q, _s.set(r, L, r)), color);
  }
  visor(x, y, z, ry, r, len, color) { const m = this._m(x, y, z, ry, r, r, len); this._add(PARTS.visor, m, color); this._add(PARTS.visorIn, m, color); }
  disc(x, y, z, ry, r, color) { this._add(PARTS.disc, this._m(x, y, z, ry, r, r, 1), color); }
  plate(x, y, z, ry, w, h, uv, color = 0xffffff) { this._add(PARTS.plane, this._m(x, y, z, ry, w, h, 1), color, uv); }
  /** sign face (plane facing ry) with an optional grey back plate or a second textured face */
  signPlate(x, y, z, ry, w, h, uv, thick = 0, noBack = false, doubleFace = false) {
    const fx = Math.sin(ry), fz = Math.cos(ry), o = thick / 2 + 0.004;
    this.plate(x + fx * o, y, z + fz * o, ry, w, h, uv);
    if (doubleFace) this.plate(x - fx * o, y, z - fz * o, ry + Math.PI, w, h, uv);
    else if (!noBack) this.plate(x - fx * o, y, z - fz * o, ry + Math.PI, w, h, uv, 0x8f9397);
  }
  /** add a Blender part: x,y,z position, ry yaw, s = [sx,sy,sz]; uv rect for 'face' subparts, col for 'lens' */
  part(subs, x, y, z, ry, s = [1, 1, 1], { uv = null, col = 0xffffff } = {}) {
    const m = this._m(x, y, z, ry, s[0], s[1], s[2]);
    for (const sp of subs) this._add(sp, m, sp.role === 'lens' ? col : sp.role === 'face' ? 0xffffff : sp.col, sp.role === 'face' ? uv : null);
  }
  /** Blender part stretched along y between p0 and p1 (unit-length parts: arm, rod, post) */
  partSeg(subs, p0, p1) {
    _d.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); const L = _d.length(); if (L < 1e-4) return;
    _q.setFromUnitVectors(_up, _d.multiplyScalar(1 / L));
    const m = _m.compose(_v.set(p0[0], p0[1], p0[2]), _q, _s.set(1, L, 1)).clone();
    for (const sp of subs) this._add(sp, m, sp.col, null);
  }
  finish() { this.P = new Float32Array(this.P); this.N = new Float32Array(this.N); this.U = new Float32Array(this.U); this.C = new Float32Array(this.C); }
  static merge(bufs) {
    const n = bufs.reduce((s, b) => s + b.count, 0);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3);
    let o = 0;
    for (const b of bufs) { if (!b.count) continue; P.set(b.P, o * 3); N.set(b.N, o * 3); U.set(b.U, o * 2); C.set(b.C, o * 3); o += b.count; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geoBounds(g, false, true); // = g.computeBoundingSphere()
    return g;
  }
}

/** convert a shared-loader prop ({near:[{geo,mat}]}, streetscape/propGLB.js loadProp) into Buf sub-parts:
 *  [{p,n,u,role:'solid'|'face'|'lens',col}] — material 'signface' = atlas-mapped face, 'lens' = recoloured lens. */
export function propParts(P) {
  return P.near.map(({ geo, mat: m }) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const u = g.attributes.uv ? Float32Array.from(g.attributes.uv.array) : new Float32Array(n * 2);
    // gltfpack quantises UVs and compensates with KHR_texture_transform (three puts it in map.repeat/offset)
    const rp = m.map ? m.map.repeat : { x: 1, y: 1 }, of = m.map ? m.map.offset : { x: 0, y: 0 };
    for (let i = 0; i < u.length; i += 2) { u[i] = u[i] * rp.x + of.x; u[i + 1] = 1 - (u[i + 1] * rp.y + of.y); } // glTF v-down -> atlas v-up
    const nm = (m.name || '').toLowerCase();
    return { p: g.attributes.position.array, n: g.attributes.normal.array, u, role: nm.startsWith('signface') ? 'face' : nm.startsWith('lens') ? 'lens' : 'solid', col: m.color.clone() };
  });
}

export function mat(tex) {
  const mainMat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, roughness: 0.55, metalness: 0.25 });
  const lensMat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  return { mainMat, lensMat };
}
