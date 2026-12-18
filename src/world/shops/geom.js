// Tiny geometry accumulator: quads/boxes in a wall-local frame, merged per material bucket (with vertex colors).
import * as THREE from 'three';

export class Bucket {
  constructor() { this.pos = []; this.nrm = []; this.uv = []; this.col = []; this.glw = []; this.curGlow = 1; }
  get tris() { return this.pos.length / 9; }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(this.glw, 1));
    g.computeBoundingSphere();
    return g;
  }
}

const _c = new THREE.Color();
const colorCache = new Map();
export function col(hex) {
  if (Array.isArray(hex)) return hex;
  let v = colorCache.get(hex);
  if (!v) { _c.set(hex); v = [_c.r, _c.g, _c.b]; colorCache.set(hex, v); }
  return v;
}

/** Local frame on a wall: origin (ox,oz) on the wall line, U = along wall (to the right seen from street), N = outward. */
export class Frame {
  constructor(ox, oz, ux, uz, nx, nz, y0 = 0) { Object.assign(this, { ox, oz, ux, uz, nx, nz, y0 }); }
  /** local (u, y, w) -> world */
  p(u, y, w) { return [this.ox + this.ux * u + this.nx * w, this.y0 + y, this.oz + this.uz * u + this.nz * w]; }
  /** local direction -> world */
  d(du, dy, dw) { return [this.ux * du + this.nx * dw, dy, this.uz * du + this.nz * dw]; }

  /** quad from 4 local points (counter-clockwise seen from the front), uv rect [u0,v0,u1,v1] */
  quad(B, a, b, c, d, color, uv = null, flipU = false) {
    const P = [this.p(...a), this.p(...b), this.p(...c), this.p(...d)];
    // normal from cross product
    const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]];
    const e2 = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const [u0, v0, u1, v1] = uv || [0, 0, 1, 1];
    const T = flipU ? [[u1, v0], [u0, v0], [u0, v1], [u1, v1]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const cc = col(color);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      B.pos.push(...P[i]); B.nrm.push(nx, ny, nz); B.uv.push(...T[i]); B.col.push(...cc); B.glw.push(B.curGlow);
    }
  }
  /** axis-aligned (in local frame) box u0..u1, y0..y1, w0..w1. faces: skip back by default. opts.front = {B, uv, color} to route the front face elsewhere */
  box(B, u0, u1, y0, y1, w0, w1, color, { back = false, bottom = true, top = true, front = null } = {}) {
    // front (+w)
    if (front) this.quad(front.B, [u0, y0, w1], [u1, y0, w1], [u1, y1, w1], [u0, y1, w1], front.color || '#ffffff', front.uv);
    else this.quad(B, [u0, y0, w1], [u1, y0, w1], [u1, y1, w1], [u0, y1, w1], color);
    if (back) this.quad(B, [u1, y0, w0], [u0, y0, w0], [u0, y1, w0], [u1, y1, w0], color);
    this.quad(B, [u0, y0, w0], [u0, y0, w1], [u0, y1, w1], [u0, y1, w0], color); // left (-u)
    this.quad(B, [u1, y0, w1], [u1, y0, w0], [u1, y1, w0], [u1, y1, w1], color); // right (+u)
    if (top) this.quad(B, [u0, y1, w1], [u1, y1, w1], [u1, y1, w0], [u0, y1, w0], color);
    if (bottom) this.quad(B, [u0, y0, w0], [u1, y0, w0], [u1, y0, w1], [u0, y0, w1], color);
  }
  /** vertical cylinder-ish prism (n sides) centered at local (u, w) */
  post(B, u, w, r, y0, y1, color, n = 6) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const p0 = [u + Math.cos(a0) * r, w + Math.sin(a0) * r], p1 = [u + Math.cos(a1) * r, w + Math.sin(a1) * r];
      this.quad(B, [p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], color);
    }
  }
  /** horizontal disc (n-gon) at height y */
  disc(B, u, w, r, y, color, n = 8) {
    for (let i = 0; i < n; i += 2) {
      const pts = [0, 1, 2].map((k) => { const a = ((i + k) / n) * Math.PI * 2; return [u + Math.cos(a) * r, y, w + Math.sin(a) * r]; });
      this.quad(B, [u, y, w], pts[2], pts[1], pts[0], color);
    }
  }
}
