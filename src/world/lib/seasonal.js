// Seasons for everything that is already in the scene after the world modules ran (seasons agent, 2026-12-23).
// State: src/core/season.js (?season=, key J). Cheap switching only: texture swaps, material colours, mesh visibility.
//
// Conventions the scanner understands (any GLB, any module):
//   treekit_twig  (tools/blender/treekit.py, legacy winter export: bare twig cards on the shared atlas 'treekit_atlas_v3')
//                 -> per-season copy of the atlas: twig tile painted with leaves (spring fresh green + some blossom,
//                    summer full dark green, autumn thinner yellow / orange / red), larch / dawn-redwood tiles
//                    recoloured (green in spring / summer, russet in autumn); evergreen tiles (spray, leaf) a little
//                    lighter outside winter. Winter = the original atlas (as exported: bare twigs).
//                    Next to a 'leaf_' layer (season export: real leaf cards) the twig tile is cleared outside winter
//                    (the leaf cards replace the twig cards); only the larch / evergreen tiles change.
//   leaf_*        (treekit Batch(leaves=True) season export, or any Blender material with that prefix)
//                 -> hidden in winter; otherwise its map is recoloured per season (texture swap), and each plant
//                    gets its own hue from its key floor(U) (treekit LEAF_KEYS; uniforms, no extra draw calls).
//   ground grass  (mesh 'ground-grass', and module meshes named '...:lawn') -> base-colour tint per season.
//   uc-decal      (Snell undercroft atlas, research/buildings/snell-library/undercroft): its planting regions are all
//                 evergreen (boxwood / rhododendron masses, treekit spruce spray); like the treekit evergreens they are
//                 a little lighter outside winter (copy of the atlas with only those regions changed).
// Streetscape greenery and the campusSouth courtyard trees switch their own instanced trees (they listen to onSeason).
import * as THREE from 'three';
import { getSeason, onSeason } from '../../core/season.js';
import { rng } from '../../core/util.js';

// ---------------------------------------------------------------- palettes (sRGB hex)
export const LEAF = {
  spring: { cols: ['#8cbd46', '#9ec956', '#78ad3a', '#a9d062', '#84b444'], blossom: ['#f4c6d3', '#f0b2c4', '#f7f1f2', '#eea6bb'], nBlossom: 0.08, density: 0.6, size: 0.8 },
  summer: { cols: ['#3e6a26', '#4b7a2c', '#355d20', '#5a8834', '#446f28'], density: 1.0, size: 1.0 },
  autumn: { cols: ['#e3b52a', '#eac23c', '#d99a22', '#e8c84a', '#e07a1e', '#c9561a', '#b3341c', '#cf9a2c', '#a8401c'], density: 0.62, size: 0.95 },
};
// grass base-colour multipliers (linear: ~1.9x linear = ~1.33x sRGB), the authored texture is a summer lawn.
// winter: dull straw-green (desaturated, olive), autumn: warmer with a leaf-litter cast, spring: fresh
export const GRASS = { spring: [0.9, 1.15, 0.8], summer: [1, 1, 1], autumn: [1.6, 1.02, 0.85], winter: [1.9, 1.12, 1.45] };

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** pixels of a texture image (ImageBitmap / img / canvas) -> {data, w, h} (RGBA, rows top-down like glTF images) */
function pixelsOf(img) {
  const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  return { data: g.getImageData(0, 0, w, h).data, w, h, c, g };
}
/** transparent texels of each rect get the rect's mean opaque colour (mipmaps fade toward it, not toward black) */
export function bleed(data, w, rects) {
  for (const [x0, y0, x1, y1] of rects) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; if (data[i + 3] > 127) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; } }
    if (!n) continue; r /= n; g /= n; b /= n;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; if (data[i + 3] <= 127) { data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 0; } }
  }
}
/** RGBA bytes -> mipmapped sRGB DataTexture with glTF orientation (row 0 = v 0); copies sampler state from `like` */
export function dataTexture(data, w, h, like = null) {
  const t = new THREE.DataTexture(new Uint8Array(data.buffer ? data.buffer.slice(0) : data), w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = like ? like.wrapS : THREE.ClampToEdgeWrapping; t.wrapT = like ? like.wrapT : THREE.ClampToEdgeWrapping;
  t.anisotropy = like ? like.anisotropy : 4;
  if (like) { t.offset.copy(like.offset); t.repeat.copy(like.repeat); t.rotation = like.rotation; t.center.copy(like.center); }
  t.needsUpdate = true;
  return t;
}

/**
 * Paint leaves over the opaque (twig) texels of a tile of `g` (2D context), season `s` (spring | summer | autumn).
 * pts: candidate twig texel positions [x, y, ...] inside the tile. Leaves cluster around them.
 */
export function paintLeaves(g, pts, s, seed, { scale = 1, density = 1 } = {}) {
  const P = LEAF[s], R = rng(seed), n = Math.round(pts.length / 2 * 0.22 * P.density * density);
  const cols = P.cols.map(hex), bl = (P.blossom || []).map(hex);
  for (let k = 0; k < n; k++) {
    const j = (Math.floor(R() * pts.length / 2)) * 2, x = pts[j] + (R() - 0.5) * 22 * scale, y = pts[j + 1] + (R() - 0.5) * 22 * scale;
    const blossom = bl.length && R() < P.nBlossom;
    const c = blossom ? bl[Math.floor(R() * bl.length)] : cols[Math.floor(R() * cols.length)];
    const f = blossom ? 0.92 + R() * 0.1 : 0.8 + R() * 0.34;
    g.fillStyle = `rgb(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0})`;
    const rx = (blossom ? 3 + R() * 2.5 : 6 + R() * 6) * P.size * scale, ry = blossom ? rx * 0.9 : rx * (0.42 + R() * 0.16);
    g.beginPath(); g.ellipse(x, y, rx, ry, R() * Math.PI, 0, 6.2832); g.fill();
  }
}
/** opaque texel positions of a rect (stride px) */
function opaquePts(data, w, [x0, y0, x1, y1], stride = 2) {
  const pts = [];
  for (let y = y0; y < y1; y += stride) for (let x = x0; x < x1; x += stride) if (data[(y * w + x) * 4 + 3] > 127) pts.push(x, y);
  return pts;
}

// The per-season textures are cached by image name, but the UV transform belongs to the source GLB: gltfpack stores
// each file's UV dequantisation in KHR_texture_transform (and files packed with float UVs have none). Hand every
// transform its own clone (same image / GPU source) so differently packed GLBs never share one transform.
const xfClones = new WeakMap();
function withXf(t, src) {
  if (!t || (t.offset.equals(src.offset) && t.repeat.equals(src.repeat) && t.rotation === src.rotation && t.center.equals(src.center))) return t;
  let m = xfClones.get(t); if (!m) xfClones.set(t, (m = new Map()));
  const k = [src.offset.x, src.offset.y, src.repeat.x, src.repeat.y, src.rotation, src.center.x, src.center.y].join(',');
  if (!m.has(k)) { const c = t.clone(); c.offset.copy(src.offset); c.repeat.copy(src.repeat); c.rotation = src.rotation; c.center.copy(src.center); m.set(k, c); }
  return m.get(k);
}

// ---------------------------------------------------------------- treekit atlas (legacy winter export)
const T_RECT = (S) => { const T = S / 2; return { twig: [0, 0, T, T], spray: [T, 0, S, T], larch: [0, T, T / 2, S], larch_w: [T / 2, T, T, S], leaf: [T, T, S, S] }; };
const atlasCache = new Map();
/** per-season copy of a treekit atlas texture (null for winter = use the original) */
export function treekitAtlas(src, s, paintTwig = true) {
  if (s === 'winter' || !src?.image?.width) return null;
  const key = (src.name || src.uuid) + ':' + src.image.width + ':' + s + (paintTwig ? '' : ':bare');
  if (atlasCache.has(key)) return withXf(atlasCache.get(key), src);
  const t0 = performance.now();
  const { data, w, h, g } = pixelsOf(src.image), Rr = T_RECT(w);
  const scale = w / 1024;
  // twig tile: leaves around the twigs (the twigs stay visible between them)
  if (paintTwig) {
    { const [x0, y0, x1, y1] = Rr.twig; g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); }
    paintLeaves(g, opaquePts(data, w, Rr.twig), s, 911, { scale, density: 1 });
    g.restore();
  }
  const out = g.getImageData(0, 0, w, h).data;
  // under a leaf layer the twig cards are dropped outside winter (the leaf image draws its own twigs): the cards cost
  // overdraw only, and alpha-clipped texels skip the lighting
  if (!paintTwig) { const [x0, y0, x1, y1] = Rr.twig; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) out[(y * w + x) * 4 + 3] = 0; }
  // tiles drawn by the original atlas keep their texels; recolour larch tiles, lift evergreens a little
  const tint = (rect, fn) => { const [x0, y0, x1, y1] = rect; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * w + x) * 4; if (out[i + 3] > 127) fn(out, i); } };
  const lum = (d, i) => (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  const recol = (c, k) => (d, i) => { const l = lum(d, i) * k; d[i] = Math.min(255, c[0] * l); d[i + 1] = Math.min(255, c[1] * l); d[i + 2] = Math.min(255, c[2] * l); };
  // larch tile: muted gold (late autumn) as exported; larch_w: dawn redwood russet
  if (s !== 'autumn') { tint(Rr.larch, recol([0.55, 0.92, 0.36], 1.25)); tint(Rr.larch_w, recol([0.5, 0.9, 0.34], 1.35)); }
  else tint(Rr.larch_w, recol([1.25, 0.62, 0.3], 1.5));
  const lift = s === 'spring' ? [1.08, 1.16, 1.02] : [1.06, 1.1, 1.04];
  for (const r of [Rr.spray, Rr.leaf]) tint(r, (d, i) => { d[i] = Math.min(255, d[i] * lift[0]); d[i + 1] = Math.min(255, d[i + 1] * lift[1]); d[i + 2] = Math.min(255, d[i + 2] * lift[2]); });
  bleed(out, w, Object.values(Rr));
  const t = dataTexture(out, w, h, src); t.name = (src.name || 'treekit') + '-' + s;
  atlasCache.set(key, t);
  console.log(`[season] treekit atlas ${src.name || ''} ${s}: ${(performance.now() - t0).toFixed(0)} ms`);
  return t;
}

// ---------------------------------------------------------------- leaf_ materials (season export)
const leafCache = new Map();
/** per-season recolour of a leaf-cluster map: leafy texels take a palette colour per 10 px cell (one leaf ~ one colour) */
export function leafMap(src, s) {
  if (s === 'winter' || !src?.image?.width) return null;
  const key = (src.name || src.uuid) + ':' + src.image.width + ':' + s;
  if (leafCache.has(key)) return withXf(leafCache.get(key), src);
  const { data, w, h } = pixelsOf(src.image), out = new Uint8ClampedArray(data);
  const P = LEAF[s], cols = P.cols.map(hex), bl = (P.blossom || []).map(hex);
  let mean = 0, n = 0;
  for (let i = 0; i < out.length; i += 4) if (out[i + 3] > 127 && out[i + 1] > out[i] * 1.15) { mean += out[i + 1]; n++; }
  mean = mean / Math.max(1, n) || 1;
  const cell = Math.max(4, Math.round(w / 50)), H = (a, b) => { let x = (a * 374761393 + b * 668265263) | 0; x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (out[i + 3] <= 127 || out[i + 1] <= out[i] * 1.15) continue; // twigs keep their colour
    const r = H(x / cell | 0, y / cell | 0), k = out[i + 1] / mean;
    if (P.density < 1 && H((x / cell | 0) + 7, (y / cell | 0) + 3) > P.density + 0.25) { out[i + 3] = 0; continue; } // thinner crown
    const c = bl.length && r < P.nBlossom ? bl[Math.floor(r / P.nBlossom * bl.length)] : cols[Math.floor(r * cols.length)];
    out[i] = c[0] * k; out[i + 1] = c[1] * k; out[i + 2] = c[2] * k;
  }
  bleed(out, w, [[0, 0, w, h]]);
  const t = dataTexture(out, w, h, src); t.name = (src.name || 'leaf') + '-' + s;
  leafCache.set(key, t);
  return t;
}

// per-plant leaf hue (treekit leaf-card key floor(U) = 0..7): [multiplier (sRGB-ish, applied linear), target sRGB hex, mix]
// The target is the colour an average leaf of that plant shows (keeps the texel's light / dark variation). Key 0 = as is.
const KEYS = {
  spring: [[[1, 1, 1]], [[1.08, 1.1, 0.88]], [[0.88, 1, 0.9]], [[1, 1, 1], '#f1ede6', 0.72], [[1, 1.06, 1]], [[1, 1, 1], '#efb3c6', 0.66], [[0.95, 1.05, 0.85]], [[1.04, 1, 0.92]]],
  summer: [[[1, 1, 1]], [[0.84, 0.94, 0.86]], [[1.12, 1.08, 0.82]], [[0.94, 1, 1.06]], [[1.04, 1.12, 0.9]], [[0.8, 0.88, 0.8]], [[1, 1.04, 0.95]], [[1.14, 1.06, 0.88]]],
  autumn: [[[1, 1, 1]], [[1, 1, 1], '#bf3a1e', 0.62], [[1, 1, 1], '#e8c43a', 0.6], [[1, 1, 1], '#db7a20', 0.55], [[1, 1, 1], '#8d9030', 0.55], [[1, 1, 1], '#8f4c24', 0.6], [[1, 1, 1], '#ecd04a', 0.45], [[1, 1, 1], '#cc531c', 0.5]],
};
const leafU = { uLeafMul: { value: Array.from({ length: 8 }, () => new THREE.Vector3(1, 1, 1)) }, uLeafTgt: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uLeafLum: { value: 0.1 } };
const _c = new THREE.Color();
const lumL = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
function setLeafKeys(s) {
  const K = KEYS[s]; if (!K) return;
  let L = 0; for (const h of LEAF[s].cols) L += lumL(_c.set(h)); leafU.uLeafLum.value = L / LEAF[s].cols.length;
  K.forEach(([m, t, a], i) => { leafU.uLeafMul.value[i].set(...m); if (t) { _c.set(t); leafU.uLeafTgt.value[i].set(_c.r, _c.g, _c.b, a); } else leafU.uLeafTgt.value[i].set(0, 0, 0, 0); });
}
function patchLeafMaterial(m) {
  if (m.userData.leafKeys) return; m.userData.leafKeys = true;
  m.transparent = false; m.depthWrite = true; m.alphaTest = m.alphaTest || 0.5;   // alpha-tested, depth-writing (no blending, no sorting)
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;   // chain (lib/matEnhance.js may have patched it)
  m.onBeforeCompile = (sh, r) => {
    if (prev !== THREE.Material.prototype.onBeforeCompile) prev.call(m, sh, r);
    Object.assign(sh.uniforms, leafU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLeafKey;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvLeafKey = floor(vMapUv.x);\n#else\nvLeafKey = 0.0;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLeafKey;\nuniform vec3 uLeafMul[8];\nuniform vec4 uLeafTgt[8];\nuniform float uLeafLum;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { int k = int(clamp(vLeafKey + 0.5, 0.0, 7.0)); vec4 tg = uLeafTgt[k];
        float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb * uLeafMul[k], tg.rgb * (l / max(uLeafLum, 1e-3)), tg.a); }`);
  };
  m.customProgramCacheKey = () => (prevKey !== THREE.Material.prototype.customProgramCacheKey ? prevKey.call(m) : '') + '|leafKeys1';
  m.needsUpdate = true;
}

// ---------------------------------------------------------------- decal atlases with evergreen planting regions
// material name -> regions (pixels of a 2048-wide atlas, top-left origin, = the generator's REG)
const DECAL_EVERGREEN = { 'uc-decal': [[1280, 0, 1792, 256], [256, 784, 496, 1024]] };   // boxwood, spruce
const decalLive = new Map();   // material -> its current seasonal copy (disposed when replaced)
function decalVariant(m, src, s) {
  const old = decalLive.get(m); if (old) { old.dispose(); decalLive.delete(m); }
  if (s === 'winter' || !src?.image?.width) return null;
  const { data, w, h } = pixelsOf(src.image), out = new Uint8ClampedArray(data), k = w / 2048;
  const lift = s === 'spring' ? [1.08, 1.16, 1.02] : [1.06, 1.1, 1.04];
  for (const [x0, y0, x1, y1] of DECAL_EVERGREEN[m.name]) {
    for (let y = Math.round(y0 * k); y < Math.round(y1 * k); y++) for (let x = Math.round(x0 * k); x < Math.round(x1 * k); x++) {
      const i = (y * w + x) * 4; if (out[i + 3] <= 127) continue;
      out[i] = Math.min(255, out[i] * lift[0]); out[i + 1] = Math.min(255, out[i + 1] * lift[1]); out[i + 2] = Math.min(255, out[i + 2] * lift[2]);
    }
  }
  const t = dataTexture(out, w, h, src); t.name = (src.name || m.name) + '-' + s;
  decalLive.set(m, t);
  return t;
}

// ---------------------------------------------------------------- scene scan
const orig = new WeakMap();   // material -> its authored map / colour (a re-scan must not take a seasonal copy for it)
const map0 = (m) => { if (!orig.has(m)) orig.set(m, { map: m.map, color: m.color?.clone() }); return orig.get(m); };
let applied = null;           // the apply() of the latest scan (earlier scans are superseded, see installSeasons)
/**
 * Collect the season targets in ctx.scene (call once after the world modules are built; call again after adding
 * GLBs later) and keep them in step with the season. Returns { apply(s), stats }.
 */
export function installSeasons(ctx) {
  const twig = new Map(), leafMats = new Map(), grass = new Map(), decals = new Map();
  const leafRoots = new Set();
  // GLB roots that carry season leaf cards (stats only)
  for (const r of ctx.scene.children) { let has = false; r.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (/^leaf_/i.test(m.name || '')) has = true; }); if (has) leafRoots.add(r); }
  for (const r of ctx.scene.children) {
    r.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        const n = m.name || '';
        if (DECAL_EVERGREEN[n] && m.map && !decals.has(m)) decals.set(m, map0(m).map);
        if (/^leaf_/i.test(n)) { const e = leafMats.get(m) || leafMats.set(m, { map0: map0(m).map, meshes: new Set() }).get(m); e.meshes.add(o); }
        else if (/^treekit_twig/.test(n) && m.map) {   // twig cards with a leaf layer beside them (same treekit object) stay bare twigs
          const bare = !!o.parent?.children.some((c) => c.isMesh && [].concat(c.material).some((x) => /^leaf_/i.test(x.name || '')));
          const e = twig.get(m); if (!e) twig.set(m, { map0: map0(m).map, bare }); else e.bare ||= bare;
        }
      }
      if ((o.name === 'ground-grass' || /:lawn$/.test(o.name)) && !Array.isArray(o.material) && o.material.color && !grass.has(o.material)) grass.set(o.material, map0(o.material).color);
      // ground-surface pass (lib/surfaces.js): lawn class materials (split groups / tagged materials) follow the season too
      for (const m of [].concat(o.material)) if (m && m.userData && m.userData.surf === 'lawn' && m.color && !grass.has(m)) grass.set(m, map0(m).color);
    });
  }
  const apply = (s) => {
    for (const [m, e] of twig) { const v = treekitAtlas(e.map0, s, !e.bare); m.map = v || e.map0; m.needsUpdate = true; }
    for (const [m, src] of decals) { m.map = decalVariant(m, src, s) || src; m.needsUpdate = true; }
    setLeafKeys(s);
    for (const [m, e] of leafMats) {
      const winter = s === 'winter'; for (const o of e.meshes) o.visible = !winter;
      if (!winter && e.map0) { patchLeafMaterial(m); m.map = leafMap(e.map0, s) || e.map0; m.needsUpdate = true; }
    }
    const k = GRASS[s];
    for (const [m, c0] of grass) m.color.setRGB(c0.r * k[0], c0.g * k[1], c0.b * k[2]);
  };
  if (!applied) onSeason((s) => applied(s));
  applied = apply;
  apply(getSeason());
  const stats = { treekitTwig: twig.size, twigUnderLeaves: [...twig.values()].filter((e) => e.bare).length, leafMaterials: leafMats.size, leafRoots: leafRoots.size, grass: grass.size, decals: decals.size };
  console.log(`[season] ${getSeason()}: ${JSON.stringify(stats)}`);
  return { apply, stats };
}
