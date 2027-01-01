// 狙击对局 Sniper Duel — 皮肤 Skins: C tier (经典 Classic), ten static finishes. Data only: layers + painters.
// A layer: { albedo: painter | '#hex', data: painter (R wear / spec mask), size (px, <= 512), scale (tiles per metre on
// a knife; the rifle uses x RIFLE_TEX), tint, rough [at mask 0, at mask 1], metal [..], edge ['#hex', rim strength] }.
// Roles: primary (blade / rifle stock, handguard, receiver, scope), secondary (handle / rifle barrel, rails), accent (guard /
// rifle rings, knob, magazine), trim (pommel, latch, finger ring / rifle chrome). See ../registry.js PART_ROLES.
import { fill, noise, pixels, speckle, blotch, pixelCamo, leaf, waves, bricks, grain, brushed, dot, ramp, rng, hex, mix, quantiles, smooth } from '../paint.js';

const flat = (c, rough, metal = 0, extra = {}) => ({ albedo: c, rough: [rough, rough], metal: [metal, metal], ...extra });
const grainy = (c, amt = 0.2, cells = 48) => (g, S, R) => { fill(g, S, c); grain(g, S, R, amt, cells); };

export default [
  {
    id: 'C01', tier: 'C', zh: '石墨哑光', en: 'Graphite Matte',
    desc: { zh: '哑光深石墨, 细腻颗粒, 缎面边缘高光', en: 'Matte dark graphite, fine grain, satin edge highlight' },
    swatch: '#34373d',
    layers: {
      primary: {
        albedo: (g, S, R) => { const n = noise(S, R, { cells: 32, oct: 3 }); pixels(g, S, (x, y, i) => { const v = 40 + (n[i] - 0.5) * 26; return [v, v + 2, v + 6]; }); brushed(g, S, R, 160, '#9aa2ad', 0.05); },
        data: (g, S, R) => { const n = noise(S, R, { cells: 6, oct: 3 }); pixels(g, S, (x, y, i) => [smooth(0.35, 0.75, n[i]) * 255, 0, 0]); },
        scale: 6, rough: [0.82, 0.58], metal: [0.25, 0.55], edge: ['#d5dbe4', 0.32],
      },
      secondary: { albedo: grainy('#1b1c1f', 0.22), size: 128, scale: 10, rough: [0.9, 0.9], metal: [0, 0] },
      accent: flat('#474b53', 0.42, 0.7, { edge: ['#e6ebf2', 0.25] }),
      trim: flat('#9aa0a8', 0.32, 0.9),
    },
  },
  {
    id: 'C02', tier: 'C', zh: '红砖', en: 'Campus Brick',
    desc: { zh: '红砖顺砌, 灰缝线条, 水转印质感, 深色握把', en: 'Brick red running bond, mortar lines, hydro-dip look, dark grip' },
    swatch: '#9c4532',
    layers: {
      primary: {
        albedo: (g, S, R) => {
          const reds = ['#8e3b2a', '#a1452f', '#b0513a', '#7d3324', '#9a4a36', '#b85c40'].map(hex);
          bricks(g, S, R, 8, 4, Math.max(2, S / 64), '#cdbb9f', () => { const c = reds[Math.floor(R() * reds.length)]; const k = 0.88 + R() * 0.2; return [c[0] * k, c[1] * k, c[2] * k]; });
          grain(g, S, R, 0.2, 64); grain(g, S, R, 0.1, 8);
        },
        data: (g, S, R) => bricks(g, S, R, 8, 4, Math.max(2, S / 64), '#ffffff', () => [60 + R() * 50, 0, 0]),
        scale: 6, rough: [0.55, 0.92], metal: [0, 0],
      },
      secondary: { albedo: grainy('#2a201c', 0.25), size: 128, scale: 10, rough: [0.86, 0.86], metal: [0, 0] },
      accent: flat('#4a3a33', 0.6, 0.3),
      trim: flat('#d2c1a5', 0.7, 0),
    },
  },
  {
    id: 'C03', tier: 'C', zh: '花岗岩', en: 'Kerb Granite',
    desc: { zh: '灰粉色斑点花岗岩, 抛光', en: 'Speckled grey-pink granite, polished' },
    swatch: '#a39593',
    layers: {
      primary: {
        albedo: (g, S, R) => {
          const n = noise(S, R, { cells: 8, oct: 3 }); pixels(g, S, (x, y, i) => mix(hex('#93888a'), hex('#b3a3a0'), n[i]));
          const k = S / 256;
          speckle(g, S, R, 1100, 0.6 * k, 2.4 * k, ['#2b2727', '#3e3838', '#776f6e', '#5a5152']);
          speckle(g, S, R, 700, 0.6 * k, 2.0 * k, ['#e9e3de', '#d8cfc9', '#c99b95', '#d4aaa2'], 0.9);
          grain(g, S, R, 0.08, 96);
        },
        scale: 7, rough: [0.18, 0.18], metal: [0.05, 0.05], edge: ['#ffffff', 0.3],
      },
      secondary: {
        albedo: (g, S, R) => { fill(g, S, '#413a3b'); const k = S / 256; speckle(g, S, R, 900, 0.5 * k, 2 * k, ['#1a1717', '#6a6162', '#9b8f8e', '#2a2526']); },
        size: 128, scale: 9, rough: [0.3, 0.3], metal: [0.05, 0.05],
      },
      accent: flat('#1e1b1b', 0.18, 0.1, { edge: ['#ffffff', 0.25] }),
      trim: flat('#c9c2bd', 0.3, 0.2),
    },
  },
  {
    id: 'C04', tier: 'C', zh: '查尔斯河', en: 'Charles River',
    desc: { zh: '阳极氧化蓝, 柔和水波纹, 银色边缘', en: 'Anodised blue, soft wave lines, silver edges' },
    swatch: '#2a6fc0',
    layers: {
      primary: {
        albedo: (g, S, R) => {
          const n = noise(S, R, { cells: 3, oct: 3 });
          pixels(g, S, (x, y, i) => mix(hex('#17478a'), hex('#2f79cc'), 0.5 + 0.5 * Math.sin((y / S) * Math.PI * 2 + n[i] * 3)));
          waves(g, S, R, 9, S * 0.03, '#a6d2ff', Math.max(1, S / 160), 0.35); waves(g, S, R, 7, S * 0.04, '#0d2d5e', Math.max(1, S / 110), 0.3);
          grain(g, S, R, 0.04, 96);
        },
        scale: 5, rough: [0.28, 0.28], metal: [0.8, 0.8], edge: ['#e3ecf7', 0.55],
      },
      secondary: flat('#142a4c', 0.35, 0.7, { edge: ['#c8d6ea', 0.35] }),
      accent: flat('#c6ced8', 0.22, 0.95),
      trim: flat('#d7dee6', 0.2, 0.95),
    },
  },
  {
    id: 'C05', tier: 'C', zh: '芬斯秋叶', en: 'Fens Foliage',
    desc: { zh: '深橄榄底上的秋叶水转印: 橙 / 红 / 金', en: 'Autumn-leaf hydro-dip, orange / red / gold on dark olive' },
    swatch: '#c4581c',
    layers: {
      primary: {
        albedo: (g, S, R) => {
          const n = noise(S, R, { cells: 5, oct: 3 }); pixels(g, S, (x, y, i) => mix(hex('#2f3420'), hex('#4a5030'), n[i]));
          const cs = ['#d9731f', '#b8321e', '#e0a92a', '#8a4f1c', '#c4581c', '#e58a2c'];
          for (let i = 0; i < 85; i++) {
            const c = hex(cs[Math.floor(R() * cs.length)]);
            g.globalAlpha = 0.55 + R() * 0.45;
            leaf(g, S, R() * S, R() * S, S * (0.07 + R() * 0.09), R() * Math.PI * 2, c, mix(c, [40, 20, 10], 0.45));
          }
          g.globalAlpha = 1; grain(g, S, R, 0.12, 64);
        },
        scale: 7, rough: [0.55, 0.55], metal: [0.05, 0.05],
      },
      secondary: { albedo: grainy('#2f3421', 0.2), size: 128, scale: 10, rough: [0.8, 0.8], metal: [0, 0] },
      accent: flat('#c98a2a', 0.45, 0.4),
      trim: flat('#5a3a1e', 0.55, 0.3),
    },
  },
  {
    id: 'C06', tier: 'C', zh: '雪泥迷彩', en: 'Slush Camo',
    desc: { zh: '冬季斑块迷彩: 白 / 灰 / 蓝灰', en: 'Winter blotch camo, white / ash grey / blue-grey' },
    swatch: '#a7adb3',
    layers: {
      primary: {
        albedo: (g, S, R) => { blotch(g, S, R, ['#3e4a57', '#6b7c8f', '#a7adb3', '#e9ecef'], { cells: 3, oct: 4, warp: 0.6, shares: [0.14, 0.22, 0.3, 0.34] }); grain(g, S, R, 0.06, 96); },
        scale: 4, rough: [0.72, 0.72], metal: [0, 0],
      },
      secondary: { albedo: grainy('#8d949b', 0.12), size: 128, scale: 10, rough: [0.75, 0.75], metal: [0, 0] },
      accent: flat('#3e4a57', 0.6, 0.2),
      trim: flat('#e9ecef', 0.6, 0),
    },
  },
  {
    id: 'C07', tier: 'C', zh: '绿线', en: 'Green Line',
    desc: { zh: '电车绿, 一道白色条纹, 铆钉点', en: 'Trolley green, one white stripe, rivet dots' },
    swatch: '#1f7a45',
    layers: {
      primary: {
        albedo: (g, S, R) => {
          const n = noise(S, R, { cells: 4, oct: 2 }); pixels(g, S, (x, y, i) => mix(hex('#1a6b3c'), hex('#238a4e'), n[i]));
          g.fillStyle = '#f1f4ef'; g.fillRect(0, S * 0.44, S, S * 0.12);
          g.fillStyle = '#0f3d22'; g.fillRect(0, S * 0.425, S, S * 0.012); g.fillRect(0, S * 0.563, S, S * 0.012);
          for (const y of [0.33, 0.67]) for (let x = 0; x < 8; x++) { dot(g, S, (x + 0.5) * S / 8 + S * 0.004, y * S + S * 0.005, S * 0.013, '#0c2c19'); dot(g, S, (x + 0.5) * S / 8, y * S, S * 0.012, '#cfd6d0'); }
          grain(g, S, R, 0.05, 96);
        },
        data: (g, S) => { fill(g, S, '#000'); for (const y of [0.33, 0.67]) for (let x = 0; x < 8; x++) dot(g, S, (x + 0.5) * S / 8, y * S, S * 0.012, '#ff0000'); }, // rivets: metal
        scale: 3.2, rough: [0.45, 0.28], metal: [0.15, 0.9],
      },
      secondary: flat('#15291d', 0.6, 0.2),
      accent: flat('#f1f4ef', 0.45, 0),
      trim: { albedo: (g, S, R) => { fill(g, S, '#aab3ad'); brushed(g, S, R, 90, '#ffffff', 0.12); }, size: 128, scale: 10, rough: [0.35, 0.35], metal: [0.85, 0.85] },
    },
  },
  {
    id: 'C08', tier: 'C', zh: '铜绿', en: 'Copper Patina',
    desc: { zh: '铜面覆铜绿, 磨损边缘露出亮铜', en: 'Verdigris over copper, brighter copper on worn edges' },
    swatch: '#4fa88f',
    layers: {
      primary: (() => {
        const field = (S) => { const n = noise(S, rng(808), { cells: 4, oct: 5, warp: 0.5 }); return [n, quantiles(n, [0.58, 0.42])[0]]; };
        const patina = ramp([[0, '#225e51'], [0.5, '#4fa88f'], [1, '#93d4bd']]), copper = ramp([[0, '#9a5430'], [1, '#d88a55']]);
        return {
          albedo: (g, S, R) => {
            const [n, th] = field(S), f = noise(S, R, { cells: 24, oct: 2 });
            pixels(g, S, (x, y, i) => { const v = n[i], k = smooth(th - 0.015, th + 0.015, v); return mix(patina(Math.min(1, (th - v) * 6 + f[i] * 0.4)), copper(f[i]), k); });
          },
          data: (g, S) => { const [n, th] = field(S); pixels(g, S, (x, y, i) => [smooth(th - 0.015, th + 0.015, n[i]) * 255, 0, 0]); },
          scale: 6, rough: [0.85, 0.3], metal: [0.05, 0.95], edge: ['#ffb07a', 0.35],
        };
      })(),
      secondary: { albedo: grainy('#2e5d52', 0.2), size: 128, scale: 10, rough: [0.8, 0.8], metal: [0.1, 0.1] },
      accent: flat('#d7824f', 0.3, 0.95),
      trim: flat('#b8693c', 0.35, 0.9),
    },
  },
  {
    id: 'C09', tier: 'C', zh: '回火蓝', en: 'Temper Blue',
    desc: { zh: '回火色: 稻草黄 → 青铜 → 紫 → 蓝', en: 'Heat tint: straw, bronze, purple, blue' },
    swatch: '#5b5fb8',
    layers: {
      primary: {
        albedo: (g, S, R) => {
          const n = noise(S, R, { cells: 2, oct: 3 }), f = noise(S, R, { cells: 16, oct: 2 });
          const heat = ramp([[0, '#d9c47c'], [0.18, '#b07a35'], [0.36, '#7a3f7e'], [0.55, '#2d4fae'], [0.78, '#5d92d6'], [1, '#d9c47c']]);
          pixels(g, S, (x, y, i) => heat(((x / S + n[i] * 0.55 + f[i] * 0.05) % 1 + 1) % 1));
          brushed(g, S, R, 120, '#ffffff', 0.05);
        },
        scale: 3.5, rough: [0.2, 0.2], metal: [0.92, 0.92], edge: ['#ffffff', 0.25],
      },
      secondary: flat('#1f2f5a', 0.3, 0.85),
      accent: flat('#c9ad62', 0.25, 0.9),
      trim: flat('#6a3d8f', 0.25, 0.9),
    },
  },
  {
    id: 'C10', tier: 'C', zh: '赤黑数码', en: 'Red-Black Digital',
    desc: { zh: '红 / 黑 / 炭灰像素迷彩', en: 'Pixel camo, red / black / charcoal' },
    swatch: '#b3201f',
    layers: {
      primary: { albedo: (g, S, R) => { pixelCamo(g, S, R, ['#121212', '#3a3a3c', '#6e1414', '#b3201f'], 24, [0.3, 0.24, 0.2, 0.26]); grain(g, S, R, 0.05, 128); }, scale: 5, rough: [0.6, 0.6], metal: [0.1, 0.1] },
      secondary: flat('#151515', 0.75, 0.1),
      accent: flat('#c22a22', 0.5, 0.2),
      trim: flat('#3a3a3c', 0.5, 0.5),
    },
  },
];
