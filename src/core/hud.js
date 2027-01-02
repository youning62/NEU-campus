// HUD: location banner, compass, minimap, teleport menu, help, time of day, season (J), graphics settings (G).
import { getSeason, nextSeason, SEASON_NAMES } from './season.js';
import { QUALITY_NAMES, QUALITY_ORDER } from './quality.js';
import { MODES } from '../modes/registry.js';
import { createPerfPanel } from './perfpanel.js';
import { LEAKFIX } from './util.js';

export function createHUD(ctx, player) {
  const { data, labels, time } = ctx;
  ctx.perfPanel = createPerfPanel(ctx); // perf pass: corner perf readout (key I, ?perf=1, settings switch; ?perf=0 or ?perfpass=0: none)
  const root = document.getElementById('hud');
  root.innerHTML = `
    <div id="loc"><div id="loc-main"></div><div id="loc-sub"></div></div>
    <div id="compass"><div id="compass-strip"></div><div id="compass-needle"></div></div>
    <canvas id="minimap" width="440" height="440"></canvas>
    <div id="clock"></div>
    <div id="toast"></div>
    <div id="crosshair"></div>
    <div id="help">
      <b>东北大学 Northeastern University · Boston Campus</b><br>
      点击画面开始 · Click to look around<br>
      <kbd>W A S D</kbd> 移动 · <kbd>Shift</kbd> 跑 · <kbd>Space</kbd> 跳<br>
      <kbd>F</kbd> 飞行 · <kbd>M</kbd> 地图/传送 · <kbd>T</kbd> / <kbd>Shift+T</kbd> 时间 · <kbd>J</kbd> 季节 Season · <kbd>G</kbd> 画质 Graphics · <kbd>H</kbd> 隐藏帮助
    </div>
    <div id="settings" class="hidden" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(20,20,22,.94);border-radius:12px;padding:16px 22px;pointer-events:auto;min-width:300px">
      <div style="font-size:18px;font-weight:700;border-bottom:3px solid #c8102e;padding-bottom:8px;margin-bottom:12px">设置 Settings · 画质 Graphics</div>
      <div id="settings-q" style="display:flex;flex-direction:column;gap:8px"></div>
      <div id="settings-perf" style="font-size:12px;opacity:.8;margin-top:12px;white-space:pre-line;max-width:420px;line-height:1.5"></div>
      <div id="settings-note" style="font-size:12px;opacity:.7;margin-top:10px"><kbd>G</kbd>/<kbd>Esc</kbd> 关闭 Close</div>
    </div>
    <div id="menu" class="hidden">
      <div id="menu-head"><span>传送 Teleport</span><input id="menu-search" placeholder="搜索建筑 / Search…"><span id="menu-mode" style="display:flex;align-items:center;gap:6px;font-size:15px;font-weight:600">模式 Mode: <button data-mode="walk">校园漫游</button>${Object.entries(MODES).map(([k, v]) => `<button data-mode="${k}">${v.label}</button>`).join('')}</span></div>
      <div id="menu-body"><canvas id="bigmap" width="1400" height="1400"></canvas><div id="menu-list"></div></div>
      <div id="menu-foot">点击地图任意位置或列表条目传送 · Click map or list to teleport · <kbd>Esc</kbd>/<kbd>M</kbd> 关闭</div>
    </div>
    <div id="attrib">Map data © OpenStreetMap contributors</div>`;
  const $ = (id) => document.getElementById(id);
  const ui = { modalOpen: false };
  ctx.ui = ui;

  let toastTimer = 0;
  ui.toast = (msg) => { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.style.opacity = 0), 2200); };

  // ---------- base map raster (drawn once) ----------
  const MAP_R = 1300; // meters shown in big map half-size
  const base = document.createElement('canvas');
  const BS = 2600; base.width = base.height = BS; // 1px = 1m, centered on origin
  const g = base.getContext('2d');
  const tx = (x) => x + BS / 2, tz = (z) => z + BS / 2;
  g.fillStyle = '#e9e5dc'; g.fillRect(0, 0, BS, BS);
  const poly = (p) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.closePath(); };
  for (const a of data.areas) {
    const k = a.k;
    let c = null;
    if (/park|grass|garden|meadow|wood|scrub|village_green|recreation|pitch|cemetery/.test(k)) c = '#bcd9a6';
    else if (/water/.test(k)) c = '#a7c8e8';
    else if (/parking/.test(k)) c = '#dcd8d0';
    if (!c) continue;
    g.fillStyle = c; poly(a.p); g.fill();
  }
  const roadCol = { footway: '#ffffff', path: '#ffffff', steps: '#ffffff', pedestrian: '#f7f3ea', cycleway: '#d7ecff', service: '#ffffff' };
  for (const r of data.roads) {
    if (r.tunnel) continue;
    g.strokeStyle = roadCol[r.t] || '#ffffff';
    g.lineWidth = Math.max(1.5, r.w * (r.t === 'footway' || r.t === 'path' ? 0.6 : 1));
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); r.p.forEach(([x, z], i) => (i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.stroke();
  }
  const neu = (b) => /Northeastern/i.test(b.op || '') || NEU_NAMES.test(b.name || '');
  for (const b of data.buildings) {
    if (b.far) continue;
    g.fillStyle = neu(b) ? '#c8102e' : '#b9b2a7';
    poly(b.p); g.fill();
  }
  for (const r of data.rails) {
    if (r.t !== 'light_rail' || r.tunnel) continue;
    g.strokeStyle = '#00843d'; g.lineWidth = 3; g.setLineDash([]);
    g.beginPath(); r.p.forEach(([x, z], i) => (i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z)))); g.stroke();
  }

  // ---------- minimap (rotating, player-centered) ----------
  const mm = $('minimap'), mg = mm.getContext('2d');
  function drawMinimap() {
    const W = mm.width, R = W / 2, scale = 1.5; // px per meter
    mg.save();
    mg.clearRect(0, 0, W, W);
    mg.beginPath(); mg.arc(R, R, R - 2, 0, Math.PI * 2); mg.clip();
    mg.translate(R, R); mg.rotate(player.yaw); mg.scale(scale, scale);
    mg.drawImage(base, -tx(player.pos.x), -tz(player.pos.z));
    mg.restore();
    mg.fillStyle = '#1565c0'; mg.beginPath(); mg.moveTo(R, R - 12); mg.lineTo(R - 8, R + 8); mg.lineTo(R, R + 4); mg.lineTo(R + 8, R + 8); mg.closePath(); mg.fill();
    mg.strokeStyle = 'rgba(0,0,0,.35)'; mg.lineWidth = 4; mg.beginPath(); mg.arc(R, R, R - 2, 0, Math.PI * 2); mg.stroke();
    // north marker
    const a = player.yaw; mg.fillStyle = '#c8102e'; mg.font = 'bold 26px sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    mg.fillText('N', R + Math.sin(a) * -(R - 22) * -1 * 1, R - Math.cos(a) * (R - 22));
  }

  // ---------- compass ----------
  const strip = $('compass-strip');
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  let sh = '';
  for (let rep = 0; rep < 3; rep++) for (let i = 0; i < 8; i++) sh += `<span class="${i % 2 ? 'minor' : 'major'}">${dirs[i]}</span>`;
  strip.innerHTML = sh;

  // ---------- big map / teleport ----------
  const bm = $('bigmap'), bg = bm.getContext('2d');
  const BMS = bm.width, bscale = BMS / (MAP_R * 2);
  function drawBigMap() {
    bg.fillStyle = '#e9e5dc'; bg.fillRect(0, 0, BMS, BMS);
    bg.drawImage(base, BS / 2 - MAP_R, BS / 2 - MAP_R, MAP_R * 2, MAP_R * 2, 0, 0, BMS, BMS);
    bg.font = '600 15px Helvetica, Arial'; bg.textAlign = 'center';
    for (const l of labels.list) {
      if (!l.teleport && l.kind !== 'station' && l.kind !== 'landmark') continue;
      const px = (l.x + MAP_R) * bscale, pz = (l.z + MAP_R) * bscale;
      bg.fillStyle = l.kind === 'station' ? '#00843d' : '#222';
      bg.strokeStyle = 'rgba(255,255,255,.85)'; bg.lineWidth = 3;
      bg.strokeText(l.short || l.name, px, pz); bg.fillText(l.short || l.name, px, pz);
    }
    const px = (player.pos.x + MAP_R) * bscale, pz = (player.pos.z + MAP_R) * bscale;
    bg.fillStyle = '#1565c0'; bg.beginPath(); bg.arc(px, pz, 9, 0, Math.PI * 2); bg.fill();
    bg.strokeStyle = '#fff'; bg.lineWidth = 3; bg.stroke();
  }
  bm.addEventListener('click', (e) => {
    const r = bm.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * BMS / bscale - MAP_R;
    const z = ((e.clientY - r.top) / r.height) * BMS / bscale - MAP_R;
    leaveMode(); player.teleport(x, z); closeMenu(); ui.toast('已传送 Teleported');
  });
  function buildList(filter = '') {
    const f = filter.toLowerCase();
    const items = labels.list.filter((l) => (l.teleport || l.kind === 'station' || l.kind === 'landmark') && (!f || l.name.toLowerCase().includes(f) || (l.zh || '').includes(filter)))
      .sort((a, b) => (b.priority || 0) - (a.priority || 0) || a.name.localeCompare(b.name));
    const seen = new Set();
    $('menu-list').innerHTML = '';
    for (const l of items) {
      if (seen.has(l.name)) continue; seen.add(l.name);
      const d = document.createElement('div');
      d.className = 'item ' + (l.kind || '');
      d.innerHTML = `<span>${l.name}</span>${l.zh ? `<small>${l.zh}</small>` : ''}`;
      d.onclick = () => {
        const t = l.teleport || {};
        leaveMode();
        player.teleport(t.x ?? l.x, t.z ?? l.z, t.y ?? null, t.yaw ?? null);
        closeMenu(); ui.toast('→ ' + l.name);
      };
      $('menu-list').appendChild(d);
    }
  }
  // game mode switch (main.js ctx.setMode, src/modes/registry.js): 校园漫游 walking / 校园卡丁车 Campus Kart / 狙击对局 Sniper Duel
  function drawModeButtons() {
    for (const b of $('menu-mode').querySelectorAll('button')) {
      const on = b.dataset.mode === (ctx.mode?.name || 'walk');
      b.style.cssText = `font-size:14px;padding:5px 10px;border-radius:6px;border:none;cursor:pointer;color:#fff;background:${on ? '#c8102e' : '#2c2c30'}`;
    }
  }
  for (const b of $('menu-mode').querySelectorAll('button')) b.onclick = async () => {
    closeMenu();
    try { await ctx.setMode?.(b.dataset.mode); } catch (e) { console.error('[mode]', e); }
    ui.toast('模式 Mode: ' + (MODES[ctx.mode?.name]?.title || '校园漫游 Campus walk'));
  };
  // teleporting leaves a game mode first (back to walking), then moves the walker
  const leaveMode = () => { if (ctx.mode) ctx.mode.exit(); };
  function openMenu() { ui.modalOpen = true; document.exitPointerLock?.(); $('menu').classList.remove('hidden'); drawModeButtons(); drawBigMap(); buildList($('menu-search').value); }
  function closeMenu() { ui.modalOpen = false; $('menu').classList.add('hidden'); }
  // ---------- graphics settings (quality.js presets, live) ----------
  function drawSettings() {
    const box = $('settings-q'); box.innerHTML = '';
    for (const q of QUALITY_ORDER) {
      const b = document.createElement('button');
      b.textContent = QUALITY_NAMES[q] + (ctx.preset === q ? '  ✓' : '');
      b.style.cssText = `font-size:15px;padding:8px 12px;border-radius:6px;border:none;cursor:pointer;text-align:left;color:#fff;background:${ctx.preset === q ? '#c8102e' : '#2c2c30'}`;
      b.onclick = () => {
        ctx.perf?.userPicked(); // a hand-picked preset: full resolution, no more automatic steps
        const reload = ctx.setQuality ? ctx.setQuality(q) : [];
        drawSettings();
        ui.toast('画质 Graphics: ' + QUALITY_NAMES[q] + (reload.length ? ' · 部分设置需重新加载 Reload for full effect' : ''));
      };
      box.appendChild(b);
    }
    if (ctx.perfPanel) { // perf pass: the perf panel switch (same as key I)
      const b = document.createElement('button');
      b.textContent = `性能面板 Perf panel（I）：${ctx.perfPanel.on ? '开 On' : '关 Off'}`;
      b.style.cssText = 'font-size:13px;padding:6px 12px;border-radius:6px;border:1px solid #555;cursor:pointer;text-align:left;color:#fff;background:transparent;margin-top:4px';
      b.onclick = () => { ctx.perfPanel.toggle(); drawSettings(); };
      box.appendChild(b);
    }
  }
  let perfTimer = 0;
  const drawPerf = () => { const el = $('settings-perf'); if (el) el.textContent = ctx.perf?.describe() || ''; };
  function openSettings() { ui.modalOpen = true; document.exitPointerLock?.(); $('settings').classList.remove('hidden'); drawSettings(); drawPerf(); clearInterval(perfTimer); perfTimer = setInterval(drawPerf, 1000); }
  function closeSettings() { ui.modalOpen = false; $('settings').classList.add('hidden'); clearInterval(perfTimer); }
  $('menu-search').addEventListener('input', (e) => buildList(e.target.value));
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') { if (e.code === 'Escape') closeMenu(); return; }
    if (e.code === 'KeyM' || e.code === 'Tab') { e.preventDefault(); ui.modalOpen ? closeMenu() : openMenu(); }
    if (e.code === 'Escape' && ui.modalOpen) { closeMenu(); closeSettings(); }
    if (e.code === 'KeyG' && !e.repeat) { $('settings').classList.contains('hidden') ? (closeMenu(), openSettings()) : closeSettings(); }
    if (e.code === 'KeyH') $('help').classList.toggle('hidden');
    if (e.code === 'KeyT') { time.set(time.hours + (e.shiftKey ? -1 : 1)); }
    if (e.code === 'KeyJ' && !e.repeat) { nextSeason(e.shiftKey ? -1 : 1); ui.toast('季节 Season: ' + SEASON_NAMES[getSeason()]); }
  });

  let acc = 0, lastLoc = '', lastYaw = NaN, lastClk = '';
  function update(dt) {
    acc += dt;
    // compass (perf pass: rewritten only when the heading changes, not every frame; ?leakfix=0 / ?perfpass=0: every frame)
    if (!LEAKFIX || player.yaw !== lastYaw) {
      lastYaw = player.yaw;
      let deg = ((-player.yaw * 180) / Math.PI) % 360; if (deg < 0) deg += 360;
      strip.style.transform = `translateX(${-(deg / 45) * 60 - 8 * 60 + 150 - 30}px)`;
    }
    if (acc > 0.12) {
      acc = 0;
      drawMinimap();
      const { inside, near } = labels.at(player.pos.x, player.pos.z);
      const main = inside ? inside.name : near ? near.name : '';
      const sub = inside ? (inside.zh || inside.kind || '') : near ? '附近 Near · ' + (near.zh || '') : '';
      if (main !== lastLoc) { $('loc-main').textContent = main; $('loc-sub').textContent = sub; lastLoc = main; }
      const h = Math.floor(time.hours), m = Math.floor((time.hours - h) * 60);
      const clk = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      if (!LEAKFIX || clk !== lastClk) { lastClk = clk; $('clock').textContent = clk; } // (perf pass: DOM write only on change)
    }
  }
  return { update, ui };
}

export const NEU_NAMES = /Hall|Northeastern|Snell|Curry|Ell |Egan|ISEC|Interdisciplinary Science|EXP|Behrakis|Marino|Cabot|Barletta|West Vill|International Village|East Village|Matthews|Shillman|Dana Research|Mugar|Forsyth Building|Knowles|Cargill|Stearns|Renaissance|Rennaissance|Columbus Parking|Gainsborough Parking|SquashBusters|Ryder|Willis|Kariotis|Meserve|Holmes|Lake Hall|Nightingale|Hurtig|Robinson|Cullinane|Blackman|Raytheon|Speare|Stetson|Smith Hall|Kennedy|Melvin|Light Hall|Kerr|Cahners|Loftman|Jefferson|Burton|Reynolds|Chandler|Levine|337 Huntington|319 Huntington|Fenway Center|Latinx|Asian-American|Hillel|Catholic Center|Davenport|Burstein|Rubenstein|Hastings|YMCA|140 The Fenway|Lightview|Richards|Hayden|Churchill|Dodge|Dockser/;
