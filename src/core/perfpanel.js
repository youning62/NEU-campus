// 性能面板 Perf panel (perf pass, owner's item 5): a small corner readout to check the optimisations live.
//   toggle   key I (no Ctrl, no function key; free in campus, sniper and kart), ?perf=1 (show now), the switch in the
//            settings panel (G). The state is saved (localStorage 'neu.perfpanel'); default off.
//   ?perf=0  the panel does not exist at all (no key, no switch, no hooks). ?nohud starts it hidden (unless ?perf=1).
//   ?perfpass=0 (the perf pass's master switch) also removes it, unless ?perf=1 is given too (to compare the numbers
//   with the old behaviour: the panel only reads, it changes nothing that is drawn).
// Numbers (the text is rebuilt at most twice a second; nothing is allocated or written to the DOM per frame):
//   FPS         frames rendered per second over the last ~0.5 s; 最慢 = the slowest frame in that window (ms)
//   Draw Calls  draw calls of the last frame's main scene pass = renderer.info.render.calls read right after the scene
//               is drawn (before the post chain adds its passes).
//               +阴影 = draw calls of the last sun shadow-map re-render (three resets renderer.info after the shadow pass,
//               so info never shows them); +后期 = the post chain's full-screen passes (GTAO, denoise, bloom, final
//               composite) on presets that have them. Other passes (the sniper viewmodel, the weather top-depth map,
//               environment / PMREM rebuilds) are not counted.
//   Triangles   triangles of that scene pass (+阴影: of the last shadow re-render)
//   Geometries / Textures  renderer.info.memory: geometries / textures (render targets included) alive on the GPU
//   Programs    compiled shader programs alive (renderer.info.programs)
//   JS Heap     performance.memory.usedJSHeapSize (Chrome only; hidden elsewhere). Chrome gives pages a coarse value
//               that it refreshes only every 20 minutes unless it was started with --enable-precise-memory-info; the
//               panel marks it 粗略 while it does not move.
//   阴影重绘    sun shadow-map re-renders per second (main.js re-renders it on demand)
// renderer.info is only read: never reset, autoReset untouched. The two hooks (a pass-through around renderer.render and
// around renderer.shadowMap.render) are installed the first time the panel is shown.
const STORE = 'neu.perfpanel';
const KEY = 'KeyI';

export function createPerfPanel(ctx) {
  const q = new URLSearchParams(location.search);
  if (q.get('perf') === '0' || (q.get('perfpass') === '0' && q.get('perf') !== '1')) return null;
  let on = false;
  try { on = localStorage.getItem(STORE) === '1'; } catch { /* file:// / private mode */ }
  if (q.has('nohud')) on = false; // clean shots: only ?perf=1 shows it then
  if (q.get('perf') === '1') on = true;
  const R = ctx.renderer, info = R.info, scene = ctx.scene, camera = ctx.camera;
  // Chrome's performance.memory is a snapshot object: read it afresh at each text update (twice a second)
  const hasMem = typeof performance !== 'undefined' && !!performance.memory;
  let el = null, installed = false;
  // per-frame numbers: integers in plain variables, times (fractional ms) in a Float64Array, so a frame allocates nothing
  let depth = 0, got = false, tDone = false, sCalls = 0, sTris = 0, tCalls = 0;
  let shCalls = 0, shTris = 0, shN = 0, sh0 = 0, frames = 0;
  const T = new Float64Array(3); // [0] window start, [1] last frame, [2] slowest frame in the window (ms)
  let heapLast = -1, heapSince = 0;

  function install() {
    if (installed) return;
    installed = true;
    const inner = R.render;
    // outermost render of (scene, camera) = one frame. With the post chain the scene pass is a nested call of the same
    // pair (post.js), which returns first: that exit holds the scene pass alone; the outer exit adds the post passes
    // (post.js draws them with info.autoReset off). A pass of another scene inside the frame that resets info (the
    // sniper viewmodel, when this hook sits outside it) ends the count first.
    R.render = (s, c) => {
      if (!on) return inner.call(R, s, c);
      if (s !== scene || c !== camera) {
        if (depth > 0 && got && !tDone && info.autoReset) { tCalls = info.render.calls; tDone = true; }
        return inner.call(R, s, c);
      }
      depth++;
      try { return inner.call(R, s, c); } finally {
        depth--;
        if (!got) { got = true; sCalls = info.render.calls; sTris = info.render.triangles; }
        if (depth === 0) { if (!tDone) tCalls = info.render.calls; got = false; tDone = false; tick(); }
      }
    };
    const sm = R.shadowMap, smInner = sm.render;
    sm.render = function (lights, s, c) {
      if (!on || !sm.enabled || !(sm.autoUpdate || sm.needsUpdate) || !lights || !lights.length) return smInner.call(sm, lights, s, c);
      const c0 = info.render.calls, tr0 = info.render.triangles;
      smInner.call(sm, lights, s, c);
      shCalls = info.render.calls - c0; shTris = info.render.triangles - tr0; shN++;
      return undefined;
    };
  }
  function ensureEl() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'perf-panel';
    el.style.cssText = 'position:fixed;left:6px;top:50%;transform:translateY(-50%);z-index:40;pointer-events:none;display:none;'
      + 'font:12px/1.4 Consolas,Menlo,"Microsoft YaHei",monospace;color:#dfffe0;background:rgba(0,0,0,.62);padding:5px 9px;border-radius:6px;white-space:pre;text-shadow:none';
    el.textContent = '性能 Perf …';
    document.body.appendChild(el);
    return el;
  }
  const fmtN = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n));
  const pad = (s, n) => (s.length >= n ? s : s + ' '.repeat(n - s.length));
  function draw(now) {
    const secs = (now - T[0]) / 1000;
    const fps = frames / secs, shRate = (shN - sh0) / secs;
    const post = Math.max(0, tCalls - sCalls);
    const m = info.memory;
    let heap = '';
    if (hasMem) {
      const used = performance.memory.usedJSHeapSize;
      if (used !== heapLast) { heapLast = used; heapSince = now; }
      heap = `\nJS Heap    ${(used / 1048576).toFixed(0)} MB` + (now - heapSince > 15000 ? '（粗略）' : '');
    }
    el.textContent = `性能 Perf   I 关闭\nFPS        ${pad(fps.toFixed(0), 5)}最慢 ${T[2].toFixed(0)} ms`
      + `\nDraw Calls ${pad(String(sCalls), 5)}+阴影 ${shCalls} +后期 ${post}`
      + `\nTriangles  ${pad(fmtN(sTris), 5)} +阴影 ${fmtN(shTris)}`
      + `\nGeometries ${m.geometries}\nTextures   ${m.textures}\nPrograms   ${info.programs ? info.programs.length : 0}`
      + heap + `\n阴影重绘   ${shRate.toFixed(1)} /s`;
    frames = 0; T[0] = now; T[2] = 0; sh0 = shN;
  }
  function tick() {
    const now = performance.now();
    if (T[1] > 0 && now - T[1] > T[2]) T[2] = now - T[1];
    T[1] = now; frames++;
    if (now - T[0] >= 500) draw(now);
  }
  function set(v, save = true) {
    on = !!v;
    if (on) {
      install(); ensureEl();
      frames = 0; T[1] = 0; T[2] = 0; T[0] = performance.now(); sh0 = shN; got = false; tDone = false; depth = 0;
      el.style.display = 'block';
    } else if (el) el.style.display = 'none';
    if (save) { try { localStorage.setItem(STORE, on ? '1' : '0'); } catch { /* ignore */ } }
    return on;
  }
  window.addEventListener('keydown', (e) => {
    if (e.code !== KEY || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    set(!on);
    ctx.ui?.toast?.('性能面板 Perf panel: ' + (on ? '开 On' : '关 Off') + '（I）');
  });
  if (on) set(true, false);
  return {
    get on() { return on; },
    set,
    toggle: () => set(!on),
    /** the numbers behind the text (tests) */
    stats: () => ({ on, sceneCalls: sCalls, sceneTris: sTris, postCalls: Math.max(0, tCalls - sCalls), shadowCalls: shCalls, shadowTris: shTris, shadowRenders: shN,
      geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs ? info.programs.length : 0, heap: hasMem ? performance.memory.usedJSHeapSize : null, text: el ? el.textContent : '' }),
  };
}
