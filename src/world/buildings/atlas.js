// Procedural facade texture atlas for generic buildings.
// One 1024² albedo atlas + one 1024² mask atlas (same layout, 5×5 tiles of 196 px with 4 px gutters).
// Mask channels: R = glass (reflective, lit at night), G = tint amount (wall material takes per-building
// colour), B = "shop" glass (lit more often at night).
// Each tile = one facade module (e.g. 1 window bay × 1 floor); the shader repeats tiles with fract().
import * as THREE from 'three';
import { rng } from '../../core/util.js';

export const T = {
  brickWin: 0, stoneWin: 1, neuWin: 2, concWin: 3, glassCW: 4,
  panelWin: 5, garage: 6, clapWin: 7, churchWin: 8, shopG: 9,
  rowBase: 10, rowDoor: 11, instG: 12, lobbyG: 13, brickBlank: 14,
  stoneBlank: 15, cornice: 16, roofFlat: 17, slateDormer: 18, slate: 19,
  metal: 20, officeWin: 21, glassCW2: 22, brickWin2: 23, dark: 24,
};

const N = 5, CELL = 204, GUT = 4, S = CELL - 2 * GUT, ATL = 1024;

const M_WALL = 'rgb(0,255,0)', M_TRIM = 'rgb(0,0,0)', M_GLASS = 'rgb(255,0,0)', M_SHOP = 'rgb(255,0,255)';
const M_MORTAR = 'rgb(0,150,0)';

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function painter(seed) {
  const ca = mk(S, S), cm = mk(S, S);
  const a = ca.getContext('2d'), m = cm.getContext('2d');
  const R = rng(seed);
  const P = {
    a, m, ca, cm, R,
    rect(x, y, w, h, col, mask) {
      const X = Math.round(x * S), Y = Math.round(y * S), W = Math.max(1, Math.round((x + w) * S) - X), H = Math.max(1, Math.round((y + h) * S) - Y);
      if (col) { a.fillStyle = col; a.fillRect(X, Y, W, H); }
      if (mask) { m.fillStyle = mask; m.fillRect(X, Y, W, H); }
    },
    // darken albedo only (shadows, reveals, grime)
    shade(x, y, w, h, alpha, col = '0,0,0') { a.fillStyle = `rgba(${col},${alpha})`; a.fillRect(x * S, y * S, w * S, h * S); },
    grad(x, y, w, h, c0, c1, mask) {
      const g = a.createLinearGradient(0, y * S, 0, (y + h) * S);
      g.addColorStop(0, c0); g.addColorStop(1, c1);
      a.fillStyle = g; a.fillRect(x * S, y * S, w * S, h * S);
      if (mask) { m.fillStyle = mask; m.fillRect(x * S, y * S, w * S, h * S); }
    },
    // running-bond brick, near-white luminance (tinted in shader); mortar is not tinted much
    bricks(x, y, w, h, course = 0.026, bw = 0.085) {
      P.rect(x, y, w, h, '#c9c4bc', M_MORTAR);
      const rows = Math.ceil(h / course);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * bw * 0.5;
        for (let cx = -bw; cx < w + bw; cx += bw) {
          const bx = Math.max(x, x + cx + off), ex = Math.min(x + w, x + cx + off + bw - 0.005);
          if (ex <= bx) continue;
          const l = 205 + Math.floor(R() * 50);
          const warm = Math.floor(R() * 10);
          P.rect(bx, y + r * course, ex - bx, Math.min(course - 0.005, y + h - (y + r * course)), `rgb(${l},${l - warm},${l - warm * 1.5})`, M_WALL);
        }
      }
    },
    stone(x, y, w, h, course = 0.12, bw = 0.33, joint = 0.004) {
      P.rect(x, y, w, h, '#cfcac2', 'rgb(0,150,0)');
      const rows = Math.ceil(h / course);
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * bw * 0.5;
        for (let cx = -bw; cx < w + bw; cx += bw) {
          const bx = Math.max(x, x + cx + off), ex = Math.min(x + w, x + cx + off + bw - joint);
          if (ex <= bx) continue;
          const l = 225 + Math.floor(R() * 28);
          P.rect(bx, y + r * course, ex - bx, Math.min(course - joint, y + h - (y + r * course)), `rgb(${l},${l},${l - 2})`, M_WALL);
        }
      }
    },
    smooth(x, y, w, h, base = 236, varA = 14) {
      P.rect(x, y, w, h, `rgb(${base},${base},${base})`, M_WALL);
      for (let i = 0; i < 30; i++) P.shade(x + R() * w, y + R() * h, R() * w * 0.5, R() * h * 0.3, R() * 0.04);
    },
    // window with reveal, glass gradient, frame and muntins
    win(x, y, w, h, { frame = '#ece8de', fw = 0.014, cols = 1, rows = 2, reveal = 0.02, glass = M_GLASS, dark = 0 } = {}) {
      P.shade(x - reveal * 0.4, y - reveal * 0.5, w + reveal * 0.8, h + reveal, 0.35);
      const g0 = dark ? '#161b21' : '#222830', g1 = dark ? '#2c333b' : '#434b54';
      P.grad(x, y, w, h, g1, g0, glass);
      // faint interior variation / curtain
      if (P.R() < 0.6) P.shade(x + w * 0.05, y, w * (0.2 + P.R() * 0.3), h * 0.9, 0.12, '230,225,210');
      P.shade(x, y, w, h * 0.12, 0.25); // reveal shadow at the head
      P.rect(x, y, w, fw, frame, M_TRIM); P.rect(x, y + h - fw, w, fw, frame, M_TRIM);
      P.rect(x, y, fw * 0.8, h, frame, M_TRIM); P.rect(x + w - fw * 0.8, y, fw * 0.8, h, frame, M_TRIM);
      for (let c = 1; c < cols; c++) P.rect(x + (w * c) / cols - fw * 0.35, y, fw * 0.7, h, frame, M_TRIM);
      for (let r = 1; r < rows; r++) P.rect(x, y + (h * r) / rows - fw * 0.5, w, fw, frame, M_TRIM);
    },
    noise(amount = 14) {
      const d = a.getImageData(0, 0, S, S), px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const n = (R() - 0.5) * amount;
        px[i] = Math.max(0, Math.min(255, px[i] + n)); px[i + 1] = Math.max(0, Math.min(255, px[i + 1] + n)); px[i + 2] = Math.max(0, Math.min(255, px[i + 2] + n));
      }
      a.putImageData(d, 0, 0);
    },
  };
  return P;
}

const STONE = '#ddd3bf', LIME = '#e6dccb', DARKFR = '#2a2c2e';

const painters = {
  [T.brickWin](P) { // Boston rowhouse / apartment: tall 2-over-2 sash with brownstone/granite lintel & sill
    P.bricks(0, 0, 1, 1);
    const x = 0.3, w = 0.4, y = 0.2, h = 0.58;
    P.win(x, y, w, h, { frame: '#efebe2', rows: 2, cols: 1, fw: 0.018 });
    P.rect(x - 0.04, y - 0.075, w + 0.08, 0.07, STONE, M_TRIM); P.shade(x - 0.04, y - 0.01, w + 0.08, 0.012, 0.3);
    P.rect(x - 0.03, y + h, w + 0.06, 0.035, STONE, M_TRIM); P.shade(x - 0.03, y + h + 0.035, w + 0.06, 0.03, 0.25);
    P.noise(10);
  },
  [T.brickWin2](P) { // paired narrow windows (Fenway apartment blocks)
    P.bricks(0, 0, 1, 1);
    for (const x of [0.17, 0.53]) {
      const w = 0.3, y = 0.2, h = 0.56;
      P.win(x, y, w, h, { frame: '#e9e4d8', rows: 2, fw: 0.016 });
      P.rect(x - 0.025, y + h, w + 0.05, 0.03, STONE, M_TRIM);
    }
    P.rect(0.12, 0.12, 0.76, 0.06, STONE, M_TRIM); P.shade(0.12, 0.18, 0.76, 0.012, 0.3);
    P.noise(10);
  },
  [T.stoneWin](P) { // brownstone ashlar with hooded window
    P.stone(0, 0, 1, 1, 0.1, 0.34);
    const x = 0.3, w = 0.4, y = 0.22, h = 0.56;
    P.win(x, y, w, h, { frame: '#e8e2d4', rows: 2, fw: 0.018 });
    P.rect(x - 0.06, y - 0.1, w + 0.12, 0.08, '#e6e1d8', 'rgb(0,200,0)'); P.shade(x - 0.06, y - 0.02, w + 0.12, 0.015, 0.4);
    P.rect(x - 0.05, y - 0.13, w + 0.1, 0.03, '#f0ece4', 'rgb(0,200,0)');
    P.rect(x - 0.04, y + h, w + 0.08, 0.04, '#e6e1d8', 'rgb(0,200,0)'); P.shade(x - 0.04, y + h + 0.04, w + 0.08, 0.03, 0.3);
    P.noise(8);
  },
  [T.neuWin](P) { // Northeastern brick: wide steel-sash window, limestone sill band & lintel band
    P.bricks(0, 0, 1, 1, 0.024, 0.075);
    const x = 0.14, w = 0.72, y = 0.2, h = 0.56;
    P.win(x, y, w, h, { frame: '#3b3f42', rows: 3, cols: 3, fw: 0.012 });
    P.rect(0, y + h, 1, 0.07, LIME, M_TRIM); P.shade(0, y + h + 0.07, 1, 0.025, 0.25);
    P.rect(0, y - 0.06, 1, 0.05, LIME, M_TRIM);
    P.noise(10);
  },
  [T.concWin](P) { // mid-century precast: horizontal ribbon window
    P.smooth(0, 0, 1, 1, 232);
    P.rect(0, 0.62, 1, 0.006, '#bdb9b2', M_WALL); // panel joint
    P.win(0, 0.16, 1, 0.42, { frame: '#5a5c5e', cols: 2, rows: 1, fw: 0.014, reveal: 0.03, dark: 1 });
    P.shade(0, 0.58, 1, 0.05, 0.25);
    for (let i = 0; i < 6; i++) P.shade(P.R(), 0.6, 0.02, 0.4, 0.05); // streaks
    P.noise(12);
  },
  [T.glassCW](P) { // blue-green curtain wall
    P.grad(0, 0, 1, 1, '#6f8794', '#3b4f5c', M_GLASS);
    P.shade(0, 0, 0.5, 1, 0.08, '255,255,255');
    P.rect(0, 0.8, 1, 0.2, '#41525c', 'rgb(70,120,0)'); // spandrel (slightly tintable)
    P.rect(0, 0.79, 1, 0.025, '#9aa4aa', M_TRIM);
    P.rect(0, 0, 0.035, 1, '#9aa4aa', M_TRIM); P.rect(0.965, 0, 0.035, 1, '#9aa4aa', M_TRIM);
    P.rect(0, 0, 1, 0.012, '#9aa4aa', M_TRIM);
    P.noise(4);
  },
  [T.glassCW2](P) { // darker horizontal-emphasis curtain wall
    P.grad(0, 0, 1, 1, '#5d6c78', '#2c3640', M_GLASS);
    P.rect(0, 0.74, 1, 0.26, '#2a3036', 'rgb(60,90,0)');
    P.rect(0, 0.72, 1, 0.04, '#c8ccd0', M_TRIM);
    P.rect(0.49, 0, 0.02, 0.74, '#7c868e', M_TRIM);
    P.rect(0, 0, 0.012, 1, '#7c868e', M_TRIM); P.rect(0.988, 0, 0.012, 1, '#7c868e', M_TRIM);
    P.noise(4);
  },
  [T.panelWin](P) { // modern metal / fibre-cement panels with big punched window
    P.smooth(0, 0, 1, 1, 240, 8);
    P.rect(0, 0.5, 1, 0.006, '#b0b2b4', M_TRIM); P.rect(0.5, 0, 0.006, 1, '#b0b2b4', M_TRIM);
    const x = 0.12, w = 0.6, y = 0.14, h = 0.66;
    P.win(x, y, w, h, { frame: '#3a3d40', rows: 1, cols: 2, fw: 0.012, reveal: 0.035 });
    P.rect(x, y + h, w, 0.025, '#8a8e92', M_TRIM);
    P.noise(6);
  },
  [T.officeWin](P) { // limestone / stucco office: punched window with aluminium frame
    P.smooth(0, 0, 1, 1, 236);
    P.rect(0, 0.97, 1, 0.006, '#c4beb2', M_WALL);
    const x = 0.2, w = 0.6, y = 0.18, h = 0.58;
    P.win(x, y, w, h, { frame: '#6d7072', rows: 2, cols: 2, fw: 0.012, reveal: 0.03 });
    P.noise(10);
  },
  [T.garage](P) { // open parking deck: dark opening + concrete spandrel
    P.grad(0, 0, 1, 0.6, '#1a1c1e', '#3a3c3e', 'rgb(0,0,0)');
    P.rect(0, 0, 1, 0.08, '#4c4e50', 'rgb(0,0,0)'); // slab soffit
    P.shade(0, 0.08, 1, 0.06, 0.4);
    P.rect(0.0, 0, 0.06, 0.6, '#b4b2ac', 'rgb(0,200,0)'); P.rect(0.94, 0, 0.06, 0.6, '#b4b2ac', 'rgb(0,200,0)');
    P.rect(0.47, 0.12, 0.06, 0.48, '#5a5c5e', 'rgb(0,0,0)'); // far column
    P.smooth(0, 0.6, 1, 0.4, 232);
    P.rect(0, 0.6, 1, 0.012, '#8a8884', M_TRIM);
    for (let i = 0; i < 5; i++) P.shade(P.R(), 0.6, 0.015, 0.4, 0.08);
    P.noise(10);
  },
  [T.clapWin](P) { // triple-decker clapboard + white trim window
    P.rect(0, 0, 1, 1, '#f2f0ea', M_WALL);
    for (let y = 0; y < 1; y += 0.03) { P.shade(0, y + 0.024, 1, 0.006, 0.22); P.shade(0, y, 1, 0.006, 0.06, '255,255,255'); }
    const x = 0.32, w = 0.36, y = 0.2, h = 0.56;
    P.rect(x - 0.05, y - 0.05, w + 0.1, h + 0.1, '#f4f2ec', M_TRIM);
    P.win(x, y, w, h, { frame: '#f4f2ec', rows: 2, fw: 0.016, reveal: 0.01 });
    P.rect(x - 0.07, y + h + 0.05, w + 0.14, 0.025, '#f4f2ec', M_TRIM);
    P.rect(0, 0, 0.04, 1, '#f4f2ec', M_TRIM); // corner board
    P.noise(8);
  },
  [T.churchWin](P) { // stone with lancet stained-glass window
    P.stone(0, 0, 1, 1, 0.07, 0.22);
    const x = 0.34, w = 0.32, y = 0.18, h = 0.66;
    const { a, m } = P;
    const path = (c) => {
      c.beginPath(); c.moveTo(x * S, (y + h) * S); c.lineTo(x * S, (y + 0.18) * S);
      c.quadraticCurveTo(x * S, y * S, (x + w / 2) * S, (y - 0.04) * S);
      c.quadraticCurveTo((x + w) * S, y * S, (x + w) * S, (y + 0.18) * S);
      c.lineTo((x + w) * S, (y + h) * S); c.closePath();
    };
    a.strokeStyle = '#efeae0'; a.lineWidth = 6; path(a); a.stroke();
    const g = a.createLinearGradient(0, y * S, 0, (y + h) * S);
    g.addColorStop(0, '#3a2f52'); g.addColorStop(0.5, '#2b4458'); g.addColorStop(1, '#4b2c2c');
    a.fillStyle = g; path(a); a.fill();
    m.fillStyle = 'rgb(200,0,0)'; path(m); m.fill();
    for (let i = 1; i < 4; i++) P.rect(x, y + (h * i) / 4, w, 0.008, '#222', null);
    P.rect(x + w / 2 - 0.005, y, 0.01, h, '#222', null);
    P.noise(8);
  },
  [T.shopG](P) { // storefront: sign band, big glass with lit interior hints, bulkhead, piers
    P.smooth(0, 0, 1, 1, 230);
    P.rect(0, 0.04, 1, 0.16, '#2b2d30', M_TRIM); // sign fascia
    P.rect(0, 0.2, 1, 0.02, '#8d8f90', M_TRIM);
    P.grad(0.06, 0.22, 0.88, 0.62, '#2a2622', '#3e3a34', M_SHOP);
    // interior: ceiling light strip, shelving / counters / people silhouettes
    P.rect(0.08, 0.25, 0.84, 0.03, '#d8d0b8', null);
    for (let i = 0; i < 5; i++) { const x = 0.08 + P.R() * 0.7, h = 0.15 + P.R() * 0.3; P.rect(x, 0.84 - h, 0.06 + P.R() * 0.12, h, `rgb(${60 + P.R() * 70},${50 + P.R() * 60},${40 + P.R() * 50})`, null); }
    P.shade(0.06, 0.22, 0.88, 0.3, 0.18, '200,215,230');
    P.rect(0.06, 0.22, 0.88, 0.012, '#1d1f21', M_TRIM);
    P.rect(0.5 - 0.006, 0.22, 0.012, 0.62, '#1d1f21', M_TRIM);
    P.rect(0.06, 0.22, 0.012, 0.62, '#1d1f21', M_TRIM); P.rect(0.928, 0.22, 0.012, 0.62, '#1d1f21', M_TRIM);
    P.rect(0.06, 0.84, 0.88, 0.16, '#3a3c3e', M_TRIM); // bulkhead
    P.rect(0.06, 0.84, 0.88, 0.012, '#1d1f21', M_TRIM);
    P.noise(8);
  },
  [T.rowBase](P) { // rusticated brownstone/granite basement, small window
    P.stone(0, 0, 1, 1, 0.25, 0.4, 0.012);
    P.win(0.32, 0.18, 0.36, 0.5, { frame: '#e8e2d4', rows: 1, fw: 0.025, dark: 1 });
    for (let i = 0; i < 4; i++) P.rect(0.34 + i * 0.1, 0.18, 0.012, 0.5, '#1a1a1a', null); // iron grille
    P.rect(0, 0, 1, 0.05, '#ece8e0', 'rgb(0,200,0)');
    P.noise(10);
  },
  [T.rowDoor](P) { // entry: stone surround, panelled door, transom
    P.bricks(0, 0, 1, 1);
    P.rect(0.16, 0.06, 0.68, 0.94, STONE, M_TRIM);
    P.shade(0.22, 0.1, 0.56, 0.9, 0.35);
    P.win(0.26, 0.13, 0.48, 0.16, { frame: '#e9e4d8', rows: 1, cols: 3, fw: 0.015, reveal: 0.0 });
    const dc = ['#1e2a22', '#2a1a16', '#1b1f2a', '#3a2318'][Math.floor(P.R() * 4)];
    P.rect(0.26, 0.31, 0.48, 0.69, dc, M_TRIM);
    P.rect(0.495, 0.31, 0.01, 0.69, '#0d0d0d', null);
    for (const yy of [0.36, 0.62]) for (const xx of [0.29, 0.53]) P.shade(xx, yy, 0.18, 0.2, 0.25, '255,255,255');
    P.rect(0.62, 0.66, 0.03, 0.02, '#c9a646', null);
    P.noise(8);
  },
  [T.instG](P) { // institutional ground floor: stone piers, tall glass with transom
    P.stone(0, 0, 1, 1, 0.16, 0.5);
    P.win(0.14, 0.1, 0.72, 0.78, { frame: '#2f3336', rows: 3, cols: 2, fw: 0.012, reveal: 0.03, glass: M_SHOP });
    P.rect(0, 0.88, 1, 0.12, '#bfb8aa', 'rgb(0,120,0)');
    P.rect(0, 0, 1, 0.06, '#e6e0d4', 'rgb(0,120,0)');
    P.noise(8);
  },
  [T.lobbyG](P) { // modern lobby glass with visible interior
    P.grad(0, 0, 1, 1, '#3c4146', '#24282c', M_SHOP);
    P.rect(0.02, 0.1, 0.96, 0.03, '#d6d2c4', null); // ceiling lights
    P.rect(0.0, 0.86, 1, 0.14, '#5a554e', null); // floor reflection
    for (let i = 0; i < 3; i++) P.rect(0.1 + P.R() * 0.7, 0.55, 0.1 + P.R() * 0.15, 0.31, '#4a443c', null);
    P.shade(0, 0.1, 1, 0.5, 0.12, '200,215,230');
    P.rect(0, 0, 1, 0.08, '#8e979e', M_TRIM);
    P.rect(0, 0.08, 0.025, 0.92, '#8e979e', M_TRIM); P.rect(0.5, 0.08, 0.012, 0.92, '#8e979e', M_TRIM);
    P.rect(0, 0.3, 1, 0.012, '#8e979e', M_TRIM);
    P.noise(4);
  },
  [T.brickBlank](P) { P.bricks(0, 0, 1, 1, 0.032, 0.1); for (let i = 0; i < 8; i++) P.shade(P.R(), P.R(), 0.05, 0.3, 0.03); P.noise(10); },
  [T.stoneBlank](P) { P.smooth(0, 0, 1, 1, 236); P.rect(0, 0.497, 1, 0.006, '#c2bdb4', M_WALL); P.rect(0.497, 0, 0.006, 1, '#c2bdb4', M_WALL); P.noise(12); },
  [T.cornice](P) { // painted / stone cornice: crown, frieze with brackets, dentils
    P.rect(0, 0, 1, 1, '#f4f2ee', M_WALL);
    P.rect(0, 0, 1, 0.14, '#fbfaf8', M_WALL); P.shade(0, 0.14, 1, 0.06, 0.3);
    for (let x = 0; x < 1; x += 0.25) { P.rect(x + 0.08, 0.2, 0.09, 0.5, '#f8f6f2', M_WALL); P.shade(x + 0.17, 0.2, 0.03, 0.5, 0.3); }
    P.rect(0, 0.72, 1, 0.08, '#f8f6f2', M_WALL);
    for (let x = 0; x < 1; x += 0.0625) P.shade(x, 0.8, 0.03, 0.1, 0.35);
    P.shade(0, 0.9, 1, 0.1, 0.2);
    P.noise(6);
  },
  [T.roofFlat](P) { // membrane / gravel roof with seams
    P.rect(0, 0, 1, 1, '#d8d8d4', M_WALL);
    const d = P.a.getImageData(0, 0, S, S), px = d.data;
    for (let i = 0; i < px.length; i += 4) { const n = (P.R() - 0.5) * 40; px[i] += n; px[i + 1] += n; px[i + 2] += n; }
    P.a.putImageData(d, 0, 0);
    for (let x = 0; x < 1; x += 0.25) P.shade(x, 0, 0.006, 1, 0.15);
    for (let i = 0; i < 6; i++) P.shade(P.R(), P.R(), 0.2 + P.R() * 0.3, 0.1 + P.R() * 0.2, 0.06);
  },
  [T.slateDormer](P) { // mansard slate with a dormer window in the middle
    P.rect(0, 0, 1, 1, '#d0d2d6', M_WALL);
    for (let y = 0; y < 1; y += 0.05) for (let x = (y * 20) % 2 ? 0.02 : 0; x < 1; x += 0.05) { const l = 190 + P.R() * 60; P.rect(x, y, 0.046, 0.045, `rgb(${l},${l + 2},${l + 6})`, M_WALL); }
    P.rect(0.26, 0.12, 0.48, 0.76, '#ece8e0', M_TRIM);
    P.rect(0.22, 0.08, 0.56, 0.07, '#f2eee8', M_TRIM); P.shade(0.22, 0.15, 0.56, 0.03, 0.35);
    P.win(0.32, 0.2, 0.36, 0.62, { frame: '#ece8e0', rows: 2, fw: 0.02, reveal: 0.02 });
    P.noise(8);
  },
  [T.slate](P) {
    P.rect(0, 0, 1, 1, '#c8cace', M_WALL);
    for (let y = 0; y < 1; y += 0.0625) for (let x = (y * 16) % 2 ? 0.03 : 0; x < 1; x += 0.0625) { const l = 185 + P.R() * 65; P.rect(x, y, 0.058, 0.056, `rgb(${l},${l + 1},${l + 4})`, M_WALL); }
    P.noise(8);
  },
  [T.metal](P) { P.rect(0, 0, 1, 1, '#e4e6e8', M_WALL); for (let x = 0; x < 1; x += 0.1) { P.shade(x, 0, 0.02, 1, 0.18); P.shade(x + 0.03, 0, 0.02, 1, 0.08, '255,255,255'); } P.shade(0, 0.9, 1, 0.1, 0.15); P.noise(8); },
  [T.dark](P) { P.rect(0, 0, 1, 1, '#3c3a38', M_TRIM); P.noise(10); },
};

export function createAtlas() {
  const albedo = mk(ATL, ATL), mask = mk(ATL, ATL);
  const ga = albedo.getContext('2d'), gm = mask.getContext('2d');
  ga.fillStyle = '#808080'; ga.fillRect(0, 0, ATL, ATL);
  gm.fillStyle = '#000'; gm.fillRect(0, 0, ATL, ATL);
  const tiles = [];
  for (let i = 0; i < N * N; i++) {
    const c = i % N, r = Math.floor(i / N);
    const x0 = c * CELL + GUT, y0 = r * CELL + GUT;
    const P = painter(1000 + i * 7919);
    if (painters[i]) painters[i](P); else P.rect(0, 0, 1, 1, '#ff00ff', M_TRIM);
    for (const [g, src] of [[ga, P.ca], [gm, P.cm]]) {
      g.drawImage(src, x0, y0);
      // gutters: wrap-around copies so filtering across tile edges stays seamless (tiles repeat)
      g.drawImage(src, 0, 0, GUT, S, x0 + S, y0, GUT, S);
      g.drawImage(src, S - GUT, 0, GUT, S, x0 - GUT, y0, GUT, S);
      g.drawImage(g.canvas, x0 - GUT, y0, S + 2 * GUT, GUT, x0 - GUT, y0 + S, S + 2 * GUT, GUT);
      g.drawImage(g.canvas, x0 - GUT, y0 + S - GUT, S + 2 * GUT, GUT, x0 - GUT, y0 - GUT, S + 2 * GUT, GUT);
    }
    // uv rect (flipY): v measured from bottom of atlas
    tiles.push(new THREE.Vector4(x0 / ATL, 1 - (y0 + S) / ATL, S / ATL, S / ATL));
  }
  const mkTex = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    return t;
  };
  return { map: mkTex(albedo, true), mask: mkTex(mask, false), tiles, canvas: albedo };
}
