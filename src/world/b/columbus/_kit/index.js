// Region kit for `columbus` (ISEC / EXP / Ruggles / Columbus Ave / Tremont St). Owned by the columbus region lead.
//
//   import { makeKit, signs, label, bpdaFor, cleanPoly, orient, offsetPoly, nearestEdge, clipLine, edgesOf } from './_kit/index.js';
//   export async function build(ctx) {
//     const K = makeKit(ctx, 'isec');          // per-building geometry batcher: ONE mesh per material key on K.flush()
//     K.mass(poly, 0, 23, 'brickRow');         // every key in MATERIALS below (and the round-1 campusSouth keys) is available
//     K.defMat('isecMesh', new ctx.THREE.MeshStandardMaterial({...}));   // private material, only for this building
//     const S = signs(ctx);  S.onWall('ISEC', nearestEdge(poly, x, z), 6, 0.8, 'letters');
//     ...; K.flush(ctx.scene); S.build(ctx.scene);
//   }
//
// Draw calls = number of distinct material keys you used (+1 per sign atlas page). Budget per building: <= 12.
// Shared materials are created lazily, ONCE per game (textures shared by all columbus buildings), and their
// night window glow is driven centrally (emissiveIntensity = night * gain) — don't add your own onChange for them.
//
// Geometry helpers (from the round-1 kit, src/world/campusSouth/kit.js — read it for exact signatures):
//   K.facadeWalls(poly, y0, y1, key, {bay, floor, vBase, closed, u0})  textured facade, integer bays per straight run
//        (one texture tile = 4 bays x 4 floors; set bay/floor to the REAL measured bay width / floor height)
//   K.walls(poly, y0, y1, key, {uvScale, closed}) plain walls (uv in m) | K.flat(poly, y, key, holes, down)
//   K.mass(poly, y0, y1, key, roofKey, {holes,bay,floor,vBase}) | K.band(poly, y0, y1, key, out, inn)  belt/cornice
//   K.parapet(poly, y0, h, key, t, capKey) | K.box(w,h,d,x,y,z,rotY,key) | K.segBox(a,b,y0,y1,thick,key,off)
//   K.cyl(rt,rb,h,x,y,z,seg,key) | K.fins(a,b,y0,y1,{spacing,depth,thick,key,twistFn,inset}) | K.rooftop(poly,y,seed,{...})
//   K.add(key, bufferGeometry)  any custom geometry (position/normal/uv), merged into that key's mesh.
// Extra helpers added here: K.extrude(poly, y0, y1, key, {holes, roofKey}), K.lathe / K.curvedWall (see below).
import * as THREE from 'three';
import { createKit, facadeTextures, cleanPoly, orient, offsetPoly, nearestEdge, clipLine, clipHalf } from '../../../campusSouth/kit.js';
import { defineMaterials } from '../../../campusSouth/materials.js';
import { createSigns } from '../../../campusSouth/signs.js';
import { label as legacyLabel } from '../../../campusSouth/common.js';
import { canvasTexture, rng, centroid, signedArea } from '../../../../core/util.js';
import { loadBpda, bpdaGeometry, splitWallsRoofs } from '../../../lib/bpda.js';

export { THREE, cleanPoly, orient, offsetPoly, nearestEdge, clipLine, clipHalf, centroid, signedArea, rng, canvasTexture, facadeTextures };
export { loadBpda, bpdaGeometry, splitWallsRoofs };

// ------------------------------------------------------------------ extra region facade styles
// (style objects follow campusSouth/kit.js facadeTextures(): bay & floor in metres, win = [x0,x1,y0,y1] fractions)
const REGION_FACADES = {
  // Boston South End / Lower Roxbury 19th-c. rowhouse brick, tall 2/2 sash windows, brownstone lintels & sills
  brickRow: [{ bay: 2.2, floor: 3.3, wallType: 'brick', wall: '#8c4433', brickVar: 0.13, win: [0.24, 0.76, 0.16, 0.84], rows: 2, transom: 0.5, frame: '#efece4', sill: { c: '#8a6a55', h: 6 }, lintel: { c: '#8a6a55', h: 9 }, shade: 0.5 }, 101],
  brickRowDark: [{ bay: 2.2, floor: 3.3, wallType: 'brick', wall: '#6e3427', brickVar: 0.12, win: [0.24, 0.76, 0.16, 0.84], rows: 2, transom: 0.5, frame: '#2e2f30', sill: { c: '#cfc6b2', h: 6 }, lintel: { c: '#cfc6b2', h: 9 }, shade: 0.5 }, 102],
  brownstone: [{ bay: 2.2, floor: 3.3, wallType: 'smooth', wall: '#7a5a48', wallNoise: 0.05, win: [0.24, 0.76, 0.16, 0.84], rows: 2, transom: 0.5, frame: '#ebe7dd', sill: { c: '#6a4c3c', h: 6 }, lintel: { c: '#6a4c3c', h: 10 }, shade: 0.5 }, 103],
  // 1970s–2000s affordable-housing brick with small paired windows (Roxse Homes, Madison Park, Camden St)
  brickHousing: [{ bay: 3.0, floor: 2.8, wallType: 'brick', wall: '#94513c', brickVar: 0.1, win: [0.2, 0.8, 0.28, 0.78], cols: 2, frame: '#d8d4ca', sill: { c: '#b7ab96', h: 4 }, shade: 0.5 }, 104],
  // grey perforated metal panel (ISEC lab block, Columbus/Tremont infill) – no windows, panel joints only
  metalPerfGrey: [{ bay: 1.5, floor: 4.5, wallType: 'smooth', wall: '#7d8285', wallNoise: 0.02, win: [0, 0, 0, 0], panelLines: 'rgba(0,0,0,0.22)', lit: 0 }, 105, { metalness: 0.45 }],
  // precast parking-garage spandrels (Columbus Garage / Renaissance Garage) with dark openings
  // -> use round-1 'garageTan' / 'garageBrick', or define a building-private one with facadeTextures({draw}).
};

// plain materials added for the region (on top of round-1 campusSouth keys: roof, roofWhite, mech, louver, trimDark,
// trimLight, limestone, concrete, concreteLight, finWhite, finAlu, steelWhite, steelDark, neuRed, brickPlain, wood,
// glassRail, canopyGlass, grass, hedge, mulch, granite, paver, doorGlass, bridgeDeck, bridgeSteel, meshScreen, rail)
function regionPlain() {
  const M = (p, o = {}) => ({ m: new THREE.MeshStandardMaterial(p), o });
  return {
    metalDark: M({ color: 0x2c3034, roughness: 0.45, metalness: 0.6 }),          // charcoal metal (ISEC atrium louvers, frames)
    metalGrey: M({ color: 0x80868a, roughness: 0.5, metalness: 0.5 }),           // mid-grey panel
    aluminum: M({ color: 0xc6cacc, roughness: 0.35, metalness: 0.75 }),          // bright aluminium trim / bands
    mbtaGreen: M({ color: 0x00843d, roughness: 0.55 }),
    mbtaOrange: M({ color: 0xed8b00, roughness: 0.55 }),
    precastTan: M({ color: 0xc8b89c, roughness: 0.9 }),
    brownstoneSolid: M({ color: 0x7a5a48, roughness: 0.9 }),
    asphaltShingle: M({ color: 0x4a4a4c, roughness: 0.95 }),
    copperGreen: M({ color: 0x6f9a86, roughness: 0.7, metalness: 0.2 }),
    awningRed: M({ color: 0x9e1f24, roughness: 0.8 }, { cast: false }),
    awningGreen: M({ color: 0x1f5a3a, roughness: 0.8 }, { cast: false }),
    awningBlack: M({ color: 0x1e1f21, roughness: 0.8 }, { cast: false }),
    glassClear: M({ color: 0x88a4b0, roughness: 0.06, metalness: 0.5, envMapIntensity: 1.2 }),
    glassDarkSolid: M({ color: 0x23303a, roughness: 0.08, metalness: 0.6 }),
    emissiveWarm: M({ color: 0x222018, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.6 }, { night: 1.6, cast: false }),
    emissiveCool: M({ color: 0x1c2024, emissive: 0xdfeeff, emissiveIntensity: 0, roughness: 0.6 }, { night: 1.6, cast: false }),
  };
}

// ------------------------------------------------------------------ shared material registry (one per game)
let REG = null;
function registry(ctx) {
  if (REG && REG.ctx === ctx) return REG;
  const thunks = new Map(), made = new Map(), opts = new Map(), nightMats = [];
  // record round-1 definitions lazily
  const rec = {
    mats: {},
    defFacade(key, style, seed, mo = {}) { thunks.set(key, () => mkFacade(style, seed, mo)); opts.set(key, { facade: true, bay: style.bay || 3, floor: style.floor || 3.2 }); },
    defMat(key, m, o = {}) { made.set(key, m); opts.set(key, o); },
  };
  defineMaterials(rec);
  for (const [k, [style, seed, mo]] of Object.entries(REGION_FACADES)) rec.defFacade(k, style, seed, mo);
  for (const [k, { m, o }] of Object.entries(regionPlain())) { made.set(k, m); opts.set(k, o); if (o.night) { m.userData.nightGain = o.night; nightMats.push(m); } }
  function mkFacade(style, seed, mo) {
    const t = facadeTextures(style, seed);
    const m = new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissiveMap, roughnessMap: t.roughnessMap, emissive: new THREE.Color(1, 0.86, 0.66), emissiveIntensity: 0, roughness: 1, metalness: mo.metalness ?? 0.05, envMapIntensity: mo.env ?? 1 });
    m.userData.nightGain = (mo.nightGain ?? 1.1) * 0.8;
    nightMats.push(m);
    m.emissiveIntensity = REG.night * m.userData.nightGain;
    return m;
  }
  const get = (key) => {
    if (made.has(key)) return made.get(key);
    const th = thunks.get(key);
    if (!th) return undefined;
    const m = th(); made.set(key, m); return m;
  };
  REG = { ctx, get, opts, keys: () => [...new Set([...thunks.keys(), ...made.keys()])], night: 0, nightMats };
  ctx.time.onChange((t) => { REG.night = t.night; for (const m of nightMats) m.emissiveIntensity = t.night * m.userData.nightGain; });
  return REG;
}

/** Register a facade material for night glow (for building-private materials made with facadeTextures). */
export function nightGlow(ctx, material, gain = 1) {
  const R = registry(ctx);
  material.userData.nightGain = gain; R.nightMats.push(material);
  material.emissiveIntensity = R.night * gain;
  return material;
}

/** Shared material by key (e.g. to build an InstancedMesh). */
export function sharedMat(ctx, key) { return registry(ctx).get(key); }

/** Per-building batcher with all shared keys available. `tag` is used for mesh names (debugging / draw-call counts). */
export function makeKit(ctx, tag = 'columbus') {
  const R = registry(ctx);
  const K = createKit(ctx);
  for (const key of R.keys()) {
    Object.defineProperty(K.mats, key, { get: () => R.get(key), enumerable: true, configurable: true });
    K.opts[key] = R.opts.get(key) || {};
  }
  const baseFlush = K.flush;
  K.flush = (parent) => { const out = baseFlush(parent); for (const m of out) m.name = m.name.replace('campusSouth:', tag + ':'); return out; };
  /** private facade style for this building: K.facade('isecPanel', style, seed, {metalness, nightGain}) */
  K.facade = (key, style, seed = 1, mo = {}) => {
    const t = facadeTextures(style, seed);
    const m = new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissiveMap, roughnessMap: t.roughnessMap, emissive: new THREE.Color(1, 0.86, 0.66), emissiveIntensity: 0, roughness: 1, metalness: mo.metalness ?? 0.05 });
    nightGlow(ctx, m, (mo.nightGain ?? 1.1) * 0.8);
    K.defMat(key, m, { facade: true, bay: style.bay || 3, floor: style.floor || 3.2, cast: mo.cast });
    return m;
  };
  /** generic prism with optional holes; walls with metre UVs */
  K.extrude = (poly, y0, y1, key, { holes = [], roofKey = key, bottom = false } = {}) => {
    K.walls(poly, y0, y1, key);
    for (const h of holes) K.wallsRaw(orient(h).reverse(), y0, y1, key);
    if (roofKey) K.flat(poly, y1, roofKey, holes);
    if (bottom) K.flat(poly, y0, roofKey || key, holes, true);
  };
  /** curved wall along a polyline pts [[x,z]..] whose height varies: hFn(t in 0..1, i) -> [y0, y1]; uv u = metres, v = y */
  K.curvedWall = (pts, hFn, key, { flip = false } = {}) => {
    const pos = [], nrm = [], uv = [];
    let u = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[i + 1];
      const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1e-4) continue;
      let nx = -(z2 - z1) / L, nz = (x2 - x1) / L; if (flip) { nx = -nx; nz = -nz; }
      const [a0, a1] = hFn(i / (pts.length - 1), i), [b0, b1] = hFn((i + 1) / (pts.length - 1), i + 1);
      const quad = flip ? [[x2, b0, z2], [x1, a0, z1], [x1, a1, z1], [x2, b0, z2], [x1, a1, z1], [x2, b1, z2]] : [[x1, a0, z1], [x2, b0, z2], [x2, b1, z2], [x1, a0, z1], [x2, b1, z2], [x1, a1, z1]];
      const uvs = flip ? [[u + L, b0], [u, a0], [u, a1], [u + L, b0], [u, a1], [u + L, b1]] : [[u, a0], [u + L, b0], [u + L, b1], [u, a0], [u + L, b1], [u, a1]];
      for (let k = 0; k < 6; k++) { pos.push(...quad[k]); nrm.push(nx, 0, nz); uv.push(...uvs[k]); }
      u += L;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    K.add(key, g);
    return g;
  };
  return K;
}

/** Sign atlas (one mesh per 1024² page). Styles: letters, lettersDark, lettersBronze, serifCarved, red, black, white, parking. */
export function signs(ctx) { return createSigns(ctx); }

/** Label: updates the auto-created OSM label (same name) or adds one. {name, osmName?, zh, poly|x,z, teleport:{x,z,yaw(rad)}} */
export function label(ctx, o) { return legacyLabel(ctx, o); }

/** Straight edges of a footprint: outward normal (nx,nz), az = compass deg of the normal (0 = north = -z, 90 = east),
 *  angle = rotation.y that makes a local +z face outward, mid = midpoint. */
export function edgesOf(poly, minLen = 0) {
  const P = orient(cleanPoly(poly, 0.2)), out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < minLen) continue;
    const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
    const nx = -tz, nz = tx; // outward normal for orient()ed polygons (signedArea < 0)
    out.push({ i, a, b, L, tx, tz, nx, nz, az: ((Math.atan2(nx, -nz) * 180) / Math.PI + 360) % 360, angle: Math.atan2(nx, nz), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  }
  return out;
}

/** BPDA models for a set of OSM ids (union, de-duplicated). */
export async function bpdaFor(ids) {
  const B = await loadBpda();
  const set = new Map();
  for (const id of ids) for (const m of B.forOsm(id)) set.set(m.id, m);
  return [...set.values()];
}

/** OSM building lookup by id (from the unfiltered ctx.data). */
export function osm(ctx, id) { return ctx.data.buildings.find((b) => b.id === id); }
