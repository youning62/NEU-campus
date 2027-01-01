// Courtyard landscaping: West Village quads, ISEC/EXP plaza — instanced trees, benches, planters.
import * as THREE from 'three';
import { rng, pointInPoly, centroid, signedArea, mergeGeometries } from '../../core/util.js';
import { cleanPoly, offsetPoly } from './kit.js';
import { getSeason, onSeason } from '../../core/season.js';
import { loadBare } from '../lib/bareTrees.js';

const REGIONS = [
  { minX: -360, maxX: -130, minZ: 110, maxZ: 390 },   // West Village + Leon St
  { minX: 60, maxX: 250, minZ: 190, maxZ: 370 },      // ISEC / EXP
  { minX: -60, maxX: 60, minZ: 470, maxZ: 580 },      // International Village
];
// lawn-centre planters the generator put where the 2023 ortho shows none (OSM grass centroids): West Village A quad,
// Ruggles St lawn strip (north side, West Village A South / C)
const NO_PLANTER = [[-285.6, 261.7], [-286.9, 344.6]];

export function buildLandscape(K, ctx) {
  const R = rng(4242);
  const inRegion = (x, z) => REGIONS.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
  const blocked = (x, z, pad = 2.5) => {
    for (const b of ctx.footprints.near(x, z, pad + 1)) if (pointInPoly(x, z, b.p)) return true;
    for (const b of ctx.footprints.near(x, z, pad)) {
      const p = b.p;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], c = p[(i + 1) % p.length];
        const ex = c[0] - a[0], ez = c[1] - a[1], L2 = ex * ex + ez * ez || 1;
        let t = ((x - a[0]) * ex + (z - a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t));
        if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < pad) return true;
      }
    }
    return false;
  };
  const roadNear = (x, z) => {
    for (const r of ctx.data.roads) {
      if (r.t === 'footway' || r.t === 'path' || r.t === 'steps' || r.t === 'service' || r.t === 'cycleway' || r.t === 'pedestrian') continue;
      const p = r.p;
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], c = p[i];
        if (Math.min(a[0], c[0]) > x + 30 || Math.max(a[0], c[0]) < x - 30 || Math.min(a[1], c[1]) > z + 30 || Math.max(a[1], c[1]) < z - 30) continue;
        const ex = c[0] - a[0], ez = c[1] - a[1], L2 = ex * ex + ez * ez || 1;
        let t = ((x - a[0]) * ex + (z - a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t));
        if (Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t) < (r.w || 8) / 2 + 1.5) return true;
      }
    }
    return false;
  };
  const existing = ctx.data.trees.filter(([x, z]) => inRegion(x, z));
  const trees = [];
  const okTree = (x, z) => inRegion(x, z) && !blocked(x, z, 3) && !roadNear(x, z) && !trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 6) && !existing.some((t) => Math.hypot(t[0] - x, t[1] - z) < 5);
  const benches = [], planters = [];
  for (const a of ctx.data.areas) {
    if (!/landuse=grass|leisure=garden|leisure=park|natural=grass/.test(a.k)) continue;
    const c = centroid(a.p);
    if (!inRegion(c[0], c[1])) continue;
    const area = Math.abs(signedArea(a.p));
    if (area < 60) continue;
    const ring = offsetPoly(cleanPoly(a.p, 0.5), -2.2);
    // trees along the inset boundary
    let acc = 0;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let d = (9 - acc); d < L; d += 9 + R() * 4) {
        const x = p[0] + (q[0] - p[0]) * d / L, z = p[1] + (q[1] - p[1]) * d / L;
        if (pointInPoly(x, z, a.p) && okTree(x, z)) trees.push([x, z, 0.8 + R() * 0.5, R() * 6.28]);
      }
      acc = (acc + L) % 9;
    }
    // planter + benches in the middle of larger lawns
    if (area > 700 && pointInPoly(c[0], c[1], a.p) && !blocked(c[0], c[1], 6)) {
      planters.push([c[0], c[1], Math.min(5, Math.sqrt(area) * 0.12)]);
    }
  }
  // planters (raised granite ring + mulch + low hedge + one feature tree)
  for (const [x, z, r] of planters) {
    // West Village: no lawn-centre planter on the BPDA 2023 leaf-off ortho (open lawn in the West Village A quad; the
    // Ruggles St lawn strip holds the oak double row, Mapillary 3168858186658119): neither ring, hedge, benches nor
    // collider. The feature tree's random draw stays, so every later tree / colour of this module is unchanged.
    if (NO_PLANTER.some(([px, pz]) => Math.hypot(px - x, pz - z) < 3)) { R(); continue; }
    K.cyl(r, r, 0.5, x, 0, z, 24, 'granite');
    K.cyl(r - 0.3, r - 0.3, 0.05, x, 0.47, z, 24, 'mulch');
    const hr = r - 0.8;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const g = new THREE.SphereGeometry(0.55, 7, 5); g.scale(1, 0.7, 1); g.translate(x + Math.cos(a) * hr, 0.75, z + Math.sin(a) * hr);
      K.add('hedge', g);
    }
    trees.push([x, z, 1.25, R() * 6]);
    ctx.colliders.addCircle(x, z, r, 0, 0.5, 12);
    ctx.walkable.addFlat(circle(x, z, r - 0.05), 0.5);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4, d = r + 2.2;
      benches.push([x + Math.cos(a) * d, z + Math.sin(a) * d, -a + Math.PI / 2]);
    }
  }
  // benches facing lawns near ISEC & EXP plaza. The three West Village ones that stood here, (-250, 300), (-240, 300)
  // and (-200, 290), are on neither the BPDA 2023 ortho nor the site photos (the first one sat in a raised bed of the
  // West Village south site, which places its furniture from evidence): dropped. No random draw involved.
  for (const [x, z, a] of [[150, 268, 0.7], [140, 258, 0.7], [205, 275, -0.9]]) if (!blocked(x, z, 1)) benches.push([x, z, a]);
  for (const [x, z, a] of benches) {
    if (blocked(x, z, 0.8)) continue;
    const c = Math.cos(a), s = Math.sin(a);
    K.box(1.8, 0.08, 0.45, x, 0.42, z, a, 'wood');
    K.box(1.8, 0.4, 0.06, x - s * 0.22, 0.5, z - c * 0.22, a, 'wood');
    for (const o of [-0.75, 0.75]) K.box(0.06, 0.42, 0.45, x + c * o, 0, z - s * o, a, 'rail');
    ctx.colliders.addBox(x, z, 1.8, 0.5, a, 0, 0.9);
  }
  // instanced trees: trunk + foliage clusters. Not in region 1 (West Village / West Centennial, x < -130): the greenery
  // module owns the trees there (LiDAR / inventory species trees), so planting ours too doubled them.
  const G = REGIONS[0];
  for (let i = trees.length - 1; i >= 0; i--) { const [x, z] = trees[i]; if (x > G.minX && x < G.maxX && z > G.minZ && z < G.maxZ) trees.splice(i, 1); }
  if (trees.length) {
    const trunkG = new THREE.CylinderGeometry(0.16, 0.24, 3.4, 7); trunkG.translate(0, 1.7, 0);
    const parts = [];
    const fr = rng(7);
    for (let k = 0; k < 6; k++) {
      const g = new THREE.IcosahedronGeometry(1.5 + fr() * 0.9, 1);
      g.translate((fr() - 0.5) * 2.4, 4.4 + fr() * 2.2, (fr() - 0.5) * 2.4);
      parts.push(g);
    }
    const folG = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
    // vary vertex positions slightly for a less regular silhouette
    const pa = folG.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setXYZ(i, pa.getX(i) * (0.92 + fr() * 0.16), pa.getY(i), pa.getZ(i) * (0.92 + fr() * 0.16));
    folG.computeVertexNormals();
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x4d3b2c, roughness: 1 });
    const folM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    const tI = new THREE.InstancedMesh(trunkG, trunkM, trees.length);
    const fI = new THREE.InstancedMesh(folG, folM, trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    const c0 = [];
    trees.forEach(([x, z, s, r], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r); sc.set(s, s, s); p.set(x, 0, z);
      m.compose(p, q, sc); tI.setMatrixAt(i, m); fI.setMatrixAt(i, m);
      col.setHSL(0.25 + (R() - 0.5) * 0.06, 0.38 + R() * 0.15, 0.17 + R() * 0.08); fI.setColorAt(i, col); c0.push(col.clone());
      ctx.colliders.addCircle(x, z, 0.3 * s, 0, 3, 6);
    });
    for (const im of [tI, fI]) { im.castShadow = true; im.receiveShadow = true; im.name = 'campusSouth:trees'; ctx.scene.add(im); }
    // seasons (src/core/season.js): foliage colour per season; winter = bare treekit linden (lib/bareTrees.js) instead
    // of the foliage clusters and the stub trunk
    const AUT = [0xe8b030, 0xe08028, 0xc8481e, 0xd8a838].map((h) => new THREE.Color(h));
    let bareI = null;
    const apply = (se) => {
      for (let i = 0; i < c0.length; i++) {
        const j = 0.92 + ((i * 0.618) % 1) * 0.16;
        if (se === 'spring') col.setHSL(0.24, 0.5, 0.3 * j); else if (se === 'autumn') col.copy(AUT[i % 4]).multiplyScalar(0.6 * j); else col.copy(c0[i]);
        fI.setColorAt(i, col);
      }
      fI.instanceColor.needsUpdate = true;
      const w = se === 'winter' && !!bareI; fI.visible = tI.visible = !w; if (bareI) bareI.visible = w;
    };
    apply(getSeason()); onSeason(apply);
    loadBare(ctx, 'linden').then((B) => {
      if (!B) return;
      bareI = new THREE.InstancedMesh(B.near.geo, B.near.mat, trees.length);
      trees.forEach(([x, z, s, r], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r); sc.setScalar(s * 0.72); p.set(x, 0, z); m.compose(p, q, sc); bareI.setMatrixAt(i, m); });
      bareI.castShadow = true; bareI.receiveShadow = true; bareI.name = 'campusSouth:trees-bare'; bareI.userData.module = 'landmarks/campusSouth';
      bareI.computeBoundingSphere(); ctx.scene.add(bareI); apply(getSeason());
    }).catch((e) => console.error('[campusSouth] bare trees', e));
  }
}

function circle(x, z, r, n = 16) { const p = []; for (let i = 0; i < n; i++) p.push([x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r]); return p; }
