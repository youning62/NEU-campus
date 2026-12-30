// Low-level geometry helpers: tapered tubes (parallel-transport frames), leaf cards, grass blades, flower heads.
import * as THREE from 'three';

export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

/** Accumulates tubes / blobs into one indexed BufferGeometry with position, normal, uv, color. */
export class MeshBuilder {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = []; this.idx = []; }
  get vcount() { return this.pos.length / 3; }
  /** pts: [[x,y,z]...], radii: [...], sides: ring segments; colour rgb (linear) multiplies the material */
  tube(pts, radii, sides, color = [1, 1, 1]) {
    const n = pts.length; if (n < 2) return;
    const base = this.vcount;
    let T = v3.norm(v3.sub(pts[1], pts[0]));
    let N = Math.abs(T[1]) < 0.9 ? v3.norm(v3.cross(T, [0, 1, 0])) : v3.norm(v3.cross(T, [1, 0, 0]));
    let vAcc = 0;
    const circ = 2 * Math.PI * radii[0];
    const uRep = Math.max(1, Math.round(circ / 0.45));
    for (let i = 0; i < n; i++) {
      const Ti = i === 0 ? T : i === n - 1 ? v3.norm(v3.sub(pts[i], pts[i - 1])) : v3.norm(v3.sub(pts[i + 1], pts[i - 1]));
      // parallel transport N
      N = v3.norm(v3.sub(N, v3.mul(Ti, v3.dot(N, Ti))));
      const B = v3.cross(Ti, N);
      if (i > 0) vAcc += v3.len(v3.sub(pts[i], pts[i - 1]));
      const r = radii[i];
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const d = [N[0] * ca + B[0] * sa, N[1] * ca + B[1] * sa, N[2] * ca + B[2] * sa];
        this.pos.push(pts[i][0] + d[0] * r, pts[i][1] + d[1] * r, pts[i][2] + d[2] * r);
        this.nrm.push(d[0], d[1], d[2]);
        this.uv.push((s / sides) * uRep, vAcc / 0.9);
        this.col.push(color[0], color[1], color[2]);
      }
    }
    const R = sides + 1;
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
      const a = base + i * R + s, b = a + 1, c = a + R, d = c + 1;
      this.idx.push(a, c, b, b, c, d);
    }
  }
  /** low-poly deformed ellipsoid (used as a dark core inside shrubs / hedges so they don't look see-through) */
  blob(center, radii, color, fn = null, detail = 1) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const p = g.attributes.position, base = this.vcount;
    const m = new Map(); // weld
    const remap = [];
    for (let i = 0; i < p.count; i++) {
      const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
      if (!m.has(k)) {
        m.set(k, m.size);
        let d = [p.getX(i), p.getY(i), p.getZ(i)];
        const s = fn ? fn(d) : 1;
        this.pos.push(center[0] + d[0] * radii[0] * s, center[1] + d[1] * radii[1] * s, center[2] + d[2] * radii[2] * s);
        this.nrm.push(d[0], d[1], d[2]); this.uv.push(0, 0); this.col.push(color[0], color[1], color[2]);
      }
      remap.push(m.get(k));
    }
    for (let i = 0; i < remap.length; i++) this.idx.push(base + remap[i]);
    g.dispose();
  }
  box(min, max, color) {
    const g = new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
    g.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    const base = this.vcount, p = g.attributes.position, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nrm.push(nn.getX(i), nn.getY(i), nn.getZ(i)); this.uv.push(0, 0); this.col.push(...color); }
    for (const i of g.index.array) this.idx.push(base + i);
    g.dispose();
  }
  disc(r, y, color, rng, seg = 40) {
    const base = this.vcount;
    this.pos.push(0, y, 0); this.nrm.push(0, 1, 0); this.uv.push(0, 0); this.col.push(...color);
    const ph = rng.range(0, 6.28);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, rr = r * (1 + 0.05 * Math.sin(a * 3 + ph) + 0.03 * Math.sin(a * 7 + ph * 2));
      this.pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr); this.nrm.push(0, 1, 0); this.uv.push(0, 0);
      const k = 0.8 + 0.2 * Math.sin(a * 5 + ph); this.col.push(color[0] * k, color[1] * k, color[2] * k);
    }
    for (let i = 0; i < seg; i++) this.idx.push(base, base + 2 + i, base + 1 + i);
  }
  build() {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Per-instance transforms for cards / blades: 16 floats matrix, 3 floats colour (linear), 3 floats crown normal */
export class InstSet {
  constructor() { this.m = []; this.c = []; this.n = []; }
  get count() { return this.c.length / 3; }
  /** pos, y (up axis of the card), zHint (facing), sx/sy scale, color, crown normal */
  push(pos, y, zHint, sx, sy, color, crownN = null, sz = null) {
    let x = v3.cross(y, zHint);
    if (v3.len(x) < 1e-4) x = v3.cross(y, [1, 0, 0]);
    x = v3.norm(x); const z = v3.norm(v3.cross(x, y));
    const zs = sz == null ? sx : sz;
    this.m.push(x[0] * sx, x[1] * sx, x[2] * sx, 0, y[0] * sy, y[1] * sy, y[2] * sy, 0, z[0] * zs, z[1] * zs, z[2] * zs, 0, pos[0], pos[1], pos[2], 1);
    this.c.push(color[0], color[1], color[2]);
    const cn = crownN || y;
    this.n.push(cn[0], cn[1], cn[2]);
  }
  pack() { return { m: new Float32Array(this.m), c: new Float32Array(this.c), n: new Float32Array(this.n), count: this.count }; }
}

let shared = null;
export function sharedGeometries() {
  if (shared) return shared;
  // leaf card: 1 x 1 quad (2 triangles), pivot at bottom centre
  const card = new THREE.BufferGeometry();
  card.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
  card.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  card.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  card.setIndex([0, 1, 3, 0, 3, 2]);
  card.computeBoundingSphere();
  // grass blade: unit height, base width 1, tapering to a point, bending towards +z; vertex colour darker at base
  const SEG = 5, pos = [], nrm = [], col = [], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG, w = 0.5 * (1 - Math.pow(t, 1.6)) + 0.02 * (1 - t);
    const z = 0.32 * t * t, y = t * (1 - 0.08 * t);
    const k = 0.42 + 0.58 * Math.pow(t, 0.7);
    for (const s of [-1, 1]) { pos.push(s * w, y, z); nrm.push(0, 0.75, -0.66 * (0.3 + t)); col.push(k, k, k * (0.92 + 0.1 * t)); }
  }
  for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  blade.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  blade.setIndex(idx); blade.computeBoundingSphere();
  // flower head: unit quad centred at origin in the card's x/y plane (the instance matrix turns +z up)
  const flower = new THREE.PlaneGeometry(1, 1);
  shared = { card, blade, flower };
  return shared;
}
