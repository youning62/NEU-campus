// Private helpers for louis-prang-row: a vertex-coloured facadeKit so that ~20 brick / stone / paint colours of a
// row of houses collapse into a handful of draw calls (brick, plain, metal, glass, lit glass, signs, glow).
import { Kit, kitMaterial } from '../../../lib/facadeKit.js';
import { canvasTexture } from '../../../../core/util.js';

class VBucket {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; }
}

/** Kit whose buckets are vertex-coloured: bucket(role, colour, kind) returns a proxy writing into one of five
 *  physical buckets (brick / plain / metal / glass / glassLit) with the colour as a per-vertex attribute. */
export class VKit extends Kit {
  constructor(ctx, opts) {
    super(ctx, opts);
    this.phys = { brick: new VBucket(), plain: new VBucket(), metal: new VBucket(), glass: new VBucket(), glassLit: new VBucket() };
    this.proxies = new Map();
  }
  bucket(role, color, kind = '') {
    const key = `${role}|${color}|${kind}`;
    let pr = this.proxies.get(key);
    if (pr) return pr;
    let ph;
    if (role === 'glass') ph = 'glass';
    else if (role === 'glassLit') ph = 'glassLit';
    else if (role === 'frame') ph = 'metal';
    else if (role === 'wall' && (kind === 'brick' || kind === 'flemish')) ph = 'brick';
    else ph = 'plain';
    const B = this.phys[ph], col = new this.THREE.Color(color);
    const r = col.r, g = col.g, b = col.b;
    pr = {
      tri(a, bb, c, n, ua, ub, uc) {
        const e1x = bb[0] - a[0], e1y = bb[1] - a[1], e1z = bb[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
        const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
        if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { [bb, c] = [c, bb]; [ub, uc] = [uc, ub]; }
        B.p.push(...a, ...bb, ...c); B.n.push(...n, ...n, ...n); B.uv.push(...ua, ...ub, ...uc); B.c.push(r, g, b, r, g, b, r, g, b);
      },
    };
    this.proxies.set(key, pr);
    return pr;
  }
  /** Emits one mesh per physical bucket. Glass colours are fixed (kit sky-tinted glass); night light wired here. */
  flushV({ glass = '#3e4a54', parent = null } = {}) {
    const THREE = this.THREE, par = parent || this.parent, meshes = [];
    const brickMap = kitMaterial(THREE, 'wall', '#ffffff', 'brick').map;
    const plainMap = kitMaterial(THREE, 'wall', '#ffffff', 'stucco').map;
    const mats = {
      brick: new THREE.MeshStandardMaterial({ map: brickMap, vertexColors: true, roughness: 0.9 }),
      plain: new THREE.MeshStandardMaterial({ map: plainMap, vertexColors: true, roughness: 0.85 }),
      metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }),
      glass: kitMaterial(THREE, 'glass', glass),
      glassLit: kitMaterial(THREE, 'glassLit', glass),
    };
    for (const k in this.phys) {
      const B = this.phys[k];
      if (!B.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
      if (k !== 'glass' && k !== 'glassLit') g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats[k]);
      m.name = 'fenway:louis-prang-row:' + k;
      m.castShadow = k === 'brick' || k === 'plain';
      m.receiveShadow = true;
      m.matrixAutoUpdate = false; m.updateMatrix();
      par.add(m); meshes.push(m);
    }
    const warm = new THREE.Color('#ffd49a');
    const gm = [mats.glass, mats.glassLit];
    if (this.ctx.time) this.ctx.time.onChange((t) => {
      for (const m of gm) {
        if (m.userData.nightEmissive) { m.emissive.copy(m.userData.dayEmissive).lerp(warm, t.night); m.emissiveIntensity = m.userData.dayIntensity * (1 - t.night) + m.userData.nightEmissive * t.night; }
        else m.emissiveIntensity = m.userData.dayIntensity * (1 - t.night * 0.85);
      }
    });
    return meshes;
  }
}

/** Offset a polyline (pts [[x,z]...], traversed so that the outward side is the facadeKit normal n = (-t.z, t.x))
 *  by distance d with mitred joins. */
export function offsetLine(pts, d) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
    let n;
    if (i === 0) n = nrm(pts[0], pts[1]);
    else if (i === pts.length - 1) n = nrm(pts[i - 1], pts[i]);
    else {
      const n1 = nrm(pts[i - 1], p), n2 = nrm(p, pts[i + 1]);
      const s = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(...s) || 1, m = [s[0] / l, s[1] / l];
      const cos = m[0] * n1[0] + m[1] * n1[1];
      n = [m[0] / Math.max(cos, 0.35), m[1] / Math.max(cos, 0.35)];
    }
    out.push([p[0] + n[0] * d, p[1] + n[1] * d]);
  }
  return out;
}

/** Horizontal moulding following a polyline: box profile between offsets d0..d1 and heights y0..y1. */
export function ribbon(bk, pts, y0, y1, d0, d1, { ends = true } = {}) {
  pts = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3);
  if (pts.length < 2) return;
  const A = offsetLine(pts, d0), Bo = offsetLine(pts, d1);
  const V = (p, y) => [p[0], y, p[1]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a0 = A[i], a1 = A[i + 1], b0 = Bo[i], b1 = Bo[i + 1];
    const dx = b1[0] - b0[0], dz = b1[1] - b0[1], l = Math.hypot(dx, dz) || 1, n = [-dz / l, 0, dx / l];
    // outer face
    bk.tri(V(b0, y0), V(b1, y0), V(b1, y1), n, [0, y0], [l, y0], [l, y1]);
    bk.tri(V(b0, y0), V(b1, y1), V(b0, y1), n, [0, y0], [l, y1], [0, y1]);
    // top / bottom
    bk.tri(V(a0, y1), V(b0, y1), V(b1, y1), [0, 1, 0], [0, 0], [0, 1], [l, 1]);
    bk.tri(V(a0, y1), V(b1, y1), V(a1, y1), [0, 1, 0], [0, 0], [l, 1], [l, 0]);
    bk.tri(V(a0, y0), V(b1, y0), V(b0, y0), [0, -1, 0], [0, 0], [l, 1], [0, 1]);
    bk.tri(V(a0, y0), V(a1, y0), V(b1, y0), [0, -1, 0], [0, 0], [l, 0], [l, 1]);
  }
  if (ends) {
    const cap = (a, b, ref) => {
      const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
      let n = [-tz / l, 0, tx / l];
      if (n[0] * (ref[0] - a[0]) + n[2] * (ref[1] - a[1]) > 0) n = [-n[0], 0, -n[2]];
      bk.tri(V(a, y0), V(b, y0), V(b, y1), n, [0, y0], [l, y0], [l, y1]);
      bk.tri(V(a, y0), V(b, y1), V(a, y1), n, [0, y0], [l, y1], [0, y1]);
    };
    const k = pts.length - 1;
    cap(A[0], Bo[0], pts[1]);
    cap(A[k], Bo[k], pts[k - 1]);
  }
}

/** Upward (or downward) facing polygon at height y. */
export function flatPoly(THREE, bk, ring, y, up = true) {
  const V = ring.map(([x, z]) => new THREE.Vector2(x, z));
  const tris = THREE.ShapeUtils.triangulateShape(V, []);
  for (const [i, j, k] of tris) {
    const a = ring[i], c = ring[j], d = ring[k];
    bk.tri([a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, up ? 1 : -1, 0], [a[0], a[1]], [c[0], c[1]], [d[0], d[1]]);
  }
}

/** Sign atlas: rows of {title, sub} drawn white on dark awning fabric with a red top stripe. Returns {material, uv(i)}. */
export function signAtlas(THREE, items) {
  const W = 512, CH = 128, H = CH * items.length;
  const tex = canvasTexture(W, H, (g) => {
    items.forEach((it, i) => {
      const y = i * CH;
      g.fillStyle = it.bg || '#1d2431'; g.fillRect(0, y, W, CH);
      if (it.stripe !== false) { g.fillStyle = '#b3242c'; g.fillRect(0, y, W, 12); }
      g.fillStyle = '#f2f2ee'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold ${it.sub ? 44 : 50}px Georgia, 'Times New Roman', serif`;
      g.fillText(it.title, W / 2, y + (it.sub ? 52 : 68));
      if (it.sub) { g.font = '600 22px Georgia, serif'; g.fillText(it.sub, W / 2, y + 98); }
    });
  }, { mipmaps: true });
  const material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 });
  return { material, uv: (i) => { const v0 = 1 - (i + 1) / items.length, v1 = 1 - i / items.length; return [v0, v1]; } };
}
