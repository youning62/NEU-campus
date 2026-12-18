// One 1024² canvas atlas for every sign face, street-name blade and pedestrian-signal lens (signals-signs).
// Cell (0,0,32,32) is plain white: untextured parts (poles, housings) sample it and are tinted by vertex colour.
import { canvasTexture } from '../../../core/util.js';

const W = 1024, H = 1024;
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** Boston blade text: uppercase, standard suffix abbreviations (blades read e.g. "HUNTINGTON AVE", "ST STEPHEN ST"). */
export function bladeText(name) {
  return name
    .replace(/^Saint /, 'St ').replace(/\bAvenue\b/, 'Ave').replace(/\bStreet\b/, 'St').replace(/\bRoad\b/, 'Rd')
    .replace(/\bPlace\b/, 'Pl').replace(/\bBoulevard\b/, 'Blvd').replace(/\bDrive\b/, 'Dr').replace(/\bSquare\b/, 'Sq')
    .replace(/\bTerrace\b/, 'Ter').replace(/\bCourt\b/, 'Ct').replace(/\bParkway\b/, 'Pkwy').replace(/\bWay\b/, 'Way')
    .toUpperCase();
}

// sign kinds: [cell w, cell h, physical w (m), physical h (m)]
export const KINDS = {
  stop: [128, 128, 0.76, 0.76], yield: [128, 112, 0.76, 0.66], noentry: [128, 128, 0.76, 0.76],
  noleft: [128, 128, 0.61, 0.61], noright: [128, 128, 0.61, 0.61], nouturn: [128, 128, 0.61, 0.61],
  nturnred: [96, 128, 0.61, 0.76], noparking: [86, 128, 0.30, 0.45], permit: [86, 128, 0.30, 0.45],
  keepright: [96, 128, 0.46, 0.61], bikelane: [96, 128, 0.46, 0.61], speed20: [96, 128, 0.46, 0.61],
  speed25: [96, 128, 0.46, 0.61], speed30: [96, 128, 0.46, 0.61], yieldped: [96, 128, 0.61, 0.76],
  donotblock: [96, 128, 0.61, 0.76], pushbtn: [64, 86, 0.23, 0.30], pedx: [128, 128, 0.76, 0.76],
  bikex: [128, 128, 0.76, 0.76], arrowdn: [128, 64, 0.61, 0.30], oneL: [256, 86, 0.91, 0.30], oneR: [256, 86, 0.91, 0.30],
  mbta: [128, 128, 0.61, 0.61], neu: [256, 160, 1.10, 0.70], neuP: [128, 192, 0.60, 0.90],
  pedDW: [128, 112, 0.42, 0.37], pedW: [128, 112, 0.42, 0.37], pedDWb: [128, 112, 0.42, 0.37],
};

function octagon(g, cx, cy, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function text(g, s, x, y, size, color, weight = 'bold', maxW = 1e9) {
  let fs = size; g.font = `${weight} ${fs}px ${FONT}`;
  while (g.measureText(s).width > maxW && fs > 6) { fs -= 1; g.font = `${weight} ${fs}px ${FONT}`; }
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function whitePlate(g, x, y, w, h, border = '#111') { g.fillStyle = border; rr(g, x + 1, y + 1, w - 2, h - 2, 6); g.fill(); g.fillStyle = '#f7f7f5'; rr(g, x + 4, y + 4, w - 8, h - 8, 4); g.fill(); }
function turnArrow(g, cx, cy, s, dir) { // bent arrow (dir -1 left, 1 right, 0 u-turn)
  g.strokeStyle = '#111'; g.lineWidth = s * 0.16; g.lineCap = 'butt'; g.beginPath();
  g.moveTo(cx - dir * s * 0.12, cy + s * 0.45); g.lineTo(cx - dir * s * 0.12, cy - s * 0.05); g.lineTo(cx + dir * s * 0.25, cy - s * 0.05); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.moveTo(cx + dir * s * 0.45, cy - s * 0.05); g.lineTo(cx + dir * s * 0.22, cy - s * 0.3); g.lineTo(cx + dir * s * 0.22, cy + s * 0.2); g.closePath(); g.fill();
}
function prohibit(g, cx, cy, r) { g.strokeStyle = '#d0101a'; g.lineWidth = r * 0.16; g.beginPath(); g.arc(cx, cy, r * 0.82, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(cx - r * 0.58, cy - r * 0.58); g.lineTo(cx + r * 0.58, cy + r * 0.58); g.stroke(); }
function walker(g, cx, cy, s, col) { // simple pedestrian pictogram
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy - s * 0.38, s * 0.09, 0, Math.PI * 2); g.fill();
  g.lineWidth = s * 0.11; g.beginPath(); g.moveTo(cx, cy - s * 0.25); g.lineTo(cx - s * 0.03, cy + s * 0.08); g.stroke();
  g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(cx - s * 0.03, cy + s * 0.08); g.lineTo(cx - s * 0.17, cy + s * 0.42); g.moveTo(cx - s * 0.03, cy + s * 0.08); g.lineTo(cx + s * 0.15, cy + s * 0.42);
  g.moveTo(cx, cy - s * 0.18); g.lineTo(cx - s * 0.18, cy + s * 0.02); g.moveTo(cx, cy - s * 0.18); g.lineTo(cx + s * 0.17, cy - s * 0.0); g.stroke();
}
function hand(g, cx, cy, s, col) {
  g.fillStyle = col;
  rr(g, cx - s * 0.2, cy - s * 0.05, s * 0.4, s * 0.42, s * 0.08); g.fill();
  for (let i = 0; i < 4; i++) { rr(g, cx - s * 0.2 + i * s * 0.1 + s * 0.005, cy - s * 0.38 + (i === 0 || i === 3 ? s * 0.06 : 0), s * 0.085, s * 0.42, s * 0.04); g.fill(); }
  g.save(); g.translate(cx + s * 0.2, cy + s * 0.05); g.rotate(-0.6); rr(g, -s * 0.04, -s * 0.2, s * 0.09, s * 0.26, s * 0.04); g.fill(); g.restore();
}

const DRAW = {
  stop(g, x, y, w, h) { octagon(g, x + w / 2, y + h / 2, w / 2 - 1); g.fillStyle = '#fff'; g.fill(); octagon(g, x + w / 2, y + h / 2, w / 2 - 5); g.fillStyle = '#c4161c'; g.fill(); text(g, 'STOP', x + w / 2, y + h / 2 + 2, 38, '#fff', 'bold', w - 24); },
  yield(g, x, y, w, h) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + w - 2, y + 2); g.lineTo(x + w / 2, y + h - 2); g.closePath(); g.fill(); g.strokeStyle = '#c4161c'; g.lineWidth = 16; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x + 12, y + 10); g.lineTo(x + w - 12, y + 10); g.lineTo(x + w / 2, y + h - 14); g.closePath(); g.stroke(); text(g, 'YIELD', x + w / 2, y + 40, 20, '#c4161c'); },
  noentry(g, x, y, w, h) { g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.fillRect(x + 20, y + h / 2 - 9, w - 40, 18); text(g, 'DO NOT', x + w / 2, y + 36, 17, '#fff'); text(g, 'ENTER', x + w / 2, y + h - 36, 17, '#fff'); },
  noleft(g, x, y, w, h) { whitePlate(g, x, y, w, h); turnArrow(g, x + w / 2, y + h / 2, w * 0.8, -1); prohibit(g, x + w / 2, y + h / 2, w / 2 - 6); },
  noright(g, x, y, w, h) { whitePlate(g, x, y, w, h); turnArrow(g, x + w / 2, y + h / 2, w * 0.8, 1); prohibit(g, x + w / 2, y + h / 2, w / 2 - 6); },
  nouturn(g, x, y, w, h) { whitePlate(g, x, y, w, h); g.strokeStyle = '#111'; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 76, y + 100); g.lineTo(x + 76, y + 55); g.arc(x + 62, y + 55, 14, 0, Math.PI, true); g.lineTo(x + 48, y + 80); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + 34, y + 78); g.lineTo(x + 62, y + 78); g.lineTo(x + 48, y + 100); g.fill(); prohibit(g, x + w / 2, y + h / 2, w / 2 - 6); },
  nturnred(g, x, y, w, h) { whitePlate(g, x, y, w, h); text(g, 'NO', x + w / 2, y + 26, 24, '#111'); text(g, 'TURN', x + w / 2, y + 52, 24, '#111'); text(g, 'ON', x + w / 2, y + 78, 24, '#111'); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(x + w / 2, y + 106, 13, 0, Math.PI * 2); g.fill(); },
  noparking(g, x, y, w, h) { whitePlate(g, x, y, w, h, '#c4161c'); text(g, 'NO', x + w / 2, y + 22, 18, '#c4161c'); text(g, 'PARKING', x + w / 2, y + 42, 15, '#c4161c', 'bold', w - 12); text(g, 'ANY TIME', x + w / 2, y + 66, 13, '#c4161c', 'bold', w - 12); g.fillStyle = '#c4161c'; g.beginPath(); g.moveTo(x + 14, y + 100); g.lineTo(x + w - 14, y + 100); g.lineTo(x + w - 26, y + 90); g.moveTo(x + 14, y + 100); g.lineTo(x + 26, y + 110); g.lineWidth = 4; g.strokeStyle = '#c4161c'; g.stroke(); },
  permit(g, x, y, w, h) { whitePlate(g, x, y, w, h, '#0d6b3a'); text(g, 'RESIDENT', x + w / 2, y + 20, 13, '#0d6b3a', 'bold', w - 12); text(g, 'PERMIT', x + w / 2, y + 36, 15, '#0d6b3a', 'bold', w - 12); text(g, 'PARKING', x + w / 2, y + 52, 13, '#0d6b3a', 'bold', w - 12); text(g, 'ONLY', x + w / 2, y + 68, 13, '#0d6b3a'); text(g, 'FENWAY', x + w / 2, y + 90, 11, '#c4161c', 'bold', w - 12); text(g, 'ZONE', x + w / 2, y + 106, 11, '#c4161c'); },
  keepright(g, x, y, w, h) { whitePlate(g, x, y, w, h); g.fillStyle = '#111'; rr(g, x + 30, y + 54, 18, 52, 9); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + 40, y + 50); g.quadraticCurveTo(x + 40, y + 30, x + 62, y + 24); g.stroke(); g.beginPath(); g.moveTo(x + 72, y + 20); g.lineTo(x + 56, y + 14); g.lineTo(x + 60, y + 32); g.fill(); },
  bikelane(g, x, y, w, h) { whitePlate(g, x, y, w, h); text(g, 'BIKE', x + w / 2, y + 26, 22, '#111'); text(g, 'LANE', x + w / 2, y + 50, 22, '#111'); g.strokeStyle = '#111'; g.lineWidth = 4; for (const cx of [x + 30, x + 66]) { g.beginPath(); g.arc(cx, y + 96, 12, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(x + 30, y + 96); g.lineTo(x + 44, y + 76); g.lineTo(x + 60, y + 76); g.lineTo(x + 66, y + 96); g.stroke(); },
  speed20(g, x, y, w, h) { DRAW._speed(g, x, y, w, h, '20'); }, speed25(g, x, y, w, h) { DRAW._speed(g, x, y, w, h, '25'); }, speed30(g, x, y, w, h) { DRAW._speed(g, x, y, w, h, '30'); },
  _speed(g, x, y, w, h, n) { whitePlate(g, x, y, w, h); text(g, 'SPEED', x + w / 2, y + 22, 18, '#111'); text(g, 'LIMIT', x + w / 2, y + 42, 18, '#111'); text(g, n, x + w / 2, y + 86, 50, '#111'); },
  yieldped(g, x, y, w, h) { whitePlate(g, x, y, w, h); text(g, 'TURNING', x + w / 2, y + 18, 15, '#111', 'bold', w - 14); text(g, 'VEHICLES', x + w / 2, y + 36, 15, '#111', 'bold', w - 14); text(g, 'YIELD TO', x + w / 2, y + 54, 15, '#111', 'bold', w - 14); g.fillStyle = '#111'; walker(g, x + w / 2, y + 96, 50, '#111'); },
  donotblock(g, x, y, w, h) { whitePlate(g, x, y, w, h); for (const [i, s] of ['DO', 'NOT', 'BLOCK', 'INTER-', 'SECTION'].entries()) text(g, s, x + w / 2, y + 16 + i * 24, 17, '#111', 'bold', w - 14); },
  pushbtn(g, x, y, w, h) { whitePlate(g, x, y, w, h); text(g, 'PUSH', x + w / 2, y + 12, 10, '#111'); text(g, 'BUTTON', x + w / 2, y + 23, 9, '#111'); walker(g, x + w / 2 - 12, y + 52, 26, '#111'); g.fillStyle = '#111'; g.beginPath(); g.moveTo(x + 40, y + 46); g.lineTo(x + 54, y + 56); g.lineTo(x + 40, y + 66); g.fill(); text(g, 'FOR WALK', x + w / 2, y + 76, 8, '#111'); },
  pedx(g, x, y, w, h) { g.fillStyle = '#c7e518'; g.beginPath(); g.moveTo(x + w / 2, y + 1); g.lineTo(x + w - 1, y + h / 2); g.lineTo(x + w / 2, y + h - 1); g.lineTo(x + 1, y + h / 2); g.closePath(); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w / 2, y + 7); g.lineTo(x + w - 7, y + h / 2); g.lineTo(x + w / 2, y + h - 7); g.lineTo(x + 7, y + h / 2); g.closePath(); g.stroke(); walker(g, x + w / 2, y + h / 2 + 2, 62, '#111'); },
  bikex(g, x, y, w, h) { DRAW.pedx(g, x, y, w, h); g.fillStyle = '#c7e518'; g.fillRect(x + 36, y + 30, 56, 68); g.strokeStyle = '#111'; g.lineWidth = 4; for (const cx of [x + 48, x + 80]) { g.beginPath(); g.arc(cx, y + 76, 11, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(x + 48, y + 76); g.lineTo(x + 60, y + 58); g.lineTo(x + 74, y + 58); g.lineTo(x + 80, y + 76); g.stroke(); },
  arrowdn(g, x, y, w, h) { g.fillStyle = '#c7e518'; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.fillStyle = '#111'; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.6); g.fillRect(-26, -4, 40, 8); g.beginPath(); g.moveTo(-34, 0); g.lineTo(-18, -12); g.lineTo(-18, 12); g.fill(); g.restore(); },
  oneL(g, x, y, w, h) { DRAW._one(g, x, y, w, h, -1); }, oneR(g, x, y, w, h) { DRAW._one(g, x, y, w, h, 1); },
  _one(g, x, y, w, h, d) {
    g.fillStyle = '#111'; rr(g, x + 1, y + 1, w - 2, h - 2, 6); g.fill(); g.fillStyle = '#fff';
    const y0 = y + h / 2 - 15, x0 = x + 26, x1 = x + w - 26; g.fillRect(x0 + (d < 0 ? 24 : 0), y0, x1 - x0 - 24, 30);
    g.beginPath(); if (d > 0) { g.moveTo(x1 + 8, y + h / 2); g.lineTo(x1 - 30, y0 - 16); g.lineTo(x1 - 30, y0 + 46); } else { g.moveTo(x0 - 8, y + h / 2); g.lineTo(x0 + 30, y0 - 16); g.lineTo(x0 + 30, y0 + 46); } g.fill();
    text(g, 'ONE WAY', x + w / 2 - d * 8, y + h / 2 + 1, 22, '#111');
  },
  mbta(g, x, y, w, h) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 1, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 9; g.beginPath(); g.arc(x + w / 2, y + h / 2, w / 2 - 9, 0, Math.PI * 2); g.stroke(); text(g, 'T', x + w / 2, y + h / 2 + 4, 92, '#222'); },
  neu(g, x, y, w, h) { g.fillStyle = '#c8102e'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.fillRect(x, y + h - 44, w, 2); text(g, 'Northeastern University', x + w / 2, y + 26, 22, '#fff', 'bold', w - 20); text(g, '\u2190 Krentzman Quad  ·  Snell Library \u2192', x + w / 2, y + 70, 15, '#fff', 'normal', w - 16); text(g, '\u2191 Curry Student Center  ·  Ruggles T', x + w / 2, y + 96, 15, '#fff', 'normal', w - 16); text(g, 'BOSTON CAMPUS', x + w / 2, y + h - 22, 15, '#fff', 'bold', w - 20); },
  neuP(g, x, y, w, h) { g.fillStyle = '#c8102e'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.fillRect(x + 8, y + 52, w - 16, 2); text(g, 'Northeastern', x + w / 2, y + 22, 18, '#fff', 'bold', w - 14); text(g, 'University', x + w / 2, y + 40, 13, '#fff', 'normal', w - 14); for (const [i, s] of ['\u2190 Huntington Ave', '\u2192 Forsyth St', '\u2191 Centennial Common', '\u2193 Green Line E'].entries()) text(g, s, x + w / 2, y + 76 + i * 28, 12, '#fff', 'normal', w - 12); },
  _ped(g, x, y, w, h, walk, digits) { g.fillStyle = '#0a0a0a'; g.fillRect(x, y, w, h); if (walk) walker(g, x + w * 0.27, y + h / 2, h * 0.86, '#f4f6ff'); else hand(g, x + w * 0.27, y + h / 2 + 4, h * 0.8, '#ff7a1a'); if (digits) text(g, digits, x + w * 0.74, y + h / 2 + 2, 52, '#ff8a2a', 'bold'); },
  pedDW(g, x, y, w, h) { DRAW._ped(g, x, y, w, h, false, ''); }, pedDWb(g, x, y, w, h) { DRAW._ped(g, x, y, w, h, false, '9'); }, pedW(g, x, y, w, h) { DRAW._ped(g, x, y, w, h, true, '17'); },
};

/** builds the atlas; names = street names for blades. Returns {texture, white:[u,v], rect(kind), blade(name), has(name)} */
export function buildAtlas(names) {
  // shelf packer
  const cells = new Map(); let sx = 32, sy = 0, rowH = 32;
  const place = (key, w, h) => { if (sx + w > W) { sx = 0; sy += rowH; rowH = 0; } cells.set(key, [sx, sy, w, h]); sx += w; rowH = Math.max(rowH, h); };
  for (const [k, [w, h]] of Object.entries(KINDS)) place(k, w, h);
  sx = W; // new shelf for blades
  const BW = 256, BH = 48;
  const blades = [];
  for (const n of names) { if (sx + BW > W && sy + rowH + BH > H) break; place('b:' + n, BW, BH); blades.push(n); }
  const tex = canvasTexture(W, H, (g) => {
    g.clearRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 32, 32);
    for (const [k, [x, y, w, h]] of cells) {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      if (k.startsWith('b:')) {
        g.fillStyle = '#0b6b3a'; g.fillRect(x, y, w, h);
        g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; rr(g, x + 4, y + 4, w - 8, h - 8, 5); g.stroke();
        text(g, bladeText(k.slice(2)), x + w / 2, y + h / 2 + 1, 30, '#fff', 'bold', w - 24);
      } else { g.fillStyle = 'rgba(0,0,0,0)'; DRAW[k](g, x, y, w, h); }
      g.restore();
    }
  }, { mipmaps: true });
  const uv = ([x, y, w, h]) => [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H];
  return {
    texture: tex, white: [8 / W, 1 - 8 / H],
    rect: (k) => uv(cells.get(k)),
    blade: (n) => uv(cells.get('b:' + n)),
    has: (n) => cells.has('b:' + n),
    size: (k) => KINDS[k].slice(2),
  };
}
