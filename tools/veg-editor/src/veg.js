// Procedural vegetation generators. generatePlant(type, params) is PURE and deterministic: the same type + params
// (incl. seed) always yields the same geometry, instance transforms and colours (generator version GEN_VERSION).
// Output is renderer-agnostic plant-local data (y up, base at origin), see plantObject.js for turning it into meshes.
import * as THREE from 'three';
import { Rng } from './rng.js';
import { MeshBuilder, InstSet, v3 } from './geom.js';

export const GEN_VERSION = '1.0';
const UP = [0, 1, 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ parameter schema (UI + export)
// common sliders: height, canopyRadius, trunkThickness, foliageDensity, leafSize, hue, saturation, lightness, seasonTint, seed
export const TYPES = {
  oak: { label: '橡树', group: '阔叶乔木' },
  maple: { label: '枫树', group: '阔叶乔木' },
  pine: { label: '松 / 云杉', group: '针叶树' },
  shrub: { label: '灌木', group: '灌木' },
  hedge: { label: '绿篱', group: '灌木' },
  grass: { label: '草丛', group: '地被' },
  flowers: { label: '花卉 / 花坛', group: '地被' },
};
export const TYPE_ORDER = ['oak', 'maple', 'pine', 'shrub', 'hedge', 'grass', 'flowers'];

/** slider definitions per type: [key, label, min, max, step] */
export function sliderDefs(type) {
  const tree = type === 'oak' || type === 'maple' || type === 'pine';
  const s = [];
  const H = { oak: [4, 25], maple: [4, 22], pine: [3, 28], shrub: [0.4, 3.5], hedge: [0.4, 3], grass: [0.1, 1.5], flowers: [0.15, 1.2] }[type];
  const R = { oak: [1.5, 12], maple: [1.5, 9], pine: [0.8, 6], shrub: [0.3, 3], hedge: [0.2, 1.2], grass: [0.1, 1.5], flowers: [0.3, 4] }[type];
  s.push(['height', '高度 (m)', H[0], H[1], 0.1]);
  s.push(['canopyRadius', type === 'hedge' ? '半宽 (m)' : type === 'flowers' ? '花坛半径 (m)' : type === 'grass' ? '草丛半径 (m)' : '树冠半径 (m)', R[0], R[1], 0.05]);
  if (type === 'hedge') s.push(['hedgeLength', '绿篱长度 (m)', 1, 30, 0.1]);
  if (tree) s.push(['trunkThickness', '树干粗细 (m)', type === 'pine' ? 0.12 : 0.15, type === 'pine' ? 1.0 : 1.6, 0.01]);
  if (type === 'shrub') s.push(['trunkThickness', '枝干粗细 (m)', 0.01, 0.12, 0.005]);
  s.push(['foliageDensity', type === 'flowers' ? '花/叶密度' : type === 'grass' ? '草叶密度' : '叶量密度', 0.2, 1.6, 0.01]);
  s.push(['leafSize', type === 'flowers' ? '花朵大小' : type === 'grass' ? '叶片宽度' : '叶片大小', 0.5, 2.0, 0.01]);
  s.push(['hue', '色相 (°)', 0, 360, 1]);
  s.push(['saturation', '饱和度 (%)', 0, 100, 1]);
  s.push(['lightness', '明度 (%)', 8, 70, 1]);
  s.push(['seasonTint', type === 'maple' ? '季相 (秋色程度)' : '季相 (泛黄)', 0, 1, 0.01]);
  return s;
}

export function defaultParams(type, seed = 1234) {
  const base = {
    oak: { height: 14, canopyRadius: 6.5, trunkThickness: 0.95, foliageDensity: 0.9, leafSize: 1.0, hue: 94, saturation: 30, lightness: 35, seasonTint: 0.1 },
    maple: { height: 12, canopyRadius: 4.8, trunkThickness: 0.5, foliageDensity: 0.95, leafSize: 1.0, hue: 92, saturation: 36, lightness: 33, seasonTint: 0.6, season: 'summer' },
    pine: { height: 14, canopyRadius: 3.2, trunkThickness: 0.42, foliageDensity: 1.0, leafSize: 1.0, hue: 128, saturation: 22, lightness: 23, seasonTint: 0 },
    shrub: { height: 1.5, canopyRadius: 1.0, trunkThickness: 0.035, foliageDensity: 1.0, leafSize: 1.0, hue: 102, saturation: 30, lightness: 30, seasonTint: 0.05, form: 'round' },
    hedge: { height: 1.3, canopyRadius: 0.45, hedgeLength: 6, foliageDensity: 1.0, leafSize: 1.0, hue: 108, saturation: 32, lightness: 26, seasonTint: 0 },
    grass: { height: 0.45, canopyRadius: 0.35, foliageDensity: 1.0, leafSize: 1.0, hue: 82, saturation: 34, lightness: 38, seasonTint: 0.15 },
    flowers: { height: 0.45, canopyRadius: 1.2, foliageDensity: 1.0, leafSize: 1.0, hue: 105, saturation: 30, lightness: 30, seasonTint: 0, flowerColor: '#b8434f' },
  }[type];
  const p = { ...base, seed };
  p.color = hslHex(p.hue, p.saturation, p.lightness);
  return p;
}

export function hslHex(h, s, l) {
  const c = new THREE.Color(); c.setHSL(((h % 360) + 360) % 360 / 360, s / 100, l / 100, THREE.SRGBColorSpace);
  return '#' + c.getHexString(THREE.SRGBColorSpace);
}
/** footprint radius used for map icons / ghost (hedge: half width) */
export function footprint(type, p) { return p.canopyRadius; }

// ------------------------------------------------------------------ colour helpers (input sRGB HSL, output linear rgb)
const _c = new THREE.Color();
function hslLin(h, s, l) { _c.setHSL((((h % 360) + 360) % 360) / 360, clamp(s, 0, 1), clamp(l, 0, 1), THREE.SRGBColorSpace); return [_c.r, _c.g, _c.b]; }
function hexHsl(hex) { _c.set(hex); const o = {}; _c.getHSL(o, THREE.SRGBColorSpace); return [o.h * 360, o.s, o.l]; }

/** foliage colour for one card: base HSL from params, season yellowing, per-instance jitter, then multiplied by ao */
function leafCol(p, rng, ao, hueJ = 4) {
  const st = p.seasonTint || 0;
  let h = p.hue, s = p.saturation / 100, l = p.lightness / 100;
  h = lerp(h, 50, st * 0.55); s = s * (1 + st * 0.25); l = l * (1 + st * 0.25);
  h += rng.gauss() * hueJ; s *= 1 + rng.gauss() * 0.1; l *= 1 + rng.gauss() * 0.09;
  const c = hslLin(h, s, l);
  return [c[0] * ao, c[1] * ao, c[2] * ao];
}
const AUTUMN = ['#7d8a3a', '#b5a23a', '#d4a235', '#d07d2a', '#c25a24', '#a8361f', '#8c2a1e'];
function autumnCol(p, rng, field, ao) {
  const st = p.seasonTint || 0;
  const v = clamp(field * 0.55 + st * 0.6 + rng.gauss() * 0.1 - 0.05, 0, 0.999);
  const [h0, s0, l0] = hexHsl(AUTUMN[Math.floor(v * AUTUMN.length)]);
  const c = hslLin(h0 + rng.gauss() * 4, s0 * 0.82 * (1 + rng.gauss() * 0.08), l0 * 0.82 * (1 + rng.gauss() * 0.08));
  return [c[0] * ao, c[1] * ao, c[2] * ao];
}

// ------------------------------------------------------------------ crown envelope (deformed ellipsoid)
function makeEnvelope(rng, center, radii, nLumps, amp) {
  const lumps = [];
  for (let i = 0; i < nLumps; i++) lumps.push({ d: rng.unit(), a: rng.range(-amp * 0.45, amp), s: rng.range(2.5, 6) });
  const f = (dir) => { let k = 1; for (const L of lumps) k += L.a * Math.exp((v3.dot(dir, L.d) - 1) * L.s); return Math.max(0.45, k); };
  const local = (p) => [(p[0] - center[0]) / radii[0], (p[1] - center[1]) / radii[1], (p[2] - center[2]) / radii[2]];
  return {
    center, radii, f,
    /** 0 at centre, 1 on the envelope surface */
    rel(p) { const q = local(p), l = v3.len(q) || 1e-6; return l / f(v3.mul(q, 1 / l)); },
    normal(p) { const q = local(p); return v3.norm([q[0] / radii[0], q[1] / radii[1], q[2] / radii[2]]); },
    /** distance from p along unit dir until leaving the envelope */
    dist(p, dir, max) {
      let t = 0; const st = Math.max(0.08, Math.min(radii[0], radii[1]) / 30);
      while (t < max) { t += st; if (this.rel(v3.add(p, v3.mul(dir, t))) > 1) return t; }
      return max;
    },
  };
}

function curvePath(start, dir, len, segs, rng, upBend, gnarl, gravity = 0) {
  const pts = [start]; let d = dir.slice(); let p = start.slice();
  const st = len / segs;
  for (let i = 0; i < segs; i++) {
    const g = rng.unit();
    d = v3.norm([d[0] + g[0] * gnarl, d[1] + g[1] * gnarl + upBend - gravity * (i / segs), d[2] + g[2] * gnarl]);
    p = v3.add(p, v3.mul(d, st)); pts.push(p);
  }
  return pts;
}
const pointAt = (pts, t) => { const f = clamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return v3.lerp(pts[i], pts[i + 1], f - i); };
const dirAt = (pts, t) => { const f = clamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)); return v3.norm(v3.sub(pts[i + 1], pts[i])); };
const perp = (d, ang) => { const a = Math.abs(d[1]) < 0.95 ? v3.norm(v3.cross(d, UP)) : [1, 0, 0]; const b = v3.cross(d, a); return v3.add(v3.mul(a, Math.cos(ang)), v3.mul(b, Math.sin(ang))); };

// ------------------------------------------------------------------ broadleaf (oak / maple)
const SPECIES = {
  oak: { salt: 11, bole: 0.26, trunkFrac: 0.22, vr: 0.42, lumps: 9, lumpAmp: 0.3, limbs: [5, 7], elev: [0.22, 0.75], gnarl: 0.32, upBend: 0.06, b2: 1.2, cardDens: 6.6, cardSize: 0.85, tex: 'oak', bark: 'oak' },
  maple: { salt: 23, bole: 0.3, trunkFrac: 0.5, vr: 0.5, lumps: 7, lumpAmp: 0.17, limbs: [6, 8], elev: [0.6, 1.05], gnarl: 0.2, upBend: 0.05, b2: 1.35, cardDens: 6.2, cardSize: 0.8, tex: 'maple', bark: 'maple' },
};

function broadleaf(type, p) {
  const sp = SPECIES[type];
  const rng = new Rng(p.seed, sp.salt);
  const H = p.height, R = p.canopyRadius, Tr = p.trunkThickness / 2;
  const bole = H * sp.bole * rng.range(0.9, 1.1);
  const cH = (H - bole) / 2;
  const center = [rng.range(-0.04, 0.04) * R, bole + cH, rng.range(-0.04, 0.04) * R];
  const env = makeEnvelope(rng, center, [R, cH, R * rng.range(0.9, 1.05)], sp.lumps, sp.lumpAmp);
  const wood = new MeshBuilder();
  // trunk
  const trunkTop = bole + (H - bole) * sp.trunkFrac;
  const lean = rng.unit(); lean[1] = 0;
  const trunk = [];
  for (let i = 0; i <= 8; i++) {
    const t = Math.pow(i / 8, 1.5), y = trunkTop * t;
    trunk.push([lean[0] * 0.03 * H * t * t + Math.sin(t * 5 + p.seed) * 0.04 * Tr * 4, y, lean[2] * 0.03 * H * t * t + Math.cos(t * 4 + p.seed) * 0.04 * Tr * 4]);
  }
  const trunkR = (t) => Tr * (1 - 0.42 * t) * (1 + 0.4 * Math.exp(-t * trunkTop / 0.4));
  wood.tube(trunk, trunk.map((q) => trunkR(q[1] / trunkTop)), 10);
  const anchors = []; // [pos, dir, depth]
  // limbs
  const nL = rng.int(sp.limbs[0], sp.limbs[1]);
  const limbs = [];
  for (let i = 0; i < nL + 1; i++) {
    const leader = i === nL;
    const tH = leader ? 1 : clamp(lerp(0.55, 1, (i + rng.range(0.2, 0.8)) / nL), 0, 1);
    const start = pointAt(trunk, Math.pow(tH, 1 / 1.5));
    const az = i * 2.39996 + rng.range(-0.3, 0.3);
    const el = leader ? rng.range(1.25, 1.45) : rng.range(sp.elev[0], sp.elev[1]);
    const dir = [Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)];
    const len = Math.max(0.6, env.dist(start, dir, R * 3 + H) * rng.range(0.72, 0.9));
    const pts = curvePath(start, dir, len, 6, rng, sp.upBend, sp.gnarl);
    const r0 = trunkR(tH) * (leader ? 0.75 : rng.range(0.5, 0.68));
    wood.tube(pts, pts.map((_, k) => Math.max(0.02, r0 * (1 - 0.78 * k / 6))), r0 > 0.12 ? 8 : 6);
    limbs.push({ pts, len, r0 });
    for (let k = 3; k <= 6; k++) anchors.push([pts[k], dirAt(pts, k / 6), 1]);
  }
  // secondary branches
  for (const L of limbs) {
    const n = clamp(Math.round(L.len * sp.b2), 3, 10);
    for (let j = 0; j < n; j++) {
      const t = 0.28 + 0.68 * (j + rng.range(0.1, 0.9)) / n;
      const start = pointAt(L.pts, t), pd = dirAt(L.pts, t);
      const side = perp(pd, j * 2.39996 + rng.range(0, 6.28));
      const dir = v3.norm(v3.add(v3.add(v3.mul(pd, 0.55), v3.mul(side, 0.9)), [0, 0.2, 0]));
      const len = Math.min(env.dist(start, dir, R * 2) * rng.range(0.8, 1.0), L.len * 0.65);
      if (len < 0.35) { anchors.push([start, dir, 2]); continue; }
      const pts = curvePath(start, dir, len, 4, rng, 0.04, sp.gnarl * 1.2, 0.05);
      const r0 = Math.max(0.012, L.r0 * (1 - 0.78 * t) * 0.62);
      wood.tube(pts, pts.map((_, k) => Math.max(0.008, r0 * (1 - 0.8 * k / 4))), r0 > 0.05 ? 5 : 4);
      // twigs (no geometry) -> leaf anchors along the outer part, fanning out
      for (let k = 1; k <= 4; k++) {
        const q = pts[k], dq = dirAt(pts, k / 4);
        anchors.push([q, dq, 3]);
        const tw = perp(dq, rng.range(0, 6.28));
        anchors.push([v3.add(q, v3.mul(v3.norm(v3.add(dq, tw)), 0.35 * Math.min(1.5, R / 3))), dq, 3]);
      }
    }
  }
  // leaf cards
  const area = 4 * Math.PI * Math.pow((Math.pow(R * R, 1.6) + 2 * Math.pow(R * cH, 1.6)) / 3, 1 / 1.6);
  const N = Math.round(clamp(sp.cardDens * p.foliageDensity * area / Math.pow(p.leafSize, 1.3), 40, 6000));
  const cards = new InstSet();
  const autumn = type === 'maple' && p.season === 'autumn';
  const ph = [rng.range(0, 6), rng.range(0, 6), rng.range(0, 6)];
  const outer = anchors.filter((a) => a[2] >= 2);
  for (let i = 0; i < N; i++) {
    const pool = rng.next() < 0.8 && outer.length ? outer : anchors;
    const a = pool[Math.floor(rng.next() * pool.length) % pool.length];
    const j = rng.unit();
    let pos = v3.add(a[0], v3.mul(j, rng.range(0.1, 0.75) * p.leafSize));
    let rel = env.rel(pos);
    if (rel < 0.55) { const s = rng.range(0.58, 0.95) / Math.max(0.05, rel); pos = v3.add(center, v3.mul(v3.sub(pos, center), s)); rel = env.rel(pos); }
    if (rel > 1.08) { const s = rng.range(0.92, 1.04) / rel; pos = v3.add(center, v3.mul(v3.sub(pos, center), s)); rel = env.rel(pos); }
    if (pos[1] < bole * 0.85) pos[1] = bole * 0.85 + rng.range(0, 0.4);
    const cn = env.normal(pos);
    const yA = v3.norm(v3.add(v3.add(v3.mul(cn, 0.7), v3.mul(a[1], 0.45)), v3.add(v3.mul(rng.unit(), 0.65), [0, -0.15, 0])));
    const zH = v3.norm(v3.add(cn, v3.mul(rng.unit(), 0.8)));
    const s = sp.cardSize * p.leafSize * rng.range(0.78, 1.22);
    const hRel = clamp((pos[1] - bole) / (H - bole), 0, 1);
    const ao = clamp(0.38 + 0.6 * Math.pow(smooth(rel), 1.3) + 0.2 * hRel + 0.08 * cn[1], 0.3, 1.15);
    const col = autumn
      ? autumnCol(p, rng, 0.5 + 0.25 * Math.sin(pos[0] * 0.7 + ph[0]) * Math.cos(pos[2] * 0.6 + ph[1]) + 0.25 * (hRel - 0.4) + 0.15 * (rel - 0.8), ao)
      : leafCol(p, rng, ao);
    cards.push(pos, yA, zH, s, s, col, cn);
  }
  return { wood: [{ kind: sp.bark, geo: wood.build() }], cards: [{ kind: sp.tex, ...cards.pack() }] };
}

// ------------------------------------------------------------------ conifer (pine / spruce): layered whorls, conical
function conifer(p) {
  const rng = new Rng(p.seed, 31);
  const H = p.height, R = p.canopyRadius, Tr = p.trunkThickness / 2;
  const wood = new MeshBuilder();
  const lean = rng.unit(); lean[1] = 0;
  const trunk = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; trunk.push([lean[0] * 0.015 * H * t * t, H * t, lean[2] * 0.015 * H * t * t]); }
  const trunkR = (t) => Math.max(0.01, Tr * Math.pow(1 - t, 0.9) * (1 + 0.45 * Math.exp(-t * H / 0.3)));
  wood.tube(trunk, trunk.map((_, i) => trunkR(i / 10)), 8);
  const cards = new InstSet();
  const hb = H * rng.range(0.07, 0.15);
  const ws = clamp(H / rng.range(22, 28), 0.28, 0.75);
  const spray = 0.95 * p.leafSize;
  let y = hb, wi = 0;
  while (y < H - 0.25) {
    const rel = (y - hb) / (H - hb);
    const L0 = R * Math.pow(1 - rel, 0.92) * (1 + 0.08 * Math.sin(wi * 1.7)) + 0.18;
    const k = rng.int(6, 8), az0 = rng.range(0, 6.28);
    const tc = pointAt(trunk, y / H);
    for (let j = 0; j < k; j++) {
      const az = az0 + (j / k) * Math.PI * 2 + rng.range(-0.25, 0.25);
      const L = L0 * rng.range(0.78, 1.08);
      const pitch = lerp(-0.32, 0.4, rel) + rng.gauss() * 0.07;
      const hd = [Math.cos(az), 0, Math.sin(az)];
      const dir = v3.norm([hd[0] * Math.cos(pitch), Math.sin(pitch), hd[2] * Math.cos(pitch)]);
      const droop = L * lerp(0.16, 0.04, rel);
      const pts = [tc, v3.add(v3.add(tc, v3.mul(dir, L * 0.5)), [0, -droop * 0.6, 0]), v3.add(v3.add(tc, v3.mul(dir, L)), [0, -droop * 0.6 + L * 0.06, 0])];
      if (L > 0.45) { const r0 = Math.max(0.012, Tr * 0.22 * (1 - rel) + 0.012); wood.tube(pts, [r0, r0 * 0.55, 0.004], 4); }
      const nC = Math.max(2, Math.round((L / (0.17 * p.leafSize)) * p.foliageDensity));
      const cn = v3.norm([hd[0], 0.45, hd[2]]);
      for (let c = 0; c < nC; c++) {
        const t = clamp(0.12 + 0.88 * (c + rng.range(0.2, 0.8)) / nC, 0, 1);
        const q = t < 0.5 ? v3.lerp(pts[0], pts[1], t * 2) : v3.lerp(pts[1], pts[2], t * 2 - 1);
        const bd = dirAt(pts, t);
        const sideA = (c % 2 ? 1 : -1) * rng.range(0.25, 0.85);
        const ca = Math.cos(sideA), sa = Math.sin(sideA);
        let yA = v3.norm([bd[0] * ca - bd[2] * sa, bd[1] - 0.12 * (1 - rel), bd[0] * sa + bd[2] * ca]);
        const zH = v3.norm(v3.add([0, 1, 0], v3.mul(rng.unit(), 0.5)));
        const s = spray * (0.55 + 0.45 * (1 - t * 0.6)) * rng.range(0.85, 1.15) * Math.min(1, 0.45 + L / 1.2);
        const ao = clamp(0.38 + 0.55 * t + 0.18 * rel - 0.06 * (1 - rel), 0.3, 1.1);
        cards.push(q, yA, zH, s, s, leafCol(p, rng, ao, 3), cn);
      }
    }
    y += ws * rng.range(0.85, 1.15); wi++;
  }
  // leader tuft
  const top = pointAt(trunk, 0.97);
  for (let i = 0; i < 6; i++) {
    const yA = v3.norm(v3.add([0, 1, 0], v3.mul(rng.unit(), 0.5)));
    cards.push(v3.add(top, [0, -0.25 - i * 0.1, 0]), yA, rng.unit(), spray * 0.55, spray * 0.55, leafCol(p, rng, 1.0, 3), [0, 1, 0]);
  }
  return { wood: [{ kind: 'pine', geo: wood.build() }], cards: [{ kind: 'needle', ...cards.pack() }] };
}

// ------------------------------------------------------------------ shrub (round / natural) and hedge (box)
function shrub(p) {
  const rng = new Rng(p.seed, 51);
  const H = p.height, R = p.canopyRadius, natural = p.form === 'natural';
  const center = [0, H * 0.52, 0], radii = [R, H * 0.5, R * rng.range(0.88, 1.05)];
  const env = makeEnvelope(rng, center, radii, natural ? 7 : 4, natural ? 0.32 : 0.07);
  const wood = new MeshBuilder();
  const nS = rng.int(4, 7);
  for (let i = 0; i < nS; i++) {
    const b = [rng.range(-0.15, 0.15) * R, 0, rng.range(-0.15, 0.15) * R];
    const tgt = v3.add(center, v3.mul(v3.mul(rng.unit(), 0.55), R));
    const d = v3.norm(v3.sub(tgt, b));
    const pts = curvePath(b, d, v3.len(v3.sub(tgt, b)), 3, rng, 0.05, 0.25);
    const r0 = (p.trunkThickness || 0.035) / 2;
    wood.tube(pts, [r0, r0 * 0.8, r0 * 0.6, r0 * 0.4], 4, [1, 1, 1]);
  }
  const core = new MeshBuilder();
  const dark = leafCol({ ...p, lightness: p.lightness * 0.45 }, new Rng(p.seed, 52), 0.6, 0);
  core.blob([center[0], center[1] + radii[1] * 0.15, center[2]], v3.mul(radii, natural ? 0.42 : 0.58), dark, (d) => (natural ? 1 : env.f(d)), 2);
  const area = 4 * Math.PI * Math.pow((Math.pow(radii[0] * radii[2], 1.6) + Math.pow(radii[0] * radii[1], 1.6) + Math.pow(radii[2] * radii[1], 1.6)) / 3, 1 / 1.6);
  const N = Math.round(clamp((natural ? 62 : 48) * p.foliageDensity * area / Math.pow(p.leafSize, 1.6), 30, 3000));
  const cards = new InstSet();
  for (let i = 0; i < N; i++) {
    const dir = rng.unit();
    if (dir[1] < -0.8) dir[1] = -0.8;
    const sh = 1 - 0.38 * Math.pow(rng.next(), 2);
    const k = env.f(dir) * sh;
    const pos = [center[0] + dir[0] * radii[0] * k, Math.max(0.04, center[1] + dir[1] * radii[1] * k), center[2] + dir[2] * radii[2] * k];
    const cn = env.normal(pos);
    const yA = v3.norm(v3.add(v3.add(cn, [0, 0.6, 0]), v3.mul(rng.unit(), 0.75)));
    const zH = v3.norm(v3.add(cn, v3.mul(rng.unit(), 0.8)));
    const s = 0.42 * p.leafSize * rng.range(0.8, 1.2) * Math.min(1, 0.5 + R / 1.2);
    const ao = clamp(0.3 + 0.7 * Math.pow(sh, 3) * (0.72 + 0.3 * (pos[1] / H)), 0.25, 1.1);
    cards.push(pos, yA, zH, s, s, leafCol(p, rng, ao), cn);
  }
  return { wood: [{ kind: 'stem', geo: wood.build() }, { kind: 'core', geo: core.build() }], cards: [{ kind: 'shrub', ...cards.pack() }] };
}

function hedge(p) {
  const rng = new Rng(p.seed, 61);
  const H = p.height, W = p.canopyRadius, L = p.hedgeLength || 6;
  const hx = L / 2, hz = W, hy = H / 2;
  const core = new MeshBuilder();
  const dark = leafCol({ ...p, lightness: p.lightness * 0.45 }, new Rng(p.seed, 62), 0.6, 0);
  core.box([-hx + 0.08, 0, -hz + 0.08], [hx - 0.08, H - 0.08, hz - 0.08], dark);
  const faces = [ // [area, sampler]
    [L * H, () => [rng.range(-hx, hx), rng.range(0, H), hz]],
    [L * H, () => [rng.range(-hx, hx), rng.range(0, H), -hz]],
    [2 * W * H, () => [hx, rng.range(0, H), rng.range(-hz, hz)]],
    [2 * W * H, () => [-hx, rng.range(0, H), rng.range(-hz, hz)]],
    [L * 2 * W, () => [rng.range(-hx, hx), H, rng.range(-hz, hz)]],
  ];
  const tot = faces.reduce((s, f) => s + f[0], 0);
  const N = Math.round(clamp(40 * p.foliageDensity * tot / Math.pow(p.leafSize, 1.6), 40, 8000));
  const cards = new InstSet();
  for (let i = 0; i < N; i++) {
    let r = rng.next() * tot, f = faces[0];
    for (const F of faces) { if (r < F[0]) { f = F; break; } r -= F[0]; }
    const q = f[1]();
    const l = [q[0] / hx, (q[1] - hy) / hy, q[2] / hz];
    const pw = (v) => Math.sign(v) * Math.pow(Math.abs(v), 5);
    let n = v3.norm([pw(l[0]), Math.max(pw(l[1]), -0.2), pw(l[2])]);
    const corner = 1 - Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2]));
    const inset = rng.range(0, 0.16) + corner * 0.18;
    const pos = v3.sub(q, v3.mul(n, inset));
    pos[1] = Math.max(0.04, pos[1]);
    const yA = v3.norm(v3.add(v3.add(n, [0, 0.5, 0]), v3.mul(rng.unit(), 0.8)));
    const zH = v3.norm(v3.add(n, v3.mul(rng.unit(), 0.7)));
    const s = 0.4 * p.leafSize * rng.range(0.8, 1.2);
    const ao = clamp((0.55 + 0.45 * (1 - inset / 0.34)) * (0.7 + 0.35 * (pos[1] / H)), 0.3, 1.1);
    cards.push(pos, yA, zH, s, s, leafCol(p, rng, ao), n);
  }
  return { wood: [{ kind: 'core', geo: core.build() }], cards: [{ kind: 'shrub', ...cards.pack() }] };
}

// ------------------------------------------------------------------ ground cover: grass clump, flowers / flowerbed
const STRAW = [44, 0.38, 0.55];
function grass(p) {
  const rng = new Rng(p.seed, 71);
  const H = p.height, R = p.canopyRadius;
  const N = Math.round(clamp(p.foliageDensity * (120 + 1800 * R * R), 30, 5000));
  const blades = new InstSet();
  for (let i = 0; i < N; i++) {
    const rr = R * Math.sqrt(rng.next()), a = rng.range(0, 6.28);
    const pos = [Math.cos(a) * rr, 0, Math.sin(a) * rr];
    const out = rr / R;
    const h = H * rng.range(0.55, 1.1) * (1 - 0.35 * out);
    const w = 0.012 * p.leafSize * rng.range(0.7, 1.3) * Math.max(0.6, Math.sqrt(H / 0.45));
    const tilt = 0.04 + out * 0.32 + rng.range(0, 0.14);
    const yaw = a + rng.range(-0.6, 0.6);
    const fwd = [Math.cos(yaw), 0, Math.sin(yaw)];
    const yA = v3.norm([fwd[0] * Math.sin(tilt), Math.cos(tilt), fwd[2] * Math.sin(tilt)]);
    const dry = rng.next() < (p.seasonTint || 0) * 0.55;
    const col = dry ? hslLin(STRAW[0] + rng.gauss() * 4, STRAW[1], STRAW[2] * rng.range(0.8, 1.05)) : leafCol(p, rng, rng.range(0.75, 1.1), 5);
    blades.push(pos, yA, fwd, w, h, col, null, w);
  }
  return { blades: blades.pack() };
}

function flowers(p) {
  const rng = new Rng(p.seed, 91);
  const H = p.height, R = p.canopyRadius;
  const mulch = new MeshBuilder();
  mulch.disc(R * 1.04, 0.012, [0.075, 0.055, 0.04], rng, 48);
  const area = Math.PI * R * R;
  const blades = new InstSet();
  const nf = Math.round(clamp(p.foliageDensity * area * 150, 30, 6000));
  for (let i = 0; i < nf; i++) {
    const rr = R * 0.97 * Math.sqrt(rng.next()), a = rng.range(0, 6.28);
    const pos = [Math.cos(a) * rr, 0.01, Math.sin(a) * rr];
    const yaw = rng.range(0, 6.28), fwd = [Math.cos(yaw), 0, Math.sin(yaw)];
    const tilt = rng.range(0.35, 1.0);
    const yA = v3.norm([fwd[0] * Math.sin(tilt), Math.cos(tilt), fwd[2] * Math.sin(tilt)]);
    const h = H * rng.range(0.3, 0.62), w = 0.05 * rng.range(0.7, 1.3);
    blades.push(pos, yA, fwd, w, h, leafCol(p, rng, rng.range(0.6, 1.0), 5), null, w);
  }
  const heads = new InstSet();
  const [fh, fs, fl] = hexHsl(p.flowerColor || '#b8434f');
  const nfl = Math.round(clamp(p.foliageDensity * area * 42 / Math.pow(p.leafSize, 1.2), 6, 2500));
  for (let i = 0; i < nfl; i++) {
    const rr = R * 0.93 * Math.sqrt(rng.next()), a = rng.range(0, 6.28);
    const base = [Math.cos(a) * rr, 0.01, Math.sin(a) * rr];
    const h = H * rng.range(0.7, 1.1) * (1 - 0.2 * rr / R);
    const lean = rng.range(0, 0.22), ly = rng.range(0, 6.28);
    const ld = [Math.cos(ly) * Math.sin(lean), Math.cos(lean), Math.sin(ly) * Math.sin(lean)];
    blades.push(base, ld, [Math.cos(ly + 1.57), 0, Math.sin(ly + 1.57)], 0.008, h, leafCol(p, rng, 0.7, 4), null, 0.008);
    const top = v3.add(base, v3.mul(ld, h));
    const s = 0.085 * p.leafSize * rng.range(0.75, 1.25);
    const hv = rng.unit(); hv[1] = 0;
    const zH = v3.norm(v3.add([0, 1, 0], v3.mul(rng.unit(), 0.45)));
    const c = hslLin(fh + rng.gauss() * 5, fs * (1 + rng.gauss() * 0.08), fl * (1 + rng.gauss() * 0.1));
    const fakeY = v3.norm(v3.cross(zH, v3.norm(hv)));
    heads.push(top, fakeY, zH, s, s, c);
  }
  return { wood: [{ kind: 'mulch', geo: mulch.build() }], blades: blades.pack(), flowers: heads.pack() };
}

const GEN = { oak: (p) => broadleaf('oak', p), maple: (p) => broadleaf('maple', p), pine: conifer, shrub, hedge, grass, flowers };

/** type + params -> { wood:[{kind, geo}], cards:[{kind, m, c, n, count}], blades?, flowers?, stats } */
export function generatePlant(type, params) {
  const p = { ...defaultParams(type, params.seed ?? 1), ...params };
  const out = GEN[type](p);
  out.type = type;
  let tris = 0, inst = 0;
  for (const w of out.wood || []) if (w.geo) tris += w.geo.index.count / 3;
  for (const c of out.cards || []) { tris += c.count * 2; inst += c.count; }
  if (out.blades) { tris += out.blades.count * 10; inst += out.blades.count; }
  if (out.flowers) { tris += out.flowers.count * 2; inst += out.flowers.count; }
  out.stats = { tris, inst };
  return out;
}
