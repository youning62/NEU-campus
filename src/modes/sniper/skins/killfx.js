// 狙击对局 Sniper Duel — 皮肤 Skins: A-tier kill feedback for the KILLER (local player only): a themed banner with
// the theme's emblem (canvas, original art) and the streak, a brief screen-edge tint in the theme colour, and the
// kill-feed icon (a small data URL of the same emblem). The world effect at the victim is in system.js (everyone).
const CSS = `
#sn-root .sk-kill{position:absolute;left:50%;top:20%;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:6px 18px 6px 8px;border-radius:40px;background:linear-gradient(90deg,rgba(8,14,26,.0),rgba(8,14,26,.78) 18%,rgba(8,14,26,.78) 82%,rgba(8,14,26,0));pointer-events:none;animation:skkill 1.9s cubic-bezier(.2,1.3,.4,1) forwards;white-space:nowrap}
#sn-root .sk-kill img{width:54px;height:54px;filter:drop-shadow(0 0 8px var(--skc))}
#sn-root .sk-kill b{display:block;font-size:22px;font-weight:900;letter-spacing:1px;color:#fff;text-shadow:0 0 10px var(--skc),0 2px 0 rgba(0,0,0,.5)}
#sn-root .sk-kill small{display:block;font-size:12px;font-weight:700;letter-spacing:2px;color:var(--skc)}
#sn-root .sk-kill i{font-style:normal;font-size:26px;font-weight:900;color:var(--skc);margin-left:6px;text-shadow:0 0 8px var(--skc)}
@keyframes skkill{0%{opacity:0;transform:translateX(-50%) scale(.6)}10%{opacity:1;transform:translateX(-50%) scale(1.08)}20%{transform:translateX(-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translateX(-50%) translateY(-10px)}}
#sn-root .sk-edge{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .9s ease-out}
#sn-root .feed img.sk-ico{width:18px;height:18px;vertical-align:-4px;margin:0 4px}
`;

export function createKillFx(root) {
  const style = document.createElement('style'); style.id = 'sn-skin-kill-style'; style.textContent = CSS; document.head.appendChild(style);
  const edge = document.createElement('div'); edge.className = 'sk-edge'; root.appendChild(edge);
  const emblems = new Map(); // theme id -> data URL
  let banner = null, timer = 0, edgeT = 0;
  const st = { banners: 0, tints: 0 };
  function emblem(theme, px = 96) {
    const b = theme?.kill?.banner; if (!b?.emblem) return null;
    const key = `${theme.id}:${px}`;
    if (!emblems.has(key)) {
      const c = document.createElement('canvas'); c.width = c.height = px;
      try { b.emblem(c.getContext('2d'), px); emblems.set(key, c.toDataURL('image/png')); } catch (e) { console.error('[skins] emblem', theme.id, e); emblems.set(key, null); }
    }
    return emblems.get(key);
  }
  return {
    emblem,
    /** the killer's banner + edge tint. color: theme colour; streak: 1.. */
    show(theme, streak, color) {
      const b = theme.kill?.banner || {};
      const c = b.color || color || '#ffb545';
      banner?.remove(); clearTimeout(timer);
      banner = document.createElement('div'); banner.className = 'sk-kill'; banner.style.setProperty('--skc', c);
      const src = emblem(theme);
      banner.innerHTML = `${src ? `<img alt="" src="${src}">` : ''}<div><b>${b.zh || theme.zh}</b><small>${(b.en || theme.en).toUpperCase()}</small></div>${streak >= 2 ? `<i>×${streak}</i>` : ''}`;
      root.appendChild(banner); st.banners++;
      timer = setTimeout(() => { banner?.remove(); banner = null; }, 1950);
      edge.style.transition = 'none';
      edge.style.boxShadow = `inset 0 0 ${60 + Math.min(5, streak) * 14}px ${18 + Math.min(5, streak) * 5}px ${c}`;
      edge.style.opacity = '0.75';
      cancelAnimationFrame(edgeT);
      edgeT = requestAnimationFrame(() => { edge.style.transition = 'opacity .9s ease-out'; edge.style.opacity = '0'; });
      st.tints++;
    },
    get visible() { return !!banner; },
    stats: () => ({ ...st }),
    dispose() { clearTimeout(timer); cancelAnimationFrame(edgeT); banner?.remove(); edge.remove(); style.remove(); },
  };
}
