// Shader pre-compile and first-draw warm-up (render-pipeline perf pass). ?precompile=0 turns it off (also ?perfpass=0).
//
// On Windows, Chrome runs WebGL on Direct3D 11 (ANGLE). A material variant's shader is compiled (HLSL: tens to hundreds
// of ms) when it is first drawn, a new vertex layout for a program (the quantized GLB attributes) can need another
// vertex-shader variant at its first draw, and textures / vertex buffers upload on first use. Before this, all of that
// happened while playing: for anything behind the player at the start, in a module farCull had hidden, in a ground tile
// or an instanced band that was out of range, and for the materials the PBR library patches a few seconds after load.
// At load (and after a preset change) this module:
//   1. waits for the material library to settle (its KTX2 sets patch materials asynchronously; ?warmlib=<s> cap, 20)
//   2. renderer.compileAsync(scene) in the real render state: the post chain's target when the chain is on (no tone
//      mapping, linear output), otherwise a target that compiles exactly like the canvas; in parallel where
//      KHR_parallel_shader_compile exists (the page stays responsive while the GPU process compiles)
//   3. draws every mesh once, hidden ones too (visibility, material visibility, culling and empty instance counts are
//      forced for that draw and restored right after, in the same task), into a 4x4 offscreen target with a camera of
//      its own (layer 30), chunk by chunk (?warmchunk=<n> meshes per step), with the sun's shadow pass drawing the same
//      chunk as casters, every mesh, not only today's casters (shadow depth programs and their vertex layouts for what
//      casts later too: farCull turns the periphery's casters back on when the player leaves the core, presets switch
//      prop shadows; three's shadow pass tests layers against the rendering camera, so it sees the chunk only); every
//      texture and vertex buffer uploads on the way; then the shadow policy's restore pass (src/core/shadows.js)
//   4. the real shadow map is re-rendered on the next frame
// At load the loading screen stays up meanwhile; after a preset change the last frame stays on screen (the game keeps
// running underneath) until the new programs are ready. ctx.precompileStats has the numbers.
import * as THREE from 'three';
import { perfOn, perfNum } from './perfSwitch.js';

const LAYER = 30; // the warm-up camera's layer (31 is the visibility cull's)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function createWarmup(ctx, { status = null } = {}) {
  if (!perfOn('precompile')) return null;
  const R = ctx.renderer, scene = ctx.scene;
  const CHUNK = Math.max(50, perfNum('warmchunk', 800));
  const LIB_WAIT = perfNum('warmlib', 20) * 1000;
  const cam = new THREE.PerspectiveCamera(); // the warm-up camera (one for every run)
  const targets = {};
  const stats = { runs: [] };
  ctx.precompileStats = stats;
  let pending = 0;
  const progCount = () => (R.info.programs || []).length;
  const drawable = (o) => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.geometry && o.material;

  // 4x4 stand-in for the real target: the program variants depend only on "canvas or not" (tone mapping, output
  // colour space); a target flagged like an XR target compiles exactly as the canvas does
  function standIn() {
    const rtPost = ctx.post && ctx.post.enabled ? ctx.post.rtScene : null;
    const key = rtPost ? 'post' : 'canvas';
    if (!targets[key]) {
      const aa = !!(R.getContext().getContextAttributes() || {}).antialias;
      const t = rtPost
        ? new THREE.WebGLRenderTarget(4, 4, { type: rtPost.texture.type, samples: rtPost.samples, depthBuffer: true, stencilBuffer: true })
        : new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, stencilBuffer: true, samples: aa ? 4 : 0 });
      if (!rtPost) { t.texture.colorSpace = R.outputColorSpace; t.isXRRenderTarget = true; }
      t.texture.name = 'warmup.' + key;
      targets[key] = t;
    }
    return targets[key];
  }

  async function waitLibrary() {
    const st = ctx.enhancer && ctx.enhancer.libraryStats;
    if (!st) return { waited: 0, pending: 0 };
    const t0 = performance.now();
    while (st().pending > 0 && performance.now() - t0 < LIB_WAIT) await sleep(50);
    return { waited: Math.round(performance.now() - t0), pending: st().pending };
  }

  async function compileAll(target) {
    const t0 = performance.now(), n0 = progCount();
    const prev = R.getRenderTarget();
    let p = null;
    R.setRenderTarget(target);
    try { p = R.compileAsync(scene, ctx.camera); } finally { R.setRenderTarget(prev); }
    await p;
    return { ms: Math.round(performance.now() - t0), programs: progCount() - n0 };
  }

  // one chunk: force it drawable, render it (scene pass + shadow pass), restore - all in this task
  function drawChunk(objs, target, lights) {
    const recs = [], hidden = [], lightMasks = [], lods = [];
    for (const o of objs) {
      if (!o.parent) continue; // removed since the list was made
      const r = { o, mask: o.layers.mask, fc: o.frustumCulled, cnt: -1, mats: null, cast: o.castShadow };
      o.layers.enable(LAYER); o.frustumCulled = false; o.castShadow = true;
      if (o.isInstancedMesh && o.count === 0 && o.instanceMatrix && o.instanceMatrix.count > 0) { r.cnt = 0; o.count = 1; }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) if (m && m.visible === false) { (r.mats || (r.mats = [])).push(m); m.visible = true; }
      recs.push(r);
      for (let p = o; p; p = p.parent) {
        if (p.visible === false) { hidden.push(p); p.visible = true; }
        if (p.isLOD && p.autoUpdate) { lods.push(p); p.autoUpdate = false; } // every level, not the one for this distance
      }
    }
    for (const l of lights) { lightMasks.push(l.layers.mask); l.layers.enable(LAYER); }
    const prevT = R.getRenderTarget();
    cam.copy(ctx.camera, false); cam.layers.set(LAYER);
    R.shadowMap.needsUpdate = true;
    ctx.shadowWarm = true; // src/core/shadows.js: pass straight through
    try {
      R.setRenderTarget(target);
      R.render(scene, cam);
    } finally {
      R.setRenderTarget(prevT);
      ctx.shadowWarm = false;
      R.shadowMap.needsUpdate = true; // the real map is re-rendered on the next frame
      lights.forEach((l, i) => { l.layers.mask = lightMasks[i]; });
      for (const p of hidden) p.visible = false;
      for (const p of lods) p.autoUpdate = true;
      for (const r of recs) {
        r.o.layers.mask = r.mask; r.o.frustumCulled = r.fc; r.o.castShadow = r.cast;
        if (r.cnt >= 0) r.o.count = r.cnt;
        if (r.mats) for (const m of r.mats) m.visible = false;
      }
    }
    return recs.length;
  }

  // after a preset change: a small note over the held frame (the loading screen is gone by then)
  let note = null;
  const say = (reason, pct) => {
    const txt = '正在预热着色器 Warming up shaders…' + (pct != null ? ` ${pct}%` : '');
    if (reason === 'load') { if (status) status.textContent = txt; return; }
    if (!note && pct !== -1) {
      note = document.createElement('div');
      note.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);padding:6px 14px;border-radius:6px;background:rgba(20,20,24,.85);color:#fff;font:14px sans-serif;z-index:60;pointer-events:none';
      document.body.appendChild(note);
    }
    if (pct === -1) { if (note) note.remove(); note = null; } else note.textContent = txt;
  };

  async function run(reason) {
    const rec = { reason, t0: +(performance.now() / 1000).toFixed(2) };
    const T0 = performance.now(), p0 = progCount(), tex0 = R.info.memory.textures, geo0 = R.info.memory.geometries;
    const rt0 = R.getRenderTarget();
    try {
      say(reason);
      Object.assign(rec, { lib: await waitLibrary() });
      const target = standIn();
      rec.target = target.texture.name;
      rec.compile = await compileAll(target);
      const list = [], lights = [];
      scene.traverse((o) => { if (drawable(o)) list.push(o); else if (o.isLight) lights.push(o); });
      const t1 = performance.now();
      let drawn = 0;
      for (let i = 0; i < list.length; i += CHUNK) {
        drawn += drawChunk(list.slice(i, i + CHUNK), target, lights);
        say(reason, Math.min(100, Math.round(((i + CHUNK) / list.length) * 100)));
        await sleep(0);
      }
      // the shadow policy's restore quad (src/core/shadows.js; not in the scene): one draw as a caster, in a group
      // added for that draw only
      const sp = ctx.shadowPolicy, wq = sp && sp.warmMesh ? sp.warmMesh() : null;
      if (wq) {
        const g = new THREE.Group(); g.add(wq); scene.add(g);
        try { drawn += drawChunk([wq], target, lights); } finally { g.remove(wq); scene.remove(g); sp.invalidate(); }
      }
      rec.draw = { ms: Math.round(performance.now() - t1), objects: drawn, chunks: Math.ceil(list.length / CHUNK), shadowRestore: !!wq };
    } catch (e) {
      rec.error = String(e && e.message || e);
      console.error('[precompile]', e);
    } finally {
      if (R.getRenderTarget() !== rt0) R.setRenderTarget(rt0); // whatever happened, the frame loop gets its target back
    }
    if (reason !== 'load') say(reason, -1);
    rec.ms = Math.round(performance.now() - T0);
    rec.programs = progCount(); rec.newPrograms = rec.programs - p0;
    rec.textures = R.info.memory.textures; rec.newTextures = rec.textures - tex0; rec.newGeometries = R.info.memory.geometries - geo0;
    stats.runs.push(rec);
    console.log('[precompile] ' + JSON.stringify(rec));
    return rec;
  }

  // runs one after another; while any is queued the frame loop skips its render (ctx.renderHold: the loading screen or
  // the last frame stays up), never for longer than 20 s per run
  let queue = Promise.resolve();
  function enqueue(reason) {
    pending++;
    ctx.renderHold = true;
    const cap = setTimeout(() => { ctx.renderHold = false; }, 20000);
    const p = queue.then(() => run(reason));
    queue = p.catch(() => {}).finally(() => { clearTimeout(cap); if (--pending === 0) ctx.renderHold = false; });
    return p;
  }

  return {
    stats,
    /** at load, after the first frames (bakes, first-frame jobs): resolves when the world can be shown */
    atLoad: () => enqueue('load'),
    /** after a preset change (or another switch that swaps many materials) */
    afterChange: (reason = 'preset') => enqueue(reason),
    get busy() { return pending > 0; },
  };
}
