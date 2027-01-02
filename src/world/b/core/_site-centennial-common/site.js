// Centennial Common SITE, runtime logic (site-centennial-common.js): the ground stencil (its rings joined into one mask
// mesh), the walkable height fields (the paving over the whole plan polygon, the raised lawns / beds / curbs), the seat
// wall tops, the colliders (seat walls, flagpole, bollards, bins, chairs), the tree claim (greenery draws the site's
// trees: ctx.treeClaims) and the core-paths keep-out (ctx.corePathsKeepOut, read by site-core-paths.js). Every number
// comes from plan.json, written by research/buildings/site-centennial-common/plan.py; the surfaces themselves are the
// Blender GLB (assets/glb/core/site-centennial-common.glb, objects pit_cc_*: never cut by the stencil).

import { chainGroundOffset } from '../../../lib/terrainDrape.js';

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

function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[i][0], az = p[i][1], bx = p[j][0], bz = p[j][1];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}
const boxed = (p) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of p) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } return { p, b }; };
const inAny = (L, x, z) => L.some(({ p, b }) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && pip(x, z, p));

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

export function buildSite(ctx, PLAN) {
  const W = ctx.walkable, C = ctx.colliders;
  const masks = (PLAN.masks || []).filter(okPoly), pits = (PLAN.pits || []).filter(okPoly), raised = (PLAN.raised || []).filter(okPoly);
  const walkY = gridField(PLAN.field, 'cm'), raisedY = gridField(PLAN.field, 'raised', PLAN.field.rbase || 0);
  // ---- at grade: the generic ground under the stencil masks is cut and the site's own surfaces (GLB) drawn. The masks
  // stay 3 m back from the sidewalks, kerbs and paths the plan meets (a raised neighbour seen across the seam is never cut
  // by the mask plane); between them and the plan edge the surfaces clear the generic ground by 2 .. 2.5 cm.
  const maskMeshes = [];
  if (ctx.pits) for (const m of masks) maskMeshes.push(ctx.pits.add(m));
  let maskDraws = maskMeshes.length;
  try { if (maskDraws > 1) maskDraws = joinMasks(maskMeshes); } catch (e) { /* the masks stay separate draw calls */ }
  // ---- walkable: the paving field over the whole plan polygon (the generic ground-layer surfaces under it are ignored
  // there), the raised field over the lawns / beds / curbs (pits: the highest wins), the seat wall tops
  if (W.addPit) {
    for (const p of pits) W.addPit(p, walkY);
    for (const r of raised) W.addPit(r, raisedY);
  }
  for (const t of PLAN.tops || []) if (t && okPoly(t.poly) && Number.isFinite(t.y)) W.addFlat(t.poly, t.y);
  // ---- the lawns' mound is ground, not a terrace: ctx.groundOffset (lib/terrainDrape.js: summed over the registered
  // zones; greenery's raised-structure test is walkable - groundOffset > 0.25) gets the site's floor inside the plan
  // polygon, so greenery keeps planting its own trees on the Common's lawns where it did (the seat walls still stand out
  // of it); 0 everywhere else. No roads or parking lie inside the plan (cars read it too).
  const PB = pits.map(boxed), RB = raised.map(boxed);
  chainGroundOffset(ctx, (x, z) => (inAny(PB, x, z) ? (inAny(RB, x, z) ? Math.max(walkY(x, z), raisedY(x, z)) : walkY(x, z)) : 0));
  // ---- colliders: seat walls, the flagpole, the entrance bar's bollards and bins, the Adirondack chairs
  let nc = 0;
  for (const c of PLAN.colliders || []) if (okLine(c.pts) && Number.isFinite(c.y0) && Number.isFinite(c.y1)) { C.addPolyline(c.pts, c.y0, c.y1); nc++; }
  // ---- trees: claimed for greenery (it draws them with its species meshes, seasons and trunk colliders, and hides its
  // own trees inside the claim polygons; the west campus pass skips the claimed LiDAR crowns). The claim has holes round
  // the trunks left to greenery (crowns reaching over the region edge, trees without a 2024 crown): plan.py, spec.md.
  const claim = (PLAN.claim || []).filter(okPoly), trees = (PLAN.trees || []).filter((t) => t && Number.isFinite(t.x) && Number.isFinite(t.z));
  ctx.treeClaims = ctx.treeClaims || [];
  claim.forEach((poly, k) => ctx.treeClaims.push({ id: `centennial-common${k ? '#' + k : ''}`, poly, trees: k ? [] : trees }));
  if (!claim.length && trees.length) ctx.treeClaims.push({ id: 'centennial-common', trees });
  // ---- core-paths keep-out: site-core-paths.js drops its GLB triangles whose centroid falls inside (the plan polygon,
  // less 5 cm holes at the few triangles that reach beyond it and stay)
  ctx.corePathsKeepOut = ctx.corePathsKeepOut || [];
  for (const k of PLAN.corePathsKeepOut || []) if (k && okPoly(k.o)) ctx.corePathsKeepOut.push({ id: 'site-centennial-common', o: k.o, h: (k.h || []).filter(okPoly) });
  return { masks: masks.length, maskDraws, pits: pits.length, raised: raised.length, tops: (PLAN.tops || []).length, colliders: nc, trees: trees.length, claim: claim.length };
}
