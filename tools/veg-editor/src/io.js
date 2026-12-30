// campus_vegetation.json export / import (format documented in tools/veg-editor/FORMAT.md).
import { CAMPUS } from './campus.js';
import { TYPES, GEN_VERSION, sliderDefs, defaultParams, hslHex } from './veg.js';
import { ZONE_TYPES, ZONE_ORDER, touchZone, ccw, r2, setZoneSeq, polyLength } from './zones.js';

export const GENERATOR = 'campus-veg-editor 1.0';
export const LAYOUT_GENERATOR = 'campus-layout-editor 1.1 (campus-veg-editor)';
export const ORIGIN_TEXT = 'Game world origin (0,0,0) = WGS84 42.3398 N, 71.0892 W (near Cabot Center / Ell Hall, Northeastern University, Boston), '
  + 'local tangent plane in metres: +x = east, +z = south (-z = north), +y = up; ground y = 0. Identical to the game frame of src/data/osm.json / ARCHITECTURE.md.';

const r = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;

/** keep exactly the parameters that matter for a type (every slider + colour + seed + type-specific extras) */
export function cleanParams(type, p) {
  const out = {};
  for (const [k] of sliderDefs(type)) out[k] = r(Number(p[k]), 3);
  out.color = hslHex(out.hue, out.saturation, out.lightness);
  out.seed = Math.round(Number(p.seed)) >>> 0;
  if (type === 'maple') out.season = p.season === 'autumn' ? 'autumn' : 'summer';
  if (type === 'shrub') out.form = p.form === 'natural' ? 'natural' : 'round';
  if (type === 'flowers') out.flowerColor = /^#[0-9a-fA-F]{6}$/.test(p.flowerColor || '') ? p.flowerColor.toLowerCase() : '#b8434f';
  return out;
}

export function exportInstance(i) {
  return {
    id: i.id, type: i.type, presetName: i.presetName || null,
    position: { x: r(i.position.x, 2), y: r(i.position.y || 0, 2), z: r(i.position.z, 2) },
    rotationY: r(i.rotationY || 0, 4),
    params: cleanParams(i.type, i.params),
  };
}
const P2 = (q) => ({ x: r2(q[0]), z: r2(q[1]) });
export function exportZone(z) {
  const bb = z._bb;
  const o = {
    id: z.id, type: z.type, label: z.label || '', layerOrder: z.layerOrder, shape: z.shape,
    areaSqMeters: r2(z.areaSqMeters),
    bbox: { w: r2(bb.w), h: r2(bb.h), minX: r2(bb.minX), minZ: r2(bb.minZ), maxX: r2(bb.maxX), maxZ: r2(bb.maxZ) },
    polygon: z.polygon.map(P2),
  };
  if (z.shape === 'road') { o.centerline = z.centerline.map(P2); o.width = r2(z.width); o.join = z.join || 'miter'; o.cap = z.cap || 'butt'; o.lengthMeters = r2(polyLength(z.centerline)); }
  if (z.shape === 'circle') { o.center = P2(z.center); o.radius = r2(z.radius); }
  if (z.shape === 'rect') o.rect = { minX: r2(z.rect.x0), minZ: r2(z.rect.z0), maxX: r2(z.rect.x1), maxZ: r2(z.rect.z1) };
  if (z.surface) o.surface = z.surface;
  o.source = z.source || 'user';
  return o;
}
export function importZone(o) {
  if (!o || !ZONE_TYPES[o.type] || !Array.isArray(o.polygon) || o.polygon.length < 3) return null;
  const pt = (q) => [r2(Number(q.x)), r2(Number(q.z))];
  const shape = ['polygon', 'rect', 'circle', 'road'].includes(o.shape) ? o.shape : 'polygon';
  const z = { id: String(o.id || ''), type: o.type, label: o.label || '', layerOrder: Number(o.layerOrder) || 0, shape, polygon: ccw(o.polygon.map(pt)), source: o.source || 'user' };
  if (o.surface) z.surface = o.surface;
  if (shape === 'road') { if (!Array.isArray(o.centerline) || o.centerline.length < 2) z.shape = 'polygon'; else { z.centerline = o.centerline.map(pt); z.width = r2(Number(o.width) || 3); z.join = o.join === 'round' ? 'round' : 'miter'; z.cap = o.cap === 'square' ? 'square' : 'butt'; } }
  if (shape === 'circle') { if (!o.center || !(o.radius > 0)) z.shape = 'polygon'; else { z.center = pt(o.center); z.radius = r2(Number(o.radius)); } }
  if (shape === 'rect') {
    const R = o.rect || (() => { const xs = z.polygon.map((q) => q[0]), zs = z.polygon.map((q) => q[1]); return { minX: Math.min(...xs), minZ: Math.min(...zs), maxX: Math.max(...xs), maxZ: Math.max(...zs) }; })();
    z.rect = { x0: r2(R.minX), z0: r2(R.minZ), x1: r2(R.maxX), z1: r2(R.maxZ) };
  }
  return touchZone(z);
}

export function buildLayout(state) {
  const base = buildExport(state);
  const zc = {}; for (const t of ZONE_ORDER) { const n = state.zones.filter((z) => z.type === t).length; if (n) zc[t] = n; }
  const md = { ...base.metadata, generator: LAYOUT_GENERATOR, totalCount: base.instances.length + state.zones.length,
    counts: { zones: state.zones.length, vegetation: base.instances.length, presets: base.presets.length, zonesByType: zc, vegetationByType: base.metadata.countsByType },
    zoneWinding: 'polygon vertices counter-clockwise seen from above (+Y normal): sum(x[i]*z[i+1] - x[i+1]*z[i]) < 0',
    zoneOverlap: 'higher layerOrder is drawn on top / wins where zones overlap' };
  delete md.countsByType;
  const zones = state.zones.slice().sort((a, b) => a.layerOrder - b.layerOrder).map(exportZone);
  return { metadata: md, presets: base.presets, zones, vegetation: base.instances };
}

export function buildExport(state) {
  const B = CAMPUS.bounds;
  const counts = {};
  for (const t of Object.keys(TYPES)) { const n = state.instances.filter((i) => i.type === t).length; if (n) counts[t] = n; }
  const bi = state.baseImage;
  return {
    metadata: {
      coordinateSystem: 'right-handed-y-up',
      unit: 'meters',
      origin: ORIGIN_TEXT,
      originLatLon: { lat: CAMPUS.origin.lat, lon: CAMPUS.origin.lon },
      axes: { x: 'east', y: 'up', z: 'south' },
      rotationConvention: 'rotationY = radians about +Y (three.js Object3D.rotation.y; positive = counter-clockwise seen from above). The plant\'s forward axis is local -Z, so rotationY = 0 faces north; a hedge\'s length runs along local X.',
      mapSize: { width: B.x1 - B.x0, height: B.z1 - B.z0 },
      mapBounds: { minX: B.x0, maxX: B.x1, minZ: B.z0, maxZ: B.z1 },
      totalCount: state.instances.length,
      countsByType: counts,
      generator: GENERATOR,
      generatorVersion: GEN_VERSION,
      createdAt: new Date().toISOString(),
      baseImage: bi.img ? { name: bi.name, width: r(bi.width, 2), height: r(bi.height, 2), centerX: r(bi.cx, 2), centerZ: r(bi.cz, 2), rotationDeg: r(bi.rot, 2), opacity: r(bi.opacity, 2) } : null,
    },
    presets: state.presets.map((p) => ({ name: p.name, type: p.type, params: cleanParams(p.type, p.params) })),
    instances: state.instances.map(exportInstance),
  };
}

export function download(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** parse + validate; returns { instances, presets, metadata, warnings } */
export function parseImport(text) {
  const d = JSON.parse(text);
  const warnings = [];
  const veg = Array.isArray(d?.vegetation) ? d.vegetation : Array.isArray(d?.instances) ? d.instances : null;
  if (!veg && !Array.isArray(d?.zones)) throw new Error('缺少 vegetation / instances / zones 数组');
  const instances = [];
  for (const it of veg || []) {
    if (!TYPES[it.type]) { warnings.push(`未知类型 ${it.type}，已跳过`); continue; }
    const x = Number(it.position?.x), z = Number(it.position?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) { warnings.push(`实例 ${it.id} 坐标无效，已跳过`); continue; }
    const params = cleanParams(it.type, { ...defaultParams(it.type, 1), ...(it.params || {}) });
    instances.push({ id: String(it.id || ''), type: it.type, presetName: it.presetName || null, position: { x, y: Number(it.position.y) || 0, z }, rotationY: Number(it.rotationY) || 0, params });
  }
  const presets = [];
  for (const p of d.presets || []) {
    if (!p || !TYPES[p.type] || !p.name) continue;
    presets.push({ name: String(p.name), type: p.type, params: cleanParams(p.type, { ...defaultParams(p.type, 1), ...(p.params || {}) }) });
  }
  let zones = null;
  if (Array.isArray(d.zones)) {
    zones = []; const seen = new Set(); let k = 0;
    for (const o of d.zones) { const z = importZone(o); if (!z) { warnings.push(`区域 ${o?.id} 无效，已跳过`); continue; } if (!z.id || seen.has(z.id)) z.id = 'zone_imp_' + (++k); seen.add(z.id); zones.push(z); }
    setZoneSeq(1 + Math.max(0, ...zones.map((z) => Number((z.id.match(/^zone_(\d+)$/) || [0, 0])[1]) || 0)));
  }
  return { instances, presets, zones, metadata: d.metadata || {}, warnings, format: Array.isArray(d.zones) || Array.isArray(d.vegetation) ? 'layout' : 'vegetation' };
}
