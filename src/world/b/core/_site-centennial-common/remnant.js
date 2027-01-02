// Centennial Common SITE: what the round-1 build drew outside the rebuild region stays exactly as it was. The round-1
// data polygons (_site/data.js cc.paved, cc.lawns) run south of the region edge (z 332.5 .. 374, under and beside the
// Ryder Hall site): there round 1 drew its dark asphalt walk (y 0.058) and lawn curbs (y 0.12), which the ground
// outside the region keeps. So with the site GLB loaded, site-centennial-common.js still runs the round-1 build (its
// colliders muted: every one of them lies inside the region), gives the whole build the surface classes round 1 got
// (applySurfaces, as main.js does for a JS-built site, before anything is cut: the shared site materials leave this
// module tagged exactly as before, for the modules built after it), then keeps only its triangles south of the region
// edge (each triangle clipped exactly at the edge, the same materials, heights and attributes) under the module's name.
// main.js swaps a module's JS-built meshes for its GLB by removing every top-level object that carries the module's
// name, right after build(): the remnant carries NAME + ':outside' until the first frame, then NAME again (the
// material pass that runs before the first frame does not depend on the name; spec.md "Outside the region").

import { buildRound1 } from './round1.js';
import { applySurfaces } from '../../../lib/surfaces.js';

// The region edge here (tools/gate/snell-zones.json zones.region, vertices 55 .. 59), west to east. Over the x range
// of the round-1 geometry (-153.1 .. -42.7) it is x-monotonic with the region north of it (z < edge(x)) and outside
// south of it (research/buildings/site-centennial-common/spec.md: checked against the whole region polygon).
export const REGION_EDGE = [[-157, 332.5], [-78, 332.5], [-66.8, 340], [-48, 335], [-31, 316]];

const MUTED = new Proxy({}, { get: () => () => undefined });   // stands in for ctx.colliders during the round-1 build

const get = (A, i, c) => (c === 0 ? A.getX(i) : c === 1 ? A.getY(i) : c === 2 ? A.getZ(i) : A.getW(i));

/** z of the edge polyline at x (clamped to its ends) */
function edgeZ(E, x) {
  if (x <= E[0][0]) return E[0][1];
  for (let k = 0; k < E.length - 1; k++) {
    const [xa, za] = E[k], [xb, zb] = E[k + 1];
    if (x <= xb) return za + ((zb - za) * (x - xa)) / (xb - xa);
  }
  return E[E.length - 1][1];
}

/** min / max of the edge polyline's z over [x0, x1] */
function edgeRange(E, x0, x1) {
  let lo = Math.min(edgeZ(E, x0), edgeZ(E, x1)), hi = Math.max(edgeZ(E, x0), edgeZ(E, x1));
  for (const [x, z] of E) if (x > x0 && x < x1) { lo = Math.min(lo, z); hi = Math.max(hi, z); }
  return [lo, hi];
}

/** Sutherland-Hodgman step: keep f >= 0 (vertices on the line stay, crossings get interpolated vertices) */
function clipHalf(poly, f, lerp) {
  if (poly.length < 3) return [];
  const d = poly.map(f), out = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length, da = d[i], db = d[j];
    if (da >= 0) out.push(poly[i]);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) out.push(lerp(poly[i], poly[j], da / (da - db)));
  }
  return out;
}

/**
 * The part of a geometry south of the edge polyline E (world plan coordinates through mw): a new non-indexed geometry
 * with every attribute of the original (linearly interpolated at the cuts; normals renormalised) and its groups, or
 * null when nothing is left. Triangles wholly south of the edge are copied as they are, triangles wholly north of it
 * dropped, the rest cut per x strip of the polyline (exact, convex pieces, fan-triangulated in their winding).
 * Triangles reaching past the polyline's ends cannot be classified and are kept whole (counted in `unsure`).
 */
export function clipSouth(THREE, g, mw, E = REGION_EDGE) {
  const names = Object.keys(g.attributes), A = names.map((k) => g.attributes[k]), S = A.map((a) => a.itemSize);
  const off = []; let W = 0;
  for (const s of S) { off.push(W); W += s; }
  const P = g.attributes.position, pOff = off[names.indexOf('position')], nI = names.indexOf('normal');
  if (!P || pOff === undefined) return null;
  const e = mw ? mw.elements : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const idx = g.index, nv = idx ? idx.count : P.count;
  // vertex record: every attribute component, then world x, z
  const vert = (i) => {
    const r = new Float64Array(W + 2);
    for (let a = 0; a < A.length; a++) for (let c = 0; c < S[a]; c++) r[off[a] + c] = get(A[a], i, c);
    const x = r[pOff], y = r[pOff + 1], z = r[pOff + 2];
    r[W] = e[0] * x + e[4] * y + e[8] * z + e[12]; r[W + 1] = e[2] * x + e[6] * y + e[10] * z + e[14];
    return r;
  };
  const lerp = (a, b, t) => {
    const r = new Float64Array(W + 2);
    for (let k = 0; k < W + 2; k++) r[k] = a[k] + (b[k] - a[k]) * t;
    if (nI >= 0 && S[nI] === 3) {
      const o = off[nI], L = Math.hypot(r[o], r[o + 1], r[o + 2]);
      if (L > 1e-9 && Math.abs(L - 1) > 1e-6) { r[o] /= L; r[o + 1] /= L; r[o + 2] /= L; }
    }
    return r;
  };
  const outV = [];
  const area3 = (a, b, c) => {
    const ux = b[pOff] - a[pOff], uy = b[pOff + 1] - a[pOff + 1], uz = b[pOff + 2] - a[pOff + 2];
    const vx = c[pOff] - a[pOff], vy = c[pOff + 1] - a[pOff + 1], vz = c[pOff + 2] - a[pOff + 2];
    return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
  };
  const emit = (poly) => { for (let k = 1; k + 1 < poly.length; k++) if (area3(poly[0], poly[k], poly[k + 1]) > 1e-10) outV.push(poly[0], poly[k], poly[k + 1]); };
  const X0 = E[0][0], X1 = E[E.length - 1][0];
  const groups = g.groups && g.groups.length ? g.groups : [{ start: 0, count: nv, materialIndex: 0 }];
  const gOut = [];
  let whole = 0, cut = 0, dropped = 0, unsure = 0;
  for (const gr of groups) {
    const s0 = outV.length, end = Math.min(nv, gr.start + gr.count);
    for (let t = gr.start; t + 2 < end; t += 3) {
      const tri = [0, 1, 2].map((k) => vert(idx ? idx.getX(t + k) : t + k));
      const tx0 = Math.min(tri[0][W], tri[1][W], tri[2][W]), tx1 = Math.max(tri[0][W], tri[1][W], tri[2][W]);
      const tz0 = Math.min(tri[0][W + 1], tri[1][W + 1], tri[2][W + 1]), tz1 = Math.max(tri[0][W + 1], tri[1][W + 1], tri[2][W + 1]);
      if (tx0 < X0 || tx1 > X1) { emit(tri); unsure++; continue; }
      const [lo, hi] = edgeRange(E, tx0, tx1);
      if (tz0 >= hi) { emit(tri); whole++; continue; }     // wholly south (outside the region)
      if (tz1 <= lo) { dropped++; continue; }              // wholly north (inside)
      const n0 = outV.length;
      for (let k = 0; k < E.length - 1; k++) {
        const [xa, za] = E[k], [xb, zb] = E[k + 1];
        const flat = tx1 - tx0 < 1e-9;                     // a wall along x = const: its one strip
        if (flat ? !(tx0 >= xa && (tx0 < xb || k === E.length - 2)) : (xb <= tx0 || xa >= tx1)) continue;
        let poly = tri;
        if (!flat && xa > tx0) poly = clipHalf(poly, (v) => v[W] - xa, lerp);
        if (!flat && xb < tx1) poly = clipHalf(poly, (v) => xb - v[W], lerp);
        poly = clipHalf(poly, (v) => (v[W + 1] - za) * (xb - xa) - (zb - za) * (v[W] - xa), lerp);
        if (poly.length >= 3) emit(poly);
      }
      if (outV.length > n0) cut++; else dropped++;
    }
    if (outV.length > s0) gOut.push({ start: s0, count: outV.length - s0, materialIndex: gr.materialIndex });
  }
  const stats = { whole, cut, dropped, unsure, tris: outV.length / 3 };
  if (!outV.length) return { geometry: null, stats };
  const out = new THREE.BufferGeometry();
  names.forEach((k, a) => {
    const arr = new Float32Array(outV.length * S[a]);
    for (let v = 0; v < outV.length; v++) for (let c = 0; c < S[a]; c++) arr[v * S[a] + c] = outV[v][off[a] + c];
    out.setAttribute(k, new THREE.BufferAttribute(arr, S[a]));
  });
  if (g.groups && g.groups.length) for (const q of gOut) out.addGroup(q.start, q.count, q.materialIndex);
  out.computeBoundingBox(); out.computeBoundingSphere();
  return { geometry: out, stats };
}

/**
 * Run the round-1 build (colliders muted) and keep what it drew south of the region edge; registers the round-1 oval
 * keep-out and the label as round 1 did. Returns counts for the log.
 */
export function keepRound1Outside(ctx, NAME) {
  const { THREE, scene } = ctx;
  const before = new Set(scene.children), C = ctx.colliders;
  ctx.colliders = MUTED;
  try { buildRound1(ctx); } finally { ctx.colliders = C; }
  const added = scene.children.filter((o) => !before.has(o));
  const st = { objects: added.length, meshes: 0, kept: 0, tris0: 0, tris: 0, whole: 0, cut: 0, unsure: 0 };
  for (const top of added) {
    top.userData.module = NAME + ':outside';
    if (ctx.enhancer) applySurfaces(ctx, top, NAME);   // the whole round-1 build, as main.js tags a JS-built site
    top.updateMatrixWorld(true);
    const drop = [];
    top.traverse((o) => {
      if (!o.isMesh) return;
      st.meshes++;
      if (o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) { drop.push(o); return; }
      const g = o.geometry, r = clipSouth(THREE, g, o.matrixWorld);
      st.tris0 += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (!r || !r.geometry) { drop.push(o); return; }
      o.geometry = r.geometry;
      st.kept++; st.tris += r.stats.tris; st.whole += r.stats.whole; st.cut += r.stats.cut; st.unsure += r.stats.unsure;
    });
    for (const o of drop) if (o.parent) o.parent.remove(o);
  }
  let done = false;
  ctx.onUpdate(() => {
    if (done) return;
    done = true;
    for (const top of added) top.userData.module = NAME;
  });
  return st;
}
