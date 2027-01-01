// 狙击对局 Sniper Duel — 枪声 shot sound panel (F7): the 10 synthesised rifle report styles (audio.js SHOT_STYLES),
// each with ▶ preview (the shot as in the game: no bolt sound since v18h, SNIPER.boltSound) and 选用 use. Works in the
// lobby, in a match and in the training range.
//
//   F7        open / close (Chrome's own F7 caret-browsing prompt is suppressed while the mode is on)
//   Esc       close (the browser has already released the mouse; click the game to play on)
//   ✕ / F7    close and take the mouse back if a round is on (that click / key is the user gesture pointer lock needs)
// Opening releases the mouse (like the F9 airdrop panel) so the list can be clicked; a single-player round pauses
// meanwhile (the mode pauses whenever the mouse is free). Clicking the game outside the panel locks the mouse again
// and closes the panel. The choice is kept by index.js (localStorage + ?shotsound=1..10).
const CSS = `
#sn-root .snd-panel{width:min(760px,96vw);max-height:92vh;overflow-y:auto;z-index:5}
#sn-root .snd-panel h2{display:flex;justify-content:space-between;align-items:center}
#sn-root .snd-panel h2 b{cursor:pointer;font-size:20px;opacity:.8;padding:0 4px}
#sn-root .snd-panel .snd-row{display:grid;grid-template-columns:44px 1fr auto;gap:8px;align-items:center;padding:4px 8px;border-radius:10px;margin:2px 0}
#sn-root .snd-panel .snd-row.cur{background:rgba(255,210,63,.18);outline:2px solid #ffd23f}
#sn-root .snd-panel .snd-row .nm{font-weight:800;font-size:15px}
#sn-root .snd-panel .snd-row .nm i{font-style:normal;font-weight:600;opacity:.7;font-size:12px;margin-left:6px}
#sn-root .snd-panel .snd-row .ds{font-size:12px;opacity:.75;line-height:1.35}
#sn-root .snd-panel .snd-row button{margin:0;padding:6px 10px;font-size:14px}
#sn-root .snd-panel .snd-row button.play{width:40px;padding:6px 0}
`;

/**
 * opts: { root (the HUD root), styles (SHOT_STYLES), getStyle() -> index, onSelect(i), onPreview(i),
 *         canLock() -> true when closing should take the mouse back, lock() (request pointer lock), isBlocked() -> true
 *         while F7 must be ignored (the campus menu is open) }
 */
export function createSoundPanel({ root, styles, getStyle, onSelect, onPreview, canLock = () => false, lock = () => {}, isBlocked = () => false }) {
  const style = document.createElement('style'); style.id = 'sn-snd-style'; style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div');
  el.className = 'panel snd-panel hidden-sn';
  root.appendChild(el);
  let opened = 0, closed = 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render() {
    const cur = getStyle();
    el.innerHTML = `<h2><span>🔊 枪声 Shot sound <small style="font-size:14px;opacity:.7">F7</small></span><b data-a="close" title="关闭 Close">✕</b></h2>
      <div class="note" style="margin:0 0 8px;max-width:none">▶ 试听 = 开一枪（和游戏里一样，开枪后不再有拉栓声）· plays one shot as in the game (no bolt sound after it) · 选用 = 用作我的枪声 (本机保存) · use it (saved in this browser).
        其他玩家的枪声也用你选的风格 · other players' shots use your choice too.</div>
      ${styles.map((s, i) => `<div class="snd-row${i === cur ? ' cur' : ''}">
        <button class="play" data-a="play" data-i="${i}" title="试听 Preview">▶</button>
        <div><div class="nm">${i + 1}. ${esc(s.zh)} ${esc(s.en)}${i === cur ? '<i>✔ 使用中 in use</i>' : ''}</div><div class="ds">${esc(s.desc)}</div></div>
        <button class="${i === cur ? 'on' : 'alt'}" data-a="use" data-i="${i}">${i === cur ? '已选 Selected' : '选用 Use'}</button></div>`).join('')}
      <div class="note" style="max-width:none">网址参数 URL option: <b>?shotsound=1..10</b> · <b>F7</b> / <b>Esc</b> 关闭 close</div>`;
    for (const b of el.querySelectorAll('[data-a]')) b.onclick = (e) => {
      e.stopPropagation(); b.blur?.();
      const a = b.dataset.a, i = +b.dataset.i;
      if (a === 'close') api.toggle(false, true);
      else if (a === 'play') onPreview(i);
      else if (a === 'use') { onSelect(i); onPreview(i); render(); }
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
    /** open / close (on: undefined toggles); relock: take the mouse back on close when a round is on */
    toggle(on, relock = false) {
      const open = on ?? !api.open;
      if (open === api.open) return open;
      if (open) { render(); el.classList.remove('hidden-sn'); opened++; document.exitPointerLock?.(); }
      else { el.classList.add('hidden-sn'); closed++; if (relock && canLock()) lock(); }
      return open;
    },
    /** re-draw (the choice changed elsewhere, e.g. the lobby) */
    refresh() { if (api.open) render(); },
    dispose() {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerlockchange', onLockChange);
      el.remove(); style.remove();
    },
  };
  return api;
}
