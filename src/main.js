import * as THREE from 'three';
import data from './data/osm.json';
import { createEngine } from './core/engine.js';
import { createPlayer } from './core/player.js';
import { createHUD, NEU_NAMES } from './core/hud.js';
import { createFootprints } from './core/footprints.js';
import { MODULES as LEGACY_MODULES } from './world/index.js';
import { ENTRIES as BUILDING_ENTRIES } from './world/b/_registry.js';
import { ENTRIES as SHOPBLOCK_ENTRIES } from './world/shopblocks/_registry.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLB } from './world/b/_glb.js';
import { addGLB } from './world/lib/glb.js';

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
    if (GLB[name] && !new URLSearchParams(location.search).has('noglb')) {
      const objs = ctx.scene.children.filter((c) => c.userData.module === name);
      // the JS materials, in GLTFExporter order (Blender names unnamed ones "Material_<i>"), so addGLB can
      // restore what glTF can't carry: linear (data) texture colour space and kit shader patches
      const jsMats = [], seen = new Set();
      for (const o of objs) o.traverse((m) => { if (m.material) for (const x of [].concat(m.material)) if (!seen.has(x)) { seen.add(x); jsMats.push(x); } });
      for (const o of objs) ctx.scene.remove(o); // no dispose: kit geometries/materials are shared between modules
      try { const root = await addGLB(ctx, GLB[name], { jsMats }); root.userData.module = name; root.userData.glb = true; }
      catch (e) { console.error(`[glb ${name}]`, e); }
    }
    const dt = performance.now() - t0;
    if (!quiet || dt > 150) console.log(`[module ${name}] ${dt.toFixed(0)} ms`);
  }

  // Blender pipeline hooks (tools/export-glb.mjs): list modules and export one module's objects as GLB (base64)
  window.__moduleNames = () => [...new Set(ctx.scene.children.map((o) => o.userData.module).filter(Boolean))];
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
  ctx.time.set(q.has('t') ? parseFloat(q.get('t')) : 15.5);
  if (q.has('cam')) {
    const [x, y, z, yw = 0, pt = 0, fov = 0] = q.get('cam').split(',').map(Number);
    if (fov > 0) { ctx.camera.fov = fov; ctx.camera.updateProjectionMatrix(); }
    player.teleport(x, z, y, (yw * Math.PI) / 180);
    player.pitch = (pt * Math.PI) / 180;
    if (y > 3) player.fly = true;
  } else {
    // Centennial Common, looking toward Ell Hall / Huntington Ave
    player.teleport(72, -40, null, (175 * Math.PI) / 180); // Krentzman Quad, facing Ell Hall
  }
  if (q.has('nohud')) document.getElementById('hud').style.display = 'none';

  loading.style.opacity = 0;
  setTimeout(() => loading.remove(), 600);

  const clock = new THREE.Clock();
  let elapsed = 0, frames = 0;
  const sun = ctx.sun;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.1);
    elapsed += dt;
    player.update(dt);
    for (const fn of ctx.updaters) fn(dt, elapsed);
    // shadow camera follows player, snapped to texels to avoid shimmering
    const step = 320 / 4096;
    const cx = Math.round(player.pos.x / step) * step, cz = Math.round(player.pos.z / step) * step;
    sun.target.position.set(cx, 0, cz);
    sun.position.set(cx + ctx.time.sunDir.x * 800, Math.max(ctx.time.sunDir.y, 0.05) * 800, cz + ctx.time.sunDir.z * 800);
    ctx.renderer.render(ctx.scene, ctx.camera);
    hud.update(dt);
    if (++frames === 3) window.__ready = true;
    requestAnimationFrame(frame);
  }
  frame();
}

start().catch((e) => { console.error(e); status.textContent = 'Error: ' + e.message; });
