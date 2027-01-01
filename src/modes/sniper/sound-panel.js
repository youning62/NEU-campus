// 狙击对局 Sniper Duel — 声音 sound panel (F7), tabs:
//   枪声 Shot      the 10 synthesised rifle report styles (audio.js SHOT_STYLES): ▶ preview (the shot as in the game: no
//                  bolt sound since v18h, SNIPER.boltSound) and 选用 use
//   爪刀 / 蝴蝶刀 / M9   the 10 sound styles of each knife (knives/foley/index.js, v19): ▶ 切刀 the draw, 检视 the inspect
//                  (the knife's own clip events, in that style), 选用 use
// Works in the lobby, in a match and in the training range. Opening it while a knife is in hand shows that knife's tab.
//
//   F7        open / close (Chrome's own F7 caret-browsing prompt is suppressed while the mode is on)
//   Esc       close (the browser has already released the mouse; click the game to play on)
//   ✕ / F7    close and take the mouse back if a round is on (that click / key is the user gesture pointer lock needs)
// Opening releases the mouse (like the F9 airdrop panel) so the list can be clicked; a single-player round pauses
// meanwhile (the mode pauses whenever the mouse is free). Clicking the game outside the panel locks the mouse again
// and closes the panel. The choices are kept by index.js (localStorage + URL parameters).
const CSS = `
#sn-root .snd-panel{width:min(780px,96vw);max-height:92vh;overflow-y:auto;z-index:5}
#sn-root .snd-panel h2{display:flex;justify-content:space-between;align-items:center}
#sn-root .snd-panel h2 b{cursor:pointer;font-size:20px;opacity:.8;padding:0 4px}
#sn-root .snd-panel .snd-tabs{display:flex;gap:6px;margin:0 0 8px;flex-wrap:wrap}
#sn-root .snd-panel .snd-tabs button{margin:0;padding:6px 12px;font-size:14px}
#sn-root .snd-panel .snd-row{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;padding:4px 8px;border-radius:10px;margin:2px 0}
#sn-root .snd-panel .snd-row.cur{background:rgba(255,210,63,.18);outline:2px solid #ffd23f}
#sn-root .snd-panel .snd-row .pl{display:flex;gap:4px}
#sn-root .snd-panel .snd-row .nm{font-weight:800;font-size:15px}
#sn-root .snd-panel .snd-row .nm i{font-style:normal;font-weight:600;opacity:.7;font-size:12px;margin-left:6px}
#sn-root .snd-panel .snd-row .ds{font-size:12px;opacity:.75;line-height:1.35}
#sn-root .snd-panel .snd-row button{margin:0;padding:6px 10px;font-size:14px}
#sn-root .snd-panel .snd-row button.play{min-width:40px;padding:6px 8px}
`;

/**
 * opts: { root (the HUD root),
 *         tabs: [{ id, zh, en, note (html-free text), url (URL hint), styles: [{ zh, en, desc }], get() -> index,
 *                  select(i), previews: [{ kind, label, title }], preview(i, kind) }],
 *         initialTab() -> a tab id to show when the panel opens (or null: the last one),
 *         canLock() -> true when closing should take the mouse back, lock() (request pointer lock), isBlocked() -> true
 *         while F7 must be ignored (the campus menu is open) }
 */
export function createSoundPanel({ root, tabs, initialTab = () => null, canLock = () => false, lock = () => {}, isBlocked = () => false }) {
  const style = document.createElement('style'); style.id = 'sn-snd-style'; style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div');
  el.className = 'panel snd-panel hidden-sn';
  root.appendChild(el);
  let opened = 0, closed = 0, tabId = tabs[0].id;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tabOf = (id) => tabs.find((t) => t.id === id) || tabs[0];
  function render() {
    const tab = tabOf(tabId), cur = tab.get();
    el.innerHTML = `<h2><span>🔊 声音 Sounds <small style="font-size:14px;opacity:.7">F7</small></span><b data-a="close" title="关闭 Close">✕</b></h2>
      <div class="snd-tabs">${tabs.map((t) => `<button class="${t.id === tab.id ? 'on' : 'alt'}" data-a="tab" data-t="${esc(t.id)}">${esc(t.zh)} ${esc(t.en)}</button>`).join('')}</div>
      <div class="note" style="margin:0 0 8px;max-width:none">${esc(tab.note)}</div>
      ${tab.styles.map((s, i) => `<div class="snd-row${i === cur ? ' cur' : ''}">
        <div class="pl">${tab.previews.map((p, j) => `<button class="play${j ? ' alt' : ''}" data-a="play" data-i="${i}" data-k="${esc(p.kind)}" title="${esc(p.title)}">${esc(p.label)}</button>`).join('')}</div>
        <div><div class="nm">${i + 1}. ${esc(s.zh)} ${esc(s.en)}${i === cur ? '<i>✔ 使用中 in use</i>' : ''}</div><div class="ds">${esc(s.desc)}</div></div>
        <button class="${i === cur ? 'on' : 'alt'}" data-a="use" data-i="${i}">${i === cur ? '已选 Selected' : '选用 Use'}</button></div>`).join('')}
      <div class="note" style="max-width:none">网址参数 URL option: <b>${esc(tab.url)}</b> · 选择保存在本机浏览器 saved in this browser · <b>F7</b> / <b>Esc</b> 关闭 close</div>`;
    for (const b of el.querySelectorAll('[data-a]')) b.onclick = (e) => {
      e.stopPropagation(); b.blur?.();
      const a = b.dataset.a, i = +b.dataset.i;
      if (a === 'close') api.toggle(false, true);
      else if (a === 'tab') { tabId = b.dataset.t; render(); }
      else if (a === 'play') tab.preview(i, b.dataset.k);
      else if (a === 'use') { tab.select(i); tab.preview(i, tab.previews[0].kind); render(); }
    };
  }
  // the panel's own clicks / wheel never reach the game (no shot, no weapon wheel) nor the HUD root's click-to-play
  const stop = (e) => e.stopPropagation();
  for (const ev of ['mousedown', 'click', 'wheel', 'pointerdown']) el.addEventListener(ev, stop);
  const onKey = (e) => {
    if (e.code === 'F7') {
      e.preventDefault(); e.stopPropagation(); // no caret-browsing prompt, nothing else sees it
      if (e.repeat || isBlocked()) return;
      api.toggle(undefined, true);
    } else if (e.code === 'Escape' && api.open) api.toggle(false, false);
  };
  window.addEventListener('keydown', onKey, true);
  // the game took the mouse back (a click on it): the panel gets out of the way
  const onLockChange = () => { if (api.open && document.pointerLockElement) api.toggle(false, false); };
  document.addEventListener('pointerlockchange', onLockChange);

  const api = {
    el,
    get open() { return !el.classList.contains('hidden-sn'); },
    get stats() { return { opened, closed }; },
    get tab() { return tabId; },
    /** open / close (on: undefined toggles); relock: take the mouse back on close when a round is on; tab: show it */
    toggle(on, relock = false, tab = null) {
      const open = on ?? !api.open;
      if (open && tab) tabId = tabOf(tab).id;
      if (open === api.open) { if (open) render(); return open; }
      if (open) {
        if (!tab) { const t = initialTab(); if (t) tabId = tabOf(t).id; }
        render(); el.classList.remove('hidden-sn'); opened++; document.exitPointerLock?.();
      } else { el.classList.add('hidden-sn'); closed++; if (relock && canLock()) lock(); }
      return open;
    },
    /** re-draw (a choice changed elsewhere, e.g. the lobby) */
    refresh() { if (api.open) render(); },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerlockchange', onLockChange);
      el.remove(); style.remove();
    },
  };
  return api;
}
