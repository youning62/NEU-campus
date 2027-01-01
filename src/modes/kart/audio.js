// Campus Kart: all sounds synthesised with WebAudio (no audio files): engine (two detuned oscillators through a
// low-pass, pitch follows speed), drift hiss (filtered noise, brighter per spark tier), three distinct spark-tier
// chimes, boost whoosh, item pickup / roulette ticks, hits, bumps, countdown beeps, lap and finish jingles, the
// v2 item sounds: thunder, halo (star) loop, rocket whoosh loop, drone beeps + blast, ink splat, and the coin chirps
// (pickup; a card's rising sparkle; coins lost).
// One AudioContext per race session, closed by exit().
export function createKartAudio({ mute = false } = {}) {
  if (mute) return nullAudio();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return nullAudio();
  let ac;
  try { ac = new AC(); } catch { return nullAudio(); }
  const master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
  // noise buffer (shared)
  const nb = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
  { const d = nb.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = (s / 0x7fffffff) * 2 - 1; } }
  const noise = () => { const n = ac.createBufferSource(); n.buffer = nb; n.loop = true; return n; };

  // ---- engine
  const eng = { o1: ac.createOscillator(), o2: ac.createOscillator(), lp: ac.createBiquadFilter(), g: ac.createGain() };
  eng.o1.type = 'sawtooth'; eng.o2.type = 'square'; eng.o2.detune.value = -1200 + 7;
  eng.lp.type = 'lowpass'; eng.lp.frequency.value = 600; eng.lp.Q.value = 2;
  const o2g = ac.createGain(); o2g.gain.value = 0.5;
  eng.o1.connect(eng.lp); eng.o2.connect(o2g); o2g.connect(eng.lp); eng.lp.connect(eng.g); eng.g.connect(master);
  eng.g.gain.value = 0;
  eng.o1.start(); eng.o2.start();
  // ---- drift hiss
  const hiss = { n: noise(), bp: ac.createBiquadFilter(), g: ac.createGain() };
  hiss.bp.type = 'bandpass'; hiss.bp.frequency.value = 2600; hiss.bp.Q.value = 1.4;
  hiss.n.connect(hiss.bp); hiss.bp.connect(hiss.g); hiss.g.connect(master); hiss.g.gain.value = 0; hiss.n.start();

  const env = (g, t0, a, peak, d) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); };
  function tone(freq, dur, { type = 'square', vol = 0.18, at = 0, slide = 0 } = {}) {
    const t0 = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
    o.connect(g); g.connect(master); env(g, t0, 0.01, vol, dur); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function whoosh(dur = 0.6, vol = 0.35, f0 = 400, f1 = 3200) {
    const t0 = ac.currentTime, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.6);
    n.connect(f); f.connect(g); g.connect(master); env(g, t0, 0.05, vol, dur); n.start(t0); n.stop(t0 + dur + 0.1);
  }
  function thump(vol = 0.5) {
    tone(110, 0.25, { type: 'sine', vol, slide: 0.4 });
    const t0 = ac.currentTime, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 900; n.connect(f); f.connect(g); g.connect(master); env(g, t0, 0.005, vol * 0.6, 0.18); n.start(t0); n.stop(t0 + 0.3);
  }
  // ---- loops: halo arpeggio (square, fast), rocket roar (noise through a swept band-pass)
  const star = { o: ac.createOscillator(), g: ac.createGain(), lfo: ac.createOscillator(), lg: ac.createGain() };
  star.o.type = 'square'; star.o.frequency.value = 660; star.g.gain.value = 0;
  star.lfo.type = 'square'; star.lfo.frequency.value = 9; star.lg.gain.value = 220; star.lfo.connect(star.lg); star.lg.connect(star.o.frequency);
  star.o.connect(star.g); star.g.connect(master); star.o.start(); star.lfo.start();
  const rocket = { n: noise(), bp: ac.createBiquadFilter(), g: ac.createGain() };
  rocket.bp.type = 'bandpass'; rocket.bp.frequency.value = 500; rocket.bp.Q.value = 0.7; rocket.g.gain.value = 0;
  rocket.n.connect(rocket.bp); rocket.bp.connect(rocket.g); rocket.g.connect(master); rocket.n.start();
  function noiseHit(dur, vol, type, f0, f1, q = 0.8) {
    const t0 = ac.currentTime, n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    n.connect(f); f.connect(g); g.connect(master); env(g, t0, 0.008, vol, dur); n.start(t0); n.stop(t0 + dur + 0.1);
  }
  let muted = false;
  return {
    ctx: ac,
    resume() { if (ac.state === 'suspended') ac.resume().catch(() => {}); },
    setMuted(m) { muted = m; master.gain.value = m ? 0 : 0.55; },
    /** per frame: speed (m/s), throttle 0..1, boosting, drifting + tier */
    update(speed, throttle, boosting, drifting, tier, fxs = {}) {
      const t = ac.currentTime, v = Math.abs(speed);
      const f = 48 + v * 5.2 + (boosting ? 40 : 0);
      eng.o1.frequency.setTargetAtTime(f, t, 0.05); eng.o2.frequency.setTargetAtTime(f, t, 0.05);
      eng.lp.frequency.setTargetAtTime(380 + v * 60 + throttle * 500, t, 0.08);
      eng.g.gain.setTargetAtTime(0.08 + throttle * 0.07 + Math.min(1, v / 25) * 0.05, t, 0.1);
      hiss.g.gain.setTargetAtTime(drifting ? 0.07 + tier * 0.03 : 0, t, 0.05);
      hiss.bp.frequency.setTargetAtTime(2200 + tier * 900, t, 0.1);
      star.g.gain.setTargetAtTime(fxs.star ? 0.045 : 0, t, 0.05); star.lfo.frequency.setTargetAtTime(fxs.star ? 11 : 9, t, 0.2);
      rocket.g.gain.setTargetAtTime(fxs.missile ? 0.32 : 0, t, 0.08); rocket.bp.frequency.setTargetAtTime(fxs.missile ? 700 + v * 25 : 400, t, 0.1);
    },
    beep(high) { tone(high ? 880 : 440, high ? 0.5 : 0.22, { type: 'square', vol: 0.16 }); },
    boost() { whoosh(0.7, 0.32, 300, 3600); },
    pad() { whoosh(0.5, 0.25, 600, 4200); },
    hop() { tone(320, 0.08, { type: 'triangle', vol: 0.12, slide: 1.6 }); },
    // spark tiers: I a single blue ping, II a brighter rising pair, III a bright three-note sparkle
    tier(n) {
      if (n <= 1) tone(700, 0.09, { type: 'triangle', vol: 0.12 });
      else if (n === 2) { tone(980, 0.08, { type: 'triangle', vol: 0.13 }); tone(1310, 0.1, { type: 'triangle', vol: 0.12, at: 0.06 }); }
      else { [1400, 1760, 2350].forEach((f, i) => tone(f, 0.09, { type: 'square', vol: 0.08, at: i * 0.05 })); }
    },
    miniturbo(n) { whoosh(0.35 + n * 0.2, 0.26 + n * 0.04, 300 + n * 150, 3000 + n * 900); },
    thunder() { noiseHit(0.25, 0.7, 'highpass', 3000, 900); noiseHit(1.8, 0.6, 'lowpass', 900, 60, 0.5); tone(55, 1.2, { type: 'sine', vol: 0.4, slide: 0.6 }); },
    droneBeep(fast) { tone(fast ? 1500 : 1100, 0.06, { type: 'square', vol: 0.09 }); },
    blast() { thump(0.9); noiseHit(1.1, 0.7, 'lowpass', 2400, 80, 0.6); tone(70, 0.6, { type: 'sine', vol: 0.5, slide: 0.4 }); },
    ink() { noiseHit(0.22, 0.45, 'bandpass', 1600, 220, 2.5); tone(260, 0.2, { type: 'sine', vol: 0.18, slide: 0.35, at: 0.04 }); },
    halo() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.07, at: i * 0.05 })); },
    rocket() { whoosh(0.9, 0.4, 200, 2200); },
    shrink() { tone(900, 0.5, { type: 'triangle', vol: 0.12, slide: 0.3 }); },
    golden() { [880, 1320].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.12, at: i * 0.06 })); },
    pickup() { [660, 880, 1180].forEach((f, i) => tone(f, 0.07, { type: 'square', vol: 0.1, at: i * 0.05 })); },
    tick() { tone(1400, 0.025, { type: 'square', vol: 0.05 }); },
    got() { tone(990, 0.12, { type: 'triangle', vol: 0.14 }); tone(1320, 0.18, { type: 'triangle', vol: 0.12, at: 0.08 }); },
    // coins: a short bright chirp (triangle with an upward flick + a high sine partial); a card (3) a quick rising
    // three-note sparkle; coins lost: a short falling pair
    coin(n = 1) {
      if (n >= 3) { [1568, 2093, 2637].forEach((f, i) => { tone(f, 0.07, { type: 'triangle', vol: 0.1, at: i * 0.045 }); tone(f * 2, 0.05, { type: 'sine', vol: 0.035, at: i * 0.045 }); }); return; }
      tone(1760, 0.06, { type: 'triangle', vol: 0.11, slide: 1.12 }); tone(2637, 0.11, { type: 'sine', vol: 0.07, at: 0.045 });
    },
    coinLose() { tone(1320, 0.09, { type: 'triangle', vol: 0.1, slide: 0.7 }); tone(880, 0.14, { type: 'triangle', vol: 0.09, at: 0.08, slide: 0.6 }); },
    fire() { tone(700, 0.18, { type: 'sawtooth', vol: 0.1, slide: 0.3 }); },
    drop() { tone(180, 0.15, { type: 'sine', vol: 0.2, slide: 0.6 }); },
    shield() { tone(520, 0.3, { type: 'sine', vol: 0.16, slide: 1.8 }); },
    hit() { thump(0.6); tone(900, 0.4, { type: 'square', vol: 0.06, slide: 0.25 }); },
    bump(v) { thump(Math.min(0.5, 0.1 + v * 0.03)); },
    lap() { [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.14, at: i * 0.1 })); },
    finish() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.16, { type: 'triangle', vol: 0.16, at: i * 0.13 })); },
    close() { try { eng.o1.stop(); eng.o2.stop(); hiss.n.stop(); star.o.stop(); star.lfo.stop(); rocket.n.stop(); } catch { /* already stopped */ } return ac.close().catch(() => {}); },
  };
}

export function nullAudio() {
  const f = () => {};
  return { ctx: null, resume: f, setMuted: f, update: f, beep: f, boost: f, pad: f, hop: f, tier: f, miniturbo: f, thunder: f, droneBeep: f, blast: f, ink: f, halo: f, rocket: f, shrink: f, golden: f, pickup: f, tick: f, got: f, coin: f, coinLose: f, fire: f, drop: f, shield: f, hit: f, bump: f, lap: f, finish: f, close: () => Promise.resolve() };
}
