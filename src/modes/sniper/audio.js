// 狙击对局 Sniper Duel — every sound is synthesised with WebAudio (no samples).
//
//   shot()      crisp heavy rifle report: a short bright noise crack, a low pitch-dropping boom, a metallic ring
//               (detuned partials through band-passes), all into a convolution reverb whose impulse response is
//               generated noise with an exponential tail + a feedback-delay slap echo off the quad's buildings.
//   bolt()      two-part bolt cycle: lift-and-pull "cla-" then push-and-lock "-ack".
//   hit(head)   crisp confirmation tick; kill() a two-note chime with a low thump; knife swish / stab / draw.
//   reload(ph)  magazine out ('out': latch click + slide), in ('in': push + seat clack), the bolt ('bolt': a quicker
//               cycle that matches the reload track).
//   knife       knife-foley.js on its own dry chain: knife-vm schedules each deploy / inspect sound on the audio
//               clock so it lands on its animation frame.
// Positional sounds (other players' shots) are panned and attenuated by distance.
import { makeKnifeFoley } from './knife-foley.js';

export function createAudio({ mute = false } = {}) {
  let ac = null;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; }
  if (!ac) return stub();
  const master = ac.createGain(); master.gain.value = mute ? 0 : 0.7;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.2;
  master.connect(comp).connect(ac.destination);
  // reverb (convolution): generated stereo IR, 2.4 s exponential decay, slightly darker in the tail
  const conv = ac.createConvolver();
  {
    const len = Math.floor(ac.sampleRate * 2.4), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { const t = i / ac.sampleRate; const n = Math.random() * 2 - 1; lp += (n - lp) * (0.9 - 0.75 * Math.min(1, t / 2)); d[i] = lp * Math.exp(-t * 2.6) * (i < 60 ? i / 60 : 1); }
    }
    conv.buffer = ir;
  }
  const wet = ac.createGain(); wet.gain.value = 0.45; conv.connect(wet).connect(master);
  // feedback delay: a slap echo off the building walls
  const dly = ac.createDelay(1.0); dly.delayTime.value = 0.19;
  const fb = ac.createGain(); fb.gain.value = 0.32;
  const dlp = ac.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1800;
  const dout = ac.createGain(); dout.gain.value = 0.35;
  dly.connect(dlp).connect(fb).connect(dly); dlp.connect(dout).connect(master);
  const noiseBuf = (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();

  // destination chain for a sound at a world position (or the listener's own: null)
  function out(posInfo, sendRev = 0.5, sendDly = 0.3) {
    const g = ac.createGain();
    let node = g;
    if (posInfo) {
      const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, posInfo.pan || 0));
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 16000 / (1 + (posInfo.dist || 0) / 25));
      g.gain.value = 1 / (1 + (posInfo.dist || 0) / 18);
      g.connect(lp).connect(p); node = p;
    }
    node.connect(master);
    if (sendRev) { const s = ac.createGain(); s.gain.value = sendRev; node.connect(s).connect(conv); }
    if (sendDly) { const s = ac.createGain(); s.gain.value = sendDly; node.connect(s).connect(dly); }
    return g;
  }
  function noise(dst, t0, dur, { type = 'bandpass', f = 2000, q = 0.8, gain = 1, f1 = null, attack = 0.001, curve = 'exp' } = {}) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q;
    if (f1) flt.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); else g.gain.linearRampToValueAtTime(0, t0 + dur);
    src.connect(flt).connect(g).connect(dst); src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
  }
  function tone(dst, t0, dur, { type = 'sine', f = 440, f1 = null, gain = 0.5, attack = 0.002 } = {}) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dst); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const now = () => ac.currentTime + 0.005;
  // knife foley: one fixed chain (mostly dry, a little room), sounds scheduled at exact times by knife-vm
  const kdry = ac.createGain(); kdry.gain.value = 0.9; kdry.connect(master);
  { const s = ac.createGain(); s.gain.value = 0.1; kdry.connect(s).connect(conv); }
  const knife = makeKnifeFoley(ac, kdry, noiseBuf);
  function boltAt(t, k = 1) {
    const d = out(null, 0.12, 0);
    // cla-: handle lifts + bolt pulls back
    noise(d, t + 0.05 * k, 0.035, { f: 3200, q: 4, gain: 0.7 }); tone(d, t + 0.05 * k, 0.05, { type: 'square', f: 1900, f1: 1300, gain: 0.08 });
    noise(d, t + 0.16 * k, 0.09, { f: 1500, f1: 900, q: 2, gain: 0.45 });
    // -ack: forward + lock down
    noise(d, t + 0.46 * k, 0.05, { f: 2600, q: 3, gain: 0.8 }); tone(d, t + 0.46 * k, 0.06, { type: 'square', f: 1500, f1: 900, gain: 0.1 });
    noise(d, t + 0.58 * k, 0.04, { f: 3800, q: 5, gain: 0.7 }); tone(d, t + 0.58 * k, 0.04, { type: 'triangle', f: 2400, gain: 0.08 });
  }
  let shots = 0;
  const api = {
    ctx: ac,
    knife,
    resume() { if (ac.state === 'suspended') ac.resume().catch(() => {}); },
    get count() { return shots; },
    shot(posInfo = null) {
      shots++;
      const t = now(), d = out(posInfo, 0.55, 0.4);
      noise(d, t, 0.09, { type: 'highpass', f: 1800, q: 0.5, gain: 1.4 });                   // crack
      noise(d, t, 0.35, { type: 'lowpass', f: 2600, f1: 300, q: 0.7, gain: 1.1 });             // body
      tone(d, t, 0.55, { type: 'sine', f: 110, f1: 34, gain: 1.3, attack: 0.003 });           // boom
      tone(d, t, 0.25, { type: 'triangle', f: 70, f1: 40, gain: 0.7 });
      for (const [f, g, dur] of [[2380, 0.07, 0.6], [3170, 0.05, 0.5], [4410, 0.035, 0.42], [1720, 0.05, 0.7]]) {
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 18; bp.connect(d);
        tone(bp, t + 0.004, dur, { type: 'square', f: f * 1.002, gain: g * 6 });                // metallic ring
      }
    },
    bolt() { boltAt(now()); },
    reload(phase) {
      const t = now(), d = out(null, 0.1, 0);
      if (phase === 'out') { // latch click, the magazine sliding out
        noise(d, t, 0.03, { f: 2800, q: 4, gain: 0.6 }); tone(d, t, 0.04, { type: 'square', f: 1250, f1: 800, gain: 0.06 });
        noise(d, t + 0.04, 0.14, { f: 1100, f1: 600, q: 1.2, gain: 0.22 });
      } else if (phase === 'in') { // pushed in, seated with a clack
        noise(d, t, 0.05, { f: 900, f1: 1500, q: 1.2, gain: 0.25 });
        noise(d, t + 0.05, 0.03, { f: 3400, q: 5, gain: 0.85 }); tone(d, t + 0.05, 0.05, { type: 'triangle', f: 1400, f1: 1100, gain: 0.12 });
      } else if (phase === 'bolt') boltAt(t, 0.74); // the reload track's quicker bolt cycle
    },
    hit(head = false) {
      const t = now(), d = out(null, 0.08, 0);
      tone(d, t, 0.07, { type: 'square', f: head ? 2600 : 2000, gain: 0.12 });
      tone(d, t, 0.09, { type: 'sine', f: head ? 3900 : 3000, gain: 0.25 });
      noise(d, t, 0.03, { type: 'highpass', f: 5000, gain: 0.4 });
      if (head) tone(d, t + 0.05, 0.12, { type: 'sine', f: 5200, gain: 0.18 });
    },
    kill() {
      const t = now(), d = out(null, 0.25, 0.1);
      tone(d, t, 0.18, { type: 'triangle', f: 880, gain: 0.35 }); tone(d, t + 0.09, 0.35, { type: 'triangle', f: 1318.5, gain: 0.35 });
      tone(d, t, 0.25, { type: 'sine', f: 90, f1: 45, gain: 0.7 });
      noise(d, t, 0.05, { type: 'highpass', f: 4000, gain: 0.35 });
    },
    swish(heavy = false) { const t = now(), d = out(null, 0.1, 0); noise(d, t, heavy ? 0.32 : 0.2, { f: heavy ? 900 : 1400, f1: heavy ? 3200 : 4200, q: 1.5, gain: 0.5, attack: 0.06, curve: 'lin' }); },
    stab() { const t = now(), d = out(null, 0.12, 0); noise(d, t, 0.08, { type: 'lowpass', f: 900, gain: 0.9 }); tone(d, t, 0.12, { type: 'sine', f: 160, f1: 70, gain: 0.6 }); },
    draw() { const t = now(), d = out(null, 0.05, 0); noise(d, t, 0.18, { f: 5000, f1: 8000, q: 6, gain: 0.25, attack: 0.04 }); tone(d, t + 0.12, 0.1, { type: 'sine', f: 6200, gain: 0.05 }); },
    flick() { const t = now(), d = out(null, 0.05, 0); noise(d, t, 0.04, { f: 4200, q: 5, gain: 0.45 }); tone(d, t, 0.04, { type: 'square', f: 3100, gain: 0.05 }); },
    step(posInfo = null, soft = false) { const t = now(), d = out(posInfo, 0, 0); noise(d, t, 0.06, { type: 'lowpass', f: soft ? 500 : 900, gain: soft ? 0.12 : 0.22 }); },
    land() { const t = now(), d = out(null, 0, 0); noise(d, t, 0.09, { type: 'lowpass', f: 600, gain: 0.4 }); tone(d, t, 0.1, { type: 'sine', f: 110, f1: 60, gain: 0.3 }); },
    hurt() { const t = now(), d = out(null, 0.1, 0); tone(d, t, 0.16, { type: 'sawtooth', f: 220, f1: 120, gain: 0.12 }); noise(d, t, 0.1, { type: 'lowpass', f: 700, gain: 0.5 }); },
    boop() { const t = now(), d = out(null, 0, 0); tone(d, t, 0.12, { type: 'sine', f: 660, gain: 0.2 }); },
    close() { try { ac.close(); } catch { /* already closed */ } },
  };
  return api;
}
function stub() {
  const f = () => {};
  return { ctx: null, knife: null, resume: f, count: 0, shot: f, bolt: f, reload: f, hit: f, kill: f, swish: f, stab: f, draw: f, flick: f, step: f, land: f, hurt: f, boop: f, close: f };
}
