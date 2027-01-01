// 校园卡丁车 Campus Kart — the owner's four chibi campus vehicles (assets/glb/kart/*.glb) as the karts.
//
//   VEHICLES                     id, names and GLB bytes of the four vehicles (the select screen lists them in order)
//   loadVehicles()               parses every GLB once per session into a template (see "Template" below); async
//   createVehicle(id, opts)      one kart: { root, anim } — root follows models.js' conventions (faces -z, origin on
//                                the ground between the axles, metres); anim.update(dt, k, camPos) drives the rig
//   disposeVehicles()            frees the templates (exit)
//
// What comes from the files: geometry, materials, textures, the rig's named nodes and the 'Jump' clip. The files carry
// no turn clips, so turning drives the rig's own pivots: Wheel_FL/FR_Pivot yaw, the SteeringWheelPivot (golf cart) and
// the wheels' spin. A later export with clips named like TurnLeft / TurnRight (or Left / Right, SteerLeft ...) is used
// instead, scrubbed by |steer| (clip start = straight, clip end = full lock).
//
// Jump: the 'Jump' clip (0.62 s: squash, take-off, flight, landing squash) plays on every hop. Its flight part is
// stretched onto the game's drift hop (RACE.drift.hopAirtime) and its lift scaled to RACE.drift.hopHeight, so the
// model lands when the kart lands and the drift sparks start under the wheels; the landing squash then plays at the
// clip's own speed. A landing after a longer fall (ramps, kerbs) plays the landing squash alone. Two of the four clips
// (golf cart, trolley) have a one-frame 0.4-0.5 m drop in their lift at ~0.2 s; loading smooths that one curve
// (a parabola through the clip's own take-off, peak and landing) — the files are not changed.
//
// Template (per vehicle, at load): meshes that never move relative to each other are merged, one draw per material
// under each animated / rigged node; every untextured opaque material of a node shares ONE draw (colour, roughness,
// metalness and emission become vertex attributes, see plainMaterial). Textured and transparent materials keep their
// own material. A far LOD (the whole vehicle in one draw, textures replaced by their average colour, no animation)
// is used beyond VEH.lodFar from the camera.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RACE } from './raceConfig.ts';
import golfGLB from '../../../assets/glb/kart/facilities_golf_cart_chibi.glb';
import patrolGLB from '../../../assets/glb/kart/nupd_patrol_kart_chibi.glb';
import trolleyGLB from '../../../assets/glb/kart/green_line_trolley_single.glb';
import shuttleGLB from '../../../assets/glb/kart/redeye_shuttle_chibi.glb';

/** the four vehicles, in select-screen order. Gameplay is the same for all four (the choice is the look). */
export const VEHICLES = [
  { id: 'golf', zh: '设施部电瓶车', en: 'Facilities Cart', desc: '红色小电瓶车：白色顶棚、黄色警示灯、后斗里放着路锥 · red utility cart, white canopy, beacon, cones in the bed', glb: golfGLB },
  { id: 'patrol', zh: '校警巡逻车', en: 'Campus Patrol', desc: '黑白巡逻车：车顶红蓝警灯、鞭状天线、前保险杠 · black-and-white patrol car, light bar, whip antenna, bull bar', glb: patrolGLB },
  { id: 'trolley', zh: '绿线小电车', en: 'Green Line Trolley', desc: '绿白小电车：车顶受电弓、前后目的地牌 · green-and-white trolley, pantograph, destination signs', glb: trolleyGLB },
  { id: 'shuttle', zh: '红眼接驳车', en: 'RedEye Shuttle', desc: '红黑夜间接驳面包车 · red-and-black evening shuttle van', glb: shuttleGLB },
];
export const vehicleIndex = (v) => {
  if (v === null || v === undefined || v === '') return -1;
  const s = String(v).trim().toLowerCase();
  if (/^\d+$/.test(s)) { const n = +s; return n >= 1 && n <= VEHICLES.length ? n - 1 : -1; }
  return VEHICLES.findIndex((x) => x.id === s);
};

/** looks (gameplay numbers stay in raceConfig.ts) */
export const VEH = {
  scale: 0.8,          // the files are 3.0 m long, 1.9-2.2 m wide: 0.8 makes them 2.4 m long and at most 1.78 m wide
                       // (collision radius 0.85 m) and 1.8-2.05 m tall
  steerDeg: 28,        // front wheel lock at steer = ±1
  wheelTurnDeg: 120,   // steering wheel turn at steer = ±1
  lodNear: 16,         // m from the camera: switch to the full model below this ...
  lodFar: 20,          // ... and to the one-draw far model above this (hysteresis); the player's own is always full
  shadowMinTris: 60,   // merged meshes smaller than this don't cast shadows (the shadow pass stays cheap)
};

// ---------------------------------------------------------------------------------------------------------------
// plain material: one draw for every untextured opaque material of a node. Per-vertex colour ('color'), roughness and
// metalness ('rm') and emission ('emis', already multiplied by its strength). The uniform emissive still adds on top
// (index.js cycles it for the invincible_star glow).
function plainMaterial(clearcoat = 0, clearcoatRoughness = 0) {
  const m = clearcoat > 0
    ? new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat, clearcoatRoughness, roughness: 1, metalness: 1 })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.name = 'kart_plain';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 rm;\nattribute vec3 emis;\nvarying vec2 vKartRM;\nvarying vec3 vKartEmis;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvKartRM = rm; vKartEmis = emis;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vKartRM;\nvarying vec3 vKartEmis;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKartRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vKartRM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vKartEmis;');
  };
  m.customProgramCacheKey = () => 'kart_plain';
  return m;
}
const isPlain = (m) => !m.map && !m.emissiveMap && !m.alphaMap && !m.normalMap && !m.bumpMap && !m.roughnessMap && !m.metalnessMap && !m.transparent && m.opacity >= 1 && !(m.alphaTest > 0) && m.side === THREE.FrontSide && !m.clearcoatMap && !m.clearcoatNormalMap;

// ---------------------------------------------------------------------------------------------------------------
// geometry helpers
function plainAttrs(g) { // geometry -> non-interleaved, indexed, with only position / normal / uv
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const a = g.attributes[k];
    if (!a) continue;
    out.setAttribute(k, a.isInterleavedBufferAttribute ? a.clone() : a.clone());
  }
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  if (g.index) out.setIndex(g.index.clone());
  else { const n = out.attributes.position.count, ix = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) ix[i] = i; out.setIndex(new THREE.BufferAttribute(ix, 1)); }
  return out;
}
function bake(g, m4) { // transform into the owner's space; a mirroring matrix flips the winding back
  g.applyMatrix4(m4);
  if (m4.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return g;
}
function fill(g, name, size, vals) { // constant per-vertex attribute
  const n = g.attributes.position.count, arr = new Float32Array(n * size);
  for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) arr[i * size + j] = vals[j];
  g.setAttribute(name, new THREE.BufferAttribute(arr, size));
}
const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
function skin(g, bone) { // every vertex follows one bone (the rig node that owned the mesh) with full weight
  const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { si[i * 4] = bone; sw[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
}

/** average colour of a texture (linear), for the far LOD; white if the image can't be read */
const _avgCache = new WeakMap();
function textureAverage(tex) {
  if (!tex || !tex.image) return new THREE.Color(1, 1, 1);
  if (_avgCache.has(tex)) return _avgCache.get(tex);
  let c = new THREE.Color(1, 1, 1);
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const g2 = cv.getContext('2d', { willReadFrequently: true });
    g2.drawImage(tex.image, 0, 0, 16, 16);
    const d = g2.getImageData(0, 0, 16, 16).data;
    let r = 0, g = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; r += d[i] * a; g += d[i + 1] * a; b += d[i + 2] * a; w += a; }
    if (w > 0) c = new THREE.Color().setRGB(r / w / 255, g / w / 255, b / w / 255, THREE.SRGBColorSpace);
  } catch { /* tainted / not drawable: white */ }
  _avgCache.set(tex, c);
  return c;
}

// ---------------------------------------------------------------------------------------------------------------
// the Jump clip: take-off / landing times, lift peak, and the one-frame drop some clips have in their lift
function jumpInfo(clip, root) {
  const info = { t0: clip.duration * 0.16, t1: clip.duration * 0.71, peak: 1, repaired: [] };
  const bodyT = clip.tracks.find((t) => /(^|\.)BodyGroup\.position$/.test(t.name)) || clip.tracks.find((t) => t.name.endsWith('.position'));
  if (!bodyT) return info;
  const T = bodyT.times, V = bodyT.values, n = T.length, y = (i) => V[i * 3 + 1];
  let p = 0; for (let i = 1; i < n; i++) if (y(i) > y(p)) p = i;
  const base = y(0), eps = 0.002;
  let i0 = p; while (i0 > 0 && y(i0) > base + eps) i0--;
  let i1 = p; while (i1 < n - 1 && y(i1) > base + eps) i1++;
  info.t0 = T[i0]; info.t1 = T[i1]; info.peak = Math.max(1e-3, y(p) - base);
  // repair: inside the flight, one key step that jumps by more than a quarter of the lift against the motion on both
  // sides (the golf cart and the trolley rise to ~0.65 m, drop back to ~0.2 m in one frame, then rise again)
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.position')) continue;
    const t = tr.times, v = tr.values, m = t.length, yy = (i) => v[i * 3 + 1];
    let lo = Infinity, hi = -Infinity; for (let i = 0; i < m; i++) { lo = Math.min(lo, yy(i)); hi = Math.max(hi, yy(i)); }
    const big = Math.max(0.15, 0.25 * (hi - lo));
    let bad = false;
    for (let i = 1; i < m - 1; i++) {
      if (t[i] <= info.t0 || t[i + 1] >= info.t1) continue;
      const d = yy(i + 1) - yy(i), a = yy(i) - yy(i - 1), b = i + 2 < m ? yy(i + 2) - yy(i + 1) : 0;
      if (Math.abs(d) > big && Math.sign(a) !== Math.sign(d) && b !== 0 && Math.sign(b) === -Math.sign(d)) { bad = true; break; }
    }
    if (!bad) continue;
    let j0 = 0; while (j0 < m - 1 && t[j0 + 1] <= info.t0) j0++;
    let jp = j0; for (let i = j0; i < m && t[i] <= info.t1; i++) if (yy(i) > yy(jp)) jp = i;
    const b0 = yy(j0), top = yy(jp) - b0, span = info.t1 - info.t0;
    for (let i = 0; i < m; i++) {
      if (t[i] <= info.t0 || t[i] >= info.t1) continue;
      const u = (t[i] - info.t0) / span;
      v[i * 3 + 1] = b0 + top * 4 * u * (1 - u);
    }
    info.repaired.push(tr.name);
  }
  return info;
}
const TURN_L = /(^|[^a-z])(turn|steer)?[ _-]*left/i, TURN_R = /(^|[^a-z])(turn|steer)?[ _-]*right/i;

// ---------------------------------------------------------------------------------------------------------------
let TPL = null; // id -> template
let loading = null;

/** parse every vehicle GLB (once per session; exit() calls disposeVehicles). Resolves to the template map. */
export function loadVehicles() {
  if (TPL) return Promise.resolve(TPL);
  if (loading) return loading;
  const loader = new GLTFLoader();
  loading = Promise.all(VEHICLES.map(async (v) => {
    const t0 = performance.now();
    const bytes = v.glb;
    const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    const t1 = performance.now();
    const tpl = buildTemplate(v, gltf);
    tpl.loadMs = performance.now() - t0; tpl.parseMs = t1 - t0; tpl.buildMs = performance.now() - t1;
    return [v.id, tpl];
  })).then((list) => { TPL = Object.fromEntries(list); loading = null; return TPL; });
  return loading;
}

function buildTemplate(v, gltf) {
  const scene = gltf.scene;
  const model = scene.children.length === 1 ? scene.children[0] : scene;
  scene.updateMatrixWorld(true);
  const clips = gltf.animations || [];
  const jump = clips.find((c) => /jump|hop/i.test(c.name)) || null;
  const turnL = clips.find((c) => TURN_L.test(c.name) && !TURN_R.test(c.name)) || null;
  const turnR = clips.find((c) => TURN_R.test(c.name) && !TURN_L.test(c.name)) || null;
  const jinfo = jump ? jumpInfo(jump, model) : null;
  // the nodes that move: clip targets + the rig (pivots, spinning wheels, steering wheel); all their ancestors stay
  const trackNode = (t) => THREE.PropertyBinding.parseTrackName(t.name).nodeName;
  const dyn = new Set([model]);
  const named = new Set();
  for (const c of [jump, turnL, turnR]) if (c) for (const t of c.tracks) named.add(trackNode(t));
  const RIG = /^(BodyGroup|WheelsGroup|Wheel_(FL|FR|RL|RR)(_Pivot)?|SteeringWheelPivot)$/;
  model.traverse((o) => { if (named.has(o.name) || RIG.test(o.name)) dyn.add(o); });
  for (const o of [...dyn]) for (let p = o.parent; p && p !== scene; p = p.parent) dyn.add(p);

  // near template: a node tree of the dynamic nodes only, with merged meshes under each
  const clone = new Map(); // source dyn node -> new node
  const mkNode = (src) => {
    const n = new THREE.Group(); n.name = src.name;
    n.position.copy(src.position); n.quaternion.copy(src.quaternion); n.scale.copy(src.scale);
    clone.set(src, n); return n;
  };
  const near = mkNode(model);
  near.position.set(0, 0, 0); near.quaternion.identity(); near.scale.set(1, 1, 1); // the model root sits at the holder
  const order = []; model.traverse((o) => { if (dyn.has(o) && o !== model) order.push(o); });
  for (const o of order) { const n = clone.get(o) || mkNode(o); let p = o.parent; while (!dyn.has(p)) p = p.parent; (clone.get(p) || near).add(n); }
  // near model: every mesh baked into model-root space and merged per material into one skinned mesh whose bones are
  // the rig nodes above (each vertex follows the node that owned it). So: one plain draw (+1 per clearcoat variant)
  // plus one per textured material, however many parts move; the clip and the rig move the bone nodes as before.
  const bones = [], boneIx = new Map();
  const boneOf = (owner) => { const n = clone.get(owner) || near; if (!boneIx.has(n)) { boneIx.set(n, bones.length); bones.push(n); } return boneIx.get(n); };
  const plainB = new Map(), matB = new Map(); // clearcoat key -> geos[], textured / special material -> geos[]
  const rootInv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const far = { plain: [] };
  let srcMeshes = 0, srcTris = 0;
  model.traverse((m) => {
    if (!m.isMesh) return;
    srcMeshes++;
    let owner = m.parent; while (!dyn.has(owner)) owner = owner.parent;
    const mat = m.material;
    const toRoot = new THREE.Matrix4().multiplyMatrices(rootInv, m.matrixWorld);
    const g = bake(plainAttrs(m.geometry), toRoot);
    srcTris += tris(g);
    skin(g, boneOf(owner));
    if (isPlain(mat)) {
      const cc = mat.clearcoat > 0 ? [+mat.clearcoat.toFixed(2), +(mat.clearcoatRoughness || 0).toFixed(2)] : [0, 0];
      const key = cc.join(',');
      const e = mat.emissive ? mat.emissive.clone().multiplyScalar(mat.emissiveIntensity ?? 1) : new THREE.Color(0, 0, 0);
      g.deleteAttribute('uv');
      fill(g, 'color', 3, [mat.color.r, mat.color.g, mat.color.b]);
      fill(g, 'rm', 2, [mat.roughness ?? 1, mat.metalness ?? 0]);
      fill(g, 'emis', 3, [e.r, e.g, e.b]);
      if (!plainB.has(key)) plainB.set(key, []);
      plainB.get(key).push(g);
    } else {
      if (!matB.has(mat)) matB.set(mat, []);
      matB.get(mat).push(g);
    }
    // far LOD: the whole vehicle in model-root space, one plain draw (textures -> their average colour)
    const gf = bake(plainAttrs(m.geometry), toRoot);
    gf.deleteAttribute('uv');
    const col = mat.color ? mat.color.clone() : new THREE.Color(1, 1, 1);
    if (mat.map) col.multiply(textureAverage(mat.map));
    const e = mat.emissive ? mat.emissive.clone().multiplyScalar(mat.emissiveIntensity ?? 1) : new THREE.Color(0, 0, 0);
    if (mat.emissiveMap) e.multiply(textureAverage(mat.emissiveMap));
    fill(gf, 'color', 3, [col.r, col.g, col.b]);
    fill(gf, 'rm', 2, [mat.roughness ?? 1, Math.min(0.6, mat.metalness ?? 0)]);
    fill(gf, 'emis', 3, [e.r, e.g, e.b]);
    far.plain.push(gf);
  });
  near.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones); // inverses from the rest pose; near is the identity root
  const plainMats = new Map(); // one shared plain material per clearcoat key (per template)
  const meshes = [];
  const addSkinned = (geos, mat, name) => {
    const g = geos.length > 1 ? mergeGeometries(geos) : geos[0]; if (geos.length > 1) geos.forEach((x) => x.dispose());
    const mesh = new THREE.SkinnedMesh(g, mat); mesh.name = name;
    near.add(mesh); mesh.bind(skeleton, new THREE.Matrix4());
    meshes.push(mesh);
  };
  for (const [key, geos] of plainB) {
    if (!plainMats.has(key)) { const [cc, ccr] = key.split(',').map(Number); plainMats.set(key, plainMaterial(cc, ccr)); }
    addSkinned(geos, plainMats.get(key), 'plain' + (key === '0,0' ? '' : ':cc' + key));
  }
  for (const [mat, geos] of matB) addSkinned(geos, mat, mat.name || 'mat');
  const draws = meshes.length;
  for (const m of meshes) {
    m.geometry.computeBoundingSphere();
    m.boundingSphere = m.geometry.boundingSphere.clone(); m.boundingSphere.radius += 1.2; // room for the jump / steer poses
    const t = m.material;
    m.castShadow = tris(m.geometry) >= VEH.shadowMinTris && !t.transparent;
    m.receiveShadow = false;
    m.frustumCulled = true;
  }
  const farGeo = mergeGeometries(far.plain); far.plain.forEach((x) => x.dispose());
  farGeo.computeBoundingSphere();
  const farMesh = new THREE.Mesh(farGeo, plainMaterial(0, 0)); farMesh.name = v.id + ':far'; farMesh.castShadow = true;
  // rest pose + rig facts
  const box = new THREE.Box3().setFromObject(model);
  const byName = (n) => near.getObjectByName(n);
  const wheelR = (() => { const p = byName('Wheel_FL_Pivot') || byName('Wheel_FL'); return p ? Math.max(0.15, p.position.y) : 0.35; })();
  // the steering wheel turns about its thinnest axis (the column)
  let wheelAxis = null;
  const sw = model.getObjectByName('SteeringWheelPivot');
  if (sw) {
    const bb = new THREE.Box3(), swInv = new THREE.Matrix4().copy(sw.matrixWorld).invert(), tmp = new THREE.Box3();
    sw.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(swInv, o.matrixWorld)); bb.union(tmp); } });
    const s = bb.getSize(new THREE.Vector3());
    wheelAxis = s.x <= s.y && s.x <= s.z ? new THREE.Vector3(1, 0, 0) : s.y <= s.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  }
  // keep the parsed scene's GPU-free parts for disposal: textures + source materials / geometries
  const srcGeos = new Set(), srcMats = new Set();
  model.traverse((o) => { if (o.isMesh) { srcGeos.add(o.geometry); srcMats.add(o.material); } });
  srcGeos.forEach((g) => g.dispose()); // merged copies replace them
  return {
    id: v.id, near, skeleton, farMesh, clips: { jump, turnL, turnR }, jinfo, wheelR, wheelAxis,
    size: box.getSize(new THREE.Vector3()), min: box.min.clone(), max: box.max.clone(),
    plainMats: [...plainMats.values()], srcMats,
    stats: { srcMeshes, srcTris: Math.round(srcTris), draws, farTris: Math.round(tris(farGeo)), repaired: jinfo ? jinfo.repaired : [] },
  };
}

/** free every template (exit). Kart instances made from them must be gone already (index.js disposes its group first). */
export function disposeVehicles() {
  if (!TPL) return;
  for (const t of Object.values(TPL)) {
    t.near.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    t.skeleton.dispose();
    t.farMesh.geometry.dispose(); t.farMesh.material.dispose();
    for (const m of t.plainMats) m.dispose();
    for (const m of t.srcMats) { for (const k of Object.keys(m)) { const x = m[k]; if (x && x.isTexture) x.dispose(); } m.dispose(); }
  }
  TPL = null;
}
export const vehicleStats = () => (TPL ? Object.fromEntries(Object.entries(TPL).map(([k, t]) => [k, { ...t.stats, loadMs: Math.round(t.loadMs), parseMs: Math.round(t.parseMs), buildMs: Math.round(t.buildMs), size: t.size.toArray().map((x) => +(x * VEH.scale).toFixed(2)) }])) : null);

// ---------------------------------------------------------------------------------------------------------------
const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(1, 0, 0), _wp = new THREE.Vector3();

/**
 * One kart's model. opts: { name, color (the racer colour: a pennant on the roof), pennant (default true) }.
 * Returns { root, anim }: root is the models.js-style kart object (userData.seat = null: these vehicles have no
 * separate driver); anim = { update(dt, k, camPos), hopOffset(k), near, setLOD(near), materials() }.
 */
export function createVehicle(id, { name = 'kart', color = '#ffffff', pennant = true, alwaysNear = false } = {}) {
  const tpl = TPL && TPL[id];
  if (!tpl) throw new Error('vehicle not loaded: ' + id);
  const S = VEH.scale;
  const root = new THREE.Group(); root.name = name;
  const holder = new THREE.Group(); holder.name = name + '-holder';
  holder.rotation.y = Math.PI; holder.scale.setScalar(S); // the files face +z; karts face -z
  root.add(holder);
  // near model: clone the node tree (shares geometry; materials cloned per kart so the Halo glow stays per kart)
  const near = tpl.near.clone(true);
  // the skinned meshes: bind to this kart's own copies of the bone nodes (one skeleton, one bone texture per kart)
  const twin = new Map(); const pair = (a, b) => { twin.set(a, b); a.children.forEach((c, i) => pair(c, b.children[i])); }; pair(tpl.near, near);
  const skel = new THREE.Skeleton(tpl.skeleton.bones.map((b) => twin.get(b)), tpl.skeleton.boneInverses.map((m) => m.clone()));
  near.traverse((o) => { if (o.isSkinnedMesh) o.bind(skel, o.bindMatrix); });
  const matMap = new Map();
  near.traverse((o) => {
    if (!o.isMesh) return;
    let m = matMap.get(o.material);
    if (!m) { m = o.material.clone(); if (o.material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) { m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; } matMap.set(o.material, m); }
    o.material = m;
  });
  holder.add(near);
  const far = new THREE.Mesh(tpl.farMesh.geometry, tpl.farMesh.material.clone());
  far.material.onBeforeCompile = tpl.farMesh.material.onBeforeCompile; far.material.customProgramCacheKey = tpl.farMesh.material.customProgramCacheKey;
  far.name = name + '-far'; far.castShadow = true; far.visible = false;
  holder.add(far);
  // racer pennant (the colour tells the four pairs of look-alikes apart; also on the far model)
  let flag = null;
  if (pennant) {
    const h = tpl.max.y, zb = tpl.min.z * 0.78, xs = tpl.max.x * 0.62; // rear roof corner, model space
    flag = new THREE.Group(); flag.name = name + '-pennant';
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 5), new THREE.MeshStandardMaterial({ color: '#d7dade', roughness: 0.4, metalness: 0.6 }));
    pole.position.y = 0.45;
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.9, 0, 0, 0.62, 0, 0, 0.76, -0.42], 3)); fg.computeVertexNormals();
    const cloth = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.18 }));
    // a ball on the tip in the racer colour: reads from every side (the cloth is edge-on seen straight from behind)
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: 0.3 }));
    ball.position.y = 0.93;
    pole.material.userData.noHalo = cloth.material.userData.noHalo = ball.material.userData.noHalo = true; // the Halo glow leaves the pennant alone
    flag.add(pole, cloth, ball); flag.userData.cloth = cloth;
    flag.position.set(xs, h - 0.05, zb);
    holder.add(flag);
  }
  // rig bindings on the clone
  const by = (n) => near.getObjectByName(n);
  const steerPivots = ['Wheel_FL_Pivot', 'Wheel_FR_Pivot'].map(by).filter(Boolean);
  const spinners = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].map(by).filter(Boolean);
  const wheelPivot = by('SteeringWheelPivot');
  const rest = new Map(); // node -> [pos, quat, scale]
  near.traverse((o) => rest.set(o, [o.position.clone(), o.quaternion.clone(), o.scale.clone()]));
  const bindClip = (clip) => {
    if (!clip) return null;
    const tracks = [];
    for (const t of clip.tracks) {
      const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(t.name);
      const node = by(nodeName);
      if (!node || !['position', 'quaternion', 'scale'].includes(propertyName)) continue;
      tracks.push({ node, prop: propertyName, interp: t.createInterpolant() });
    }
    return { clip, tracks, dur: clip.duration };
  };
  const J = bindClip(tpl.clips.jump), TL = bindClip(tpl.clips.turnL), TR = bindClip(tpl.clips.turnR);
  const ji = tpl.jinfo;
  const hopScale = ji ? Math.min(1, RACE.drift.hopHeight / ji.peak) : 1;
  const state = { phase: 'idle', t: 0, hold: null, wasHopping: false, air: 0, spin: 0, near: true, posScale: 1, dirty: false };
  const touched = new Set();
  function applyClip(B, time, posScale = 1, weight = 1) {
    for (const tr of B.tracks) {
      const r = tr.interp.evaluate(Math.max(0, Math.min(B.dur, time)));
      const [p0, q0, s0] = rest.get(tr.node);
      if (tr.prop === 'position') tr.node.position.set(p0.x + (r[0] - p0.x) * posScale * weight, p0.y + (r[1] - p0.y) * posScale * weight, p0.z + (r[2] - p0.z) * posScale * weight);
      else if (tr.prop === 'quaternion') { _q.set(r[0], r[1], r[2], r[3]); tr.node.quaternion.copy(q0).slerp(_q, weight); }
      else tr.node.scale.set(s0.x + (r[0] - s0.x) * weight, s0.y + (r[1] - s0.y) * weight, s0.z + (r[2] - s0.z) * weight);
      touched.add(tr.node);
    }
  }
  function resetTouched() { for (const n of touched) { const [p, q, s] = rest.get(n); n.position.copy(p); n.quaternion.copy(q); n.scale.copy(s); } touched.clear(); }
  function setLOD(isNear) { if (state.near === isNear) return; state.near = isNear; near.visible = isNear; far.visible = !isNear; }
  const anim = {
    get near() { return state.near; },
    get phase() { return state.phase; },
    setLOD,
    /** the y offset index.js adds to the kart root: the clip lifts the body itself while it plays the hop */
    hopOffset(k) { return state.near && J && ji && (state.phase === 'hop' || k.dstate === 'HOPPING') ? 0 : k.hopY; },
    /** select screen: the whole Jump clip once, at its own speed and height (as authored). holdAt (s): tests and
     *  screenshots freeze the pose at that clip time until the next preview() */
    preview(holdAt) { if (J) { state.phase = 'full'; state.t = 0; state.hold = typeof holdAt === 'number' ? holdAt : null; } },
    /** back to the rest pose (the race starts) */
    reset() { state.phase = 'idle'; state.hold = null; state.air = 0; resetTouched(); },
    materials() { const out = [...matMap.values(), far.material]; return out; },
    update(dt, k, camPos) {
      // LOD by camera distance (hysteresis)
      if (alwaysNear) { if (!state.near) setLOD(true); } // the player's own vehicle: the camera is always close
      else if (camPos) { root.getWorldPosition(_wp); const d = _wp.distanceTo(camPos); if (state.near && d > VEH.lodFar) setLOD(false); else if (!state.near && d < VEH.lodNear) setLOD(true); }
      // the cloth swings ~50 deg out from the roof (so it shows from behind too) and trails a little more with speed
      if (flag) flag.userData.cloth.rotation.y = -0.85 + Math.sin(performance.now() * 0.012 + k.id) * 0.18 + Math.min(0.3, Math.abs(k.speed) * 0.012);
      if (!state.near) { if (state.phase !== 'idle') { state.phase = 'idle'; resetTouched(); } state.wasHopping = k.dstate === 'HOPPING'; return; }
      if (state.phase === 'full') { // the select screen's preview: the authored clip, then back to the race logic
        resetTouched(); state.t = state.hold != null ? Math.min(state.hold, J.dur - 1e-3) : state.t + dt;
        if (state.t >= J.dur) state.phase = 'idle'; else applyClip(J, state.t, 1);
        if (state.phase === 'full') { steerAndSpin(dt, k); return; }
      }
      // --- jump phases: hop (synced to the drift hop) -> land (the clip's own speed) -> idle
      const hopping = k.dstate === 'HOPPING';
      if (J && ji) {
        if (hopping) { state.phase = 'hop'; }
        else if (state.wasHopping) { state.phase = 'land'; state.t = ji.t1; state.posScale = hopScale; }
        else if (!k.onGround) { state.air += dt; }
        else if (state.air > 0.25 && state.phase === 'idle') { state.phase = 'land'; state.t = ji.t1; state.posScale = 1; }
        if (k.onGround) state.air = 0;
      }
      state.wasHopping = hopping;
      resetTouched();
      if (J && ji && state.phase === 'hop') {
        const u = Math.max(0, Math.min(1, k.hopT / RACE.drift.hopAirtime));
        applyClip(J, ji.t0 + u * (ji.t1 - ji.t0), hopScale);
      } else if (J && ji && state.phase === 'land') {
        state.t += dt;
        if (state.t >= J.dur) state.phase = 'idle';
        else applyClip(J, state.t, state.posScale);
      }
      steerAndSpin(dt, k);
    },
    /** tests: the current jump clip time (null when idle) */
    clipTime: () => (state.phase === 'hop' ? 'hop' : state.phase === 'land' || state.phase === 'full' ? state.t : null),
  };
  function steerAndSpin(dt, k) {
      // --- turning: the file's turn clips if it has them, else the rig's pivots
      const steer = Math.max(-1, Math.min(1, k.steer || 0));
      if (TL || TR) {
        if (steer < 0 && TL) applyClip(TL, -steer * TL.dur);
        if (steer > 0 && TR) applyClip(TR, steer * TR.dur);
      } else {
        const a = -steer * THREE.MathUtils.degToRad(VEH.steerDeg); // steer > 0 = right: the wheels point to model -x
        for (const p of steerPivots) { p.quaternion.copy(rest.get(p)[1]).multiply(_q.setFromAxisAngle(_up, a)); touched.add(p); }
        if (wheelPivot && tpl.wheelAxis) { wheelPivot.quaternion.copy(rest.get(wheelPivot)[1]).multiply(_q.setFromAxisAngle(tpl.wheelAxis, steer * THREE.MathUtils.degToRad(VEH.wheelTurnDeg))); touched.add(wheelPivot); }
      }
      // --- wheel spin (rolling: angle = distance / radius, in the file's scale)
      state.spin = (state.spin + (k.speed * dt) / (tpl.wheelR * VEH.scale)) % (Math.PI * 2);
      for (const w of spinners) { w.quaternion.copy(rest.get(w)[1]).multiply(_q.setFromAxisAngle(_x, state.spin)); touched.add(w); }
  }
  root.userData.seat = null;                                          // no separate driver: the vehicles are whole
  root.userData.pennant = flag;                                        // index.js hides it in the showroom
  root.userData.exhaust = new THREE.Vector3(0.32, 0.42, tpl.max.z * S + 0.1);
  root.userData.rearWheels = [new THREE.Vector3(-0.6, 0.05, 0.66), new THREE.Vector3(0.6, 0.05, 0.66)];
  root.userData.height = tpl.max.y * S;
  root.userData.length = tpl.size.z * S;
  root.userData.vehicle = id;
  root.userData.dispose = () => { skel.dispose(); for (const m of matMap.values()) m.dispose(); far.material.dispose(); if (flag) flag.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); };
  return { root, anim };
}
