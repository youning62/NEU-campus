// Generic renderer for far (> 1.1 km) skyline buildings: merged per facade style, window-grid textures,
// roof shapes & rooftop mechanicals, aviation light positions.
import * as THREE from 'three';
import { rng, pointInPoly } from '../../core/util.js';
import { GeoBuf, scalePoly, polyCentroidArea } from './geo.js';
import { facadeMaterial, roofMaterial, registerNight, registerGlass } from './materials.js';

const GLASS_TINTS = [0x9fb6c8, 0x8fa9bd, 0xa7bcc6, 0x9db2b4, 0x8a9fb8, 0xb3c2cc, 0x93a7a6];
const DGLASS_TINTS = [0x9aa8b8, 0x8c99a6, 0xa8b0b8, 0x7f95a8, 0x9a9c8e];
const STONE_TINTS = [0xffffff, 0xf2eadb, 0xe9e2d6, 0xfff3e0, 0xddd5c8, 0xe6dfd2, 0xd8d0c0];
const PRECAST_TINTS = [0xffffff, 0xeeeeee, 0xe0e2e4, 0xd5d8da, 0xe8e4dc];
const BRICK_TINTS = [0xffffff, 0xf0d8cc, 0xe6c2b0, 0xd9b8a8, 0xffe8dc, 0xc9a596];

function hexCol(s) {
  if (!s) return null;
  try { const c = new THREE.Color(); c.setStyle(s.trim()); return c; } catch (e) { return null; }
}

/** Style override for known downtown towers (by id or name). */
const STYLE_BY_NAME = {
  'Federal Reserve Bank of Boston': ['precast', 0xe8ecef],
  'One International Place': ['stone', 0xf0e8d8],
  'Two International Place': ['stone', 0xe0c8bc],
  'One Financial Center': ['dglass', 0xa0a8b0],
  'Bank of America Building': ['stone', 0xd6cfc4],
  'Exchange Place': ['glass', 0x93abc0],
  'State Street Financial Center': ['glass', 0x9fb8c8],
  'One Post Office Square': ['dglass', 0xb6b0a4],
  'One Federal': ['stone', 0xf2efe6],
  'Millenium Tower': ['glass', 0xa6bccb],
  'Winthrop Center': ['glass', 0xb8c8d2],
  'South Station Tower': ['glass', 0xaec2cf],
  'One Boston Place': ['dglass', 0x8a8a8a],
  '225 Franklin Street': ['dglass', 0x9fb0c0],
  'Keystone Building': ['precast', 0xe8e4d8],
  'Raffles': ['glass', 0xb0c0c8],
  'One Back Bay': ['glass', 0xa8bcc8],
  'The Ritz-Carlton Residences': ['precast', 0xe0dcd4],
};

export function classify(b, r) {
  if (b.name && STYLE_BY_NAME[b.name]) {
    const [s, c] = STYLE_BY_NAME[b.name];
    return { style: s, tint: new THREE.Color(c) };
  }
  const col = hexCol(b.col);
  const mat = (b.mat || '').toLowerCase();
  const pick = (a) => new THREE.Color(a[Math.floor(r() * a.length)]);
  if (mat === 'glass' || mat === 'mirror') return { style: col && col.getHSL({}).l < 0.4 ? 'dglass' : 'glass', tint: col && col.getHSL({}).l > 0.4 ? col.clone().lerp(new THREE.Color(0xa0b4c4), 0.6) : pick(GLASS_TINTS) };
  if (mat === 'brick') return { style: 'brick', tint: pick(BRICK_TINTS) };
  if (mat === 'stone' || mat === 'plaster' || mat === 'concrete' || mat === 'metal' || mat === 'steel') {
    return { style: mat === 'concrete' || mat === 'metal' || mat === 'steel' ? 'precast' : 'stone', tint: col ? col.clone().lerp(new THREE.Color(0xffffff), 0.3) : pick(STONE_TINTS) };
  }
  if (col) {
    const l = col.getHSL({}).l;
    if (l > 0.65) return { style: r() < 0.5 ? 'stone' : 'precast', tint: col.clone().lerp(new THREE.Color(0xffffff), 0.2) };
    if (l < 0.25) return { style: 'dglass', tint: col.clone().lerp(new THREE.Color(0xa0a8b0), 0.7) };
    return { style: 'stone', tint: col.clone().lerp(new THREE.Color(0xffffff), 0.35) };
  }
  const h = b.h, x = r();
  if (h > 90) return x < 0.42 ? { style: 'glass', tint: pick(GLASS_TINTS) } : x < 0.62 ? { style: 'dglass', tint: pick(DGLASS_TINTS) } : x < 0.82 ? { style: 'precast', tint: pick(PRECAST_TINTS) } : { style: 'stone', tint: pick(STONE_TINTS) };
  if (h > 40) return x < 0.25 ? { style: 'glass', tint: pick(GLASS_TINTS) } : x < 0.5 ? { style: 'precast', tint: pick(PRECAST_TINTS) } : x < 0.75 ? { style: 'stone', tint: pick(STONE_TINTS) } : { style: 'brick', tint: pick(BRICK_TINTS) };
  return x < 0.55 ? { style: 'brick', tint: pick(BRICK_TINTS) } : x < 0.8 ? { style: 'stone', tint: pick(STONE_TINTS) } : { style: 'precast', tint: pick(PRECAST_TINTS) };
}

/**
 * Build all far buildings that are not replaced.
 * Returns { lights: [[x,y,z],...] } candidate aviation light positions.
 */
export function buildFar(ctx, parent, { skip = new Set() } = {}) {
  const all = ctx.data.buildings.filter((b) => b.far && !skip.has(b.id) && !(b.name && skip.has(b.name)) && b.p.length >= 3);
  // OSM simple-3D: an outline that contains building:parts is not rendered itself
  const parts = all.filter((b) => b.part);
  const partCent = parts.map((b) => polyCentroidArea(b.p));
  const list = [];
  for (const b of all) {
    if (!b.part) {
      let hasPart = false;
      for (let i = 0; i < parts.length && !hasPart; i++) {
        const c = partCent[i];
        if (Math.abs(c.x - b.p[0][0]) > 400) continue;
        if (pointInPoly(c.x, c.z, b.p)) hasPart = true;
      }
      if (hasPart) continue;
    }
    list.push(b);
  }

  const bufs = {}; const buf = (k) => (bufs[k] || (bufs[k] = new GeoBuf()));
  const roofs = new GeoBuf();
  const lights = [];
  for (const b of list) {
    const r = rng(b.id);
    const { style, tint } = classify(b, r);
    extrudeOne(b, buf(style), roofs, { style, tint, r, lights });
  }
  const meshes = [];
  for (const [k, B] of Object.entries(bufs)) {
    const m = facadeMaterial(k);
    registerNight(m, 1.0);
    if (m.userData.glassy) registerGlass(m, 0.55);
    meshes.push(B.toMesh(parent, m, { name: 'skyline-far-' + k }));
  }
  meshes.push(roofs.toMesh(parent, roofMaterial(), { name: 'skyline-far-roofs' }));
  return { lights, count: list.length };
}

/** Extrude one OSM building (walls into B with facade UVs, roof shapes into `roofs`). */
export function extrudeOne(b, B, roofs, { style = 'stone', tint = new THREE.Color(1, 1, 1), r = rng(b.id), lights = null, mech = true, rhDefault = null } = {}) {
  const roofCol = new THREE.Color();
  const y0 = b.minh || 0;
  let h = b.h;
  if (b.est && b.far) h = 14 + r() * 10;
  if (h - y0 < 0.5) return;
  const c = polyCentroidArea(b.p);
  const u0 = Math.floor(r() * 40) * 1.6;
  const roofShape = (b.roof || 'flat').split(';')[0];
  let wallTop = h;
  let rh = b.rh || 0;
  const shaped = roofShape === 'pyramidal' || roofShape === 'hipped' || roofShape === 'dome' || roofShape === 'round' || roofShape === 'gabled';
  if (shaped) {
    if (!rh) rh = rhDefault || Math.min(Math.sqrt(c.area) * (roofShape === 'pyramidal' ? 0.45 : 0.3), 25);
    wallTop = Math.max(y0 + 0.5, h - rh);
    rh = h - wallTop;
  }
  B.wall(b.p, y0, wallTop, tint, { u0 });
  for (const hole of b.holes || []) B.wall(hole.slice().reverse(), y0, wallTop, tint, { u0 });
  const rc = hexCol(b.rcol);
  roofCol.set(rc || (style === 'brick' ? 0x5d5650 : 0x6c6e70)).multiplyScalar(0.85 + r() * 0.3);
  if (roofShape === 'pyramidal' || roofShape === 'hipped' || roofShape === 'gabled') {
    roofs.pyramid(b.p, wallTop, c.x, h, c.z, rc ? roofCol : roofCol.set(0x50585c));
  } else if (roofShape === 'dome' || roofShape === 'round') {
    const steps = 6;
    let prev = b.p;
    for (let i = 1; i <= steps; i++) {
      const a = (i / steps) * Math.PI / 2;
      const ring = scalePoly(b.p, Math.max(Math.cos(a), 0.02), c.x, c.z);
      roofs.loft(prev, ring, wallTop + Math.sin(((i - 1) / steps) * Math.PI / 2) * rh, wallTop + Math.sin(a) * rh, roofCol);
      prev = ring;
    }
  } else {
    roofs.flat(b.p, h, roofCol, b.holes);
    if (mech && !b.part && h > 45 && c.area > 300 && r() < 0.85) {
      const s = 0.35 + r() * 0.25, mh = 3 + r() * 5;
      const ring = scalePoly(b.p, s, c.x, c.z);
      const mc = new THREE.Color(0x8a8c8e).multiplyScalar(0.8 + r() * 0.4);
      roofs.wall(ring, h, h + mh, mc);
      roofs.flat(ring, h + mh, mc.clone().multiplyScalar(0.8));
    }
    if (h > 30) roofs.wall(b.p, h - 0.01, h + 0.9, tint.clone().multiplyScalar(style === 'brick' ? 0.55 : 0.8));
  }
  if (lights && h > 115) lights.push([c.x, h + (shaped ? 0.5 : 2), c.z, h]);
}
