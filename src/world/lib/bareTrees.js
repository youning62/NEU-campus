// Bare (winter) tree models for instanced trees (seasons agent, 2026-12-23).
// Blender: research/seasons/make_bare_trees.py (tools/blender/treekit.py bare_tree) -> assets/glb/props/tree-<sp>-bare.glb,
// normalised to the leafy street models' W0 x H0 (streetscape/greenery/treegeo.js ARCH), with a LOD1 object.
// The GLB carries two materials (treekit_bark, treekit_twig) and only a stand-in image; here both are merged into ONE
// geometry + ONE material per LOD (bark UVs point at an opaque white block of a procedural twig atlas, so the bark colour
// is its vertex colour), so a bare band costs the same single draw call as the leafy band it replaces.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadProp } from '../streetscape/propGLB.js';
import { rng } from '../../core/util.js';
import { bleed, dataTexture } from './seasonal.js';
import gHoneylocust from '../../../assets/glb/props/tree-honeylocust-bare.glb';
import gLondonplane from '../../../assets/glb/props/tree-londonplane-bare.glb';
import gPinoak from '../../../assets/glb/props/tree-pinoak-bare.glb';
import gLinden from '../../../assets/glb/props/tree-linden-bare.glb';
import gZelkova from '../../../assets/glb/props/tree-zelkova-bare.glb';
import gCherry from '../../../assets/glb/props/tree-cherry-bare.glb';
import gOak from '../../../assets/glb/props/tree-oak-bare.glb';
import gWillow from '../../../assets/glb/props/tree-willow-bare.glb';

export const BARE_GLB = { honeylocust: gHoneylocust, londonplane: gLondonplane, pinoak: gPinoak, linden: gLinden, zelkova: gZelkova, cherry: gCherry, oak: gOak, willow: gWillow };

// atlas 1024 x 512: left half = fan of fine winter twigs (port of treekit's 'twig' tile), right half = opaque white (bark)
let atlas = null;
export function bareAtlas() {
  if (atlas) return atlas;
  const T = 512, c = document.createElement('canvas'); c.width = 2 * T; c.height = T;
  const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = 'round';
  const R = rng(7), U = (a, b) => a + (b - a) * R();
  const seg = (a, b, r0, r1, col) => { g.strokeStyle = col; g.lineWidth = Math.max(1.4, r0 + r1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const twig = (p, ang, L, r, lv) => {
    const e = [p[0] + Math.cos(ang) * L, p[1] - Math.sin(ang) * L], cc = 0.34 + U(-0.04, 0.04);
    seg(p, e, r, Math.max(0.9, r * 0.6), `rgb(${cc * 1.05 * 255 | 0},${cc * 0.93 * 255 | 0},${cc * 0.85 * 255 | 0})`);
    if (lv > 0) { const n = R() < 0.5 ? 2 : 3; for (let k = 0; k < n; k++) twig(lerp(p, e, U(0.45, 1)), ang + U(-0.75, 0.75), L * U(0.45, 0.7), Math.max(0.9, r * 0.62), lv - 1); }
    else for (let k = 0, n = 2 + Math.floor(R() * 3); k < n; k++) { const q = lerp(p, e, U(0.3, 1)), a2 = ang + U(-1, 1); seg(q, [q[0] + Math.cos(a2) * 9, q[1] - Math.sin(a2) * 9], 0.9, 0.9, 'rgb(92,82,74)'); }
  };
  g.save(); g.beginPath(); g.rect(0, 0, T, T); g.clip();
  for (let k = 0; k < 5; k++) twig([T / 2 + U(-20, 20), T - 4], Math.PI / 2 + U(-0.55, 0.55), T * U(0.42, 0.55), 3.2, 4);
  g.restore();
  g.fillStyle = '#ffffff'; g.fillRect(T, 0, T, T);
  const d = g.getImageData(0, 0, 2 * T, T).data;
  bleed(d, 2 * T, [[0, 0, T, T]]);
  atlas = dataTexture(d, 2 * T, T); atlas.name = 'bare-twig-atlas';
  return atlas;
}

let mat = null;
/** shared material of all bare instanced trees (vertex colour x atlas, alpha-clipped twig cards) */
export function bareMaterial() {
  if (!mat) mat = new THREE.MeshStandardMaterial({ name: 'bareTree', map: bareAtlas(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  return mat;
}

/** merge a loadProp band ([{geo, mat}] for treekit_bark / treekit_twig) into one geometry with remapped uvs */
function mergeBand(list) {
  const parts = [];
  for (const { geo, mat: gm } of list) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count;
    const bark = !/twig/i.test(gm.name || '');
    const uv = new Float32Array(n * 2), src = g.attributes.uv, t = gm.map;
    for (let k = 0; k < n; k++) {
      if (bark || !src) { uv[k * 2] = 0.75; uv[k * 2 + 1] = 0.5; continue; }
      let u = src.getX(k), v = src.getY(k);
      if (t) { u = u * t.repeat.x + t.offset.x; v = v * t.repeat.y + t.offset.y; } // gltfpack's KHR_texture_transform
      uv[k * 2] = u; uv[k * 2 + 1] = v * 2;                                             // twig tile (0..0.5)^2 -> left half
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const c = g.attributes.color, col = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) { col[k * 3] = c ? c.getX(k) : 1; col[k * 3 + 1] = c ? c.getY(k) : 1; col[k * 3 + 2] = c ? c.getZ(k) : 1; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    parts.push(g);
  }
  const m = parts.length === 1 ? parts[0] : mergeGeometries(parts);
  m.computeBoundingSphere();
  return m;
}

const cache = new Map();
/** bare model of species `sp` -> { near: {geo, mat}, far: {geo, mat} | null } (one material each), cached */
export function loadBare(ctx, sp) {
  if (!BARE_GLB[sp]) return Promise.resolve(null);
  if (!cache.has(sp)) cache.set(sp, (async () => {
    const P = await loadProp(ctx, BARE_GLB[sp]);
    const m = bareMaterial();
    return { near: { geo: mergeBand(P.near), mat: m }, far: P.far.length ? { geo: mergeBand(P.far), mat: m } : null };
  })());
  return cache.get(sp);
}
