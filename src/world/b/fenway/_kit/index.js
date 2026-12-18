// Region kit for `fenway` (MFA, Wentworth, MassArt, Evans Way, Fens edge).
// Owned by the fenway region lead. Building modules import it read-only:
//
//   import { fenwayKit } from './_kit/index.js';
//   export async function build(ctx) {
//     const K = fenwayKit(ctx);                 // shared singleton: materials are SHARED by all fenway buildings
//     const B = K.builder();                    // geometry accumulator (one merged mesh per material on flush)
//     B.boxE('mfaGranite', E, 0, 10, 0, 12, 0, 0.3);  ... (see campusNorth/kit.js Builder API, re-exported here)
//     column(B, 'mfaGranite', x, z, y0, H, r, { order: 'ionic', face: [nx, nz] });
//     K.flush(B, 'mfa');                        // adds meshes to ctx.scene, logs draw calls / tris, warns over budget
//     K.label({ name, zh, poly, teleport: { x, z, yaw } });
//   }
//
// Materials use METER UVs (u along wall, v = y) — Builder.boxE/prism already emit those.
// Night lighting is handled centrally: every glass/glow material listed in NIGHT gets emissive = night * k.
// You may add private materials in your own _<slug>/ folder, but prefer these (shared textures = less memory).
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';
import { makeMaterials, Builder, cw, edgeFrame, frameAt, frameN, P3, offsetPoly, simplify } from '../../../campusNorth/kit.js';
import { column, colonnade, entablature, pediment, balustrade, dome, hcyl, appealStatue } from '../../../campusNorth/classical.js';
import { holedWall, windowTrim, cellUV, yawTo } from '../../../campusNorth/facade.js';
import { SignAtlas, signQuad } from '../../../campusNorth/signs.js';
import { loadBpda, bpdaGeometry, splitWallsRoofs } from '../../../lib/bpda.js';

export { Builder, cw, edgeFrame, frameAt, frameN, P3, offsetPoly, simplify };
export { column, colonnade, entablature, pediment, balustrade, dome, hcyl, appealStatue };
export { holedWall, windowTrim, cellUV, yawTo, SignAtlas, signQuad };
export { loadBpda, bpdaGeometry, splitWallsRoofs };

// ------------------------------------------------------------------ textures
const rgbs = (c, f = 1) => `rgb(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;
function speckle(g, w, h, r, n, cols, s = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(r() * w, r() * h, s * (0.5 + r()), s * (0.5 + r())); }
}

/** Fine-grained ashlar granite with true course heights. tile = W x H metres; rows = courses per tile.
 *  MFA Huntington facade: light grey Maine granite, ~0.6 m courses, block length ~1.2-1.8 m, thin joints. */
function graniteTex(base, seed, { W = 3.6, H = 2.4, rows = 4, cols = 2, joint = 0.86, vari = 0.035, rustic = 0 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgbs(base, joint); g.fillRect(0, 0, w, h);
    const bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const bw = w / cols, off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const x0 = i * bw + off + 1.5, y0 = row * bh + 1.5, ww = bw - 3, hh = bh - 3;
        g.fillStyle = rgbs(base, 1 + (r() - 0.5) * vari * 2);
        g.fillRect(x0, y0, ww, hh);
        if (rustic) { // chamfered rustication: darker bottom / lighter top edge
          g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0, y0 + hh - rustic, ww, rustic);
          g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0, y0, ww, rustic * 0.6);
        }
      }
    }
    speckle(g, w, h, r, 9000, ['rgba(40,40,44,0.18)', 'rgba(255,255,255,0.14)', 'rgba(120,100,90,0.12)'], 1.6);
    // weathering streaks
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,60,60,${r() * 0.04})`; g.fillRect(r() * w, 0, 2 + r() * 6, h); }
  }, { repeat: [1 / W, 1 / H] });
}
function brickTex(base, mortar, seed, { vari = 0.14, header = 0, tile = 2.52 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgbs(mortar); g.fillRect(0, 0, w, h);
    const bw = w / 12, bh = h / 36;
    for (let row = 0; row < 36; row++) {
      const hdr = header && row % header === 0;
      const ww = hdr ? bw / 2 : bw, off = hdr ? 0 : row % 2 ? bw / 2 : 0;
      for (let i = -1; i < (hdr ? 25 : 13); i++) {
        const f = 1 + (r() - 0.5) * vari * 2, hue = (r() - 0.5) * 12;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.3) | 0})`;
        g.fillRect(i * ww + off + 1.2, row * bh + 1.2, ww - 2.4, bh - 2.2);
      }
    }
    speckle(g, w, h, r, 3000, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.05)'], 1.5);
  }, { repeat: [1 / tile, 1 / tile] });
}
function plainTex(base, seed, amt = 10, size = 4) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = rgbs(base); g.fillRect(0, 0, w, h);
    speckle(g, w, h, r, 2500, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.05)'], 1.5 + amt * 0.05);
  }, { repeat: [1 / size, 1 / size] });
}
/** Glass curtain wall: mullion grid mw x mh metres, tint, with interior variation; map + emissive (night). */
function curtain(seed, { tint = [120, 140, 140], mull = '#3a3e40', mw = 1.5, mh = 1.0, frit = 0 } = {}) {
  const r = rng(seed);
  const draw = (lit) => (g, w, h) => {
    const cols = 4, rows = 4, cw_ = w / cols, ch = h / rows;
    g.fillStyle = mull; g.fillRect(0, 0, w, h);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const f = 0.85 + r() * 0.3;
      if (lit) { const on = r() < 0.55; g.fillStyle = on ? `rgb(${(240 * f) | 0},${(214 * f) | 0},${(160 * f) | 0})` : '#000'; }
      else { const gr = g.createLinearGradient(0, j * ch, 0, (j + 1) * ch); gr.addColorStop(0, rgbs(tint, f * 1.15)); gr.addColorStop(1, rgbs(tint, f * 0.7)); g.fillStyle = gr; }
      g.fillRect(i * cw_ + 3, j * ch + 3, cw_ - 6, ch - 6);
      if (frit && !lit) { g.fillStyle = 'rgba(235,235,230,0.35)'; for (let k = 0; k < frit; k++) g.fillRect(i * cw_ + 3, j * ch + 3 + k * (ch - 6) / frit, cw_ - 6, 1.5); }
    }
  };
  const repeat = [1 / (mw * 4), 1 / (mh * 4)];
  return { map: canvasTexture(256, 256, draw(false), { repeat }), emissive: canvasTexture(128, 128, draw(true), { repeat }) };
}

// ------------------------------------------------------------------ materials
let SINGLETON = null;

/** Measured / sampled colours (update when better samples arrive; see research/regions/fenway.md#palette). */
export const PALETTE = {
  mfaGranite: [182, 174, 160],     // MFA 1909 Huntington facade (Guy Lowell), warm grey granite (darkened after mfa review r1: was too white)
  mfaGraniteWarm: [182, 172, 158], // Evans Wing (1915) on the Fenway, slightly warmer
  witBrick: [122, 88, 72],         // Wentworth Hall / Williston (1911) brown-red brick (from wentworth-quad sampling)
  witTrim: [189, 183, 169],        // Wentworth warm grey limestone trim (from wentworth-quad sampling)
  dormBrick: [150, 84, 60],        // 1990s-2000s WIT / MassArt dorm brick
  americasGlass: [150, 170, 168],  // Foster + Partners Art of the Americas wing glazing
};

export function fenwayKit(ctx) {
  if (SINGLETON) return SINGLETON;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const M = makeMaterials(); // round-1 shared set: brickRed, brickDark, limestone, granite, trim, concrete, precast, metal, dark, white, roof, slate, copper, bronze, door, garage, glassW, glassD, curtain, curtainG, lampGlow
  const P = PALETTE;
  M.mfaGranite = std({ map: graniteTex(P.mfaGranite, 101, { W: 3.6, H: 2.4, rows: 4, cols: 2 }), roughness: 0.78 });
  M.mfaGraniteRustic = std({ map: graniteTex(P.mfaGranite, 102, { W: 3.6, H: 2.4, rows: 4, cols: 2, joint: 0.7, rustic: 7 }), roughness: 0.82 });
  M.mfaGraniteWarm = std({ map: graniteTex(P.mfaGraniteWarm, 103, { W: 3.6, H: 2.4, rows: 4, cols: 2 }), roughness: 0.78 });
  M.mfaGraniteSmooth = std({ map: plainTex(P.mfaGranite, 104, 8, 3), roughness: 0.7 }); // columns, mouldings, carved parts
  M.witBrick = std({ map: brickTex(P.witBrick, [190, 180, 164], 111, { header: 6 }) });
  M.witTrim = std({ map: plainTex(P.witTrim, 112, 10, 3), roughness: 0.7 });
  M.dormBrick = std({ map: brickTex(P.dormBrick, [176, 166, 150], 113) });
  M.paving = std({ map: graniteTex([170, 166, 158], 114, { W: 2.4, H: 2.4, rows: 4, cols: 4, joint: 0.8 }), roughness: 0.9 });
  M.hedge = std({ color: 0x3c5a2e, roughness: 1 });
  M.lawn = std({ color: 0x5f7f3e, roughness: 1 });
  const ag = curtain(121, { tint: P.americasGlass, mull: '#7c8582', mw: 1.5, mh: 1.2, frit: 3 });
  M.americasGlass = std({ map: ag.map, emissive: 0xffffff, emissiveMap: ag.emissive, emissiveIntensity: 0, roughness: 0.12, metalness: 0.35 });
  const sg = curtain(122, { tint: [92, 108, 118], mull: '#2d3134', mw: 1.5, mh: 3.6 });
  M.storeGlass = std({ map: sg.map, emissive: 0xffffff, emissiveMap: sg.emissive, emissiveIntensity: 0, roughness: 0.1, metalness: 0.4 });
  M.glow = std({ color: 0xfff1d0, emissive: 0xffe2a8, emissiveIntensity: 0, roughness: 0.4 }); // lamps, lit signs

  // emissive gain at full night per material
  const NIGHT = { glassW: 0.9, glassD: 0.9, curtain: 0.8, curtainG: 0.8, americasGlass: 0.9, storeGlass: 1.0, lampGlow: 2.0, glow: 2.0 };
  const NO_SHADOW = new Set(['glassW', 'glassD', 'curtain', 'curtainG', 'americasGlass', 'storeGlass', 'lampGlow', 'glow', 'door', 'lawn', 'paving']);
  ctx.time.onChange((t) => { for (const k in NIGHT) if (M[k]) M[k].emissiveIntensity = t.night * NIGHT[k]; });

  const K = {
    THREE, M, PALETTE, NIGHT, NO_SHADOW,
    /** new geometry accumulator; all geometry for one building goes into one chunk */
    builder() { const B = new Builder(); B.chunk = 'fenway'; return B; },
    /** add a private material under a name (shared across fenway modules if the name is reused) */
    addMaterial(name, mat, { night = 0, shadow = true } = {}) {
      if (!M[name]) M[name] = mat;
      if (night) NIGHT[name] = night;
      if (!shadow) NO_SHADOW.add(name);
      return M[name];
    },
    /** flush builder to scene; logs `[fenway:<slug>] draws N tris Tk` and warns if over budget */
    flush(B, slug, { maxDraws = 12, maxTris = 60000, parent = ctx.scene } = {}) {
      const s = B.flush(parent, M, { noShadow: NO_SHADOW });
      for (const o of parent.children.slice(-s.meshes)) o.name = 'fenway:' + slug + ':' + o.name.split(':').pop();
      const msg = `[fenway:${slug}] draws ${s.meshes} tris ${(s.tris / 1000).toFixed(1)}k ` + Object.entries(s.byMat || {}).map(([k, v]) => k + ':' + (v / 1000).toFixed(1)).join(' ');
      if (s.meshes > maxDraws || s.tris > maxTris) console.warn(msg + `  OVER BUDGET (${maxDraws} draws / ${maxTris / 1000}k tris)`);
      else console.log(msg);
      return s;
    },
    /** label with zh + teleport (yaw in radians; use yawTo(fromX, fromZ, toX, toZ)) */
    label(o) { return ctx.labels.add({ kind: 'landmark', priority: 2, ...o }); },
    /** colliders for a footprint (y0..y1) */
    collide(poly, y0, y1) { ctx.colliders.addPolygon(poly, y0, y1); },
    /** OSM building by id from (filtered-for-others but full-for-you) ctx.data */
    osm(id) { return ctx.data.buildings.find((b) => b.id === id) || null; },
  };
  SINGLETON = K;
  return K;
}
