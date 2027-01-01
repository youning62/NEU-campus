// 狙击对局 Sniper Duel — every sound is synthesised with WebAudio (no samples, no files, no URLs).
//
//   shot()      the rifle report in the chosen style: 10 styles (SHOT_STYLES), each its own recipe of noise bursts,
//               swept oscillators and filters, plus its own "space": the quad reverb + slap echo (the generated-noise
//               convolution reverb and a feedback delay), a long dark hall, a small bright room, a valley echo
//               network, dense street-canyon slaps, a stereo ping-pong or a chiptune echo. The space buses are built
//               once, on first use, and shared by every shot of that style.
//   bolt()      the style's bolt cycle (lift-and-pull "cla-", push-and-lock "-ack"), on the same beats as the bolt
//               animation; each style gives it its own timbre (pitch, weight, a servo whirr, chip blips, a slide whistle).
//               Silent while SNIPER.boltSound is false (the default since v18h: only the report is heard).
//   preview(i)  style i as in the game: the shot, plus its bolt 0.16 s later when SNIPER.boltSound is on. A new preview
//               fades the one before it out in ~40 ms, so clicking through all 10 never stacks voices.
//   hit(head)   crisp confirmation tick; kill() a two-note chime with a low thump; knife swish / stab / draw.
//   reload(ph)  magazine out ('out': latch click + slide), in ('in': push + seat clack), the bolt ('bolt': the style's
//               bolt, quicker, matching the reload track).
//   knife       knives/knife-audio-engine.js (KnifeAudioEngine): the knife modules' sounds, scheduled on the audio
//               clock so it lands on its animation frame.
// Positional sounds (other players' shots) are panned and attenuated by distance; they use the local player's style.
// Everything ends in one master gain -> compressor -> soft clipper (the safety net when sounds pile up).
import { createKnifeAudioEngine } from './knives/knife-audio-engine.js';
import { SNIPER } from './weapons/sniper.js';

/** the rifle report styles: id (saved choice), names, one-line description (UI). Order = ?shotsound=1..10. */
export const SHOT_STYLES = [
  { id: 'standard', zh: '标准', en: 'Standard', desc: '清脆爆裂 + 低沉轰鸣 + 金属余响，广场混响 · crisp crack, low boom, metal ring, quad reverb' },
  { id: 'heavy', zh: '重炮轰鸣', en: 'Heavy Boom', desc: '厚重爆裂、超低频轰鸣、长长的滚雷尾音 · thick blast, sub-bass boom, long rolling tail' },
  { id: 'suppressed', zh: '消音器', en: 'Suppressed', desc: '闷闷的“噗”声 + 机件咔哒，几乎无回声 · muffled thump and an action click, almost dry' },
  { id: 'valley', zh: '山谷回声', en: 'Valley Echo', desc: '枪声在远山间来回反弹，一声声渐暗 · repeating echoes off far hills, each one darker' },
  { id: 'canyon', zh: '城市峡谷', en: 'Urban Canyon', desc: '高楼之间密集的短回声和颤动回声 · dense short slaps and flutter between buildings' },
  { id: 'indoor', zh: '室内耳鸣', en: 'Indoor Ring', desc: '小房间里震耳的一枪，随后耳鸣 · deafening shot in a small room, then ear ringing' },
  { id: 'distant', zh: '远方闷响', en: 'Distant Rumble', desc: '先到的细脆音爆，再传来闷雷般的枪声 · thin supersonic crack first, then a far muffled thump' },
  { id: 'rail', zh: '电磁轨道', en: 'Rail Zap', desc: '科幻电磁炮：下扫电流声、嗡鸣、立体声回弹 · sci-fi rail: falling zap, buzzing zing, ping-pong echo' },
  { id: 'retro', zh: '复古8位', en: 'Retro 8-bit', desc: '老游戏机的方波噪声和阶梯音高 · old console 1-bit noise and stepped square-wave pitch' },
  { id: 'cartoon', zh: '卡通啵', en: 'Cartoon Pop', desc: '软木塞“啵”一声 + 弹簧“嘣嘤” · cork pop and a springy boing' },
];
/** '3' (1-based, the URL form) or a style id -> index, -1 if unknown */
export function shotStyleIndex(v) {
  if (v === null || v === undefined || v === '') return -1;
  const s = String(v).trim();
  if (/^\d+$/.test(s)) { const n = +s; return n >= 1 && n <= SHOT_STYLES.length ? n - 1 : -1; }
  return SHOT_STYLES.findIndex((x) => x.id === s);
}

// the soft clipper's transfer curve over -CLIP_RANGE..CLIP_RANGE (the shaper's input is scaled by 1 / CLIP_RANGE):
// linear below CLIP_KNEE, then a tanh shoulder that approaches CLIP_CEIL (a hair under full scale). No oversampling:
// its smoothing filter rings past the ceiling, and the shoulder is smooth enough not to need it.
const CLIP_RANGE = 2, CLIP_KNEE = 0.7, CLIP_CEIL = 0.98;
function softClipCurve(n = 4097) {
  const c = new Float32Array(n), w = CLIP_CEIL - CLIP_KNEE;
  for (let i = 0; i < n; i++) {
    const x = ((2 * i) / (n - 1) - 1) * CLIP_RANGE, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= CLIP_KNEE ? a : CLIP_KNEE + w * Math.tanh((a - CLIP_KNEE) / w));
  }
  return c;
}

/** opts: { mute, context (an AudioContext / OfflineAudioContext to use instead of a new one: the test lab) } */
export function createAudio({ mute = false, context = null } = {}) {
  let ac = context;
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
  if (!ac) return stub();
  const master = ac.createGain(); master.gain.value = mute ? 0 : 0.7;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.2;
  // soft clipper after the compressor: its makeup gain and the first milliseconds of a crack can still poke over full
  // scale when shots stack, so the output is untouched up to 0.7 and then bends smoothly toward 0.98 (never a hard clip)
  const clip = ac.createWaveShaper(); clip.curve = softClipCurve();
  master.connect(comp).connect(gainNode(1 / CLIP_RANGE)).connect(clip).connect(ac.destination);
  // generated stereo impulse response: noise with an exponential decay, low-passed harder toward the tail;
  // early = [[seconds, gain]] discrete reflections (rooms)
  function makeIR(sec, decay, bright0, bright1, early = null) {
    const len = Math.floor(ac.sampleRate * sec), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { const t = i / ac.sampleRate; const n = Math.random() * 2 - 1; lp += (n - lp) * (bright0 + (bright1 - bright0) * Math.min(1, t / Math.min(2, sec))); d[i] = lp * Math.exp(-t * decay) * (i < 60 ? i / 60 : 1); }
      if (early) for (const [tm, g] of early) { const i = Math.floor(tm * (ch ? 1.09 : 1) * ac.sampleRate); if (i < len) { d[i] += g * (ch ? -0.8 : 1); if (i + 1 < len) d[i + 1] += g * 0.5; } }
    }
    return ir;
  }
  // the quad: reverb (convolution, 2.4 s exponential decay, slightly darker in the tail) + a slap echo off the walls
  const conv = ac.createConvolver(); conv.buffer = makeIR(2.4, 2.6, 0.9, 0.15);
  const wet = ac.createGain(); wet.gain.value = 0.45; conv.connect(wet).connect(master);
  const dly = ac.createDelay(1.0); dly.delayTime.value = 0.19;
  const fb = ac.createGain(); fb.gain.value = 0.32;
  const dlp = ac.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1800;
  const dout = ac.createGain(); dout.gain.value = 0.35;
  dly.connect(dlp).connect(fb).connect(dly); dlp.connect(dout).connect(master);
  const noiseBuf = (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  let chipBuf = null; // 1-bit LFSR noise, sample-and-hold at ~9 kHz (retro style), built on first use
  const chipNoiseBuf = () => {
    if (chipBuf) return chipBuf;
    chipBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = chipBuf.getChannelData(0), hold = Math.max(1, Math.round(ac.sampleRate / 9000));
    let lfsr = 0x4a3f, v = 1;
    for (let i = 0; i < d.length; i++) { if (i % hold === 0) { const bit = (lfsr ^ (lfsr >> 1)) & 1; lfsr = (lfsr >> 1) | (bit << 14); v = lfsr & 1 ? 0.8 : -0.8; } d[i] = v; }
    return chipBuf;
  };

  const biq = (type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  function gainNode(v) { const g = ac.createGain(); g.gain.value = v; return g; }
  const panNode = (v) => { const p = ac.createStereoPanner(); p.pan.value = v; return p; };
  // ---- the space buses (built on first use, persistent; every shot of a style sends into them) ----
  const buses = { rev: conv, slap: dly };
  const BUILD = {
    // long dark hall: 4.4 s, the tail closes down to a rumble
    hall() { const c = ac.createConvolver(); c.buffer = makeIR(4.4, 1.3, 0.5, 0.07); c.connect(gainNode(0.5)).connect(master); return c; },
    // small bright room: 0.6 s, dense, with hard early reflections off close walls
    room() { const c = ac.createConvolver(); c.buffer = makeIR(0.6, 8.5, 0.95, 0.55, [[0.0061, 0.9], [0.0103, 0.75], [0.0167, 0.6], [0.0229, 0.5], [0.0311, 0.38], [0.0397, 0.3], [0.052, 0.2]]); c.connect(gainNode(0.55)).connect(master); return c; },
    // valley: two long feedback echoes (0.58 s left, 0.94 s right), each pass darker
    valley() {
      const inp = gainNode(1), lp = biq('lowpass', 2400), o = gainNode(0.6);
      inp.connect(biq('highpass', 160)).connect(lp); o.connect(master);
      for (const [tm, fbv, lpf, pan] of [[0.58, 0.5, 1700, -0.45], [0.94, 0.4, 1300, 0.5]]) {
        const d = ac.createDelay(2); d.delayTime.value = tm;
        const f = biq('lowpass', lpf), g = gainNode(fbv);
        lp.connect(d); d.connect(f).connect(g).connect(d);
        f.connect(panNode(pan)).connect(o);
      }
      return inp;
    },
    // street canyon: 11 short slaps off facades on both sides (17..276 ms) + a flutter echo between them
    canyon() {
      const inp = gainNode(1), band = biq('lowpass', 5200), o = gainNode(0.75);
      inp.connect(biq('highpass', 380)).connect(band); o.connect(master);
      for (const [tm, pan, g] of [[0.017, -0.8, 0.62], [0.029, 0.75, 0.56], [0.043, -0.55, 0.5], [0.058, 0.9, 0.46], [0.077, -0.85, 0.42], [0.099, 0.6, 0.37], [0.124, -0.35, 0.32], [0.153, 0.45, 0.27], [0.188, -0.7, 0.22], [0.229, 0.8, 0.17], [0.276, -0.2, 0.13]]) {
        const d = ac.createDelay(0.5); d.delayTime.value = tm;
        band.connect(d).connect(gainNode(g)).connect(panNode(pan)).connect(o);
      }
      const fd = ac.createDelay(0.5); fd.delayTime.value = 0.047;
      const ff = biq('highpass', 900), fg = gainNode(0.38);
      band.connect(fd); fd.connect(ff).connect(fg).connect(fd); ff.connect(gainNode(0.35)).connect(o);
      return inp;
    },
    // sci-fi: a stereo ping-pong (left, right, left ...) every 0.12 s
    pingpong() {
      const inp = gainNode(1), hp = biq('highpass', 500), o = gainNode(0.5);
      inp.connect(hp); o.connect(master);
      const dL = ac.createDelay(1), dR = ac.createDelay(1); dL.delayTime.value = 0.12; dR.delayTime.value = 0.12;
      hp.connect(dL); dL.connect(gainNode(0.45)).connect(dR); dR.connect(gainNode(0.45)).connect(dL);
      dL.connect(panNode(-0.9)).connect(o); dR.connect(panNode(0.9)).connect(o);
      return inp;
    },
    // chiptune echo: one clean repeat line (0.16 s)
    chip() {
      const inp = gainNode(1), d = ac.createDelay(1), o = gainNode(0.42); d.delayTime.value = 0.16;
      inp.connect(d); d.connect(gainNode(0.3)).connect(d); d.connect(o).connect(master);
      return inp;
    },
  };
  const bus = (name) => buses[name] || (buses[name] = BUILD[name]());

  // destination chain for a sound at a world position (or the listener's own: null) with sends into space buses
  function out(posInfo, sends = null) {
    const g = ac.createGain();
    let node = g;
    if (posInfo) {
      const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, posInfo.pan || 0));
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 16000 / (1 + (posInfo.dist || 0) / 25));
      g.gain.value = 1 / (1 + (posInfo.dist || 0) / 18);
      g.connect(lp).connect(p); node = p;
    }
    node.connect(master);
    if (sends) for (const [k, v] of Object.entries(sends)) if (v > 0) node.connect(gainNode(v)).connect(bus(k));
    return g;
  }
  // every source is counted while it plays (stats(): nothing piles up)
  let live = 0, started = 0;
  const track = (src) => { live++; started++; src.onended = () => { live--; }; };
  function noise(dst, t0, dur, { type = 'bandpass', f = 2000, q = 0.8, gain = 1, f1 = null, attack = 0.001, curve = 'exp', buf = null, rate = null, am = null } = {}) {
    const src = ac.createBufferSource(); src.buffer = buf || noiseBuf; src.playbackRate.value = rate ?? 0.8 + Math.random() * 0.4;
    const flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q;
    if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); else g.gain.linearRampToValueAtTime(0, t0 + dur);
    let end = g;
    if (am) { // amplitude modulation (a buzz): a square LFO on a second gain
      const m = ac.createGain(); m.gain.value = 1 - am[1] / 2;
      const lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = am[0];
      lfo.connect(gainNode(am[1] / 2)).connect(m.gain); g.connect(m); end = m;
      lfo.start(t0); lfo.stop(t0 + dur + 0.05); track(lfo);
    }
    src.connect(flt).connect(g); end.connect(dst); src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05); track(src);
  }
  function tone(dst, t0, dur, { type = 'sine', f = 440, f1 = null, gain = 0.5, attack = 0.002, vib = null } = {}) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (vib) { const lfo = ac.createOscillator(); lfo.frequency.value = vib[0]; lfo.connect(gainNode(vib[1])).connect(o.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.05); track(lfo); }
    o.connect(g).connect(dst); o.start(t0); o.stop(t0 + dur + 0.05); track(o);
  }
  // metallic ring: detuned square partials through narrow band-passes ([[Hz, gain, dur]])
  function ring(dst, t0, partials, q = 18) {
    for (const [f, g, dur] of partials) { const bp = biq('bandpass', f, q); bp.connect(dst); tone(bp, t0 + 0.004, dur, { type: 'square', f: f * 1.002, gain: g * 6 }); }
  }
  // chip voice: one oscillator stepping through a frequency list, a frame-stepped decaying level (retro)
  function stepTone(dst, t0, freqs, step, { type = 'square', gain = 0.2 } = {}) {
    const o = ac.createOscillator(); o.type = type;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t0);
    freqs.forEach((fq, i) => { o.frequency.setValueAtTime(fq, t0 + i * step); g.gain.setValueAtTime(gain * (1 - (0.6 * i) / freqs.length), t0 + i * step); });
    const t1 = t0 + freqs.length * step; g.gain.setValueAtTime(0, t1);
    o.connect(g).connect(dst); o.start(t0); o.stop(t1 + 0.02); track(o);
  }
  function chipNoise(dst, t0, dur, gain = 1) {
    const src = ac.createBufferSource(); src.buffer = chipNoiseBuf();
    const g = ac.createGain(); g.gain.setValueAtTime(0, t0);
    const n = Math.max(1, Math.round(dur * 60));
    for (let i = 0; i < n; i++) g.gain.setValueAtTime(gain * Math.pow(1 - i / n, 1.6), t0 + i / 60);
    g.gain.setValueAtTime(0, t0 + n / 60);
    src.connect(g).connect(dst); src.start(t0, Math.random() * 0.5); src.stop(t0 + n / 60 + 0.02); track(src);
  }
  const wood = (dst, t0, f) => { noise(dst, t0, 0.04, { f, q: 9, gain: 0.9 }); tone(dst, t0, 0.05, { type: 'sine', f, gain: 0.14 }); };
  const now = () => ac.currentTime + 0.005;
  // knife foley: the KnifeAudioEngine (voice pool, detune, pan, light compression, short room, soft top end) into the
  // master; the knife modules register their sounds, their rig animators schedule them at exact times
  const knife = createKnifeAudioEngine(ac, master, { noiseBuf });

  // the standard bolt (k: time scale, the reload's is quicker), p: { pitch (frequency factor), gain }
  function boltStd(d, t, k = 1, p = {}) {
    const f = p.pitch ?? 1, g = p.gain ?? 1;
    // cla-: handle lifts + bolt pulls back
    noise(d, t + 0.05 * k, 0.035, { f: 3200 * f, q: 4, gain: 0.7 * g }); tone(d, t + 0.05 * k, 0.05, { type: 'square', f: 1900 * f, f1: 1300 * f, gain: 0.08 * g });
    noise(d, t + 0.16 * k, 0.09, { f: 1500 * f, f1: 900 * f, q: 2, gain: 0.45 * g });
    // -ack: forward + lock down
    noise(d, t + 0.46 * k, 0.05, { f: 2600 * f, q: 3, gain: 0.8 * g }); tone(d, t + 0.46 * k, 0.06, { type: 'square', f: 1500 * f, f1: 900 * f, gain: 0.1 * g });
    noise(d, t + 0.58 * k, 0.04, { f: 3800 * f, q: 5, gain: 0.7 * g }); tone(d, t + 0.58 * k, 0.04, { type: 'triangle', f: 2400 * f, gain: 0.08 * g });
  }

  // ---- the 10 styles: sends (space buses for the shot / the bolt), shot(d, t, env), bolt(d, t, k) ----
  // env: { local (own shot), dry() -> a destination with no sends (in-head sounds such as an ear ring) }
  const IMPL = {
    standard: {
      sends: { rev: 0.55, slap: 0.4 }, boltSends: { rev: 0.12 },
      shot(d, t) {
        noise(d, t, 0.09, { type: 'highpass', f: 1800, q: 0.5, gain: 1.4 });                    // crack
        noise(d, t, 0.35, { type: 'lowpass', f: 2600, f1: 300, q: 0.7, gain: 1.1 });              // body
        tone(d, t, 0.55, { type: 'sine', f: 110, f1: 34, gain: 1.3, attack: 0.003 });            // boom
        tone(d, t, 0.25, { type: 'triangle', f: 70, f1: 40, gain: 0.7 });
        ring(d, t, [[2380, 0.07, 0.6], [3170, 0.05, 0.5], [4410, 0.035, 0.42], [1720, 0.05, 0.7]]); // metallic ring
      },
      bolt: (d, t, k) => boltStd(d, t, k),
    },
    heavy: {
      sends: { hall: 0.75, slap: 0.22 }, boltSends: { rev: 0.14 },
      shot(d, t) {
        noise(d, t, 0.12, { type: 'highpass', f: 1300, q: 0.5, gain: 1.15 });                   // thick crack
        noise(d, t, 0.75, { type: 'lowpass', f: 1500, f1: 110, q: 0.8, gain: 1.1 });              // blast
        tone(d, t, 1.35, { type: 'sine', f: 78, f1: 22, gain: 1.25, attack: 0.004 });            // sub-bass boom
        tone(d, t + 0.01, 0.6, { type: 'triangle', f: 50, f1: 28, gain: 0.75 });
        const lp = biq('lowpass', 240, 0.9); lp.connect(d);
        tone(lp, t, 0.9, { type: 'sawtooth', f: 58, f1: 30, gain: 0.4 });                       // growl
        noise(d, t + 0.05, 2.4, { type: 'lowpass', f: 420, f1: 70, q: 0.6, gain: 0.35, attack: 0.12 }); // rolling rumble
        ring(d, t, [[1240, 0.05, 0.8], [1870, 0.035, 0.6]], 12);
      },
      bolt(d, t, k) {
        const K = k * 1.06; boltStd(d, t, K, { pitch: 0.72, gain: 1.1 });
        tone(d, t + 0.46 * K, 0.1, { type: 'sine', f: 170, f1: 80, gain: 0.35 }); tone(d, t + 0.58 * K, 0.08, { type: 'sine', f: 150, f1: 75, gain: 0.3 }); // heavy clunks
      },
    },
    suppressed: {
      sends: { rev: 0.14 }, boltSends: { rev: 0.1 },
      shot(d, t) {
        noise(d, t, 0.1, { f: 950, f1: 420, q: 1.1, gain: 2.1, attack: 0.0015 });              // the "pfft"
        noise(d, t, 0.05, { type: 'highpass', f: 3200, q: 0.6, gain: 0.75 });                   // gas hiss
        tone(d, t, 0.17, { type: 'sine', f: 150, f1: 52, gain: 1.35, attack: 0.002 });          // thump
        tone(d, t, 0.12, { type: 'triangle', f: 95, f1: 50, gain: 0.6 });
        noise(d, t + 0.009, 0.018, { f: 4300, q: 6, gain: 1.3 }); tone(d, t + 0.009, 0.025, { type: 'square', f: 2700, f1: 1900, gain: 0.09 }); // action click
        noise(d, t + 0.05, 0.02, { f: 3100, q: 5, gain: 0.65 });
      },
      bolt: (d, t, k) => boltStd(d, t, k * 0.95, { pitch: 1.1, gain: 1.15 }),
    },
    valley: {
      sends: { valley: 0.8, hall: 0.3 }, boltSends: { rev: 0.1, valley: 0.12 },
      shot(d, t) {
        noise(d, t, 0.08, { type: 'highpass', f: 1900, q: 0.5, gain: 1.25 });
        noise(d, t, 0.4, { type: 'lowpass', f: 2200, f1: 260, q: 0.7, gain: 1.1 });
        tone(d, t, 0.7, { type: 'sine', f: 100, f1: 30, gain: 1.35, attack: 0.003 });
        tone(d, t, 0.3, { type: 'triangle', f: 64, f1: 36, gain: 0.7 });
        ring(d, t, [[2210, 0.05, 0.6], [2950, 0.035, 0.5]], 16);
      },
      bolt: (d, t, k) => boltStd(d, t, k),
    },
    canyon: {
      sends: { canyon: 0.85, rev: 0.25 }, boltSends: { rev: 0.08, canyon: 0.2 },
      shot(d, t) {
        noise(d, t, 0.07, { type: 'highpass', f: 2300, q: 0.6, gain: 1.5 });                    // sharp crack
        noise(d, t, 0.2, { f: 1400, f1: 700, q: 0.9, gain: 1.05 });                             // mid-heavy slap body
        tone(d, t, 0.42, { type: 'sine', f: 125, f1: 40, gain: 1.15, attack: 0.003 });
        tone(d, t, 0.2, { type: 'triangle', f: 80, f1: 45, gain: 0.6 });
        ring(d, t, [[2890, 0.05, 0.45], [3620, 0.04, 0.4]], 16);
      },
      bolt: (d, t, k) => boltStd(d, t, k, { gain: 1.05 }),
    },
    indoor: {
      sends: { room: 0.7 }, boltSends: { room: 0.3 },
      shot(d, t, env) {
        noise(d, t, 0.1, { type: 'highpass', f: 1500, q: 0.5, gain: 1.3 });
        noise(d, t, 0.26, { type: 'lowpass', f: 3600, f1: 520, q: 0.7, gain: 1.2 });
        tone(d, t, 0.36, { type: 'sine', f: 135, f1: 46, gain: 1.4, attack: 0.002 });
        tone(d, t, 0.2, { type: 'triangle', f: 92, f1: 50, gain: 0.65 });
        ring(d, t, [[2600, 0.06, 0.35], [3500, 0.04, 0.3]], 14);
        if (env.local) { const e = env.dry(); tone(e, t + 0.03, 2.8, { type: 'sine', f: 3950, gain: 0.07, attack: 0.08 }); tone(e, t + 0.03, 2.4, { type: 'sine', f: 3987, gain: 0.04, attack: 0.1 }); } // ear ring (own shots)
      },
      bolt: (d, t, k) => boltStd(d, t, k, { pitch: 1.05, gain: 1.05 }),
    },
    distant: {
      sends: { hall: 0.55, slap: 0.12 }, boltSends: { rev: 0.08 },
      shot(d, t) {
        noise(d, t, 0.035, { type: 'highpass', f: 2600, q: 0.7, gain: 0.95 });                 // the supersonic crack arrives first
        noise(d, t, 0.02, { f: 5200, q: 3, gain: 0.45 });
        const T = t + 0.24;                                                                      // ... the muzzle report later, muffled
        noise(d, T, 0.55, { type: 'lowpass', f: 480, f1: 130, q: 0.7, gain: 1.0, attack: 0.012 });
        tone(d, T, 0.65, { type: 'sine', f: 72, f1: 34, gain: 1.0, attack: 0.012 });
        noise(d, T + 0.04, 1.7, { type: 'lowpass', f: 280, f1: 90, q: 0.5, gain: 0.4, attack: 0.18 }); // rumble
      },
      bolt(d, t, k) { const lp = biq('lowpass', 2400); lp.connect(d); boltStd(lp, t, k, { pitch: 0.88, gain: 0.85 }); },
    },
    rail: {
      sends: { pingpong: 0.45, rev: 0.22 }, boltSends: { rev: 0.1, pingpong: 0.15 },
      shot(d, t) {
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 7; lp.frequency.setValueAtTime(9000, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.3); lp.connect(d);
        tone(lp, t, 0.3, { type: 'sawtooth', f: 2600, f1: 70, gain: 0.45 });                   // falling zap
        const bp = biq('bandpass', 1800, 8); bp.connect(d);
        tone(bp, t, 0.48, { type: 'square', f: 1760, gain: 0.5 }); tone(bp, t, 0.48, { type: 'square', f: 1793, gain: 0.5 }); // beating zing
        tone(d, t, 0.5, { type: 'sine', f: 95, f1: 28, gain: 1.2, attack: 0.003 });             // sub thoom
        noise(d, t, 0.16, { type: 'highpass', f: 3000, q: 0.6, gain: 0.8, am: [55, 1] });       // crackle buzz
        noise(d, t + 0.01, 0.22, { f: 6000, f1: 1800, q: 2, gain: 0.35 });                      // rail hiss
      },
      bolt(d, t, k) {
        const lp = biq('lowpass', 1600, 2); lp.connect(d);
        tone(lp, t + 0.05 * k, 0.26 * k, { type: 'sawtooth', f: 170, f1: 520, gain: 0.16 });     // servo whirr (lift + pull)
        tone(d, t + 0.16 * k, 0.05, { type: 'sine', f: 1300, f1: 900, gain: 0.12 });
        tone(d, t + 0.46 * k, 0.06, { type: 'square', f: 880, f1: 1320, gain: 0.08 }); noise(d, t + 0.46 * k, 0.03, { f: 3000, q: 4, gain: 0.5 }); // lock
        tone(d, t + 0.5 * k, 0.4, { type: 'sine', f: 380, f1: 1900, gain: 0.06, attack: 0.05 }); // recharge
        tone(d, t + 0.62 * k, 0.09, { type: 'sine', f: 2400, gain: 0.08 });                      // ready ping
      },
    },
    retro: {
      sends: { chip: 0.35 }, boltSends: { chip: 0.1 },
      shot(d, t) {
        chipNoise(d, t, 0.42, 0.42);                                                             // 1-bit noise burst, frame-stepped decay
        stepTone(d, t, [660, 523, 440, 349, 294, 247, 196, 165, 131, 110, 87, 73, 55], 1 / 60, { type: 'square', gain: 0.18 });
        stepTone(d, t, [110, 98, 82, 73, 65, 55], 1 / 30, { type: 'triangle', gain: 0.5 });     // bass drop
      },
      bolt(d, t, k) {
        stepTone(d, t + 0.05 * k, [1046, 784], 1 / 60, { gain: 0.1 }); stepTone(d, t + 0.16 * k, [523, 392], 1 / 60, { gain: 0.09 });
        stepTone(d, t + 0.46 * k, [784, 988], 1 / 60, { gain: 0.1 }); stepTone(d, t + 0.58 * k, [1568, 1318], 1 / 60, { gain: 0.09 });
      },
    },
    cartoon: {
      sends: { rev: 0.18, slap: 0.12 }, boltSends: { rev: 0.08 },
      shot(d, t) {
        noise(d, t, 0.016, { type: 'highpass', f: 2600, q: 0.7, gain: 1.6 });                   // the pop's click
        tone(d, t, 0.05, { type: 'sine', f: 320, f1: 1450, gain: 1.4, attack: 0.001 });         // POP: a fast upward chirp
        tone(d, t + 0.01, 0.13, { type: 'triangle', f: 190, f1: 85, gain: 1.0 });               // cork thud
        tone(d, t + 0.04, 0.45, { type: 'sine', f: 540, f1: 200, gain: 0.7, vib: [13, 40] });    // springy boing
        tone(d, t + 0.03, 0.09, { type: 'sine', f: 1900, f1: 2500, gain: 0.16 });                // squeak
      },
      bolt(d, t, k) {
        tone(d, t + 0.04 * k, 0.2 * k, { type: 'sine', f: 600, f1: 1500, gain: 0.12, attack: 0.02 }); // slide whistle up
        wood(d, t + 0.17 * k, 1100);
        tone(d, t + 0.34 * k, 0.16 * k, { type: 'sine', f: 1500, f1: 650, gain: 0.11, attack: 0.02 }); // ... and down
        wood(d, t + 0.5 * k, 900); wood(d, t + 0.58 * k, 1250);
      },
    },
  };
  const impl = (i) => IMPL[SHOT_STYLES[i]?.id] || IMPL.standard;
  let styleIdx = 0;
  let previewNodes = [];
  function playStyle(i, posInfo, t, collect = null) {
    const st = impl(i), d = out(posInfo, st.sends);
    if (collect) collect.push(d);
    st.shot(d, t, { local: !posInfo, dry: () => { const g = out(posInfo, null); if (collect) collect.push(g); return g; } });
    return d;
  }
  function boltStyle(i, t, k = 1, collect = null) {
    const st = impl(i), d = out(null, st.boltSends);
    if (collect) collect.push(d);
    st.bolt(d, t, k);
  }

  let shots = 0;
  const api = {
    ctx: ac,
    knife,
    styles: SHOT_STYLES,
    resume() { if (ac.state === 'suspended') ac.resume?.().catch(() => {}); },
    get count() { return shots; },
    /** the shot style in use (index into SHOT_STYLES) */
    get style() { return styleIdx; },
    setStyle(i) { if (i >= 0 && i < SHOT_STYLES.length) styleIdx = i | 0; return styleIdx; },
    shot(posInfo = null) { shots++; playStyle(styleIdx, posInfo, now()); },
    bolt() { if (SNIPER.boltSound) boltStyle(styleIdx, now()); },
    /** style i as in the game at audio time `when` (default: now): the shot, plus the bolt boltDelay later when
     *  SNIPER.boltSound is on. The previous preview fades out in ~40 ms. Returns the style index. */
    preview(i = styleIdx, when = null) {
      const t = when ?? now();
      for (const g of previewNodes) { try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.012); } catch { /* gone */ } }
      previewNodes = [];
      playStyle(i, null, t, previewNodes);
      if (SNIPER.boltSound) boltStyle(i, t + SNIPER.boltDelay, 1, previewNodes);
      return i;
    },
    reload(phase) {
      const t = now(), d = out(null, { rev: 0.1 });
      if (phase === 'out') { // latch click, the magazine sliding out
        noise(d, t, 0.03, { f: 2800, q: 4, gain: 0.6 }); tone(d, t, 0.04, { type: 'square', f: 1250, f1: 800, gain: 0.06 });
        noise(d, t + 0.04, 0.14, { f: 1100, f1: 600, q: 1.2, gain: 0.22 });
      } else if (phase === 'in') { // pushed in, seated with a clack
        noise(d, t, 0.05, { f: 900, f1: 1500, q: 1.2, gain: 0.25 });
        noise(d, t + 0.05, 0.03, { f: 3400, q: 5, gain: 0.85 }); tone(d, t + 0.05, 0.05, { type: 'triangle', f: 1400, f1: 1100, gain: 0.12 });
      } else if (phase === 'bolt') boltStyle(styleIdx, t, 0.74); // the reload track's quicker bolt cycle
    },
    hit(head = false) {
      const t = now(), d = out(null, { rev: 0.08 });
      tone(d, t, 0.07, { type: 'square', f: head ? 2600 : 2000, gain: 0.12 });
      tone(d, t, 0.09, { type: 'sine', f: head ? 3900 : 3000, gain: 0.25 });
      noise(d, t, 0.03, { type: 'highpass', f: 5000, gain: 0.4 });
      if (head) tone(d, t + 0.05, 0.12, { type: 'sine', f: 5200, gain: 0.18 });
    },
    kill() {
      const t = now(), d = out(null, { rev: 0.25, slap: 0.1 });
      tone(d, t, 0.18, { type: 'triangle', f: 880, gain: 0.35 }); tone(d, t + 0.09, 0.35, { type: 'triangle', f: 1318.5, gain: 0.35 });
      tone(d, t, 0.25, { type: 'sine', f: 90, f1: 45, gain: 0.7 });
      noise(d, t, 0.05, { type: 'highpass', f: 4000, gain: 0.35 });
    },
    swish(heavy = false) { const t = now(), d = out(null, { rev: 0.1 }); noise(d, t, heavy ? 0.32 : 0.2, { f: heavy ? 900 : 1400, f1: heavy ? 3200 : 4200, q: 1.5, gain: 0.5, attack: 0.06, curve: 'lin' }); },
    stab() { const t = now(), d = out(null, { rev: 0.12 }); noise(d, t, 0.08, { type: 'lowpass', f: 900, gain: 0.9 }); tone(d, t, 0.12, { type: 'sine', f: 160, f1: 70, gain: 0.6 }); },
    draw() { const t = now(), d = out(null, { rev: 0.05 }); noise(d, t, 0.18, { f: 5000, f1: 8000, q: 6, gain: 0.25, attack: 0.04 }); tone(d, t + 0.12, 0.1, { type: 'sine', f: 6200, gain: 0.05 }); },
    flick() { const t = now(), d = out(null, { rev: 0.05 }); noise(d, t, 0.04, { f: 4200, q: 5, gain: 0.45 }); tone(d, t, 0.04, { type: 'square', f: 3100, gain: 0.05 }); },
    step(posInfo = null, soft = false) { const t = now(), d = out(posInfo); noise(d, t, 0.06, { type: 'lowpass', f: soft ? 500 : 900, gain: soft ? 0.12 : 0.22 }); },
    land() { const t = now(), d = out(null); noise(d, t, 0.09, { type: 'lowpass', f: 600, gain: 0.4 }); tone(d, t, 0.1, { type: 'sine', f: 110, f1: 60, gain: 0.3 }); },
    hurt() { const t = now(), d = out(null, { rev: 0.1 }); tone(d, t, 0.16, { type: 'sawtooth', f: 220, f1: 120, gain: 0.12 }); noise(d, t, 0.1, { type: 'lowpass', f: 700, gain: 0.5 }); },
    boop() { const t = now(), d = out(null); tone(d, t, 0.12, { type: 'sine', f: 660, gain: 0.2 }); },
    /** sources playing now / started so far, and the space buses built so far (tests: previews never pile up) */
    stats: () => ({ live, started, buses: Object.keys(buses) }),
    /** the master chain (tests: level meter) */
    nodes: { master, comp, clip },
    close() { try { ac.close?.(); } catch { /* already closed */ } },
  };
  return api;
}

/** test lab: render previews offline and measure the output. plan: [[styleIndex, seconds], ...] (each preview fades
 *  the one before it, like clicking through the panel). -> { peak, clipped (samples >= 0.999), hot (> 0.9: in the
 *  soft clipper's shoulder), rms, rmsFirst (first 0.5 s), tail (last second), started, live, buses } */
export async function renderPreviewsOffline(plan, { seconds = 4, rate = 44100 } = {}) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return null;
  const off = new OAC(2, Math.ceil(seconds * rate), rate);
  const a = createAudio({ context: off });
  for (const [i, tm] of plan) a.preview(i, tm);
  const buf = await off.startRendering();
  await new Promise((r) => setTimeout(r, 50)); // let the 'ended' events land
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let peak = 0, clipped = 0, hot = 0, sum = 0;
  for (let i = 0; i < L.length; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > peak) peak = v; if (v >= 0.999) clipped++; if (v > 0.9) hot++; sum += L[i] * L[i] + R[i] * R[i]; }
  const win = (t0, t1) => { let s = 0, n = 0; for (let i = Math.floor(t0 * rate); i < Math.min(L.length, Math.floor(t1 * rate)); i++) { s += L[i] * L[i] + R[i] * R[i]; n += 2; } return n ? Math.sqrt(s / n) : 0; };
  const st = a.stats();
  return { peak: +peak.toFixed(4), clipped, hot, rms: +Math.sqrt(sum / (2 * L.length)).toFixed(4), rmsFirst: +win(plan[0][1], plan[0][1] + 0.5).toFixed(4), tail: +win(seconds - 1, seconds).toFixed(5), started: st.started, live: st.live, buses: st.buses };
}

function stub() {
  const f = () => {};
  return { ctx: null, knife: null, styles: SHOT_STYLES, style: 0, setStyle: () => 0, preview: () => 0, resume: f, count: 0, shot: f, bolt: f, reload: f, hit: f, kill: f, swish: f, stab: f, draw: f, flick: f, step: f, land: f, hurt: f, boop: f, stats: () => ({ live: 0, started: 0, buses: [] }), nodes: null, close: f };
}
