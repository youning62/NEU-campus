// 校园卡丁车 Campus Kart — the owner's ten item models (assets/glb/kart/items/*.glb) for the item boxes, items, coins and
// the corner cones.
//
//   ITEM_MODEL_IDS / MODEL_OF    model ids, and which model each game item uses (items not listed keep their placeholder)
//   loadItemModels()             parses every GLB once per visit to the mode into a template; never rejects: a file that
//                                fails is left out (its item keeps the placeholder look)
//   itemModel(id)                the template (or null); samplePose() / poseMatrix() drive it from its clips
//   createItemObject(id, opts)   one object (shared geometry and materials): { root, setPose(pose) }
//   createItemInstances(id, n)   an instanced set (one InstancedMesh per material, one shared matrix buffer)
//   placeCornerCones(T, parent)  TrafficCone decoration outside the soft barrier of the sharpest corners (visual only)
//   renderItemIcons() / itemIcon(key)  HUD icons rendered from the models in the background after enter (transparent
//                                128 x 128 canvases, kept for the page's lifetime)
//   disposeItemModels()          frees the templates (exit)
//
// The files: <Name> -> AnimGroup -> MeshGroup -> meshes, bottom at y = 0, centred on x / z, +z front, +y up, metres, sized
// for a 3.0 m kart (the karts are drawn at 0.8, so carried items use ITEM_SCALE 0.8; the item box stays at 1). Two clips
// animate AnimGroup only: 'Jump' (0.62 s: squash, hop to 0.95 m at 0.29 s, landing squash) and 'Idle' (2.4 s: 0.1 m bob
// and one full turn, loops). Template: every mesh is baked into AnimGroup space and merged per material, so the AnimGroup
// transform (rest pose or a clip sample) becomes one matrix: an instance matrix, or the inner node of a single object.
// Clips are sampled with the tracks' own interpolants (no AnimationMixer per instance).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import boxGLB from '../../../assets/glb/kart/items/ResMailBox.glb';
import coinGLB from '../../../assets/glb/kart/items/HuskyCoin.glb';
import cardGLB from '../../../assets/glb/kart/items/HuskyCard.glb';
import coffeeGLB from '../../../assets/glb/kart/items/IcedCoffeeBoost.glb';
import espressoGLB from '../../../assets/glb/kart/items/GoldenEspresso.glb';
import puckGLB from '../../../assets/glb/kart/items/HockeyPuck.glb';
import puckRedGLB from '../../../assets/glb/kart/items/HockeyPuckRed.glb';
import iceGLB from '../../../assets/glb/kart/items/BlackIce.glb';
import coneGLB from '../../../assets/glb/kart/items/TrafficCone.glb';
import trophyGLB from '../../../assets/glb/kart/items/BeanpotTrophy.glb';

const FILES = { box: boxGLB, coin: coinGLB, card: cardGLB, coffee: coffeeGLB, espresso: espressoGLB, puck: puckGLB, puckRed: puckRedGLB, ice: iceGLB, cone: coneGLB, trophy: trophyGLB };
export const ITEM_MODEL_IDS = Object.keys(FILES);
/** game item id -> model id (shield, ink_splat, global_lightning, autopilot_missile and leader_bomb have no model) */
export const MODEL_OF = { single_boost: 'coffee', triple_boost: 'coffee', golden_turbo: 'espresso', straight_proj: 'puck', homing_proj: 'puckRed', slip_trap: 'ice', invincible_star: 'trophy' };
export const ITEM_SCALE = 0.8; // carried / dropped items, coins and cones (the karts are 0.8 of the files' 3.0 m); boxes 1
// transparent parts draw after the road decals (2), boost pads (3), arrows (4) and the ice patch (4.5), before the
// shield bubble (8) and the particles (9, 10)
const RENDER_ORDER = 5;

// ---------------------------------------------------------------------------------------------------------------
// geometry helpers
function plainAttrs(g) { // -> non-interleaved float position / normal / uv, indexed (every part merges with every other)
  const out = new THREE.BufferGeometry(), n = g.attributes.position.count;
  for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const a = g.attributes[k];
    if (!a) continue;
    const arr = new Float32Array(n * size), get = [a.getX, a.getY, a.getZ];
    for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) arr[i * size + j] = get[j].call(a, i);
    out.setAttribute(k, new THREE.BufferAttribute(arr, size));
  }
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const ix = new Uint32Array(g.index ? g.index.count : n);
  for (let i = 0; i < ix.length; i++) ix[i] = g.index ? g.index.getX(i) : i;
  out.setIndex(new THREE.BufferAttribute(ix, 1));
  return out;
}
function bake(g, m4) { // into AnimGroup space; a mirroring matrix flips the winding back
  g.applyMatrix4(m4);
  if (m4.determinant() < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
let TPL = null;     // id -> template | null (failed / off)
let loading = null;
const ICONS = {};   // icon key -> canvas: plain 2D canvases, kept for the page's lifetime (a re-entry renders none again)

/**
 * Parse the ten GLBs (once per visit to the mode; exit() calls disposeItemModels). Resolves to the template map; a
 * file that fails to parse is null there (logged) and its item keeps the placeholder. opts.off: load none (?kartitems=0).
 */
export function loadItemModels({ off = false } = {}) {
  if (TPL) return Promise.resolve(TPL);
  if (loading) return loading;
  const loader = new GLTFLoader();
  loading = Promise.all(Object.entries(FILES).map(async ([id, bytes]) => {
    if (off) return [id, null];
    try {
      const t0 = performance.now();
      const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
      const tpl = buildTemplate(id, gltf);
      tpl.loadMs = performance.now() - t0;
      return [id, tpl];
    } catch (e) {
      console.error(`[kart] item model ${id} failed to load; that item keeps its placeholder look`, e);
      return [id, null];
    }
  })).then((list) => { TPL = Object.fromEntries(list); loading = null; return TPL; });
  return loading;
}
export const itemModel = (id) => (id && id.isItemTemplate ? id : (TPL && TPL[id]) || null);
export const itemModelStats = () => (TPL ? Object.fromEntries(Object.entries(TPL).map(([id, t]) => [id, t ? { draws: t.parts.length, tris: t.tris, size: t.size.map((v) => +v.toFixed(3)), clips: Object.keys(t.clips).filter((k) => t.clips[k]), loadMs: Math.round(t.loadMs || 0) } : null])) : null);

function buildTemplate(id, gltf) {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const clips = gltf.animations || [];
  // the animated node: what the clips target (AnimGroup in these files), else the file's root
  const root = scene.children.length === 1 ? scene.children[0] : scene;
  let anim = null;
  for (const c of clips) for (const t of c.tracks) { if (!anim) anim = scene.getObjectByName(THREE.PropertyBinding.parseTrackName(t.name).nodeName) || null; }
  if (!anim) anim = root.getObjectByName('AnimGroup') || root;
  const inv = new THREE.Matrix4().copy(anim.matrixWorld).invert();
  // every mesh of the file baked into AnimGroup space, merged per material (one draw each)
  const byMat = new Map(), srcGeos = new Set();
  let tris = 0;
  root.traverse((m) => {
    if (!m.isMesh) return;
    srcGeos.add(m.geometry);
    const g = bake(plainAttrs(m.geometry), new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    tris += g.index.count / 3;
    if (!byMat.has(m.material)) byMat.set(m.material, []);
    byMat.get(m.material).push(g);
  });
  srcGeos.forEach((g) => g.dispose()); // never uploaded: the merged copies replace them
  const parts = [];
  for (const [material, geos] of byMat) {
    const geometry = geos.length > 1 ? mergeGeometries(geos) : geos[0];
    if (geos.length > 1) geos.forEach((g) => g.dispose());
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    parts.push({ geometry, material });
  }
  const parentM = anim.parent ? anim.parent.matrixWorld.clone() : new THREE.Matrix4(); // the chain above AnimGroup
  const rest = { p: anim.position.clone(), q: anim.quaternion.clone(), s: anim.scale.clone() };
  const sampler = (clip) => {
    if (!clip) return null;
    const s = { name: clip.name, dur: clip.duration, p: null, q: null, s: null };
    for (const t of clip.tracks) {
      const { nodeName, propertyName } = THREE.PropertyBinding.parseTrackName(t.name);
      if (nodeName !== anim.name) continue;
      if (propertyName === 'position') s.p = t.createInterpolant();
      else if (propertyName === 'quaternion') s.q = t.createInterpolant();
      else if (propertyName === 'scale') s.s = t.createInterpolant();
    }
    return s.p || s.q || s.s ? s : null;
  };
  const tpl = makeTemplate(id, parts, { parentM, rest, idle: sampler(clips.find((c) => /idle/i.test(c.name))), jump: sampler(clips.find((c) => /jump|hop/i.test(c.name))) });
  tpl.tris = Math.round(tris);
  return tpl;
}

/**
 * A template from parts [{ geometry, material }] (GLB templates and the coins' primitive fallbacks). Geometry in
 * "AnimGroup" space: bottom at y = 0, +z front. Without clips samplePose() synthesises a gentle Idle / Jump.
 */
export function makeTemplate(id, parts, { parentM = new THREE.Matrix4(), rest = null, idle = null, jump = null } = {}) {
  const box = new THREE.Box3();
  for (const p of parts) { if (!p.geometry.boundingBox) p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox); }
  const r = rest || { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) };
  const restBox = box.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(parentM, new THREE.Matrix4().compose(r.p, r.q, r.s)));
  return {
    isItemTemplate: true, id, parts, parentM, rest: r, clips: { idle, jump },
    materials: [...new Set(parts.map((p) => p.material))],
    box: restBox, size: restBox.getSize(new THREE.Vector3()).toArray(), tris: parts.reduce((a, p) => a + (p.geometry.index ? p.geometry.index.count : p.geometry.attributes.position.count) / 3, 0),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// poses: { p: Vector3, q: Quaternion, s: Vector3 } = the AnimGroup's local transform
export const newPose = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) });
export const clipDuration = (tpl, which) => (tpl && tpl.clips[which] ? tpl.clips[which].dur : which === 'idle' ? 2.4 : 0.62);
const P_ = 1, Q_ = 2, S_ = 4;
/**
 * Sample a clip of the template into pose: which = 'idle' (loops) | 'jump' (clamped) | null (rest). mask: the channels
 * written (1 position, 2 rotation, 4 scale; default all), e.g. a jump's position + scale over an idle's turn. Templates
 * without that clip get a synthetic one (Idle: 0.1 m bob + a turn per 2.4 s; Jump: a 0.95 m hop).
 */
export function samplePose(tpl, which, t, pose, mask = 7) {
  const r = tpl.rest;
  if (mask & P_) pose.p.copy(r.p);
  if (mask & Q_) pose.q.copy(r.q);
  if (mask & S_) pose.s.copy(r.s);
  if (!which) return pose;
  const c = tpl.clips[which];
  if (!c) { // synthetic
    if (which === 'idle') {
      const u = (((t / 2.4) % 1) + 1) % 1;
      if (mask & P_) pose.p.y += 0.05 * (1 - Math.cos(u * Math.PI * 2));
      if (mask & Q_) pose.q.multiply(_q.setFromAxisAngle(_up, u * Math.PI * 2));
    } else if (mask & P_) { const u = (Math.min(Math.max(t, 0), 0.62) - 0.1) / 0.37; if (u > 0 && u < 1) pose.p.y += 0.95 * 4 * u * (1 - u); }
    return pose;
  }
  const tt = which === 'idle' ? ((t % c.dur) + c.dur) % c.dur : Math.min(Math.max(t, 0), c.dur);
  if (c.p && mask & P_) pose.p.fromArray(c.p.evaluate(tt));
  if (c.q && mask & Q_) pose.q.fromArray(c.q.evaluate(tt));
  if (c.s && mask & S_) pose.s.fromArray(c.s.evaluate(tt));
  return pose;
}
const _up = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _sv = new THREE.Vector3(), _mA = new THREE.Matrix4(), _m = new THREE.Matrix4();
/** world matrix of an item: placed at (x, y, z) (the model's bottom), turned by yaw, uniform scale, then the pose */
export function poseMatrix(tpl, x, y, z, yaw, scale, pose, out = new THREE.Matrix4()) {
  _mA.compose(pose.p, pose.q, pose.s);
  _v.set(x, y, z); _q.setFromAxisAngle(_up, yaw); _sv.set(scale, scale, scale);
  return out.compose(_v, _q, _sv).multiply(tpl.parentM).multiply(_mA);
}

// ---------------------------------------------------------------------------------------------------------------
/**
 * One object: root (place / turn / scale it like any Object3D) > inner (the AnimGroup pose) > one mesh per material,
 * sharing the template's geometry and materials (removing it needs no dispose). setPose(pose) applies a sampled pose.
 */
export function createItemObject(id, { name = 'item-' + id, castShadow = true, renderOrder = RENDER_ORDER } = {}) {
  const tpl = itemModel(id);
  if (!tpl) return null;
  const root = new THREE.Group(); root.name = name;
  const inner = new THREE.Group(); inner.matrixAutoUpdate = false; root.add(inner);
  tpl.parts.forEach(({ geometry, material }, i) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = castShadow && !material.transparent; m.renderOrder = material.transparent ? renderOrder + i * 0.001 : 0;
    inner.add(m);
  });
  const pose = samplePose(tpl, null, 0, newPose());
  const setPose = (p) => { inner.matrix.copy(tpl.parentM).multiply(_mA.compose(p.p, p.q, p.s)); inner.matrixWorldNeedsUpdate = true; };
  setPose(pose);
  root.userData.itemModel = id;
  return { root, setPose, tpl };
}

/**
 * An instanced set of one model: group (add it to the scene) holds one InstancedMesh per material, all reading one
 * shared instance-matrix buffer. Per frame: begin(), place(x, y, z, yaw, scale, pose) / push(matrix) per instance,
 * end(). Hidden (no draw) while empty. dispose() frees the instance buffers (the template stays).
 */
export function createItemInstances(id, capacity, { name = 'items-' + id, castShadow = true, renderOrder = RENDER_ORDER } = {}) {
  const tpl = itemModel(id);
  if (!tpl) return null;
  capacity = Math.max(1, capacity | 0);
  const group = new THREE.Group(); group.name = name;
  const attr = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 16), 16).setUsage(THREE.DynamicDrawUsage);
  const meshes = tpl.parts.map(({ geometry, material }, i) => {
    const m = new THREE.InstancedMesh(geometry, material, capacity);
    m.instanceMatrix = attr;
    m.name = name + ':' + i; m.count = 0; m.visible = false; m.frustumCulled = false;
    m.castShadow = castShadow && !material.transparent; m.receiveShadow = false;
    m.renderOrder = material.transparent ? renderOrder + i * 0.001 : 0; // in file order among themselves
    group.add(m);
    return m;
  });
  const set = {
    tpl, group, meshes, capacity, count: 0,
    begin() { set.count = 0; return set; },
    push(m4) { if (set.count >= capacity) return false; m4.toArray(attr.array, set.count * 16); set.count++; return true; },
    place(x, y, z, yaw, scale, pose) { return set.count < capacity && set.push(poseMatrix(tpl, x, y, z, yaw, scale, pose, _m)); },
    end() { attr.needsUpdate = true; for (const m of meshes) { m.count = set.count; m.visible = set.count > 0; } return set; },
    dispose() { for (const m of meshes) m.dispose(); group.removeFromParent(); },
  };
  return set;
}

// ---------------------------------------------------------------------------------------------------------------
/**
 * Decoration: traffic cones outside the soft barrier at the outer edge of the sharpest corners (T.ks), 12..24 in all,
 * no colliders, no physics. Returns { set, count, spots } or null (no cone model).
 */
export function placeCornerCones(T, parent, { min = 12, max = 24 } = {}) {
  if (!itemModel('cone')) return null;
  // corners: runs of |curvature| above a threshold, sharpest first; relaxed until there are enough spots
  const wrap = (d) => { d = ((d % T.L) + T.L) % T.L; return d > T.L / 2 ? d - T.L : d; };
  const corners = (th) => {
    const out = []; let cur = null;
    // start scanning on a straight part so a corner is never split at index 0
    let i0 = 0; for (let i = 0; i < T.N; i++) if (Math.abs(T.ks[i]) < th) { i0 = i; break; }
    for (let n = 0; n < T.N; n++) {
      const i = (i0 + n) % T.N, a = Math.abs(T.ks[i]);
      if (a >= th) { if (!cur) { cur = { n0: n, n1: n, peak: 0, sign: 0, sum: 0 }; out.push(cur); } cur.n1 = n; cur.peak = Math.max(cur.peak, a); cur.sum += T.ks[i]; }
      else cur = null;
    }
    for (const c of out) { c.s0 = T.s[(i0 + c.n0) % T.N]; c.len = (c.n1 - c.n0 + 1) * T.ds; c.sign = Math.sign(c.sum); }
    return out.filter((c) => c.len >= 6).sort((a, b) => b.peak - a.peak);
  };
  const O = T.half + T.runoff + 1.25; // barrier blocks are centred at half + runoff + 0.35, 0.7 m wide
  let list = [];
  for (const th of [1 / 16, 1 / 22, 1 / 30, 1 / 45]) {
    list = [];
    for (const c of corners(th)) {
      if (list.length >= max) break;
      const n = Math.max(3, Math.min(5, Math.round(c.len / 7)));
      for (let j = 0; j < n && list.length < max; j++) {
        const s = c.s0 + (c.len * (j + 0.5)) / n, jit = Math.sin(s * 12.9898) * 0.35;
        const off = -c.sign * (O + jit); // outside of the turn: left of a right-hand turn (ks > 0), right of a left one
        const p = T.at(s, off, {});
        const q = T.project(p.x, p.z, -1, {});
        if (q.d < T.half + T.runoff + 0.6 || Math.abs(wrap(q.s - s)) > 25) continue; // on / closer to another part of the loop
        if (list.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 2.2)) continue;
        list.push({ x: p.x, z: p.z, y: T.heightAt(p.x, p.z), yaw: s * 2.39, s });
      }
    }
    if (list.length >= min) break;
  }
  if (!list.length) return null;
  const set = createItemInstances('cone', list.length, { name: 'kart-cones', castShadow: true });
  const pose = samplePose(set.tpl, null, 0, newPose());
  set.begin(); for (const c of list) set.place(c.x, c.y, c.z, c.yaw, ITEM_SCALE, pose); set.end();
  parent.add(set.group);
  return { set, count: list.length, spots: list.map((c) => [+c.x.toFixed(2), +c.z.toFixed(2), +c.s.toFixed(1)]) };
}

// ---------------------------------------------------------------------------------------------------------------
// HUD icons: rendered from the models with a temporary renderer in the main renderer's look (ACES filmic, sRGB output,
// a RoomEnvironment PMREM), 3/4 view, transparent 128 x 128, in the background after enter (one icon per task; the HUD
// draws its own icons until then). The icon scene uses clones of the materials / textures / geometries, freed with the
// temporary renderer, so it leaves nothing behind. The finished canvases are kept for the page's lifetime (a re-entry
// renders none again); itemIcon() only hands out those whose models are loaded now.
const ICON_SIZE = 128;
// key -> [[model, x, y, z, yaw, scale]...], view azimuth / elevation (deg, from the model's front +z towards +x)
const ICON_SPECS = {
  single_boost: { parts: [['coffee', 0, 0, 0, -0.3, 1]], az: 28, el: 14 },
  triple_boost: { parts: [['coffee', 0, 0, -0.32, -0.3, 1], ['coffee', -0.36, 0, 0.12, 0.4, 0.92], ['coffee', 0.36, 0, 0.12, -0.9, 0.92]], az: 22, el: 16 },
  golden_turbo: { parts: [['espresso', 0, 0, 0, -0.5, 1]], az: 30, el: 24 },
  straight_proj: { parts: [['puck', 0, 0, 0, 0, 1]], az: 30, el: 34 },
  homing_proj: { parts: [['puckRed', 0, 0, 0, 0, 1]], az: 30, el: 34 },
  slip_trap: { parts: [['ice', 0, 0, 0, -0.4, 1]], az: 32, el: 26 },
  invincible_star: { parts: [['trophy', 0, 0, 0, -0.35, 1]], az: 24, el: 14 },
  coin: { parts: [['coin', 0, 0, 0, -0.35, 1]], az: 20, el: 8 },
  card: { parts: [['card', 0, 0, 0, -0.3, 1]], az: 20, el: 10 },
};
const modelsLoaded = (key) => !!(TPL && ICON_SPECS[key] && ICON_SPECS[key].parts.every(([id]) => TPL[id]));
/** the HUD icon for a game item id (or 'coin' / 'card'); null = draw the placeholder icon (also while rendering) */
export const itemIcon = (key) => (ICONS[key] && modelsLoaded(key) ? ICONS[key] : null);
let iconRun = null; // the last render: { ms, t: { env, compile, render }, rendered }
/** the icons available now and the last render's timings (ms) */
export const itemIconStats = () => ({ keys: Object.keys(ICON_SPECS).filter((k) => itemIcon(k)), last: iconRun });

let iconsPending = null;
/** Render the icons still missing whose models loaded (after loadItemModels). Resolves to itemIconStats(); never rejects. */
export function renderItemIcons() {
  if (!iconsPending) iconsPending = buildIcons().finally(() => { iconsPending = null; }).then(() => itemIconStats());
  return iconsPending;
}
const nextTask = () => new Promise((res) => setTimeout(res, 0));
async function buildIcons() {
  await nextTask(); // (after enter() has finished)
  const specs = Object.entries(ICON_SPECS).filter(([key]) => !ICONS[key] && modelsLoaded(key));
  if (!specs.length) { iconRun = { ms: 0, t: {}, rendered: 0 }; return; }
  const t0 = performance.now(), tm = {}, trash = [];
  let r = null, rendered = 0;
  try {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = ICON_SIZE;
    r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    r.setPixelRatio(1); r.setSize(ICON_SIZE, ICON_SIZE, false);
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.setClearColor(0x000000, 0);
    const pmrem = new THREE.PMREMGenerator(r), room = new RoomEnvironment(), envRT = pmrem.fromScene(room, 0.04);
    room.dispose(); pmrem.dispose();
    trash.push(envRT);
    tm.env = Math.round(performance.now() - t0);
    const scene = new THREE.Scene(); scene.environment = envRT.texture; scene.environmentIntensity = 0.85;
    const key = new THREE.DirectionalLight(0xfff6ea, 1.7); key.position.set(-1.2, 2.4, 2.0); scene.add(key);
    const fill = new THREE.DirectionalLight(0xdfeeff, 0.5); fill.position.set(2, 0.6, -1); scene.add(fill);
    const cam = new THREE.PerspectiveCamera(26, 1, 0.01, 100);
    const dummy2 = new THREE.DataTexture(new Uint8Array(4), 1, 1); dummy2.needsUpdate = true; // lamp pools: no lamp light
    const dummy3 = new THREE.Data3DTexture(new Uint8Array([0, 255, 128, 128]), 1, 1, 1); dummy3.needsUpdate = true; // sky: open
    trash.push(dummy2, dummy3);
    // the campus patches the built-in lit shaders with extra sampler-array uniforms (sky visibility, lamp pools: large
    // textures); the icon materials bind tiny neutral stand-ins instead, so nothing big is uploaded to the temporary
    // context and the icons are lit as in the open
    const light = (sh) => { for (const u of Object.values(sh.uniforms)) { const v = u && u.value; if (Array.isArray(v) && v.length && v[0] && v[0].isTexture) u.value = v.map((x) => (x.isData3DTexture ? dummy3 : dummy2)); } };
    const clones = new Map(); // model id -> its cloned parts, shared by every icon that shows the model
    const partsOf = (id) => {
      if (!clones.has(id)) {
        clones.set(id, TPL[id].parts.map(({ geometry, material }) => {
          const g = geometry.clone(), m = material.clone();
          for (const k of Object.keys(m)) { const v = m[k]; if (v && v.isTexture) { m[k] = v.clone(); trash.push(m[k]); } }
          m.onBeforeCompile = light; m.customProgramCacheKey = () => 'kart-icon';
          trash.push(g, m);
          return { g, m };
        }));
      }
      return clones.get(id);
    };
    const pose = newPose(), corners = [], _c = new THREE.Vector3();
    const list = specs.map(([name, sp]) => {
      const group = new THREE.Group(), box = new THREE.Box3();
      for (const [id, x, y, z, yaw, sc] of sp.parts) {
        const tpl = TPL[id], o = new THREE.Group();
        const inner = new THREE.Group(); inner.matrixAutoUpdate = false;
        samplePose(tpl, null, 0, pose);
        inner.matrix.copy(tpl.parentM).multiply(_mA.compose(pose.p, pose.q, pose.s));
        for (const { g, m } of partsOf(id)) { const mesh = new THREE.Mesh(g, m); mesh.renderOrder = m.transparent ? 1 : 0; inner.add(mesh); }
        o.add(inner); o.position.set(x, y, z); o.rotation.y = yaw; o.scale.setScalar(sc);
        group.add(o);
        o.updateMatrixWorld(true);
        box.union(tpl.box.clone().applyMatrix4(o.matrixWorld));
      }
      scene.add(group);
      return { name, sp, group, box };
    });
    // where the browser compiles in parallel (off the main thread), every icon material at once first; otherwise each
    // icon compiles what it needs when it is drawn, one icon per task
    const t1 = performance.now();
    if (r.extensions.has('KHR_parallel_shader_compile')) await r.compileAsync(scene, cam);
    tm.compile = Math.round(performance.now() - t1);
    const t2 = performance.now();
    for (const it of list) it.group.visible = false;
    for (const { name, sp, group, box } of list) {
      await nextTask();
      if (!TPL) break; // (the mode was left meanwhile)
      group.visible = true;
      // 3/4 view, then a projection that fits the projected box into 88 % of the frame, centred
      const c = box.getCenter(new THREE.Vector3()), R = box.getSize(new THREE.Vector3()).length() / 2;
      const az = THREE.MathUtils.degToRad(sp.az), el = THREE.MathUtils.degToRad(sp.el);
      cam.fov = 26; cam.updateProjectionMatrix();
      cam.position.set(c.x + Math.sin(az) * Math.cos(el), c.y + Math.sin(el), c.z + Math.cos(az) * Math.cos(el)).sub(c).multiplyScalar(R / Math.sin(THREE.MathUtils.degToRad(13)) * 1.05).add(c);
      cam.lookAt(c); cam.updateMatrixWorld(true);
      corners.length = 0;
      for (let i = 0; i < 8; i++) corners.push(_c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).clone().project(cam));
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of corners) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      const k = 0.88 / Math.max((x1 - x0) / 2, (y1 - y0) / 2, 1e-3);
      cam.projectionMatrix.premultiply(new THREE.Matrix4().makeScale(k, k, 1).multiply(new THREE.Matrix4().makeTranslation(-(x0 + x1) / 2, -(y0 + y1) / 2, 0)));
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      r.clear(); r.render(scene, cam);
      const out = document.createElement('canvas'); out.width = out.height = ICON_SIZE;
      out.getContext('2d').drawImage(canvas, 0, 0);
      ICONS[name] = out; rendered++;
      group.visible = false;
    }
    tm.render = Math.round(performance.now() - t2);
  } catch (e) {
    console.warn('[kart] item icons could not be rendered; the HUD keeps its drawn icons', e);
  } finally {
    for (const x of trash) x.dispose(); // (frees them in the temporary context while it still exists)
    if (r) { r.dispose(); r.forceContextLoss(); }
  }
  iconRun = { ms: Math.round(performance.now() - t0), t: tm, rendered };
}

/** free the templates (exit). Objects / sets made from them must be gone already (index.js disposes its group first). */
export function disposeItemModels() {
  if (!TPL) return;
  for (const t of Object.values(TPL)) {
    if (!t) continue;
    for (const p of t.parts) p.geometry.dispose();
    for (const m of t.materials) { for (const k of Object.keys(m)) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); }
  }
  TPL = null;
}
