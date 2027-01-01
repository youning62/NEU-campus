// 狙击对局 Sniper Duel — DOM HUD: scope overlay, HP, weapon slots, score / timer, kill feed, callouts, scoreboard,
// help, lobby (bots / online room codes), death and results screens. Everything lives under one root element that
// exit() removes; the stylesheet is injected and removed with it.
import { SHOT_STYLES } from './audio.js';
import { KNIFE_SOUND_STYLES, KNIFE_SOUND_TABS } from './knives/foley/index.js';

const CSS = `
#sn-root{position:fixed;inset:0;pointer-events:none;z-index:30;font-family:"Trebuchet MS","PingFang SC","Microsoft YaHei",Helvetica,Arial,sans-serif;color:#fff;user-select:none}
#sn-root *{box-sizing:border-box}
#sn-root .sn-scope{position:absolute;inset:0;display:none;overflow:hidden}
#sn-root .sn-scope .lens{position:absolute;left:50%;top:50%;width:94vmin;height:94vmin;transform:translate(-50%,-50%);border-radius:50%;box-shadow:0 0 0 200vmax #000,inset 0 0 9vmin 2.5vmin rgba(0,0,0,.92),inset 0 0 1.5vmin .4vmin #000;background:radial-gradient(circle at 38% 30%,rgba(190,230,255,.07),rgba(0,0,0,0) 40%)}
#sn-root .sn-scope .h,#sn-root .sn-scope .v{position:absolute;background:#000}
#sn-root .sn-scope .h{left:0;right:0;top:50%;height:1px;margin-top:-.5px}
#sn-root .sn-scope .v{top:0;bottom:0;left:50%;width:1px;margin-left:-.5px}
#sn-root .sn-scope .hl,#sn-root .sn-scope .hr{position:absolute;top:50%;height:5px;margin-top:-2.5px;background:#000;width:calc(50% - 20vmin)}
#sn-root .sn-scope .hl{left:0}#sn-root .sn-scope .hr{right:0}
#sn-root .sn-scope .vb{position:absolute;left:50%;bottom:0;width:5px;margin-left:-2.5px;background:#000;height:calc(50% - 20vmin)}
#sn-root .sn-scope .dot{position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;background:#e11;border-radius:50%}
#sn-root .sn-scope .breath{position:absolute;left:50%;bottom:9vmin;transform:translateX(-50%);width:120px;height:5px;border-radius:3px;background:rgba(255,255,255,.18)}
#sn-root .sn-scope .breath i{display:block;height:100%;border-radius:3px;background:#9fe0ff}
#sn-root .sn-hitmarker{position:absolute;left:50%;top:50%;width:0;height:0;display:none}
#sn-root .sn-numbers{position:absolute;inset:0}
#sn-root .sn-num{position:absolute;left:0;top:0;font-weight:900;font-size:26px;color:#fff;-webkit-text-stroke:1.5px #1b1b1b;text-shadow:0 3px 0 rgba(0,0,0,.45);letter-spacing:.5px;display:none;will-change:transform}
#sn-root .sn-num.head{color:#ffd23f;-webkit-text-stroke:2px #5a1c00}
#sn-root .sn-num.kill{color:#ff3b30;-webkit-text-stroke:2px #3a0000}
#sn-root .bar{position:absolute;bottom:22px;display:flex;gap:10px;align-items:flex-end}
#sn-root .hp{left:24px}
#sn-root .hp .n{font-size:44px;font-weight:900;-webkit-text-stroke:1.5px #222;line-height:1}
#sn-root .hp .b{width:210px;height:12px;border-radius:6px;background:rgba(0,0,0,.45);overflow:hidden;border:2px solid rgba(255,255,255,.7)}
#sn-root .hp .b i{display:block;height:100%;background:linear-gradient(90deg,#4ee07a,#b8ff5a);transition:width .15s}
#sn-root .slots{right:24px}
#sn-root .slot{background:rgba(20,20,26,.55);border:2px solid rgba(255,255,255,.35);border-radius:10px;padding:6px 10px;font-size:13px;min-width:86px;text-align:center}
#sn-root .slot b{display:block;font-size:11px;opacity:.7}
#sn-root .slot.on{border-color:#ffd23f;background:rgba(255,210,63,.22)}
#sn-root .slot .cd{height:4px;margin-top:4px;border-radius:2px;background:rgba(255,255,255,.2)}
#sn-root .slot .cd i{display:block;height:100%;width:100%;border-radius:2px;background:#ffd23f}
#sn-root .slot .am{display:block;font-size:15px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:.5px}
#sn-root .slot .am.low{color:#ff8a3d}
#sn-root .slot .am.rl{font-size:12px;color:#9fe0ff}
#sn-root .top{position:absolute;top:14px;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:rgba(20,20,26,.55);border-radius:14px;padding:6px 16px;font-size:17px;font-weight:700}
#sn-root .top .t{font-variant-numeric:tabular-nums}
#sn-root .feed{position:absolute;top:14px;right:18px;display:flex;flex-direction:column;gap:5px;align-items:flex-end}
#sn-root .feed div{background:rgba(20,20,26,.6);border-radius:8px;padding:4px 10px;font-size:14px;font-weight:600}
#sn-root .feed .me{border:2px solid #ff3b30}
#sn-root .callouts{position:absolute;left:50%;top:62%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px}
#sn-root .callouts div{font-size:30px;font-weight:900;color:#ffd23f;text-shadow:2px 0 0 #3a1a00,-2px 0 0 #3a1a00,0 2px 0 #3a1a00,0 -2px 0 #3a1a00,1.5px 1.5px 0 #3a1a00,-1.5px 1.5px 0 #3a1a00,1.5px -1.5px 0 #3a1a00,-1.5px -1.5px 0 #3a1a00,0 5px 0 rgba(0,0,0,.4);animation:snpop 1.6s cubic-bezier(.2,1.6,.4,1) forwards;white-space:nowrap}
#sn-root .callouts div.red{color:#ff4b3a}
#sn-root .callouts div.blue{color:#6fd3ff}
@keyframes snpop{0%{transform:scale(.2) rotate(-8deg);opacity:0}12%{transform:scale(1.25) rotate(3deg);opacity:1}24%{transform:scale(1) rotate(0)}80%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.9) translateY(-14px)}}
#sn-root .panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(22,22,30,.94);border-radius:18px;padding:18px 24px;pointer-events:auto;box-shadow:0 10px 40px rgba(0,0,0,.5);border:3px solid #ffd23f}
#sn-root .panel h2{margin:0 0 10px;font-size:24px}
#sn-root .panel h3{margin:12px 0 6px;font-size:16px;color:#ffd23f}
#sn-root .panel button{font:inherit;font-size:15px;font-weight:700;padding:7px 14px;border-radius:9px;border:none;cursor:pointer;background:#ff5a4e;color:#fff;margin:3px 4px 3px 0;box-shadow:0 3px 0 #a3271f}
#sn-root .panel button.alt{background:#3a3a48;box-shadow:0 3px 0 #1d1d26}
#sn-root .panel button.on{background:#ffd23f;color:#222;box-shadow:0 3px 0 #a5861a}
#sn-root .panel textarea{width:100%;height:64px;font:12px monospace;border-radius:8px;border:2px solid #555;background:#111;color:#cfe;padding:6px;resize:none}
#sn-root .panel .row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:4px 0}
#sn-root .panel .row span{min-width:92px;opacity:.85}
#sn-root .panel .note{font-size:12px;opacity:.7;margin-top:6px;max-width:520px}
#sn-root .panel select{font:inherit;font-size:14px;font-weight:700;padding:6px 8px;border-radius:9px;border:2px solid #555;background:#111;color:#fff;max-width:280px;cursor:pointer}
#sn-root .lobby{max-height:96vh;overflow-y:auto}
#sn-root .score{min-width:520px}
#sn-root .score table{width:100%;border-collapse:collapse;font-size:15px}
#sn-root .score td,#sn-root .score th{padding:5px 8px;text-align:left}
#sn-root .score tr.me{background:rgba(255,210,63,.18)}
#sn-root .score .sw{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
#sn-root .help{position:absolute;left:18px;top:70px;background:rgba(20,20,26,.72);border-radius:12px;padding:10px 14px;font-size:13px;line-height:1.75;max-width:360px}
#sn-root .help kbd{display:inline-block;background:#fff;color:#222;border-radius:4px;padding:0 5px;font:700 12px monospace;margin:0 2px;box-shadow:0 2px 0 #999}
#sn-root .center-msg{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);text-align:center;font-size:26px;font-weight:900;text-shadow:1px 0 0 #222,-1px 0 0 #222,0 1px 0 #222,0 -1px 0 #222,0 3px 0 rgba(0,0,0,.4)}
#sn-root .center-msg small{display:block;font-size:16px;font-weight:600;opacity:.85}
#sn-root .vign{position:absolute;inset:0;background:radial-gradient(circle,rgba(0,0,0,0) 55%,rgba(200,0,0,.55));opacity:0;transition:opacity .25s}
.hidden-sn{display:none !important}
`;

export const HELP_HTML = `<b>狙击对局 Sniper Duel · 操作 Controls</b><br>
<kbd>W A S D</kbd> 移动 move · <kbd>Space</kbd> 跳 jump · <kbd>C</kbd> 蹲 crouch<br>
<kbd>Shift</kbd> 慢走 walk · 开镜时屏息 hold breath (scoped)<br>
<kbd>左键 LMB</kbd> 开火 / 轻击 fire / light slash (触控板: 单击 click)<br>
<kbd>右键 RMB</kbd> 按住开镜 hold to scope · 刀: 重击 knife heavy<br>
<kbd>E</kbd> 开镜切换 scope toggle (触控板 trackpad) · 刀: 重击 heavy<br>
<kbd>1</kbd> 狙击枪 sniper · <kbd>Q</kbd>/<kbd>2</kbd>/<kbd>3</kbd> 切刀 knife (拿着刀再按换下一把 again: next knife)<br>
滚轮 wheel 四把武器轮换 cycle all four<br>
<kbd>R</kbd> 装弹 reload (5 发 rounds) · 刀: 取消动作 knife: cancel · <kbd>F</kbd> 检视 inspect<br>
<kbd>Tab</kbd> 按住看战绩 hold for the scoreboard (也可 also <kbd>\`</kbd>)<br>
<kbd>H</kbd> 帮助 help · <kbd>Esc</kbd> 释放鼠标 release mouse · <kbd>M</kbd> 菜单/退出 menu / leave<br>
<kbd>F7</kbd> 声音 sounds: 枪声 + 三把刀各 10 种风格, 试听 / 选用 · shot + 10 styles per knife, preview / pick<br>
<kbd>B</kbd> 皮肤 skins: 四把武器各 21 款外观 · 21 looks per weapon`;

export function createSniperHUD({ onLobby, onEnd, onResume }) {
  const style = document.createElement('style'); style.id = 'sn-style'; style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'sn-root';
  root.innerHTML = `
    <div class="vign"></div>
    <div class="sn-scope"><div class="lens"></div><div class="h"></div><div class="v"></div><div class="hl"></div><div class="hr"></div><div class="vb"></div><div class="dot"></div><div class="breath"><i></i></div></div>
    <div class="top"><span class="mode">🎯</span><span class="k">击杀 0/10</span><span class="t">05:00</span></div>
    <div class="feed"></div>
    <div class="callouts"></div>
    <div class="bar hp"><div><div class="n">100</div><div class="b"><i style="width:100%"></i></div></div></div>
    <div class="bar slots">
      <div class="slot s1"><b>1</b>狙击枪 Sniper<span class="am">5 / 5</span><div class="cd"><i></i></div></div>
      <div class="slot s2"><b>2 / 3</b><span class="kn">M9 刺刀 Bayonet</span></div>
    </div>
    <div class="help"></div>
    <div class="center-msg hidden-sn"></div>
    <div class="panel score hidden-sn"></div>
    <div class="panel lobby hidden-sn"></div>
    <div class="panel results hidden-sn"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const scope = $('.sn-scope'), breath = $('.sn-scope .breath i');
  $('.help').innerHTML = HELP_HTML;
  const els = { hpN: $('.hp .n'), hpB: $('.hp .b i'), k: $('.top .k'), t: $('.top .t'), mode: $('.top .mode'), feed: $('.feed'), callouts: $('.callouts'), s1: $('.s1'), s2: $('.s2'), kn: $('.s2 .kn'), cd: $('.s1 .cd i'), am: $('.s1 .am'), msg: $('.center-msg'), score: $('.score'), lobby: $('.lobby'), results: $('.results'), help: $('.help'), vign: $('.vign') };
  let calloutN = 0;
  const callLog = [];
  const api = {
    root,
    setScope(on, breathLeft = 1, holding = false) {
      scope.style.display = on ? 'block' : 'none';
      if (on) { breath.style.width = `${Math.round(breathLeft * 100)}%`; breath.style.background = holding ? '#ffd23f' : breathLeft < 0.05 ? '#ff5a4e' : '#9fe0ff'; }
    },
    get scopeVisible() { return scope.style.display === 'block'; },
    setHP(hp) { const v = Math.max(0, Math.round(hp)); els.hpN.textContent = v; els.hpB.style.width = `${v}%`; els.hpB.style.background = v > 50 ? 'linear-gradient(90deg,#4ee07a,#b8ff5a)' : v > 25 ? '#ffb21e' : '#ff3b30'; },
    setTop(text, time) { els.k.textContent = text; els.t.textContent = time; },
    setMode(m) { els.mode.textContent = m; },
    /** ammo: { mag, max, reloading, inf } (inf: no magazine, e.g. SNIPER.mag 0 or an airdrop rifle's own rounds) */
    setWeapon(w, knifeName, cd01, ammo = null) {
      els.s1.classList.toggle('on', w === 'sniper'); els.s2.classList.toggle('on', w === 'knife');
      els.kn.textContent = knifeName; els.cd.style.width = `${Math.round((1 - cd01) * 100)}%`;
      if (ammo) {
        const txt = ammo.reloading ? '装弹中 reloading' : ammo.inf ? '∞' : `${ammo.mag} / ${ammo.max}`;
        if (els.am.textContent !== txt) els.am.textContent = txt;
        els.am.classList.toggle('rl', !!ammo.reloading); els.am.classList.toggle('low', !ammo.reloading && !ammo.inf && ammo.mag <= 1);
      }
    },
    get ammoText() { return els.am.textContent; },
    hurt(amount) { els.vign.style.transition = 'none'; els.vign.style.opacity = Math.min(1, 0.35 + amount / 120); requestAnimationFrame(() => { els.vign.style.transition = 'opacity .6s'; els.vign.style.opacity = 0; }); },
    feed(killer, victim, tag, mine, icon = null) {
      const d = document.createElement('div'); if (mine) d.className = 'me';
      const rest = `  ➜  ${victim}${tag ? '  · ' + tag : ''}`;
      if (icon) { // [skins] A-tier kill icon between killer and victim (text nodes only)
        const im = document.createElement('img'); im.className = 'sk-ico'; im.alt = ''; im.src = icon;
        d.append(`${killer} `, im, rest);
      } else d.textContent = `${killer}${rest}`;
      els.feed.prepend(d); while (els.feed.children.length > 5) els.feed.lastChild.remove();
      setTimeout(() => d.remove(), 6000);
    },
    callout(text, cls = '') {
      calloutN++; callLog.push(text);
      const d = document.createElement('div'); d.textContent = text; if (cls) d.className = cls;
      d.style.animationDelay = `${(els.callouts.children.length * 0.08).toFixed(2)}s`;
      els.callouts.appendChild(d); setTimeout(() => d.remove(), 1800);
    },
    get callouts() { return callLog.slice(); },
    message(html) { if (!html) { els.msg.classList.add('hidden-sn'); return; } els.msg.innerHTML = html; els.msg.classList.remove('hidden-sn'); },
    showHelp(on) { els.help.classList.toggle('hidden-sn', !on); },
    get helpVisible() { return !els.help.classList.contains('hidden-sn'); },
    scoreboard(rows, show) {
      if (!show) { els.score.classList.add('hidden-sn'); return; }
      els.score.innerHTML = `<h2>计分板 Scoreboard</h2><table><tr><th>玩家 Player</th><th>分 Score</th><th>击杀 K</th><th>死亡 D</th><th>爆头 HS</th><th>延迟 Ping</th></tr>${rows.map((r) => `<tr class="${r.me ? 'me' : ''}"><td><span class="sw" style="background:${r.color}"></span>${esc(r.name)}${r.bot ? ' 🤖' : ''}</td><td><b>${r.score ?? 0}</b></td><td>${r.kills}</td><td>${r.deaths}</td><td>${r.hs}</td><td>${r.ping ?? '-'}</td></tr>`).join('')}</table><div class="note">按住 <b>Tab</b> 显示 · hold Tab to show</div>`; // [airdrop] 分 Score column
      els.score.classList.remove('hidden-sn');
    },
    get scoreVisible() { return !els.score.classList.contains('hidden-sn'); },
    results(rows, title) {
      els.results.innerHTML = `<h2>${esc(title)}</h2><table style="width:100%;font-size:15px">${rows.map((r, i) => `<tr style="${r.me ? 'background:rgba(255,210,63,.18)' : ''}"><td>${i + 1}.</td><td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${r.color};margin-right:6px"></span>${esc(r.name)}</td><td><b>${r.score ?? 0} 分</b></td><td>${r.kills} K</td><td>${r.deaths} D</td></tr>`).join('')}</table>${''/* [airdrop] score */}
        <div class="row" style="margin-top:12px"><button data-a="again">再来一局 Play again</button><button class="alt" data-a="lobby">大厅 Lobby</button><button class="alt" data-a="exit">退出 Leave mode</button></div>`;
      els.results.classList.remove('hidden-sn');
      for (const b of els.results.querySelectorAll('button')) b.onclick = () => onEnd(b.dataset.a);
    },
    hideResults() { els.results.classList.add('hidden-sn'); },
    get resultsVisible() { return !els.results.classList.contains('hidden-sn'); },
    /** lobby: cfg = { bots, diff, kills, time, airdrop, shotSound, knifeSound: { KB, BF, M9 }, trainAirdrop }; net = { status, offer, answer, role } */
    lobby(cfg, net) {
      const L = els.lobby;
      const opt = (key, vals, labels) => vals.map((v, i) => `<button class="${cfg[key] === v ? 'on' : 'alt'}" data-k="${key}" data-v="${v}">${labels ? labels[i] : v}</button>`).join('');
      L.innerHTML = `<h2>🎯 狙击对局 Sniper Duel</h2>
        <div class="note" style="margin:0 0 6px">克伦茨曼广场 Krentzman Quad · 死斗 Deathmatch</div>
        <div class="note keys" style="margin:0 0 6px"><b>1</b> 狙击枪 · <b>Q</b>/<b>2</b>/<b>3</b> 切刀 (再按换下一把) · 滚轮切换 · <b>R</b> 装弹 / 刀取消 · <b>F</b> 检视 · <b>Tab</b> 战绩 · <b>H</b> 帮助<br>1 rifle · Q/2/3 knife (again: next knife) · wheel cycles · R reload / knife cancel · F inspect · Tab scoreboard · H help</div>
        <h3>单机 vs 机器人 Bots</h3>
        <div class="row"><span>机器人 Bots</span>${opt('bots', [1, 2, 3, 4, 5])}</div>
        <div class="row"><span>难度 Difficulty</span>${opt('diff', ['easy', 'normal', 'hard'], ['简单 Easy', '普通 Normal', '困难 Hard'])}</div>
        <div class="row"><span>目标分数 Score</span>${opt('kills', [5, 10, 20])}</div>${''/* [airdrop] was: 击杀目标 Kills */}
        <div class="row"><span>时间 Time</span>${opt('time', [120, 300, 600], ['2 分', '5 分', '10 分'])}</div>
        <div class="row"><span>空投 Airdrop</span>${opt('airdrop', [1, 0], ['开 On', '关 Off'])}</div>${''/* [airdrop] score target (cfg key stays 'kills') + toggle */}
        <div class="row"><button data-a="start">开始对局 Start</button><button class="alt" data-a="exit">退出 Leave</button></div>
        <h3>训练场 Training range <small style="font-weight:400;opacity:.7">单人 single player</small></h3>
        <div class="row"><button data-a="training">🎯 训练场 Training range</button><span style="min-width:0">空投 Airdrops</span>${opt('trainAirdrop', [0, 1], ['关 Off', '开 On'])}</div>
        <div class="note" style="margin-top:2px">10–70 米固定靶、两个横移靶、蹲姿靶、探头靶; 你不会死亡, 不计时 · targets at 10–70 m, two strafers, a crouched one, a peeker; you cannot die, no timer</div>
        <h3>枪声 Shot sound</h3>
        <div class="row"><select class="snd" title="枪声风格 shot sound style">${SHOT_STYLES.map((x, i) => `<option value="${i}"${i === (cfg.shotSound | 0) ? ' selected' : ''}>${i + 1}. ${esc(x.zh)} ${esc(x.en)}</option>`).join('')}</select><button data-a="shot-preview">▶ 试听 Preview</button><button class="alt" data-a="sound-panel">全部 All (F7)</button></div>
        <div class="note snd-desc" style="margin-top:2px">${esc(SHOT_STYLES[cfg.shotSound | 0]?.desc || '')}</div>
        <h3>刀声 Knife sound <small style="font-weight:400;opacity:.7">切刀 / 检视 draw / inspect</small></h3>
        ${KNIFE_SOUND_TABS.map((t) => { const cur = cfg.knifeSound?.[t.key] | 0; return `<div class="row"><span>${esc(t.zh)}</span><select class="ksnd" data-knife="${t.key}" title="${esc(t.zh)} 声音风格 sound style">${KNIFE_SOUND_STYLES[t.key].map((x, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${i + 1}. ${esc(x.zh)} ${esc(x.en)}</option>`).join('')}</select><button data-a="knife-preview" data-knife="${t.key}">▶ 切刀 Draw</button><button class="alt" data-a="knife-panel" data-knife="${t.key}">全部 All (F7)</button></div>`; }).join('')}
        <h3>皮肤 Skins <small style="font-weight:400;opacity:.7">四把武器各 21 款 · 21 looks per weapon</small></h3>
        <div class="row"><button data-a="skin-panel">🎨 选择皮肤 Choose skins (B)</button></div>${''/* [skins] */}
        <h3>联机 Online (P2P, 2–4 人)</h3>
        <div class="row"><button data-a="host">创建房间 Create room</button><button class="alt" data-a="join">加入房间 Join room</button>${net.role === 'host' && net.peers > 0 ? '<button class="alt" data-a="more">再邀请一人 Invite another</button><button data-a="netstart">开始联机对局 Start online match</button>' : ''}</div>
        <div class="netbox" style="${net.role ? '' : 'display:none'}">
          <div class="row" style="font-size:13px">${esc(net.status || '')}</div>
          <div class="lab" style="font-size:13px;opacity:.85">${net.role === 'host' ? '① 复制房间码发给好友 Copy this room code to your friend:' : '① 粘贴好友的房间码 Paste the room code from the host:'}</div>
          <textarea class="offer" ${net.role === 'host' ? 'readonly' : ''}>${esc(net.offer || '')}</textarea>
          <div class="row">${net.role === 'host' ? '<button class="alt" data-a="copy-offer">复制 Copy</button>' : '<button data-a="make-answer">生成回复码 Make reply code</button>'}</div>
          <div class="lab" style="font-size:13px;opacity:.85">${net.role === 'host' ? '② 粘贴好友的回复码 Paste your friend\'s reply code:' : '② 把回复码发回房主 Send this reply code back to the host:'}</div>
          <textarea class="answer" ${net.role === 'host' ? '' : 'readonly'}>${esc(net.answer || '')}</textarea>
          <div class="row">${net.role === 'host' ? '<button data-a="accept">连接 Connect</button>' : '<button class="alt" data-a="copy-answer">复制 Copy</button>'}</div>
        </div>
        <div class="note">无服务器: 房间码手动交换 (WebRTC)。STUN: ${esc(net.stun || '')}。严格 NAT 可能需要 TURN 服务器 (未提供)。<br>No server: codes are exchanged by hand. Strict NATs may need a TURN server (not included).</div>`;
      L.classList.remove('hidden-sn');
      const sel = L.querySelector('.snd');
      for (const b of L.querySelectorAll('button')) b.onclick = () => {
        if (b.dataset.k) { const v = b.dataset.v; cfg[b.dataset.k] = isNaN(+v) ? v : +v; api.lobby(cfg, net); return; }
        b.blur?.();
        const kn = b.dataset.knife, ks = kn ? L.querySelector(`.ksnd[data-knife="${kn}"]`) : null;
        onLobby(b.dataset.a, { offer: L.querySelector('.offer')?.value || '', answer: L.querySelector('.answer')?.value || '', style: kn ? (ks ? +ks.value : 0) : sel ? +sel.value : 0, knife: kn });
      };
      if (sel) sel.onchange = () => { sel.blur(); onLobby('shotsound', { style: +sel.value }); }; // index.js keeps (and saves) the choice, then redraws
      for (const ks of L.querySelectorAll('.ksnd')) ks.onchange = () => { ks.blur(); onLobby('knifesound', { knife: ks.dataset.knife, style: +ks.value }); };
    },
    hideLobby() { els.lobby.classList.add('hidden-sn'); },
    get lobbyVisible() { return !els.lobby.classList.contains('hidden-sn'); },
    show(on) { root.style.display = on ? '' : 'none'; },
    dispose() { root.remove(); style.remove(); },
  };
  root.addEventListener('click', (e) => { if (e.target === root) onResume?.(); });
  return api;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
