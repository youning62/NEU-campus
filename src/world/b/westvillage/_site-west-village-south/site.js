// West Village south SITE, runtime logic (site-west-village-south.js): the ground stencil over the plan polygon (its
// rings joined into one mask mesh), the
// walkable height fields (paving, raised lawns / beds, the roof garden on the garage deck), the colliders, the
// tree claim (greenery draws the site's trees: ctx.treeClaims) and the label. Every number comes from plan.json,
// written by research/buildings/site-west-village-south/plan.py; the surfaces themselves are the Blender GLB
// (assets/glb/westvillage/site-west-village-south.glb, objects pit_wvs_*: never cut by the stencil).

const b64 = (s) => (typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'));

/** int8 centimetre grid (x0, z0, step, nx, nz; samples at x0 + i * step) -> bilinear y(x, z) in metres (+ base) */
export function gridField(f, key = 'cm', base = 0) {
  const bin = b64(f[key]), n = f.nx * f.nz;
  if (bin.length !== n) throw new Error(`field ${key}: ${bin.length} bytes, expected ${n}`);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = ((bin.charCodeAt(i) << 24) >> 24) / 100;
  const { x0, z0, step, nx, nz } = f;
  return (x, z) => {
    const fx = (x - x0) / step, fz = (z - z0) / step;
    const i = Math.min(nx - 2, Math.max(0, Math.floor(fx))), j = Math.min(nz - 2, Math.max(0, Math.floor(fz)));
    const u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fz - j));
    const k = j * nx + i;
    return base + (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + nx] * (1 - u) + a[k + nx + 1] * u) * v;
  };
}

const okPts = (p, n) => Array.isArray(p) && p.length >= n && p.every((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
const okPoly = (p) => okPts(p, 3), okLine = (p) => okPts(p, 2);

/** one draw call for the site's stencil masks: each ring went through ctx.pits.add (which registers its box and
 *  returns its mask mesh); the geometries are joined into the first mesh and the other meshes leave the pit group.
 *  Skipped (the masks stay as they are) unless every mesh looks like the engine's mask mesh. Returns the mesh count. */
export function joinMasks(ms) {
  const ok = ms.filter((m) => m && m.isMesh && m.parent && m.parent.remove && m.geometry && m.geometry.attributes && m.geometry.attributes.position && m.geometry.setAttribute && m.geometry.setIndex && m.geometry.deleteAttribute);
  if (ok.length < 2 || ok.length !== ms.length || ok.some((m) => m.parent !== ok[0].parent || m.material !== ok[0].material)) return ms.length;
  let nv = 0;
  for (const m of ok) nv += m.geometry.attributes.position.count;
  const pos = new Float32Array(nv * 3), idx = [];
  let ov = 0;
  for (const m of ok) {
    const g = m.geometry, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { pos[(ov + i) * 3] = p.getX(i); pos[(ov + i) * 3 + 1] = p.getY(i); pos[(ov + i) * 3 + 2] = p.getZ(i); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(ov + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) idx.push(ov + i);
    ov += p.count;
  }
  const g0 = ok[0].geometry, Attr = g0.attributes.position.constructor;
  for (const k of Object.keys(g0.attributes)) if (k !== 'position') g0.deleteAttribute(k);
  g0.setAttribute('position', new Attr(pos, 3));
  g0.setIndex(idx);
  if (g0.clearGroups) g0.clearGroups();
  if (g0.computeBoundingBox) g0.computeBoundingBox();
  if (g0.computeBoundingSphere) g0.computeBoundingSphere();
  for (const m of ok.slice(1)) { m.parent.remove(m); if (m.geometry.dispose) m.geometry.dispose(); }
  return 1;
}

// ---- round 2: the ground's own look on the site's lawns, brick paving, mulch beds and asphalt walk. The GLB's meshes
// of those surfaces take the ground module's material instances (src/world/ground.js M.grass / M.sidewalk / M.yard /
// M.road, found by their mesh names): the same textures at the same world-metre tiling (uv = world x, -z, like
// ground.js), the same season tint (src/world/lib/seasonal.js registers 'ground-grass'), the same winter cover (the
// ground's materials carry no name, src/core/weather.js gives them its default cover) and the same shared library
// binding (src/world/lib/matEnhance.js): one material each, processed once. Evidence that these are the same real
// surfaces as the ground's: research/buildings/site-west-village-south/spec.md (round 2). Granite curbs and bands,
// precast planters and shrub masses keep the GLB's own materials. ?wvslook=0 shows the round 1 materials.
export const GROUND_LOOK = { lawn: 'ground-grass', brick: 'ground-sidewalk', mulch: 'ground-yard', asphalt: 'ground-road' };
const SITE_NODE = /^pit_wvs_([a-z]+)/;

/** world-metre UVs (u = x, v = -z: ground.js / ground/region.js) for a GLB mesh, from its quantised positions */
export function worldUv(o, BufferAttribute) {
  const g = o.geometry, P = g && g.attributes && g.attributes.position;
  if (!P || !BufferAttribute) return false;
  if (o.updateWorldMatrix) o.updateWorldMatrix(true, false);
  const e = o.matrixWorld.elements, uv = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    uv[2 * i] = e[0] * x + e[4] * y + e[8] * z + e[12];
    uv[2 * i + 1] = -(e[2] * x + e[6] * y + e[10] * z + e[14]);
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  return true;
}

/** swap the site GLB's lawn / brick / mulch / asphalt materials for the ground's (a surface whose ground mesh is
 *  missing keeps the GLB's material). Returns the swapped mesh count per surface. */
export function groundLook(ctx, root) {
  const out = {};
  const T = ctx.THREE, scene = ctx.scene;
  if (!root || !scene || !T) return out;
  const mats = {};
  for (const [k, n] of Object.entries(GROUND_LOOK)) {
    const o = scene.getObjectByName(n), m = o && (Array.isArray(o.material) ? o.material[0] : o.material);
    if (m && m.isMaterial) mats[k] = m;   // ground-sidewalk: [0] = the authored brick (ground/region's brick too)
  }
  const meshes = [];
  root.traverse((o) => { if (o.isMesh && !Array.isArray(o.material)) meshes.push(o); });
  for (const o of meshes) {
    let k = null;
    for (let p = o; p && !k; p = p.parent) { const r = SITE_NODE.exec(p.name || ''); if (r) k = r[1]; }
    if (!k || !mats[k] || o.material === mats[k] || !worldUv(o, T.BufferAttribute)) continue;
    o.material = mats[k]; out[k] = (out[k] || 0) + 1;
  }
  return out;
}

/** run fn(root, early) once for the site GLB: as main.js adds it to the scene (after build(), before the season /
 *  weather / library passes, so the GLB's replaced materials are never processed), else on the first frame */
export function onSiteGlb(ctx, fn) {
  const scene = ctx.scene;
  if (!scene) return;
  let done = false;
  const mine = (c) => !!(c && c.children && c.children.some((ch) => SITE_NODE.test(ch.name || '')));
  const run = (root, early) => { done = true; try { fn(root, early); } catch (e) { console.error('[site-west-village-south] ground look', e); } };
  const onAdd = (ev) => { if (!done && mine(ev.child)) { scene.removeEventListener('childadded', onAdd); run(ev.child, true); } };
  if (scene.addEventListener) scene.addEventListener('childadded', onAdd);
  if (ctx.onUpdate) ctx.onUpdate(() => {
    if (done) return;
    if (scene.removeEventListener) scene.removeEventListener('childadded', onAdd);
    const root = scene.children.find(mine);
    if (root) run(root, false); else done = true;
  });
}

export function buildSite(ctx, PLAN) {
  const W = ctx.walkable, C = ctx.colliders;
  const masks = (PLAN.masks || []).filter(okPoly), raised = (PLAN.raised || []).filter(okPoly);
  const walkY = gridField(PLAN.field, 'cm'), raisedY = gridField(PLAN.field, 'raised');
  // ---- at grade: the generic ground under the plan polygon is cut (stencil) and the site's own surfaces (GLB) drawn;
  // the floor there is the paving field, over the lawns / beds / curbs the raised field (pits: the highest wins)
  const maskMeshes = [];
  for (const m of masks) {
    if (ctx.pits) maskMeshes.push(ctx.pits.add(m));
    if (W.addPit) W.addPit(m, walkY);
  }
  let maskDraws = maskMeshes.length;
  try { if (maskDraws > 1) maskDraws = joinMasks(maskMeshes); } catch (e) { /* the masks stay separate draw calls */ }
  if (W.addPit) for (const r of raised) W.addPit(r, raisedY);
  // ---- roof garden on the garage deck (walkable over the garage's own deck at 8.7: the highest surface wins)
  // pavers flat at D.y; lawns / beds / curbs on their own field (the highest surface wins)
  const D = PLAN.deck;
  if (D && D.field) {
    for (const p of (D.polys || []).filter(okPoly)) W.addFlat(p, D.y);
    const raisedDeckY = gridField(D.field, 'cm', D.y);
    for (const r of (D.raised || []).filter(okPoly)) W.addFn(r, raisedDeckY);
    // planter boxes: the rim and the soil (their collider stops a walk, not a jump)
    for (const t of D.tops || []) if (t && okPoly(t.poly) && Number.isFinite(t.y)) W.addFlat(t.poly, t.y);
  }
  // ---- colliders: planter boxes on the deck's east plaza, the guard over the garage's exposed parapets
  for (const c of PLAN.colliders || []) if (okLine(c.pts) && Number.isFinite(c.y0) && Number.isFinite(c.y1)) C.addPolyline(c.pts, c.y0, c.y1);
  // ---- trees: claimed for greenery (greenery draws them with its species meshes and seasons and hides its own trees
  // inside the claim polygons; the west campus pass skips the claimed LiDAR crowns)
  const claim = (PLAN.claim || []).filter(okPoly), trees = (PLAN.trees || []).map(({ zone, ...t }) => t);
  ctx.treeClaims = ctx.treeClaims || [];
  claim.forEach((poly, k) => ctx.treeClaims.push({ id: `west-village-south${k ? '#' + k : ''}`, poly, trees: k ? [] : trees }));
  if (!claim.length && trees.length) ctx.treeClaims.push({ id: 'west-village-south', trees });
  // (greenery gives every claim tree its trunk collider, y..y + 3 for the roof garden trees)
  // ---- the ground's look on the lawns, brick, beds and asphalt walk (round 2; ?wvslook=0 = the GLB's own materials)
  const look = !(typeof location !== 'undefined' && /[?&]wvslook=0\b/.test(location.search));
  if (look) onSiteGlb(ctx, (root, early) => {
    const n = groundLook(ctx, root);
    console.log(`[site-west-village-south] ground look (${early ? 'on load' : 'first frame'}): ${JSON.stringify(n)}`);
  });
  // ---- label
  const L = PLAN.label;
  if (L) ctx.labels.add({ name: L.name, zh: L.zh, x: L.x, z: L.z, kind: 'area', radius: 45 });
  return { masks: masks.length, maskDraws, raised: raised.length, deck: (D?.polys || []).length, trees: trees.length, look };
}
