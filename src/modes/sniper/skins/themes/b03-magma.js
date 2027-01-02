// 狙击对局 Sniper Duel — 皮肤 Skins: B03 熔岩 Magma (B tier).
// Finish: glossy obsidian plates split by molten cracks. The crack halo (glow A) breathes slowly and the swell travels
// from the grip to the tip; the crack cores (glow B) burn hottest toward the tip (a static grip -> tip gradient) and
// the silhouette edges glow like heated rock (fresnel rim). Handle: cooled, pitted basalt with a few live embers.
// Draw: a heat sweep, a few embers drifting up off the weapon, a low fire "whoomph" with crackles (plus the tier's
// equip shimmer). Swing trail / tracer / muzzle flash: ember orange. Inspect: the cracks flare in a broad wave rolling
// from the grip to the tip (run bands shaped by fx.run on the crack masks), embers puff off the grip as it starts and
// burst off the tip when it arrives, with a rising hot hiss.
import { noise, pixels, grain, hex, mix, smooth, rng, dot } from '../paint.js';

const EMBER = '#ff3d0a', CORE = '#ffb22e', HOT = '#ff6a1f';

/**
 * tileable Voronoi on a jittered n x n grid (one site per cell, periodic), optionally domain-warped by periodic noise.
 * Returns per pixel e = F2 - F1 (edge closeness, tile units) and the site index. Sites come from `seed` (not the
 * painter's R) so the albedo and data painters of a layer draw the same cracks at any canvas size.
 */
function voronoi(S, seed, n, warp = 0, warpCells = 3) {
  const R = rng(seed), px = new Float32Array(n * n), py = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { px[i] = ((i % n) + 0.1 + 0.8 * R()) / n; py[i] = (Math.floor(i / n) + 0.1 + 0.8 * R()) / n; }
  const wx = warp ? noise(S, rng(seed + 1), { cells: warpCells, oct: 3 }) : null, wy = warp ? noise(S, rng(seed + 2), { cells: warpCells, oct: 3 }) : null;
  const e = new Float32Array(S * S), id = new Int32Array(S * S);
  for (let y = 0, k = 0; y < S; y++) for (let x = 0; x < S; x++, k++) {
    let u = (x + 0.5) / S, v = (y + 0.5) / S;
    if (warp) { u += (wx[k] - 0.5) * warp; v += (wy[k] - 0.5) * warp; u -= Math.floor(u); v -= Math.floor(v); }
    const ci = Math.floor(u * n), cj = Math.floor(v * n);
    let d1 = 9, d2 = 9, b = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = ci + di, jj = cj + dj, q = ((jj + n) % n) * n + ((ii + n) % n);
      const X = px[q] + (ii < 0 ? -1 : ii >= n ? 1 : 0), Y = py[q] + (jj < 0 ? -1 : jj >= n ? 1 : 0);
      const d = (u - X) * (u - X) + (v - Y) * (v - Y);
      if (d < d1) { d2 = d1; d1 = d; b = q; } else if (d < d2) d2 = d;
    }
    e[k] = Math.sqrt(d2) - Math.sqrt(d1); id[k] = b;
  }
  return { e, id };
}

/** the crack field of the obsidian plates: main fissures (width varies along them) + hairline cracks inside some
 *  plates. c = crack 0..1, core 0..1, rim (heated plate edge) 0..1, hair 0..1, pt = plate tone. The albedo painter
 *  computes it and the data painter (always right after it) reuses and drops it: nothing stays in memory. */
let last = null;
function magmaField(S, drop = false) {
  if (last?.S === S) { const f = last.f; if (drop) last = null; return f; }
  const big = voronoi(S, 0xB03A, 5, 0.12, 3), small = voronoi(S, 0xB03B, 11, 0.05, 4);
  const wv = noise(S, rng(0xB03C), { cells: 4, oct: 3 }), hm = noise(S, rng(0xB03D), { cells: 3, oct: 2 }), tone = noise(S, rng(0xB03E), { cells: 6, oct: 4, warp: 0.6 });
  const N = S * S, c = new Float32Array(N), core = new Float32Array(N), rim = new Float32Array(N), hair = new Float32Array(N), pt = new Float32Array(N);
  const R = rng(0xB03F), shade = Float32Array.from({ length: 25 }, () => R());
  for (let k = 0; k < N; k++) {
    const w = 0.0025 + 0.014 * smooth(0.3, 0.85, wv[k]) ** 1.6; // crack half-width (tile units): hairline branches .. wide fissures
    const e = big.e[k];
    c[k] = 1 - smooth(w * 0.4, w * 1.3, e);
    core[k] = 1 - smooth(0, w * 0.6, e);
    rim[k] = 1 - smooth(w, w * 3.5, e);
    hair[k] = (1 - smooth(0.0015, 0.0075, small.e[k])) * smooth(0.5, 0.7, hm[k]) * (1 - c[k]);
    pt[k] = tone[k] * 0.75 + shade[big.id[k]] * 0.25; // each plate a slightly different glassy tone
  }
  const f = { c, core, rim, hair, pt };
  last = drop ? null : { S, f };
  return f;
}

const OBS0 = hex('#050407'), OBS1 = hex('#1b1620'), RIM = hex('#3c0d05'), CR0 = hex('#8e2406'), CR1 = hex('#ffa13a'), HAIR = hex('#6a1a06');
function obsidianAlbedo(g, S, R) {
  const F = magmaField(S), streak = noise(S, rng(0xB030), { cells: 24, oct: 2 });
  pixels(g, S, (x, y, k) => {
    let col = mix(OBS0, OBS1, smooth(0.15, 0.95, F.pt[k]) * 0.85 + streak[k] * 0.15);
    col = mix(col, HAIR, F.hair[k] * 0.9);
    col = mix(col, RIM, F.rim[k] * 0.5);
    return mix(col, mix(CR0, CR1, F.core[k]), F.c[k]);
  });
  grain(g, S, R, 0.08, 96);
}
function obsidianData(g, S) {
  const F = magmaField(S, true);
  // R: glossy plates (0) .. rough crust in and around the cracks (1); G: crack halo; B: crack core + hairlines
  pixels(g, S, (x, y, k) => [Math.min(1, F.c[k] + F.rim[k] * 0.25) * 255, Math.min(1, F.c[k] * 0.8 + F.rim[k] * 0.15 + F.hair[k] * 0.3) * 255, Math.min(1, F.core[k] + F.hair[k] * 0.2) * 255]);
}

/** cooled basalt: dark pitted stone, a few embers still alive (B) */
function basaltAlbedo(g, S, R) {
  const n = noise(S, rng(0xB031), { cells: 8, oct: 4 });
  pixels(g, S, (x, y, k) => mix(hex('#120f0e'), hex('#2e2622'), n[k]));
  const Q = rng(0xB032), k = S / 128;
  for (let i = 0; i < 70; i++) dot(g, S, Q() * S, Q() * S, (0.6 + Q() * 1.6) * k, Q() < 0.85 ? '#080605' : '#7a2608');
  grain(g, S, R, 0.16, 64);
}
function basaltData(g, S) {
  g.fillStyle = '#ff0000'; g.fillRect(0, 0, S, S);
  const Q = rng(0xB032), k = S / 128;
  for (let i = 0; i < 70; i++) { const x = Q() * S, y = Q() * S, r = (0.6 + Q() * 1.6) * k, ember = Q() >= 0.85; if (ember) dot(g, S, x, y, r * 1.3, '#ff00ff'); }
}

// draw: embers lifting off the surface and drifting up, a few hot sparkles
const DRAW_EMBERS = { out: 0.05, vel: { x: 0, y: 0.1, z: 0 }, spread: 0.04, life: 1.0, lifeJ: 0.35, size: 0.0075, size1: 0.002, color: '#ffe0a0', color2: EMBER, grav: -0.12, drag: 1.2, swirl: 1.5 };
const DRAW_SPARK = { vel: { x: 0, y: 0.18, z: 0 }, spread: 0.1, life: 0.45, size: 0.012, size1: 0.002, color: '#fff1c0', color2: HOT, kind: 2, drag: 3 };
// inspect: the crack flare runs from the grip to the tip (fx.run: one broad band per weapon length); embers puff off
// the grip as it starts and burst off the tip as it arrives
const EMBER_BURST = { pos: null, vel: { x: 0, y: 0.12, z: 0 }, spread: 0.1, life: 0.9, size: 0.008, size1: 0.002, color: '#ffe2a0', color2: EMBER, grav: -0.15, drag: 1.5, jitter: 0.01 };
const emberBurst = (ctx, at, n) => { EMBER_BURST.pos = ctx.vm.at(at); ctx.vm.emit(EMBER_BURST, n); }; // at(): shared vector, read at once
const INSPECT_T = { rifle: [0.35, 1.2], M9: [0.5, 1.5], BF: [0.4, 1.3], KB: [0.5, 1.5] };

export default {
  id: 'B03', tier: 'B', zh: '熔岩', en: 'Magma',
  desc: { zh: '黑曜石面裂开熔岩缝, 橙色裂光缓慢呼吸, 越近刀尖越炽热; 拔出时几点余烬升起', en: 'Cracked obsidian with molten cracks that breathe, hottest toward the tip; a few embers rise on the draw' },
  swatch: '#ff5a1f',
  layers: {
    primary: {
      albedo: obsidianAlbedo, data: obsidianData, size: 256, scale: 5,
      rough: [0.16, 0.88], metal: [0.38, 0.0], edge: [HOT, 0.32],
      // A: crack halo breathing (period ~5.5 s, the swell runs grip -> tip); B: cores, static gradient hotter at the tip
      glow: { a: EMBER, b: CORE, ka: 1.7, kb: 2.2, pulse: [1.15, 2.4, 0.0, -2.2], k: [0.18, 1.0, 0.3, 1.15] },
    },
    secondary: {
      albedo: basaltAlbedo, data: basaltData, size: 128, scale: 9,
      rough: [0.9, 0.9], metal: [0, 0], edge: [HOT, 0.12],
      glow: { a: EMBER, b: HOT, ka: 0.6, kb: 1.8, pulse: [1.15, 2.4, 2.6, 19], k: [0.2, 1.0, 0.1, 1.0] },
    },
    accent: { albedo: '#2a201c', rough: [0.4, 0.4], metal: [0.75, 0.75], edge: [HOT, 0.28] },
    trim: { albedo: '#3a302b', rough: [0.32, 0.32], metal: [0.85, 0.85], edge: ['#ff7a2a', 0.2] },
  },
  fx: {
    // the trail's outer (tip) colour is the one that shows (additive): a saturated ember orange, so it stays orange
    // over light walls instead of going pale yellow
    color: '#ff5a1f', color2: '#ffd23f', trail: ['#ff3a0a', '#ff6a1a'], tracer: '#ff7a2a', flash: '#ffb347',
    inspectRun: 1.5, run: [1.1, 1.2, 3.5], // a broad flare front rolling from the grip to the tip over the cracks
    drawSound: 'B03:draw',
    draw(ctx) {
      ctx.sweep(0.6, 0.7);
      ctx.vm.stream(0.6, 30, DRAW_EMBERS);
      ctx.vm.along(6, DRAW_SPARK);
      ctx.sound('shimmer');
    },
  },
  inspect: Object.fromEntries(Object.entries(INSPECT_T).map(([w, [a, b]]) => [w, { events: [
    [a, (ctx) => { emberBurst(ctx, 'grip', 6); ctx.sound('B03:flare'); }],
    [b, (ctx) => { emberBurst(ctx, 'tip', 12); ctx.flash(0.35, 0.5); }],
  ] }])),
  registerAudio(engine, key) {
    // draw: a soft low fire "whoomph" (low-passed noise swell), a sub glow underneath, a few crackles
    engine.register(key, 'B03:draw', (v) => {
      v.noise(0, 0.55, { type: 'lowpass', f: 700, f1: 260, q: 0.7, gain: 0.09, attack: 0.09 });
      v.tone(0, 0.5, { f: 62, f1: 96, gain: 0.05, attack: 0.06 });
      for (let i = 0; i < 7; i++) v.click(0.06 + v.rand() * 0.42, { f: 1500 + v.rand() * 2600, q: 2.2, gain: 0.07 * (0.4 + v.rand() * 0.6) });
    }, { gain: 0.8 });
    // inspect flare: a hot hiss rising with a crackle
    engine.register(key, 'B03:flare', (v) => {
      v.noise(0, 0.7, { type: 'bandpass', f: 900, f1: 2600, q: 0.9, gain: 0.05, attack: 0.2, curve: 'lin' });
      for (let i = 0; i < 6; i++) v.click(0.1 + v.rand() * 0.5, { f: 1800 + v.rand() * 2400, q: 2, gain: 0.06 * (0.4 + v.rand() * 0.6) });
    }, { gain: 0.8 });
  },
};
