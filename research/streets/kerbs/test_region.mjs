// Node check of the region pass: splice every ground layer at CM exactly as ground.js does, time it, and verify that
// (1) every baseline triangle not touching CM survives bit-identical, (2) areas add up, (3) markings see the region.
// usage: node test_region.mjs <rbdir>
import fs from 'fs';
import path from 'path';
import os from 'os';
import { pathToFileURL } from 'url';
const RB = path.resolve(process.argv[2]);
const SCR = fs.mkdtempSync(path.join(os.tmpdir(), 'treg-'));
const esbuild = await import(pathToFileURL(path.join(RB, 'node_modules/esbuild/lib/main.js')).href);
const entry = path.join(SCR, 'entry_treg.mjs');
fs.writeFileSync(entry, `export { planGround } from '${RB}/src/world/ground/plan.js';\nexport { planMarkings } from '${RB}/src/world/ground/markings/plan2d.js';\nexport { patchData } from '${RB}/src/world/ground/greenery.js';\nexport * as GR from '${RB}/src/world/ground/region.js';\nexport * as THREE from 'three';\n`);
const outB = path.join(SCR, `bundle_treg_${process.pid}.mjs`);
await esbuild.build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: outB, loader: { '.json': 'json' }, logLevel: 'warning', nodePaths: [path.join(RB, 'node_modules')] });
const M = await import(pathToFileURL(outB).href);
fs.rmSync(SCR, { recursive: true, force: true });
const { THREE, GR } = M;
const data = JSON.parse(fs.readFileSync(path.join(RB, 'src/data/osm.json'), 'utf8'));
const hidesAreas = [{ k: 'leisure=garden', near: [-205.5, 343.3], r: 4 }];
const areas = data.areas.filter((a) => !hidesAreas.some((h) => { if (h.k && a.k !== h.k) return false; const n = a.p.length, cx = a.p.reduce((s, q) => s + q[0], 0) / n, cz = a.p.reduce((s, q) => s + q[1], 0) / n; return Math.hypot(cx - h.near[0], cz - h.near[1]) < (h.r || 30); }));
const d2 = { ...data, areas };
const plan = M.planGround(M.patchData(d2), { log: () => {} });
let t0 = Date.now();
const R = GR.prepare();
console.log('prepare ms', Date.now() - t0, R ? 'ok' : 'FAILED');
const Y = { grass: 0.01, road: 0.02, parking: 0.02, path: 0.05, sidewalk: 0.15 };
const flatGeo = (list, y) => {
  const pos = [], uv = [], nrm = [];
  for (const ex of list) {
    const outer = ex.outer.map(([x, z]) => new THREE.Vector2(x, z)); if (outer.length < 3) continue;
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    const holes = ex.holes.filter((h) => h.length >= 3).map((h) => { const v = h.map(([x, z]) => new THREE.Vector2(x, z)); if (!THREE.ShapeUtils.isClockWise(v)) v.reverse(); return v; });
    let tris; try { tris = THREE.ShapeUtils.triangulateShape(outer, holes); } catch (e) { continue; }
    const all = outer.concat(...holes);
    for (const t of tris) for (const i of [t[0], t[2], t[1]]) { const p = all[i]; pos.push(p.x, y, p.y); uv.push(p.x, -p.y); nrm.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
const triArea = (P, i) => { const ax = P[i], az = P[i + 2], bx = P[i + 3], bz = P[i + 5], cx = P[i + 6], cz = P[i + 8]; return Math.abs((bx - ax) * (cz - az) - (bz - az) * (cx - ax)) / 2; };
const key = (P, i) => Array.from(P.slice(i, i + 9)).map((v) => v.toFixed(4)).join(',');
const LAY = [['grass', 'grass', Y.grass], ['dirt', 'dirt', Y.grass], ['parking', 'parking', Y.parking], ['road', 'road', Y.road], ['path', 'path', Y.path], ['plaza', 'plaza', Y.path], ['sidewalk', 'brick', Y.sidewalk], ['yard', 'yard', Y.sidewalk], ['sidewalkConc', 'conc', Y.sidewalk]];
let totalMs = 0;
for (const [k, rk, y] of LAY) {
  const g = flatGeo(plan[k] || [], y); const mesh = new THREE.Mesh(g);
  const P0 = g.attributes.position.array.slice();
  const a = R.flatArrays(R.flat[rk], y);
  if (rk === 'brick' || rk === 'conc') { const s = R.solidArrays(rk); a.pos.push(...s.pos); a.nrm.push(...s.nrm); a.uv.push(...s.uv); }
  t0 = Date.now();
  GR.spliceMesh(R, mesh, a.pos.length ? { 0: a } : null);
  const ms = Date.now() - t0; totalMs += ms;
  const P1 = mesh.geometry.attributes.position.array;
  // untouched triangles: every baseline triangle whose bbox misses all CM cells must be present verbatim
  const after = new Set(); for (let i = 0; i < P1.length; i += 9) after.add(key(P1, i));
  let kept = 0, missing = 0, A0 = 0, A1 = 0, Areg = 0;
  for (let i = 0; i < P0.length; i += 9) {
    A0 += triArea(P0, i);
    const r = R.clipTri(P0[i], P0[i + 2], P0[i + 3], P0[i + 5], P0[i + 6], P0[i + 8]);
    if (r === null) { if (after.has(key(P0, i))) kept++; else missing++; }
  }
  for (let i = 0; i < P1.length; i += 9) A1 += triArea(P1, i);
  for (let i = 0; i < a.pos.length; i += 9) Areg += triArea(a.pos, i);
  console.log(`${k.padEnd(13)} tris ${P0.length / 9} -> ${P1.length / 9}  ${ms} ms  untouched kept ${kept} missing ${missing}  area ${A0.toFixed(0)} -> ${A1.toFixed(0)} (region ${Areg.toFixed(0)})`);
}
console.log('splice total ms', totalMs);
// walls: clipSeg on every raised ring edge
t0 = Date.now(); let edges = 0, cut = 0, pieces = 0;
for (const e of plan.raisedRings) for (const ring of e.rings) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; edges++; const p = R.clipSeg(a[0], a[1], b[0], b[1]); if (p) { cut++; pieces += p.length; } }
console.log('raised ring edges', edges, 'cut', cut, 'pieces kept', pieces, (Date.now() - t0) + ' ms');
plan.region = R;
const mk = M.planMarkings(d2, plan);
console.log('markings: crossings', mk.stats.crossings, 'pads', mk.pads.length, 'yellow', mk.yellow.length, 'region pads', R.pads.length, 'walk box', R.walkBox.map((v) => v.toFixed(1)).join(','));
for (const [x, z] of [[-150.4, 167.9], [-149.0, 168.2], [-148.5, 168.2], [-147.5, 168.2], [-144, 168.2], [-56, 200], [-38.4, 303.2], [-34, 303.2], [-155.9, 201]]) console.log('  heightAt', x, z, R.heightAt(x, z), 'inCM', R.inCM(x, z));

// layerAt: sample points (pit notches, Field St bed, ramps, road, outside CM, flush pit, island, kerb tops)
for (const [x, z, lab] of [[-152.13, 149.96, '20122 notch'], [-185, 224.5, 'Field St bed'], [-182, 221.0, 'Field St bed S'], [-69.64, 126.52, 'z128 ramp'], [-69.2, 127.64, 'old z128 ramp'], [-60, 150, 'Forsyth road'],
  [-56, 200, 'outside CM'], [-98.0, 38.8, 'flush pit'], [-160.08, 188.74, '19725 pit'], [-345.4, 318.5, 'Ruggles notch'], [-151.9, 161.6, 'mulch pit'], [-67.97, 128.77, 'BPRD tree z128'], [-155.15, 255.46, 'leon254 W ramp'], [-153.67, 223.78, 'post in asphalt']]) {
  const r = R.layerAt(x, z);
  console.log('  layerAt', lab.padEnd(16), x, z, r ? `${r.kind} ${r.layer} ${r.tag} y ${r.y.toFixed(3)} wall ${r.wall === null ? '-' : r.wall.toFixed(2)}` : 'null');
}
{ // kerb tops: every wall with a top strip, 11 cm in from its midpoint on the raised side, must read kerb at the wall's height
  let n = 0, ok = 0, bad = [];
  for (const w of R.walls) { const [ax, az, ay, bx, bz, by, , top] = w, L = Math.hypot(bx - ax, bz - az); if (!(top > 0) || L < 0.3) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = (bz - az) / L, nz = -(bx - ax) / L; const r = R.layerAt(mx - nx * 0.11, mz - nz * 0.11); n++;
    if (r && r.kind === 'kerb' && Math.abs(r.y - (ay + by) / 2) < 1e-6) ok++; else if (bad.length < 3) bad.push([mx.toFixed(2), mz.toFixed(2), r && r.kind]); }
  console.log('  kerb-top probe', ok, '/', n, bad.length ? 'bad ' + JSON.stringify(bad) : '');
  let m = 0, lo = 0; // and 11 cm out on the low side: never kerb
  for (const w of R.walls) { const [ax, az, , bx, bz, , , top] = w, L = Math.hypot(bx - ax, bz - az); if (!(top > 0) || L < 0.3) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = (bz - az) / L, nz = -(bx - ax) / L; const r = R.layerAt(mx + nx * 0.11, mz + nz * 0.11); m++; if (!r || r.kind !== 'kerb') lo++; }
  console.log('  low side probe (not kerb)', lo, '/', m);
  let t0_ = Date.now(), q = 0; for (let i = 0; i < 200000; i++) { R.layerAt(-360 + Math.random() * 340, 20 + Math.random() * 370); q++; }
  console.log('  layerAt', q, 'random queries', Date.now() - t0_, 'ms');
}
