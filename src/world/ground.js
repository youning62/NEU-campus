// Ground: base land, roads (asphalt + markings + crosswalks), brick sidewalks with granite curbs,
// campus paths / plazas, parks & lawns, water, parking lots, sports fields.
// Planning (2D polygon booleans with Clipper) lives in ./ground/plan.js; textures in ./ground/textures.js.
import * as THREE from 'three';
import { planGround } from './ground/plan.js';
import * as TX from './ground/textures.js';
import { splitTris, DECAL_TILE_M } from './ground/geom2d.js';
import * as GMark from './ground/markings/index.js';
import * as GGreen from './ground/greenery.js';
import * as GRegion from './ground/region.js';
import { tagGround, splitSidewalks } from './lib/surfaces.js';

export const replaces = [];
// ?nomk=1: legacy paint instead of ground/markings (A/B perf checks)
const NOMK = typeof location !== 'undefined' && /[?&]nomk=1/.test(location.search);
const legacyOff = NOMK ? [] : GMark.disablesLegacy;
// ?noregion=1: baseline ground without the west-campus street pass (ground/region.js; A/B checks)
const NOREGION = typeof location !== 'undefined' && /[?&]noregion=1/.test(location.search);

// layer heights (see ARCHITECTURE.md)
const Y = {
  base: -0.05, grass: 0.01, water: 0.0, pitch: 0.015, road: 0.02, parking: 0.02, mark: 0.035,
  path: 0.05, sidewalk: 0.15,
};

/** Accumulates flat triangles / walls into typed arrays (one geometry per material) */
class GeoBuf {
  constructor() { this.pos = []; this.uv = []; this.nrm = []; }
  flat(ex, y) {
    const outer = ex.outer.map(([x, z]) => new THREE.Vector2(x, z));
    if (outer.length < 3) return;
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    const holes = ex.holes.filter((h) => h.length >= 3).map((h) => {
      const v = h.map(([x, z]) => new THREE.Vector2(x, z));
      if (!THREE.ShapeUtils.isClockWise(v)) v.reverse();
      return v;
    });
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(outer, holes); } catch (e) { return; }
    const all = outer.concat(...holes);
    const { pos, uv, nrm } = this;
    for (const t of tris) {
      for (const i of [t[0], t[2], t[1]]) {
        const p = all[i];
        pos.push(p.x, y, p.y); uv.push(p.x, -p.y); nrm.push(0, 1, 0);
      }
    }
  }
  quad(a, b, c, d, n, uvs) { // a,b,c,d: [x,y,z] counter-clockwise seen from the normal side
    const { pos, uv, nrm } = this;
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(...uvs[0], ...uvs[1], ...uvs[2], ...uvs[0], ...uvs[2], ...uvs[3]);
    for (let k = 0; k < 6; k++) nrm.push(...n);
  }
  /** one geometry per ~250 m tile */
  tiledGeometries() {
    if (!this.pos.length) return [];
    return splitTris({ position: this.pos, uv: this.uv, normal: this.nrm }, { position: 3, uv: 2, normal: 3 }).map((t) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(t.position, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(t.normal, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2));
      g.computeBoundingSphere();
      return g;
    });
  }
  geometry() {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

/** Walls along ring edges (skipping edges lying on tile borders). Clipper orientation: outward normal = (dz, -dx). */
function addWalls(buf, topBuf, entry, y0, y1, topW, R = null) {
  const [tx0, tz0, tx1, tz1] = entry.tile;
  const onEdge = (a, b) => (Math.abs(a[0] - tx0) < 0.02 && Math.abs(b[0] - tx0) < 0.02) || (Math.abs(a[0] - tx1) < 0.02 && Math.abs(b[0] - tx1) < 0.02)
    || (Math.abs(a[1] - tz0) < 0.02 && Math.abs(b[1] - tz0) < 0.02) || (Math.abs(a[1] - tz1) < 0.02 && Math.abs(b[1] - tz1) < 0.02);
  for (const ring of entry.rings) {
    // orientation of ring (shoelace, positive = outer)
    let A = 0;
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; A += p[0] * q[1] - q[0] * p[1]; }
    let u = 0;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.01 || onEdge(a, b)) continue;
      // west-campus street pass: no baseline wall inside its change mask (region.js brings its own kerbs there)
      const parts = R ? R.clipSeg(a[0], a[1], b[0], b[1]) : null;
      if (parts) {
        for (const [px, pz, qx, qz, t0] of parts) addWalls(buf, topBuf, { tile: entry.tile, rings: [[[px, pz], [qx, qz]]], open: true, u0: u + t0 * L }, y0, y1, topW);
        u += L; continue;
      }
      if (entry.open && i > 0) continue;
      if (entry.open) u = entry.u0;
      // Clipper ExPolygons: outer rings positive, holes negative => (dz,-dx) points away from solid for both
      const nx = dz / L, nz = -dx / L;
      const n = [nx, 0, nz];
      // CCW seen from outside: a(bottom) -> b(bottom) -> b(top) -> a(top) when walking with solid on the... verify by cross product
      let P = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
      const e1 = [P[1][0] - P[0][0], 0, P[1][2] - P[0][2]], e2 = [0, y1 - y0, 0];
      // cross(e1, e2) = (e1y*e2z - e1z*e2y, ..., e1x*e2y - e1y*e2x) -> (-e1z*h, 0, e1x*h)
      const cx = -e1[2], cz = e1[0];
      let uvs = [[u, y0], [u + L, y0], [u + L, y1], [u, y1]];
      if (cx * nx + cz * nz < 0) { P = [P[1], P[0], P[3], P[2]]; uvs = [uvs[1], uvs[0], uvs[3], uvs[2]]; }
      buf.quad(P[0], P[1], P[2], P[3], n, uvs);
      if (topBuf && topW > 0) {
        // granite curb top strip along the edge, inset into the solid
        const ix = -nx * topW, iz = -nz * topW, yt = y1 + 0.004;
        let Q = [[a[0], yt, a[1]], [b[0], yt, b[1]], [b[0] + ix, yt, b[1] + iz], [a[0] + ix, yt, a[1] + iz]];
        // ensure CCW from above (normal +y): cross((b-a),(c-a)).y must be > 0  -> (e.z*f.x - e.x*f.z)
        const ex_ = Q[1][0] - Q[0][0], ez_ = Q[1][2] - Q[0][2], fx = Q[2][0] - Q[0][0], fz = Q[2][2] - Q[0][2];
        if (ez_ * fx - ex_ * fz < 0) Q = [Q[1], Q[0], Q[3], Q[2]];
        topBuf.quad(Q[0], Q[1], Q[2], Q[3], [0, 1, 0], Q.map((q) => [q[0], -q[2]]));
      }
      u += L;
    }
  }
}

function macroize(mat, macroTex, period, amt, antiTile) {
  const rep = mat.map ? 1 / mat.map.repeat.x : 1;
  const s = (rep / period).toFixed(5);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.macroMap = { value: macroTex };
    sh.fragmentShader = 'uniform sampler2D macroMap;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
#ifdef USE_MAP
  vec4 tA = texture2D( map, vMapUv );
  float mm = texture2D( macroMap, vMapUv * ${s} ).r;
  ${antiTile ? `
  vec4 tB = texture2D( map, vec2( vMapUv.y, -vMapUv.x ) * 0.71 + 0.37 );
  float mm2 = texture2D( macroMap, vMapUv * ${s} * 4.3 + 0.5 ).r;
  tA = mix( tA, tB, smoothstep( 0.38, 0.62, mm2 ) );` : ''}
  diffuseColor *= tA;
  diffuseColor.rgb *= ${(1 - amt).toFixed(3)} + ${(2 * amt).toFixed(3)} * mm;
#endif
`);
  };
  mat.customProgramCacheKey = () => `gm${s}${amt}${antiTile ? 1 : 0}`;
}

export async function build(ctx) {
  const scene = ctx.scene;
  const t0 = performance.now();
  const plan = planGround(GGreen.patchData(ctx.data), { buildings: ctx.footprints ? ctx.footprints.list : null });
  // west-campus street pass (ground/region.js + ground/surfaces.json): null = baseline ground everywhere
  const REG = NOREGION ? null : GRegion.prepare({ layerY: { road: Y.road, parking: Y.parking, path: Y.path, plaza: Y.path, grass: Y.grass, dirt: Y.grass,
    brick: Y.sidewalk, conc: Y.sidewalk, yard: Y.sidewalk } });
  if (REG) plan.region = REG; // markings/plan2d.js: no baseline ramp pads inside the mask, the region's crosswalks / marks
  const t1 = performance.now();

  // ---------------------------------------------------------------- materials
  const macro = TX.macroTexture();
  const std = (opts, offs = 0) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, ...opts });
    if (offs) { m.polygonOffset = true; m.polygonOffsetFactor = offs; m.polygonOffsetUnits = offs * 2; }
    return m;
  };
  const asphalt = TX.asphaltTexture();
  const brick = TX.brickTexture();
  const conc = TX.concretePaverTexture();
  const plazaT = TX.plazaPaverTexture();
  const paint = TX.paintTexture();
  const granite = TX.graniteTexture();
  const M = {
    base: std({ map: TX.baseLandTexture(), color: 0xffffff }, 2),
    grass: std({ map: TX.grassTexture(), color: 0xffffff }),
    wetland: std({ map: TX.speckleTexture([92, 94, 54], 0.35, 131, 6), color: 0xffffff }),
    water: std({ color: 0x24332e, roughness: 0.12, metalness: 0.0, normalMap: TX.waterNormalTexture(), normalScale: new THREE.Vector2(0.3, 0.3), envMapIntensity: 2.5 }),
    road: std({ map: asphalt, color: 0xffffff, roughness: 0.92 }, -1),
    parking: std({ map: asphalt, color: 0xd8d8d8, roughness: 0.92 }, -1),
    white: std({ map: paint, color: 0xf2f0e8, roughness: 0.7 }, -4),
    yellow: std({ map: paint, color: 0xe0a82a, roughness: 0.7 }, -4),
    sidewalk: std({ map: brick.map, bumpMap: brick.bump, bumpScale: 0.6, color: 0xffffff, roughness: 0.9 }),
    curb: std({ map: granite, color: 0xffffff, roughness: 0.75 }),
    curbTop: std({ map: granite, color: 0xf0f0f0, roughness: 0.75 }, -2),
    sidewalkConc: std({ map: conc.map, bumpMap: conc.bump, bumpScale: 0.5, color: 0xf4f2ee }),
    path: std({ map: conc.map, bumpMap: conc.bump, bumpScale: 0.6, color: 0xffffff }),
    plaza: std({ map: plazaT.map, bumpMap: plazaT.bump, bumpScale: 0.6, color: 0xffffff }),
    pitch: std({ map: TX.turfTexture(), color: 0xffffff, roughness: 0.9 }),
    track: std({ map: TX.speckleTexture([166, 74, 56], 0.25, 141, 3, 32), color: 0xffffff }),
    yard: std({ map: TX.speckleTexture([82, 70, 52], 0.45, 161, 4, 32), color: 0xffffff }), // front-yard soil / beds
    playground: std({ map: TX.speckleTexture([104, 84, 70], 0.4, 151, 2, 32), color: 0xffffff }),
    sand: std({ map: TX.speckleTexture([214, 196, 156], 0.2, 161, 3, 32), color: 0xffffff }),
    dirt: std({ map: TX.speckleTexture([132, 114, 88], 0.3, 171, 4), color: 0xffffff }),
    rail: std({ map: TX.gravelTexture(), color: 0xffffff }),
  };
  for (const [k, m] of Object.entries(M)) m.userData.libName = 'ground:' + k; // shared material library key (matEnhance.js); m.name stays empty (weather / season rules match names)
  tagGround(ctx, M, ctx.data.roads); // ground-surface pass (lib/surfaces.js): sidewalk pavers, ballast, OSM path surfaces; high/ultra only
  macroize(M.base, macro, 140, 0.18, true);
  macroize(M.grass, macro, 45, 0.16, true);
  macroize(M.road, macro, 60, 0.12, true);
  macroize(M.parking, macro, 50, 0.1, true);
  macroize(M.sidewalk, macro, 40, 0.1, false);
  macroize(M.path, macro, 40, 0.08, false);
  macroize(M.sidewalkConc, macro, 40, 0.07, false);
  macroize(M.plaza, macro, 40, 0.08, false);
  macroize(M.pitch, macro, 60, 0.06, false);
  macroize(M.white, macro, 30, 0.1, false);
  macroize(M.yellow, macro, 30, 0.1, false);

  // ---------------------------------------------------------------- base land
  {
    const R = 8500, seg = 4;
    const g = new THREE.PlaneGeometry(R * 2, R * 2, seg, seg).rotateX(-Math.PI / 2);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), -p.getZ(i));
    g.translate(0, Y.base, 0);
    const m = new THREE.Mesh(g, M.base);
    m.receiveShadow = true; m.name = 'ground-base';
    m.matrixAutoUpdate = false; m.updateMatrix();
    scene.add(m);
  }

  // ---------------------------------------------------------------- flat layers
  // region pieces per layer (flat pieces at the layer height; brick / concrete paving also gets the sloped solids)
  const REG_LAYER = { road: 'road', parking: 'parking', grass: 'grass', wetland: 'wetland', dirt: 'dirt', rail: 'rail', sand: 'sand', playground: 'playground',
    water: 'water', pitch: 'pitch', track: 'track', path: 'path', plaza: 'plaza', yard: 'yard', sidewalk: 'brick', 'sidewalk-conc': 'conc' };
  const regionExtra = (key, y) => {
    if (!REG || !REG_LAYER[key]) return null;
    const k = REG_LAYER[key], a = REG.flatArrays(REG.flat[k], y);
    if (k === 'brick' || k === 'conc') { const s = REG.solidArrays(k); a.pos.push(...s.pos); a.nrm.push(...s.nrm); a.uv.push(...s.uv); }
    return a.pos.length ? { 0: a } : null;
  };
  const splice = (key, m, y) => { if (REG && m) GRegion.spliceMesh(REG, m, regionExtra(key, y)); return m; };
  const layer = (key, list, y, mat, doSplice = true) => {
    const b = new GeoBuf();
    for (const ex of list) b.flat(ex, y);
    let g = b.geometry();
    if (!g) {
      if (!(REG && regionExtra(key, y))) return null;
      g = new THREE.BufferGeometry(); // region pieces only (spliceMesh fills it)
      for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute([], n));
    }
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.castShadow = false; m.name = 'ground-' + key;
    m.matrixAutoUpdate = false; m.updateMatrix();
    scene.add(m);
    return doSplice ? splice(key, m, y) : m;
  };
  layer('grass', plan.grass, Y.grass, M.grass);
  layer('wetland', plan.wetland, Y.grass, M.wetland);
  layer('dirt', plan.dirt, Y.grass, M.dirt);
  layer('rail', plan.rail, Y.grass, M.rail);
  layer('sand', plan.sand, Y.grass, M.sand);
  layer('playground', plan.playground, Y.grass, M.playground);
  layer('water', plan.water, Y.water, M.water);
  layer('pitch', plan.pitch, Y.pitch, M.pitch);
  layer('track', plan.track, Y.pitch, M.track);
  layer('parking', plan.parking, Y.parking, M.parking);
  layer('road', plan.road, Y.road, M.road);
  layer('path', plan.path, Y.path, M.path);
  layer('plaza', plan.plaza, Y.path, M.plaza);
  { // OSM sidewalk surface per face (lib/surfaces.js), then the region cut (keeps every baseline face in its material)
    const sw = layer('sidewalk', plan.sidewalk, Y.sidewalk, M.sidewalk, false);
    if (sw && sw.geometry.attributes.position.count) splitSidewalks(ctx, sw, ctx.data.roads);
    splice('sidewalk', sw, Y.sidewalk);
  }
  layer('yard', plan.yard || [], Y.sidewalk, M.yard);
  // rebuilt streets with light concrete sidewalks (Forsyth St, Columbus Ave by ISEC/EXP): see plan.js CONC
  layer('sidewalk-conc', plan.sidewalkConc || [], Y.sidewalk, M.sidewalkConc);
  // markings: road paint + parking stalls at mark height, pitch lines just above turf
  if (!legacyOff.includes('white')) {
    const b = new GeoBuf();
    for (const ex of plan.white) b.flat(ex, Y.mark);
    for (const ex of plan.pitchLines) b.flat(ex, Y.pitch + 0.012);
    const g = b.geometry();
    if (g) { const m = new THREE.Mesh(g, M.white); m.receiveShadow = true; m.name = 'ground-white'; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); }
  }
  if (!legacyOff.includes('yellow')) layer('yellow', plan.yellow, Y.mark, M.yellow);

  // distance hiding of the tiled small-detail meshes (curbs, decals, markings): a tile is hidden when its bounding
  // sphere is farther than r from the camera (perf audit item C). Markings push their tiles via ctx.groundFar.
  const far = (ctx.groundFar = []);
  const FAR_CURB = 450, FAR_DECAL = 300;
  {
    let acc = 1;
    const cull = () => {
      const c = ctx.camera && ctx.camera.position; if (!c) return;
      for (const { m, r } of far) { const bs = m.geometry.boundingSphere; m.visible = Math.hypot(bs.center.x - c.x, bs.center.z - c.z) - bs.radius < r; }
    };
    if (ctx.onUpdate) ctx.onUpdate((dt) => { acc += dt || 0.016; if (acc > 0.25) { acc = 0; cull(); } });
  }
  // ---------------------------------------------------------------- curbs
  {
    // walls and granite top strips share one buffer / material (tops sit 4 mm proud, so no polygon offset needed)
    const walls = new GeoBuf();
    for (const e of plan.raisedRings) addWalls(walls, walls, e, Y.base, Y.sidewalk, 0.22, REG);
    if (REG) try { GRegion.addRegionWalls(REG, walls); } catch (e) { console.error('[ground/region] kerbs', e); }
    // (paths / plazas are only 5 cm above the lawn: no side walls needed)
    for (const g of walls.tiledGeometries()) { const m = new THREE.Mesh(g, M.curb); m.receiveShadow = true; m.name = 'ground-curb'; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); far.push({ m, r: FAR_CURB }); }
  }

  // west-campus street pass: roundabout island (domed lawn; own mesh so the flat grass layer stays a ground-layer mesh
  // for the pit stencil) and the walkable heights of every region surface (paving, ramps, aprons, drives)
  if (REG) try {
    const a = REG.solidArrays('grass');
    if (a.pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(a.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, M.grass); m.receiveShadow = true; m.name = 'ground-grass-island'; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
    }
    const [x0, z0, x1, z1] = REG.walkBox;
    if (ctx.walkable && x1 > x0) ctx.walkable.addFn([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], (x, z) => REG.heightAt(x, z));
  } catch (e) { console.error('[ground/region] island / walkable', e); }

  // manholes & storm drains (one merged mesh)
  if (plan.decals && plan.decals.length) {
    const pos = [], uv = [], nrm = [];
    const y = Y.road + 0.017;
    const N = 14, r = 0.36;
    for (const [x, z, ang, kind] of plan.decals) {
      const c = Math.cos(ang), s = Math.sin(ang);
      if (kind === 0) {
        for (let k = 0; k < N; k++) {
          const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
          const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
          // counter-clockwise seen from above (+y): center, p1, p0
          pos.push(x, y, z, p1[0], y, p1[1], p0[0], y, p0[1]);
          uv.push(0.25, 0.5, 0.25 + Math.cos(a1 - ang) * 0.24, 0.5 - Math.sin(a1 - ang) * 0.48, 0.25 + Math.cos(a0 - ang) * 0.24, 0.5 - Math.sin(a0 - ang) * 0.48);
          nrm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        }
      } else {
        const hu = 0.48, hv = 0.24;
        const P = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
        const U = [[0.5, 0], [1, 0], [1, 1], [0.5, 1]];
        for (const i of [0, 2, 1, 0, 3, 2]) { pos.push(P[i][0], y, P[i][1]); uv.push(U[i][0], U[i][1]); nrm.push(0, 1, 0); }
      }
    }
    // fix winding per triangle (ensure facing up)
    for (let i = 0; i < pos.length; i += 9) {
      const ax = pos[i], az = pos[i + 2], bx = pos[i + 3], bz = pos[i + 5], cx = pos[i + 6], cz = pos[i + 8];
      if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) {
        for (const o of [0, 1, 2]) { const tmp = pos[i + 3 + o]; pos[i + 3 + o] = pos[i + 6 + o]; pos[i + 6 + o] = tmp; }
        const j = (i / 9) * 6; for (const o of [0, 1]) { const tmp = uv[j + 2 + o]; uv[j + 2 + o] = uv[j + 4 + o]; uv[j + 4 + o] = tmp; }
      }
    }
    const dmat = std({ map: TX.decalTexture(), roughness: 0.6, metalness: 0.3 }, -5);
    // decals: one untiled mesh (draw calls are the scarce resource; ~40k tris total)
    for (const t of splitTris({ position: pos, uv, normal: nrm }, { position: 3, uv: 2, normal: 3 }, DECAL_TILE_M)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(t.position, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(t.normal, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, dmat);
      m.receiveShadow = true; m.name = 'ground-decals'; m.matrixAutoUpdate = false; m.updateMatrix();
      scene.add(m); if (DECAL_TILE_M < 1e5) far.push({ m, r: FAR_DECAL });
    }
  }

  // sub-modules (streetscape lead wiring): road markings / curb ramps, then greenery overlays
  if (!NOMK) try { await GMark.build(ctx, plan, M, Y); } catch (e) { console.error('[ground/markings]', e); }
  try { await GGreen.build(ctx, plan, M, Y); } catch (e) { console.error('[ground/greenery]', e); }

  // expose curb geometry for other modules (street lamps, trees, parked cars...): per road centerline + curb offsets
  ctx.ground = {
    sidewalkY: Y.sidewalk, roadY: Y.road,
    roads: plan.roads.map((r) => ({ pts: r.pts, name: r.name, t: r.t, oneway: r.oneway, left: r.left, right: r.right, swL: r.swL, swR: r.swR, dual: !!r.dual, src: r.src, leftAt: r.leftAt, rightAt: r.rightAt })),
    // west-campus street pass (null with ?noregion=1 or if surfaces.json failed to load):
    //   heightAt(x, z)  surface height of the rebuilt streets (null = not a raised region surface)
    //   inMask(x, z)    inside the change mask CM (the region, not the baseline, draws the ground there)
    //   layerAt(x, z)   what the region draws there: null outside CM or where nothing is drawn, else
    //                   {kind, layer, tag, y, wall}; kind = roadway | apron | ramp | paving | planting | kerb, layer =
    //                   road parking brick conc plaza path grass dirt yard granite, tag = solid tag (ramp, flare,
    //                   apron...) or 'kerb-top', y = surface height, wall = distance to the nearest region wall face
    //                   under 2 m (else null). Trees belong on planting; poles and signs on paving, clear of
    //                   ramp / apron / kerb (see ground/region.js)
    //   items           per-street evidence records (ramps, aprons, pits, beds, sides, drives, marks, island)
    //   xwalks          crosswalks painted in the ortho that OSM lacks ([{id, p: [[x, z], [x, z]], style}]: keep
    //                   parked cars off them)
    region: REG ? { heightAt: REG.heightAt, inMask: REG.inCM, layerAt: REG.layerAt, items: REG.items, xwalks: REG.xwalks } : null,
  };

  // labels for key green spaces
  const AREA_ZH = {
    'Centennial Common': '百年草坪', 'Krentzman Quadrangle': '克伦茨曼广场', 'Southwest Corridor Park': '西南走廊公园',
    'Back Bay Fens': '后湾沼泽公园', 'Christian Science Plaza': '基督教科学广场', 'Science Quad': '科学广场',
    'West Village Quadrangle': '西村广场', 'Sweeney Field': '斯威尼球场', 'Carter Playground': '卡特运动场',
    'James P. Kelleher Rose Garden': '凯勒赫玫瑰园', 'Fenway/Richard D. Parker Victory Gardens': '芬威胜利花园',
  };
  const TELEPORT = new Set(['Centennial Common', 'Krentzman Quadrangle', 'Southwest Corridor Park', 'Back Bay Fens']);
  const done = new Set();
  if (ctx.labels) for (const a of ctx.data.areas) {
    if (!a.name || !(a.name in AREA_ZH)) continue;
    if (a.name === 'Centennial Common' && a.k !== 'leisure=common') continue; // use the whole common, not its lawn pieces
    const key = a.name + Math.round(a.p[0][0]);
    if (done.has(key)) continue; done.add(key);
    const l = { name: a.name, zh: AREA_ZH[a.name], poly: a.p, kind: 'area', priority: 0 };
    if (TELEPORT.has(a.name) && !done.has(a.name)) {
      done.add(a.name);
      let cx = 0, cz = 0; for (const p of a.p) { cx += p[0]; cz += p[1]; }
      l.teleport = { x: cx / a.p.length, z: cz / a.p.length };
    }
    ctx.labels.add(l);
  }
  console.log(`[module ground-dbg] plan ${(t1 - t0).toFixed(0)} ms, meshes ${(performance.now() - t1).toFixed(0)} ms`);
}
