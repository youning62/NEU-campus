import * as THREE from 'three';
import data from './data/osm.json';
import { createEngine } from './core/engine.js';
import { createPlayer } from './core/player.js';
import { createHUD, NEU_NAMES } from './core/hud.js';
import { createPerf } from './core/perf.js';
import { createFootprints } from './core/footprints.js';
import { MODULES as LEGACY_MODULES } from './world/index.js';
import { ENTRIES as BUILDING_ENTRIES } from './world/b/_registry.js';
import { ENTRIES as SHOPBLOCK_ENTRIES } from './world/shopblocks/_registry.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLB } from './world/b/_glb.js';
import { addGLB } from './world/lib/glb.js';
import { applySurfaces } from './world/lib/surfaces.js';
import { createFarCull } from './world/lib/farCull.js';
import { shareTextures } from './world/lib/texShare.js';
import { installSeasons } from './world/lib/seasonal.js';
import { installPitFill } from './world/lib/pitFill.js';
import { installWeather, setWeatherQuality } from './core/weather.js';
import { getSeason, setSeason } from './core/season.js';
import { MODES } from './modes/registry.js';
import { createWarmup } from './core/warmup.js';
import { createShadowPolicy } from './core/shadows.js';

const loading = document.getElementById('loading');
const bar = document.getElementById('loading-bar');
const status = document.getElementById('loading-status');
const tick = () => new Promise((r) => requestAnimationFrame(() => r()));

async function start() {
  const ctx = createEngine(document.getElementById('c'), data);
  ctx.footprints = createFootprints(data);
  ctx.NEU_NAMES = NEU_NAMES;
  // Shared shopfront list: shop blocks / building modules push {edge:[[x,z],[x,z]], awningDepth (m), name?}
  // during build(); streetscape modules (which run later) read it, e.g. for tree / lamp clearance from awnings.
  ctx.shopfronts = [];
  window.__ctx = ctx;
  // Core campus (Snell / main gate / Curry loop + the quads) stays full quality; the periphery (MFA, west
  // Huntington, Green Line portal, Fenway, Columbus...) is culled to proxies sooner and casts no shadows.
  // ctx.coreFactor(x, z): 0 inside the core, ramping to 1 at coreRadius + 300 m (for fading expensive effects).
  ctx.coreCenter = new THREE.Vector3(60, 0, 60); ctx.coreRadius = 190;
  ctx.coreFactor = (x, z) => THREE.MathUtils.clamp((Math.hypot(x - ctx.coreCenter.x, z - ctx.coreCenter.z) - ctx.coreRadius) / 300, 0, 1);

  // 1) Per-building modules (src/world/b/<region>/<slug>.js) and shop blocks (src/world/shopblocks/*.js)
  //    OVERRIDE the round-1 modules: the buildings / POIs they claim are hidden from legacy modules.
  const overrides = new Set(), claimedPois = new Set(), hiddenRoads = [], hiddenAreas = [], owner = new Map();
  for (const e of [...BUILDING_ENTRIES, ...SHOPBLOCK_ENTRIES]) {
    for (const r of e.mod.replaces || []) {
      if (owner.has(r)) console.warn(`[overlap] ${r} replaced by both ${owner.get(r)} and ${e.path}`);
      owner.set(r, e.path); overrides.add(r);
    }
    for (const r of e.mod.hidesRoads || []) hiddenRoads.push(r);
    for (const r of e.mod.hidesAreas || []) hiddenAreas.push(r);
    for (const r of e.mod.claimsPois || []) claimedPois.add(r);
  }
  const isOverridden = (b) => overrides.has(b.id) || (b.name && overrides.has(b.name));
  const poiKey = (p) => `${p.name}@${Math.round(p.x)},${Math.round(p.z)}`;
  const isPoiClaimed = (p) => claimedPois.has(p.name) || claimedPois.has(poiKey(p));
  ctx.isOverridden = isOverridden; ctx.isPoiClaimed = isPoiClaimed; ctx.poiKey = poiKey;
  const legacyData = { ...data, buildings: data.buildings.filter((b) => !isOverridden(b)), pois: data.pois.filter((p) => !isPoiClaimed(p)),
    roads: data.roads.filter((r) => !hiddenRoads.some((h) => (typeof h === 'string' ? r.name === h : h.name === r.name && (() => { const q = h.last ? r.p[r.p.length - 1] : r.p[0]; return Math.hypot(q[0] - h.near[0], q[1] - h.near[1]) < (h.r || 60) && (!h.near2 || Math.hypot(r.p[r.p.length - 1][0] - h.near2[0], r.p[r.p.length - 1][1] - h.near2[1]) < (h.r || 60)); })()))),
    // hidesAreas: area name (string) or { name?, k?, near:[x,z], r? } matched against the area's centroid
    areas: (data.areas || []).filter((a) => !hiddenAreas.some((h) => {
      if (typeof h === 'string') return a.name === h;
      if (h.name && a.name !== h.name) return false;
      if (h.k && a.k !== h.k) return false;
      if (!h.near) return true;
      const n = a.p.length, cx = a.p.reduce((s, q) => s + q[0], 0) / n, cz = a.p.reduce((s, q) => s + q[1], 0) / n;
      return Math.hypot(cx - h.near[0], cz - h.near[1]) < (h.r || 30);
    })) };
  // legacy modules see filtered data; writes (ctx.ground = …) go through to the real ctx
  const legacyCtx = new Proxy(ctx, { get: (t, k) => (k === 'data' ? legacyData : t[k]), set: (t, k, v) => { t[k] = v; return true; } });
  const LI = LEGACY_MODULES.findIndex((m) => m.name === 'shops');
  const MODULES = [
    ...LEGACY_MODULES.slice(0, LI).map((m) => ({ ...m, ctx: legacyCtx })),
    ...BUILDING_ENTRIES.map((e) => ({ name: 'b/' + e.name, mod: e.mod, ctx, quiet: true })),
    ...SHOPBLOCK_ENTRIES.map((e) => ({ name: 'shopblocks/' + e.name, mod: e.mod, ctx, quiet: true })),
    ...LEGACY_MODULES.slice(LI).map((m) => ({ ...m, ctx: legacyCtx })),
  ];

  // collect OSM buildings replaced by hand-modeled modules (ids "w123"/"r45" or exact names)
  const replaced = new Set(overrides);
  for (const m of LEGACY_MODULES) for (const r of m.mod.replaces || []) replaced.add(r);
  ctx.replaced = replaced;
  ctx.isReplaced = (b) => replaced.has(b.id) || (b.name && replaced.has(b.name));

  // 2) default colliders + labels for every near OSM building
  for (const b of data.buildings) {
    if (b.far) continue;
    if (!ctx.isReplaced(b) && (b.minh || 0) < 2.2 && b.type !== 'roof' && !b.part) ctx.colliders.addPolygon(b.p, b.minh || 0, b.h);
    if (b.name && !b.part) {
      const neu = /Northeastern/i.test(b.op || '') || NEU_NAMES.test(b.name);
      ctx.labels.add({ name: b.name, poly: b.p, kind: neu ? 'NEU' : 'building', teleport: neu ? null : undefined, priority: neu ? 1 : 0, neu });
    }
  }

  const player = createPlayer(ctx);
  ctx.player = player;
  const hud = createHUD(ctx, player);
  // game modes (src/modes/registry.js): 'walk' (default) | 'kart' (校园卡丁车 Campus Kart, src/modes/kart/) |
  // 'sniper' (狙击对局 Sniper Duel, src/modes/sniper/). Lazily evaluated (dynamic import): with a mode off nothing of
  // it runs or exists. HUD menu (M) or ?mode=<name>.
  ctx.mode = null;
  ctx.setMode = async (m) => {
    if (ctx.mode && ctx.mode.name === m) return null;
    if (ctx.mode) ctx.mode.exit();
    return MODES[m] ? MODES[m].enter(ctx) : null;
  };

  // 3) build world modules in order
  for (let i = 0; i < MODULES.length; i++) {
    const { name, mod, ctx: mctx, quiet } = MODULES[i];
    status.textContent = `Building ${name}…`;
    bar.style.width = `${(i / MODULES.length) * 100}%`;
    if (!quiet || i % 8 === 0) await tick();
    const t0 = performance.now();
    const before = new Set(ctx.scene.children); // tag what each module adds (used by tools/export-glb.mjs)
    try { await mod.build(mctx); }
    catch (e) { console.error(`[module ${name}]`, e); }
    for (const o of ctx.scene.children) if (!before.has(o) && !o.userData.module) o.userData.module = name;
    // Blender pipeline: if assets/glb/... exists for this module, its meshes replace the JS-built ones
    // (colliders, labels, doors and POIs from build() stay). ?noglb shows the JS version for comparison.
    // a module stubbed out by build --only must not load its GLB (it would z-fight the generic OSM box it no longer replaces)
    if (GLB[name] && !mod.__stub && !new URLSearchParams(location.search).has('noglb')) {
      const objs = ctx.scene.children.filter((c) => c.userData.module === name);
      // the JS materials, in GLTFExporter order (Blender names unnamed ones "Material_<i>"), so addGLB can
      // restore what glTF can't carry: linear (data) texture colour space and kit shader patches
      const jsMats = [], seen = new Set();
      for (const o of objs) o.traverse((m) => { if (m.material) for (const x of [].concat(m.material)) if (!seen.has(x)) { seen.add(x); jsMats.push(x); } });
      for (const o of objs) ctx.scene.remove(o); // no dispose: kit geometries/materials are shared between modules
      try { const root = await addGLB(ctx, GLB[name], { jsMats }); root.userData.module = name; root.userData.glb = true; applySurfaces(ctx, root, name); } // applySurfaces: ground-surface classes (lib/surfaces.js; high/ultra only)
      catch (e) { console.error(`[glb ${name}]`, e); }
    } else if (ctx.enhancer) for (const o of ctx.scene.children) if (o.userData.module === name) applySurfaces(ctx, o, name); // JS-built site modules
    const dt = performance.now() - t0;
    if (!quiet || dt > 150) console.log(`[module ${name}] ${dt.toFixed(0)} ms`);
  }

  // perf pass (src/world/lib/texShare.js, ?perftex=0): byte-identical GLB images share one texture; runs before
  // anything is drawn (nothing is on the GPU yet)
  try { const st = shareTextures(ctx); if (st) { ctx.texShare = st; console.log(`[texShare] ${JSON.stringify(st)}`); } } catch (e) { console.error('[texShare]', e); }
  // pit fill (thin-layer fix, owner shots 133/134): baked closers for see-through gaps at the foot of the lowered
  // Curry-block walls (src/world/lib/pitFill.js); appearance only, ?nopitfill off
  try { installPitFill(ctx); } catch (e) { console.error('[pitfill]', e); }
  // seasons (src/core/season.js, ?season=, key J): treekit / leaf_ GLB materials and grass in the scene follow the season
  try { ctx.seasons = installSeasons(ctx); } catch (e) { console.error('[season]', e); }
  // weather: snow + cover (winter), falling leaves + litter (autumn); ?weather=0 off; density ctx.setWeatherQuality(level)
  try { ctx.weather = installWeather(ctx); ctx.setWeatherQuality = setWeatherQuality; } catch (e) { console.error('[weather]', e); }
  ctx.season = { get: getSeason, set: setSeason };
  // dev hook: add a GLB (Uint8Array) to the scene and re-scan it for season materials (tests of season exports)
  window.__addSeasonGLB = async (u8) => { const root = await addGLB(ctx, u8); root.userData.module = 'seasonTest'; ctx.seasons = installSeasons(ctx); return root; };

  // Blender pipeline hooks (tools/export-glb.mjs): list modules and export one module's objects as GLB (base64)
  window.__moduleNames = () => [...new Set(ctx.scene.children.map((o) => o.userData.module).filter((m) => m && m !== 'farProxy'))];
  window.__exportGLB = (name) => new Promise((res, rej) => {
    const objs = ctx.scene.children.filter((o) => o.userData.module === name);
    if (!objs.length) return res(null);
    // day/night emissive of every material, sampled once for the whole scene (time.set is slow: env map rebuild)
    if (!window.__nightSampled) {
      window.__nightSampled = true;
      const all = new Set(); ctx.scene.traverse((m) => { if (m.material) [].concat(m.material).forEach((x) => all.add(x)); });
      const snap = () => new Map([...all].filter((m) => m.emissive).map((m) => [m, ['#' + m.emissive.getHexString(), +m.emissiveIntensity.toFixed(3)]]));
      const h0 = ctx.time.hours;
      ctx.time.set(12); const d = snap(), dn = ctx.time.night; ctx.time.set(23.5); const n = snap(), nn = ctx.time.night; ctx.time.set(h0);
      for (const m of all) { // stamps that survive Blender (custom props) so the loader can restore them
        if (m.map && m.map.colorSpace !== THREE.SRGBColorSpace) m.userData.neuMapLinear = true;
        if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) m.userData.neuPatch = m.customProgramCacheKey();
      }
      for (const [m, dv] of d) { const nv = n.get(m); if (dv[0] !== nv[0] || dv[1] !== nv[1]) m.userData.neuNight = JSON.stringify({ day: dv, night: nv, t0: dn, t1: nn }); } // a JSON string survives Blender custom props intact
    }
    new GLTFExporter().parse(objs, (buf) => {
      const u8 = new Uint8Array(buf); let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      res(btoa(s));
    }, rej, { binary: true, onlyVisible: false, maxTextureSize: 2048 });
  });
  // NEU named buildings become teleport targets (after modules so they can override)
  for (const l of ctx.labels.list) if (l.neu && l.teleport === null) {
    l.teleport = undefined; l.teleport = true;
  }
  for (const l of ctx.labels.list) if (l.teleport === true) l.teleport = { x: l.x, z: l.z };

  // initial camera: URL ?cam=x,y,z,yawDeg,pitchDeg&t=hours
  const q = new URLSearchParams(location.search);

  // Render pipeline perf (research/perf/audit.md, "Pipeline fixes"). ?pipe=0 turns all of it off for A/B.
  //   ?far=<m>      building modules (b/*, shopblocks/*) touching the core campus that are farther than this are hidden
  //                 and drawn as merged far proxies (one draw per 250 m tile). Default 350; ?far=0 = off (also ?farp).
  //   ?shadowdt=<s> shadow map is re-rendered only when the player moves > 2 m, the view turns > 8 deg,
  //                 the sun moves, or at least every <s> seconds (moving cars / people). Default 0.25; 0 = every frame.
  //   ?shadows=<m>  half-size of the sun's shadow frustum, pushed forward along the view. Default 120 (was 160, centred).
  const pipeOff = q.get('pipe') === '0';
  const farNear = pipeOff ? 0 : q.has('far') ? +q.get('far') : 350;
  const byName = new Map(), byId = new Map();
  for (const b of data.buildings) { if (b.far) continue; byId.set(b.id, b); if (b.name) (byName.get(b.name) || byName.set(b.name, []).get(b.name)).push(b); }
  const modReplaces = new Map([...BUILDING_ENTRIES.map((e) => ['b/' + e.name, e.mod]), ...SHOPBLOCK_ENTRIES.map((e) => ['shopblocks/' + e.name, e.mod])]);
  const footprintsFor = (name) => {
    const out = new Set();
    for (const r of modReplaces.get(name)?.replaces || []) { if (byId.has(r)) out.add(byId.get(r)); for (const b of byName.get(r) || []) out.add(b); }
    return [...out].filter((b) => b.p && b.p.length >= 3);
  };
  // core campus / periphery split: see ctx.coreCenter above
  //   ?farp=<m>  near radius for periphery modules (default 200)
  const farPeri = q.has('farp') ? +q.get('farp') : 200;
  if (farNear > 0) {
    const t0 = performance.now();
    const fc = createFarCull(ctx, { near: farNear, nearPeri: farPeri, core: { x: ctx.coreCenter.x, z: ctx.coreCenter.z, r: ctx.coreRadius }, hyst: 30, tile: 250, footprintsFor });
    fc.build();
    ctx.farCull = fc;
    ctx.onUpdate((dt) => fc.tick(dt));
    console.log(`[farCull] ${JSON.stringify(fc.stats())} ${(performance.now() - t0).toFixed(0)} ms`);
  }
  // graphics preset (src/core/quality.js): re-applied now that the world exists (prop shadows, leaf layer, draw distance)
  if (!q.has('q') && ctx.setQuality) ctx.setQuality(ctx.preset);
  ctx.time.set(q.has('t') ? parseFloat(q.get('t')) : 15.5);
  if (q.has('cam')) {
    const [x, y, z, yw = 0, pt = 0, fov = 0] = q.get('cam').split(',').map(Number);
    if (fov > 0) { ctx.camera.fov = fov; ctx.camera.updateProjectionMatrix(); }
    player.teleport(x, z, y, (yw * Math.PI) / 180);
    player.pitch = (pt * Math.PI) / 180;
    if (y > 3 || q.has('fly')) player.fly = true; // ?fly=1: hold the exact feet height (photo-match shots)
    if (q.has('fly')) player.noclip = true;       // ...even below a raised floor or inside a collider
  } else {
    // Centennial Common, looking toward Ell Hall / Huntington Ave
    player.teleport(72, -40, null, (175 * Math.PI) / 180); // Krentzman Quad, facing Ell Hall
  }
  if (q.has('nohud')) document.getElementById('hud').style.display = 'none';

  // perf pass (src/core/warmup.js): shader pre-compile + warm-up draws after the first frames, before the world is shown;
  // the loading screen stays up until they are done (?precompile=0 / ?perfpass=0: hidden right away, as before)
  const warm = createWarmup(ctx, { status });
  if (!warm) {
    loading.style.opacity = 0;
    setTimeout(() => loading.remove(), 600);
  }
  // frame-rate watchdog (src/core/perf.js): automatic step-down on slow machines + the numbers in the settings panel
  ctx.perf = createPerf(ctx, { q });
  { const setMode0 = ctx.setMode; ctx.setMode = (...a) => { ctx.perf?.hold(10); return setMode0(...a); }; }
  // perf pass: after a preset change (settings panel, watchdog step-down) the new shader variants are compiled and drawn
  // once while the last frame stays on screen, instead of hitching through them in the first seconds of play
  if (warm) { const setQ0 = ctx.setQuality; ctx.setQuality = (name) => { const was = ctx.preset, r = setQ0(name); if (ctx.preset !== was) warm.afterChange('preset'); return r; }; }
  // Windows: Ctrl+W / Ctrl+F4 close the tab and a page cannot block them, so ask before leaving (a crouch or item key
  // pressed out of habit would otherwise end the game). Not on macOS, where Cmd+W is a deliberate close.
  // ?noleaveguard turns it off.
  if ((/Windows/.test(navigator.userAgent) || /^Win/.test(navigator.platform || '')) && !q.has('noleaveguard')) {
    window.addEventListener('beforeunload', (e) => { e.preventDefault(); e.returnValue = ''; });
  }

  const clock = new THREE.Clock();
  let elapsed = 0, frames = 0;
  const sun = ctx.sun;
  const shadowDt = pipeOff ? 0 : q.has('shadowdt') ? +q.get('shadowdt') : 0.25;
  // shadow frustum half-size: ?shadows= > the graphics preset (quality.js shadowDist, live) > 120
  const ssFixed = pipeOff ? 160 : q.has('shadows') ? +q.get('shadows') : null;
  let SS = ssFixed ?? ctx.qualitySettings?.shadowDist ?? 120;
  const shadowFwd = pipeOff ? 0 : 0.45; // frustum centre pushed this fraction of SS ahead of the player
  Object.assign(sun.shadow.camera, { left: -SS, right: SS, top: SS, bottom: -SS });
  sun.shadow.camera.updateProjectionMatrix();
  const R = ctx.renderer;
  R.shadowMap.autoUpdate = shadowDt <= 0;
  let shAge = Infinity, shX = Infinity, shZ = Infinity, shYaw = 0, sunMoved = true;
  const lastSun = new THREE.Vector3();
  ctx.time.onChange((t) => { if (t.sunDir.distanceToSquared(lastSun) > 1e-8) { lastSun.copy(t.sunDir); sunMoved = true; } });
  ctx.shadowUpdates = 0;
  // ?shadowfit=0: the old square shadow frustum (A/B). SHADOW_H: tallest receivers that still get the fitted frustum.
  const fitShadow = q.get('shadowfit') !== '0', SHADOW_H = 60;
  const _lx = new THREE.Vector3(), _ly = new THREE.Vector3(), _lz = new THREE.Vector3(), _f = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  // perf pass (src/core/shadows.js): shadow updates only when the frustum has to move or casters changed, moving casters
  // drawn over a cached static map (?shpol=0 / ?perfpass=0: the policy below, as before; game modes always use it)
  const shFit = { x: 0, z: 0, yaw: 0 };
  const shadowPol = pipeOff || shadowDt <= 0 ? null : createShadowPolicy(ctx, {
    refit: (yw) => refitShadow(yw), sunMoved: () => sunMoved,
    fit: () => { shFit.x = shX; shFit.z = shZ; shFit.yaw = shYaw; return shFit; },
  });
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.1);
    elapsed += dt;
    if (ctx.mode) ctx.mode.update(dt); else player.update(dt);
    for (const fn of ctx.updaters) fn(dt, elapsed);
    // shadow camera follows player (pushed ahead along the view), snapped to texels to avoid shimmering.
    // On-demand: only re-rendered after a real change (see ?shadowdt above).
    const yaw = player.yaw ?? ctx.camera.rotation.y;
    shAge += dt;
    if (!shadowPol || !shadowPol.frame(dt, yaw)) {
      const moved = Math.hypot(player.pos.x - shX, player.pos.z - shZ) > 2, turned = Math.abs(Math.atan2(Math.sin(yaw - shYaw), Math.cos(yaw - shYaw))) > 0.14;
      if (R.shadowMap.autoUpdate || moved || turned || sunMoved || shAge >= shadowDt) refitShadow(yaw);
    }
    if (!ctx.renderHold) ctx.renderer.render(ctx.scene, ctx.camera); // renderHold: perf-pass warm-up running
    ctx.perf?.frame();
    hud.update(dt);
    if (++frames === 3) {
      if (warm) warm.atLoad().finally(() => { window.__ready = true; loading.style.opacity = 0; setTimeout(() => loading.remove(), 600); ctx.perf?.hold(); });
      else window.__ready = true;
    }
    requestAnimationFrame(frame);
  }
  function refitShadow(yaw) {
    {
      shX = player.pos.x; shZ = player.pos.z; shYaw = yaw; sunMoved = false; shAge = 0;
      const ssNow = ssFixed ?? ctx.qualitySettings?.shadowDist ?? 120;
      if (ssNow !== SS) { SS = ssNow; Object.assign(sun.shadow.camera, { left: -SS, right: SS, top: SS, bottom: -SS }); sun.shadow.camera.updateProjectionMatrix(); }
      const fx = player.pos.x - Math.sin(yaw) * SS * shadowFwd, fz = player.pos.z - Math.cos(yaw) * SS * shadowFwd; // yaw 0 looks north (-z)
      const d = _lz.set(ctx.time.sunDir.x, Math.max(ctx.time.sunDir.y, 0.05), ctx.time.sunDir.z).normalize(); // toward the sun
      const cam = sun.shadow.camera;
      if (pipeOff || fitShadow === false) { // the old square frustum, snapped in world x/z
        const step = (2 * SS) / sun.shadow.mapSize.x;
        _f.set(Math.round(fx / step) * step, 0, Math.round(fz / step) * step);
      } else {
        // Fit the frustum to what receives shadow: the ground disc of radius SS around the focus plus walls up to
        // SHADOW_H m, seen from the sun. The light camera's vertical axis carries ground distance x sin(elev), so a
        // low (winter) sun needs a much shorter frustum: ~2.7x the texel density along the sun at 6 deg elevation,
        // where the square frustum smeared each texel over 60 cm of ground.
        const sEl = d.y, cEl = Math.hypot(d.x, d.z);
        const top = Math.min(SS, SS * sEl + SHADOW_H * cEl), bottom = -Math.min(SS, SS * sEl + 6 * cEl);
        if (cam.top !== top || cam.bottom !== bottom || cam.right !== SS) { Object.assign(cam, { left: -SS, right: SS, top, bottom }); cam.updateProjectionMatrix(); }
        // snap the focus to whole texels in light space (three's shadow camera: lookAt along -d with up = +y), so the
        // shadow edges stay put while the player walks instead of crawling (world x/z snapping did not line up with
        // the rotated light grid)
        _lx.crossVectors(_up, d).normalize(); _ly.crossVectors(d, _lx);
        const tx = (2 * SS) / sun.shadow.mapSize.x, ty = (top - bottom) / sun.shadow.mapSize.y;
        _f.set(fx, 0, fz);
        const u = _f.dot(_lx), v = _f.dot(_ly);
        _f.addScaledVector(_lx, Math.round(u / tx) * tx - u).addScaledVector(_ly, Math.round(v / ty) * ty - v);
      }
      sun.target.position.copy(_f);
      sun.position.copy(_f).addScaledVector(d, 800);
      R.shadowMap.needsUpdate = true; ctx.shadowUpdates++;
    }
  }
  frame();
  if (MODES[q.get('mode')]) ctx.setMode(q.get('mode')).catch((e) => console.error('[mode ' + q.get('mode') + ']', e));
}

start().catch((e) => { console.error(e); status.textContent = 'Error: ' + e.message; });
