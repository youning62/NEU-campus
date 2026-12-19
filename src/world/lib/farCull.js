// Distance culling + merged far proxies for the per-building modules (b/* and shopblocks/*).
// See research/perf/audit.md, "Pipeline fixes".
//
// Every building module root is hidden when its world bounding sphere is farther than `near` metres from the
// camera (hysteresis `hyst`), and a cheap stand-in is shown in its place: the module's OSM footprints (its
// `replaces` ids / names) extruded to their heights, or, when it claims none, a convex hull of its meshes
// extruded to their typical top. Wall and roof colours are the area-weighted mean colours of the module's real
// up-facing / vertical triangles (material colour x mean texture colour x vertex colour). All proxies in a
// `tile` x `tile` m tile are merged into ONE mesh with one material (vertex colours), so a tile costs one draw;
// a building's part of the tile is switched on/off by rewriting the tile's index buffer.
// Only rendering visibility changes: colliders, labels, teleports and POIs are separate data.
import { ShapeUtils } from 'three';

const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

// mean colour of a texture image (linear rgb), cached per texture
const texMean = new WeakMap();
function textureMean(THREE, tex) {
  if (!tex) return null;
  if (texMean.has(tex)) return texMean.get(tex);
  let out = null;
  try {
    const img = tex.image;
    if (img && (img.width || img.videoWidth) && typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 8, 8);
      const d = g.getImageData(0, 0, 8, 8).data;
      let r = 0, gg = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; r += d[i] * a; gg += d[i + 1] * a; b += d[i + 2] * a; w += a; }
      if (w > 0) {
        const lin = tex.colorSpace === THREE.SRGBColorSpace ? srgbToLin : (x) => x;
        out = [lin(r / w / 255), lin(gg / w / 255), lin(b / w / 255)];
      }
    } else if (img && img.data && img.width) { // DataTexture
      const d = img.data, n = img.width * img.height, st = Math.max(1, Math.floor(n / 256)), ch = d.length / n;
      let r = 0, gg = 0, b = 0, w = 0;
      const sc = d instanceof Uint8Array || d instanceof Uint8ClampedArray ? 1 / 255 : 1;
      for (let i = 0; i < n; i += st) { r += d[i * ch] * sc; gg += d[i * ch + 1] * sc; b += d[i * ch + 2] * sc; w++; }
      if (w) { const lin = tex.colorSpace === THREE.SRGBColorSpace ? srgbToLin : (x) => x; out = [lin(r / w), lin(gg / w), lin(b / w)]; }
    }
  } catch (e) { out = null; } // tainted / not decoded: fall back to material colour
  texMean.set(tex, out);
  return out;
}

function convexHull(pts) { // pts: [[x,z]...] -> hull (ccw in x/z)
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop();
  return lo.concat(up);
}

const polyArea = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; };

/**
 * opts: near (m, 0 = off) for modules touching the core campus, nearPeri (m) for the rest, core {x, z, r}
 *       (null = everything is core), hyst (m), tile (m), interval (s), move (m), footprintsFor(moduleName) -> [{p, h, minh}]
 * Periphery modules (outside the core circle) are also culled sooner (nearPeri) and do not cast shadows
 * while the player is inside the core.
 */
export function createFarCull(ctx, { near = 350, nearPeri = 200, core = null, hyst = 30, tile = 250, interval = 0.25, move = 5, footprintsFor = () => [] } = {}) {
  const { THREE, scene, camera } = ctx;
  const entries = []; // {name, roots, sphere, shown, tile, part}
  const tiles = new Map();
  const v = new THREE.Vector3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), n = new THREE.Vector3();
  const nightU = { value: 0 };
  const proxyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, name: 'farProxy' });
  proxyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uNightGlow = nightU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNightGlow;\nvarying float vGlow;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.5 * uNightGlow; // real facades read darker at night than their day albedo')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.78, 0.5) * (vGlow * uNightGlow);');
  };
  proxyMat.customProgramCacheKey = () => 'farProxy-v2';
  const group = new THREE.Group(); group.name = 'farProxy'; group.userData.module = 'farProxy';

  // ---- analyse one module: bounding sphere, wall / roof colour, hull points, typical top ----
  function analyse(roots) {
    const box = new THREE.Box3();
    for (const r of roots) { r.updateMatrixWorld(true); box.expandByObject(r); }
    const wall = [0, 0, 0, 0], roof = [0, 0, 0, 0], hullPts = [], ys = [];
    for (const r of roots) r.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      const g = o.geometry, pos = g.attributes.position, idx = g.index, col = g.attributes.color;
      const mats = [].concat(o.material);
      const groups = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
      const inst = o.isInstancedMesh ? o.count : 1;
      const mw = o.matrixWorld, im = new THREE.Matrix4();
      for (const gr of groups) {
        const m = mats[gr.materialIndex] || mats[0];
        if (!m || m.visible === false || m.opacity < 0.05) continue;
        const see = m.transparent ? 0.45 : 1; // see-through glass reads darker than its tint from outside
        const base = m.color ? [m.color.r * see, m.color.g * see, m.color.b * see] : [0.6, 0.6, 0.6];
        const tm = textureMean(THREE, m.map);
        if (tm) { base[0] *= tm[0]; base[1] *= tm[1]; base[2] *= tm[2]; }
        const useVC = m.vertexColors && col;
        const end = Math.min(gr.start + gr.count, idx ? idx.count : pos.count);
        const ntri = Math.floor((end - gr.start) / 3);
        const st = Math.max(1, Math.ceil(ntri / 1500)); // sub-sample big meshes
        for (let ii = 0; ii < inst; ii += Math.max(1, Math.ceil(inst / 16))) {
          if (o.isInstancedMesh) { o.getMatrixAt(ii, im); im.premultiply(mw); } else im.copy(mw);
          for (let t = 0; t < ntri; t += st) {
            const k = gr.start + t * 3;
            const i0 = idx ? idx.getX(k) : k, i1 = idx ? idx.getX(k + 1) : k + 1, i2 = idx ? idx.getX(k + 2) : k + 2;
            va.fromBufferAttribute(pos, i0).applyMatrix4(im); vb.fromBufferAttribute(pos, i1).applyMatrix4(im); vc.fromBufferAttribute(pos, i2).applyMatrix4(im);
            n.subVectors(vc, vb).cross(v.subVectors(va, vb));
            const a2 = n.length(); if (a2 < 1e-6) continue;
            const ny = n.y / a2, w = a2 * 0.5 * st * (o.isInstancedMesh ? Math.ceil(inst / 16) : 1);
            let cr = base[0], cg = base[1], cb = base[2];
            if (useVC) { cr *= (col.getX(i0) + col.getX(i1) + col.getX(i2)) / 3; cg *= (col.getY(i0) + col.getY(i1) + col.getY(i2)) / 3; cb *= (col.getZ(i0) + col.getZ(i1) + col.getZ(i2)) / 3; }
            // walls: vertical faces off the ground; roofs: up-facing faces above 3 m (not the module's lawns / paving)
            const ym = (va.y + vb.y + vc.y) / 3;
            const acc = Math.abs(ny) < 0.5 ? (ym > 0.8 ? wall : null) : ny > 0.6 && ym > 3 ? roof : null;
            if (acc) { acc[0] += cr * w; acc[1] += cg * w; acc[2] += cb * w; acc[3] += w; }
            if ((t / st) % 3 === 0) { hullPts.push([va.x, va.z]); ys.push(va.y); }
          }
        }
      }
    });
    const mean = (a, d) => (a[3] > 0 ? [a[0] / a[3], a[1] / a[3], a[2] / a[3]] : d);
    const wc = mean(wall, [0.55, 0.5, 0.46]).map((x) => x * 0.85), rc = mean(roof, wc.map((x) => x * 0.8)); // 0.85: window reveals / AO the box lacks
    ys.sort((a, b) => a - b);
    const top = ys.length ? ys[Math.floor(ys.length * 0.9)] : box.max.y;
    return { box, sphere: box.getBoundingSphere(new THREE.Sphere()), wall: wc, roof: rc, hullPts, top, wallArea: wall[3] };
  }

  // ---- extrude polygons into positions / normals / colours / glow / index ----
  function extrude(out, poly, y0, y1, wallC, roofC, glow) {
    let p = poly.filter((q, i) => { const r = poly[(i + 1) % poly.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.3; });
    if (p.length < 3 || y1 - y0 < 0.5) return;
    if (polyArea(p) < 0) p = p.slice().reverse(); // ccw in (x,z) math sense
    const P = out.pos, N = out.nor, C = out.col, G = out.glow, I = out.idx;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
      const nx = ez / L, nz = -ex / L; // positive area in (x,z): interior on the left, outward = (ez, -ex)
      const v0 = P.length / 3;
      P.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
      for (let k = 0; k < 4; k++) { N.push(nx, 0, nz); C.push(wallC[0], wallC[1], wallC[2]); G.push(glow); }
      I.push(v0, v0 + 2, v0 + 1, v0, v0 + 3, v0 + 2);
    }
    const tri = ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(q[0], q[1])), []);
    const r0 = P.length / 3;
    for (const q of p) { P.push(q[0], y1, q[1]); N.push(0, 1, 0); C.push(roofC[0], roofC[1], roofC[2]); G.push(0); }
    for (const t of tri) { // up-facing: (b-a) x (c-a) must have +y, i.e. (bz-az)(cx-ax) - (bx-ax)(cz-az) > 0
      const a = p[t[0]], b = p[t[1]], c = p[t[2]];
      const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
      if (up) I.push(r0 + t[0], r0 + t[1], r0 + t[2]); else I.push(r0 + t[0], r0 + t[2], r0 + t[1]);
    }
  }

  const tileOf = (x, z) => `${Math.floor(x / tile)},${Math.floor(z / tile)}`;

  /** register all building module roots currently in the scene (call once, after every module + GLB swap). */
  function build() {
    const byMod = new Map();
    for (const c of scene.children) {
      const m = c.userData.module;
      if (!m || !(m.startsWith('b/') || m.startsWith('shopblocks/'))) continue;
      (byMod.get(m) || byMod.set(m, []).get(m)).push(c);
    }
    const tileData = new Map();
    let seed = 1;
    for (const [name, roots] of byMod) {
      const A = analyse(roots);
      if (A.box.isEmpty()) continue;
      const isCore = !core || Math.hypot(A.sphere.center.x - core.x, A.sphere.center.z - core.z) - A.sphere.radius < core.r;
      const casters = [];
      if (!isCore) for (const r of roots) r.traverse((o) => { if (o.castShadow) casters.push(o); });
      const e = { name, roots, sphere: A.sphere, shown: true, part: null, tile: null, core: isCore, casters };
      entries.push(e);
      // proxy geometry: OSM footprints, else convex hull of the meshes
      const td = { pos: [], nor: [], col: [], glow: [], idx: [] };
      seed = (seed * 16807) % 2147483647;
      const glow = 0.025 + 0.045 * (seed / 2147483647); // dim: lit windows are a small fraction of a facade
      const capTop = A.box.max.y + 0.5;
      let fps = footprintsFor(name).filter((b) => {
        let cx = 0, cz = 0; for (const q of b.p) { cx += q[0]; cz += q[1]; } cx /= b.p.length; cz /= b.p.length;
        return cx > A.box.min.x - 5 && cx < A.box.max.x + 5 && cz > A.box.min.z - 5 && cz < A.box.max.z + 5;
      });
      e.kind = fps.length ? 'footprint' : null;
      if (fps.length) {
        for (const b of fps) {
          const y0 = Math.max(0, b.minh || 0) - (b.minh ? 0 : 0.3);
          const y1 = Math.min(Math.max(b.h || A.top, y0 + 3), capTop);
          extrude(td, b.p, y0, y1, A.wall, A.roof, glow);
        }
      } else if (!/(^|\/)site-|quad|common|statue|paths|plaza$/.test(name) && A.top - Math.max(A.box.min.y, 0) > (name.startsWith('shopblocks/') ? 2 : 4) && A.hullPts.length >= 3) {
        // hull stand-in only for things that are mostly wall (not lawns / trees / paving of a site module)
        const hull = convexHull(A.hullPts); let per = 0;
        for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length]; per += Math.hypot(a[0] - b[0], a[1] - b[1]); }
        if (name.startsWith('shopblocks/') || A.wallArea > per * (A.top - Math.max(A.box.min.y, 0))) e.kind = 'hull';
        if (e.kind === 'hull') extrude(td, hull, Math.min(Math.max(A.box.min.y, -0.3), 0), A.top, A.wall, A.roof, glow);
      }
      if (!td.idx.length) continue; // ground-level site module: no stand-in needed
      const key = tileOf(A.sphere.center.x, A.sphere.center.z);
      let T = tileData.get(key);
      if (!T) tileData.set(key, (T = { pos: [], nor: [], col: [], glow: [], idx: [], parts: [] }));
      const vOff = T.pos.length / 3, iOff = T.idx.length;
      T.pos.push(...td.pos); T.nor.push(...td.nor); T.col.push(...td.col); T.glow.push(...td.glow);
      for (const i of td.idx) T.idx.push(i + vOff);
      e.part = { start: iOff, count: td.idx.length }; e.tile = key; T.parts.push(e);
    }
    for (const [key, T] of tileData) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(T.nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(T.col, 3));
      g.setAttribute('glow', new THREE.Float32BufferAttribute(T.glow, 1));
      const full = Uint32Array.from(T.idx);
      const idx = new THREE.BufferAttribute(new Uint32Array(full.length), 1); idx.setUsage(THREE.DynamicDrawUsage);
      g.setIndex(idx); g.setDrawRange(0, 0);
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, proxyMat);
      mesh.name = 'farProxy-' + key; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false;
      mesh.matrixAutoUpdate = false; mesh.userData.module = 'farProxy';
      group.add(mesh);
      tiles.set(key, { mesh, full, parts: T.parts, dirty: true });
    }
    scene.add(group);
    if (ctx.time) ctx.time.onChange((t) => { nightU.value = t.night; });
    update(true);
  }

  function rebuildTile(T) {
    const idx = T.mesh.geometry.index, a = idx.array; let k = 0;
    for (const e of T.parts) if (!e.shown) { a.set(T.full.subarray(e.part.start, e.part.start + e.part.count), k); k += e.part.count; }
    T.mesh.geometry.setDrawRange(0, k);
    T.mesh.visible = k > 0;
    if (k) { idx.clearUpdateRanges(); idx.addUpdateRange(0, k); idx.needsUpdate = true; }
    T.dirty = false;
  }

  let acc = 0; const last = new THREE.Vector3(Infinity, 0, 0);
  let changed = 0, periShadowOff = false;
  function update(force = false) {
    const cp = camera.getWorldPosition(v);
    for (const e of entries) {
      const d = cp.distanceTo(e.sphere.center) - e.sphere.radius;
      const nr = e.core ? near : Math.min(near, nearPeri);
      const want = near <= 0 ? true : e.shown ? d < nr + hyst : d < nr;
      if (want === e.shown && !force) continue;
      e.shown = want; changed++;
      for (const r of e.roots) r.visible = want;
      if (e.tile) tiles.get(e.tile).dirty = true;
    }
    for (const T of tiles.values()) if (T.dirty) rebuildTile(T);
    // periphery shadow casting: off while the player is in the core (they are mostly outside the shadow frustum
    // anyway, but tall ones still got drawn into it); back on when the player walks out there.
    if (core && near > 0) {
      const pp = ctx.player ? ctx.player.pos : cp;
      const inCore = Math.hypot(pp.x - core.x, pp.z - core.z) < core.r + 40;
      if (inCore !== periShadowOff || force) {
        periShadowOff = inCore;
        for (const e of entries) for (const o of e.casters) o.castShadow = !inCore;
        if (ctx.renderer) ctx.renderer.shadowMap.needsUpdate = true;
      }
    }
    last.copy(cp);
  }
  function tick(dt) {
    acc += dt;
    if (acc < interval && camera.getWorldPosition(v).distanceToSquared(last) < move * move) return;
    acc = 0; update();
  }

  return {
    build, update, tick, group, entries, tiles,
    setNear(m) { near = m; update(true); },
    stats: () => ({ core: entries.filter((e) => e.core).length, periShadowOff, modules: entries.length, hidden: entries.filter((e) => !e.shown).length, tiles: tiles.size,
      proxyTiles: [...tiles.values()].filter((t) => t.mesh.visible).length, changes: changed }),
  };
}
