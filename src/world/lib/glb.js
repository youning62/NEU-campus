// GLB geometry loader for Blender-authored buildings.
// Blender is the source of truth (assets/blender/<region>/<slug>.blend); its export
// assets/glb/<region>/<slug>.glb is imported by the building module (esbuild 'binary' loader)
// and added with addGLB(ctx, bytes). Colliders, labels and POIs stay in the JS module.
//
// Material conventions (so day/night lighting keeps working after the Blender round trip):
// - glTF extras (Blender custom properties) "neuNight" = JSON string {day:[hex,I], night:[hex,I], t0, t1}:
//   sampled automatically from the original JS materials by window.__exportGLB; keep it in Blender.
//   (Legacy dayIntensity / nightEmissive / dayEmissive extras are honoured too.)
// - Materials made in Blender can instead be named with a prefix:
//     "glassLit…" -> glass that glows warm at night; "glass…" -> glass that dims at night;
//     "lamp…"     -> emissive that is on only at night.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import DRACO_WRAPPER_JS from 'three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js' with { type: 'text' };
import DRACO_WASM from 'three/examples/jsm/libs/draco/gltf/draco_decoder.wasm' with { type: 'bytes' };
import { getKTX2Loader, applyPbr } from './pbr.js';
import { recordGLBSources } from './texShare.js';

// One GLTFLoader for the whole game (meshopt + KTX2 + Draco). Draco (KHR_draco_mesh_compression), for the owner's own
// .glb files: the decoder (wasm wrapper JS + WASM, ~250 KB) is bundled into game.js like the KTX2 transcoder, so it
// works from file:// with no fetch; its worker only starts on the first Draco-compressed primitive, so the existing
// (uncompressed) GLBs load exactly as before.
let sharedLoader = null;
export function getGLTFLoader(ctx) {
  if (sharedLoader) return sharedLoader;
  const draco = new DRACOLoader().setDecoderConfig({ type: 'wasm' }).setWorkerLimit(2);
  draco._loadLibrary = (url) => Promise.resolve(url.endsWith('.wasm')
    ? DRACO_WASM.buffer.slice(DRACO_WASM.byteOffset, DRACO_WASM.byteOffset + DRACO_WASM.byteLength) : DRACO_WRAPPER_JS);
  sharedLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco);
  // phase-2 materials: baked AO / derived normal maps ship as KTX2 (KHR_texture_basisu). The shared loader only
  // fetches its (bundled) transcoder on the first KTX2 texture, so GLBs without one cost nothing.
  sharedLoader.setKTX2Loader(getKTX2Loader(ctx));
  return sharedLoader;
}

const WARM = '#ffd49a';

function prep(THREE, m) {
  const u = m.userData || {};
  // primary: neuNight {day:[hex,I], night:[hex,I], t0, t1}, sampled from the original JS material at export
  if (typeof u.neuNight === 'string') {
    // JSON string; older exports came back from Blender as a Python repr (single quotes)
    try { u.neuNight = JSON.parse(u.neuNight); } catch { try { u.neuNight = JSON.parse(u.neuNight.replace(/'/g, '"')); } catch { delete u.neuNight; } }
  }
  if (u.neuNight && Array.isArray(u.neuNight.day)) {
    const N = u.neuNight; N.dc = new THREE.Color(N.day[0]); N.nc = new THREE.Color(N.night[0]);
    m.emissive.copy(N.dc); m.emissiveIntensity = N.day[1]; m.userData = u; return true;
  }
  const n = (m.name || '').toLowerCase();
  // three's Color.toJSON() exports a hex number; accept {r,g,b} too
  if (typeof u.dayEmissive === 'number') u.dayEmissive = new THREE.Color(u.dayEmissive);
  else if (u.dayEmissive && !u.dayEmissive.isColor) u.dayEmissive = new THREE.Color(u.dayEmissive.r, u.dayEmissive.g, u.dayEmissive.b);
  if (!u.dayEmissive && n.startsWith('glass')) {
    m.emissive = new THREE.Color(m.color).lerp(new THREE.Color('#9fb4c8'), 0.45);
    u.dayEmissive = m.emissive.clone(); u.dayIntensity = 0.32;
    if (n.startsWith('glasslit')) u.nightEmissive = 1.1;
  }
  if (n.startsWith('lamp')) { u.lamp = true; u.lampColor = m.emissive.clone(); }
  if (u.dayEmissive) { m.emissive.copy(u.dayEmissive); m.emissiveIntensity = u.dayIntensity ?? 0.32; }
  m.userData = u;
  return u.dayEmissive || u.lamp;
}

/** Parse GLB bytes and add the scene to ctx.scene (or `parent`). Returns the root group. */
// glTF has no way to say a base-colour texture is linear DATA (three loads every glTF base map as sRGB, so
// linear canvas textures came back darker), nor to carry a kit's onBeforeCompile shader patch (the north brick
// mask came back olive). Restore both from the module's JS materials: by stamp (userData.neuMapLinear /
// neuPatch, written by window.__exportGLB), else by name, else by Blender's "Material_<i>" export index.
function restore(THREE, m, geo, jsMats) {
  if (!jsMats || !jsMats.length) return;
  const base = (m.name || '').replace(/\.\d{3}$/, '');
  let js = jsMats.find((x) => x.name && x.name === base);
  const mi = !js && /^Material_(\d+)$/.exec(base);
  if (mi) js = jsMats[+mi[1]];
  const u = m.userData || {};
  // neuMapSRGB (Blender custom prop): the maps were re-encoded to sRGB in Blender, leave them alone
  const linear = !u.neuMapSRGB && (u.neuMapLinear || (js && js.map && js.map.colorSpace !== THREE.SRGBColorSpace));
  if (linear && m.map && m.map.colorSpace !== THREE.NoColorSpace) { m.map.colorSpace = THREE.NoColorSpace; m.map.needsUpdate = true; }
  const P = THREE.Material.prototype;
  const pj = (js && js.onBeforeCompile !== P.onBeforeCompile) ? js
    : u.neuPatch ? jsMats.find((x) => x.onBeforeCompile !== P.onBeforeCompile && x.customProgramCacheKey !== P.customProgramCacheKey && x.customProgramCacheKey() === u.neuPatch) : null;
  if (pj && (!pj.vertexColors || geo.attributes.color)) {
    m.onBeforeCompile = pj.onBeforeCompile; m.customProgramCacheKey = pj.customProgramCacheKey;
    m.vertexColors = pj.vertexColors; m.color.copy(pj.color);
    for (const k of Object.keys(pj.userData || {})) if (!(k in u)) u[k] = pj.userData[k];
    m.needsUpdate = true;
  }
}

// Appearance-only fixes for exported materials (by material name; geometry untouched):
// - fix_path-vc (blackman-auditorium.glb): the treads of the two steel stairs into the court pits (Hayden/Curry side,
//   owner photo court-25, and the Ell-ring one) carry a per-step debug palette in COLOR_0 (rainbow treads).
//   Recolour exactly those six colours to the dark painted steel of the stringers (fix_path-steel); nothing else.
const DEBUG_STEPS = [[0.51, 0.02, 0.0], [0.62, 0.18, 0.0], [0.01, 0.09, 0.0], [0.0, 0.02, 0.17], [0.02, 0.0, 0.09], [0.30, 0.0, 0.0]];
function recolour(geo, palette, to, tol = 0.012) {
  const c = geo.attributes.color;
  if (!c || geo.userData.neuRecoloured) return 0;
  let n = 0;
  for (let i = 0; i < c.count; i++) {
    const r = c.getX(i), g = c.getY(i), b = c.getZ(i);
    if (palette.some((p) => Math.abs(p[0] - r) < tol && Math.abs(p[1] - g) < tol && Math.abs(p[2] - b) < tol)) { c.setXYZ(i, to[0], to[1], to[2]); n++; }
  }
  if (n) c.needsUpdate = true;
  geo.userData.neuRecoloured = true;
  return n;
}
const MAT_FIX = {
  // dark painted steel #26282b (linear 0.019, 0.021, 0.024)
  'fix_path-vc': (m, geo) => { recolour(geo, DEBUG_STEPS, [0.019, 0.021, 0.024]); return false; },
  'fix_path-steel': (m) => { m.color.set('#26282b'); m.roughness = 0.5; m.metalness = 0.35; return true; },
  // sculpture court (owner photo court-18): the lawn vertex colour read pale mint; retone it to dull winter olive at
  // the photo's lawn / asphalt-walk ratio (single tint value; the other court-tint colours untouched)
  'court-tint': (m, geo) => { recolour(geo, [[0.25, 0.35, 0.1]], [0.094, 0.086, 0.021], 0.026); return false; },
  // Snell undercroft / podium slabs: the map is tan slabs under large dark grime blotches; owner photos snell-34 /
  // snell-37 / snell-40 show clean, light, even grey slabs with faint joints. Keep only the high frequencies of the
  // map (joints, fine grain: map / blur(map)) on a flat grey; the tone is set by matEnhance (uc-paving rule).
  'uc-paving': (m, geo, THREE) => {
    if (m.userData.neuFixed || !m.map || !m.map.image || typeof document === 'undefined') return true;
    try {
      const img = m.map.image, W = img.width, H = img.height;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      // blur of the tiled image (pad by wrapping so the edges blur like the repeat)
      const pad = 48, cb = document.createElement('canvas'); cb.width = W + 2 * pad; cb.height = H + 2 * pad;
      const gb = cb.getContext('2d', { willReadFrequently: true });
      for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) gb.drawImage(img, pad + dx * W, pad + dy * H);
      const cb2 = document.createElement('canvas'); cb2.width = cb.width; cb2.height = cb.height;
      const gb2 = cb2.getContext('2d', { willReadFrequently: true }); gb2.filter = 'blur(14px)'; gb2.drawImage(cb, 0, 0);
      g.drawImage(img, 0, 0);
      const src = g.getImageData(0, 0, W, H), bl = gb2.getImageData(pad, pad, W, H), d = src.data, e = bl.data;
      const K = 0.55, base = [176, 175, 171]; // amplitude of the kept detail; neutral light grey
      for (let i = 0; i < d.length; i += 4) {
        const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) + 1, lb = (e[i] * 0.3 + e[i + 1] * 0.59 + e[i + 2] * 0.11) + 1;
        const r = Math.max(0.55, Math.min(1.2, 1 + K * (l / lb - 1)));
        d[i] = base[0] * r; d[i + 1] = base[1] * r; d[i + 2] = base[2] * r; d[i + 3] = 255;
      }
      g.putImageData(src, 0, 0);
      const t = new THREE.CanvasTexture(c), o = m.map;
      for (const k of ['wrapS', 'wrapT', 'flipY', 'channel', 'anisotropy', 'magFilter', 'minFilter', 'rotation', 'matrixAutoUpdate']) t[k] = o[k];
      t.offset.copy(o.offset); t.repeat.copy(o.repeat); t.center.copy(o.center); t.matrix.copy(o.matrix);
      t.colorSpace = THREE.SRGBColorSpace; t.userData = { ...o.userData, neuClean: true };
      m.map = t;
    } catch (err) { console.warn('[glb] uc-paving clean failed', err); }
    return true;
  },
};
const MAP_SLOTS = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'];
// average sRGB colour of a loaded texture image (null if it cannot be read)
function texAverage(THREE, tex) {
  try {
    const img = tex && tex.image;
    if (!img || typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; r += d[i] * a; gg += d[i + 1] * a; b += d[i + 2] * a; w += a; } // alpha-weighted (masked decals)
    if (w < 1e-3) return null;
    const n = w * 255;
    return new THREE.Color().setRGB(r / n, gg / n, b / n, THREE.SRGBColorSpace);
  } catch { return null; }
}
// A texture that points at a UV set the geometry lacks (Blender exports texCoord 4294967295 for an unmapped
// image node; three then emits "uv42…" and the program fails to compile). Drop such maps; the base map's
// average colour goes into the material colour so the tone stays.
const noUvCache = new WeakMap();
function fixUv(THREE, o) {
  const geo = o.geometry, mats = Array.isArray(o.material) ? o.material : [o.material];
  const ok = (t) => !t || (t.channel <= 3 && !!geo.attributes[t.channel ? 'uv' + t.channel : 'uv']);
  const out = mats.map((m) => {
    if (!m || MAP_SLOTS.every((k) => ok(m[k]))) return m;
    let c = noUvCache.get(m);
    if (!c) {
      // invalid channel: wrong for every mesh, fix in place; otherwise only this geometry lacks the UVs: clone
      const global = MAP_SLOTS.some((k) => m[k] && m[k].channel > 3);
      c = global ? m : m.clone();
      if (c.map && !ok(c.map)) { const a = texAverage(THREE, c.map); if (a) c.color.multiply(a); }
      for (const k of MAP_SLOTS) if (c[k] && !ok(c[k])) c[k] = null;
      c.needsUpdate = true;
      noUvCache.set(m, c);
    }
    return c;
  });
  o.material = Array.isArray(o.material) ? out : out[0];
}

export async function addGLB(ctx, bytes, { parent = ctx.scene, shadows = true, jsMats = null } = {}) {
  const { THREE } = ctx;
  if (typeof window !== 'undefined' && !window.__neuAddGLB) window.__neuAddGLB = (u8, o) => addGLB(ctx, u8, o); // dev / shot hook
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await getGLTFLoader(ctx).parseAsync(buf, '');
  recordGLBSources(gltf, bytes); // perf pass: identical images shared across GLBs (texShare.js, ?perftex=0)
  const root = gltf.scene;
  const live = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let mats = Array.isArray(o.material) ? o.material : [o.material];
    let glassy = false;
    for (const m of mats) restore(THREE, m, o.geometry, jsMats);
    fixUv(THREE, o);
    mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      const fx = MAT_FIX[(m.name || '').replace(/\.\d{3}$/, '')];
      if (fx && fx(m, o.geometry, THREE) && !m.userData.neuFixed) { m.userData.neuFixed = true; m.needsUpdate = true; }
      // decals/signs (alpha blend or mask) lose the JS polygonOffset in glTF: pull them toward the camera
      if ((m.transparent || m.alphaTest > 0) && !m.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
      if (prep(THREE, m)) live.add(m);
      glassy = glassy || !!m.userData.dayEmissive || m.transparent || m.opacity < 1 || /glass/i.test(m.name);
    }
    o.castShadow = shadows && !glassy;
    o.receiveShadow = true;
    o.matrixAutoUpdate = false; o.updateMatrix();
  });
  root.updateMatrixWorld(true);
  await applyPbr(ctx, root, gltf); // library PBR sets (extras.neuPbr), own normal/ORM, baked AO; no-op for other GLBs
  const warm = new THREE.Color(WARM);
  if (live.size && ctx.time) ctx.time.onChange((t) => {
    for (const m of live) {
      const u = m.userData;
      if (u.neuNight && u.neuNight.dc) {
        const N = u.neuNight, k = THREE.MathUtils.clamp((t.night - N.t0) / ((N.t1 - N.t0) || 1), 0, 1);
        m.emissive.copy(N.dc).lerp(N.nc, k); m.emissiveIntensity = N.day[1] + (N.night[1] - N.day[1]) * k;
      } else if (u.lamp) m.emissiveIntensity = t.night * 2;
      else if (u.nightEmissive) { m.emissive.copy(u.dayEmissive).lerp(warm, t.night); m.emissiveIntensity = u.dayIntensity * (1 - t.night) + u.nightEmissive * t.night; }
      else m.emissiveIntensity = u.dayIntensity * (1 - t.night * 0.85);
    }
  });
  parent.add(root);
  return root;
}
