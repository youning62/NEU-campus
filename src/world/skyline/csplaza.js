// Christian Science Plaza: The Mother Church (1894 Romanesque church + 1906 Renaissance Extension with its
// great dome + 1975 portico) and the 210 m reflecting pool.
// The church is a Blender model (tools/blender/mother_church.py -> assets/blender/skyline/mother-church.blend ->
// assets/glb/skyline/mother-church.glb, PBR UVs + baked AO by tools/blender/pbr/apply.py); brief and sources in
// .agent/church/. Night: the 2018 Lam Partners floodlighting scheme (warm uplight on drum / dome / lantern / belfry /
// spire, sill uplights framing the windows, internally lit stained glass) as a shader term on the stone materials.
import * as THREE from 'three';
import { rng } from '../../core/util.js';
import { GeoBuf, polyCentroidArea, circlePoly } from './geo.js';
import { addHaze, drawTexture, registerGlass } from './materials.js';
import { landmarkLabel } from './towers.js';
import { addGLB } from '../lib/glb.js';
import { trackAnisotropy } from '../lib/pbr.js';
import CHURCH_GLB from '../../../assets/glb/skyline/mother-church.glb';
import CHURCH_FAR_GLB from '../../../assets/glb/skyline/mother-church-far.glb';

const MAIN = 'w240255388';
// all building parts of the Mother Church complex (centroids inside the outline)
export const CS_REPLACES = [MAIN, 'w240255392', 'w240255394', 'w240255396', 'w240255419', 'w240255423', 'w240255425',
  'w240255428', 'w240255429', 'w240255436', 'w240255441', 'w240255445', 'w240255455', 'w240255461', 'w240255467',
  'w240255469', 'w240255483', 'w240255489', 'w240255493', 'w240386644', 'w240535488'];

const C = (h) => new THREE.Color(h);

// local frame of the Blender model (square centre = dome axis)
const CHURCH_O = [349.2, -515.8], CHURCH_U = [0.953, -0.303], CHURCH_V = [-0.303, -0.953];
const local = (u, v) => [CHURCH_O[0] + u * CHURCH_U[0] + v * CHURCH_V[0], CHURCH_O[1] + u * CHURCH_U[1] + v * CHURCH_V[1]];
const WARM = new THREE.Color('#ffc88a');   // ~3000 K floodlight (one colour temperature for both buildings)

// Night floodlighting: the 2018 Lam Partners fixtures (drum base / drum cornice / dome attic / lantern, apse cornices,
// main cornice, portico column uplights, belfry + spire base, sill uplights under every window, inside the arcade
// arches; the granite church only washed) are Cycles lights baked into an irradiance map on the lightmap atlas
// (tools/blender/mother_church_night.py), shipped as the GLB's emissive texture of the stone materials. At night:
// emission = warm colour x intensity x map x albedo (so the darker granite reads darker under the same light).
// The map is bound only at night (day frames do not pay for the extra texture fetch).
function floodlit(m, k = 1) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance = emissive * ( emissiveColor.rgb + ${FLOOD_FLOOR.toFixed(3)} ) * diffuseColor.rgb * ${k.toFixed(3)};\n#endif`);
  };
  m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|mcflood' + k;
  m.needsUpdate = true;
}

/** Leaded stained-glass emissive pattern: diamond quarries in pale amber / rose / straw, darker cames. */
function leadedTexture() {
  return drawTexture(128, 256, (g, W, H) => {
    const r = rng(11);
    g.fillStyle = '#5a4630'; g.fillRect(0, 0, W, H);
    const q = 16;
    for (let y = -q; y < H + q; y += q) {
      for (let x = -q; x < W + q; x += q) {
        const ox = ((y / q) & 1) ? q / 2 : 0;
        const pal = ['#f3c27a', '#e9b06a', '#f6d79a', '#d89a74', '#c9a17e', '#e6c7a0', '#b9a58f'];
        const c = pal[Math.floor(r() * pal.length)];
        g.fillStyle = c; g.globalAlpha = 0.7 + r() * 0.3;
        g.beginPath(); g.moveTo(x + ox, y - q / 2 + 0.8); g.lineTo(x + ox + q / 2 - 0.8, y); g.lineTo(x + ox, y + q / 2 - 0.8); g.lineTo(x + ox - q / 2 + 0.8, y); g.closePath(); g.fill();
      }
    }
    g.globalAlpha = 1;
    // a few saturated medallions (figurative windows read as colour spots from the plaza)
    for (let i = 0; i < 5; i++) { g.fillStyle = ['#8a5a9a', '#4f6fa8', '#b0493c', '#6f9a5a', '#c08a3a'][i]; g.globalAlpha = 0.5; g.beginPath(); g.arc(W * (0.3 + r() * 0.4), H * (0.15 + i * 0.17), 9, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  });
}

/** Ashlar colour maps (multiplied with the material colour), on the GLB's box-projected TEXCOORD_1 (units = the PBR
 *  library tile: granite 0.8 m, precast 1.5 m). span = metres covered by the canvas. Rock-faced granite: courses
 *  0.32-0.55 m, blocks 0.5-1.4 m, mottled faces, dark joints. Limestone: 0.62 m courses, long blocks, faint joints. */
function ashlarTexture({ seed, span, tile, course, len, faceVar, mottle, joint, jointPx }) {
  const S = 512, ppm = S / span;
  const t = drawTexture(S, S, (g) => {
    const r = rng(seed);
    g.fillStyle = joint; g.fillRect(0, 0, S, S);
    let y = 0;
    while (y < S - 2) {
      let h = Math.round((course[0] + r() * (course[1] - course[0])) * ppm);
      if (S - (y + h) < course[0] * ppm) h = S - y;
      let x = -Math.round(r() * len[1] * ppm);
      while (x < S) {
        const w = Math.round((len[0] + r() * (len[1] - len[0])) * ppm);
        const v = 1 - faceVar * r();
        const c = Math.round(255 * v), cw = Math.round(255 * Math.min(1, v * (0.99 + 0.02 * r())));
        g.fillStyle = `rgb(${cw},${c},${Math.round(c * (0.985 + 0.02 * r()))})`;
        const j = jointPx;
        const draw = (xx) => { g.fillRect(xx + j, y + j, w - 2 * j, h - 2 * j); };
        draw(x); if (x + w > S) draw(x - S); if (x < 0) draw(x + S);
        // rock-faced mottling: darker blotches + a lit upper edge
        for (let k = 0; k < mottle * w * h / 400; k++) {
          const px = x + j + r() * (w - 2 * j), py = y + j + r() * (h - 2 * j), rad = 1 + r() * 4;
          g.fillStyle = `rgba(${r() < 0.5 ? '40,38,36' : '255,255,255'},${0.05 + r() * 0.08})`;
          g.beginPath(); g.arc(((px % S) + S) % S, py, rad, 0, 7); g.fill();
        }
        if (mottle > 0.5) { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + j, y + j, w - 2 * j, Math.max(1, j)); g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x + j, y + h - 2 * j, w - 2 * j, Math.max(1, j)); }
        x += w;
      }
      y += h;
    }
  });
  t.channel = 1; t.repeat.set(tile / span, tile / span);
  return t;
}

const FLOOD = /^mc-(limestone|granite|slate|bronze|roof)/;
const floodK = (name) => (/granite-rock/.test(name) ? 0.9 : /slate|roof/.test(name) ? 0.7 : 1);
const FLOOD_I = 5.8;   // emissive intensity at full night (x map x albedo); peak ~3.5, well under the bloom clamp (16)
const FLOOD_FLOOR = 0.012; // faint overall wash between the fixtures (the renders' 'soft washes')

async function buildChurch(ctx, root) {
  const grp = new THREE.Group(); grp.name = 'cs-church';
  const glb = await addGLB(ctx, CHURCH_GLB, { parent: grp, shadows: true });
  const farGlb = await addGLB(ctx, CHURCH_FAR_GLB, { parent: grp, shadows: true });
  const matsOf = (r) => { const M = new Map(); r.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) M.set(m.name.replace(/\.\d+$/, ''), m); }); return M; };
  const mats = matsOf(glb);
  const glow = [], flood = [];
  const ASHLAR = {
    'mc-granite-rock': { seed: 21, span: 6.4, tile: 0.8, course: [0.32, 0.55], len: [0.5, 1.4], faceVar: 0.16, mottle: 1, joint: '#8a8780', jointPx: 1.5 },
    'mc-limestone': { seed: 22, span: 9.0, tile: 1.5, course: [0.62, 0.62], len: [1.1, 2.2], faceVar: 0.05, mottle: 0.25, joint: '#d9d4ca', jointPx: 0.8 },
  };
  const ashlar = {};
  for (const k in ASHLAR) { ashlar[k] = ashlarTexture(ASHLAR[k]); trackAnisotropy([ashlar[k]]); }
  // night: the baked floodlight map is bound only at night (see floodlit); glow = emissive ramps of glass / lantern
  const dress = (m, name, nightMap) => {
    addHaze(m, 0.5); // before floodlit: addHaze replaces customProgramCacheKey, floodlit chains onto it
    if (FLOOD.test(name) && nightMap) { floodlit(m, floodK(name)); m.emissive.copy(WARM); m.emissiveIntensity = 0; m.emissiveMap = null; flood.push([m, nightMap]); }
    if (name === 'mc-leaded') { m.emissiveMap = leadedMap; m.emissive.set('#ffffff'); m.emissiveIntensity = 0; m.needsUpdate = true; glow.push([m, 0.0, 0.7]); }
    if (name === 'mc-lantern-core') { m.emissive.copy(WARM); glow.push([m, 0.0, 2.6]); }
    if (name === 'mc-recess') { m.emissive.copy(WARM); glow.push([m, 0.0, 0.05]); }
    if (name === 'mc-belfry') { m.emissive.copy(WARM); glow.push([m, 0.0, 1.2]); }
  };
  const leadedMap = leadedTexture();
  // LOD1 / LOD2 materials: same colour / ashlar / AO maps, no library normal + ORM maps (the modelled relief carries
  // the form at that distance) and no realism detail pass (libName in matEnhance's SKIP list). Clones, so the PBR
  // quality hook (which re-binds the library maps on the originals) leaves them alone.
  const cheap = (m, name) => {
    const ud = m.userData; m.userData = {};
    const c = m.clone(); m.userData = ud; c.userData = { libName: name + '-atlas' };
    c.name = name + '-far';
    const P = ud.__pbr;
    if (P) {
      c.normalMap = null; c.roughnessMap = null; c.metalnessMap = null; c.roughness = P.rough0;
      if (ashlar[name] && P.set) { c.map = ashlar[name]; c.color.copy(P.color0); }
    }
    return c;
  };
  const night0 = new Map();
  for (const [name, m] of mats) {
    const P = m.userData.__pbr;
    if (ashlar[name] && P && P.set) { P.ownMap = ashlar[name]; m.map = ashlar[name]; m.color.copy(P.color0); m.needsUpdate = true; }
    night0.set(m, m.emissiveMap);
    dress(m, name, m.emissiveMap);
  }
  const far = new Map();
  for (const [name, m] of mats) { const c = cheap(m, name); dress(c, name, night0.get(m)); far.set(m, c); }
  const farMats = new Map();
  for (const [name, m] of matsOf(farGlb)) { const night = m.emissiveMap; const c = cheap(m, name); dress(c, name, night); farMats.set(m, c); }
  farGlb.traverse((o) => { if (o.isMesh) o.material = farMats.get(o.material) || o.material; });
  // LOD: LOD0 = everything (< 35 m; low 20 m), LOD1 = massing + mouldings / surrounds / rustication / ribs / drum
  // columns (< 95 m; low 40 m; same geometry as LOD0), LOD2 = the coarse 'far' model (mother-church-far.glb: massing
  // with flush window panes, half the lathe segments, own AO + night bake).
  // The fine level (balusters, glazing bars, sills, urns, coffers, corbels) casts no shadow.
  const lod = new THREE.LOD(); lod.name = 'cs-church-lod';
  lod.position.set(CHURCH_O[0], 0, CHURCH_O[1]);
  glb.position.set(-CHURCH_O[0], 0, -CHURCH_O[1]);
  // gltfpack keeps the Blender object names on the parent nodes (the meshes under them are unnamed)
  const tag = (o) => { for (let p = o; p; p = p.parent) if (/^mc_/.test(p.name || '')) return p.name; return ''; };
  const level = (re, name) => {
    const g = new THREE.Group(); g.name = name; g.position.copy(glb.position);
    glb.traverse((o) => {
      if (!o.isMesh || !re.test(tag(o))) return;
      const m = new THREE.Mesh(o.geometry, far.get(o.material) || o.material);
      m.name = tag(o) + '_' + name.slice(-4);
      m.matrix.copy(o.matrix).premultiply(o.parent.matrix); m.matrixAutoUpdate = false; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow;
      g.add(m);
    });
    return g;
  };
  glb.traverse((o) => { if (o.isMesh && /^mc_fine_/.test(tag(o))) o.castShadow = false; });
  const l1 = level(/^mc_(mass|mid)_/, 'cs-church-lod1');
  const l2 = farGlb; l2.name = 'cs-church-lod2'; l2.position.copy(glb.position); l2.updateMatrix();
  grp.remove(glb); grp.remove(farGlb);
  lod.addLevel(glb, 0);
  lod.addLevel(l1, 35);
  lod.addLevel(l2, 95);
  const upd = lod.update; let was = null;
  lod.update = function (camera) {
    const low = ctx.preset === 'low';
    if (low !== was) { // low preset: earlier switches, the massing level receives no shadow
      was = low;
      this.levels[1].distance = low ? 20 : 35; this.levels[2].distance = low ? 40 : 95;
      l2.traverse((o) => { if (o.isMesh) o.receiveShadow = !low; });
    }
    return upd.call(this, camera);
  };
  grp.add(lod);
  root.add(grp);
  ctx.time.onChange((t) => {
    const k = THREE.MathUtils.smoothstep(t.night, 0.12, 0.8);
    for (const [m, map] of flood) {
      const on = k > 0.002;
      if (on !== !!m.emissiveMap) { m.emissiveMap = on ? map : null; m.needsUpdate = true; }
      m.emissiveIntensity = FLOOD_I * k;
    }
    for (const [m, d, n] of glow) m.emissiveIntensity = d + (n - d) * k;
  });
  return grp;
}

export async function buildCSPlaza(ctx, root) {
  const byId = Object.fromEntries(ctx.data.buildings.filter((b) => CS_REPLACES.includes(b.id)).map((b) => [b.id, b]));
  const main = byId[MAIN];
  if (!main) return;
  await buildChurch(ctx, root);
  ctx.colliders.addPolygon(main.p, 0, 22);
  // the body above 22 m (square attic) and the drum / dome
  ctx.colliders.addPolygon([local(-18.3, -18.3), local(18.3, -18.3), local(18.3, 18.3), local(-18.3, 18.3)], 22, 33);
  ctx.colliders.addPolygon(circlePoly(CHURCH_O[0], CHURCH_O[1], 14.6, 24), 33, 57);
  landmarkLabel(ctx, { name: 'First Church of Christ Scientist', zh: '基督教科学派母堂', kind: 'landmark', priority: 2, teleport: { x: 452, z: -548, yaw: 1.88 } });

  // ---- reflecting pool
  const pool = ctx.data.areas.find((a) => a.k === 'natural=water' && a.name === 'Reflecting Pool');
  if (pool) {
    const p = pool.p.slice(0, pool.p[0][0] === pool.p[pool.p.length - 1][0] && pool.p[0][1] === pool.p[pool.p.length - 1][1] ? -1 : undefined);
    const c = polyCentroidArea(p);
    // granite coping: outer ring (slightly larger) minus water
    const grow = (poly, d) => poly.map(([x, z]) => { const dx = x - c.x, dz = z - c.z, L = Math.hypot(dx, dz); return [x + (dx / L) * d, z + (dz / L) * d]; });
    const outer = grow(p, 1.0);
    const rim = new GeoBuf();
    rim.wall(outer, 0, 0.42, C(0xb9b4ac));
    rim.flat(outer, 0.42, C(0xc4bfb6), [p]);
    rim.wall(p.slice().reverse(), 0.12, 0.42, C(0x8d8a85));
    rim.toMesh(root, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { receiveShadow: true, name: 'cs-pool-rim' });
    const water = new GeoBuf();
    water.flat(p, 0.3, C(0xffffff));
    const wm = new THREE.MeshStandardMaterial({ color: 0x1a262e, roughness: 0.1, metalness: 0.7 });
    registerGlass(wm, 0.55);
    water.toMesh(root, wm, { receiveShadow: true, name: 'cs-pool-water' });
    ctx.colliders.addPolygon(p, 0, 1.0);
    landmarkLabel(ctx, { name: 'Christian Science Plaza', zh: '基督教科学中心广场', x: c.x, z: c.z, kind: 'landmark', teleport: { x: 520, z: -640, yaw: 2.47 }, radius: 60 });
  }
}
