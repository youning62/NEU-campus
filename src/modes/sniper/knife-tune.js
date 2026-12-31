// 狙击对局 Sniper Duel — ?knifetune=1 knife tuning panel (live sliders over TUNE + "copy config").
//
// Every slider edits the live TUNE object that the knife sim and the rigged viewmodel read each step, so a change
// shows on the next deploy / inspect. "复制配置 copy config" puts the whole tune block on the clipboard as JSON, ready
// to paste over "tune" in assets/modes/sniper/knife-anim.json (a text box with the JSON is shown when the
// clipboard is not available, e.g. some file:// setups).
import { TUNE, TUNE_DEFAULTS, KNIFE_KEYS } from './knife-anim.js';

const KNIFE_KNOBS = [
  ['timeScale', 0.4, 2, 0.01, '整体速度 clip speed'], ['flipSpeed', 0.4, 2, 0.01, '空中翻转速度 flip speed'],
  ['overshoot', 0, 3, 0.05, '锁定回弹幅度 lock overshoot'], ['settleHz', 2, 20, 0.1, '回弹频率 settle Hz'],
  ['settleDamp', 0.1, 1, 0.01, '回弹阻尼 settle damping'], ['lagFrames', 0, 6, 0.1, '刀身滞后帧 lag frames'],
];
const BLEND_KNOBS = ['switch', 'inspect', 'restart', 'cancel', 'attack', 'end'];
const SOUNDS = ['scrape', 'clench', 'clack', 'flip', 'lock', 'whoosh', 'grip', 'catch'];

export function createTunePanel({ onAction = null } = {}) {
  const el = document.createElement('div');
  el.id = 'knife-tune';
  el.style.cssText = 'position:fixed;top:8px;right:8px;z-index:60;width:300px;max-height:92vh;overflow:auto;background:rgba(18,22,30,.9);color:#eef;font:12px/1.35 system-ui,sans-serif;padding:8px 10px;border-radius:8px;box-shadow:0 2px 12px #0008';
  const stop = (e) => e.stopPropagation();
  for (const ev of ['keydown', 'keyup', 'mousedown', 'wheel']) el.addEventListener(ev, stop);
  const h = (tag, txt, css = '') => { const x = document.createElement(tag); if (txt) x.textContent = txt; if (css) x.style.cssText = css; return x; };
  el.appendChild(h('div', '刀具调参 Knife tuning (Esc 释放鼠标)', 'font-weight:700;margin-bottom:4px'));
  const inputs = [];
  function slider(parent, label, get, set, min, max, step) {
    const row = h('label', '', 'display:grid;grid-template-columns:1fr 92px 44px;gap:4px;align-items:center;margin:1px 0');
    const name = h('span', label, 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis');
    const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = get();
    const v = h('span', String(get()), 'text-align:right;font-variant-numeric:tabular-nums');
    r.addEventListener('input', () => { set(+r.value); v.textContent = r.value; });
    row.append(name, r, v); parent.appendChild(row);
    inputs.push({ r, v, get });
  }
  for (const K of KNIFE_KEYS) {
    const box = h('fieldset', '', 'border:1px solid #fff3;border-radius:6px;margin:4px 0;padding:2px 6px');
    box.appendChild(h('legend', { M9: 'M9 型刺刀', BF: '蝴蝶刀', KB: '爪刀' }[K] + ' ' + K));
    for (const [k, min, max, step, label] of KNIFE_KNOBS) slider(box, label, () => TUNE.knife[K][k], (x) => (TUNE.knife[K][k] = x), min, max, step);
    el.appendChild(box);
  }
  const bl = h('fieldset', '', 'border:1px solid #fff3;border-radius:6px;margin:4px 0;padding:2px 6px');
  bl.appendChild(h('legend', '过渡时间 blend (s)'));
  for (const k of BLEND_KNOBS) slider(bl, k, () => TUNE.blend[k], (x) => (TUNE.blend[k] = x), 0, 0.4, 0.005);
  slider(bl, '稀有动作概率 rareChance', () => TUNE.rareChance, (x) => (TUNE.rareChance = x), 0, 1, 0.01);
  el.appendChild(bl);
  const so = h('fieldset', '', 'border:1px solid #fff3;border-radius:6px;margin:4px 0;padding:2px 6px');
  so.appendChild(h('legend', '音效偏移 event offset (s)'));
  TUNE.eventOffset = TUNE.eventOffset || {};
  for (const k of SOUNDS) slider(so, k, () => TUNE.eventOffset[k] || 0, (x) => { if (x) TUNE.eventOffset[k] = x; else delete TUNE.eventOffset[k]; }, -0.05, 0.05, 0.001);
  el.appendChild(so);
  const bar = h('div', '', 'display:flex;flex-wrap:wrap;gap:4px;margin-top:6px');
  const btn = (txt, fn) => { const b = h('button', txt, 'flex:1;min-width:80px;padding:3px 6px;border-radius:5px;border:0;background:#4f7cff;color:#fff;cursor:pointer'); b.addEventListener('click', fn); bar.appendChild(b); return b; };
  const out = h('textarea', '', 'display:none;width:100%;height:120px;margin-top:6px;font:11px monospace;background:#0b0e14;color:#cfe');
  btn('复制配置 copy config', async () => {
    const json = JSON.stringify(TUNE, null, 2);
    out.value = json;
    try { await navigator.clipboard.writeText(json); out.style.display = 'none'; el.dataset.copied = '1'; }
    catch { out.style.display = 'block'; out.focus(); out.select(); }
  });
  btn('重置 reset', () => {
    const d = JSON.parse(JSON.stringify(TUNE_DEFAULTS));
    for (const k of Object.keys(TUNE)) delete TUNE[k];
    Object.assign(TUNE, d); TUNE.eventOffset = TUNE.eventOffset || {};
    for (const i of inputs) { i.r.value = i.get(); i.v.textContent = String(i.get()); }
  });
  if (onAction) for (const [txt, a] of [['出刀 deploy', 'deploy'], ['检视 inspect', 'inspect'], ['换刀 next', 'next']]) btn(txt, () => onAction(a));
  el.append(bar, out);
  document.body.appendChild(el);
  return { el, dispose() { el.remove(); } };
}
