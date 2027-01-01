// 狙击对局 Sniper Duel — 皮肤 Skins: A01 哈士奇之魂 Husky Spirit (A tier reference implementation).
// Finish: silver-white frosted metal with faint etched husky marks and ice-blue energy veins pulsing from the grip to
// the tip. Draw: frost wisps curl up the weapon (+ glow sweep, frost crackle). Special inspect (every weapon): frost
// crackle, a spectral husky head forms out of frost particles, howls (synthesised howl), bursts into ice shards; one
// flourish move per weapon (see ../inspect.js). Attack / shot: an icy layer on the chosen sound style. Kill: frost
// burst, ice shards and the husky spirit rising from the body (everyone sees it); banner, edge tint and a howl-chime
// that climbs with the kill streak for the killer.
import { fill, noise, pixels, speckle, glowLine, veins, grain, brushed, hex, mix, smooth } from '../paint.js';
import { drawHusky } from '../effects.js';

const ICE = '#5fd0ff', FROST = '#e6fbff', DEEP = '#2b7fd6';

function etched(g, S, R, n, c) { // faint husky heads etched into the metal (tileable: wrapped copies)
  const k = S / 100;
  for (let i = 0; i < n; i++) {
    const x = R() * S, y = R() * S, sc = 0.18 + R() * 0.08, rot = (R() - 0.5) * 0.8;
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (Math.abs(x + ox - S / 2) > S * 0.75 || Math.abs(y + oy - S / 2) > S * 0.75) continue;
      g.save(); g.translate(x + ox, y + oy); g.rotate(rot); g.scale(sc, sc); g.translate(-50 * k, -50 * k);
      drawHusky(g, S, { coat: c, mask: 'rgba(0,0,0,0)', eye: c }); g.restore();
    }
  }
}
function veinMask(g, S, R, n, c, w) { for (let i = 0; i < n; i++) for (const p of veins(R, S, R() * S, R() * S, S * 0.045, 9, 0.35)) glowLine(g, S, p, c, w, 2.2); }

// per weapon: special inspect moments in clip seconds (rifle: SNIPER.inspectDur 2.6 s; knives: their inspect clip)
// and the flourish window (see ../inspect.js: rifle tilt-roll, M9 roll round the grip, karambit spin round the ring,
// butterfly blade-axis roll while open).
const T = {
  rifle: { frost: 0.05, form: 0.55, howl: 1.35, burst: 2.0, flourish: { t0: 0.5, t1: 1.55, angle: 0.75 } },
  M9: { frost: 0.1, form: 0.7, howl: 1.55, burst: 2.5, flourish: { t0: 1.75, t1: 2.45, angle: Math.PI * 2 } },
  BF: { frost: 0.05, form: 0.45, howl: 1.25, burst: 1.9, flourish: { t0: 1.95, t1: 2.45, angle: 0.8 } },
  KB: { frost: 0.1, form: 0.7, howl: 1.55, burst: 2.25, flourish: { t0: 0.8, t1: 1.6, angle: Math.PI * 2 } },
};
const frostBurst = (ctx, n = 22) => {
  ctx.vm.along(n, { vel: { x: 0, y: 0.12, z: 0 }, spread: 0.18, life: 0.7, size: 0.012, size1: 0.003, color: FROST, color2: ICE, kind: 2, drag: 3 });
  ctx.sound('A01:frost');
};
const inspectEvents = (w) => [
  [T[w].frost, (ctx) => { frostBurst(ctx); ctx.flash(0.6, 0.35); }],
  [T[w].form, (ctx) => { ctx.vm.spirit({ size: w === 'rifle' ? 0.27 : 0.24, form: 0.7, color: FROST, coat: ICE, eye: '#ffffff' }); ctx.sound('A01:whisper'); }],
  [T[w].howl, (ctx) => { ctx.vm.current?.howl(); ctx.sound('A01:howl'); ctx.flash(0.9, 0.9); }],
  [T[w].burst, (ctx) => { ctx.vm.current?.burst(); ctx.sound('A01:shatter'); }],
];

export default {
  id: 'A01', tier: 'A', zh: '哈士奇之魂', en: 'Husky Spirit',
  desc: { zh: '银白金属上流动冰蓝能量纹; 拔出时霜雾缠绕; 特殊检视: 霜雾凝成哈士奇之魂, 长嚎后碎成冰晶', en: 'Silver-white with ice-blue energy veins; frost wisps curl up on draw; special inspect: a spectral husky forms from frost, howls and bursts into ice shards' },
  swatch: '#cfe9f7',
  layers: {
    primary: {
      albedo: (g, S, R) => {
        const n = noise(S, R, { cells: 6, oct: 4 }), f = noise(S, R, { cells: 48, oct: 2 });
        pixels(g, S, (x, y, i) => mix(hex('#b8c7d4'), hex('#eef4f9'), smooth(0.25, 0.8, n[i]) * 0.8 + f[i] * 0.2));
        etched(g, S, R, 3, 'rgba(120,150,175,0.35)');
        const k = S / 256; speckle(g, S, R, 260, 0.4 * k, 1.3 * k, ['#ffffff', '#dff4ff'], 0.8);
        veinMask(g, S, R, 4, '#7fc9ee', Math.max(1, S / 200));
        brushed(g, S, R, 80, '#ffffff', 0.06);
      },
      data: (g, S, R) => {
        const n = noise(S, R, { cells: 6, oct: 3 }); pixels(g, S, (x, y, i) => [120 + n[i] * 135, 0, 0]);
        g.globalCompositeOperation = 'lighter';
        veinMask(g, S, R, 4, '#00ff00', Math.max(1.2, S / 170));
        const k = S / 256; speckle(g, S, R, 160, 0.4 * k, 1.2 * k, ['#0000ff', '#000080']);
        g.globalCompositeOperation = 'source-over';
      },
      scale: 5, rough: [0.5, 0.22], metal: [0.25, 0.7], edge: ['#bfefff', 0.45],
      glow: { a: ICE, b: FROST, ka: 3.0, kb: 1.5, pulse: [1.5, 5.5, 2.7, 0], k: [0.18, 1.0, 0.05, 0.55] },
    },
    secondary: {
      albedo: (g, S, R) => { fill(g, S, '#3a5369'); grain(g, S, R, 0.18, 48); veinMask(g, S, R, 2, '#4f93bd', Math.max(1, S / 120)); },
      data: (g, S, R) => { fill(g, S, '#000'); veinMask(g, S, R, 2, '#00b000', Math.max(1, S / 110)); },
      size: 128, scale: 9, rough: [0.7, 0.7], metal: [0.2, 0.2],
      glow: { a: ICE, b: FROST, ka: 2.2, kb: 1, pulse: [1.5, 5.5, 2.7, 0], k: [0.15, 0.9, 0.05, 0.4] },
    },
    accent: { albedo: (g, S, R) => { fill(g, S, '#30353d'); grain(g, S, R, 0.15, 32); }, size: 64, scale: 10, rough: [0.5, 0.5], metal: [0.6, 0.6], edge: ['#9fe6ff', 0.3] },
    trim: { albedo: '#e8eef4', rough: [0.2, 0.2], metal: [0.95, 0.95], edge: ['#ffffff', 0.3] },
  },
  fx: {
    color: ICE, color2: FROST, trail: ['#9fe6ff', '#ffffff'], tracer: '#8fe3ff', flash: '#bff0ff',
    // draw: frost wisps curl up the weapon
    draw(ctx) {
      ctx.vm.stream(0.55, 70, { vel: { x: 0, y: 0.22, z: 0 }, spread: 0.035, swirl: 5, life: 0.85, size: 0.014, size1: 0.004, color: FROST, color2: ICE, alpha: 0.85, drag: 1.2 });
      ctx.vm.along(10, { vel: { x: 0, y: 0.05, z: 0 }, spread: 0.06, life: 0.5, size: 0.01, color: '#ffffff', color2: ICE, kind: 2, drag: 2 });
      ctx.sweep(0.6, 1.4); ctx.sound('A01:draw');
    },
    attack: 'A01:swing', shot: 'A01:shot',
  },
  inspect: Object.fromEntries(Object.keys(T).map((w) => [w, { events: inspectEvents(w), flourish: T[w].flourish }])),
  kill: {
    banner: {
      zh: '哈士奇之魂', en: 'HUSKY SPIRIT', color: ICE,
      emblem: (g, S) => { // a hexagonal frost badge with the husky head
        g.save(); g.translate(S / 2, S / 2);
        g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(Math.cos(a) * S * 0.47, Math.sin(a) * S * 0.47); } g.closePath();
        const gr = g.createRadialGradient(0, 0, S * 0.05, 0, 0, S * 0.5); gr.addColorStop(0, '#1b4f7a'); gr.addColorStop(1, '#0b1c2e');
        g.fillStyle = gr; g.fill(); g.lineWidth = S * 0.05; g.strokeStyle = ICE; g.stroke();
        g.strokeStyle = 'rgba(230,251,255,0.55)'; g.lineWidth = S * 0.02;
        for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(Math.cos(a) * S * 0.3, Math.sin(a) * S * 0.3); g.lineTo(Math.cos(a) * S * 0.44, Math.sin(a) * S * 0.44); g.stroke(); }
        g.translate(-S * 0.36, -S * 0.34); g.scale(0.72, 0.72);
        drawHusky(g, S, { coat: ICE, mask: FROST, eye: '#0b1c2e' });
        g.restore();
      },
    },
    /** world effect at the victim, seen by everyone: frost burst, ice shards, the spirit rising from the body */
    world(ctx, pos, dir) {
      const c = ctx.world;
      c.emit({ pos, vel: { x: dir.x * 1.5, y: 1.2, z: dir.z * 1.5 }, spread: 2.6, life: 0.8, size: 0.22, size1: 0.05, color: FROST, color2: ICE, alpha: 0.8, drag: 3, jitter: 0.25 }, 46);
      c.emit({ pos, vel: { x: dir.x * 2.5, y: 3.2, z: dir.z * 2.5 }, spread: 4.2, life: 1.15, size: 0.16, size1: 0.1, color: '#ffffff', color2: DEEP, kind: 1, grav: 9, drag: 0.6, jitter: 0.2 }, 30);
      c.emit({ pos, spread: 0.9, life: 0.6, size: 0.09, color: '#ffffff', color2: ICE, kind: 2, drag: 2, jitter: 0.4 }, 14);
      c.spirit({ pos, size: 1.15, rise: 0.75, form: 0.35, howlAt: 0.4, burstAt: 1.05, color: FROST, coat: ICE, eye: '#ffffff' });
    },
    sound: 'A01:kill', // killer only; p.streak = 1 .. 5+
  },
  registerAudio(engine, key) {
    const crackle = (v, n, t0, span, g) => { for (let i = 0; i < n; i++) v.click(t0 + v.rand() * span, { f: 5500 + v.rand() * 5000, q: 4, gain: g * (0.4 + v.rand() * 0.6) }); };
    engine.register(key, 'A01:frost', (v) => {
      crackle(v, 16, 0, 0.36, 0.22);
      v.noise(0, 0.45, { type: 'highpass', f: 6500, q: 0.7, gain: 0.05, attack: 0.02 });
      v.bank(0.02, { fs: [3100, 4650, 6900], q: 30, gain: 0.05, decay: 0.5 });
    });
    engine.register(key, 'A01:draw', (v) => {
      crackle(v, 12, 0, 0.3, 0.18);
      v.tone(0.02, 0.55, { f: 1318.5, f1: 1975.5, gain: 0.03, attack: 0.08 });
      v.bank(0.18, { fs: [2637, 3951, 5274], q: 40, gain: 0.04, decay: 0.6 });
      v.noise(0, 0.5, { type: 'bandpass', f: 1400, f1: 5200, q: 1.2, gain: 0.05, attack: 0.1 });
    });
    engine.register(key, 'A01:whisper', (v) => { v.noise(0, 0.9, { type: 'bandpass', f: 600, f1: 1900, q: 2, gain: 0.06, attack: 0.3, curve: 'lin', pink: true }); });
    // the howl: a saw + triangle pair through two vowel formants, pitch rising, singing with vibrato, then falling
    engine.register(key, 'A01:howl', (v, p) => {
      const ac = v.ac, t = v.t, L = p.short ? 0.55 : 1.35, P = (p.pitch ?? 1) * v.pitch;
      const mixG = ac.createGain(); mixG.gain.setValueAtTime(0.0001, t); mixG.gain.linearRampToValueAtTime(0.11, t + 0.16); mixG.gain.setValueAtTime(0.11, t + L * 0.7); mixG.gain.exponentialRampToValueAtTime(0.0001, t + L);
      const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 6; f1.frequency.setValueAtTime(650, t); f1.frequency.linearRampToValueAtTime(900, t + L * 0.4); f1.frequency.linearRampToValueAtTime(600, t + L);
      const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 8; f2.frequency.value = 1250;
      const lfo = ac.createOscillator(); lfo.frequency.value = 5.4; const lg = ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14 * P, t + L * 0.45); lfo.connect(lg);
      for (const [type, k, gain] of [['sawtooth', 1, 0.5], ['triangle', 2.005, 0.35]]) {
        const o = ac.createOscillator(); o.type = type;
        o.frequency.setValueAtTime(360 * k * P, t); o.frequency.exponentialRampToValueAtTime(610 * k * P, t + L * 0.3); o.frequency.setValueAtTime(610 * k * P, t + L * 0.62); o.frequency.exponentialRampToValueAtTime(410 * k * P, t + L);
        lg.connect(o.frequency);
        const og = ac.createGain(); og.gain.value = gain; o.connect(og); og.connect(f1); og.connect(f2);
        o.start(t); o.stop(t + L + 0.05); v.track(o, t + L + 0.05);
      }
      f1.connect(mixG); f2.connect(mixG); mixG.connect(v.out);
      lfo.start(t); lfo.stop(t + L + 0.05); v.track(lfo, t + L + 0.05);
      v.noise(0, L * 0.9, { type: 'bandpass', f: 1800, q: 1, gain: 0.025, attack: 0.15, curve: 'lin' }); // breath
    }, { gain: 0.9 });
    engine.register(key, 'A01:shatter', (v) => {
      v.noise(0, 0.12, { type: 'highpass', f: 3000, q: 0.7, gain: 0.16 });
      v.bank(0, { fs: [2900, 4400, 6100, 8300], q: 25, gain: 0.07, decay: 0.55 });
      crackle(v, 18, 0.03, 0.6, 0.2);
    });
    engine.register(key, 'A01:shot', (v) => {
      v.bank(0.01, { fs: [2500, 3700, 5300], q: 30, gain: 0.035, decay: 0.7 });
      v.tone(0.02, 0.6, { f: 2637, f1: 1760, gain: 0.018, attack: 0.01 });
      crackle(v, 7, 0.05, 0.35, 0.12);
    }, { gain: 0.8 });
    engine.register(key, 'A01:swing', (v) => {
      v.noise(0, 0.2, { type: 'bandpass', f: 2600, f1: 6500, q: 1.4, gain: 0.05, attack: 0.03 });
      crackle(v, 4, 0.05, 0.15, 0.12);
    }, { gain: 0.8 });
    // kill: an ice-bell chord that climbs two semitones per streak step; 2+: octave bell, 3+: a short howl, 5+: a
    // shimmer chorus and a low thump. Peak level stays well under the shot.
    engine.register(key, 'A01:kill', (v, p) => {
      const n = Math.max(1, Math.min(5, p.streak | 0)), up = 2 ** ((2 * (n - 1)) / 12);
      for (const [f, g] of [[1318.5, 0.05], [1975.5, 0.035], [2637, 0.02]]) v.tone(0, 0.9, { f: f * up, gain: g, attack: 0.004 });
      v.bank(0, { fs: [3520 * up, 5274 * up], q: 35, gain: 0.03, decay: 0.7 });
      if (n >= 2) v.tone(0.09, 0.8, { f: 2637 * up, gain: 0.03, attack: 0.004 });
      if (n >= 3) engine.play('A01:howl', v.t + 0.12, { knife: key, short: true, pitch: up, gain: 0.7, noDetune: true });
      if (n >= 5) { v.noise(0.1, 1.0, { type: 'bandpass', f: 3000, f1: 7000, q: 2, gain: 0.05, attack: 0.2 }); v.tone(0, 0.35, { f: 90, f1: 45, gain: 0.12 }); }
    }, { gain: 0.9 });
  },
};
