// 狙击对局 Sniper Duel — 皮肤 Skins: the picker panel (B, or the lobby button 皮肤 Skins). Same look and mouse handling
// as the F7 sound panel: opening releases the mouse (a single-player round pauses meanwhile), Esc / B / ✕ close,
// clicks and the wheel never reach the game, the game taking the mouse back closes it.
// Tabs 狙击枪 / M9 / 蝴蝶刀 / 爪刀; 21 cards per weapon grouped by tier (tier badge, swatch, zh / en name, icons for
// effects / sound / special inspect / kill effect). A click previews the card in the 3D turntable on the right (the
// skin system renders the weapon with the game's renderer right after the viewmodel pass and copies it into the
// panel's own canvas, so nothing behind the panel shows through); 选用 Equip keeps it (saved in this browser, sent to
// the other players). ▶ 演示 Demo plays the draw and (A tier) the special inspect effects.
import { TIERS, WEAPONS, THEMES, themeFx } from './registry.js';

const CSS = `
#sn-root .sk-panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1040px,97vw);max-height:94vh;display:grid;grid-template-columns:1fr 320px;align-items:start;gap:10px;pointer-events:auto;z-index:6}
#sn-root .sk-panel .sk-l{background:rgba(22,22,30,.95);border:3px solid #ffd23f;border-radius:18px;padding:14px 18px;max-height:94vh;box-sizing:border-box;overflow-y:auto;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#sn-root .sk-panel h2{margin:0 0 8px;font-size:22px;display:flex;justify-content:space-between;align-items:center}
#sn-root .sk-panel h2 b{cursor:pointer;font-size:20px;opacity:.8;padding:0 4px}
#sn-root .sk-panel button{font:inherit;font-size:14px;font-weight:700;padding:6px 12px;border-radius:9px;border:none;cursor:pointer;background:#ff5a4e;color:#fff;margin:2px 4px 2px 0;box-shadow:0 3px 0 #a3271f}
#sn-root .sk-panel button.alt{background:#3a3a48;box-shadow:0 3px 0 #1d1d26}
#sn-root .sk-panel button.on{background:#ffd23f;color:#222;box-shadow:0 3px 0 #a5861a}
#sn-root .sk-panel .sk-tier{margin:10px 0 4px;font-size:14px;font-weight:800;display:flex;align-items:center;gap:8px}
#sn-root .sk-panel .sk-tier i{display:inline-block;width:12px;height:12px;border-radius:3px}
#sn-root .sk-panel .sk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(122px,1fr));gap:6px}
#sn-root .sk-panel .sk-card{position:relative;border-radius:10px;background:#1b1b24;border:2px solid #333;padding:5px;cursor:pointer;min-height:94px}
#sn-root .sk-panel .sk-card:hover{border-color:#777}
#sn-root .sk-panel .sk-card.sel{border-color:#fff;background:#262634}
#sn-root .sk-panel .sk-card.cur{outline:2px solid #ffd23f;outline-offset:1px}
#sn-root .sk-panel .sk-card .sw{height:44px;border-radius:6px;background-size:cover;background-position:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
#sn-root .sk-panel .sk-card .bd{position:absolute;left:8px;top:8px;font:800 10px monospace;padding:1px 5px;border-radius:5px;color:#111}
#sn-root .sk-panel .sk-card .ic{position:absolute;right:8px;top:8px;font-size:11px;letter-spacing:1px;text-shadow:0 1px 2px #000}
#sn-root .sk-panel .sk-card .nm{font-size:13px;font-weight:800;margin-top:4px;line-height:1.15}
#sn-root .sk-panel .sk-card .nm small{display:block;font-size:11px;font-weight:600;opacity:.7}
#sn-root .sk-panel .sk-card .st{position:absolute;right:6px;bottom:4px;font-size:10px;font-weight:800}
#sn-root .sk-panel .sk-r{display:flex;flex-direction:column;gap:8px;max-height:94vh;min-height:0}
#sn-root .sk-panel .sk-view{height:min(300px,44vh);flex:none;border:3px solid #ffd23f;border-radius:18px;position:relative;background:#12151d;overflow:hidden}
#sn-root .sk-panel .sk-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#sn-root .sk-panel .sk-view span{position:absolute;left:10px;bottom:6px;font-size:11px;opacity:.6}
#sn-root .sk-panel .sk-info{background:rgba(22,22,30,.95);border-radius:14px;padding:10px 12px;font-size:13px;line-height:1.45;overflow-y:auto;min-height:0}
#sn-root .sk-panel .sk-info h3{margin:0 0 4px;font-size:17px}
#sn-root .sk-panel .sk-info .ds{opacity:.8;font-size:12px;margin:4px 0}
#sn-root .sk-panel .note{font-size:11px;opacity:.65;margin-top:6px}
`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** the icon row of a theme: ✦ effects, ♪ sound, ⟳ special inspect, ☠ kill effect */
export function themeIcons(t) {
  if (t.tier === 'B') return '✦♪';
  if (t.tier === 'A') return '✦♪⟳☠';
  return '';
}

/**
 * opts: { root, get(w) -> equipped id, equip(w, id), preview(w, id), demo(w, id), swatch(theme) -> css background,
 *         onOpen(), onClose(), canLock(), lock(), isBlocked() -> true while B must be ignored, tabFor() -> weapon key }
 */
export function createSkinPanel(o) {
  const style = document.createElement('style'); style.id = 'sn-skin-style'; style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.className = 'sk-panel hidden-sn';
  o.root.appendChild(el);
  const cv = document.createElement('canvas'); cv.width = cv.height = 2; // the turntable (kept across re-renders)
  let tab = 'rifle', sel = null, opened = 0;
  const tiers = ['D', 'C', 'B', 'A'];
  function render() {
    const keep = el.querySelector('.sk-l')?.scrollTop || 0; // a click re-renders: the list stays where it was
    const cur = o.get(tab); if (!sel) sel = cur;
    const W = WEAPONS.find((w) => w.key === tab), t = THEMES.find((x) => x.id === sel) || THEMES[0], fx = themeFx(t);
    const card = (x) => `<div class="sk-card${x.id === sel ? ' sel' : ''}${x.id === cur ? ' cur' : ''}" data-id="${x.id}" title="${esc(x.desc?.zh)} · ${esc(x.desc?.en)}">
        <div class="sw" style="background:${o.swatch(x)}"></div><span class="bd" style="background:${TIERS[x.tier].color}">${x.id === 'default' ? '—' : x.id}</span>
        <span class="ic" title="✦ 特效 effects · ♪ 音效 sound · ⟳ 特殊检视 special inspect · ☠ 击杀特效 kill effect">${themeIcons(x)}</span>
        <div class="nm">${esc(x.zh)}<small>${esc(x.en)}</small></div>${x.id === cur ? '<span class="st" style="color:#ffd23f">✔ 使用中</span>' : x.wip ? '<span class="st" style="opacity:.6">制作中 WIP</span>' : ''}</div>`;
    el.innerHTML = `<div class="sk-l">
        <h2><span>🎨 皮肤 Skins <small style="font-size:14px;opacity:.7">B</small></span><b data-a="close" title="关闭 Close">✕</b></h2>
        <div>${WEAPONS.map((w) => `<button class="${w.key === tab ? 'on' : 'alt'}" data-a="tab" data-t="${w.key}">${esc(w.zh)}${w.key === 'rifle' ? ' Rifle' : ''}</button>`).join('')}</div>
        ${tiers.map((k) => { const list = THEMES.filter((x) => x.tier === k); return `<div class="sk-tier"><i style="background:${TIERS[k].color}"></i>${esc(TIERS[k].zh)} <span style="opacity:.6;font-weight:600">${esc(TIERS[k].en)}</span></div><div class="sk-grid">${list.map(card).join('')}</div>`; }).join('')}
        <div class="note">✦ 特效 effects · ♪ 音效 sound · ⟳ 特殊检视 special inspect · ☠ 击杀特效 kill effect · 网址参数 URL: <b>?${W.url}=${esc(sel)}</b> · 选择保存在本机浏览器 saved in this browser · <b>B</b> / <b>Esc</b> 关闭 close</div>
      </div>
      <div class="sk-r">
        <div class="sk-view"><span>${esc(W.zh)} · ${esc(W.en)}</span></div>
        <div class="sk-info">
          <h3><span style="color:${TIERS[t.tier].color}">${t.id === 'default' ? '' : t.id + ' '}</span>${esc(t.zh)} <small style="opacity:.7;font-weight:600">${esc(t.en)}</small></h3>
          <div>${esc(TIERS[t.tier].zh)} · ${esc(TIERS[t.tier].en)}${t.wip ? ' · <span style="opacity:.7">制作中 WIP</span>' : ''}</div>
          <div class="ds">${esc(t.desc?.zh)}<br>${esc(t.desc?.en)}</div>
          <div class="ds">${t.tier === 'A' ? '✦ 拔出特效 draw effect · ♪ 攻击音效 attack sound · ⟳ 特殊检视 special inspect (F) · ☠ 击杀特效 + 连杀音效 kill effect + streak sound' : t.tier === 'B' ? '✦ 动态光纹, 拔出光扫, 彩色刀光 / 弹道 · ♪ 装备音效 · animated glow, draw sweep, coloured trail / tracer, equip sound' : t.tier === 'C' ? '静态涂装 static finish' : ''}</div>
          <div>${fx ? '<button class="alt" data-a="demo">▶ 演示 Demo</button>' : ''}<button class="${sel === cur ? 'on' : ''}" data-a="equip">${sel === cur ? '✔ 已选用 Equipped' : '选用 Equip'}</button></div>
        </div>
      </div>`;
    el.querySelector('.sk-l').scrollTop = keep;
    el.querySelector('.sk-view').prepend(cv);
    for (const b of el.querySelectorAll('[data-a],[data-id]')) b.onclick = (e) => {
      e.stopPropagation(); b.blur?.();
      const a = b.dataset.a;
      if (b.dataset.id) { sel = b.dataset.id; o.preview(tab, sel); render(); return; }
      if (a === 'close') api.toggle(false, true);
      else if (a === 'tab') { tab = b.dataset.t; sel = null; render(); o.preview(tab, o.get(tab)); }
      else if (a === 'equip') { o.equip(tab, sel); render(); }
      else if (a === 'demo') o.demo(tab, sel);
    };
    for (const c of el.querySelectorAll('[data-id]')) c.ondblclick = (e) => { e.stopPropagation(); sel = c.dataset.id; o.equip(tab, sel); render(); };
  }
  const stop = (e) => e.stopPropagation();
  for (const ev of ['mousedown', 'click', 'wheel', 'pointerdown', 'dblclick']) el.addEventListener(ev, stop);
  const onKey = (e) => { // B toggles (like F7 for the sound panel: works paused, in the lobby and in a match), Esc closes
    if (e.code === 'KeyB' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tg = e.target;
      if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT')) return;
      if (o.isBlocked?.()) return;
      e.preventDefault(); e.stopPropagation(); // the campus never sees it
      if (!e.repeat) api.toggle(undefined, true);
    } else if ((e.code === 'Escape' || e.code === 'F7') && api.open) api.toggle(false, false); // F7: the sound panel takes over
  };
  window.addEventListener('keydown', onKey, true);
  const onLockChange = () => { if (api.open && document.pointerLockElement) api.toggle(false, false); };
  document.addEventListener('pointerlockchange', onLockChange);
  const api = {
    el,
    get open() { return !el.classList.contains('hidden-sn'); },
    get tab() { return tab; },
    get selected() { return sel; },
    /** the turntable canvas and its box in CSS pixels (null while closed) */
    canvas: cv,
    viewRect() { return api.open ? cv.getBoundingClientRect() : null; },
    toggle(on, relock = false, w = null) {
      const open = on ?? !api.open;
      if (open && w) { tab = w; sel = null; }
      if (open === api.open) { if (open) render(); return open; }
      if (open) {
        if (!w) { const t = o.tabFor?.(); if (t) tab = t; sel = null; }
        render(); el.classList.remove('hidden-sn'); opened++; document.exitPointerLock?.(); o.preview(tab, o.get(tab)); o.onOpen?.();
      } else { el.classList.add('hidden-sn'); o.onClose?.(); if (relock && o.canLock?.()) o.lock?.(); }
      return open;
    },
    refresh() { if (api.open) render(); },
    stats: () => ({ opened }),
    dispose() { window.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerlockchange', onLockChange); el.remove(); style.remove(); },
  };
  return api;
}
