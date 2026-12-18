// Streetscape prop GLBs (Blender source: assets/blender/props/<name>.blend -> assets/glb/props/<name>.glb).
// Owned by the streetscape lead; read-only for sub-agents. One prop type = one GLB; placement stays data-driven in JS.
//
//   import lampGlb from '../../../../assets/glb/props/boston-lamp.glb';   // esbuild binary loader -> Uint8Array
//   const P = await loadProp(ctx, lampGlb);
//   placeProp(ctx, S, P, items, { name: 'lamp', rMax: 250, farMax: 900 });  // items: [{x,y,z,ry,s?,col?}]
//
// Blender conventions for props:
// - Model at the origin, standing on Z = 0, "front" facing −Y in Blender (= +z in game, i.e. ry = 0 faces south).
// - Optional far LOD: objects whose name starts with `LOD1` (simplified) are used beyond rMax up to farMax;
//   everything else is the near model. Objects named `COLLIDER…` are skipped (colliders are added in JS).
// - Materials: Principled BSDF; keep them few (each material = one instanced draw call per LOD band).
//   Night glow: material name `lamp…` (on at night), as for buildings.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { addGLB } from '../lib/glb.js';
import { Banded } from './inst.js';

const cache = new Map();

/** de-quantise every attribute to Float32 (meshopt / KHR_mesh_quantization) */
function toFloat(g) {
  const out = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') continue;
    const n = a.count, s = a.itemSize, arr = new Float32Array(n * s);
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) arr[i * s + j] = a.getComponent ? a.getComponent(i, j) : a.array[i * s + j];
    out.setAttribute(k, new THREE.BufferAttribute(arr, s));
  }
  if (g.index) out.setIndex(Array.from(g.index.array));
  return out;
}

/** Parse a prop GLB once (cached by byte array) -> { near: [{geo, mat}], far: [{geo, mat}] } merged per material. */
export async function loadProp(ctx, bytes) {
  if (cache.has(bytes)) return cache.get(bytes);
  const p = (async () => {
    const tmp = new THREE.Group();
    const root = await addGLB(ctx, bytes, { parent: tmp, shadows: true });
    root.updateMatrixWorld(true);
    const groups = { near: new Map(), far: new Map() };
    root.traverse((o) => {
      if (!o.isMesh) return;
      let nm = '', q = o; while (q && q !== root) { nm = nm || q.name; if (/^(LOD1|COLLIDER)/i.test(q.name)) { nm = q.name; break; } q = q.parent; }
      if (/^COLLIDER/i.test(nm)) return;
      const band = /^LOD1/i.test(nm) ? 'far' : 'near';
      const g = toFloat(o.geometry); g.applyMatrix4(o.matrixWorld);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.length === 1 || !g.groups.length) { const m = mats[0]; (groups[band].get(m) || groups[band].set(m, []).get(m)).push(g); }
      else for (const gr of o.geometry.groups) { // split multi-material meshes (group ranges index the index buffer)
        const m = mats[gr.materialIndex]; const sub = g.index ? g.toNonIndexed() : g;
        const part = new THREE.BufferGeometry();
        for (const [k, a] of Object.entries(sub.attributes)) part.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize));
        (groups[band].get(m) || groups[band].set(m, []).get(m)).push(part);
      }
    });
    const merge = (map) => [...map].map(([mat, gs]) => {
      const keys = ['position', 'normal', 'uv', 'color'].filter((k) => gs.every((g) => g.attributes[k]));
      const norm = gs.map((g) => { const h = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(h.attributes)) if (!keys.includes(k)) h.deleteAttribute(k); return h; });
      const geo = norm.length === 1 ? norm[0] : mergeGeometries(norm);
      geo.computeBoundingSphere();
      return { geo, mat };
    });
    return { near: merge(groups.near), far: merge(groups.far) };
  })();
  cache.set(bytes, p);
  return p;
}

/**
 * Instance a loaded prop at `items` ([{x,y,z,ry,s?,col?}]) with distance bands; registers LOD updaters in S.updaters.
 * Without a LOD1 model the near model is shown up to `rMax` only. Returns the Banded list.
 */
export function placeProp(ctx, S, P, items, { name = 'prop', rMax = 250, farMax = 0, castShadow = true } = {}) {
  const out = [];
  if (!items.length) return out;
  const add = (geo, mat, o) => { const b = new Banded(ctx.scene, geo, mat, items, o); out.push(b); if (o.rMax !== Infinity || o.rMin) S.updaters.push(b); };
  for (const { geo, mat } of P.near) add(geo, mat, { rMax, castShadow, name });
  if (farMax > rMax) for (const { geo, mat } of P.far) add(geo, mat, { rMin: rMax, rMax: farMax, castShadow: false, name: name + 'Far' });
  return out;
}
