// Ground-surface pass (2026-12-27, .agent/surf/REPORT.md): one exported material that holds several REAL surfaces
// (a palette atlas or a vertex-colour code: lawn + asphalt walk + concrete ramp + flagstones in one 'court-tint', lawns +
// mulch beds + concrete pads in one 'ce_pal') is split, after the GLB is loaded, into one material per surface:
//   - each triangle is classified by the surface map (src/world/lib/surfMap.js, generated from .agent/surf/surface-map.json:
//     polygon -> real material, with the source per polygon) at its world centroid (flat faces only), else by its palette /
//     vertex colour key; unmatched triangles keep the original material;
//   - the index buffer is only REORDERED into one draw group per surface (same triangles, same vertices, no position
//     touched) and the mesh gets [original, clone per surface];
//   - each clone keeps the original's name + '|surf:<class>' (weather snow factors follow the class) and is bound to the
//     shared PBR library by userData.libName = 'surf:<class>' (matEnhance.js LIB_RULES), with a single tint value per
//     class (toned to the owner photos; no photo pixels).
// Runs only where the material library runs (high / ultra: ctx.enhancer), not with ?matlib=0 or ?surf=0; .low. is unchanged.
import { SURF } from './surfMap.js';

// ?surf=0 shows the pre-pass state (A/B 'before' shots); ?matlib=0 turns the whole library off
const surfOff = () => typeof location !== 'undefined' && (/[?&](surf|matlib)=0\b/).test(location.search);

function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[i][0], az = p[i][1], bx = p[j][0], bz = p[j][1];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}
const bbOf = (p) => p.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);

/** palette sampler for a material's base map (null if the image cannot be read) */
function paletteOf(THREE, tex) {
  try {
    const img = tex && tex.image; if (!img || typeof document === 'undefined') return null;
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, W, H).data;
    tex.updateMatrix();
    const M = tex.matrix.elements, wrap = (v) => v - Math.floor(v);
    return (u, v) => {
      const uu = wrap(M[0] * u + M[3] * v + M[6]), vv = wrap(M[1] * u + M[4] * v + M[7]);
      const i = (Math.min(H - 1, Math.floor(vv * H)) * W + Math.min(W - 1, Math.floor(uu * W))) * 4;
      return [d[i], d[i + 1], d[i + 2]]; // sRGB bytes
    };
  } catch { return null; }
}

const clones = new WeakMap(); // material -> Map(cls -> clone)
function surfMaterial(THREE, m, key) {
  let per = clones.get(m); if (!per) clones.set(m, per = new Map());
  if (per.has(key)) return per.get(key);
  const [cls, keepTone] = key.split(/(?=#)/); // 'concrete#9a9a96': class library set, authored band colour kept
  const C = keepTone ? { ...SURF.classes[cls], tone: keepTone } : (SURF.classes[cls] || {});
  const c = m.clone();
  c.name = `${m.name}|surf:${cls}`;
  c.userData = { ...m.userData, libName: `surf:${cls}`, surf: cls };
  if (C.f) { c.userData.libF = C.f; c.userData.libJ = C.j || C.f; }
  c.vertexColors = false;
  if (C.keepMap !== true) c.map = null;
  if (C.tone) c.color.set(C.tone); // sRGB hex -> linear working space
  if (C.rough != null) c.roughness = C.rough;
  c.metalness = 0;
  c.needsUpdate = true;
  per.set(key, c);
  return c;
}

/** class tag on a whole material (one surface per material: the name was right, the textures differed per module) */
function tagMaterial(m, cls) {
  const C = SURF.classes[cls] || {};
  m.userData.libName = `surf:${cls}`; m.userData.surf = cls;
  if (C.f) { m.userData.libF = C.f; m.userData.libJ = C.j || C.f; }
  if (C.mode !== 'replace') { m.map = null; if (C.tone) m.color.set(C.tone); } // replace: the binder drops the map itself
  if (C.rough != null) m.roughness = C.rough;
  m.vertexColors = false; // the site exports carry white COLOR_0 on these (no information); the library skips VC materials
  m.needsUpdate = true;
}

/**
 * Tag whole materials of a module with their surface class (SURF.assign) and split its mixed materials (SURF.split).
 */
export function applySurfaces(ctx, root, mod) {
  if (!ctx.enhancer || surfOff()) return 0;
  const slug = String(mod || '').replace(/^b\//, ''), A = SURF.assign[slug];
  if (A) {
    const seen = new Set();
    root.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (!m || seen.has(m)) continue; seen.add(m);
        const cls = A[(m.name || '').replace(/\.\d{3}$/, '')];
        if (cls && m.isMeshStandardMaterial) tagMaterial(m, cls);
      }
    });
  }
  return splitSurfaces(ctx, root, mod);
}

/** reorder a mesh's triangles into one contiguous draw group per class (index-only change: the triangle multiset is
 *  unchanged, no vertex touched) and give it [original, clone per class]. cls[t] = class or null (keep). */
function regroup(THREE, o, m, cls, vi) {
  const g = o.geometry, P = g.attributes.position, nt = cls.length;
  const order = [null, ...new Set(cls.filter((k) => k !== null))];
  if (order.length < 2) return null;
  const runs = order.map(() => []);
  for (let t = 0; t < nt; t++) runs[order.indexOf(cls[t])].push(t);
  const ni = new (nt * 3 > 65535 || P.count > 65535 ? Uint32Array : Uint16Array)(nt * 3);
  let w = 0;
  g.clearGroups();
  order.forEach((k, gi) => {
    const start = w;
    for (const t of runs[gi]) { ni[w++] = vi(t, 0); ni[w++] = vi(t, 1); ni[w++] = vi(t, 2); }
    if (w > start) g.addGroup(start, w - start, gi);
  });
  g.setIndex(new THREE.BufferAttribute(ni, 1));
  g.userData.surfSplit = true;
  o.material = order.map((k) => (k === null ? m : surfMaterial(THREE, m, k)));
  return order;
}

/**
 * Split the module's mixed ground materials by surface (see file header). Returns the number of triangles moved
 * to a surface material. ctx.surfStats collects per-material counts (dev / report).
 */
export function splitSurfaces(ctx, root, mod) {
  const { THREE } = ctx;
  if (!ctx.enhancer || surfOff()) return 0;
  const slug = String(mod || '').replace(/^b\//, '');
  const R = SURF.split[slug]; if (!R) return 0;
  const stats = ctx.surfStats || (ctx.surfStats = {});
  const polys = (R.polys || []).map((q) => ({ ...q, bb: bbOf(q.p) }));
  let moved = 0;
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.isInstancedMesh) return;
    const m = o.material, base = (m.name || '').replace(/\.\d{3}$/, ''), rule = R.mats[base];
    if (!rule || !m.isMeshStandardMaterial) return;
    if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) { console.warn('[surf] skip (patched material)', base); return; }
    const g = o.geometry, P = g.attributes.position, idx = g.index, nt = (idx ? idx.count : P.count) / 3;
    if (g.userData.surfSplit) return;
    const col = g.attributes.color, uv = g.attributes.uv;
    const pal = rule.pal && m.map && uv ? paletteOf(THREE, m.map) : null;
    const keys = rule.keys || [];
    const cls = new Array(nt);
    const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
    for (let t = 0; t < nt; t++) {
      const i0 = vi(t, 0), i1 = vi(t, 1), i2 = vi(t, 2);
      a.fromBufferAttribute(P, i0).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(P, i1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(P, i2).applyMatrix4(o.matrixWorld);
      n.subVectors(b, a).cross(v.subVectors(c, a)); const ny = n.y / (n.length() || 1);
      const cx = (a.x + b.x + c.x) / 3, cz = (a.z + b.z + c.z) / 3;
      let k = null;
      // 1. surface-map polygon (flat faces only: curb sides, wall faces keep their colour class)
      if (Math.abs(ny) > 0.7) for (const q of polys) {
        if (q.only && !q.only.includes(base)) continue;
        if (cx < q.bb[0] || cx > q.bb[2] || cz < q.bb[1] || cz > q.bb[3] || !pip(cx, cz, q.p)) continue;
        k = q.cls; break;
      }
      // 2. colour key (vertex colour, linear; or palette texel, sRGB bytes), nearest within tolerance
      if (k === null && keys.length) {
        let rgb = null;
        if (pal) { const u = (uv.getX(i0) + uv.getX(i1) + uv.getX(i2)) / 3, w = (uv.getY(i0) + uv.getY(i1) + uv.getY(i2)) / 3; rgb = pal(u, w).map((x) => x / 255); }
        else if (col) rgb = [col.getX(i0), col.getY(i0), col.getZ(i0)];
        if (rgb) {
          let best = 1e9;
          for (const e of keys) {
            if (e.flat && Math.abs(ny) <= 0.7) continue;
            const d = Math.max(Math.abs(e.c[0] - rgb[0]), Math.abs(e.c[1] - rgb[1]), Math.abs(e.c[2] - rgb[2]));
            if (d <= (e.tol ?? 0.02) && d < best) { best = d; k = e.tone ? `${e.cls}${e.tone}` : e.cls; } // tone: keep the authored colour (bands)
          }
        }
      }
      // a polygon class can be vetoed for some colour keys (e.g. a granite curb top inside a lawn polygon)
      cls[t] = k;
    }
    const order = regroup(THREE, o, m, cls, vi);
    if (!order) return;
    const runs = order.map((k) => cls.filter((q) => q === k));
    const s = stats[`${slug}:${base}`] || (stats[`${slug}:${base}`] = {});
    order.forEach((k, gi) => { s[k ?? 'keep'] = (s[k ?? 'keep'] || 0) + runs[gi].length; if (k !== null) moved += runs[gi].length; });
  });
  return moved;
}

// ---------------------------------------------------------------------------------------------------------------
// Campus paths (ground.js 'path' layer): the plan unions every footway into one polygon set, so the triangles have no
// edge where an asphalt path meets a concrete or brick one. Instead of cutting geometry, a flat world-space mask
// (1 m texels, linear) carries the OSM surface tone of each footway; the shader (matEnhance, userData.surfMask)
// mixes it over the path material where the mask is set (alpha), untagged footways keep the authored concrete pavers.
// brick / paving_stones are NOT painted: a tone-only brick tint over the authored precast path reads as a smear (sw1,
// Snell west walkway, thin-agent sheet138); brick walks are site-module meshes on the world paver set instead
const PATH_SURF = { asphalt: 'asphalt', concrete: 'concrete', 'concrete:plates': 'concrete',
  gravel: 'gravel', fine_gravel: 'gravel', compacted: 'gravel', pebblestone: 'gravel', dirt: 'gravel', unpaved: 'gravel' };
export function pathMask(ctx, roads) {
  const { THREE } = ctx;
  if (!ctx.enhancer || typeof document === 'undefined' || surfOff()) return null;
  const ways = roads.filter((r) => !r.tunnel && r.p.length > 1 && PATH_SURF[r.surf] && (r.t === 'path' || r.t === 'cycleway' || r.t === 'steps' || r.t === 'bridleway' || (r.t === 'footway' && r.fw !== 'crossing' && r.fw !== 'indoor' && r.fw !== 'sidewalk' && r.fw !== 'traffic_island')));
  if (!ways.length) return null;
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (const r of ways) for (const [x, z] of r.p) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  const R = 1.5, pad = 8; x0 = Math.floor(x0 - pad); z0 = Math.floor(z0 - pad);
  const S = Math.min(2048, Math.ceil((Math.max(x1 - x0, z1 - z0) + pad) / R));
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const col = (k) => { const t = new THREE.Color(SURF.classes[k].tone || SURF.classes[k].f); return `rgb(${Math.round(t.r * 255)},${Math.round(t.g * 255)},${Math.round(t.b * 255)})`; };
  for (const r of ways) { // wider ways first: the narrower tagged path wins at a junction
    const w = r.t === 'cycleway' ? Math.min(r.w || 2.4, 3.5) : Math.min(r.w || 2.2, 6);
    r._sw = Math.max(1.8, w) + 1.0;
  }
  for (const r of ways.sort((a, b) => b._sw - a._sw)) {
    const k = PATH_SURF[r.surf], C = SURF.classes[k];
    g.strokeStyle = col(k); g.lineWidth = r._sw / R; g.beginPath();
    r.p.forEach(([x, z], i) => (i ? g.lineTo((x - x0) / R, (z - z0) / R) : g.moveTo((x - x0) / R, (z - z0) / R)));
    g.stroke(); delete r._sw; void C;
  }
  const tex = new THREE.CanvasTexture(c); // stores LINEAR tone values (no colour-space conversion in the shader)
  tex.colorSpace = THREE.NoColorSpace; tex.flipY = false; tex.generateMipmaps = false;
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return { tex, box: new THREE.Vector4(x0, z0, S * R, 0), n: ways.length };
}

/** ground.js layers (high / ultra only): sidewalks on the shared world paver set (authored brick; the OSM split below
 *  moves concrete / asphalt sidewalks to their class), rebuilt concrete sidewalks (plan.js CONC) on broom concrete,
 *  rail bed = ballast, campus paths = OSM surface mask. */
export function tagGround(ctx, M, roads) {
  if (!ctx.enhancer || surfOff()) return;
  const B = SURF.classes.brick;
  Object.assign(M.sidewalk.userData, { libName: 'surf:brick', surf: 'brick', libF: B.f, libJ: B.j });
  tagMaterial(M.sidewalkConc, 'concrete');
  Object.assign(M.rail.userData, { libName: 'surf:ballast', surf: 'ballast' });
  const pm = pathMask(ctx, roads);
  if (pm) { M.path.userData.surfMask = pm; ctx.surfStats = Object.assign(ctx.surfStats || {}, { pathMaskWays: pm.n }); }
}

/** ground-sidewalk (one mesh, all streets): each triangle takes the OSM surface of the nearest sidewalk way within
 *  SW_R m of its centroid (footway=sidewalk, surface=concrete / asphalt / paving_stones ...); untagged or far
 *  triangles keep the authored brick (listed as unverified in the report). Index-order regroup only. */
const SW_SURF = { concrete: 'concrete', 'concrete:plates': 'concrete', asphalt: 'asphalt', paving_stones: 'brick', brick: 'brick', bricks: 'brick', sett: 'brick' };
const SW_R = 14;
export function splitSidewalks(ctx, o, roads) {
  const { THREE } = ctx;
  if (!o || !ctx.enhancer || Array.isArray(o.material) || surfOff()) return 0;
  const C = 20, grid = new Map(), key = (i, j) => i * 100003 + j;
  for (const r of roads) {
    if (r.tunnel || r.p.length < 2 || r.t !== 'footway' || r.fw !== 'sidewalk') continue;
    const cls = SW_SURF[r.surf] || null; // untagged sidewalks still claim their triangles (keep authored)
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], sg = { ax, az, bx, bz, cls };
      for (let gi = Math.floor((Math.min(ax, bx) - SW_R) / C); gi <= Math.floor((Math.max(ax, bx) + SW_R) / C); gi++)
        for (let gj = Math.floor((Math.min(az, bz) - SW_R) / C); gj <= Math.floor((Math.max(az, bz) + SW_R) / C); gj++) {
          const k = key(gi, gj); let L = grid.get(k); if (!L) grid.set(k, L = []); L.push(sg);
        }
    }
  }
  const g = o.geometry, P = g.attributes.position, idx = g.index, nt = (idx ? idx.count : P.count) / 3;
  if (g.userData.surfSplit) return 0;
  const vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const cls = new Array(nt), st = {};
  for (let t = 0; t < nt; t++) {
    const i0 = vi(t, 0), i1 = vi(t, 1), i2 = vi(t, 2);
    const x = (P.getX(i0) + P.getX(i1) + P.getX(i2)) / 3, z = (P.getZ(i0) + P.getZ(i1) + P.getZ(i2)) / 3; // layer mesh: identity matrix
    let best = SW_R * SW_R, k = null;
    for (const sg of grid.get(key(Math.floor(x / C), Math.floor(z / C))) || []) {
      const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - sg.ax) * dx + (z - sg.az) * dz) / l2));
      const ex = sg.ax + u * dx - x, ez = sg.az + u * dz - z, d2 = ex * ex + ez * ez;
      if (d2 < best) { best = d2; k = sg.cls; }
    }
    cls[t] = k === 'brick' ? null : k; // brick = the material itself
    st[k ?? 'keep'] = (st[k ?? 'keep'] || 0) + 1;
  }
  regroup(THREE, o, o.material, cls, vi);
  ctx.surfStats = Object.assign(ctx.surfStats || {}, { sidewalk: st });
  return nt;
}
