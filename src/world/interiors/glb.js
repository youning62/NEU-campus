// Lane B: load a Blender-exported interior GLB (embedded as base64) into an interior group.
// Visible meshes are merged per material (draw-call budget); COL_/WALK_/STAIR_ helpers become
// colliders / walkable surfaces (see research/interiors/tools/bkit.py for the naming convention).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from '../../core/util.js';

function b64ToBuffer(b64) {
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8.buffer;
}

function obb(mesh) {
  // oriented bbox in XZ (rotation about Y only) + y range, in world space
  mesh.geometry.computeBoundingBox();
  const bb = mesh.geometry.boundingBox;
  const m = mesh.matrixWorld;
  const corners = [];
  for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) corners.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
  const ax = new THREE.Vector3(1, 0, 0).transformDirection(m);
  const rotY = Math.atan2(-ax.z, ax.x);
  const c = new THREE.Vector3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).applyMatrix4(m);
  const s = new THREE.Vector3(); m.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
  const w = (bb.max.x - bb.min.x) * s.x, d = (bb.max.z - bb.min.z) * s.z;
  const ys = corners.map((p) => p.y);
  return { x: c.x, z: c.z, w, d, rotY, y0: Math.min(...ys), y1: Math.max(...ys) };
}

function rectPoly({ x, z, w, d, rotY }) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
}

/** @returns {Promise<{meshes:number, colliders:number, walkables:number}>} */
export async function loadInteriorGLB(ctx, group, b64, { nightEmissive = true } = {}) {
  const gltf = await new GLTFLoader().parseAsync(b64ToBuffer(b64), '');
  gltf.scene.updateMatrixWorld(true);
  const buckets = new Map();
  let nCol = 0, nWalk = 0;
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.name || '';
    if (name.startsWith('COL_')) { const b = obb(o); ctx.colliders.addBox(b.x, b.z, b.w, b.d, b.rotY, b.y0, b.y1); nCol++; return; }
    if (name.startsWith('WALK_')) { const b = obb(o); ctx.walkable.addFlat(rectPoly(b), b.y1); nWalk++; return; }
    if (name.startsWith('STAIR_')) {
      const b = obb(o); const c = Math.cos(b.rotY), s = Math.sin(b.rotY);
      ctx.walkable.addFn(rectPoly(b), (x, z) => {
        const u = (x - b.x) * c - (z - b.z) * s; // local +X coordinate
        const t = Math.min(1, Math.max(0, u / b.w + 0.5));
        return b.y0 + t * (b.y1 - b.y0);
      });
      nWalk++; return;
    }
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const geo = g.index ? g.toNonIndexed() : g;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const key = mats[0];
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(geo);
  });
  const emissive = [];
  for (const [mat, geoms] of buckets) {
    const mesh = new THREE.Mesh(mergeGeometries(geoms, false), mat);
    mesh.receiveShadow = true;
    mesh.castShadow = !mat.transparent;
    mesh.name = `interior:${mat.name}`;
    group.add(mesh);
    if (mat.emissive && mat.emissive.getHex() !== 0) emissive.push(mat);
  }
  // emissive (lights, signs) default on; brighter at night
  if (nightEmissive && emissive.length) {
    ctx.time?.onChange?.((t) => { for (const m of emissive) m.emissiveIntensity = 1 + 0.6 * (t.night || 0); });
  }
  return { meshes: buckets.size, colliders: nCol, walkables: nWalk };
}
