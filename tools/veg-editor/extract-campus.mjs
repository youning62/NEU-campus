// Bake a simplified, read-only 2D extract of the game's campus data into src/campus_data.json.
// Sources (read only): src/data/osm.json (+ the same stale-area patch the game ground applies, src/world/ground/greenery.js),
// src/world/streetscape/greenery/data.js (game street trees: BPRD inventory + LiDAR crowns).
// Run from the repo root:  node tools/veg-editor/extract-campus.mjs
// Output coordinates: game world metres (x = east, z = south, y = up; origin 42.3398 N, 71.0892 W), stored as integers in
// decimetres (value / 10 = metres), polygons as flat [x0, z0, x1, z1, ...] open rings.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const osm = JSON.parse(fs.readFileSync(path.join(root, 'src/data/osm.json'), 'utf8'));
const log = console.log; console.log = () => {};
const { patchData } = await import(path.join(root, 'src/world/ground/greenery.js'));
const data = patchData(osm);
console.log = log;
const { TREES, LIDAR } = await import(path.join(root, 'src/world/streetscape/greenery/data.js'));

const B = { x0: -950, x1: 750, z0: -750, z1: 750 };
const inB = (p) => p[0] > B.x0 && p[0] < B.x1 && p[1] > B.z0 && p[1] < B.z1;
const anyIn = (pts) => pts.some(inB);

function dp(pts, tol, closed) {
  if (pts.length <= 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = -1, mi = -1;
    const [ax, az] = pts[a], [bx, bz] = pts[b]; const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  const out = pts.filter((_, i) => keep[i]);
  return closed && out.length < 3 ? pts : out;
}
const enc = (pts) => pts.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]);
const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return Math.abs(s / 2); };

const out = { v: 1, bounds: B, origin: { lat: osm.origin[0], lon: osm.origin[1] }, buildings: [], areas: {}, roads: [], paths: [], rails: [], trees: [] };

for (const b of data.buildings) {
  if (b.far || !anyIn(b.p) || b.part) continue;
  if (area(b.p) < 6) continue;
  const p = dp(b.p, 0.5, true);
  out.buildings.push([Math.round((b.h || 10) * 10) / 10, enc(p), b.name || '']);
}
const CAT = {
  lawn: ['landuse=grass', 'leisure=park', 'leisure=garden', 'landuse=recreation_ground', 'leisure=common', 'landuse=village_green', 'natural=grass', 'natural=grassland', 'leisure=dog_park', 'landuse=meadow'],
  bed: ['landuse=flowerbed', 'landuse=allotments', 'natural=scrub'],
  wood: ['landuse=forest', 'natural=wood', 'natural=wetland'],
  pitch: ['leisure=pitch', 'leisure=track', 'leisure=stadium', 'leisure=playground'],
  water: ['natural=water'],
  parking: ['amenity=parking'],
  plaza: ['highway=pedestrian', 'man_made=courtyard', 'leisure=outdoor_seating'],
};
const k2c = {}; for (const [c, ks] of Object.entries(CAT)) for (const k of ks) k2c[k] = c;
for (const c of Object.keys(CAT)) out.areas[c] = [];
for (const a of data.areas) {
  const c = k2c[a.k]; if (!c || !anyIn(a.p)) continue;
  const holes = (a.holes || []).map((h) => enc(dp(h, 0.5, true)));
  const e = [enc(dp(a.p, 0.5, true)), holes];
  if (a.surf) e.push(a.surf);
  out.areas[c].push(e);
}
const VEH = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
for (const r of data.roads) {
  if (r.tunnel === 'yes' || !anyIn(r.p)) continue;
  const p = enc(dp(r.p, 0.4, false));
  if (VEH.has(r.t)) out.roads.push([Math.round((r.w || 8) * 10) / 10, p]);
  else out.paths.push([Math.round(Math.min(r.w || 2.5, 6) * 10) / 10, p, r.surf || '']);
}
for (const r of data.rails) if (r.tunnel !== 'yes' && r.t !== 'platform' && anyIn(r.p)) out.rails.push(enc(dp(r.p, 0.5, false)));
for (let i = 0; i < TREES.length; i += 7) {
  const x = TREES[i], z = TREES[i + 1], cd = TREES[i + 6];
  if (inB([x / 10, z / 10])) out.trees.push(x, z, cd || 60);
}
for (let i = 0; i < LIDAR.length; i += 4) {
  const x = LIDAR[i], z = LIDAR[i + 1];
  if (LIDAR[i + 3] >= 50 && inB([x / 10, z / 10])) out.trees.push(x, z, LIDAR[i + 3]);
}
const js = JSON.stringify(out);
fs.writeFileSync(path.join(here, 'src/campus_data.json'), js);
console.log('campus_data.json', (js.length / 1024).toFixed(0), 'KB', 'buildings', out.buildings.length, 'roads', out.roads.length, 'paths', out.paths.length,
  Object.entries(out.areas).map(([k, v]) => `${k} ${v.length}`).join(', '), 'trees', out.trees.length / 3);
