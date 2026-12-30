// Baked campus base map (tools/veg-editor/extract-campus.mjs -> campus_data.json): decoding, Path2D layers, plantable test.
// Game world frame: metres, x = east, z = south (-z = north), y = up, origin 42.3398 N 71.0892 W.
import RAW from './campus_data.json';

const dec = (flat) => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i] / 10, flat[i + 1] / 10]); return p; };

export const CAMPUS = (() => {
  const c = { bounds: RAW.bounds, origin: RAW.origin };
  c.buildings = RAW.buildings.map(([h, p, name]) => ({ h, p: dec(p), name }));
  c.areas = {};
  for (const [k, list] of Object.entries(RAW.areas)) c.areas[k] = list.map((a) => ({ p: dec(a[0]), holes: (a[1] || []).map(dec), surf: a[2] || '' }));
  c.roads = RAW.roads.map(([w, p]) => ({ w, p: dec(p) }));
  c.paths = RAW.paths.map(([w, p, surf]) => ({ w, p: dec(p), surf: surf || '' }));
  c.rails = RAW.rails.map(dec);
  c.trees = [];
  for (let i = 0; i < RAW.trees.length; i += 3) c.trees.push({ x: RAW.trees[i] / 10, z: RAW.trees[i + 1] / 10, r: RAW.trees[i + 2] / 20 });
  return c;
})();

export const PLANTABLE_KINDS = ['lawn', 'bed', 'wood'];

function ringPath(path, p) { path.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) path.lineTo(p[i][0], p[i][1]); path.closePath(); }

let paths = null;
/** Path2D per layer in world coordinates (x, z) */
export function getPaths() {
  if (paths) return paths;
  paths = { areas: {}, roads: new Map(), paths: new Map() };
  for (const [k, list] of Object.entries(CAMPUS.areas)) {
    const P = new Path2D();
    for (const a of list) { ringPath(P, a.p); for (const h of a.holes) ringPath(P, h); }
    paths.areas[k] = P;
  }
  const B = new Path2D(); for (const b of CAMPUS.buildings) ringPath(B, b.p); paths.buildings = B;
  const line = (map, list) => {
    for (const r of list) {
      const w = Math.max(1, Math.round(r.w * 2) / 2);
      if (!map.has(w)) map.set(w, new Path2D());
      const P = map.get(w); P.moveTo(r.p[0][0], r.p[0][1]); for (let i = 1; i < r.p.length; i++) P.lineTo(r.p[i][0], r.p[i][1]);
    }
  };
  line(paths.roads, CAMPUS.roads); line(paths.paths, CAMPUS.paths);
  const R = new Path2D(); for (const p of CAMPUS.rails) { R.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) R.lineTo(p[i][0], p[i][1]); } paths.rails = R;
  return paths;
}

function pip(p, x, z) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0], zi = p[i][1], xj = p[j][0], zj = p[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
const bbox = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };

// uniform grid index (50 m cells) over plantable polygons and buildings
const CELL = 50;
let grid = null;
function buildGrid() {
  grid = new Map();
  const add = (item) => {
    const [a, b, c, d] = item.bb;
    for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) {
      const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(item);
    }
  };
  for (const k of PLANTABLE_KINDS) for (const a of CAMPUS.areas[k]) add({ kind: 'green', a, bb: bbox(a.p) });
  for (const b of CAMPUS.buildings) add({ kind: 'bld', a: b, bb: bbox(b.p) });
  for (const k of ['water', 'parking', 'pitch']) for (const a of CAMPUS.areas[k]) add({ kind: 'hard', a, bb: bbox(a.p) });
}

/** -> { ok: bool, why: string } plantable = inside a lawn / bed / wood polygon and not inside a building */
export function plantableAt(x, z) {
  if (!grid) buildGrid();
  const list = grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [];
  let green = false, bld = false, hard = '';
  for (const it of list) {
    const [a, b, c, d] = it.bb; if (x < a || x > c || z < b || z > d) continue;
    if (!pip(it.a.p, x, z)) continue;
    if (it.kind === 'bld') bld = true;
    else if (it.kind === 'hard') hard = hard || 'hard';
    else if (!(it.a.holes || []).some((h) => pip(h, x, z))) green = true;
  }
  if (bld) return { ok: false, why: '建筑内' };
  if (green) return { ok: true, why: '' };
  return { ok: false, why: hard ? '硬质场地 / 水面' : '非绿地' };
}

/** nearest named building (for status text) */
export function buildingAt(x, z) {
  if (!grid) buildGrid();
  for (const it of grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) if (it.kind === 'bld' && pip(it.a.p, x, z)) return it.a;
  return null;
}

/** sample random plantable points (used by the self-test) */
export function lawnCentroids() {
  return CAMPUS.areas.lawn.map((a) => { const [x0, z0, x1, z1] = bbox(a.p); return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: z1 - z0 }; });
}
