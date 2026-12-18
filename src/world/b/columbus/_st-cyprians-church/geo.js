// Private geometry helpers for st-cyprians-church (facade frames, extruded walls with arched openings, tracery).
import * as THREE from 'three';

/** wall frame a->b; a = LEFT end seen from outside, n = outward normal (-t.z, t.x). P(s, y, w): w > 0 = outward */
export function frame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = [dx / L, dz / L], n = [-t[1], t[0]];
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(t[0], 0, t[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], 0, n[1]));
  m.setPosition(a[0], 0, a[1]);
  return { a, b, L, t, n, m, P: (s, y, w = 0) => [a[0] + t[0] * s + n[0] * w, y, a[1] + t[1] * s + n[1] * w] };
}
/** frame through A,B whose outward normal points along hint [x,z] */
export function faceFrame(A, B, hint) {
  const F = frame(A, B);
  return F.n[0] * hint[0] + F.n[1] * hint[1] >= 0 ? F : frame(B, A);
}

/** opening outline (CCW, [s,y]): rectangle y0..ys topped by a two-centred pointed arch with apex ya (ya-ys = w/2 -> round) */
export function archPts(cx, w, y0, ys, ya, seg = 10) {
  const h = Math.max(ya - ys, 0), hw = w / 2, out = [[cx - hw, y0], [cx + hw, y0], [cx + hw, ys]];
  if (h < 1e-3) { out.push([cx - hw, ys]); return out; }
  if (h <= hw + 1e-6) { // segmental / round: ellipse
    for (let i = 1; i < 2 * seg; i++) { const a = (Math.PI * i) / (2 * seg); out.push([cx + hw * Math.cos(a), ys + h * Math.sin(a)]); }
  } else {
    const e = (h * h - hw * hw) / w, r = hw + e;
    const aTop = Math.acos(e / r);
    for (let i = 1; i <= seg; i++) { const a = (aTop * i) / seg; out.push([cx - e + r * Math.cos(a), ys + r * Math.sin(a)]); }   // right side (centre on the left)
    for (let i = seg - 1; i >= 1; i--) { const a = (aTop * i) / seg; out.push([cx + e - r * Math.cos(a), ys + r * Math.sin(a)]); } // left side
  }
  out.push([cx - hw, ys]);
  return out;
}
/** offset an arch outline outward by d (approximate: same arch, bigger) */
export function archGrow(cx, w, y0, ys, ya, d, seg = 10) { return archPts(cx, w + 2 * d, y0 - d, ys, ya + d, seg); }

/** trefoil (three lobes) outline, centre (cx,cy), lobe radius r, used as a cusped light head */
export function trefoilPts(cx, cy, r, n = 36) {
  const C = [[0, r * 0.75], [-r * 0.72, -r * 0.3], [r * 0.72, -r * 0.3]];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n, dx = Math.cos(a), dy = Math.sin(a);
    let best = 0;
    for (const [px, py] of C) { const b = dx * px + dy * py, c = px * px + py * py - r * r * 0.36; const disc = b * b - c; if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc)); }
    out.push([cx + dx * best, cy + dy * best]);
  }
  return out;
}
export function circlePts(cx, cy, r, n = 24) { const o = []; for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }

const toV = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
function mkShape(outline, holes = []) {
  const s = new THREE.Shape(toV(outline));
  for (const h of holes) s.holes.push(new THREE.Path(toV(h)));
  return s;
}
/** extruded slab in a facade frame: outline/holes in (s,y); occupies w in [w0 - depth, w0] */
export function slab(F, outline, holes, depth, w0 = 0) {
  const g = new THREE.ExtrudeGeometry(mkShape(outline, holes), { depth, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, w0 - depth);
  g.applyMatrix4(F.m);
  return g;
}
/** flat plate (single face, facing outward) at depth w */
export function plate(F, outline, w = 0, holes = []) {
  const g = new THREE.ShapeGeometry(mkShape(outline, holes));
  g.translate(0, 0, w);
  g.applyMatrix4(F.m);
  return g;
}
/** box in frame coordinates s0..s1, y0..y1, w0..w1 */
export function fbox(F, s0, s1, y0, y1, w0, w1) {
  const g = new THREE.BoxGeometry(s1 - s0, y1 - y0, w1 - w0);
  g.translate((s0 + s1) / 2, (y0 + y1) / 2, (w0 + w1) / 2);
  g.applyMatrix4(F.m);
  return g;
}
/** arbitrary quad (4 world points, CCW seen from the side the normal hint points to); uv = 4 pairs */
export function quad(p0, p1, p2, p3, hint, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
  let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
  let q = [p0, p1, p2, p3], U = uv;
  if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { q = [p0, p3, p2, p1]; U = [uv[0], uv[3], uv[2], uv[1]]; n = n.map((v) => -v); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n, ...n, ...n], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([...U[0], ...U[1], ...U[2], ...U[0], ...U[2], ...U[3]], 2));
  return g;
}
/** triangle (world points) facing hint */
export function tri(p0, p1, p2, hint, uv = [[0, 0], [1, 0], [0.5, 1]]) {
  const g = quad(p0, p1, p2, p2, hint, [uv[0], uv[1], uv[2], uv[2]]);
  return g;
}
/** box between two world points a,b (centre line), with cross-section w x h (h vertical-ish, up = world y projected) */
export function beam(a, b, w, h) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const g = new THREE.BoxGeometry(w, h, L);
  const z = d.clone().normalize(), up = new THREE.Vector3(0, 1, 0);
  let x = new THREE.Vector3().crossVectors(up, z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const m = new THREE.Matrix4().makeBasis(x, y, z); m.setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  g.applyMatrix4(m);
  return g;
}
