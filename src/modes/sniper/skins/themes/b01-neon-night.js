// 狙击对局 Sniper Duel — 皮肤 Skins: B01 霓虹夜 Neon Night (B tier reference implementation).
// Black body; pink and cyan neon edge lines pulse slowly (glow masks G / B of the data texture) and run along the
// weapon on inspect (tier default: run bands). B tier extras from the registry defaults: draw glow sweep + sparks,
// coloured swing trail / tracer / muzzle flash, soft equip shimmer. This theme adds its own equip buzz layer.
import { fill, noise, pixels, glowLine, grain, hex, mix } from '../paint.js';

const PINK = '#ff3fa4', CYAN = '#38e8ff';

/** circuit-like neon runs: straight segments with 45 degree bends, drawn wrapped (tileable) */
function runs(g, S, R, n, c, w) {
  for (let i = 0; i < n; i++) {
    let x = R() * S, y = R() * S; const pts = [[x, y]];
    let dir = Math.floor(R() * 4) * 2; // 8 directions, start axis-aligned
    for (let k = 0; k < 4 + Math.floor(R() * 4); k++) {
      const len = S * (0.08 + R() * 0.2), a = (dir * Math.PI) / 4;
      x += Math.cos(a) * len; y += Math.sin(a) * len; pts.push([x, y]);
      dir = (dir + (R() < 0.5 ? 1 : -1) + 8) % 8;
    }
    glowLine(g, S, pts, c, w, 2.6);
  }
}

export default {
  id: 'B01', tier: 'B', zh: '霓虹夜', en: 'Neon Night',
  desc: { zh: '黑色机身, 粉 / 青霓虹边线缓慢脉动, 检视时沿边流动', en: 'Black body, pink / cyan neon edge lines pulse slowly and run along the edges on inspect' },
  swatch: '#ff3fa4',
  layers: {
    primary: {
      albedo: (g, S, R) => {
        const n = noise(S, R, { cells: 8, oct: 3 }); pixels(g, S, (x, y, i) => mix(hex('#07070b'), hex('#15141c'), n[i]));
        g.strokeStyle = '#1d1c27'; g.lineWidth = Math.max(1, S / 256);
        for (let k = 0; k <= 8; k++) { const p = (k * S) / 8; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); }
        runs(g, S, R, 7, '#3a1030', Math.max(1, S / 128)); // dark tubes under the light: readable when the glow is low
        grain(g, S, R, 0.06, 96);
      },
      data: (g, S, R) => { fill(g, S, '#000'); g.globalCompositeOperation = 'lighter'; runs(g, S, R, 7, '#00ff00', Math.max(1.2, S / 150)); runs(g, S, R, 6, '#0000ff', Math.max(1.2, S / 170)); g.globalCompositeOperation = 'source-over'; },
      scale: 5, rough: [0.38, 0.38], metal: [0.55, 0.55], edge: ['#ff7ad1', 0.22],
      glow: { a: PINK, b: CYAN, ka: 2.6, kb: 2.4, pulse: [1.15, 2.2, 0.85, -2.2], k: [0.25, 1.0, 0.25, 1.0] },
    },
    secondary: {
      albedo: '#0b0b10',
      data: (g, S, R) => { fill(g, S, '#000'); runs(g, S, R, 4, '#0000ff', Math.max(1, S / 120)); },
      size: 128, scale: 9, rough: [0.7, 0.7], metal: [0.1, 0.1], edge: ['#38e8ff', 0.15],
      glow: { a: PINK, b: CYAN, ka: 2.4, kb: 2.2, pulse: [1.15, 2.2, 0.85, -2.2], k: [0.25, 1.0, 0.25, 1.0] },
    },
    accent: {
      albedo: '#2a0b1d', data: (g, S) => fill(g, S, '#007000'), size: 16, rough: [0.4, 0.4], metal: [0.3, 0.3],
      glow: { a: PINK, b: CYAN, ka: 1.6, kb: 1.6, pulse: [1.15, 2.2, 0.85, -2.2], k: [0.35, 1.0, 0.3, 1.0] },
    },
    trim: {
      albedo: '#08222a', data: (g, S) => fill(g, S, '#000068'), size: 16, rough: [0.4, 0.4], metal: [0.3, 0.3],
      glow: { a: PINK, b: CYAN, ka: 1.6, kb: 1.6, pulse: [1.15, 2.2, 0.85, -2.2], k: [0.3, 1.0, 0.35, 1.0] },
    },
  },
  // weapon-wide effects (B tier: trail, tracer, muzzle tint, draw sweep + sparks, equip shimmer)
  fx: { color: PINK, color2: CYAN, trail: [PINK, CYAN], tracer: '#ff5cc0', flash: '#ff8ad8', drawSound: 'B01:buzz' },
  registerAudio(engine, key) {
    // neon tube strike: a short mains-hum buzz that flickers on, a bright tick, then a soft high shimmer
    engine.register(key, 'B01:buzz', (v) => {
      const b = v.tone(0, 0.32, { type: 'sawtooth', f: 118, gain: 0.05, attack: 0.02 });
      const lp = v.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
      b.osc.disconnect(); b.osc.connect(lp).connect(b.g);
      for (const at of [0, 0.045, 0.07, 0.11]) v.click(at, { f: 5200, q: 3, gain: 0.12 });
      v.tone(0.1, 0.5, { f: 1760, gain: 0.025, attack: 0.05 }); v.tone(0.12, 0.45, { f: 2637, gain: 0.018, attack: 0.06 });
    }, { gain: 0.8 });
  },
};
