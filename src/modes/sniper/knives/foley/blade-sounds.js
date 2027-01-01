// 狙击对局 Sniper Duel — karambit and M9 sound styles, v19: the same 10 styles for both knives (the owner: metal mixed
// with the blade tearing the air, from crisp to dull; the M9 gets the same ten). Style 1 is the crispest, 10 the
// dullest. Every style has both parts: the metal (a mode table + lowest partial, damping, shimmer) and the air (a
// pink band swept by the blade speed, an aeolian whistle, spin pulses, a muffling low-pass).
//   karambit ('KB'): unsheathe (steel scrape + a ring blooming as the blade clears), spin (one whoosh per turn of the
//                    ring + the blade singing through the air), catch (the grip closing + a metal tick)
//   M9 ('M9'):       whoosh (one heavy swing / turn + the blade singing), lock (the fist clamping the handle + a guard
//                    clink), drag (blade scraping out of a sheath; not used by the current draw)
// The M9 plays each style lower and heavier (m9Style): a longer, thicker blade and a bigger grip. `lv` trims each
// style's karambit spin / unsheathe and M9 whoosh / drag to the same A-weighted loudness (LAmax 50 ms ~ -26 dBFS;
// measured offline, see README); the grip sounds keep their own weight (the dull styles land harder).
import { MODES, ring, click, whoosh, zing, scrape, thump, band, withLevel } from './kit.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const BLADE_SOUND_STYLES = [
  { id: 'crisp', zh: '清脆银刃', en: 'Crisp Silver', desc: '最清脆：高亮的银色刀鸣 + 细而快的破风哨音 · the crispest: a bright silver ring and a thin, fast whistling whoosh',
    p: { lv: { spin: 1.135, unsheathe: 1.023, whoosh: 0.923, drag: 0.841 }, metal: ['blade', 3300], damp: 0.0025, beat: 0.003, zing: 0.05, glide: 0.02, breath: 0.5,
      air: { f0: 800, fPeak: 2600, f1: 1000, q: 1.6, gain: 0.75, whistle: 0.55, wq: 16, wk: 1.5 },
      scrape: { f0: 2600, f1: 8000, q: 7, gain: 1.8, grit: 0.2, ring: 0.045 },
      grip: { f: 150, f1: 85, gain: 0.28, pat: 0.14, patF: 2200, tick: 0.3, tickMul: 1.35 } } },
  { id: 'whistle', zh: '锋利风哨', en: 'Sharp Whistle', desc: '刀刃切风的尖锐哨声为主，金属声清亮 · led by the sharp whistle of the edge in the air, a clear metal ring',
    p: { lv: { spin: 0.88, unsheathe: 1.274, whoosh: 0.646, drag: 0.966 }, metal: ['tine', 3900], damp: 0.003, beat: 0, zing: 0.035, glide: 0.025, breath: 0.8,
      air: { f0: 700, fPeak: 2200, f1: 900, q: 1.4, gain: 0.55, whistle: 1.5, wq: 22, wk: 1.6 },
      scrape: { f0: 2400, f1: 7500, q: 8, gain: 1.7, grit: 0.15, ring: 0.04 },
      grip: { f: 145, f1: 80, gain: 0.3, pat: 0.15, patF: 2000, tick: 0.28, tickMul: 1.2 } } },
  { id: 'sing', zh: '钢刃轻吟', en: 'Singing Blade', desc: '刀身划过后长长的清亮余鸣，带颤音 · a long clear singing ring after the cut, with shimmer',
    p: { lv: { spin: 1.122, unsheathe: 1.122, whoosh: 0.871, drag: 0.923 }, metal: ['bar', 2700], damp: 0.0012, beat: 0.0035, zing: 0.06, glide: 0.015, breath: 0.5, t60Max: 0.9,
      air: { f0: 600, fPeak: 1900, f1: 800, q: 1.4, gain: 0.75, whistle: 0.4, wq: 15, wk: 1.5 },
      scrape: { f0: 2200, f1: 6500, q: 7, gain: 1.8, grit: 0.2, ring: 0.06 },
      grip: { f: 140, f1: 80, gain: 0.32, pat: 0.16, patF: 1900, tick: 0.34, tickMul: 1.0 } } },
  { id: 'gale', zh: '疾风钢刃', en: 'Gale Blade', desc: '风声更猛、带旋转的“呼呼”脉冲，金属声明亮 · a stronger gust with spinning pulses and a bright ring',
    p: { lv: { spin: 1.135, unsheathe: 0.955, whoosh: 0.902, drag: 0.881 }, metal: ['blade', 2900], damp: 0.003, beat: 0.002, zing: 0.04, glide: 0.02, breath: 0.5,
      air: { f0: 450, fPeak: 1700, f1: 600, q: 1.1, gain: 1.1, whistle: 0.35, wq: 14, wk: 1.7, am: 0.4, amHz: 18 },
      scrape: { f0: 2000, f1: 6000, q: 6, gain: 1.9, grit: 0.3, ring: 0.04 },
      grip: { f: 135, f1: 75, gain: 0.36, pat: 0.2, patF: 1700, tick: 0.24, tickMul: 1.1 } } },
  { id: 'balanced', zh: '钢风平衡', en: 'Balanced', desc: '金属声和破风声各占一半，不尖也不闷 · half metal, half wind: neither sharp nor dull',
    p: { lv: { spin: 1.096, unsheathe: 1.0, whoosh: 0.977, drag: 0.902 }, metal: ['blade', 2500], damp: 0.0035, beat: 0.002, zing: 0.045, glide: 0.018, breath: 0.5,
      air: { f0: 400, fPeak: 1400, f1: 500, q: 1.3, gain: 1.0, whistle: 0.3, wq: 14, wk: 1.7 },
      scrape: { f0: 1800, f1: 5500, q: 6, gain: 2.0, grit: 0.25, ring: 0.04 },
      grip: { f: 120, f1: 68, gain: 0.42, pat: 0.24, patF: 1400, tick: 0.2, tickMul: 1.0 } } },
  { id: 'whirl', zh: '旋风钢环', en: 'Whirl Ring', desc: '刀环旋转的“呼-呼”脉冲和环摩擦声，金属余音圆润 · the ring whirling: whup-whup pulses, ring friction, a round metal tail',
    p: { lv: { spin: 1.122, unsheathe: 1.072, whoosh: 1.122, drag: 0.933 }, metal: ['tube', 2200], damp: 0.004, beat: 0.003, zing: 0.04, glide: 0.02, breath: 0.6, friction: 0.35,
      air: { f0: 380, fPeak: 1250, f1: 480, q: 1.3, gain: 0.95, whistle: 0.2, wq: 12, wk: 1.8, am: 0.6, amHz: 20 },
      scrape: { f0: 1700, f1: 5000, q: 6, gain: 1.9, grit: 0.3, ring: 0.035 },
      grip: { f: 120, f1: 66, gain: 0.44, pat: 0.24, patF: 1400, tick: 0.2, tickMul: 0.9 } } },
  { id: 'heavy', zh: '重刃破风', en: 'Heavy Cut', desc: '更重的刀：低一些的刀鸣和厚实的破风声 · a heavier blade: a lower ring and a thick whoosh',
    p: { lv: { spin: 1.138, unsheathe: 1.059, whoosh: 0.977, drag: 0.955 }, metal: ['bar', 1800], damp: 0.004, beat: 0.002, zing: 0.045, glide: 0.016, breath: 0.5,
      air: { f0: 320, fPeak: 1100, f1: 380, q: 1.2, gain: 1.1, whistle: 0.25, wq: 12, wk: 1.8 },
      scrape: { f0: 1400, f1: 4200, q: 5, gain: 2.0, grit: 0.3, ring: 0.04 },
      grip: { f: 110, f1: 58, gain: 0.52, pat: 0.3, patF: 1100, tick: 0.16, tickMul: 0.9 } } },
  { id: 'howl', zh: '低沉风啸', en: 'Low Howl', desc: '低沉的风啸，金属声收敛 · a low howling wind, the metal held back',
    p: { lv: { spin: 1.401, unsheathe: 1.349, whoosh: 1.189, drag: 1.096 }, metal: ['bar', 1500], damp: 0.006, beat: 0, zing: 0.032, glide: 0.02, breath: 0.6, tilt: 0.8,
      air: { f0: 250, fPeak: 850, f1: 300, q: 1.5, gain: 1.1, whistle: 0.5, wq: 12, wk: 1.4 },
      scrape: { f0: 1100, f1: 3300, q: 5, gain: 1.9, grit: 0.3, ring: 0.03 },
      grip: { f: 100, f1: 52, gain: 0.58, pat: 0.34, patF: 900, tick: 0.1, tickMul: 0.85 } } },
  { id: 'muffled', zh: '厚重闷刃', en: 'Thick Muffled', desc: '厚刀身，金属声发闷短促，风声浑厚 · a thick blade: short muffled metal, a deep full whoosh',
    p: { lv: { spin: 1.338, unsheathe: 1.349, whoosh: 1.122, drag: 1.245 }, metal: ['plate', 1100], damp: 0.009, beat: 0, zing: 0.03, glide: 0.014, breath: 0.4, tilt: 0.75,
      air: { f0: 200, fPeak: 700, f1: 260, q: 1.2, gain: 1.2, whistle: 0, lp: 1800 },
      scrape: { f0: 900, f1: 2800, q: 4, gain: 1.9, grit: 0.35, ring: 0.025 },
      grip: { f: 92, f1: 46, gain: 0.66, pat: 0.42, patF: 750, tick: 0.05, tickMul: 0.8 } } },
  { id: 'dull', zh: '沉闷钝响', en: 'Dull Thud', desc: '最沉闷：低沉的“呼”和钝钝的金属闷响 · the dullest: a low whump and a blunt metal thunk',
    p: { lv: { spin: 1.643, unsheathe: 1.462, whoosh: 1.288, drag: 1.462 }, metal: ['bar', 800], damp: 0.014, beat: 0, zing: 0.026, glide: 0.01, breath: 0.3, tilt: 0.7,
      air: { f0: 160, fPeak: 520, f1: 200, q: 1.1, gain: 1.25, whistle: 0, lp: 1200 },
      scrape: { f0: 700, f1: 2000, q: 3, gain: 1.8, grit: 0.4, ring: 0.02 },
      grip: { f: 82, f1: 40, gain: 0.75, pat: 0.5, patF: 520, tick: 0, tickMul: 0.8 } } },
];

/** the M9 version of a style: a longer, thicker blade (everything ~0.8x lower), a bigger grip, a guard clink */
export function m9Style(p) {
  const a = p.air;
  return {
    ...p,
    metal: [p.metal[0], p.metal[1] * 0.8], zing: p.zing * 1.1,
    air: { ...a, f0: a.f0 * 0.82, fPeak: a.fPeak * 0.82, f1: a.f1 * 0.82, gain: a.gain * 1.1, amHz: (a.amHz || 20) * 0.6, lp: a.lp ? a.lp * 0.85 : 0 },
    scrape: { ...p.scrape, f0: p.scrape.f0 * 0.8, f1: p.scrape.f1 * 0.8 },
    grip: { ...p.grip, f: p.grip.f * 0.88, f1: p.grip.f1 * 0.8, gain: p.grip.gain + 0.18, pat: p.grip.pat + 0.15, patF: p.grip.patF * 0.6, tick: p.grip.tick * 0.85, tickMul: p.grip.tickMul * 0.85 },
  };
}
const M9_P = BLADE_SOUND_STYLES.map((s) => m9Style(s.p));

/** a metal tick where the grip meets the steel (crisp styles only: tick 0 = none) */
function tick(v, at, p, k = 1) {
  const g = p.grip;
  if (!(g.tick > 0)) return;
  ring(v, at, p.metal[1] * g.tickMul, MODES.tine, { gain: g.tick * 0.16 * k, damp: p.damp * 1.8, t60Max: 0.3 });
  click(v, at, { f: 3200, gain: g.tick * 0.9 * k, dur: 0.0008 });
}
/** the blade singing with a whoosh of length d (peak fraction pk) */
function sing(v, at, d, p, pk, k = 1) {
  zing(v, at, d, p.metal[1] * k, MODES[p.metal[0]], { gain: p.zing, peak: pk, glide: p.glide, damp: p.damp, breath: p.breath, tilt: p.tilt ?? 1, t60Max: p.t60Max ?? 0.7 });
}

/** the karambit: unsheathe / spin / catch */
export function registerKarambitSounds(engine, key = 'KB') {
  const P = (o) => (BLADE_SOUND_STYLES[o.style] || BLADE_SOUND_STYLES[0]).p;
  // steel scrape sweeping up + the ring blooming as the blade clears (peaks at the end of the draw)
  engine.register(key, 'unsheathe', (v0, o = {}) => {
    const p = P(o), v = withLevel(v0, p.lv.unsheathe), d = clamp(o.dur || 0.15, 0.12, 0.18);
    scrape(v, 0, d, p.scrape);
    zing(v, 0, d, p.metal[1] * 1.04, MODES[p.metal[0]], { gain: p.scrape.ring, peak: 0.85, glide: 0.006, damp: p.damp, breath: 0.3, tilt: p.tilt ?? 1, t60Max: p.t60Max ?? 0.7 });
  });
  // one turn of the ring: the air band up and down with the speed + the blade singing. F (inspect) moves it up and
  // ends it higher, R (inspect_return) moves it down and ends it lower.
  engine.register(key, 'spin', (v0, o = {}) => {
    const p = P(o), v = withLevel(v0, p.lv.spin), d = clamp(o.dur ?? 0.13, 0.1, 0.16);
    const up = o.anim === 'inspect', down = o.anim === 'inspect_return';
    const k = up ? 1.15 : down ? 0.85 : 1, endK = up ? 1.3 : down ? 0.8 : 1, a = p.air;
    whoosh(v, 0, d, { ...a, f0: a.f0 * k, fPeak: a.fPeak * k, f1: a.f1 * k * endK, peak: 0.5 });
    sing(v, 0, d, p, 0.5, k);
    if (p.friction) band(v, 0, d, { f: 1330 * k, f1: 1330 * k * endK, q: 0.95, gain: p.friction, attack: d * 0.45, curve: 'lin' });
  });
  // the grip closing on the handle + a metal tick where the ring meets the finger
  engine.register(key, 'catch', (v, o = {}) => {
    const p = P(o), g = p.grip;
    thump(v, 0, { f: g.f, f1: g.f1, dur: 0.035, gain: g.gain, pat: g.pat, patF: g.patF, patDur: 0.045 });
    tick(v, 0.001, p);
  });
}

/** the M9: whoosh / lock / drag */
export function registerM9Sounds(engine, key = 'M9') {
  const P = (o) => M9_P[o.style] || M9_P[0];
  // one heavy swing or turn: the air band rises into the fastest moment (42 % of the sound) and falls, the blade sings
  engine.register(key, 'whoosh', (v0, o = {}) => {
    const p = P(o), v = withLevel(v0, p.lv.whoosh), d = clamp(o.dur || 0.18, 0.15, 0.22);
    whoosh(v, 0, d, { ...p.air, peak: 0.42 });
    sing(v, 0, d, p, 0.42);
  });
  // the fist clamping the handle: a falling sine (the weight landing in the palm), the glove, a guard clink
  engine.register(key, 'lock', (v, o = {}) => {
    const p = P(o), g = p.grip;
    thump(v, 0, { f: g.f * 1.1, f1: g.f1 * 0.9, dur: 0.055, gain: g.gain, pat: g.pat, patF: g.patF, patDur: 0.045 });
    tick(v, 0.002, p, 0.9);
  });
  // blade out of a sheath: scrape + the ring blooming (not used by the current draw)
  engine.register(key, 'drag', (v0, o = {}) => {
    const p = P(o), v = withLevel(v0, p.lv.drag), d = clamp(o.dur || 0.22, 0.18, 0.26);
    scrape(v, 0, d, { ...p.scrape, q: Math.max(3, p.scrape.q - 2) });
    zing(v, 0.02, d, p.metal[1], MODES[p.metal[0]], { gain: p.scrape.ring, peak: 0.8, glide: 0.005, damp: p.damp, breath: 0.3, tilt: p.tilt ?? 1 });
  });
}
