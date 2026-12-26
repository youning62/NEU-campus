// West Village region kit (owned by the westvillage region lead). Shared by every module in src/world/b/westvillage/.
//
// LAYERING (read this first):
//  1. PRIMARY facades = src/world/lib/facadeKit.js driven by a facade-spec JSON (photo-to-model SKILL.md §3-4).
//     Re-exported here: `Kit`, `footprintEdges`, `kitMaterial`. Region style presets: ./specs.js (WV_SPECS + wvMerge).
//     Use PAL colours below in your specs when they match your photos -> materials are shared region-wide.
//  2. REGION EXTRAS = this file's Builder `B` (getKit(ctx).builder(slug)): use it for
//       - ALL signage (B.sign -> one shared sign atlas = 1 draw call for every sign of the building; facadeKit's own
//         spec.signs/entrance.sign create one mesh per sign -> avoid them, or keep to <= 2),
//       - rooftop equipment, canopies, railings, bollards, bands (B.box/B.cyl/B.roofUnits/B.ledge/B.band),
//       - cheap secondary facades (courtyard / back walls nobody sees up close): atlas cells via B.grid/B.gridRun,
//       - punched windows with depth on curved runs (B.punched) when facadeKit's straight facades don't fit.
//     Its materials (K.mat keys) are shared by all WV buildings.
//  Draw calls = facadeKit materials + B materials used: keep the total <= 12 per building.
//
// Goal: coherent look + very few draw calls. Everything a building adds goes through a Builder `B`, which merges
// all geometry per SHARED material on flush() -> typically 6-10 meshes per building.
//
//   import { getKit } from './_kit/index.js';
//   const K = getKit(ctx);
//   const B = K.builder('west-village-b');
//   const fp = K.footprint('w29842451');               // OSM footprint (from ctx.data, falls back to unfiltered data)
//   for (const e of K.edges(fp.p, { minLen: 2 })) {      // outward-facing edges {a,b,len,nx,nz,tx,tz,angle}
//     B.grid(e, { u0: 0, u1: e.len, y0: 4.2, y1: 22, bay: 3.0, floor: 3.05, cell: K.cell(WIN) });  // windows (atlas)
//   }
//   B.prism(fp.p, 0, 26.7, 'wvStone', 'roofMembrane');   // plain walls (tiled, meter UVs) + roof
//   B.band(fp.p, 26.2, 26.7, 'wvTrim', 0.25);             // cornice / band course projecting 0.25 m
//   B.sign('WEST VILLAGE B', { x, y, z, rotY: e.angle, h: 0.45, style: 'bronze' });
//   B.flush();                                            // -> ctx.scene
//
// Facade ATLAS: K.cell(spec) draws one "cell" (= one bay x one floor: wall around + window/door/louvre) into a shared
// 1024² atlas page (8x8 slots of 128 px, 2 px gutters). Identical specs are deduplicated region-wide, so reuse specs
// (export them from your file or use K.CELLS presets). Each window cell gets a lit and an unlit variant for night;
// B.grid picks one per quad (deterministic random, ~35 % lit). All cells of a page = ONE material (map + emissiveMap).
//
// Coordinates: game metres, x east, z south, y up, ground y = 0 (sidewalk tops 0.15). Edge param u runs a -> b.
// Grid quads sit `off` metres in front of the wall plane (default 0.02) so they can overlay a prism wall without
// z-fighting; or omit the prism walls on those faces (B.prism(..., {walls:false}) + B.wall(...) for the rest).
import * as THREE from 'three';
import { signedArea, flatGeometry, wallGeometry, mergeGeometries, addMerged, rng, hashStr, centroid } from '../../../../core/util.js';
import { offsetPoly, cleanPoly, clipHalf } from '../../../campusSouth/kit.js';

export { offsetPoly, cleanPoly, clipHalf };
export { Kit, footprintEdges, kitMaterial } from '../../../lib/facadeKit.js';
export { WV_SPECS, wvMerge } from './specs.js';

// ------------------------------------------------------------------ palette (sampled from Mapillary refs; extend here)
import { PAL } from './palette.js';
export { PAL };

// ------------------------------------------------------------------ helpers
export function orientCW(poly) { return signedArea(poly) > 0 ? poly.slice().reverse() : poly.slice(); }
/** Outward edges of a footprint ring. Convention matches util.wallGeometry: outward normal = (-dz, dx)/L. */
export function edges(poly, { minLen = 0 } = {}) {
  const p = orientCW(poly), out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < Math.max(minLen, 1e-3)) continue;
    const tx = dx / len, tz = dz / len, nx = -tz, nz = tx;
    out.push({ i, a, b, len, tx, tz, nx, nz, angle: Math.atan2(nx, nz), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] });
  }
  return out;
}
/** Edge object from two points; outward = side toward `toward` point (or left/right given by sign). */
export function edge(a, b, toward) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), tx = dx / len, tz = dz / len;
  let nx = -tz, nz = tx;
  if (toward && (toward[0] - a[0]) * nx + (toward[1] - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
  return { a, b, len, tx, tz, nx, nz, angle: Math.atan2(nx, nz), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
}
/** point on edge at u metres, pushed `off` metres outward */
export function at(e, u, off = 0) { return [e.a[0] + e.tx * u + e.nx * off, e.a[1] + e.tz * u + e.nz * off]; }
/** nearest edge of poly to (x,z) */
export function nearestEdge(poly, x, z) {
  let best = null;
  for (const e of edges(poly)) {
    let t = ((x - e.a[0]) * e.tx + (z - e.a[1]) * e.tz); t = Math.max(0, Math.min(e.len, t));
    const d = Math.hypot(x - e.a[0] - e.tx * t, z - e.a[1] - e.tz * t);
    if (!best || d < best.dist) best = { ...e, u: t, dist: d };
  }
  return best;
}

// ------------------------------------------------------------------ texture painters
function col(hex, f = 1) { return new THREE.Color(hex).multiplyScalar(f); }
function css(c) { return '#' + c.getHexString(); }
function paintWall(g, x, y, w, h, spec, pxX, pxY, R) {
  const base = col(spec.wall || PAL.wvStone);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = css(base); g.fillRect(x, y, w, h);
  const kind = spec.tex || 'stone';
  if (kind === 'brick' || kind === 'brickStack') {
    const course = 0.0677 * pxY, bw = 0.203 * pxX;
    g.fillStyle = css(base.clone().lerp(new THREE.Color(spec.mortar || '#b9b0a2'), 0.45));
    for (let yy = y; yy < y + h; yy += course) g.fillRect(x, yy, w, Math.max(0.6, course * 0.18));
    for (let yy = y, r = 0; yy < y + h; yy += course, r++) for (let xx = x + ((kind === 'brick' && r % 2) ? bw / 2 : 0); xx < x + w; xx += bw) {
      g.fillStyle = css(base.clone().multiplyScalar(0.88 + R() * 0.22)); g.fillRect(xx + 0.5, yy + course * 0.2, bw - 0.8, course * 0.78);
    }
  } else if (kind === 'stone') {
    const ch = (spec.course || 0.76) * pxY, cw = (spec.joint || 1.52) * pxX;
    for (let yy = y + h, r = 0; yy > y; yy -= ch, r++) for (let xx = x - (r % 2) * cw / 2; xx < x + w; xx += cw) {
      g.fillStyle = css(base.clone().multiplyScalar(0.94 + R() * 0.1)); g.fillRect(xx, yy - ch, cw, ch);
    }
    g.fillStyle = css(base.clone().multiplyScalar(0.8));
    for (let yy = y + h; yy > y; yy -= ch) g.fillRect(x, yy - 1, w, 1);
    for (let yy = y + h, r = 0; yy > y; yy -= ch, r++) for (let xx = x - (r % 2) * cw / 2; xx < x + w; xx += cw) g.fillRect(xx, yy - ch, 1, ch);
  } else {
    for (let i = 0; i < 60; i++) { g.fillStyle = css(base.clone().multiplyScalar(0.95 + R() * 0.1)); g.fillRect(x + R() * w, y + R() * h, 2 + R() * 8, 1 + R() * 3); }
  }
  // weathering: slight darkening at bottom
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.06)');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.restore();
}
/** Draw a cell into slot rect (x,y,S,S) of colour canvas g and emissive canvas ge. spec: see K.cell docs. */
function paintCell(g, ge, x, y, S, spec, lit, R) {
  const cw = spec.cw || 3, ch = spec.ch || 3.2, pxX = S / cw, pxY = S / ch;
  ge.fillStyle = '#000'; ge.fillRect(x, y, S, S);
  g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip();
  ge.save(); ge.beginPath(); ge.rect(x, y, S, S); ge.clip();
  try { paintCellInner(g, ge, x, y, S, spec, lit, R, cw, ch, pxX, pxY); } finally { g.restore(); ge.restore(); }
}
function paintCellInner(g, ge, x, y, S, spec, lit, R, cw, ch, pxX, pxY) {
  if (spec.type === 'glass') { // curtain wall cell: whole cell is glazing with mullions
    paintGlass(g, x, y, S, S, spec, R);
    if (lit) litPane(ge, x, y, S, S, R);
    drawMullions(g, x, y, S, S, spec, pxX, pxY, true);
    return;
  }
  paintWall(g, x, y, S, S, spec, pxX, pxY, R);
  for (const o of spec.openings || (spec.win ? [{ ...spec, r: spec.win }] : [])) {
    const [u0, v0, u1, v1] = o.r;                       // metres in the cell, v from the cell BOTTOM
    const X0 = x + u0 * pxX, X1 = x + u1 * pxX, Y0 = y + S - v1 * pxY, Y1 = y + S - v0 * pxY, W = X1 - X0, H = Y1 - Y0;
    if (o.surround) { const s = o.surround; g.fillStyle = s.color; g.fillRect(X0 - s.w * pxX, Y0 - (s.top ?? s.w) * pxY, W + 2 * s.w * pxX, H + ((s.top ?? s.w) + (s.bottom ?? s.w)) * pxY); }
    if (o.lintel) { g.fillStyle = o.lintel.color; g.fillRect(X0 - (o.lintel.ext || 0.1) * pxX, Y0 - o.lintel.h * pxY, W + 2 * (o.lintel.ext || 0.1) * pxX, o.lintel.h * pxY); }
    if (o.sill) { g.fillStyle = o.sill.color; g.fillRect(X0 - (o.sill.ext || 0.08) * pxX, Y1, W + 2 * (o.sill.ext || 0.08) * pxX, Math.max(1.5, o.sill.h * pxY)); }
    // reveal shadow
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(X0 - 1, Y0 - 1, W + 2, H + 2);
    const kind = o.kind || 'window';
    if (kind === 'louver') {
      g.fillStyle = o.color || '#6c6f70'; g.fillRect(X0, Y0, W, H);
      g.fillStyle = 'rgba(0,0,0,0.35)'; for (let yy = Y0; yy < Y1; yy += Math.max(2, 0.1 * pxY)) g.fillRect(X0, yy, W, 1);
      continue;
    }
    if (kind === 'panel') { g.fillStyle = o.color || '#555'; g.fillRect(X0, Y0, W, H); continue; }
    if (kind === 'door') {
      paintGlass(g, X0, Y0, W, H, { glass: o.glass || PAL.glassDark }, R);
      if (lit) { ge.fillStyle = '#c9a76a'; ge.fillRect(X0, Y0, W, H); }
      drawMullions(g, X0, Y0, W, H, { frame: o.frame || PAL.mullion, frameW: o.frameW || 0.06, mv: o.mv ?? 1, mh: o.mh || [0.78] }, pxX, pxY, true);
      continue;
    }
    paintGlass(g, X0, Y0, W, H, { glass: o.glass || spec.glass, blinds: o.blinds ?? spec.blinds ?? 0.45 }, R);
    if (lit) litPane(ge, X0, Y0, W, H, R);
    drawMullions(g, X0, Y0, W, H, { frame: o.frame || spec.frame || PAL.mullion, frameW: o.frameW ?? spec.frameW ?? 0.06, mv: o.mv ?? spec.mv ?? 0, mh: o.mh || spec.mh || [], mvAt: o.mvAt || spec.mvAt }, pxX, pxY, true);
    if (o.spandrel) { // opaque panel band inside the opening (v range in metres from opening bottom)
      g.fillStyle = o.spandrel.color; g.fillRect(X0, Y1 - o.spandrel.v1 * pxY, W, (o.spandrel.v1 - (o.spandrel.v0 || 0)) * pxY);
      ge.fillStyle = '#000'; ge.fillRect(X0, Y1 - o.spandrel.v1 * pxY, W, (o.spandrel.v1 - (o.spandrel.v0 || 0)) * pxY);
    }
  }
}
function paintGlass(g, x, y, w, h, spec, R) {
  const c0 = col(spec.glass || PAL.glass), gr = g.createLinearGradient(x, y + h, x + w * 0.5, y);
  gr.addColorStop(0, css(c0.clone().multiplyScalar(0.55))); gr.addColorStop(0.55, css(c0)); gr.addColorStop(1, css(c0.clone().lerp(new THREE.Color('#dfe8ee'), 0.35)));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (spec.blinds && R() < spec.blinds) { g.fillStyle = R() < 0.5 ? 'rgba(232,226,210,0.8)' : 'rgba(200,196,186,0.7)'; g.fillRect(x, y, w, h * (0.15 + R() * 0.6)); }
}
function litPane(ge, x, y, w, h, R) {
  const c = R() < 0.7 ? '#ffd9a0' : '#e8f0ff';
  ge.fillStyle = c; ge.fillRect(x, y, w, h);
  ge.fillStyle = 'rgba(0,0,0,0.35)'; ge.fillRect(x, y, w, h * R() * 0.4);
}
function drawMullions(g, x, y, w, h, s, pxX, pxY, border) {
  g.fillStyle = s.frame || PAL.mullion;
  const fw = Math.max(1, (s.frameW || 0.06) * pxX), fh = Math.max(1, (s.frameW || 0.06) * pxY);
  if (border) { g.fillRect(x, y, w, fh); g.fillRect(x, y + h - fh, w, fh); g.fillRect(x, y, fw, h); g.fillRect(x + w - fw, y, fw, h); }
  const mvAt = s.mvAt || Array.from({ length: s.mv || 0 }, (_, i) => (i + 1) / ((s.mv || 0) + 1));
  for (const f of mvAt) g.fillRect(x + w * f - fw / 2, y, fw, h);
  for (const f of s.mh || []) g.fillRect(x, y + h * (1 - f) - fh / 2, w, fh); // mh: fractions from bottom
}

// ------------------------------------------------------------------ tiled wall materials (meter UVs, texture covers T m)
function tiledTexture(kind, color, T, R, opts = {}) {
  const N = 512, px = N / T;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  paintWall(g, 0, 0, N, N, { wall: color, tex: kind, course: opts.course, joint: opts.joint, mortar: opts.mortar }, px, px, R);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
  return t;
}

/** horizontal stripe texture (bands [[h m, colour], ...] repeating over T m, thin joint line at each band top) */
function stripeTexture(T, bands, joint, noise) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), px = N / T;
  let y = 0, k = 0;
  while (y < T - 1e-6) { const [h, colr] = bands[k % bands.length]; g.fillStyle = colr; g.fillRect(0, N - (y + h) * px, N, h * px + 1); g.fillStyle = joint; g.fillRect(0, N - (y + h) * px, N, 1.2); y += h; k++; }
  for (let i = 0; i < 900; i++) { const v = Math.sin(i * 12.9898) * 43758.5453; const r = v - Math.floor(v); g.fillStyle = `rgba(${r < 0.5 ? '0,0,0' : '255,255,255'},${noise})`; g.fillRect((i * 37) % N, (i * 91 + Math.floor(r * 97)) % N, 3 + (i % 5), 1 + (i % 2)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
  return t;
}

// ------------------------------------------------------------------ kit
const KITS = new WeakMap();
export function getKit(ctx) {
  if (KITS.has(ctx)) return KITS.get(ctx);
  const R = rng(9137);
  const mats = new Map();
  const nightMats = []; // [material, dayIntensity, nightIntensity]

  /** Shared materials by key. Built-ins: PAL keys (solid colour or tiled texture), plus 'glass', 'glassDark', 'mullion',
   *  'alu', 'mech', 'roofMembrane', 'roofGravel', 'wvStone' (ashlar tiled), 'brickRed'/'brickOrange'/'brickBrown'/'brickWhite'
   *  (tiled brick), 'concrete', 'limestone', 'precast', 'wvTrim' (smooth), 'lamp' (emissive at night).
   *  Custom: K.mat('myKey', { color, tex: 'brick'|'stone'|'plain', T: 4, rough, metal, emissive }) - first call defines it. */
  function mat(key, def) {
    if (mats.has(key)) return mats.get(key);
    let m;
    const d = def || {};
    const brickKeys = { brickRed: 1, brickOrange: 1, brickBrown: 1, brickWhite: 1 };
    if (!def && (key === 'glass' || key === 'glassDark')) {
      // no env map in this game -> metallic glass renders black; fake sky reflection with a cool emissive by day
      m = new THREE.MeshStandardMaterial({ color: PAL[key], roughness: 0.18, metalness: 0.05 });
      m.emissive = new THREE.Color(PAL[key]).lerp(new THREE.Color('#9fb4c8'), 0.45); nightMats.push([m, 0.3, 0.05]);
    } else if (!def && (key === 'mullion' || key === 'alu')) {
      m = new THREE.MeshStandardMaterial({ color: PAL[key], roughness: 0.45, metalness: 0.6 });
    } else if (key === 'wvasBand' || key === 'wvBand' || key === 'wvasSiding' || key === 'wvSiding') {
      // Region-shared West Village A cast stone (alternating salmon/tan 0.68 m courses) and grey horizontal metal
      // siding — promoted from west-village-a-south (lead review) so A North / A South / others share one material.
      // Builtin regardless of `def` (A South passes a def and only adds a map when missing -> it reuses this one).
      const band = key === 'wvasBand' || key === 'wvBand';
      m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: band ? 0.85 : 0.75,
        map: band ? stripeTexture(0.68 * 2, [[0.68, '#d2a68e'], [0.68, '#dab49b']], 'rgba(120,80,64,0.35)', 0.04)
                  : stripeTexture(0.15 * 8, [[0.15, '#909294']], 'rgba(40,44,48,0.55)', 0.03) });
      if (key === 'wvBand' || key === 'wvSiding') { mats.set(key, m); mats.set(band ? 'wvasBand' : 'wvasSiding', m); }
      else { mats.set(band ? 'wvBand' : 'wvSiding', m); }
    } else if (!def && key === 'lamp') {
      m = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: new THREE.Color('#ffe2a8'), roughness: 0.4 }); nightMats.push([m, 0.05, 2.2]);
    } else if (!def && brickKeys[key]) {
      m = new THREE.MeshStandardMaterial({ map: tiledTexture('brick', PAL[key], 2, R), roughness: 0.92 });
    } else if (!def && key === 'wvStone') {
      m = new THREE.MeshStandardMaterial({ map: tiledTexture('stone', PAL.wvStone, 6.08, R, { course: 0.76, joint: 1.52 }), roughness: 0.85 });
    } else if (!def && PAL[key]) {
      m = new THREE.MeshStandardMaterial({ color: PAL[key], roughness: key.startsWith('roof') ? 0.95 : 0.8, metalness: key === 'mech' ? 0.3 : 0 });
    } else if (d.tex) {
      m = new THREE.MeshStandardMaterial({ map: tiledTexture(d.tex, d.color || '#999', d.T || 4, R, d), roughness: d.rough ?? 0.88, metalness: d.metal ?? 0 });
    } else {
      m = new THREE.MeshStandardMaterial({ color: d.color || '#888', roughness: d.rough ?? 0.8, metalness: d.metal ?? 0 });
      if (d.emissive) { m.emissive = new THREE.Color(d.emissive); nightMats.push([m, d.dayGlow ?? 0, d.nightGlow ?? 1.5]); }
    }
    m.name = 'wv:' + key;
    mats.set(key, m);
    return m;
  }

  // ---- atlas pages
  const S = 128, GRID = 8, PAGE = S * GRID, GUT = 2;
  const pages = [];
  const cellCache = new Map();
  function newPage() {
    const c = document.createElement('canvas'); c.width = c.height = PAGE;
    const ce = document.createElement('canvas'); ce.width = ce.height = PAGE;
    const ge = ce.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, PAGE, PAGE);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.75 });
    m.name = 'wv:atlas' + pages.length;
    const p = { c, ce, g: c.getContext('2d'), ge, map, emap, m, used: 0, key: 'atlas' + pages.length };
    mats.set(p.key, m); nightMats.push([m, 0, 1.0]);
    pages.push(p);
    return p;
  }
  function slot() {
    let p = pages[pages.length - 1];
    if (!p || p.used >= GRID * GRID) p = newPage();
    const i = p.used++;
    const sx = (i % GRID) * S, sy = Math.floor(i / GRID) * S;
    return { p, sx, sy };
  }
  /** Register a facade cell. spec = {
   *   cw, ch: cell size in metres (one bay x one floor) - REQUIRED for correct proportions,
   *   wall: '#hex', tex: 'stone'|'brick'|'brickStack'|'plain', course, joint (stone joint grid m), mortar,
   *   openings: [{ r: [u0, v0, u1, v1] (metres inside the cell, v up from cell bottom), kind: 'window'|'door'|'louver'|'panel',
   *               glass, frame, frameW, mv (n vertical mullions) | mvAt [fractions], mh [fractions from bottom],
   *               sill: {color,h,ext}, lintel: {color,h,ext}, surround: {color,w,top,bottom}, spandrel: {color,v0,v1}, blinds }],
   *   type: 'glass' (whole cell = curtain wall: glass, frame, frameW, mv/mvAt, mh) }
   * Returns a cell handle {key, slots:[{p,sx,sy}...]} (2 slots for windows: unlit/lit). */
  function cell(spec) {
    const key = JSON.stringify(spec);
    if (cellCache.has(key)) return cellCache.get(key);
    const hasWin = spec.type === 'glass' || (spec.openings || (spec.win ? [1] : [])).some((o) => (o.kind || 'window') !== 'louver' && (o.kind || 'window') !== 'panel');
    const variants = hasWin ? 2 : 1;
    const slots = [];
    for (let v = 0; v < variants; v++) {
      let s = slot();
      // keep both variants on the same page
      if (v === 1 && s.p !== slots[0].p) { s = slot(); }
      const Rv = rng(hashStr(key)); // same random blinds in both variants
      paintCell(s.p.g, s.p.ge, s.sx, s.sy, S, spec, v === 1, Rv);
      // gutters: copy edge pixels outward to reduce bleeding at mip levels
      for (const gg of [s.p.g, s.p.ge]) {
        gg.drawImage(gg.canvas, s.sx + GUT, s.sy, 1, S, s.sx, s.sy, GUT, S);
      }
      s.p.map.needsUpdate = true; s.p.emap.needsUpdate = true;
      slots.push(s);
    }
    const h = { key, slots, spec };
    cellCache.set(key, h);
    return h;
  }

  // ---- sign atlas (one material per 1024x1024 page, rows of 64 px). The whole region shares it; when a page is
  // full a new page (material 'signs', 'signs2', ...) is opened, so late modules never lose their signs.
  const signPages = [];
  function newSignPage() {
    const c = document.createElement('canvas'); c.width = c.height = 1024;
    const g = c.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.3, roughness: 0.5, metalness: 0.2, emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0 });
    const key = signPages.length ? 'signs' + (signPages.length + 1) : 'signs';
    m.name = 'wv:' + key; mats.set(key, m); nightMats.push([m, 0, 0.6]);
    if (curNight !== null) m.emissiveIntensity = 0.6 * curNight;
    const pg = { key, c, g, map, m, x: 0, y: 0, rowH: 64 };
    signPages.push(pg);
    return pg;
  }
  let curNight = null;
  newSignPage();
  const signCache = new Map(); // same text + style -> same atlas rect
  const STYLES = {
    bronze: { color: '#5a4630', font: '600 44px Georgia, "Times New Roman", serif' },
    serif: { color: '#3a352e', font: '500 46px "Trajan Pro", Georgia, serif' },        // carved / dark serif
    white: { color: '#ffffff', font: 'bold 44px Helvetica, Arial, sans-serif' },
    black: { color: '#1d1d1d', font: 'bold 44px Helvetica, Arial, sans-serif' },
    neuRed: { color: '#ffffff', bg: '#c8102e', font: 'bold 40px Helvetica, Arial, sans-serif' },
    neuBlack: { color: '#ffffff', bg: '#1b1b1b', font: 'bold 40px Helvetica, Arial, sans-serif' },
    steel: { color: '#cfd3d6', font: 'bold 44px Helvetica, Arial, sans-serif' },
    red: { color: '#c8102e', font: 'bold 44px Helvetica, Arial, sans-serif' },
  };
  function signRect(text, style) {
    const st = typeof style === 'object' ? style : (STYLES[style] || STYLES.bronze);
    const ck = text + '|' + JSON.stringify(st);
    if (signCache.has(ck)) return signCache.get(ck);
    let pg = signPages[signPages.length - 1];
    pg.g.font = st.font;
    const w = Math.min(1024, Math.ceil(pg.g.measureText(text).width) + 24);
    if (pg.x + w > 1024) { pg.x = 0; pg.y += pg.rowH; }
    if (pg.y + pg.rowH > 1024) { pg = newSignPage(); pg.g.font = st.font; }
    const g = pg.g, x = pg.x, y = pg.y;
    if (st.bg) { g.fillStyle = st.bg; g.fillRect(x + 2, y + 2, w - 4, pg.rowH - 4); }
    g.fillStyle = st.color; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.fillText(text, x + w / 2, y + pg.rowH / 2 + 2, w - 20);
    pg.x += w + 2; pg.map.needsUpdate = true;
    const r = { key: pg.key, u0: x / 1024, u1: (x + w) / 1024, v0: 1 - (y + pg.rowH) / 1024, v1: 1 - y / 1024, aspect: w / pg.rowH };
    signCache.set(ck, r);
    return r;
  }

  // ---- night
  ctx.time.onChange((t) => {
    curNight = t.night;
    for (const [m, d, n] of nightMats) m.emissiveIntensity = d + (n - d) * t.night;
  });

  // ---- footprints
  function footprint(id) {
    return ctx.data.buildings.find((q) => q.id === id) || ctx.data.buildings.find((q) => q.name === id) || null;
  }

  // ---- builder
  function builder(name) {
    const geo = new Map(); // matKey -> [geoms]
    const push = (k, g) => { if (!geo.has(k)) geo.set(k, []); geo.get(k).push(g); return g; };
    const Rb = rng(hashStr(name));
    const B = {
      name, add: push,
      /** quad on edge e from u0..u1, y0..y1, tiled material (meter UVs: u along edge, v = y) */
      wall(e, u0, u1, y0, y1, k = 'wvStone', off = 0) {
        const [x0, z0] = at(e, u0, off), [x1, z1] = at(e, u1, off);
        return push(k, quad(x0, z0, x1, z1, y0, y1, e.nx, e.nz, [u0, y0, u1, y1]));
      },
      /** grid of atlas cells on edge e. o: {u0,u1,y0,y1, cols|bay, rows|floor, cell: handle | (col,row)=>handle|null, off, litP}
       *  null cells are skipped (draw your own there). Returns {cols, rows, bay, floor}. */
      grid(e, o) {
        const u0 = o.u0 ?? 0, u1 = o.u1 ?? e.len, y0 = o.y0 ?? 0, y1 = o.y1;
        const cols = o.cols ?? Math.max(1, Math.round((u1 - u0) / o.bay)), rows = o.rows ?? Math.max(1, Math.round((y1 - y0) / o.floor));
        const bw = (u1 - u0) / cols, fh = (y1 - y0) / rows, off = o.off ?? 0.02, litP = o.litP ?? 0.35;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const h = typeof o.cell === 'function' ? o.cell(c, r, cols, rows) : o.cell;
          if (!h) continue;
          const s = h.slots[h.slots.length > 1 && Rb() < litP ? 1 : 0];
          const [x0, z0] = at(e, u0 + c * bw, off), [x1, z1] = at(e, u0 + (c + 1) * bw, off);
          const a = (GUT + 0.5) / PAGE, uA = s.sx / PAGE + a, uB = (s.sx + S) / PAGE - a, vA = 1 - (s.sy + S) / PAGE + a, vB = 1 - s.sy / PAGE - a;
          push(s.p.key, quad(x0, z0, x1, z1, y0 + r * fh, y0 + (r + 1) * fh, e.nx, e.nz, [uA, vA, uB, vB]));
        }
        return { cols, rows, bay: bw, floor: fh };
      },
      /** REAL punched openings with depth (use on main public facades): builds the wall itself (piers + spandrels,
       *  tiled material, meter UVs), 4 reveal faces per opening and the recessed glazing (atlas cell, use a
       *  K.cell({type:'glass', cw:w, ch:h, ...}) handle sized like the opening). Do NOT also draw a prism wall on
       *  this u/y range (use B.prism(..., {walls:false}) and B.wall() for the other parts).
       *  o: {u0,u1,y0,y1, cols|bay, rows|floor, win: {w, h, sill, cell, depth?} | (c,r,cols,rows) => win|null (null = solid),
       *      depth: 0.2, wall: 'wvStone', reveal: wall key, sill: {k, h, out, ext} projecting sill box (optional),
       *      head: {k, h, out, ext} lintel box (optional), litP }
       *  Returns {cols, rows, bay, floor}. */
      punched(e, o) {
        const u0 = o.u0 ?? 0, u1 = o.u1 ?? e.len, y0 = o.y0 ?? 0, y1 = o.y1;
        const cols = o.cols ?? Math.max(1, Math.round((u1 - u0) / o.bay)), rows = o.rows ?? Math.max(1, Math.round((y1 - y0) / o.floor));
        const bw = (u1 - u0) / cols, fh = (y1 - y0) / rows, wk = o.wall || 'wvStone', rk = o.reveal || wk, litP = o.litP ?? 0.35;
        const W = (u_0, u_1, v_0, v_1, k = wk, off = 0) => { if (u_1 - u_0 > 1e-3 && v_1 - v_0 > 1e-3) B.wall(e, u_0, u_1, v_0, v_1, k, off); };
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const cu0 = u0 + c * bw, cu1 = cu0 + bw, cy0 = y0 + r * fh, cy1 = cy0 + fh;
          const w = typeof o.win === 'function' ? o.win(c, r, cols, rows) : o.win;
          if (!w) { W(cu0, cu1, cy0, cy1); continue; }
          const wu0 = cu0 + (bw - w.w) / 2 + (w.du || 0), wu1 = wu0 + w.w, wy0 = cy0 + (w.sill ?? 0.8), wy1 = Math.min(cy1, wy0 + w.h), d = w.depth ?? o.depth ?? 0.2;
          W(cu0, wu0, cy0, cy1); W(wu1, cu1, cy0, cy1); W(wu0, wu1, cy0, wy0); W(wu0, wu1, wy1, cy1);
          // reveals (normals face into the opening)
          const P = (u, off) => at(e, u, off);
          const rq = (pa, pb, ya, yb, nx, nz) => push(rk, quad(pa[0], pa[1], pb[0], pb[1], ya, yb, nx, nz, [0, ya, d, yb]));
          rq(P(wu0, 0), P(wu0, -d), wy0, wy1, e.tx, e.tz);          // left jamb faces +t
          rq(P(wu1, -d), P(wu1, 0), wy0, wy1, -e.tx, -e.tz);        // right jamb faces -t
          { const a = P(wu0, -d), b = P(wu1, -d), a2 = P(wu0, 0), b2 = P(wu1, 0); // sill (up) and head (down) faces
            push(rk, hquad(a2, b2, b, a, wy0, 1)); push(rk, hquad(a, b, b2, a2, wy1, -1)); }
          const h = w.cell || o.cell;
          if (h) {
            const s = h.slots[h.slots.length > 1 && Rb() < litP ? 1 : 0];
            const a = (GUT + 0.5) / PAGE, uA = s.sx / PAGE + a, uB = (s.sx + S) / PAGE - a, vA = 1 - (s.sy + S) / PAGE + a, vB = 1 - s.sy / PAGE - a;
            const [x0, z0] = P(wu0, -d), [x1, z1] = P(wu1, -d);
            push(s.p.key, quad(x0, z0, x1, z1, wy0, wy1, e.nx, e.nz, [uA, vA, uB, vB]));
          }
          if (o.sill) { const sl = o.sill, ext = sl.ext ?? 0.08; B.ledge(e, wu0 - ext, wu1 + ext, wy0 - (sl.h ?? 0.08), wy0, sl.out ?? 0.06, sl.k || 'wvTrim'); }
          if (o.head) { const hd = o.head, ext = hd.ext ?? 0.1; B.ledge(e, wu0 - ext, wu1 + ext, wy1, wy1 + (hd.h ?? 0.2), hd.out ?? 0.03, hd.k || 'wvTrim'); }
        }
        return { cols, rows, bay: bw, floor: fh };
      },
      /** same as grid but along a polyline (curved facades). pts in order; outward side toward `toward` point
       *  or (if toward omitted) using util convention for open polylines (outward = (-dz,dx)). Columns are chords. */
      gridRun(pts, o, toward) {
        const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const tot = L[L.length - 1];
        const P = (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
        const u0 = o.u0 ?? 0, u1 = o.u1 ?? tot;
        const cols = o.cols ?? Math.max(1, Math.round((u1 - u0) / o.bay)), bw = (u1 - u0) / cols;
        const res = { cols };
        for (let c = 0; c < cols; c++) {
          const e = edge(P(u0 + c * bw), P(u0 + (c + 1) * bw), toward);
          if (!toward) { /* default normal already (-dz,dx) */ }
          const fn = typeof o.cell === 'function' ? (cc, r, cs, rs) => o.cell(c, r, cols, rs) : o.cell;
          Object.assign(res, B.grid(e, { ...o, u0: 0, u1: e.len, cols: 1, cell: fn }));
        }
        return res;
      },
      /** extruded footprint. opts: {walls:true, roof:true, holes, vBase} */
      prism(poly, y0, y1, wallKey = 'wvStone', roofKey = 'roofMembrane', opts = {}) {
        if (opts.walls !== false) push(wallKey, wallGeometry(poly, y0, y1, { vBase: opts.vBase ?? 0 }));
        if (opts.walls !== false && opts.holes) for (const h of opts.holes) push(wallKey, wallGeometry(h.slice().reverse(), y0, y1, { vBase: opts.vBase ?? 0 }));
        if (opts.roof !== false && roofKey) push(roofKey, flatGeometry(poly, y1, opts.holes || []));
      },
      /** projecting band / cornice ring: footprint offset by `out` m, from y0 to y1 (+ top & bottom faces) */
      band(poly, y0, y1, k = 'wvTrim', out = 0.2) {
        const p = out ? offsetPoly(poly, out) : poly;
        push(k, wallGeometry(p, y0, y1));
        push(k, flatGeometry(p, y1, [poly]));
        push(k, flatGeometry(p, y0, [poly], true));
      },
      /** band only along one edge (u0..u1), depth `out`, height y0..y1 (box) */
      ledge(e, u0, u1, y0, y1, out, k = 'wvTrim') {
        const w = u1 - u0, [cx, cz] = at(e, (u0 + u1) / 2, out / 2);
        return B.box(w, y1 - y0, out, cx, y0, cz, e.angle, k);
      },
      /** axis box; (x, y0, z) = bottom centre; rotY like Object3D.rotation.y (local +z faces outward when rotY = e.angle) */
      box(w, h, d, x, y0, z, rotY, k) {
        const g = new THREE.BoxGeometry(w, h, d); if (rotY) g.rotateY(rotY); g.translate(x, y0 + h / 2, z);
        return push(k, g.toNonIndexed());
      },
      cyl(r0, r1, h, x, y0, z, seg, k) { const g = new THREE.CylinderGeometry(r0, r1, h, seg || 12); g.translate(x, y0 + h / 2, z); return push(k, g.toNonIndexed()); },
      flat(poly, y, k, holes = [], down = false) { return push(k, flatGeometry(poly, y, holes, down)); },
      /** vertical extrusion of open polyline as a wall (e.g. curved glass), material k, meter UVs */
      ribbonWall(pts, y0, y1, k) { return push(k, wallGeometry(pts, y0, y1, { closed: false })); },
      /** generic rooftop: boxes (mech units) placed from a list [[x,z,w,d,h,rotY], ...] at roof height y */
      roofUnits(list, y, k = 'mech') { for (const [x, z, w, d, h, r] of list) B.box(w, h, d, x, y, z, r || 0, k); },
      /** text sign quad. o: {x, y (bottom), z, rotY (facing; use e.angle), h (letter-row height m), style, off} */
      sign(text, o) {
        const r = signRect(text, o.style || 'bronze'); if (!r) return null;
        const w = o.h * r.aspect * (o.squash || 1), c = Math.cos(o.rotY || 0), s = Math.sin(o.rotY || 0);
        // local +z = (sin r, cos r) -> outward; local +x = (cos r, -sin r)
        const nx = s, nz = c, tx = c, tz = -s, off = o.off ?? 0.03;
        const x0 = o.x - tx * w / 2 + nx * off, z0 = o.z - tz * w / 2 + nz * off, x1 = o.x + tx * w / 2 + nx * off, z1 = o.z + tz * w / 2 + nz * off;
        push(r.key, quad(x0, z0, x1, z1, o.y, o.y + o.h, nx, nz, [r.u0, r.v0, r.u1, r.v1]));
        return { w };
      },
      /** merge & add to scene. Returns {meshes, drawCalls, tris} */
      flush(parent = ctx.scene) {
        const meshes = [];
        let tris = 0;
        for (const [k, list] of geo) {
          const m = addMerged(parent, list, mats.get(k) || mat(k), { name: `wv:${name}:${k}`, castShadow: !k.startsWith('signs'), receiveShadow: true });
          if (m) { meshes.push(m); tris += m.geometry.attributes.position.count / 3; }
        }
        geo.clear();
        return { meshes, drawCalls: meshes.length, tris };
      },
    };
    return B;
  }

  /** label helper with zh + teleport viewpoint (yaw in DEGREES, game convention 0 = north, 90 = west) */
  function label(o) {
    const t = o.teleport ? { x: o.teleport.x, z: o.teleport.z, yaw: ((o.teleport.yaw || 0) * Math.PI) / 180 } : undefined;
    ctx.labels.add({ kind: 'landmark', priority: 2, ...o, teleport: t });
  }

  const K = { THREE, PAL, mat, cell, builder, edges, edge, at, nearestEdge, label, footprint, offsetPoly, cleanPoly, clipHalf, orientCW, centroid, rng, CELLS: null };
  K.CELLS = presets(K);
  KITS.set(ctx, K);
  return K;
}

function quad(x0, z0, x1, z1, y0, y1, nx, nz, [uA, vA, uB, vB]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([uA, vA, uB, vA, uB, vB, uA, vA, uB, vB, uA, vB], 2));
  return g;
}

/** horizontal quad through 4 points [x,z] at height y, normal up (dir=1) or down (-1); meter UVs */
function hquad(p0, p1, p2, p3, y, dir) {
  const pts = dir > 0 ? [p0, p1, p2, p0, p2, p3] : [p0, p2, p1, p0, p3, p2];
  const pos = [], uv = [], nrm = [];
  for (const p of pts) { pos.push(p[0], y, p[1]); uv.push(p[0], p[1]); nrm.push(0, dir, 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ------------------------------------------------------------------ presets (common region cell types; agents may define their own)
function presets(K) {
  const stone = { wall: PAL.wvStone, tex: 'stone', course: 0.76, joint: 1.52 };
  return {
    stone, // spread into your own spec: { ...K.CELLS.stone, cw, ch, openings: [...] }
    /** blank wall cell of a given material look (use for solid stretches inside grids) */
    blank: (cw, ch, look = stone) => K.cell({ ...look, cw, ch }),
    /** West Village punched window: cast-stone wall, one window w x h at sill height s, dark frame, n vertical mullions */
    wvPunch: (cw, ch, w, h, s = 0.8, mv = 1) => K.cell({ ...stone, cw, ch, openings: [{ r: [(cw - w) / 2, s, (cw + w) / 2, s + h], mv, frame: PAL.mullion, glass: '#5c7487' }] }),
    /** curtain-wall glazing (WV blue glass bays) */
    curtain: (cw, ch, mv = 1, mh = [0.12]) => K.cell({ type: 'glass', cw, ch, glass: PAL.glass, frame: '#9aa3a8', frameW: 0.07, mv, mh }),
    /** red-brick punched window (1960s NEU) */
    brickPunch: (cw, ch, w, h, s = 0.9, mv = 1, brick = PAL.brickRed) => K.cell({ wall: brick, tex: 'brick', cw, ch, openings: [{ r: [(cw - w) / 2, s, (cw + w) / 2, s + h], mv, sill: { color: PAL.limestone, h: 0.1 } }] }),
  };
}
