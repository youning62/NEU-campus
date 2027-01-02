// Graphics-quality presets: 低画质 Low / (中画质 Medium, perf pass) / 中高画质 High / 极高画质 Ultra. The one central quality config.
//   choose: ?quality=low|medium|high|ultra  >  localStorage 'neu.quality'  >  default 'high'
//   legacy ?q=low|med|high still selects the old render pipelines directly (A/B, older notes): low = original look,
//   med ~ High, high ~ Ultra.
// engine.js reads the preset at start (pipeline-level choices: material enhancement, post chain, sky visibility,
// env-map size) and applyQuality() switches everything that can change live; the HUD settings panel (key G) calls
// ctx.setQuality(name). Choices that need a reload are listed in RELOAD and the HUD says so.
import { setMaterialQuality } from '../world/lib/pbr.js';
import { perfOn } from './perfSwitch.js';

export const QUALITY_NAMES = { low: '低画质 Low', high: '中高画质 High', ultra: '极高画质 Ultra' };
export const QUALITY_ORDER = ['low', 'high', 'ultra'];
const STORE = 'neu.quality';

// pipeline   : engine render pipeline (post.js): 'med' = grade + height fog in the material shaders, no extra passes;
//              'high' = med + HDR post chain (MSAA target, GTAO, night bloom, vignette)
// post       : post chain on the 'med' pipeline: false, or 'ao' = the same chain with a lighter GTAO (contact shadows at
//              building bases, steps, under benches and canopies) - High; Ultra always runs the full chain
// enhance    : material enhancement in the core (src/world/lib/matEnhance.js) - reload to turn on/off
// skyVis     : covered-space fill occlusion (post.js installSkyVis), 5 s one-off bake - reload to turn on
// pixelRatio : cap on devicePixelRatio; resScale: render-resolution scale (< 1 renders smaller, upscaled by the canvas)
// shadowMap  : sun shadow-map size; shadowDist: half-size of the sun's shadow frustum (m, follows the player);
//              shadowNormalBias: normal offset (m), ~1.5 texels of that map (with ~3 cm of depth bias, engine.js);
// propShadows: small props (bounding radius < 1.2 m: bollards, chairs, signs) cast shadows
// envSize    : environment cube size before PMREM (64 / 256 / 512)
// far        : camera far plane (m); fogMul: fog density multiplier; farCull: module draw distance (main.js farCull)
// leaves     : seasonal leaf-card layer (treekit leaf_ materials); weather: weather.js density level ('med' at Low:
//              fewer particles but the snow cover stays, so the season still reads)
export const QUALITY_PRESETS = {
  low: { pipeline: 'med', enhance: false, skyVis: false, pixelRatio: 1, resScale: 0.8, shadowMap: 2048, shadowDist: 80, shadowNormalBias: 0.12, post: false,
    propShadows: false, envSize: 64, far: 2500, fogMul: 1.6, farCull: 250, leaves: false, weather: 'med', material: 'low' },
  high: { pipeline: 'med', enhance: true, skyVis: true, pixelRatio: 1.5, resScale: 1, shadowMap: 4096, shadowDist: 120, shadowNormalBias: 0.08, post: 'ao',
    propShadows: true, envSize: 256, far: 9000, fogMul: 1, farCull: 350, leaves: true, weather: 'high', material: 'high' },
  ultra: { pipeline: 'high', enhance: true, skyVis: true, pixelRatio: 2, resScale: 1, shadowMap: 8192, shadowDist: 150, shadowNormalBias: 0.05, post: 'full',
    propShadows: true, envSize: 512, far: 9000, fogMul: 0.75, farCull: 600, leaves: true, weather: 'ultra', material: 'ultra' },
};
export const RELOAD = ['enhance', 'skyVis']; // need a reload (see applyQuality); the post chain and the rest switch live

// Render-pipeline perf pass (src/core/perfSwitch.js; ?perfpass=0 = all of it off):
//  - ?medium=0  no 中画质 Medium: High's look (material enhancement, sky visibility, leaf layer, full-resolution maps, fog
//               and draw distance) without the post chain (no GTAO pass, no HDR MSAA target), without prop shadows, a
//               2048 shadow map over a 100 m frustum and a 1.25 pixel-ratio cap. Between Low and High in the settings
//               panel and in the watchdog's step-down ladder (src/core/perf.js)
//  - ?prcap=0   the pixel-ratio cap of every preset is at most 1.5 (Ultra was 2: 78 % more pixels on a 2x screen)
if (perfOn('medium')) {
  QUALITY_PRESETS.medium = { pipeline: 'med', enhance: true, skyVis: true, pixelRatio: 1.25, resScale: 1, shadowMap: 2048, shadowDist: 100, shadowNormalBias: 0.14, post: false,
    propShadows: false, envSize: 256, far: QUALITY_PRESETS.high.far, fogMul: 1, farCull: 300, leaves: true, weather: 'med', material: 'high' };
  QUALITY_NAMES.medium = '中画质 Medium';
  QUALITY_ORDER.splice(QUALITY_ORDER.indexOf('high'), 0, 'medium');
}
/** the preset's pixel-ratio cap (before resScale and the watchdog's scale) */
export const presetPixelRatio = (P) => (perfOn('prcap') ? Math.min(P.pixelRatio || 1, 1.5) : P.pixelRatio || 1);

/** The preset to start with. */
export function resolveQuality() {
  const q = new URLSearchParams(location.search);
  const u = q.get('quality');
  if (QUALITY_PRESETS[u]) return u;
  const legacy = q.get('q');
  if (legacy === 'low' || legacy === 'med') return legacy === 'low' ? 'low' : 'high';
  if (legacy === 'high') return 'ultra';
  try { const s = localStorage.getItem(STORE); if (QUALITY_PRESETS[s]) return s; } catch { /* file:// or private mode */ }
  return 'high';
}
export function saveQuality(name) { try { localStorage.setItem(STORE, name); } catch { /* ignore */ } }

/**
 * Apply a preset live. ctx: the engine context (renderer, scene, camera, sun, time, post hooks). Pieces that are not
 * there yet (farCull, seasons, weather before the world is built) are applied again by main.js / the next call.
 * Returns the list of settings that need a reload to take effect.
 */
export function applyQuality(ctx, name) {
  const P = QUALITY_PRESETS[name];
  if (!P) return [];
  const { renderer: R, scene, camera, sun } = ctx;
  const prev = ctx.qualitySettings;
  ctx.preset = name; ctx.qualitySettings = P;
  // resolution
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, presetPixelRatio(P)) * P.resScale * (ctx.dynScale || 1)); // dynScale: perf.js
  R.setSize(window.innerWidth, window.innerHeight);
  ctx.post?.setSize?.(window.innerWidth, window.innerHeight);
  // shadows: map size (re-allocated on next shadow render); the frustum size is main.js's (reads qualitySettings.shadowDist)
  const ms = Math.min(P.shadowMap, R.capabilities.maxTextureSize || 4096);
  if (sun.shadow.mapSize.x !== ms) {
    sun.shadow.mapSize.set(ms, ms);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  if (ctx.quality !== 'low') sun.shadow.normalBias = P.shadowNormalBias; // ~3 shadow texels: no acne, little peter-panning
  R.shadowMap.needsUpdate = true;
  setPropShadows(scene, P.propShadows);
  // draw distance and fog
  camera.far = P.far; camera.updateProjectionMatrix();
  if (scene.fog && ctx.fogBase) scene.fog.density = ctx.fogBase * P.fogMul;
  if (!new URLSearchParams(location.search).has('far')) ctx.farCull?.setNear?.(P.farCull); // ?far= wins
  // post chain (Ultra), env size: engine hooks
  ctx.setPostChain?.(P.pipeline === 'high' ? 'full' : P.post);
  ctx.setEnvSize?.(P.envSize);
  ctx.skyVis?.setEnabled(P.skyVis); // (a reload is needed to turn it on if the game started without it)
  // seasonal leaf layer, weather, material maps
  setLeafLayer(scene, P.leaves);
  try { ctx.setWeatherQuality?.(P.weather); } catch (e) { console.warn('[quality] weather', e); }
  try { setMaterialQuality(P.material); } catch (e) { console.warn('[quality] materials', e); }
  if (ctx.time && prev) ctx.time.set(ctx.time.hours); // re-render the env at the new size
  saveQuality(name);
  const S0 = ctx.startSettings || P; // what the page started with: enhancement can't be added or removed live, sky visibility can't be added
  return prev ? RELOAD.filter((k) => (k === 'enhance' ? S0.enhance !== P.enhance : P.skyVis && !S0.skyVis)) : [];
}

function setPropShadows(scene, on) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.qCast === undefined) { // classify once: small single props only
      if (!o.castShadow) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
      o.userData.qCast = !o.isInstancedMesh && r < 1.2; // instanced batches span many props: keep (one shadow draw)
    }
    if (o.userData.qCast) o.castShadow = on;
  });
}

function setLeafLayer(scene, on) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m && /^leaf_/i.test(m.name || '')) m.visible = on;
  });
}
