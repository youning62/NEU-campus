// north region kit — geometry accumulator: ONE merged mesh per material per building (draw calls = #materials used).
//
//   const B = new Batch();
//   B.box(M.stone, PAL.lime, F, u0, u1, y0, y1, w0, w1)    // box in a wall Frame (u along wall, y up, w outward)
//   B.quad(M.brick, PAL.brickRed, F, [[u,y,w] x4])          // CCW as seen from the side the face looks at
//   B.geom(M.metal, PAL.black, threeGeometry, matrix?)       // any geometry (world coords, or local + matrix)
//   B.tri(mat, color, [x,y,z] x3)                            // world-space triangle (normal from winding)
//   B.flush(ctx.scene, { name })  -> { meshes, calls, tris }
// Metric UVs (u along wall/horizontal tangent, v = y; horizontal faces uv = x,-z) are generated for materials with
// userData.metricUV (all kit materials except glass/glow); geometry you pass for M.glass keeps its own UVs.
import * as THREE from 'three';
import { mergeGeometries } from '../../../../core/util.js';

const _c = new THREE.Color();
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

export class Batch {
  constructor() { this.groups = new Map(); }
  _g(mat) {
    let g = this.groups.get(mat);
    if (!g) { g = { pos: [], nor: [], uv: [], col: [] }; this.groups.set(mat, g); }
    return g;
  }
  /** world-space triangle; uv optional [[u,v]x3] */
  tri(mat, color, p0, p1, p2, uv) {
    const g = this._g(mat);
    _c.set(color);
    _a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    _b.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
    _n.crossVectors(_a, _b);
    const L = _n.length();
    if (L < 1e-9) return;
    _n.divideScalar(L);
    const ps = [p0, p1, p2];
    for (let k = 0; k < 3; k++) {
      g.pos.push(ps[k][0], ps[k][1], ps[k][2]);
      g.nor.push(_n.x, _n.y, _n.z);
      g.col.push(_c.r, _c.g, _c.b);
      if (uv) g.uv.push(uv[k][0], uv[k][1]); else g.uv.push(0, 0);
    }
  }
  /** world quad p0..p3 CCW seen from front */
  wquad(mat, color, p0, p1, p2, p3, uv) {
    this.tri(mat, color, p0, p1, p2, uv && [uv[0], uv[1], uv[2]]);
    this.tri(mat, color, p0, p2, p3, uv && [uv[0], uv[2], uv[3]]);
  }
  /** quad in a Frame: corners [u,y,w] CCW as seen from the face's front side */
  quad(mat, color, F, c, uv) {
    const p = c.map(([u, y, w]) => F.p(u, y, w));
    this.wquad(mat, color, p[0], p[1], p[2], p[3], uv);
  }
  /** axis-aligned box in Frame coords. faces: optional set of 'f','b','l','r','t','d' (default all but bottom). */
  box(mat, color, F, u0, u1, y0, y1, w0, w1, faces) {
    const has = (k) => !faces || faces.includes(k);
    if (has('f')) this.quad(mat, color, F, [[u0, y0, w1], [u1, y0, w1], [u1, y1, w1], [u0, y1, w1]]);
    if (has('b')) this.quad(mat, color, F, [[u1, y0, w0], [u0, y0, w0], [u0, y1, w0], [u1, y1, w0]]);
    if (has('l')) this.quad(mat, color, F, [[u0, y0, w0], [u0, y0, w1], [u0, y1, w1], [u0, y1, w0]]);
    if (has('r')) this.quad(mat, color, F, [[u1, y0, w1], [u1, y0, w0], [u1, y1, w0], [u1, y1, w1]]);
    if (has('t')) this.quad(mat, color, F, [[u0, y1, w1], [u1, y1, w1], [u1, y1, w0], [u0, y1, w0]]);
    if (has('d')) this.quad(mat, color, F, [[u0, y0, w0], [u1, y0, w0], [u1, y0, w1], [u0, y0, w1]]);
  }
  /** any THREE geometry; optional Matrix4 applied first */
  geom(mat, color, geo, matrix) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    const G = this._g(mat);
    _c.set(color);
    for (let i = 0; i < P.count; i++) {
      G.pos.push(P.getX(i), P.getY(i), P.getZ(i));
      G.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      G.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      G.col.push(_c.r, _c.g, _c.b);
    }
  }
  /** triangle count so far */
  get tris() { let n = 0; for (const g of this.groups.values()) n += g.pos.length / 9; return n; }
  flush(parent, { name = 'north', castShadow = true } = {}) {
    const meshes = [];
    let tris = 0;
    for (const [mat, g] of this.groups) {
      if (!g.pos.length) continue;
      if (mat.userData && mat.userData.metricUV) metricUV(g);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
      if (mat.vertexColors) geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `${name}:${mat.userData.kitKey || mat.name || 'mat'}`;
      mesh.castShadow = castShadow && !mat.userData.noShadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      parent.add(mesh);
      meshes.push(mesh);
      tris += g.pos.length / 9;
    }
    this.groups.clear();
    return { meshes, calls: meshes.length, tris };
  }
}

function metricUV(g) {
  const P = g.pos, N = g.nor, U = g.uv;
  for (let t = 0; t < P.length / 9; t++) {
    const nx = N[t * 9], ny = N[t * 9 + 1], nz = N[t * 9 + 2];
    const wall = Math.abs(ny) < 0.6;
    const hl = Math.hypot(nx, nz) || 1, tx = -nz / hl, tz = nx / hl;
    for (let k = 0; k < 3; k++) {
      const i = t * 3 + k, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      if (wall) { U[i * 2] = x * tx + z * tz; U[i * 2 + 1] = y; } else { U[i * 2] = x; U[i * 2 + 1] = -z; }
    }
  }
}

// ------------------------------------------------------------------------------------------------- Frame
/** A local frame on a wall: origin at a (y = 0), u along a->b, w = outward normal. Ring orientation: use
 *  edgesOf(poly) (outward normals guaranteed) or new Frame(a, b) when a->b runs with the building on the LEFT
 *  ... i.e. for an edge whose outward side is to the RIGHT when walking a->b... see edgesOf. */
export class Frame {
  constructor(a, b) {
    this.a = a; this.b = b;
    const dx = b[0] - a[0], dz = b[1] - a[1];
    this.len = Math.hypot(dx, dz);
    this.tx = dx / this.len; this.tz = dz / this.len;
    this.nx = -this.tz; this.nz = this.tx;            // outward normal (matches core/util wallGeometry)
    this.angle = Math.atan2(this.nx, this.nz);        // rotation.y that makes local +z face outward
  }
  p(u, y, w = 0) { return [this.a[0] + this.tx * u + this.nx * w, y, this.a[1] + this.tz * u + this.nz * w]; }
  xz(u, w = 0) { return [this.a[0] + this.tx * u + this.nx * w, this.a[1] + this.tz * u + this.nz * w]; }
  /** Matrix4 mapping local (x = u, y, z = w) into world */
  matrix(u = 0, y = 0, w = 0) {
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(this.tx, 0, this.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(this.nx, 0, this.nz));
    const [x, , z] = this.p(u, 0, w);
    m.setPosition(x, y, z);
    return m;
  }
  /** compass direction the facade faces: 'N','NE',... (x east, z south) */
  get facing() {
    const deg = (Math.atan2(this.nx, -this.nz) * 180 / Math.PI + 360) % 360;
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];
  }
}

/** Polygon [[x,z]...] (open ring) -> Frames for every edge with OUTWARD normals (ring re-oriented as needed).
 *  Each frame gets .i (index in the re-oriented ring) and .src (index of the start vertex in the ORIGINAL ring). */
export function edgesOf(poly) {
  let area = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) area += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  const rev = area > 0;                                // same rule as core/util signedArea>0 -> reverse
  const pts = rev ? poly.slice().reverse() : poly.slice();
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-3) continue;
    const F = new Frame(a, b);
    F.i = i; F.src = rev ? (poly.length - 1 - i) : i;
    out.push(F);
  }
  return out;
}

/** Print a facade table for a footprint (use while authoring): index, length, facing, centre. */
export function describeEdges(poly) {
  return edgesOf(poly).map((F) => `${F.i}: len ${F.len.toFixed(2)} facing ${F.facing} mid (${F.xz(F.len / 2).map((v) => v.toFixed(1)).join(',')})`).join('\n');
}

export { mergeGeometries };
