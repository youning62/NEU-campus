// Region kit for `east` (Huntington Ave Opera Pl -> Mass Ave, Symphony / NEC / East Village, Westland, Symphony Rd,
// Gainsborough, St Botolph, Mass Ave Burbank -> Columbus). Owned by the east region lead; building modules and east
// shop blocks import it read-only:
//
//   import { eastKit, edgeFrame, P3, cw, yawTo } from '../_kit/index.js';          // from src/world/b/east/<slug>.js
//   import { eastKit } from '../b/east/_kit/index.js';                              // from src/world/shopblocks/<slug>.js
//   export async function build(ctx) {
//     const K = eastKit(ctx);            // shared singleton: materials + sign atlas + paint atlas SHARED by all east modules
//     const B = K.builder();             // geometry accumulator (campusNorth Builder: boxE, quad, prism, flat, cyl, lathe…)
//     B.boxE('brownstone', E, 0, 6, 0, 3.6, 0, 0.3);
//     K.flush(B, '<slug>', { maxDraws: 12, maxTris: 60000 });
//     K.label({ name, zh, poly, teleport: { x, z, yaw } });
//   }
//
// Key ideas (keeps every building at a handful of draw calls):
//  * Materials have METER UVs (u along wall, v = y). Builder.boxE / prism / holedWall emit those.
//  * `paint`: ONE material, a 16x16 swatch atlas. K.paint('#1f4e3d') returns a swatch; pass it as uv via
//    K.pq(B, swatch, p0..p3) / K.pbox(B, swatch, E, u0,u1,y0,y1,d0,d1). Use it for any flat-coloured part:
//    awnings, storefront frames, painted cornices, doors, railings, sign boards, AC units, flags.
//    (glow variant `paintGlow` uses the same atlas with emissive at night: neon, lit sign boxes.)
//  * `sign` / `signGlow`: ONE shared canvas atlas (2048x4096, identical text deduped) for all lettering in the region. K.sign(text, opts) -> rect,
//    then signQuad(B, 'sign' | 'signGlow', E, rect, u, y, h, d). Text is drawn once and the texture is refreshed.
//  * Night: glass/glow materials get emissive = night * NIGHT[k] centrally (no per-module time handlers needed).
//  * Parametric parts in ./rowhouse.js (Boston bow-front / flat-front rowhouse facades, stoops, mansards, dormers,
//    bracket cornices) and ./storefront.js (storefront bays, awnings, sign bands, blade signs, roll-up grilles).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';
import { makeMaterials, Builder, cw, edgeFrame, frameAt, frameN, P3, offsetPoly, simplify } from '../../../campusNorth/kit.js';
import { column, colonnade, entablature, pediment, balustrade, dome, hcyl } from '../../../campusNorth/classical.js';
import { holedWall, windowTrim, cellUV, yawTo } from '../../../campusNorth/facade.js';
import { signQuad } from '../../../campusNorth/signs.js';
import { loadBpda, bpdaGeometry, splitWallsRoofs, getBpdaMesh, getBpdaModels, getBpdaRaw } from '../../../lib/bpda.js';
import { Kit as FacadeKit, footprintEdges, kitMaterial } from '../../../lib/facadeKit.js';

export { Builder, cw, edgeFrame, frameAt, frameN, P3, offsetPoly, simplify };
export { column, colonnade, entablature, pediment, balustrade, dome, hcyl };
export { holedWall, windowTrim, cellUV, yawTo, signQuad };
export { loadBpda, bpdaGeometry, splitWallsRoofs, getBpdaMesh, getBpdaModels, getBpdaRaw };
export { FacadeKit, footprintEdges, kitMaterial };

// ------------------------------------------------------------------ textures
const rgbs = (c, f = 1) => `rgb(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;
function speckle(g, w, h, r, n, cols, s = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(r() * w, r() * h, s * (0.5 + r()), s * (0.5 + r())); }
}
/** running-bond brick; tile 2.52 m (12 bricks x 36 courses = 70 mm course). header: every n-th course headers (Flemish-ish) */
function brickTex(base, mortar, seed, { vari = 0.14, header = 0, tile = 2.52, hueVar = 12 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgbs(mortar); g.fillRect(0, 0, w, h);
    const bw = w / 12, bh = h / 36;
    for (let row = 0; row < 36; row++) {
      const hdr = header && row % header === 0;
      const ww = hdr ? bw / 2 : bw, off = hdr ? 0 : row % 2 ? bw / 2 : 0;
      for (let i = -1; i < (hdr ? 25 : 13); i++) {
        const f = 1 + (r() - 0.5) * vari * 2, hue = (r() - 0.5) * hueVar;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.3) | 0})`;
        g.fillRect(i * ww + off + 1.2, row * bh + 1.2, ww - 2.4, bh - 2.2);
      }
    }
    speckle(g, w, h, r, 3000, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.05)'], 1.5);
  }, { repeat: [1 / tile, 1 / tile] });
}
/** ashlar stone; W x H metres per tile, rows/cols blocks per tile */
function stoneTex(base, seed, { W = 2.4, H = 2.4, rows = 4, cols = 2, joint = 0.86, vari = 0.04, rustic = 0, grain = 9000 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgbs(base, joint); g.fillRect(0, 0, w, h);
    const bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const bw = w / cols, off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const x0 = i * bw + off + 1.5, y0 = row * bh + 1.5, ww = bw - 3, hh = bh - 3;
        g.fillStyle = rgbs(base, 1 + (r() - 0.5) * vari * 2); g.fillRect(x0, y0, ww, hh);
        if (rustic) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0, y0 + hh - rustic, ww, rustic); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x0, y0, ww, rustic * 0.6); }
      }
    }
    speckle(g, w, h, r, grain, ['rgba(40,40,44,0.16)', 'rgba(255,255,255,0.12)', 'rgba(120,100,90,0.1)'], 1.6);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(50,45,40,${r() * 0.05})`; g.fillRect(r() * w, 0, 2 + r() * 6, h); }
  }, { repeat: [1 / W, 1 / H] });
}
function plainTex(base, seed, amt = 10, size = 4) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = rgbs(base); g.fillRect(0, 0, w, h);
    speckle(g, w, h, r, 2500, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.05)'], 1.5 + amt * 0.05);
  }, { repeat: [1 / size, 1 / size] });
}
/** glazing: mullion grid mw x mh metres; map + emissive (night). */
function glazing(seed, { tint = [110, 128, 136], mull = '#2f3336', mw = 1.5, mh = 1.0, lit = 0.55, warm = true } = {}) {
  const r = rng(seed);
  const draw = (night) => (g, w, h) => {
    const cols = 4, rows = 4, cw_ = w / cols, ch = h / rows;
    g.fillStyle = mull; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const f = 0.85 + r() * 0.3;
      if (night) { const on = r() < lit; g.fillStyle = on ? (warm ? `rgb(${(245 * f) | 0},${(214 * f) | 0},${(160 * f) | 0})` : `rgb(${(225 * f) | 0},${(232 * f) | 0},${(240 * f) | 0})`) : '#000'; }
      else { const gr = g.createLinearGradient(0, j * ch, 0, (j + 1) * ch); gr.addColorStop(0, rgbs(tint, f * 1.15)); gr.addColorStop(1, rgbs(tint, f * 0.7)); g.fillStyle = gr; }
      g.fillRect(i * cw_ + 3, j * ch + 3, cw_ - 6, ch - 6);
    }
  };
  const repeat = [1 / (mw * 4), 1 / (mh * 4)];
  return { map: canvasTexture(256, 256, draw(false), { repeat }), emissive: canvasTexture(128, 128, draw(true), { repeat }) };
}
/** shop window: bright interior hints (shelves, people silhouettes), tile 3 x 3 m */
function shopGlass(seed) {
  const r = rng(seed);
  const draw = (night) => (g, w, h) => {
    g.fillStyle = night ? '#3a3020' : '#1c2328'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = h * (0.35 + r() * 0.6), ww = 8 + r() * 40, hh = 6 + r() * 30;
      g.fillStyle = night ? `rgba(255,${200 + r() * 40 | 0},${120 + r() * 60 | 0},${0.4 + r() * 0.5})` : `rgba(${90 + r() * 80 | 0},${90 + r() * 70 | 0},${80 + r() * 60 | 0},0.55)`;
      g.fillRect(x, y, ww, hh);
    }
    const gr = g.createLinearGradient(0, 0, w, h); // sky reflection
    gr.addColorStop(0, night ? 'rgba(0,0,0,0)' : 'rgba(190,205,215,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  return { map: canvasTexture(256, 256, draw(false), { repeat: [1 / 3, 1 / 3] }), emissive: canvasTexture(128, 128, draw(true), { repeat: [1 / 3, 1 / 3] }) };
}
function rowWinTex(seed) { // old double-hung sash with shades: tile 1 x 2 m, lower+upper sash
  const r = rng(seed);
  const draw = (night) => (g, w, h) => {
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) {
      const x = k * w / 4, y = j * h / 4, cw_ = w / 4, ch = h / 4, on = r() < 0.5, shade = r() * 0.5;
      g.fillStyle = night ? (on ? '#f2c98a' : '#06080a') : '#20262b'; g.fillRect(x, y, cw_, ch);
      if (!night) { const gr = g.createLinearGradient(x, y, x + cw_, y + ch); gr.addColorStop(0, 'rgba(170,185,195,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, cw_, ch); }
      g.fillStyle = night ? (on ? 'rgba(150,100,50,0.6)' : 'rgba(0,0,0,0)') : 'rgba(225,220,205,0.9)'; g.fillRect(x, y, cw_, ch * shade);
      g.fillStyle = '#efece4'; g.fillRect(x, y + ch / 2 - 2, cw_, 4); // meeting rail
      g.fillRect(x, y, cw_, 3); g.fillRect(x, y + ch - 3, cw_, 3); g.fillRect(x, y, 3, ch); g.fillRect(x + cw_ - 3, y, 3, ch);
    }
  };
  return { map: canvasTexture(256, 256, draw(false)), emissive: canvasTexture(128, 128, draw(true)) }; // 4x4 atlas: use holes {glass:'sash', cell:0..15}
}

// ------------------------------------------------------------------ paint / sign atlases
class PaintAtlas {
  constructor() {
    this.n = 16; this.size = 256; this.map = new Map();
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = this.size;
    this.g = this.canvas.getContext('2d'); this.g.fillStyle = '#808080'; this.g.fillRect(0, 0, this.size, this.size);
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.NearestFilter; this.tex.generateMipmaps = false;
  }
  get(hex) {
    hex = hex.toLowerCase();
    if (this.map.has(hex)) return this.map.get(hex);
    const i = this.map.size; if (i >= this.n * this.n) { console.warn('[east kit] paint atlas full'); return this.map.values().next().value; }
    const c = this.size / this.n, x = (i % this.n) * c, y = Math.floor(i / this.n) * c;
    this.g.fillStyle = hex; this.g.fillRect(x, y, c, c);
    const S = this.size, s = { u: (x + c / 2) / S, v: 1 - (y + c / 2) / S, hex };
    this.map.set(hex, s); this.tex.needsUpdate = true;
    return s;
  }
}
class SharedSigns {
  constructor(size = 2048, height = 4096) {
    this.size = size; this.H = height; this.canvas = document.createElement('canvas'); this.canvas.width = size; this.canvas.height = height;
    this.g = this.canvas.getContext('2d'); this.x = 0; this.y = 0; this.rowH = 0; this.cache = new Map();
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
  }
  /** draw text (or a custom draw fn) into the atlas; returns {u0,v0,u1,v1,aspect}. opts: font, fg, bg, h (px), pad,
   *  border, sub, subFont, letterSpacing, w (force px width), draw(g, x, y, w, h) custom painter (logos). */
  add(text, opts = {}) {
    // identical lettering (same text + style, no custom painter) is drawn once and shared
    const key = opts.draw ? null : JSON.stringify([text, opts]);
    if (key && this.cache.has(key)) return { ...this.cache.get(key) };
    const r = this._add(text, opts);
    if (key) this.cache.set(key, r);
    return { ...r };
  }
  _add(text, { font = 'bold 64px Helvetica, Arial, sans-serif', fg = '#ffffff', bg = null, h = 96, pad = 20, border = null, sub = null, subFont = null, letterSpacing = 0, w: fw = 0, draw = null } = {}) {
    const g = this.g; g.font = font;
    let tw = g.measureText(text || '').width + letterSpacing * (text || '').length;
    if (sub) { g.font = subFont || font; tw = Math.max(tw, g.measureText(sub).width); }
    const w = Math.ceil(Math.min(this.size, fw || tw + pad * 2));
    if (this.x + w > this.size) { this.x = 0; this.y += this.rowH + 4; this.rowH = 0; }
    if (this.y + h > this.H) { // never wrap (would overwrite earlier lettering): fall back to the first sign's cell
      console.warn('[east kit] sign atlas full: "' + text + '" not drawn');
      const c = this.cache.values().next().value; return c ? { ...c } : { u0: 0, u1: 0, v0: 1, v1: 1, aspect: 1 };
    }
    const x = this.x, y = this.y; this.x += w + 4; this.rowH = Math.max(this.rowH, h);
    if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
    if (border) { g.strokeStyle = border; g.lineWidth = 4; g.strokeRect(x + 4, y + 4, w - 8, h - 8); }
    if (draw) draw(g, x, y, w, h);
    else {
      g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = font;
      if (letterSpacing && 'letterSpacing' in g) g.letterSpacing = letterSpacing + 'px';
      if (sub) { g.fillText(text, x + w / 2, y + h * 0.36, w - pad); g.font = subFont || font; g.fillText(sub, x + w / 2, y + h * 0.76, w - pad); }
      else g.fillText(text, x + w / 2, y + h / 2 + 2, w - pad);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    this.tex.needsUpdate = true;
    const S = this.size, SH = this.H;
    return { u0: (x + 1) / S, u1: (x + w - 1) / S, v0: 1 - (y + h - 1) / SH, v1: 1 - (y + 1) / SH, aspect: w / h };
  }
}

// ------------------------------------------------------------------ palette (sampled; refine as agents measure)
/** Measured / sampled colours (sRGB 0-255). Agents: if you sample better values, report them; don't hardcode
 *  near-duplicates — use K.addMaterial for building-specific stone/brick. */
export const PALETTE = {
  brownstone: [126, 88, 70],      // Back Bay / South End brownstone (Portland, CT sandstone), weathered
  brickBack: [138, 70, 52],       // 1880s-1900s Boston rowhouse brick, red-brown
  brickDarkRow: [104, 54, 42],    // darker purple-brown rowhouse brick
  brickSymphony: [150, 78, 56],   // Symphony Hall / Horticulture Hall Georgian-revival red brick (McKim, Mead & White / Wheelwright)
  brickBuffE: [196, 164, 124],    // buff / tan apartment-house brick
  limestoneE: [214, 206, 188],    // Indiana limestone trim
  granite: [196, 192, 184],       // light grey granite base courses
  castStone: [222, 212, 190],     // cast stone / terra cotta trim
  corniceDark: [52, 46, 40],      // painted metal cornice (dark bronze / black)
  corniceGreen: [58, 74, 62],     // painted green trim, typical Back Bay
};

let SINGLETON = null;

export function eastKit(ctx) {
  if (SINGLETON && SINGLETON.ctx === ctx) return SINGLETON;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  // round-1 shared set: brickRed, brickDark, brickOrange, brickBuff, brickBrown, brownstone, limestone, granite, granitePink,
  // trim, stoneSmooth, concrete, precast, metal, dark, white, roof, slate, copper, bronze, door, garage, glassW, glassD,
  // curtain, curtainG, lampGlow
  const M = makeMaterials();
  const P = PALETTE;
  M.brownstoneE = std({ map: stoneTex(P.brownstone, 301, { W: 2.4, H: 2.4, rows: 6, cols: 2, vari: 0.07, joint: 0.88 }) });
  M.brownstoneRustic = std({ map: stoneTex(P.brownstone, 302, { W: 2.4, H: 2.4, rows: 5, cols: 2, vari: 0.07, joint: 0.7, rustic: 8 }) });
  M.brickBack = std({ map: brickTex(P.brickBack, [176, 164, 146], 303) });
  M.brickDarkRow = std({ map: brickTex(P.brickDarkRow, [150, 140, 126], 304) });
  M.brickSymphony = std({ map: brickTex(P.brickSymphony, [196, 186, 170], 305, { header: 6 }) });
  M.brickBuffE = std({ map: brickTex(P.brickBuffE, [212, 202, 184], 306, { vari: 0.08 }) });
  M.limestoneE = std({ map: stoneTex(P.limestoneE, 307, { W: 2.4, H: 2.4, rows: 4, cols: 2, joint: 0.92, vari: 0.025 }), roughness: 0.75 });
  M.limestoneRustic = std({ map: stoneTex(P.limestoneE, 308, { W: 2.4, H: 2.4, rows: 4, cols: 2, joint: 0.75, vari: 0.03, rustic: 7 }), roughness: 0.8 });
  M.graniteE = std({ map: stoneTex(P.granite, 309, { W: 3.0, H: 2.4, rows: 4, cols: 2, joint: 0.9, vari: 0.03 }), roughness: 0.75 });
  M.castStone = std({ map: plainTex(P.castStone, 310, 10, 3), roughness: 0.7 }); // mouldings, sills, lintels, columns
  M.stucco = std({ map: plainTex([200, 194, 182], 311, 14, 4) });
  M.sidewalkBrick = std({ map: brickTex([150, 76, 58], [120, 110, 98], 312, { tile: 1.6, vari: 0.12 }) });
  const sw = rowWinTex(313);
  M.sash = std({ map: sw.map, emissive: 0xffffff, emissiveMap: sw.emissive, emissiveIntensity: 0, roughness: 0.25, metalness: 0.2 });
  const sg = shopGlass(314);
  M.shopGlass = std({ map: sg.map, emissive: 0xffffff, emissiveMap: sg.emissive, emissiveIntensity: 0, roughness: 0.08, metalness: 0.3 });
  const gt = glazing(315, { tint: [104, 126, 138], mull: '#3b4044', mw: 1.5, mh: 3.2 });
  M.towerGlass = std({ map: gt.map, emissive: 0xffffff, emissiveMap: gt.emissive, emissiveIntensity: 0, roughness: 0.1, metalness: 0.45 });
  const gb = glazing(316, { tint: [70, 84, 96], mull: '#1e2124', mw: 1.2, mh: 3.0, warm: false });
  M.darkGlass = std({ map: gb.map, emissive: 0xffffff, emissiveMap: gb.emissive, emissiveIntensity: 0, roughness: 0.08, metalness: 0.5 });
  M.roofTar = std({ color: 0x55534f, roughness: 0.95 });
  M.roofGravel = std({ map: plainTex([140, 136, 128], 317, 30, 2), roughness: 1 });
  M.copperGreen = std({ color: 0x6d9a86, roughness: 0.6, metalness: 0.2 });
  M.ironBlack = std({ color: 0x1b1c1e, roughness: 0.55, metalness: 0.6 }); // railings, fire escapes, fences
  M.lawn = std({ color: 0x5f7f3e, roughness: 1 });
  M.hedge = std({ color: 0x3c5a2e, roughness: 1 });

  const paint = new PaintAtlas();
  M.paint = std({ map: paint.tex, roughness: 0.7 });
  M.paintGlow = std({ map: paint.tex, emissive: 0xffffff, emissiveMap: paint.tex, emissiveIntensity: 0, roughness: 0.5 });
  const signs = new SharedSigns(2048, 4096);
  M.sign = std({ map: signs.tex, alphaTest: 0.35, transparent: false, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
  M.signGlow = std({ map: signs.tex, alphaTest: 0.35, emissive: 0xffffff, emissiveMap: signs.tex, emissiveIntensity: 0.1, roughness: 0.5, side: THREE.DoubleSide });

  const NIGHT = { glassW: 0.9, glassD: 0.9, curtain: 0.8, curtainG: 0.8, sash: 0.9, shopGlass: 1.1, towerGlass: 0.8, darkGlass: 0.7, lampGlow: 2.0, paintGlow: 1.6, signGlow: 1.3 };
  const BASE = { signGlow: 0.1 };
  const NO_SHADOW = new Set(['glassW', 'glassD', 'curtain', 'curtainG', 'sash', 'shopGlass', 'towerGlass', 'darkGlass', 'lampGlow', 'paintGlow', 'sign', 'signGlow', 'door', 'lawn', 'sidewalkBrick']);
  ctx.time.onChange((t) => { for (const k in NIGHT) if (M[k]) M[k].emissiveIntensity = (BASE[k] || 0) + t.night * NIGHT[k]; });

  const K = {
    ctx, THREE, M, PALETTE, NIGHT, NO_SHADOW,
    builder() { const B = new Builder(); B.chunk = 'east'; return B; },
    addMaterial(name, mat, { night = 0, shadow = true } = {}) {
      if (!M[name]) M[name] = mat;
      if (night) NIGHT[name] = night;
      if (!shadow) NO_SHADOW.add(name);
      return M[name];
    },
    /** Measured colour -> material key usable in the Builder (B.boxE(K.mat('brick', '#8a4634'), ...)).
     *  kind: 'brick' | 'flemish' | 'limestone' | 'precast' | 'concrete' | 'stucco' | 'metal' | '' (plain).
     *  Uses lib/facadeKit.js kitMaterial (2 m tiling greyscale detail tinted by the hex), cached + shared with
     *  every facadeKit building that uses the same colour/kind. Prefer this over the fixed palette materials once you
     *  have sampled real colours. */
    mat(kind, hex, role = 'wall') {
      const name = `${kind || 'plain'}${hex.toLowerCase()}`;
      if (!M[name]) M[name] = kitMaterial(THREE, role, hex.toLowerCase(), kind === 'plain' ? '' : kind);
      return name;
    },
    /** a lib/facadeKit.js Kit for spec-JSON driven facades (photo-to-model pipeline). Remember kit.flush(). */
    facadeKit(seed) { return new FacadeKit(ctx, { seed }); },
    /** canvas texture helpers for private materials (meter-tiled) */
    tex: { brick: brickTex, stone: stoneTex, plain: plainTex, glazing },
    // ---------------- paint atlas
    paint(hex) { return paint.get(hex); },
    /** quad in paint colour (mat 'paint' or 'paintGlow') */
    pq(B, sw, p0, p1, p2, p3, hint = null, mat = 'paint') { const t = [sw.u, sw.v]; B.quad(mat, p0, p1, p2, p3, t, t, t, t, hint); },
    /** box in edge frame E painted one colour */
    pbox(B, sw, E, u0, u1, y0, y1, d0, d1, opts = {}, mat = 'paint') {
      const n0 = B.acc(mat).u.length; B.boxE(mat, E, u0, u1, y0, y1, d0, d1, opts);
      const U = B.acc(mat).u; for (let i = n0; i < U.length; i += 2) { U[i] = sw.u; U[i + 1] = sw.v; }
    },
    /** world-axis box painted (centre x,z; size w x d; rotY) */
    pboxW(B, sw, x, z, w, d, y0, y1, rotY = 0, mat = 'paint') { this.pbox(B, sw, frameAt(x, z, rotY), -w / 2, w / 2, y0, y1, -d / 2, d / 2, { back: true }, mat); },
    /** recolour everything added to material `mat` since index n0 (B.acc(mat).u.length) */
    repaint(B, sw, n0, mat = 'paint') { const U = B.acc(mat).u; for (let i = n0; i < U.length; i += 2) { U[i] = sw.u; U[i + 1] = sw.v; } },
    // ---------------- signs
    sign(text, opts) { return signs.add(text, opts); },
    /** place sign quad: E frame, centred at u, bottom y, height h, offset d (glow=true -> lit at night) */
    signAt(B, rect, E, u, y, h, d = 0.04, glow = false) { return signQuad(B, glow ? 'signGlow' : 'sign', E, rect, u, y, h, d); },
    // ---------------- output
    flush(B, slug, { maxDraws = 12, maxTris = 60000, parent = ctx.scene } = {}) {
      const before = parent.children.length;
      const s = B.flush(parent, M, { noShadow: NO_SHADOW });
      for (const o of parent.children.slice(before)) o.name = 'east:' + slug + ':' + o.name.split(':').pop();
      const msg = `[east:${slug}] draws ${s.meshes} tris ${(s.tris / 1000).toFixed(1)}k ` + Object.entries(s.byMat || {}).map(([k, v]) => k + ':' + (v / 1000).toFixed(1)).join(' ');
      if (s.meshes > maxDraws || s.tris > maxTris) console.warn(msg + `  OVER BUDGET (${maxDraws} draws / ${maxTris / 1000}k tris)`);
      else console.log(msg);
      return s;
    },
    label(o) { return ctx.labels.add({ kind: 'landmark', priority: 2, ...o }); },
    collide(poly, y0, y1) { ctx.colliders.addPolygon(poly, y0, y1); },
    osm(id) { return ctx.data.buildings.find((b) => b.id === id) || null; },
    /** OSM footprint polygon (open ring, clockwise-on-map so edgeFrame normals point outward) */
    poly(id) { const b = this.osm(id); return b ? cw(b.p) : null; },
    /** outward edge frames of a footprint, longest first, each with {i, E, mid:[x,z]} */
    edges(poly) {
      const p = cw(poly), out = [];
      for (let i = 0; i < p.length; i++) { const E = edgeFrame(p[i], p[(i + 1) % p.length]); out.push({ i, E, mid: [(E.ax + E.bx) / 2, (E.az + E.bz) / 2] }); }
      return out.sort((a, b) => b.E.L - a.E.L);
    },
  };
  SINGLETON = K;
  return K;
}
