// 狙击对局 Sniper Duel — 皮肤 Skins: A03 星海 Stellar Tide (A tier).
// Finish: deep space inside the metal: a violet / teal nebula seen through a glossy surface with parallax (the
// `space` layer: a deep copy of the nebula drifting slowly, twinkling stars on three depths), faint cyan tide lines
// whose glow rolls from the grip to the tip, a few bright warm stars that twinkle; silver trim, pale rim. Draw: the
// weapon fades in from stars (a star-pattern dissolve from the grip while stardust flies onto the surface). Attack /
// shot: a soft chime and a puff of stardust. Special inspect (every weapon, own timeline): a shimmer, then the
// weapon breaks up into glowing star specks (a star-pattern dissolve held part way, so it keeps moving as a shape of
// stars while the hand keeps the grip; bright stars settle on it from the tip back), a constellation draws itself
// over it, then it re-forms as stardust flies back in; one flourish per weapon (../inspect.js). Kill (everyone): the victim's spot collapses into a small star (stars
// stream in from the body's outline into a dark point, a ring closes) that flares and scatters stardust, with a tide
// ring rolling over the ground; banner with a constellation-and-tide emblem, edge tint and rising chimes with one more
// voice per streak step (killer).
import { noise, pixels, grain, brushed, hex, mix, smooth, rng, fill, glowLine, wrap } from '../paint.js';

const STAR = '#ffffff', PALE = '#cfe0ff', BLUE = '#8fb8ff', TIDE = '#7fe0ff', VIOLET = '#8a6cff', WARM = '#fff1d6';

// ---- painters ---------------------------------------------------------------------------------------------------
// bright stars and tide lines come from fixed seeds, so the albedo and the data painter of a layer (whose own R
// differ) put them in the same places
const brightCache = new Map();
function brightStars(S, seed, n) {
  const key = `${seed}:${S}`;
  if (!brightCache.has(key)) { const R = rng(seed); brightCache.set(key, Array.from({ length: n }, () => [R() * S, R() * S, 0.6 + R() * 0.8, R()])); }
  return brightCache.get(key);
}
function tideLines(S, seed, n) { // gentle waves across the tile, whole periods so they tile
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const y0 = ((i + 0.2 + R() * 0.6) / n) * S, a1 = S * (0.02 + R() * 0.025), a2 = S * 0.008 * R(), k1 = 1 + Math.floor(R() * 2), k2 = 3 + Math.floor(R() * 2), p1 = R() * 6.28, p2 = R() * 6.28, pts = [];
    for (let j = 0; j <= 96; j++) { const x = (j / 96) * S, t = (x / S) * Math.PI * 2; pts.push([x, y0 + Math.sin(t * k1 + p1) * a1 + Math.sin(t * k2 + p2) * a2]); }
    out.push(pts);
  }
  return out;
}
const SP0 = hex('#04050d'), SP1 = hex('#0e1238'), NV = hex('#3b2b8c'), NT = hex('#1b6896'), NM = hex('#b25cab'), NC = hex('#eadcff');
/** the nebula: dark space, violet and teal clouds, magenta where they meet, a pale core; tiny painted stars */
function nebula(g, S, R, dim = 1, seed = 0xa0301) {
  const n1 = noise(S, R, { cells: 2, oct: 5, warp: 0.9 }), n2 = noise(S, R, { cells: 3, oct: 4, warp: 0.6 }), n3 = noise(S, R, { cells: 5, oct: 3 });
  pixels(g, S, (x, y, i) => {
    const a = smooth(0.42, 0.82, n1[i]), b = smooth(0.5, 0.88, n2[i]);
    let c = mix(SP0, SP1, smooth(0.3, 0.75, n3[i]));
    c = mix(c, NV, a * 0.85); c = mix(c, NT, b * 0.7); c = mix(c, NM, a * b * 0.85); c = mix(c, NC, (a * b) ** 3 * 0.55);
    return [c[0] * dim, c[1] * dim, c[2] * dim];
  });
  const k = S / 256;
  for (let i = 0; i < 380; i++) { // far stars
    const x = R() * S, y = R() * S, r = (0.25 + R() ** 3 * 0.75) * k, c = R();
    g.globalAlpha = 0.35 + R() * 0.6; g.fillStyle = c < 0.7 ? '#ffffff' : c < 0.88 ? '#cfe0ff' : '#ffe6c4';
    wrap(S, x, y, r, (ox, oy) => { g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill(); });
  }
  g.globalAlpha = 1;
  for (const [x, y, s] of brightStars(S, seed, 12)) { // bright stars with a soft glow (they twinkle: data B)
    const r = s * 2.6 * k;
    wrap(S, x, y, r * 3, (ox, oy) => {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r * 3); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.18, 'rgba(230,236,255,0.6)'); gr.addColorStop(1, 'rgba(160,180,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r * 3, 0, Math.PI * 2); g.fill();
    });
  }
  grain(g, S, R, 0.05, 96);
}
function nebulaData(g, S, R, { tide = 0, seed = 0xa0301, tseed = 0xa0311, w = 1 } = {}) { // R gloss wear, G tide lines, B bright stars
  const n = noise(S, R, { cells: 4, oct: 3 });
  pixels(g, S, (x, y, i) => [60 + n[i] * 90, 0, 0]);
  g.globalCompositeOperation = 'lighter';
  if (tide) for (const p of tideLines(S, tseed, tide)) glowLine(g, S, p, '#00ff00', w, 3);
  const k = S / 256;
  for (const [x, y, s] of brightStars(S, seed, 12)) {
    const r = s * 3.2 * k;
    wrap(S, x, y, r, (ox, oy) => { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, 'rgba(0,0,255,1)'); gr.addColorStop(1, 'rgba(0,0,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill(); });
  }
  g.globalCompositeOperation = 'source-over';
}
/** a star flare (atlas sprite): a hot core, a soft halo and four long + four short spikes; white on transparent */
function starFlare(g, S) {
  const c = S / 2;
  const gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.09, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.26, 'rgba(210,222,255,0.45)'); gr.addColorStop(0.6, 'rgba(170,185,255,0.1)'); gr.addColorStop(1, 'rgba(160,180,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) {
    const L = (i % 2 ? 0.32 : 0.5) * S, w = (i % 2 ? 0.022 : 0.036) * S;
    g.save(); g.translate(c, c); g.rotate((i * Math.PI) / 4);
    const lg = g.createLinearGradient(0, 0, L, 0); lg.addColorStop(0, 'rgba(255,255,255,0.95)'); lg.addColorStop(1, 'rgba(200,215,255,0)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(0, -w); g.lineTo(L, 0); g.lineTo(0, w); g.closePath(); g.fill();
    g.restore();
  }
}

// ---- special inspect ----------------------------------------------------------------------------------------------
// per weapon, in inspect clip seconds (rifle: SNIPER.inspectDur 2.6 s; knives: their inspect clip): shimmer, vanish
// [start, end] (it breaks up into star specks), the constellation, re-form [start, end]; u0: the back end (stock /
// pommel) on the grip -> tip line, su0: where the settling stars stop (the rifle: short of the stock, which is next to
// the camera); k: particle size scale; scale: star-speck cells per metre (x 0.45 on the rifle, whose texture scale is
// converted: 260 there is ~117 cells / m), so the specks come out ~3 px at the weapon's usual distance; n: settling
// stars per band. Flourish: the rifle rolls and the M9 / karambit turn while they are made of stars; the butterfly
// rolls once it has re-formed.
const T = {
  rifle: { shimmer: 0.05, vanish: [0.3, 0.78], stars: 0.84, reform: [1.55, 2.05], u0: -0.42, su0: -0.12, k: 1.5, scale: 260, n: 12, draw: 220, flourish: { t0: 0.85, t1: 1.6, angle: 0.75 } },
  M9: { shimmer: 0.1, vanish: [0.5, 1.0], stars: 1.06, reform: [1.9, 2.45], u0: -0.28, su0: -0.28, k: 1, scale: 150, n: 14, draw: 110, flourish: { t0: 1.15, t1: 1.85, angle: Math.PI * 2 } },
  BF: { shimmer: 0.05, vanish: [0.25, 0.72], stars: 0.78, reform: [1.45, 1.95], u0: -0.3, su0: -0.3, k: 1, scale: 150, n: 14, draw: 110, flourish: { t0: 1.95, t1: 2.45, angle: 0.8 } },
  KB: { shimmer: 0.1, vanish: [0.35, 0.82], stars: 0.88, reform: [1.7, 2.2], u0: -0.25, su0: -0.25, k: 1, scale: 150, n: 14, draw: 110, flourish: { t0: 0.9, t1: 1.62, angle: Math.PI * 2 } },
};
const DISSOLVE = { pattern: 'stars', color: PALE, k: 3, edge: 0.12, scale: 55, keys: null, from: 'grip' }; // the draw
// the special inspect's star state: the same star pattern with no sweep, held at HOLD, so what is left is small star
// cores all over the weapon (about a quarter of the cells keep a speck ~0.45 cell wide); the engine lights the cores
// still standing whole, so they read as solid star specks
const HOLD = 0.62;
const SPECKS = { pattern: 'stars', color: PALE, k: 2.6, edge: 0.2, scale: 150, keys: null };
const STUCK = { kind: 4, stick: true, out: 0.012, drag: 2.2, size: 0.0032, size1: 0.0026, life: 1, lifeJ: 0.08, fadeIn: 0.06, hold: 0.82, color: STAR, color2: '#b9c8ff', band: null };
const DUST = { kind: 0, out: 0.05, swirl: 1.2, drag: 1.3, size: 0.004, size1: 0.001, life: 1.1, color: PALE, color2: VIOLET, band: null };
const GATHER = { kind: 4, size: 0.005, size1: 0.003, life: 0.6, lifeJ: 0.15, from: 0.08, arrive: 0.62, color: STAR, color2: BLUE };
const SPARKLE = { kind: 2, size: 0.012, size1: 0.003, out: 0.08, life: 0.5, drag: 2.5, color: STAR, color2: PALE };
const NODE = { anchor: null, kind: 4, size: 0.01, size1: 0.008, life: 1, lifeJ: 0, fadeIn: 0.12, hold: 0.7, color: STAR, color2: PALE };
const sized = (o, k) => { o.size = o._s0 * k; o.size1 = o._s1 * k; return o; };
for (const o of [STUCK, DUST, GATHER, SPARKLE, NODE]) { o._s0 = o.size; o._s1 = o.size1; }

function vanish(ctx, w) {
  const t = T[w], dur = t.vanish[1] - t.vanish[0], stay = t.reform[1] - t.vanish[0];
  SPECKS.keys = [[0, 0], [dur, HOLD]]; SPECKS.scale = t.scale;
  ctx.dissolve(SPECKS);
  for (let i = 0; i < 6; i++) ctx.after((dur * i) / 6, (x) => { // bright stars settle on it, tip -> back end
    const hi = 1.02 - ((1.02 - t.su0) * i) / 6, lo = 1.02 - ((1.02 - t.su0) * (i + 1)) / 6;
    STUCK.band = [lo - 0.03, hi + 0.03]; STUCK.life = stay - (dur * i) / 6 + 0.05; sized(STUCK, t.k);
    x.vm.along(t.n, STUCK);
    DUST.band = STUCK.band; sized(DUST, t.k); x.vm.along(6, DUST);
  });
  ctx.sound('A03:dissolve');
}
function constellation(ctx, w) { // lines between a few points of the (invisible) weapon, a star on each
  const t = T[w], us = [t.u0 * 0.6, 0.18, 0.45, 0.72, 1.0], nodes = [], branch = [];
  for (const u of us) { const sp = ctx.vm.surface([u - 0.06, u + 0.06]); if (sp) nodes.push({ obj: sp.obj, x: sp.x, y: sp.y, z: sp.z }); }
  for (const u of [0.45, 0.6]) { const sp = ctx.vm.surface([u - 0.05, u + 0.05]); if (sp) branch.push({ obj: sp.obj, x: sp.x, y: sp.y, z: sp.z }); }
  const life = t.reform[0] - t.stars + 0.25, wd = 0.0012 * t.k;
  if (nodes.length >= 2) ctx.vm.bolt({ path: nodes, jag: 0, fork: 0, segs: 4 * (nodes.length - 1), life, width: wd, minPx: 1.5, color: PALE, color2: '#6f8fff', k: 0.8, flicker: 9, attack: 0.25, fade: 0.6 });
  if (branch.length === 2 && nodes.length >= 3) ctx.vm.bolt({ path: [nodes[2], branch[1], branch[0]], jag: 0, fork: 0, segs: 8, life, width: wd, minPx: 1.5, color: PALE, color2: '#6f8fff', k: 0.7, flicker: 9, attack: 0.35, fade: 0.6 });
  NODE.life = life; sized(NODE, t.k);
  for (const a of nodes.concat(branch)) { NODE.anchor = a; ctx.vm.emit(NODE, 1); }
  ctx.sound('A03:hum');
}
function reform(ctx, w) {
  const t = T[w], dur = t.reform[1] - t.reform[0];
  SPECKS.keys = [[0, HOLD], [dur, 0]]; SPECKS.scale = t.scale;
  ctx.dissolve(SPECKS); // the specks grow back into the whole weapon as the stardust flies in
  GATHER.life = dur + 0.05; sized(GATHER, t.k); ctx.vm.gather(w === 'rifle' ? 70 : 48, GATHER);
  ctx.after(dur, (x) => {
    sized(SPARKLE, t.k); x.vm.along(18, SPARKLE); x.flash(0.3, 0.3);
    x.vm.ring({ follow: 'weapon', at: 0.45, radius: 0.045 * t.k, radius1: 0.075 * t.k, width: 0.0018 * t.k, width1: 0.0006, life: 0.55, tilt: 0.25, dash: 0, color: PALE, color2: VIOLET });
    x.sound('A03:chime');
  });
  ctx.sound('A03:reform');
}
const inspectEvents = (w) => [
  [T[w].shimmer, (ctx) => { ctx.sweep(0.5, w === 'rifle' ? 0.24 : 0.45); /* a soft shimmer: stronger washes the rifle silver */ sized(SPARKLE, T[w].k); ctx.vm.along(14, SPARKLE); ctx.sound('A03:shimmer'); }],
  [T[w].vanish[0], (ctx) => vanish(ctx, w)],
  [T[w].stars, (ctx) => constellation(ctx, w)],
  [T[w].reform[0], (ctx) => reform(ctx, w)],
];

// ---- the kill: collapse into a star, flare, stardust, a tide ring -------------------------------------------------
// per kill state from a small ring (a double kill keeps both collapses in their places)
const KR = Array.from({ length: 4 }, () => ({ feet: { x: 0, y: 0, z: 0 }, c: { x: 0, y: 0, z: 0 }, near: 1, nf: 1, np: 1, d: 10 }));
let kri = 0;
const vec = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
const KP = { x: 0, y: 0, z: 0 };
const KIN = { kind: 4, toward: null, arrive: 1, size: 0.09, size1: 0.025, life: 0.42, lifeJ: 0.12, fadeIn: 0.05, color: PALE, color2: STAR };
const KDUST = { kind: 0, pos: KP, toward: null, arrive: 1, size: 0.07, size1: 0.02, life: 0.4, lifeJ: 0.15, fadeIn: 0.08, alpha: 0.9, color: BLUE, color2: STAR };
const KVOID = { kind: 0, pos: null, size: 1.5, size1: 0.35, life: 0.46, lifeJ: 0, fadeIn: 0.12, hold: 0.7, alpha: 0.8, color: '#0a0720' };
const KBURST = { kind: 4, pos: null, spread: 3.0, size: 0.11, size1: 0.03, life: 1.5, lifeJ: 0.3, drag: 1.8, grav: 0.3, color: STAR, color2: BLUE };
const KSPARK = { kind: 2, pos: null, spread: 2.2, size: 0.17, size1: 0.04, life: 0.9, drag: 2.2, color: STAR, color2: '#c9a6ff' };
const KLEFT = { kind: 4, pos: null, spread: 0.9, size: 0.07, size1: 0.05, life: 2.6, lifeJ: 0.3, drag: 1.2, grav: -0.06, fadeIn: 0.2, hold: 0.5, jitter: 0.4, color: WARM, color2: BLUE };
const KFLARE = { key: 'A03:flare', draw: starFlare, pos: null, size: 3, size1: 1, life: 0.55, fadeIn: 0.01, color: STAR };
const KS = {}; // per kill: copies scaled to the distance
// sizes (and widths) by k, spreads by k2 (particle sizes grow faster with distance than radii: a star must stay a
// few pixels wide at 30-40 m, while the burst should not spread over half the street)
const scaled = (name, base, k, k2 = k) => {
  const o = Object.assign(KS[name] || (KS[name] = {}), base);
  for (const f of ['size', 'size1']) if (base[f] != null) o[f] = base[f] * k;
  for (const f of ['spread', 'jitter']) if (base[f] != null) o[f] = base[f] * k2;
  return o;
};

// ---- banner emblem: a constellation over a curling tide, on a deep-space disc ------------------------------------
function emblem(g, S) {
  g.save(); g.translate(S / 2, S / 2);
  const gr = g.createRadialGradient(-S * 0.1, -S * 0.14, S * 0.02, 0, 0, S * 0.48); gr.addColorStop(0, '#3b2f8e'); gr.addColorStop(0.55, '#151b4a'); gr.addColorStop(1, '#05060f');
  g.beginPath(); g.arc(0, 0, S * 0.46, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  const R = rng(0xa03e); g.fillStyle = '#ffffff';
  for (let i = 0; i < 34; i++) { g.globalAlpha = 0.3 + R() * 0.6; g.beginPath(); g.arc((R() - 0.5) * S * 0.9, (R() - 0.5) * S * 0.9, Math.max(0.5, S * 0.006 * (0.5 + R())), 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  for (const [y, c0, c1, a] of [[0.2, '#2a4fb0', '#143070', 0.9], [0.27, '#7fe0ff', '#2a6fc8', 1]]) { // the tide: two curling bands
    const lg = g.createLinearGradient(0, S * (y - 0.08), 0, S * 0.5); lg.addColorStop(0, c0); lg.addColorStop(1, c1);
    g.globalAlpha = a; g.fillStyle = lg; g.beginPath(); g.moveTo(-S * 0.5, S * (y + 0.06));
    g.bezierCurveTo(-S * 0.28, S * (y - 0.06), -S * 0.08, S * (y + 0.1), S * 0.12, S * (y - 0.02));
    g.bezierCurveTo(S * 0.24, S * (y - 0.09), S * 0.36, S * (y - 0.02), S * 0.3, S * (y + 0.04));
    g.bezierCurveTo(S * 0.26, S * (y + 0.01), S * 0.2, S * (y + 0.02), S * 0.22, S * (y + 0.06));
    g.lineTo(S * 0.5, S * (y + 0.04)); g.lineTo(S * 0.5, S * 0.5); g.lineTo(-S * 0.5, S * 0.5); g.closePath(); g.fill();
  }
  g.globalAlpha = 1; g.restore();
  g.lineWidth = S * 0.04; g.strokeStyle = BLUE; g.beginPath(); g.arc(0, 0, S * 0.46, 0, Math.PI * 2); g.stroke();
  const P = [[-0.28, 0.02], [-0.15, -0.15], [0.0, -0.08], [0.12, -0.27], [0.27, -0.13], [0.11, 0.05]]; // our own constellation
  g.strokeStyle = 'rgba(207,224,255,0.75)'; g.lineWidth = Math.max(1, S * 0.013);
  g.beginPath(); P.slice(0, 5).forEach(([x, y], i) => (i ? g.lineTo(S * x, S * y) : g.moveTo(S * x, S * y))); g.moveTo(S * P[2][0], S * P[2][1]); g.lineTo(S * P[5][0], S * P[5][1]); g.stroke();
  P.forEach(([x, y], i) => { // four-point stars at the nodes, the brightest at the top
    const r = S * (i === 3 ? 0.075 : 0.045);
    g.save(); g.translate(S * x, S * y); g.shadowColor = PALE; g.shadowBlur = S * 0.05; g.fillStyle = i === 3 ? WARM : STAR;
    g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, rr = k % 2 ? r * 0.28 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
  });
  g.restore();
}

export default {
  id: 'A03', tier: 'A', zh: '星海', en: 'Stellar Tide',
  desc: { zh: '金属里是深邃星空: 星云缓缓流动, 星光随视角视差闪烁; 拔出时由星光凝成; 特殊检视: 武器化作星辰再重新凝聚', en: 'Deep space inside the metal: a slow nebula and stars with parallax; the weapon forms out of stars on draw; special inspect: it dissolves into stars and re-forms' },
  swatch: '#2b2f86',
  layers: {
    primary: {
      albedo: (g, S, R) => nebula(g, S, R),
      data: (g, S, R) => nebulaData(g, S, R, { tide: 3, w: Math.max(1, S / 240) }),
      scale: 3.2, rough: [0.2, 0.34], metal: [0.15, 0.4], edge: ['#9fb8ff', 0.4],
      space: { depth: 0.05, mix: 0.85, glow: 0.35, stars: 95, starK: 2.6, starSize: 0.12, twinkle: 2.2, layers: 3, star: '#bcd4ff' },
      flow: [0.004, 0.0015, 0.002],
      glow: { a: TIDE, b: WARM, ka: 1.3, kb: 2.2, pulse: [1.1, 6.5, 2.4, 0], k: [0.12, 1.0, 0.35, 1.2] },
    },
    secondary: {
      albedo: (g, S, R) => nebula(g, S, R, 0.55, 0xa0302),
      data: (g, S, R) => nebulaData(g, S, R, { seed: 0xa0302 }),
      size: 256, scale: 5, rough: [0.3, 0.4], metal: [0.2, 0.35],
      space: { depth: 0.035, mix: 0.8, glow: 0.2, stars: 70, starK: 2, starSize: 0.11, twinkle: 2, layers: 2, star: '#bcd4ff' },
      flow: [0.003, 0.001, 0],
      glow: { a: TIDE, b: WARM, ka: 0.8, kb: 1.6, pulse: [1.1, 6.5, 2.4, 0], k: [0.1, 0.6, 0.3, 1.0] },
    },
    accent: { albedo: (g, S, R) => { fill(g, S, '#8e9bc6'); brushed(g, S, R, 60, '#ffffff', 0.09); grain(g, S, R, 0.08, 48); }, size: 128, scale: 9, rough: [0.26, 0.26], metal: [0.9, 0.9], edge: ['#cfe0ff', 0.35] },
    trim: { albedo: '#e6eaf6', rough: [0.18, 0.18], metal: [0.95, 0.95], edge: ['#ffffff', 0.3] },
  },
  fx: {
    color: BLUE, color2: STAR, trail: ['#9fb8ff', '#ffffff'], tracer: '#b8c8ff', flash: '#dfe6ff',
    run: [1.4, 0.9, 3], // inspect run band: one wide slow swell
    // draw: the weapon forms from stars (from the grip), stardust flies onto it
    draw(ctx) {
      const w = ctx.weapon, k = T[w]?.k ?? 1;
      DISSOLVE.keys = [[0, 1], [0.08, 1], [0.5, 0]]; DISSOLVE.scale = T[w]?.draw ?? 110;
      ctx.dissolve(DISSOLVE);
      GATHER.life = 0.6; sized(GATHER, k); ctx.vm.gather(w === 'rifle' ? 64 : 44, GATHER);
      ctx.after(0.46, (x) => { sized(SPARKLE, k); x.vm.along(12, SPARKLE); x.flash(0.3, 0.28); });
      ctx.sound('A03:draw');
    },
    attack: 'A03:swing', shot: 'A03:shot',
    attackFx(ctx, { heavy }) { // stardust off the edge on the hit
      ctx.after(heavy ? 0.32 : 0.09, (x) => x.vm.along(heavy ? 14 : 9, { kind: 4, size: 0.0042, size1: 0.001, out: 0.18, band: [0.5, 1.05], life: 0.5, drag: 2.5, color: STAR, color2: BLUE }));
    },
    shotFx(ctx) {
      ctx.vm.emit({ pos: ctx.vm.at('tip'), kind: 4, spread: 0.45, size: 0.007, size1: 0.002, life: 0.55, drag: 3, color: STAR, color2: BLUE }, 12);
      ctx.vm.ring({ center: 'tip', axis: 'camera', radius: 0.012, radius1: 0.07, width: 0.003, width1: 0.0008, life: 0.32, color: PALE, color2: VIOLET });
    },
  },
  inspect: Object.fromEntries(Object.keys(T).map((w) => [w, { events: inspectEvents(w), flourish: T[w].flourish }])),
  kill: {
    banner: { zh: '星海', en: 'STELLAR TIDE', color: BLUE, emblem },
    /** world effect at the victim, seen by everyone: the collapse into a star, the flare, stardust, the tide ring */
    world(ctx, pos, dir) {
      const c = ctx.world, gy = c.ground(pos), fy = Math.abs(gy - (pos.y - 0.95)) < 0.8 ? gy : pos.y - 0.95, e = c.eye();
      const k = KR[kri = (kri + 1) % KR.length];
      vec(k.feet, pos.x, fy, pos.z); vec(k.c, pos.x, pos.y + 0.1, pos.z);
      // near: smaller close up (the victim fills the view); far: bigger from 10-14 m on, so it still reads at 30-40 m
      // (n: radii and spreads; np: particle sizes and line widths)
      k.d = Math.hypot(e.x - pos.x, e.y - pos.y, e.z - pos.z); k.near = Math.min(1, Math.max(0.25, k.d / 6));
      const n = (k.nf = k.near * Math.min(2.3, Math.max(1, k.d / 14))), np = (k.np = k.near * Math.min(3.2, Math.max(1, k.d / 10)));
      scaled('in', KIN, np).toward = k.c;
      c.body(KS.in, 70, { feet: k.feet, facing: dir, height: 1.8 }); // the outline streams into the point
      scaled('dust', KDUST, np).toward = k.c;
      for (let i = 0; i < 26; i++) { // and dust from all round it
        const a = Math.random() * Math.PI * 2, b = (Math.random() - 0.3) * 1.2, r = (1.0 + Math.random() * 0.8) * n;
        vec(KP, k.c.x + Math.cos(a) * Math.cos(b) * r, k.c.y + Math.sin(b) * r, k.c.z + Math.sin(a) * Math.cos(b) * r);
        c.emit(KS.dust, 1);
      }
      scaled('void', KVOID, k.near).pos = k.c; c.emitSolid(KS.void, 1); // a dark point the stars fall into (never a big dark blot far away)
      c.ring({ center: k.c, axis: 'camera', radius: 1.35 * n, radius1: 0.04, width: 0.07 * np, width1: 0.02 * np, life: 0.42, ease: 0, minPx: 2.5, color: BLUE, color2: STAR });
      ctx.after(0.42, (x) => { // the star flares and scatters
        const w = x.world, n = k.nf, np = k.np, fs = Math.min(8, Math.max(0.35, k.d * 0.26)); // flare: ~0.5 m close up, 4 m at 16 m, 8 m from 31 m
        scaled('flare', KFLARE, fs / 3).pos = k.c; w.sprite(KS.flare);
        Object.assign(scaled('core', KFLARE, fs / 7), { pos: k.c, life: 1.6, fadeIn: 0.02, hold: 0.3, color: '#dfe8ff' }); w.sprite(KS.core);
        w.ring({ center: k.c, axis: 'camera', radius: 0.1, radius1: 2.6 * n, width: 0.08 * np, width1: 0.01, life: 0.6, minPx: 2, color: STAR, color2: VIOLET });
        w.ring({ pos: k.feet, r0: 0.3 * n, r1: 3.6 * n, width: 0.22 * np, width1: 0.04, life: 1.1, color: TIDE, color2: '#3a2a86', k: 0.9 }); // the tide on the ground
        scaled('burst', KBURST, np, n).pos = k.c; w.emit(KS.burst, 50);
        scaled('spark', KSPARK, np, n).pos = k.c; w.emit(KS.spark, 18);
        scaled('left', KLEFT, np, n).pos = k.c; w.emit(KS.left, 22); // twinkling remnants drifting up
      });
    },
    // killer only: rising chimes, one more voice per streak step (the voice reads p.streak); 5+: a warm swell too
    sound: (streak, { play }) => { if (streak >= 5) play('A03:swell'); return 'A03:kill'; },
  },
  registerAudio(engine, key) {
    // D major pentatonic, high register: a star chime is a sine with a soft octave and twelfth, a slow-beating twin
    const L = [1174.66, 1318.51, 1479.98, 1760, 1975.53, 2349.32, 2637.02, 2959.96, 3520, 3951.07, 4698.64];
    const chime = (v, at, f, g, dur = 1.0) => {
      v.tone(at, dur, { f, gain: g, attack: 0.004 }); v.tone(at, dur * 0.9, { f: f * 1.0035, gain: g * 0.45, attack: 0.004 });
      v.tone(at, dur * 0.55, { f: f * 2, gain: g * 0.2, attack: 0.003 }); v.tone(at, dur * 0.3, { f: f * 3.01, gain: g * 0.07, attack: 0.002 });
    };
    const dust = (v, at, dur, g = 0.02) => v.noise(at, dur, { type: 'bandpass', f: 6500, f1: 10500, q: 1.6, gain: g, attack: dur * 0.4, curve: 'lin' });
    const glitter = (v, n, at, span, g) => { for (let i = 0; i < n; i++) v.tone(at + v.rand() * span, 0.12 + v.rand() * 0.1, { f: L[5 + Math.floor(v.rand() * 6)], gain: g * (0.5 + v.rand() * 0.5), attack: 0.002 }); };
    engine.register(key, 'A03:draw', (v) => {
      [880, 1174.66, 1479.98, 1760].forEach((f, i) => chime(v, 0.02 + i * 0.075, f, 0.016, 0.8));
      dust(v, 0, 0.55, 0.016); glitter(v, 5, 0.25, 0.3, 0.006);
    }, { gain: 0.9 });
    engine.register(key, 'A03:swing', (v) => {
      chime(v, 0.02, 1479.98, 0.008, 0.45); chime(v, 0.07, 1760, 0.007, 0.5);
      v.noise(0, 0.16, { type: 'bandpass', f: 3200, f1: 7000, q: 1.2, gain: 0.03, attack: 0.03 });
    }, { gain: 0.8 });
    engine.register(key, 'A03:shot', (v) => { chime(v, 0.01, 2349.32, 0.013, 0.9); chime(v, 0.04, 3520, 0.0065, 0.7); dust(v, 0.02, 0.45, 0.01); }, { gain: 0.85 });
    engine.register(key, 'A03:shimmer', (v) => { glitter(v, 7, 0, 0.5, 0.011); dust(v, 0, 0.6, 0.018); }, { gain: 0.85 });
    engine.register(key, 'A03:dissolve', (v) => { // a falling glass arpeggio and a breath of dust
      [3520, 2959.96, 2637.02, 2349.32, 1975.53, 1760].forEach((f, i) => chime(v, i * 0.07, f, 0.013, 0.6));
      dust(v, 0, 0.7, 0.024); glitter(v, 6, 0.1, 0.5, 0.006);
    }, { gain: 0.85 });
    engine.register(key, 'A03:hum', (v) => { // a soft space pad while it is made of stars
      for (const [f, g] of [[293.66, 0.018], [440, 0.014], [587.33, 0.008]]) { v.tone(0, 1.1, { f, gain: g, attack: 0.35, curve: 'lin' }); v.tone(0, 1.1, { f: f * 1.004, gain: g * 0.6, attack: 0.4, curve: 'lin' }); }
      glitter(v, 4, 0.2, 0.7, 0.006);
    }, { gain: 0.85 });
    engine.register(key, 'A03:reform', (v) => { // a rising arpeggio as the stars fly back
      [1760, 1975.53, 2349.32, 2637.02, 2959.96, 3520].forEach((f, i) => chime(v, i * 0.075, f, 0.012, 0.55));
      v.noise(0, 0.5, { type: 'bandpass', f: 4000, f1: 9000, q: 1.5, gain: 0.02, attack: 0.4, curve: 'lin' });
    }, { gain: 0.85 });
    engine.register(key, 'A03:chime', (v) => { chime(v, 0, 1174.66, 0.017, 1.1); chime(v, 0.012, 1760, 0.013, 1.0); chime(v, 0.024, 2349.32, 0.0085, 0.9); }, { gain: 0.85 });
    // kill: an arpeggio of streak + 1 chimes (2 .. 6), starting one scale step higher per streak step, a little louder
    // and the last one longer each step; stardust; 2+: a soft low fifth under it that grows; 3+: an octave sparkle;
    // 5+: a warm low swell (own voice, 'A03:swell'). Streak 1 sits at the reference theme's kill level, 5 about 4 dB up.
    engine.register(key, 'A03:kill', (v, p) => {
      const n = Math.max(1, Math.min(5, p.streak | 0)), voices = n + 1, g0 = 0.024 + 0.003 * n;
      for (let i = 0; i < voices; i++) { const f = L[Math.min(L.length - 1, n - 1 + i * 2 - (i > 2 ? 1 : 0))]; chime(v, i * 0.068, f, g0 - i * 0.002, i === voices - 1 ? 1.15 + 0.15 * n : 0.9); }
      dust(v, 0.02, 0.6 + 0.08 * n, 0.018);
      if (n >= 2) for (const [f, g] of [[587.33, 0.006], [880, 0.005]]) v.tone(0.03, 0.7 + 0.15 * n, { f, gain: g * (n - 1), attack: 0.06 });
      if (n >= 3) glitter(v, 4 + n, voices * 0.068, 0.5, 0.009);
    }, { gain: 0.9 });
    engine.register(key, 'A03:swell', (v) => {
      for (const [f, g] of [[146.83, 0.026], [220, 0.021], [293.66, 0.015], [369.99, 0.009]]) { v.tone(0, 1.5, { f, gain: g, attack: 0.18, curve: 'lin' }); v.tone(0, 1.5, { f: f * 1.005, gain: g * 0.5, attack: 0.25, curve: 'lin' }); }
    }, { gain: 0.85 });
  },
};
