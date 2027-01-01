// 狙击对局 Sniper Duel — KnifeAudioEngine (shared): polyphonic knife foley on its own WebAudio chain.
//
// Chain: voices -> bus -> StereoPanner (pan right, the knife hand) -> light compressor -> soft roll-off above ~13 kHz
//        (9.5 kHz before v19: the metal styles need their top partials) -> dry + a short early-reflection room
//        (convolver, RT60 ~0.2 s, wet ~7 %) -> destination (the game master).
// Sound styles (v19): every knife has 10 selectable styles (foley/index.js KNIFE_SOUND_STYLES). setStyle(key, i) picks
// one; each play() hands the synth opts.style (the chosen index, or opts.style from the caller: previews), and the
// knife's synths read their recipe from it.
// Voices: every play() is one voice with its own output gain. At most `maxVoices` (10) sound at once: a new voice
// steals the OLDEST one, which fades out in `stealFadeMs` (10 ms) instead of being cut, so F / R spam never chops a
// tail. Every voice gets a random detune of +-40..80 cents and +-1.5 dB, so repeats never sound machine-gunned.
// Timing: callers schedule sounds at an exact AudioContext time (`when`): the rig animator does it from the clip's
// events on the audio clock (look-ahead, flip-window time warp included), never with setTimeout. A handle's
// cancel() / stop() drops a voice that has NOT started yet (an interrupted clip); a voice that already started is left
// to decay naturally. kill() also fades a sounding voice out in stealFadeMs (a new panel preview replacing the last).
// Sources: a recorded foley slice (loadSample, .wav / .mp3 bytes or URL) plays first when present; otherwise the
// knife module's synthesiser (register). Knife modules register their own sounds in registerAudio(engine).
//
// Synth API: engine.register(knifeKey, name, synth, { gain }) where synth(v, opts) builds the sound with the voice kit:
//   v.t, v.pitch (detune ratio), v.rand(), v.out (voice input node), v.ac, v.noiseBuf, v.pinkBuf
//   v.noise(at, dur, { type, f, f1, q, gain, attack, curve: 'exp'|'lin', pink, fPath: [[dt, f], ...] })
//   v.tone(at, dur, { type, f, f1, gain, attack, curve })
//   v.click(at, { f, q, dur, gain })                      very short band-passed impulse (1-2 ms)
//   v.bank(at, { fs: [Hz..], q, gain, attack, decay, dur }) one noise burst into parallel high-Q band-passes (+ comb feel)
//   v.track(sourceNode, stopTime)                         a custom source (connect it to v.out yourself)
// `at` / `dur` are seconds relative to the voice start; every frequency is multiplied by v.pitch for you.
// opts (per play): { dur (event length, s), rate (clip speed), gain, side ('F' | 'R' | ''), knife, style (index; default
// the knife's chosen style), ...event fields }.

function makeNoise(ac, seed = 0x51f15) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = ac.sampleRate; const b = ac.createBuffer(1, n, n); const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  return { buf: b, r };
}
function makePink(ac, r) { // Paul Kellet's refined pink filter over white noise
  const n = ac.sampleRate; const b = ac.createBuffer(1, n, n); const d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
  }
  return b;
}
/** early reflections + a short diffuse tail (stereo), RT60 seconds */
function makeRoom(ac, rt60, r) {
  const sr = ac.sampleRate, len = Math.ceil(sr * (rt60 * 1.15 + 0.04));
  const b = ac.createBuffer(2, len, sr);
  const taps = [[0.0068, 0.62], [0.0109, 0.5], [0.0163, 0.42], [0.0227, 0.34], [0.0291, 0.27], [0.0372, 0.2]];
  const tau = rt60 / 6.91;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (const [t, g] of taps) { const i = Math.floor((t + (c ? 0.0013 : 0)) * sr); if (i < len) d[i] += g * (c ? 0.9 : 1); }
    for (let i = Math.floor(0.012 * sr); i < len; i++) d[i] += (r() * 2 - 1) * 0.22 * Math.exp(-(i / sr - 0.012) / tau);
  }
  return b;
}

export function createKnifeAudioEngine(ac, dst, opts = {}) {
  const o = { maxVoices: 10, stealFadeMs: 10, pan: 0.2, wet: 0.07, rt60: 0.2, rolloffHz: 13000, detune: [40, 80], gainDb: 1.5, level: 0.9, ...opts };
  const nz = makeNoise(ac, o.seed ?? 0x51f15);
  const noiseBuf = nz.buf, pinkBuf = makePink(ac, nz.r);
  let rs = (o.seed ?? 0x2c1b3) >>> 0;
  const rand = o.rand || (() => { rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; });

  // ---- master chain
  const bus = ac.createGain(); bus.gain.value = o.level;
  const pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
  if (pan) pan.pan.value = o.pan;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -20; comp.knee.value = 8; comp.ratio.value = 2.5; comp.attack.value = 0.003; comp.release.value = 0.12;
  const roll = ac.createBiquadFilter(); roll.type = 'lowpass'; roll.frequency.value = o.rolloffHz; roll.Q.value = 0.5;
  const dry = ac.createGain(); dry.gain.value = 1;
  const conv = ac.createConvolver(); conv.buffer = makeRoom(ac, o.rt60, nz.r);
  const wet = ac.createGain(); wet.gain.value = o.wet;
  (pan ? bus.connect(pan).connect(comp) : bus.connect(comp)).connect(roll);
  roll.connect(dry).connect(dst); roll.connect(conv).connect(wet).connect(dst);

  // ---- registry
  const synths = {};   // key -> name -> { fn, gain }
  const samples = {};  // key -> name -> [AudioBuffer]
  const voices = [];
  const styleOf = {};  // key -> chosen sound style index (setStyle)
  const st = { played: 0, stolen: 0, cancelled: 0, peak: 0, samplesPlayed: 0, missing: {} };

  function makeKit(v) {
    const t0 = v.start, P = v.pitch;
    const track = (src, stopAt) => { v.srcs.push(src); v.end = Math.max(v.end, stopAt); return src; };
    const env = (g, at, attack, peak, dur, curve) => {
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(Math.max(0.0001, peak), at + Math.max(0.0005, attack));
      if (curve === 'lin') g.gain.linearRampToValueAtTime(0, at + dur); else g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    };
    const kit = {
      ac, t: t0, pitch: P, rand, out: v.out, noiseBuf, pinkBuf, track,
      noise(at, dur, { type = 'bandpass', f = 2000, f1 = null, q = 0.8, gain = 1, attack = 0.002, curve = 'exp', pink = false, fPath = null } = {}) {
        const t = t0 + at;
        const src = ac.createBufferSource(); src.buffer = pink ? pinkBuf : noiseBuf;
        const flt = ac.createBiquadFilter(); flt.type = type; flt.Q.value = q; flt.frequency.setValueAtTime(f * P, t);
        if (fPath) for (const [dt, fv] of fPath) flt.frequency.exponentialRampToValueAtTime(Math.max(20, fv * P), t + dt);
        else if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * P), t + dur);
        const g = ac.createGain(); env(g, t, attack, gain, dur, curve);
        src.connect(flt).connect(g).connect(v.out);
        src.start(t, (rand() * 0.8) % 0.9); src.stop(t + dur + 0.03);
        track(src, t + dur + 0.03);
        return { src, flt, g };
      },
      tone(at, dur, { type = 'sine', f = 440, f1 = null, gain = 0.3, attack = 0.001, curve = 'exp' } = {}) {
        const t = t0 + at;
        const osc = ac.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f * P, t);
        if (f1) osc.frequency.exponentialRampToValueAtTime(Math.max(10, f1 * P), t + dur);
        const g = ac.createGain(); env(g, t, attack, gain, dur, curve);
        osc.connect(g).connect(v.out); osc.start(t); osc.stop(t + dur + 0.03);
        track(osc, t + dur + 0.03);
        return { osc, g };
      },
      click(at, { f = 5000, q = 2, dur = 0.0015, gain = 0.5 } = {}) {
        return kit.noise(at, Math.max(0.0008, dur), { type: 'bandpass', f, q, gain, attack: 0.0002 });
      },
      bank(at, { fs = [2400, 3900, 6200, 8700], q = 18, gain = 1, attack = 0.0007, decay = 0.028, dur = null } = {}) {
        const t = t0 + at, d = dur ?? decay;
        const src = ac.createBufferSource(); src.buffer = noiseBuf;
        const g = ac.createGain(); env(g, t, attack, 1, Math.max(0.004, attack * 3), 'exp'); // excitation burst
        src.connect(g);
        const outs = [];
        for (let i = 0; i < fs.length; i++) {
          const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(fs[i] * P, t); bp.Q.value = q;
          const gg = ac.createGain(); env(gg, t, attack, gain * (i === 0 ? 1 : 0.85 / Math.sqrt(i + 1)) * Math.sqrt(q) * 0.9, d, 'exp');
          g.connect(bp).connect(gg).connect(v.out); outs.push({ bp, gg });
        }
        src.start(t, (rand() * 0.8) % 0.9); src.stop(t + d + 0.03);
        track(src, t + d + 0.03);
        return outs;
      },
    };
    return kit;
  }

  function purge(now) {
    for (let i = voices.length - 1; i >= 0; i--) {
      const v = voices[i];
      if (v.end < now - 0.05 || (v.cancelled && v.start < now)) { try { v.out.disconnect(); } catch { /* gone */ } voices.splice(i, 1); }
    }
  }
  function steal(v, t) {
    if (v.stolen) return;
    v.stolen = true; st.stolen++;
    const f = o.stealFadeMs / 1000, g = v.out.gain;
    const at = Math.max(t, ac.currentTime);
    g.setValueAtTime(v.gain, at); g.linearRampToValueAtTime(0, at + f);
    for (const s of v.srcs) { try { s.stop(at + f + 0.005); } catch { /* not started */ } }
    v.end = Math.min(v.end, at + f + 0.005);
  }
  function cancel(v) {
    if (v.cancelled || v.stolen) return false;
    if (v.start > ac.currentTime + 0.002) { // not started yet: drop it
      v.cancelled = true; st.cancelled++;
      for (const s of v.srcs) { try { s.stop(0); } catch { /* not started */ } }
      v.out.gain.cancelScheduledValues(0); v.out.gain.value = 0;
      return true;
    }
    return false; // already sounding: decays naturally
  }

  function play(snd, when, p = {}) {
    const key = p.knife;
    const now = ac.currentTime;
    const t = Math.max(now + 0.001, when ?? now);
    const smp = samples[key]?.[snd];
    const syn = synths[key]?.[snd];
    if (!smp?.length && !syn) { st.missing[`${key}:${snd}`] = (st.missing[`${key}:${snd}`] || 0) + 1; return null; }
    purge(now);
    const live = voices.filter((v) => !v.cancelled && !v.stolen && v.start <= t + 1e-4 && v.end > t).sort((a, b) => a.start - b.start);
    while (live.length >= o.maxVoices) steal(live.shift(), t);
    const cents = (rand() < 0.5 ? -1 : 1) * (o.detune[0] + rand() * (o.detune[1] - o.detune[0]));
    const pitch = p.noDetune ? 1 : 2 ** (cents / 1200);
    const gain = (p.noDetune ? 1 : 10 ** (((rand() * 2 - 1) * o.gainDb) / 20)) * (p.gain ?? 1) * (syn?.gain ?? 1);
    const out = ac.createGain(); out.gain.value = gain; out.connect(bus);
    const style = p.style ?? styleOf[key] ?? 0;
    const v = { key, snd, style, start: t, end: t, out, gain, pitch, cents, srcs: [], cancelled: false, stolen: false };
    const kit = makeKit(v);
    if (smp?.length) {
      const buf = smp[Math.floor(rand() * smp.length) % smp.length];
      const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = pitch * Math.min(1.5, Math.max(0.67, p.rate || 1));
      src.connect(out); src.start(t); kit.track(src, t + buf.duration / src.playbackRate.value + 0.01);
      st.samplesPlayed++;
    } else {
      try { syn.fn(kit, { ...p, style }); } catch (e) { console.error('[knife-audio]', key, snd, e); }
    }
    voices.push(v); st.played++;
    st.peak = Math.max(st.peak, live.length + 1);
    return { voice: v, stop: () => cancel(v), cancel: () => cancel(v), kill: () => { if (!cancel(v)) steal(v, ac.currentTime); }, get started() { return ac.currentTime >= v.start; } };
  }

  async function decode(data) {
    if (typeof data === 'string') { const r = await fetch(data); if (!r.ok) throw new Error(`${data}: ${r.status}`); data = await r.arrayBuffer(); }
    const ab = data instanceof ArrayBuffer ? data.slice(0) : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    return ac.decodeAudioData(ab);
  }

  return {
    ac, noiseBuf, pinkBuf, options: o,
    now: () => ac.currentTime,
    /** register a synthesised sound for a knife (knife module registerAudio) */
    register(key, name, fn, { gain = 1 } = {}) { (synths[key] || (synths[key] = {}))[name] = { fn, gain }; },
    has: (key, name) => !!(synths[key]?.[name] || samples[key]?.[name]?.length),
    /** the knife's sound style (index into its KNIFE_SOUND_STYLES list): every later play() of that knife uses it */
    setStyle(key, i) { styleOf[key] = Math.max(0, i | 0); return styleOf[key]; },
    getStyle: (key) => styleOf[key] ?? 0,
    names: (key) => [...new Set([...Object.keys(synths[key] || {}), ...Object.keys(samples[key] || {})])],
    /** add a recorded slice (ArrayBuffer / Uint8Array / URL); several per name = random round robin. Resolves false on failure */
    async loadSample(key, name, data) {
      try { const b = await decode(data); ((samples[key] || (samples[key] = {}))[name] || (samples[key][name] = [])).push(b); return true; }
      catch (e) { console.warn('[knife-audio] sample', key, name, e?.message || e); return false; }
    },
    clearSamples(key) { delete samples[key]; },
    /** schedule sound `snd` of knife p.knife at AudioContext time `when`; returns { cancel(), stop(), voice } or null */
    play,
    /** play a sound now (debug panel) */
    preview(key, name, p = {}) { return play(name, ac.currentTime + 0.02, { ...p, knife: key }); },
    /** sound-only preview of a clip's events (debug panel, F7 sound panel): clip = CLIPS entry, timeScale = clip speed,
     *  style = a sound style index (default: the knife's chosen one), at = AudioContext start time (default: now) */
    previewClip(clip, { timeScale = 1, offset = {}, style, at } = {}) {
      const t0 = at ?? ac.currentTime + 0.03, hs = [];
      for (const e of clip.events) {
        if (e.snd === 'hit') continue;
        const h = play(e.snd, t0 + (e.t + (offset[e.snd] || 0)) / timeScale, { knife: clip.knife, dur: e.dur / timeScale, rate: timeScale, anim: clip.name.slice(clip.knife.length + 1), ...e, ...(style === undefined ? {} : { style }) });
        if (h) hs.push(h);
      }
      return hs;
    },
    // active = voices sounding now (at most maxVoices); fading = stolen voices still in their stealFadeMs fade-out
    stats() {
      const now = ac.currentTime, on = (v) => !v.cancelled && v.start <= now && v.end > now;
      return { ...st, active: voices.filter((v) => on(v) && !v.stolen).length, fading: voices.filter((v) => on(v) && v.stolen).length, pending: voices.filter((v) => !v.cancelled && v.start > now).length, voices: voices.length, missing: { ...st.missing } };
    },
    /** silence everything at once (mode exit) */
    stopAll() { const now = ac.currentTime; for (const v of voices) { if (v.start > now) cancel(v); else steal(v, now); } },
    dispose() { this.stopAll(); try { bus.disconnect(); dry.disconnect(); wet.disconnect(); conv.disconnect(); } catch { /* */ } },
  };
}
