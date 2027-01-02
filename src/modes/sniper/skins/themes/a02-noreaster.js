// 狙击对局 Sniper Duel — 皮肤 Skins: A02 东北风暴 Nor'easter (A tier).
// Finish: storm-slate metal (cloud mottling, wind-driven sleet streaks) with white lightning veins and electric-blue
// forks that flicker: mostly dim, with random strikes running out from the grip. Draw: a crackle and an arc that runs
// along the weapon from the back end to the tip, sparks off the edge. Attack / shot: an electric snap (a short arc on
// the blade / barrel on the hit). Special inspect (every weapon, own timeline): a small storm cloud gathers at the
// hilt / receiver, lightning arcs jump from it along the weapon three times (the third runs the whole length with a
// thunder crack), snow flecks drift down from it; one flourish per weapon (../inspect.js). Kill (everyone): a dark
// cloud forms above the victim, lightning strikes from it onto the victim with re-strikes, arcs crawl over the ground,
// sparks bounce and a puff of snow settles; banner with a storm emblem, edge tint and a thunder crack whose rumble
// grows longer with the streak (killer).
import { noise, pixels, grain, hex, mix, smooth, rng, fill, glowLine } from '../paint.js';

const STORM = '#8fd3ff', BOLT = '#ffffff', ICE = '#dff2ff', DEEP = '#3f7fd0', SNOW = '#f4f8ff', HALO = '#a8e2ff';

// ---- painters ---------------------------------------------------------------------------------------------------
/** a jagged 2-D lightning path from (x0, y0) to (x1, y1): midpoint displacement, [[x, y], ...] */
function zig(R, x0, y0, x1, y1, rough = 0.3, depth = 5) {
  let pts = [[x0, y0], [x1, y1]], amp = Math.hypot(x1 - x0, y1 - y0) * rough;
  for (let d = 0; d < depth; d++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, o = (R() * 2 - 1) * amp;
      out.push([(ax + bx) / 2 - (dy / L) * o, (ay + by) / 2 + (dx / L) * o], pts[i]);
    }
    pts = out; amp *= 0.52;
  }
  return pts;
}
/** lightning strokes for one tile: { main: [polyline], forks: [polyline] }. Fixed seed, so the albedo and the data
 *  painters of a layer draw the same strokes (their own R differ); kept for the size asked last. */
const strokeCache = new Map();
function strokes(S, seed, n, forks) {
  const key = `${seed}:${S}`;
  if (strokeCache.has(key)) return strokeCache.get(key);
  const R = rng(seed), main = [], fk = [];
  for (let i = 0; i < n; i++) {
    const x = R() * S, y = R() * S, a = (R() - 0.5) * 1.3 + (i % 2 ? Math.PI * 0.5 : 0), L = S * (0.55 + R() * 0.3);
    const m = zig(R, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 0.22, 6);
    main.push(m);
    for (let k = 0; k < forks; k++) { // side forks leave the main stroke at a shallow angle
      const j = 4 + Math.floor(R() * (m.length - 12)), [fx, fy] = m[j], b = a + (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.55), l = L * (0.14 + R() * 0.24);
      fk.push(zig(R, fx, fy, fx + Math.cos(b) * l, fy + Math.sin(b) * l, 0.3, 4));
    }
  }
  const s = { main, forks: fk };
  strokeCache.set(key, s);
  return s;
}
const SLATE = [hex('#1d232b'), hex('#343d48'), hex('#4f5a67'), hex('#76828f')];
function stormField(g, S, R, lift = 0) { // storm-cloud mottling on slate + faint sleet streaks driven by the wind
  const n = noise(S, R, { cells: 3, oct: 5, warp: 0.7 }), f = noise(S, R, { cells: 40, oct: 2 });
  pixels(g, S, (x, y, i) => {
    const k = Math.min(1, Math.max(0, smooth(0.2, 0.85, n[i]) * 0.85 + f[i] * 0.15 + lift));
    return k < 0.4 ? mix(SLATE[0], SLATE[1], k / 0.4) : k < 0.78 ? mix(SLATE[1], SLATE[2], (k - 0.4) / 0.38) : mix(SLATE[2], SLATE[3], (k - 0.78) / 0.22);
  });
  g.strokeStyle = '#dfe9f3'; g.lineWidth = Math.max(1, S / 340); g.lineCap = 'round';
  for (let i = 0; i < 90; i++) { // sleet: short diagonal streaks, wrapped
    const x = R() * S, y = R() * S, l = S * (0.015 + R() * 0.03);
    g.globalAlpha = 0.04 + R() * 0.06;
    for (const ox of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + l * 0.8, y + l * 0.55); g.stroke(); }
  }
  g.globalAlpha = 1;
  grain(g, S, R, 0.08, 96);
}
function veinsAlbedo(g, S, st, w) { // the veins read as pale etched lines even when the glow is dim
  for (const p of st.main) glowLine(g, S, p, '#a9c6de', w, 2.2);
  for (const p of st.forks) glowLine(g, S, p, '#7e9bb6', w * 0.7, 2);
}
function veinsData(g, S, R, st, w, wear = [110, 135]) { // R wear, G main veins (white), B forks (blue) + static specks
  const n = noise(S, R, { cells: 5, oct: 3 });
  pixels(g, S, (x, y, i) => [wear[0] + n[i] * wear[1], 0, 0]);
  g.globalCompositeOperation = 'lighter';
  for (const p of st.main) glowLine(g, S, p, '#00ff00', w, 2.4);
  for (const p of st.forks) glowLine(g, S, p, '#0000ff', w * 0.75, 2.2);
  g.fillStyle = '#0000ff';
  for (let i = 0; i < 60; i++) { g.globalAlpha = 0.3 + R() * 0.5; const r = Math.max(0.6, S / 400) * (0.6 + R()); g.beginPath(); g.arc(R() * S, R() * S, r, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// ---- special inspect ----------------------------------------------------------------------------------------------
// per weapon, in inspect clip seconds (rifle: SNIPER.inspectDur 2.6 s; knives: their inspect clip): the cloud forms,
// three arcs (the last one the whole length, with thunder), snow until `snow`; cu: where along the grip -> tip line
// the cloud sits (it floats just above the highest point of the weapon there), r: cloud puff size (m), u0: the back
// end of the long arc, wd: arc width (m). Flourish: rifle roll to the other side than the default, M9 roll during the
// last arc (it rides the turning blade), karambit spin backwards, butterfly roll while open.
const T = {
  rifle: { cloud: 0.05, arcs: [0.62, 1.12, 1.72], snow: 2.2, cu: 0.18, r: 0.05, u0: -0.15, wd: 0.0048, flourish: { t0: 0.45, t1: 1.5, angle: -0.7 } },
  M9: { cloud: 0.08, arcs: [0.78, 1.42, 2.15], snow: 2.9, cu: 0.24, r: 0.032, u0: -0.2, wd: 0.0032, flourish: { t0: 1.95, t1: 2.65, angle: Math.PI * 2 } },
  BF: { cloud: 0.05, arcs: [0.58, 1.18, 2.0], snow: 2.3, cu: 0.22, r: 0.032, u0: -0.2, wd: 0.0032, flourish: { t0: 1.92, t1: 2.45, angle: -0.8 } },
  KB: { cloud: 0.08, arcs: [0.6, 1.25, 2.08], snow: 2.7, cu: 0.2, r: 0.03, u0: -0.15, wd: 0.0032, flourish: { t0: 0.95, t1: 1.75, angle: -Math.PI * 2 } },
};
// the cloud's offset from the grip, per context (0 viewmodel, 1 turntable): the puffs follow the grip, the arcs start there
const CL = [{ x: 0, y: 0, z: 0, w: 'M9' }, { x: 0, y: 0, z: 0, w: 'M9' }];
const cl = (ctx) => CL[ctx.preview ? 1 : 0];
const cloudFn = (ctx) => { const c = cl(ctx); return (out) => { const g = ctx.vm.at('grip'); return out.set(g.x + c.x, g.y + c.y, g.z + c.z); }; };
const P = { x: 0, y: 0, z: 0 }, V = { x: 0, y: 0, z: 0 }, CC = { x: 0, y: 0, z: 0 };
const cloudPos = (ctx, jx = 0, jy = 0, jz = 0) => { const c = cl(ctx), g = ctx.vm.at('grip'); P.x = g.x + c.x + jx; P.y = g.y + c.y + jy; P.z = g.z + c.z + jz; return P; };
// reused option objects (the engine reads them at once)
// the cloud is made of soft billows (particle kind 9: three lobes, lit on top), normal-blended so it reads dark on
// the sky and on bright walls; it follows the grip. Lightning inside it: additive soft billows, brief.
const PUFF = { kind: 9, blend: 'normal', follow: 'grip', pos: P, vel: V, size: 0.03, size1: 0.036, life: 2.4, lifeJ: 0.08, fadeIn: 0.35, hold: 0.82, alpha: 0.94, color: '#39414c', color2: '#4a5360', drag: 2 };
const WISP = { kind: 9, blend: 'normal', follow: 'grip', pos: P, vel: V, size: 0.016, size1: 0.024, life: 0.7, fadeIn: 0.1, hold: 0.3, alpha: 0.6, color: '#2e353f', color2: '#3d4551', drag: 3 };
const GLINT = { kind: 9, follow: 'grip', pos: P, size: 0.03, size1: 0.04, life: 0.15, lifeJ: 0.3, fadeIn: 0.01, alpha: 0.6, color: '#e8f6ff', color2: '#5fa8ff' };
const FLAKE = { kind: 0, blend: 'normal', pos: P, vel: V, center: CC, spread: 0.012, size: 0.0042, size1: 0.0034, life: 1.5, fadeIn: 0.15, hold: 0.7, alpha: 0.95, color: SNOW, color2: '#dce8f4', drag: 0.6, swirl: 1.2 };
const SPARK = { kind: 8, size: 0.0016, stretch: 0.025, life: 0.26, color: BOLT, color2: STORM, drag: 4, spread: 0.55 };

function stormCloud(ctx, w) {
  const t = T[w], c = cl(ctx), g = ctx.vm.at('grip'), gx = g.x, gy = g.y, gz = g.z, r = t.r;
  let top = null; // the highest surface point near cu: the cloud floats just above it (the receiver / the guard)
  for (let i = 0; i < 14; i++) { const sp = ctx.vm.surface([t.cu - 0.08, t.cu + 0.08]); if (sp && (!top || sp.p.y > top.y)) top = { x: sp.p.x, y: sp.p.y, z: sp.p.z }; }
  if (!top) { const h = ctx.vm.at(t.cu); top = { x: h.x, y: h.y, z: h.z }; }
  c.x = top.x - gx; c.y = top.y - gy + r * 1.5; c.z = top.z - gz; c.w = w;
  for (let i = 0; i < 17; i++) { // the body: dark billows low and wide, lighter ones on top; drifting in as they grow
    const upper = i >= 11, a = (i / (upper ? 6 : 11)) * Math.PI * 2 + (upper ? 0.5 : 0) + Math.random() * 0.4, rr = r * (upper ? 0.2 + 0.45 * Math.random() : 0.4 + 0.65 * Math.random());
    const jx = Math.cos(a) * rr * 1.5, jz = Math.sin(a) * rr * 0.8, jy = upper ? r * (0.38 + 0.25 * Math.random()) : (Math.random() - 0.5) * r * 0.3;
    PUFF.size = r * (upper ? 1.3 : 1.6) * (0.85 + Math.random() * 0.3); PUFF.size1 = PUFF.size * 1.15;
    PUFF.color = upper ? '#5a6470' : '#262c35'; PUFF.color2 = upper ? '#6b7581' : '#343b46';
    cloudPos(ctx, jx * 1.5, jy, jz * 1.5); V.x = -jx * 0.8; V.y = 0; V.z = -jz * 0.8;
    ctx.vm.emit(PUFF, 1);
  }
  WISP.size = r * 0.55; WISP.size1 = r * 0.8;
  for (let i = 0; i < 7; i++) { // dark wisps pulled in from around it: the cloud gathers
    const a = Math.random() * Math.PI * 2, d = r * (2.6 + Math.random() * 1.4);
    cloudPos(ctx, Math.cos(a) * d, (Math.random() - 0.5) * r, Math.sin(a) * d * 0.6); V.x = -Math.cos(a) * d * 2.4; V.y = 0; V.z = -Math.sin(a) * d * 1.4;
    ctx.vm.emit(WISP, 1);
  }
  ctx.after(0.35, (x) => glints(x, 2));
  ctx.sound('A02:gather');
  snow(ctx, t.snow - t.cloud - 0.4);
}
function glints(ctx, n) { // flashes inside the cloud
  GLINT.size = T[cl(ctx).w].r * 1.6; GLINT.size1 = GLINT.size * 1.3;
  for (let i = 0; i < n; i++) { const r = T[cl(ctx).w].r; cloudPos(ctx, (Math.random() - 0.5) * r * 1.6, (Math.random() - 0.5) * r * 0.5, (Math.random() - 0.5) * r); ctx.vm.emit(GLINT, 1); }
}
function snow(ctx, left) { // flecks drift down out of the cloud, two every 0.13 s
  if (left <= 0) return;
  const r = T[cl(ctx).w].r;
  FLAKE.size = r * 0.17; FLAKE.size1 = r * 0.13;
  const c = cloudPos(ctx); CC.x = c.x; CC.y = c.y; CC.z = c.z; // they swirl slowly round the cloud's vertical axis
  for (let i = 0; i < 2; i++) {
    cloudPos(ctx, (Math.random() - 0.5) * r * 2.2, -r * 0.3, (Math.random() - 0.5) * r * 1.4);
    V.x = (Math.random() - 0.5) * 0.03; V.y = -0.035 - Math.random() * 0.03; V.z = (Math.random() - 0.5) * 0.03;
    ctx.vm.emit(FLAKE, 1);
  }
  ctx.after(0.13, (x) => snow(x, left - 0.13));
}
/** arc k (0, 1, 2): from the cloud into the weapon; 0 to the middle, 1 on to the tip, 2 the whole length + thunder */
function arc(ctx, w, k) {
  const t = T[w], rifle = w === 'rifle', wd = t.wd, from = cloudFn(ctx);
  if (k === 0) ctx.vm.bolt({ path: [from, { u: 0.12 }, { u: 0.3 }, { u: 0.5 }, { u: 0.62 }], life: 0.34, width: wd, jag: 0.14, color: BOLT, color2: HALO, k: 1.2, fork: 0.45 });
  else if (k === 1) ctx.vm.bolt({ path: [from, { u: 0.25 }, { u: 0.5 }, { u: 0.72 }, { u: 0.9 }, 'tip'], life: 0.36, width: wd, jag: 0.14, color: BOLT, color2: HALO, k: 1.2, fork: 0.55 });
  else {
    ctx.vm.bolt({ along: { u0: t.u0, u1: 1, n: 9 }, grow: 0.09, life: 0.5, width: wd * 1.2, jag: 0.12, color: BOLT, color2: HALO, k: 1.3, fork: 0.7, flicker: 0.04 });
    ctx.vm.bolt({ path: [from, { u: 0.45 }], life: 0.42, width: wd, jag: 0.2, color: BOLT, color2: HALO, k: 1.1, fork: 0.4 });
    if (!rifle) ctx.sweep(0.3, 0.3); // not on the rifle: the band's glow adds to the whole surface, and with the flash it turned the long receiver pale grey
    ctx.after(0.16, (x) => x.vm.bolt({ along: { u0: 0.1, u1: 1, n: 6 }, life: 0.22, width: wd * 0.8, color: ICE, color2: HALO, fork: 0.6 }));
  }
  ctx.flash(k === 2 && !rifle ? 0.16 : 0.12, k === 2 ? 0.3 : 0.22); // the flash lifts the whole surface (x the glow colours): kept low so the metal never washes out
  glints(ctx, k === 2 ? 3 : 2);
  SPARK.stretch = rifle ? 0.03 : 0.025; SPARK.size = rifle ? 0.0024 : 0.0017;
  ctx.vm.along(k === 2 ? 16 : 8, { ...SPARK, out: rifle ? 0.9 : 0.6, band: k === 0 ? [0.3, 0.65] : [0.6, 1.05] });
  ctx.sound(k === 2 ? 'A02:thunder' : 'A02:zap');
}
const inspectEvents = (w) => [
  [T[w].cloud, (ctx) => stormCloud(ctx, w)],
  ...T[w].arcs.map((t, k) => [t, (ctx) => arc(ctx, w, k)]),
];

// ---- the kill: cloud, strike, ground arcs, sparks, snow -----------------------------------------------------------
// Per kill state from a small ring (a double kill keeps both strikes in their places). near: 0.25 .. 1 (a knife kill
// at arm's length is drawn smaller), far: 1 .. 1.8 (past ~18 m the strike, the cloud and the flash grow a little so
// the strike still reads at 40 m).
const KR = Array.from({ length: 4 }, () => ({ top: { x: 0, y: 0, z: 0 }, feet: { x: 0, y: 0, z: 0 }, near: 1, far: 1, d: 10 }));
let kri = 0;
const UPN = { x: 0, y: 1, z: 0 };
const KP = { x: 0, y: 0, z: 0 }, KV = { x: 0, y: 0, z: 0 };
const vec = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
const KCLOUD = { kind: 9, pos: KP, vel: KV, size: 1.8, size1: 2.3, life: 2.1, lifeJ: 0.12, fadeIn: 0.12, hold: 0.62, alpha: 0.95, color: '#262c35', color2: '#343b46', drag: 1.2 };
const KGLOW = { kind: 9, pos: KP, size: 2.4, size1: 2.9, life: 0.16, lifeJ: 0.25, fadeIn: 0.01, alpha: 0.55, color: '#eaf6ff', color2: '#6fb6ff' };
const KSPARK = { kind: 8, pos: KP, vel: { x: 0, y: 2.8, z: 0 }, spread: 3.6, size: 0.03, stretch: 0.035, life: 1.0, color: BOLT, color2: STORM, grav: 9.8, drag: 0.4, bounce: 0.35, friction: 0.5, jitter: 0.08 };
const KDOT = { kind: 2, pos: KP, spread: 1.3, size: 0.16, size1: 0.04, life: 0.5, color: BOLT, color2: STORM, drag: 2.5, jitter: 0.2 };
const KPUFF = { kind: 9, pos: KP, vel: KV, spread: 1.35, size: 0.55, size1: 1.6, life: 1.4, fadeIn: 0.05, hold: 0.15, alpha: 0.7, color: SNOW, color2: '#c8d2de', drag: 2.2, jitter: 0.4 }; // powdery, not one solid ball
const KFLAKE = { kind: 0, pos: KP, vel: { x: 0, y: 0.6, z: 0 }, spread: 1.5, size: 0.08, size1: 0.06, life: 2.4, fadeIn: 0.1, hold: 0.75, alpha: 1, color: '#ffffff', color2: '#e3ecf6', drag: 1.2, grav: 1.1, bounce: 0.05, friction: 0.3, jitter: 0.5 };
const KSHOWER = { kind: 0, pos: KP, vel: { x: 0, y: -1.1, z: 0 }, spread: 0.25, size: 0.09, size1: 0.07, life: 2.2, fadeIn: 0.15, hold: 0.7, alpha: 0.95, color: '#ffffff', color2: '#dce8f4', drag: 0.4, jitter: 1.4 };
const KFLARE = { pos: KP, size: 3.2, size1: 0.6, life: 0.3, fadeIn: 0.005, alpha: 1, color: '#eef8ff' };
const KS = { spark: {}, dot: {}, puff: {}, flake: {}, flare: {}, cloud: {}, glow: {}, shower: {} }; // scaled copies (read at once)
function strike(ctx, k, life, width, jit) {
  const f = k.feet;
  vec(KP, k.top.x + (Math.random() - 0.5) * jit, k.top.y - 0.3, k.top.z + (Math.random() - 0.5) * jit);
  return ctx.world.bolt({ from: KP, to: vec(KV, f.x, f.y + 0.05, f.z), life, width: width * k.near * k.far, minPx: width > 0.07 ? 3.2 : 2, segs: 26, jag: 0.085, fork: 0.85, forkLen: 1.8, flicker: 0.045, attack: 0.01, fade: 1.3, color: BOLT, color2: STORM });
}
function groundArc(ctx, k, a, L) { // an arc crawling out over the ground from the feet
  const f = k.feet, x = f.x + Math.cos(a) * L, z = f.z + Math.sin(a) * L, y = ctx.world.ground(x, z);
  ctx.world.bolt({ from: vec(KP, f.x, f.y + 0.06, f.z), to: vec(KV, x, (Math.abs(y - f.y) < 0.6 ? y : f.y) + 0.06, z), normal: UPN, grow: 0.12, life: 0.5 + Math.random() * 0.2, width: 0.04 * k.near * k.far, minPx: 1.5, jag: 0.16, segs: 14, fork: 0.6, forkLen: 0.7, color: ICE, color2: STORM });
}
function cloudGlow(ctx, k, n) { // lightning lighting the cloud up from inside
  Object.assign(KS.glow, KGLOW); KS.glow.size = KGLOW.size * k.far; KS.glow.size1 = KGLOW.size1 * k.far;
  for (let i = 0; i < n; i++) { vec(KP, k.top.x + (Math.random() - 0.5) * 2.2 * k.far, k.top.y + (Math.random() - 0.6) * 0.5, k.top.z + (Math.random() - 0.5) * 2.2 * k.far); ctx.world.emit(KS.glow, 1); }
}
function flare(ctx, k, s0, life) { // the impact flash at the feet, about the same size on screen near and far
  vec(KP, k.feet.x, k.feet.y + 0.35 * k.near, k.feet.z);
  const s = Math.min(3.6, Math.max(0.3, k.d * 0.2)) * s0;
  KS.flare.pos = KP; KS.flare.size = s; KS.flare.size1 = s * 0.2; KS.flare.life = life; KS.flare.fadeIn = 0.005; KS.flare.alpha = 1; KS.flare.color = KFLARE.color;
  ctx.world.sprite(KS.flare);
}
function shower(ctx, k, left) { // snow falling out of the cloud's underside for a while
  if (left <= 0) return;
  Object.assign(KS.shower, KSHOWER); KS.shower.size = KSHOWER.size * k.far; KS.shower.size1 = KSHOWER.size1 * k.far; KS.shower.jitter = KSHOWER.jitter * k.far;
  vec(KP, k.top.x, k.top.y - 0.45, k.top.z); ctx.world.emit(KS.shower, 4);
  ctx.after(0.1, (x) => shower(x, k, left - 0.1));
}

// ---- banner emblem: a storm badge (cloud, bolt, snow) -------------------------------------------------------------
function emblem(g, S) {
  g.save(); g.translate(S / 2, S / 2);
  const gr = g.createRadialGradient(0, -S * 0.1, S * 0.05, 0, 0, S * 0.5); gr.addColorStop(0, '#2b3d55'); gr.addColorStop(1, '#0b121c');
  g.beginPath(); g.arc(0, 0, S * 0.46, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.lineWidth = S * 0.045; g.strokeStyle = STORM; g.stroke();
  g.lineWidth = S * 0.012; g.strokeStyle = 'rgba(223,242,255,0.45)'; g.beginPath(); g.arc(0, 0, S * 0.39, 0, Math.PI * 2); g.stroke();
  // snow: small six-armed flakes
  g.strokeStyle = SNOW; g.lineCap = 'round';
  for (const [x, y, r] of [[-0.24, 0.2, 0.045], [-0.08, 0.31, 0.034], [0.25, 0.24, 0.03], [-0.3, 0.03, 0.026]]) {
    g.lineWidth = Math.max(1, S * 0.012);
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(S * (x - Math.cos(a) * r), S * (y - Math.sin(a) * r)); g.lineTo(S * (x + Math.cos(a) * r), S * (y + Math.sin(a) * r)); g.stroke(); }
  }
  // the bolt, out of the cloud's underside
  const b = [[0.02, -0.1], [0.14, -0.1], [0.04, 0.06], [0.13, 0.06], [-0.06, 0.34], [0.0, 0.12], [-0.08, 0.12]];
  g.shadowColor = STORM; g.shadowBlur = S * 0.08;
  g.beginPath(); b.forEach(([x, y], i) => (i ? g.lineTo(S * x, S * y) : g.moveTo(S * x, S * y))); g.closePath();
  g.fillStyle = '#ffffff'; g.fill();
  g.shadowBlur = 0; g.lineWidth = Math.max(1, S * 0.012); g.strokeStyle = STORM; g.stroke();
  // the cloud: a dark underside, lighter lumps on top
  const lumps = [[-0.17, -0.12, 0.11], [-0.03, -0.2, 0.14], [0.13, -0.14, 0.11], [0.24, -0.08, 0.075], [-0.27, -0.06, 0.07]];
  g.fillStyle = '#6f7d8e'; for (const [x, y, r] of lumps) { g.beginPath(); g.arc(S * x, S * (y + 0.035), S * r, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#dbe5ef'; for (const [x, y, r] of lumps) { g.beginPath(); g.arc(S * x, S * y, S * r * 0.92, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

export default {
  id: 'A02', tier: 'A', zh: '东北风暴', en: "Nor'easter",
  desc: { zh: '石板灰金属上闪烁的白色闪电纹; 拔出时电弧沿刃口奔走; 特殊检视: 刀柄处聚起一团小风暴云, 三道闪电沿武器跳跃, 雪花飘落', en: 'Storm-slate metal with flickering white lightning veins; an arc runs along the edge on draw; special inspect: a small storm cloud gathers at the hilt, lightning jumps along the weapon three times, snow drifts down' },
  swatch: '#5d6b7b',
  layers: {
    primary: {
      albedo: (g, S, R) => { stormField(g, S, R); veinsAlbedo(g, S, strokes(S, 0xa0201, 3, 3), Math.max(1, S / 260)); },
      data: (g, S, R) => veinsData(g, S, R, strokes(S, 0xa0201, 3, 3), Math.max(1.2, S / 190)),
      scale: 4.5, rough: [0.62, 0.3], metal: [0.3, 0.72], edge: ['#a8dcff', 0.4],
      glow: { a: ICE, b: '#6cc4ff', ka: 2.6, kb: 1.8, pulse: [0.8, 0, 1.3, 0], k: [0.55, 1.0, 0.4, 0.9], flicker: [1.0, 2.3, 0.85, 3.2] },
    },
    secondary: {
      albedo: (g, S, R) => { stormField(g, S, R, -0.35); veinsAlbedo(g, S, strokes(S, 0xa0202, 2, 2), Math.max(1, S / 200)); },
      data: (g, S, R) => veinsData(g, S, R, strokes(S, 0xa0202, 2, 2), Math.max(1, S / 150), [40, 60]),
      size: 256, scale: 7, rough: [0.72, 0.5], metal: [0.25, 0.55],
      glow: { a: ICE, b: '#5fb6ff', ka: 1.6, kb: 1.2, pulse: [0.8, 0, 1.3, 0], k: [0.35, 0.8, 0.3, 0.7], flicker: [1.0, 2.3, 0.85, 3.2] },
    },
    accent: { albedo: (g, S, R) => { fill(g, S, '#3b5a78'); grain(g, S, R, 0.14, 40); }, size: 64, scale: 10, rough: [0.38, 0.38], metal: [0.75, 0.75], edge: ['#9fd8ff', 0.35] },
    trim: { albedo: '#dfe6ee', rough: [0.2, 0.2], metal: [0.95, 0.95], edge: ['#e6f6ff', 0.3] },
  },
  fx: {
    color: STORM, color2: BOLT, trail: ['#bfe6ff', '#ffffff'], tracer: '#a8ddff', flash: '#d6f0ff',
    run: [2.2, 2.6, 10], // inspect run bands: thin fast pulses (current in the veins)
    // draw: a crackle, an arc that runs along the edge from the back end to the tip, sparks off it, a re-strike
    draw(ctx) {
      const w = ctx.weapon, rifle = w === 'rifle', wd = T[w]?.wd ?? 0.003;
      ctx.vm.bolt({ along: { u0: T[w]?.u0 ?? -0.2, u1: 1, n: 8 }, grow: 0.2, life: 0.46, width: wd, jag: 0.13, color: BOLT, color2: HALO, k: 1.2, fork: 0.5, flicker: 0.04 });
      ctx.sweep(0.42, 0.45);
      SPARK.stretch = rifle ? 0.03 : 0.025; SPARK.size = rifle ? 0.0022 : 0.0016;
      ctx.vm.along(10, { ...SPARK, out: rifle ? 0.8 : 0.55, band: [-0.1, 0.5] });
      ctx.after(0.2, (x) => { x.vm.along(12, { ...SPARK, out: rifle ? 1 : 0.7, band: [0.7, 1.05] }); x.flash(0.18, 0.26); });
      ctx.after(0.32, (x) => x.vm.bolt({ path: [{ u: 0.15 }, { u: 0.45 }, { u: 0.8 }], life: 0.2, width: wd * 0.8, color: ICE, color2: HALO, fork: 0.5 }));
      ctx.sound('A02:draw');
    },
    attack: 'A02:swing', shot: 'A02:shot',
    // the snap lands on the hit: a short arc along the blade and sparks off the tip
    attackFx(ctx, { heavy }) {
      ctx.after(heavy ? 0.31 : 0.08, (x) => {
        x.vm.bolt({ along: { u0: 0.15, u1: 1, n: 5 }, life: heavy ? 0.2 : 0.14, width: 0.0026, jag: 0.18, color: BOLT, color2: HALO, k: 1.2, fork: 0.6 });
        x.vm.along(heavy ? 9 : 6, { ...SPARK, size: 0.0015, out: 0.7, band: [0.75, 1.05] });
        x.sound('A02:snap', { heavy });
      });
    },
    shotFx(ctx) {
      ctx.vm.bolt({ along: { u0: 0.3, u1: 1, n: 6 }, life: 0.16, width: 0.0042, jag: 0.15, color: BOLT, color2: HALO, k: 1.2, fork: 0.5 });
      ctx.vm.along(8, { ...SPARK, size: 0.0022, stretch: 0.03, out: 1.0, band: [0.8, 1.02] });
    },
  },
  inspect: Object.fromEntries(Object.keys(T).map((w) => [w, { events: inspectEvents(w), flourish: T[w].flourish }])),
  kill: {
    banner: { zh: '东北风暴', en: "NOR'EASTER", color: STORM, emblem },
    /** world effect at the victim, seen by everyone: cloud, the strike + re-strikes, ground arcs, sparks, snow */
    world(ctx, pos, dir) {
      const c = ctx.world, gy = c.ground(pos), fy = Math.abs(gy - (pos.y - 0.95)) < 0.8 ? gy : pos.y - 0.95, e = c.eye();
      const k = KR[kri = (kri + 1) % KR.length];
      k.d = Math.hypot(e.x - pos.x, e.y - pos.y, e.z - pos.z); k.near = Math.min(1, Math.max(0.25, k.d / 6)); k.far = Math.min(1.8, Math.max(1, k.d / 18));
      vec(k.feet, pos.x, fy, pos.z);
      vec(k.top, pos.x + (Math.random() - 0.5) * 0.8, fy + 5.6 + 0.6 * k.far, pos.z + (Math.random() - 0.5) * 0.8);
      Object.assign(KS.spark, KSPARK, { size: KSPARK.size * k.near * k.far, spread: KSPARK.spread * (0.5 + 0.5 * k.near) });
      Object.assign(KS.dot, KDOT, { size: KDOT.size * k.near * k.far, size1: KDOT.size1 * k.near, spread: KDOT.spread * k.near });
      Object.assign(KS.puff, KPUFF, { size: KPUFF.size * k.near, size1: KPUFF.size1 * k.near, spread: KPUFF.spread * k.near, jitter: KPUFF.jitter * k.near });
      Object.assign(KS.flake, KFLAKE, { size: KFLAKE.size * (0.5 + 0.5 * k.near) * k.far });
      Object.assign(KS.cloud, KCLOUD);
      for (let i = 0; i < 18; i++) { // the cloud above: dark billows low and wide, lighter ones on top, spreading out
        const upper = i >= 12, a = Math.random() * Math.PI * 2, r = (upper ? 0.2 + Math.random() * 1.1 : 0.3 + Math.random() * 1.8) * k.far;
        vec(KP, k.top.x + Math.cos(a) * r, k.top.y + (upper ? 0.35 + Math.random() * 0.4 : (Math.random() - 0.5) * 0.4) * k.far, k.top.z + Math.sin(a) * r);
        vec(KV, Math.cos(a) * 0.45, 0.04, Math.sin(a) * 0.45);
        KS.cloud.size = (upper ? 1.5 : 1.9) * (0.85 + Math.random() * 0.3) * k.far; KS.cloud.size1 = KS.cloud.size * 1.25;
        KS.cloud.color = upper ? '#4d5663' : '#20262e'; KS.cloud.color2 = upper ? '#5d6773' : '#2e3540';
        c.emitSolid(KS.cloud, 1);
      }
      cloudGlow(ctx, k, 2);
      ctx.after(0.07, (x) => { // the strike
        strike(x, k, 0.55, 0.14, 0.5); strike(x, k, 0.3, 0.06, 1.2);
        flare(x, k, 1, 0.3);
        x.world.ring({ pos: k.feet, r0: 0.25 * k.near, r1: 3.4 * k.near * k.far, width: 0.32 * k.near * k.far, width1: 0.05 * k.near, life: 0.6, color: '#e3f4ff', color2: DEEP, k: 1.2 });
        x.world.ring({ pos: k.feet, radius: 0.9 * k.near * k.far, width: 0.5 * k.near, fill: true, life: 0.32, color: '#9fd8ff', k: 0.9 });
        vec(KP, k.feet.x, k.feet.y + 0.1, k.feet.z); KS.spark.pos = KP; x.world.emit(KS.spark, 26);
        vec(KP, k.feet.x, k.feet.y + 0.5 * k.near, k.feet.z); KS.dot.pos = KP; x.world.emit(KS.dot, 12);
        cloudGlow(x, k, 4);
        const a0 = Math.random() * Math.PI * 2;
        for (let i = 0; i < 6; i++) x.after(0.02 + i * 0.05, (y) => groundArc(y, k, a0 + (i * Math.PI * 2) / 6 + (Math.random() - 0.5) * 0.6, (1.5 + Math.random() * 1.4) * (0.4 + 0.6 * k.near) * k.far));
        vec(KP, pos.x, pos.y - 0.2, pos.z); vec(KV, dir.x * 0.6, 0.35, dir.z * 0.6); KS.puff.pos = KP; KS.puff.vel = KV; x.world.emitSolid(KS.puff, 8); // the snow puff
        vec(KP, pos.x, pos.y + 0.6, pos.z); KS.flake.pos = KP; x.world.emit(KS.flake, 24);
        shower(x, k, 1.2);
      });
      for (const [t, l] of [[0.26, 0.16], [0.44, 0.13]]) ctx.after(t, (x) => { strike(x, k, l, 0.08, 0.4); cloudGlow(x, k, 2); flare(x, k, 0.65, 0.18); });
    },
    // killer only: the thunder crack; the rumble grows longer with the streak (p.streak = 1 .. 5+)
    sound: 'A02:kill',
  },
  registerAudio(engine, key) {
    const crackle = (v, n, t0, span, g, f0 = 2600, f1 = 9000) => { for (let i = 0; i < n; i++) v.click(t0 + v.rand() * span, { f: f0 + v.rand() * (f1 - f0), q: 3 + v.rand() * 3, gain: g * (0.35 + v.rand() * 0.65) }); };
    // a long low noise bed with a rolling envelope (the kit's bursts read a 1 s buffer; this one loops)
    const rumble = (v, at, dur, { f = 170, f1 = 70, gain = 1, rolls = 4, attack = 0.04 } = {}) => {
      const ac = v.ac, t = v.t + at, end = t + dur;
      const src = ac.createBufferSource(); src.buffer = v.pinkBuf; src.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.setValueAtTime(f * v.pitch, t); lp.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * v.pitch), end);
      const lp2 = ac.createBiquadFilter(); lp2.type = 'lowpass'; lp2.Q.value = 0.5; lp2.frequency.value = f * 1.6 * v.pitch;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack);
      const span = Math.max(0.05, dur - attack - 0.12);
      for (let i = 0; i < rolls; i++) { // swells that get weaker: the roll of distant thunder
        const k = 1 - i / (rolls + 0.5), a = t + attack + (span * (i + 0.35 + v.rand() * 0.3)) / rolls, b = t + attack + (span * (i + 0.85)) / rolls;
        g.gain.linearRampToValueAtTime(gain * k * (0.35 + 0.2 * v.rand()), a); g.gain.linearRampToValueAtTime(gain * k * (0.7 + 0.3 * v.rand()), b);
      }
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      src.connect(lp).connect(lp2).connect(g).connect(v.out);
      src.start(t, v.rand() * 0.9); src.stop(end + 0.02); v.track(src, end + 0.02);
    };
    // an electric buzz: a saw through a band (the hum of an arc)
    const buzz = (v, at, dur, { f = 110, band = 2400, q = 3, gain = 0.02, attack = 0.005 } = {}) => {
      const ac = v.ac, t = v.t + at;
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * v.pitch, t); o.frequency.linearRampToValueAtTime(f * 0.92 * v.pitch, t + dur);
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = band * v.pitch; bp.Q.value = q;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(bp).connect(g).connect(v.out); o.start(t); o.stop(t + dur + 0.02); v.track(o, t + dur + 0.02);
    };
    // the crack of a small arc. Levels are for a settled mix (measured offline after the bus compressors have come
    // up): g = 1 is about -40 dB short-term (50 ms) and -21 dBFS peak; the rifle shot is -7 / -0.2.
    const zap = (v, at, g = 1) => {
      v.click(at, { f: 4200, q: 1.5, gain: 0.2 * g });
      v.noise(at + 0.001, 0.03, { type: 'highpass', f: 2400, q: 0.7, gain: 0.1 * g, attack: 0.0015 }); // the snap itself
      v.noise(at, 0.09, { type: 'bandpass', f: 7500, f1: 1700, q: 2.2, gain: 0.055 * g });
      buzz(v, at, 0.12, { f: 120, band: 2600, gain: 0.025 * g });
      crackle(v, 6, at + 0.01, 0.12, 0.11 * g);
    };
    engine.register(key, 'A02:draw', (v) => {
      crackle(v, 16, 0, 0.34, 0.09);
      buzz(v, 0, 0.32, { f: 96, band: 1500, q: 2.5, gain: 0.028, attack: 0.2 }); // charging
      v.tone(0.02, 0.26, { f: 900, f1: 2600, gain: 0.007, attack: 0.15 });
      zap(v, 0.2, 0.9);
      v.noise(0.2, 0.3, { type: 'highpass', f: 5200, q: 0.7, gain: 0.014, attack: 0.01 }); // sizzle
    }, { gain: 0.9 });
    engine.register(key, 'A02:swing', (v) => { // a light crackle on the air of the swing
      v.noise(0, 0.18, { type: 'bandpass', f: 2400, f1: 5600, q: 1.4, gain: 0.045, attack: 0.03 });
      crackle(v, 4, 0.03, 0.12, 0.1);
    }, { gain: 0.8 });
    engine.register(key, 'A02:snap', (v, p) => { zap(v, 0, p.heavy ? 1.15 : 0.9); v.tone(0, 0.12, { type: 'triangle', f: 2349, f1: 1760, gain: 0.012 }); }, { gain: 0.85 });
    engine.register(key, 'A02:shot', (v) => {
      zap(v, 0.005, 0.85);
      v.noise(0.01, 0.35, { type: 'highpass', f: 4800, q: 0.7, gain: 0.012, attack: 0.01 });
      crackle(v, 8, 0.05, 0.3, 0.06);
    }, { gain: 0.85 });
    engine.register(key, 'A02:gather', (v) => { // wind swelling round the cloud + a far rumble
      v.noise(0, 1.3, { type: 'bandpass', f: 380, f1: 900, q: 0.9, gain: 0.026, attack: 0.7, curve: 'lin', pink: true });
      v.noise(0.1, 1.1, { type: 'bandpass', f: 1600, f1: 2600, q: 4, gain: 0.007, attack: 0.5, curve: 'lin' }); // a thin whistle
      rumble(v, 0.15, 1.5, { f: 130, f1: 60, gain: 0.13, rolls: 2, attack: 0.5 });
    }, { gain: 0.85 });
    engine.register(key, 'A02:zap', (v) => { zap(v, 0, 1); v.noise(0.01, 0.16, { type: 'highpass', f: 5500, gain: 0.012 }); }, { gain: 0.85 });
    engine.register(key, 'A02:thunder', (v) => {
      zap(v, 0, 1.1);
      v.noise(0.004, 0.06, { type: 'highpass', f: 1600, q: 0.6, gain: 0.03 });
      v.noise(0.01, 0.2, { type: 'bandpass', f: 1200, f1: 420, q: 0.9, gain: 0.03 });
      rumble(v, 0.04, 1.0, { f: 180, f1: 65, gain: 0.17, rolls: 3 });
    }, { gain: 0.85 });
    // kill: a close thunder crack (tearing crackle + broadband crack), a rumble 0.7 s long at streak 1 growing 0.45 s
    // per step (more rolls), an electric ring two semitones higher per step; 2+: a zap, 3+: a second (echo) crack,
    // 5+: a deep boom and a long sizzle. Sits where the reference theme's kill sits, well under the shot.
    engine.register(key, 'A02:kill', (v, p) => {
      const n = Math.max(1, Math.min(5, p.streak | 0)), L = 0.7 + 0.45 * (n - 1), up = 2 ** ((2 * (n - 1)) / 12);
      v.noise(0, 0.06, { type: 'highpass', f: 1700, q: 0.6, gain: 0.045, attack: 0.0015 });
      v.noise(0.004, 0.24, { type: 'bandpass', f: 1500, f1: 480, q: 0.9, gain: 0.04 });
      crackle(v, 12 + 4 * n, 0, 0.14 + 0.03 * n, 0.08, 2000, 8000);
      rumble(v, 0.03, L, { f: 190, f1: 62, gain: 0.19 + 0.03 * n, rolls: 2 + n });
      v.tone(0.01, 0.4 + 0.08 * n, { f: 64, f1: 36, gain: 0.03 + 0.007 * n, attack: 0.008 });
      v.tone(0, 0.55, { type: 'triangle', f: 1174.7 * up, gain: 0.013, attack: 0.003 });
      v.tone(0.025, 0.6, { f: 1760 * up, gain: 0.011, attack: 0.003 });
      if (n >= 2) zap(v, 0.06, 0.55);
      if (n >= 3) { v.noise(0.28, 0.2, { type: 'bandpass', f: 900, f1: 320, q: 0.8, gain: 0.035 }); crackle(v, 8, 0.28, 0.2, 0.06, 1500, 5000); }
      if (n >= 5) { v.tone(0.05, 0.9, { f: 48, f1: 30, gain: 0.04, attack: 0.02 }); v.noise(0.15, 1.2, { type: 'highpass', f: 6000, q: 0.5, gain: 0.012, attack: 0.3, curve: 'lin' }); }
    }, { gain: 0.9 });
  },
};
