// 狙击对局 Sniper Duel — knife clip table + clip-time maths (shared by the knife state machine, the knife modules,
// the shared rig animator and the debug panel). No knife data lives here: every knife module owns its clips in
// assets/modes/sniper/knives/<id>/anim.json and hands them over with registerKnifeMeta() (knives/registry.js does it
// for the three knives). Shared timing (blends, rare chance, sound offsets, the deploy -> inspect gate) comes from
// assets/modes/sniper/knives/arm-base.json.
//
// Clip time vs real time:
//   d(clip t) / d(real t) = tune.knife[K].timeScale * actor.animSpeed * (inside a flip window ? flipSpeed : 1)
// so every timing knob stretches the visual, the foley schedule and the gameplay events together. Negative clip
// time is the switch delay (the previous weapon stowing, tune blend.switch): it runs at animSpeed only.
import BASE from '../../../assets/modes/sniper/knives/arm-base.json';

/** knife keys in network order (snapshot field `knife` = index): M9 bayonet, butterfly, karambit */
export const KNIFE_KEYS = ['M9', 'BF', 'KB'];

const SHARED_TUNE = {
  blend: { ...BASE.tune.blend },
  rareChance: BASE.tune.rareChance ?? 0.03,
  eventOffset: { ...(BASE.tune.eventOffset || {}) },
  inspectGate: BASE.tune.inspectGate ?? 0.13, // s of DEPLOY before F may start the inspect (an earlier F is buffered)
  // Cross-fade floor for interrupts (rig-knife.js): the new state starts at once, but when the pose on screen is far
  // from the new clip's pose the fade is stretched so the hand / blade tip never move more than this per 60 Hz frame
  // at the fade's steepest point (m), never longer than `max` (s). Small moves keep the plain 0.04-0.06 s blends.
  blendLimit: { hand: 0.03, tip: 0.06, max: 0.2, ...(BASE.tune.blendLimit || {}) },
};
/** live tuning (the debug panel edits this object; "copy JSON" writes it back) */
export const TUNE = { knife: {}, ...JSON.parse(JSON.stringify(SHARED_TUNE)) };
export const TUNE_DEFAULTS = { knife: {}, ...JSON.parse(JSON.stringify(SHARED_TUNE)) };
export const ANIM_FPS = BASE.fps;

const q = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(''); } })();
/** ?knife_rare=1 forces the rare deploy / inspect of a knife that has one (RARE.force can also be flipped at runtime, e.g. tests) */
export const RARE = { force: q.get('knife_rare') === '1' };
export const TUNE_PANEL = q.get('knifetune') === '1';

/** runtime clip meta: { name, knife, dur, loop, events: [{i, t, snd, lock, dur}], flip: [[a, b]], free: [[a, b]] } */
export const CLIPS = {};
/** per knife key: { key, id, clips: [names], meta } */
export const KNIFE_META = {};

/**
 * register a knife module's static data (sync, before any GLB is parsed): meta = { key, id, clips: anim.json clips,
 * tune: anim.json tune }. Clip names must start with `${key}_` (e.g. BF_deploy, BF_inspect_return).
 */
export function registerKnifeMeta(meta) {
  const K = meta.key;
  if (!KNIFE_KEYS.includes(K)) throw new Error(`[knives] unknown knife key ${K}`);
  const names = [];
  for (const [name, c] of Object.entries(meta.clips || {})) {
    if (!name.startsWith(K + '_')) throw new Error(`[knives] clip ${name} must start with ${K}_`);
    const w = c.windows || {};
    CLIPS[name] = {
      name, knife: K, dur: c.dur, loop: !!c.loop,
      events: (c.events || []).map((e, i) => ({ i, t: e.t, snd: e.snd, lock: !!e.lock, dur: e.dur || 0, metric: e.metric || null, gain: e.gain ?? 1 }))
        .sort((a, b) => a.t - b.t || a.i - b.i),
      flip: (w.flip || []).map((x) => x.slice()), free: (w.free || []).map((x) => x.slice()),
    };
    names.push(name);
  }
  const t = { timeScale: 1, flipSpeed: 1, overshoot: 1, settleHz: 8, settleDamp: 0.42, lagFrames: 1, ...(meta.tune || {}) };
  TUNE.knife[K] = { ...t }; TUNE_DEFAULTS.knife[K] = { ...t };
  KNIFE_META[K] = { key: K, id: meta.id, clips: names, meta };
}

/** clip for a knife state. anim: draw (= deploy) | idle | inspect | inspect_return | light1 | light2 | heavy;
 *  variant '' | 'rare'. A knife without the clip falls back to its idle. */
export function clipName(idx, anim, variant = '') {
  const K = KNIFE_KEYS[idx];
  const base = anim === 'draw' ? 'deploy' : anim;
  const rare = variant === 'rare' ? `${K}_${base}_rare` : null;
  if (rare && CLIPS[rare]) return rare;
  return CLIPS[`${K}_${base}`] ? `${K}_${base}` : `${K}_idle`;
}
/** true if the knife has its own clip for the state (e.g. inspect_return) */
export function hasClip(idx, anim) { return !!CLIPS[`${KNIFE_KEYS[idx]}_${anim === 'draw' ? 'deploy' : anim}`]; }

export function inWindows(ws, t) { for (const [a, b] of ws) if (t >= a && t < b) return true; return false; }

/** clip-time speed at clip time t */
export function clipRate(clip, t, animSpeed = 1, tune = TUNE) {
  const k = tune.knife[clip.knife] || { timeScale: 1, flipSpeed: 1 };
  return k.timeScale * animSpeed * (clip.flip.length && inWindows(clip.flip, t) ? k.flipSpeed : 1);
}

/** advance clip time t by h real seconds (exact across flip-window edges) */
export function advanceClip(clip, t, h, animSpeed = 1, tune = TUNE) {
  if (h <= 0) return t;
  if (t < 0) { const d = Math.min(-t, h * animSpeed); t += d; h -= d / animSpeed; if (h <= 1e-12) return t; } // switch delay
  for (let guard = 0; guard < 16 && h > 1e-12; guard++) {
    const r = clipRate(clip, t, animSpeed, tune);
    const edge = nextEdge(clip, t);
    const need = (edge - t) / r;
    if (need >= h) return t + h * r;
    t = edge; h -= need;
  }
  return t;
}

/** real seconds from clip time t0 to t1 (t1 >= t0), the inverse of advanceClip */
export function realBetween(clip, t0, t1, animSpeed = 1, tune = TUNE) {
  let real = 0;
  if (t0 < 0) { const d = Math.min(-t0, t1 - t0); real += d / animSpeed; t0 += d; }
  for (let guard = 0; guard < 16 && t1 - t0 > 1e-12; guard++) {
    const r = clipRate(clip, t0, animSpeed, tune);
    const e = Math.min(nextEdge(clip, t0), t1);
    real += (e - t0) / r; t0 = e;
  }
  return real;
}

function nextEdge(clip, t) {
  let e = Infinity;
  for (const [a, b] of clip.flip) { if (a > t + 1e-9) e = Math.min(e, a); if (b > t + 1e-9) e = Math.min(e, b); }
  return e;
}

/** 0..1 weight of the "free" (released knife) windows, smooth ramps inside the window (0 outside it, so the
 *  catch / lock frames are never lagged), for the weapon follower */
export function freeWeight(clip, t, ramp = 0.03) {
  let w = 0;
  for (const [a, b] of clip.free) {
    if (t <= a || t >= b) continue;
    const r = Math.min(ramp, (b - a) / 2);
    const x = Math.min(1, (t - a) / r, (b - t) / r);
    w = Math.max(w, x * x * (3 - 2 * x));
  }
  return w;
}

/** the gameplay hit time of an attack clip (its 'hit' event), in clip seconds */
export function hitTime(name) { const e = CLIPS[name]?.events.find((x) => x.snd === 'hit'); return e ? e.t : 0; }

/** event time incl. the per-sound tuning offset */
export function eventTime(e, tune = TUNE) { return e.t + (tune.eventOffset?.[e.snd] || 0); }

/** small seeded PRNG (mulberry32) for the rare-variant rolls */
export function rng32(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** true if the knife has a rare variant of the state's clip (e.g. BF_inspect_rare) */
export function hasRare(idx, anim) { return !!CLIPS[`${KNIFE_KEYS[idx]}_${anim === 'draw' ? 'deploy' : anim}_rare`]; }
/** roll the rare variant. Chance: the knife's tune rareDeploy / rareInspect (per state), else its tune rareChance, else
 *  the shared rareChance (arm-base.json). Call it only for a knife that hasRare(), so the RNG stream stays the same. */
export function rollRare(rand, tune = TUNE, key = null, anim = '') {
  const k = (key && tune.knife[key]) || {};
  const per = anim === 'draw' ? k.rareDeploy : anim === 'inspect' ? k.rareInspect : undefined;
  const r = rand() < (per ?? k.rareChance ?? tune.rareChance ?? 0.03);
  return RARE.force || r;
}
