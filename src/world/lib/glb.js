// GLB geometry loader for Blender-authored buildings.
// Blender is the source of truth (assets/blender/<region>/<slug>.blend); its export
// assets/glb/<region>/<slug>.glb is imported by the building module (esbuild 'binary' loader)
// and added with addGLB(ctx, bytes). Colliders, labels and POIs stay in the JS module.
//
// Material conventions (so day/night lighting keeps working after the Blender round trip):
// - glTF extras (Blender custom properties) "neuNight" = JSON string {day:[hex,I], night:[hex,I], t0, t1}:
//   sampled automatically from the original JS materials by window.__exportGLB; keep it in Blender.
//   (Legacy dayIntensity / nightEmissive / dayEmissive extras are honoured too.)
// - Materials made in Blender can instead be named with a prefix:
//     "glassLit…" -> glass that glows warm at night; "glass…" -> glass that dims at night;
//     "lamp…"     -> emissive that is on only at night.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { getKTX2Loader, applyPbr } from './pbr.js';

const WARM = '#ffd49a';

function prep(THREE, m) {
  const u = m.userData || {};
  // primary: neuNight {day:[hex,I], night:[hex,I], t0, t1}, sampled from the original JS material at export
  if (typeof u.neuNight === 'string') {
    // JSON string; older exports came back from Blender as a Python repr (single quotes)
    try { u.neuNight = JSON.parse(u.neuNight); } catch { try { u.neuNight = JSON.parse(u.neuNight.replace(/'/g, '"')); } catch { delete u.neuNight; } }
  }
  if (u.neuNight && Array.isArray(u.neuNight.day)) {
    const N = u.neuNight; N.dc = new THREE.Color(N.day[0]); N.nc = new THREE.Color(N.night[0]);
    m.emissive.copy(N.dc); m.emissiveIntensity = N.day[1]; m.userData = u; return true;
  }
  const n = (m.name || '').toLowerCase();
  // three's Color.toJSON() exports a hex number; accept {r,g,b} too
  if (typeof u.dayEmissive === 'number') u.dayEmissive = new THREE.Color(u.dayEmissive);
  else if (u.dayEmissive && !u.dayEmissive.isColor) u.dayEmissive = new THREE.Color(u.dayEmissive.r, u.dayEmissive.g, u.dayEmissive.b);
  if (!u.dayEmissive && n.startsWith('glass')) {
    m.emissive = new THREE.Color(m.color).lerp(new THREE.Color('#9fb4c8'), 0.45);
    u.dayEmissive = m.emissive.clone(); u.dayIntensity = 0.32;
    if (n.startsWith('glasslit')) u.nightEmissive = 1.1;
  }
  if (n.startsWith('lamp')) { u.lamp = true; u.lampColor = m.emissive.clone(); }
  if (u.dayEmissive) { m.emissive.copy(u.dayEmissive); m.emissiveIntensity = u.dayIntensity ?? 0.32; }
  m.userData = u;
  return u.dayEmissive || u.lamp;
}

/** Parse GLB bytes and add the scene to ctx.scene (or `parent`). Returns the root group. */
// glTF has no way to say a base-colour texture is linear DATA (three loads every glTF base map as sRGB, so
// linear canvas textures came back darker), nor to carry a kit's onBeforeCompile shader patch (the north brick
// mask came back olive). Restore both from the module's JS materials: by stamp (userData.neuMapLinear /
// neuPatch, written by window.__exportGLB), else by name, else by Blender's "Material_<i>" export index.
function restore(THREE, m, geo, jsMats) {
  if (!jsMats || !jsMats.length) return;
  const base = (m.name || '').replace(/\.\d{3}$/, '');
  let js = jsMats.find((x) => x.name && x.name === base);
  const mi = !js && /^Material_(\d+)$/.exec(base);
  if (mi) js = jsMats[+mi[1]];
  const u = m.userData || {};
  // neuMapSRGB (Blender custom prop): the maps were re-encoded to sRGB in Blender, leave them alone
  const linear = !u.neuMapSRGB && (u.neuMapLinear || (js && js.map && js.map.colorSpace !== THREE.SRGBColorSpace));
  if (linear && m.map && m.map.colorSpace !== THREE.NoColorSpace) { m.map.colorSpace = THREE.NoColorSpace; m.map.needsUpdate = true; }
  const P = THREE.Material.prototype;
  const pj = (js && js.onBeforeCompile !== P.onBeforeCompile) ? js
    : u.neuPatch ? jsMats.find((x) => x.onBeforeCompile !== P.onBeforeCompile && x.customProgramCacheKey !== P.customProgramCacheKey && x.customProgramCacheKey() === u.neuPatch) : null;
  if (pj && (!pj.vertexColors || geo.attributes.color)) {
    m.onBeforeCompile = pj.onBeforeCompile; m.customProgramCacheKey = pj.customProgramCacheKey;
    m.vertexColors = pj.vertexColors; m.color.copy(pj.color);
    for (const k of Object.keys(pj.userData || {})) if (!(k in u)) u[k] = pj.userData[k];
    m.needsUpdate = true;
  }
}

export async function addGLB(ctx, bytes, { parent = ctx.scene, shadows = true, jsMats = null } = {}) {
  const { THREE } = ctx;
  if (typeof window !== 'undefined' && !window.__neuAddGLB) window.__neuAddGLB = (u8, o) => addGLB(ctx, u8, o); // dev / shot hook
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // phase-2 materials: baked AO / derived normal maps ship as KTX2 (KHR_texture_basisu). The shared loader only
  // fetches its (bundled) transcoder on the first KTX2 texture, so GLBs without one cost nothing.
  loader.setKTX2Loader(getKTX2Loader(ctx));
  const gltf = await loader.parseAsync(buf, '');
  const root = gltf.scene;
  const live = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let glassy = false;
    for (const m of mats) {
      restore(THREE, m, o.geometry, jsMats);
      // decals/signs (alpha blend or mask) lose the JS polygonOffset in glTF: pull them toward the camera
      if ((m.transparent || m.alphaTest > 0) && !m.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
      if (prep(THREE, m)) live.add(m);
      glassy = glassy || !!m.userData.dayEmissive || m.transparent || m.opacity < 1 || /glass/i.test(m.name);
    }
    o.castShadow = shadows && !glassy;
    o.receiveShadow = true;
    o.matrixAutoUpdate = false; o.updateMatrix();
  });
  root.updateMatrixWorld(true);
  await applyPbr(ctx, root, gltf); // library PBR sets (extras.neuPbr), own normal/ORM, baked AO; no-op for other GLBs
  const warm = new THREE.Color(WARM);
  if (live.size && ctx.time) ctx.time.onChange((t) => {
    for (const m of live) {
      const u = m.userData;
      if (u.neuNight && u.neuNight.dc) {
        const N = u.neuNight, k = THREE.MathUtils.clamp((t.night - N.t0) / ((N.t1 - N.t0) || 1), 0, 1);
        m.emissive.copy(N.dc).lerp(N.nc, k); m.emissiveIntensity = N.day[1] + (N.night[1] - N.day[1]) * k;
      } else if (u.lamp) m.emissiveIntensity = t.night * 2;
      else if (u.nightEmissive) { m.emissive.copy(u.dayEmissive).lerp(warm, t.night); m.emissiveIntensity = u.dayIntensity * (1 - t.night) + u.nightEmissive * t.night; }
      else m.emissiveIntensity = u.dayIntensity * (1 - t.night * 0.85);
    }
  });
  parent.add(root);
  return root;
}
