// Frame-rate watchdog: automatic quality step-down for slow machines (e.g. a Windows laptop on integrated graphics,
// where the default High preset is far too heavy) and the live numbers for the settings panel (G).
//
//  - measures the real frame rate (frames per wall-clock second) once the world is up, after a warm-up (first shader
//    compiles, sky-visibility / lamp bakes); a mode switch or a hidden tab restarts the warm-up
//  - when every one-second sample of a 4 s window stays under MIN_FPS, it steps down ONE level, then waits and measures
//    again:  Ultra -> High,  render resolution x0.8,  preset Low,  resolution x0.75,  resolution x0.6
//  - it never steps up by itself; picking a preset in the settings panel (G) resets the resolution and stops it for
//    the session. The Low preset it picks is saved like a manual choice (quality.js), so a slow machine starts on Low
//  - off under automation (navigator.webdriver: Playwright tests, shots, geomgate), with ?autoq=0, or when the URL
//    picks a preset (?quality= / ?q=); ?autoq=force runs it anyway (its own test)
// Never changes anything on a machine that keeps MIN_FPS.
// Render-pipeline perf pass (?perfpass=0 = as above): with 中画质 Medium (quality.js) the ladder is Ultra -> High ->
// Medium -> resolution x0.8 -> Low -> x0.75 -> x0.6; and (?wdmed=0 off) each one-second sample is the frame rate of its
// median frame, so a few long frames (a shader compile, a texture upload: hitches no preset fixes) cannot pass for a
// slow machine and push a fast one down to Low (which is then saved).
import { presetPixelRatio, QUALITY_PRESETS } from './quality.js';
import { perfOn } from './perfSwitch.js';

const MIN_FPS = 30, WINDOW = 4, WARM = 8, SETTLE = 6;
const MEDIAN = perfOn('wdmed');

export function createPerf(ctx, { q }) {
  const R = ctx.renderer;
  let gpu = '';
  try {
    const gl = R.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  } catch { /* ignore */ }
  const auto = q.get('autoq') === 'force' || (!navigator.webdriver && q.get('autoq') !== '0' && !q.has('quality') && !q.has('q'));
  const st = { fps: 0, frames: 0, bucket: 0, last: 0, warmUntil: 0, nextStep: 0, samples: [], steps: [], stopped: !auto, scale: ctx.dynScale || 1 };
  ctx.dynScale = st.scale;
  const gaps = MEDIAN ? new Float32Array(512) : null; // frame gaps of the current one-second bucket (perf pass)

  function applyScale(s) {
    st.scale = ctx.dynScale = s;
    const P = ctx.qualitySettings || {};
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, presetPixelRatio(P)) * (P.resScale || 1) * s);
    R.setSize(window.innerWidth, window.innerHeight);
    ctx.post?.setSize?.(window.innerWidth, window.innerHeight);
  }
  function hold(sec = WARM) { st.samples.length = 0; st.warmUntil = Math.max(st.warmUntil, performance.now() + sec * 1000); }

  function stepDown(fps) {
    const preset = ctx.preset;
    let what = null;
    if (preset === 'ultra') { ctx.setQuality?.('high'); what = '中高画质'; }
    else if (preset === 'high' && QUALITY_PRESETS.medium) { ctx.setQuality?.('medium'); what = '中画质'; }
    else if (preset !== 'low' && st.scale > 0.8) { applyScale(0.8); what = '分辨率 80%'; }
    else if (preset !== 'low') { st.scale = ctx.dynScale = 1; ctx.setQuality?.('low'); what = '低画质'; }
    else if (st.scale > 0.75) { applyScale(0.75); what = '低画质 + 分辨率 75%'; }
    else if (st.scale > 0.6) { applyScale(0.6); what = '低画质 + 分辨率 60%'; }
    if (!what) { st.stopped = true; return; }
    st.steps.push({ at: +(performance.now() / 1000).toFixed(1), fps: Math.round(fps), to: what });
    ctx.ui?.toast?.(`画面太卡（约 ${Math.round(fps)} 帧/秒），已自动降到：${what}。按 G 可以改回`);
    console.log('[perf] auto step-down', JSON.stringify(st.steps[st.steps.length - 1]));
    hold(SETTLE);
  }

  function frame() {
    const now = performance.now();
    if (!st.last) { st.last = st.bucket = now; hold(WARM); return; }
    const gap = now - st.last; st.last = now;
    // a hidden tab or a stall of several seconds (a mode loading, a big shader compile) is not a frame rate; a slow
    // machine's long frames (even 1-2 s each, e.g. software rendering) are
    if (document.hidden || gap > 3000) { st.bucket = now; st.frames = 0; hold(3); return; }
    if (gaps && st.frames < gaps.length) gaps[st.frames] = gap;
    st.frames++;
    if (now - st.bucket < 1000) return;
    st.fps = (st.frames * 1000) / (now - st.bucket);
    let sample = st.fps; // (the panel keeps showing the plain frame rate)
    if (gaps) { const a = gaps.subarray(0, Math.min(st.frames, gaps.length)).sort(); const m = a[a.length >> 1]; if (m > 0) sample = 1000 / m; }
    st.bucket = now; st.frames = 0;
    if (st.stopped || now < st.warmUntil) return;
    st.samples.push(sample);
    if (st.samples.length > WINDOW) st.samples.shift();
    if (st.samples.length === WINDOW && st.samples.every((f) => f < MIN_FPS)) {
      stepDown(st.samples.reduce((a, b) => a + b, 0) / WINDOW);
    }
  }

  // settings panel line (hud.js shows it while the panel is open)
  function describe() {
    const c = R.domElement;
    const g = gpu.replace(/^ANGLE \(/, '').replace(/\)$/, '').replace(/\s*\(0x[0-9a-f]+\)/gi, '').replace(/\s+vs_\d_\d\s+ps_\d_\d/, '');
    const tail = st.stopped && !auto ? '自动降画质：关' : st.steps.length ? `自动降画质：已降到 ${st.steps[st.steps.length - 1].to}` : '自动降画质：开（低于 30 帧/秒才会动）';
    return `帧率 ${Math.round(st.fps)} 帧/秒 · 渲染 ${c.width}×${c.height}（像素比 ${R.getPixelRatio().toFixed(2)}）\n显卡 ${g || '未知'}\n${tail}`;
  }

  const api = {
    frame, hold, describe,
    /** a preset picked by hand in the settings panel: full resolution again, no more automatic steps this session */
    userPicked() { st.stopped = true; if (st.scale !== 1) applyScale(1); },
    get fps() { return st.fps; },
    get state() { return { fps: +st.fps.toFixed(1), scale: st.scale, preset: ctx.preset, auto, stopped: st.stopped, steps: st.steps.slice(), gpu }; },
  };
  window.__perf = api;
  return api;
}
