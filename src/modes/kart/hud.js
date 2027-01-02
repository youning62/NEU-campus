// Campus Kart HUD (DOM overlay, removed by exit()): position, lap, race timer, item slot with roulette (golden_turbo
// timer ring), coin counter, speedometer, AUTO badge, track map, countdown, banners, ink blots (human player only),
// lightning flash, pause / settings menu, results screen and the F9 debug panel. Item and coin icons are the ones
// rendered from the owner's item models (handlers.itemIcon, itemModels.js) where those loaded, else drawn here.
import { ITEMS, ITEM_IDS } from './items.js';
import { RACE } from './raceConfig.ts';
import { LEAKFIX } from '../../core/util.js';

const CSS = `
#kart-hud{position:fixed;inset:0;pointer-events:none;color:#fff;z-index:11;font-family:Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;text-shadow:0 2px 6px rgba(0,0,0,.6)}
#kart-hud .k-ink{position:absolute;inset:0;width:100%;height:100%;opacity:0}
#kart-hud .k-flash{position:absolute;inset:0;background:#fff;opacity:0}
#kart-hud .k-tl{position:absolute;left:22px;top:16px}
#kart-hud .k-pos{font-size:64px;font-weight:900;line-height:1;font-style:italic}
#kart-hud .k-pos small{font-size:26px;opacity:.85;margin-left:4px}
#kart-hud .k-lap{font-size:22px;font-weight:700;margin-top:6px}
#kart-hud .k-time{font-size:20px;font-variant-numeric:tabular-nums;opacity:.95;margin-top:2px}
#kart-hud .k-best{font-size:14px;opacity:.75}
#kart-hud .k-item{position:absolute;right:22px;top:62px;width:116px;text-align:center}
#kart-hud .k-item canvas{width:116px;height:116px;background:rgba(10,10,14,.55);border:3px solid rgba(255,255,255,.85);border-radius:18px;box-sizing:border-box}
#kart-hud .k-item div{font-size:15px;font-weight:700;margin-top:4px;min-height:18px}
#kart-hud .k-coin{position:absolute;right:150px;top:98px;display:flex;align-items:center;gap:2px;padding:2px 12px 2px 3px;background:rgba(10,10,14,.55);border:2px solid rgba(255,255,255,.7);border-radius:22px;font-size:24px;font-weight:900;font-variant-numeric:tabular-nums;transition:transform .15s}
#kart-hud .k-coin canvas{width:36px;height:36px}
#kart-hud .k-coin.max span{color:#ffd23f}
#kart-hud .k-coin.lost span{color:#ff7070}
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
#kart-hud .k-debug{position:absolute;left:18px;top:146px;width:410px;max-height:calc(100% - 362px);overflow:auto;background:rgba(16,16,20,.9);border:1px solid rgba(255,255,255,.25);border-radius:10px;pointer-events:auto;text-shadow:none;font-size:12px}
#kart-hud .k-debug .k-dh{padding:7px 10px;font-weight:800;font-size:13px;cursor:pointer;background:#c8102e;border-radius:9px 9px 0 0;user-select:none}
#kart-hud .k-debug.collapsed .k-db{display:none}
#kart-hud .k-debug.collapsed .k-dh{border-radius:9px}
#kart-hud .k-debug .k-db{padding:8px 10px}
#kart-hud .k-debug .k-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3px;margin-top:6px}
#kart-hud .k-debug button{font-size:11px;line-height:1.15;padding:3px 5px;border-radius:6px;border:none;cursor:pointer;color:#fff;background:#33343a;text-align:left;display:flex;align-items:center;gap:5px}
#kart-hud .k-debug button:hover{background:#c8102e}
#kart-hud .k-debug button canvas{width:17px;height:17px;flex:none}
#kart-hud .k-debug .k-wide{grid-column:span 2;justify-content:center;background:#1d5f8f}#kart-hud .k-debug .k-wide1{grid-column:span 1;justify-content:center;background:#3a4a5a}
#kart-hud .k-debug pre{margin:0;font:10.5px/1.4 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;color:#e8e8e8}
`;

const ord = (n) => (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
const fmt = (t) => { if (!isFinite(t)) return '--:--.--'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`; };
const TIER_COL = ['#ffffff', ...RACE.drift.tiers.map((t) => t.color)];

/** original placeholder icons for the 12 items (canvas, no characters / mascots) */
export function drawItemIcon(g, type, S = 100) {
  g.save(); g.clearRect(0, 0, S, S); g.translate(S / 2, S / 2); g.scale(S / 100, S / 100); g.lineJoin = 'round'; g.lineCap = 'round';
  const c = (ITEMS[type] || {}).color || '#fff';
  const canister = (x, y, s, col = c) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.roundRect(-12, -26, 24, 50, 10); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(-6, -33, 12, 7);
    g.strokeStyle = '#fff3a0'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 6); g.lineTo(0, -2); g.lineTo(6, 6); g.moveTo(-6, 16); g.lineTo(0, 8); g.lineTo(6, 16); g.stroke();
    g.restore();
  };
  const blob = (x, y, r, seed) => { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2, rr = r * (0.75 + 0.35 * Math.abs(Math.sin(seed + i * 2.3))); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill(); };
  switch (type) {
    case 'single_boost': canister(0, 2, 1.1); break;
    case 'triple_boost': canister(-22, 6, 0.75); canister(0, -4, 0.75); canister(22, 6, 0.75); break;
    case 'slip_trap': {
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 10, 36, 18, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-10, 4, 12, 4, -0.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(0, -30); g.lineTo(-10, 2); g.lineTo(10, 2); g.closePath(); g.fill();
      break;
    }
    case 'straight_proj': {
      g.strokeStyle = 'rgba(127,233,255,.5)'; g.lineWidth = 4; for (const y of [-14, 0, 14]) { g.beginPath(); g.moveTo(-40, y); g.lineTo(-22, y); g.stroke(); }
      g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(-18, -12, 54, 24, 12); g.fill(); g.stroke();
      break;
    }
    case 'homing_proj': {
      g.strokeStyle = '#ffe0e6'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(-42, 0); g.lineTo(-30, 0); g.moveTo(42, 0); g.lineTo(30, 0); g.moveTo(0, -42); g.lineTo(0, -30); g.moveTo(0, 42); g.lineTo(0, 30); g.stroke();
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -24); g.lineTo(14, 18); g.lineTo(0, 10); g.lineTo(-14, 18); g.closePath(); g.fill();
      break;
    }
    case 'shield': {
      const gr = g.createRadialGradient(-10, -12, 4, 0, 0, 38); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.4, 'rgba(87,240,192,.35)'); gr.addColorStop(1, 'rgba(87,240,192,.85)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      break;
    }
    case 'ink_splat': { // abstract ink blots and drops
      g.fillStyle = '#111118'; blob(-4, 2, 26, 1.3); blob(22, -18, 9, 4.1); blob(-26, -20, 7, 2.2); blob(18, 24, 6, 5.5);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-12, -6, 7, 3, -0.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8a8aa0'; g.lineWidth = 2; g.beginPath(); g.arc(-4, 2, 31, 0.3, 1.4); g.stroke();
      break;
    }
    case 'global_lightning': { // cloud + zig-zag bolt
      g.fillStyle = '#8d96a8'; g.beginPath(); g.arc(-16, -18, 14, 0, Math.PI * 2); g.arc(2, -24, 17, 0, Math.PI * 2); g.arc(20, -16, 13, 0, Math.PI * 2); g.rect(-28, -18, 48, 14); g.fill();
      g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(4, -6); g.lineTo(-12, 16); g.lineTo(0, 16); g.lineTo(-8, 40); g.lineTo(16, 8); g.lineTo(4, 8); g.lineTo(12, -6); g.closePath(); g.fill(); g.stroke();
      break;
    }
    case 'golden_turbo': { // a golden turbine disc
      const gr = g.createRadialGradient(-8, -8, 2, 0, 0, 34); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(1, '#d89a00');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#a86f00'; for (let i = 0; i < 7; i++) { g.save(); g.rotate((i / 7) * Math.PI * 2); g.beginPath(); g.moveTo(4, -3); g.quadraticCurveTo(20, -14, 28, -4); g.lineTo(26, 2); g.quadraticCurveTo(16, -4, 4, 4); g.closePath(); g.fill(); g.restore(); }
      g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'invincible_star': { // a halo: glowing ring with short rays (no star shape)
      const cols = ['#ff5a5a', '#ffb43a', '#ffe14a', '#5ce07a', '#46b4ff', '#b06bff'];
      for (let i = 0; i < 18; i++) { g.save(); g.rotate((i / 18) * Math.PI * 2); g.strokeStyle = cols[i % 6]; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -42); g.stroke(); g.restore(); }
      g.lineWidth = 9; const gr = g.createLinearGradient(-26, -26, 26, 26); cols.forEach((cc, i) => gr.addColorStop(i / 5, cc)); g.strokeStyle = gr; g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.stroke();
      break;
    }
    case 'autopilot_missile': { // rocket shell, side view, no face
      g.save(); g.rotate(-0.5);
      g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(-22, -10); g.lineTo(-38, -22); g.lineTo(-30, -10); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-22, 10); g.lineTo(-38, 22); g.lineTo(-30, 10); g.closePath(); g.fill();
      g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-30, -12); g.lineTo(18, -12); g.quadraticCurveTo(40, -8, 44, 0); g.quadraticCurveTo(40, 8, 18, 12); g.lineTo(-30, 12); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#c8102e'; g.fillRect(8, -12, 6, 24);
      g.fillStyle = '#7fd0ff'; for (const x of [-16, -6]) { g.beginPath(); g.arc(x, -2, 3.5, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#ffb43a'; g.beginPath(); g.moveTo(-30, -7); g.lineTo(-46, 0); g.lineTo(-30, 7); g.closePath(); g.fill();
      g.restore();
      break;
    }
    case 'leader_bomb': { // quad-rotor drone orb with a "1" target tag
      g.strokeStyle = '#9aa0a6'; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, -24); g.lineTo(30, 24); g.moveTo(30, -24); g.lineTo(-30, 24); g.stroke();
      g.fillStyle = '#d9dde2'; for (const [x, y] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) { g.beginPath(); g.ellipse(x, y, 13, 4, 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#2b2e36'; g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 20, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = c; g.beginPath(); g.arc(0, -8, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 20px Helvetica,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, 6);
      break;
    }
  }
  g.restore();
}

/** irregular ink blots (seeded) on a full-screen canvas */
function drawInk(cv, seed) {
  const W = (cv.width = Math.max(320, Math.round(window.innerWidth / 2))), H = (cv.height = Math.max(180, Math.round(window.innerHeight / 2)));
  const g = cv.getContext('2d');
  let s = seed >>> 0 || 7; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  g.clearRect(0, 0, W, H);
  const shape = (x, y, R, n) => { g.beginPath(); const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const rr = R * (0.55 + r() * 0.75); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.closePath(); g.fill(); };
  const nb = 6 + ((r() * 3) | 0);
  for (let b = 0; b < nb; b++) {
    const x = W * (0.12 + r() * 0.76), y = H * (0.1 + r() * 0.7), R = Math.min(W, H) * (0.1 + r() * 0.13);
    g.fillStyle = 'rgba(12,12,18,0.38)'; shape(x, y, R * 1.25, 14);           // translucent rim
    g.fillStyle = 'rgba(8,8,12,0.9)'; shape(x, y, R, 16);                       // core
    for (let d = 0; d < 6; d++) { const a = r() * Math.PI * 2, dd = R * (1.2 + r() * 0.9); g.fillStyle = 'rgba(8,8,12,0.85)'; shape(x + Math.cos(a) * dd, y + Math.sin(a) * dd, R * (0.06 + r() * 0.12), 8); }
    for (let d = 0; d < 2; d++) { const xx = x + (r() - 0.5) * R, len = R * (0.6 + r() * 1.4); g.fillStyle = 'rgba(8,8,12,0.8)'; g.beginPath(); g.roundRect(xx - R * 0.06, y, R * 0.12, len, R * 0.06); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.ellipse(x - R * 0.3, y - R * 0.35, R * 0.28, R * 0.1, -0.5, 0, Math.PI * 2); g.fill(); // wet sheen
  }
}

export function createKartHUD(sim, handlers) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'kart-hud';
  root.innerHTML = `
    <canvas class="k-ink"></canvas>
    <div class="k-flash"></div>
    <div class="k-tl"><div class="k-pos">1<small>st</small></div><div class="k-lap"></div><div class="k-time"></div><div class="k-best"></div></div>
    <div class="k-item"><canvas width="128" height="128"></canvas><div></div></div>
    <div class="k-coin"><canvas width="48" height="48"></canvas><span>×0</span></div>
    <div class="k-speed"><canvas width="200" height="120"></canvas><div class="k-kmh">0<small>km/h</small></div></div>
    <div class="k-auto hidden">AUTO</div>
    <canvas class="k-map" width="190" height="190"></canvas>
    <div class="k-center"></div>
    <div class="k-banner"></div>
    <div class="k-help"><b>校园卡丁车 Campus Kart</b><br><kbd>W</kbd>/<kbd>↑</kbd> 油门 · <kbd>S</kbd>/<kbd>↓</kbd> 刹车/倒车 · <kbd>A</kbd><kbd>D</kbd> 转向 · <kbd>Space</kbd>/<kbd>Shift</kbd> 跳跃+漂移 Hop+drift · <kbd>E</kbd> 道具 Item · <kbd>R</kbd> 复位 · <kbd>Esc</kbd>/<kbd>P</kbd> 暂停 · <kbd>F9</kbd> 调试</div>
    <div class="k-debug collapsed hidden"><div class="k-dh">▸ 调试 Debug (F9)</div><div class="k-db"><pre></pre><div class="k-grid"></div></div></div>
    <div class="k-panel k-pause hidden"></div>
    <div class="k-panel k-results hidden"></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const el = { ink: $('.k-ink'), flash: $('.k-flash'), pos: $('.k-pos'), lap: $('.k-lap'), time: $('.k-time'), best: $('.k-best'), itemC: $('.k-item canvas'), itemN: $('.k-item div'), coin: $('.k-coin'), coinC: $('.k-coin canvas'), coinN: $('.k-coin span'), speedC: $('.k-speed canvas'), kmh: $('.k-kmh'), auto: $('.k-auto'), map: $('.k-map'), center: $('.k-center'), banner: $('.k-banner'), help: $('.k-help'), pause: $('.k-pause'), results: $('.k-results'), debug: $('.k-debug'), dgrid: $('.k-debug .k-grid'), dpre: $('.k-debug pre'), dh: $('.k-debug .k-dh') };
  const ig = el.itemC.getContext('2d'), sg = el.speedC.getContext('2d'), mg = el.map.getContext('2d');
  const IS = el.itemC.width; // item slot canvas (px; shown at 116 css px)
  /** an item icon: the one rendered from the item model if there is one, else the drawn placeholder */
  const icon = (g, type, S = 100) => {
    const im = handlers.itemIcon ? handlers.itemIcon(type) : null;
    if (!im) { drawItemIcon(g, type, S); return; }
    g.save(); g.clearRect(0, 0, S, S); g.imageSmoothingQuality = 'high'; g.drawImage(im, S * 0.03, S * 0.03, S * 0.94, S * 0.94); g.restore();
  };
  const drawCoinIcon = () => { // coin counter icon: the HuskyCoin render, else a drawn gold disc
    const g = el.coinC.getContext('2d'), im = handlers.itemIcon ? handlers.itemIcon('coin') : null, W = el.coinC.width;
    g.clearRect(0, 0, W, W);
    if (im) { g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, W); return; }
    const gr = g.createRadialGradient(W * 0.4, W * 0.36, 2, W / 2, W / 2, W * 0.42); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.55, '#ffc531'); gr.addColorStop(1, '#c98a00');
    g.fillStyle = gr; g.beginPath(); g.arc(W / 2, W / 2, W * 0.4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(150,95,0,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, W / 2, W * 0.27, 0, Math.PI * 2); g.stroke();
  };
  drawCoinIcon();

  // track map: the centreline fitted into the canvas (drawn once)
  const T = sim.T, B = T.bbox, pad = 14, scale = (190 - pad * 2) / Math.max(B.maxX - B.minX, B.maxZ - B.minZ);
  const mx = (x) => pad + (x - B.minX) * scale + (190 - pad * 2 - (B.maxX - B.minX) * scale) / 2, mz = (z) => pad + (z - B.minZ) * scale + (190 - pad * 2 - (B.maxZ - B.minZ) * scale) / 2;
  const mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = 190;
  { const g = mapBase.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(3, T.width * scale);
    g.beginPath(); for (let i = 0; i <= T.N; i++) { const j = i % T.N; i ? g.lineTo(mx(T.px[j]), mz(T.pz[j])) : g.moveTo(mx(T.px[j]), mz(T.pz[j])); } g.stroke();
    g.strokeStyle = '#c8102e'; g.lineWidth = 3; const a = T.at(0, -T.half), b = T.at(0, T.half); g.beginPath(); g.moveTo(mx(a.x), mz(a.z)); g.lineTo(mx(b.x), mz(b.z)); g.stroke(); }

  // debug panel: one button per item (icon + name), spawn test AI, collision mode
  el.dgrid.innerHTML = ITEM_IDS.map((id) => `<button data-give="${id}"><canvas width="40" height="40"></canvas>${ITEMS[id].zh} ${ITEMS[id].en}</button>`).join('') +
    '<button class="k-wide" data-act="spawn">生成测试对手 Spawn test AI around me</button><button class="k-wide1" data-act="collision">碰撞 Collision</button>';
  const drawDebugIcons = () => el.dgrid.querySelectorAll('button[data-give]').forEach((b) => icon(b.querySelector('canvas').getContext('2d'), b.dataset.give, 40));
  drawDebugIcons();
  el.dgrid.querySelectorAll('button').forEach((b) => (b.onclick = () => { b.blur(); handlers.debug && handlers.debug(b.dataset.give ? 'give' : b.dataset.act, b.dataset.give); }));
  el.dh.onclick = () => { el.debug.classList.toggle('collapsed'); el.dh.textContent = (el.debug.classList.contains('collapsed') ? '▸' : '▾') + ' 调试 Debug (F9)'; };

  let inkShown = '', lastItemKey = '', bannerT = 0, helpT = 9, rollTick = 0, flashT = 0, inkSeedShown = -1, debugT = 0, coinShown = 0, coinT = 0;
  let rankShown = -1, nShown = -1, kmhShown = -1; // perf pass: the place and speed readouts are re-parsed only when they change (?leakfix=0 / ?perfpass=0: every frame)
  const ui = {
    root,
    banner(text, t = 1.6) { el.banner.textContent = text; el.banner.style.opacity = 1; bannerT = t; },
    countdown(text) { el.center.textContent = text; el.center.style.transform = text ? 'scale(1.15)' : ''; setTimeout(() => (el.center.style.transform = ''), 120); },
    flash() { flashT = RACE.items.global_lightning.flash; el.flash.style.opacity = 0.92; },
    debugOpen(on) {
      const open = on ?? el.debug.classList.contains('hidden');
      el.debug.classList.toggle('hidden', !open);
      if (open) { el.debug.classList.remove('collapsed'); el.dh.textContent = '▾ 调试 Debug (F9)'; }
      return open;
    },
    get debugVisible() { return !el.debug.classList.contains('hidden'); },
    /** the model icons are ready (index.js): redraw the icons drawn once (debug buttons, coin) and the item slot */
    refreshIcons() { drawDebugIcons(); drawCoinIcon(); lastItemKey = ''; },
    update(dt) {
      const k = sim.player;
      const n = sim.karts.length;
      if (!LEAKFIX || k.rank !== rankShown || n !== nShown) { rankShown = k.rank; nShown = n; el.pos.innerHTML = `${k.rank}<small>${ord(k.rank)} / ${n}</small>`; }
      el.lap.textContent = `圈 Lap ${Math.min(T.laps, k.lap + 1)} / ${T.laps}`;
      const t = sim.raceTime();
      el.time.textContent = fmt(k.finished ? k.finishTime - sim.startTime : t);
      const best = k.lapTimes.length ? Math.min(...k.lapTimes) : Infinity;
      el.best.textContent = k.lapTimes.length ? `最快 Best ${fmt(best)}` : '';
      // item slot (+ the golden_turbo ring)
      // (with RACE.items.slots = 2 the second slot shows as a suffix: '+ name', '+ …' while it rolls)
      const key = k.rolling > 0 && !k.item ? 'roll' : k.item ? `${k.item.type}:${k.item.count}:${k.trailing}:${k.golden > 0 ? Math.ceil(k.golden * 10) : 0}:${k.item2 ? k.item2.type : k.rolling > 0 ? 'r' : ''}` : 'none';
      if (k.rolling > 0 && !k.item) {
        rollTick += dt;
        if (rollTick > 0.07) { rollTick = 0; const ty = ITEM_IDS[(Math.random() * ITEM_IDS.length) | 0]; icon(ig, ty, IS); el.itemN.textContent = '…'; sim.audio.tick(); }
      } else if (key !== lastItemKey) {
        if (k.item) {
          icon(ig, k.item.type, IS); const m = ITEMS[k.item.type];
          if (k.golden > 0) { const f = k.golden / RACE.items.golden_turbo.time, c = IS / 2, r = IS * 0.45; ig.lineWidth = IS * 0.07; ig.lineCap = 'round'; ig.strokeStyle = 'rgba(0,0,0,.45)'; ig.beginPath(); ig.arc(c, c, r, 0, Math.PI * 2); ig.stroke(); ig.strokeStyle = '#ffd23f'; ig.beginPath(); ig.arc(c, c, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ig.stroke(); }
          el.itemN.textContent = `${m.zh} ${m.en}${k.item.type === 'triple_boost' ? ` (${k.item.count})` : ''}${k.golden > 0 ? ` ${k.golden.toFixed(1)}s` : ''}${k.trailing ? ' ⟲' : ''}${k.item2 ? ` + ${ITEMS[k.item2.type].zh}` : k.rolling > 0 ? ' + …' : ''}`;
        } else { ig.clearRect(0, 0, IS, IS); el.itemN.textContent = ''; }
      }
      lastItemKey = key;
      // coins (gold at the maximum; a short pop when one is picked up, red for a moment when some are lost)
      const coins = k.coins || 0;
      if (coins !== coinShown) {
        el.coinN.textContent = '×' + coins;
        el.coin.classList.toggle('max', coins >= RACE.coins.max);
        el.coin.classList.toggle('lost', coins < coinShown);
        el.coin.style.transform = coins > coinShown ? 'scale(1.18)' : '';
        coinT = coins > coinShown ? 0.15 : 0.6; coinShown = coins;
      } else if (coinT > 0) { coinT -= dt; if (coinT <= 0) { el.coin.style.transform = ''; el.coin.classList.remove('lost'); } }
      // speedometer
      const kmh = Math.abs(k.speed) * 3.6, f = Math.min(1, kmh / 150);
      sg.clearRect(0, 0, 200, 120);
      sg.lineWidth = 12; sg.lineCap = 'round';
      sg.strokeStyle = 'rgba(0,0,0,.45)'; sg.beginPath(); sg.arc(100, 100, 80, Math.PI, 2 * Math.PI); sg.stroke();
      sg.strokeStyle = k.star > 0 ? `hsl(${(performance.now() / 4) % 360},90%,60%)` : k.boost > 0 ? '#ff8a1e' : k.drifting && k.driftTier ? TIER_COL[k.driftTier] : '#ffffff';
      sg.beginPath(); sg.arc(100, 100, 80, Math.PI, Math.PI + Math.PI * Math.max(0.001, f)); sg.stroke();
      const kmhR = Math.round(kmh); if (!LEAKFIX || kmhR !== kmhShown) { kmhShown = kmhR; el.kmh.innerHTML = `${kmhR}<small>km/h</small>`; }
      el.auto.classList.toggle('hidden', !sim.settings.autoAccel);
      // ink (human player only): solid while inked, then fades; a boost clears it at once
      const inkA = k.ink > 0 ? 1 : k.inkFade > 0 ? k.inkFade / RACE.items.ink_splat.fade : 0;
      if (inkA > 0 && inkSeedShown !== k.inkSeed) { drawInk(el.ink, k.inkSeed); inkSeedShown = k.inkSeed; }
      if (inkA <= 0) inkSeedShown = -1;
      const inkS = inkA.toFixed(3); if (inkS !== inkShown) { el.ink.style.opacity = inkS; inkShown = inkS; }
      if (flashT > 0) { flashT -= dt; el.flash.style.opacity = Math.max(0, (flashT / RACE.items.global_lightning.flash) * 0.92).toFixed(3); }
      // map
      mg.clearRect(0, 0, 190, 190); mg.drawImage(mapBase, 0, 0);
      for (const q of sim.karts) { if (q === k) continue; mg.fillStyle = q.color; mg.beginPath(); mg.arc(mx(q.x), mz(q.z), q.shrink > 0 ? 3 : 4.5, 0, Math.PI * 2); mg.fill(); }
      for (const p of sim.items.projectiles) if (p.type === 'leader_bomb') { mg.fillStyle = '#ff2a2a'; mg.fillRect(mx(p.x) - 3, mz(p.z) - 3, 6, 6); }
      mg.fillStyle = '#fff'; mg.strokeStyle = k.color; mg.lineWidth = 3; mg.beginPath(); mg.arc(mx(k.x), mz(k.z), 6, 0, Math.PI * 2); mg.fill(); mg.stroke();
      if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) el.banner.style.opacity = 0; }
      if (helpT > 0) { helpT -= dt; if (helpT <= 0) el.help.style.opacity = 0; }
      if (ui.debugVisible && !el.debug.classList.contains('collapsed')) { debugT -= dt; if (debugT <= 0) { debugT = 0.1; el.dpre.textContent = handlers.debugText ? handlers.debugText() : ''; } }
    },
    showPause(on) {
      el.pause.classList.toggle('hidden', !on);
      if (!on) return;
      const auto = sim.settings.autoAccel;
      el.pause.innerHTML = `<h2>暂停 Paused · 设置 Settings</h2>
        <button data-a="resume">▶ 继续 Resume</button>
        <button data-a="auto" class="${auto ? 'on' : ''}">自动加速 Auto-accelerate: ${auto ? '开 ON' : '关 OFF'}</button>
        <button data-a="restart">↻ 重新开始 Restart race</button>
        ${handlers.canChangeVehicle ? '<button data-a="vehicle">🚗 换车 Change vehicle</button>' : ''}
        <button data-a="exit">⌂ 返回校园 Back to campus</button>
        <div style="font-size:12px;opacity:.7;margin-top:8px">自动加速：无需按住 W，按 S 仍可刹车/倒车。Auto-accelerate: full throttle without holding W; S still brakes.</div>`;
      el.pause.querySelectorAll('button').forEach((b) => (b.onclick = () => handlers.pause(b.dataset.a)));
    },
    showResults(rows) {
      el.results.classList.remove('hidden');
      el.results.innerHTML = `<h2>比赛结果 Results · ${T.data.name}</h2>
        <table>${rows.map((r) => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${r.rank}</td><td><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${r.color};margin-right:6px"></span>${r.name}</td><td style="text-align:right">${r.time}</td><td style="text-align:right;opacity:.7">${r.best}</td></tr>`).join('')}</table>
        <div class="k-row"><button data-a="again">↻ 再来一局 Race again</button>${handlers.canChangeVehicle ? '<button data-a="vehicle">🚗 换车 Change vehicle</button>' : ''}<button data-a="exit">⌂ 返回校园 Back to campus</button></div>`;
      el.results.querySelectorAll('button').forEach((b) => (b.onclick = () => handlers.results(b.dataset.a)));
    },
    hideResults() { el.results.classList.add('hidden'); },
    /** the whole race HUD on / off (hidden behind the 选车 select screen) */
    show(on) { root.style.display = on ? '' : 'none'; },
    dispose() { root.remove(); style.remove(); },
  };
  return ui;
}
export { fmt };
