// Turns generator output into three.js objects: one plant (preview) or a whole planted scene batched into a handful of
// draw calls (one merged mesh per wood material + one InstancedMesh per leaf-card / blade / flower material).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getMaterials } from './materials.js';
import { sharedGeometries } from './geom.js';

function woodMaterial(kind) {
  const M = getMaterials();
  return kind === 'core' ? M.core : kind === 'mulch' ? M.mulch : M.bark[kind] || M.bark.oak;
}

function instanced(geo, mat, set, crown, castShadow = true) {
  const g = geo.clone();
  if (crown) g.setAttribute('aCrownN', new THREE.InstancedBufferAttribute(set.n, 3));
  const im = new THREE.InstancedMesh(g, mat, set.count);
  im.instanceMatrix.array.set(set.m);
  im.instanceMatrix.needsUpdate = true;
  im.instanceColor = new THREE.InstancedBufferAttribute(set.c, 3);
  im.castShadow = castShadow; im.receiveShadow = true;
  im.frustumCulled = false; // instances spread beyond the base geometry's bounds
  return im;
}

/** single plant -> Group (plant-local coordinates) */
export function plantToObject(plant, opts = {}) {
  const M = getMaterials(), G = sharedGeometries();
  const grp = new THREE.Group();
  for (const w of plant.wood || []) {
    if (!w.geo) continue;
    const m = new THREE.Mesh(w.geo, woodMaterial(w.kind));
    m.castShadow = w.kind !== 'mulch'; m.receiveShadow = true;
    grp.add(m);
  }
  for (const c of plant.cards || []) if (c.count) grp.add(instanced(G.card, M.cards[c.kind], c, true));
  if (plant.blades?.count) grp.add(instanced(G.blade, M.blade, plant.blades, false, opts.grassShadow !== false));
  if (plant.flowers?.count) grp.add(instanced(G.flower, M.flower, plant.flowers, false, opts.grassShadow !== false));
  return grp;
}

export function disposeObject(o) {
  o.traverse((c) => { if (c.isInstancedMesh) c.geometry.dispose(); else if (c.isMesh && c.userData.ownGeo) c.geometry.dispose(); });
}

/** items: [{ plant, matrix: Matrix4 }] -> Group of batched meshes (world coordinates) */
export function batchPlants(items) {
  const M = getMaterials(), G = sharedGeometries();
  const wood = new Map(), sets = new Map();
  const nm = new THREE.Matrix3(), tmp = new THREE.Matrix4(), cn = new THREE.Vector3();
  const addSet = (key, set, matrix, withN) => {
    if (!set || !set.count) return;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push({ set, matrix, withN });
  };
  for (const { plant, matrix } of items) {
    for (const w of plant.wood || []) {
      if (!w.geo) continue;
      const g = w.geo.clone().applyMatrix4(matrix);
      if (!wood.has(w.kind)) wood.set(w.kind, []);
      wood.get(w.kind).push(g);
    }
    for (const c of plant.cards || []) addSet('card:' + c.kind, c, matrix, true);
    addSet('blade', plant.blades, matrix, false);
    addSet('flower', plant.flowers, matrix, false);
  }
  const grp = new THREE.Group();
  for (const [kind, list] of wood) {
    const g = mergeGeometries(list, false);
    for (const l of list) l.dispose();
    const m = new THREE.Mesh(g, woodMaterial(kind)); m.castShadow = kind !== 'mulch'; m.receiveShadow = true; m.userData.ownGeo = true;
    grp.add(m);
  }
  for (const [key, list] of sets) {
    let n = 0; for (const l of list) n += l.set.count;
    const out = { m: new Float32Array(n * 16), c: new Float32Array(n * 3), n: new Float32Array(n * 3), count: n };
    let o = 0;
    for (const { set, matrix, withN } of list) {
      nm.getNormalMatrix(matrix);
      for (let i = 0; i < set.count; i++, o++) {
        tmp.fromArray(set.m, i * 16).premultiply(matrix);
        tmp.toArray(out.m, o * 16);
        out.c[o * 3] = set.c[i * 3]; out.c[o * 3 + 1] = set.c[i * 3 + 1]; out.c[o * 3 + 2] = set.c[i * 3 + 2];
        if (withN) { cn.fromArray(set.n, i * 3).applyMatrix3(nm); cn.toArray(out.n, o * 3); }
      }
    }
    let im;
    if (key.startsWith('card:')) im = instanced(G.card, M.cards[key.slice(5)], out, true);
    else if (key === 'blade') im = instanced(G.blade, M.blade, out, false, false);
    else im = instanced(G.flower, M.flower, out, false, false);
    grp.add(im);
  }
  return grp;
}
