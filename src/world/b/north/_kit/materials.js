// north region kit — shared procedural textures & materials (ONE instance each for the whole region, so every
// building in region `north` shares them; colour variety comes from VERTEX COLOURS, not new materials).
//
//   import { M, PAL, glassCell } from './_kit/index.js';
//   M.brick   running-bond brick, neutral grey texture  x vertex colour (use PAL.brick*)   metric UVs (u along wall, v = y)
//   M.stone   ashlar limestone / brownstone / granite   x vertex colour (PAL.lime*, PAL.brown*, PAL.granite)
//   M.smooth  plain (cast stone, precast, stucco, painted wood/metal trim, concrete)  x vertex colour
//   M.metal   railings, fire escapes, lamp posts, copper/zinc, flashing  x vertex colour (metalness .55)
//   M.roof    flat roofs, membranes, tar, slate  x vertex colour
//   M.glass   window glass: 8x8 atlas (see glassCell); day reflections + night lit rooms (emissive x t.night)
//   M.dark    deep shadow / recess / interior black  x vertex colour (unlit-ish)
//   M.glow    lamp globes / lit signs / lit storefront interior: emissive vertex colour, rises at night
// Night hookup: call nightHook(ctx) once per building module (idempotent per ctx).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

// --------------------------------------------------------------------------------------------- palette
// Sampled from 2024–2026 Mapillary imagery of region north (overcast; lift ~10 % for sunny). Building agents
// should sample their OWN facade hexes from rectified references and may add entries here via the region lead.
export const PAL = {
  brickRed: '#8e4a3a',      // NEU 1960s common red (Speare/Stetson)
  brickDeepRed: '#7a3a2e',
  brickBrown: '#6e4a3a',    // Kerr / Melvin style brown-tan brick
  brickTan: '#a88a6a',      // tan/buff ("Kerr Hall" upper body is brown, neighbours buff)
  brickBuff: '#c9b28c',     // Fenway buff apartment brick (Cushing / Cahners neighbours)
  brickOrange: '#a65a3c',
  brickPurple: '#6a4038',   // Back Bay "Boston brick" (Huntington/St Stephen rowhouses)
  lime: '#d8d0bd',          // limestone / cast stone trim
  limeWarm: '#cdbf9f',
  brownstone: '#7d5a48',
  granite: '#9a948c',
  concrete: '#b7b2a8',
  precast: '#cfc8b8',
  white: '#eeeae0',         // painted trim, cornices
  cream: '#e3d8bd',
  black: '#24221f',         // iron
  green: '#2f4a3a',         // painted iron / doors
  copper: '#5f8a76',        // weathered copper
  zinc: '#7d838a',
  roofTar: '#3d3b38',
  roofMembrane: '#a7a59f',
  winFrameWhite: '#e8e4da',
  winFrameDark: '#2e2b28',
  winFrameBronze: '#4a3a2c',
  doorWood: '#4a2e20',
  neuRed: '#c8102e',
};

function noise(g, w, h, r, amt) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

// Brick: 2.4 m x 2.4 m tile, 10.5 bricks across? -> use US modular: 203 mm + 10 mm joint, 67.7 mm course (3 courses = 203 mm)
// 2.4 m = 11.25 bricks -> use 2.556 m tile = 12 bricks (213 mm pitch), 36 courses (71 mm pitch).
const BRICK_TILE = 2.556;
export const MORTAR = '#b9b3a8';   // light grey mortar joint colour (region default)
function brickTexture() {
  // DATA texture (not colour): R = per-brick luminance (128 = 1.0), G = brick mask (255 brick / 0 mortar joint).
  // The brick material's shader tints bricks by the vertex colour and joints by MORTAR (see makeMaterials).
  const r = rng(4242);
  const t = canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, w, h);
    const cols = 12, rows = 36, bw = w / cols, bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const v = 128 + (r() - 0.5) * 70;
        g.fillStyle = `rgb(${v | 0},255,0)`;
        g.fillRect(i * bw + off + 1.1, row * bh + 1.0, bw - 2.2, bh - 2.0);
      }
    }
    const img = g.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, d[i] + (r() - 0.5) * 22));
    g.putImageData(img, 0, 0);
  }, { repeat: [1 / BRICK_TILE, 1 / BRICK_TILE], srgb: false });
  return t;
}
function stoneTexture() {
  const r = rng(77);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(180,178,174)'; g.fillRect(0, 0, w, h);        // joints
    const rows = 4, cols = 2, bh = h / rows;                          // 2.4 m tile: 0.6 m courses, 1.2 m blocks
    for (let row = 0; row < rows; row++) {
      const bw = w / cols, off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) { const v = 222 + (r() - 0.5) * 14; g.fillStyle = `rgb(${v | 0},${v | 0},${v - 2 | 0})`; g.fillRect(i * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3); }
    }
    noise(g, w, h, r, 12);
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}
function plainTexture(seed, base = 225, amt = 12, size = 3) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.045})`; g.fillRect(r() * w, r() * h, 2 + r() * 22, 2 + r() * 22); }
    noise(g, w, h, r, amt);
  }, { repeat: [1 / size, 1 / size] });
}

// ---------------------------------------------------------------------------------------- glass atlas
// 8 x 8 cells. Columns = sash STYLE, rows = 8 random variants (curtains/blinds/lit state).
//   col 0: 1/1 double-hung (white frame)       col 1: 1/1 double-hung (dark frame)
//   col 2: 6/6 colonial (white)                 col 3: 2/2 (dark, Back Bay)
//   col 4: 1-pane fixed / modern (dark)         col 5: 3-light horizontal slider / awning (1960s steel)
//   col 6: storefront glass (thin dark frame)   col 7: door glass / transom (dark)
// glassCell(style, variant) -> [u0, v0, u1, v1] in texture space.
export const GLASS = { dh: 0, dhDark: 1, colonial: 2, twoTwo: 3, fixed: 4, steel: 5, store: 6, door: 7 };
export function glassCell(style, variant = 0) {
  const c = typeof style === 'string' ? GLASS[style] ?? 0 : style;
  const rr = ((variant % 8) + 8) % 8;
  return [c / 8, 1 - (rr + 1) / 8, (c + 1) / 8, 1 - rr / 8];
}
function glassAtlas() {
  const r = rng(99);
  const S = 1024, C = S / 8;
  const cells = [];
  for (let i = 0; i < 64; i++) cells.push({ lit: r() < 0.5, warm: r(), curt: r() < 0.45, blind: r() < 0.35, bl: 0.15 + r() * 0.5 });
  const draw = (g, night) => {
    for (let col = 0; col < 8; col++) for (let row = 0; row < 8; row++) {
      const s = cells[col * 8 + row], x = col * C, y = row * C;
      const store = col === 6;
      if (night) {
        const lit = store ? true : s.lit;
        if (lit) {
          const k = 0.7 + s.warm * 0.3, gr = g.createLinearGradient(x, y, x, y + C);
          gr.addColorStop(0, `rgb(${255 * k | 0},${210 * k | 0},${140 * k | 0})`); gr.addColorStop(1, `rgb(${210 * k | 0},${150 * k | 0},${85 * k | 0})`);
          g.fillStyle = gr;
        } else g.fillStyle = '#040506';
        g.fillRect(x, y, C, C);
        if (lit && s.curt && !store) { g.fillStyle = 'rgba(110,60,25,.6)'; g.fillRect(x, y, C * 0.24, C); g.fillRect(x + C * 0.76, y, C * 0.24, C); }
        if (lit && s.blind && !store) { g.fillStyle = 'rgba(70,45,20,.55)'; g.fillRect(x, y, C, C * s.bl); }
      } else {
        const gr = g.createLinearGradient(x, y, x + C * 0.35, y + C);
        gr.addColorStop(0, '#93a8bb'); gr.addColorStop(0.45, '#3e4c59'); gr.addColorStop(1, '#1b2229');
        g.fillStyle = gr; g.fillRect(x, y, C, C);
        g.fillStyle = 'rgba(255,255,255,.07)';
        g.beginPath(); g.moveTo(x + C * (0.15 + r() * 0.35), y); g.lineTo(x + C * 0.95, y); g.lineTo(x + C * 0.55, y + C); g.lineTo(x, y + C); g.fill();
        if (!store && s.curt) { g.fillStyle = 'rgba(228,218,198,.85)'; g.fillRect(x, y, C * 0.2, C); g.fillRect(x + C * 0.8, y, C * 0.2, C); }
        if (!store && s.blind) { g.fillStyle = 'rgba(236,231,216,.9)'; g.fillRect(x, y, C, C * s.bl); }
        if (store) { g.fillStyle = 'rgba(200,180,150,.18)'; g.fillRect(x + C * 0.1, y + C * 0.55, C * 0.8, C * 0.45); }
      }
      // frames / muntins
      const white = col === 0 || col === 2;
      g.fillStyle = night ? '#000' : (white ? '#e9e5dc' : '#2a2724');
      const f = store ? C * 0.025 : C * 0.055;
      g.fillRect(x, y, C, f); g.fillRect(x, y + C - f, C, f); g.fillRect(x, y, f, C); g.fillRect(x + C - f, y, f, C);
      const bar = (bx, by, bw, bh) => g.fillRect(bx, by, bw, bh);
      if (col <= 3) bar(x, y + C / 2 - f * 0.6, C, f * 1.2);          // meeting rail
      if (col === 2) { for (const k of [1, 2]) bar(x + (C * k) / 3 - f * 0.25, y, f * 0.5, C); for (const k of [0.25, 0.75]) bar(x, y + C * k - f * 0.25, C, f * 0.5); }
      if (col === 3) { bar(x + C / 2 - f * 0.3, y, f * 0.6, C); }
      if (col === 5) { bar(x, y + C * 0.33, C, f * 0.8); bar(x, y + C * 0.66, C, f * 0.8); bar(x + C / 2 - f * 0.3, y, f * 0.6, C); }
      if (col === 7) { bar(x, y + C * 0.7, C, f * 1.4); }
    }
  };
  return {
    map: canvasTexture(S, S, (g) => draw(g, false), { anisotropy: 4 }),
    emissive: canvasTexture(S, S, (g) => draw(g, true), { anisotropy: 4 }),
  };
}

let _M = null;
function makeMaterials() {
  const brick = brickTexture(), stone = stoneTexture(), smooth = plainTexture(5, 228, 10, 3), roof = plainTexture(6, 200, 26, 5);
  const ga = glassAtlas();
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const M = {
    brick: std({ map: brick, roughness: 0.9 }),   // shader-patched below (vertex colour = brick colour)
    stone: std({ map: stone, roughness: 0.82 }),
    smooth: std({ map: smooth, roughness: 0.7 }),
    metal: std({ roughness: 0.45, metalness: 0.55 }),
    roof: std({ map: roof, roughness: 0.95 }),
    glass: new THREE.MeshStandardMaterial({ map: ga.map, emissiveMap: ga.emissive, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.18, metalness: 0.35 }),
    dark: std({ roughness: 1, metalness: 0 }),
    glow: std({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.08 }),
  };
  // glow: emissive colour should follow the vertex colour -> patch the shader to use vColor for emissive
  M.glow.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif');
  };
  M.glow.customProgramCacheKey = () => 'north-glow';
  M.brick.userData.mortar = MORTAR;
  M.brick.onBeforeCompile = (sh) => {
    sh.uniforms.uMortar = { value: new THREE.Color(MORTAR) };
    sh.fragmentShader = 'uniform vec3 uMortar;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', 'vec4 bt = texture2D( map, vMapUv );\nfloat bm = smoothstep( 0.25, 0.75, bt.g );')
      .replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb *= mix( uMortar * ( 0.9 + 0.2 * bt.r ), vColor.rgb * ( 0.62 + 0.76 * bt.r ), bm );\n#endif');
  };
  M.brick.customProgramCacheKey = () => 'north-brick';
  // metric UV flags (Batch recomputes UVs for these)
  for (const k of ['brick', 'stone', 'smooth', 'roof', 'metal', 'dark']) M[k].userData.metricUV = true;
  for (const k of Object.keys(M)) M[k].userData.kitKey = k;
  M.brick.userData.noShadow = false;
  M.glass.userData.noShadow = true; M.glow.userData.noShadow = true; M.dark.userData.noShadow = false;
  return M;
}
/** Shared materials (created lazily once per page). */
export const M = new Proxy({}, { get: (_, k) => { if (!_M) _M = makeMaterials(); return _M[k]; } });
const signMats = [];

const hooked = new WeakSet();
/** Registers the region's night lighting once per ctx (safe to call from every building). */
export function nightHook(ctx) {
  if (hooked.has(ctx)) return;
  hooked.add(ctx);
  ctx.time.onChange((t) => {
    const n = t.night;
    M.glass.emissiveIntensity = n * 0.95;
    M.glow.emissiveIntensity = 0.08 + n * 1.6;
    for (const m of signMats) m.emissiveIntensity = m.userData.signGlow + n * (m.userData.signNight ?? 1.0);
  });
}

/** A per-building sign material (canvas atlas you draw yourself). Counts as +1 draw call. */
export function signMaterial(tex, { glow = 0.12, night = 1.0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.35, roughness: 0.55, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glow });
  m.userData.noShadow = true; m.userData.signGlow = glow; m.userData.signNight = night;
  signMats.push(m);
  return m;
}
