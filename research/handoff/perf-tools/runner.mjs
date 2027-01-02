// Shared perf runner (P1/P2/P3): load a build ONCE, then measure the shared poses and/or the scripted walking route.
//
//   flock <lane lock> timeout 900 node runner.mjs --build=<dir> [--poses=<poses.json>] [--q=a=1&b=2] [--out=<res.json>]
//         [--mode=poses|route|both] [--only=name,name] [--no-owner] [--shots=<dir>] [--hide-life] [--w=1280 --h=720]
//         [--dt=0.05] [--route-max=<s>] [--settle=12] [--still=3] [--trace] [--teleports] [--seed=<n>] [--eval=<js>]
//         [--movers] (list shadow casters whose matrix / instances / visibility change over 3 s)
//         [--wait-lib] (after ready: run frames until the material library has bound every texture set, max 90 s)
//         [--scen-life] [--route-life] (traffic and people on in the scenarios / the route even with --hide-life)
//
// Metrics (SwiftShader here: trust counts, not absolute fps):
//   scene pass calls/tris (draws inside renderer.render(ctx.scene, ctx.camera)), shadow pass calls/tris (draws inside
//   shadowMap.render while it really renders), post/env/other draws, programs (info.programs + gl.linkProgram count),
//   textures/geometries (info.memory), texture uploads (tex*Image* calls, bytes, ms), buffer uploads, main-thread ms of
//   each game frame (the rAF callback), time inside renderer.render / shadow pass / updaters, JS heap (precise), GC
//   events (--trace), farCull swaps, env (PMREM) rebuilds (time.set), shadow re-renders per simulated second.
// Time is simulated: THREE.Clock.getDelta returns --dt (default 1/60 for poses, route dt from --dt, default 0.05), so
//   every build sees the same game time per frame whatever the wall-clock frame rate.
// Poses: per pose settle N frames, then one frame with a forced shadow render (scene + shadow counts), then
//   --still seconds standing still (main-thread ms median, shadow re-renders/s). Poses with y = "g" stand on the
//   ground; a number = exact feet height (fly + noclip).
// Route: keys [t, x, z, yawDeg, pitchDeg, mode] interpolated per frame; the walker follows (noclip, on the ground).
//   Every frame is recorded; long frames (> 40 ms and > 2x the running median) get causes attached.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)('playwright');
const argv = process.argv.slice(2);
const opt = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const flag = (k) => argv.includes(`--${k}`);
const BUILD = path.resolve(opt('build', 'dist'));
const POSES = path.resolve(opt('poses', path.join(HERE, 'poses.json')));
const OUT = path.resolve(opt('out', 'runner-result.json'));
const MODE = opt('mode', 'both');
const W = +opt('w', 1280), H = +opt('h', 720);
const Q = opt('q', '');
const SHOTS = opt('shots', '') ? path.resolve(opt('shots')) : null;
const DT_POSE = +opt('pose-dt', 1 / 60), DT_ROUTE = +opt('dt', 0.05);
const SETTLE = +opt('settle', 12), STILL = +opt('still', 3);
const ROUTE_MAX = +opt('route-max', 1e9);
const ONLY = opt('only', '') ? opt('only').split(',') : null;
const t0 = Date.now();
const log = (...a) => console.log(`[runner ${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
const poses = JSON.parse(fs.readFileSync(POSES, 'utf8'));
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ---- browser semaphore shared with tools/shot.mjs (at most SHOT_SLOTS browsers); run the whole thing under flock
const SLOTS = +(process.env.SHOT_SLOTS || 2), LOCKDIR = '/tmp/neu-shot-slots';
fs.mkdirSync(LOCKDIR, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
let slot = null;
while (slot === null) {
  for (let i = 0; i < SLOTS && slot === null; i++) {
    const f = `${LOCKDIR}/slot${i}`;
    try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; }
    catch { try { const pid = +fs.readFileSync(f, 'utf8'); if (!alive(pid) || Date.now() - fs.statSync(f).mtimeMs > 15 * 60e3) fs.rmSync(f, { force: true }); } catch {} }
  }
  if (slot === null) await new Promise((r) => setTimeout(r, 2500));
}
const release = () => { try { if (+fs.readFileSync(slot, 'utf8') === process.pid) fs.rmSync(slot, { force: true }); } catch {} };
process.on('exit', release); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { release(); process.exit(1); });

// ---- page-side instrumentation, installed before any page script runs
function initHook(args) {
  const S = window.__p2 = { phase: 'load', acc: null, lnk: [], fixedDt: 0, seedOn: args.seed != null };
  const newAcc = () => ({ links: 0, linkNames: [], compiles: 0, syncMs: 0, tex: 0, texMs: 0, texBytes: 0, texAlloc: 0, texBig: [], mip: 0, mipMs: 0, buf: 0, bufBytes: 0, draws: 0, fdraw: 0 });
  S.acc = newAcc(); S.newAcc = newAcc; S.total = newAcc();
  if (args.seed != null) { // one seeded Math.random stream per loading module (as tools/gate/snellguard.mjs)
    let el = null, key = null, st = 0;
    const h32 = (s) => { let h = 0x811c9dc5 ^ args.seed; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
    Math.random = function () {
      if (!el || !el.isConnected) el = document.getElementById('loading-status');
      const k = el && el.isConnected ? el.textContent : '(after load)';
      if (k !== key) { key = k; st = h32(k); }
      st = (st + 0x6d2b79f5) | 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const P = WebGL2RenderingContext.prototype;
  const bump = (k, v = 1) => { S.acc[k] += v; S.total[k] += v; };
  const srcBytes = (a) => { // (best effort) bytes of the last source argument
    for (let i = a.length - 1; i >= 0; i--) {
      const x = a[i];
      if (x && x.byteLength !== undefined) return x.byteLength;
      if (x && (x.width || x.videoWidth)) return (x.width || x.videoWidth) * (x.height || x.videoHeight) * 4;
    }
    return 0;
  };
  for (const name of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexSubImage3D']) {
    const f = P[name]; if (!f) continue;
    P[name] = function (...a) {
      const t = performance.now(); const r = f.apply(this, a); const ms = performance.now() - t;
      const b = srcBytes(a);
      if (b === 0 && /^texImage/.test(name)) bump('texAlloc'); else { bump('tex'); bump('texMs', ms); bump('texBytes', b); if (ms > 8 && S.acc.texBig.length < 8) S.acc.texBig.push(name + ' ' + (b / 1048576).toFixed(1) + 'MB ' + ms.toFixed(0) + 'ms'); }
      return r;
    };
  }
  for (const name of ['texStorage2D', 'texStorage3D']) { const f = P[name]; if (!f) continue; P[name] = function (...a) { bump('texAlloc'); return f.apply(this, a); }; }
  { const f = P.generateMipmap; P.generateMipmap = function (...a) { const t = performance.now(); const r = f.apply(this, a); bump('mip'); bump('mipMs', performance.now() - t); return r; }; }
  for (const name of ['bufferData', 'bufferSubData']) {
    const f = P[name]; P[name] = function (...a) { const x = a[1]; bump('buf'); bump('bufBytes', x && x.byteLength ? x.byteLength : (typeof x === 'number' ? x : 0)); return f.apply(this, a); };
  }
  { const f = P.compileShader; P.compileShader = function (...a) { bump('compiles'); return f.apply(this, a); }; }
  { const f = P.linkProgram; P.linkProgram = function (...a) { bump('links'); if (S.acc.linkNames.length < 40) S.acc.linkNames.push(S.curPass ? S.curPass() : '?'); return f.apply(this, a); }; }
  // first-time (program x vertex layout) draws: on Windows (ANGLE / D3D11) a new vertex input layout for a program
  // (e.g. quantized GLB attributes) can need a new shader variant at draw time, even after the program linked
  {
    const progId = new WeakMap(); let progN = 0, curProg = null, curVao = null;
    const vaoSt = new WeakMap(), defVao = { attrs: new Map(), sig: null };
    const stOf = (v) => { if (!v) return defVao; let s = vaoSt.get(v); if (!s) { s = { attrs: new Map(), sig: null }; vaoSt.set(v, s); } return s; };
    const att = (i) => { const s = stOf(curVao); let a = s.attrs.get(i); if (!a) { a = { on: false, f: '?', d: 0 }; s.attrs.set(i, a); } s.sig = null; return a; };
    const pairs = new Set(); S.drawPairs = pairs;
    const w = (name, fn) => { const f = P[name]; if (!f) return; P[name] = function (...a) { try { fn(a); } catch (e) { /* ignore */ } return f.apply(this, a); }; };
    { const f = P.createProgram; P.createProgram = function (...a) { const r = f.apply(this, a); if (r) progId.set(r, ++progN); return r; }; }
    w('useProgram', (a) => { curProg = a[0]; });
    w('bindVertexArray', (a) => { curVao = a[0]; });
    w('vertexAttribPointer', (a) => { att(a[0]).f = a[1] + ':' + a[2] + (a[3] ? 'n' : '') + ':' + a[4]; });
    w('vertexAttribIPointer', (a) => { att(a[0]).f = 'I' + a[1] + ':' + a[2] + ':' + a[3]; });
    w('enableVertexAttribArray', (a) => { att(a[0]).on = true; });
    w('disableVertexAttribArray', (a) => { att(a[0]).on = false; });
    w('vertexAttribDivisor', (a) => { att(a[0]).d = a[1]; });
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      w(name, (a) => {
        const s = stOf(curVao);
        if (s.sig === null) s.sig = [...s.attrs].filter((e) => e[1].on).sort((x, y) => x[0] - y[0]).map(([i, e]) => i + '=' + e.f + (e.d ? '/' + e.d : '')).join(',');
        const k = (progId.get(curProg) || 0) + '|' + s.sig + (/Elements/.test(name) ? '|' + a[name === 'drawRangeElements' ? 4 : 2] : '');
        bump('draws');
        if (!pairs.has(k)) { pairs.add(k); bump('fdraw'); }
      });
    }
  }
  // sync points where a compile / link is waited for
  for (const name of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getUniformLocation', 'getActiveUniform', 'getAttribLocation']) {
    const f = P[name]; P[name] = function (...a) { const t = performance.now(); const r = f.apply(this, a); bump('syncMs', performance.now() - t); return r; };
  }
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', ...(opt('js-heap', '') ? [`--js-flags=--max-old-space-size=${opt('js-heap')}`] : [])] });
const result = { build: BUILD, q: Q, w: W, h: H, startedAt: new Date().toISOString(), poses: [], route: null, errors: [] };
const procRss = () => { // renderer + GPU process RSS (MB) of this browser
  try {
    const root = process.pid; // this runner's descendants = its own browser only
    const kids = []; const walk = (pid) => { for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); const pp = +st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; if (pp === pid) { kids.push(+d); walk(+d); } } catch {} } };
    walk(root);
    const out = { gpu: 0, renderer: 0 };
    for (const pid of kids) { try { const cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'); const rss = +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${pid}/status`, 'utf8')) || [0, 0])[1] / 1024; if (cmd.includes('--type=gpu-process')) out.gpu += rss; else if (cmd.includes('--type=renderer')) out.renderer += rss; } catch {} }
    return { gpu: Math.round(out.gpu), renderer: Math.round(out.renderer) };
  } catch { return null; }
};
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = result.errors;
  page.on('console', (m) => { const t = m.text(); if (/GL Driver|GPU stall/.test(t)) return; if (m.type() === 'error') { if (errors.length < 60) errors.push(t.slice(0, 300)); } else if (/^\[(p2|perf|precompile|shadow|farCull|quality)/.test(t)) console.log('  page:', t.slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const seed = opt('seed', '') !== '' ? +opt('seed') : null;
  await page.addInitScript(initHook, { seed });
  if (flag('trace')) await browser.startTracing(page, { path: OUT.replace(/\.json$/, '') + '-trace.json', categories: ['disabled-by-default-v8.gc', 'v8', 'blink.user_timing'] });
  const p0 = poses.owner && !flag('no-owner') ? poses.owner : (poses.poses || [])[0];
  const c0 = p0.cam.map((v) => (v === 'g' ? 0 : v));
  const url = 'file://' + path.join(BUILD, 'dev.html') + `?cam=${c0.join(',')}&nohud=1` + (p0.t != null && !/(^|&)t=/.test(Q) ? `&t=${p0.t}` : '') + (Q ? '&' + Q : '');
  log('load', url);
  const tl = Date.now();
  await page.goto(url, { timeout: 600000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000, polling: 500 });
  result.loadSec = +((Date.now() - tl) / 1000).toFixed(1);
  log(`ready in ${result.loadSec} s`);

  // ---- after ready: renderer hooks, fixed clock, frame recorder
  result.atReady = await page.evaluate(() => {
    const S = window.__p2, ctx = window.__ctx, R = ctx.renderer, THREE = ctx.THREE;
    S.readyTotals = JSON.parse(JSON.stringify(S.total));
    const info = R.info;
    // fixed simulated time
    const gd = THREE.Clock.prototype.getDelta;
    THREE.Clock.prototype.getDelta = function () { const d = gd.call(this); return S.fixedDt > 0 ? S.fixedDt : d; };
    // pass attribution: stack of render(scene, camera) calls + shadow flag
    const stack = [];
    let inShadow = false;
    S.curPass = () => inShadow ? 'shadow' : !stack.length ? 'compile/other' : stack[stack.length - 1];
    const passOf = (s, c) => (s === ctx.scene ? (c === ctx.camera ? 'scene' : 'scene-other-cam') : s && s.isScene && s.children.length < 4 && s.children[0] && s.children[0].isMesh && c && c.isOrthographicCamera ? 'post' : s && s.isMesh ? 'post' : 'other');
    const F = S.frame = { scene: [0, 0], shadow: [0, 0], post: [0, 0], other: [0, 0], renderMs: 0, shadowMs: 0, shadowRendered: 0, renders: 0 };
    const upd0 = info.update;
    info.update = function (count, mode, inst) {
      upd0.call(this, count, mode, inst);
      const tris = mode === 4 ? inst * (count / 3) : 0;
      const k = inShadow ? 'shadow' : !stack.length ? 'other' : stack[stack.length - 1];
      const b = F[k === 'scene' ? 'scene' : k === 'shadow' ? 'shadow' : k === 'post' ? 'post' : 'other'];
      b[0]++; b[1] += tris;
    };
    const sm = R.shadowMap, smr = sm.render;
    sm.render = function (lights, scene, camera) {
      const will = this.enabled && (this.autoUpdate || this.needsUpdate) && lights.length > 0;
      if (!will) return smr.call(this, lights, scene, camera);
      const t = performance.now(); inShadow = true;
      try { return smr.call(this, lights, scene, camera); } finally { inShadow = false; F.shadowMs += performance.now() - t; F.shadowRendered++; }
    };
    const rr = R.render;
    R.render = function (s, c) {
      const top = stack.length === 0, t = performance.now();
      stack.push(passOf(s, c)); F.renders++;
      try { return rr.call(this, s, c); } finally { stack.pop(); if (top) F.renderMs += performance.now() - t; }
    };
    // env rebuilds (time.set -> PMREM)
    const ts = ctx.time.set; S.envSets = 0; S.envMs = 0;
    ctx.time.set = function (h) { const t = performance.now(); try { return ts.call(this, h); } finally { S.envSets++; S.envMs += performance.now() - t; } };
    // updater timing
    S.upd = [];
    for (let i = 0; i < ctx.updaters.length; i++) {
      const fn = ctx.updaters[i], rec = { i, src: String(fn).slice(0, 80).replace(/\s+/g, ' '), ms: 0, calls: 0, max: 0 };
      S.upd.push(rec);
      ctx.updaters[i] = function (...a) { const t = performance.now(); try { return fn.apply(this, a); } finally { const d = performance.now() - t; rec.ms += d; rec.calls++; if (d > rec.max) rec.max = d; if (d > S.updTop[1]) S.updTop = [i, d]; } };
    }
    S.updTop = [-1, 0];
    // frame recorder: wraps the game's rAF callback
    S.frames = []; S.rec = false; S.pre = null; S.i = 0;
    const progIds = new Set((info.programs || []).map((p) => p.id));
    S.newPrograms = [];
    const raf0 = S.raf0 = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf0((ts) => {
      if (S.pre) { try { S.pre(S.i); } catch (e) { console.log('[p2] pre error ' + e.message); } }
      for (const k of ['scene', 'shadow', 'post', 'other']) { F[k][0] = 0; F[k][1] = 0; }
      F.renderMs = 0; F.shadowMs = 0; F.shadowRendered = 0; F.renders = 0;
      S.acc = S.newAcc(); S.updTop = [-1, 0];
      const env0 = S.envSets, envMs0 = S.envMs;
      const fc = ctx.farCull ? ctx.farCull.stats().changes : 0;
      const heap0 = performance.memory ? performance.memory.usedJSHeapSize : 0;
      const shU0 = ctx.shadowUpdates || 0, SS0 = ctx.shadowStats, st0 = SS0 ? SS0.statics : 0, dy0 = SS0 ? SS0.dynamics : 0;
      const t = performance.now();
      cb(ts);
      const ms = performance.now() - t;
      S.i++;
      if (!S.rec) return;
      const heap1 = performance.memory ? performance.memory.usedJSHeapSize : 0;
      let newProg = [];
      const progs = info.programs || [];
      if (progs.length) for (const p of progs) if (!progIds.has(p.id)) { progIds.add(p.id); newProg.push(p.name || p.type || '?'); S.newPrograms.push({ frame: S.frames.length, name: p.name, key: String(p.cacheKey).slice(0, 160) }); }
      const A = S.acc;
      S.frames.push({
        t: +S.tSim.toFixed(3), x: +ctx.player.pos.x.toFixed(1), z: +ctx.player.pos.z.toFixed(1), mode: S.mode || '',
        ms: +ms.toFixed(2), renderMs: +F.renderMs.toFixed(2), shadowMs: +F.shadowMs.toFixed(2), sh: F.shadowRendered, shReq: (ctx.shadowUpdates || 0) - shU0,
        shStatic: SS0 ? ctx.shadowStats.statics - st0 : null, shDyn: SS0 ? ctx.shadowStats.dynamics - dy0 : null,
        calls: F.scene[0], tris: F.scene[1], shCalls: F.shadow[0], shTris: F.shadow[1], postCalls: F.post[0], otherCalls: F.other[0],
        programs: progs.length, newProg, links: A.links, compiles: A.compiles, syncMs: +A.syncMs.toFixed(1), draws: A.draws, fdraw: A.fdraw,
        tex: A.tex, texMs: +A.texMs.toFixed(1), texMB: +(A.texBytes / 1048576).toFixed(2), texAlloc: A.texAlloc, texBig: A.texBig, mip: A.mip, mipMs: +A.mipMs.toFixed(1),
        buf: A.buf, bufKB: Math.round(A.bufBytes / 1024), textures: info.memory.textures, geometries: info.memory.geometries,
        heapMB: +(heap1 / 1048576).toFixed(1), heapDropMB: heap1 < heap0 ? +((heap0 - heap1) / 1048576).toFixed(1) : 0,
        farCull: (ctx.farCull ? ctx.farCull.stats().changes : 0) - fc, env: S.envSets - env0, envMs: +(S.envMs - envMs0).toFixed(1),
        updTop: S.updTop[0] >= 0 ? [S.updTop[0], +S.updTop[1].toFixed(1)] : null,
      });
    });
    const ext = R.extensions, gl = R.getContext();
    return {
      programs: (info.programs || []).length, textures: info.memory.textures, geometries: info.memory.geometries,
      totals: S.readyTotals, parallelCompile: !!(ext && ext.get && ext.get('KHR_parallel_shader_compile')),
      preset: ctx.preset, quality: ctx.quality, pixelRatio: R.getPixelRatio(), shadowMapSize: ctx.sun.shadow.mapSize.x, far: ctx.camera.far,
      post: !!(ctx.post && ctx.post.enabled), season: ctx.season ? ctx.season.get() : null, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(0) : null,
      gpu: (() => { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return '?'; } })(),
      updaters: window.__p2.upd.map((u) => u.src),
      precompile: ctx.precompileStats || null, drawPairs: S.drawPairs ? S.drawPairs.size : null,
    };
  });
  result.atReady.rss = procRss();
  log('at ready', JSON.stringify({ ...result.atReady, updaters: result.atReady.updaters.length, totals: undefined }));

  if (flag('teleports')) {
    result.teleports = await page.evaluate(() => window.__ctx.labels.list.filter((l) => l.teleport).map((l) => ({ name: l.name, x: +(l.teleport.x ?? l.x).toFixed(2), z: +(l.teleport.z ?? l.z).toFixed(2), y: l.teleport.y ?? null, yawDeg: l.teleport.yaw != null ? +((l.teleport.yaw * 180) / Math.PI).toFixed(2) : null, kind: l.kind || '' })));
    log(`teleports: ${result.teleports.length}`);
  }
  if (flag('wait-lib')) { // let the material library bind its last texture sets first (same materials in every build)
    const tw = Date.now();
    result.libWait = await page.evaluate(() => new Promise((res) => {
      const ctx = window.__ctx, st = ctx.enhancer && ctx.enhancer.libraryStats, t0 = performance.now();
      const f = () => { const p = st ? st().pending : 0; if (p === 0 || performance.now() - t0 > 90000) res({ pending: p, ms: Math.round(performance.now() - t0) }); else window.__p2.raf0(f); };
      f();
    }));
    log(`library wait ${(Date.now() - tw) / 1000} s`, JSON.stringify(result.libWait));
  }
  const checkpoint = (k) => { try { result.checkpoint = k; fs.writeFileSync(OUT, JSON.stringify(result, null, 1)); } catch { /* ignore */ } }; // partial results if the run dies later
  if (opt('eval', '')) { result.eval = await page.evaluate(opt('eval')); log('eval', JSON.stringify(result.eval).slice(0, 2000)); checkpoint('eval'); }

  // run n game frames (simulated dt), optionally recording (reset = clear the record first); pre(i) runs before each
  // game frame with i = 0..n-1. The driver uses the unwrapped rAF; it resolves after the n-th game frame.
  const frames = (n, { dt, rec = false, pre = null, mode = '', reset = false, progress = 0 } = {}) => page.evaluate(({ n, dt, rec, pre, mode, reset, progress }) => new Promise((res) => {
    const S = window.__p2; S.fixedDt = dt; S.mode = mode;
    if (reset) { S.frames = []; S.newPrograms = []; }
    const start = S.i, fn = pre ? new Function('i', pre) : null;
    S.pre = fn ? (gi) => fn(gi - start) : null;
    S.rec = rec;
    const f = () => {
      const k = S.i - start;
      if (progress && k > 0 && k % progress === 0 && S.lastProg !== k) { S.lastProg = k; console.log(`[p2] frame ${k}/${n}`); }
      if (k >= n) { S.pre = null; S.rec = false; res(k); } else S.raf0(f);
    };
    S.raf0(f);
  }), { n, dt, rec, pre, mode, reset, progress });

  const setPose = (p) => page.evaluate((p) => {
    const ctx = window.__ctx, pl = ctx.player, S = window.__p2;
    const [x, y, z, yw = 0, pt = 0, fov = 0] = p.cam;
    if (p.season && ctx.season && ctx.season.get() !== p.season) ctx.season.set(p.season);
    if (p.t != null && Math.abs(ctx.time.hours - p.t) > 1e-4) ctx.time.set(+p.t);
    ctx.camera.fov = fov > 0 ? fov : 70; ctx.camera.updateProjectionMatrix();
    if (ctx.mode) ctx.mode.exit?.();
    if (y === 'g') { pl.fly = false; pl.noclip = false; pl.teleport(x, z, null, (yw * Math.PI) / 180); }
    else { pl.fly = true; pl.noclip = true; pl.teleport(x, z, y, (yw * Math.PI) / 180); }
    pl.pitch = (pt * Math.PI) / 180;
    for (const n of ['life-traffic', 'life-people']) { const o = ctx.scene.getObjectByName(n); if (o) o.visible = !p.hideLife; }
    S.tSim = 0;
    return true;
  }, p);

  const summarize = (fr) => {
    const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const p95 = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]; };
    const ms = fr.map((f) => f.ms);
    return { frames: fr.length, msMedian: med(ms), msP95: p95(ms), msMax: Math.max(...ms), msNoShadowMedian: med(fr.filter((f) => !f.sh).map((f) => f.ms)), msShadowMedian: med(fr.filter((f) => f.sh).map((f) => f.ms)), shadowMsMedian: med(fr.filter((f) => f.sh).map((f) => f.shadowMs)) };
  };

  // ---------------------------------------------------------------- movers (--movers): which shadow casters change
  if (flag('movers')) {
    await page.evaluate(() => {
      const ctx = window.__ctx, S = window.__p2;
      const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
      S.moverSnap = () => { const m = new Map(); ctx.scene.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.castShadow) return; m.set(o, { v: o.isInstancedMesh ? o.instanceMatrix.version : -1, n: o.count, e: o.matrixWorld.elements.join(','), vis: vis(o), geo: o.geometry && o.geometry.id }); }); return m; };
      S.moverA = S.moverSnap(); S.moverHits = new Map();
    });
    for (let k = 0, nk = +opt('movers-n', 6); k < nk; k++) { // --movers-n=<n> rounds of 15 frames (default 6)
      await frames(15, { dt: 1 / 30 });
      await page.evaluate(() => { const S = window.__p2, B = S.moverSnap(); for (const [o, a] of B) { const b = S.moverA.get(o); if (!b) { S.moverHits.set(o, (S.moverHits.get(o) || 0) + 100); continue; } if (a.v !== b.v || a.n !== b.n || a.e !== b.e || a.vis !== b.vis || a.geo !== b.geo) S.moverHits.set(o, (S.moverHits.get(o) || 0) + 1); } S.moverA = B; });
    }
    result.movers = await page.evaluate(() => {
      const S = window.__p2, ctx = window.__ctx, out = [];
      const modOf = (o) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.module) return p.userData.module; return ''; };
      let nCast = 0, nInst = 0; ctx.scene.traverse((o) => { if ((o.isMesh) && o.castShadow) { nCast++; if (o.isInstancedMesh) nInst++; } });
      for (const [o, n] of S.moverHits) out.push({ name: o.name, type: o.type, module: modOf(o), hits: n, count: o.count, frustumCulled: o.frustumCulled });
      return { castShadowMeshes: nCast, castShadowInstanced: nInst, changed: out.sort((a, b) => b.hits - a.hits).slice(0, 80) };
    });
    log('movers', JSON.stringify(result.movers).slice(0, 3000));
    checkpoint('movers');
  }

  // ---------------------------------------------------------------- poses
  if (MODE === 'poses' || MODE === 'both' || MODE.includes('poses')) {
    const list = [];
    if (poses.owner && !flag('no-owner')) list.push({ ...poses.owner, owner: true });
    for (const p of poses.poses || []) list.push(p);
    for (const p of list) {
      if (ONLY && !ONLY.includes(p.name)) continue;
      const pp = { ...p, hideLife: flag('hide-life') || p.hideLife };
      await setPose(pp);
      await frames(SETTLE, { dt: DT_POSE, rec: true, mode: 'settle', reset: true });
      const stl = await page.evaluate(() => { const F = window.__p2.frames; const s = (k) => F.reduce((a, f) => a + (f[k] || 0), 0); return { links: s('links'), fdraw: s('fdraw'), tex: s('tex'), texMB: +s('texMB').toFixed(1), newProg: F.reduce((a, f) => a + f.newProg.length, 0), maxMs: Math.max(...F.map((f) => f.ms)) }; });
      // measured frame: force one shadow render
      await frames(1, { dt: DT_POSE, rec: true, mode: 'measure', reset: true, pre: 'window.__ctx.renderer.shadowMap.needsUpdate = true' });
      const m = await page.evaluate(() => window.__p2.frames[0]);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, p.name + '.png') });
      // standing still: main-thread ms and shadow re-renders per simulated second
      const nStill = Math.max(4, Math.round(STILL / DT_POSE));
      await frames(nStill, { dt: DT_POSE, rec: true, mode: 'still', reset: true, pre: 'window.__p2.tSim = i * ' + DT_POSE });
      const fr = await page.evaluate(() => window.__p2.frames);
      const sh = fr.reduce((a, f) => a + f.sh, 0);
      const cam = await page.evaluate(() => { const c = window.__ctx.camera.position; return [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)]; });
      const rec = {
        name: p.name, cam, calls: m.calls, tris: Math.round(m.tris), shCalls: m.shCalls, shTris: Math.round(m.shTris), postCalls: m.postCalls, otherCalls: m.otherCalls,
        programs: m.programs, textures: m.textures, geometries: m.geometries, heapMB: fr.length ? fr[fr.length - 1].heapMB : m.heapMB,
        shadowPerSec: +(sh / (fr.length * DT_POSE)).toFixed(2), staticPerSec: +(fr.reduce((a, f) => a + (f.shStatic || 0), 0) / (fr.length * DT_POSE)).toFixed(2), dynPerSec: +(fr.reduce((a, f) => a + (f.shDyn || 0), 0) / (fr.length * DT_POSE)).toFixed(2), still: summarize(fr), measuredFrameMs: m.ms, newProgAtPose: fr.reduce((a, f) => a + f.newProg.length, 0) + m.newProg.length,
        linksAtPose: fr.reduce((a, f) => a + f.links, 0) + m.links + stl.links, newPairsAtPose: fr.reduce((a, f) => a + f.fdraw, 0) + m.fdraw + stl.fdraw,
        texAtPose: fr.reduce((a, f) => a + f.tex, 0) + m.tex + stl.tex, settle: stl,
        rss: procRss(),
      };
      result.poses.push(rec);
      checkpoint('pose ' + p.name);
      log(`pose ${p.name}: calls ${rec.calls} tris ${rec.tris} | shadow ${rec.shCalls} / ${rec.shTris} | prog ${rec.programs} (+${rec.newProgAtPose}, links ${rec.linksAtPose}, pairs +${rec.newPairsAtPose}) tex ${rec.textures} | sh/s ${rec.shadowPerSec} (static ${rec.staticPerSec}, dyn ${rec.dynPerSec}) | ms med ${rec.still.msMedian?.toFixed(1)} settle max ${stl.maxMs.toFixed(0)}`);
    }
  }

  // ---------------------------------------------------------------- shadow scenarios (--mode=...scen...)
  // at one eye-level pose: standing still, walking straight (4.2 m/s), looking around (90 deg/s), flicks (180 deg in 0.3 s)
  if (MODE.includes('scen')) {
    const DT_S = +opt('scen-dt', 0.05);
    const P0 = (poses.poses || []).find((p) => p.name === opt('scen-pose', 'curry')) || (poses.poses || [])[0];
    await setPose({ ...P0, hideLife: flag('hide-life') && !flag('scen-life') }); // --scen-life: traffic and people on here
    await frames(SETTLE, { dt: DT_S });
    const SC = [
      ['still', +opt('scen-still', 2), ''],
      ['walk', +opt('scen-walk', 3), 'const S = window.__p2, pl = window.__ctx.player, t = i * S.fixedDt; pl.noclip = true; pl.pos.x = S.sc0.x - Math.sin(S.sc0.yaw) * 4.2 * t; pl.pos.z = S.sc0.z - Math.cos(S.sc0.yaw) * 4.2 * t; pl.yaw = S.sc0.yaw;'],
      ['look', +opt('scen-look', 4), 'const S = window.__p2, pl = window.__ctx.player; pl.yaw = S.sc0.yaw + i * S.fixedDt * Math.PI / 2;'],
      ['flick', +opt('scen-flick', 2), 'const S = window.__p2, pl = window.__ctx.player, t = i * S.fixedDt, k = Math.floor(t), u = Math.min(1, (t - k) / 0.3); pl.yaw = S.sc0.yaw + Math.PI * (k % 2 === 0 ? u : 1 - u);'],
    ];
    result.scenarios = [];
    for (const [name, secs, pre] of SC) {
      if (!(secs > 0)) continue;
      await page.evaluate(() => { const pl = window.__ctx.player, S = window.__p2; S.sc0 = { x: pl.pos.x, z: pl.pos.z, yaw: pl.yaw }; S.tSim = 0; });
      const n = Math.round(secs / DT_S);
      await frames(n, { dt: DT_S, rec: true, reset: true, mode: name, pre: pre || null });
      const fr = await page.evaluate(() => window.__p2.frames);
      const sum = (k) => fr.reduce((a, f) => a + (f[k] || 0), 0);
      const med = (a) => { if (!a.length) return null; const q = a.slice().sort((x, y) => x - y); return q[q.length >> 1]; };
      const rec = { name, secs, frames: fr.length, shadowRenders: sum('sh'), shadowPerSec: +(sum('sh') / secs).toFixed(2), staticPerSec: +(sum('shStatic') / secs).toFixed(2), dynPerSec: +(sum('shDyn') / secs).toFixed(2),
        shCallsMedian: med(fr.filter((f) => f.sh).map((f) => f.shCalls)), shCallsPerSec: Math.round(sum('shCalls') / secs), shTrisPerSec: Math.round(sum('shTris') / secs), callsMedian: med(fr.map((f) => f.calls)),
        msMedian: med(fr.map((f) => f.ms)), shadowMsPerSec: +(sum('shadowMs') / secs).toFixed(1), links: sum('links'), fdraw: sum('fdraw'), tex: sum('tex') };
      result.scenarios.push(rec);
      log(`scenario ${name}: shadow/s ${rec.shadowPerSec} (static ${rec.staticPerSec}, dyn ${rec.dynPerSec}) shadow calls/s ${rec.shCallsPerSec} tris/s ${rec.shTrisPerSec} | shadow ms/s ${rec.shadowMsPerSec} | ms med ${rec.msMedian}`);
    }
    result.shadowStatsScen = await page.evaluate(() => window.__ctx.shadowStats ? JSON.parse(JSON.stringify(window.__ctx.shadowStats)) : null);
    result.rssAfterScen = procRss();
    checkpoint('scen');
  }

  // ---------------------------------------------------------------- route
  if ((MODE === 'route' || MODE === 'both' || MODE.includes('route')) && poses.route) {
    const Rt = poses.route, K = Rt.keys;
    const dur = Math.min(Rt.duration, ROUTE_MAX);
    const k0 = K[0];
    await setPose({ cam: [k0[1], 'g', k0[2], k0[3], k0[4], 70], t: Rt.start?.t, season: Rt.start?.season, hideLife: flag('hide-life') && !flag('route-life') }); // --route-life: traffic and people on here
    await frames(30, { dt: DT_ROUTE });
    const before = await page.evaluate(() => { const S = window.__p2, R = window.__ctx.renderer; S.tSim = 0; for (const u of S.upd) { u.ms = 0; u.calls = 0; u.max = 0; } return { programs: (R.info.programs || []).length, textures: R.info.memory.textures, totals: JSON.parse(JSON.stringify(S.total)), env: S.envSets, pairs: S.drawPairs.size }; });
    if (flag('trace')) await page.evaluate(() => performance.mark('p2-route-start'));
    // the route driver: interpolate keys at S.tSim, set the walker, advance S.tSim by dt
    const pre = `
      const S = window.__p2, ctx = window.__ctx, pl = ctx.player, K = S.routeKeys;
      const t = S.tSim; let a = S.routeIdx || 0;
      while (a < K.length - 2 && K[a + 1][0] <= t) a++;
      S.routeIdx = a;
      const A = K[a], B = K[Math.min(a + 1, K.length - 1)], u = B[0] > A[0] ? Math.min(1, Math.max(0, (t - A[0]) / (B[0] - A[0]))) : 0;
      const d2r = Math.PI / 180;
      let dy = (B[3] - A[3]) * d2r; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      pl.fly = false; pl.noclip = true;
      pl.pos.x = A[1] + (B[1] - A[1]) * u; pl.pos.z = A[2] + (B[2] - A[2]) * u;
      pl.yaw = A[3] * d2r + dy * u; pl.pitch = (A[4] + (B[4] - A[4]) * u) * d2r;
      S.mode = A[5];
      S.tSim = t + S.fixedDt;`;
    await page.evaluate((K) => { window.__p2.routeKeys = K; window.__p2.routeIdx = 0; }, K);
    const n = Math.ceil(dur / DT_ROUTE);
    log(`route ${Rt.name}: ${dur.toFixed(1)} s simulated at dt ${DT_ROUTE} -> ${n} frames`);
    const tr = Date.now();
    // one continuous run (no unrecorded frames in between); the page logs progress
    await frames(n, { dt: DT_ROUTE, rec: true, pre, reset: true, progress: 500 });
    const out = await page.evaluate(() => { const S = window.__p2, R = window.__ctx.renderer; return { frames: S.frames, newPrograms: S.newPrograms, upd: S.upd, programs: (R.info.programs || []).length, textures: R.info.memory.textures, totals: S.total, env: S.envSets, farCull: window.__ctx.farCull ? window.__ctx.farCull.stats() : null, shadowStats: window.__ctx.shadowStats ? JSON.parse(JSON.stringify(window.__ctx.shadowStats)) : null }; });
    const fr = out.frames;
    // long frames: > 40 ms and > 2x the running median (SwiftShader makes every frame slow); attach causes
    const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)] || 0; };
    const long = [];
    for (let i = 0; i < fr.length; i++) {
      const f = fr[i];
      const win = fr.slice(Math.max(0, i - 30), i).map((g) => g.ms);
      const base = win.length >= 5 ? med(win) : med(fr.slice(0, 40).map((g) => g.ms));
      f.base = +base.toFixed(1);
      if (f.ms > 40 && f.ms > 2 * base) {
        const causes = [];
        if (f.links) causes.push(`programs+${f.links} (${[...new Set(f.newProg)].join(',')}) sync ${f.syncMs}ms`);
        if (f.fdraw) causes.push(`new program x vertex-layout draws ${f.fdraw}`);
        if (f.tex) causes.push(`tex uploads ${f.tex} ${f.texMB}MB ${f.texMs}ms`);
        if (f.mip) causes.push(`mipmaps ${f.mip} ${f.mipMs}ms`);
        if (f.sh) causes.push(`shadow render ${f.shadowMs}ms (${f.shCalls} calls)`);
        if (f.farCull) causes.push(`farCull swaps ${f.farCull}`);
        if (f.env) causes.push(`env/PMREM ${f.envMs}ms`);
        if (f.heapDropMB > 2) causes.push(`GC? heap -${f.heapDropMB}MB`);
        if (f.updTop && f.updTop[1] > 10) causes.push(`updater #${f.updTop[0]} ${f.updTop[1]}ms`);
        if (f.bufKB > 512) causes.push(`buffer uploads ${f.buf} ${f.bufKB}KB`);
        if (!causes.length) causes.push(`other (render ${f.renderMs}ms)`);
        long.push({ i, t: f.t, ms: f.ms, base: f.base, causes });
      }
    }
    const phases = {};
    for (const f of fr) { const p = phases[f.mode] || (phases[f.mode] = { frames: 0, sh: 0, st: 0, dy: 0, secs: 0 }); p.frames++; p.sh += f.sh; p.st += f.shStatic || 0; p.dy += f.shDyn || 0; p.secs += DT_ROUTE; }
    for (const p of Object.values(phases)) { p.shadowPerSec = +(p.sh / p.secs).toFixed(2); p.staticPerSec = +(p.st / p.secs).toFixed(2); p.dynPerSec = +(p.dy / p.secs).toFixed(2); p.secs = +p.secs.toFixed(1); }
    const sum = (k) => fr.reduce((a, f) => a + (f[k] || 0), 0);
    result.route = {
      name: Rt.name, dt: DT_ROUTE, simSec: +(fr.length * DT_ROUTE).toFixed(1), wallSec: +((Date.now() - tr) / 1000).toFixed(0), frames: fr.length,
      programsBefore: before.programs, programsAfter: out.programs, linksDuringRoute: out.totals.links - before.totals.links, newPrograms: out.newPrograms,
      texturesBefore: before.textures, texturesAfter: out.textures, texUploads: sum('tex'), texMB: +fr.reduce((a, f) => a + f.texMB, 0).toFixed(1),
      drawPairsBefore: before.pairs, drawPairsNew: sum('fdraw'), framesWithNewPairs: fr.filter((f) => f.fdraw).length, framesWithLinks: fr.filter((f) => f.links).length, framesWithTex: fr.filter((f) => f.tex).length,
      shadowRenders: sum('sh'), shadowPerSec: +(sum('sh') / (fr.length * DT_ROUTE)).toFixed(2), phases,
      shadowStatic: sum('shStatic'), shadowDyn: sum('shDyn'), staticPerSec: +(sum('shStatic') / (fr.length * DT_ROUTE)).toFixed(2), shadowStats: null,
      farCullSwaps: sum('farCull'), envRebuilds: out.env - before.env, heapStartMB: fr[0]?.heapMB, heapEndMB: fr[fr.length - 1]?.heapMB,
      callsMedian: med(fr.map((f) => f.calls)), trisMedian: Math.round(med(fr.map((f) => f.tris))), shCallsMedian: med(fr.filter((f) => f.sh).map((f) => f.shCalls)), shTrisMedian: Math.round(med(fr.filter((f) => f.sh).map((f) => f.shTris))),
      callsMax: Math.max(...fr.map((f) => f.calls)), ms: summarize(fr), longFrames: long.length, long,
      updaters: out.upd.map((u) => ({ i: u.i, src: u.src, msPerFrame: +(u.ms / Math.max(1, u.calls)).toFixed(3), max: +u.max.toFixed(1) })).sort((a, b) => b.msPerFrame - a.msPerFrame).slice(0, 12),
      farCull: out.farCull, rss: procRss(), shadowStatsEnd: out.shadowStats,
    };
    if (!flag('no-frames')) result.route.framesData = fr;
    log(`route done: ${fr.length} frames, links ${result.route.linksDuringRoute}, tex uploads ${result.route.texUploads}, shadow/s ${result.route.shadowPerSec}, long ${long.length}, ms med ${result.route.ms.msMedian}`);
  }
  if (flag('trace')) await browser.stopTracing();
  result.rssEnd = procRss();
} catch (e) {
  result.fatal = String(e && e.stack || e);
  console.log('FATAL', result.fatal);
} finally {
  result.sec = +((Date.now() - t0) / 1000).toFixed(0);
  fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  log('wrote', OUT);
  await browser.close();
  release();
}
