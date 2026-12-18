// Lightview: small geometry accumulator (one buffer per material key) with facade-frame helpers:
// recessed punched windows (real reveals), glazed bays, slab bands, fillets. Everything is handed to the region
// kit (K.add) so the building stays at one draw call per material.
import * as THREE from 'three';
import { signedArea } from '../../../../core/util.js';

export class Geo {
  constructor() { this.b = new Map(); }
  buf(key) { let x = this.b.get(key); if (!x) this.b.set(key, (x = { p: [], n: [], uv: [] })); return x; }
  tri(key, a, b, c, n, ua, ub, uc) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    const B = this.buf(key);
    B.p.push(...a, ...b, ...c); B.n.push(...n, ...n, ...n); B.uv.push(...ua, ...ub, ...uc);
  }
  quad(key, P, n, UV) { this.tri(key, P[0], P[1], P[2], n, UV[0], UV[1], UV[2]); this.tri(key, P[0], P[2], P[3], n, UV[0], UV[2], UV[3]); }

  /** facade frame for wall a->b (a = left end seen from outside); L(u, y, w) world point, w = outward offset */
  frame(a, b, uOff = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const t = [dx / len, dz / len], n = [-t[1], t[0]];
    return { a, b, len, t, n, uOff, N: [n[0], 0, n[1]], L: (u, y, w = 0) => [a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w] };
  }
  /** axis-aligned quad in a frame. face n|s (plane at w1|w0), l|r (at u0|u1, facing -t|+t), u|d (at y1|y0) */
  fq(key, F, face, u0, u1, y0, y1, w0, w1, uv = null) {
    const { L, t, n } = F, uo = F.uOff;
    let P, N, UV;
    if (face === 'n' || face === 's') {
      const w = face === 'n' ? w1 : w0;
      P = [L(u0, y0, w), L(u1, y0, w), L(u1, y1, w), L(u0, y1, w)];
      N = face === 'n' ? [n[0], 0, n[1]] : [-n[0], 0, -n[1]];
      UV = [[uo + u0, y0], [uo + u1, y0], [uo + u1, y1], [uo + u0, y1]];
    } else if (face === 'l' || face === 'r') {
      const u = face === 'l' ? u0 : u1;
      P = [L(u, y0, w0), L(u, y0, w1), L(u, y1, w1), L(u, y1, w0)];
      N = face === 'l' ? [-t[0], 0, -t[1]] : [t[0], 0, t[1]];
      UV = [[uo + u + w0, y0], [uo + u + w1, y0], [uo + u + w1, y1], [uo + u + w0, y1]];
    } else {
      const y = face === 'u' ? y1 : y0;
      P = [L(u0, y, w0), L(u1, y, w0), L(u1, y, w1), L(u0, y, w1)];
      N = face === 'u' ? [0, 1, 0] : [0, -1, 0];
      UV = [[uo + u0, y + w0], [uo + u1, y + w0], [uo + u1, y + w1], [uo + u0, y + w1]];
    }
    if (uv) UV = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    this.quad(key, P, N, UV);
  }
  fbox(key, F, u0, u1, y0, y1, w0, w1, faces = 'nlrud') { for (const f of faces) this.fq(key, F, f, u0, u1, y0, y1, w0, w1); }

  /**
   * Wall run u0..u1 x y0..y1 with recessed windows. wins: [{u0,u1,y0,y1,uv:[cell uv], key?, recess?}]
   * Wall faces get metre UVs; window reveals use the wall material; glass gets the cell UV.
   */
  wall(key, F, u0, u1, y0, y1, wins = [], { recess = 0.2, glassKey = 'lvGlass' } = {}) {
    if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return;
    const H = wins.filter((h) => h.u1 > u0 && h.u0 < u1 && h.y1 > y0 && h.y0 < y1);
    const ys = [...new Set([y0, y1, ...H.flatMap((h) => [Math.max(y0, h.y0), Math.min(y1, h.y1)])])].sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      if (yb - ya < 1e-4) continue;
      const cut = H.filter((h) => h.y0 <= ya + 1e-6 && h.y1 >= yb - 1e-6).map((h) => [h.u0, h.u1]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [ha, hb] of cut) { if (ha > u) this.fq(key, F, 'n', u, ha, ya, yb, 0, 0); u = Math.max(u, hb); }
      if (u < u1) this.fq(key, F, 'n', u, u1, ya, yb, 0, 0);
    }
    for (const h of H) {
      const r = h.recess ?? recess;
      if (r > 0.001) {
        this.fq(key, F, 'r', h.u0, h.u0, h.y0, h.y1, -r, 0);
        this.fq(key, F, 'l', h.u1, h.u1, h.y0, h.y1, -r, 0);
        this.fq(key, F, 'u', h.u0, h.u1, h.y0, h.y0, -r, 0);
        this.fq(key, F, 'd', h.u0, h.u1, h.y1, h.y1, -r, 0);
      }
      this.fq(h.key || glassKey, F, 'n', h.u0, h.u1, h.y0, h.y1, -r, -r, h.uv);
    }
  }

  /** horizontal flat polygon (convex or concave) at y; up/down */
  flat(key, poly, y, down = false) {
    const pts = poly.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(pts, []);
    const N = down ? [0, -1, 0] : [0, 1, 0];
    for (const [i, j, k] of tris) this.tri(key, [pts[i].x, y, pts[i].y], [pts[j].x, y, pts[j].y], [pts[k].x, y, pts[k].y], N, [pts[i].x, -pts[i].y], [pts[j].x, -pts[j].y], [pts[k].x, -pts[k].y]);
  }
  /** vertical walls of a closed polygon (outward), metre uv */
  walls(key, poly, y0, y1, { inward = false } = {}) {
    for (const e of edges(poly)) {
      const F = inward ? this.frame(e.b, e.a) : this.frame(e.a, e.b);
      this.fq(key, F, 'n', 0, F.len, y0, y1, 0, 0);
    }
  }
  /** prism with roof (and optional bottom) */
  prism(key, poly, y0, y1, { roofKey = key, bottom = false } = {}) {
    this.walls(key, poly, y0, y1);
    if (roofKey) this.flat(roofKey, poly, y1);
    if (bottom) this.flat(roofKey || key, poly, y0, true);
  }
  /** horizontal ring band around a polygon (outset `out`), y0..y1: outer wall + top + bottom */
  band(key, poly, y0, y1, out = 0.3) {
    const P = ccw(poly), O = offset(P, out);
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length;
      const a = O[i], b = O[j];
      const F = this.frame(a, b);
      if (F.len < 1e-3) continue;
      this.fq(key, F, 'n', 0, F.len, y0, y1, 0, 0);
      for (const [y, N] of [[y1, [0, 1, 0]], [y0, [0, -1, 0]]]) {
        const q = [[P[i][0], y, P[i][1]], [P[j][0], y, P[j][1]], [b[0], y, b[1]], [a[0], y, a[1]]];
        this.quad(key, q, N, q.map((v) => [v[0], v[2]]));
      }
    }
  }

  emit(K) {
    for (const [key, B] of this.b) {
      if (!B.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
      K.add(key, g);
    }
    this.b.clear();
  }
}

/** polygon with signedArea < 0 (outward normal of edge a->b = (-t.z, t.x)) */
export const ccw = (p) => (signedArea(p) > 0 ? p.slice().reverse() : p.slice());

/** edges with outward normal + compass azimuth of the normal (0 = north, 90 = east) */
export function edges(poly, minLen = 0.05) {
  const P = ccw(poly), out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < minLen) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx;
    out.push({ i, a, b, L, tx, tz, nx, nz, az: ((Math.atan2(nx, -nz) * 180) / Math.PI + 360) % 360, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  }
  return out;
}

/** miter offset of a ccw polygon (d > 0 = outward) */
export function offset(P, d) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n];
    let e1x = b[0] - a[0], e1z = b[1] - a[1]; const l1 = Math.hypot(e1x, e1z) || 1; e1x /= l1; e1z /= l1;
    let e2x = c[0] - b[0], e2z = c[1] - b[1]; const l2 = Math.hypot(e2x, e2z) || 1; e2x /= l2; e2z /= l2;
    const n1x = -e1z, n1z = e1x, n2x = -e2z, n2z = e2x;
    const mx = n1x + n2x, mz = n1z + n2z, dot = 1 + n1x * n2x + n1z * n2z;
    const k = d / Math.max(dot, 0.25);
    out.push([b[0] + mx * k, b[1] + mz * k]);
  }
  return out;
}

/** replace vertex i of a polygon by a circular fillet of radius r (segs segments) */
export function fillet(poly, i, r, segs = 6) {
  const n = poly.length, X = poly[i], P = poly[(i - 1 + n) % n], Q = poly[(i + 1) % n];
  const u1 = norm([P[0] - X[0], P[1] - X[1]]), u2 = norm([Q[0] - X[0], Q[1] - X[1]]);
  const ang = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]))), th = ang / 2;
  const d = r / Math.tan(th);
  const T1 = [X[0] + u1[0] * d, X[1] + u1[1] * d], T2 = [X[0] + u2[0] * d, X[1] + u2[1] * d];
  const bis = norm([u1[0] + u2[0], u1[1] + u2[1]]), cd = r / Math.sin(th);
  const Cc = [X[0] + bis[0] * cd, X[1] + bis[1] * cd];
  let a0 = Math.atan2(T1[1] - Cc[1], T1[0] - Cc[0]), a1 = Math.atan2(T2[1] - Cc[1], T2[0] - Cc[0]);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  const arc = [];
  for (let k = 0; k <= segs; k++) { const a = a0 + (da * k) / segs; arc.push([Cc[0] + Math.cos(a) * r, Cc[1] + Math.sin(a) * r]); }
  return [...poly.slice(0, i), ...arc, ...poly.slice(i + 1)];
}
const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

/** distance from point to polygon boundary */
export function distToPoly(p, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz));
  }
  return best;
}

/** deterministic hash -> [0,1) */
export function hash(...k) {
  let h = 2166136261;
  for (const v of k) { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
