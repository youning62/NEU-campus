// Streetscape: trees, street lamps, benches, bins, bike racks, Bluebikes, hydrants, meters, news boxes, bollards,
// street-name signs, traffic & ped signals, stop signs, utility boxes. Everything is instanced / merged.
import * as THREE from 'three';
import { rng, hashStr, canvasTexture, mergeGeometries } from '../core/util.js';
import { createGeo, walkLine, segDist, MAJOR } from './streetscape/geo.js';
import { Mesher } from './streetscape/mesher.js';
import * as P from './streetscape/props.js';
import { buildSpecies, leafCardTexture, leafMottleTexture, grateTexture, SPECIES } from './streetscape/trees.js';
import { Banded } from './streetscape/inst.js';
import { nameAtlas, bladeGeometry, stopTexture, signalPole } from './streetscape/signs.js';
import { SUBS } from './streetscape/_sub.js';

export const replaces = [];

const R_DENSE = 800, R_MAX = 1600;
const SW_Y = 0.15; // sidewalk top
const COBRA_STREETS = new Set(['Huntington Avenue', 'Massachusetts Avenue', 'Columbus Avenue', 'Tremont Street', 'Melnea Cass Boulevard', 'Ruggles Street', 'Boylston Street', 'Brookline Avenue', 'Westland Avenue']);
const METER_STREETS = new Set(['Huntington Avenue', 'Massachusetts Avenue', 'Saint Stephen Street', 'Gainsborough Street', 'Hemenway Street', 'Westland Avenue', 'Symphony Road', 'Saint Botolph Street', 'Forsyth Street', 'Tremont Street', 'Columbus Avenue', 'Opera Place', 'Burbank Street', 'Edgerly Road', 'Hemenway', 'Boylston Street']);
const SIGNALS = [
  ['Huntington Avenue', 'Forsyth Street'], ['Huntington Avenue', 'Gainsborough Street'], ['Huntington Avenue', 'Massachusetts Avenue'],
  ['Massachusetts Avenue', 'Columbus Avenue'], ['Forsyth Street', 'Hemenway Street'], ['Ruggles Street', 'Huntington Avenue'],
  ['Huntington Avenue', 'Opera Place'], ['Massachusetts Avenue', 'Westland Avenue'], ['Massachusetts Avenue', 'Tremont Street'],
  ['Columbus Avenue', 'Ruggles Street'], ['Massachusetts Avenue', 'Saint Botolph Street'], ['Huntington Avenue', 'Parker Street'],
];
const TREE_STREETS = new Set(['Huntington Avenue', 'Massachusetts Avenue', 'Forsyth Street', 'Saint Stephen Street', 'Gainsborough Street', 'Hemenway Street', 'Columbus Avenue', 'Leon Street', 'Ruggles Street', 'Tremont Street', 'Westland Avenue', 'Opera Place', 'Greenleaf Street', 'Parker Street', 'Fenway']);
const PARK_KINDS = new Set(['landuse=grass', 'leisure=park', 'leisure=garden', 'leisure=common', 'landuse=recreation_ground', 'landuse=village_green']);
const NO_TREE_KINDS = new Set(['leisure=pitch', 'leisure=playground', 'natural=water', 'amenity=parking', 'leisure=track', 'natural=sand', 'leisure=bleachers', 'landuse=construction', 'amenity=parking_space', 'highway=pedestrian', 'leisure=outdoor_seating', 'landuse=railway', 'man_made=bridge', 'natural=wetland', 'amenity=shelter']);

export async function build(ctx) {
  const t0 = performance.now();
  const { scene } = ctx;
  const geo = createGeo(ctx);
  const rand = rng(20240611);
  const dist0 = (x, z) => Math.hypot(x, z);
  const keepByDist = (x, z, far = 0.45) => { const d = dist0(x, z); if (d > R_MAX) return false; if (d < R_DENSE) return true; return rand() < far * (1 - (d - R_DENSE) / (R_MAX - R_DENSE) * 0.5); };

  const items = {
    acorn: [], cobra: [], bench: [], bin: [], rack: [], bluebike: [], hydrant: [], meter: [], news: [], bollard: [], ubox: [], grate: [],
  };
  const trees = { maple: [], oak: [], locust: [], linden: [], conifer: [] };
  const lampHeads = []; // {x,y,z} light positions
  const colliders = [];
  const circ = (x, z, r, h = 3) => colliders.push(['c', x, z, r, h]);
  const boxC = (x, z, w, d, ry, h = 1.2) => colliders.push(['b', x, z, w, d, ry, h]);

  // helpers
  const onPark = (x, z) => geo.areasAt(x, z).some((a) => PARK_KINDS.has(a.k));
  const badArea = (x, z) => geo.areasAt(x, z).some((a) => NO_TREE_KINDS.has(a.k));
  const crossClear = (x, z) => geo.footClear(x, z, ['crossing'], 8);
  // Round 2 site modules (e.g. core/site-*) register designed plazas/lawns here; no random scatter inside them.
  const keepOut = (ctx.siteKeepOut || []).map((p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return { p, a, b, c, d }; });
  const inKeepOut = (x, z) => keepOut.some((k) => x >= k.a && x <= k.c && z >= k.b && z <= k.d && geo.pip(x, z, k.p));
  // RULE: no streetscape scatter (legacy or sub-module) inside ctx.siteKeepOut. Every placement goes through geo.free/okProp.
  { const free0 = geo.free.bind(geo); geo.free = (x, z, r) => !inKeepOut(x, z) && free0(x, z, r); }
  /** generic test for a small prop standing at (x,z) */
  function okProp(x, z, r, { road = 0.35, wall = 0.8, rail = 2.5, cross = 1.5, service = true } = {}) {
    if (geo.roadClear(x, z, { service }) < road) return false;
    if (geo.railClear(x, z) < rail) return false;
    if (geo.inBuilding(x, z, wall)) return false;
    if (cross > 0 && crossClear(x, z) < cross) return false;
    return geo.free(x, z, r);
  }
  // ------------------------------------------------------------------ curb-side samples (shared with sub-modules)
  // sidewalk-mapped streets first, then road offsets for streets without mapped sidewalks
  const sideSamples = []; // curb-side samples along streets: {x,z (curb + 0.7 m), ex,ez (curb edge), nx,nz (toward road), ux,uz, r, sw}
  for (const r of geo.vehRoads) {
    if (r.t === 'service' || r.t.startsWith('motorway') || r.bridge) continue;
    if (!r.p.some(([x, z]) => dist0(x, z) < R_MAX)) continue;
    walkLine(r.p, 3, rand, (x, z, ux, uz) => {
      for (const side of [1, -1]) {
        const sw = side > 0 ? r._swR : r._swL; if (!sw) continue;
        const edge = side > 0 ? r._right : r._left;
        const nx = -uz * side, nz = ux * side; // outward (right side = (-uz, ux))
        sideSamples.push({ x: x + nx * (edge + 0.7), z: z + nz * (edge + 0.7), ex: x + nx * edge, ez: z + nz * edge, nx: -nx, nz: -nz, ux, uz, r, sw, hw: edge });
      }
    }, { jitter: 0 });
  }
  const furnMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.15 });

  // ------------------------------------------------------------------ sub-modules (streetscape/_sub.js)
  // Each sub-module may place its own props first and switch off legacy sections via `disables`:
  // 'signals' 'osmTrees' 'osmLamps' 'streetLamps' 'streetTrees' 'parkTrees' 'campusTrees' 'hydrants' 'bins' 'meters'
  // 'news' 'ubox' 'pathTrees' 'pathLamps' 'benches' 'pathBins' 'bollards' 'racks' 'bluebikes' 'nameSigns' 'stopSigns' 'grates'
  const OFF = new Set(SUBS.flatMap((m) => m.disables || []));
  const S = {
    geo, rand, SW_Y, R_MAX, R_DENSE, sideSamples, furnMat, keepByDist, okProp, inKeepOut, crossClear, onPark, badArea,
    circ, boxC, lampGrid, treeOcc, benchGrid, binGrid, rackGrid, hydGrid, meterGrid,
    /** register a light source for night halos + the 4 nearest real point lights (kind 0 acorn, 1 cobra) */
    addLampHead: (x, y, z, kind = 0) => lampHeads.push({ x, y, z, kind }),
    /** register a signalised junction so legacy trees/props keep clear: r = radius */
    addSignalSpot: (x, z, r) => signalSpots.push({ x, z, r }),
    signalSpots: null, updaters: null, // filled below (signalSpots array, LOD band updaters)
    OFF,
  };
  const signalSpots = [];
  S.signalSpots = signalSpots;
  const updaters = [];
  S.updaters = updaters;
  for (const m of SUBS) {
    const ts = performance.now();
    try { await m.build(ctx, S); } catch (e) { console.error(`[streetscape/${m.name}]`, e); }
    console.log(`[module streetscape/${m.name}] ${(performance.now() - ts).toFixed(0)} ms`);
  }

  // ------------------------------------------------------------------ traffic signals
  const sigM = new Mesher(), lensM = new Mesher();
  if (!OFF.has('signals')) {
    const byName = new Map();
    for (const r of geo.vehRoads) if (r.name && r.t !== 'service') { if (!byName.has(r.name)) byName.set(r.name, []); byName.get(r.name).push(r); }
    const segs = (n) => (byName.get(n) || []).flatMap((r) => r.p.slice(1).map((p, i) => ({ a: r.p[i], b: p, r })));
    for (const [A, B] of SIGNALS) {
      const sa = segs(A), sb = segs(B);
      const hits = [];
      for (const s1 of sa) for (const s2 of sb) {
        const h = segX(s1.a, s1.b, s2.a, s2.b);
        if (h && dist0(h[0], h[1]) < 2500) hits.push({ x: h[0], z: h[1], s1, s2 });
      }
      if (!hits.length) continue;
      // cluster: take the hit closest to campus, then average hits within 40 m of it
      hits.sort((p, q) => dist0(p.x, p.z) - dist0(q.x, q.z));
      const cl = hits.filter((h) => Math.hypot(h.x - hits[0].x, h.z - hits[0].z) < 45);
      const cx = cl.reduce((s, h) => s + h.x, 0) / cl.length, cz = cl.reduce((s, h) => s + h.z, 0) / cl.length;
      const dirOf = (s) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], L = Math.hypot(dx, dz); return [dx / L, dz / L]; };
      const uA = dirOf(cl[0].s1); let uB = dirOf(cl[0].s2);
      const nA = [-uA[1], uA[0]], nB = [-uB[1], uB[0]];
      // clearance from centre to outer carriageway edge of each road (handles split carriageways)
      let clrA = 0, clrB = 0;
      for (const h of cl) {
        clrA = Math.max(clrA, Math.abs((h.x - cx) * nA[0] + (h.z - cz) * nA[1]) + h.s1.r._hw);
        clrB = Math.max(clrB, Math.abs((h.x - cx) * nB[0] + (h.z - cz) * nB[1]) + h.s2.r._hw);
      }
      const sin = Math.max(0.4, Math.abs(uA[0] * uB[1] - uA[1] * uB[0]));
      signalSpots.push({ x: cx, z: cz, r: Math.max(clrA, clrB) + 8 });
      let k = 0;
      for (const a of [1, -1]) for (const b of [1, -1]) {
        k++;
        const off = 1.0;
        let px = cx + uA[0] * a * (clrB + off) / sin + uB[0] * b * (clrA + off) / sin;
        let pz = cz + uA[1] * a * (clrB + off) / sin + uB[1] * b * (clrA + off) / sin;
        // nudge out of buildings / roads
        let ok = false;
        for (let tries = 0; tries < 6; tries++) {
          if (!geo.inBuilding(px, pz, 0.6) && geo.roadClear(px, pz, { service: false }) > 0.3) { ok = true; break; }
          if (geo.roadClear(px, pz, { service: false }) <= 0.3) { px += (px - cx) / Math.hypot(px - cx, pz - cz) * 0.8; pz += (pz - cz) / Math.hypot(px - cx, pz - cz) * 0.8; }
          else { px -= (px - cx) / Math.hypot(px - cx, pz - cz) * 0.8; pz -= (pz - cz) / Math.hypot(px - cx, pz - cz) * 0.8; }
        }
        if (!ok) continue;
        // mast arm on two diagonal corners: arm spans road A (from side b toward -b), heads face +a*uA
        const diag = a === b;
        const armDir = diag ? [-uB[0] * b, -uB[1] * b] : [-uA[0] * a, -uA[1] * a];
        const faceDir = diag ? [uA[0] * a, uA[1] * a] : [uB[0] * b, uB[1] * b];
        const armClr = diag ? clrA : clrB;
        const armLen = Math.min(11, Math.max(4, armClr * (cl.length > 1 ? 0.75 : 1.1)));
        const heads = armLen > 7 ? [0.55, 0.92] : [0.8];
        const ped = [[Math.atan2(-uB[0] * b, -uB[1] * b), a > 0], [Math.atan2(-uA[0] * a, -uA[1] * a), a < 0]];
        signalPole(sigM, lensM, px, pz, armDir, armLen, Math.atan2(faceDir[0], faceDir[1]), heads, ped, SW_Y);
        geo.occupy(px, pz, 1.2); circ(px, pz, 0.2, 7);
        // controller cabinet near one corner
        if (k === 1) {
          const bx = px + (px - cx) / Math.hypot(px - cx, pz - cz) * 2.2, bz = pz + (pz - cz) / Math.hypot(px - cx, pz - cz) * 2.2;
          if (okProp(bx, bz, 0.8, { road: 0.5 })) { items.ubox.push({ x: bx, y: SW_Y, z: bz, ry: Math.atan2(cx - bx, cz - bz) }); geo.occupy(bx, bz, 0.9); boxC(bx, bz, 1.0, 0.6, Math.atan2(cx - bx, cz - bz), 1.5); }
        }
      }
    }
  }
  const nearSignal = (x, z) => signalSpots.some((s) => Math.hypot(s.x - x, s.z - z) < s.r);

  // ------------------------------------------------------------------ OSM trees & lamps
  const speciesByHash = (h, park) => {
    const v = (h % 1000) / 1000;
    if (park) return v < 0.3 ? 'oak' : v < 0.55 ? 'maple' : v < 0.75 ? 'linden' : v < 0.88 ? 'locust' : 'conifer';
    return v < 0.25 ? 'locust' : v < 0.55 ? 'maple' : v < 0.8 ? 'linden' : 'oak';
  };
  const addTree = (sp, x, z, y, s, grate) => {
    const c = new THREE.Color().setHSL(0, 0, 1);
    const tint = 0.88 + rand() * 0.24;
    c.setRGB(tint * (0.95 + rand() * 0.1), tint, tint * (0.9 + rand() * 0.1));
    trees[sp].push({ x, y, z, ry: rand() * Math.PI * 2, s, col: c });
    circ(x, z, SPECIES[sp].trunkR * s + 0.05, 3);
    if (grate && !OFF.has('grates')) items.grate.push({ x, y, z, ry: Math.atan2(grate[0], grate[1]) });
  };
  if (!OFF.has('osmTrees')) for (const [x, z] of ctx.data.trees) {
    if (dist0(x, z) > R_MAX + 300) continue;
    if (geo.inBuilding(x, z, 0) || geo.roadClear(x, z) < 0.3 || geo.railClear(x, z) < 2) continue;
    if (!geo.free(x, z, 2.5)) continue;
    const park = onPark(x, z);
    const sp = speciesByHash(hashStr(`${x},${z}`), park);
    const nearRoad = !park && geo.roadClear(x, z) < 3.5;
    let grate = null;
    if (nearRoad) { const nr = geo.nearestRoad(x, z, 12); if (nr) grate = [nr.s.bx - nr.s.ax, nr.s.bz - nr.s.az]; }
    addTree(sp, x, z, park ? 0 : SW_Y, park ? 0.9 + rand() * 0.45 : 0.8 + rand() * 0.3, grate);
    geo.occupy(x, z, 3.5);
  }
  const addAcorn = (x, z, y = SW_Y) => { items.acorn.push({ x, y, z, ry: rand() * 6.28 }); lampHeads.push({ x, y: y + 4.3, z, kind: 0 }); geo.occupy(x, z, 1.2); circ(x, z, 0.18, 4); };
  if (!OFF.has('osmLamps')) for (const [x, z] of ctx.data.lamps) {
    if (dist0(x, z) > R_MAX + 300) continue;
    if (geo.inBuilding(x, z, 0.3) || geo.roadClear(x, z) < 0.2) continue;
    if (!geo.free(x, z, 1)) continue;
    addAcorn(x, z, onPark(x, z) ? 0 : SW_Y);
  }

  // ------------------------------------------------------------------ street lamps along sidewalks
  const at = (c, d) => ({ x: c.ex - c.nx * d, z: c.ez - c.nz * d });
  // shuffle-free deterministic order: sort samples along each road so spacing logic works via occupancy
  const curbOK = (c, rr, opts = {}) => {
    if (!keepByDist(c.x, c.z)) return false;
    const jd = geo.junctionDist(c.x, c.z);
    if (jd.d < (opts.junc ?? 3)) return false;
    return okProp(c.x, c.z, rr, opts);
  };
  // lamps
  if (!OFF.has('streetLamps')) for (const c of sideSamples) {
    const name = c.r.name || '';
    const cobra = COBRA_STREETS.has(name);
    const sp = cobra ? 34 : 30;
    // check no lamp within spacing (lamps only): use a separate lamp occupancy via lampHeads scan (cheap enough via grid)
    if (lampNear(c.x, c.z, sp)) continue;
    if (!curbOK(c, 1.0, { road: 0.25, wall: 1.0, junc: 1 })) continue;
    if (cobra) {
      items.cobra.push({ x: c.x, y: SW_Y, z: c.z, ry: Math.atan2(c.nx, c.nz) });
      lampHeads.push({ x: c.x + c.nx * 2.75, y: SW_Y + 8.6, z: c.z + c.nz * 2.75, kind: 1 });
      geo.occupy(c.x, c.z, 1.2); circ(c.x, c.z, 0.2, 8); lampAdd(c.x, c.z);
    } else {
      addAcorn(c.x, c.z); lampAdd(c.x, c.z);
    }
  }
  function lampNear(x, z, r) { return lampGrid.near(x, z, r); }
  function lampAdd(x, z) { lampGrid.add(x, z); }

  // ------------------------------------------------------------------ street trees
  if (!OFF.has('streetTrees')) for (const c of sideSamples) {
    if (c.r.t.endsWith('_link')) continue;
    const name = c.r.name || 'x' + Math.round(c.r.p[0][0]);
    const h = hashStr(name);
    if (h % 9 === 0 && !TREE_STREETS.has(name)) continue;  // some streets have no trees
    if (rand() < 0.22) continue;               // gaps
    const sp = speciesByHash(h >> 3, false);
    const spacing = 9 + (h % 5);
    if (c.sw < 2.5) continue;                  // too narrow for tree pits
    const t = at(c, Math.min(1.0, c.sw * 0.3));
    if (treeOcc.near(t.x, t.z, spacing)) continue;
    if (nearSignal(t.x, t.z) && rand() < 0.6) continue;
    if (!keepByDist(t.x, t.z, 0.3)) continue;
    if (geo.junctionDist(t.x, t.z).d < 6) continue;
    if (geo.roadClear(t.x, t.z) < 0.6) continue;
    if (geo.railClear(t.x, t.z) < 2.5) continue;
    if (geo.inBuilding(t.x, t.z, 2.0)) continue;
    if (crossClear(t.x, t.z) < 3) continue;
    if (!geo.free(t.x, t.z, 1.6)) continue;
    if (geo.footClear(t.x, t.z, ['path', 'steps'], 6) < 0.8) continue;
    if (badArea(t.x, t.z)) continue;
    // driveways: service roads crossing the sidewalk
    if (geo.roadClear(t.x, t.z, { onlyService: true }) < 2.5) continue;
    addTree(sp, t.x, t.z, SW_Y, 0.72 + rand() * 0.3, [c.ux, c.uz]);
    geo.occupy(t.x, t.z, 1.0);
    treeOcc.add(t.x, t.z);
  }

  // ------------------------------------------------------------------ park / lawn trees
  if (!OFF.has('parkTrees')) for (const A of geo.areas) {
    if (!PARK_KINDS.has(A.k)) continue;
    const b = A.bb, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    const d = dist0(cx, cz);
    if (d > R_MAX + 200) continue;
    const area = Math.abs(shoelace(A.a.p)) - (A.a.holes || []).reduce((s, h) => s + Math.abs(shoelace(h)), 0);
    if (area < 120) continue;
    const big = area > 20000;
    const spacing = big ? 13 : 10;
    const fill = (A.k === 'landuse=grass' ? (d < 500 ? 0.45 : 0.3) : 0.5) * (d < R_DENSE ? 1 : 0.6);
    let n = Math.min(big ? 900 : 120, Math.round((area / (spacing * spacing)) * fill));
    const ar = rng(hashStr(A.a.p[0].join(',')));
    let tries = n * 6;
    while (n > 0 && tries-- > 0) {
      const x = b.minX + ar() * (b.maxX - b.minX), z = b.minZ + ar() * (b.maxZ - b.minZ);
      if (!geo.pip(x, z, A.a.p) || (A.a.holes || []).some((hh) => geo.pip(x, z, hh))) continue;
      if (geo.inBuilding(x, z, 3.0)) continue;
      if (inKeepOut(x, z)) continue;
      if (geo.roadClear(x, z) < 2) continue;
      if (geo.railClear(x, z) < 5) continue;
      if (geo.footClear(x, z, null, 8) < 1.4) continue;
      if (badArea(x, z)) continue;
      if (!geo.free(x, z, spacing * 0.42) || treeOcc.near(x, z, spacing * 0.75)) continue;
      const sp = speciesByHash(hashStr(`${Math.round(x)}:${Math.round(z)}`), true);
      addTree(sp, x, z, 0, 0.85 + ar() * 0.5, null);
      geo.occupy(x, z, 2.5); treeOcc.add(x, z);
      n--;
    }
  }

  // ------------------------------------------------------------------ open campus land (lawns not mapped as grass)
  if (!OFF.has('campusTrees')) for (const A of geo.areas) {
    if (A.k !== 'amenity=university' && A.k !== 'amenity=college') continue;
    const b = A.bb;
    const area = Math.abs(shoelace(A.a.p));
    const ar = rng(hashStr('campus' + A.a.p[0].join(',')));
    let tries = Math.min(24000, Math.round(area / 22));
    while (tries-- > 0) {
      const x = b.minX + ar() * (b.maxX - b.minX), z = b.minZ + ar() * (b.maxZ - b.minZ);
      if (dist0(x, z) > 1100 || !geo.pip(x, z, A.a.p)) continue;
      if (treeOcc.near(x, z, 11)) continue;
      if (inKeepOut(x, z)) continue;
      if (geo.inBuilding(x, z, 2.8)) continue;
      if (geo.roadClear(x, z) < 3) continue;
      if (geo.footClear(x, z, null, 8) < 1.8) continue;
      if (geo.railClear(x, z) < 5) continue;
      if (geo.areasAt(x, z).some((o) => o.k !== A.k && !PARK_KINDS.has(o.k))) continue;
      if (!geo.free(x, z, 3)) continue;
      const sp = speciesByHash(hashStr(`${Math.round(x)}:${Math.round(z)}`), true);
      addTree(sp, x, z, 0, 0.8 + ar() * 0.45, null);
      geo.occupy(x, z, 2.5); treeOcc.add(x, z);
    }
  }

  // ------------------------------------------------------------------ furniture along streets
  let lastBin = new Map();
  for (const c of sideSamples) {
    const name = c.r.name || '';
    const dd = dist0(c.x, c.z);
    if (dd > 1100) continue;
    const major = MAJOR.has(c.r.t);
    const roll = rand();
    // hydrants
    if (!OFF.has('hydrants') && roll < 0.05 && !hydrantNear(c.x, c.z, 70)) {
      const { x: hx, z: hz } = at(c, 0.55);
      if (curbOK({ x: hx, z: hz }, 0.6, { road: 0.3, wall: 0.8, junc: 1 })) {
        items.hydrant.push({ x: hx, y: SW_Y, z: hz, ry: Math.atan2(c.nx, c.nz) + Math.PI }); geo.occupy(hx, hz, 0.6); circ(hx, hz, 0.2, 1); hydGrid.add(hx, hz); continue;
      }
    }
    // big belly bins near corners on major streets
    if (!OFF.has('bins') && major && roll < 0.2 && geo.junctionDist(c.x, c.z).d < 14 && !binGrid.near(c.x, c.z, 55)) {
      const { x: bx, z: bz } = at(c, 0.75);
      if (c.sw >= 2.8 && curbOK({ x: bx, z: bz }, 1.0, { road: 0.5, wall: 1.0, junc: 2 })) {
        const ry = Math.atan2(-c.nx, -c.nz);
        items.bin.push({ x: bx, y: SW_Y, z: bz, ry }); geo.occupy(bx, bz, 1.0); boxC(bx, bz, 1.4, 0.7, ry, 1.3); binGrid.add(bx, bz); continue;
      }
    }
    // parking meters
    if (!OFF.has('meters') && METER_STREETS.has(name) && dd < 800 && roll < 0.55) {
      const { x: mx, z: mz } = at(c, 0.45);
      if (!meterGrid.near(mx, mz, 7.5) && geo.junctionDist(mx, mz).d > 8 && curbOK({ x: mx, z: mz }, 0.4, { road: 0.25, wall: 1.2, cross: 3, junc: 8 })) {
        items.meter.push({ x: mx, y: SW_Y, z: mz, ry: Math.atan2(c.nx, c.nz) }); geo.occupy(mx, mz, 0.35); circ(mx, mz, 0.08, 1.4); meterGrid.add(mx, mz); continue;
      }
    }
    // news boxes on Huntington / Mass Ave near corners
    if (!OFF.has('news') && (name === 'Huntington Avenue' || name === 'Massachusetts Avenue') && roll > 0.97 && geo.junctionDist(c.x, c.z).d < 18 && !newsGrid.near(c.x, c.z, 80)) {
      const { x: bx, z: bz } = at(c, 0.6); const ry = Math.atan2(-c.nx, -c.nz);
      if (c.sw >= 3 && curbOK({ x: bx, z: bz }, 1.3, { road: 0.5, wall: 1.0, junc: 2 })) { items.news.push({ x: bx, y: SW_Y, z: bz, ry }); geo.occupy(bx, bz, 1.3); boxC(bx, bz, 1.5, 0.5, ry, 1.1); newsGrid.add(bx, bz); continue; }
    }
    // utility boxes (rare)
    if (!OFF.has('ubox') && roll > 0.995) {
      const { x: bx, z: bz } = at(c, 0.7); const ry = Math.atan2(-c.nx, -c.nz);
      if (c.sw >= 3 && curbOK({ x: bx, z: bz }, 1.0, { road: 0.5, wall: 0.8, junc: 3 })) { items.ubox.push({ x: bx, y: SW_Y, z: bz, ry }); geo.occupy(bx, bz, 1.0); boxC(bx, bz, 1.0, 0.6, ry, 1.5); }
    }
  }

  // ------------------------------------------------------------------ campus paths: benches, lamps, bins, bollards
  const campus = geo.areas.filter((A) => A.k === 'amenity=university' || A.k === 'amenity=college');
  const inCampus = (x, z) => campus.some((A) => x >= A.bb.minX && x <= A.bb.maxX && z >= A.bb.minZ && z <= A.bb.maxZ && geo.pip(x, z, A.a.p));
  for (const pth of geo.paths) {
    if (pth._kind !== 'path') continue;
    if (!pth.p.some(([x, z]) => dist0(x, z) < 1000)) continue;
    const hw = Math.max(0.9, Math.min(pth.w || 2.2, 6) / 2);
    walkLine(pth.p, 5, rand, (x, z, ux, uz) => {
      if (dist0(x, z) > 1000) return;
      if (inKeepOut(x, z)) return;
      const campusPt = inCampus(x, z);
      const park = onPark(x + -uz * (hw + 1.5), z + ux * (hw + 1.5)) || onPark(x + uz * (hw + 1.5), z - ux * (hw + 1.5));
      if (!campusPt && !park) return;
      const roll = rand();
      const side = rand() < 0.5 ? 1 : -1;
      const nx = -uz * side, nz = ux * side;
      // shade trees lining campus walks (on the lawn beside the path)
      if (!OFF.has('pathTrees') && roll > 0.5 && roll < 0.68) {
        const tx = x + nx * (hw + 2.6), tz = z + nz * (hw + 2.6);
        if (onPark(tx, tz) && !treeOcc.near(tx, tz, 9) && !geo.inBuilding(tx, tz, 3) && geo.footClear(tx, tz, null, 6) > 1.4
          && geo.roadClear(tx, tz) > 2 && geo.railClear(tx, tz) > 4 && !badArea(tx, tz) && geo.free(tx, tz, 2.2)) {
          const sp = speciesByHash(hashStr(`${Math.round(tx)}:${Math.round(tz)}`), true);
          addTree(sp === 'conifer' ? 'maple' : sp, tx, tz, 0, 0.85 + rand() * 0.35, null);
          geo.occupy(tx, tz, 2.0); treeOcc.add(tx, tz);
          return;
        }
      }
      // lamps along campus walks
      if (!OFF.has('pathLamps') && !lampNear(x, z, 24) && roll < 0.5) {
        const lx = x + nx * (hw + 0.5), lz = z + nz * (hw + 0.5);
        if (okProp(lx, lz, 0.8, { road: 1.0, wall: 1.0, cross: 0 }) && geo.footClear(lx, lz, null, 4) > 0.2) { addAcorn(lx, lz, onPark(lx, lz) ? 0 : SW_Y); lampAdd(lx, lz); return; }
      }
      // benches facing the path
      if (!OFF.has('benches') && roll > 0.72 && !benchGrid.near(x, z, park ? 14 : 22)) {
        const bx = x + nx * (hw + 0.75), bz = z + nz * (hw + 0.75);
        const ry = Math.atan2(-nx, -nz);
        if (okProp(bx, bz, 1.1, { road: 1.5, wall: 1.0, cross: 0 }) && geo.footClear(bx, bz, null, 4) > 0.15 && !badArea(bx, bz)) {
          items.bench.push({ x: bx, y: onPark(bx, bz) ? 0 : SW_Y, z: bz, ry }); geo.occupy(bx, bz, 1.1); boxC(bx, bz, 1.85, 0.6, ry, 0.9); benchGrid.add(bx, bz); return;
        }
      }
      // bins along campus walks
      if (!OFF.has('pathBins') && roll > 0.66 && roll < 0.72 && campusPt && !binGrid.near(x, z, 60)) {
        const bx = x + nx * (hw + 0.6), bz = z + nz * (hw + 0.6), ry = Math.atan2(-nx, -nz);
        if (okProp(bx, bz, 1.0, { road: 1.0, wall: 0.8, cross: 0 }) && geo.footClear(bx, bz, null, 4) > 0.15) { items.bin.push({ x: bx, y: SW_Y, z: bz, ry }); geo.occupy(bx, bz, 1.0); boxC(bx, bz, 1.4, 0.7, ry, 1.3); binGrid.add(bx, bz); }
      }
    }, { jitter: 0.3 });
    // bollards where campus paths meet a street
    if (!OFF.has('bollards') && pth.p.length >= 2) for (const end of [0, 1]) {
      const p0 = end ? pth.p[pth.p.length - 1] : pth.p[0], p1 = end ? pth.p[pth.p.length - 2] : pth.p[1];
      if (dist0(p0[0], p0[1]) > 900 || !inCampus(p0[0], p0[1])) continue;
      const rc = geo.roadClear(p0[0], p0[1], { service: false });
      if (rc > 4 || rc < -1) continue;
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], L = Math.hypot(dx, dz); if (L < 4) continue;
      const ux = dx / L, uz = dz / L;
      // walk inward until off the road by ~1.2 m
      let t = 0.5; while (t < Math.min(L, 6) && geo.roadClear(p0[0] + ux * t, p0[1] + uz * t, { service: false }) < 1.2) t += 0.4;
      const bx = p0[0] + ux * t, bz = p0[1] + uz * t;
      const n = Math.max(3, Math.min(6, Math.round((pth.w || 3) / 1.3) + 1));
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 1.4;
        const x = bx - uz * o, z = bz + ux * o;
        if (geo.inBuilding(x, z, 0.3) || !geo.free(x, z, 0.3)) continue;
        items.bollard.push({ x, y: SW_Y, z, ry: 0 }); geo.occupy(x, z, 0.3); circ(x, z, 0.13, 1);
      }
    }
  }

  // ------------------------------------------------------------------ bike racks near NEU buildings + bicycle parking areas
  const neu = (b) => !!(b.name && (ctx.NEU_NAMES?.test?.(b.name) || /Northeastern/i.test(b.op || ''))) || /Northeastern/i.test(b.op || '');
  if (!OFF.has('racks')) for (const pth of [...geo.paths, ...geo.sidewalks]) {
    if (!pth.p.some(([x, z]) => dist0(x, z) < 700)) continue;
    walkLine(pth.p, 12, rand, (x, z) => {
      if (dist0(x, z) > 700 || rand() > 0.3) return;
      if (rackGrid.near(x, z, 35)) return;
      const w = ctx.footprints.nearestWall(x, z, 9, neu);
      if (!w || w.len < 6) return;
      const px = w.px + w.nx * 1.4, pz = w.pz + w.nz * 1.4;
      if (!okProp(px, pz, 2.2, { road: 1.2, wall: 0.9, cross: 2 })) return;
      // all four rack ends must be clear
      const ax = Math.cos(w.angle), az = -Math.sin(w.angle);
      if (geo.inBuilding(px + ax * 1.6, pz + az * 1.6, 0.6) || geo.inBuilding(px - ax * 1.6, pz - az * 1.6, 0.6)) return;
      items.rack.push({ x: px, y: SW_Y, z: pz, ry: w.angle }); geo.occupy(px, pz, 2.0); rackGrid.add(px, pz);
      boxC(px, pz, 3.3, 0.15, w.angle, 0.9);
    }, { jitter: 0.3 });
  }
  for (const A of geo.areas) {
    if (OFF.has('racks') || A.k !== 'amenity=bicycle_parking') continue;
    const b = A.bb; if (dist0(b.minX, b.minZ) > 1200) continue;
    for (let z = b.minZ + 1; z < b.maxZ - 0.5; z += 2.2) for (let x = b.minX + 1.8; x < b.maxX - 1.5; x += 3.8) {
      if (!geo.pip(x, z, A.a.p) || geo.inBuilding(x, z, 0.5)) continue;
      items.rack.push({ x, y: SW_Y, z, ry: 0 }); geo.occupy(x, z, 1.8); boxC(x, z, 3.3, 0.15, 0, 0.9);
    }
  }

  // ------------------------------------------------------------------ Bluebikes stations
  if (!OFF.has('bluebikes')) {
    const spots = [
      ['Huntington Avenue', 'Forsyth Street'], ['Ruggles Street', 'Huntington Avenue'], ['Massachusetts Avenue', 'Columbus Avenue'],
      ['Forsyth Street', 'Hemenway Street'], ['Huntington Avenue', 'Massachusetts Avenue'], ['Columbus Avenue', 'Ruggles Street'],
      ['Gainsborough Street', 'Saint Stephen Street'], ['Massachusetts Avenue', 'Westland Avenue'],
    ];
    const jByNames = (A, B) => geo.junctions.find((j) => { const ns = new Set(j.roads.map((o) => o.r.name)); return ns.has(A) && ns.has(B); });
    for (const [A, B] of spots) {
      let j = jByNames(A, B);
      let cx, cz;
      if (j) { cx = j.x; cz = j.z; } else { const s = signalSpots.find((_, i) => SIGNALS[i] && ((SIGNALS[i][0] === A && SIGNALS[i][1] === B) || (SIGNALS[i][0] === B && SIGNALS[i][1] === A))); if (!s) continue; cx = s.x; cz = s.z; }
      // candidate curb samples on street B (side street) 20..60 m from junction
      const cands = sideSamples.filter((c) => (c.r.name === B || c.r.name === A) && Math.hypot(c.x - cx, c.z - cz) > 22 && Math.hypot(c.x - cx, c.z - cz) < 70);
      let placed = false;
      for (const c of cands) {
        const ry = Math.atan2(c.nx, c.nz); // bikes (local +z) face away from road
        const along = [c.ux, c.uz];
        if (c.sw < 3.2) continue;
        const base = at(c, 0.45);
        const pts = [-5.2, -2.6, 0, 2.6, 5.2].map((t) => [base.x + along[0] * t - c.nx * 0.7, base.z + along[1] * t - c.nz * 0.7]);
        if (!pts.every(([x, z]) => geo.roadClear(x, z) > 0.2 && !geo.inBuilding(x, z, 2.2) && geo.free(x, z, 1.0) && crossClear(x, z) > 1)) continue;
        const sx = base.x, sz = base.z;
        items.bluebike.push({ x: sx, y: SW_Y, z: sz, ry: ry + Math.PI });
        for (const [x, z] of pts) geo.occupy(x, z, 1.5);
        boxC(sx - c.nx * 0.6, sz - c.nz * 0.6, 9.6, 1.6, ry, 1.1);
        placed = true; break;
      }
      void placed;
    }
  }

  // ------------------------------------------------------------------ street name signs + stop signs
  const names = new Set();
  const signPosts = []; // {x,z, blades:[{name, ux,uz, y}]}
  const stops = [];
  {
    const seen = [];
    for (const j of geo.junctions) {
      if (!j.major || dist0(j.x, j.z) > 1100) continue;
      const named = [];
      for (const o of j.roads) {
        if (!o.r.name || o.r.t === 'service' || o.r.t.endsWith('_link')) continue;
        if (named.find((n) => n.name === o.r.name)) continue;
        const p = o.r.p, i = o.i, q = p[i === p.length - 1 ? i - 1 : i + 1];
        const dx = q[0] - p[i][0], dz = q[1] - p[i][1], L = Math.hypot(dx, dz) || 1;
        named.push({ name: o.r.name, ux: dx / L, uz: dz / L, hw: o.r._hw, r: o.r });
      }
      if (named.length < 2) continue;
      const key = named.map((n) => n.name).sort().join('|');
      if (seen.some((s) => s.key === key && Math.hypot(s.x - j.x, s.z - j.z) < 60)) continue;
      seen.push({ key, x: j.x, z: j.z });
      const A = named[0], B = named[1];
      const sin = Math.max(0.35, Math.abs(A.ux * B.uz - A.uz * B.ux));
      // corners; choose first one that is clear
      let best = null;
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const px = j.x + A.ux * a * (B.hw + 1.0) / sin + B.ux * b * (A.hw + 1.0) / sin;
        const pz = j.z + A.uz * a * (B.hw + 1.0) / sin + B.uz * b * (A.hw + 1.0) / sin;
        if (geo.roadClear(px, pz) > 0.3 && !geo.inBuilding(px, pz, 0.6) && geo.free(px, pz, 0.5) && geo.railClear(px, pz) > 2) { best = [px, pz]; break; }
      }
      if (best && !OFF.has('nameSigns')) {
        names.add(A.name); names.add(B.name);
        signPosts.push({ x: best[0], z: best[1], blades: [{ name: A.name, ux: A.ux, uz: A.uz, y: 3.05 }, { name: B.name, ux: B.ux, uz: B.uz, y: 2.82 }] });
        geo.occupy(best[0], best[1], 0.5); circ(best[0], best[1], 0.06, 3.3);
      }
      // stop signs for minor roads that end here
      if (OFF.has('stopSigns') || nearSignal(j.x, j.z) || dist0(j.x, j.z) > 900) continue;
      const rank = (t) => ({ trunk: 5, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, living_street: 1, service: 0 }[t] ?? 1);
      const maxRank = Math.max(...j.roads.map((o) => rank(o.r.t)));
      const majorHW = Math.max(...j.roads.map((o) => o.r._hw));
      for (const o of j.roads) {
        if (!o.end || o.r.t === 'service' || rank(o.r.t) > 2 || rank(o.r.t) >= maxRank && j.roads.length < 3) continue;
        const p = o.r.p, i = o.i;
        if (o.r.oneway === 'yes' && i === 0) continue; // traffic leaves the junction
        const q = p[i === 0 ? 1 : i - 1];
        let dx = p[i][0] - q[0], dz = p[i][1] - q[1]; const L = Math.hypot(dx, dz); if (L < 6) continue;
        dx /= L; dz /= L; // travel direction toward junction
        const back = majorHW + 2.2;
        const rx = -dz, rz = dx; // right-hand side
        const sx = p[i][0] - dx * back + rx * (o.r._hw + 0.9), sz = p[i][1] - dz * back + rz * (o.r._hw + 0.9);
        if (geo.roadClear(sx, sz) < 0.2 || geo.inBuilding(sx, sz, 0.5) || !geo.free(sx, sz, 0.4)) continue;
        stops.push({ x: sx, z: sz, ry: Math.atan2(-dx, -dz) });
        geo.occupy(sx, sz, 0.5); circ(sx, sz, 0.06, 2.5);
      }
    }
  }

  // =================================================================== build meshes
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xf4eedc, roughness: 0.25, metalness: 0, emissive: 0xffd7a0, emissiveIntensity: 0.0, transparent: false });
  const cobraLensMat = new THREE.MeshStandardMaterial({ color: 0xe8e8e0, roughness: 0.3, emissive: 0xffe2b8, emissiveIntensity: 0 });
  const banded = (geom, mat, list, o) => { const b = new Banded(scene, geom, mat, list, o); if (o.rMax !== Infinity || o.rMin) updaters.push(b); return b; };
  const SMALL = 260;
  // lamps
  const LN = 230;
  banded(P.acornPole(), furnMat, items.acorn, { rMax: LN, castShadow: true, name: 'acorn' });
  banded(P.acornPoleFar(), furnMat, items.acorn, { rMin: LN, rMax: 900, name: 'acornFar' });
  banded(P.acornGlobe(), bulbMat, items.acorn, { rMax: LN, name: 'acornGlobe' });
  banded(P.acornGlobeFar(), bulbMat, items.acorn, { rMin: LN, rMax: 800, name: 'acornGlobeFar' });
  banded(P.cobraPole(), furnMat, items.cobra, { rMax: LN, castShadow: true, name: 'cobra' });
  banded(P.cobraPoleFar(), furnMat, items.cobra, { rMin: LN, rMax: 1300, name: 'cobraFar' });
  banded(P.cobraLens(), cobraLensMat, items.cobra, { rMax: 1300, name: 'cobraLens' });
  // furniture
  banded(P.bench(), furnMat, items.bench, { rMax: SMALL, castShadow: false, name: 'bench' });
  banded(P.bigBellyPair(), furnMat, items.bin, { rMax: SMALL, castShadow: true, name: 'bin' });
  banded(P.bikeRack(4), furnMat, items.rack, { rMax: 200, castShadow: false, name: 'rack' });
  banded(P.bluebikeStation(10, 7), furnMat, items.bluebike, { rMax: 400, castShadow: true, name: 'bluebikes' });
  banded(P.hydrant(), furnMat, items.hydrant, { rMax: 200, castShadow: false, name: 'hydrant' });
  banded(P.parkingMeter(), furnMat, items.meter, { rMax: 200, castShadow: false, name: 'meter' });
  banded(P.newsBoxes(), furnMat, items.news, { rMax: SMALL, castShadow: true, name: 'news' });
  banded(P.bollard(), furnMat, items.bollard, { rMax: 200, castShadow: false, name: 'bollard' });
  banded(P.utilityBox(), furnMat, items.ubox, { rMax: SMALL, castShadow: true, name: 'ubox' });
  const grateMat = new THREE.MeshStandardMaterial({ map: grateTexture(), roughness: 0.9, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  banded(P.treeGrate(), grateMat, items.grate, { rMax: 180, name: 'grate' });

  // trees
  const cardTex = leafCardTexture(), mottle = leafMottleTexture();
  const coreMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: mottle, roughness: 0.85, metalness: 0 });
  const cardMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: cardTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 });
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: false });
  const NEAR = 150;
  let nTrees = 0;
  for (const [name, list] of Object.entries(trees)) {
    if (!list.length) continue;
    nTrees += list.length;
    const g = buildSpecies(name, 3);
    banded(g.core, coreMat, list, { rMax: NEAR, castShadow: true, name: 'tree-' + name });
    if (g.cards) banded(g.cards, cardMat, list, { rMax: NEAR, castShadow: true, name: 'treecards-' + name });
    banded(g.far, farMat, list, { rMin: NEAR, rMax: 1800, castShadow: false, name: 'treefar-' + name });
  }

  // signals (static merged)
  if (sigM.parts.length) {
    const m1 = new THREE.Mesh(sigM.geometry(), furnMat); m1.castShadow = true; m1.receiveShadow = true; scene.add(m1);
    const m2 = new THREE.Mesh(lensM.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(m2);
  }
  // street name signs + stop signs: one textured mesh (atlas) + poles merged
  {
    const atlas = nameAtlas([...names]);
    const poles = new Mesher();
    const blades = [];
    for (const s of signPosts) {
      poles.cyl(0.04, 0.04, 3.45, 0x7f8589, { x: s.x, y: SW_Y - 0.15, z: s.z }, 6);
      for (const b of s.blades) {
        if (!atlas.has(b.name)) continue;
        blades.push(bladeGeometry(s.x + b.ux * 0.45, SW_Y + b.y, s.z + b.uz * 0.45, b.ux, b.uz, atlas.uv(b.name)));
        poles.box(0.05, 0.05, 0.05, 0x7f8589, { x: s.x, y: SW_Y + b.y, z: s.z });
      }
    }
    const stopT = stopTexture();
    const stopG = [];
    for (const s of stops) {
      poles.cyl(0.03, 0.03, 2.35, 0x7f8589, { x: s.x, y: SW_Y - 0.15, z: s.z }, 6);
      const pl = new THREE.PlaneGeometry(0.76, 0.76); pl.rotateY(s.ry); pl.translate(s.x + Math.sin(s.ry) * 0.04, SW_Y + 2.15, s.z + Math.cos(s.ry) * 0.04);
      stopG.push(pl);
      const back = new THREE.CircleGeometry(0.38, 8, Math.PI / 8); back.rotateY(s.ry + Math.PI); back.translate(s.x + Math.sin(s.ry) * 0.035, SW_Y + 2.15, s.z + Math.cos(s.ry) * 0.035);
      poles.add(back, 0x9a9ea2);
    }
    if (poles.parts.length) { const m = new THREE.Mesh(poles.geometry(), furnMat); m.castShadow = true; scene.add(m); }
    if (blades.length) scene.add(new THREE.Mesh(mergeGeometries(blades), new THREE.MeshStandardMaterial({ map: atlas.texture, roughness: 0.5, metalness: 0.1 })));
    if (stopG.length) scene.add(new THREE.Mesh(mergeGeometries(stopG), new THREE.MeshStandardMaterial({ map: stopT, alphaTest: 0.5, roughness: 0.5 })));
  }

  // colliders
  for (const c of colliders) {
    if (c[0] === 'c') ctx.colliders.addCircle(c[1], c[2], c[3], 0, c[4], 6);
    else ctx.colliders.addBox(c[1], c[2], c[3], c[4], c[5], 0, c[6]);
  }

  // =================================================================== night lighting
  const haloTex = canvasTexture(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,230,190,1)'); gr.addColorStop(0.25, 'rgba(255,210,150,0.55)'); gr.addColorStop(1, 'rgba(255,200,140,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });
  const hp = new Float32Array(lampHeads.length * 3);
  lampHeads.forEach((l, i) => { hp[i * 3] = l.x; hp[i * 3 + 1] = l.y - (l.kind ? 0.2 : 0); hp[i * 3 + 2] = l.z; });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3));
  const haloMat = new THREE.PointsMaterial({ map: haloTex, size: 4.2, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const halos = new THREE.Points(hg, haloMat); halos.visible = false; halos.frustumCulled = false; scene.add(halos);
  const NL = 4, plights = [];
  for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffc98a, 0, 32, 1.4); l.position.set(0, -100, 0); scene.add(l); plights.push(l); }
  let night = 0;
  ctx.time.onChange((t) => {
    night = THREE.MathUtils.smoothstep(t.night, 0.25, 0.85);
    bulbMat.emissiveIntensity = night * 3.2;
    cobraLensMat.emissiveIntensity = night * 3.5;
    haloMat.opacity = night;
    halos.visible = night > 0.02;
    for (const l of plights) l.intensity = night * 160;
  });

  // =================================================================== per-frame: LOD bands + nearest lamp lights
  let lx = 1e9, lz = 1e9, lightT = 0, lpx = 1e9, lpz = 1e9;
  const sortedNear = (px, pz) => {
    const arr = [];
    for (const l of lampHeads) { const d = (l.x - px) ** 2 + (l.z - pz) ** 2; if (d < 90 * 90) arr.push([d, l]); }
    arr.sort((a, b) => a[0] - b[0]);
    return arr;
  };
  const refresh = (px, pz) => { for (const u of updaters) u.update(px, pz); lx = px; lz = pz; };
  const p0 = ctx.player?.pos;
  refresh(p0 ? p0.x : 0, p0 ? p0.z : 0);
  ctx.onUpdate((dt) => {
    const p = ctx.player.pos;
    if ((p.x - lx) ** 2 + (p.z - lz) ** 2 > 12 * 12) refresh(p.x, p.z);
    lightT -= dt;
    if (night > 0.02 && (lightT <= 0 || (p.x - lpx) ** 2 + (p.z - lpz) ** 2 > 16)) {
      lightT = 0.4; lpx = p.x; lpz = p.z;
      const near = sortedNear(p.x, p.z);
      for (let i = 0; i < NL; i++) {
        const l = near[i];
        if (l) plights[i].position.set(l[1].x, l[1].y - 0.4, l[1].z); else plights[i].position.set(0, -100, 0);
      }
    }
  });

  console.log(`[module streetscape-stats] trees ${nTrees} (${Object.entries(trees).map(([k, v]) => k + ':' + v.length).join(' ')}), acorn ${items.acorn.length}, cobra ${items.cobra.length}, bench ${items.bench.length}, bin ${items.bin.length}, rack ${items.rack.length}, bluebike ${items.bluebike.length}, hydrant ${items.hydrant.length}, meter ${items.meter.length}, news ${items.news.length}, bollard ${items.bollard.length}, ubox ${items.ubox.length}, signs ${signPosts.length}, stops ${stops.length}, signals ${signalSpots.length}, ${(performance.now() - t0).toFixed(0)} ms`);
}

// ---------------------------------------------------------------- small helpers
function shoelace(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
function segX(a, b, c, d) {
  const r1 = b[0] - a[0], r2 = b[1] - a[1], s1 = d[0] - c[0], s2 = d[1] - c[1];
  const den = r1 * s2 - r2 * s1; if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s2 - (c[1] - a[1]) * s1) / den, u = ((c[0] - a[0]) * r2 - (c[1] - a[1]) * r1) / den;
  if (t < -0.02 || t > 1.02 || u < -0.02 || u > 1.02) return null;
  return [a[0] + r1 * t, a[1] + r2 * t];
}
class PtGrid {
  constructor(cell = 20) { this.cell = cell; this.m = new Map(); }
  add(x, z) { const k = Math.floor(x / this.cell) * 100003 + Math.floor(z / this.cell); let a = this.m.get(k); if (!a) this.m.set(k, (a = [])); a.push([x, z]); }
  near(x, z, r) {
    const c = this.cell;
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
      const a = this.m.get(i * 100003 + j); if (!a) continue;
      for (const p of a) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true;
    }
    return false;
  }
}
const lampGrid = new PtGrid(20), treeOcc = new PtGrid(10), hydGrid = new PtGrid(30), binGrid = new PtGrid(30), meterGrid = new PtGrid(10), newsGrid = new PtGrid(40), benchGrid = new PtGrid(20), rackGrid = new PtGrid(20);
function hydrantNear(x, z, r) { return hydGrid.near(x, z, r); }
