// Terrain drape for a raised zone (generalised from src/world/b/core/_site/ez-drape.js, which lowers the Curry east
// zone; that file is unchanged). A site module calls installTerrainDrape(ctx, {name, zone, field, ...}) during its
// build; other modules' geometry in the zone was authored at grade, so:
//  walkable   the zone is a pit with floor field + max(0.03, original paving height: sidewalk / curb tops, sampled
//             from the flat ground meshes at install) (engine.js: inside a pit, ground-layer surfaces < 0.3 are
//             ignored, higher ones still count); ctx.groundOffset (life/traffic.js: parked and moving cars) gets the
//             field added (chainGroundOffset: additive, whichever module installed first);
//  visual     on the first frame (every module and GLB is in the scene by then, and nothing has been rendered yet):
//   (a) every flat ground-layer mesh (world bbox max y < 0.3, the engine's pit cut-off) that overlaps the zone is cut
//       out with the engine stencil (ctx.pits.add(zone)) and redrawn as pit_<name> meshes, split to <= maxEdge
//       triangles and displaced by drapeField (same materials and attributes; normals tilted by the slope).
//       Triangles whose vertices fall in different `region`s (a crease: the field steps there) are split down to
//       `fine` so the step is crisp. The zone outline is drawn by pit_<name>:...:edge meshes (stencil test Equal 1:
//       exactly the pixels where the originals are cut, so the seam is the mask edge, with no overlap or gap). Flat
//       meshes of excluded modules / top-level groups are redrawn unchanged (they would be stencil-cut too). Each copy
//       follows its source's visibility and material.
//   (b) every other mesh with vertices in the zone follows field: vertices (quantized GLB positions are rewritten as
//       float), InstancedMesh: instance positions (trees, lamps, signals, signs, bus shelters, posts, kerbs > 0.3 m).
//       Non-GLB meshes are tracked afterwards: geometry swapped / instance matrices rewritten by their module (streetscape
//       LOD bands, signals-signs cells) are moved again, in a per-frame check that runs after every module's update.
//   No wall extension (no building may stand on raised ground: terrain.py checks). ?noterrain turns the visual part
//   off (A/B); walkable and groundOffset stay.
// Skipped: modules matching `exclude` (they follow the field themselves), top-level pits / greenline / life /
// weather / farProxy, anything named pit_* or with userData.pit, skinned meshes. Meshes larger than 800 m (campus-wide
// merged meshes: signals-signs, signals-lens, buildings) are skipped only with bigMeshes: false (ez-drape's rule): their
// vertices in the zone are moved like any other (the signal poles / signs on a raised road would be buried otherwise).
import { FAST_BOUNDS, geoBounds, instBox, instSphere } from './instBounds.js'; // perf pass: bit-identical, faster bounds (?perfband=0 = three's)
const EXCL_TOP = new Set(['pits', 'greenline', 'life', 'weather', 'farProxy']);
const SKIP_TOP = new Set(['pits', 'life', 'weather', 'farProxy']);   // not even redrawn (dynamic / pit masks)
const GET = ['getX', 'getY', 'getZ', 'getW'];

export function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}

/** 1 m raster of a polygon: f(x, z) point test, f.bb = [x0, z0, x1, z1], f.any(box) = any cell in the box (+1 cell) */
export function rasterMask(poly) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [x, z] of poly) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  x0 = Math.floor(x0) - 2; z0 = Math.floor(z0) - 2; x1 = Math.ceil(x1) + 2; z1 = Math.ceil(z1) + 2;
  const nx = x1 - x0, nz = z1 - z0, m = new Uint8Array(nx * nz);
  // = pip(x0 + i + 0.5, z0 + j + 0.5, poly) per cell; only edges whose z range reaches the row can toggle
  const rows = Array.from({ length: nz }, () => []);
  for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
    const a = Math.min(poly[i][1], poly[k][1]), b = Math.max(poly[i][1], poly[k][1]);
    for (let r = Math.max(0, Math.floor(a - z0) - 1); r <= Math.min(nz - 1, Math.ceil(b - z0) + 1); r++) rows[r].push(i, k);
  }
  for (let j = 0; j < nz; j++) {
    const z = z0 + j + 0.5, E = rows[j];
    for (let i = 0; i < nx; i++) {
      const x = x0 + i + 0.5;
      let c = false;
      for (let q = 0; q < E.length; q += 2) {
        const P = poly[E[q]], Q = poly[E[q + 1]], ax = P[0], az = P[1], bx = Q[0], bz = Q[1];
        if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
      }
      m[j * nx + i] = c ? 1 : 0;
    }
  }
  const f = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i >= 0 && j >= 0 && i < nx && j < nz && m[j * nx + i] === 1; };
  f.bb = [x0, z0, x1, z1];
  const sat = new Int32Array((nx + 1) * (nz + 1));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) sat[(j + 1) * (nx + 1) + i + 1] = m[j * nx + i] + sat[j * (nx + 1) + i + 1] + sat[(j + 1) * (nx + 1) + i] - sat[j * (nx + 1) + i];
  f.any = (ax, az, bx, bz) => {
    const i0 = Math.max(0, Math.floor(ax - x0) - 1), j0 = Math.max(0, Math.floor(az - z0) - 1), i1 = Math.min(nx, Math.floor(bx - x0) + 2), j1 = Math.min(nz, Math.floor(bz - z0) + 2);
    if (i0 >= i1 || j0 >= j1) return false;
    return sat[j1 * (nx + 1) + i1] - sat[j0 * (nx + 1) + i1] - sat[j1 * (nx + 1) + i0] + sat[j0 * (nx + 1) + i0] > 0;
  };
  return f;
}

/** fine raster of a polygon (scanline fill, res m cells, a cell is in if its centre is): f(x, z) point test,
 *  f.state(ax, az, bx, bz) = 0 no cell of the box is in, 1 every cell is, 2 mixed (summed-area table) */
export function fineMask(poly, res = 0.1) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const [x, z] of poly) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  x0 -= 2 * res; z0 -= 2 * res; x1 += 2 * res; z1 += 2 * res;
  const nx = Math.ceil((x1 - x0) / res), nz = Math.ceil((z1 - z0) / res), m = new Uint8Array(nx * nz), xs = [];
  const rows = Array.from({ length: nz }, () => []);
  for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
    const a = Math.min(poly[i][1], poly[k][1]), b = Math.max(poly[i][1], poly[k][1]);
    for (let r = Math.max(0, Math.floor((a - z0) / res) - 1); r <= Math.min(nz - 1, Math.ceil((b - z0) / res) + 1); r++) rows[r].push(i, k);
  }
  for (let j = 0; j < nz; j++) {
    const zc = z0 + (j + 0.5) * res, E = rows[j]; xs.length = 0;
    for (let q = 0; q < E.length; q += 2) {
      const P = poly[E[q]], Q = poly[E[q + 1]], ax = P[0], az = P[1], bx = Q[0], bz = Q[1];
      if ((az > zc) !== (bz > zc)) xs.push(ax + ((zc - az) * (bx - ax)) / (bz - az));
    }
    xs.sort((a, b) => a - b);
    for (let q = 0; q + 1 < xs.length; q += 2) {
      const i0 = Math.max(0, Math.ceil((xs[q] - x0) / res - 0.5)), i1 = Math.min(nx - 1, Math.floor((xs[q + 1] - x0) / res - 0.5));
      for (let i = i0; i <= i1; i++) m[j * nx + i] = 1;
    }
  }
  const W = nx + 1, sat = new Int32Array(W * (nz + 1));
  for (let j = 0; j < nz; j++) { let row = 0; for (let i = 0; i < nx; i++) { row += m[j * nx + i]; sat[(j + 1) * W + i + 1] = sat[j * W + i + 1] + row; } }
  const f = (x, z) => { const i = Math.floor((x - x0) / res), j = Math.floor((z - z0) / res); return i >= 0 && j >= 0 && i < nx && j < nz && m[j * nx + i] === 1; };
  f.state = (ax, az, bx, bz) => {
    const i0 = Math.max(0, Math.floor((ax - x0) / res)), j0 = Math.max(0, Math.floor((az - z0) / res));
    const i1 = Math.min(nx, Math.floor((bx - x0) / res) + 1), j1 = Math.min(nz, Math.floor((bz - z0) / res) + 1);
    if (i0 >= i1 || j0 >= j1) return 0;
    const n = sat[j1 * W + i1] - sat[j0 * W + i1] - sat[j1 * W + i0] + sat[j0 * W + i0];
    return n === 0 ? 0 : n === (i1 - i0) * (j1 - j0) ? 1 : 2;
  };
  return f;
}

/** exact (x, z) -> slot cache (open addressing on the raw bits of the two doubles): get(x, z) returns the slot,
 *  new slots get fill(V, 4 * slot, x, z) for their 4 values; V() is the value array (it moves when the table grows,
 *  slot numbers do not) */
function xzCache(fill) {
  const f = new Float64Array(2), u = new Uint32Array(f.buffer);
  let cap = 1 << 15, mask = cap - 1, tab = new Int32Array(cap).fill(-1), n = 0;
  let KX = new Float64Array(cap >> 1), KZ = new Float64Array(cap >> 1), V = new Float64Array(cap << 1);
  const h = (x, z) => {
    f[0] = x; f[1] = z;
    const a = Math.imul(u[0] ^ Math.imul(u[1], 0x85ebca6b), 0x9e3779b1) ^ Math.imul(u[2] ^ Math.imul(u[3], 0xc2b2ae35), 0x27d4eb2f);
    return a ^ (a >>> 15);
  };
  const grow = () => {
    cap <<= 1; mask = cap - 1; tab = new Int32Array(cap).fill(-1);
    for (let s = 0; s < n; s++) { let i = h(KX[s], KZ[s]) & mask; while (tab[i] >= 0) i = (i + 1) & mask; tab[i] = s; }
    const kx = new Float64Array(cap >> 1), kz = new Float64Array(cap >> 1), vv = new Float64Array(cap << 1);
    kx.set(KX); kz.set(KZ); vv.set(V); KX = kx; KZ = kz; V = vv;
  };
  const get = (x, z) => {
    let i = h(x, z) & mask;
    for (;;) { const s = tab[i]; if (s < 0) break; if (KX[s] === x && KZ[s] === z) return s; i = (i + 1) & mask; }
    if (n >= cap >> 1) { grow(); return get(x, z); }
    const s = n++; tab[i] = s; KX[s] = x; KZ[s] = z; fill(V, s * 4, x, z);
    return s;
  };
  return { get, V: () => V, size: () => n };
}

/** source triangles (index range start..end, world x / z per vertex in WX / WZ) whose box, grown by eb, may reach
 *  the zone (band box pre-test, then state()): fn(ia, ib, ic) for each; returns the count */
function scanTris(idx, start, end, WX, WZ, bx0, bx1, bz0, bz1, eb, state, fn) {
  let n = 0;
  for (let t = start; t + 2 < end; t += 3) {
    const ia = idx !== null ? idx[t] : t, ib = idx !== null ? idx[t + 1] : t + 1, ic = idx !== null ? idx[t + 2] : t + 2;
    const ax = WX[ia], bx = WX[ib], cx = WX[ic];
    const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx);
    if (x1 < bx0 || x0 > bx1) continue;
    const az = WZ[ia], bz = WZ[ib], cz = WZ[ic];
    const z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz);
    if (z1 < bz0 || z0 > bz1) continue;
    if (state(x0 - eb, z0 - eb, x1 + eb, z1 + eb) === 0) continue;
    n++; fn(ia, ib, ic);
  }
  return n;
}

/** world x / z (WX, WZ) or x / y / z (W, 3 per vertex) of float positions R under the matrix elements me
 *  (= Vector3.applyMatrix4, same arithmetic) */
function worldXZ(R, nV, me, WX, WZ) {
  for (let i = 0, j = 0; i < nV; i++, j += 3) {
    const x = R[j], y = R[j + 1], z = R[j + 2], w = 1 / (me[3] * x + me[7] * y + me[11] * z + me[15]);
    WX[i] = (me[0] * x + me[4] * y + me[8] * z + me[12]) * w; WZ[i] = (me[2] * x + me[6] * y + me[10] * z + me[14]) * w;
  }
}
function worldXYZ(R, me, W) {
  for (let j = 0; j < R.length - 2; j += 3) {
    const x = R[j], y = R[j + 1], z = R[j + 2], w = 1 / (me[3] * x + me[7] * y + me[11] * z + me[15]);
    W[j] = (me[0] * x + me[4] * y + me[8] * z + me[12]) * w; W[j + 1] = (me[1] * x + me[5] * y + me[9] * z + me[13]) * w; W[j + 2] = (me[2] * x + me[6] * y + me[10] * z + me[14]) * w;
  }
}

/** growable Float32Array */
const fbuf = () => ({ a: new Float32Array(1 << 14), n: 0 });
const fgrow = (b, k) => { if (b.n + k > b.a.length) { let L = b.a.length * 2; while (L < b.n + k) L *= 2; const t = new Float32Array(L); t.set(b.a.subarray(0, b.n)); b.a = t; } };

/** ctx.groundOffset(x, z) = sum of every registered zone's offset. ez-drape (core/_site) assigns ctx.groundOffset
 *  directly at its install; the accessor keeps that assignment as the base and adds the chained functions, so the
 *  order of the modules does not matter. */
export function chainGroundOffset(ctx, fn) {
  if (!ctx.__groundFns) {
    const list = [];
    let base = ctx.groundOffset || null;
    const sum = (x, z) => { let y = base ? base(x, z) : 0; for (let i = 0; i < list.length; i++) y += list[i](x, z); return y; };
    Object.defineProperty(ctx, 'groundOffset', { configurable: true, enumerable: true, get: () => sum, set: (f) => { if (f !== sum) base = f; } });
    ctx.__groundFns = list;
  }
  ctx.__groundFns.push(fn);
}

/** fn(mesh) for every mesh under o, skipping pit subtrees (pit_* / userData.pit: never cut, never moved) */
function walkMeshes(o, fn) {
  if (o.userData.pit || /^pit_/i.test(o.name || '')) return;
  if (o.isMesh) fn(o);
  const ch = o.children;
  for (let i = 0; i < ch.length; i++) walkMeshes(ch[i], fn);
}

/** sampleLayers' raster step: highest upward-facing surface (cm) of the triangles W / IA (world xyz per vertex) per
 *  C m cell of L (nx x nz from x0, z0) */
function rasterTop(W, IA, n, x0, z0, x1, z1, C, nx, nz, L) {
  for (let t = 0; t + 2 < n; t += 3) {
    const a = (IA ? IA[t] : t) * 3, b = (IA ? IA[t + 1] : t + 1) * 3, c = (IA ? IA[t + 2] : t + 2) * 3;
    const ax = W[a], az = W[a + 2], bx = W[b], bz = W[b + 2], cx = W[c], cz = W[c + 2];
    if ((ax > x1 && bx > x1 && cx > x1) || (ax < x0 && bx < x0 && cx < x0) || (az > z1 && bz > z1 && cz > z1) || (az < z0 && bz < z0 && cz < z0)) continue;   // off the raster
    const ay = W[a + 1], by = W[b + 1], cy = W[c + 1];
    if (Math.max(ay, by, cy) < 0.005) continue;
    const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
    const ny = uz * wx - ux * wz, nxx = uy * wz - uz * wy, nzz = ux * wy - uy * wx;
    if (Math.abs(ny) < 0.7 * Math.hypot(nxx, ny, nzz)) continue;   // walls / kerb faces
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / C)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / C));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / C)), j1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - z0) / C));
    const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(den) < 1e-12) continue;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = x0 + (i + 0.5) * C, pz = z0 + (j + 0.5) * C;
      const l1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / den, l2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / den, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const cm = Math.round((l1 * ay + l2 * by + l3 * cy) * 100);
      if (cm > L[j * nx + i]) L[j * nx + i] = cm;
    }
  }
}

/** highest upward-facing flat ground-layer surface (world y in [0.005, 0.3), e.g. sidewalk 0.2, curb top) on a 0.25 m
 *  raster over the zone; (x, z) -> m (0 where none or inside a skip polygon) */
function sampleLayers(ctx, inZone, exclude, skip) {
  const { THREE, scene } = ctx;
  const C = 0.25, [x0, z0, x1, z1] = inZone.bb, nx = Math.ceil((x1 - x0) / C), nz = Math.ceil((z1 - z0) / C);
  const L = new Uint8Array(nx * nz);   // cm
  const bb = new THREE.Box3(), v = new THREE.Vector3();
  for (const top of scene.children) {
    const mod = top.userData.module || top.name || '';
    if (EXCL_TOP.has(mod) || EXCL_TOP.has(top.name) || exclude.test(mod) || top.userData.pit || /^pit_/i.test(top.name || '')) continue;
    top.updateMatrixWorld(true);
    walkMeshes(top, (o) => {
      if (o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
      bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
      if (bb.isEmpty() || bb.max.y >= 0.3 || bb.max.y < 0.005 || bb.max.x < x0 || bb.min.x > x1 || bb.max.z < z0 || bb.min.z > z1) return;
      if (!inZone.any(bb.min.x, bb.min.z, bb.max.x, bb.max.z)) return;
      const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, mw = o.matrixWorld, me = mw.elements;
      const W = new Float32Array(P.count * 3);
      if (!P.isInterleavedBufferAttribute && P.array instanceof Float32Array) worldXYZ(P.array, me, W);
      else for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }
      rasterTop(W, I ? I.array : null, n, x0, z0, x1, z1, C, nx, nz, L);
    });
  }
  for (const poly of skip) {
    let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9;
    for (const [x, z] of poly) { ax = Math.min(ax, x); az = Math.min(az, z); bx = Math.max(bx, x); bz = Math.max(bz, z); }
    for (let j = Math.max(0, Math.floor((az - z0) / C)); j <= Math.min(nz - 1, Math.floor((bz - z0) / C)); j++)
      for (let i = Math.max(0, Math.floor((ax - x0) / C)); i <= Math.min(nx - 1, Math.floor((bx - x0) / C)); i++)
        if (pip(x0 + (i + 0.5) * C, z0 + (j + 0.5) * C, poly)) L[j * nx + i] = 0;
  }
  return (x, z) => {
    const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C);
    return i >= 0 && j >= 0 && i < nx && j < nz ? L[j * nx + i] / 100 : 0;
  };
}

/**
 * opts: name, zone [[x, z]...], field(x, z) -> m (>= 0, 0 outside the zone), drapeField (visual; default field),
 *       region(x, z) -> int (optional: crease refinement), exclude (RegExp on module name), maxEdge, fine, clip,
 *       edgeD, edgeBand (see (a) below), bigMeshes (move meshes > 800 m too), layers (walkable floor follows the paving
 *       height), layerSkip [poly]
 * returns an info object (stats filled in on the first frame); also pushed to ctx.terrainDrapes
 */
export function installTerrainDrape(ctx, { name, zone, field, drapeField = field, region = null, exclude = /^$/, maxEdge = 1.5, fine = 0.08,
  clip = 0.1, edgeD = 0.06, edgeBand = 1.5, bigMeshes = true, layers = true, layerSkip = [] }) {
  const info = { name, stats: null };
  if (!zone || zone.length < 3) return info;
  const ti0 = performance.now();
  (ctx.terrainDrapes = ctx.terrainDrapes || []).push(info);
  const inZone = rasterMask(zone);
  const [zx0, zz0, zx1, zz1] = inZone.bb;
  // ---------------------------------------------------------------- walkable, ground offset
  // pit floor = field + the original ground layer's height there (sidewalk / curb tops, sampled once from the flat
  // ground meshes already in the scene; 0.03 elsewhere), so feet stand on the draped paving. layerSkip: polygons where
  // the floor stays field + 0.03 (a site solid replaces the paving there).
  const t0l = performance.now();
  const layerY = layers ? sampleLayers(ctx, inZone, exclude, layerSkip) : null;
  info.layerMs = Math.round(performance.now() - t0l);
  ctx.walkable.addPit(zone, layerY ? (x, z) => field(x, z) + Math.max(0.03, layerY(x, z)) : (x, z) => field(x, z) + 0.03);
  info.floorAt = (x, z) => (layerY ? Math.max(0.03, layerY(x, z)) : 0.03);
  chainGroundOffset(ctx, (x, z) => (x < zx0 || x > zx1 || z < zz0 || z > zz1 ? 0 : field(x, z)));
  info.installMs = Math.round(performance.now() - ti0);   // build-time part (masks, paving raster, pit, offset)
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('noterrain')) return info;

  let done = false;
  ctx.onUpdate(() => {
    if (done) return;
    done = true;
    try { run(); } catch (e) { console.error(`[terrain-drape ${name}]`, e); }
  });
  const pairs = [];   // [copy, source] for visibility / material mirroring
  ctx.onUpdate(() => {
    for (let k = 0; k < pairs.length; k++) {
      const [c, s] = pairs[k];
      let vis = true;
      for (let p = s; p; p = p.parent) if (!p.visible) { vis = false; break; }
      c.visible = vis;
      if (c.material !== s.material) c.material = s.material;
    }
  });

  function run() {
    const { THREE, scene } = ctx;
    const t0 = performance.now();
    // phase timings (ms) for the log / info.stats.prof
    const prof = { matrices: 0, classify: 0, flatScan: 0, flatSplit: 0, flatGeom: 0, inst: 0, verts: 0, pits: 0, sky: 0, srcTris: 0, candTris: 0, instN: 0, vertN: 0 };
    let tp = t0, profOn = true;
    const lap = (k) => { const t = performance.now(); prof[k] += t - tp; tp = t; };
    scene.updateMatrixWorld(true);
    lap('matrices');
    const out = new THREE.Group(); out.name = 'pit_' + name; out.userData.pit = true; out.userData.module = 'pit_' + name;
    const bb = new THREE.Box3(), v = new THREE.Vector3(), nv = new THREE.Vector3(), inv = new THREE.Matrix4(), n3 = new THREE.Matrix3(), nm = new THREE.Matrix3();
    const stats = { flat: 0, fixed: 0, tris: 0, edgeTris: 0, fineTris: 0, meshesOut: 0, moved: 0, meshes: 0, inst: 0, ms: 0, mods: {}, list: [] };
    const flats = [], talls = [];
    // flats: overlapping the zone's bbox (the engine cuts them: pit bbox test) and within edgeBand of the zone
    const inCut = fineMask(zone, clip), EB = edgeBand;
    let px0 = 1e9, pz0 = 1e9, px1 = -1e9, pz1 = -1e9;
    for (const [x, z] of zone) { px0 = Math.min(px0, x); pz0 = Math.min(pz0, z); px1 = Math.max(px1, x); pz1 = Math.max(pz1, z); }
    for (const top of scene.children) {
      const mod = top.userData.module || top.name || '';
      if (SKIP_TOP.has(mod) || SKIP_TOP.has(top.name) || top.userData.pit || /^pit_/i.test(top.name || '')) continue;
      const fixed = EXCL_TOP.has(mod) || EXCL_TOP.has(top.name) || exclude.test(mod), glb = !!top.userData.glb;
      const classify = (o) => {
        if (o.isInstancedMesh) {
          if (fixed) return;
          if (!glb) { talls.push([o, mod]); return; }   // tracked whatever its box: instances are tested one by one
          o.computeBoundingBox(); bb.copy(o.boundingBox);
        } else {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          bb.copy(o.geometry.boundingBox);
        }
        bb.applyMatrix4(o.matrixWorld);
        const off = bb.isEmpty() || bb.max.x < zx0 || bb.min.x > zx1 || bb.max.z < zz0 || bb.min.z > zz1 || !inZone.any(bb.min.x, bb.min.z, bb.max.x, bb.max.z);
        if (!o.isInstancedMesh && !bb.isEmpty() && bb.max.y < 0.3) {
          if (!(bb.max.x < px0 || bb.min.x > px1 || bb.max.z < pz0 || bb.min.z > pz1) && inCut.state(bb.min.x - EB, bb.min.z - EB, bb.max.x + EB, bb.max.z + EB)) flats.push([o, fixed, mod]);
          return;
        }
        if (fixed || (off && glb)) return;   // GLB modules are static: only what is in the zone now
        talls.push([o, mod]);                // the rest is tracked: moved now if in the zone, re-checked when it changes
      };
      walkMeshes(top, (o) => { if (o.geometry && o.geometry.attributes.position && !o.isSkinnedMesh) classify(o); });
    }

    lap('classify');
    // slope of the drape field, one-sided where a region change (crease) is within reach
    const E = 0.2;
    const grad = (x, z, r, c, out2) => {   // r = region(x, z), c = drapeField(x, z)
      for (let a = 0; a < 2; a++) {
        const xa = a ? x : x - E, za = a ? z - E : z, xb = a ? x : x + E, zb = a ? z + E : z;
        const fa = drapeField(xa, za), fb = drapeField(xb, zb);
        const ra = region ? region(xa, za) : 0, rb = region ? region(xb, zb) : 0;
        out2[a] = ra === r && rb === r ? (fb - fa) / (2 * E) : ra === r ? (c - fa) / E : rb === r ? (fb - c) / E : 0;
      }
      return c;
    };
    const g2 = [0, 0];
    // drapeField / region / slope per vertex position, computed once (exact x, z keys: split vertices are shared by
    // up to ~6 triangles and by the copies of different layers)
    const fc = xzCache((V, o, x, z) => { V[o] = drapeField(x, z); V[o + 1] = region ? region(x, z) : 0; V[o + 2] = NaN; V[o + 3] = NaN; });
    let WX = new Float64Array(0), WZ = new Float64Array(0);   // world x / z of a source mesh's vertices (reused)
    // band bbox, a cheap pre-test that never rejects what inCut.state() below would keep (its cells reach half a cell
    // past the polygon's box)
    const BX0 = px0 - EB - 2 * clip, BX1 = px1 + EB + 2 * clip, BZ0 = pz0 - EB - 2 * clip, BZ1 = pz1 + EB + 2 * clip;

    // (a) flat layers: split, displace, redraw. Triangles wholly inside the zone (raster of `clip` m) are drawn as is.
    // Triangles on its outline and in a band `edgeBand` m around it that the field moves by <= edgeD m are drawn
    // with stencil test Equal 1 (the engine's pit mask), i.e. exactly where the originals are cut (NotEqual 1): the
    // seam is the mask edge to the pixel, and the band fills the pixels where a layer above grade (sidewalk 0.15 m)
    // is seen through the mask outline at a low angle. Outline triangles moved more (a crease within reach) are split
    // down to `clip` and drawn as is (<= ~clip past the outline, inside the SITE walls).
    const MAXE2 = maxEdge * maxEdge, FINE2 = fine * fine, CLIP2 = clip * clip;
    const sst = [];
    const eqBefore = (r, s, c, g, m) => {
      sst.push(m.stencilWrite, m.stencilFunc, m.stencilRef, m.stencilFail, m.stencilZFail, m.stencilZPass);
      m.stencilWrite = true; m.stencilFunc = THREE.EqualStencilFunc; m.stencilRef = 1;
      m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp;
    };
    const eqAfter = (r, s, c, g, m) => {
      if (sst.length >= 6) [m.stencilWrite, m.stencilFunc, m.stencilRef, m.stencilFail, m.stencilZFail, m.stencilZPass] = sst.splice(-6, 6);
    };
    // perf pass (?perfband=0 = the two above): the same stack as indices into one array, no per-draw garbage
    let sp = 0;
    const eqBeforeF = (r, s, c, g, m) => {
      sst[sp] = m.stencilWrite; sst[sp + 1] = m.stencilFunc; sst[sp + 2] = m.stencilRef;
      sst[sp + 3] = m.stencilFail; sst[sp + 4] = m.stencilZFail; sst[sp + 5] = m.stencilZPass; sp += 6;
      m.stencilWrite = true; m.stencilFunc = THREE.EqualStencilFunc; m.stencilRef = 1;
      m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp;
    };
    const eqAfterF = (r, s, c, g, m) => {
      if (sp >= 6) {
        sp -= 6;
        m.stencilWrite = sst[sp]; m.stencilFunc = sst[sp + 1]; m.stencilRef = sst[sp + 2];
        m.stencilFail = sst[sp + 3]; m.stencilZFail = sst[sp + 4]; m.stencilZPass = sst[sp + 5];
      }
    };
    for (const [o, fixed, mod] of flats) {
      lap('flatGeom');
      const g0 = o.geometry, g = g0, idx = g.index ? g.index.array : null;
      const names = Object.keys(g.attributes).filter((k) => k !== 'position' && k !== 'normal');
      const P = g.attributes.position, N = g.attributes.normal, mw = o.matrixWorld, me = mw.elements;
      nm.getNormalMatrix(mw);
      const nV = P.count, nI = idx ? idx.length : nV;
      if (WX.length < nV) { WX = new Float64Array(nV); WZ = new Float64Array(nV); }
      if (!P.isInterleavedBufferAttribute && P.array instanceof Float32Array) worldXZ(P.array, nV, me, WX, WZ);
      else for (let i = 0; i < nV; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); WX[i] = v.x; WZ[i] = v.z; }
      const attrs = names.map((k) => g.attributes[k]), sizes = attrs.map((A) => A.itemSize);
      const newOut = () => ({ pos: fbuf(), nrm: N ? fbuf() : null, att: names.map(() => fbuf()), groups: [] });
      const outI = newOut(), outE = newOut();
      const groups = g0.groups && g0.groups.length && Array.isArray(o.material) ? g0.groups : [{ start: 0, count: nI, materialIndex: 0 }];
      const vert = (i) => {
        v.fromBufferAttribute(P, i).applyMatrix4(mw);
        const x = v.x, y = v.y, z = v.z;
        let r = 0, d = 0, e = -1, nx = 0, ny = 0, nz = 0;
        if (!fixed) { e = fc.get(x, z); const V = fc.V(); r = !region ? 0 : V[e * 4 + 1]; d = V[e * 4]; }
        if (N) { nv.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nx = nv.x; ny = nv.y; nz = nv.z; }
        const at = [];   // every other attribute, concatenated in `names` order
        for (let k = 0; k < names.length; k++) { const A = attrs[k]; for (let c = 0; c < A.itemSize; c++) at.push(A[GET[c]](i)); }
        return { x, y, z, nx, ny, nz, r, d, e, at };
      };
      const mid = (a, b) => {
        const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2;
        let r = 0, d = 0, e = -1, nx = 0, ny = 0, nz = 0;
        if (!fixed) { e = fc.get(x, z); const V = fc.V(); r = !region ? 0 : V[e * 4 + 1]; d = V[e * 4]; }
        if (N) { const sx = a.nx + b.nx, sy = a.ny + b.ny, sz = a.nz + b.nz, L = Math.hypot(sx, sy, sz) || 1; nx = sx / L; ny = sy / L; nz = sz / L; }
        const at = [], A = a.at, B = b.at;
        for (let c = 0; c < A.length; c++) at.push((A[c] + B[c]) / 2);
        return { x, y, z, nx, ny, nz, r, d, e, at };
      };
      let fineHere = 0;
      const emit = (A, a, b, c, isFine) => {
        for (let t = 0; t < 3; t++) {
          const q = t === 0 ? a : t === 1 ? b : c;
          const B = A.pos; fgrow(B, 3); B.a[B.n++] = q.x; B.a[B.n++] = q.y + q.d; B.a[B.n++] = q.z;
          if (N) {
            let x = q.nx, y = q.ny, z = q.nz;
            if (!fixed && Math.abs(y) > 1e-3) {
              const V = fc.V(), o4 = q.e * 4;
              if (V[o4 + 2] !== V[o4 + 2]) { grad(q.x, q.z, q.r, q.d, g2); V[o4 + 2] = g2[0]; V[o4 + 3] = g2[1]; }
              x -= V[o4 + 2] * y; z -= V[o4 + 3] * y; const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L;
            }
            const C = A.nrm; fgrow(C, 3); C.a[C.n++] = x; C.a[C.n++] = y; C.a[C.n++] = z;
          }
          for (let k = 0, o = 0; k < names.length; k++) { const D = A.att[k], sz = sizes[k]; fgrow(D, sz); for (let cc = 0; cc < sz; cc++) D.a[D.n++] = q.at[o++]; }
        }
        if (isFine) fineHere++;
      };
      const split = (a, b, c, depth) => {
        const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
        if (inCut.state(x0 - EB, z0 - EB, x1 + EB, z1 + EB) === 0) return;   // farther than the band
        const st = inCut.state(x0, z0, x1, z1);
        const ab = (a.x - b.x) ** 2 + (a.z - b.z) ** 2, bc = (b.x - c.x) ** 2 + (b.z - c.z) ** 2, ca = (c.x - a.x) ** 2 + (c.z - a.z) ** 2, mx = Math.max(ab, bc, ca);
        const dmax = Math.max(a.d, b.d, c.d);
        const straddle = !fixed && (a.r !== b.r || b.r !== c.r) && dmax - Math.min(a.d, b.d, c.d) > 0.01;
        if (st === 1) { if ((mx <= MAXE2 && !(straddle && mx > FINE2)) || depth > 44) { emit(outI, a, b, c, straddle); return; } }
        else if (dmax <= edgeD && !straddle) { if (mx <= MAXE2 || depth > 44) { emit(outE, a, b, c, false); return; } }
        else if (st === 0) return;   // moved, but outside the zone: inside a SITE wall / the stair solid
        else if ((mx <= CLIP2 && !(straddle && mx > FINE2)) || depth > 44) { emit(outI, a, b, c, straddle); return; }
        if (mx === ab) { const m = mid(a, b); split(a, m, c, depth + 1); split(m, b, c, depth + 1); }
        else if (mx === bc) { const m = mid(b, c); split(a, b, m, depth + 1); split(a, m, c, depth + 1); }
        else { const m = mid(c, a); split(a, b, m, depth + 1); split(m, b, c, depth + 1); }
      };
      for (const gr of groups) {
        const i0 = outI.pos.n / 3, e0 = outE.pos.n / 3;
        const end = Math.min(nI, gr.start + gr.count);
        prof.srcTris += Math.max(0, Math.floor((end - gr.start) / 3));
        prof.candTris += scanTris(idx, gr.start, end, WX, WZ, BX0, BX1, BZ0, BZ1, EB, inCut.state, (ia, ib, ic) => {
          const ts = performance.now();
          split(vert(ia), vert(ib), vert(ic), 0);
          prof.flatSplit += performance.now() - ts;
        });
        const i1 = outI.pos.n / 3, e1 = outE.pos.n / 3;
        if (i1 > i0) outI.groups.push({ start: i0, count: i1 - i0, materialIndex: gr.materialIndex });
        if (e1 > e0) outE.groups.push({ start: e0, count: e1 - e0, materialIndex: gr.materialIndex });
      }
      lap('flatScan');
      if (!outI.pos.n && !outE.pos.n) continue;
      for (const A of [outI, outE]) {
        if (!A.pos.n) continue;
        const ng = new THREE.BufferGeometry();
        ng.setAttribute('position', new THREE.BufferAttribute(A.pos.a.slice(0, A.pos.n), 3));
        if (N) ng.setAttribute('normal', new THREE.BufferAttribute(A.nrm.a.slice(0, A.nrm.n), 3));
        names.forEach((k, j) => { const S = g0.attributes[k]; ng.setAttribute(k, new THREE.BufferAttribute(A.att[j].a.slice(0, A.att[j].n), sizes[j], S.normalized)); });
        if (Array.isArray(o.material)) for (const gr of A.groups) ng.addGroup(gr.start, gr.count, gr.materialIndex);
        ng.computeBoundingBox(); ng.computeBoundingSphere();
        const m = new THREE.Mesh(ng, o.material);
        m.name = `pit_${name}:${o.name || 'flat'}${A === outE ? ':edge' : ''}`;
        m.receiveShadow = o.receiveShadow; m.castShadow = false; m.renderOrder = o.renderOrder;
        m.userData.pit = true; m.userData.drapeFrom = o.name; m.userData.drapeModule = mod;
        if (A === outE) { m.onBeforeRender = FAST_BOUNDS ? eqBeforeF : eqBefore; m.onAfterRender = FAST_BOUNDS ? eqAfterF : eqAfter; m.userData.drapeEdge = true; }
        out.add(m); pairs.push([m, o]);
        stats[A === outE ? 'edgeTris' : 'tris'] += A.pos.n / 9; stats.meshesOut++;
      }
      stats[fixed ? 'fixed' : 'flat']++; stats.fineTris += fineHere;
      (stats.mods[mod] = stats.mods[mod] || { flat: 0, tall: 0 }).flat++;
    }

    // (b) everything else in the zone follows the field: vertices / instance origins. Tracked meshes are re-checked
    // every frame after every module's own per-frame code (the watcher is registered while the updaters run, so it
    // lands last): streetscape's LOD bands rewrite tree / lamp instance matrices and signals-signs rebuilds its
    // geometry from source data as the player moves; new geometry / rewritten instances are moved again.
    const dl = new THREE.Vector3(), displaced = new WeakSet();
    const moveMesh = (o, clone) => {
      const G0 = o.geometry;
      if (!G0 || !G0.attributes.position || displaced.has(G0)) return 0;
      if (!G0.boundingBox) geoBounds(G0, true, false);
      bb.copy(G0.boundingBox).applyMatrix4(o.matrixWorld);
      if (bb.isEmpty() || bb.max.x < zx0 || bb.min.x > zx1 || bb.max.z < zz0 || bb.min.z > zz1 || !inZone.any(bb.min.x, bb.min.z, bb.max.x, bb.max.z)) return 0;
      if (!bigMeshes && (bb.max.x - bb.min.x > 800 || bb.max.z - bb.min.z > 800)) return 0;
      const P = G0.attributes.position, mw = o.matrixWorld;
      if (profOn) prof.vertN += P.count;
      inv.copy(mw).invert(); n3.setFromMatrix4(inv);
      let G = null, k = 0, FQ = null;
      const R = !P.isInterleavedBufferAttribute && P.array instanceof Float32Array ? P.array : null, me = mw.elements, ne = n3.elements;
      for (let i = 0; i < P.count; i++) {
        let x, z;
        if (R) {
          const j = i * 3, px = R[j], py = R[j + 1], pz = R[j + 2], w = 1 / (me[3] * px + me[7] * py + me[11] * pz + me[15]);
          x = (me[0] * px + me[4] * py + me[8] * pz + me[12]) * w; z = (me[2] * px + me[6] * py + me[10] * pz + me[14]) * w;
        } else { v.fromBufferAttribute(P, i).applyMatrix4(mw); x = v.x; z = v.z; }
        if (x < zx0 || x > zx1 || z < zz0 || z > zz1) continue;
        const d = field(x, z); if (d < 1e-3) continue;
        if (!G) {
          // static meshes: a private copy (geometry may be shared); quantized GLB positions (KHR_mesh_quantization:
          // uint16, often interleaved) are rewritten as float (see ez-drape: a moved vertex wraps the integer range)
          G = clone ? G0.clone() : G0;
          const QP = G.attributes.position;
          if (!(QP.array instanceof Float32Array) || QP.isInterleavedBufferAttribute) {
            const f = new Float32Array(QP.count * 3);
            for (let j = 0; j < QP.count; j++) { f[j * 3] = QP.getX(j); f[j * 3 + 1] = QP.getY(j); f[j * 3 + 2] = QP.getZ(j); }
            G.setAttribute('position', new THREE.Float32BufferAttribute(f, 3));
          }
          if (G !== G0) o.geometry = G;
          const QP2 = G.attributes.position; // perf pass: a plain float xyz array is written directly (below)
          if (FAST_BOUNDS && !QP2.isInterleavedBufferAttribute && !QP2.normalized && QP2.itemSize === 3 && QP2.array instanceof Float32Array) FQ = QP2.array;
        }
        if (FQ) { // dl.set(0, d, 0).applyMatrix3(n3) and Q.setXYZ(i, Q.getX(i) + dl.x, ...): same arithmetic, no objects
          const j = i * 3, ex = ne[0] * 0 + ne[3] * d + ne[6] * 0, ey = ne[1] * 0 + ne[4] * d + ne[7] * 0, ez = ne[2] * 0 + ne[5] * d + ne[8] * 0;
          FQ[j] = FQ[j] + ex; FQ[j + 1] = FQ[j + 1] + ey; FQ[j + 2] = FQ[j + 2] + ez; k++;
          continue;
        }
        dl.set(0, d, 0).applyMatrix3(n3);
        const Q = G.attributes.position; Q.setXYZ(i, Q.getX(i) + dl.x, Q.getY(i) + dl.y, Q.getZ(i) + dl.z); k++;
      }
      if (G) { G.attributes.position.needsUpdate = true; geoBounds(G); displaced.add(G); }
      return k;
    };
    // instances: the last origin written per slot is remembered, so only rewritten slots move again
    const moveInst = (o, r) => {
      const A = o.instanceMatrix.array, cap = A.length / 16, n = Math.min(o.count, cap), e = o.matrixWorld.elements;
      if (profOn) prof.instN += n;
      if (!r.lx || r.lx.length < cap) { r.lx = new Float32Array(cap).fill(NaN); r.ly = new Float32Array(cap).fill(NaN); r.lz = new Float32Array(cap).fill(NaN); }
      let k = 0;
      for (let i = 0; i < n; i++) {
        const b = i * 16, lx = A[b + 12], ly = A[b + 13], lz = A[b + 14];
        if (lx === r.lx[i] && ly === r.ly[i] && lz === r.lz[i]) continue;
        const x = e[0] * lx + e[4] * ly + e[8] * lz + e[12], z = e[2] * lx + e[6] * ly + e[10] * lz + e[14];
        if (x >= zx0 && x <= zx1 && z >= zz0 && z <= zz1) {
          const d = field(x, z);
          // world y shift -> instance space (parent transform is a translation / uniform scale in practice)
          if (d >= 1e-3) { A[b + 13] = ly + d / (e[5] || 1); k++; }
        }
        r.lx[i] = lx; r.ly[i] = A[b + 13]; r.lz[i] = lz;
      }
      if (k) { o.instanceMatrix.needsUpdate = true; if (o.boundingBox) instBox(o); instSphere(o); }
      r.ver = o.instanceMatrix.version;
      return k;
    };
    lap('flatGeom');
    const recs = [];
    for (const [o, mod] of talls) {
      const r = { o, mod, g: null, ver: -1 };
      const k = o.isInstancedMesh ? moveInst(o, r) : moveMesh(o, true);
      lap(o.isInstancedMesh ? 'inst' : 'verts');
      r.g = o.geometry;
      if (k) {
        if (o.isInstancedMesh) stats.inst += k; else stats.moved += k;
        stats.meshes++; (stats.mods[mod] = stats.mods[mod] || { flat: 0, tall: 0 }).tall++;
        stats.list.push(`${mod}:${o.name} ${k}${o.isInstancedMesh ? ' inst' : ''}`);
      }
      recs.push(r);
    }
    stats.tracked = recs.length; stats.late = 0;
    ctx.onUpdate(() => {
      for (let i = 0; i < recs.length; i++) {
        const r = recs[i], o = r.o;
        if (o.isInstancedMesh) { if (o.instanceMatrix.version !== r.ver) stats.late += moveInst(o, r); }
        else if (o.geometry !== r.g) { stats.late += moveMesh(o, false); r.g = o.geometry; }
      }
    });

    scene.add(out);
    if (ctx.pits) ctx.pits.add(zone);
    lap('pits');
    // sky visibility: only if it was already baked and covers the zone (on the first frame the engine bakes after this)
    const sv = ctx.skyVis && ctx.skyVis.sv;
    if (sv && sv.baked && sv.box && !(sv.box.maxX < zx0 || sv.box.minX > zx1 || sv.box.maxZ < zz0 || sv.box.minZ > zz1)) try { ctx.skyVis.rebake(); } catch (e) { /* ignore */ }
    lap('sky'); profOn = false;
    prof.flatScan -= prof.flatSplit;
    for (const k in prof) prof[k] = Math.round(prof[k] * 10) / 10;
    stats.prof = prof;
    stats.tris = Math.round(stats.tris); stats.edgeTris = Math.round(stats.edgeTris); stats.ms = Math.round(performance.now() - t0);
    info.stats = stats;
    console.log(`[terrain-drape ${name}] flat ${stats.flat} + fixed ${stats.fixed} -> ${stats.meshesOut} meshes (${stats.tris} + ${stats.edgeTris} edge tris, ${stats.fineTris} crease), moved ${stats.moved} verts / ${stats.inst} instances in ${stats.meshes} meshes (${stats.tracked} tracked), ${stats.ms} ms (+ install ${info.installMs} ms, layers ${info.layerMs} of it) ${JSON.stringify(prof)}`);
  }
  return info;
}
