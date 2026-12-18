// Vertex-coloured geometry accumulator for columbus-cunard-rowhouses (private helper).
// Many facade colours (red / grey-brown / grey-painted / cream brick, maroon & green oriels, stone trims, slate)
// share TWO materials (textured masonry + smooth paint) via per-vertex colour -> few draw calls.
// Facade frames are facadeKit frames: F = kit.frame(a, b) -> { len, t, n, L(u, y, w) } (u along, y up, w outward).

export class VC {
  constructor(THREE) { this.THREE = THREE; this.p = []; this.n = []; this.c = []; this.uv = []; this._cc = new Map(); }

  col(hex) {
    if (Array.isArray(hex)) return hex;
    if (!this._cc.has(hex)) { const c = new this.THREE.Color(hex); this._cc.set(hex, [c.r, c.g, c.b]); }
    return this._cc.get(hex);
  }

  tri(a, b, c, n, ua, ub, uc, col) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    if (!n) { const l = Math.hypot(cx, cy, cz) || 1; n = [cx / l, cy / l, cz / l]; }
    else if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    const k = this.col(col);
    this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.uv.push(...ua, ...ub, ...uc);
    this.c.push(...k, ...k, ...k);
  }

  // polygon (convex, world points) with given outward normal; planar uv from (s, y) supplied per point
  poly(pts, n, uvs, col) { for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], n, uvs[0], uvs[i], uvs[i + 1], col); }

  // quad in facade frame. face: 'n' outward (at w1), 's' inward (at w0), 'l' (at u0, facing -t), 'r' (at u1, +t), 'u' (top y1), 'd' (bottom y0)
  quad(F, face, u0, u1, y0, y1, w0, w1, col) {
    const { L, t, n } = F;
    let P, N, UV;
    if (face === 'n' || face === 's') {
      const w = face === 'n' ? w1 : w0;
      P = [L(u0, y0, w), L(u1, y0, w), L(u1, y1, w), L(u0, y1, w)];
      N = face === 'n' ? [n[0], 0, n[1]] : [-n[0], 0, -n[1]];
      UV = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
    } else if (face === 'l' || face === 'r') {
      const u = face === 'l' ? u0 : u1;
      P = [L(u, y0, w1), L(u, y0, w0), L(u, y1, w0), L(u, y1, w1)];
      N = face === 'l' ? [-t[0], 0, -t[1]] : [t[0], 0, t[1]];
      UV = [[w1, y0], [w0, y0], [w0, y1], [w1, y1]];
    } else {
      const y = face === 'u' ? y1 : y0;
      P = [L(u0, y, w1), L(u1, y, w1), L(u1, y, w0), L(u0, y, w0)];
      N = face === 'u' ? [0, 1, 0] : [0, -1, 0];
      UV = [[u0, w1], [u1, w1], [u1, w0], [u0, w0]];
    }
    this.tri(P[0], P[1], P[2], N, UV[0], UV[1], UV[2], col);
    this.tri(P[0], P[2], P[3], N, UV[0], UV[2], UV[3], col);
  }

  box(F, u0, u1, y0, y1, w0, w1, col, faces = 'nlrud') { for (const f of faces) this.quad(F, f, u0, u1, y0, y1, w0, w1, col); }

  // wall plane (w = w) between u0..u1, y0..y1 minus rectangular holes [[ua, ub, ya, yb], ...]
  wall(F, u0, u1, y0, y1, holes, col, w = 0) {
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      if (yb - ya < 1e-4) continue;
      const cut = holes.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).map((h) => [h[0], h[1]]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [ha, hb] of cut) { if (ha > u) this.quad(F, 'n', u, Math.min(ha, u1), ya, yb, w, w, col); u = Math.max(u, hb); }
      if (u < u1) this.quad(F, 'n', u, u1, ya, yb, w, w, col);
    }
  }

  mesh(material, { cast = true } = {}) {
    if (!this.p.length) return null;
    const THREE = this.THREE, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    return m;
  }
}

// shifted copy of a facade frame (w offset) — e.g. the front plane of a projecting bay
export function shiftFrame(kit, F, a, b, w) {
  return kit.frame([a[0] + F.n[0] * w, a[1] + F.n[1] * w], [b[0] + F.n[0] * w, b[1] + F.n[1] * w]);
}
