// Seasonal hand-built trees for JS building modules (seasons agent, 2026-12-23; state: src/core/season.js).
// A module hands over its trees (trunk base + crown geometry it already modelled); they become ONE mesh per module with
// the shared bare-tree material (lib/bareTrees.js: vertex colour x procedural twig atlas):
//   [ bare treekit model per tree (trunk, limbs, twig cards; tree-<sp>-bare.glb LOD1) | crown blobs ]
// spring / summer / autumn : whole mesh; crown vertex colours per season and per tree (fresh green + a few blossoming,
//                            dark green, yellow / orange / red mix); the bare limbs sit inside the crowns
// winter                   : drawRange = bare part only (crowns dropped without a material or draw-call change)
// One draw call per module in every season; the crowns no longer share the module's evergreen 'hedge' material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadBare } from './bareTrees.js';
import { getSeason, onSeason } from '../../core/season.js';
import { perfOn } from './perfZones.js';

// perf pass (?perfbare=0 or ?perfpass=0 = off): the shared bare-tree material is also drawn by instanced trees
// (greenery, campusSouth); three re-derives a material's program parameters at every switch between instanced and
// plain meshes (scene and shadow pass). These plain meshes get one clone of it, made here before anything else patches
// materials (the enhancer, weather and age passes key on the name and treat both alike): same parameters, same look.
const PLAIN = perfOn('perfbare');
const plainMats = new WeakMap();
const plainMat = (m) => {
  if (!PLAIN) return m;
  let c = plainMats.get(m);
  if (!c) { c = m.clone(); plainMats.set(m, c); }
  return c;
};

const C = (h) => new THREE.Color(h);
const PAL = {
  spring: [C(0x9cc95a), C(0xa9d062), C(0x8cbd46), C(0xb4d76e)],
  blossom: [C(0xf4c6d3), C(0xf7f1f2), C(0xeea6bb)],
  summer: [C(0x3c5a2e), C(0x456a32), C(0x36532a), C(0x4b6e34)],   // 0x3c5a2e = the former 'hedge' crowns
  autumn: [C(0xe3b52a), C(0xd99a22), C(0xe07a1e), C(0xc9561a), C(0xb3341c), C(0xcf9a2c), C(0x9a6a2a)],
};
const hash = (x, z, k) => { const v = Math.sin((x * 12.9898 + z * 78.233 + k * 37.719) * 0.731) * 43758.5453; return v - Math.floor(v); };

/** crown colour of tree i in season s (linear) */
function crownColor(t, s, out) {
  const r = hash(t.x, t.z, 1), j = 0.88 + hash(t.x, t.z, 2) * 0.24;
  if (s === 'spring') return out.copy(r < (t.blossom ?? 0.15) ? PAL.blossom[Math.floor(hash(t.x, t.z, 3) * 3)] : PAL.spring[Math.floor(hash(t.x, t.z, 4) * 4)]).multiplyScalar(j);
  if (s === 'autumn') return out.copy(PAL.autumn[Math.floor(r * PAL.autumn.length)]).multiplyScalar(j);
  return out.copy(PAL.summer[Math.floor(r * 4)]).multiplyScalar(j);
}

/** LatheGeometry from a fenway-kit style profile [[r, y], ...] at (x, z) (y absolute) */
export function latheCrown(x, z, prof, seg) {
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg);
  g.translate(x, 0, z);
  return g;
}

/**
 * trees: [{ x, y, z, h, w, crowns: [BufferGeometry in world (module parent) coordinates], blossom? }]
 *   x, y, z = trunk base; h, w = height / crown width the bare model is scaled to (a little inside the crowns).
 * opts: { name, module, parent = ctx.scene, sp = 'linden' }
 * The mesh is added when the bare model has loaded (async); returns a promise of it.
 */
export function handTrees(ctx, trees, { name = 'trees', module = '', parent = ctx.scene, sp = 'linden' } = {}) {
  if (!trees.length) return Promise.resolve(null);
  // crown blobs: non-indexed position / normal + white-block uv + per-vertex colour (rewritten per season)
  const crowns = [], owner = [];
  trees.forEach((t, i) => {
    for (const c of t.crowns) {
      const g = (c.index ? c.toNonIndexed() : c); g.computeVertexNormals();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      const n = g.attributes.position.count, uv = new Float32Array(n * 2).fill(0.5);
      for (let k = 0; k < n; k++) uv[k * 2] = 0.75;
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      crowns.push(g); owner.push(i);
    }
  });
  // crowns for the weather (falling leaves / litter, src/core/weather.js)
  const aut = new THREE.Color();
  ctx.weatherTrees = (ctx.weatherTrees || []).concat(trees.map((t) => ({ x: t.x, y: t.y, z: t.z, h: t.h, w: t.w || t.h * 0.6, autumn: crownColor(t, 'autumn', aut.clone()) })));
  return loadBare(ctx, sp).then((B) => {
    if (!B) return null;
    const src = (B.far || B.near).geo; src.computeBoundingBox();
    const bb = src.boundingBox, H0 = bb.max.y - bb.min.y, W0 = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    const bare = trees.map((t, i) => {
      const g = src.clone(), m = new THREE.Matrix4(), ky = t.h / H0, kw = (t.w || t.h * 0.6) / W0;
      m.makeRotationY(hash(t.x, t.z, 5) * Math.PI * 2).premultiply(new THREE.Matrix4().makeScale(kw, ky, kw)).premultiply(new THREE.Matrix4().makeTranslation(t.x, t.y - bb.min.y * ky, t.z));
      g.applyMatrix4(m);
      const c = g.attributes.color, j = 0.9 + hash(t.x, t.z, 6) * 0.2; for (let k = 0; k < c.count; k++) c.setXYZ(k, c.getX(k) * j, c.getY(k) * j, c.getZ(k) * j);
      return g;
    });
    const geo = mergeGeometries([...bare, ...crowns]);
    const nBare = bare.reduce((a, g) => a + g.attributes.position.count, 0);
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const mesh = new THREE.Mesh(geo, plainMat(B.near.mat));
    mesh.name = name; mesh.userData.module = module; mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    const col = geo.attributes.color, pos = geo.attributes.position, tmp = new THREE.Color();
    // crown vertex ranges (after the bare part), with a top-lit gradient
    const ranges = []; let at = nBare;
    crowns.forEach((g, ci) => { ranges.push([at, at + g.attributes.position.count, owner[ci]]); at += g.attributes.position.count; });
    const apply = (s) => {
      if (s === 'winter') { geo.setDrawRange(0, nBare); return; }
      geo.setDrawRange(0, Infinity);
      for (const [a, b, i] of ranges) {
        const t = trees[i]; crownColor(t, s, tmp);
        let y0 = Infinity, y1 = -Infinity; for (let k = a; k < b; k++) { const y = pos.getY(k); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        for (let k = a; k < b; k++) { const f = 0.78 + 0.3 * (pos.getY(k) - y0) / Math.max(0.1, y1 - y0); col.setXYZ(k, tmp.r * f, tmp.g * f, tmp.b * f); }
      }
      col.needsUpdate = true;
    };
    apply(getSeason()); onSeason(apply);
    return mesh;
  });
}
