// Perf pass (?perfband=0 or ?perfpass=0 = off): cheaper streetscape LOD band refreshes with identical output.
// Every 12 m of player movement each distance band (streetscape/inst.js Banded, greenery's tree bands and far
// impostors) re-selects its instances from the whole item list, rewrites the instance buffer, recomputes the bounds
// and re-uploads the buffer; the terrain drape then re-checks the rewritten instances and recomputes the bounds again.
//  - instSphere: InstancedMesh.computeBoundingSphere with the same arithmetic in the same order, read straight from
//    the instance array (three r170 copies every matrix into a Matrix4 and goes through Vector3 / Sphere methods).
//    The sphere (centre and radius) is the same to the last bit, so frustum culling, shadows and raycasts are unchanged.
//  - instBox: the same for InstancedMesh.computeBoundingBox (the drape recomputes the box of every instanced mesh it
//    moves, once something has asked for one). All 8 corners per instance with three's arithmetic; Math.min / Math.max
//    give the same answer in any order, so one pass equals three's per-instance box + union, to the last bit.
//  - geoBounds: BufferGeometry.computeBoundingBox / computeBoundingSphere for a plain float position attribute, read
//    straight from the array (the drape recomputes them for every geometry it moves, e.g. the signals-signs meshes
//    rebuilt every 40 m, which also compute their sphere when merged). Same arithmetic in the same order, same result
//    to the last bit; three's per-vertex Vector3 writes were also the largest source of garbage while walking.
//  - uploadRange: only the first n instances of a band are in use, so only they are uploaded (three uploads the whole
//    capacity, i.e. the band's full campus-wide item list, when no update range is set). Same GPU contents in use.
// The band loops themselves read cached item positions / limits from typed arrays (same values, same tests, same
// order): the item objects come in many shapes, which made every property read in the old loops slow.
import { Box3, Sphere } from 'three';
import { perfOn } from './perfZones.js';

export const FAST_BOUNDS = perfOn('perfband');

/** o.computeBoundingSphere() for an InstancedMesh, same result (three r170 InstancedMesh / Sphere / Vector3 math) */
export function instSphere(o) {
  if (!FAST_BOUNDS || !o.isInstancedMesh) { o.computeBoundingSphere(); return; }
  const g = o.geometry;
  if (o.boundingSphere === null) o.boundingSphere = new Sphere();
  if (g.boundingSphere === null) g.computeBoundingSphere();
  const gs = g.boundingSphere, gx = gs.center.x, gy = gs.center.y, gz = gs.center.z, gr = gs.radius;
  const A = o.instanceMatrix.array, n = o.count;
  let cx = 0, cy = 0, cz = 0, r = -1; // makeEmpty()
  for (let i = 0; i < n; i++) {
    const b = i * 16;
    const e0 = A[b], e1 = A[b + 1], e2 = A[b + 2], e3 = A[b + 3], e4 = A[b + 4], e5 = A[b + 5], e6 = A[b + 6], e7 = A[b + 7];
    const e8 = A[b + 8], e9 = A[b + 9], e10 = A[b + 10], e11 = A[b + 11], e12 = A[b + 12], e13 = A[b + 13], e14 = A[b + 14], e15 = A[b + 15];
    // _sphere.copy(geometry.boundingSphere).applyMatrix4(instanceMatrix): Vector3.applyMatrix4, radius * getMaxScaleOnAxis
    const w = 1 / (e3 * gx + e7 * gy + e11 * gz + e15);
    const sx = (e0 * gx + e4 * gy + e8 * gz + e12) * w;
    const sy = (e1 * gx + e5 * gy + e9 * gz + e13) * w;
    const sz = (e2 * gx + e6 * gy + e10 * gz + e14) * w;
    const sr = gr * Math.sqrt(Math.max(e0 * e0 + e1 * e1 + e2 * e2, e4 * e4 + e5 * e5 + e6 * e6, e8 * e8 + e9 * e9 + e10 * e10));
    // boundingSphere.union(_sphere)
    if (sr < 0) continue;
    if (r < 0) { cx = sx; cy = sy; cz = sz; r = sr; continue; }
    if (sx === cx && sy === cy && sz === cz) { r = Math.max(r, sr); continue; }
    let vx = sx - cx, vy = sy - cy, vz = sz - cz; // _v2.subVectors(sphere.center, this.center).setLength(sphere.radius)
    // clearly inside the union so far (with a 1e-9 margin, far above rounding): three's two expandByPoint calls
    // change nothing for such a sphere, so the union is skipped (most instances take this path)
    if (r > sr) { const q = r - sr; if (vx * vx + vy * vy + vz * vz <= q * q * (1 - 1e-9)) continue; }
    const s = 1 / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    vx *= s; vy *= s; vz *= s; vx *= sr; vy *= sr; vz *= sr;
    for (let k = 0; k < 2; k++) { // expandByPoint(centre + v), then expandByPoint(centre - v)
      const dx = (k === 0 ? sx + vx : sx - vx) - cx, dy = (k === 0 ? sy + vy : sy - vy) - cy, dz = (k === 0 ? sz + vz : sz - vz) - cz;
      const lsq = dx * dx + dy * dy + dz * dz;
      if (lsq > r * r) {
        const len = Math.sqrt(lsq), delta = (len - r) * 0.5, f = delta / len;
        cx += dx * f; cy += dy * f; cz += dz * f; r += delta;
      }
    }
  }
  o.boundingSphere.center.set(cx, cy, cz); o.boundingSphere.radius = r;
}

/** o.computeBoundingBox() for an InstancedMesh, same result (three r170 InstancedMesh / Box3 / Vector3 math) */
export function instBox(o) {
  if (!FAST_BOUNDS || !o.isInstancedMesh) { o.computeBoundingBox(); return; }
  const g = o.geometry, n = o.count;
  if (o.boundingBox === null) o.boundingBox = new Box3();
  if (g.boundingBox === null) g.computeBoundingBox();
  const gb = g.boundingBox, bb = o.boundingBox;
  bb.makeEmpty();
  if (gb.isEmpty()) { if (n > 0) bb.union(gb); return; }   // three: an empty box is not transformed, only unioned
  const ax = gb.min.x, ay = gb.min.y, az = gb.min.z, bx = gb.max.x, by = gb.max.y, bz = gb.max.z;
  const A = o.instanceMatrix.array;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const b = i * 16;
    const e0 = A[b], e1 = A[b + 1], e2 = A[b + 2], e3 = A[b + 3], e4 = A[b + 4], e5 = A[b + 5], e6 = A[b + 6], e7 = A[b + 7];
    const e8 = A[b + 8], e9 = A[b + 9], e10 = A[b + 10], e11 = A[b + 11], e12 = A[b + 12], e13 = A[b + 13], e14 = A[b + 14], e15 = A[b + 15];
    for (let c = 0; c < 8; c++) {
      const x = c & 4 ? bx : ax, y = c & 2 ? by : ay, z = c & 1 ? bz : az;
      const w = 1 / (e3 * x + e7 * y + e11 * z + e15);
      const X = (e0 * x + e4 * y + e8 * z + e12) * w, Y = (e1 * x + e5 * y + e9 * z + e13) * w, Z = (e2 * x + e6 * y + e10 * z + e14) * w;
      x0 = Math.min(x0, X); y0 = Math.min(y0, Y); z0 = Math.min(z0, Z);
      x1 = Math.max(x1, X); y1 = Math.max(y1, Y); z1 = Math.max(z1, Z);
    }
  }
  bb.min.set(x0, y0, z0); bb.max.set(x1, y1, z1);
}

/** g.computeBoundingBox() (box) and g.computeBoundingSphere() (sphere), same results (three r170 BufferGeometry /
 *  Box3 / Vector3 math) for a plain float xyz position attribute without morph targets; three's own otherwise */
export function geoBounds(g, box = true, sphere = true) {
  const P = g.attributes.position;
  if (!FAST_BOUNDS || !P || P.isGLBufferAttribute || P.isInterleavedBufferAttribute || P.normalized || P.itemSize !== 3
    || !(P.array instanceof Float32Array) || g.morphAttributes.position) {
    if (box) g.computeBoundingBox();
    if (sphere) g.computeBoundingSphere();
    return;
  }
  const A = P.array, n = P.count;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; // setFromBufferAttribute
  for (let i = 0; i < n; i++) {
    const j = i * 3, x = A[j], y = A[j + 1], z = A[j + 2];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z);
    x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
  }
  if (box) {
    if (g.boundingBox === null) g.boundingBox = new Box3();
    g.boundingBox.min.set(x0, y0, z0); g.boundingBox.max.set(x1, y1, z1);
    if (isNaN(x0) || isNaN(y0) || isNaN(z0)) console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.', g);
  }
  if (!sphere) return;
  if (g.boundingSphere === null) g.boundingSphere = new Sphere();
  let cx = 0, cy = 0, cz = 0; // Box3.getCenter
  if (!(x1 < x0 || y1 < y0 || z1 < z0)) { cx = x0 + x1; cy = y0 + y1; cz = z0 + z1; cx *= 0.5; cy *= 0.5; cz *= 0.5; }
  let m = 0;
  for (let i = 0; i < n; i++) { // Math.max(maxRadiusSq, center.distanceToSquared(vertex))
    const j = i * 3, dx = cx - A[j], dy = cy - A[j + 1], dz = cz - A[j + 2];
    m = Math.max(m, dx * dx + dy * dy + dz * dz);
  }
  const S = g.boundingSphere;
  S.center.set(cx, cy, cz); S.radius = Math.sqrt(m);
  if (isNaN(S.radius)) console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', g);
}

/** a band rewrote its first `count` array elements: upload only those (three r170 BufferAttribute update ranges; one
 *  range object per attribute is reused, three empties the list after each upload) */
const RANGE = new WeakMap();
export function uploadRange(attr, count) {
  if (!FAST_BOUNDS || !attr) return;
  attr.clearUpdateRanges();
  if (count > 0) {
    let r = RANGE.get(attr);
    if (!r) { r = { start: 0, count: 0 }; RANGE.set(attr, r); }
    r.start = 0; r.count = count;
    attr.updateRanges.push(r);
  }
}
