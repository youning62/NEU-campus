// Low-level mesh builder for merged building geometry (typed arrays, one material, custom attributes).
import * as THREE from 'three';
import { signedArea } from '../../core/util.js';

export class Builder {
  constructor() {
    this.pos = []; this.nrm = []; this.uv = []; this.tile = []; this.tint = []; this.seed = []; this.idx = [];
    this.n = 0;
    this.t = 0; this.c = [1, 1, 1]; this.s = 0; // current tile / tint / seed
  }
  set(tile, tint, seed) { this.t = tile; if (tint) this.c = tint; if (seed !== undefined) this.s = seed; return this; }
  v(x, y, z, nx, ny, nz, u, w) {
    this.pos.push(x, y, z); this.nrm.push(nx, ny, nz); this.uv.push(u, w);
    this.tile.push(this.t); this.tint.push(this.c[0], this.c[1], this.c[2]); this.seed.push(this.s);
    return this.n++;
  }
  /** quad p[4] = [x,y,z], uvs[4] = [u,v], normal n (single) or ns (per-vertex array). Winding auto-fixed to face n. */
  quad(p, uvs, n, ns = null) {
    const [a, b, c] = p;
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
    const cx = ey * fz - ez * fy, cy = ez * fx - ex * fz, cz = ex * fy - ey * fx;
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const i0 = this.n;
    for (let k = 0; k < 4; k++) {
      const nn = ns ? ns[k] : n;
      this.v(p[k][0], p[k][1], p[k][2], nn[0], nn[1], nn[2], uvs[k][0], uvs[k][1]);
    }
    if (flip) this.idx.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
    else this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  tri(p, uvs, n) {
    const [a, b, c] = p;
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
    const cx = ey * fz - ez * fy, cy = ez * fx - ex * fz, cz = ex * fy - ey * fx;
    const flip = cx * n[0] + cy * n[1] + cz * n[2] < 0;
    const i0 = this.n;
    for (let k = 0; k < 3; k++) this.v(p[k][0], p[k][1], p[k][2], n[0], n[1], n[2], uvs[k][0], uvs[k][1]);
    if (flip) this.idx.push(i0, i0 + 2, i0 + 1); else this.idx.push(i0, i0 + 1, i0 + 2);
  }
  /** horizontal polygon (with holes) at height y; uv = world xz / scale. Faces up unless down. Returns false if triangulation failed. */
  flat(ring, y, holes, scale, down = false) {
    let outer = ring.map(([x, z]) => new THREE.Vector2(x, z));
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    const hs = (holes || []).map((h) => {
      const v = h.map(([x, z]) => new THREE.Vector2(x, z));
      if (!THREE.ShapeUtils.isClockWise(v)) v.reverse();
      return v;
    });
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(outer, hs); } catch (e) { return false; }
    if (!tris.length) return false;
    const all = outer.concat(...hs);
    const i0 = this.n;
    const ny = down ? -1 : 1;
    for (const p of all) this.v(p.x, y, p.y, 0, ny, 0, p.x / scale, -p.y / scale);
    for (const t of tris) {
      // shape is CCW in (x, z-as-y); looking from +y down with z south that is clockwise -> reverse for up-facing
      if (down) this.idx.push(i0 + t[0], i0 + t[1], i0 + t[2]);
      else this.idx.push(i0 + t[0], i0 + t[2], i0 + t[1]);
    }
    return true;
  }
  /** axis-free box: centre x,z, base y0, size w (along dir angle a), d (perpendicular), h. uv in meters/scale */
  box(x, y0, z, w, d, h, a, sideTile, topTile, scale = 2.5) {
    const c = Math.cos(a), s = Math.sin(a);
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
    this.prismRing(pts, y0, y0 + h, sideTile, topTile, scale);
  }
  /** vertical walls + top cap of a small closed ring (no bands, simple uv) */
  prismRing(pts, y0, y1, sideTile, topTile, scale = 2.5) {
    const ring = orient(pts);
    const t0 = this.t;
    this.t = sideTile;
    let u = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
      const n = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L];
      this.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]],
        [[u / scale, y0 / scale], [(u + L) / scale, y0 / scale], [(u + L) / scale, y1 / scale], [u / scale, y1 / scale]], n);
      u += L;
    }
    if (topTile !== null && topTile !== undefined) { this.t = topTile; this.flat(ring, y1, null, scale); }
    this.t = t0;
  }
  toMesh(material) {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aTile', new THREE.Float32BufferAttribute(this.tile, 1));
    g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.tint, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.seed, 1));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, material);
    m.castShadow = true; m.receiveShadow = true;
    m.matrixAutoUpdate = false; m.updateMatrix();
    return m;
  }
}

/** orient ring so signedArea > 0 -> outward normal of edge a->b is (dz, -dx) */
export function orient(ring, hole = false) {
  const a = signedArea(ring);
  return (a > 0) !== hole ? ring.slice() : ring.slice().reverse();
}

/** drop duplicate and nearly collinear points */
export function cleanRing(p, tol = 0.06) {
  let pts = [];
  for (const q of p) {
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.05) pts.push(q);
  }
  if (pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) <= 0.05) pts.pop();
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length && pts.length > 3; i++) {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez);
      if (L < 1e-6) { pts.splice(i, 1); changed = true; i--; continue; }
      const d = Math.abs((b[0] - a[0]) * ez - (b[1] - a[1]) * ex) / L;
      if (d < tol) { pts.splice(i, 1); changed = true; i--; }
    }
  }
  return pts;
}

/** Offset ring inward by per-edge distance d[i] (edge i = ring[i] -> ring[i+1]); ring must be oriented (area > 0). */
export function insetRing(ring, d) {
  const n = ring.length, out = [];
  const dd = typeof d === 'number' ? new Array(n).fill(d) : d;
  const maxD = Math.max(...dd);
  for (let i = 0; i < n; i++) {
    const ip = (i - 1 + n) % n;
    const p0 = ring[ip], p1 = ring[i], p2 = ring[(i + 1) % n];
    // inward normal = -(dz, -dx) = (-dz, dx)
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
    const n1 = [-(p1[1] - p0[1]) / l1, (p1[0] - p0[0]) / l1], n2 = [-(p2[1] - p1[1]) / l2, (p2[0] - p1[0]) / l2];
    const d1 = dd[ip], d2 = dd[i];
    // line1: p0 + n1*d1 + t*(p1-p0); line2: p1 + n2*d2 + s*(p2-p1); intersect
    const a1 = [p0[0] + n1[0] * d1, p0[1] + n1[1] * d1], v1 = [p1[0] - p0[0], p1[1] - p0[1]];
    const a2 = [p1[0] + n2[0] * d2, p1[1] + n2[1] * d2], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const den = v1[0] * v2[1] - v1[1] * v2[0];
    let q;
    if (Math.abs(den) < 1e-6 * l1 * l2 * 10) q = [p1[0] + (n1[0] * d1 + n2[0] * d2) / 2, p1[1] + (n1[1] * d1 + n2[1] * d2) / 2];
    else {
      const t = ((a2[0] - a1[0]) * v2[1] - (a2[1] - a1[1]) * v2[0]) / den;
      q = [a1[0] + v1[0] * t, a1[1] + v1[1] * t];
    }
    const mx = q[0] - p1[0], mz = q[1] - p1[1], ml = Math.hypot(mx, mz), lim = Math.max(maxD * 2.5, 1e-3);
    if (ml > lim) q = [p1[0] + (mx / ml) * lim, p1[1] + (mz / ml) * lim];
    out.push(q);
  }
  return out;
}

/** check inset ring is sane: same orientation, no reversed edges, area not collapsed */
export function insetOk(ring, ins, minRatio = 0.25) {
  const a0 = signedArea(ring), a1 = signedArea(ins);
  if (a1 <= 0 || a1 < a0 * minRatio || a1 > a0) return false;
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    const ex = ring[j][0] - ring[i][0], ez = ring[j][1] - ring[i][1];
    const fx = ins[j][0] - ins[i][0], fz = ins[j][1] - ins[i][1];
    if (ex * fx + ez * fz < 0) return false;
  }
  return true;
}
