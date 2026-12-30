// Phase-2 materials (research/MATERIALS_PHASE2.md): shared PBR surface library + per-building baked AO, applied to
// Blender GLBs at load time. No geometry, no extra draw calls: only maps on the existing materials.
//
// What a GLB made by tools/blender/pbr/apply.py carries:
//   TEXCOORD_0 (uv)  : the building agent's own UVs (their colour maps keep working)
//   TEXCOORD_1 (uv1) : box projection in units of the material's library tile (brick 1 m, granite 0.8 m, ...)
//   TEXCOORD_2 (uv2) : lightmap UVs; occlusionTexture (KTX2, texCoord 2) = Cycles-baked AO incl. ground contact
//   material extras  : neuPbr = library set name ("brick_red", "precast", ...) -> maps from assets/pbr/ (channel 1)
//                      neuPbrOwn = 1 -> the GLB embeds a normal / ORM derived from the agent's own colour map (uv)
// Library textures are created ONCE and shared by every building and material (GPU uploads each map once).
//
// Quality (setMaterialQuality, called with the engine preset):
//   low          : flat colour (agent's own colour map kept) + baked AO; no normal / roughness maps, no detail map
//   med / high   : all maps, anisotropy 4
//   ultra        : all maps, anisotropy = min(16, GPU max)
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import TRANSCODER_JS from 'three/examples/jsm/libs/basis/basis_transcoder.js' with { type: 'text' };
import TRANSCODER_WASM from 'three/examples/jsm/libs/basis/basis_transcoder.wasm' with { type: 'bytes' };
import LIB from '../../../assets/pbr/library.json';
import brick_red_c from '../../../assets/pbr/brick_red_c.ktx2' with { type: 'bytes' };
import brick_red_n from '../../../assets/pbr/brick_red_n.ktx2' with { type: 'bytes' };
import brick_red_orm from '../../../assets/pbr/brick_red_orm.ktx2' with { type: 'bytes' };
import brick_buff_c from '../../../assets/pbr/brick_buff_c.ktx2' with { type: 'bytes' };
import brick_buff_n from '../../../assets/pbr/brick_buff_n.ktx2' with { type: 'bytes' };
import brick_buff_orm from '../../../assets/pbr/brick_buff_orm.ktx2' with { type: 'bytes' };
import precast_c from '../../../assets/pbr/precast_c.ktx2' with { type: 'bytes' };
import precast_n from '../../../assets/pbr/precast_n.ktx2' with { type: 'bytes' };
import precast_orm from '../../../assets/pbr/precast_orm.ktx2' with { type: 'bytes' };
import granite_c from '../../../assets/pbr/granite_c.ktx2' with { type: 'bytes' };
import granite_n from '../../../assets/pbr/granite_n.ktx2' with { type: 'bytes' };
import granite_orm from '../../../assets/pbr/granite_orm.ktx2' with { type: 'bytes' };
import concrete_agg_c from '../../../assets/pbr/concrete_agg_c.ktx2' with { type: 'bytes' };
import concrete_agg_n from '../../../assets/pbr/concrete_agg_n.ktx2' with { type: 'bytes' };
import concrete_agg_orm from '../../../assets/pbr/concrete_agg_orm.ktx2' with { type: 'bytes' };
import metal_paint_n from '../../../assets/pbr/metal_paint_n.ktx2' with { type: 'bytes' };
import metal_paint_orm from '../../../assets/pbr/metal_paint_orm.ktx2' with { type: 'bytes' };
import alu_mullion_n from '../../../assets/pbr/alu_mullion_n.ktx2' with { type: 'bytes' };
import alu_mullion_orm from '../../../assets/pbr/alu_mullion_orm.ktx2' with { type: 'bytes' };
import glass_n from '../../../assets/pbr/glass_n.ktx2' with { type: 'bytes' };
import glass_orm from '../../../assets/pbr/glass_orm.ktx2' with { type: 'bytes' };
// round 2 (materials realism pass): linear detail 'd' sets, bound at runtime by name in matEnhance.js
import brick_kit_d from '../../../assets/pbr/brick_kit_d.ktx2' with { type: 'bytes' };
import brick_kit_n from '../../../assets/pbr/brick_kit_n.ktx2' with { type: 'bytes' };
import brick_kit_orm from '../../../assets/pbr/brick_kit_orm.ktx2' with { type: 'bytes' };
import paver_running_d from '../../../assets/pbr/paver_running_d.ktx2' with { type: 'bytes' };
import paver_running_n from '../../../assets/pbr/paver_running_n.ktx2' with { type: 'bytes' };
import paver_running_orm from '../../../assets/pbr/paver_running_orm.ktx2' with { type: 'bytes' };
import paver_herring_d from '../../../assets/pbr/paver_herring_d.ktx2' with { type: 'bytes' };
import paver_herring_n from '../../../assets/pbr/paver_herring_n.ktx2' with { type: 'bytes' };
import paver_herring_orm from '../../../assets/pbr/paver_herring_orm.ktx2' with { type: 'bytes' };
import asphalt_d from '../../../assets/pbr/asphalt_d.ktx2' with { type: 'bytes' };
import asphalt_n from '../../../assets/pbr/asphalt_n.ktx2' with { type: 'bytes' };
import asphalt_orm from '../../../assets/pbr/asphalt_orm.ktx2' with { type: 'bytes' };
import concrete_broom_d from '../../../assets/pbr/concrete_broom_d.ktx2' with { type: 'bytes' };
import concrete_broom_n from '../../../assets/pbr/concrete_broom_n.ktx2' with { type: 'bytes' };
import concrete_broom_orm from '../../../assets/pbr/concrete_broom_orm.ktx2' with { type: 'bytes' };
import granite_flamed_d from '../../../assets/pbr/granite_flamed_d.ktx2' with { type: 'bytes' };
import granite_flamed_n from '../../../assets/pbr/granite_flamed_n.ktx2' with { type: 'bytes' };
import granite_flamed_orm from '../../../assets/pbr/granite_flamed_orm.ktx2' with { type: 'bytes' };
import precast_speck_d from '../../../assets/pbr/precast_speck_d.ktx2' with { type: 'bytes' };
import precast_speck_n from '../../../assets/pbr/precast_speck_n.ktx2' with { type: 'bytes' };
import precast_speck_orm from '../../../assets/pbr/precast_speck_orm.ktx2' with { type: 'bytes' };
import mulch_d from '../../../assets/pbr/mulch_d.ktx2' with { type: 'bytes' };
import mulch_n from '../../../assets/pbr/mulch_n.ktx2' with { type: 'bytes' };
import mulch_orm from '../../../assets/pbr/mulch_orm.ktx2' with { type: 'bytes' };
import lawn_d from '../../../assets/pbr/lawn_d.ktx2' with { type: 'bytes' };
import lawn_n from '../../../assets/pbr/lawn_n.ktx2' with { type: 'bytes' };
import lawn_orm from '../../../assets/pbr/lawn_orm.ktx2' with { type: 'bytes' };

import { REAL, GRIME_META, makeGrimeMaps } from '../../core/real.js';
// realism pass (real.js): a generic procedural set generated in code, for materials no named rule binds
if (REAL.on && !LIB.grime) LIB.grime = GRIME_META;

const BYTES = {
  brick_red: { c: brick_red_c, n: brick_red_n, orm: brick_red_orm },
  brick_buff: { c: brick_buff_c, n: brick_buff_n, orm: brick_buff_orm },
  precast: { c: precast_c, n: precast_n, orm: precast_orm },
  granite: { c: granite_c, n: granite_n, orm: granite_orm },
  concrete_agg: { c: concrete_agg_c, n: concrete_agg_n, orm: concrete_agg_orm },
  metal_paint: { n: metal_paint_n, orm: metal_paint_orm },
  alu_mullion: { n: alu_mullion_n, orm: alu_mullion_orm },
  glass: { n: glass_n, orm: glass_orm },
  brick_kit: { d: brick_kit_d, n: brick_kit_n, orm: brick_kit_orm },
  paver_running: { d: paver_running_d, n: paver_running_n, orm: paver_running_orm },
  paver_herring: { d: paver_herring_d, n: paver_herring_n, orm: paver_herring_orm },
  asphalt: { d: asphalt_d, n: asphalt_n, orm: asphalt_orm },
  concrete_broom: { d: concrete_broom_d, n: concrete_broom_n, orm: concrete_broom_orm },
  granite_flamed: { d: granite_flamed_d, n: granite_flamed_n, orm: granite_flamed_orm },
  precast_speck: { d: precast_speck_d, n: precast_speck_n, orm: precast_speck_orm },
  mulch: { d: mulch_d, n: mulch_n, orm: mulch_orm },
  lawn: { d: lawn_d, n: lawn_n, orm: lawn_orm },
};

const state = { ktx2: null, three: null, renderer: null, level: null, mats: new Set(), sets: new Map(), stats: new Map() };

/** One KTX2Loader for the whole game; transcoder JS + WASM come from the bundle (works from file:// too). */
export function getKTX2Loader(ctx) {
  if (state.ktx2) return state.ktx2;
  const { THREE, renderer } = ctx;
  const js = URL.createObjectURL(new Blob([TRANSCODER_JS], { type: 'text/javascript' }));
  const wasm = URL.createObjectURL(new Blob([TRANSCODER_WASM], { type: 'application/wasm' }));
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((u) => (u.endsWith('basis_transcoder.js') ? js : u.endsWith('basis_transcoder.wasm') ? wasm : u));
  const L = new KTX2Loader(manager).setTranscoderPath('').setWorkerLimit(2);
  L.detectSupport(renderer);
  if (typeof window !== 'undefined') window.__pbr = { stats: pbrStats, setMaterialQuality, state }; // dev / measure hook
  state.ktx2 = L; state.three = THREE; state.renderer = renderer;
  if (state.level === null) state.level = ctx.preset || ctx.quality || 'high';
  return L;
}

function parseKTX2(ctx, bytes, srgb, key) {
  const L = getKTX2Loader(ctx);
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return new Promise((res, rej) => L.parse(buf, (t) => {
    t.colorSpace = srgb ? ctx.THREE.SRGBColorSpace : ctx.THREE.NoColorSpace;
    t.wrapS = t.wrapT = ctx.THREE.RepeatWrapping; t.channel = 1; t.name = key;
    t.anisotropy = aniso(state.level);
    state.stats.set(key, { bytes: bytes.byteLength, gpu: gpuBytes(t) });
    res(t);
  }, rej));
}

// GPU bytes of a compressed (or plain) texture incl. mips
function gpuBytes(t) {
  if (t.mipmaps && t.mipmaps.length) return t.mipmaps.reduce((s, m) => s + (m.data ? m.data.byteLength : 0), 0);
  const im = t.image; return im && im.width ? Math.round(im.width * im.height * 4 * 4 / 3) : 0;
}

/** Library set by name for the runtime binder (matEnhance.js): Promise<{ maps: { c?, d?, n, orm }, meta }> (shared textures). */
export function librarySet(ctx, name) {
  return loadSet(ctx, name).then((maps) => (maps ? { maps, meta: LIB[name] } : null));
}
export const LIBRARY = LIB;
/** true once the shared KTX2 loader exists (made by the first GLB load, which has the renderer) */
export const libraryReady = () => !!state.ktx2;

function loadSet(ctx, name) {
  if (!state.sets.has(name)) {
    const B = BYTES[name];
    if (LIB[name] && LIB[name].procedural) { // generated in code (real.js): same shape as a KTX2 set
      const maps = makeGrimeMaps(), a = aniso(state.level);
      for (const [k, t] of Object.entries(maps)) { t.anisotropy = a; state.stats.set(`${name}_${k}`, { bytes: 0, gpu: gpuBytes(t) }); }
      state.sets.set(name, Promise.resolve(maps));
      return state.sets.get(name);
    }
    state.sets.set(name, B ? Promise.all(Object.keys(B).map((k) => parseKTX2(ctx, B[k], k === 'c', `${name}_${k}`).then((t) => [k, t])))
      .then((a) => Object.fromEntries(a)) : Promise.resolve(null));
  }
  return state.sets.get(name);
}

const aniso = (level) => {
  const max = state.renderer ? state.renderer.capabilities.getMaxAnisotropy() : 1;
  return Math.min(max, level === 'ultra' ? 16 : level === 'low' ? 1 : 4);
};

/** Apply library sets / own maps / AO to every material of a freshly loaded GLB root. Idempotent per material. */
export async function applyPbr(ctx, root, gltf = null) {
  const { THREE } = ctx;
  if (gltf && gltf.userData && gltf.userData.neuGI) await installGI(ctx, root, gltf);
  const todo = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.__pbr) continue;
      const u = m.userData, set = u.neuPbr && LIB[u.neuPbr] ? u.neuPbr : null;
      if (!set && !u.neuPbrOwn && !m.aoMap) continue;
      if (set && !o.geometry.attributes.uv1) continue; // no box-projected uv1: leave untouched
      m.userData.__pbr = {
        set, own: !!u.neuPbrOwn, color0: m.color.clone(), rough0: u.neuRough0 ?? m.roughness,
        ownMap: m.map, ownNormal: m.normalMap, ownRough: m.roughnessMap, ownMetal: m.metalnessMap, ownNS: m.normalScale.clone(),
        ownRoughF: m.roughness, ao: m.aoMap, aoI: m.aoMapIntensity, lib: null,
      };
      if (m.aoMap) { m.aoMap.anisotropy = 1; state.stats.set(`ao:${m.aoMap.source.uuid}`, { bytes: m.aoMap.userData.ktx2Bytes || 0, gpu: gpuBytes(m.aoMap) }); }
      if (m.normalMap) state.stats.set(`own:${m.normalMap.source.uuid}`, { bytes: 0, gpu: gpuBytes(m.normalMap) });
      if (m.roughnessMap) state.stats.set(`own:${m.roughnessMap.source.uuid}`, { bytes: 0, gpu: gpuBytes(m.roughnessMap) });
      todo.push([m, set]);
    }
  });
  await Promise.all(todo.map(async ([m, set]) => {
    if (set) m.userData.__pbr.lib = await loadSet(ctx, set);
    state.mats.add(m);
    configure(THREE, m, state.level);
  }));
  return todo.length;
}

function configure(THREE, m, level) {
  const P = m.userData.__pbr, full = level !== 'low' && level !== 'off';
  const meta = P.set ? LIB[P.set] : null, L = P.lib;
  if (L && full) {
    if (L.c && !P.ownMap) { m.map = L.c; m.color.setRGB(P.color0.r / meta.mean[0], P.color0.g / meta.mean[1], P.color0.b / meta.mean[2]); }
    else { m.map = P.ownMap; m.color.copy(P.color0); }
    m.normalMap = L.n; m.normalScale.set(1, 1);
    m.roughnessMap = L.orm; m.metalnessMap = L.orm; m.roughness = Math.min(P.rough0 / meta.roughMean, 2.0);
  } else if (P.own && full) {
    m.map = P.ownMap; m.color.copy(P.color0);
    m.normalMap = P.ownNormal; m.normalScale.copy(P.ownNS);
    m.roughnessMap = P.ownRough; m.metalnessMap = P.ownMetal; m.roughness = P.ownRoughF;
  } else {
    m.map = P.ownMap; m.color.copy(P.color0); m.normalMap = null; m.roughnessMap = null; m.metalnessMap = null;
    m.roughness = P.rough0;
  }
  m.aoMap = level === 'off' ? null : P.ao; m.aoMapIntensity = P.aoI; // 'off' = A/B baseline (no maps at all)
  m.needsUpdate = true;
}

/** Realism pass (matEnhance CANVAS sets): extra textures that follow the library's anisotropy policy (4 on med/high,
 *  16 on Ultra). Max anisotropy everywhere cost ~10 % frame time on the brick-heavy views for no visible gain on High. */
const extraAniso = new Set();
export function trackAnisotropy(textures) {
  const a = aniso(state.level);
  for (const t of textures) if (t) { extraAniso.add(t); if (t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; } }
}

/** Quality hook for the rendering lead's preset code: 'low' | 'med' | 'high' | 'ultra'. */
export function setMaterialQuality(level) {
  state.level = level;
  const a = aniso(level);
  for (const t of extraAniso) if (t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; }
  for (const s of state.sets.values()) s.then((L) => { if (L) for (const t of Object.values(L)) { if (t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; } } });
  if (state.three) for (const m of state.mats) configure(state.three, m, level);
}

/** Texture memory report (download bytes of the KTX2 payloads and GPU bytes incl. mips). */
export function pbrStats() {
  let bytes = 0, gpu = 0; const items = {};
  for (const [k, v] of state.stats) { bytes += v.bytes; gpu += v.gpu; items[k] = v; }
  return { bytes, gpu, materials: state.mats.size, level: state.level, items };
}

// ------------------------------------------------------------------------------------------------------------------
// Interior GI lightmaps (tools/blender/pbr/bake_gi.py; research/MATERIALS_PHASE2.md "Interiors, for Lane B").
// The GLB root extras carry neuGI = { scale, keys: { full: [{h, texture}], indirect: [...] } }: per time key one
// lightmap (TEXCOORD_2) of the daylight irradiance E (three.js units, sRGB-encoded E / scale). At runtime the two keys
// around the game hour are blended in the shader, and on these surfaces the lightmap REPLACES the game's ambient:
//   full     : lightmap = sun + sky + bounces -> the dynamic sun's diffuse is switched off on them as well
//   indirect : lightmap = sky + bounces       -> the game's shadowed DirectionalLight adds the direct sun
// Env reflections are scaled by the lightmap brightness (no sky reflected in a dark corner). At night the lightmap
// fades out and the normal lighting comes back (giMix = day). ?gi=full|indirect|off overrides the file's mode;
// ?gigain=<x> scales it (stand-in for eye adaptation until the engine has auto exposure indoors).
const GI_FRAG = /* glsl */`
#if defined( USE_LIGHTMAP ) || defined( GI_CONST )
	{
		#ifdef GI_CONST
		vec3 giE = giConst;                // meshes without lightmap UVs (furniture): the room's mean irradiance
		#else
		vec3 giE = mix( texture2D( lightMap, vLightMapUv ).rgb, texture2D( giMapB, vLightMapUv ).rgb, giK ) * giScale;
		#endif
		vec3 giDiffuse = giE * BRDF_Lambert( material.diffuseColor );
		float giL = dot( giE, vec3( 0.2126, 0.7152, 0.0722 ) );
		reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, giDiffuse, giMix );
		reflectedLight.directDiffuse *= mix( 1.0, giDirect, giMix );
		reflectedLight.directSpecular *= mix( 1.0, giDirect, giMix );
		reflectedLight.indirectSpecular *= mix( 1.0, clamp( giL / giOpen, 0.03, 1.0 ), giMix );
	}
#endif
`;
export async function installGI(ctx, root, gltf) {
  const { THREE } = ctx, G = gltf.userData.neuGI, q = new URLSearchParams(location.search);
  const mode = q.get('gi') || G.mode === 'both' && 'indirect' || G.mode;
  if (mode === 'off' || !G.keys[mode]) return;
  const keys = await Promise.all(G.keys[mode].map(async (k) => {
    const t = await gltf.parser.getDependency('texture', k.texture);
    t.colorSpace = THREE.SRGBColorSpace; t.channel = 2; t.flipY = false; t.needsUpdate = true;
    state.stats.set(`gi:${t.source.uuid}`, { bytes: 0, gpu: gpuBytes(t) });
    return { h: k.h, t };
  }));
  const gain = +q.get('gigain') || G.gain || 1;
  const U = { giMapB: { value: keys[0].t }, giK: { value: 0 }, giScale: { value: G.scale * gain },
    giMix: { value: 1 }, giDirect: { value: mode === 'full' ? 0 : 1 }, giOpen: { value: 3.0 }, giConst: { value: new THREE.Color() } };
  const means = G.keys[mode].map((k) => k.mean || 0.1);
  const mats = new Set(), consts = new Map();
  const patch = (m, constant) => {
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, P = THREE.Material.prototype;
    m.onBeforeCompile = function (sh, r) {
      if (prev !== P.onBeforeCompile) prev.call(this, sh, r);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = (constant ? '#define GI_CONST\n' : '') + 'uniform sampler2D giMapB;\nuniform float giK, giScale, giMix, giDirect, giOpen;\nuniform vec3 giConst;\n'
        + sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + GI_FRAG);
    };
    m.customProgramCacheKey = function () { return (prevKey !== P.customProgramCacheKey ? prevKey.call(this) : '') + (constant ? '|giC' : '|gi'); };
    m.needsUpdate = true;
  };
  const skip = (m) => !m || m.transparent || /glass|lamp|light|sign|text/i.test(m.name || '');
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.uv2) return;
    for (const m of [].concat(o.material)) {
      if (skip(m) || mats.has(m)) continue;
      mats.add(m);
      m.lightMap = keys[0].t; m.lightMapIntensity = 0; // the patch below does the lighting; three's own add stays 0
      patch(m, false);
    }
  });
  // meshes without lightmap UVs (furniture left out of the atlas) that share a lightmapped material: a constant-GI
  // clone of the material (one per material, so draw calls do not change)
  root.traverse((o) => {
    if (!o.isMesh || o.geometry.attributes.uv2) return;
    const arr = [].concat(o.material).map((m) => {
      if (skip(m)) return m;
      if (!consts.has(m)) { const c = m.clone(); c.lightMap = null; c.onBeforeCompile = m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile || mats.has(m) ? THREE.Material.prototype.onBeforeCompile : m.onBeforeCompile; patch(c, true); consts.set(m, c); }
      return consts.get(m);
    });
    o.material = Array.isArray(o.material) ? arr : arr[0];
  });
  const update = (t) => {
    const h = t.hours; let a = keys[0], b = keys[0];
    for (let i = 0; i < keys.length; i++) { if (keys[i].h <= h) a = keys[i]; if (keys[i].h >= h) { b = keys[i]; break; } b = keys[i]; }
    const k = b.h > a.h ? (h - a.h) / (b.h - a.h) : 0;
    for (const m of mats) if (m.lightMap !== a.t) m.lightMap = a.t;
    U.giMapB.value = b.t; U.giK.value = THREE.MathUtils.clamp(k, 0, 1);
    const ia = keys.indexOf(a), ib = keys.indexOf(b), mE = (means[ia] + (means[ib] - means[ia]) * U.giK.value) * gain;
    U.giConst.value.setRGB(mE, mE * 0.97, mE * 0.92);
    U.giMix.value = t.day ?? (1 - (t.night || 0));
  };
  if (ctx.time) ctx.time.onChange(update);
  root.userData.gi = { mode, keys: keys.map((k) => k.h), materials: mats.size, uniforms: U };
  console.log(`[gi] ${mode}: ${mats.size} materials, keys ${keys.map((k) => k.h).join('/')}h`);
}
