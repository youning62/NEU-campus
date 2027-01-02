// Shared geometry / texture helpers. All units are meters.
// Frame: x = east, z = south (so -z is north), y = up. Ground is y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { mergeGeometries };

// ---------- deterministic randomness ----------
export function rng(seed = 1) {
  let s = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// ---------- polygon helpers (points are [x, z]) ----------
export function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
}
export function centroid(poly) {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return [x / poly.length, z / poly.length];
}
// Perf pass (leak fix): ?leakfix=0 or ?perfpass=0 turns the allocation fixes off (this one and the life sim's).
export const LEAKFIX = !/[?&](?:leakfix|perfpass)=0(?:&|$)/.test(globalThis.location?.search || '');
/** Math.hypot(x, y) without the allocation V8's builtin makes on each call that is not inlined (argument array and
 *  result box): the same algorithm (scale by the larger magnitude), bit-identical results (checked on 15 million pairs
 *  incl. 0, -0, NaN, Infinity, subnormals) */
export function hyp2(x, y) {
  const ax = Math.abs(x), ay = Math.abs(y);
  let max = 0, nan = false;
  if (ax !== ax) nan = true; else if (ax > max) max = ax;
  if (ay !== ay) nan = true; else if (ay > max) max = ay;
  if (max === Infinity) return Infinity;
  if (nan) return NaN;
  if (max === 0) return 0;
  const a = ax / max, b = ay / max;
  return Math.sqrt(a * a + b * b) * max;
}
export const hypot2 = LEAKFIX ? hyp2 : Math.hypot;
// pointInPoly for [x, z] arrays without the destructuring, which allocated two iterators per edge (walkable.heightAt
// runs this for every surface under a walker entering a new 0.5 m cell). Same arithmetic, same result; returns -1
// (and pointInPoly falls back to the original loop) if any point is not an array.
function pipArrays(x, z, poly) {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const a = poly[i], b = poly[j];
    if (!Array.isArray(a) || !Array.isArray(b)) return -1;
    const xi = a[0], zi = a[1], xj = b[0], zj = b[1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside ? 1 : 0;
}
export function pointInPoly(x, z, poly) {
  if (LEAKFIX) { const r = pipArrays(x, z, poly); if (r >= 0) return r === 1; }
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export function bbox(poly) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (const [x, z] of poly) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, minZ, maxX, maxZ };
}
/** Polyline length */
export function polyLength(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}
/** Sample a polyline at distance d -> {x, z, dir:[dx,dz] (unit), angle} where angle = rotation.y that points +x of a local object along the line */
export function samplePolyline(pts, d) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1];
    const L = Math.hypot(dx, dz);
    if (acc + L >= d || i === pts.length - 1) {
      const t = L > 0 ? Math.min(1, Math.max(0, (d - acc) / L)) : 0;
      const ux = L ? dx / L : 1, uz = L ? dz / L : 0;
      return { x: pts[i - 1][0] + dx * t, z: pts[i - 1][1] + dz * t, dir: [ux, uz], angle: Math.atan2(-uz, ux) };
    }
    acc += L;
  }
  return { x: pts[0][0], z: pts[0][1], dir: [1, 0], angle: 0 };
}

// ---------- geometry builders with world-scale UVs (1 UV unit = 1 meter) ----------

/**
 * Walls for a polygon footprint between y0 and y1. UV: u = meters along perimeter, v = meters from y0
 * (or from `vBase` if given, so window grids line up across stacked parts).
 */
export function wallGeometry(poly, y0, y1, { vBase = y0, closed = true } = {}) {
  const pts = poly.slice();
  if (signedArea(pts) > 0) pts.reverse(); // make winding so normals face outward (CW in x/z with z south)
  const pos = [], uv = [], nrm = [];
  let u = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
    const L = Math.hypot(x2 - x1, z2 - z1);
    if (L < 1e-4) continue;
    const nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
    const v0 = y0 - vBase, v1 = y1 - vBase;
    // two triangles
    pos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y0, z1, x2, y1, z2, x1, y1, z1);
    uv.push(u, v0, u + L, v0, u + L, v1, u, v0, u + L, v1, u, v1);
    for (let k = 0; k < 6; k++) nrm.push(nx, 0, nz);
    u += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Flat horizontal polygon (with optional holes) at height y, facing up (or down if `down`). UV = world x/z. */
export function flatGeometry(poly, y, holes = [], down = false) {
  let outer = poly.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
  const hs = (holes || []).map((h) => {
    let v = h.map(([x, z]) => new THREE.Vector2(x, z));
    if (!THREE.ShapeUtils.isClockWise(v)) v.reverse();
    return v;
  });
  const tris = THREE.ShapeUtils.triangulateShape(outer, hs);
  const all = outer.concat(...hs);
  const pos = [], uv = [], nrm = [];
  for (const t of tris) {
    const idx = down ? t : [t[0], t[2], t[1]];
    for (const i of idx) {
      pos.push(all[i].x, y, all[i].y);
      uv.push(all[i].x, -all[i].y);
      nrm.push(0, down ? -1 : 1, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** Extruded prism: walls + roof (+ optional floor). Returns {walls, roof} geometries so they can take different materials. */
export function prism(poly, y0, y1, holes = [], opts = {}) {
  const walls = [wallGeometry(poly, y0, y1, opts)];
  for (const h of holes || []) walls.push(wallGeometry(h.slice().reverse(), y0, y1, opts));
  return { walls: walls.length > 1 ? mergeGeometries(walls) : walls[0], roof: flatGeometry(poly, y1, holes) };
}

/** Thick ribbon along a polyline (for roads, rails, curbs). Flat at height y. UV: u = across (0..1 * width), v = along meters. */
export function ribbonGeometry(pts, width, y = 0, { offset = 0 } = {}) {
  const pos = [], uv = [], nrm = [], idx = [];
  let along = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    let dx, dz;
    if (i === 0) { dx = pts[1][0] - p[0]; dz = pts[1][1] - p[1]; }
    else if (i === n - 1) { dx = p[0] - pts[i - 1][0]; dz = p[1] - pts[i - 1][1]; }
    else {
      const ax = p[0] - pts[i - 1][0], az = p[1] - pts[i - 1][1], bx = pts[i + 1][0] - p[0], bz = pts[i + 1][1] - p[1];
      const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      dx = ax / la + bx / lb; dz = az / la + bz / lb;
    }
    const L = Math.hypot(dx, dz) || 1;
    let nx = -dz / L, nz = dx / L;
    // miter scale
    let scale = 1;
    if (i > 0 && i < n - 1) {
      const ax = p[0] - pts[i - 1][0], az = p[1] - pts[i - 1][1];
      const la = Math.hypot(ax, az) || 1;
      const cos = (nx * (-az / la) + nz * (ax / la));
      scale = Math.min(3, 1 / Math.max(0.3, Math.abs(cos)));
    }
    if (i > 0) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const hw = (width / 2) * scale;
    const ox = nx * offset, oz = nz * offset;
    pos.push(p[0] + ox + nx * hw, y, p[1] + oz + nz * hw, p[0] + ox - nx * hw, y, p[1] + oz - nz * hw);
    uv.push(0, along, width, along);
    nrm.push(0, 1, 0, 0, 1, 0);
    if (i > 0) {
      const a = (i - 1) * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g.toNonIndexed();
}

/** Box geometry placed at a position with rotation about Y. Useful for merging many props. */
export function boxAt(w, h, d, x, y, z, rotY = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

/** Merge an array of geometries (all must share attributes: position/normal/uv) and add one Mesh. Returns the mesh or null. */
export function addMerged(parent, geoms, material, { castShadow = true, receiveShadow = true, name } = {}) {
  const list = geoms.filter(Boolean).map((g) => (g.index ? g.toNonIndexed() : g));
  if (!list.length) return null;
  for (const g of list) {
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  }
  const merged = list.length === 1 ? list[0] : mergeGeometries(list);
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = castShadow; mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  parent.add(mesh);
  return mesh;
}

// ---------- canvas textures ----------
export function canvasTexture(w, h, draw, { repeat = null, srgb = true, anisotropy = 8, mipmaps = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  t.generateMipmaps = mipmaps;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** A sign / text texture. Returns {texture, aspect}. */
export function textTexture(text, {
  font = 'bold 64px Helvetica, Arial, sans-serif', color = '#fff', bg = null, padding = 24,
  height = 96, stroke = null, strokeWidth = 4, align = 'center',
} = {}) {
  const tmp = document.createElement('canvas').getContext('2d');
  tmp.font = font;
  const tw = Math.ceil(tmp.measureText(text).width);
  const w = Math.max(16, tw + padding * 2);
  const tex = canvasTexture(w, height, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, height); }
    g.font = font; g.textBaseline = 'middle'; g.textAlign = align;
    const x = align === 'center' ? w / 2 : padding;
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = strokeWidth; g.strokeText(text, x, height / 2); }
    g.fillStyle = color; g.fillText(text, x, height / 2);
  });
  return { texture: tex, aspect: w / height };
}

/** A flat plane mesh showing text, world height `h` meters. Plane faces +z of its local frame. */
export function textPlane(text, h, opts = {}) {
  const { texture, aspect } = textTexture(text, opts);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(h * aspect, h),
    new THREE.MeshStandardMaterial({ map: texture, transparent: !opts.bg, roughness: 0.6, emissive: opts.emissive ? 0xffffff : 0x000000, emissiveMap: opts.emissive ? texture : null, emissiveIntensity: opts.emissive || 0 }),
  );
  return m;
}

export function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return c;
}
