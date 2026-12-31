// 狙击对局 Sniper Duel — knife debug panel (shared): live tuning of the knife in hand. F8 opens / closes it in the game
// (?knifetune=1 opens it at start); the header collapses it; the knife harness uses the same panel.
//
//  - viewmodel config of the held knife: offset X/Y/Z, rot X/Y/Z, scale, FOV (live) + "复制 JSON copy JSON" (paste
//    it into viewmodelConfig.ts knives.<id>, or into the module's defaultViewmodelConfig) + reset;
//  - the module's own options (optionSpecs: e.g. karambitFacing, butterflyArmMode) and the knife's tune (timeScale,
//    flip speed, lock overshoot / settle, lag), shared blends and the deploy -> inspect gate; "copy tune JSON";
//  - sound preview: Deploy / Inspect / Return / Spin (the clips' events, sound only) + every registered sound;
//  - live readout: state, clip, composition (bounding box vs the target box, tip, fist).
import { TUNE, TUNE_DEFAULTS, KNIFE_KEYS, CLIPS } from '../knife-anim.js';
import { VIEWMODEL } from './viewmodelConfig.ts';

const KNIFE_KNOBS = [
  ['timeScale', 0.4, 2, 0.01, '整体速度 timeScale'], ['flipSpeed', 0.4, 2, 0.01, '空中翻转速度 flip speed'],
  ['overshoot', 0, 3, 0.05, '锁定回弹幅度 lock overshoot'], ['settleHz', 2, 20, 0.1, '回弹频率 settle Hz'],
  ['settleDamp', 0.1, 1, 0.01, '回弹阻尼 settle damping'], ['lagFrames', 0, 6, 0.1, '刀身滞后帧 lag frames'],
];
const BLEND_KNOBS = ['switch', 'inspect', 'restart', 'cancel', 'return', 'attack', 'end'];

/**
 * opts: { manager (knife manager), engine (KnifeAudioEngine), getState() -> { idx, anim, variant, t, clip } ,
 *         measure() -> composition | null, onAction(a) ('deploy' | 'inspect' | 'return' | 'next' | 'attack' | 'heavy'),
 *         open = false, hotkey = 'F8' }
 */
export function createKnifeDebugPanel({ manager, engine = null, getState = null, measure = null, onAction = null, open = false, hotkey = 'F8' } = {}) {
  const el = document.createElement('div');
  el.id = 'knife-debug';
  el.style.cssText = 'position:fixed;top:8px;right:8px;z-index:60;width:318px;max-height:94vh;overflow:auto;background:rgba(18,22,30,.92);color:#eef;font:12px/1.35 system-ui,sans-serif;padding:6px 9px;border-radius:8px;box-shadow:0 2px 12px #0008';
  const stop = (e) => e.stopPropagation();
  for (const ev of ['keydown', 'keyup', 'mousedown', 'wheel', 'pointerdown']) el.addEventListener(ev, stop);
  const h = (tag, txt, css = '') => { const x = document.createElement(tag); if (txt != null) x.textContent = txt; if (css) x.style.cssText = css; return x; };
  const head = h('div', '', 'display:flex;justify-content:space-between;align-items:center;font-weight:700;cursor:pointer;user-select:none');
  const title = h('span', `刀具调试 Knife debug (${hotkey})`); const fold = h('span', '▾');
  head.append(title, fold); el.appendChild(head);
  const body = h('div'); el.appendChild(body);
  let collapsed = false;
  head.addEventListener('click', () => { collapsed = !collapsed; body.style.display = collapsed ? 'none' : ''; fold.textContent = collapsed ? '▸' : '▾'; });
  const info = h('div', '', 'margin:4px 0;font:11px/1.35 ui-monospace,monospace;white-space:pre-wrap;color:#cfe');
  body.appendChild(info);

  const box = (label) => { const f = h('fieldset', '', 'border:1px solid #fff3;border-radius:6px;margin:4px 0;padding:2px 6px'); f.appendChild(h('legend', label)); body.appendChild(f); return f; };
  const rows = [];
  function slider(parent, label, get, set, min, max, step) {
    const row = h('label', '', 'display:grid;grid-template-columns:1fr 104px 50px;gap:4px;align-items:center;margin:1px 0');
    const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step;
    const v = h('span', '', 'text-align:right;font-variant-numeric:tabular-nums');
    const sync = () => { const x = get(); if (x === undefined || x === null) return; r.value = x; v.textContent = (+x).toFixed(step < 0.01 ? 3 : 2); };
    r.addEventListener('input', () => { set(+r.value); v.textContent = (+r.value).toFixed(step < 0.01 ? 3 : 2); });
    row.append(h('span', label, 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis'), r, v); parent.appendChild(row);
    rows.push(sync); sync();
  }
  const bar = (parent) => { const b = h('div', '', 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0'); parent.appendChild(b); return b; };
  const btn = (parent, txt, fn, css = '') => { const b = h('button', txt, 'flex:1;min-width:64px;padding:3px 6px;border-radius:5px;border:0;background:#4f7cff;color:#fff;cursor:pointer;' + css); b.addEventListener('click', fn); parent.appendChild(b); return b; };
  const out = h('textarea', '', 'display:none;width:100%;height:110px;margin-top:4px;font:11px monospace;background:#0b0e14;color:#cfe');
  async function copy(json) {
    out.value = json;
    try { await navigator.clipboard.writeText(json); out.style.display = 'none'; el.dataset.copied = String(Date.now()); }
    catch { out.style.display = 'block'; out.focus(); out.select(); }
    return json;
  }

  const cur = () => { const s = getState?.(); const i = manager?.shownIdx?.() >= 0 ? manager.shownIdx() : s?.idx ?? 0; return Math.max(0, i); };
  const cfg = () => manager?.config(cur());
  const mod = () => manager?.module(cur());

  // ---- viewmodel config (held knife)
  const vbox = box('持刀姿态 viewmodel (当前刀 held knife)');
  const C = [['offset', 0, 'offsetX', -0.3, 0.3, 0.001], ['offset', 1, 'offsetY', -0.3, 0.3, 0.001], ['offset', 2, 'offsetZ', -0.3, 0.3, 0.001],
    ['rot', 0, 'rotX °', -90, 90, 0.5], ['rot', 1, 'rotY °', -90, 90, 0.5], ['rot', 2, 'rotZ °', -90, 90, 0.5]];
  for (const [k, j, label, min, max, step] of C) slider(vbox, label, () => cfg()?.[k][j], (x) => { const c = cfg(); if (c) c[k][j] = x; }, min, max, step);
  slider(vbox, 'scale', () => cfg()?.scale, (x) => { const c = cfg(); if (c) c.scale = x; }, 0.3, 1.8, 0.005);
  slider(vbox, 'FOV °', () => cfg()?.fov, (x) => { const c = cfg(); if (c) c.fov = x; }, 45, 80, 0.5);
  const vb = bar(vbox);
  btn(vb, '一键复制当前 JSON 配置 copy JSON', () => { const m = mod(); copy(JSON.stringify({ [m.id]: cfg() }, null, 2)); }, 'flex-basis:100%');
  btn(vb, '重置 reset', () => { manager.resetConfig(cur()); refresh(); });

  // ---- module options (optionSpecs) + tune
  const obox = box('刀具选项 knife options');
  const optHost = h('div'); obox.appendChild(optHost);
  let optFor = -1;
  function buildOptions() {
    const i = cur(); if (i === optFor) return; optFor = i;
    optHost.textContent = '';
    const m = mod(); if (!m) return;
    for (const sp of m.optionSpecs || []) {
      const row = h('label', '', 'display:grid;grid-template-columns:1fr 150px;gap:4px;align-items:center;margin:2px 0');
      row.appendChild(h('span', sp.label || sp.key));
      if (sp.type === 'select') {
        const s = document.createElement('select');
        for (const v of sp.values) { const o = document.createElement('option'); o.value = v; o.textContent = v; s.appendChild(o); }
        s.value = m.getOption?.(sp.key); s.addEventListener('change', () => m.setOption?.(sp.key, s.value)); row.appendChild(s);
      } else if (sp.type === 'bool') {
        const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!m.getOption?.(sp.key); c.addEventListener('change', () => m.setOption?.(sp.key, c.checked)); row.appendChild(c);
      } else {
        const w = h('span', '', 'display:grid;grid-template-columns:1fr 40px;gap:4px;align-items:center');
        const r = document.createElement('input'); r.type = 'range'; r.min = sp.min; r.max = sp.max; r.step = sp.step || 0.01; r.value = m.getOption?.(sp.key);
        const v = h('span', (+r.value).toFixed(2), 'text-align:right;font-variant-numeric:tabular-nums');
        r.addEventListener('input', () => { m.setOption?.(sp.key, +r.value); v.textContent = (+r.value).toFixed(2); });
        w.append(r, v); row.appendChild(w);
      }
      optHost.appendChild(row);
    }
    const K = KNIFE_KEYS[i];
    for (const [k, min, max, step, label] of KNIFE_KNOBS) slider(optHost, label, () => TUNE.knife[KNIFE_KEYS[cur()]]?.[k], (x) => { TUNE.knife[KNIFE_KEYS[cur()]][k] = x; }, min, max, step);
    optHost.dataset.knife = K;
  }

  // ---- sounds
  const sbox = box('音效试听 sound preview');
  const sbar = bar(sbox), snd = bar(sbox);
  const clipPreview = (base) => { const K = KNIFE_KEYS[cur()]; const c = CLIPS[`${K}_${base}`]; if (c && engine) engine.previewClip(c, { timeScale: TUNE.knife[K].timeScale, offset: TUNE.eventOffset }); };
  btn(sbar, 'Deploy', () => clipPreview('deploy'));
  btn(sbar, 'Inspect', () => clipPreview('inspect'));
  btn(sbar, 'Return', () => clipPreview('inspect_return'));
  btn(sbar, 'Spin', () => { const K = KNIFE_KEYS[cur()]; const n = engine?.names(K) || []; const s = n.find((x) => /spin|whoosh|flip/i.test(x)); if (s) engine.preview(K, s, { dur: 0.13 }); });
  let sndFor = -1;
  function buildSounds() {
    const i = cur(); if (i === sndFor || !engine) return; sndFor = i;
    snd.textContent = '';
    const K = KNIFE_KEYS[i];
    for (const n of engine.names(K)) btn(snd, n, () => engine.preview(K, n, { dur: 0.3 }), 'background:#3a4a6a;min-width:52px');
  }

  // ---- shared timing
  const tbox = box('过渡 / 门限 blends + gate (s)');
  for (const k of BLEND_KNOBS) slider(tbox, k, () => TUNE.blend[k], (x) => (TUNE.blend[k] = x), 0, 0.3, 0.005);
  slider(tbox, '出刀→检视门限 inspect gate', () => TUNE.inspectGate, (x) => (TUNE.inspectGate = x), 0, 0.4, 0.005);
  // interrupt fade floor (rig-knife.js blendFloor): far pose changes fade longer so the hand / tip never jump
  slider(tbox, '打断时手每帧最多移动 m · hand step', () => TUNE.blendLimit?.hand, (x) => (TUNE.blendLimit.hand = x), 0.005, 0.2, 0.005);
  slider(tbox, '打断时刀尖每帧最多移动 m · tip step', () => TUNE.blendLimit?.tip, (x) => (TUNE.blendLimit.tip = x), 0.01, 0.3, 0.005);
  slider(tbox, '打断过渡最长 s · max fade (0 = off)', () => TUNE.blendLimit?.max, (x) => (TUNE.blendLimit.max = x), 0, 0.4, 0.005);
  slider(tbox, '稀有动作概率 rareChance', () => TUNE.rareChance, (x) => (TUNE.rareChance = x), 0, 1, 0.01);
  const tb = bar(tbox);
  btn(tb, '复制调参 JSON copy tune', () => copy(JSON.stringify(TUNE, null, 2)));
  btn(tb, '重置调参 reset tune', () => {
    const d = JSON.parse(JSON.stringify(TUNE_DEFAULTS));
    for (const k of Object.keys(TUNE)) delete TUNE[k];
    Object.assign(TUNE, d); refresh();
  });

  // ---- actions
  if (onAction) {
    const ab = bar(body);
    for (const [txt, a] of [['出刀 deploy', 'deploy'], ['检视 F', 'inspect'], ['回正 R', 'return'], ['换刀 next', 'next']]) btn(ab, txt, () => onAction(a));
  }
  body.appendChild(out);

  function refresh() { for (const s of rows) s(); }
  let tAcc = 0, last = performance.now(), raf = 0, visible = !!open;
  el.style.display = visible ? '' : 'none';
  function tick() {
    raf = requestAnimationFrame(tick);
    if (!visible || collapsed) return;
    const now = performance.now(); tAcc += now - last; last = now;
    if (tAcc < 250) return; tAcc = 0;
    buildOptions(); buildSounds();
    const s = getState?.() || {};
    const m = mod();
    let txt = `${m?.displayName || '-'}  ${manager?.stateName?.(s.anim) || ''}\nclip ${s.clip || '-'}  t ${(s.t ?? 0).toFixed(2)}`;
    const mm = measure?.();
    if (mm?.all) {
      const a = mm.all, B = VIEWMODEL.composition;
      txt += `\nbox x ${a.x0.toFixed(2)}-${a.x1.toFixed(2)} y ${a.y0.toFixed(2)}-${a.y1.toFixed(2)} area ${a.area.toFixed(3)}`;
      txt += `\ntarget x ${B.x.join('-')} y ${B.y[0]}-1 area ${B.area.join('-')}`;
      if (mm.tip) txt += `\ntip ${mm.tip.inside ? `${mm.tip.x.toFixed(2)},${mm.tip.y.toFixed(2)}` : 'off screen'}  fist ${mm.fist ? mm.fist.x.toFixed(2) + ',' + mm.fist.y.toFixed(2) : '-'}`;
      txt += mm.check ? (mm.check.ok ? '\n✔ composition ok' : '\n✘ ' + mm.check.fails.join('; ')) : '';
    }
    if (engine) { const a = engine.stats(); txt += `\nvoices ${a.active}${a.fading ? ` (+${a.fading} fading)` : ''} pending ${a.pending} played ${a.played} stolen ${a.stolen}`; }
    info.textContent = txt;
    refresh();
  }
  raf = requestAnimationFrame(tick);
  const onKey = (e) => { if (e.code === hotkey && !e.repeat) { visible = !visible; el.style.display = visible ? '' : 'none'; e.preventDefault(); } };
  window.addEventListener('keydown', onKey, true);
  document.body.appendChild(el);
  return {
    el,
    get visible() { return visible; },
    show(v = true) { visible = !!v; el.style.display = visible ? '' : 'none'; },
    copyConfig: () => { const m = mod(); return copy(JSON.stringify({ [m.id]: cfg() }, null, 2)); },
    refresh,
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true); el.remove(); },
  };
}
