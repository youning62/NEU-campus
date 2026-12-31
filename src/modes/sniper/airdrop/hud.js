// 狙击对局 Sniper Duel — 空投 Airdrop: minimal placeholder HUD (white-box UI).
//   banners      全图播报: stacked lines under the top bar (spawn, landing, pickup, effect end, bounty, hand-over)
//   progress     local centre bar while you stand in a pickup ring (the ring fill in the world shows the leader)
//   badge        your own effect: item name + rounds or seconds left (others see a halo over your head)
//   dash         shadow_blade dash cooldown (Shift / F)
//   xhair        sky_pack minimal hip crosshair (only while not scoped)
//   speed        dash speed-lines flash
//   debug (F9)   spawn near me / land now / give any of the 4 items / end my effect + live timers and state
// Everything lives in one element under the mode's HUD root and is removed by dispose(). Lifetimes run on the
// frame dt passed to update(), so manual fixed-step tests and sheets are deterministic.
const CSS = `
#ad-root{position:absolute;inset:0;pointer-events:none}
#ad-root .ad-banners{position:absolute;top:62px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:5px}
#ad-root .ad-banners div{background:linear-gradient(90deg,rgba(60,38,0,.0),rgba(60,38,0,.82) 12%,rgba(60,38,0,.82) 88%,rgba(60,38,0,0));color:#ffe08a;font-size:19px;font-weight:900;padding:5px 46px;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.55);letter-spacing:.3px}
#ad-root .ad-banners div.big{font-size:24px;color:#ffd23f}
#ad-root .ad-banners div.red{color:#ff8a6a}
#ad-root .ad-prog{position:absolute;left:50%;top:57%;transform:translateX(-50%);width:230px;display:none;text-align:center;font-size:13px;font-weight:800;text-shadow:0 1px 0 #000}
#ad-root .ad-prog .b{height:10px;margin-top:4px;border-radius:5px;background:rgba(0,0,0,.5);border:2px solid #ffd23f;overflow:hidden}
#ad-root .ad-prog .b i{display:block;height:100%;width:0;background:#ffd23f}
#ad-root .ad-badge{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);display:none;background:rgba(40,26,0,.78);border:2px solid #ffc83d;border-radius:12px;padding:6px 16px;font-size:15px;font-weight:800;color:#ffe08a;text-align:center;min-width:220px}
#ad-root .ad-badge small{display:block;font-size:12px;opacity:.85;font-weight:600;color:#fff}
#ad-root .ad-dash{height:6px;margin-top:5px;border-radius:3px;background:rgba(255,255,255,.2);display:none}
#ad-root .ad-dash i{display:block;height:100%;border-radius:3px;background:#7fe8ff}
#ad-root .ad-xhair{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;display:none}
#ad-root .ad-xhair i{position:absolute;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.75)}
#ad-root .ad-xhair i:nth-child(1){left:10px;top:0;width:2px;height:7px}#ad-root .ad-xhair i:nth-child(2){left:10px;bottom:0;width:2px;height:7px}
#ad-root .ad-xhair i:nth-child(3){top:10px;left:0;width:7px;height:2px}#ad-root .ad-xhair i:nth-child(4){top:10px;right:0;width:7px;height:2px}
#ad-root .ad-xhair b{position:absolute;left:10px;top:10px;width:2px;height:2px;background:#ffd23f}
#ad-root .ad-speed{position:absolute;inset:0;opacity:0;background:repeating-conic-gradient(from 2deg at 50% 50%,rgba(255,255,255,0) 0deg 4deg,rgba(255,255,255,.85) 4.6deg 5.4deg,rgba(255,255,255,0) 6deg 11deg),radial-gradient(ellipse at center,rgba(127,232,255,0) 40%,rgba(127,232,255,.3) 100%);-webkit-mask-image:radial-gradient(ellipse at center,transparent 36%,#000 82%);mask-image:radial-gradient(ellipse at center,transparent 36%,#000 82%)}
#ad-root .ad-debug{position:absolute;right:18px;top:170px;width:330px;background:rgba(16,16,20,.92);border:2px solid #ffc83d;border-radius:12px;pointer-events:auto;font-size:12px;display:none}
#ad-root .ad-debug .h{padding:7px 10px;font-weight:900;font-size:13px;background:#8a5200;border-radius:9px 9px 0 0;display:flex;justify-content:space-between}
#ad-root .ad-debug .h b{cursor:pointer;padding:0 4px}
#ad-root .ad-debug .g{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:8px 10px 2px}
#ad-root .ad-debug button{font:inherit;font-size:12px;font-weight:700;padding:5px 6px;border-radius:7px;border:none;cursor:pointer;color:#fff;background:#3a3a48;text-align:center}
#ad-root .ad-debug button:hover{background:#c88a1c}
#ad-root .ad-debug button.w{grid-column:span 2;background:#8a5200}
#ad-root .ad-debug pre{margin:6px 10px 9px;font:11px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;color:#eee}
`;

export function createAirdropHUD(parent, { onDebug, names } = {}) {
  const style = document.createElement('style'); style.id = 'ad-style'; style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'ad-root';
  root.innerHTML = `
    <div class="ad-speed"></div>
    <div class="ad-banners"></div>
    <div class="ad-xhair"><i></i><i></i><i></i><i></i><b></b></div>
    <div class="ad-prog"><span>拾取空投 Picking up…</span><div class="b"><i></i></div></div>
    <div class="ad-badge"><span class="n"></span><small class="d"></small><div class="ad-dash"><i></i></div></div>
    <div class="ad-debug"><div class="h"><span>空投调试 Airdrop debug (F9)</span><b data-a="close">✕</b></div><div class="g">
      <button class="w" data-a="spawn">在我前方刷出空投 Spawn near me</button>
      <button data-a="land">立即落地 Land now</button><button data-a="end">结束我的效果 End my effect</button>
      ${Object.keys(names || {}).map((k) => `<button data-a="give" data-item="${k}">给我 ${names[k]}</button>`).join('')}
    </div><pre></pre></div>`;
  parent.appendChild(root);
  // one line in the mode's help overlay (H)
  const helpLine = document.createElement('span'); helpLine.className = 'ad-help';
  helpLine.innerHTML = '<br><b>空投 Airdrop</b>: 站进光圈 1 秒自动拾取 stand in the ring for 1 s to pick up · <kbd>F9</kbd> 调试 debug';
  parent.querySelector('.help')?.appendChild(helpLine);
  const $ = (s) => root.querySelector(s);
  const el = { banners: $('.ad-banners'), prog: $('.ad-prog'), progBar: $('.ad-prog .b i'), progTxt: $('.ad-prog span'), badge: $('.ad-badge'), badgeN: $('.ad-badge .n'), badgeD: $('.ad-badge .d'), dash: $('.ad-dash'), dashBar: $('.ad-dash i'), xhair: $('.ad-xhair'), speed: $('.ad-speed'), debug: $('.ad-debug'), dpre: $('.ad-debug pre') };
  const live = []; // { el, t, dur }
  const log = [];
  let speedT = 9, debugT = 0;
  for (const b of root.querySelectorAll('.ad-debug [data-a]')) b.onclick = (e) => { e.stopPropagation(); b.blur?.(); if (b.dataset.a === 'close') api.debug(false); else onDebug?.(b.dataset.a, b.dataset.item); };
  const state = { prog: null, badge: null, dash: null, xhair: false };
  const api = {
    root,
    banner(text, cls = '', dur) {
      log.push(text);
      const d = document.createElement('div'); d.textContent = text; if (cls) d.className = cls;
      el.banners.appendChild(d);
      live.push({ el: d, t: 0, dur: dur ?? 4.2 });
      while (live.length > 4) live.shift().el.remove();
    },
    get banners() { return log.slice(); },
    get liveBanners() { return live.map((b) => b.el.textContent); },
    progress(p, label) {
      state.prog = p;
      if (p === null || p === undefined) { if (el.prog.style.display !== 'none') el.prog.style.display = 'none'; return; }
      el.prog.style.display = 'block';
      el.progBar.style.width = `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`;
      if (label && el.progTxt.textContent !== label) el.progTxt.textContent = label;
      state.progLabel = el.progTxt.textContent;
    },
    badge(b) {
      state.badge = b;
      if (!b) { if (el.badge.style.display !== 'none') el.badge.style.display = 'none'; return; }
      el.badge.style.display = 'block'; el.badgeN.textContent = b.name; el.badgeD.textContent = b.detail || '';
    },
    dash(cd01) {
      state.dash = cd01;
      if (cd01 === null || cd01 === undefined) { el.dash.style.display = 'none'; return; }
      el.dash.style.display = 'block'; el.dashBar.style.width = `${Math.round((1 - cd01) * 100)}%`; el.dashBar.style.background = cd01 > 0 ? '#5a8ca0' : '#7fe8ff';
    },
    xhair(on) { state.xhair = !!on; const v = on ? 'block' : 'none'; if (el.xhair.style.display !== v) el.xhair.style.display = v; },
    speedLines() { speedT = 0; },
    debug(on) { const open = on ?? el.debug.style.display !== 'block'; el.debug.style.display = open ? 'block' : 'none'; debugT = 0; return open; },
    get debugVisible() { return el.debug.style.display === 'block'; },
    get state() { return { ...state, banners: live.map((b) => b.el.textContent), debug: el.debug.style.display === 'block' }; },
    /** dt: frame time (0 while visually paused). debugText: () => string, refreshed at 10 Hz while the panel is open */
    update(dt, debugText) {
      for (let i = live.length - 1; i >= 0; i--) {
        const b = live[i]; b.t += dt;
        const k = b.t / b.dur;
        b.el.style.opacity = k < 0.8 ? '1' : String(Math.max(0, 1 - (k - 0.8) / 0.2).toFixed(3));
        if (k >= 1) { b.el.remove(); live.splice(i, 1); }
      }
      speedT += dt;
      el.speed.style.opacity = speedT < 0.35 ? String((1 - speedT / 0.35).toFixed(3)) : '0';
      if (api.debugVisible && debugText) { debugT -= dt; if (debugT <= 0) { debugT = 0.1; el.dpre.textContent = debugText(); } }
    },
    clear() { for (const b of live) b.el.remove(); live.length = 0; api.progress(null); api.badge(null); api.dash(null); api.xhair(false); },
    dispose() { root.remove(); style.remove(); helpLine.remove(); },
  };
  return api;
}
