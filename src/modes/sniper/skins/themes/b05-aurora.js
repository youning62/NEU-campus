// 狙击对局 Sniper Duel — 皮肤 Skins: B05 极光 Aurora (B tier).
// Finish: a deep navy night with faint stars; aurora curtains fold diagonally through the finish: each curtain has a
// sharp lower hem and rays fading upward, green-teal near the hem (glow A) turning violet higher up (glow B); front
// curtains bright and sharp, back ones dim and tall. The whole sky drifts slowly over the metal (layer flow) while the
// two glows swell in opposite directions along the weapon, so the curtains seem to shift and layer. Handle:
// midnight blue with a few stars; guard / rings: violet-tinted chrome; trim (ring, spine, pommel): violet chrome.
// Draw: an aurora shimmer sweep, teal and violet motes drifting up and a few star glints; a soft airy chord (plus the
// tier's equip shimmer). Trail: teal -> violet, tracer teal, muzzle flash violet. Inspect: the curtains brighten in one
// wide slow swell (fx.run) and drift about three times faster (fx.inspectPulse speeds the glow clock and the drift),
// motes rise with a soft chime, then a second slow shimmer.
import { noise, pixels, grain, hex, mix, smooth, rng, dot } from '../paint.js';

const TEAL = '#2effc0', VIOLET = '#9c6bff';
const TAU = Math.PI * 2;

/**
 * curtain parameters (seeded). Front curtains (even) are bright with a sharp hem and short rays; back curtains (odd)
 * are dimmer, softer and taller, and lean violet: drawn together they layer. Folds use integer frequencies (tileable).
 */
function curtains(seed, n) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const back = i % 2 === 1;
    out.push({
      back, a0: (i + 0.15 + R() * 0.7) / n,
      A1: 0.02 + R() * 0.02, k1: 1 + Math.floor(R() * 2), p1: R() * TAU, // the big slow fold
      A2: 0.008 + R() * 0.008, k2: 3 + Math.floor(R() * 4), p2: R() * TAU, // small folds
      H: back ? 0.085 + R() * 0.04 : 0.055 + R() * 0.03, hem: back ? 0.02 : 0.008, // ray height, hem sharpness
      rk: (back ? 6 : 9) + Math.floor(R() * 5), rp: R() * TAU, // rays
      w: back ? 0.55 + R() * 0.2 : 0.85 + R() * 0.25, ek: 1 + Math.floor(R() * 2), ep: R() * TAU, // brightness along it
    });
  }
  return out;
}
/**
 * the aurora field at S x S: G (green-teal, near the hems) and B (violet, higher up), 0..1 each. Curtains run roughly
 * along the diagonal (u + v), so they read the same on blades whose length maps to either texture axis: a = u - v (+ a
 * periodic warp, so no two folds repeat) across them, b = u + v along them; every term is periodic: the tile wraps.
 */
let last = null;
function auroraField(S, drop = false) {
  if (last?.S === S) { const f = last.f; if (drop) last = null; return f; }
  const C = curtains(0xB05A, 4), ray = noise(S, rng(0xB05B), { cells: 12, oct: 2 }), soft = noise(S, rng(0xB05C), { cells: 3, oct: 3 });
  const wa = noise(S, rng(0xB05D), { cells: 3, oct: 3, warp: 0.4 });
  const N = S * S, G = new Float32Array(N), B = new Float32Array(N);
  for (let y = 0, k = 0; y < S; y++) for (let x = 0; x < S; x++, k++) {
    const u = (x + 0.5) / S, v = (y + 0.5) / S, a = u - v + (wa[k] - 0.5) * 0.15, b = u + v;
    let gs = 0, bs = 0;
    for (const c of C) {
      const base = c.a0 + c.A1 * Math.sin(TAU * c.k1 * b + c.p1) + c.A2 * Math.sin(TAU * c.k2 * b + c.p2);
      const d = ((((a - base) % 1) + 1.5) % 1) - 0.5; // -0.5 .. 0.5 across the curtain, 0 at the hem
      if (d < -0.08 || d > c.H * 4) continue;
      const rays = 0.35 + 0.65 * smooth(0.1, 0.95, 0.5 + 0.5 * Math.sin(TAU * c.rk * b + c.rp + ray[k] * 4)); // rays up the curtain
      const along = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(TAU * c.ek * b + c.ep)) ** 1.5; // each curtain brightens and fades along its length
      const h = d / c.H, e = rays * along * c.w;
      // green-teal at the hem (a sharp lower edge, fading up), violet higher up (swelling, then fading slowly)
      const gh = d < 0 ? Math.exp(-((d / c.hem) ** 2)) : Math.exp(-h * 1.6);
      const bh = d < 0 ? 0 : (h / 0.9) * Math.exp(1 - h / 0.9);
      gs += e * gh * (c.back ? 0.5 : 1); bs += e * bh * (c.back ? 0.5 : 0.35);
    }
    const s = 0.75 + 0.5 * soft[k];
    G[k] = Math.min(1, gs * s); B[k] = Math.min(1, bs * s);
  }
  const f = { G, B };
  last = drop ? null : { S, f };
  return f;
}
const NAVY0 = hex('#030713'), NAVY1 = hex('#0b1631'), TEAL_A = hex('#0f8a72'), HEM_A = hex('#5cf2c0'), VIOLET_A = hex('#4d2f9e');
function stars(g, S, seed, n, bright) {
  const Q = rng(seed), px = S / 256;
  for (let i = 0; i < n; i++) { const x = Q() * S, y = Q() * S, r = (0.35 + Q() ** 3 * 0.9) * px; dot(g, S, x, y, Math.max(0.45, r), `rgba(235,242,255,${(0.45 + Q() * 0.5).toFixed(2)})`); }
  for (let i = 0; i < bright; i++) {
    const x = Q() * S, y = Q() * S, L = (2.5 + Q() * 2) * px;
    dot(g, S, x, y, Math.max(0.6, 0.9 * px), '#ffffff');
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(0.5, 0.5 * px);
    g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke();
  }
}
function skyAlbedo(g, S, R) {
  const F = auroraField(S), n = noise(S, rng(0xB051), { cells: 3, oct: 4, warp: 0.6 });
  pixels(g, S, (x, y, k) => {
    const c = mix(NAVY0, NAVY1, n[k]);
    const t = mix(mix(c, VIOLET_A, F.B[k] * 0.3), TEAL_A, F.G[k] * 0.5);
    return mix(t, HEM_A, smooth(0.55, 1, F.G[k]) * 0.45); // the hems paler and brighter
  });
  stars(g, S, 0xB052, 130, 6);
  grain(g, S, R, 0.05, 96);
}
/** R: lacquer (slightly rougher in the curtains); G / B the two curtain glows; stars in both (a faint white twinkle) */
function skyData(g, S) {
  const F = auroraField(S, true);
  pixels(g, S, (x, y, k) => [60 + F.G[k] * 60, F.G[k] * 255, F.B[k] * 255]);
  const Q = rng(0xB052), px = S / 256;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 130; i++) { const x = Q() * S, y = Q() * S, r = (0.35 + Q() ** 3 * 0.9) * px; const a = 0.45 + Q() * 0.5; if (a > 0.75) dot(g, S, x, y, Math.max(0.45, r), 'rgb(0,90,90)'); }
  for (let i = 0; i < 6; i++) { const x = Q() * S, y = Q() * S; Q(); dot(g, S, x, y, Math.max(0.6, 0.9 * px), 'rgb(0,200,200)'); }
  g.globalCompositeOperation = 'source-over';
}
function midnightAlbedo(g, S, R) {
  const n = noise(S, rng(0xB053), { cells: 5, oct: 3 });
  pixels(g, S, (x, y, k) => mix(hex('#070b1d'), hex('#111a38'), n[k]));
  stars(g, S, 0xB054, 40, 1);
  grain(g, S, R, 0.08, 64);
}

// draw: teal -> violet motes drifting up and swirling, a few star glints; inspect: motes again and a soft chime, then
// a second slow shimmer (the curtains brighten and drift faster meanwhile: fx.run, fx.inspectPulse)
const INSPECT_T = { rifle: [0.25, 1.2], M9: [0.4, 1.4], BF: [0.3, 1.3], KB: [0.4, 1.4] };
const MOTE = { vel: { x: 0, y: 0.06, z: 0 }, spread: 0.03, swirl: 1.2, life: 1.1, lifeJ: 0.3, size: 0.009, size1: 0.018, color: '#5effd0', color2: '#a47bff', alpha: 0.55, drag: 1.2, grav: -0.04, fadeIn: 0.2 };
const STAR_GLINT = { spread: 0.04, life: 0.6, size: 0.01, size1: 0.003, color: '#ffffff', color2: '#bfe8ff', kind: 2, drag: 2.5 };

export default {
  id: 'B05', tier: 'B', zh: '极光', en: 'Aurora',
  desc: { zh: '深海军蓝夜空, 青绿到紫的极光帷幕缓缓飘移, 点点星光; 拔出时极光扫过', en: 'Deep navy night with green / teal / violet aurora curtains drifting slowly and faint stars; an aurora shimmer sweeps over it on the draw' },
  swatch: '#5ef0c8',
  layers: {
    primary: {
      albedo: skyAlbedo, data: skyData, size: 256, scale: 6,
      rough: [0.22, 0.42], metal: [0.5, 0.2], edge: ['#4f6bd8', 0.14],
      flow: { v: [0.004, 0.003, 0.005], masks: true }, // the whole sky drifts slowly (faster while inspecting)
      // A (teal, hems) drifts grip -> tip, B (violet, upper curtains) drifts tip -> grip: slow, layered
      glow: { a: TEAL, b: VIOLET, ka: 1.5, kb: 0.85, pulse: [0.55, 3.2, 0.42, -2.6], k: [0.3, 1.0, 0.25, 1.0] },
    },
    secondary: { albedo: midnightAlbedo, size: 128, scale: 8, rough: [0.45, 0.45], metal: [0.35, 0.35], edge: ['#6f7cff', 0.15] },
    accent: { albedo: '#3a3168', rough: [0.26, 0.26], metal: [0.85, 0.85], edge: ['#9a8cff', 0.25] },
    // trim: violet chrome (the karambit's ring and frame, the bayonet's spine strip and pommel), a teal rim light
    trim: { albedo: '#4b3f8c', rough: [0.2, 0.2], metal: [0.9, 0.9], edge: ['#5ef0c8', 0.22] },
  },
  fx: {
    color: TEAL, color2: VIOLET, trail: ['#3dffc8', '#a070ff'], tracer: '#5ef0d0', flash: '#b48cff',
    trailInner: 0.5, // [skins-A1, request 6] the inner edge at half strength: the streak runs teal -> violet
    inspectRun: 0.8, run: [1.2, 0.8, 2.5], inspectPulse: 2.5, // one wide slow swell; the drift runs 3x faster
    drawSound: 'B05:draw',
    draw(ctx) {
      ctx.sweep(0.9, 0.4);
      ctx.vm.stream(0.8, 34, MOTE);
      ctx.vm.along(6, STAR_GLINT);
      ctx.sound('shimmer');
    },
  },
  inspect: Object.fromEntries(Object.entries(INSPECT_T).map(([w, [a, b]]) => [w, { events: [
    [a, (ctx) => { ctx.vm.stream(0.9, 30, MOTE); ctx.sound('B05:chime'); }],
    [b, (ctx) => { ctx.sweep(0.8, 0.35); }],
  ] }])),
  registerAudio(engine, key) {
    // draw: a soft airy chord swelling in (a detuned pair per note), a breath of high air
    engine.register(key, 'B05:draw', (v) => {
      for (const [f, gn] of [[880, 0.012], [1318.5, 0.01], [1975.5, 0.008]]) { v.tone(0.02, 0.95, { type: 'triangle', f, gain: gn, attack: 0.16 }); v.tone(0.02, 0.95, { f: f * 1.004, gain: gn * 0.7, attack: 0.2 }); }
      v.noise(0, 0.8, { type: 'bandpass', f: 3200, f1: 6400, q: 1.4, gain: 0.02, attack: 0.3, curve: 'lin' });
    }, { gain: 0.8 });
    engine.register(key, 'B05:chime', (v) => { for (const [at, f] of [[0, 1760], [0.09, 2217.5], [0.18, 2637]]) v.tone(at, 0.7, { f, gain: 0.01, attack: 0.01 }); }, { gain: 0.8 });
  },
};
