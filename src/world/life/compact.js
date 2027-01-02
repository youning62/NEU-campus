// Instance compaction for the life InstancedMeshes (perf: see research/perf/audit.md, "Pipeline fixes").
// The simulation keeps writing fixed per-slot data (a car / person owns slot i for its colour, brake flag, etc.)
// and hides unused slots with graph.js writeHidden (zero 3x3, y = -1000). Previously every slot up to capacity
// was submitted to the GPU. Here the slot arrays stay the "logical" store the simulation writes, and after each
// update the visible slots are packed into separate "render" attributes with mesh.count = number visible, so
// hidden people / cars cost nothing on the GPU. The visible result is identical (same matrices, colours, attrs).
//
//   const pack = createCompactor(meshes);
//   pack.begin();  // logical attributes back on the meshes: simulation code writes them as before
//   ...simulate...
//   pack.end();    // pack visible slots into the render attributes, set mesh.count, upload only that range
import { LEAKFIX } from './graph.js';

export function createCompactor(THREE, meshes) {
  const E = meshes.map((mesh) => {
    const n = mesh.instanceMatrix.count;
    const mk = (a) => { const r = new THREE.InstancedBufferAttribute(new a.array.constructor(a.array.length), a.itemSize, a.normalized); r.setUsage(THREE.DynamicDrawUsage); return r; };
    const e = { mesh, n, L: { matrix: mesh.instanceMatrix, color: mesh.instanceColor, geo: {} }, R: { matrix: mk(mesh.instanceMatrix), color: mesh.instanceColor ? mk(mesh.instanceColor) : null, geo: {} } };
    for (const [k, a] of Object.entries(mesh.geometry.attributes)) if (a.isInstancedBufferAttribute) { e.L.geo[k] = a; e.R.geo[k] = mk(a); }
    e.geoK = Object.keys(e.L.geo); // (leak fix: the key list once, not per frame)
    return e;
  });
  const swap = (e, S) => {
    e.mesh.instanceMatrix = S.matrix;
    if (S.color) e.mesh.instanceColor = S.color;
    for (const k in S.geo) e.mesh.geometry.attributes[k] = S.geo[k];
  };
  return {
    begin() { for (const e of E) swap(e, e.L); },
    end() {
      for (const e of E) {
        const { L, R, mesh } = e;
        const lm = L.matrix.array, rm = R.matrix.array, lc = L.color && L.color.array, rc = R.color && R.color.array;
        const geoK = LEAKFIX ? e.geoK : Object.keys(L.geo);
        let k = 0;
        if (mesh.visible) for (let i = 0; i < e.n; i++) {
          const o = i * 16;
          if (lm[o + 13] === -1000 && lm[o] === 0 && lm[o + 1] === 0 && lm[o + 2] === 0) continue; // writeHidden slot
          const d = k * 16;
          for (let j = 0; j < 16; j++) rm[d + j] = lm[o + j];
          if (lc) { rc[k * 3] = lc[i * 3]; rc[k * 3 + 1] = lc[i * 3 + 1]; rc[k * 3 + 2] = lc[i * 3 + 2]; }
          for (const g of geoK) { const la = L.geo[g], ra = R.geo[g], s = la.itemSize; for (let j = 0; j < s; j++) ra.array[k * s + j] = la.array[i * s + j]; }
          k++;
        }
        mesh.count = k;
        swap(e, R);
        if (k) {
          R.matrix.clearUpdateRanges(); R.matrix.addUpdateRange(0, k * 16); R.matrix.needsUpdate = true;
          if (R.color) { R.color.clearUpdateRanges(); R.color.addUpdateRange(0, k * 3); R.color.needsUpdate = true; }
          for (const g of geoK) { const a = R.geo[g]; a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = true; }
        }
      }
    },
    stats: () => E.map((e) => [e.mesh.name, e.mesh.count, e.n]),
  };
}
