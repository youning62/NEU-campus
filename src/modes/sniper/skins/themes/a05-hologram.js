// 狙击对局 Sniper Duel — 皮肤 Skins: A05 全息 Hologram (A tier), after the glass of the campus science building.
// Finish: dark glass in a diagrid of triangular panes, each pane tinted from a soft periodic rainbow field and lit at
// one edge; glowing frames (glow A cyan), fine scan lines and abstract readout bars (glow B violet, a faint flicker)
// lighting up in bands that travel along the weapon; an iridescent sheen (hue shifts with the viewing angle) and a cyan
// fresnel edge for the see-through look; smoky frosted hex-glass handle / barrel, holographic-foil fittings.
// Draw: the weapon materialises from voxels (a voxel dissolve from the grip, voxels flying in onto the surface and
// sticking, a blink and a quick scan as it locks in; a rising digital arpeggio). Attack / shot: a digital chirp, a
// glitch blink (and a holographic ring opening at the muzzle). Special inspect (every weapon, own timeline): a scan line
// runs up the weapon, three holographic rings orbit it (tilted, precessing), abstract data glyphs drift off it (marks
// only, no text), two glitches, a scan back down; one flourish per weapon (../inspect.js). Kill: the victim's spot
// turns into a standing body of voxels that dissolves from the head down behind a descending scan line, a scan ring
// sweeps out across the ground, data glyphs float up (everyone); banner with a hex-glass emblem, edge tint and a chirp
// arpeggio that gets longer with the streak (killer).
import { fill, noise, pixels, grain, hex, mix, rng } from '../paint.js';

const CYAN = '#5ff4ff', VIOLET = '#b890ff', PINK = '#ff90d8', MINT = '#8fffd6', ICE = '#e8feff';

// ---- painters ---------------------------------------------------------------------------------------------------
// The glass is a diagrid: a triangular lattice of panes (n columns x m rows per tile, m even: tileable), each pane tinted
// from a smooth, periodic hue field (a soft rainbow drifting across the weapon, not confetti) and lit brighter at its
// top edge. The same lattice feeds the albedo and the data painter.
const GRID = { n: 3, m: 4 };
/** the panes of a tile: [{ pts: [[x, y] x 3], cx, cy, up }] (x may run past S: drawn wrapped) */
const paneCache = new Map();
function panes(S) {
  if (paneCache.has(S)) return paneCache.get(S);
  const a = S / GRID.n, h = S / GRID.m, out = [];
  for (let j = 0; j < GRID.m; j++) {
    const o0 = (j % 2) * a / 2, o1 = ((j + 1) % 2) * a / 2, y0 = j * h, y1 = y0 + h;
    for (let i = -1; i <= GRID.n; i++) {
      const d = [[i * a + o0, y0], [(i + 1) * a + o0, y0], [i * a + o0 + a / 2, y1]];          // apex down
      const u = [[(i + 1) * a + o0, y0], [i * a + o1 + (o1 > o0 ? 0 : a), y1], [(i + 1) * a + o1 + (o1 > o0 ? 0 : a), y1]]; // apex up
      for (const [pts, up] of [[d, false], [u, true]]) out.push({ pts, up, cx: (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy: (pts[0][1] + pts[1][1] + pts[2][1]) / 3 });
    }
  }
  if (paneCache.size > 3) paneCache.clear();
  paneCache.set(S, out);
  return out;
}
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const tri = (g, p, ox = 0) => { g.beginPath(); g.moveTo(p.pts[0][0] + ox, p.pts[0][1]); g.lineTo(p.pts[1][0] + ox, p.pts[1][1]); g.lineTo(p.pts[2][0] + ox, p.pts[2][1]); g.closePath(); };
/** the hue field: teal -> blue -> violet -> magenta -> green, smooth and periodic over the tile */
const HUE = [hex('#22c4d8'), hex('#3f78e0'), hex('#8152e0'), hex('#c8509e'), hex('#27bf92'), hex('#22c4d8')]; // deep jewel tints
function hueAt(x, y, S) {
  const t = (0.5 + 0.3 * Math.sin((2 * Math.PI * x) / S) + 0.2 * Math.sin((2 * Math.PI * (y + x)) / S + 1.1)) * (HUE.length - 1.001);
  const j = Math.max(0, Math.min(HUE.length - 2, Math.floor(t)));
  return mix(HUE[j], HUE[j + 1], t - j);
}
function glassAlbedo(g, S, R) {
  const n = noise(S, R, { cells: 3, oct: 3 });
  pixels(g, S, (x, y, i) => mix(hex('#040d13'), hex('#0b1f2b'), n[i]));
  const lw = Math.max(1, S / 160);
  for (const p of panes(S)) for (const ox of [0, -S, S]) {
    if (p.cx + ox < -S / 2 || p.cx + ox > S * 1.5) continue;
    const c = hueAt(p.cx, p.cy, S), top = p.up ? p.pts[0][1] : p.pts[0][1], bot = p.up ? p.pts[1][1] : p.pts[2][1];
    const gr = g.createLinearGradient(0, top, 0, bot);
    gr.addColorStop(0, rgba(c, p.up ? 0.24 : 0.62)); gr.addColorStop(0.6, rgba(c, 0.22)); gr.addColorStop(1, rgba(c, p.up ? 0.56 : 0.16));
    tri(g, p, ox); g.fillStyle = gr; g.fill();
  }
  g.strokeStyle = 'rgba(150,240,255,0.42)'; g.lineWidth = lw * 0.8; g.lineJoin = 'round';
  for (const p of panes(S)) for (const ox of [0, -S, S]) { tri(g, p, ox); g.stroke(); }
  g.fillStyle = 'rgba(170,250,255,0.045)'; for (let y = 0; y < S; y += Math.max(2, S / 96)) g.fillRect(0, y, S, 1); // fine scan lines
  grain(g, S, R, 0.05, 96);
}
function glassData(g, S) {
  fill(g, S, 'rgb(215,0,0)'); // glossy glass, frames a little less glossy (R first: the glow masks are added on top)
  const lw = Math.max(1, S / 160);
  g.strokeStyle = 'rgb(120,0,0)'; g.lineWidth = lw * 2.5;
  for (const p of panes(S)) for (const ox of [0, -S, S]) { tri(g, p, ox); g.stroke(); }
  g.globalCompositeOperation = 'lighter';
  for (const [w, a] of [[lw * 2.4, 0.12], [lw * 0.9, 0.75]]) { // frames: glow A with a soft halo
    g.strokeStyle = `rgba(0,255,0,${a})`; g.lineWidth = w;
    for (const p of panes(S)) for (const ox of [0, -S, S]) { tri(g, p, ox); g.stroke(); }
  }
  const sp = Math.max(4, S / 22); // scan lines: glow B
  g.fillStyle = 'rgba(0,0,255,0.28)'; for (let y = sp / 2; y < S; y += sp) g.fillRect(0, y, S, Math.max(1, lw));
  const Rb = rng(0xb05); // abstract readouts: short bars near some lattice nodes (no text)
  for (const p of panes(S)) {
    if (Rb() > 0.3) continue;
    const L = S * (0.03 + Rb() * 0.05), y = p.cy + (p.up ? S * 0.02 : -S * 0.03);
    g.fillStyle = 'rgba(0,0,255,0.95)';
    for (const ox of [0, -S, S]) for (let k = 0; k < 3; k++) g.fillRect(p.cx - L / 2 + ox, y + k * lw * 3, L * (1 - k * 0.28), lw * 1.4);
  }
  g.globalCompositeOperation = 'source-over';
}
/** frosted hex glass: a flat-top hex grid (tileable: the grid period divides the tile) */
function hexGrid(g, S, color, lw) {
  const cols = 8, w = S / cols, r = w / Math.sqrt(3), h = r * 1.5; // pointy-top hexes, width w
  const rows = Math.round(S / h); const hh = S / rows, rr = hh / 1.5;
  g.strokeStyle = color; g.lineWidth = lw;
  for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) {
    const cx = i * w + (j % 2 ? w / 2 : 0), cy = j * hh;
    g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.stroke();
  }
}
function frostAlbedo(g, S, R) {
  const n = noise(S, R, { cells: 5, oct: 4 });
  pixels(g, S, (x, y, i) => mix(hex('#1d3644'), hex('#44697a'), n[i])); // smoky frosted glass
  hexGrid(g, S, 'rgba(190,245,255,0.5)', Math.max(1, S / 128));
  grain(g, S, R, 0.08, 64);
}
function frostData(g, S) { fill(g, S, 'rgb(90,0,0)'); hexGrid(g, S, 'rgba(0,150,0,1)', Math.max(1, S / 110)); }
/** holographic foil: a soft rainbow that drifts diagonally (hue cycles are whole numbers per tile: tileable) */
function foilAlbedo(g, S, R) {
  const n = noise(S, R, { cells: 3, oct: 3 });
  const hsl = (h, s, l) => { const k = (m) => (m + h * 12) % 12, a = s * Math.min(l, 1 - l), f = (m) => l - a * Math.max(-1, Math.min(k(m) - 3, 9 - k(m), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; };
  pixels(g, S, (x, y, i) => { const hue = ((2 * (x + y)) / S + 0.6 * n[i]) % 1; return hsl((hue + 1) % 1, 0.55, 0.66); });
  g.fillStyle = 'rgba(255,255,255,0.08)'; for (let y = 0; y < S; y += Math.max(2, S / 64)) g.fillRect(0, y, S, 1);
}
const foilData = (g, S) => { fill(g, S, 'rgb(230,0,0)'); g.fillStyle = 'rgba(0,120,0,1)'; const sp = S / 8; for (let k = 0; k < 8; k++) { g.fillRect(k * sp, 0, Math.max(1, S / 128), S); } };

// ---- effects ----------------------------------------------------------------------------------------------------
// Per weapon: the surface band in grip -> tip units (emitters), the ring radius and the points on the weapon axis the
// three inspect rings orbit (0 grip .. 1 tip), k scales particle sizes and speeds (the rifle is further away, bigger).
// The butterfly's axis runs from the hand to the blade tip the engine derives from its blade bone (it follows the
// blade through the flips): its rings sit along the blade like the M9's.
const G = {
  rifle: { band: [0, 0.98], r: 0.075, at: [0.22, 0.52, 0.84], k: 2.1 },
  M9: { band: [0.3, 1], r: 0.045, at: [0.36, 0.62, 0.88], k: 1 },
  BF: { band: [0.3, 1], r: 0.045, at: [0.4, 0.64, 0.88], k: 1 },
  KB: { band: [0.5, 1], r: 0.04, at: [0.5, 0.72, 0.92], k: 0.9 },
};
const WEAPONS = Object.keys(G);
const BASE = {
  // draw: voxels fly in onto the surface and stick while the weapon materialises, a few shed off it
  gatherVox: { gather: true, from: 0.05, fromNormal: true, arrive: 0.65, vel: { x: 0, y: 0, z: 0 }, life: 0.52, lifeJ: 0.25, size: 0.0052, size1: 0.0032, color: ICE, color2: CYAN, alpha: 0.95, kind: 5, hold: 0.65 },
  bitsOut: { vel: { x: 0, y: 0.02, z: 0 }, out: 0.07, spread: 0.03, life: 0.5, size: 0.0042, size1: 0.001, color: CYAN, color2: VIOLET, kind: 5, drag: 3 },
  // inspect: abstract data glyphs drifting off the surface, glitch voxels flickering on it
  glyphs: { vel: { x: 0, y: 0.025, z: 0 }, out: 0.04, spread: 0.016, life: 1.3, lifeJ: 0.2, size: 0.016, size1: 0.013, color: ICE, color2: VIOLET, alpha: 0.95, kind: 6, glyph: 2, drag: 0.9, fadeIn: 0.15, hold: 0.55 },
  glitchVox: { vel: { x: 0, y: 0, z: 0 }, out: 0.025, spread: 0.008, life: 0.15, lifeJ: 0.3, size: 0.0058, size1: 0.0058, color: PINK, color2: CYAN, kind: 5, drag: 8 },
  // data bits riding on the surface while the rings orbit (stuck to the animated weapon, drifting up a little)
  surfBits: { vel: { x: 0, y: 0.012, z: 0 }, stick: true, life: 0.55, lifeJ: 0.3, size: 0.0036, size1: 0.001, color: ICE, color2: CYAN, alpha: 0.9, kind: 5, fadeIn: 0.08 },
};
const scaled = (o, g) => ({
  ...o, band: g.band, size: o.size * g.k, size1: o.size1 * g.k, spread: (o.spread || 0) * g.k, out: o.out ? o.out * g.k : 0,
  from: o.from ? o.from * g.k : undefined, vel: { x: o.vel.x * g.k, y: o.vel.y * g.k, z: o.vel.z * g.k },
});
const OW = Object.fromEntries(WEAPONS.map((w) => [w, Object.fromEntries(Object.entries(BASE).map(([k, o]) => [k, scaled(o, G[w])]))]));
const optsOf = (ctx) => OW[ctx.weapon] || OW.M9;
// the three orbiting rings of a weapon (engine rings that follow the weapon: centre on its axis, axis along it, tilted
// and precessing): a solid one, a dashed one, a few long arcs; they last until the inspect's close
const RING_LOOK = [
  { k: 1.7, r0: 0.55, r1: 1, w: 0.1, color: ICE, color2: CYAN, tilt: 0.38, precess: 2.2, spin: 0, dash: 0 },
  { k: 1.5, r0: 0.7, r1: 1.25, w: 0.085, color: '#d6b8ff', color2: PINK, tilt: 0.62, precess: -1.6, spin: 2.6, dash: 22 },
  { k: 1.8, r0: 0.45, r1: 0.85, w: 0.12, color: CYAN, color2: MINT, tilt: 0.22, precess: 3.1, spin: -1.8, dash: 5 },
];
function ringSet(w, life) {
  const g = G[w];
  return RING_LOOK.map((L, i) => ({
    follow: 'weapon', at: g.at[i], radius: g.r * L.r0, radius1: g.r * L.r1, width: g.r * L.w, color: L.color, color2: L.color2, k: L.k,
    life: life - i * 0.12, tilt: L.tilt, precess: L.precess, spin: L.spin, dash: L.dash, segs: 56, fadeIn: 0.25, ease: 1,
  }));
}
const SWING_GLITCH = { keys: [[0, 0.55], [0.14, 0]] }, SHOT_GLITCH = { keys: [[0, 0.4], [0.1, 0]] };
// the draw: a voxel dissolve from the grip, whole again by 0.48 s
const DRAW_DISSOLVE = { pattern: 'voxel', keys: [[0, 1], [0.06, 0.94], [0.48, 0]], from: 'grip', edge: 0.12, soft: 0.3, color: CYAN, k: 2.6, scale: 55 };
/** the draw locks in: a blink and a quick white scan up the weapon */
const lockIn = (ctx) => { ctx.flash(0.65, 0.22); scanUp(ctx, 0.34, ICE); };
const MUZZLE_RING = { center: 'tip', axis: 'weapon', radius: 0.02, radius1: 0.1, width: 0.007, width1: 0.002, color: ICE, color2: CYAN, k: 1.4, life: 0.3, segs: 40 };
// the atlas glyphs used (abstract marks only: bars, brackets, dot grid, hatched square, diamonds, triangle)
const GLYPH_SET = [2, 3, 4, 6, 7, 1];
function glyphs(ctx, o, n, seed = 0) {
  for (let i = 0; i < n; i++) { o.glyph = GLYPH_SET[(i + seed * 3) % GLYPH_SET.length]; ctx.vm.along(1, o); }
}
function glitch(ctx, k) {
  ctx.glitch({ keys: [[0, 0.95 * k], [0.05, 0.25], [0.09, 0.85 * k], [0.16, 0.2], [0.24, 0]] });
  ctx.flash(0.55 * k, 0.1); ctx.vm.along(Math.round(12 * k), optsOf(ctx).glitchVox); ctx.sound('A05:glitch');
}
// scan band width (0..1 of the weapon): thin on the long rifle so it reads as a line, not a glow
const SCAN_W = { rifle: 0.045, M9: 0.08, BF: 0.08, KB: 0.09 };
const scanUp = (ctx, dur, color = CYAN, width = SCAN_W[ctx.weapon] || 0.08) => ctx.scan({ keys: [[0, -0.12], [dur, 1.12]], width, color, k: 2.2 });
const scanDown = (ctx, dur, color = VIOLET, width = (SCAN_W[ctx.weapon] || 0.08) * 0.8) => ctx.scan({ keys: [[0, 1.12], [dur, -0.12]], width, color, k: 2 });

// per weapon: special inspect moments in clip seconds (rifle 2.6 s; M9 3.3 s, BF 2.53 s, KB 3.0 s) and the flourish
const T = {
  rifle: { scan: 0.1, rings: 0.42, glyphs: [0.75, 1.15, 1.55], glitch: [1.05, 1.9], scan2: 1.45, close: 2.15, flourish: { t0: 0.55, t1: 1.6, angle: 0.75 } },
  M9: { scan: 0.15, rings: 0.55, glyphs: [1.0, 1.5, 2.0], glitch: [1.3, 2.6], scan2: 2.2, close: 2.85, flourish: { t0: 1.75, t1: 2.45, angle: Math.PI * 2 } },
  BF: { scan: 0.08, rings: 0.38, glyphs: [0.75, 1.15, 1.55], glitch: [1.0, 1.8], scan2: 1.45, close: 2.1, flourish: { t0: 1.95, t1: 2.45, angle: 0.8 } },
  KB: { scan: 0.12, rings: 0.48, glyphs: [0.95, 1.35, 1.75], glitch: [1.2, 2.2], scan2: 1.7, close: 2.5, flourish: { t0: 0.8, t1: 1.6, angle: Math.PI * 2 } },
};
const inspectEvents = (w) => {
  const s = T[w], o = OW[w], rs = ringSet(w, s.close - s.rings + 0.15);
  return [
    [s.scan, (ctx) => { scanUp(ctx, 0.7); ctx.sound('A05:scan'); }],
    [s.rings, (ctx) => { for (const r of rs) ctx.vm.ring(r); ctx.vm.stream(s.close - s.rings, 26, o.surfBits); ctx.sound('A05:rings'); }],
    ...s.glyphs.map((t, k) => [t, (ctx) => { glyphs(ctx, o.glyphs, 7, k); ctx.sound('A05:data'); }]),
    ...s.glitch.map((t, k) => [t, (ctx) => glitch(ctx, k ? 1.15 : 0.8)]),
    [s.scan2, (ctx) => { scanDown(ctx, 0.5); ctx.sound('A05:scan'); }],
    [s.close, (ctx) => { ctx.vm.along(18, o.bitsOut); ctx.flash(0.5, 0.25); ctx.sound('A05:close'); }],
  ].sort((a, b) => a[0] - b[0]);
};

// ---- kill (world, everyone): the victim's spot turns into a standing body of voxels that dissolves from the head
// down behind a descending scan line, a scan ring sweeps out across the ground, data glyphs float up ----------------
const K = {
  voxA: { pos: null, vel: { x: 0, y: 0.05, z: 0 }, spread: 0.05, life: 1.55, lifeJ: 0.12, size: 0.15, size1: 0.09, color: ICE, color2: CYAN, alpha: 0.95, kind: 5, grav: -0.7, drag: 0.6, hold: 0.55, fadeIn: 0.04 },
  voxN: { pos: null, vel: { x: 0, y: 0.04, z: 0 }, spread: 0.04, life: 1.5, lifeJ: 0.12, size: 0.16, size1: 0.1, color: '#1aa0b4', color2: '#46309a', alpha: 0.8, kind: 5, blend: 'normal', grav: -0.6, drag: 0.6, hold: 0.55, fadeIn: 0.04 },
  glyph: { pos: null, vel: { x: 0, y: 0.75, z: 0 }, spread: 0.3, life: 1.5, lifeJ: 0.2, size: 0.2, size1: 0.15, color: ICE, color2: VIOLET, alpha: 0.9, kind: 6, drag: 0.7, jitter: 0.3, fadeIn: 0.15, hold: 0.5 },
  pillar: { pos: null, vel: { x: 0, y: 0.6, z: 0 }, life: 0.36, lifeJ: 0.1, size: 0.4, size1: 0.14, color: '#ffffff', color2: CYAN, alpha: 0.7, kind: 0, drag: 2 },
  scanRing: { pos: null, lift: 0.03, radius: 0.35, radius1: 4.4, width: 0.24, width1: 0.06, color: ICE, color2: CYAN, k: 1.35, life: 0.95, minPx: 2 },
  dashRing: { pos: null, lift: 0.04, radius: 0.25, radius1: 2.3, width: 0.1, color: VIOLET, color2: PINK, k: 1.1, life: 1.2, dash: 20, spin: 1.2, segs: 64, minPx: 1.5 },
  scanLine: { center: null, axis: 'up', radius: 0.42, width: 0.05, color: CYAN, color2: ICE, k: 1.5, life: 0.85, ease: 0, fadeIn: 0.04, minPx: 2 },
};
const BODY = { feet: 0, height: 1.85, facing: null, order: 'down' };
// the kill reads at every range: finer at arm's length (a knife kill), bigger from 14 m on (2x at 34 m); the base
// values are kept and the option objects rescaled per kill (no allocation)
const K0 = Object.fromEntries(Object.entries(K).map(([k, o]) => [k, { ...o }]));
function killScale(ctx, pos) {
  const e = ctx.world.eye?.(); if (!e) return 1;
  const d = Math.hypot(e.x - pos.x, e.y - pos.y, e.z - pos.z);
  return d < 6 ? Math.max(0.35, d / 6) : 1 + Math.min(1, Math.max(0, (d - 14) / 20));
}
function rescale(s) {
  const sv = Math.min(1, 0.55 + 0.45 * s), sr = Math.min(1.7, Math.max(0.7, s));
  for (const k in K) {
    const o = K[k], b = K0[k];
    if (b.size !== undefined) { o.size = b.size * s; o.size1 = b.size1 * s; }
    if (b.spread !== undefined) o.spread = b.spread * sv;
    if (b.radius !== undefined) { o.radius = b.radius * sr; if (b.radius1 !== undefined) o.radius1 = b.radius1 * sr; o.width = b.width * sr; if (b.width1 !== undefined) o.width1 = b.width1 * sr; }
  }
}
// the descending scan line's centre (pooled: no closure per kill)
const LINES = Array.from({ length: 4 }, () => { const L = { x: 0, y: 0, z: 0, h: 1.85, life: 0.85 }; L.fn = (out, t) => out.set(L.x, L.y + L.h * Math.max(0, 1 - t / L.life), L.z); return L; });
let lineI = 0;
const _bp = { x: 0, y: 0, z: 0 };

// ---- the emblem: a hex frame of glass with a honeycomb inside, rainbow sheen, scan lines, a glint -----------------
function emblem(g, S) {
  g.save(); g.translate(S / 2, S / 2);
  const hexPath = (r, rot = 0) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + (i * Math.PI) / 3; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  const R0 = S * 0.47;
  hexPath(R0, Math.PI / 6);
  const bg = g.createLinearGradient(-R0, -R0, R0, R0); bg.addColorStop(0, '#0a2030'); bg.addColorStop(1, '#05101a');
  g.fillStyle = bg; g.fill();
  const rim = g.createLinearGradient(-R0, -R0, R0, R0);
  [[0, CYAN], [0.35, VIOLET], [0.65, PINK], [1, MINT]].forEach(([t, c]) => rim.addColorStop(t, c));
  g.lineWidth = S * 0.045; g.strokeStyle = rim; g.stroke();
  // honeycomb of seven glass cells
  const r = S * 0.11, d = r * Math.sqrt(3) * 1.04;
  const cells = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3 + Math.PI / 6) * d, Math.sin((i * Math.PI) / 3 + Math.PI / 6) * d])];
  cells.forEach(([x, y], i) => {
    g.save(); g.translate(x, y); hexPath(r * 0.92, Math.PI / 6);
    const c = i === 0 ? ICE : [CYAN, VIOLET, PINK, MINT, '#9fc8ff', CYAN][i - 1];
    const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, c); gr.addColorStop(1, i === 0 ? CYAN : 'rgba(10,32,48,0.9)');
    g.globalAlpha = i === 0 ? 1 : 0.75; g.fillStyle = gr; g.fill(); g.globalAlpha = 1;
    g.lineWidth = S * 0.014; g.strokeStyle = 'rgba(220,255,255,0.9)'; g.stroke();
    g.restore();
  });
  // scan lines and a diagonal glint, clipped to the frame
  hexPath(R0 * 0.93, Math.PI / 6); g.save(); g.clip();
  g.fillStyle = 'rgba(200,250,255,0.12)'; for (let y = -R0; y < R0; y += S * 0.035) g.fillRect(-R0, y, R0 * 2, S * 0.012);
  g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(-R0 * 0.2, -R0); g.lineTo(R0 * 0.15, -R0); g.lineTo(-R0 * 0.35, R0); g.lineTo(-R0 * 0.7, R0); g.fill();
  g.restore(); g.restore();
}

export default {
  id: 'A05', tier: 'A', zh: '全息', en: 'Hologram',
  desc: { zh: '灵感来自校园科学楼的玻璃幕墙: 深色玻璃面板, 发光窗框与扫描线, 柔和彩虹光泽; 拔出时由体素凝聚成形; 特殊检视: 全息光环环绕, 扫描线扫过, 短暂故障闪烁, 抽象数据符号飘散', en: 'After the glass of the campus science building: dark glass panes, glowing mullions and scan lines, a soft rainbow sheen; materialises from voxels on draw; special inspect: holographic rings orbit, a scan line sweeps, brief glitches, abstract data glyphs drift' },
  swatch: '#5ff4ff',
  layers: {
    primary: {
      albedo: glassAlbedo, data: glassData,
      scale: 6.5, rough: [0.5, 0.2], metal: [0.1, 0.35], edge: ['#7ff6ff', 0.2],
      glow: { a: CYAN, b: VIOLET, ka: 1.5, kb: 2.2, pulse: [1.4, 4, 3.2, 10], k: [0.2, 0.85, 0.0, 0.9], flicker: [0, 0, 0.3, 7] },
      sheen: { k: 0.34, scale: 1.3, drift: 0.06, pos: 0.8, sat: 0.75, power: 1.6 },
    },
    secondary: {
      albedo: frostAlbedo, data: frostData,
      size: 128, scale: 7, rough: [0.55, 0.3], metal: [0.1, 0.2], edge: ['#9ff4ff', 0.22], sheen: { k: 0.2, scale: 1, drift: 0.05, pos: 0.6, sat: 0.6 },
      glow: { a: CYAN, b: VIOLET, ka: 1.2, kb: 1, pulse: [1.4, 4, 1, 0], k: [0.2, 0.8, 0, 0] },
    },
    accent: {
      albedo: foilAlbedo, data: foilData, size: 128, scale: 6, rough: [0.4, 0.14], metal: [0.6, 0.85], edge: ['#ffd1f0', 0.3],
      glow: { a: ICE, b: VIOLET, ka: 0.8, kb: 1, pulse: [2, 6, 1, 0], k: [0.1, 0.7, 0, 0] },
    },
    trim: { albedo: '#a8d8e6', rough: [0.22, 0.22], metal: [0.7, 0.7], edge: ['#7ff6ff', 0.3] },
  },
  fx: {
    color: CYAN, color2: '#d9b8ff', trail: [CYAN, PINK], tracer: '#8ff7ff', flash: '#bff8ff', inspectRun: 0.7,
    // draw: the weapon materialises from voxels (a voxel dissolve from the grip, voxels flying in onto the surface and
    // sticking), then locks in with a blink and a quick scan
    draw(ctx) {
      const o = optsOf(ctx);
      ctx.dissolve(DRAW_DISSOLVE);
      ctx.after(0.47, lockIn);
      ctx.vm.stream(0.4, 110, o.gatherVox);
      ctx.vm.along(8, o.bitsOut);
      ctx.sound('A05:draw');
    },
    attack: 'A05:swing', shot: 'A05:shot',
    attackFx(ctx) { ctx.glitch(SWING_GLITCH); ctx.vm.along(6, optsOf(ctx).bitsOut); },
    // a holographic ring opens at the muzzle, the rifle glitches for a blink
    shotFx(ctx) {
      ctx.vm.ring(MUZZLE_RING);
      ctx.glitch(SHOT_GLITCH);
    },
  },
  inspect: Object.fromEntries(WEAPONS.map((w) => [w, { events: inspectEvents(w), flourish: T[w].flourish }])),
  kill: {
    banner: { zh: '全息', en: 'HOLOGRAM', color: CYAN, emblem },
    /** world effect at the victim, seen by everyone: a standing body of voxels dissolving from the head down behind a
     *  descending scan line, a scan ring sweeping out across the ground, a flash pillar, data glyphs floating up;
     *  scaled by the viewer's distance */
    world(ctx, pos, dir) {
      const c = ctx.world, feet = c.ground(pos), s = killScale(ctx, pos);
      rescale(s);
      BODY.feet = feet; BODY.facing = dir;
      K.voxN.pos = pos; c.body(K.voxN, 34, BODY); // normal-blended: the body reads on the sky and on bright walls
      K.voxA.pos = pos; c.body(K.voxA, s < 0.6 ? 90 : 64, BODY); // finer voxels at arm's length: more of them
      K.scanRing.pos = pos; K.scanRing.lift = feet - pos.y + 0.03; c.ring(K.scanRing);
      K.dashRing.pos = pos; K.dashRing.lift = feet - pos.y + 0.045; c.ring(K.dashRing);
      const L = LINES[(lineI = (lineI + 1) % LINES.length)]; L.x = pos.x; L.y = feet + 0.05; L.z = pos.z; L.h = BODY.height; L.life = K.scanLine.life;
      K.scanLine.center = L.fn; c.ring(K.scanLine);
      const pl = K.pillar; pl.pos = _bp; _bp.x = pos.x; _bp.z = pos.z;
      for (let i = 0; i < 9; i++) { _bp.y = feet + 0.1 + i * 0.22; c.emit(pl, 1); }
      _bp.y = pos.y + 0.2; K.glyph.pos = _bp; for (let i = 0; i < 8; i++) { K.glyph.glyph = GLYPH_SET[i % GLYPH_SET.length]; c.emit(K.glyph, 1); }
    },
    sound: 'A05:kill', // killer only; p.streak = 1 .. 5+
  },
  registerAudio(engine, key) {
    const blip = (v, at, f, dur, g, type = 'sine') => v.tone(at, dur, { type, f, gain: g, attack: 0.002 });
    const chirp = (v, at, f0, f1, dur, g) => v.tone(at, dur, { f: f0, f1, gain: g, attack: 0.003 });
    const NOTES = [1046.5, 1318.5, 1568, 2093, 2637, 3136, 4186]; // C6 E6 G6 C7 E7 G7 C8
    engine.register(key, 'A05:draw', (v) => { // materialise: a quick rising arpeggio over a filtered sweep, a lock blip
      v.noise(0, 0.42, { type: 'bandpass', f: 900, f1: 6500, q: 3, gain: 0.035, attack: 0.05 });
      [0, 1, 2, 3].forEach((k) => { blip(v, 0.03 + k * 0.055, NOTES[k] * 0.5, 0.09, 0.028); blip(v, 0.03 + k * 0.055, NOTES[k], 0.07, 0.012, 'triangle'); });
      chirp(v, 0.27, 1800, 3600, 0.12, 0.022);
      v.click(0.27, { f: 6000, q: 2, gain: 0.08 });
    }, { gain: 1.3 });
    engine.register(key, 'A05:swing', (v) => { chirp(v, 0.02, 1100, 3200, 0.07, 0.026); blip(v, 0.06, 2637, 0.05, 0.01, 'triangle'); }, { gain: 0.8 });
    engine.register(key, 'A05:shot', (v) => { chirp(v, 0.01, 3100, 900, 0.12, 0.028); blip(v, 0.13, 1568, 0.06, 0.012, 'triangle'); blip(v, 0.2, 1568, 0.05, 0.006, 'triangle'); }, { gain: 0.8 });
    engine.register(key, 'A05:scan', (v) => {
      v.noise(0, 0.5, { type: 'bandpass', f: 1200, f1: 5200, q: 6, gain: 0.04, attack: 0.08, curve: 'lin' });
      chirp(v, 0, 700, 1400, 0.5, 0.012);
    });
    engine.register(key, 'A05:rings', (v) => { // a soft detuned chord swelling in
      for (const [f, gn] of [[523.25, 0.014], [784, 0.011], [1046.5, 0.0085], [1568, 0.0055]]) { v.tone(0, 1.3, { f, gain: gn, attack: 0.35 }); v.tone(0, 1.3, { f: f * 1.004, gain: gn * 0.7, attack: 0.4 }); }
    });
    engine.register(key, 'A05:data', (v) => { for (let k = 0; k < 4; k++) blip(v, k * 0.045 + v.rand() * 0.02, NOTES[Math.floor(v.rand() * 5)] * 1.5, 0.03, 0.016, 'triangle'); });
    engine.register(key, 'A05:glitch', (v) => { // a stutter: short square grains and noise grains
      for (let k = 0; k < 6; k++) { const at = k * 0.018; blip(v, at, 300 + v.rand() * 2400, 0.012, 0.012, 'square'); v.noise(at, 0.01, { type: 'bandpass', f: 2000 + v.rand() * 5000, q: 2, gain: 0.05 }); }
    }, { gain: 0.8 });
    engine.register(key, 'A05:close', (v) => { [3, 2, 1, 0].forEach((k, j) => blip(v, j * 0.05, NOTES[k], 0.08, 0.02)); v.noise(0, 0.25, { type: 'bandpass', f: 5000, f1: 1500, q: 3, gain: 0.025 }); });
    // kill: a chirp arpeggio up the C major triad, 2 + streak notes (3 .. 7), each note a quick upward chirp with an
    // octave-down triangle, over a soft "bloop" (deeper from 3 on); 5+: a rising sweep and a sub. Peak under the shot.
    engine.register(key, 'A05:kill', (v, p) => {
      const n = Math.max(1, Math.min(5, p.streak | 0)), notes = 2 + n, st = 0.058;
      for (let k = 0; k < notes; k++) { const f = NOTES[k]; chirp(v, k * st, f * 0.82, f, 0.11, 0.06); blip(v, k * st, f * 0.5, 0.09, 0.024, 'triangle'); }
      v.bank(notes * st, { fs: [NOTES[notes - 1] * 1.5, NOTES[notes - 1] * 2], q: 30, gain: 0.03, decay: 0.5 });
      if (n >= 3) v.tone(0, 0.25, { f: 440, f1: 180, gain: 0.06 }); else v.tone(0, 0.2, { f: 660, f1: 330, gain: 0.035 });
      if (n >= 5) { v.noise(0.05, 0.6, { type: 'bandpass', f: 1500, f1: 9000, q: 4, gain: 0.03, attack: 0.1 }); v.tone(0, 0.3, { f: 110, f1: 55, gain: 0.07 }); }
    }, { gain: 0.9 });
  },
};
