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
export async function addGLB(ctx, bytes, { parent = ctx.scene, shadows = true } = {}) {
  const { THREE } = ctx;
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buf, '');
  const root = gltf.scene;
  const live = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let glassy = false;
    for (const m of mats) {
      if (prep(THREE, m)) live.add(m);
      glassy = glassy || !!m.userData.dayEmissive || m.transparent || m.opacity < 1 || /glass/i.test(m.name);
    }
    o.castShadow = shadows && !glassy;
    o.receiveShadow = true;
    o.matrixAutoUpdate = false; o.updateMatrix();
  });
  root.updateMatrixWorld(true);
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
