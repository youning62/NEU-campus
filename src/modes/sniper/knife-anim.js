// 狙击对局 Sniper Duel — knife clip table (shared by the knife sim, the rigged viewmodel and the tuning panel).
//
// assets/modes/sniper/knife-anim.json is the single source: the headless Blender build bakes the clips from its
// keys, and the runtime reads the same file for clip lengths, foley / hit events, flip ("mid-air") and free
// ("released knife") windows and the tuning defaults. Clip time vs real time:
//   d(clip t) / d(real t) = tune.knife[K].timeScale * actor.animSpeed * (inside a flip window ? flipSpeed : 1)
// so every timing knob stretches the visual, the foley schedule and the gameplay events together. Negative clip
// time is the switch delay (the previous weapon stowing, tune blend.switch): it runs at animSpeed only.
import ANIM from '../../../assets/modes/sniper/knife-anim.json';

export const KNIFE_KEYS = ['M9', 'BF', 'KB'];
export const ANIM_FPS = ANIM.fps;

/** live tuning (the ?knifetune=1 panel edits this object; "copy config" writes it back as JSON for knife-anim.json) */
export const TUNE = JSON.parse(JSON.stringify(ANIM.tune));
export const TUNE_DEFAULTS = JSON.parse(JSON.stringify(ANIM.tune));

const q = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(''); } })();
/** ?knife_rare=1 forces the rare butterfly deploy / inspect (RARE.force can also be flipped at runtime, e.g. tests) */
export const RARE = { force: q.get('knife_rare') === '1' };
export const TUNE_PANEL = q.get('knifetune') === '1';

/** runtime clip meta: { name, knife, dur, loop, events: [{t, snd, lock, dur}], flip: [[a, b]], free: [[a, b]] } */
export const CLIPS = {};
for (const [name, c] of Object.entries(ANIM.clips)) {
  const w = c.windows || {};
  CLIPS[name] = {
    name, knife: c.knife, dur: c.dur, loop: !!c.loop,
    events: (c.events || []).map((e, i) => ({ i, t: e.t, snd: e.snd, lock: !!e.lock, dur: e.dur || 0, metric: e.metric || null }))
      .sort((a, b) => a.t - b.t || a.i - b.i),
    flip: (w.flip || []).map((x) => x.slice()), free: (w.free || []).map((x) => x.slice()),
  };
}

/** clip for a knife state. anim: draw (= deploy) | idle | inspect | light1 | light2 | heavy; variant '' | 'rare' */
export function clipName(idx, anim, variant = '') {
  const K = KNIFE_KEYS[idx];
  const base = anim === 'draw' ? 'deploy' : anim;
  const rare = variant === 'rare' ? `${K}_${base}_rare` : null;
  if (rare && CLIPS[rare]) return rare;
  return CLIPS[`${K}_${base}`] ? `${K}_${base}` : `${K}_idle`;
}

export function inWindows(ws, t) { for (const [a, b] of ws) if (t >= a && t < b) return true; return false; }

/** clip-time speed at clip time t */
export function clipRate(clip, t, animSpeed = 1, tune = TUNE) {
  const k = tune.knife[clip.knife];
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
export function rollRare(rand, tune = TUNE) { const r = rand() < (tune.rareChance ?? 0.03); return RARE.force || r; }
