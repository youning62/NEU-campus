// 狙击对局 Sniper Duel — 皮肤 Skins: B02 冰川 Glacier (B tier).
// Finish: glacier ice that looks deep: a dark-to-pale blue body with inner cloudiness, fracture planes drawn at two
// depths (deep soft cracks with a refracted light edge, crisp surface cracks with a shadow), feathery frost crystals,
// tiny air bubbles, and the whole ice seen again a few centimetres deeper with parallax (layer `space`), so the cracks
// shift against each other as the weapon turns; clear ice is glossy (studio reflections slide over it), frost is matte.
// The deep cracks glow with a slow cold light (glow A), sparkles twinkle across the surface (glow B), the silhouette
// edges are fresnel-bright. Handle: frosted steel-blue; guard / rings: polished ice-silver; trim (ring, spine,
// pommel): white rime grown over polished ice-silver, with a few sparkles; the butterfly's handles wear the rime too.
// Draw: cold vapour pours off the blade (a faint haze that peels off and sinks), a few frost sparkles and a cold glow
// sweep; a frosty crackle, an airy whoosh and a glassy ping (plus the tier's equip shimmer). Trail / tracer / muzzle
// flash: ice white.
// Inspect: frost crystals grow on the weapon band by band from the grip to the tip with a crackle, then a glint runs
// up the weapon (scan band) and flares at the tip with a glassy ping; soft glint bands (fx.run) over the cracks.
import { fill, noise, pixels, grain, ramp, smooth, rng, dot } from '../paint.js';

const ICE = '#62dcff', WHITE = '#ffffff', FROST = '#f6fcff';

/** fracture lines (tile units 0..1): nearly straight runs with small kinks and a few angled branches */
function fractures(seed, n, len0, len1, kink = 0.16, branch = 0.5) {
  const R = rng(seed), out = [];
  const grow = (x, y, a, L, depth) => {
    const pts = [[x, y]];
    let rem = L;
    while (rem > 0) {
      const step = Math.min(rem, 0.025 + R() * 0.045);
      a += (R() - 0.5) * kink; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); rem -= step;
      if (depth < 2 && R() < branch * step * 5) grow(x, y, a + (R() < 0.5 ? 1 : -1) * (0.45 + R() * 0.7), L * (0.25 + R() * 0.3), depth + 1);
    }
    out.push({ pts, depth });
  };
  for (let i = 0; i < n; i++) grow(R(), R(), R() * Math.PI * 2, len0 + R() * (len1 - len0), 0);
  return out;
}
/**
 * frost ferns: feathery dendrites fanning out from seeds in the frosty patches (tile units). Each fern is a slightly
 * curving stem with alternating side branches (shorter toward the tip), the longer branches carry their own small
 * side branches. Returns { lines: [[pts, depth]], sites: [[x, y, r]] } (sites: centres for the soft rime haze).
 */
function frostFerns(seed, n, mask, MS) {
  const R = rng(seed), lines = [], sites = [];
  const fern = (x, y, a, L, depth) => {
    const N = depth ? 4 : 7, stem = [[x, y]];
    for (let i = 1; i <= N; i++) {
      a += (R() - 0.5) * 0.3; x += (Math.cos(a) * L) / N; y += (Math.sin(a) * L) / N; stem.push([x, y]);
      if (depth < 2 && i < N) { const bl = L * 0.42 * (1 - i / (N + 1)); if (bl > 0.003) fern(x, y, a + (i % 2 ? 1 : -1) * (0.85 + R() * 0.35), bl, depth + 1); }
    }
    lines.push([stem, depth]);
  };
  for (let t = 0; t < n * 14 && sites.length < n; t++) {
    const x = R(), y = R(), m = mask[Math.floor(y * MS) * MS + Math.floor(x * MS)];
    if (m < 0.56 + R() * 0.18) continue;
    const L = 0.024 + R() * 0.03, k = 3 + Math.floor(R() * 3), a0 = R() * Math.PI * 2;
    sites.push([x, y, L]);
    for (let j = 0; j < k; j++) fern(x, y, a0 + (j - (k - 1) / 2) * 0.55 + (R() - 0.5) * 0.25, L * (0.7 + R() * 0.5), 0);
  }
  return { lines, sites };
}
let geo = null;
function glacierGeo() {
  if (geo) return geo;
  const MS = 64, mask = noise(MS, rng(0xB02F), { cells: 3, oct: 3, warp: 0.5 });
  const deep = fractures(0xB02A, 6, 0.35, 0.7, 0.1, 0.35);
  // each deep fracture is a plane tilted into the ice: a soft band on one side of the crack line (its "shelf")
  const Q = rng(0xB02E);
  for (const f of deep) { const p = f.pts, a = Math.atan2(p[p.length - 1][1] - p[0][1], p[p.length - 1][0] - p[0][0]) + (Q() < 0.5 ? 1 : -1) * Math.PI / 2; f.shelf = [Math.cos(a), Math.sin(a)]; }
  geo = { deep, mid: fractures(0xB02B, 9, 0.12, 0.3, 0.22, 0.6), frost: frostFerns(0xB02C, 12, mask, MS), mask, MS };
  return geo;
}

/** stroke polylines (tile units) at the wrapped copies that reach the canvas (one path, one stroke) */
const OFF = [-1, 0, 1];
function lines(g, S, list, w, col, alpha, dx = 0, dy = 0) {
  g.strokeStyle = col; g.globalAlpha = alpha; g.lineWidth = Math.max(0.8, w * S); g.lineCap = 'round'; g.lineJoin = 'round';
  const m = g.lineWidth;
  g.beginPath();
  for (const p of list) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    for (const oy of OFF) {
      const Y = oy * S + dy;
      if (y1 * S + Y < -m || y0 * S + Y > S + m) continue;
      for (const ox of OFF) {
        const X = ox * S + dx;
        if (x1 * S + X < -m || x0 * S + X > S + m) continue;
        for (let i = 0; i < p.length; i++) (i ? g.lineTo(p[i][0] * S + X, p[i][1] * S + Y) : g.moveTo(p[i][0] * S + X, p[i][1] * S + Y));
      }
    }
  }
  g.stroke();
  g.globalAlpha = 1;
}
/** the fracture planes' shelves: the crack line drawn again and again, stepping along its shelf direction, fading */
function shelves(g, S, deep, col, a0, steps = 12, step = 0.0024) {
  for (let i = 1; i <= steps; i++) for (const f of deep) lines(g, S, [f.pts], 0.004, col, a0 * (1 - i / (steps + 1)), f.shelf[0] * i * step * S, f.shelf[1] * i * step * S);
}
/** frost: a soft rime haze round each seed, then the ferns (stems a little wider than their branches) */
function frost(g, S, F, col, haze, alpha, wk = 1) {
  for (const [x, y, L] of F.sites) for (const oy of [-S, 0, S]) for (const ox of [-S, 0, S]) {
    const cx = x * S + ox, cy = y * S + oy, r = L * S * 1.25;
    if (cx + r < 0 || cx - r > S || cy + r < 0 || cy - r > S) continue;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, haze); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  for (const d of [0, 1, 2]) lines(g, S, F.lines.filter((l) => l[1] === d).map((l) => l[0]), [0.003, 0.002, 0.0015][d] * wk, col, alpha * [1, 0.85, 0.7][d]);
}

const ICE_RAMP = ramp([[0, '#021a30'], [0.3, '#063a66'], [0.55, '#0c5f98'], [0.78, '#2796cf'], [1, '#8fd9f6']]);
function iceAlbedo(g, S, R) {
  const G = glacierGeo();
  const n1 = noise(S, rng(0xB021), { cells: 3, oct: 4, warp: 0.8 }), n2 = noise(S, rng(0xB022), { cells: 9, oct: 3 }), cl = noise(S, rng(0xB023), { cells: 4, oct: 4, warp: 0.5 });
  pixels(g, S, (x, y, i) => {
    const c = ICE_RAMP(smooth(0.1, 0.95, n1[i] * 0.72 + n2[i] * 0.28)), w = smooth(0.6, 0.95, cl[i]) * 0.22; // + inner cloudiness
    return [c[0] + (225 - c[0]) * w, c[1] + (243 - c[1]) * w, c[2] + (255 - c[2]) * w];
  });
  const deep = G.deep.map((f) => f.pts), mid = G.mid.map((f) => f.pts), px = S / 256;
  // deep fracture planes: a soft shelf of light on one side, the dark crack, a refracted light edge beside it
  shelves(g, S, G.deep, '#bfe9ff', 0.2);
  lines(g, S, deep, 0.006, '#02111f', 0.6);
  lines(g, S, deep, 0.0032, '#b8eeff', 0.6, 1.5 * px, 1.0 * px);
  // surface cracks: crisp white with a shadow
  lines(g, S, mid, 0.004, '#041e33', 0.45, -0.9 * px, -0.9 * px);
  lines(g, S, mid, 0.003, '#f2fbff', 0.75);
  // frost: rime haze + feathery ferns, and a fine rime of speckles in the frosty patches
  frost(g, S, G.frost, '#f4fcff', 'rgba(235,249,255,0.22)', 0.7);
  const Q = rng(0xB024);
  for (let i = 0; i < 700; i++) { const x = Q(), y = Q(), m = G.mask[Math.floor(y * G.MS) * G.MS + Math.floor(x * G.MS)], r = (0.4 + Q() * 0.9) * px; if (m > 0.55 + Q() * 0.25) dot(g, S, x * S, y * S, Math.max(0.5, r), 'rgba(240,251,255,0.5)'); }
  // air bubbles
  g.lineWidth = Math.max(0.6, 0.8 * px);
  for (let i = 0; i < 22; i++) { const x = Q() * S, y = Q() * S, r = (1 + Q() * 1.8) * px; g.strokeStyle = 'rgba(225,247,255,0.55)'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); dot(g, S, x - r * 0.35, y - r * 0.35, Math.max(0.4, r * 0.3), 'rgba(255,255,255,0.8)'); }
  grain(g, S, R, 0.04, 128);
}
/** R frost / cracks (matte) vs clear ice (gloss); G the deep cracks' inner light; B sparkles */
function iceData(g, S) {
  const G = glacierGeo(), px = S / 256;
  fill(g, S, '#000');
  g.globalCompositeOperation = 'lighter';
  frost(g, S, G.frost, '#ff0000', 'rgba(255,0,0,0.85)', 1, 1.5);
  const Q = rng(0xB024);
  for (let i = 0; i < 700; i++) { const x = Q(), y = Q(), m = G.mask[Math.floor(y * G.MS) * G.MS + Math.floor(x * G.MS)], r = (0.4 + Q() * 0.9) * px; if (m > 0.55 + Q() * 0.25) dot(g, S, x * S, y * S, Math.max(0.5, r * 1.4), 'rgba(255,0,0,0.6)'); }
  lines(g, S, G.mid.map((f) => f.pts), 0.005, '#800000', 1);
  const deep = G.deep.map((f) => f.pts);
  shelves(g, S, G.deep, '#00ff00', 0.3);
  lines(g, S, deep, 0.007, '#00ff00', 0.85);
  lines(g, S, G.mid.map((f) => f.pts), 0.004, '#00ff00', 0.3);
  // sparkles: tiny points, a few with a four-point glint
  const P = rng(0xB025);
  for (let i = 0; i < 95; i++) {
    const x = P() * S, y = P() * S, big = P() < 0.08, r = (big ? 1.1 : 0.55 + P() * 0.5) * px;
    dot(g, S, x, y, Math.max(0.55, r), '#0000ff');
    if (big) { g.strokeStyle = '#0000ff'; g.globalAlpha = 0.7; g.lineWidth = Math.max(0.6, 0.6 * px); const L = 3.5 * px; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.moveTo(x, y - L); g.lineTo(x, y + L); g.stroke(); g.globalAlpha = 1; }
  }
  g.globalCompositeOperation = 'source-over';
}

function frostedAlbedo(g, S, R) {
  const n = noise(S, rng(0xB026), { cells: 6, oct: 4 });
  pixels(g, S, (x, y, i) => { const t = n[i]; return [24 + t * 26, 42 + t * 36, 58 + t * 44]; });
  lines(g, S, fractures(0xB027, 4, 0.2, 0.4, 0.2, 0.5).map((f) => f.pts), 0.004, '#9fd6ef', 0.5);
  const Q = rng(0xB028);
  for (let i = 0; i < 260; i++) dot(g, S, Q() * S, Q() * S, Math.max(0.5, (0.4 + Q()) * S / 256), 'rgba(225,245,255,0.5)');
  grain(g, S, R, 0.1, 64);
}
function frostedData(g, S) {
  fill(g, S, '#ff0000');
  g.globalCompositeOperation = 'lighter';
  lines(g, S, fractures(0xB027, 4, 0.2, 0.4, 0.2, 0.5).map((f) => f.pts), 0.006, '#00ff00', 0.6);
  g.globalCompositeOperation = 'source-over';
}

/** rime: white hoarfrost grown over polished ice-silver (R: frost matte, polished metal glossy; B: a few sparkles) */
const rimeMask = (S) => { const m = noise(S, rng(0xB0210), { cells: 3, oct: 4, warp: 0.5 }), n = noise(S, rng(0xB0211), { cells: 16, oct: 2 }); return m.map((v, i) => smooth(0.42, 0.7, v * 0.8 + n[i] * 0.2)); };
function rimeAlbedo(g, S, R) {
  const f = rimeMask(S), SILVER = [150, 178, 198], RIME = [236, 247, 253];
  pixels(g, S, (x, y, i) => SILVER.map((c, j) => c + (RIME[j] - c) * f[i]));
  const Q = rng(0xB0212), px = S / 128;
  for (let i = 0; i < 420; i++) { const x = Q(), y = Q(), r = (0.35 + Q() * 0.6) * px; if (f[Math.floor(y * S) * S + Math.floor(x * S)] > 0.2 + Q() * 0.5) dot(g, S, x * S, y * S, Math.max(0.5, r), 'rgba(255,255,255,0.8)'); }
  grain(g, S, R, 0.05, 64);
}
function rimeData(g, S) {
  const f = rimeMask(S);
  pixels(g, S, (x, y, i) => [f[i] * 255, 0, 0]);
  const P = rng(0xB0213), px = S / 128;
  for (let i = 0; i < 40; i++) dot(g, S, P() * S, P() * S, Math.max(0.55, 0.6 * px), '#ff00ff');
}

/** rime layer: trim everywhere, and the butterfly's handles (they fill its idle pose: frosted silver, not dark steel) */
const RIME = {
  albedo: rimeAlbedo, data: rimeData, size: 128, scale: 10,
  rough: [0.14, 0.75], metal: [0.9, 0.1], edge: ['#ffffff', 0.3],
  glow: { a: ICE, b: WHITE, ka: 0, kb: 2.2, pulse: [0.9, 0, 6.5, 29], k: [0, 0, 0, 1] },
};

// draw: cold vapour pours off the blade: a faint sheet hugging the weapon, then wisps peeling off, curling and sinking
// (cold air falls). Many small, faint soft dots overlap into a haze instead of separate discs (normal-blended, so it
// reads on bright walls too); they ride with the weapon's middle (follow), so the vapour stays round the blade
// through the draw motion instead of being strewn along its path. At most ~37 alive (48 normal slots).
const MIST_SHEET = { out: 0.01, vel: { x: 0, y: -0.006, z: 0 }, spread: 0.006, swirl: 1.2, life: 1.0, lifeJ: 0.3, size: 0.022, size1: 0.085, color: WHITE, color2: '#d4f0ff', alpha: 0.13, kind: 0, blend: 'normal', drag: 1.6, grav: 0.02, fadeIn: 0.1, follow: 'mid' };
// [skins-A1, request 7] the peeling wisps are kind 10 strands (soft, stretched along their own curling motion, 3x as long
// as wide) at alpha 0.25; they were kind 0 dots at 0.12, size 0.018 -> 0.08
const MIST = { out: 0.014, vel: { x: 0, y: -0.01, z: 0 }, spread: 0.008, swirl: 1.6, life: 1.15, lifeJ: 0.35, size: 0.012, size1: 0.036, aspect: 3, color: FROST, color2: '#cdeeff', alpha: 0.25, kind: 10, blend: 'normal', drag: 1.5, grav: 0.03, fadeIn: 0.18, follow: 'mid' };
const DRAW_SPARK = { vel: { x: 0, y: 0.04, z: 0 }, spread: 0.05, life: 0.55, size: 0.011, size1: 0.003, color: WHITE, color2: ICE, kind: 2, drag: 2.5 };
// inspect: frost crystals grow on the surface band by band from the grip to the tip (stuck to the weapon), then a glint
// runs up the weapon and flares at the tip
const INSPECT_T = { rifle: [0.2, 1.25], M9: [0.35, 1.45], BF: [0.3, 1.3], KB: [0.35, 1.45] };
// each band: ice needles (thin rotated shards) growing on the surface, and a couple of tiny glints among them
const CREEP_STEPS = 7;
const band = (i) => [i / CREEP_STEPS - 0.06, (i + 1) / CREEP_STEPS + 0.04];
const CREEP = Array.from({ length: CREEP_STEPS }, (_, i) => ({ band: band(i), stick: true, life: 1.5, lifeJ: 0.3, size: 0.0026, size1: 0.0068, color: '#f4fcff', color2: '#a8e6ff', alpha: 0.85, kind: 1, fadeIn: 0.2, hold: 0.45 }));
const CREEP_GLINT = Array.from({ length: CREEP_STEPS }, (_, i) => ({ band: band(i), stick: true, life: 0.9, lifeJ: 0.3, size: 0.005, size1: 0.0015, color: WHITE, color2: ICE, alpha: 0.9, kind: 2, fadeIn: 0.1 }));
const CREEP_FN = CREEP.map((o, i) => (c) => { c.vm.along(6, o); c.vm.along(2, CREEP_GLINT[i]); });
const GLINT = { pos: null, spread: 0, life: 0.42, lifeJ: 0, size: 0.05, size1: 0.01, color: WHITE, color2: ICE, kind: 2, fadeIn: 0.05 };
const glintAtTip = (c) => { GLINT.pos = c.vm.at('tip'); c.vm.emit(GLINT, 1); }; // at() is a shared vector: read at once
const GLINT_SCAN = { keys: [[0, -0.08], [0.5, 1.08]], width: 0.07, color: '#eafcff', k: 1.5 };

export default {
  id: 'B02', tier: 'B', zh: '冰川', en: 'Glacier',
  desc: { zh: '冰蓝深冰: 多层冰裂纹, 霜花, 闪烁冰晶, 边缘透亮; 拔出时寒雾缭绕', en: 'Deep glacier ice: layered cracks, frost crystals, twinkling sparkles, bright edges; cold mist curls off on the draw' },
  swatch: '#8fd6ef',
  layers: {
    primary: {
      albedo: iceAlbedo, data: iceData, size: 256, scale: 5,
      rough: [0.1, 0.62], metal: [0.25, 0.0], edge: ['#d2f6ff', 0.32],
      space: { depth: 0.03, mix: 0.4, glow: 0.05 }, // the ice seen again 3 cm deep (parallax): cracks and frost in layers
      // A: the deep cracks' cold light breathing slowly (the swell runs grip -> tip); B: sparkles twinkling
      glow: { a: ICE, b: WHITE, ka: 1.9, kb: 2.6, pulse: [0.9, 2.2, 6.5, 29], k: [0.3, 1.0, 0.0, 1.0] },
    },
    secondary: {
      albedo: frostedAlbedo, data: frostedData, size: 128, scale: 8,
      rough: [0.35, 0.78], metal: [0.3, 0.05], edge: ['#bfefff', 0.18],
      glow: { a: ICE, b: WHITE, ka: 0.9, kb: 0, pulse: [0.9, 2.2, 1, 0], k: [0.25, 1.0, 0, 0] },
    },
    accent: { albedo: '#a9cde3', rough: [0.18, 0.18], metal: [0.9, 0.9], edge: ['#e0fbff', 0.35] },
    // trim (the karambit's ring and frame, the bayonet's spine strip and pommel): rime over polished ice-silver
    trim: RIME,
  },
  // the butterfly's handles wear the rime too (their own 128 px key, painted once)
  weapons: { BF: { secondary: RIME } },
  fx: {
    color: ICE, color2: WHITE, trail: ['#bff2ff', '#ffffff'], tracer: '#cfefff', flash: '#d8f6ff',
    inspectRun: 0.8, run: [2, 1.2, 10], // soft glint bands over the cracks and sparkles while inspecting
    drawSound: 'B02:draw',
    draw(ctx) {
      ctx.vm.along(12, MIST_SHEET);
      ctx.vm.stream(0.7, 36, MIST);
      ctx.vm.along(8, DRAW_SPARK);
      ctx.sweep(0.6, 0.6);
      ctx.sound('shimmer');
    },
  },
  inspect: Object.fromEntries(Object.entries(INSPECT_T).map(([w, [a, b]]) => [w, { events: [
    [a, (ctx) => { CREEP_FN.forEach((f, i) => ctx.after(i * 0.11, f)); ctx.sound('B02:frost'); }],
    [b, (ctx) => { ctx.scan(GLINT_SCAN); ctx.after(0.46, glintAtTip); ctx.sound('B02:glint'); }],
  ] }])),
  registerAudio(engine, key) {
    const crackle = (v, n, t0, span, g) => { for (let i = 0; i < n; i++) v.click(t0 + v.rand() * span, { f: 6000 + v.rand() * 5000, q: 4, gain: g * (0.4 + v.rand() * 0.6) }); };
    // draw: an airy cold whoosh, a frosty crackle, a glassy two-note ping
    engine.register(key, 'B02:draw', (v) => {
      v.noise(0, 0.55, { type: 'highpass', f: 4500, f1: 8500, q: 0.7, gain: 0.03, attack: 0.18, curve: 'lin' });
      crackle(v, 10, 0.02, 0.34, 0.14);
      v.tone(0.12, 0.6, { f: 2637, gain: 0.014, attack: 0.02 }); v.tone(0.19, 0.55, { f: 3951, gain: 0.01, attack: 0.02 });
    }, { gain: 0.8 });
    engine.register(key, 'B02:frost', (v) => { crackle(v, 14, 0, 0.8, 0.1); v.noise(0, 0.8, { type: 'highpass', f: 6500, q: 0.7, gain: 0.018, attack: 0.3, curve: 'lin' }); }, { gain: 0.8 });
    engine.register(key, 'B02:glint', (v) => { v.tone(0, 0.5, { f: 3520, gain: 0.014, attack: 0.005 }); v.tone(0.03, 0.45, { f: 5274, gain: 0.009, attack: 0.005 }); }, { gain: 0.8 });
  },
};
