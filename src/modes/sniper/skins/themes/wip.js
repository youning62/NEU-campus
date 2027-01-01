// 狙击对局 Sniper Duel — 皮肤 Skins: B02-B05 and A02-A05, PLACEHOLDERS (wip: true) until their theme files land.
// Each has its DESIGN.md name, colours and a first-pass finish with glow, so the picker, contact sheets and the network
// code see all 21 looks; the tier defaults (../registry.js TIER_FX) give them trails / tracers / draw sweep / equip
// shimmer (B) plus a generic draw burst, special inspect, attack layer and kill effect (A). Each entry is re-exported
// by its own theme file (b02-glacier.js ... a05-hologram.js, imported by ../registry.js): write the full theme in that
// file (like b01-neon-night.js / a01-husky-spirit.js) and stop importing this one there.
import { fill, noise, pixels, speckle, glowLine, veins, grain, ramp, smooth } from '../paint.js';

const glowVeins = (n, ch, w = 170) => (g, S, R) => { fill(g, S, '#000'); for (let i = 0; i < n; i++) for (const p of veins(R, S, R() * S, R() * S, S * 0.05, 8, 0.3)) glowLine(g, S, p, ch, Math.max(1, S / w), 2); };
const field = (stops, cells = 3, warp = 0.6) => (g, S, R) => { const n = noise(S, R, { cells, oct: 4, warp }), f = ramp(stops); pixels(g, S, (x, y, i) => f(n[i])); grain(g, S, R, 0.06, 96); };
const P = (albedo, data, glow, o = {}) => ({ primary: { albedo, data, scale: 5, rough: [0.4, 0.3], metal: [0.4, 0.6], glow, ...o }, secondary: { albedo: '#15171c', rough: [0.7, 0.7], metal: [0.2, 0.2] }, accent: { albedo: glow.a, rough: [0.4, 0.4], metal: [0.6, 0.6] }, trim: { albedo: '#cfd6de', rough: [0.25, 0.25], metal: [0.9, 0.9] } });

export const B = [
  { id: 'B02', tier: 'B', zh: '冰川', en: 'Glacier', wip: true, swatch: '#9fd8f0', desc: { zh: '冰裂纹蓝白, 裂缝微光', en: 'Crackled ice blue-white, faint glowing cracks' },
    layers: P(field([[0, '#5e9fc4'], [0.5, '#bfe6f5'], [1, '#f4fbff']]), glowVeins(5, '#00ff00'), { a: '#7fe0ff', b: '#ffffff', ka: 1.8, kb: 1, pulse: [1, 3, 1, 0], k: [0.3, 1, 0, 0] }),
    fx: { color: '#7fe0ff', color2: '#ffffff' } },
  { id: 'B03', tier: 'B', zh: '熔岩', en: 'Magma', wip: true, swatch: '#ff5a1f', desc: { zh: '黑色岩面, 橙色熔岩裂缝', en: 'Black rock, orange magma cracks' },
    layers: P(field([[0, '#120c0a'], [0.6, '#2a1a14'], [1, '#4a2a1c']]), glowVeins(6, '#00ff00', 120), { a: '#ff5a1f', b: '#ffd23f', ka: 3, kb: 1.5, pulse: [1.3, 2, 2, 0], k: [0.4, 1, 0, 0] }, { rough: [0.8, 0.8], metal: [0, 0] }),
    fx: { color: '#ff5a1f', color2: '#ffd23f' } },
  { id: 'B04', tier: 'B', zh: '电路', en: 'Circuit', wip: true, swatch: '#18c27a', desc: { zh: '绿色电路板走线, 电流流动', en: 'Green circuit-board traces, flowing current' },
    layers: P((g, S, R) => { fill(g, S, '#0b3b25'); grain(g, S, R, 0.15, 64); }, glowVeins(7, '#00ff00', 200), { a: '#3dff9a', b: '#ffffff', ka: 2.2, kb: 1, pulse: [2, 6, 1, 0], k: [0.2, 1, 0, 0] }),
    fx: { color: '#3dff9a', color2: '#d6ffe9' } },
  { id: 'B05', tier: 'B', zh: '极光', en: 'Aurora', wip: true, swatch: '#5ef0c8', desc: { zh: '青绿到紫的极光渐变, 缓慢流动', en: 'Teal-to-violet aurora gradient, slow drift' },
    layers: P(field([[0, '#0b1a2e'], [0.45, '#1f8f8a'], [0.7, '#5ef0c8'], [1, '#8b5cf6']], 2, 1), (g, S, R) => { const n = noise(S, R, { cells: 2, oct: 3, warp: 1 }); pixels(g, S, (x, y, i) => [0, smooth(0.55, 0.8, n[i]) * 255, 0]); }, { a: '#5ef0c8', b: '#8b5cf6', ka: 1.6, kb: 1.2, pulse: [0.8, 2, 0.6, -2], k: [0.2, 1, 0.2, 1] }),
    fx: { color: '#5ef0c8', color2: '#8b5cf6' } },
];

export const A = [
  { id: 'A02', tier: 'A', zh: '东北风暴', en: "Nor'easter", wip: true, swatch: '#7d8ea3', desc: { zh: '风暴灰漩涡, 闪电纹', en: 'Storm-grey swirl, lightning veins' },
    layers: P(field([[0, '#2b3340'], [0.5, '#6b7a8c'], [1, '#c9d3de']], 3, 1.2), glowVeins(4, '#00ff00', 220), { a: '#9fd0ff', b: '#ffffff', ka: 3, kb: 1, pulse: [4, 0, 1, 0], k: [0, 1, 0, 0] }),
    fx: { color: '#9fd0ff', color2: '#ffffff' } },
  { id: 'A03', tier: 'A', zh: '星海', en: 'Stellar Tide', wip: true, swatch: '#3b3fb8', desc: { zh: '深蓝星海, 闪烁星点', en: 'Deep-navy star sea, twinkling stars' },
    layers: P(field([[0, '#070a1f'], [0.6, '#151a4a'], [1, '#3b3fb8']], 2, 0.8), (g, S, R) => { fill(g, S, '#000'); const k = S / 256; speckle(g, S, R, 180, 0.5 * k, 1.6 * k, ['#00ff00', '#0000ff', '#00ffff']); }, { a: '#ffffff', b: '#8fb8ff', ka: 2.5, kb: 2, pulse: [3, 9, 2, 7], k: [0.1, 1, 0.1, 1] }),
    fx: { color: '#8fb8ff', color2: '#ffffff' } },
  { id: 'A04', tier: 'A', zh: '熔炉', en: 'Foundry', wip: true, swatch: '#ff8a3d', desc: { zh: '炽热金属渐变, 锻造火花', en: 'Hot-metal gradient, forge sparks' },
    layers: P(field([[0, '#2a1d18'], [0.5, '#7a3a1c'], [0.8, '#d9731f'], [1, '#ffd58a']], 3, 0.5), (g, S, R) => { const n = noise(S, R, { cells: 3, oct: 3 }); pixels(g, S, (x, y, i) => [n[i] * 255, smooth(0.6, 0.85, n[i]) * 255, 0]); }, { a: '#ff8a3d', b: '#ffd58a', ka: 2.2, kb: 1, pulse: [1.2, 3, 1, 0], k: [0.3, 1, 0, 0] }),
    fx: { color: '#ff8a3d', color2: '#ffd58a' } },
  { id: 'A05', tier: 'A', zh: '全息', en: 'Hologram', wip: true, swatch: '#b8f3ff', desc: { zh: '全息玻璃, 彩虹扫描线', en: 'Holographic glass, rainbow scan lines' },
    layers: P((g, S, R) => { const f = ramp([[0, '#9ff3ff'], [0.33, '#d9b8ff'], [0.66, '#ffd1f0'], [1, '#9ff3ff']]); pixels(g, S, (x, y) => f((x + y) / (2 * S))); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < S; y += Math.max(2, S / 64)) g.fillRect(0, y, S, 1); }, (g, S) => { fill(g, S, '#000'); g.fillStyle = '#00ff00'; for (let y = 0; y < S; y += Math.max(4, S / 16)) g.fillRect(0, y, S, Math.max(1, S / 128)); }, { a: '#b8f3ff', b: '#ffd1f0', ka: 1.8, kb: 1, pulse: [2.5, 8, 1, 0], k: [0.2, 1, 0, 0] }, { rough: [0.1, 0.1], metal: [0.3, 0.3] }),
    fx: { color: '#b8f3ff', color2: '#ffd1f0' } },
];
