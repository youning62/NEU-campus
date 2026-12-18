// streetscape sub-module 'greenery' (owner: greenery agent; brief research/dispatch/streetscape/greenery.md).
// Street trees from the City of Boston BPRD tree inventory (PDDL; real position, species, DBH -> size), checked against
// the 2023 BPDA ortho (positions match trunks within ~1-2 m). Empty planting sites become bare pits. OSM-mapped trees not
// in the inventory are added. Lawns/parks without inventory coverage get a sparse fill. Everything stays outside
// ctx.siteKeepOut, roads, the rail reservation and building footprints; crowns are clamped so they don't poke into walls.
// LODs: near (< NEAR m) full smooth crowns + leaf cards, mid (< MID m) smooth lumps, far = one instanced impostor mesh.
import * as THREE from 'three';
import { Banded } from '../inst.js';
import { rng, hashStr } from '../../../core/util.js';
import { TREES, PITS } from './data.js';
import { ORTHO_TREES } from './ortho.js';
import OSM_FULL from '../../../data/osm.json'; // same module main.js imports (deduped): unfiltered POIs incl. shop-block claims
import { loadProp, placeProp } from '../propGLB.js';
import gHoneylocust from '../../../../assets/glb/props/tree-honeylocust.glb';
import gLondonplane from '../../../../assets/glb/props/tree-londonplane.glb';
import gPinoak from '../../../../assets/glb/props/tree-pinoak.glb';
import gLinden from '../../../../assets/glb/props/tree-linden.glb';
import gZelkova from '../../../../assets/glb/props/tree-zelkova.glb';
import gCherry from '../../../../assets/glb/props/tree-cherry.glb';
import gSpruce from '../../../../assets/glb/props/tree-spruce.glb';
import gGrate from '../../../../assets/glb/props/grate-square.glb';
import gPit from '../../../../assets/glb/props/grate-pit.glb';
import { ARCH, buildArch, treeMaterial, impostorGeometry, impostorMaterial, pitTexture, pitGeometry } from './treegeo.js';

export const name = 'greenery';
export const disables = ['streetTrees', 'osmTrees', 'grates', 'parkTrees', 'campusTrees', 'pathTrees'];

const NEAR = 55, MID = 150, FAR = 1500;
// leaf colour classes (sRGB-ish multipliers on the light-grey foliage): see make_data.py col()
const COLS = [0x9cbb4e, 0x86b04a, 0x4f7a32, 0x5b7d36, 0x6a9440, 0x6f9a42, 0x75a04a, 0x6a3a3c];
// size from DBH (inches): crown diameter / height multipliers per archetype
const SZ = [[1.05, 1.0], [1.1, 1.05], [0.72, 1.1], [0.9, 0.97], [1.0, 1.02], [0.85, 0.62], [0.55, 1.15]];
// streets whose trees stand in square steel grates (Huntington, Mass Ave: ortho + Mapillary); elsewhere open pits
const GRATE_STREETS = /Huntington|Massachusetts|Boylston|Gainsborough|Opera|Columbus/;
// round-1 campusSouth/landscape.js already plants these courtyards (no fill here to avoid doubling)
const CS_REGIONS = [[-360, -130, 110, 390], [60, 250, 190, 370], [-60, 60, 470, 580]];
const PARK_K = new Set(['landuse=grass', 'leisure=park', 'leisure=garden', 'leisure=common', 'landuse=village_green', 'landuse=recreation_ground']);
const NO_TREE_K = new Set(['leisure=pitch', 'leisure=playground', 'natural=water', 'amenity=parking', 'leisure=track', 'natural=sand', 'landuse=construction', 'highway=pedestrian', 'landuse=railway', 'natural=wetland', 'leisure=bleachers']);

/** distance-banded instanced impostors with a per-instance atlas cell */
class FarBanded {
  constructor(scene, geo, mat, items, rMin, rMax) {
    Object.assign(this, { items, rMin, rMax });
    const cap = Math.max(1, items.length);
    this.cell = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
    geo.setAttribute('iCell', this.cell);
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.name = 'greenery-far'; this.mesh.receiveShadow = false; this.mesh.castShadow = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const it of items) it.fm = new THREE.Matrix4().compose(new THREE.Vector3(it.x, it.y, it.z), q.setFromEuler(e.set(0, it.ry, 0)), new THREE.Vector3(it.fw, it.fh, it.fw));
    this.mesh.count = 0; scene.add(this.mesh);
  }
  update(px, pz) {
    const r0 = this.rMin ** 2, r1 = this.rMax ** 2; let n = 0;
    for (const it of this.items) {
      const d2 = (it.x - px) ** 2 + (it.z - pz) ** 2; if (d2 < r0 || d2 >= r1) continue;
      this.mesh.setMatrixAt(n, it.fm); this.mesh.setColorAt(n, it.col); this.cell.setX(n, it.a); n++;
    }
    this.mesh.count = n; this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; this.cell.needsUpdate = true;
    if (n) this.mesh.computeBoundingSphere();
  }
}

export async function build(ctx, S) {
  const { geo, SW_Y } = S;
  const rand = rng(1817);
  const lists = ARCH.map(() => []);
  const all = [];
  const grates = [], pits = [];
  const SHOP_RE = /^shop=|^amenity=(restaurant|cafe|fast_food|bar|pub|bank|pharmacy|ice_cream|clinic|dentist)|^craft=|^office=/;
  const shopGrid = new Map();
  for (const p of OSM_FULL.pois || ctx.data.pois || []) if (SHOP_RE.test(p.kind || '')) { const k = Math.floor(p.x / 10) * 100003 + Math.floor(p.z / 10); (shopGrid.get(k) || shopGrid.set(k, []).get(k)).push(p); }
  const shopNear = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of shopGrid.get((Math.floor(x / 10) + i) * 100003 + Math.floor(z / 10) + j) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 100) return true; return false; };
  const stats = { shop: 0, shopMoved: 0, bprd: 0, ortho: 0, osm: 0, fill: 0, keepOut: 0, building: 0, road: 0, clamped: 0, pits: 0 };
  const onPark = (x, z) => geo.areasAt(x, z).some((a) => PARK_K.has(a.k));
  const inCS = (x, z) => CS_REGIONS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const near = new Map(); // 4 m hash of placed trunks (dedupe OSM vs BPRD)
  const hk = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4);
  const nearTree = (x, z, r) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of near.get(hk(x + i * 4, z + j * 4)) || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true;
    return false;
  };

  /** common placement tests; returns ground y or null */
  const site = (x0, z0, grateOK) => {
    let x = x0, z = z0, rc = geo.roadClear(x, z);
    // inventory trunks stand at the curb; the game's curb (estimated carriageway width) may sit up to ~3 m further out:
    // snap the trunk to 0.7 m behind the drawn curb
    for (let k = 0; k < 3 && rc < 0.7 && grateOK; k++) {
      const nr = geo.nearestRoad(x, z, 20); if (!nr || nr.d < 0.05 || 0.7 - nr.excess > 3) break;
      const f = (0.75 - nr.excess) / nr.d; x += (x - nr.px) * f; z += (z - nr.pz) * f;
      rc = geo.roadClear(x, z);
    }
    if (Math.hypot(x - x0, z - z0) > 3.2) { stats.road++; return null; }
    if (S.inKeepOut(x, z)) { stats.keepOut++; return null; }
    if (geo.inBuilding(x, z, 0.4)) { stats.building++; return null; }
    if (rc < 0.3 || geo.railClear(x, z) < 1.6) { stats.road++; return null; }
    if (!grateOK && !geo.free(x, z, 0.15)) return null; // fill only: keep-out-aware occupancy
    if (onPark(x, z)) return { x, z, y: 0, curb: false };
    return { x, z, y: rc < 7 ? SW_Y : 0.05, curb: grateOK && rc < 7 };
  };
  const add = (x, z, a, colIdx, dbh, src) => {
    const s = site(x, z, src !== 'fill');
    if (!s) return false;
    x = s.x; z = s.z;
    let D = THREE.MathUtils.clamp((2.0 + 0.37 * dbh) * SZ[a][0], 1.6, 19);
    let H = THREE.MathUtils.clamp((4.0 + 0.43 * dbh) * SZ[a][1], 3.2, 25);
    if (a === 5) H = Math.min(H, 9);
    // shopfronts (wall with a shop/food/service POI within 10 m): trunk >= 1.5 m from the facade, crown clear of awnings
    const ws = ctx.footprints.nearestWall(x, z, Math.max(D / 2, 3));
    const shop = ws && shopNear(ws.px, ws.pz);
    if (shop && ws.dist < 1.5) {
      const nx = x + ws.nx * (1.5 - ws.dist), nz = z + ws.nz * (1.5 - ws.dist);
      if (geo.roadClear(nx, nz) < 0.4 || S.inKeepOut(nx, nz)) { stats.shop++; return false; }
      x = nx; z = nz; stats.shopMoved++;
    }
    // crowns must not cut into buildings (e.g. 309-311 Huntington's one-storey front): clamp to wall distance
    const w = ctx.footprints.nearestWall(x, z, D / 2 + (shop ? 1.7 : 0));
    if (w) {
      const r = shop ? Math.max(0.9, w.dist - 1.7) : Math.max(1.0, w.dist + 0.4);
      if (r < D / 2) { H = Math.max(3.2, H * (0.65 + 0.35 * (2 * r) / D)); D = 2 * r; stats.clamped++; }
      // a tree crowded right against a low building stays below its roof line + 1 m
      if (w.dist < 2.5 && w.b.h && w.b.h < H) H = Math.max(3.2, Math.min(H, w.b.h + 1));
    }
    // crowns also stay clear of every siteKeepOut polygon (e.g. 309-311 Huntington's shop-strip extension, which is not a
    // footprint): sample the crown rim (+0.3 m margin) and shrink the crown until clear; drop the tree if even 1 m fails
    const rimHit = (r) => { for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2; if (S.inKeepOut(x + Math.cos(t) * r, z + Math.sin(t) * r)) return true; } return false; };
    if (rimHit(D / 2 + 0.3) || rimHit(D / 4)) {
      let r = D / 2; while (r > 1.0 && (rimHit(r + 0.3) || rimHit(r / 2))) r -= 0.4;
      if (r <= 1.0 && (rimHit(1.3) || rimHit(0.5))) { stats.keepOut++; return false; }
      H = Math.max(3.2, H * (0.65 + 0.35 * (2 * r) / D)); D = 2 * r; stats.clamped++;
    }
    const A = ARCH[a];
    const c = new THREE.Color(COLS[colIdx] ?? COLS[4]);
    const j = 0.9 + rand() * 0.2; c.multiplyScalar(j); c.g *= 0.97 + rand() * 0.06;
    const it = { x, y: s.y, z, ry: rand() * Math.PI * 2, s: [D / A.W0, H / A.H0, D / A.W0], col: c, a, fw: D, fh: H };
    lists[a].push(it); all.push(it);
    S.circ(x, z, A.trunkR * Math.max(0.6, D / A.W0) + 0.05, 3);
    geo.occupy(x, z, 0.9); S.treeOcc.add(x, z);
    const k = hk(x, z); if (!near.has(k)) near.set(k, []); near.get(k).push([x, z]);
    if (s.curb && s.y === SW_Y) {
      const nr = geo.nearestRoad(x, z, 14);
      const ry = nr ? Math.atan2(nr.s.bx - nr.s.ax, nr.s.bz - nr.s.az) : 0;
      (nr && GRATE_STREETS.test(nr.r.name || '') ? grates : pits).push({ x, y: s.y + 0.006, z, ry });
    }
    stats[src]++;
    return true;
  };

  // ---------------------------------------------------------------- 1. BPRD inventory (real positions + species)
  for (let i = 0; i < TREES.length; i += 5) add(TREES[i] / 10, TREES[i + 1] / 10, TREES[i + 2], TREES[i + 3], TREES[i + 4], 'bprd');
  for (const [x, z, a, c, d] of ORTHO_TREES) add(x, z, a, c, d, 'ortho');
  for (let i = 0; i < PITS.length; i += 2) {
    const x = PITS[i] / 10, z = PITS[i + 1] / 10;
    if (nearTree(x, z, 2)) continue;
    const s = site(x, z, true); if (!s || s.y !== SW_Y) continue;
    const px = s.x, pz = s.z;
    const nr = geo.nearestRoad(x, z, 14);
    pits.push({ x: px, y: s.y + 0.006, z: pz, ry: nr ? Math.atan2(nr.s.bx - nr.s.ax, nr.s.bz - nr.s.az) : 0 }); geo.occupy(px, pz, 0.7); stats.pits++;
  }
  // ---------------------------------------------------------------- 2. OSM trees not in the inventory
  const pick = (h) => { const v = (h % 1000) / 1000; return v < 0.3 ? [1, 3] : v < 0.55 ? [3, 4] : v < 0.72 ? [4, 5] : v < 0.85 ? [0, 0] : v < 0.94 ? [2, 2] : [6, 2]; };
  for (const [x, z] of ctx.data.trees) {
    if (Math.hypot(x, z) > S.R_MAX || nearTree(x, z, 4)) continue;
    const h = hashStr(`${x.toFixed(1)},${z.toFixed(1)}`), [a, c] = pick(h);
    add(x, z, a, c, 8 + (h >> 4) % 16, 'osm');
  }
  // ---------------------------------------------------------------- 3. sparse fill on lawns/parks the inventory doesn't cover
  const shoelace = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(s / 2); };
  for (const A of geo.areas) {
    if (!PARK_K.has(A.k)) continue;
    const b = A.bb, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, d0 = Math.hypot(cx, cz);
    if (d0 > S.R_MAX) continue;
    const area = shoelace(A.a.p) - (A.a.holes || []).reduce((s, h) => s + shoelace(h), 0);
    if (area < 150) continue;
    // inventoried park (e.g. Back Bay Fens): its real trees are already placed
    let inv = 0;
    for (let i = 0; i < TREES.length && inv < 4; i += 5) { const x = TREES[i] / 10, z = TREES[i + 1] / 10; if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && geo.pip(x, z, A.a.p)) inv++; }
    if (inv >= 4 && area / inv < 2500) continue;
    const spacing = area > 20000 ? 15 : 12;
    const fill = (A.k === 'landuse=grass' ? 0.28 : 0.4) * (d0 < 800 ? 1 : 0.6);
    let n = Math.min(600, Math.round(area / (spacing * spacing) * fill)), tries = n * 6;
    const ar = rng(hashStr('g' + A.a.p[0].join(',')));
    while (n > 0 && tries-- > 0) {
      const x = b.minX + ar() * (b.maxX - b.minX), z = b.minZ + ar() * (b.maxZ - b.minZ);
      if (!geo.pip(x, z, A.a.p) || (A.a.holes || []).some((hh) => geo.pip(x, z, hh))) continue;
      if (inCS(x, z) || geo.inBuilding(x, z, 3) || geo.roadClear(x, z) < 2 || geo.railClear(x, z) < 5) continue;
      if (geo.footClear(x, z, null, 8) < 1.4 || geo.areasAt(x, z).some((o) => NO_TREE_K.has(o.k))) continue;
      if (nearTree(x, z, spacing * 0.7) || !geo.free(x, z, spacing * 0.35)) continue;
      const h = hashStr(`${Math.round(x)}:${Math.round(z)}`), [a, c] = pick(h);
      if (add(x, z, a, c, 10 + (h >> 5) % 18, 'fill')) n--;
    }
  }

  // ---------------------------------------------------------------- meshes
  const mat = treeMaterial();
  const reg = (b) => { S.updaters.push(b); return b; };
  // geometry: per-species Blender models (assets/blender/props/tree-*.blend -> assets/glb/props/tree-*.glb) through the
  // lead's shared loader: near model < NEAR m, LOD1 model NEAR..MID m (one material each, swapped for the shared tree
  // material). Beyond MID: one procedural impostor mesh. JS geometry (treegeo.js) only as the ?noglb / failure fallback.
  const noglb = /noglb/.test(globalThis.location?.search || '');
  const GLB = [gHoneylocust, gLondonplane, gPinoak, gLinden, gZelkova, gCherry, gSpruce];
  const NAMES = ['honeylocust', 'londonplane', 'pinoak', 'linden', 'zelkova', 'cherry', 'spruce'];
  const prop = async (bytes, m) => {
    if (noglb) return null;
    try {
      const P = await loadProp(ctx, bytes);
      if (P.near.length !== 1 || !P.near[0].geo.attributes.color && m === mat) return null;
      // gltfpack quantises texcoords and stores the remap as KHR_texture_transform on the GLB material's map: bake it
      // into the uv attribute before the material is swapped for the shared one (whose atlas has no transform)
      const fix = ({ geo, mat: gm }) => {
        const uv = geo.attributes.uv, t = gm && gm.map;
        if (uv && t && !geo.userData.uvBaked) {
          for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * t.repeat.x + t.offset.x, uv.getY(k) * t.repeat.y + t.offset.y);
          uv.needsUpdate = true; geo.userData.uvBaked = true;
        }
        return { geo, mat: m };
      };
      return { near: [fix(P.near[0])], far: P.far.slice(0, 1).map(fix) };
    } catch (e) { console.error('[greenery] glb', e); return null; }
  };
  let nGlb = 0;
  for (let i = 0; i < ARCH.length; i++) {
    if (!lists[i].length) continue;
    const P = await prop(GLB[i], mat);
    if (P && P.far.length) { placeProp(ctx, S, P, lists[i], { name: 'tree-' + NAMES[i], rMax: NEAR, farMax: MID, castShadow: true }); nGlb++; continue; }
    reg(new Banded(ctx.scene, buildArch(i, 'near'), mat, lists[i], { rMax: NEAR, castShadow: true, name: 'greenery-near-' + i }));
    reg(new Banded(ctx.scene, buildArch(i, 'mid'), mat, lists[i], { rMin: NEAR, rMax: MID, castShadow: true, name: 'greenery-mid-' + i }));
  }
  reg(new FarBanded(ctx.scene, impostorGeometry(), impostorMaterial(), all, MID, FAR));
  const pitMat = new THREE.MeshStandardMaterial({ map: pitTexture(), roughness: 0.9, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const [bytes, items, name, fb] of [[gGrate, grates, 'grate-square', () => pitGeometry(0, 1.25, 1.25)], [gPit, pits, 'grate-pit', () => pitGeometry(1, 1.1, 1.7)]]) {
    const P = await prop(bytes, pitMat);
    if (P) placeProp(ctx, S, P, items, { name, rMax: 160, castShadow: false });
    else reg(new Banded(ctx.scene, fb(), pitMat, items, { rMax: 160, name }));
  }
  console.log(`[greenery] trees ${all.length} [blender glb species ${nGlb}/7] (bprd ${stats.bprd}, ortho ${stats.ortho}, osm ${stats.osm}, fill ${stats.fill}) per-arch ${lists.map((l) => l.length).join('/')}, grates ${grates.length}, pits ${pits.length} (empty ${stats.pits}); rejected keepOut ${stats.keepOut} building ${stats.building} road ${stats.road}; crowns clamped ${stats.clamped}; shopfront moved ${stats.shopMoved} dropped ${stats.shop}`);
}
