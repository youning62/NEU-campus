// streetscape sub-module 'greenery' (owner: greenery agent; brief research/dispatch/streetscape/greenery.md).
// Street trees from the City of Boston BPRD tree inventory (PDDL; real position, species, DBH -> size), checked against
// the 2023 BPDA ortho (positions match trunks within ~1-2 m). Empty planting sites become bare pits. OSM-mapped trees not
// in the inventory are added. Lawns/parks without inventory coverage get a sparse fill. Everything stays outside
// ctx.siteKeepOut, roads, the rail reservation and building footprints; crowns are clamped so they don't poke into walls.
// r2: sizes from the 2024 City of Boston LiDAR tree centroids (measured height + crown) where a tree matches one, else a
// DBH allometry calibrated on those matches; prominent private / institutional trees near public streets come from the
// unmatched LiDAR crowns (>= 6 m) in the campus box.
// LODs: near (< NEAR m) full smooth crowns + leaf cards, mid (< MID m) smooth lumps, far = one instanced impostor mesh.
import * as THREE from 'three';
import { Banded } from '../inst.js';
import { rng, hashStr } from '../../../core/util.js';
import { TREES, PITS, LIDAR } from './data.js';
import { ORTHO_TREES } from './ortho.js';
import { BEDS } from './beds.js';
import { WC_REGION, WC_EXCL, WEST } from './westcampus.js'; // west campus LiDAR crowns (section 4c), generated
import { RUNS as FENCE_RUNS } from '../fences-railings/runs.js'; // read-only: St Stephen yard lines (fence position)
import OSM_FULL from '../../../data/osm.json'; // same module main.js imports (deduped): unfiltered POIs incl. shop-block claims
import { loadProp, placeProp } from '../propGLB.js';
import { FAST_BOUNDS, instSphere, uploadRange } from '../../lib/instBounds.js'; // perf pass (?perfband=0 = old path)
import gHoneylocust from '../../../../assets/glb/props/tree-honeylocust.glb';
import gLondonplane from '../../../../assets/glb/props/tree-londonplane.glb';
import gPinoak from '../../../../assets/glb/props/tree-pinoak.glb';
import gLinden from '../../../../assets/glb/props/tree-linden.glb';
import gZelkova from '../../../../assets/glb/props/tree-zelkova.glb';
import gCherry from '../../../../assets/glb/props/tree-cherry.glb';
import gSpruce from '../../../../assets/glb/props/tree-spruce.glb';
import gOak from '../../../../assets/glb/props/tree-oak.glb';
import gWillow from '../../../../assets/glb/props/tree-willow.glb';
import gGrate from '../../../../assets/glb/props/grate-square.glb';
import gPit from '../../../../assets/glb/props/grate-pit.glb';
import gGrass from '../../../../assets/glb/props/planting-grass.glb';
import gHedge from '../../../../assets/glb/props/planting-hedge.glb';
import { ARCH, buildArch, treeMaterial, impostorGeometry, impostorMaterial, pitTexture, pitGeometry } from './treegeo.js';
import { getSeason, onSeason } from '../../../core/season.js';
import { loadBare } from '../../lib/bareTrees.js';
import { LAWN_Y0, RYD_BEDS } from '../../ground/plan.js'; // groundplan lawns OSM does not tag (Ryder bank / island): trees at grade; Ryder beds
import { treeColor, LEAF_ALPHA, EVERGREEN_ARCH, bareImpostorAtlas } from './seasons.js';

export const name = 'greenery';
export const disables = ['streetTrees', 'osmTrees', 'grates', 'parkTrees', 'campusTrees', 'pathTrees'];

const NEAR = 55, MID = 150, FAR = 1500;
// rare / small species (cherry, spruce, willow) draw their near model to NEAR_ONLY m and then the impostor (no LOD1 band):
// keeps trees <= 16 draw calls in any view (6 species x 2 bands + 3 near-only + 1 impostor)
const NEAR_ONLY = new Set([5, 6, 8]), NEAR2 = 75;
// campus box (Snell / Curry loop, Krentzman + Centennial quads, ISEC / EXP, West Village): full LOD distances inside;
// outside (cheaper): near <= 30 m, LOD1 <= 80 m, then impostors. CAMPUS_BOX united with ctx.coreCenter / coreRadius when present.
export const CAMPUS_BOX = { x0: -380, x1: 250, z0: -80, z1: 400 };
const LOD_IN = { near: NEAR, mid: MID, nearOnly: NEAR2 }, LOD_OUT = { near: 30, mid: 80, nearOnly: 40 };
// leaf colour classes (sRGB-ish multipliers on the light-grey foliage): see make_data.py col()
// r4 (photo-fix): lighter, more varied mid greens (owner's 360 photos: light honey locust / zelkova, mid oak / elm / linden)
const COLS = [0xb2cf62, 0x9cc65a, 0x6f9c48, 0x7fa64c, 0x8ab552, 0x92ba56, 0x9cc260, 0x7a4648, 0x56803e]; // 8: hemlock / spruce
// DBH allometry (cm), fitted to the BPRD trees matched to the 2024 LiDAR crowns (medians: 60 cm DBH -> 17-19 m, crown
// 12-13 m) and lifted to the urban-tree-database range (60 cm -> ~18-20 m tall, 13-15 m crown):
//   H = (3.2 + 0.25 cm) * kH (<= Hmax), D = (1.5 + 0.21 cm) * kW (<= 26 m); per archetype [kW, kH, Hmax]
const K = [[1.05, 0.95, 22], [1.1, 1.0, 28], [0.8, 1.05, 26], [0.95, 0.95, 24], [1.0, 1.0, 26], [0.95, 0.7, 10], [0.5, 1.1, 26], [1.15, 1.0, 26], [1.25, 0.95, 22]];
const allo = (a, dbh) => { const cm = dbh * 2.54, k = K[a]; return [Math.min(26, Math.max(1.6, (1.5 + 0.21 * cm) * k[0])), Math.min(k[2], Math.max(3.2, (3.2 + 0.25 * cm) * k[1]))]; };
// streets whose trees stand in square steel grates (Huntington, Mass Ave: ortho + Mapillary); elsewhere open pits
// explicit point removals [x, z, r]: drop only a tree whose trunk lands within r m of (x, z) (whatever its source).
// For data trees that owner photos show are not there; neighbouring crowns are untouched (no keep-out polygon).
const TREE_REMOVE = [
  [46.3, 127.4, 1.5],   // Snell Library NW plaza, LiDAR crown at the camera spot (photo14: open sky over the paver peninsula / brick plaza)
];
const removedAt = (x, z) => TREE_REMOVE.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r);
// hidden trees [x, z, r]: a placed tree whose trunk lands within r m of (x, z) is not drawn and gets no collider, but keeps its
// random draws and its occupancy, so every later tree / prop stays exactly where and as it was (use for 'fill' trees)
const TREE_HIDE = [
  [-121.4, 319.7, 1.0], // Centennial Common west lawn north of Ryder Hall: random-fill zelkova, no LiDAR 2024 crown there
];
const hiddenAt = (x, z) => TREE_HIDE.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r);
const GRATE_STREETS = /Huntington|Massachusetts|Boylston|Gainsborough|Opera|Columbus/;
// round-1 campusSouth/landscape.js already plants these courtyards (no fill here to avoid doubling)
const CS_REGIONS = [[-360, -130, 110, 390], [60, 250, 190, 370], [-60, 60, 470, 580]];
const PARK_K = new Set(['landuse=grass', 'leisure=park', 'leisure=garden', 'leisure=common', 'landuse=village_green', 'landuse=recreation_ground']);
const NO_TREE_K = new Set(['leisure=pitch', 'leisure=playground', 'natural=water', 'amenity=parking', 'leisure=track', 'natural=sand', 'landuse=construction', 'highway=pedestrian', 'landuse=railway', 'natural=wetland', 'leisure=bleachers']);

// perf pass: bumped whenever per-tree LOD limits / colours change (bandsFor, seasons): the bands' typed-array caches of
// those values (FAST_BOUNDS, lib/instBounds.js) are rebuilt on their next update
let bandGen = 0;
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
    if (FAST_BOUNDS) { // perf pass: same test and the same float32 values, from typed-array caches of the item data
      const items = this.items, N = items.length;
      if (!this._FM || this._FM.length !== N * 16) { // static per tree: position, impostor matrix, atlas cell
        this._X = new Float64Array(N); this._Z = new Float64Array(N); this._FM = new Float32Array(N * 16); this._A = new Float32Array(N);
        for (let i = 0; i < N; i++) { const it = items[i]; this._X[i] = it.x; this._Z[i] = it.z; it.fm.toArray(this._FM, i * 16); this._A[i] = it.a; }
        this._gen = -1;
      }
      if (this._gen !== bandGen || this._r0 !== r0) { // per season: start distance, tint
        this._gen = bandGen; this._r0 = r0; this._T = this._T || new Float64Array(N); this._C = this._C || new Float32Array(N * 3);
        for (let i = 0; i < N; i++) { const it = items[i]; this._T[i] = Math.max(r0, (it.r0 ?? MID) ** 2); it.col.toArray(this._C, i * 3); }
      }
      const X = this._X, Z = this._Z, T = this._T, FM = this._FM, C = this._C, A = this._A;
      const IM = this.mesh.instanceMatrix.array, IC = this.mesh.instanceColor.array, IA = this.cell.array;
      for (let i = 0; i < N; i++) {
        const d2 = (X[i] - px) ** 2 + (Z[i] - pz) ** 2; if (d2 < T[i] || d2 >= r1) continue;
        const a = i * 16, b = n * 16;
        for (let k = 0; k < 16; k++) IM[b + k] = FM[a + k];
        IC[n * 3] = C[i * 3]; IC[n * 3 + 1] = C[i * 3 + 1]; IC[n * 3 + 2] = C[i * 3 + 2]; IA[n] = A[i]; n++;
      }
    } else for (const it of this.items) {
      const d2 = (it.x - px) ** 2 + (it.z - pz) ** 2; if (d2 < Math.max(r0, (it.r0 ?? MID) ** 2) || d2 >= r1) continue;
      this.mesh.setMatrixAt(n, it.fm); this.mesh.setColorAt(n, it.col); this.cell.setX(n, it.a); n++;
    }
    this.mesh.count = n; this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; this.cell.needsUpdate = true;
    uploadRange(this.mesh.instanceMatrix, n * 16); uploadRange(this.mesh.instanceColor, n * 3); uploadRange(this.cell, n);
    if (n) instSphere(this.mesh);
  }
}

export async function build(ctx, S) {
  const { geo, SW_Y } = S;
  const rand = rng(1817);
  // ?treedbg=x,z,r (local test builds): log LiDAR crown decisions and the placed trees near (x, z)
  const TDBG = (/treedbg=([-0-9.]+),([-0-9.]+),([0-9.]+)/.exec(globalThis.location?.search || '') || []).slice(1).map(Number);
  const lists = ARCH.map(() => []);
  const all = [];
  const grates = [], pits = [];
  const SHOP_RE = /^shop=|^amenity=(restaurant|cafe|fast_food|bar|pub|bank|pharmacy|ice_cream|clinic|dentist)|^craft=|^office=/;
  const shopGrid = new Map();
  for (const p of OSM_FULL.pois || ctx.data.pois || []) if (SHOP_RE.test(p.kind || '')) { const k = Math.floor(p.x / 10) * 100003 + Math.floor(p.z / 10); (shopGrid.get(k) || shopGrid.set(k, []).get(k)).push(p); }
  const shopNear = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of shopGrid.get((Math.floor(x / 10) + i) * 100003 + Math.floor(z / 10) + j) || []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 100) return true; return false; };
  const stats = { shop: 0, shopMoved: 0, bprd: 0, ortho: 0, osm: 0, private: 0, fill: 0, keepOut: 0, building: 0, road: 0, clamped: 0, pits: 0, lidar: 0, west: 0, westkerb: 0, claimHidden: 0 };
  // ---- site claims (ctx.treeClaims, API note at section 4b): trunks of greenery's own trees inside a claim polygon are hidden
  const CLAIMS = [];
  try {
    const okPt = (q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1]);
    for (const c of Array.isArray(ctx.treeClaims) ? ctx.treeClaims : []) {
      const poly = Array.isArray(c?.poly) ? c.poly.filter(okPt).map((q) => [+q[0], +q[1]]) : [];
      const trees = Array.isArray(c?.trees) ? c.trees.filter((t) => t && Number.isFinite(+t.x) && Number.isFinite(+t.z)) : [];
      if (poly.length < 3 && !trees.length) continue;
      let a = 1e9, b = 1e9, cc = -1e9, d = -1e9; for (const [x, z] of poly) { a = Math.min(a, x); b = Math.min(b, z); cc = Math.max(cc, x); d = Math.max(d, z); }
      CLAIMS.push({ id: String(c.id ?? CLAIMS.length), poly: poly.length > 2 ? poly : null, trees, a, b, c: cc, d });
    }
  } catch (e) { console.error('[greenery] ctx.treeClaims', e); }
  const claimAt = (x, z) => CLAIMS.length > 0 && CLAIMS.some((k) => k.poly && x >= k.a && x <= k.c && z >= k.b && z <= k.d && geo.pip(x, z, k.poly));
  // ---- west campus region gate (westcampus.js): the survey region with the Snell exclusion X cut out, and X itself
  const ring = (f) => { const p = []; for (let i = 0; i + 1 < f.length; i += 2) p.push([f[i] / 100, f[i + 1] / 100]); return p; };
  const WR = ring(WC_REGION), WX = ring(WC_EXCL);
  const bbOf = (p) => p.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
  const bR = bbOf(WR), bX = bbOf(WX);
  const inWR = (x, z) => x > bR[0] && x < bR[2] && z > bR[1] && z < bR[3] && geo.pip(x, z, WR);
  const edgeD = (x, z, P) => {
    let m = 1e9;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, az] = P[j], [bx, bz] = P[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t));
    }
    return m;
  };
  // signed distance to X (negative inside); to the region edge (negative outside)
  const exclD = (x, z) => (x < bX[0] - 40 || x > bX[2] + 40 || z < bX[1] - 40 || z > bX[3] + 40 ? 40 : geo.pip(x, z, WX) ? -edgeD(x, z, WX) : edgeD(x, z, WX));
  const regD = (x, z) => (inWR(x, z) ? edgeD(x, z, WR) : -edgeD(x, z, WR));
  // drawn crown reach per crown radius D / 2: the impostor's top quad (0.9 D square, any yaw: corners at 0.636 D) at the
  // trunk, the near / LOD1 models (leaf cards past the template width) at the leaned crown centre
  const IMP_K = 1.28, MOD_K = 1.15;
  // a crown (dry-run geometry of add()) that stays >= 0.5 m inside the region and >= 1 m from X at any LOD
  const crownIn = (g) => !!g && inWR(g.x, g.z) && regD(g.x, g.z) - 0.5 >= IMP_K * g.D / 2 && regD(g.x + g.lx, g.z + g.lz) - 0.5 >= MOD_K * g.D / 2
    && exclD(g.x, g.z) - 1.0 >= IMP_K * g.D / 2 && exclD(g.x + g.lx, g.z + g.lz) - 1.0 >= MOD_K * g.D / 2;
  // ---- site keep-out with opt-in: polygons flagged poly.trees === 'greenery' (set by the site modules) let greenery plant
  // its LiDAR / inventory trees inside; every other keep-out polygon still blocks. ?gtrees=1 (local test builds only)
  // flags the keep-outs under the Centennial Common / Krentzman Quadrangle labels from this side, to verify.
  const KO = (ctx.siteKeepOut || []).filter((p) => Array.isArray(p) && p.length > 2);
  const gtest = /gtrees=1/.test(globalThis.location?.search || '');
  if (gtest) {
    for (const nm of ['Centennial Common', 'Krentzman Quadrangle']) {
      const l = (ctx.labels?.list || []).find((q) => q.name === nm); if (!l) continue;
      for (const p of KO) if (geo.pip(l.x, l.z, p)) { p.trees = 'greenery'; console.log(`[greenery] ?gtrees test flag: keep-out under '${nm}' (${p.length} pts, first [${p[0].map((v) => v.toFixed(1))}])`); }
    }
  }
  const KOB = KO.map((p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return { p, a, b, c, d, f: p.trees === 'greenery' }; });
  const koAt = (x, z, flagged) => KOB.some((k) => k.f === flagged && x >= k.a && x <= k.c && z >= k.b && z <= k.d && geo.pip(x, z, k.p));
  const inKO = (x, z) => koAt(x, z, false);           // blocking keep-out (unflagged)
  const blockKO = (x, z) => inKO(x, z) || (S.inKeepOut(x, z) && !koAt(x, z, true)); // + any keep-out S knows, unless flagged
  const inFlag = (x, z) => koAt(x, z, true);          // greenery-planted site ground
  stats.campus = 0; stats.flagged = KOB.filter((k) => k.f).length;
  const cc = ctx.coreCenter, cr = ctx.coreRadius;
  // union: the perf core circle (main.js: 60,60 r190) misses Centennial, the Snell/Curry loop and West Village
  const inCore = Number.isFinite(cr) && cc ? (x, z) => Math.hypot(x - (cc.x ?? cc[0]), z - (cc.z ?? cc[1])) < cr : () => false;
  const inCampus = (x, z) => (x > CAMPUS_BOX.x0 && x < CAMPUS_BOX.x1 && z > CAMPUS_BOX.z0 && z < CAMPUS_BOX.z1) || inCore(x, z);
  // collider probe (engine colliders have no query): a 1.5 m circle at the trunk that gets pushed = something solid nearby
  const _pv = new THREE.Vector3();
  const nearCollider = (x, z, r = 1.5) => { if (!ctx.colliders?.resolve) return false; _pv.set(x, 0, z); ctx.colliders.resolve(_pv, r, 1.8); return Math.abs(_pv.x - x) + Math.abs(_pv.z - z) > 1e-4; };
  // unmatched LiDAR centroids (campus box): size OSM / ortho trees, then become the prominent private trees
  const lid = [], lidGrid = new Map(), lk = (x, z) => Math.floor(x / 5) * 100003 + Math.floor(z / 5);
  for (let i = 0; i < LIDAR.length; i += 4) { const o = { x: LIDAR[i] / 10, z: LIDAR[i + 1] / 10, h: LIDAR[i + 2] / 10, d: LIDAR[i + 3] / 10, used: false }; lid.push(o); const k = lk(o.x, o.z); (lidGrid.get(k) || lidGrid.set(k, []).get(k)).push(o); }
  const lidNear = (x, z, r = 3) => { let b = null, bd = r * r; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of lidGrid.get(lk(x + i * 5, z + j * 5)) || []) { const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (!o.used && d < bd) { b = o; bd = d; } } return b; };
  // shopfront edges with awning depth from the shop blocks (ctx.shopfronts, main's hook) when present
  // tolerant of the entry shape: {edge:[[x,z],[x,z]]} (main's contract), {edge:[{x,z},{x,z}]}, {a,b}; malformed -> skipped
  const ptOf = (q) => (Array.isArray(q) && q.length >= 2 && Number.isFinite(+q[0]) && Number.isFinite(+q[1]) ? [+q[0], +q[1]] : q && Number.isFinite(+q.x) && Number.isFinite(+q.z) ? [+q.x, +q.z] : null);
  const SFN = (Array.isArray(ctx.shopfronts) ? ctx.shopfronts : []).map((f) => {
    const e = f?.edge || (f?.a && f?.b ? [f.a, f.b] : null); const A = e && ptOf(e[0]), B = e && ptOf(e[1]);
    return A && B ? { edge: [A, B], awningDepth: Number.isFinite(+f.awningDepth) ? +f.awningDepth : 1.7 } : null;
  }).filter(Boolean);
  const SF = SFN.length ? SFN : null, sfGrid = new Map();
  if (SF) for (const f of SF) { const [[ax, az], [bx, bz]] = f.edge, n = Math.ceil(Math.hypot(bx - ax, bz - az) / 5) + 1; for (let i = 0; i <= n; i++) { const k = Math.floor((ax + (bx - ax) * i / n) / 10) * 100003 + Math.floor((az + (bz - az) * i / n) / 10); const l = sfGrid.get(k) || sfGrid.set(k, []).get(k); if (!l.includes(f)) l.push(f); } }
  const sfNear = (x, z, r) => {
    let best = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of sfGrid.get((Math.floor(x / 10) + i) * 100003 + Math.floor(z / 10) + j) || []) {
      const [[ax, az], [bx, bz]] = f.edge, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < r && (!best || d < best.dist)) best = { dist: d, nx: d > 1e-3 ? (x - px) / d : 0, nz: d > 1e-3 ? (z - pz) / d : 0, aw: f.awningDepth ?? 1.7 };
    }
    return best;
  };
  const onPark = (x, z) => geo.areasAt(x, z).some((a) => PARK_K.has(a.k));
  const inCS = (x, z) => CS_REGIONS.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  const near = new Map(); // 4 m hash of placed trunks (dedupe OSM vs BPRD)
  const hk = (x, z) => Math.floor(x / 4) * 100003 + Math.floor(z / 4);
  const nearTree = (x, z, r) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of near.get(hk(x + i * 4, z + j * 4)) || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true;
    return false;
  };

  /** common placement tests; returns ground y or null */
  const site = (x0, z0, grateOK, campus = false) => {
    let x = x0, z = z0, rc = geo.roadClear(x, z);
    // inventory trunks stand at the curb; the game's curb (estimated carriageway width) may sit up to ~3 m further out:
    // snap the trunk to 0.7 m behind the drawn curb
    for (let k = 0; k < 3 && rc < 0.7 && grateOK; k++) {
      const nr = geo.nearestRoad(x, z, 20); if (!nr || nr.d < 0.05 || 0.7 - nr.excess > 3) break;
      const f = (0.75 - nr.excess) / nr.d; x += (x - nr.px) * f; z += (z - nr.pz) * f;
      rc = geo.roadClear(x, z);
    }
    if (Math.hypot(x - x0, z - z0) > 3.2) { stats.road++; return null; }
    if (blockKO(x, z)) { stats.keepOut++; return null; }
    if (geo.inBuilding(x, z, 0.4)) { stats.building++; return null; }
    if (rc < 0.3 || geo.railClear(x, z) < 1.6) { stats.road++; return null; }
    if (!grateOK && !campus && !geo.free(x, z, 0.15)) return null; // fill / private: keep-out-aware occupancy
    if (onPark(x, z) || LAWN_Y0.some((p) => geo.pip(x, z, p))) return { x, z, y: 0, curb: false };
    return { x, z, y: rc < 7 ? SW_Y : 0.05, curb: grateOK && rc < 7 };
  };
  // opt (west campus pass only): { rnd: own colour / yaw stream (the shared `rand` stays untouched), fit(x, z, cx, cz):
  // largest crown radius allowed at trunk (x, z) / crown centre (cx, cz) (region edge / Snell exclusion guard), lid }; or
  // { dry: true } (pickSp): return the crown geometry {x, z, lx, lz, D, H} before any random draw or registration
  const add = (x, z, a, colIdx, dbh, src, mH = 0, mD = 0, opt = null) => {
    const campusLike = src === 'campus' || src === 'west'; // 'westkerb': street-tree rules (kerb snap, pit)
    const s = site(x, z, src !== 'fill' && src !== 'private' && !campusLike, campusLike);
    if (!s) return false;
    x = s.x; z = s.z;
    if (removedAt(x, z)) { stats.removed = (stats.removed || 0) + 1; return false; }
    if (!mH && src !== 'fill' && !opt?.dry) { const o = lidNear(x, z); if (o) { o.used = true; mH = o.h; mD = o.d; } }
    let [D, H] = allo(a, dbh);
    if (src === 'private' || campusLike || src === 'westkerb') { H = mH; D = mD; }
    // OSM trees carry no size (their dbh is a guess): a matched LiDAR crown is the only measurement, so take it as is
    // (Krentzman Quad's ~20 m elm on the north lawn was shrunk to a 3 m sapling by the ratio test below; photos 3/5)
    else if (src === 'osm' && mH >= 4) { H = Math.min(K[a][2] + 4, mH); D = Math.min(26, mD); stats.lidar++; }
    else if (mH && mH > 0.5 * H && mH < 1.9 * H) { // LiDAR-measured (2024): trust it, within sane bounds of the allometry
      H = Math.min(K[a][2] + 4, mH); D = THREE.MathUtils.clamp(mD, 0.7 * D, 2.0 * D); stats.lidar++; // ortho check at 5 trees: LiDAR crowns match
    }
    // r4 (photo-fix): broad deciduous crowns. The templates are broad (W0 ~ H0); a tall, narrow LiDAR segment scaled
    // non-uniformly became a columnar 'lollipop'. Real campus trees (photos 1-14) are 15-24 m tall with 12-20 m crowns
    // that meet over the walks: LiDAR segments of a closed canopy under-measure the spread, so campus / private crowns
    // get +12 % and every broad species keeps D >= 0.6 H (upright pin-oak form >= 0.45 H). The clamps below still apply.
    if (!ARCH[a].conifer) {
      if (src === 'private' || campusLike) D *= 1.12;
      D = Math.min(26, Math.max(D, H * (a === 2 ? 0.45 : a === 5 ? 0.8 : 0.6)));
    } else D = Math.max(D, 0.42 * H); // hemlock / spruce: broad-based cone
    // shopfronts: trunk >= 1.5 m from the facade, crown clear of the awning. Edges + awning depth from ctx.shopfronts
    // when the shop blocks provide them, else a wall with a shop/food/service POI within 10 m and a 1.7 m awning
    let shopW = null;
    if (SF) shopW = sfNear(x, z, Math.max(D / 2 + 3, 4));
    else { const ws = ctx.footprints.nearestWall(x, z, Math.max(D / 2, 3)); if (ws && shopNear(ws.px, ws.pz)) shopW = { dist: ws.dist, nx: ws.nx, nz: ws.nz, aw: 1.7 }; }
    if (shopW && shopW.dist < 1.5) {
      const nx = x + shopW.nx * (1.5 - shopW.dist), nz = z + shopW.nz * (1.5 - shopW.dist);
      if (geo.roadClear(nx, nz) < 0.4 || blockKO(nx, nz)) { stats.shop++; return false; }
      x = nx; z = nz; shopW.dist = 1.5; stats.shopMoved++;
    }
    if (shopW && D / 2 > shopW.dist - shopW.aw - 0.2) {
      const r = Math.max(0.9, shopW.dist - shopW.aw - 0.2);
      if (r < D / 2) { H = Math.max(3.2, H * (0.65 + 0.35 * (2 * r) / D)); D = 2 * r; stats.clamped++; }
    }
    const shop = !!shopW;
    // crowns must not cut into buildings (e.g. 309-311 Huntington's one-storey front): clamp to wall distance
    const w = ctx.footprints.nearestWall(x, z, D / 2 + (shop && !SF ? 1.7 : 0));
    let lx = 0, lz = 0; // r4: crown offset (m) away from a wall: the tree leans (instance shear) instead of shrinking
    if (w) {
      let r = shop && !SF ? Math.max(0.9, w.dist - 1.7) : Math.max(1.0, w.dist + 0.4);
      if (!shop && r < D / 2 && H > 6 && Number.isFinite(w.nx)) { // real campus trees beside buildings lean into the open
        const sh = Math.min(D / 2 - r, 0.28 * D, 5, 0.3 * H), nx = x + w.nx * sh, nz = z + w.nz * sh;
        const w2 = ctx.footprints.nearestWall(nx, nz, D / 2);
        if (!blockKO(nx, nz) && geo.roadClear(nx, nz) > -1 && (!w2 || w2.dist + 0.4 > Math.min(D / 2, r + sh) - 0.01)) { lx = w.nx * sh; lz = w.nz * sh; r += sh; stats.leaned = (stats.leaned || 0) + 1; }
      }
      if (r < D / 2) { H = Math.max(3.2, H * (0.65 + 0.35 * (2 * r) / D)); D = 2 * r; stats.clamped++; }
      // a tree crowded right against a low building stays below its roof line + 1 m
      if (w.dist < 2.5 && w.b.h && w.b.h < H) H = Math.max(3.2, Math.min(H, w.b.h + 1));
    }
    // crowns also stay clear of every siteKeepOut polygon (e.g. 309-311 Huntington's shop-strip extension, which is not a
    // footprint): sample the crown rim (+0.3 m margin) and shrink the crown until clear; drop the tree if even 1 m fails
    const rimHit = (r) => { for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2; if (blockKO(x + lx + Math.cos(t) * r, z + lz + Math.sin(t) * r)) return true; } return false; };
    if (rimHit(D / 2 + 0.3) || rimHit(D / 4)) {
      let r = D / 2; while (r > 1.0 && (rimHit(r + 0.3) || rimHit(r / 2))) r -= 0.4;
      if (r <= 1.0 && (rimHit(1.3) || rimHit(0.5))) { stats.keepOut++; return false; }
      H = Math.max(3.2, H * (0.65 + 0.35 * (2 * r) / D)); D = 2 * r; stats.clamped++;
    }
    if (opt?.fit) { // west campus: crown clear of the Snell exclusion (trunk: impostor, leaned centre: models) and of raised structures
      const r = opt.fit(x, z, x + lx, z + lz, H, D);
      if (r < 1.0) { stats.excl = (stats.excl || 0) + 1; return false; }
      if (r < D / 2) { H = Math.max(3.2, H * (0.65 + 0.35 * (2 * r) / D)); D = 2 * r; stats.clamped++; }
    }
    if (opt?.dry) return { x, z, lx, lz, D, H }; // geometry only (pickSp): no random draw, nothing registered
    const A = ARCH[a], R = opt?.rnd || rand;
    const c = new THREE.Color(COLS[ARCH[a].conifer ? 8 : colIdx] ?? COLS[4]);
    const j = 0.88 + R() * 0.24; c.multiplyScalar(j); c.g *= 0.96 + R() * 0.08; c.r *= 0.9 + R() * 0.18; // per-tree variety
    const it = { x, y: s.y, z, ry: R() * Math.PI * 2, s: [D / A.W0, H / A.H0, D / A.W0], col: c, a, fw: D, fh: H, src };
    if (lx || lz) it.lean = [lx / (0.62 * H), lz / (0.62 * H)]; // shear: crown centre (~0.62 H) offset by (lx, lz)
    if (opt?.lid != null) it.lid = opt.lid;
    const claimed = claimAt(x, z), hide = hiddenAt(x, z) || claimed;
    if (claimed) stats.claimHidden++;
    if (!hide) { lists[a].push(it); all.push(it); S.circ(x, z, A.trunkR * Math.max(0.6, D / A.W0) + 0.05, 3); } else stats.hidden = (stats.hidden || 0) + 1;
    geo.occupy(x, z, 0.9); S.treeOcc.add(x, z);
    const k = hk(x, z); if (!near.has(k)) near.set(k, []); near.get(k).push([x, z]);
    if (s.curb && s.y === SW_Y && !hide) {
      const nr = geo.nearestRoad(x, z, 14);
      const ry = nr ? Math.atan2(nr.s.bx - nr.s.ax, nr.s.bz - nr.s.az) : 0;
      (nr && GRATE_STREETS.test(nr.r.name || '') ? grates : pits).push({ x, y: s.y + 0.006, z, ry });
    }
    stats[src]++;
    return it; // truthy: the placed item (hidden ones too)
  };

  // ---------------------------------------------------------------- 1. BPRD inventory (real positions + species)
  for (let i = 0; i < TREES.length; i += 7) add(TREES[i] / 10, TREES[i + 1] / 10, TREES[i + 2], TREES[i + 3], TREES[i + 4], 'bprd', TREES[i + 5] / 10, TREES[i + 6] / 10);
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
  // species guess for trees without inventory species: deciduous street mix only (no random conifers: r3, Leon St)
  const pick = (h) => { const v = (h % 1000) / 1000; return v < 0.3 ? [1, 3] : v < 0.55 ? [3, 4] : v < 0.72 ? [4, 5] : v < 0.85 ? [0, 0] : [2, 2]; };
  // conifer evidence for LiDAR crowns: narrow + tall AND an inventory conifer within 30 m, or an ortho-verified evergreen
  const CONIF = []; for (let i = 0; i < TREES.length; i += 7) if (TREES[i + 2] === 6) CONIF.push([TREES[i] / 10, TREES[i + 1] / 10]);
  const EVERGREEN = [[148, 379], [146, 384], [156, 391], // Columbus Ave spruces opposite ISEC (ortho + Mapillary 1503467935026186)
    [94, -56],  // r4: hemlock / fir beside the Dodge Hall stairs (owner photo 3, Krentzman Quad)
    [91, 49]];  // r4: hemlock in the bed on the Ell / Richards walk (owner photo 1)
  // LiDAR crowns without inventory species: the core-campus mix seen in the owner's photos (honey locust, zelkova / elm,
  // oak, linden / maple, plane / pagoda tree); only very narrow crowns (d/h < 0.32) get the upright form (r4)
  const BROAD = [[0, 0], [4, 5], [7, 3], [3, 6], [1, 5], [0, 1], [4, 6], [7, 5], [3, 4], [0, 0]];
  const conifer = (o) => (EVERGREEN.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 2.5) && o.h > 6) || o.d / o.h < 0.5 && o.h > 8 && (EVERGREEN.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 3) || CONIF.some(([x, z]) => Math.hypot(x - o.x, z - o.z) < 30));
  // west campus species / evergreen evidence (westcampus.js, sp >= 0: photos + leaf-off ortho) also applies where the
  // private / campus passes below plant one of those crowns (same crown centre within 0.2 m); inventory species stay as is
  const WSP = new Map(), wk = (x, z) => Math.round(x * 2) * 100003 + Math.round(z * 2);
  for (let i = 0; i < WEST.length; i += 9) if (WEST[i + 7] >= 0) WSP.set(wk(WEST[i + 1] / 10, WEST[i + 2] / 10), [WEST[i + 1] / 10, WEST[i + 2] / 10, Math.floor(WEST[i + 7] / 10), WEST[i + 7] % 10]);
  const wcSp = (o) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const e = WSP.get(wk(o.x + i * 0.5, o.z + j * 0.5)); if (e && Math.abs(e[0] - o.x) < 0.2 && Math.abs(e[1] - o.z) < 0.2) return [e[2], e[3]]; }
    return null;
  };
  // ... but only where neither that crown nor the pass's own pick reaches out of the region or near X (dry runs of add()),
  // so nothing outside the region changes
  const pickSp = (x, z, o, base, src) => {
    const ev = wcSp(o);
    if (!ev || (ev[0] === base[0] && ev[1] === base[1])) return base;
    const hOf = (a) => (a === 6 ? Math.min(o.h, 18) : o.h), st = { ...stats };
    const ok = crownIn(add(x, z, base[0], base[1], 0, src, hOf(base[0]), o.d, { dry: true }))
      && crownIn(add(x, z, ev[0], ev[1], 0, src, hOf(ev[0]), o.d, { dry: true }));
    for (const k of Object.keys(stats)) if (!(k in st)) delete stats[k];
    Object.assign(stats, st);
    if (!ok) stats.spKept = (stats.spKept || 0) + 1;
    else stats.spSet = (stats.spSet || 0) + 1;
    return ok ? ev : base;
  };
  for (const [x, z] of ctx.data.trees) {
    if (Math.hypot(x, z) > S.R_MAX || nearTree(x, z, 4)) continue;
    const h = hashStr(`${x.toFixed(1)},${z.toFixed(1)}`), [a, c] = EVERGREEN.some(([ex, ez]) => Math.hypot(ex - x, ez - z) < 3) ? [6, 8] : pick(h);
    add(x, z, a, c, 8 + (h >> 4) % 16, 'osm');
  }
  // ---------------------------------------------------------------- 2b. prominent private / institutional trees: unmatched
  // LiDAR crowns >= 6 m within ~10 m of a public street (campus box), not on ground a site / building module owns
  try { // optional passes below are isolated: a failure there must never cost the street trees (log + continue)
  // Green Line reservation (Huntington median at MFA and west of Parker St, x < -265): LiDAR crowns on the verge beside
  // the tracks. ctx.greenline.verge (polylines) / .platforms (outlines) from greenline-track when present; else pushed off
  // the rails to >= 2.4 m. Crowns stay within the track clearance + 0.8 m (catenary). A verge point is off-road by
  // definition (greenline's curb line is its outer edge), so the geo road-width estimate is not applied to it.
  const GL = ctx.greenline || null;
  // verge: [{pts (centreline), inner, outer, width, side}] (or bare polylines); platforms: [{label, poly, width}]; poles: [[x,z]]
  const vergeLines = Array.isArray(GL?.verge) ? GL.verge.map((v) => (Array.isArray(v) ? v : v?.pts || v?.centreline)).filter((l) => Array.isArray(l) && l.length > 1) : [];
  const platformPolys = Array.isArray(GL?.platforms) ? GL.platforms.map((q) => q?.poly || q?.outline || q?.p || q).filter((q) => Array.isArray(q) && q.length > 2) : [];
  const poles = Array.isArray(GL?.poles) ? GL.poles.filter((q) => Array.isArray(q)) : [];
  const nearPole = (x, z, r = 1.5) => poles.some(([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 < r * r);
  const snapVerge = (x, z, maxD = 5) => {
    let best = null, bd = maxD;
    for (const l of vergeLines) for (let i = 1; i < l.length; i++) {
      const [ax, az] = l[i - 1], [bx, bz] = l[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)), qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(qx - x, qz - z);
      if (d < bd) { bd = d; best = [qx, qz]; }
    }
    return best;
  };
  const offRails = (x, z, want = 2.4) => {
    for (let it = 0; it < 8; it++) {
      const r0 = geo.railClear(x, z); if (r0 >= want) return [x, z];
      const gx = geo.railClear(x + 0.3, z) - geo.railClear(x - 0.3, z), gz = geo.railClear(x, z + 0.3) - geo.railClear(x, z - 0.3), g = Math.hypot(gx, gz);
      if (g < 1e-3) return null;
      const st = Math.min(1.5, want - r0 + 0.05); x += gx / g * st; z += gz / g * st;
    }
    return geo.railClear(x, z) >= want - 0.1 ? [x, z] : null;
  };
  stats.reservation = 0; const rsv = { cand: 0, used: 0, occ: 0, snap: 0, block: 0 };
  for (const o of lid) {
    if (o.d < 3.5 || o.x > -265) continue; // reservation crowns are 4-6 m
    const rl = geo.railClear(o.x, o.z);
    if (rl > 9) continue; // not on the reservation (the median is road-bounded: no roadClear test on the raw centroid)
    rsv.cand++;
    if (o.used) { rsv.used++; continue; }
    if (S.treeOcc.near(o.x, o.z, 3)) { rsv.occ++; continue; }
    const v = vergeLines.length ? snapVerge(o.x, o.z, 6) : null;
    const q = v && geo.railClear(v[0], v[1]) >= 1.8 ? v : offRails(o.x, o.z);
    if (!q) { rsv.snap++; continue; }
    const why = nearPole(q[0], q[1]) ? 'pole' : platformPolys.some((pp) => geo.pip(q[0], q[1], pp)) ? 'plat' : (!v || q !== v) && geo.roadClear(q[0], q[1]) < 0.3 ? 'road' : blockKO(q[0], q[1]) ? 'keep' : nearTree(q[0], q[1], 4) ? 'tree' : '';
    if (why) { rsv.block++; rsv[why] = (rsv[why] || 0) + 1; continue; }
    const h = hashStr(`G${Math.round(o.x)}:${Math.round(o.z)}`), [a, c] = [[0, 0], [3, 4], [7, 3]][h % 3];
    const d = Math.min(o.d, 2 * (geo.railClear(q[0], q[1]) + 0.8));
    const y = SW_Y, A = ARCH[a], H = o.h, D = Math.max(3, d);
    const col = new THREE.Color(COLS[c]).multiplyScalar(0.9 + rand() * 0.2);
    const it = { x: q[0], y: 0.05, z: q[1], ry: rand() * 6.283, s: [D / A.W0, H / A.H0, D / A.W0], col, a, fw: D, fh: H };
    lists[a].push(it); all.push(it); S.circ(q[0], q[1], A.trunkR * Math.max(0.6, D / A.W0) + 0.05, 3); geo.occupy(q[0], q[1], 0.9); S.treeOcc.add(q[0], q[1]);
    const k = hk(q[0], q[1]); if (!near.has(k)) near.set(k, []); near.get(k).push(q);
    o.used = true; stats.reservation++; void y;
  }
  stats.rsv = `verge ${vergeLines.length} poles ${poles.length} cand ${rsv.cand} used ${rsv.used} occ ${rsv.occ} snap ${rsv.snap} blocked ${rsv.block} [pole ${rsv.pole || 0} plat ${rsv.plat || 0} road ${rsv.road || 0} keep ${rsv.keep || 0} tree ${rsv.tree || 0}]`;
  for (const o of lid) {
    if (o.used || o.d < 6 || o.x < -560 || nearTree(o.x, o.z, Math.max(3, o.d * 0.35)) || S.treeOcc.near(o.x, o.z, 3)) continue; // campus box only
    const rc = geo.roadClear(o.x, o.z, { service: false });
    // campusSouth/landscape.js plants its courtyards (>= ~1.5 m off the road edge): there only the curb strip (sidewalk pits)
    if (inCS(o.x, o.z) && rc > 3) continue;
    const park = onPark(o.x, o.z) && !inCS(o.x, o.z); // park crowns (e.g. the Fens) also count, at any street distance
    if ((rc > 10 && !park) || rc < 0.5 || geo.railClear(o.x, o.z) < 4 || blockKO(o.x, o.z) || geo.inBuilding(o.x, o.z, 1)) continue;
    const h = hashStr(`L${Math.round(o.x)}:${Math.round(o.z)}`);
    // narrow crowns without conifer evidence are upright deciduous (pin oak / pear form), not spruces
    const [a, c] = pickSp(o.x, o.z, o, conifer(o) ? [6, 8] : o.d / o.h < 0.32 ? [2, 2] : BROAD[h % BROAD.length], 'private');
    if (add(o.x, o.z, a, c, 0, 'private', a === 6 ? Math.min(o.h, 18) : o.h, o.d)) o.used = true;
  }
  // campus: LiDAR crowns >= 4 m inside flagged keep-outs (opt-in site ground) and on unclaimed ground in the campus box
  // (no keep-out, outside the campusSouth courtyards); trunks clear of buildings (1 m), OSM paths,
  // raised / paved site surfaces (ctx.walkable, pedestrian / parking areas) and site colliders (1.5 m: benches, lamps,
  // rails, walls); not under another (unflagged) keep-out
  // ?treedbg=x,z,r (local test builds): log the campus-pass decision for LiDAR crowns near (x, z)
  if (TDBG.length) for (const o of lid) if (Math.hypot(o.x - TDBG[0], o.z - TDBG[1]) < TDBG[2]) console.log(`[greenery] dbg crown (${o.x},${o.z}) h${o.h} d${o.d} used ${o.used} campus ${inCampus(o.x, o.z)} cs ${inCS(o.x, o.z)} ko ${S.inKeepOut(o.x, o.z)} flag ${inFlag(o.x, o.z)}`);
  const cr_ = { in: 0, used: 0, ko: 0, bld: 0, path: 0, raised: 0, paved: 0, tree: 0, coll: 0, site: 0 };
  for (const o of lid) {
    if (o.d < 4 || !(inFlag(o.x, o.z) || (inCampus(o.x, o.z) && !inCS(o.x, o.z) && !S.inKeepOut(o.x, o.z)))) continue;
    cr_.in++;
    const test = (x, z, fc = 0.6) => inKO(x, z) ? 'ko' : geo.inBuilding(x, z, 1.0) ? 'bld'
      : geo.footClear(x, z, null, 4) < fc ? 'path'
      // stairs / terraces (lawn slabs are ~0.06); raised terrain (lib/terrainDrape.js zones, ctx.groundOffset > 0) is
      // ground, not a terrace: the Leon St crown (-176.2,397.7) on the Ryder drape stays planted, so every later tree keeps
      // its colour / yaw draws (lowered zones, offset < 0, keep the plain test)
      : (ctx.walkable?.heightAt?.(x, z) || 0) - Math.max(0, ctx.groundOffset?.(x, z) || 0) > 0.25 ? 'raised'
      : geo.areasAt(x, z).some((q) => NO_TREE_K.has(q.k)) ? 'paved'
      : nearTree(x, z, Math.max(2.5, o.d * 0.3)) ? 'tree' : nearCollider(x, z) ? 'coll' : null;
    let why = o.used ? 'used' : test(o.x, o.z), tx = o.x, tz = o.z;
    // r4: a LiDAR centroid is the crown centre, not the trunk: when it lands on a path, look for the trunk within 3 m
    // (lawn / bed beside the walk, same ground rules + 0.9 m path clearance) instead of dropping a mature tree
    // (photo 6: the Churchill lawn edge trees; photo 7: the Hayden walk)
    if (why === 'path') {
      search: for (const r of [1, 2, 3]) for (let k = 0; k < 8; k++) {
        const x = o.x + Math.cos(k * Math.PI / 4) * r, z = o.z + Math.sin(k * Math.PI / 4) * r;
        if (!(inFlag(x, z) || (inCampus(x, z) && !inCS(x, z) && !S.inKeepOut(x, z)))) continue;
        if (!test(x, z, 0.9)) { why = null; tx = x; tz = z; cr_.nudged = (cr_.nudged || 0) + 1; break search; }
      }
    }
    if (TDBG.length && Math.hypot(o.x - TDBG[0], o.z - TDBG[1]) < TDBG[2]) console.log(`[greenery] dbg campus crown (${o.x},${o.z}) h${o.h} d${o.d}: ${why || 'try'} inFlag ${inFlag(o.x, o.z)} inKO ${S.inKeepOut(o.x, o.z)}`);
    if (why) { cr_[why]++; continue; }
    const h = hashStr(`C${Math.round(o.x)}:${Math.round(o.z)}`);
    const [a, c] = pickSp(tx, tz, o, conifer(o) ? [6, 8] : o.d / o.h < 0.32 ? [2, 2] : BROAD[h % BROAD.length], 'campus');
    if (add(tx, tz, a, c, 0, 'campus', a === 6 ? Math.min(o.h, 18) : o.h, o.d)) o.used = true; else cr_.site++;
  }
  stats.campusWhy = Object.entries(cr_).map(([k, v]) => k + ' ' + v).join(' ');
  } catch (e) { console.error('[greenery] reservation / private / campus pass', e); }
  // ---------------------------------------------------------------- 2c. explicit site trees (ctx.siteTrees, pushed by site modules)
  // [{x, z, y, a: ARCH index or species name, h, d, col?: COLS index}] planted as given, without the ground / keep-out
  // rules: trees in planters on raised decks or in sunken courtyards (b/westvillage/site-law-plaza), where y != ground.
  const SP_NAMES = ['honeylocust', 'londonplane', 'pinoak', 'linden', 'zelkova', 'cherry', 'spruce', 'oak', 'willow'];
  for (const t of ctx.siteTrees || []) {
    const a = typeof t.a === 'string' ? Math.max(0, SP_NAMES.indexOf(t.a)) : (t.a | 0), A = ARCH[a];
    const D = t.d, H = t.h, c = new THREE.Color(COLS[A.conifer ? 8 : (t.col ?? 4)] ?? COLS[4]);
    c.multiplyScalar(0.9 + rand() * 0.2);
    const it = { x: t.x, y: t.y || 0, z: t.z, ry: rand() * Math.PI * 2, s: [D / A.W0, H / A.H0, D / A.W0], col: c, a, fw: D, fh: H };
    lists[a].push(it); all.push(it);
    S.circ(t.x, t.z, A.trunkR * Math.max(0.6, D / A.W0) + 0.05, 3); geo.occupy(t.x, t.z, 0.9); S.treeOcc.add(t.x, t.z);
    const k = hk(t.x, t.z); if (!near.has(k)) near.set(k, []); near.get(k).push([t.x, t.z]);
    stats.site = (stats.site || 0) + 1;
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
    for (let i = 0; i < TREES.length && inv < 4; i += 7) { const x = TREES[i] / 10, z = TREES[i + 1] / 10; if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && geo.pip(x, z, A.a.p)) inv++; }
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
  // ---------------------------------------------------------------- 3b. Ryder Hall surroundings: LiDAR 2024 crowns that the passes
  // above skip (campusSouth region x < -130 / outside the campus box z > 400), each checked on the BPDA 2023 leaf-off ortho.
  // [x, z, h, d, a?, c?, pit?]: trunk (crown centre; nudged <= 2.1 m onto the lawn / island (clear of the site kerb) where the centre sits on the lot edge
  // or the sidewalk), LiDAR height / crown (m); a/c = species / colour (default: the campus-pass mix; 6/8 = the dark
  // evergreen crowns of the leaf-off ortho). Planted after every other pass: the shared colour / yaw random stream of all
  // other trees is unchanged.
  const RYDER_TREES = [
    [-134.8, 321.6, 11.2, 17.2], [-146.3, 318.9, 6.7, 7.3],                        // Centennial west lawn (LiDAR h 11.2 / 6.7)
    [-142.4, 309.7, 6.2, 5.5, 6, 8], [-136.6, 309.0, 3.5, 3.9, 6, 8], [-137.6, 313.3, 3.7, 3.1, 6, 8], // evergreens (raw LiDAR)
    [-153.6, 377.1, 13.6, 9.5, 7, 3, 'pit'],                                        // south-west apron pad, see below
    [-156.0, 404.2, 11.1, 8.2], [-158.7, 402.4, 10.6, 5.1],                        // island south end (crowns -154,404.6 / -160.2,402.6)
    [-146.3, 408.6, 11.9, 6.0], [-143.8, 415.0, 11.3, 4.6],                        // bank (crown -146.3,407.2 on the lot edge)
    [-122.6, 424.1, 13.6, 8.1, 6, 8], [-113.9, 421.3, 13.6, 15.5],                 // bank, east (stair top)
  ];
  // apron pad tree: trunk base where its lean streak ends on the 2023 ortho (-153.6,377.1); it stands in a flush open mulch
  // pit, no grate or planter (Mapillary 2822982841429296, 2026-11) -> the normal sidewalk pit, long side along the facade
  for (const [x, z, h, d, a0, c0, pit] of RYDER_TREES) {
    const hh = hashStr(`C${Math.round(x)}:${Math.round(z)}`);
    const [a, c] = a0 != null ? [a0, c0] : d / h < 0.32 ? [2, 2] : BROAD[hh % BROAD.length];
    const ok = add(x, z, a, c, 0, 'campus', h, d), t = all[all.length - 1];
    if (ok && pit && t && Math.hypot(t.x - x, t.z - z) < 1) pits.push({ x: t.x, y: t.y + 0.006, z: t.z, ry: Math.atan2(74, 8.2) });
  }

  // ---------------------------------------------------------------- 4. planting: raised beds (ortho-traced), St Stephen yards
  const bedTris = { pos: [], uv: [] };     // merged with grates/pits into one static mesh (pit atlas: granite rim, mulch)
  const grassItems = [], hedgeItems = [];
  try {
  const GRASS_C = new THREE.Color(0xa2ad66), HEDGE_C = new THREE.Color(0x4d7232);
  const quad = (a, b, c, d, uvA, uvB) => { for (const [p, u] of [[a, uvA], [b, uvA], [c, uvB], [a, uvA], [c, uvB], [d, uvB]]) { bedTris.pos.push(...p); bedTris.uv.push(...u); } };
  const RIM = [0.505, 0.03], RIM2 = [0.51, 0.06];
  stats.beds = 0; stats.bedSkip = 0; stats.yards = 0;
  const pipP = (x, z, P) => geo.pip(x, z, P);
  for (const b of BEDS) {
    const P = b.p;
    if (P.some(([x, z]) => blockKO(x, z) || geo.inBuilding(x, z, 0.1))) { stats.bedSkip++; continue; }
    const cx = P.reduce((a, q) => a + q[0], 0) / P.length, cz = P.reduce((a, q) => a + q[1], 0) / P.length;
    const y0 = geo.roadClear(cx, cz) < 12 && !onPark(cx, cz) ? SW_Y : 0.05, yt = y0 + b.h, rw = 0.25;
    // rim: outer wall + top band (inset rw toward the centroid) + inner wall down to the soil
    const ins = P.map(([x, z]) => { const dx = cx - x, dz = cz - z, l = Math.hypot(dx, dz) || 1; return [x + dx / l * rw, z + dz / l * rw]; });
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length, [ax, az] = P[i], [bx, bz] = P[j], [ix, iz] = ins[i], [jx, jz] = ins[j];
      quad([ax, y0, az], [bx, y0, bz], [bx, yt, bz], [ax, yt, az], RIM, RIM2);
      quad([ax, yt, az], [bx, yt, bz], [jx, yt, jz], [ix, yt, iz], RIM2, RIM2);
      quad([jx, yt - 0.08, jz], [ix, yt - 0.08, iz], [ix, yt, iz], [jx, yt, jz], RIM, RIM2);
    }
    let mnx = 1e9, mnz = 1e9, mxx = -1e9, mxz = -1e9; for (const [x, z] of ins) { mnx = Math.min(mnx, x); mnz = Math.min(mnz, z); mxx = Math.max(mxx, x); mxz = Math.max(mxz, z); }
    const v2 = ins.map(([x, z]) => new THREE.Vector2(x, z)); if (THREE.ShapeUtils.isClockWise(v2)) v2.reverse();
    for (const t of THREE.ShapeUtils.triangulateShape(v2, [])) for (const i of [t[0], t[2], t[1]]) {
      bedTris.pos.push(v2[i].x, yt - 0.08, v2[i].y); bedTris.uv.push(0.56 + 0.38 * (v2[i].x - mnx) / (mxx - mnx || 1), 0.12 + 0.76 * (v2[i].y - mnz) / (mxz - mnz || 1));
    }
    const br = rng(hashStr(b.id)), sp = b.plant === 'shrub' ? 1.2 : 0.75;
    for (let x = mnx; x < mxx; x += sp) for (let z = mnz; z < mxz; z += sp) {
      const px = x + (br() - 0.5) * sp * 0.6, pz = z + (br() - 0.5) * sp * 0.6;
      if (!pipP(px, pz, ins) || nearTree(px, pz, 0.8)) continue;
      const k = (b.plant === 'shrub' ? 0.9 : 0.8) + br() * 0.4, c = (b.plant === 'shrub' ? HEDGE_C : GRASS_C).clone().multiplyScalar(0.88 + br() * 0.24);
      (b.plant === 'shrub' ? hedgeItems : grassItems).push({ x: px, y: yt - 0.08, z: pz, ry: br() * 6.283, s: b.plant === 'shrub' ? [k, k, k * 0.9] : [k, k, k], col: c });
    }
    for (let i = 0; i < P.length; i++) geo.occupy(P[i][0] * 0.5 + cx * 0.5, P[i][1] * 0.5 + cz * 0.5, 1.2);
    geo.occupy(cx, cz, 1.5); stats.beds++;
  }
  // Ryder planting beds (ground/plan.js RYD_BEDS: kerbed soil at sidewalk height, shrub beds on the 2023 ortho / walkway
  // photo): shrubs on a 1.3 m jittered grid, 0.5 m inside the kerb, clear of trunks and of the lamp / bin lamps-furniture
  // put there (occupancy); own random stream
  {
    const rb = rng(hashStr('ryder-beds')), sp = 1.3;
    const edgeD = (x, z, P) => {
      let d = 1e9;
      for (let i = 0; i < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[(i + 1) % P.length], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t));
      }
      return d;
    };
    stats.rydShrubs = 0;
    for (const P of RYD_BEDS) {
      let mnx = 1e9, mnz = 1e9, mxx = -1e9, mxz = -1e9; for (const [x, z] of P) { mnx = Math.min(mnx, x); mnz = Math.min(mnz, z); mxx = Math.max(mxx, x); mxz = Math.max(mxz, z); }
      for (let x = mnx; x < mxx; x += sp) for (let z = mnz; z < mxz; z += sp) {
        const px = x + (rb() - 0.5) * sp * 0.6, pz = z + (rb() - 0.5) * sp * 0.6, k = 0.85 + rb() * 0.4, f = 0.85 + rb() * 0.25, ry = rb() * 6.283;
        if (!pipP(px, pz, P) || edgeD(px, pz, P) < 0.5 || nearTree(px, pz, 1.0) || !geo.free(px, pz, 0.45)) continue;
        hedgeItems.push({ x: px, y: SW_Y, z: pz, ry, s: [k, k, k * 0.9], col: HEDGE_C.clone().multiplyScalar(f) }); stats.rydShrubs++;
      }
    }
  }
  // St Stephen St front yards: the planted strip between the fence line (fences-railings' yard line: facade - yard depth)
  // and the facade; hedge 0.45 m behind the fence (openings at the stoop gates), mulch + a few shrubs / grasses.
  const COMPASS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  for (const run of FENCE_RUNS) {
    const o = run.along; if (!o || !o.yard || o.road !== 'Saint Stephen Street') continue;
    const sv = COMPASS[o.side], [ax, az] = o.a, [bx, bz] = o.b, abx = bx - ax, abz = bz - az, L2 = abx * abx + abz * abz;
    const pts = [];
    for (const sm of S.sideSamples) {
      if (sm.r.name !== o.road) continue;
      const ox = -sm.nx, oz = -sm.nz; if (ox * sv[0] + oz * sv[1] < 0.25) continue;
      const t = ((sm.ex - ax) * abx + (sm.ez - az) * abz) / L2; if (t < -0.01 || t > 1.01) continue;
      if (Math.abs((sm.ex - ax) * abz - (sm.ez - az) * abx) / Math.sqrt(L2) > 30) continue;
      let tf = null; for (let d = sm.sw; d < 18; d += 0.25) if (ctx.footprints.at(sm.ex + ox * d, sm.ez + oz * d)) { tf = d; break; }
      if (tf == null) continue;
      const d0 = Math.max(0.6, tf - o.yard); if (tf - d0 < 1.0) continue;
      const fx = sm.ex + ox * d0, fz = sm.ez + oz * d0;
      if ((run.excl || []).some((E) => pipP(fx, fz, E))) continue;
      pts.push({ t, ex: sm.ex, ez: sm.ez, ox, oz, d0, tf });
    }
    pts.sort((p, q) => p.t - q.t);
    const gap = (x, z) => (run.gapsAt || []).some(([gx, gz]) => Math.hypot(gx - x, gz - z) < (run.gapW || 1.7) / 2 + 0.35);
    const yr = rng(hashStr(run.id));
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B = pts[i];
      const hA = [A.ex + A.ox * (A.d0 + 0.45), A.ez + A.oz * (A.d0 + 0.45)], hB = [B.ex + B.ox * (B.d0 + 0.45), B.ez + B.oz * (B.d0 + 0.45)];
      const L = Math.hypot(hB[0] - hA[0], hB[1] - hA[1]); if (L < 0.2 || L > 6) continue;
      // mulch strip (yard) from just behind the fence to the facade
      const p1 = [A.ex + A.ox * (A.d0 + 0.12), A.ez + A.oz * (A.d0 + 0.12)], p2 = [B.ex + B.ox * (B.d0 + 0.12), B.ez + B.oz * (B.d0 + 0.12)];
      const p3 = [B.ex + B.ox * (B.tf - 0.1), B.ez + B.oz * (B.tf - 0.1)], p4 = [A.ex + A.ox * (A.tf - 0.1), A.ez + A.oz * (A.tf - 0.1)];
      const yy = SW_Y + 0.012, MU = [0.62, 0.4], MU2 = [0.8, 0.6];
      quad([p1[0], yy, p1[1]], [p4[0], yy, p4[1]], [p3[0], yy, p3[1]], [p2[0], yy, p2[1]], MU, MU2);
      const ry = Math.atan2(-(hB[1] - hA[1]), hB[0] - hA[0]);
      for (let u = 0.5; u < L; u += 1.0) {
        const x = hA[0] + (hB[0] - hA[0]) * u / L, z = hA[1] + (hB[1] - hA[1]) * u / L;
        if (gap(x, z) || nearTree(x, z, 0.6) || blockKO(x, z)) continue;
        hedgeItems.push({ x, y: SW_Y, z, ry, s: [1.1, 0.75, 0.85 + yr() * 0.1], col: HEDGE_C.clone().multiplyScalar(0.9 + yr() * 0.15) });
        geo.occupy(x, z, 0.5);
      }
      if (yr() < 0.35) { // a shrub or a grass clump in the yard
        const f = 0.5 + yr() * 0.3, d = A.d0 + 0.9 + (A.tf - A.d0 - 1.2) * f, x = A.ex + A.ox * d, z = A.ez + A.oz * d;
        if (A.tf - A.d0 > 1.6 && !gap(x, z) && !nearTree(x, z, 1)) (yr() < 0.6 ? hedgeItems : grassItems).push({ x, y: yy, z, ry: yr() * 6.283, s: [0.9, 0.9, 0.85], col: (yr() < 0.5 ? HEDGE_C : GRASS_C).clone() });
      }
      stats.yards++;
    }
  }

  } catch (e) { console.error('[greenery] planting pass', e); bedTris.pos.length = 0; bedTris.uv.length = 0; grassItems.length = 0; hedgeItems.length = 0; }

  // ---------------------------------------------------------------- 4b. site claim API: ctx.treeClaims
  // A site module that designs the planting of its plan area claims it (push during its build(); site modules run before
  // streetscape, world/index.js order):
  //   (ctx.treeClaims ||= []).push({
  //     id: 'west-village-south',                   // any string (log)
  //     poly: [[x, z], ...],                        // claim / keep-out polygon, game m: greenery draws none of its own trees
  //                                                 // whose trunk is inside (optional when the site only adds trees)
  //     trees: [{ x, z, y, a, h, d, col, lidar }],  // the site's trees, drawn by greenery (optional)
  //   });
  // trees: x, z = trunk (m); y = base height (world m, default 0 = grade; give the deck / planter soil top, e.g. ~8.7 on
  //   the West Village garage roof deck; a terrain drape zone still moves it like any tree there); a = ARCH index or
  //   species name ('honeylocust', 'londonplane', 'pinoak', 'linden', 'zelkova', 'cherry', 'spruce', 'oak', 'willow';
  //   'spruce' is the only evergreen; unknown -> zelkova); h = height, d = crown diameter (m); col = COLS index (leaf
  //   tint, default 4; conifers always 8); lidar = 2024 LiDAR crown id (index in
  //   research/streets/greenery/lidar_trees_2024.json) the tree stands for: the west campus pass (4c) skips that crown.
  // Claim trees are planted exactly as given (no ground / keep-out / building tests: the site owns them), with greenery's
  // batched species meshes (near / LOD1 / impostor bands), seasons (winter bare models, autumn tints, falling leaves), a
  // trunk collider (0..3 m at grade; y..y + 3 when y > 0.5) and occupancy; colour jitter and yaw come from a per-tree
  // stream (position hash), so nothing else moves.
  // Greenery's own trees (inventory, OSM, LiDAR, fill) whose trunk falls inside a claim polygon are hidden the TREE_HIDE
  // way (they keep their random draws and occupancy: every other tree and prop stays exactly where and as it was).
  // Near the west campus region edge (WC_REGION): a hidden tree whose crown reached outside the region, or a claim tree
  // whose crown does (a drawn crown reaches IMP_K x d / 2 from the trunk), changes the map outside the region, so keep
  // such trunks out of the polygon / list. Hedges / beds and ctx.siteTrees are not affected. Older hooks, still
  // supported: ctx.siteTrees (section 2c: trees only, no polygon) and ctx.siteKeepOut (blocking polygons; poly.trees =
  // 'greenery' opts greenery's LiDAR / inventory trees back in). Until a site claims its ground, the west campus pass
  // plants the LiDAR crowns there at grade (never on a building footprint, so never on the garage deck).
  let nClaimTrees = 0;
  const claimedIds = new Set();
  try {
    for (const k of CLAIMS) for (const t of k.trees) {
      const a0 = typeof t.a === 'string' ? SP_NAMES.indexOf(t.a) : Math.round(+t.a);
      const a = a0 >= 0 && a0 < ARCH.length ? a0 : 4, A = ARCH[a];
      const x = +t.x, z = +t.z, H = Math.max(1, +t.h || 8), D = Math.max(0.8, +t.d || 0.6 * H), y = Number.isFinite(+t.y) ? +t.y : 0;
      const r = rng(hashStr(`claim:${x.toFixed(2)},${z.toFixed(2)}`));
      const c = new THREE.Color(COLS[A.conifer ? 8 : (Number.isInteger(t.col) ? t.col : 4)] ?? COLS[4]);
      c.multiplyScalar(0.9 + r() * 0.2);
      const it = { x, y, z, ry: r() * Math.PI * 2, s: [D / A.W0, H / A.H0, D / A.W0], col: c, a, fw: D, fh: H, src: 'claim:' + k.id };
      if (Number.isInteger(t.lidar)) { it.lid = t.lidar; claimedIds.add(t.lidar); }
      lists[a].push(it); all.push(it);
      // trunk collider y..y + 3 on a deck / raised planter (the streetscape list stands on grade, 0..h)
      const tr = A.trunkR * Math.max(0.6, D / A.W0) + 0.05;
      if (y > 0.5) ctx.colliders?.addCircle?.(x, z, tr, y, y + 3, 6); else S.circ(x, z, tr, 3);
      geo.occupy(x, z, 0.9); S.treeOcc.add(x, z);
      const kk = hk(x, z); if (!near.has(kk)) near.set(kk, []); near.get(kk).push([x, z]);
      nClaimTrees++;
    }
  } catch (e) { console.error('[greenery] site claim trees', e); }

  // ---------------------------------------------------------------- 4c. west campus: LiDAR crowns still missing (westcampus.js)
  // Region gate: the survey region Snell / Hayden to Ryder Hall / West Village (WC_REGION, the Snell exclusion X cut out).
  // The older passes leave most of it bare: the campus pass skips the round-1 campusSouth box (inCS) and the private pass
  // plants there only crowns at the kerb. Every region crown no inventory tree stands for is planted here unless a tree
  // already stands for it (trunk within max(2.5 m, 0.35 d), or its data.js LiDAR entry was used) or a site claims it.
  // Trunk rules as the campus pass: >= 1 m from footprints, clear of paths / steps (0.6 m; 0.9 m nudged), raised or
  // paved site surfaces, roads (0.6 m), the sidewalk ribbons, the drawn roadway / paving meshes (0.4 m: whatever the
  // ground module draws there, its west-campus street pieces included), colliders (1.5 m probe), props (occupancy) and
  // other trunks; the LiDAR centroid is the crown centre, so a blocked trunk is searched <= 3 m around it. Kerb trees (flag
  // 2: trunk in a sidewalk pit / verge, groundplan + ortho) snap 0.75 m behind the kerb with a pit, never on the drawn
  // roadway, a ramp or an apron, clear of crossings. Crowns keep >= 1 m from X (shrunk, else dropped), stay 0.5 m inside
  // the region edge and clear of raised structures. Species / evergreens only from evidence (sp), else the campus default
  // mix (deciduous). Planted last, each crown with its own colour / yaw stream: nothing else moves.
  stats.westWhy = '-';
  try {
    // largest crown radius at trunk (x, z) / leaned crown centre (cx, cz): the drawn crown (IMP_K / MOD_K x D / 2) stays
    // >= 1 m from X and >= 0.5 m inside the region edge
    const fit = (x, z, cx, cz) => Math.min((exclD(x, z) - 1.0) / IMP_K, (exclD(cx, cz) - 1.0) / MOD_K, (regD(x, z) - 0.5) / IMP_K, (regD(cx, cz) - 0.5) / MOD_K);
    // raised structures without a footprint (deck railings, exterior stairs, canopies, bridges: collider segments starting
    // above 0.5 m and below the crown top) within the crown: the crown stops 0.3 m short of them
    const overFit = (cx, cz, H, r0) => {
      let m = r0;
      for (const sg of ctx.colliders?.query?.(cx - r0, cz - r0, cx + r0, cz + r0) || []) {
        if (!(sg.y0 > 0.5) || sg.y0 > H) continue;
        const ex = sg.x2 - sg.x1, ez = sg.z2 - sg.z1, L2 = ex * ex + ez * ez || 1e-9;
        const t = Math.max(0, Math.min(1, ((cx - sg.x1) * ex + (cz - sg.z1) * ez) / L2));
        m = Math.min(m, Math.hypot(cx - sg.x1 - ex * t, cz - sg.z1 - ez * t) - 0.3);
      }
      return m;
    };
    const fitT = (x, z, cx, cz, H = 30, D = 26) => Math.min(fit(x, z, cx, cz), overFit(cx, cz, H, MOD_K * D / 2 + 0.5) / MOD_K);
    const lidAt = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of lidGrid.get(lk(x + i * 5, z + j * 5)) || []) if (Math.abs(o.x - x) < 0.15 && Math.abs(o.z - z) < 0.15) return o; return null; };
    const bedPolys = [...BEDS.map((b) => b.p), ...RYD_BEDS];
    const inBed = (x, z) => bedPolys.some((P) => geo.pip(x, z, P));
    const raised = (x, z) => (ctx.walkable?.heightAt?.(x, z) || 0) - Math.max(0, ctx.groundOffset?.(x, z) || 0) > 0.25;
    // drawn street surface (ground/plan.js): 'sw' = sidewalk ribbon (kerb .. kerb + sidewalk width, always paved), 'pave' =
    // the paved margin behind it (+2.5 m, major streets +4.5 m) where no lawn / lot / plaza area covers it, else null
    const GMAJ = /^(motorway|trunk|primary|secondary|tertiary)(_link)?$/;
    const BLOCK_K = new Set(['landuse=grass', 'leisure=park', 'leisure=garden', 'landuse=recreation_ground', 'landuse=forest', 'natural=wood', 'natural=grass',
      'landuse=flowerbed', 'landuse=allotments', 'landuse=village_green', 'natural=grassland', 'natural=scrub', 'landuse=meadow', 'leisure=dog_park',
      'amenity=parking', 'natural=water', 'leisure=pitch', 'leisure=track', 'leisure=playground', 'natural=sand', 'natural=wetland', 'landuse=railway',
      'landuse=construction', 'highway=pedestrian', 'leisure=common', 'man_made=courtyard', 'leisure=outdoor_seating', 'landuse=traffic_island', 'man_made=bridge']);
    const GRASS_Y0 = new Set([...BLOCK_K].slice(0, 14)), PLAZA_Y = new Set(['highway=pedestrian', 'leisure=common', 'man_made=courtyard', 'leisure=outdoor_seating', 'landuse=traffic_island', 'man_made=bridge']);
    const streetSurf = (x, z, pad = 0.35) => {
      const seen = new Set(); let out = null;
      for (let k = 0; k < 3; k++) {
        const nr = geo.nearestRoad(x, z, 14, (r) => r.t !== 'service' && !seen.has(r));
        if (!nr || nr.excess > 14) break;
        seen.add(nr.r);
        const sg = nr.s, side = (x - sg.ax) * -(sg.bz - sg.az) + (z - sg.az) * (sg.bx - sg.ax);
        const sw = (side > 0 ? nr.r._swR : nr.r._swL) || 0;
        if (!(sw > 0) || nr.excess < -0.05) continue;
        if (nr.excess < sw + pad) return 'sw';
        if (!out && nr.excess < sw + (GMAJ.test(nr.r.t || '') ? 4.5 : 2.5) && !geo.areasAt(x, z).some((q) => BLOCK_K.has(q.k))) out = 'pave';
      }
      return out;
    };
    const onRibbon = (x, z) => streetSurf(x, z) === 'sw';
    // drawn ground (ground.js flat layer meshes, with the west-campus street pieces ground/region.js splices in: moved
    // kerbs, Field St, ramps, aprons): carriageway / lot and paving triangles under the region, so a trunk never stands on
    // a roadway or paving that the geo road widths above do not know about
    const GK = { 'ground-road': 1, 'ground-parking': 1, 'ground-sidewalk': 2, 'ground-sidewalk-conc': 2, 'ground-yard': 2 };
    const gCell = new Map(), GC = 4, gk = (i, j) => i * 100003 + j;
    for (const m of ctx.scene?.children || []) {
      const kind = m?.isMesh ? GK[m.name] : 0, pos = kind ? m.geometry?.attributes?.position : null;
      if (!pos) continue;
      m.updateMatrixWorld?.();
      const e = m.matrixWorld.elements; // flat ground meshes are in world coordinates (identity transform); else skipped
      if (Math.abs(e[12]) + Math.abs(e[13]) + Math.abs(e[14]) > 1e-6 || e[0] !== 1 || e[5] !== 1 || e[10] !== 1) continue;
      const ix = m.geometry.index, n = ix ? ix.count : pos.count;
      for (let t = 0; t + 2 < n; t += 3) {
        const i0 = ix ? ix.getX(t) : t, i1 = ix ? ix.getX(t + 1) : t + 1, i2 = ix ? ix.getX(t + 2) : t + 2;
        const ax = pos.getX(i0), az = pos.getZ(i0), bx = pos.getX(i1), bz = pos.getZ(i1), qx = pos.getX(i2), qz = pos.getZ(i2);
        const x0 = Math.min(ax, bx, qx), x1 = Math.max(ax, bx, qx), z0 = Math.min(az, bz, qz), z1 = Math.max(az, bz, qz);
        if (x1 < bR[0] - 4 || x0 > bR[2] + 4 || z1 < bR[1] - 4 || z0 > bR[3] + 4) continue;
        const T = [ax, az, pos.getY(i0), bx, bz, pos.getY(i1), qx, qz, pos.getY(i2), kind];
        for (let i = Math.floor(x0 / GC); i <= Math.floor(x1 / GC); i++) for (let j = Math.floor(z0 / GC); j <= Math.floor(z1 / GC); j++) {
          const k = gk(i, j); (gCell.get(k) || gCell.set(k, []).get(k)).push(T);
        }
      }
    }
    // highest drawn triangle at (x, z): { kind: 1 carriageway / lot, 2 paving; y; flat: false on ramps / aprons } or null
    const drawnAt = (x, z) => {
      let best = null;
      for (const T of gCell.get(gk(Math.floor(x / GC), Math.floor(z / GC))) || []) {
        const [ax, az, ay, bx, bz, by, qx, qz, qy, kind] = T, dd = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz);
        if (Math.abs(dd) < 1e-9) continue;
        const u = ((bz - qz) * (x - qx) + (qx - bx) * (z - qz)) / dd, v = ((qz - az) * (x - qx) + (ax - qx) * (z - qz)) / dd;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const y = u * ay + v * by + (1 - u - v) * qy;
        if (!best || y > best.y) best = { kind, y, flat: Math.abs(ay - by) < 0.01 && Math.abs(by - qy) < 0.01 };
      }
      return best;
    };
    // kinds (bit 1 carriageway, 2 paving) drawn under a trunk disc of radius r
    const drawnHit = (x, z, r) => {
      let k = 0;
      for (let q = 0; q < 9; q++) { const t = q * Math.PI / 4, s = drawnAt(q ? x + Math.cos(t) * r : x, q ? z + Math.sin(t) * r : z); if (s) k |= s.kind; }
      return k;
    };
    // trunk base on the drawn ground: paving 0.15, lawn 0.01, plaza 0.05, bare base -0.05 (ground.js Y) -> within 3 cm
    const baseY = (x, z, ss) => {
      if (ss) return SW_Y;
      const ks = geo.areasAt(x, z).map((q) => q.k);
      return ks.some((k) => GRASS_Y0.has(k)) || LAWN_Y0.some((p) => geo.pip(x, z, p)) ? 0 : ks.some((k) => PLAZA_Y.has(k)) ? 0.04 : -0.03;
    };
    const free = (x, z, r) => S.inKeepOut(x, z) || geo.free(x, z, r); // geo.free is false inside any keep-out (flagged ones too)
    const W = { n: 0, claim: 0, used: 0, tree: 0, region: 0, excl: 0, ko: 0, bld: 0, path: 0, raised: 0, paved: 0, road: 0, sw: 0, bed: 0, coll: 0, occ: 0, over: 0, cross: 0, site: 0, nudged: 0 };
    const test = (x, z, d, fc) => {
      if (!inWR(x, z)) return 'region';
      if (fit(x, z, x, z) < Math.max(1.0, 0.25 * d)) return 'excl';
      if (blockKO(x, z)) return 'ko';
      if (geo.inBuilding(x, z, 1.0)) return 'bld';
      if (geo.footClear(x, z, null, 4) < fc) return 'path';
      if (raised(x, z)) return 'raised';
      if (geo.areasAt(x, z).some((q) => NO_TREE_K.has(q.k))) return 'paved';
      if (geo.roadClear(x, z) < 0.6) return 'road';
      if (onRibbon(x, z)) return 'sw';
      const dh = drawnHit(x, z, 0.4); // drawn roadway / paving within 0.4 m of the trunk
      if (dh & 1) return 'road';
      if (dh & 2) return 'sw';
      if (inBed(x, z)) return 'bed';
      if (nearTree(x, z, Math.max(2.5, 0.3 * d))) return 'tree';
      if (nearCollider(x, z)) return 'coll';
      if (!free(x, z, 0.5)) return 'occ';
      if (overFit(x, z, 30, d / 2) < Math.max(1.5, 0.3 * d)) return 'over';
      return null;
    };
    const NUDGE = new Set(['path', 'raised', 'paved', 'road', 'sw', 'bed', 'coll', 'occ', 'bld', 'over']);
    const kerbTest = (x, z, d) => {
      if (!inWR(x, z)) return 'region';
      if (fit(x, z, x, z) < Math.max(1.0, 0.25 * d)) return 'excl';
      if (blockKO(x, z)) return 'ko';
      if (geo.inBuilding(x, z, 0.6)) return 'bld';
      if (geo.roadClear(x, z) < 0.5) return 'road';
      const g = drawnAt(x, z); // the pit is in the drawn paving (or a verge / pit hole), never on the roadway or a ramp
      if (g?.kind === 1 || drawnHit(x, z, 0.3) & 1) return 'road';
      if (g && (!g.flat || g.y < 0.12)) return 'cross';
      if (S.crossClear(x, z) < 1.5 || geo.junctionDist(x, z).d < 2) return 'cross';
      if (nearTree(x, z, 2.5)) return 'tree';
      if (!free(x, z, 0.6)) return 'occ';
      return null;
    };
    for (let i = 0; i + 8 < WEST.length; i += 9) {
      const id = WEST[i], cx = WEST[i + 1] / 10, cz = WEST[i + 2] / 10, h = WEST[i + 3] / 10, d = WEST[i + 4] / 10;
      const sx = WEST[i + 5] / 10, sz = WEST[i + 6] / 10, sp = WEST[i + 7], fl = WEST[i + 8];
      W.n++;
      if (claimedIds.has(id) || claimAt(cx, cz)) { W.claim++; continue; }
      const o = lidAt(cx, cz); if (o?.used) { W.used++; continue; }
      if (nearTree(cx, cz, Math.max(2.5, 0.35 * d))) { W.tree++; continue; }
      const [a, c] = sp >= 0 ? [Math.floor(sp / 10), sp % 10] : d / h < 0.32 ? [2, 2] : BROAD[hashStr(`C${Math.round(cx)}:${Math.round(cz)}`) % BROAD.length];
      const H = a === 6 ? Math.min(h, 18) : h, opt = { rnd: rng(hashStr(`west:${id}`)), fit: fitT, lid: id };
      let why = null, tx = sx, tz = sz;
      if (fl & 2) { // kerb tree: 0.75 m behind the drawn kerb, along-kerb alternatives for props / crossings
        const nr = geo.nearestRoad(sx, sz, 16, (r) => r.t !== 'service');
        if (!nr || nr.d < 0.05 || Math.abs(nr.excess - 0.75) > 4) why = 'road';
        else {
          const f = (0.75 - nr.excess) / nr.d, bx = sx + (sx - nr.px) * f, bz = sz + (sz - nr.pz) * f;
          const ux = nr.s.bx - nr.s.ax, uz = nr.s.bz - nr.s.az, ul = Math.hypot(ux, uz) || 1;
          why = 'road';
          for (const t of [0, 1, -1, 2, -2]) {
            const x = bx + ux / ul * t, z = bz + uz / ul * t; why = kerbTest(x, z, d);
            if (!why) { tx = x; tz = z; break; }
          }
        }
        if (!why) { if (add(tx, tz, a, c, 0, 'westkerb', H, d, opt)) continue; why = 'site'; }
        W[why]++; continue;
      }
      why = test(sx, sz, d, 0.6);
      if (why && NUDGE.has(why)) { // the centroid is the crown centre: look for the trunk <= 3 m around it
        const rMax = Math.max(1.5, Math.min(3, 0.5 * d));
        search: for (const r of [1, 2, 3]) {
          if (r > rMax + 1e-6) break;
          for (let k = 0; k < 8; k++) {
            const x = sx + Math.cos(k * Math.PI / 4) * r, z = sz + Math.sin(k * Math.PI / 4) * r;
            if (!test(x, z, d, 0.9)) { why = null; tx = x; tz = z; W.nudged++; break search; }
          }
        }
      }
      if (TDBG.length && Math.hypot(cx - TDBG[0], cz - TDBG[1]) < TDBG[2]) console.log(`[greenery] dbg west crown ${id} (${cx},${cz}) h${h} d${d}: ${why || 'try'} -> (${tx.toFixed(1)},${tz.toFixed(1)})`);
      if (why) { W[why]++; continue; }
      const it = add(tx, tz, a, c, 0, 'west', H, d, opt);
      if (!it) { W.site++; continue; }
      // base on the drawn surface; a trunk in a paved margin gets the open mulch pit of the sidewalk trees
      const ss = streetSurf(it.x, it.z);
      it.y = baseY(it.x, it.z, ss);
      if (ss === 'pave' && all[all.length - 1] === it) {
        const nr = geo.nearestRoad(it.x, it.z, 20, (r) => r.t !== 'service');
        pits.push({ x: it.x, y: it.y + 0.006, z: it.z, ry: nr ? Math.atan2(nr.s.bx - nr.s.ax, nr.s.bz - nr.s.az) : 0 }); W.pavePit = (W.pavePit || 0) + 1;
      }
    }
    stats.westWhy = Object.entries(W).filter(([, v]) => v).map(([k, v]) => k + ' ' + v).join(' ');
  } catch (e) { console.error('[greenery] west campus pass', e); }
  // all drawn trees for probes / other modules (read-only): {x, y, z, a (ARCH), fw (crown m), fh (height m), src, lid?}
  ctx.greeneryTrees = all;
  if (TDBG.length) console.log('[greenery] dbg trees near: ' + JSON.stringify(all.filter((t) => Math.hypot(t.x - TDBG[0], t.z - TDBG[1]) < TDBG[2]).map((t) => [+t.x.toFixed(1), +t.z.toFixed(1), t.a, +t.fw.toFixed(1), +t.fh.toFixed(1)])));
  if (/gtrees=1/.test(globalThis.location?.search || '')) console.log('[greenery] ?gtrees conifers near Holmes/Leon (-120,210) r30: ' + JSON.stringify(lists[6].filter((t) => Math.hypot(t.x + 120, t.z - 210) < 30).map((t) => [+t.x.toFixed(1), +t.z.toFixed(1), +t.fh.toFixed(1)])));
  // ---------------------------------------------------------------- meshes
  if (/nogreen/.test(globalThis.location?.search || '')) { console.log(`[greenery] trees ${all.length} (?nogreen: meshes skipped, for budget A/B)`); return; }
  const mat = treeMaterial();
  const reg = (b) => { S.updaters.push(b); return b; };
  // seasons (src/core/season.js): it.c0 = authored (summer) colour; it.col is rewritten per season, bands re-read it
  for (const it of all) it.c0 = it.col.clone();
  const season0 = getSeason();
  for (const it of all) treeColor(it, season0, it.col);
  // deciduous crowns for the weather (falling leaves / litter, src/core/weather.js)
  ctx.weatherTrees = (ctx.weatherTrees || []).concat(all.filter((it) => !EVERGREEN_ARCH.has(it.a)));
  // deciduous species get their own copy of the tree material (same shader program, same draw calls) so the seasonal
  // leaf-card cut-off (thinner crowns in autumn) leaves spruce, hedges and grasses alone
  const matD = mat.clone(); matD.onBeforeCompile = mat.onBeforeCompile; matD.customProgramCacheKey = mat.customProgramCacheKey;
  matD.alphaTest = LEAF_ALPHA[season0];
  const leafy = [], bare = [], planting = [];   // gated bands: leafy deciduous (off in winter) / bare (winter only)
  const gate = (b, on) => {
    const up = b.update; b.on = on;
    b.update = function (px, pz) { this._px = px; this._pz = pz; if (!this.on) { this.mesh.count = 0; this.mesh.visible = false; return; } up.call(this, px, pz); };
    return b;
  };
  // geometry: per-species Blender models (assets/blender/props/tree-*.blend -> assets/glb/props/tree-*.glb) through the
  // lead's shared loader: near model < NEAR m, LOD1 model NEAR..MID m (one material each, swapped for the shared tree
  // material). Beyond MID: one procedural impostor mesh. JS geometry (treegeo.js) only as the ?noglb / failure fallback.
  const noglb = /noglb/.test(globalThis.location?.search || '');
  const GLB = [gHoneylocust, gLondonplane, gPinoak, gLinden, gZelkova, gCherry, gSpruce, gOak, gWillow];
  const NAMES = ['honeylocust', 'londonplane', 'pinoak', 'linden', 'zelkova', 'cherry', 'spruce', 'oak', 'willow'];
  const prop = async (bytes, m) => {
    if (noglb) return null;
    try {
      const P = await loadProp(ctx, bytes);
      if (P.near.length !== 1 || !P.near[0].geo.attributes.color && m === mat) return null;
      // gltfpack quantises texcoords and stores the remap as KHR_texture_transform on the GLB material's map: bake it
      // into the uv attribute before the material is swapped for the shared one (whose atlas has no transform)
      const fix = ({ geo, mat: gm }) => {
        const c = geo.attributes.color; // RGBA COLOR_0 -> RGB, so three never defines USE_COLOR_ALPHA (vec4 vColor)
        if (c && c.itemSize === 4) {
          const a = new Float32Array(c.count * 3);
          for (let k = 0; k < c.count; k++) { a[k * 3] = c.getX(k); a[k * 3 + 1] = c.getY(k); a[k * 3 + 2] = c.getZ(k); }
          geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
        }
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
  // leaning trees: it.m (set by the Banded constructors) = T * R * S -> T * Shear * R * S (trunk base fixed)
  const _sh = new THREE.Matrix4(), _t = new THREE.Matrix4();
  const leanM = (it) => {
    _sh.set(1, it.lean[0], 0, 0, 0, 1, 0, 0, 0, it.lean[1], 1, 0, 0, 0, 0, 1);
    it.m.premultiply(_t.makeTranslation(-it.x, -it.y, -it.z)).premultiply(_sh).premultiply(_t.makeTranslation(it.x, it.y, it.z));
  };
  // per-item band limits (campus vs off-campus) on the shared loader's Banded meshes: near shows d < bn, LOD1 bn..bf
  const _c3 = new THREE.Color(1, 1, 1);
  const perItemBand = (b) => {
    const far = b.rMin > 0;
    b.update = function (px, pz) {
      let n = 0;
      if (FAST_BOUNDS) { // perf pass: the same tests on typed-array copies of x, z and the per-tree limits, same order
        const items = this.items, N = items.length;
        if (this._gen !== bandGen || !this._X || this._X.length !== N) {
          this._gen = bandGen; this._X = new Float64Array(N); this._Z = new Float64Array(N); this._N2 = new Float64Array(N); this._F2 = new Float64Array(N);
          for (let i = 0; i < N; i++) { const it = items[i]; this._X[i] = it.x; this._Z[i] = it.z; this._N2[i] = it.bn2; this._F2[i] = it.bf2; }
        }
        const X = this._X, Z = this._Z, N2 = this._N2, F2 = this._F2;
        for (let i = 0; i < N; i++) {
          const d2 = (X[i] - px) ** 2 + (Z[i] - pz) ** 2;
          if (far ? d2 < N2[i] || d2 >= F2[i] : d2 >= N2[i]) continue;
          const it = items[i]; this.mesh.setMatrixAt(n, it.m); if (this.hasCol) this.mesh.setColorAt(n, it.col || _c3); n++;
        }
      } else for (const it of this.items) {
        const d2 = (it.x - px) ** 2 + (it.z - pz) ** 2;
        if (far ? d2 < it.bn2 || d2 >= it.bf2 : d2 >= it.bn2) continue;
        this.mesh.setMatrixAt(n, it.m); if (this.hasCol) this.mesh.setColorAt(n, it.col || _c3); n++;
      }
      this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = true;
      if (this.hasCol) this.mesh.instanceColor.needsUpdate = true;
      uploadRange(this.mesh.instanceMatrix, n * 16); if (this.hasCol) uploadRange(this.mesh.instanceColor, n * 3);
      if (n) instSphere(this.mesh); else this.mesh.boundingSphere = null;
    };
  };
  for (let i = 0; i < ARCH.length; i++) {
    if (!lists[i].length) continue;
    const P = await prop(GLB[i], EVERGREEN_ARCH.has(i) ? mat : matD);
    if (P && P.far.length) {
      const only = NEAR_ONLY.has(i);
      for (const it of lists[i]) { const L = inCampus(it.x, it.z) ? LOD_IN : LOD_OUT; it.bn = only ? L.nearOnly : L.near; it.bf = only ? it.bn : L.mid; it.r0 = it.bf; it.bn2 = it.bn * it.bn; it.bf2 = it.bf * it.bf; }
      const bands = placeProp(ctx, S, P, lists[i], { name: 'tree-' + NAMES[i], rMax: only ? NEAR2 : NEAR, farMax: only ? 0 : MID, castShadow: true });
      for (const b of bands) perItemBand(b);
      for (const it of lists[i]) if (it.lean) leanM(it);
      if (!EVERGREEN_ARCH.has(i)) {
        for (const b of bands) leafy.push(gate(b, season0 !== 'winter'));
        // winter: bare treekit model of the same species, same per-tree transform and LOD limits
        try {
          const B = await loadBare(ctx, NAMES[i]);
          if (B) {
            const bb = placeProp(ctx, S, { near: [B.near], far: B.far && !only ? [B.far] : [] }, lists[i], { name: 'tree-' + NAMES[i] + '-bare', rMax: only ? NEAR2 : NEAR, farMax: only ? 0 : MID, castShadow: true });
            for (const b of bb) { perItemBand(b); bare.push(gate(b, season0 === 'winter')); }
          }
        } catch (e) { console.error('[greenery] bare model', NAMES[i], e); }
      } else for (const b of bands) planting.push(b);
      nGlb++; continue;
    }
    reg(new Banded(ctx.scene, buildArch(i, 'near'), mat, lists[i], { rMax: NEAR, castShadow: true, name: 'greenery-near-' + i }));
    reg(new Banded(ctx.scene, buildArch(i, 'mid'), mat, lists[i], { rMin: NEAR, rMax: MID, castShadow: true, name: 'greenery-mid-' + i }));
  }
  const impMat = impostorMaterial(), impMap = impMat.map;
  let impBare = null;
  const far = reg(new FarBanded(ctx.scene, impostorGeometry(), impMat, all, 0, FAR)); // per-item start (it.r0)
  // winter: bare crowns are see-through (everything behind them is drawn too), so deciduous trees hand over to the
  // (bare) impostors at BARE_MID m instead of the LOD1 distance (keeps winter frame time near the leafy seasons)
  const BARE_MID = 100;
  for (const it of all) { it.bf0 = it.bf ?? MID; }
  const bandsFor = (s) => { for (const it of all) { if (EVERGREEN_ARCH.has(it.a) || it.bn == null) continue; const bf = s === 'winter' ? Math.max(it.bn, Math.min(it.bf0, BARE_MID)) : it.bf0; it.bf = bf; it.bf2 = bf * bf; it.r0 = bf; } bandGen++; };
  const impostorFor = (s) => { if (s === 'winter') impBare = impBare || bareImpostorAtlas(impMap); impMat.map = s === 'winter' ? impBare : impMap; impMat.needsUpdate = true; bandsFor(s); };
  impostorFor(season0);
  // grates + pits (Blender props' geometry, baked per instance) + bed rims / mulch: ONE static mesh (pit atlas) = 1 call
  const pitMat = new THREE.MeshStandardMaterial({ map: pitTexture(), roughness: 0.9, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  {
    const pos = [...bedTris.pos], uv = [...bedTris.uv], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
    for (const [bytes, items, fb] of [[gGrate, grates, () => pitGeometry(0, 1.25, 1.25)], [gPit, pits, () => pitGeometry(1, 1.1, 1.7)]]) {
      const P = await prop(bytes, pitMat);
      let g = P ? P.near[0].geo : fb(); g = g.index ? g.toNonIndexed() : g;
      const gp = g.attributes.position, gu = g.attributes.uv;
      for (const it of items) {
        m4.compose(v.set(it.x, it.y, it.z), q.setFromEuler(e.set(0, it.ry, 0)), new THREE.Vector3(1, 1, 1));
        for (let k = 0; k < gp.count; k++) { v.fromBufferAttribute(gp, k).applyMatrix4(m4); pos.push(v.x, v.y, v.z); uv.push(gu.getX(k), gu.getY(k)); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, pitMat); mesh.name = 'greenery-grates-beds'; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix(); ctx.scene.add(mesh);
  }
  // planting props (Blender): grasses + hedges / shrubs, shared tree material (instance tint), near band only
  for (const [bytes, items, name] of [[gGrass, grassItems, 'planting-grass'], [gHedge, hedgeItems, 'planting-hedge']]) {
    if (!items.length) continue;
    const P = await prop(bytes, mat);
    if (P) planting.push(...placeProp(ctx, S, { near: P.near, far: [] }, items, { name, rMax: 90, castShadow: name === 'planting-hedge' }));
  }
  // ornamental grasses in the beds turn straw in winter / tan in autumn (hedges: evergreen, unchanged)
  for (const it of grassItems) it.c0 = it.col.clone();
  const GRASS_K = { spring: [0.92, 1.1, 0.85], summer: [1, 1, 1], autumn: [1.7, 1.0, 0.6], winter: [1.9, 1.08, 0.75] };
  const grassFor = (s) => { const k = GRASS_K[s]; for (const it of grassItems) it.col.setRGB(it.c0.r * k[0], it.c0.g * k[1], it.c0.b * k[2]); };
  grassFor(season0);
  onSeason((s) => {
    const t0 = performance.now();
    bandGen++; // perf pass: tints / limits change below (band caches)
    for (const it of all) treeColor(it, s, it.col);
    grassFor(s);
    matD.alphaTest = LEAF_ALPHA[s]; matD.needsUpdate = true;
    for (const b of leafy) b.on = s !== 'winter';
    for (const b of bare) b.on = s === 'winter';
    impostorFor(s);
    const p = ctx.player?.pos;
    for (const b of [...leafy, ...bare, ...planting, far]) b.update(p ? p.x : b._px ?? 0, p ? p.z : b._pz ?? 0);
    console.log(`[season] greenery -> ${s}: ${all.length} trees, ${bare.length} bare bands, ${(performance.now() - t0).toFixed(0)} ms`);
  });
  console.log(`[greenery] trees ${all.length} [blender glb species ${nGlb}/${ARCH.length}] (bprd ${stats.bprd}, ortho ${stats.ortho}, osm ${stats.osm}, private ${stats.private}, campus ${stats.campus} in ${stats.flagged} flagged keep-outs [${stats.campusWhy || '-'}], fill ${stats.fill}; lidar-sized ${stats.lidar}) per-arch ${lists.map((l) => l.length).join('/')}, grates ${grates.length}, pits ${pits.length} (empty ${stats.pits}); reservation ${stats.reservation} (${stats.rsv || '-'}); west campus ${stats.west} + kerb ${stats.westkerb} [${stats.westWhy}] (crown-fit dropped ${stats.excl || 0}), evidence species on older passes ${stats.spSet || 0} (own pick kept at the region edge ${stats.spKept || 0}); claims ${CLAIMS.length} (${nClaimTrees} trees, ${stats.claimHidden} own hidden); beds ${stats.beds} (skipped on site ground ${stats.bedSkip}), yard segments ${stats.yards}, grasses ${grassItems.length}, hedge/shrub units ${hedgeItems.length}; rejected keepOut ${stats.keepOut} building ${stats.building} road ${stats.road}; crowns clamped ${stats.clamped}; shopfront moved ${stats.shopMoved} dropped ${stats.shop}`);
}
