// 狙击对局 Sniper Duel — 皮肤 Skins: A04 熔炉 Foundry (A tier).
// Finish: dark pattern-forged iron (folded wavy layers, hammer dents, forge scale) with molten weld seams: glow A ember
// orange along the seams, glow B a white-yellow core inside them, both pulsing in waves that crawl from the grip to the
// tip. Blackened knurled steel, bronze fittings, heat-tinted steel trim. Draw: spark showers thrown off the guard /
// receiver while the weapon comes up, the blade / barrel glowing as if fresh from the forge and cooling, embers; a
// forge "whoomp", a bright shing and crackle. Attack / shot: a hot metallic ring with a sizzle, sparks off the edge /
// muzzle, the muzzle glowing dull red after the shot. Special inspect (every weapon, own timeline): the metal heats from
// the tip back along the blade / barrel, dull red -> orange -> white (engine heat ramp with a front), sparks pop off it,
// then a quench: the tip goes dark at once, steam bursts with a hiss and water spray, and the metal cools back to iron;
// one flourish per weapon (../inspect.js). Kill: a molten splash at the victim, sparks that bounce off the ground, a
// glowing pool and a heat ring across the ground, embers, then steam (everyone); banner with an anvil-and-forge emblem,
// edge tint and an anvil clang whose pitch and hiss grow with the streak (killer).
import { noise, pixels, grain, brushed, hex, mix, smooth, wrap, rng } from '../paint.js';
import { ring as metalRing } from '../../knives/foley/kit.js';

const EMBER = '#ff5a14', MOLTEN = '#ffc04a', SPARK = '#ffe9b0';
const IRON = [hex('#1f2125'), hex('#3a3d43'), hex('#5c6068'), hex('#80858e')];

// ---- painters ---------------------------------------------------------------------------------------------------
// The forged field is shared by the albedo and the data painter of a layer (their seeds differ), so it comes from a
// fixed seed and is kept for the one S it was made for (the data painter runs right after the albedo).
let forgeCache = null;
function forgeField(S) {
  if (forgeCache?.S === S) return forgeCache;
  const R = rng(0x4f04), w1 = noise(S, R, { cells: 2, oct: 3 }), w2 = noise(S, R, { cells: 5, oct: 2 }), seg = noise(S, R, { cells: 4, oct: 3 });
  const N = 8, ph = new Float32Array(S * S); // layer phase: 8 diagonal folds per tile (integer: tileable), warped
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) ph[i] = (N * (x + y)) / S + 2.4 * (w1[i] - 0.5) + 0.7 * (w2[i] - 0.5);
  forgeCache = { S, ph, seg };
  return forgeCache;
}
const fr = (x) => x - Math.floor(x);
/** seam strength at pixel i: glow halo (m) and the thin hot core (c); every fourth fold line is a weld seam, broken up */
function seamAt(F, i) {
  const d = Math.abs(fr(F.ph[i] / 4) - 0.5), on = smooth(0.34, 0.56, F.seg[i]);
  return [Math.exp(-((d / 0.02) ** 2)) * on, Math.exp(-((d / 0.0075) ** 2)) * on];
}
/** hammer dents: soft round marks, lit from the top left (wrapped) */
function dents(g, S, R, n) {
  for (let i = 0; i < n; i++) {
    const x = R() * S, y = R() * S, r = S * (0.012 + R() * 0.03);
    wrap(S, x, y, r, (ox, oy) => {
      const gr = g.createRadialGradient(x + ox - r * 0.3, y + oy - r * 0.3, r * 0.1, x + ox, y + oy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.07)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
    });
  }
}
function forgedAlbedo(g, S, R) {
  const F = forgeField(S), n = noise(S, R, { cells: 6, oct: 4 });
  pixels(g, S, (x, y, i) => {
    const p = F.ph[i], fold = 0.5 + 0.5 * Math.sin(2 * Math.PI * p), fine = 0.5 + 0.5 * Math.sin(6 * Math.PI * p + 1.3);
    const k = Math.min(1, 0.1 + 0.56 * smooth(0.1, 0.9, fold) * (0.6 + 0.4 * n[i]) + 0.2 * fine * fold);
    let c = k < 0.34 ? mix(IRON[0], IRON[1], k / 0.34) : k < 0.72 ? mix(IRON[1], IRON[2], (k - 0.34) / 0.38) : mix(IRON[2], IRON[3], (k - 0.72) / 0.28);
    const [m, core] = seamAt(F, i);
    c = mix(c, [46, 12, 5], Math.min(1, m * 1.1)); // the seam reads dark red even when the glow is low
    return mix(c, [150, 58, 18], core * 0.85);
  });
  dents(g, S, R, 46);
  g.globalAlpha = 0.35; for (let i = 0; i < 140; i++) { g.fillStyle = R() < 0.5 ? '#1a2030' : '#0b0c0e'; const x = R() * S, y = R() * S, s = S * (0.004 + R() * 0.01); g.fillRect(x, y, s * 1.6, s); } // forge scale
  g.globalAlpha = 1;
  grain(g, S, R, 0.1, 96);
}
function forgedData(g, S, R) {
  const F = forgeField(S), n = noise(S, R, { cells: 6, oct: 3 });
  pixels(g, S, (x, y, i) => {
    const fold = 0.5 + 0.5 * Math.sin(2 * Math.PI * F.ph[i]), [m, core] = seamAt(F, i);
    return [(0.25 + 0.5 * fold * (0.6 + 0.4 * n[i])) * 255, Math.min(1, m * 1.15) * 255, core * 255];
  });
}
/** blackened steel grip: diagonal knurl (spacing divides S: tileable) + a few ember specks (glow A) */
function knurlAlbedo(g, S, R) {
  const n = noise(S, R, { cells: 5, oct: 3 }), sp = S / 32;
  pixels(g, S, (x, y, i) => {
    const a = ((x + y) % sp) / sp, b = ((x - y + S * 4) % sp) / sp, ridge = Math.min(Math.abs(a - 0.5), Math.abs(b - 0.5)) * 2;
    return mix(hex('#15161a'), hex('#4a4d55'), 0.2 + 0.6 * smooth(0.2, 0.9, ridge) * (0.6 + 0.4 * n[i]));
  });
  grain(g, S, R, 0.12, 64);
}
function knurlData(g, S, R) {
  const n = noise(S, R, { cells: 5, oct: 3 });
  pixels(g, S, (x, y, i) => [60 + n[i] * 80, 0, 0]);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const x = R() * S, y = R() * S, r = S * (0.006 + R() * 0.008); wrap(S, x, y, r * 3, (ox, oy) => { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r * 3); gr.addColorStop(0, 'rgba(0,255,0,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - r * 3, y + oy - r * 3, r * 6, r * 6); }); }
  g.globalCompositeOperation = 'source-over';
}
function bronzeAlbedo(g, S, R) {
  const n = noise(S, R, { cells: 4, oct: 4, warp: 0.4 }), f = noise(S, R, { cells: 24, oct: 2 });
  pixels(g, S, (x, y, i) => { const v = n[i] * 0.8 + f[i] * 0.2; return v < 0.5 ? mix(hex('#3a2412'), hex('#8a5a2c'), v / 0.5) : mix(hex('#8a5a2c'), hex('#d09a58'), (v - 0.5) / 0.5); });
  brushed(g, S, R, 60, '#ffe2b0', 0.05);
  grain(g, S, R, 0.12, 64);
}
const bronzeData = (g, S, R) => { const n = noise(S, R, { cells: 4, oct: 3 }); pixels(g, S, (x, y, i) => [n[i] * 255, 0, 0]); };
function temperAlbedo(g, S, R) { // bright hammered steel with a faint straw -> violet -> blue temper tint
  const n = noise(S, R, { cells: 3, oct: 4, warp: 0.5 });
  const tint = [hex('#d9bf86'), hex('#b98a6a'), hex('#8c7aa8'), hex('#7f9cc8'), hex('#c7ccd3')];
  pixels(g, S, (x, y, i) => { const v = n[i] * (tint.length - 1), j = Math.min(tint.length - 2, Math.floor(v)); return mix(hex('#c9cdd3'), mix(tint[j], tint[j + 1], v - j), 0.55); });
  dents(g, S, R, 20);
  brushed(g, S, R, 50, '#ffffff', 0.07);
}

// ---- effects ----------------------------------------------------------------------------------------------------
// Per weapon: the blade / barrel band in grip -> tip units (surface emitters), the guard / receiver point on the axis,
// how far the heat reaches back from the tip and its soft edge (0..1 of the weapon's length, the blade / barrel only),
// measured on the viewmodels; k scales particle sizes and speeds (the rifle is further away and bigger). The butterfly
// (the owner's GLB) has no tip socket of its own: the engine derives one from its blade bone, so its axis runs from
// the hand to the blade tip and follows the blade through the flips (blade about u 0.3 .. 1, handles down to -0.45).
const G = {
  rifle: { band: [0.3, 0.98], guard: 0.16, reach: 0.56, soft: 0.3, k: 2.1, draw: [0.06, 0.16, 0.28, 0.4] },
  M9: { band: [0.32, 1], guard: 0.29, reach: 0.64, soft: 0.32, k: 1, draw: [0, 0.1, 0.22, 0.36] },
  BF: { band: [0.32, 1], guard: 0.3, reach: 0.5, soft: 0.24, k: 1, draw: [0.2, 0.3, 0.42, 0.55] },
  KB: { band: [0.6, 1], guard: 0.58, reach: 0.46, soft: 0.24, k: 0.9, draw: [0.1, 0.22, 0.36, 0.52] },
};
const WEAPONS = Object.keys(G);
const PEAK = 0.75; // the heat level at the quench (with the bias: white at the tip)
const DRAW_N = [14, 12, 10, 7]; // sparks per draw burst (times per weapon: G.draw)
// option objects are made once per weapon and reused (emit reads them, never keeps them)
const BASE = {
  // draw: streak sparks thrown off the guard / receiver, a few fat sparkles, embers lifting off the metal
  drawSparks: { vel: { x: 0, y: 0.75, z: 0 }, spread: 1.05, life: 0.42, lifeJ: 0.4, size: 0.003, size1: 0.0014, color: '#fff1c4', color2: '#ff6a10', kind: 8, grav: 4.2, drag: 2.3, stretch: 0.032 },
  drawFat: { vel: { x: 0, y: 0.5, z: 0 }, spread: 0.6, life: 0.55, size: 0.0036, size1: 0.001, color: SPARK, color2: '#ff3a0a', kind: 0, grav: 3, drag: 2 },
  embers: { vel: { x: 0, y: 0.06, z: 0 }, out: 0.03, spread: 0.025, life: 0.8, size: 0.0042, size1: 0.001, color: MOLTEN, color2: '#ff2a0a', alpha: 0.9, kind: 0, drag: 1.1 },
  // inspect: sparks popping off the hot metal, embers rising, steam and water spray at the quench
  sparks: { vel: { x: 0, y: 0.3, z: 0 }, out: 0.75, spread: 0.35, life: 0.42, lifeJ: 0.4, size: 0.0029, size1: 0.0013, color: '#ffeab0', color2: '#ff5a0a', kind: 8, grav: 3.6, drag: 2.2, stretch: 0.028 },
  hotEmbers: { vel: { x: 0, y: 0.1, z: 0 }, out: 0.04, spread: 0.03, life: 0.75, size: 0.0038, size1: 0.001, color: '#ffb050', color2: '#ff1a00', alpha: 0.85, kind: 0, drag: 1 },
  // steam: soft billows (kind 9 cloud), normal-blended so they read white on the sky and on bright walls; gone about
  // 1.8 s after the quench (viewmodel particles ride with the view, so steam must not hang into the next action)
  steam: { vel: { x: 0, y: 0.16, z: 0 }, out: 0.1, spread: 0.05, life: 1.1, lifeJ: 0.2, size: 0.03, size1: 0.11, color: '#f3f6f8', color2: '#c3cbd2', alpha: 0.42, kind: 9, blend: 'normal', drag: 1.5, fadeIn: 0.12 },
  steamHot: { vel: { x: 0, y: 0.12, z: 0 }, out: 0.08, spread: 0.04, life: 0.45, size: 0.02, size1: 0.05, color: '#ffc890', color2: '#5a2a10', alpha: 0.5, kind: 0, drag: 2, fadeIn: 0.04 },
  spray: { vel: { x: 0, y: 0.35, z: 0 }, out: 0.55, spread: 0.3, life: 0.36, lifeJ: 0.3, size: 0.0016, size1: 0.0008, color: '#ffffff', color2: '#a8dcff', kind: 8, grav: 5, drag: 1.8, stretch: 0.025 },
  // attack / shot: a few sparks off the edge / the muzzle
  edgeSparks: { vel: { x: 0, y: 0.2, z: 0 }, out: 0.5, spread: 0.3, life: 0.3, lifeJ: 0.3, size: 0.0018, size1: 0.0008, color: '#fff3d0', color2: '#ff7a1a', kind: 8, grav: 3, drag: 2.5, stretch: 0.03 },
  muzzleSparks: { vel: { x: 0, y: 0.25, z: 0 }, spread: 0.5, life: 0.35, lifeJ: 0.3, size: 0.0022, size1: 0.001, color: '#fff3d0', color2: '#ff6a10', kind: 8, grav: 3.5, drag: 2.2, stretch: 0.03 },
};
const scaled = (o, g) => ({
  ...o, band: g.band, size: o.size * g.k, size1: o.size1 * g.k, spread: (o.spread || 0) * g.k, grav: (o.grav || 0) * g.k,
  out: o.out ? o.out * g.k : 0, vel: { x: o.vel.x * g.k, y: o.vel.y * g.k, z: o.vel.z * g.k },
});
const OW = Object.fromEntries(WEAPONS.map((w) => [w, Object.fromEntries(Object.entries(BASE).map(([k, o]) => [k, scaled(o, G[w])]))]));
const optsOf = (ctx) => OW[ctx.weapon] || OW.M9;
const geoOf = (ctx) => G[ctx.weapon] || G.M9;
/** a spark burst from the guard / receiver */
function guardBurst(ctx, n) {
  const o = optsOf(ctx), p = ctx.vm.at(geoOf(ctx).guard);
  o.drawSparks.pos = p; ctx.vm.emit(o.drawSparks, n);
  o.drawFat.pos = ctx.vm.at(geoOf(ctx).guard); ctx.vm.emit(o.drawFat, Math.ceil(n / 4));
}
const BURST_FN = DRAW_N.map((n) => (c) => guardBurst(c, n)); // the later draw bursts (ctx.after): made once, no closure per draw
/** the draw: the blade / barrel glows as if fresh from the forge and cools (options made once per weapon). The
 *  karambit glows through its spin draw too: the engine's axis now rides on the knife (ENGINE_REQUESTS_A2.md #10) */
const GLOW = Object.fromEntries(WEAPONS.map((w) => {
  const g = G[w];
  return [w, { keys: [[0, 0.46], [0.1, 0.44], [0.65, 0]], frontKeys: [[0, g.reach], [0.7, g.reach]], from: 'tip', front: g.soft, bias: 0.3 }];
}));
function drawGlow(ctx) { ctx.heat(GLOW[ctx.weapon] || GLOW.M9); }
/** the rifle shot: the muzzle end glows dull red and cools in 1.4 s */
const SHOT_HEAT = { keys: [[0, 0.46], [0.1, 0.42], [1.4, 0]], frontKeys: [[0, 0.3], [1.4, 0.3]], from: 'tip', front: 0.26, bias: 0.6 };
/** the heat ramp (engine material track): the hot zone grows from the tip back along the blade / barrel while the
 *  level climbs dull red -> orange -> yellow, white at the tip by the quench, and holds until the quench replaces it */
function heatUp(ctx, w, rise, hold) {
  const g = G[w], end = rise + hold + 0.6;
  const keys = [[0, 0], [rise * 0.5, 0.36], [rise, 0.6], [rise + hold, PEAK], [end, PEAK]];
  // bias: hotter towards the tip (white there, yellow -> orange -> red towards the guard)
  ctx.heat({ keys, frontKeys: [[0, 0], [rise, g.reach], [end, g.reach]], from: 'tip', front: g.soft, bias: 0.6 });
}
/** the quench: the tip goes dark at once (bias: the back of the hot zone stays hotter), everything cools back to iron */
function quench(ctx, w, cool) {
  const g = G[w], o = OW[w];
  const keys = [[0, PEAK], [0.07, PEAK * 0.9], [cool * 0.5, PEAK * 0.4], [cool, 0]];
  ctx.heat({ keys, frontKeys: [[0, g.reach], [cool, g.reach]], from: 'tip', front: g.soft, bias: -0.9 });
  ctx.vm.along(14, o.steamHot);
  ctx.vm.along(12, o.steam);
  ctx.vm.stream(0.7, 26, o.steam);
  ctx.vm.along(18, o.spray);
  ctx.sound('A04:quench');
}

// per weapon: special inspect moments in clip seconds (rifle: SNIPER.inspectDur 2.6 s; knives: their inspect clip:
// M9 3.3 s, BF 2.53 s, KB 3.0 s), spark streams [start, duration, rate / s] and the flourish window (../inspect.js:
// rifle tilt-roll, M9 roll round the grip, karambit spin round the ring, butterfly blade-axis roll while open). The M9
// spins white-hot before its quench, the karambit throws a ring of sparks while it spins.
const T = {
  rifle: { heat: 0.1, rise: 0.9, sparks: [[0.55, 0.25, 40], [0.95, 0.4, 50]], hot: 1.02, quench: 1.45, cool: 0.55, flourish: { t0: 0.55, t1: 1.6, angle: 0.75 } },
  M9: { heat: 0.15, rise: 1.2, sparks: [[0.8, 0.3, 36], [1.3, 0.3, 40], [1.75, 0.7, 50]], hot: 1.38, quench: 2.5, cool: 0.55, flourish: { t0: 1.75, t1: 2.45, angle: Math.PI * 2 } },
  BF: { heat: 0.08, rise: 0.82, sparks: [[0.55, 0.25, 40], [0.95, 0.45, 46]], hot: 0.92, quench: 1.5, cool: 0.5, flourish: { t0: 1.95, t1: 2.45, angle: 0.8 } },
  KB: { heat: 0.12, rise: 1.2, sparks: [[0.8, 0.8, 56], [1.65, 0.2, 40]], hot: 1.34, quench: 1.95, cool: 0.6, flourish: { t0: 0.8, t1: 1.6, angle: Math.PI * 2 } },
};
const inspectEvents = (w) => {
  const s = T[w], o = OW[w];
  return [
    [s.heat, (ctx) => { heatUp(ctx, w, s.rise, s.quench - s.heat - s.rise); ctx.vm.stream(s.quench - s.heat, 16, o.hotEmbers); ctx.sound('A04:heat'); }],
    ...s.sparks.map(([t, d, r]) => [t, (ctx) => { ctx.vm.stream(d, r, o.sparks); ctx.vm.along(6, o.sparks); ctx.sound('A04:sparks'); }]),
    [s.hot, (ctx) => { ctx.vm.along(14, o.sparks); ctx.vm.along(8, o.hotEmbers); ctx.sound('A04:glow'); }],
    [s.quench, (ctx) => quench(ctx, w, s.cool)],
  ].sort((a, b) => a[0] - b[0]);
};

// ---- kill (world, everyone): a flash of forge light, a molten splash whose drops land as glowing spatters, sparks
// bouncing off the ground, a glowing pool and a heat ring across the ground, embers, then steam in two breaths
const K = {
  light: { spread: 0, life: 0.5, lifeJ: 0, size: 2.6, size1: 1.3, color: '#ffb457', color2: '#ff3c00', alpha: 0.4, kind: 0, drag: 0 },
  core: { spread: 0.4, life: 0.32, lifeJ: 0.12, size: 1.05, size1: 0.3, color: '#fff3c8', color2: '#ff6212', alpha: 0.95, kind: 0, drag: 3 },
  blobs: { vel: null, spread: 2.3, life: 1.6, lifeJ: 0.3, size: 0.3, size1: 0.13, color: '#ffe49a', color2: '#c8320a', kind: 0, grav: 9.8, drag: 0.4, jitter: 0.14, bounce: 0.18, friction: 0.25, hold: 0.55 },
  sparks: { vel: null, spread: 4.6, life: 1.35, lifeJ: 0.35, size: 0.1, size1: 0.045, color: '#ffffff', color2: '#ff7a1a', kind: 8, grav: 9.8, drag: 0.55, jitter: 0.1, bounce: 0.5, friction: 0.55, stretch: 0.065 },
  embers: { vel: { x: 0, y: 0.85, z: 0 }, spread: 0.5, life: 1.9, lifeJ: 0.3, size: 0.085, size1: 0.025, color: '#ffb347', color2: '#ff2a00', kind: 0, drag: 1.1, jitter: 0.35, fadeIn: 0.25 },
  // steam: soft billows (kind 9 cloud, normal-blended via emitSolid so it reads on the sky and on bright walls)
  steam: { vel: { x: 0, y: 0.75, z: 0 }, spread: 0.32, life: 2.1, lifeJ: 0.25, size: 0.5, size1: 1.6, color: '#eef2f5', color2: '#a3acb5', alpha: 0.42, kind: 9, drag: 0.9, fadeIn: 0.4, jitter: 0.4 },
  pool: { pos: null, lift: 0.03, fill: true, radius: 0.14, radius1: 0.78, width: 0.26, color: '#ffd070', color2: '#8a1a04', k: 1.35, life: 2.1, fadeIn: 0.08, minPx: 2 },
  shock: { pos: null, lift: 0.04, radius: 0.25, radius1: 2.7, width: 0.3, width1: 0.06, color: '#ffe6a8', color2: '#ff4a0a', k: 1.2, life: 0.6, minPx: 2 },
};
const _p = { x: 0, y: 0, z: 0 }, _v = { x: 0, y: 0, z: 0 }, _v2 = { x: 0, y: 0, z: 0 };
K.blobs.vel = _v; K.sparks.vel = _v2;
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
    if (b.radius !== undefined) { o.radius = b.radius * sr; o.radius1 = b.radius1 * sr; o.width = b.width * sr; if (b.width1 !== undefined) o.width1 = b.width1 * sr; }
  }
  return sv;
}
// the steam breaths come later (ctx.after): pooled callbacks keep their own spot and scale (no closure per kill)
const STEAM = Array.from({ length: 8 }, () => {
  const S = { x: 0, y: 0, z: 0, n: 0, s: 1, sv: 1 };
  S.fn = (ctx) => {
    const o = K.steam, b = K0.steam;
    o.size = b.size * S.s; o.size1 = b.size1 * S.s; o.spread = b.spread * S.sv;
    _p.x = S.x; _p.y = S.y; _p.z = S.z; o.pos = _p; ctx.world.emitSolid(o, S.n);
  };
  return S;
});
let steamI = 0;
function steamLater(ctx, t, n, x, y, z, s, sv) {
  const S = STEAM[(steamI = (steamI + 1) % STEAM.length)];
  S.x = x; S.y = y; S.z = z; S.n = n; S.s = s; S.sv = sv;
  ctx.after(t, S.fn);
}

// ---- the emblem: an anvil on a cog-rimmed forge badge, sparks flying off the face, flame under the horn ----------
function emblem(g, S) {
  g.save(); g.translate(S / 2, S / 2);
  const R0 = S * 0.47, teeth = 14; // cog rim
  g.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const a = (i * Math.PI) / teeth, r = i % 2 ? R0 * 0.88 : R0; g.lineTo(Math.cos(a - 0.08) * r, Math.sin(a - 0.08) * r); g.lineTo(Math.cos(a + 0.08) * r, Math.sin(a + 0.08) * r); }
  g.closePath();
  const rim = g.createLinearGradient(-R0, -R0, R0, R0); rim.addColorStop(0, '#e0a860'); rim.addColorStop(0.5, '#8a5a2c'); rim.addColorStop(1, '#4a2c14');
  g.fillStyle = rim; g.fill();
  const disc = g.createRadialGradient(0, S * 0.12, S * 0.04, 0, 0, R0 * 0.82);
  disc.addColorStop(0, '#5a1c08'); disc.addColorStop(0.55, '#24140e'); disc.addColorStop(1, '#0e0c0c');
  g.beginPath(); g.arc(0, 0, R0 * 0.8, 0, Math.PI * 2); g.fillStyle = disc; g.fill();
  g.lineWidth = S * 0.018; g.strokeStyle = '#ff7a2a'; g.stroke();
  // the forge glow under the anvil
  const glow = g.createRadialGradient(0, S * 0.2, 0, 0, S * 0.2, S * 0.28); glow.addColorStop(0, 'rgba(255,170,60,0.85)'); glow.addColorStop(1, 'rgba(255,80,10,0)');
  g.fillStyle = glow; g.fillRect(-S * 0.4, -S * 0.1, S * 0.8, S * 0.5);
  // anvil: face with a horn on the left, waist, foot
  const k = S / 100;
  g.beginPath();
  g.moveTo(-30 * k, -6 * k); g.quadraticCurveTo(-22 * k, -2 * k, -14 * k, -1 * k); // horn
  g.lineTo(-12 * k, 4 * k); g.lineTo(-7 * k, 7 * k); g.lineTo(-8 * k, 15 * k); g.lineTo(-17 * k, 20 * k); g.lineTo(17 * k, 20 * k); g.lineTo(8 * k, 15 * k); g.lineTo(7 * k, 7 * k); g.lineTo(18 * k, 4 * k); g.lineTo(22 * k, -6 * k);
  g.closePath();
  const body = g.createLinearGradient(0, -8 * k, 0, 20 * k); body.addColorStop(0, '#c9ced6'); body.addColorStop(0.25, '#6b7079'); body.addColorStop(1, '#2a2c31');
  g.fillStyle = body; g.fill(); g.lineWidth = S * 0.012; g.strokeStyle = '#0b0b0d'; g.stroke();
  g.fillStyle = '#ffb347'; g.fillRect(-14 * k, -7.5 * k, 36 * k, 2.6 * k); // the hot face
  g.fillStyle = '#fff1d2'; g.fillRect(-4 * k, -7.5 * k, 14 * k, 1.2 * k);
  // sparks flying off the face
  g.lineCap = 'round';
  for (const [a, L, w] of [[-1.15, 30, 2.4], [-1.55, 34, 2.8], [-1.95, 27, 2.2], [-0.8, 22, 1.8], [-2.35, 20, 1.6]]) {
    const x0 = 4 * k, y0 = -10 * k, x1 = x0 + Math.cos(a) * L * k, y1 = y0 + Math.sin(a) * L * k;
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
    g.strokeStyle = gr; g.lineWidth = w * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  g.restore();
}

export default {
  id: 'A04', tier: 'A', zh: '熔炉', en: 'Foundry',
  desc: { zh: '花纹锻铁上熔融焊缝缓缓流动; 拔出时火花四溅; 特殊检视: 金属由暗红烧至白热, 火花飞溅, 随后淬火蒸汽嘶鸣, 冷却回铁色', en: 'Pattern-forged iron with molten seams crawling through it; a spark shower on draw; special inspect: the metal heats dull red to white, sparks fly, then a quench: steam hisses and it cools back to iron' },
  swatch: '#ff7a2a',
  layers: {
    primary: {
      albedo: forgedAlbedo, data: forgedData,
      scale: 4.2, rough: [0.66, 0.38], metal: [0.22, 0.55], edge: ['#ff8040', 0.1],
      glow: { a: EMBER, b: MOLTEN, ka: 3.4, kb: 2.6, pulse: [1.8, 7, 3.2, 14], k: [0.32, 1.0, 0.0, 1.0] },
    },
    secondary: {
      albedo: knurlAlbedo, data: knurlData,
      size: 128, scale: 9, rough: [0.72, 0.5], metal: [0.2, 0.45], edge: ['#ff8040', 0.06],
      glow: { a: EMBER, b: MOLTEN, ka: 2.2, kb: 1, pulse: [2.6, 3, 1.5, 0], k: [0.1, 0.9, 0, 0] },
    },
    accent: { albedo: bronzeAlbedo, data: bronzeData, size: 128, scale: 8, rough: [0.55, 0.3], metal: [0.45, 0.75], edge: ['#ffb070', 0.18] },
    trim: { albedo: temperAlbedo, size: 128, scale: 8, rough: [0.3, 0.3], metal: [0.6, 0.6], edge: ['#fff0d0', 0.2] },
  },
  fx: {
    color: EMBER, color2: MOLTEN, trail: ['#ff4a10', '#ffd27a'], tracer: '#ff8a3d', flash: '#ffb066',
    // draw: spark showers off the guard / receiver while the weapon comes up, the metal glowing as if fresh from the
    // forge and cooling, embers lifting off it, a hot sweep
    draw(ctx) {
      const t = geoOf(ctx).draw;
      for (let i = 0; i < DRAW_N.length; i++) { if (t[i] <= 0) guardBurst(ctx, DRAW_N[i]); else ctx.after(t[i], BURST_FN[i]); }
      ctx.vm.stream(0.6, 24, optsOf(ctx).embers);
      drawGlow(ctx);
      ctx.sound('A04:draw');
    },
    attack: 'A04:swing', shot: 'A04:shot',
    attackFx(ctx) { ctx.vm.along(7, optsOf(ctx).edgeSparks); },
    // the barrel glows dull red at the muzzle after the shot and cools; a few sparks off the muzzle
    shotFx(ctx) {
      const o = OW.rifle;
      ctx.heat(SHOT_HEAT);
      o.muzzleSparks.pos = ctx.vm.at('tip'); ctx.vm.emit(o.muzzleSparks, 8);
    },
  },
  inspect: Object.fromEntries(WEAPONS.map((w) => [w, { events: inspectEvents(w), flourish: T[w].flourish }])),
  kill: {
    banner: { zh: '熔炉', en: 'FOUNDRY', color: '#ff7a2a', emblem },
    /** world effect at the victim, seen by everyone: a flash of forge light, a molten splash landing as glowing
     *  spatters, sparks bouncing off the ground, a glowing pool with a heat ring across the ground, embers, then steam
     *  rising off the pool in two breaths; scaled by the viewer's distance */
    world(ctx, pos, dir) {
      const c = ctx.world, gy = c.ground(pos), s = killScale(ctx, pos), sv = rescale(s);
      if (s > 0.6) { K.light.pos = pos; c.emit(K.light, 1); } // not at arm's length: it would wash the screen
      K.core.pos = pos; c.emit(K.core, 6);
      _v.x = dir.x * 1.5 * sv; _v.y = 2.5 * sv; _v.z = dir.z * 1.5 * sv; K.blobs.pos = pos; c.emit(K.blobs, 26);
      _v2.x = dir.x * 2.3 * sv; _v2.y = 3.5 * sv; _v2.z = dir.z * 2.3 * sv; K.sparks.pos = pos; c.emit(K.sparks, 50);
      K.pool.pos = pos; K.pool.lift = gy - pos.y + 0.03; c.ring(K.pool);
      K.shock.pos = pos; K.shock.lift = gy - pos.y + 0.045; c.ring(K.shock);
      _p.x = pos.x; _p.y = pos.y - 0.3; _p.z = pos.z; K.embers.pos = _p; c.emit(K.embers, 14);
      const x = pos.x + dir.x * 0.3, z = pos.z + dir.z * 0.3, y = gy + 0.25, n = s < 0.6 ? 0.6 : 1;
      steamLater(ctx, 0.3, Math.round(12 * n), x, y, z, s, sv);
      steamLater(ctx, 0.85, Math.round(7 * n), x, y + 0.1, z, s * 0.85, sv);
    },
    sound: 'A04:kill', // killer only; p.streak = 1 .. 5+
  },
  registerAudio(engine, key) {
    const crackle = (v, n, t0, span, g, f0 = 2600, f1 = 7000) => { for (let i = 0; i < n; i++) v.click(t0 + v.rand() * span, { f: f0 + v.rand() * (f1 - f0), q: 3, gain: g * (0.35 + v.rand() * 0.65) }); };
    // an anvil-like struck-metal partial set (inharmonic, long ring) and a hot sizzle
    const ANVIL = [[1, 1], [2.32, 0.62], [4.25, 0.36], [5.87, 0.22], [8.11, 0.12]];
    const hiss = (v, at, dur, g, f = 4200) => v.noise(at, dur, { type: 'highpass', f, q: 0.7, gain: g, attack: 0.012 });
    engine.register(key, 'A04:draw', (v) => {
      v.noise(0, 0.32, { type: 'lowpass', f: 240, f1: 900, q: 0.9, gain: 0.09, attack: 0.05, pink: true }); // forge whoomp
      metalRing(v, 0.06, 1660, ANVIL, { gain: 0.03, damp: 0.0026, t60Max: 0.6, beat: 0.004 });          // bright shing
      v.noise(0.05, 0.35, { type: 'bandpass', f: 2600, f1: 6800, q: 1.4, gain: 0.04, attack: 0.03 });
      crackle(v, 16, 0.04, 0.42, 0.2);
    }, { gain: 0.85 });
    engine.register(key, 'A04:swing', (v) => {
      hiss(v, 0.02, 0.2, 0.035, 5200);
      metalRing(v, 0.04, 2210, ANVIL, { gain: 0.014, damp: 0.003, t60Max: 0.45 });
      crackle(v, 4, 0.03, 0.16, 0.12);
    }, { gain: 0.55 });
    engine.register(key, 'A04:shot', (v) => {
      metalRing(v, 0.012, 1480, ANVIL, { gain: 0.026, damp: 0.0021, t60Max: 0.75, beat: 0.003 });
      hiss(v, 0.03, 0.45, 0.022);
      crackle(v, 6, 0.05, 0.3, 0.1);
    }, { gain: 0.45 });
    // inspect: furnace roar swelling while the metal heats, sparks, a soft glow hum, the quench hiss
    engine.register(key, 'A04:heat', (v) => {
      v.noise(0, 1.1, { type: 'lowpass', f: 220, f1: 1300, q: 1.2, gain: 0.08, attack: 0.55, curve: 'lin', pink: true });
      v.noise(0.15, 0.9, { type: 'bandpass', f: 700, f1: 1800, q: 1.5, gain: 0.025, attack: 0.4, curve: 'lin' });
      crackle(v, 10, 0.3, 0.8, 0.1, 1800, 5200);
    });
    engine.register(key, 'A04:sparks', (v) => { crackle(v, 14, 0, 0.3, 0.2); hiss(v, 0, 0.18, 0.02, 6000); });
    engine.register(key, 'A04:glow', (v) => {
      v.tone(0, 0.7, { f: 110, gain: 0.03, attack: 0.15 }); v.tone(0, 0.7, { f: 165, gain: 0.018, attack: 0.2 });
      metalRing(v, 0.02, 988, ANVIL, { gain: 0.016, damp: 0.0018, t60Max: 0.9, beat: 0.005 });
    });
    engine.register(key, 'A04:quench', (v) => {
      v.noise(0, 1.15, { type: 'bandpass', f: 5200, f1: 3000, q: 0.8, gain: 0.11, attack: 0.008 });      // the hiss
      v.noise(0.02, 0.6, { type: 'highpass', f: 7000, q: 0.7, gain: 0.04, attack: 0.005 });
      for (let i = 0; i < 18; i++) v.click(0.04 + v.rand() * 0.8, { f: 380 + v.rand() * 700, q: 6, gain: 0.08 * (0.4 + v.rand() * 0.6) }); // bubbling
      metalRing(v, 0.32, 2960, ANVIL, { gain: 0.01, damp: 0.004, t60Max: 0.3 });                        // the metal ticks as it shrinks
      metalRing(v, 0.55, 3380, ANVIL, { gain: 0.008, damp: 0.004, t60Max: 0.3 });
    }, { gain: 0.9 });
    // kill: an anvil clang two semitones higher per streak step, the hiss longer and louder; 2+: a second strike a
    // fifth up, 3+: a low forge boom, 4+: a spark crackle, 5+: a third strike and a sub thump. Peak under the shot.
    engine.register(key, 'A04:kill', (v, p) => {
      const n = Math.max(1, Math.min(5, p.streak | 0)), up = 2 ** ((2 * (n - 1)) / 12);
      v.click(0, { f: 3800, q: 1.2, dur: 0.002, gain: 0.35 });
      v.tone(0, 0.12, { f: 190, f1: 80, gain: 0.08 });
      metalRing(v, 0.002, 740 * up, ANVIL, { gain: 0.06 + 0.006 * n, damp: 0.0012, t60Max: 1.1, beat: 0.0035 });
      hiss(v, 0.05, 0.3 + 0.16 * n, 0.018 + 0.008 * n, 4800 - 300 * n);
      if (n >= 2) { v.click(0.13, { f: 4200, q: 1.2, dur: 0.002, gain: 0.25 }); metalRing(v, 0.132, 1110 * up, ANVIL, { gain: 0.045, damp: 0.0015, t60Max: 0.9 }); }
      if (n >= 3) v.tone(0.02, 0.55, { f: 98, f1: 52, gain: 0.09, attack: 0.01 });
      if (n >= 4) crackle(v, 18, 0.05, 0.6, 0.16);
      if (n >= 5) { v.click(0.26, { f: 4600, q: 1.2, dur: 0.002, gain: 0.25 }); metalRing(v, 0.262, 1480 * up, ANVIL, { gain: 0.04, damp: 0.0015, t60Max: 0.9 }); v.tone(0, 0.35, { f: 70, f1: 38, gain: 0.1 }); }
    }, { gain: 0.5 });
  },
};
