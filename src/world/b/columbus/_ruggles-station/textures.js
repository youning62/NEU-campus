// Ruggles Station — procedural textures (no image files): mural + sign atlas, glass-block clerestory,
// storefront/curtain glazing, glass vault grid, roof membrane.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

export const ATLAS = 1024;
// atlas rects [x, y, w, h] in px (canvas coords, y down)
export const R = {
  muralA: [0, 0, 1024, 160], muralB: [0, 160, 1024, 160], muralC: [0, 320, 1024, 160], // 32 m x 4.4 m strips
  panel: [0, 480, 384, 320],          // headhouse panel art (12.3 m x 10.1 m)
  rosette: [0, 800, 224, 224],        // SE end wall rose window
  ruggles: [384, 480, 320, 48],       // "RUGGLES" cast letters on grey
  troundel: [704, 480, 96, 96],
  station: [384, 528, 320, 64],       // MBTA black station sign
  orange: [800, 480, 224, 48],
  cr: [800, 528, 224, 48],
  dunkin: [384, 592, 256, 64],
  pizza: [640, 592, 384, 64],
  boa: [384, 656, 256, 64],
  platA: [640, 656, 192, 64],
  platB: [832, 656, 192, 64],
  strive: [384, 720, 128, 48],
  busway: [512, 720, 512, 48],
  dark: [240, 820, 16, 16],
  rings: [256, 864, 128, 128],         // green concentric-ring logo           // plain dark glass swatch
};
export const MURAL_PX_PER_M = 32;

const WALL = '#d0d1cd';
const COLS = ['#f08a3c', '#e8534a', '#2a9fc0', '#3b67b0', '#f2c230', '#ef7aa0'];

function tLogo(g, cx, cy, r) {
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = '#111'; g.beginPath(); g.arc(cx, cy, r * 0.88, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r * 0.76, 0, 7); g.fill();
  g.fillStyle = '#111';
  g.fillRect(cx - r * 0.5, cy - r * 0.5, r, r * 0.26);
  g.fillRect(cx - r * 0.14, cy - r * 0.5, r * 0.28, r * 1.05);
}

function panelJoints(g, x0, y0, w, h, step) {
  g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 1;
  for (let x = x0; x <= x0 + w; x += step) { g.beginPath(); g.moveTo(x + 0.5, y0); g.lineTo(x + 0.5, y0 + h); g.stroke(); }
  for (let y = y0; y <= y0 + h; y += step * 1.2) { g.beginPath(); g.moveTo(x0, y + 0.5); g.lineTo(x0 + w, y + 0.5); g.stroke(); }
}

function waveBand(g, x0, y0, w, h, base, amp, lambda, phase, cols, sw) {
  for (let k = 0; k < cols.length; k++) {
    g.strokeStyle = cols[k]; g.lineWidth = sw;
    g.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const y = base + amp * Math.sin((x / lambda) * Math.PI * 2 + phase) + k * (sw + 2);
      if (x === 0) g.moveTo(x0 + x, y0 + y); else g.lineTo(x0 + x, y0 + y);
    }
    g.stroke();
  }
}
function target(g, x, y, r, c) { g.lineWidth = r * 0.22; g.strokeStyle = c; for (const k of [1, 0.6]) { g.beginPath(); g.arc(x, y, r * k, 0, 7); g.stroke(); } g.fillStyle = c; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill(); }
function cloud(g, x, y, s, c) { g.fillStyle = c; for (const [dx, dy, r] of [[0, 0, 1], [0.9, -0.3, 0.8], [1.7, 0.1, 0.7], [-0.8, 0.2, 0.6]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); } g.fillRect(x - 0.8 * s, y, 2.5 * s, 0.8 * s); }
function plane(g, x, y, s, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * 0.35); g.lineTo(x + s * 0.2, y + s * 0.6); g.closePath(); g.fill(); }
function portrait(g, x, y, s) {
  // flat-colour silhouette after the station's 2020s mural: face in profile looking left, large dark curly hair
  g.fillStyle = '#26190f';
  const R0 = rng(31);
  g.beginPath(); g.ellipse(x + s * 0.42, y + s * 0.32, s * 0.42, s * 0.38, 0, 0, 7); g.fill();
  for (let i = 0; i < 70; i++) { const a = R0() * Math.PI * 2, rr = s * (0.36 + R0() * 0.08); g.beginPath(); g.arc(x + s * 0.42 + Math.cos(a) * rr, y + s * 0.32 + Math.sin(a) * rr * 0.92, s * (0.05 + R0() * 0.04), 0, 7); g.fill(); }
  g.fillStyle = '#a06a4a';
  g.beginPath(); g.moveTo(x + s * 0.12, y + s * 0.12); g.lineTo(x - s * 0.02, y + s * 0.3); g.lineTo(x + s * 0.04, y + s * 0.34);
  g.lineTo(x + s * 0.0, y + s * 0.42); g.lineTo(x + s * 0.06, y + s * 0.47); g.quadraticCurveTo(x + s * 0.1, y + s * 0.6, x + s * 0.25, y + s * 0.62);
  g.lineTo(x + s * 0.34, y + s * 0.85); g.lineTo(x + s * 0.5, y + s * 0.85); g.lineTo(x + s * 0.42, y + s * 0.5); g.lineTo(x + s * 0.3, y + s * 0.1); g.closePath(); g.fill();
  g.fillStyle = '#26190f'; g.fillRect(x + s * 0.1, y + s * 0.26, s * 0.07, s * 0.015);
  g.fillStyle = '#e7c34a'; g.beginPath(); g.moveTo(x + s * 0.2, y + s * 0.85); g.lineTo(x + s * 0.68, y + s * 0.8); g.lineTo(x + s * 0.72, y + s * 1.05); g.lineTo(x + s * 0.15, y + s * 1.05); g.closePath(); g.fill();
  g.fillStyle = '#3aa36a'; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(x + s * (0.2 + R0() * 0.5), y + s * (0.88 + R0() * 0.15), 2.5, 0, 7); g.fill(); }
}

function drawMural(g, [x0, y0, w, h], seed, opts = {}) {
  const r = rng(seed);
  g.fillStyle = WALL; g.fillRect(x0, y0, w, h);
  panelJoints(g, x0, y0, w, h, 48);
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  // long rainbow ribbons
  const shuffled = COLS.slice().sort(() => r() - 0.5).slice(0, 5);
  waveBand(g, x0, y0, w, h, h * (0.25 + r() * 0.2), h * 0.18, 300 + r() * 200, r() * 6, shuffled, 6);
  waveBand(g, x0, y0, w, h, h * (0.5 + r() * 0.15), h * 0.22, 180 + r() * 160, r() * 6, COLS.slice(1, 5), 5);
  for (let i = 0; i < 5; i++) { const cx = x0 + r() * w, cy = y0 + h * (0.2 + r() * 0.6); g.fillStyle = COLS[(r() * COLS.length) | 0]; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 40 + r() * 60, cy - 30 - r() * 40); g.lineTo(cx + 60 + r() * 60, cy + 10); g.closePath(); g.fill(); }
  if (opts.second) waveBand(g, x0 + w * 0.45, y0, w * 0.55, h, h * 0.55, h * 0.2, 220, r() * 6, ['#2a9fc0', '#f08a3c', '#e8534a', '#3b67b0'], 5);
  for (let i = 0; i < 4; i++) target(g, x0 + r() * w, y0 + h * (0.15 + r() * 0.3), 10 + r() * 8, r() < 0.5 ? '#43a047' : '#e8534a');
  for (let i = 0; i < 3; i++) cloud(g, x0 + r() * w, y0 + h * (0.55 + r() * 0.25), 10 + r() * 8, r() < 0.5 ? '#2a9fc0' : '#3b67b0');
  for (let i = 0; i < 3; i++) plane(g, x0 + r() * w, y0 + h * (0.2 + r() * 0.5), 18, '#f2c230');
  g.fillStyle = '#f2c230'; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x0 + r() * w, y0 + h * 0.3, 16, Math.PI, 0); g.fill(); }
  if (opts.portrait) { g.fillStyle = WALL; g.fillRect(x0 + opts.portrait - 20, y0, h * 1.0, h); portrait(g, x0 + opts.portrait, y0 + h * 0.2, h * 0.78); }
  g.restore();
}

function drawPanel(g, [x0, y0, w, h]) {
  g.fillStyle = '#d4d4d0'; g.fillRect(x0, y0, w, h);
  // rays from the bottom centre
  const cx = x0 + w * 0.5, cy = y0 + h * 1.02;
  const rays = ['#2a9fc0', '#d4d4d0', '#f39a3c', '#d4d4d0', '#ec5a55', '#d4d4d0', '#f08a3c', '#d4d4d0', '#2a7fb0'];
  for (let i = 0; i < 18; i++) {
    const a0 = Math.PI + (i / 18) * Math.PI, a1 = Math.PI + ((i + 1) / 18) * Math.PI;
    g.fillStyle = rays[i % rays.length];
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * w, cy + Math.sin(a0) * w); g.lineTo(cx + Math.cos(a1) * w, cy + Math.sin(a1) * w); g.closePath(); g.fill();
  }
  // arched window (painted swirl behind a white mullion grid)
  const aw = w * 0.6, ax = cx - aw / 2, top = y0 + h * 0.22, bot = y0 + h;
  g.save(); g.beginPath(); g.moveTo(ax, bot); g.lineTo(ax, top + aw / 2); g.arc(cx, top + aw / 2, aw / 2, Math.PI, 0); g.lineTo(ax + aw, bot); g.closePath(); g.clip();
  g.fillStyle = '#f3ead8'; g.fillRect(ax, top, aw, bot - top);
  for (let k = 0; k < 9; k++) { g.strokeStyle = ['#e8534a', '#2a9fc0', '#f08a3c', '#3b67b0'][k % 4]; g.lineWidth = 7; g.beginPath(); g.arc(cx + aw * 0.25, bot, aw * (0.15 + k * 0.09), Math.PI, 1.7 * Math.PI); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.9)'; const R0 = rng(7); for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(ax + R0() * aw, top + R0() * (bot - top), 2 + R0() * 4, 0, 7); g.fill(); }
  g.strokeStyle = '#f4f4f2'; g.lineWidth = 2.5;
  for (let x = ax; x <= ax + aw + 1; x += aw / 10) { g.beginPath(); g.moveTo(x, top); g.lineTo(x, bot); g.stroke(); }
  for (let y = bot; y >= top; y -= aw / 10) { g.beginPath(); g.moveTo(ax, y); g.lineTo(ax + aw, y); g.stroke(); }
  g.restore();
  g.strokeStyle = '#f4f4f2'; g.lineWidth = 4; g.beginPath(); g.arc(cx, top + aw / 2, aw / 2, Math.PI, 0); g.stroke();
  cloud(g, x0 + w * 0.1, y0 + h * 0.72, 14, '#f08a3c'); cloud(g, x0 + w * 0.85, y0 + h * 0.6, 14, '#2a9fc0');
  plane(g, x0 + w * 0.1, y0 + h * 0.15, 26, '#f2c230');
  panelJoints(g, x0, y0, w, h, 64);
}

function drawRosette(g, [x0, y0, w, h]) {
  g.fillStyle = '#b9b5ac'; g.fillRect(x0, y0, w, h);
  const cx = x0 + w / 2, cy = y0 + h / 2, r = w * 0.44;
  g.fillStyle = '#4a5a62'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = '#d8dad8'; g.lineWidth = 4;
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
  for (const f of [0.35, 0.7, 1]) { g.beginPath(); g.arc(cx, cy, r * f, 0, 7); g.stroke(); }
}

function sign(g, [x, y, w, h], { bg, fg = '#fff', text, font, t = false, accent = null, align = 'center', sub = null }) {
  if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
  if (accent) { g.fillStyle = accent; g.fillRect(x, y + h - 6, w, 6); }
  let tx = x + w / 2;
  if (t) { tLogo(g, x + h * 0.5, y + h * 0.46, h * 0.36); tx = x + h + (w - h) / 2; }
  g.fillStyle = fg; g.font = font; g.textBaseline = 'middle'; g.textAlign = align;
  g.fillText(text, tx, y + h * (sub ? 0.36 : 0.5), w - (t ? h : 0) - 10);
  if (sub) { g.font = font.replace(/\d+px/, (m) => `${Math.round(parseInt(m) * 0.45)}px`); g.fillText(sub, tx, y + h * 0.78, w - 10); }
}

function drawSigns(g, glow) {
  const H = 'Helvetica, Arial, sans-serif';
  // when glow=true we paint only what lights up at night (backlit signs), everything else stays black
  const S = (rect, o, lit = true) => { if (!glow || lit) sign(g, rect, o); };
  S(R.ruggles, { bg: glow ? '#000' : WALL, fg: glow ? '#000' : '#4b4d4f', text: 'RUGGLES', font: `600 40px Georgia, 'Times New Roman', serif` }, false);
  if (!glow) { g.fillStyle = '#d0d1cd'; g.fillRect(...R.troundel); }
  tLogo(g, R.troundel[0] + 48, R.troundel[1] + 48, 46);
  S(R.station, { bg: '#151515', text: 'Ruggles', font: `bold 40px ${H}`, t: true, accent: '#ed8b00' });
  S(R.orange, { bg: '#ed8b00', text: 'Orange Line', font: `bold 28px ${H}`, t: true });
  S(R.cr, { bg: '#80276c', text: 'Commuter Rail', font: `bold 26px ${H}`, t: true });
  S(R.dunkin, { bg: '#fdfbf7', fg: '#ff671f', text: "DUNKIN'", font: `900 46px 'Arial Black', ${H}` });
  if (!glow) { g.fillStyle = '#da1884'; g.fillRect(R.dunkin[0] + 40, R.dunkin[1] + 52, R.dunkin[2] - 80, 6); }
  S(R.pizza, { bg: '#b71c1c', text: 'Ruggles Pizza & Cafe', font: `bold 34px ${H}` });
  S(R.boa, { bg: '#ffffff', fg: '#012169', text: 'Bank of America', font: `bold 26px ${H}`, sub: 'ATM', accent: '#e31837' });
  S(R.platA, { bg: '#151515', text: 'Platform A', font: `bold 30px ${H}`, sub: 'Busway', accent: '#ed8b00' });
  S(R.platB, { bg: '#151515', text: 'Platform B', font: `bold 30px ${H}`, sub: 'Busway', accent: '#ed8b00' });
  S(R.strive, { bg: '#2a2c2e', text: 'STRIVE', font: `bold 26px ${H}` }, false);
  S(R.busway, { bg: '#151515', text: 'Ruggles  ·  Busway  ·  Orange Line  ·  Commuter Rail', font: `bold 24px ${H}`, t: true });
  if (!glow) { g.fillStyle = '#26343b'; g.fillRect(...R.dark); g.fillStyle = WALL; g.fillRect(...R.rings); target(g, R.rings[0] + 64, R.rings[1] + 64, 58, '#3fa648'); }
}

export function makeTextures() {
  const map = canvasTexture(ATLAS, ATLAS, (g) => {
    drawMural(g, R.muralA, 11, { second: true });
    drawMural(g, R.muralB, 23, { portrait: 268 });
    drawMural(g, R.muralC, 37, { second: true });
    drawPanel(g, R.panel);
    drawRosette(g, R.rosette);
    drawSigns(g, false);
  }, { anisotropy: 8 });
  const emissiveMap = canvasTexture(ATLAS, ATLAS, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, ATLAS, ATLAS); drawSigns(g, true); }, { anisotropy: 4 });

  // glass-block clerestory, 1 tile = 2.0 m x 3.2 m (vertical aluminium mullions every 2 m, transom at mid-height)
  const gbDraw = (glow) => (g, w, h) => {
    const r = rng(glow ? 3 : 4);
    g.fillStyle = glow ? '#000' : '#8fa39d'; g.fillRect(0, 0, w, h);
    const bx = w / 10, by = h / 16;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 10; i++) {
      const v = r();
      g.fillStyle = glow ? `rgba(255,236,200,${0.55 + v * 0.35})` : `rgb(${150 + v * 40 | 0},${172 + v * 34 | 0},${166 + v * 30 | 0})`;
      g.fillRect(i * bx + 1.5, j * by + 1.5, bx - 3, by - 3);
      if (!glow) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(i * bx + 3, j * by + 3, bx * 0.35, by * 0.3); }
    }
    g.fillStyle = glow ? '#000' : '#c6cacb';
    g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); g.fillRect(0, h / 2 - 4, w, 8); g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
  };
  const glassBlock = canvasTexture(256, 256, gbDraw(false), { repeat: [1 / 2.0, 1 / 3.2] });
  const glassBlockE = canvasTexture(256, 256, gbDraw(true), { repeat: [1 / 2.0, 1 / 3.2] });

  // storefront / curtain glazing, 1 tile = 3.0 m x 3.45 m (mullions at 0 / 1.5 m, transom at 2.5 m)
  const cwDraw = (glow) => (g, w, h) => {
    const tr = h - (2.5 / 3.45) * h;
    const grd = g.createLinearGradient(0, 0, 0, h);
    if (glow) { grd.addColorStop(0, '#5a4a30'); grd.addColorStop(1, '#ffe2b0'); } else { grd.addColorStop(0, '#6f8790'); grd.addColorStop(0.5, '#2f3f47'); grd.addColorStop(1, '#3d4c52'); }
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    if (!glow) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(20, h); g.lineTo(90, 0); g.lineTo(130, 0); g.lineTo(60, h); g.fill(); }
    g.fillStyle = glow ? '#000' : '#3a3e42';
    g.fillRect(0, 0, 7, h); g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, tr - 4, w, 8); g.fillRect(0, 0, w, 4); g.fillRect(w - 4, 0, 4, h);
  };
  const curtain = canvasTexture(256, 256, cwDraw(false), { repeat: [1 / 3.0, 1 / 3.45] });
  const curtainE = canvasTexture(256, 256, cwDraw(true), { repeat: [1 / 3.0, 1 / 3.45] });

  // vault glazing: transparent with a 1.5 m aluminium grid
  const vault = canvasTexture(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(190,210,218,0.30)'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(218,222,224,0.95)'; g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h);
    g.fillStyle = 'rgba(218,222,224,0.6)'; g.fillRect(w / 2 - 1, 0, 2, h);
  }, { repeat: [1 / 1.5, 1 / 1.5] });

  // tan roof membrane with seams, 1 tile = 8 m
  const roof = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#a99c86'; g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 2500; i++) { const v = r(); g.fillStyle = `rgba(${v < 0.5 ? '70,60,50' : '235,225,205'},${0.05 + r() * 0.08})`; g.fillRect(r() * w, r() * h, 3, 3); }
    g.fillStyle = 'rgba(80,70,60,0.18)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2);
  }, { repeat: [1 / 8, 1 / 8] });
  return { map, emissiveMap, glassBlock, glassBlockE, curtain, curtainE, vault, roof };
}

/** uv rect (0..1, three.js v up) of an atlas rect */
export function uvRect([x, y, w, h]) { return [x / ATLAS, 1 - (y + h) / ATLAS, (x + w) / ATLAS, 1 - y / ATLAS]; }
export { THREE };
