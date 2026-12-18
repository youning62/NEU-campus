// Storefronts for the shops / restaurants around campus (Huntington Ave, Mass Ave, Gainsborough, Westland, Columbus…).
// Each OSM POI gets a ground-floor shopfront on its building's street wall: glazing + mullions + door, bulkhead,
// a fascia sign with the real name (packed canvas atlases), optional awning / blade sign / barber pole,
// a lit interior picture behind the glass, and café tables or a sandwich board on the sidewalk.
import * as THREE from 'three';
import { Bucket, Frame } from './shops/geom.js';
import { SignAtlas, drawFascia, awningAtlas, AWNINGS, interiorAtlas, INTERIOR_TILE_UV } from './shops/textures.js';
import { wantsStorefront, styleFor } from './shops/styles.js';
import { createPlacer } from './shops/place.js';
import { rng } from '../core/util.js';

export const replaces = [];

const NEAR = 700;      // full detail within this radius of the origin
const SIDEWALK = 0.15;

// emissive multiplied by per-vertex "glow" attribute (lets one material hold lit and unlit parts)
function glowify(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow;');
  };
  mat.customProgramCacheKey = () => 'shopglow';
  return mat;
}

export async function build(ctx) {
  const { scene } = ctx;
  const placer = createPlacer(ctx);

  // ---------------------------------------------------------------- choose POIs
  const seen = [];
  const items = [];
  for (const p of ctx.data.pois) {
    if (!wantsStorefront(p)) continue;
    if (Math.hypot(p.x, p.z) > 1500) continue;
    if (seen.some((q) => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) < 12)) continue;
    seen.push(p);
    const st = styleFor(p);
    items.push({ p, st, width: st.width });
  }
  const { placed, dropped } = placer.place(items);

  // labels for all (storefront or not)
  for (const it of placed) {
    const w = it.w, c = (it.s0 + it.s1) / 2;
    it.cx = w.a[0] + w.ux * c + w.nx * 1.5; it.cz = w.a[1] + w.uz * c + w.nz * 1.5;
    ctx.labels.add({ name: it.p.name, zh: it.st.zh || undefined, x: it.cx, z: it.cz, kind: 'shop', radius: 6 });
  }
  for (const it of dropped) ctx.labels.add({ name: it.p.name, zh: it.st.zh || undefined, x: it.p.x, z: it.p.z, kind: 'shop', radius: 4 });

  // ---------------------------------------------------------------- textures & materials
  const atlas = new SignAtlas(2048);
  const awn = awningAtlas();
  const interiorTex = interiorAtlas();

  const B = { frame: new Bucket(), glass: new Bucket(), interior: new Bucket(), awning: new Bucket(), props: new Bucket(), pool: new Bucket() };
  B.openSign = atlas.alloc(96, 40); drawOpen(B.openSign);
  B.lampGlow = atlas.alloc(16, 16); B.lampGlow.g.fillStyle = '#fff4d8'; B.lampGlow.g.fillRect(B.lampGlow.x - 1, B.lampGlow.y - 1, 18, 18);
  const signBuckets = [];
  const signB = (page) => (signBuckets[page] ||= new Bucket());

  let count = 0;
  for (const it of placed) {
    const near = Math.hypot(it.cx, it.cz) < NEAR;
    buildStorefront(ctx, it, near, B, atlas, awn, signB, placer);
    count++;
  }

  // materials
  const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
  const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTexture(), color: 0xffffff, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 1, envMapIntensity: 2, depthWrite: false });
  const interiorMat = glowify(new THREE.MeshStandardMaterial({ map: interiorTex, emissiveMap: interiorTex, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.9, vertexColors: true }));
  const awningMat = new THREE.MeshStandardMaterial({ map: awn.texture, roughness: 0.85, side: THREE.DoubleSide, vertexColors: true });
  const signTex = atlas.textures();
  const signMats = signTex.map((t) => glowify(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.2, roughness: 0.45, metalness: 0.05, vertexColors: true })));

  const group = new THREE.Group(); group.name = 'shops';
  const add = (bucket, mat, cast, name) => {
    if (!bucket || !bucket.pos.length) return null;
    const m = new THREE.Mesh(bucket.toGeometry(), mat);
    m.castShadow = cast; m.receiveShadow = true; m.name = name;
    m.matrixAutoUpdate = false; m.updateMatrix();
    group.add(m); return m;
  };
  add(B.frame, frameMat, true, 'shop-frames');
  add(B.props, propMat, true, 'shop-props');
  add(B.interior, interiorMat, false, 'shop-interiors');
  add(B.awning, awningMat, true, 'shop-awnings');
  signBuckets.forEach((b, i) => add(b, signMats[i], false, 'shop-signs-' + i));
  const gm = add(B.glass, glassMat, false, 'shop-glass');
  // warm light spilling onto the sidewalk at night
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTexture(), color: 0xffd49a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const poolMesh = add(B.pool, poolMat, false, 'shop-lightpools');
  if (poolMesh) { poolMesh.receiveShadow = false; poolMesh.renderOrder = 1; }
  if (gm) gm.renderOrder = 2;
  scene.add(group);

  ctx.time.onChange((t) => {
    const n = t.night;
    interiorMat.emissiveIntensity = 0.32 + 1.3 * n;
    glassMat.opacity = 1 - 0.55 * n;
    for (const m of signMats) m.emissiveIntensity = 0.2 + 2.0 * n;
    poolMat.opacity = 0.9 * n; poolMesh && (poolMesh.visible = n > 0.02);
  });

  let tris = 0; for (const b of [...Object.values(B), ...signBuckets]) if (b instanceof Bucket) tris += b.tris;
  console.log(`[module shops] stats: ${count} storefronts (${dropped.length} label-only), ${signTex.length} sign atlases, ${group.children.length} meshes, ${tris} tris`);
}

// ======================================================================================================
function buildStorefront(ctx, it, near, B, atlas, awn, signB, placer) {
  const { st, w } = it;
  const r = rng(it.p.name + '#' + it.p.x);
  const F = new Frame(w.a[0], w.a[1], w.ux, w.uz, w.nx, w.nz, SIDEWALK);
  const s0 = it.s0, s1 = it.s1, W = s1 - s0;
  const bh = w.b.h;
  // vertical layout (scaled down on low buildings)
  const k = Math.min(1, Math.max(0.72, (bh - 0.6 - SIDEWALK) / 4.2));
  const yBulk = 0.5 * k, yTran = 2.35 * k, yGl = 3.0 * k, yF0 = 3.12 * k, yF1 = 3.95 * k, yTop = 4.1 * k;
  const yBase = -SIDEWALK;
  const frameC = st.frame, bulkC = st.bulk;
  const pil = 0.28;
  const g0 = s0 + pil, g1 = s1 - pil; // glazing extents
  const gw = g1 - g0;

  // ---- pilasters, cornice
  B.frame.curGlow = 0;
  F.box(B.frame, s0, g0, yBase, yTop, 0.0, 0.3, frameC, { bottom: false });
  F.box(B.frame, g1, s1, yBase, yTop, 0.0, 0.3, frameC, { bottom: false });
  F.box(B.frame, s0 - 0.05, s1 + 0.05, yF1, yTop + 0.08, 0.0, 0.36, shadeHex(frameC, 0.8), { bottom: true });

  // ---- fascia sign band (front face from the atlas)
  const signH = yF1 - yF0, signW = gw;
  const pxH = near ? 96 : 48;
  const rect = atlas.alloc(Math.min(2000, (pxH * signW) / signH), pxH);
  drawFascia(rect, st);
  const SB = signB(rect.page);
  SB.curGlow = 1;
  F.box(B.frame, g0, g1, yF0, yF1, 0.0, 0.28, shadeHex(frameC, 0.9), { front: { B: SB, uv: rect.uv }, bottom: true, top: false });

  // ---- door position
  const doorW = W > 10 ? 1.9 : 1.05;
  let du0;
  if (st.doorSide < 0) du0 = g0 + 0.15; else if (st.doorSide > 0) du0 = g1 - 0.15 - doorW; else du0 = (g0 + g1) / 2 - doorW / 2;
  if (gw < doorW + 0.6) du0 = (g0 + g1) / 2 - doorW / 2;
  const du1 = du0 + doorW;

  // ---- interior picture (behind glass), split into bays
  const nb = Math.max(1, Math.round(gw / 3.4));
  const bw = gw / nb;
  B.interior.curGlow = r() < (near ? 0.85 : 0.75) ? 1 : 0.12; // a few closed shops at night
  for (let i = 0; i < nb; i++) {
    const tile = (i % 3 === 2 && st.int2 != null) ? st.int2 : st.int;
    const uv = INTERIOR_TILE_UV(tile);
    const flip = (i % 2) === 1;
    F.quad(B.interior, [g0 + i * bw, yBase + 0.15, 0.04], [g0 + (i + 1) * bw, yBase + 0.15, 0.04], [g0 + (i + 1) * bw, yGl, 0.04], [g0 + i * bw, yGl, 0.04], '#b8b8b8', uv, flip);
  }

  // ---- bulkhead (not under the door)
  const bulk = (a, b) => { if (b - a > 0.05) F.box(B.frame, a, b, yBase, yBulk, 0.0, 0.24, bulkC, { bottom: false }); };
  bulk(g0, du0); bulk(du1, g1);
  // sill caps
  const sill = (a, b) => { if (b - a > 0.05) F.box(B.frame, a, b, yBulk, yBulk + 0.05, 0.0, 0.27, shadeHex(bulkC, 1.25), { bottom: false }); };
  sill(g0, du0); sill(du1, g1);

  // ---- glass
  const gwz = 0.17;
  const glassQ = (a, b, y0, y1) => { if (b - a > 0.02) F.quad(B.glass, [a, y0, gwz], [b, y0, gwz], [b, y1, gwz], [a, y1, gwz], '#ffffff'); };
  glassQ(g0, du0, yBulk, yGl); glassQ(du1, g1, yBulk, yGl); glassQ(du0, du1, 0, yGl);
  // light pool on the sidewalk (only if the shop is lit)
  if (B.interior.curGlow > 0.5) { const pd = 0.3 + Math.min(4, 2 + gw * 0.25); F.quad(B.pool, [g0 - 0.6, 0.012, pd], [g1 + 0.6, 0.012, pd], [g1 + 0.6, 0.012, 0.3], [g0 - 0.6, 0.012, 0.3], '#ffffff', [0, 0, 1, 1]); }
  // neon OPEN sign in a window
  if (near && B.interior.curGlow > 0.5 && r() < 0.4 && du0 - g0 > 1.2) {
    const ou = g0 + 0.35 + r() * Math.min(0.6, du0 - g0 - 1.1), oy = 1.45 + r() * 0.3, OS = signB(B.openSign.page);
    OS.curGlow = 1.6;
    F.quad(OS, [ou, oy, 0.12], [ou + 0.62, oy, 0.12], [ou + 0.62, oy + 0.26, 0.12], [ou, oy + 0.26, 0.12], '#ffffff', B.openSign.uv);
  }

  // ---- mullions, transom, head
  const mc = frameC, mw = 0.06;
  F.box(B.frame, g0, g1, yGl, yF0, 0.02, 0.24, mc); // head between glazing and sign
  F.box(B.frame, g0, g1, yTran - 0.035, yTran + 0.035, 0.1, 0.22, mc, { bottom: true });
  const mull = (u) => F.box(B.frame, u - mw / 2, u + mw / 2, yBulk, yGl, 0.1, 0.22, mc, { top: false, bottom: false });
  for (const [a, b] of [[g0, du0], [du1, g1]]) {
    const L = b - a; if (L < 0.3) continue;
    const n = near ? Math.max(1, Math.round(L / 1.6)) : 1;
    for (let i = 1; i < n; i++) mull(a + (L * i) / n);
  }
  // door frame + handle
  F.box(B.frame, du0 - 0.05, du0 + 0.04, 0, yGl, 0.08, 0.24, mc, { top: false, bottom: false });
  F.box(B.frame, du1 - 0.04, du1 + 0.05, 0, yGl, 0.08, 0.24, mc, { top: false, bottom: false });
  if (doorW > 1.5) F.box(B.frame, (du0 + du1) / 2 - 0.03, (du0 + du1) / 2 + 0.03, 0, yTran, 0.08, 0.22, mc, { top: false, bottom: false });
  F.box(B.frame, du0, du1, 0, 0.12, 0.1, 0.22, mc, { bottom: false }); // kick plate
  if (near) {
    const hx = doorW > 1.5 ? (du0 + du1) / 2 - 0.12 : (st.doorSide > 0 ? du0 + 0.12 : du1 - 0.12);
    F.box(B.frame, hx - 0.02, hx + 0.02, 0.85, 1.35, 0.2, 0.26, '#c0c0c0');
    // threshold step (granite)
    F.box(B.frame, du0 - 0.15, du1 + 0.15, -0.02, 0.04, 0.0, 0.5, '#8d8a85', { bottom: false });
  }

  // ---- awning
  if (st.awn != null && gw > 1.5) {
    const sw = awn.uvs[st.awn];
    const depth = Math.min(1.5, 0.95 + W * 0.05), yA0 = yGl + 0.06, yA1 = Math.max(2.25, yA0 - 0.65), val = 0.26;
    const a0 = g0 - 0.05, a1 = g1 + 0.05;
    B.awning.curGlow = 0;
    const top = [sw.u0, sw.vSplit, sw.u1, sw.v1], vl = [sw.u0, sw.v0, sw.u1, sw.vSplit];
    F.quad(B.awning, [a0, yA1, depth], [a1, yA1, depth], [a1, yA0, 0.05], [a0, yA0, 0.05], '#ffffff', top);
    F.quad(B.awning, [a0, yA1 - val, depth], [a1, yA1 - val, depth], [a1, yA1, depth], [a0, yA1, depth], '#ffffff', vl);
    // side cheeks
    F.quad(B.awning, [a0, yA1 - val, depth], [a0, yA1, depth], [a0, yA0, 0.05], [a0, yA0 - 0.02, 0.05], '#e8e8e8', [sw.u0, sw.v0, sw.u0 + (sw.u1 - sw.u0) * 0.2, sw.v1]);
    F.quad(B.awning, [a1, yA0 - 0.02, 0.05], [a1, yA0, 0.05], [a1, yA1, depth], [a1, yA1 - val, depth], '#e8e8e8', [sw.u0, sw.v0, sw.u0 + (sw.u1 - sw.u0) * 0.2, sw.v1]);
    // frame arms
    F.box(B.frame, a0 + 0.02, a0 + 0.05, yA1 - 0.03, yA1, 0.05, depth, '#222', { bottom: true });
    F.box(B.frame, a1 - 0.05, a1 - 0.02, yA1 - 0.03, yA1, 0.05, depth, '#222', { bottom: true });
    if (st.valanceText && near) {
      const vh = 40, vwpx = Math.min(1600, vh * (a1 - a0) / val);
      const vr = atlas.alloc(vwpx, vh);
      const [base, stripe] = AWNINGS[st.awn];
      drawFascia(vr, { ...st, bg: base, fg: stripe && stripe !== '#c8102e' ? stripe : '#ffffff', fg2: null, stripes: null, heart: false, checker: false, font: st.font }, { mode: 'valance' });
      const VB = signB(vr.page);
      VB.curGlow = 0.15;
      F.quad(VB, [a0, yA1 - val, depth + 0.012], [a1, yA1 - val, depth + 0.012], [a1, yA1, depth + 0.012], [a0, yA1, depth + 0.012], '#ffffff', vr.uv);
    }
    it.awningDepth = depth;
  }

  // ---- gooseneck lamps over the sign (no awning-only shops, near only)
  if (near && st.lamps && W > 3) {
    const n = Math.max(2, Math.round(gw / 2.2));
    const LB = signB(B.lampGlow.page);
    for (let i = 0; i < n; i++) {
      const u = g0 + (gw * (i + 0.5)) / n;
      F.box(B.frame, u - 0.02, u + 0.02, yF1 + 0.02, yF1 + 0.3, 0.3, 0.34, '#1a1a1a', { bottom: false });
      F.box(B.frame, u - 0.02, u + 0.02, yF1 + 0.26, yF1 + 0.3, 0.34, 0.62, '#1a1a1a');
      // shade (cone approximated by a small box) with a glowing underside
      F.box(B.frame, u - 0.09, u + 0.09, yF1 + 0.12, yF1 + 0.28, 0.56, 0.74, '#1a1a1a', { bottom: false });
      LB.curGlow = 2.5;
      F.quad(LB, [u - 0.08, yF1 + 0.115, 0.57], [u + 0.08, yF1 + 0.115, 0.57], [u + 0.08, yF1 + 0.115, 0.73], [u - 0.08, yF1 + 0.115, 0.73], '#ffffff', B.lampGlow.uv);
    }
  }
  // ---- planters flanking the door (restaurants / bars)
  if (near && st.planters) {
    for (const u of [du0 - 0.45, du1 + 0.45]) {
      if (u < s0 + 0.2 || u > s1 - 0.2) continue;
      B.props.curGlow = 0;
      F.box(B.props, u - 0.25, u + 0.25, 0, 0.55, 0.45, 0.95, st.planterCol, { bottom: false });
      F.box(B.props, u - 0.22, u + 0.22, 0.55, 0.62, 0.48, 0.92, '#3b2a1e', { bottom: false });
      F.post(B.props, u, 0.7, 0.22, 0.62, 1.15, '#2f5a26', 6);
      F.disc(B.props, u, 0.7, 0.22, 1.15, '#3d6e2f', 6);
      const [x, , z] = F.p(u, 0, 0.7); ctx.colliders.addCircle(x, z, 0.3, 0, 1, 6);
    }
  }
  // ---- blade sign
  if (st.blade && near && W > 3.2) {
    const side = st.doorSide > 0 ? -1 : 1;
    const u = side > 0 ? s1 - pil / 2 : s0 + pil / 2;
    const y0 = yF0 - 0.9, y1 = yF0 - 0.05, w0 = 0.4, w1 = 1.25, th = 0.05;
    const br = atlas.alloc(120, 120);
    drawFascia(br, st, { mode: 'blade' });
    const BB = signB(br.page);
    BB.curGlow = 1;
    F.quad(BB, [u + th, y0, w1], [u + th, y0, w0], [u + th, y1, w0], [u + th, y1, w1], '#ffffff', br.uv);
    F.quad(BB, [u - th, y0, w0], [u - th, y0, w1], [u - th, y1, w1], [u - th, y1, w0], '#ffffff', br.uv);
    F.box(B.frame, u - th * 0.6, u + th * 0.6, y0 - 0.02, y1 + 0.02, w0 - 0.02, w1 + 0.02, '#1a1a1a', { front: { B: B.frame, color: '#1a1a1a' } }); // edges (faces also cover sides)
    F.box(B.frame, u - 0.025, u + 0.025, y1 + 0.02, y1 + 0.07, 0.25, w1 + 0.05, '#1a1a1a');
    F.box(B.frame, u - 0.05, u + 0.05, y1 - 0.15, y1 + 0.12, 0.25, 0.32, '#1a1a1a');
  }

  // ---- barber pole
  if (st.pole && near) {
    const u = st.doorSide > 0 ? s0 + pil / 2 : s1 - pil / 2;
    const cols = ['#c8102e', '#ffffff', '#1d4fa0', '#ffffff'];
    for (let i = 0; i < 8; i++) F.post(B.frame, u, 0.42, 0.09, 1.7 + i * 0.1, 1.8 + i * 0.1, cols[i % 4], 8);
    F.box(B.frame, u - 0.11, u + 0.11, 1.6, 1.7, 0.31, 0.53, '#c0c0c0');
    F.box(B.frame, u - 0.11, u + 0.11, 2.5, 2.6, 0.31, 0.53, '#c0c0c0');
  }

  // ---- sidewalk props (only where the sidewalk in front is clear)
  if (!near || !st.sidewalk) return;
  const free = (u, wd) => {
    const [x, , z] = F.p(u, 0, wd);
    if (ctx.footprints.at(x, z)) return false;
    const rd = placer.roads.nearest(x, z, 20);
    if (!rd) return true;
    const half = Math.min(rd.w / 2, /primary|secondary|trunk/.test(rd.t) ? 4.8 : 3.6);
    return rd.d - half > 0.3;
  };
  const C = (...a) => F.p(...a);
  if (st.sidewalk === 'tables') {
    const metal = ['#1d1d1d', '#1f3d2b', '#5a5a5a', '#3a2a20'][Math.floor(r() * 4)];
    const tops = ['#d8d4cc', '#1d1d1d', '#8a6a4a', metal][Math.floor(r() * 4)];
    const n = Math.min(3, Math.floor((gw - doorW) / 1.8));
    const wd = (it.awningDepth || 1.2) * 0.75 + 0.35;
    const ranges = [[g0, du0 - 0.2], [du1 + 0.2, g1]];
    let placedN = 0;
    for (const [a, b] of ranges) {
      const L = b - a; const m = Math.floor(L / 1.7);
      for (let i = 0; i < m && placedN < n; i++) {
        const u = a + (i + 0.5) * (L / m);
        if (!free(u, wd + 0.5)) continue;
        tableSet(F, B.props, u, wd, metal, tops, r);
        const [x, , z] = C(u, 0, wd);
        ctx.colliders.addCircle(x, z, 0.55, 0, 1.0, 6);
        placedN++;
      }
    }
  } else if (st.sidewalk === 'board') {
    const u = st.doorSide > 0 ? du0 - 0.6 : du1 + 0.6;
    if (free(u, 1.6)) {
      sandwichBoard(F, B.props, u, 1.25, r);
      const [x, , z] = C(u, 0, 1.25);
      ctx.colliders.addBox(x, z, 0.62, 0.5, it.w.angle, 0, 1);
    }
  }
}

function tableSet(F, P, u, w, metal, top, r) {
  P.curGlow = 0;
  F.disc(P, u, w, 0.34, 0.74, top, 10);
  F.disc(P, u, w, 0.34, 0.715, metal, 10); // underside approx
  F.post(P, u, w, 0.025, 0, 0.72, metal, 5);
  F.box(P, u - 0.22, u + 0.22, 0, 0.03, w - 0.03, w + 0.03, metal);
  // two chairs left / right of the table, facing it
  for (const s of [-1, 1]) {
    const cu = u + s * 0.58;
    const jitter = (r() - 0.5) * 0.12;
    F.box(P, cu - 0.2, cu + 0.2, 0.43, 0.47, w - 0.2 + jitter, w + 0.2 + jitter, metal);
    for (const lu of [-0.17, 0.17]) for (const lw of [-0.17, 0.17]) F.box(P, cu + lu - 0.015, cu + lu + 0.015, 0, 0.43, w + lw - 0.015 + jitter, w + lw + 0.015 + jitter, metal, { top: false, bottom: false });
    const bu = cu + s * 0.19;
    F.box(P, bu - 0.02, bu + 0.02, 0.47, 0.88, w - 0.2 + jitter, w + 0.2 + jitter, metal, { bottom: false });
  }
}

function sandwichBoard(F, P, u, w, r) {
  P.curGlow = 0;
  const hw = 0.3, h = 0.95, sp = 0.22;
  const frame = ['#6b4a2f', '#1d1d1d', '#a07850'][Math.floor(r() * 3)];
  // two slanted panels (front & back), chalkboard faces
  F.quad(P, [u - hw, 0, w + sp], [u + hw, 0, w + sp], [u + hw, h, w + 0.01], [u - hw, h, w + 0.01], frame);
  F.quad(P, [u - hw + 0.04, 0.08, w + sp - 0.012 + 0.01], [u + hw - 0.04, 0.08, w + sp - 0.012 + 0.01], [u + hw - 0.04, h - 0.06, w + 0.017], [u - hw + 0.04, h - 0.06, w + 0.017], '#1e2420');
  F.quad(P, [u + hw, 0, w - sp], [u - hw, 0, w - sp], [u - hw, h, w - 0.01], [u + hw, h, w - 0.01], frame);
  // chalk scribbles (thin light boxes on the front face)
  for (let i = 0; i < 4; i++) {
    const y = h - 0.2 - i * 0.16, f = 1 - (h - y) / h * 0.0;
    const wz = w + 0.012 + sp * (1 - y / h) + 0.012;
    const len = 0.18 + r() * 0.25;
    F.quad(P, [u - len / 2, y, wz], [u + len / 2, y, wz], [u + len / 2, y + 0.035, wz - 0.008], [u - len / 2, y + 0.035, wz - 0.008], i === 0 ? '#f2d16b' : '#e8e8e8');
  }
}

function drawOpen(r) {
  const { g, x, y, w, h } = r;
  g.fillStyle = '#120808'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#3aa0ff'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, h - 6);
  g.font = 'bold 24px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#ff3030'; g.shadowBlur = 6; g.fillStyle = '#ff5a4a'; g.fillText('OPEN', x + w / 2, y + h / 2 + 1); g.shadowBlur = 0;
}
function poolTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0.55)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.18)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  // soften the sides
  g.globalCompositeOperation = 'destination-in';
  const sg = g.createLinearGradient(0, 0, 128, 0);
  sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(0.18, 'rgba(0,0,0,1)'); sg.addColorStop(0.82, 'rgba(0,0,0,1)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sg; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// sky reflection on shop glass: brighter top, dark bottom, a few diagonal sheen streaks (alpha = reflectivity)
function glassTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(200,215,230,0.62)'); grd.addColorStop(0.35, 'rgba(150,170,190,0.42)'); grd.addColorStop(0.55, 'rgba(70,80,90,0.30)'); grd.addColorStop(1, 'rgba(30,34,38,0.38)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 256);
  g.globalCompositeOperation = 'lighter';
  for (const [x, w, a] of [[10, 22, 0.10], [52, 8, 0.07], [80, 30, 0.08]]) {
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.beginPath(); g.moveTo(x, 256); g.lineTo(x + w, 256); g.lineTo(x + w + 90, 0); g.lineTo(x + 90, 0); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function shadeHex(hex, f) { const c = new THREE.Color(hex); c.multiplyScalar(f); return [c.r, c.g, c.b]; }
