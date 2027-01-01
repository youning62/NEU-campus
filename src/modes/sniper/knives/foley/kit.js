// 狙击对局 Sniper Duel — knife foley recipes shared by the knife sound styles (foley/*-sounds.js). Everything is
// synthesised on the KnifeAudioEngine voice kit `v` (knife-audio-engine.js): v.t (voice start, AudioContext s),
// v.pitch (the voice's random detune ratio), v.rand(), v.out (voice input), v.ac, v.noiseBuf, v.pinkBuf, v.tone(),
// v.track(). `at` / `dur` are seconds from the voice start; every frequency is multiplied by v.pitch here.
//
//   ring(v, at, f0, modes, o)        struck metal: sine modes [ratio, amp] at f0 x ratio, each ringing for the T60 its
//                                    frequency gets from the damping (loss factor `damp`: T60 = 6.91 / (pi f damp)),
//                                    optional slow-beating twins (shimmer). Long, pure, inharmonic partials are what
//                                    make a hit read as metal (short noise bands read as plastic).
//   click(v, at, o)                  the contact transient of a hard hit: a 0.4-1.5 ms high-passed noise burst
//   whoosh(v, at, dur, o)            air torn by a blade: a pink-noise band (Q ~1-2) sweeping with the blade speed
//                                    (f0 -> fPeak at peak x dur -> f1) under a swell, an aeolian whistle (white noise,
//                                    Q 10-25) on the same path, optional spin pulses (tremolo) and a muffling low-pass
//   zing(v, at, dur, f0, modes, o)   the blade singing as it cuts the air: metal modes blooming with the whoosh,
//                                    gliding a little with the speed (Doppler), ringing on after the peak, with a
//                                    breathy narrow noise band on the lowest mode
//   scrape(v, at, dur, o)            steel over steel / out of a sheath: a resonant band sweeping up + grit
//   thump(v, at, o)                  a grip closing on a handle: a falling sine + a low-passed leather pat
//   band(v, at, dur, o) / sine(...)  a filtered noise burst / a sine (the engine kit's noise() / tone(), on v.out)
//   withLevel(v, k)                  the same kit with its output through a gain k (the styles' level trims): every
//                                    recipe here connects to v.out, so a trimmed kit trims the whole sound
const T60_RAMP = 4 / 3; // the exponential ramps end at 1e-4 (-80 dB): -60 dB falls at 3/4 of the ramp
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const NYQ = 15500;      // partials above this are dropped (the engine's roll-off is at 13 kHz)

/** mode tables [ratio, amp]: where a part's partials sit relative to its lowest one */
export const MODES = {
  bar: [[1, 1], [2.756, 0.62], [5.404, 0.4], [8.933, 0.26]],                              // free bar: a handle, a spine
  blade: [[1, 1], [2.31, 0.72], [3.94, 0.5], [6.12, 0.34], [8.7, 0.22]],                   // thin tapered blade: denser
  plate: [[1, 0.9], [1.47, 0.8], [2.09, 0.66], [2.56, 0.5], [3.21, 0.4], [3.87, 0.3]],    // plate: a clangy cluster
  bell: [[1, 1], [2.0, 0.55], [2.76, 0.45], [3.33, 0.3], [5.4, 0.2]],                      // small chime: near-harmonic
  tine: [[1, 1], [2.96, 0.16], [6.27, 0.1]],                                               // a tine: almost pure
  tube: [[1, 1], [2.72, 0.66], [5.18, 0.45], [8.32, 0.3], [11.9, 0.18]],                   // hollow handle
};

function gainNode(v, t, attack, peak, fall) {
  const g = v.ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(Math.max(0.0001, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + Math.max(0.004, fall));
  return g;
}
function noiseSrc(v, pink = false) { const s = v.ac.createBufferSource(); s.buffer = pink ? v.pinkBuf : v.noiseBuf; return s; }
// a random start in the 1 s noise buffer that still leaves the whole burst inside it
function startNoise(v, s, t, stop) { s.start(t, v.rand() * Math.max(0, s.buffer.duration - (stop - t) - 0.01)); s.stop(stop); v.track(s, stop); }

/** the kit with its output through a gain k (1 = the kit itself) */
export function withLevel(v, k = 1) {
  if (!(k > 0) || Math.abs(k - 1) < 1e-3) return v;
  const g = v.ac.createGain(); g.gain.value = k; g.connect(v.out);
  return Object.assign(Object.create(v), { out: g });
}

/** a filtered noise burst on v.out: o { type, f, f1 (exp sweep over dur), q, gain, attack, curve ('exp' | 'lin'), pink } */
export function band(v, at, dur, { type = 'bandpass', f = 2000, f1 = null, q = 0.8, gain = 1, attack = 0.002, curve = 'exp', pink = false } = {}) {
  const t = v.t + at, P = v.pitch, a = Math.max(0.0005, attack);
  const s = noiseSrc(v, pink);
  const fl = v.ac.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(Math.min(NYQ, f * P), t);
  if (f1) fl.frequency.exponentialRampToValueAtTime(Math.min(NYQ, Math.max(20, f1 * P)), t + dur);
  const g = v.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0001, gain), t + a);
  if (curve === 'lin') g.gain.linearRampToValueAtTime(0, t + dur); else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(v.out);
  startNoise(v, s, t, t + dur + 0.03);
}
/** a sine on v.out: o { f, f1 (exp glide over dur), gain, attack, curve } */
export function sine(v, at, dur, { f = 440, f1 = null, gain = 0.3, attack = 0.001, curve = 'exp' } = {}) {
  const t = v.t + at, P = v.pitch;
  const osc = v.ac.createOscillator(); osc.type = 'sine'; osc.frequency.setValueAtTime(f * P, t);
  if (f1) osc.frequency.exponentialRampToValueAtTime(Math.max(10, f1 * P), t + dur);
  const g = v.ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0001, gain), t + Math.max(0.0005, attack));
  if (curve === 'lin') g.gain.linearRampToValueAtTime(0, t + dur); else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(v.out);
  const stop = t + dur + 0.03;
  osc.start(t); osc.stop(stop); v.track(osc, stop);
}

/** a swell over 0..1 peaking at `peak`: sine rise ^sharp, cosine fall ^(sharp x 1.15), ends at 0 */
const swellCache = new Map();
function swell(peak, sharp = 1.5, n = 64) {
  const k = `${peak.toFixed(3)}|${sharp}`;
  if (swellCache.has(k)) return swellCache.get(k);
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1);
    c[i] = x <= peak ? Math.sin((x / peak) * Math.PI / 2) ** sharp : Math.cos(((x - peak) / (1 - peak)) * Math.PI / 2) ** (sharp * 1.15);
  }
  c[0] = 0; c[n - 1] = 0;
  swellCache.set(k, c);
  return c;
}
const scaled = (c, k) => { const o = new Float32Array(c.length); for (let i = 0; i < c.length; i++) o[i] = c[i] * k; return o; };

/**
 * struck metal. modes: [[ratio, amp], ...] (MODES.*). o: { gain (peak of the first mode), damp (loss factor: 0.0012 a
 * long ring .. 0.01 a short dry one), t60Max, t60Min, beat (twin detune ratio for the 3 lowest modes, 0 = none),
 * attack (s), glide (the hit's pitch drop: start f x (1 + glide), settle in 20 ms), spread (per-hit amp jitter),
 * tilt (extra amp per mode index: <1 darkens, >1 brightens) }. Returns the end time (AudioContext s).
 */
export function ring(v, at, f0, modes, { gain = 0.2, damp = 0.003, t60Max = 1.2, t60Min = 0.025, beat = 0, attack = 0.0005, glide = 0, spread = 0.1, tilt = 1 } = {}) {
  const t = v.t + at;
  let end = t;
  const one = (f, amp, t60) => {
    const osc = v.ac.createOscillator(); osc.type = 'sine';
    if (glide) { osc.frequency.setValueAtTime(f * (1 + glide), t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.02); } else osc.frequency.setValueAtTime(f, t);
    const g = gainNode(v, t, attack, amp, t60 * T60_RAMP);
    osc.connect(g).connect(v.out);
    const stop = t + attack + t60 * T60_RAMP + 0.02;
    osc.start(t); osc.stop(stop); v.track(osc, stop);
    end = Math.max(end, stop);
  };
  modes.forEach(([r, a], i) => {
    const f = f0 * r * v.pitch * (1 + (v.rand() * 2 - 1) * 0.004);
    if (f > NYQ) return;
    const t60 = clamp(6.91 / (Math.PI * f * damp), t60Min, t60Max);
    const amp = gain * a * tilt ** i * (1 + (v.rand() * 2 - 1) * spread);
    one(f, amp, t60);
    if (beat && i < 3) one(f * (1 + beat * (1 + 0.35 * i)), amp * 0.5, t60 * 0.9);
  });
  return end;
}

/** the contact transient: o { f (high-pass corner), q, dur (s), gain, type ('highpass' | 'bandpass') } */
export function click(v, at, { f = 5000, q = 0.8, dur = 0.0009, gain = 0.5, type = 'highpass' } = {}) {
  const t = v.t + at;
  const s = noiseSrc(v);
  const fl = v.ac.createBiquadFilter(); fl.type = type; fl.frequency.value = Math.min(NYQ, f * v.pitch); fl.Q.value = q;
  const g = gainNode(v, t, 0.00015, gain, dur);
  s.connect(fl).connect(g).connect(v.out);
  startNoise(v, s, t, t + dur + 0.01);
}

/**
 * air torn by a blade. o: { f0, fPeak, f1 (band centre at the start / at the fastest moment / at the end), q, gain,
 * peak (fastest moment, fraction of dur), sharp (swell shape), whistle (aeolian tone level), wq (its Q), wk (its
 * centre / the band centre), am (spin pulse depth 0..1), amHz (pulses per second at the fastest moment), lp (low-pass
 * corner, 0 = none), pink (true: pink noise band, false: white) }
 */
export function whoosh(v, at, dur, { f0 = 400, fPeak = 1400, f1 = 500, q = 1.3, gain = 1, peak = 0.45, sharp = 1.5, whistle = 0, wq = 14, wk = 1.6, am = 0, amHz = 24, lp = 0, pink = true } = {}) {
  const t = v.t + at, P = v.pitch, stop = t + dur + 0.02;
  const env = swell(peak, sharp);
  let out = v.out;
  if (lp) { const f = v.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp * P; f.Q.value = 0.6; f.connect(v.out); out = f; }
  if (am > 0) { // spin pulses: out = in x (1 - am/2 + am/2 sin), the pulse rate following the blade speed
    const trem = v.ac.createGain(); trem.gain.value = 1 - am / 2;
    const lfo = v.ac.createOscillator(); lfo.type = 'sine';
    lfo.frequency.setValueAtTime(amHz * 0.7, t); lfo.frequency.linearRampToValueAtTime(amHz, t + dur * peak); lfo.frequency.linearRampToValueAtTime(amHz * 0.6, t + dur);
    const depth = v.ac.createGain(); depth.gain.value = am / 2;
    lfo.connect(depth).connect(trem.gain); trem.connect(out); out = trem;
    lfo.start(t); lfo.stop(stop); v.track(lfo, stop);
  }
  const band = (buf, bq, k, level, curve) => {
    const s = noiseSrc(v, buf);
    const fl = v.ac.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = bq;
    fl.frequency.setValueAtTime(Math.min(NYQ, f0 * k * P), t);
    fl.frequency.exponentialRampToValueAtTime(Math.min(NYQ, fPeak * k * P), t + dur * peak);
    fl.frequency.exponentialRampToValueAtTime(Math.min(NYQ, f1 * k * P), t + dur);
    const g = v.ac.createGain(); g.gain.value = 0;
    g.gain.setValueCurveAtTime(scaled(curve, level), t, dur);
    s.connect(fl).connect(g).connect(out);
    startNoise(v, s, t, stop);
  };
  band(pink, q, 1, gain, env);
  if (whistle > 0) band(false, wq, wk, whistle, swell(peak, sharp * 2.2)); // narrower in time: it only sings near the peak
}

/**
 * the blade singing through the air. o: { gain, peak (bloom time, fraction of dur), glide (Doppler +-), damp (ring
 * after the peak), t60Max, breath (narrow noise band on the lowest mode, level), tilt }
 */
export function zing(v, at, dur, f0, modes, { gain = 0.04, peak = 0.45, glide = 0.018, damp = 0.0025, t60Max = 0.7, breath = 0.6, tilt = 1 } = {}) {
  const t = v.t + at, tp = t + Math.max(0.01, dur * peak);
  let end = t;
  modes.forEach(([r, a], i) => {
    const f = f0 * r * v.pitch;
    if (f > NYQ) return;
    const t60 = clamp(6.91 / (Math.PI * f * damp), 0.03, t60Max);
    const amp = gain * a * tilt ** i;
    const osc = v.ac.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f * (1 - glide), t);
    osc.frequency.exponentialRampToValueAtTime(f * (1 + glide), tp);
    osc.frequency.exponentialRampToValueAtTime(f * (1 - glide * 0.4), tp + t60 * 0.6);
    const g = v.ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), tp);
    g.gain.exponentialRampToValueAtTime(0.0001, tp + t60 * T60_RAMP);
    osc.connect(g).connect(v.out);
    const stop = tp + t60 * T60_RAMP + 0.02;
    osc.start(t); osc.stop(stop); v.track(osc, stop);
    end = Math.max(end, stop);
    if (i === 0 && breath > 0) { // breathy "shhh" on the lowest mode, same bloom
      const s = noiseSrc(v);
      const fl = v.ac.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 28;
      fl.frequency.setValueAtTime(f * (1 - glide), t); fl.frequency.exponentialRampToValueAtTime(f * (1 + glide), tp);
      const gb = v.ac.createGain();
      gb.gain.setValueAtTime(0.0001, t); gb.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp * breath * 9), tp);
      gb.gain.exponentialRampToValueAtTime(0.0001, tp + Math.min(0.25, t60 * 0.6));
      s.connect(fl).connect(gb).connect(v.out);
      startNoise(v, s, t, tp + Math.min(0.25, t60 * 0.6) + 0.02);
    }
  });
  return end;
}

/** steel over steel: o { f0, f1 (sweep), q, gain, attack, grit (second, wider band level) } */
export function scrape(v, at, dur, { f0 = 1800, f1 = 5500, q = 6, gain = 2.0, attack = 0.014, grit = 0.25 } = {}) {
  band(v, at, dur, { f: f0, f1, q, gain, attack, curve: 'exp' });
  if (grit > 0) band(v, at + 0.004, dur * 0.85, { f: f0 * 1.3, f1: f1 * 1.15, q: Math.max(0.8, q / 4), gain: gain * grit * 0.35, attack: attack * 0.7, curve: 'lin' });
}

/** a grip closing: o { f, f1 (sine fall), dur, gain, pat (leather level), patF (its low-pass), patDur } */
export function thump(v, at, { f = 110, f1 = 62, dur = 0.04, gain = 0.5, pat = 0.3, patF = 1100, patDur = 0.045 } = {}) {
  if (gain > 0) sine(v, at, dur, { f, f1, gain, attack: 0.0015, curve: 'lin' });
  if (pat > 0) band(v, at + 0.001, patDur, { type: 'lowpass', f: patF, q: 0.6, gain: pat, attack: 0.003 });
}
