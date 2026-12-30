// Campus Kart HUD (DOM overlay, removed by exit()): position, lap, race timer, item slot with roulette, speedometer,
// AUTO badge, track map, countdown, banners, pause/settings menu and the results screen.
import { ITEMS, ITEM_TYPES } from './items.js';

const CSS = `
#kart-hud{position:fixed;inset:0;pointer-events:none;color:#fff;z-index:11;font-family:Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;text-shadow:0 2px 6px rgba(0,0,0,.6)}
#kart-hud .k-tl{position:absolute;left:22px;top:16px}
#kart-hud .k-pos{font-size:64px;font-weight:900;line-height:1;font-style:italic}
#kart-hud .k-pos small{font-size:26px;opacity:.85;margin-left:4px}
#kart-hud .k-lap{font-size:22px;font-weight:700;margin-top:6px}
#kart-hud .k-time{font-size:20px;font-variant-numeric:tabular-nums;opacity:.95;margin-top:2px}
#kart-hud .k-best{font-size:14px;opacity:.75}
#kart-hud .k-item{position:absolute;right:22px;top:62px;width:116px;text-align:center}
#kart-hud .k-item canvas{width:116px;height:116px;background:rgba(10,10,14,.55);border:3px solid rgba(255,255,255,.85);border-radius:18px;box-sizing:border-box}
#kart-hud .k-item div{font-size:15px;font-weight:700;margin-top:4px;min-height:18px}
#kart-hud .k-speed{position:absolute;right:20px;bottom:18px;width:200px;text-align:center}
#kart-hud .k-speed canvas{width:200px;height:120px}
#kart-hud .k-kmh{position:absolute;left:0;right:0;bottom:10px;font-size:34px;font-weight:900;font-variant-numeric:tabular-nums}
#kart-hud .k-kmh small{font-size:13px;font-weight:600;opacity:.8;margin-left:3px}
#kart-hud .k-auto{position:absolute;right:226px;bottom:30px;padding:4px 10px;border-radius:8px;background:#1d7f5f;border:2px solid #9ff0d0;font-weight:900;font-size:15px;letter-spacing:2px}
#kart-hud .k-map{position:absolute;left:18px;bottom:18px;width:190px;height:190px;background:rgba(10,10,14,.45);border-radius:14px}
#kart-hud .k-center{position:absolute;left:0;right:0;top:28%;text-align:center;font-size:120px;font-weight:900;font-style:italic;transition:transform .15s}
#kart-hud .k-banner{position:absolute;left:0;right:0;top:18%;text-align:center;font-size:34px;font-weight:800;opacity:0;transition:opacity .3s}
#kart-hud .k-help{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(0,0,0,.5);padding:8px 14px;border-radius:8px;font-size:13px;line-height:1.6;text-align:center;transition:opacity 1s}
#kart-hud .k-panel{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(20,20,22,.95);border-radius:14px;padding:18px 26px;pointer-events:auto;min-width:360px;text-shadow:none}
#kart-hud .k-panel h2{margin:0 0 12px;font-size:22px;border-bottom:3px solid #c8102e;padding-bottom:8px}
#kart-hud .k-panel button{display:block;width:100%;font-size:16px;padding:10px 14px;margin:8px 0;border-radius:8px;border:none;cursor:pointer;color:#fff;background:#2c2c30;text-align:left}
#kart-hud .k-panel button:hover,#kart-hud .k-panel button.on{background:#c8102e}
#kart-hud .k-panel table{border-collapse:collapse;width:100%;font-size:15px;margin-bottom:8px}
#kart-hud .k-panel td{padding:5px 8px;border-bottom:1px solid rgba(255,255,255,.1)}
#kart-hud .k-panel tr.me td{color:#ffd23f;font-weight:700}
#kart-hud .k-panel .k-row{display:flex;gap:10px}
#kart-hud kbd{background:rgba(255,255,255,.18);border-radius:3px;padding:0 5px;font-family:inherit}
`;

const ord = (n) => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
const fmt = (t) => { if (!isFinite(t)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };

/** original placeholder icons for the item slot */
export function drawItemIcon(g, type, S = 100) {
  g.save(); g.clearRect(0, 0, S, S); g.translate(S / 2, S / 2); g.lineJoin = 'round'; g.lineCap = 'round';
  const c = (ITEMS[type] || {}).color || '#fff';
  const canister = (x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(-12, -26, 24, 50, 10); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(-6, -33, 12, 7);
    g.strokeStyle = '#fff3a0'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 6); g.lineTo(0, -2); g.lineTo(6, 6); g.moveTo(-6, 16); g.lineTo(0, 8); g.lineTo(6, 16); g.stroke();
    g.restore();
  };
  switch (type) {
    case 'nitro': canister(0, 2, 1.1); break;
    case 'nitro3': canister(-22, 6, 0.75); canister(0, -4, 0.75); canister(22, 6, 0.75); break;
    case 'slick': {
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 10, 36, 18, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-10, 4, 12, 4, -0.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -30); g.lineTo(-10, 2); g.lineTo(10, 2); g.closePath(); g.fill();
      break;
    }
    case 'bolt': {
      g.strokeStyle = 'rgba(127,233,255,.5)'; g.lineWidth = 4; for (const y of [-14, 0, 14]) { g.beginPath(); g.moveTo(-40, y); g.lineTo(-22, y); g.stroke(); }
      g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(-18, -12, 54, 24, 12); g.fill(); g.stroke();
      break;
    }
    case 'seeker': {
      g.strokeStyle = '#ffe0e6'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(-42, 0); g.lineTo(-30, 0); g.moveTo(42, 0); g.lineTo(30, 0); g.moveTo(0, -42); g.lineTo(0, -30); g.moveTo(0, 42); g.lineTo(0, 30); g.stroke();
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -24); g.lineTo(14, 18); g.lineTo(0, 10); g.lineTo(-14, 18); g.closePath(); g.fill();
      break;
    }
    case 'bubble': {
      const gr = g.createRadialGradient(-10, -12, 4, 0, 0, 38); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.4, 'rgba(87,240,192,.35)'); gr.addColorStop(1, 'rgba(87,240,192,.85)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      break;
    }
    case 'tether': {
      g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(-26, 18); for (let i = 1; i <= 6; i++) g.lineTo(-26 + i * 8.7, 18 - i * 6 + (i % 2 ? -6 : 6)); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-28, 20, 9, 0, Math.PI * 2); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(28, -20, 11, 0, Math.PI * 2); g.fill();
      break;
    }
  }
  g.restore();
}

export function createKartHUD(sim, handlers) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'kart-hud';
  root.innerHTML = `
    <div class="k-tl"><div class="k-pos">1<small>st</small></div><div class="k-lap"></div><div class="k-time"></div><div class="k-best"></div></div>
    <div class="k-item"><canvas width="100" height="100"></canvas><div></div></div>
    <div class="k-speed"><canvas width="200" height="120"></canvas><div class="k-kmh">0<small>km/h</small></div></div>
    <div class="k-auto hidden">AUTO</div>
    <canvas class="k-map" width="190" height="190"></canvas>
    <div class="k-center"></div>
    <div class="k-banner"></div>
    <div class="k-help"><b>校园卡丁车 Campus Kart</b><br><kbd>W</kbd>/<kbd>↑</kbd> 油门 · <kbd>S</kbd>/<kbd>↓</kbd> 刹车/倒车 · <kbd>A</kbd><kbd>D</kbd> 转向 · <kbd>Shift</kbd>/<kbd>Space</kbd> 漂移 Drift · <kbd>E</kbd>/<kbd>Ctrl</kbd> 道具 Item · <kbd>R</kbd> 复位 · <kbd>Esc</kbd>/<kbd>P</kbd> 暂停 Pause</div>
    <div class="k-panel k-pause hidden"></div>
    <div class="k-panel k-results hidden"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const el = { pos: $('.k-pos'), lap: $('.k-lap'), time: $('.k-time'), best: $('.k-best'), itemC: $('.k-item canvas'), itemN: $('.k-item div'), speedC: $('.k-speed canvas'), kmh: $('.k-kmh'), auto: $('.k-auto'), map: $('.k-map'), center: $('.k-center'), banner: $('.k-banner'), help: $('.k-help'), pause: $('.k-pause'), results: $('.k-results') };
  const ig = el.itemC.getContext('2d'), sg = el.speedC.getContext('2d'), mg = el.map.getContext('2d');

  // track map: the centreline fitted into the canvas (drawn once)
  const T = sim.T, B = T.bbox, pad = 14, scale = (190 - pad * 2) / Math.max(B.maxX - B.minX, B.maxZ - B.minZ);
  const mx = (x) => pad + (x - B.minX) * scale + (190 - pad * 2 - (B.maxX - B.minX) * scale) / 2, mz = (z) => pad + (z - B.minZ) * scale + (190 - pad * 2 - (B.maxZ - B.minZ) * scale) / 2;
  const mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = 190;
  { const g = mapBase.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(3, T.width * scale);
    g.beginPath(); for (let i = 0; i <= T.N; i++) { const j = i % T.N; i ? g.lineTo(mx(T.px[j]), mz(T.pz[j])) : g.moveTo(mx(T.px[j]), mz(T.pz[j])); } g.stroke();
    g.strokeStyle = '#c8102e'; g.lineWidth = 3; const a = T.at(0, -T.half), b = T.at(0, T.half); g.beginPath(); g.moveTo(mx(a.x), mz(a.z)); g.lineTo(mx(b.x), mz(b.z)); g.stroke(); }

  let lastItemKey = '', bannerT = 0, helpT = 9, rollTick = 0;
  const ui = {
    root,
    banner(text, t = 1.6) { el.banner.textContent = text; el.banner.style.opacity = 1; bannerT = t; },
    countdown(text) { el.center.textContent = text; el.center.style.transform = text ? 'scale(1.15)' : ''; setTimeout(() => (el.center.style.transform = ''), 120); },
    update(dt) {
      const k = sim.player;
      const n = sim.karts.length;
      el.pos.innerHTML = `${k.rank}<small>${ord(k.rank)} / ${n}</small>`;
      el.lap.textContent = `圈 Lap ${Math.min(T.laps, k.lap + 1)} / ${T.laps}`;
      const t = sim.raceTime();
      el.time.textContent = fmt(k.finished ? k.finishTime - sim.startTime : t);
      const best = k.lapTimes.length ? Math.min(...k.lapTimes) : Infinity;
      el.best.textContent = k.lapTimes.length ? `最快 Best ${fmt(best)}` : '';
      // item slot
      let key = k.rolling > 0 ? 'roll' : k.item ? `${k.item.type}:${k.item.count}:${k.trailing}` : 'none';
      if (k.rolling > 0) {
        rollTick += dt;
        if (rollTick > 0.07) { rollTick = 0; const ty = ITEM_TYPES[(Math.random() * ITEM_TYPES.length) | 0]; drawItemIcon(ig, ty); el.itemN.textContent = '…'; sim.audio.tick(); }
      } else if (key !== lastItemKey) {
        if (k.item) { drawItemIcon(ig, k.item.type); const m = ITEMS[k.item.type]; el.itemN.textContent = `${m.zh} ${m.en}${k.item.type === 'nitro3' ? ` (${k.item.count})` : ''}${k.trailing ? ' ⟲' : ''}`; }
        else { ig.clearRect(0, 0, 100, 100); el.itemN.textContent = ''; }
      }
      lastItemKey = key;
      // speedometer
      const kmh = Math.abs(k.speed) * 3.6, f = Math.min(1, kmh / 130);
      sg.clearRect(0, 0, 200, 120);
      sg.lineWidth = 12; sg.lineCap = 'round';
      sg.strokeStyle = 'rgba(0,0,0,.45)'; sg.beginPath(); sg.arc(100, 100, 80, Math.PI, 2 * Math.PI); sg.stroke();
      sg.strokeStyle = k.boost > 0 ? '#ff8a1e' : k.drifting && k.driftTier ? ['#fff', '#58c8ff', '#ffa630', '#e45bff'][k.driftTier] : '#ffffff';
      sg.beginPath(); sg.arc(100, 100, 80, Math.PI, Math.PI + Math.PI * Math.max(0.001, f)); sg.stroke();
      el.kmh.innerHTML = `${Math.round(kmh)}<small>km/h</small>`;
      el.auto.classList.toggle('hidden', !sim.settings.autoAccel);
      // map
      mg.clearRect(0, 0, 190, 190); mg.drawImage(mapBase, 0, 0);
      for (const q of sim.karts) { if (q === k) continue; mg.fillStyle = q.color; mg.beginPath(); mg.arc(mx(q.x), mz(q.z), 4.5, 0, Math.PI * 2); mg.fill(); }
      mg.fillStyle = '#fff'; mg.strokeStyle = k.color; mg.lineWidth = 3; mg.beginPath(); mg.arc(mx(k.x), mz(k.z), 6, 0, Math.PI * 2); mg.fill(); mg.stroke();
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) el.banner.style.opacity = 0; }
      if (helpT > 0) { helpT -= dt; if (helpT <= 0) el.help.style.opacity = 0; }
    },
    showPause(on) {
      el.pause.classList.toggle('hidden', !on);
      if (!on) return;
      const auto = sim.settings.autoAccel;
      el.pause.innerHTML = `<h2>暂停 Paused · 设置 Settings</h2>
        <button data-a="resume">▶ 继续 Resume</button>
        <button data-a="auto" class="${auto ? 'on' : ''}">自动加速 Auto-accelerate: ${auto ? '开 ON' : '关 OFF'}</button>
        <button data-a="restart">↻ 重新开始 Restart race</button>
        <button data-a="exit">⌂ 返回校园 Back to campus</button>
        <div style="font-size:12px;opacity:.7;margin-top:8px">自动加速：无需按住 W，按 S 仍可刹车/倒车。Auto-accelerate: full throttle without holding W; S still brakes.</div>`;
      el.pause.querySelectorAll('button').forEach((b) => (b.onclick = () => handlers.pause(b.dataset.a)));
    },
    showResults(rows) {
      el.results.classList.remove('hidden');
      el.results.innerHTML = `<h2>比赛结果 Results · ${T.data.name}</h2>
        <table>${rows.map((r) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${r.rank}</td><td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${r.color};margin-right:6px"></span>${r.name}</td><td style="text-align:right">${r.time}</td><td style="text-align:right;opacity:.7">${r.best}</td></tr>`).join('')}</table>
        <div class="k-row"><button data-a="again">↻ 再来一局 Race again</button><button data-a="exit">⌂ 返回校园 Back to campus</button></div>`;
      el.results.querySelectorAll('button').forEach((b) => (b.onclick = () => handlers.results(b.dataset.a)));
    },
    hideResults() { el.results.classList.add('hidden'); },
    dispose() { root.remove(); style.remove(); },
  };
  return ui;
}
export { fmt };
