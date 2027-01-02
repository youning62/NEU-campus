// Leon St halls SITE, runtime logic (site-leon-halls.js): the ground stencil over the plan polygon (one mask draw
// call; on the first frame it moves under the GLB root, so the far cull hides it with the site), the walkable floors
// (yard and walk at grade, the sunken alley with its stair, the sunken plant yard and its ramps, the raised beds and
// pads, the plant's north door stair), the colliders (walls, fences, enclosure, boxes, bollards; floors and colliders
// are registered on the first frame), the tree claim (greenery draws the site's trees: ctx.treeClaims), the
// street-furniture keep-out (flagged for greenery), the parked van and the label. Every number
// comes from plan.json, written by research/buildings/site-leon-halls/plan.py; the surfaces themselves are the Blender
// GLB (assets/glb/westvillage/site-leon-halls.glb, objects pit_eln_*: never cut by the stencil).

const okPts = (p, n) => Array.isArray(p) && p.length >= n && p.every((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
const okPoly = (p) => okPts(p, 3), okLine = (p) => okPts(p, 2);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** piecewise linear y(z) through knots [[z, y], ...] (clamped at both ends) */
export function pwz(K, z) {
  if (z <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) {
    const [z0, y0] = K[i - 1], [z1, y1] = K[i];
    if (z <= z1) return z1 > z0 ? y0 + ((y1 - y0) * (z - z0)) / (z1 - z0) : y1;
  }
  return K[K.length - 1][1];
}

/** walkable height function of one pit spec (plan.py: section 3 and the pits written with the geometry) */
export function pitFn(s) {
  switch (s.t) {
    case 'flat': return Number.isFinite(s.y) ? s.y : null;
    case 'alley': {      // alley floor / mouth slope / landing; south of the last riser the stair climbs to the walk
      const K = s.k, R = s.risers, last = Math.min(...R);
      return (x, z) => {
        if (z > last) { let n = 0; for (const r of R) if (z < r) n++; return s.ytop - s.rho * n; }
        return pwz(K, z);
      };
    }
    case 'ny': return (x, z) => {   // plant yard, the ramp west of the plant, the vehicle ramp and its warped east side
      let y = s.y;
      if (x < s.sx && z > s.sz0) y = s.y + (s.g - s.y) * clamp((z - s.sz0) / (s.sz1 - s.sz0));
      else if (x > s.ex && z > s.rz0) {
        if (z <= s.rz1) y = s.y + ((s.ry1 - s.y) * (z - s.rz0)) / (s.rz1 - s.rz0);
        else y = s.ry1 + (s.g - s.ry1) * clamp((z - s.rz1) / (s.rz2 - s.rz1));
        if (x > s.fx0 && z > s.fz) y += (s.g - y) * clamp((x - s.fx0) / (s.fx1 - s.fx0));
      }
      return Math.min(s.g, y);
    };
    case 'stairx': return (x) => {  // straight stair along x: step k (from x0 in direction dir) tops at ytop - (k+1) rho
      const k = Math.min(s.n - 1, Math.max(0, Math.floor(((x - s.x0) * s.dir) / s.tread)));
      return s.ytop - (k + 1) * s.rho;
    };
    default: return null;
  }
}

/** one draw call for the site's stencil masks (the engine's ctx.pits.add returns one mask mesh per ring) */
function joinMasks(ms) {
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

// ---- the ground's look on the yard asphalt and the bed mulch: those GLB meshes take the ground module's material
// instances (src/world/ground.js, found by their mesh names), so the yard reads as the same asphalt as the drives it
// meets (same texture at the same world-metre tiling, season and winter handling). A surface whose ground mesh is
// missing keeps the GLB's own material. ?elnlook=0 shows the GLB's materials.
const GROUND_LOOK = { asphalt_yard: 'ground-road', mulch_bed: 'ground-yard' };
const SITE_NODE = /^pit_eln_([a-z_]+)/;

function worldUv(o, BufferAttribute) {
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

function groundLook(ctx, root) {
  const out = {};
  const T = ctx.THREE, scene = ctx.scene;
  if (!root || !scene || !T) return out;
  const mats = {};
  for (const [k, n] of Object.entries(GROUND_LOOK)) {
    const o = scene.getObjectByName(n), m = o && (Array.isArray(o.material) ? o.material[0] : o.material);
    if (m && m.isMaterial) mats[k] = m;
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

const mine = (c) => !!(c && c.children && c.children.some((ch) => SITE_NODE.test(ch.name || '')));
/** the site GLB's root in the scene (main.js tags it with the module name), or null */
function siteRoot(ctx) {
  const ch = (ctx.scene && ctx.scene.children) || [];
  return ch.find((c) => c && c.userData && c.userData.module === 'b/site-leon-halls' && c.userData.glb) || ch.find(mine) || null;
}

/** run fn(root, early) once for the site GLB: as main.js adds it to the scene, else on the first frame */
function onSiteGlb(ctx, fn) {
  const scene = ctx.scene;
  if (!scene) return;
  let done = false;
  const run = (root, early) => { done = true; try { fn(root, early); } catch (e) { console.error('[site-leon-halls] ground look', e); } };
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
  const masks = (PLAN.masks || []).filter(okPoly);
  // ---- the generic ground (and the core walks drawn over it) is cut under the plan polygon; the site's own surfaces
  // (GLB, never cut) are drawn at their true heights, the sunken alley and plant yard included
  const maskMeshes = [];
  if (ctx.pits) for (const m of masks) maskMeshes.push(ctx.pits.add(m));
  let maskDraws = maskMeshes.length;
  try { if (maskDraws > 1) maskDraws = joinMasks(maskMeshes); } catch (e) { /* the masks stay separate draw calls */ }
  // ---- walkable floors (pits: the highest wins where they overlap: pads and beds over the yard) and colliders (walls,
  // fences, rails, enclosure, boxes, bollards), registered on the first frame, once every module has built. The scatter
  // passes later in the build then decide exactly as they did without the site: greenery's private / campus tree passes
  // test ctx.walkable (raised surfaces) and ctx.colliders (1.5 m probe) at each LiDAR crown, and a crown they drop takes
  // no draws from greenery's shared colour / yaw stream, so every later tree on the map would change (Snell guard: zone
  // X and outside the region). The claim below hides greenery's trees inside the plan polygon.
  // When: the first call of ctx.updaters, once (flag), whatever the frame timing. main.js calls frame() itself right
  // after the build (not from requestAnimationFrame, so a late or throttled first animation frame changes nothing) and
  // enters a ?mode= from the URL only after it. In between nothing reads these floors or colliders (pit fill, seasons,
  // weather and the far cull don't; the ?cam teleport takes y from the URL), and pedestrians sample heights lazily, with
  // an updater registered after this one. The only earlier reader is the walker's own first step at the top of that
  // frame: a walking (not ?fly) ?cam start inside the sunken alley stands at grade for that one step, then drops in.
  // ---- the mask follows the GLB: the same first-frame step moves the mask mesh from the engine's shared pit group
  // under the site GLB's root (world transform, material, render order and userData.pit kept), so whatever hides that
  // root hides the cut too. The far cull (lib/farCull.js) hides every b/* module root beyond ~350 m and draws no
  // stand-in for a site module; a mask left on cut the generic ground there with nothing under it (a hole in far and
  // top-down views). This step runs before the far cull's updater, so the first render already matches. No GLB root in
  // the scene (its load failed): no cut, floors or colliders, the generic ground stays as it was.
  const pitList = [], colList = [], circList = [];
  if (W && W.addPit) for (const s of PLAN.pits || []) {
    if (!s || !okPoly(s.poly)) continue;
    const f = pitFn(s);
    if (f !== null && f !== undefined) pitList.push([s.poly, f]);
  }
  if (C) {
    for (const c of PLAN.colliders || []) if (okLine(c.pts) && Number.isFinite(c.y0) && Number.isFinite(c.y1)) colList.push(c);
    for (const c of PLAN.circles || []) if ([c.x, c.z, c.r, c.y0, c.y1].every(Number.isFinite)) circList.push(c);
  }
  let registered = false;
  const register = (direct) => {
    if (registered) return;
    registered = true;
    if (!direct) {                                    // (direct: no frame loop at all, the GLB is not added yet)
      const root = siteRoot(ctx);
      try {
        for (const m of maskMeshes) {
          if (!m || !m.parent) continue;              // joined into the first mask
          if (!root) m.visible = false;
          else if (m.parent !== root && root.attach) root.attach(m);
        }
      } catch (e) { console.error('[site-leon-halls] mask', e); }
      if (!root) { console.error('[site-leon-halls] site GLB not in the scene: no ground cut, floors or colliders'); return; }
    }
    try {
      for (const [poly, f] of pitList) W.addPit(poly, f);
      for (const c of colList) C.addPolyline(c.pts, c.y0, c.y1);
      for (const c of circList) C.addCircle(c.x, c.z, c.r, c.y0, c.y1, 8);
    } catch (e) { console.error('[site-leon-halls] walkable / colliders', e); }
    if (!direct) console.log(`[site-leon-halls] first frame: masks under the GLB root ${maskMeshes.filter((m) => m && m.parent && m.parent.userData && m.parent.userData.glb).length}, pits ${pitList.length}, colliders ${colList.length + circList.length}`);
  };
  const once = (direct) => { try { register(direct); } catch (e) { console.error('[site-leon-halls] first frame', e); } };
  if (ctx.onUpdate) ctx.onUpdate(() => once(false)); else once(true);
  const pits = pitList.length, colliders = colList.length + circList.length;
  // ---- trees: claimed for greenery (it draws them with its species meshes and seasons, gives each its trunk
  // collider and hides its own trees inside the claim polygons)
  const trees = (PLAN.trees || []).filter((t) => t && Number.isFinite(t.x) && Number.isFinite(t.z));
  ctx.treeClaims = ctx.treeClaims || [];
  const claim = (PLAN.claim || []).filter(okPoly);
  claim.forEach((poly, k) => ctx.treeClaims.push({ id: `site-leon-halls${k ? '#' + k : ''}`, poly, trees: k ? [] : trees }));
  if (!claim.length && trees.length) ctx.treeClaims.push({ id: 'site-leon-halls', trees });
  // ---- street furniture stays out of the site (streetscape, lamps-furniture: ctx.siteKeepOut). Flagged for greenery
  // (poly.trees = 'greenery'): greenery plants its own trees there as before, and the claim hides them, so they keep
  // their random draws and occupancy (an unflagged keep-out drops them and moves every later tree on the map).
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  for (const m of masks) { const k = m.map((q) => [q[0], q[1]]); k.trees = 'greenery'; ctx.siteKeepOut.push(k); }
  // ---- the service van in its bay south of the plant (traffic.js parked slots)
  ctx.siteParked = ctx.siteParked || [];
  for (const p of PLAN.parked || []) if ([p.x, p.z, p.hx, p.hz].every(Number.isFinite)) ctx.siteParked.push({ ...p });
  // ---- the ground's look on the asphalt and mulch (?elnlook=0: the GLB's own materials); the flat floors (asphalt,
  // mulch) only receive shadows: no shadow-map draw calls for them
  const look = !(typeof location !== 'undefined' && /[?&]elnlook=0\b/.test(location.search));
  onSiteGlb(ctx, (root, early) => {
    root.traverse((o) => {            // meshes sit under their named node (gltfpack's dequantisation child)
      if (!o.isMesh) return;
      for (let p = o; p; p = p.parent) if (/^pit_eln_(asphalt_yard|mulch_bed)$/.test(p.name || '')) { o.castShadow = false; break; }
    });
    if (!look) return;
    const n = groundLook(ctx, root);
    console.log(`[site-leon-halls] ground look (${early ? 'on load' : 'first frame'}): ${JSON.stringify(n)}`);
  });
  // ---- label
  const L = PLAN.label;
  if (L && ctx.labels && ctx.labels.add) ctx.labels.add({ name: L.name, zh: L.zh, x: L.x, z: L.z, kind: 'area', radius: 30 });
  return { masks: masks.length, maskDraws, pits, colliders, trees: trees.length, look };
}
