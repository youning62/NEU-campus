// 狙击对局 Sniper Duel — knife foley, synthesised with WebAudio (no samples), scheduled at an exact `when`.
//
// Every sound takes an absolute AudioContext time and returns a handle whose stop() silences whatever has not
// played yet (cancelled clips). Names match the events in knife-anim.json:
//   scrape  blade leaving the sheath (rising band-passed hiss + a thin ring)
//   clench  fist closing on a caught handle (low thump + leather squeeze + tiny tick)
//   clack   butterfly blade swinging open against the stop (sharp metallic click)
//   flip    butterfly handle whipping around (short rising whir)
//   lock    butterfly handles slapping shut / latching (hard double click)
//   whoosh  karambit spinning on the finger (band-passed air with a spin-rate tremolo, lasts `dur`)
//   grip    karambit braking into the fist (finger thump + the ring clinking)
//   catch   butterfly caught after an aerial toss (brighter clench)
export function makeKnifeFoley(ac, dst, noiseBuf) {
  function handle() { const srcs = []; return { srcs, stop() { const t = ac.currentTime; for (const s of srcs) { try { s.stop(t); } catch { /* not started */ } } } }; }
  function noise(h, t0, dur, { type = 'bandpass', f = 2000, f1 = null, q = 0.8, gain = 1, attack = 0.002, curve = 'exp' } = {}) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q;
    if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); else g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(flt).connect(g).connect(dst); src.start(t0, (t0 * 7.13) % 0.5); src.stop(t0 + dur + 0.03);
    h.srcs.push(src); return { src, flt, g };
  }
  function tone(h, t0, dur, { type = 'sine', f = 440, f1 = null, gain = 0.3, attack = 0.001 } = {}) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dst); o.start(t0); o.stop(t0 + dur + 0.03);
    h.srcs.push(o); return { o, g };
  }
  const S = {
    scrape(h, t) {
      noise(h, t, 0.2, { f: 2400, f1: 6800, q: 5, gain: 0.32, attack: 0.03 });
      noise(h, t + 0.02, 0.12, { type: 'highpass', f: 6000, gain: 0.12, attack: 0.02 });
      tone(h, t + 0.15, 0.22, { f: 5900, gain: 0.045 }); tone(h, t + 0.15, 0.18, { f: 8850, gain: 0.025 });
    },
    clench(h, t) {
      noise(h, t, 0.06, { type: 'lowpass', f: 650, gain: 0.55 });
      noise(h, t + 0.005, 0.07, { f: 1300, q: 2.5, gain: 0.22 });
      tone(h, t, 0.06, { f: 150, f1: 80, gain: 0.35 });
      tone(h, t + 0.004, 0.03, { type: 'triangle', f: 3300, gain: 0.05 });
    },
    clack(h, t) {
      noise(h, t, 0.025, { type: 'highpass', f: 3200, gain: 0.7 });
      tone(h, t, 0.035, { type: 'square', f: 2300, f1: 1500, gain: 0.07 });
      tone(h, t, 0.06, { type: 'triangle', f: 4100, gain: 0.05 });
    },
    flip(h, t) {
      noise(h, t, 0.11, { f: 2200, f1: 5600, q: 3, gain: 0.26, attack: 0.025, curve: 'lin' });
      tone(h, t + 0.03, 0.06, { f: 6400, f1: 7600, gain: 0.025 });
    },
    lock(h, t) {
      noise(h, t, 0.02, { f: 4200, q: 6, gain: 0.85 });
      tone(h, t, 0.05, { type: 'triangle', f: 950, f1: 700, gain: 0.16 });
      noise(h, t + 0.018, 0.018, { f: 5600, q: 7, gain: 0.45 });
      tone(h, t + 0.018, 0.04, { type: 'square', f: 3000, gain: 0.04 });
    },
    whoosh(h, t, { dur = 0.3 } = {}) {
      const d = Math.max(0.08, dur);
      const n = noise(h, t, d + 0.06, { f: 900, f1: 2400, q: 1.6, gain: 0.0001, attack: 0.001, curve: 'lin' });
      // spin-rate tremolo: the blade passing the ear ~ every 1/12 s
      n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(0.0001, t);
      const steps = Math.max(2, Math.round(d * 12));
      for (let i = 0; i <= steps; i++) {
        const ti = t + (i / steps) * d, env = Math.sin(Math.PI * Math.min(1, (i / steps) * 1.1)) ** 0.6;
        n.g.gain.linearRampToValueAtTime(0.06 + 0.32 * env * (i % 2 ? 1 : 0.45), ti);
      }
      n.g.gain.linearRampToValueAtTime(0.0001, t + d + 0.05);
    },
    grip(h, t) {
      noise(h, t, 0.05, { type: 'lowpass', f: 700, gain: 0.5 });
      tone(h, t, 0.05, { f: 170, f1: 90, gain: 0.3 });
      tone(h, t + 0.006, 0.09, { type: 'triangle', f: 3150, gain: 0.07 }); tone(h, t + 0.006, 0.07, { f: 4720, gain: 0.04 });
    },
    catch(h, t) {
      noise(h, t, 0.05, { type: 'lowpass', f: 900, gain: 0.5 });
      noise(h, t, 0.02, { f: 3600, q: 4, gain: 0.4 });
      tone(h, t, 0.05, { f: 190, f1: 100, gain: 0.3 });
    },
  };
  return {
    names: Object.keys(S),
    /** schedule sound `snd` at absolute time `when` (clamped to now); returns { stop() } */
    play(snd, when, opts = {}) {
      const f = S[snd]; if (!f) return null;
      const h = handle();
      f(h, Math.max(ac.currentTime + 0.001, when), opts);
      return h;
    },
    now: () => ac.currentTime,
  };
}
