// 狙击对局 Sniper Duel — butterfly knife (balisong) sound styles, v19: 10 crisp metal-on-metal variants (the owner: the
// old clack sounded like plastic; it was 22-34 ms noise bands, now every hit rings with pure inharmonic partials).
// Sounds (registered under 'BF'; the clips schedule them): clack (a handle / the blade slapping into its stop), lock
// (the handles closing on each other + the grip seating them: two hits 12-18 ms apart), whoosh (a handle whipping
// round its pin, with a faint metal sheen).
// A style = the two parts that meet (mode table + lowest partial: `a` the moving part, `b` the part it strikes), their
// damping (loss factor: smaller rings longer), shimmer (beat), the contact click, optional body knock, second impact
// (flam) or little bounces (rattle), and the whoosh band. `level` trims each style's clack / lock to the same
// A-weighted loudness (LAmax 50 ms ~ -29.5 dBFS, the short titanium / dry snap ~ -30.5; measured offline, see README).
import { MODES, ring, click, whoosh, zing, thump, sine, withLevel } from './kit.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const WH = (f0, fPeak, f1, q = 2.0, gain = 0.85) => ({ f0, fPeak, f1, q, gain });

export const BF_SOUND_STYLES = [
  { id: 'crisp-steel', zh: '清脆钢片', en: 'Crisp Steel', desc: '两片钢互相敲击的“叮”，干净明亮，余音约 0.2 秒 · two steel leaves striking: a clean bright ting, ~0.2 s ring',
    p: { level: 0.83, a: ['bar', 2350], b: ['blade', 3300, 0.6], damp: 0.0035, beat: 0.003, click: [5200, 0.5], gain: 0.11, wh: WH(650, 1700, 950), sheen: 0.012 } },
  { id: 'titanium', zh: '钛合金轻响', en: 'Titanium Tick', desc: '更轻更亮、更短的“嗒叮”，像钛合金柄 · lighter, brighter and shorter, like titanium handles',
    p: { level: 1.76, a: ['blade', 3600], b: ['tine', 5400, 0.45], damp: 0.005, beat: 0, click: [7000, 0.6], gain: 0.11, wh: WH(750, 2000, 1100, 2.2, 0.75), sheen: 0.01 } },
  { id: 'long-ring', zh: '清亮长鸣', en: 'Long Ring', desc: '敲击后一串清亮的长鸣，带轻微颤音 · a clear ringing tail with a slight shimmer',
    p: { level: 0.76, a: ['bar', 2050], b: ['tine', 4300, 0.35], damp: 0.0014, beat: 0.004, t60Max: 1.0, click: [4800, 0.4], gain: 0.095, wh: WH(600, 1550, 900), sheen: 0.016 } },
  { id: 'chime', zh: '银铃叮当', en: 'Silver Chime', desc: '像小银铃，音高分明的“叮” · a small silver bell: a pitched ding',
    p: { level: 0.64, a: ['bell', 2650], damp: 0.0022, beat: 0.002, click: [6000, 0.32], gain: 0.12, wh: WH(650, 1750, 1000), sheen: 0.014 } },
  { id: 'double', zh: '双响咔嚓', en: 'Double Clack', desc: '两下极快的连击“咔-嚓”，机械感强 · two hits a few ms apart: a mechanical click-clack',
    p: { level: 0.74, a: ['bar', 2500], b: ['blade', 3500, 0.5], flam: [0.007, 0.75], damp: 0.004, beat: 0.002, click: [5500, 0.55], gain: 0.1, wh: WH(650, 1700, 950), sheen: 0.01 } },
  { id: 'rattle', zh: '碎响铮铮', en: 'Rattle', desc: '主击后带几下细碎回弹，像松动的柄销 · a main hit plus tiny bounces, like loose pins',
    p: { level: 0.85, a: ['tube', 2200], b: ['bar', 3900, 0.5], rattle: 3, damp: 0.0045, beat: 0.002, click: [5000, 0.5], gain: 0.1, wh: WH(600, 1600, 900), sheen: 0.01 } },
  { id: 'high-ting', zh: '高音叮', en: 'High Ting', desc: '很高很细的“叮”，最清脆 · a very high, thin ting: the crispest',
    p: { level: 1.25, a: ['tine', 4700], b: ['blade', 6200, 0.4], damp: 0.003, beat: 0.002, click: [8000, 0.6], gain: 0.11, wh: WH(800, 2200, 1200, 2.2, 0.75), sheen: 0.01 } },
  { id: 'heavy-steel', zh: '厚钢脆响', en: 'Heavy Steel', desc: '厚一点的钢件，清脆中带分量 · thicker steel: crisp with some weight',
    p: { level: 0.77, a: ['bar', 1500], b: ['plate', 2600, 0.55], body: [520, 0.2, 0.03], damp: 0.0035, beat: 0.002, click: [4200, 0.55], gain: 0.1, wh: WH(520, 1400, 800, 1.8, 0.9), sheen: 0.012 } },
  { id: 'hollow', zh: '空心钢柄', en: 'Hollow Chime', desc: '空心钢柄的“锵”，泛音密集 · a hollow steel handle: a dense clang',
    p: { level: 0.8, a: ['plate', 1900], b: ['tube', 3100, 0.5], damp: 0.0028, beat: 0.003, click: [4600, 0.42], gain: 0.085, wh: WH(580, 1550, 880), sheen: 0.012 } },
  { id: 'dry-snap', zh: '短促脆响', en: 'Dry Snap', desc: '最短的金属“咔”，干脆利落、几乎没有余音 · the shortest metal snap, almost no tail',
    p: { level: 1.96, a: ['blade', 3000], b: ['bar', 4300, 0.5], damp: 0.009, beat: 0, click: [5600, 0.75, 0.0012], gain: 0.13, wh: WH(700, 1800, 1000), sheen: 0.008 } },
];

/** one impact of style P: strength k (1 = a full clack), pitch factor fk, lite = the first part only (bounces) */
function hit(v, at, P, k, fk = 1, lite = false) {
  const j = 1 + (v.rand() * 2 - 1) * 0.015; // every hit lands a little differently
  const t60Max = P.t60Max ?? 0.9;
  ring(v, at, P.a[1] * fk * j, MODES[P.a[0]], { gain: P.gain * k, damp: P.damp, beat: lite ? 0 : P.beat, t60Max });
  if (P.b && !lite) ring(v, at + 0.0003, P.b[1] * fk / j, MODES[P.b[0]], { gain: P.gain * k * P.b[2], damp: P.damp * 1.25, t60Max: t60Max * 0.8 });
  click(v, at, { f: P.click[0], gain: P.click[1] * k, dur: P.click[2] ?? 0.0009 });
  if (P.body && !lite) sine(v, at, P.body[2], { f: P.body[0] * fk, f1: P.body[0] * fk * 0.9, gain: P.body[1] * k, attack: 0.0008 });
}

/** register the butterfly's sounds on the engine: each synth reads its recipe from opts.style */
export function registerButterflySounds(engine, key = 'BF') {
  const P = (o) => (BF_SOUND_STYLES[o.style] || BF_SOUND_STYLES[0]).p;
  engine.register(key, 'clack', (v0, o = {}) => {
    const p = P(o), v = withLevel(v0, p.level);
    hit(v, 0, p, 1);
    if (p.flam) hit(v, p.flam[0] * (0.85 + 0.3 * v.rand()), p, p.flam[1], 1.05);
    for (let i = 0; i < (p.rattle || 0); i++) hit(v, 0.009 + i * (0.0055 + 0.003 * v.rand()), p, 0.3 / (i + 1), 1 + 0.03 * (i + 1), true);
  });
  engine.register(key, 'lock', (v0, o = {}) => {
    const p = P(o), v = withLevel(v0, p.level), gap = 0.012 + v.rand() * 0.006;
    hit(v, 0, p, 0.7, 1.12);     // the handles meeting: brighter
    hit(v, gap, p, 0.85, 0.8);   // the grip pressing them home: lower
    thump(v, gap, { f: 240, f1: 170, dur: 0.03, gain: 0.2, pat: 0.16, patF: 1500, patDur: 0.03 });
  });
  engine.register(key, 'whoosh', (v, o = {}) => {
    const p = P(o), d = clamp(o.dur || 0.055, 0.04, 0.07);
    whoosh(v, 0, d, { ...p.wh, peak: 0.5 });
    if (p.sheen) zing(v, 0, d, p.a[1], MODES[p.a[0]], { gain: p.sheen, peak: 0.55, glide: 0.012, damp: p.damp * 1.4, t60Max: 0.25, breath: 0.4 });
  });
}
