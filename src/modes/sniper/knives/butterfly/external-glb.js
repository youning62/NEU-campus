// 狙击对局 Sniper Duel — butterfly knife: optional external GLB drop-in (owned by the butterfly knife module).
//
// The owner may put their own butterfly-knife viewmodel GLB (a knife with its own arms and its own animation clips)
// at assets/models/butterfly_knife.glb. Where it comes from, first hit wins:
//   1. ?bfglb=1 in the page URL: fetch('./assets/models/butterfly_knife.glb') at runtime (served pages only: file://
//      cannot fetch), so a new file can be tried without a rebuild; a failed fetch warns once and falls through to 2.
//   2. the build bundles the file when it exists: `optional:` import (tools/optional-assets.mjs), null when absent.
// No file and no ?bfglb=1: nothing is requested and nothing is logged; the module keeps its own rig.
//
// When a GLB is found the module hides its own arm + knife meshes (its rig keeps running: the stow / show timing and
// the foley still come from it) and shows the GLB instead, inside rootGroup, so the knife manager's offset / rot /
// scale and the shared sway / bob / punch apply to it as well:
//   rootGroup > group (follows the own rig's visibility) > trim (config glbOffset m, glbRot deg YXZ, glbScale)
//             > camFix (inverse of the GLB's first camera, so that camera lands on the viewmodel camera; config
//               glbCamera: false turns it off) > gltf.scene
// Animation: the GLB's own clips on its own AnimationMixer, mapped to the knife states by name (see RULES). The game's
// knife sim drives the timing: on every state change the mapped clip cross-fades in and its time is the sim's clip
// time x timeScale (option, 1.15-1.25), so a GLB clip longer than the state is cut where the state ends and fades into
// the next one. States without a matching clip use the idle clip.
// One-clip GLBs (a single take with every motion in a row, e.g. a Sketchfab export): a profile (butterfly anim.json
// externalGlb.profiles[], matched by clip name + duration) cuts that take into the slots by time instead:
//   { from, to }        the slot plays from..to (clip time from + local time, held at `to`)
//   rate                optional extra speed of a from..to segment (1.2 = 20 % faster; the sim clip is shortened to match)
//   { from, to, loop }  the idle loops from..to
//   { keys: [[simT, glbT], ...] }  piecewise-linear sim clip time -> GLB time (attacks: the GLB's strike frame lands on
//                       the sim's hit event whatever the timeScale)
// plus `eye` (the GLB's eye point when it has no camera object: moved onto the viewmodel camera) and `armMesh` (a
// regex for arm meshes whose names do not say so). Skinned meshes driven by an arm skeleton (shoulder / forearm /
// mixamo bones) always count as arms.
// Meshes whose name matches ARM_RE are the GLB's arms (hidden unless butterflyArmMode = use_glb_arms; own_arms retargets them onto our arm, see below), every other
// mesh is knife (the gold override applies to those only). frustumCulled is off on every mesh, colour maps are sRGB,
// punctual lights inside the GLB are switched off (they would light the viewmodel scene).
import { getGLTFLoader } from '../../../../world/lib/glb.js';
import { TUNE, CLIPS, clipName, advanceClip } from '../../knife-anim.js';
import { applySkin } from '../../skins/apply.js'; // [skins]

const URL_PATH = './assets/models/butterfly_knife.glb';
const IDX = 1; // the butterfly's knife index (knife-anim.js KNIFE_KEYS)
const D2R = Math.PI / 180;
const MAX_LAYERS = 4;
const smooth = (x) => x * x * (3 - 2 * x);
// arm / hand / sleeve / glove meshes (not "Armature", not "Handle": a butterfly knife's handles are knife)
export const ARM_RE = /arm(?!ature)|hand(?!le)|sleeve|glove/i;
// clip name -> slot, first matching rule wins (a clip that matches nothing may still serve as the idle)
const RULES = [
  ['inspect_rare', /inspect.*(rare|2|alt)/i],
  ['inspect', /inspect/i],
  ['deploy', /deploy|draw|equip/i],
  ['idle', /idle/i],
  ['heavy', /stab|heavy/i],
  ['light2', /(slash|attack|swing|light).*2/i],
  ['light1', /slash|attack|swing|light/i],
];
// a slot without its own clip borrows the first of these that has one (idle last)
const FALLBACK = {
  deploy: [], idle: [], inspect: [], inspect_rare: ['inspect'],
  light1: ['light2', 'heavy'], light2: ['light1', 'heavy'], heavy: ['light1', 'light2'],
};
// knife sim anim -> slot (inspect_return: the GLB fades back to its idle)
const ANIM_SLOT = { draw: 'deploy', idle: 'idle', inspect: 'inspect', inspect_return: 'idle', light1: 'light1', light2: 'light2', heavy: 'heavy' };
// cross-fade floor per blend kind (s): the GLB's clips are cut by the sim's timing, so fades are a bit longer than
// the own rig's 0.04-0.06 s; a blend of exactly 0 (fresh show, exact stills) stays 0
const FADE = { inspect: 0.15, restart: 0.15, cancel: 0.15, return: 0.2, attack: 0.1, end: 0.25 };

/** the owner's GLB bytes, or null: { bytes: Uint8Array, source } */
export async function findExternalGlb() {
  let q = null;
  try { q = new URLSearchParams(location.search); } catch { /* not a page */ }
  if (q?.get('bfglb') === '1') {
    try {
      const r = await fetch(URL_PATH, { cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return { bytes: new Uint8Array(await r.arrayBuffer()), source: `fetch ${URL_PATH}` };
    } catch (e) { console.warn(`[knives] butterfly: ?bfglb=1 but ${URL_PATH} could not be fetched (${e?.message || e})`); }
  }
  const { default: bundled } = await import('optional:assets/models/butterfly_knife.glb');
  return bundled ? { bytes: bundled, source: 'bundled assets/models/butterfly_knife.glb' } : null;
}

/**
 * parse the GLB and build its player. opts: { THREE, renderer, bytes, source, config (the live viewmodel config:
 * glbOffset / glbRot / glbScale / glbCamera / timeScale are read every frame) }
 */
export async function createExternalButterfly({ THREE, renderer, bytes, source = 'GLB', config = {}, profiles = [] }) {
  const gltf = await getGLTFLoader({ THREE, renderer }).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), './assets/models/');
  const scene = gltf.scene;
  const group = new THREE.Group(); group.name = 'butterfly-ext';
  const trim = new THREE.Group(); trim.name = 'butterfly-ext-trim';
  const camFix = new THREE.Group(); camFix.name = 'butterfly-ext-camera'; camFix.matrixAutoUpdate = false;
  // follow: with our own arms (armMode 'own_arms') the whole GLB is moved every frame so that its hand lands on OUR hand
  // (its arms are hidden; its knife keeps its exact place in the hand), identity otherwise
  const follow = new THREE.Group(); follow.name = 'butterfly-ext-follow'; follow.matrixAutoUpdate = false;
  group.add(trim); trim.add(camFix); camFix.add(follow); follow.add(scene);
  group.visible = false;

  // ---- camera alignment: the GLB's first camera (rest pose) onto the viewmodel camera (origin, looking down -z)
  scene.updateMatrixWorld(true);
  const cam = gltf.cameras?.[0] || null;
  const camInv = new THREE.Matrix4();
  if (cam) camInv.copy(cam.matrixWorld).invert();
  // a one-clip profile for this file (clip name + duration within 0.05 s)
  const prof = (profiles || []).find((p) => gltf.animations.some((c) => c.name === p.clip && Math.abs(c.duration - p.duration) < 0.05)) || null;
  const profClip = prof ? gltf.animations.find((c) => c.name === prof.clip) : null;
  if (!cam && prof?.eye) camInv.makeTranslation(-prof.eye[0], -prof.eye[1], -prof.eye[2]);
  const armMeshRe = prof?.armMesh ? new RegExp(prof.armMesh, 'i') : null;
  if (prof?.resample > 1) for (const c of gltf.animations) resampleClip(THREE, c, prof.resample, prof.resampleRe ? new RegExp(prof.resampleRe) : null);
  const ARM_BONE_RE = /mixamorig|shoulder|forearm|clavicle|upperarm/i;

  // ---- meshes: arms vs knife, materials, lights
  const parser = gltf.parser, json = parser.json || {};
  const meshDefName = (o) => { const a = parser.associations?.get(o); return a && a.meshes !== undefined ? json.meshes?.[a.meshes]?.name || '' : ''; };
  const meshes = [], armMeshes = [], knifeMeshes = [], lights = [];
  const srgb = (m) => {
    for (const k of ['map', 'emissiveMap', 'sheenColorMap', 'specularColorMap']) {
      const t = m?.[k];
      if (t && t.colorSpace !== THREE.SRGBColorSpace) { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; }
    }
  };
  scene.traverse((o) => {
    if (o.isLight) { o.visible = false; lights.push(o.name || o.type); return; }
    if (!o.isMesh) return;
    meshes.push(o);
    o.frustumCulled = false;
    const names = [o.name, meshDefName(o)];
    if (o.parent && o.parent !== scene && parser.associations?.get(o.parent)?.meshes !== undefined) names.push(o.parent.name); // multi-primitive mesh
    const armSkin = o.isSkinnedMesh && o.skeleton?.bones?.some((b) => ARM_BONE_RE.test(b.name));
    (armSkin || names.some((n) => n && (ARM_RE.test(n) || armMeshRe?.test(n))) ? armMeshes : knifeMeshes).push(o);
    for (const m of [].concat(o.material)) srgb(m);
  });
  const findNode = (re, bonesOnly = false) => { let hit = null; scene.traverse((o) => { if (!hit && (!bonesOnly || o.isBone) && re.test(o.name)) hit = o; }); return hit; };
  const tip = findNode(/tip/i);
  const hand = findNode(/hand(?!le)/i, true);

  // ---- speed trails on the knife parts (blade tip, handle ends): fading ribbons where a part moves fast
  const trails = prof?.trails ? createTrails(THREE, knifeMeshes, group, prof.trails) : null;

  // ---- clips -> slots
  const slotOf = {};
  const slots = {};
  for (const c of gltf.animations) {
    const r = RULES.find(([, re]) => re.test(c.name));
    if (r) { slotOf[c.name] = r[0]; if (!slots[r[0]]) slots[r[0]] = c; }
  }
  if (!slots.idle) slots.idle = gltf.animations.find((c) => !slotOf[c.name]) || gltf.animations[0] || null;
  if (slots.idle && !slotOf[slots.idle.name]) slotOf[slots.idle.name] = 'idle';
  const clipFor = {};
  for (const s of Object.keys(FALLBACK)) clipFor[s] = slots[s] || FALLBACK[s].map((f) => slots[f]).find(Boolean) || slots.idle;
  // profile: every slot plays the one take, cut by time (segFor[slot])
  const segFor = {};
  if (prof) {
    for (const s of Object.keys(FALLBACK)) {
      const seg = prof.segments?.[s] || FALLBACK[s].map((f) => prof.segments?.[f]).find(Boolean) || prof.segments?.idle;
      if (seg) { segFor[s] = seg; clipFor[s] = profClip; }
    }
  }

  {
    const bb = new THREE.Box3().setFromObject(scene), size = bb.getSize(new THREE.Vector3());
    const lines = [
      `[knives] butterfly: external GLB in use (${source})`,
      `  clips: ${gltf.animations.map((c) => `${c.name} (${c.duration.toFixed(2)} s) -> ${slotOf[c.name] || 'unused'}`).join(', ') || 'none'}`,
      `  states: ${Object.entries(clipFor).map(([s, c]) => `${s} = ${c ? c.name : '-'}${segFor[s] ? ` [${segFor[s].keys ? segFor[s].keys.map((k) => k[1]).join('>') : `${segFor[s].from}-${segFor[s].to}${segFor[s].loop ? ' loop' : ''}`}]` : ''}`).join(', ')}`,
      prof ? `  profile: ${prof.name || prof.clip} (one take cut by time)` : '',
      `  meshes: ${meshes.map((m) => `${m.name || '(unnamed)'}${armMeshes.includes(m) ? ' [arm]' : ''}`).join(', ') || 'none'}`,
      `  camera: ${cam ? `${cam.name || '(unnamed)'}${cam.isPerspectiveCamera ? `, vertical fov ${cam.fov.toFixed(1)}` : ''} (aligned to the viewmodel camera)` : 'none (GLB origin = viewmodel camera)'}; size ${size.toArray().map((x) => x.toFixed(3)).join(' x ')} m; tip node ${tip ? tip.name : '-'}${lights.length ? `; lights off: ${lights.join(', ')}` : ''}`,
    ];
    console.info(lines.filter(Boolean).join('\n'));
  }

  // ---- mixer + action pool (a clip can run in two layers at once, e.g. an inspect restart: clones on demand)
  const mixer = new THREE.AnimationMixer(scene);
  const allClips = [...gltf.animations];
  const pool = new Map();
  function takeAction(clip) {
    if (!clip) return null;
    const list = pool.get(clip) || []; pool.set(clip, list);
    let a = list.find((x) => !x._bfBusy);
    if (!a) {
      const c = list.length ? clip.clone() : clip;
      if (c !== clip) allClips.push(c);
      a = mixer.clipAction(c); list.push(a);
    }
    a._bfBusy = true; a.enabled = true; a.paused = false; a.setEffectiveWeight(0); a.play();
    return a;
  }
  function freeAction(a) { if (a) { a.stop(); a._bfBusy = false; } }

  // ---- layer stack (the same scheme as rig-knife.js: fade from the current blend, weights always sum to 1)
  const layers = []; // { slot, clip, action, w, w0, t, paused, live, rate, r0, adv }
  let target = null;
  const fade = { t: 1, dur: 1 };
  function transition(slot, dur, { t0 = 0, paused = false, live = true } = {}) {
    for (const l of layers) { l.w0 = l.w; l.r0 = l.rate; l.live = false; }
    const clip = clipFor[slot] || null;
    const l = { slot, clip, action: takeAction(clip), w: 0, w0: 0, t: t0, paused, live, rate: 1, r0: 1, adv: 0 };
    layers.push(l); target = l;
    if (layers.length > MAX_LAYERS) {
      layers.sort((a, b) => (a === target) - (b === target) || b.w0 - a.w0);
      while (layers.length > MAX_LAYERS) freeAction(layers.splice(layers.length - 2, 1)[0].action);
      const s = layers.reduce((acc, x) => acc + (x === target ? 0 : x.w0), 0);
      for (const x of layers) if (x !== target) x.w0 = s > 0 ? x.w0 / s : 0;
    }
    fade.t = 0; fade.dur = Math.max(0, dur);
    if (fade.dur === 0 || layers.length === 1) settle();
  }
  function settle() {
    for (const l of layers) if (l !== target) freeAction(l.action);
    layers.length = 0; layers.push(target); target.w = target.w0 = 1; fade.t = fade.dur = 1;
  }
  function stepWeights(dt) {
    fade.t += dt;
    const s = fade.dur > 0 ? smooth(Math.min(1, fade.t / fade.dur)) : 1;
    for (const l of layers) {
      l.w = l === target ? l.w0 + (1 - l.w0) * s : l.w0 * (1 - s);
      const r = l === target ? 1 : l.r0 * (1 - s); // an outgoing clip coasts to a stop as it fades
      l.adv = dt * 0.5 * (l.rate + r); l.rate = r;
    }
    if (s >= 1 && layers.length > 1) settle();
  }

  // ---- per frame
  const st = { shown: false, stowing: false, seq: -1 };
  const slotFor = (kn) => (kn.anim === 'inspect' && kn.variant === 'rare' ? 'inspect_rare' : ANIM_SLOT[kn.anim] || 'idle');
  const speed = () => Math.min(1.25, Math.max(1.15, +config.timeScale || 1.2));
  function simTime(kn, tExtra, animSpeed) { // the sim's clip time (the own clip), as rig-knife.js computes it
    if (kn.t < 0) return 0;
    const c = CLIPS[clipName(IDX, kn.anim, kn.variant)];
    return c ? advanceClip(c, Math.max(0, kn.t), tExtra || 0, animSpeed) : Math.max(0, kn.t);
  }
  function fadeFor(kind, animSpeed) {
    const b = TUNE.blend[kind];
    return b === 0 ? 0 : Math.max(b ?? TUNE.blend.attack ?? 0.05, FADE[kind] ?? 0.15) / animSpeed;
  }
  function applyTrim() {
    const o = config.glbOffset || [0, 0, 0], r = config.glbRot || [0, 0, 0];
    trim.position.set(+o[0] || 0, +o[1] || 0, +o[2] || 0);
    trim.rotation.set((+r[0] || 0) * D2R, (+r[1] || 0) * D2R, (+r[2] || 0) * D2R, 'YXZ');
    trim.scale.setScalar(+config.glbScale > 0 ? +config.glbScale : 1);
    if (config.glbCamera === false) camFix.matrix.identity(); else camFix.matrix.copy(camInv);
    camFix.matrixWorldNeedsUpdate = true;
  }
  /** GLB clip time of a profile segment at layer time t (= sim clip time x ts for the live layer) */
  function segTime(seg, t, ts) {
    if (seg.keys) {
      const k = seg.keys, u = t / ts;
      if (u <= k[0][0]) return k[0][1];
      for (let i = 1; i < k.length; i++) if (u <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (u - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return k[k.length - 1][1];
    }
    const len = Math.max(1e-3, seg.to - seg.from), r = seg.rate > 0 ? seg.rate : 1; t *= r; // rate: extra speed of this segment
    return seg.from + (seg.loop ? ((t % len) + len) % len : Math.min(Math.max(0, t), len));
  }
  /** input: the knife manager's update input ({ want, kn, animSpeed, tExtra }); own: the own rig (rig-knife.js) */
  function update(dt, input, own) {
    const kn = input.kn, animSpeed = input.animSpeed ?? 1;
    group.visible = !own.hidden; // the own rig decides when the knife is on screen (stow / show)
    if (own.hidden) { st.shown = false; st.stowing = false; trails?.reset(); return; }
    applyTrim();
    if (!st.shown) { st.shown = true; st.stowing = false; transition(slotFor(kn), 0, { t0: simTime(kn, input.tExtra, animSpeed) * speed() }); st.seq = kn.seq; }
    else if (input.want !== 'knife') { if (!st.stowing) { st.stowing = true; transition('deploy', (TUNE.blend.switch ?? 0.06) / animSpeed, { paused: true, live: false }); } }
    else if (kn.seq !== st.seq || st.stowing) { st.stowing = false; transition(slotFor(kn), fadeFor(kn.blendKind || 'attack', animSpeed)); st.seq = kn.seq; }
    stepWeights(dt);
    const ts = speed();
    for (const l of layers) {
      if (l === target && l.live) l.t = simTime(kn, input.tExtra, animSpeed) * ts; // the sim drives the clip
      else if (!l.paused) l.t += l.adv * ts * animSpeed;
      const a = l.action; if (!a) continue;
      const d = l.clip.duration, seg = segFor[l.slot];
      if (seg) a.time = Math.min(segTime(seg, l.t, ts), Math.max(0, d - 1e-4));
      else a.time = l.clip === clipFor.idle ? (d > 0 ? l.t % d : 0) : Math.min(l.t, Math.max(0, d - 1e-4)); // the idle loops
      a.setEffectiveWeight(l.w);
    }
    mixer.update(0);
    if (armMode === 'own_arms' && own.bones) retarget(own);
    if (skin?.flourish) skin.flourish({ kn, ext: api, dt }); // [skins] A-tier inspect flourish after the pose (skins/inspect.js puts back what it wrote)
    trails?.update(dt, config);
  }

  // ---- gold (knife meshes only, originals restored exactly) + arm mode
  const goldOrig = new Map();
  function setGold(on, mat) {
    if (on && mat) {
      for (const m of knifeMeshes) {
        if (!goldOrig.has(m)) goldOrig.set(m, m.material);
        m.material = Array.isArray(goldOrig.get(m)) ? goldOrig.get(m).map(() => mat) : mat;
      }
    } else {
      for (const [m, mat0] of goldOrig) m.material = mat0;
      goldOrig.clear();
    }
  }
  // [skins] weapon finish on the knife mesh (its bones pick the parts: skins/apply.js boneGroups), trail colour, flourish
  let skin = null;
  function setSkin(s) {
    skin = s || null;
    applySkin(knifeMeshes, skin?.material, goldOrig);
    trails?.setColor(skin?.trail?.colors || null, skin?.trail?.gain, skin?.trail?.gate, skin?.trail?.inner); // [skins] gate: skin colours in attack windows only; inner: fx.trailInner
  }
  let armMode = 'own_arms';
  function setArmMode(mode) {
    armMode = mode;
    for (const m of armMeshes) m.visible = mode === 'use_glb_arms';
    if (mode !== 'own_arms') { follow.matrix.identity(); follow.matrixWorldNeedsUpdate = true; }
  }

  // ---- own arms: retarget the GLB's knife arm onto the own rig's arm every frame (after the own rig's mixer)
  //   hand: our Hand gets the GLB hand's position (two-bone IK from our shoulder, elbow bent the GLB elbow's way) and its
  //         orientation (hand frames matched by the finger knuckles: middle = up the hand, index -> pinky = across);
  //   fingers / thumb: every bone points where the matching GLB segment points (minimal turn from its rest pose);
  //   knife: the GLB scene is moved so that the GLB hand sits exactly on our hand (follow), so the knife keeps its grip.
  const findBone = (re) => { let hit = null; scene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const side = prof?.hand === 'left' ? 'Left' : 'Right';
  const G = {
    arm: findBone(new RegExp(`${side}Arm(_\\d+)?$`)), fore: findBone(new RegExp(`${side}ForeArm(_\\d+)?$`)), hand: findBone(new RegExp(`${side}Hand(_\\d+)?$`)),
  };
  const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'];
  for (const f of FINGERS) for (const i of [1, 2, 3]) G[f + i] = findBone(new RegExp(`${side}Hand${f}${i}(_\\d+)?$`));
  for (const f of FINGERS) G[f + 'End'] = findBone(new RegExp(`${side}Hand${f}3_end`));
  for (const i of [1, 2, 3]) G['Thumb' + i] = findBone(new RegExp(`${side}HandThumb${i}(_\\d+)?$`));
  G.ThumbEnd = findBone(new RegExp(`${side}HandThumb3_end`));
  const glbArmMesh = armMeshes.find((m) => m.isSkinnedMesh && m.skeleton?.bones.includes(G.hand)) || null;
  let RT = null; // built on first use from the own rig
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
  const ONE = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  function bindMap(mesh) { const m = new Map(); mesh.skeleton.bones.forEach((b, i) => m.set(b, mesh.skeleton.boneInverses[i].clone().invert())); return m; }
  function handFrame(bind, hand, idx, mid, pinky) { // rotation (hand-local) of the knuckle frame
    const H = bind.get(hand).clone().invert();
    const p = (b) => new THREE.Vector3().setFromMatrixPosition(bind.get(b)).applyMatrix4(H);
    const y = p(mid).normalize(), x = p(pinky).sub(p(idx)); x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  function buildRetarget(own) {
    const B = own.bones, mesh = own.armMeshes?.find((m) => m.isSkinnedMesh) || null;
    if (!glbArmMesh || !mesh || !G.arm || !G.fore || !G.hand || !B.Shoulder || !B.Forearm || !B.Hand) return null;
    const gb = bindMap(glbArmMesh), ob = bindMap(mesh);
    if (![G.Index1, G.Middle1, G.Pinky1].every((b) => gb.has(b)) || ![B.Index1, B.Middle1, B.Pinky1].every((b) => ob.has(b))) return null;
    const D = handFrame(gb, G.hand, G.Index1, G.Middle1, G.Pinky1).multiply(handFrame(ob, B.Hand, B.Index1, B.Middle1, B.Pinky1).invert());
    const restLocal = new Map(); // our bones' bind-pose local rotations
    for (const b of mesh.skeleton.bones) if (b.parent && ob.has(b.parent)) restLocal.set(b, new THREE.Quaternion().setFromRotationMatrix(m1.copy(ob.get(b.parent)).invert().multiply(ob.get(b))));
    const chains = [];
    for (const f of FINGERS) chains.push([[B[f + '1'], G[f + '1'], G[f + '2']], [B[f + '2'], G[f + '2'], G[f + '3']], [B[f + '3'], G[f + '3'], G[f + 'End']]]);
    chains.push([[B.Thumb1, G.Thumb2, G.Thumb3], [B.Thumb2, G.Thumb3, G.ThumbEnd]]);
    const links = chains.flat().filter(([o, a, b]) => o && a && b && restLocal.has(o));
    return { D, restLocal, links, bend: new THREE.Vector3(1, 0, 0) };
  }
  const wpos = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
  function setWorldQuat(bone, qw) { bone.parent.getWorldQuaternion(q2); bone.quaternion.copy(q2.invert().multiply(qw)); bone.updateMatrixWorld(true); }
  function aim(bone, dirW, base) { // turn `bone` (from base = its world rotation to start from) so its +y points along dirW
    v4.copy(Y).applyQuaternion(base).normalize();
    q1.setFromUnitVectors(v4, dirW).multiply(base);
    setWorldQuat(bone, q1);
  }
  function retarget(own) {
    if (RT === null) RT = buildRetarget(own) || false;
    if (!RT) return;
    const B = own.bones;
    follow.matrix.identity(); follow.matrixWorldNeedsUpdate = true;
    group.updateWorldMatrix(true, true); // GLB bones (without follow) + our rig, current
    // two-bone IK: shoulder S, target T (the GLB wrist), elbow bent toward the GLB elbow's side
    const S = wpos(B.Shoulder, new THREE.Vector3()), T = wpos(G.hand, new THREE.Vector3());
    const Sg = wpos(G.arm, v1), Eg = wpos(G.fore, v2), Tg = v3.copy(T);
    const ug = Tg.clone().sub(Sg).normalize(), bend = Eg.clone().sub(Sg); bend.addScaledVector(ug, -bend.dot(ug));
    const a = wpos(B.Forearm, new THREE.Vector3()).distanceTo(S), b = wpos(B.Hand, new THREE.Vector3()).distanceTo(wpos(B.Forearm, new THREE.Vector3()));
    const u = T.clone().sub(S); const dist = Math.min(Math.max(u.length(), Math.abs(a - b) + 1e-4), a + b - 1e-4); u.normalize();
    bend.addScaledVector(u, -bend.dot(u));
    if (bend.lengthSq() > 1e-8) RT.bend.copy(bend.normalize()); else RT.bend.addScaledVector(u, -RT.bend.dot(u)).normalize();
    const cosA = Math.min(1, Math.max(-1, (a * a + dist * dist - b * b) / (2 * a * dist))), sinA = Math.sqrt(1 - cosA * cosA);
    const E = S.clone().addScaledVector(u, a * cosA).addScaledVector(RT.bend, a * sinA);
    const Th = S.clone().addScaledVector(u, dist);
    aim(B.Shoulder, E.clone().sub(S).normalize(), B.Shoulder.getWorldQuaternion(new THREE.Quaternion()));
    aim(B.Forearm, Th.sub(E).normalize(), B.Forearm.getWorldQuaternion(new THREE.Quaternion()));
    // hand orientation = the GLB hand's, through the knuckle-frame match
    const qh = G.hand.getWorldQuaternion(new THREE.Quaternion()).multiply(RT.D);
    setWorldQuat(B.Hand, qh);
    // fingers + thumb: each bone along its GLB segment, starting from its rest pose under the (already set) parent
    for (const [o, ga, gb] of RT.links) {
      const dir = wpos(gb, v1).sub(wpos(ga, v2)); if (dir.lengthSq() < 1e-12) continue; dir.normalize();
      const base = o.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(RT.restLocal.get(o));
      aim(o, dir, base);
    }
    // move the GLB so its hand sits on our hand: follow = P^-1 * W_ours * D^-1 * W_glb^-1 * P (rigid, unit scale)
    const P = camFix.matrixWorld;
    const Wo = m1.compose(wpos(B.Hand, v1), B.Hand.getWorldQuaternion(q1).multiply(q2.copy(RT.D).invert()), ONE);
    const Wg = m2.compose(wpos(G.hand, v2), G.hand.getWorldQuaternion(q2), ONE).invert();
    follow.matrix.copy(P).invert().multiply(Wo).multiply(Wg).multiply(P);
    follow.matrixWorldNeedsUpdate = true;
  }

  const api = {
    group, scene, gltf, source, mixer, meshes, armMeshes, knifeMeshes, tip, hand, camera: cam,
    update, setGold, setSkin, setArmMode, get armMode() { return armMode; },
    info: () => ({
      source, clips: gltf.animations.map((c) => c.name), slots: Object.fromEntries(Object.entries(clipFor).map(([s, c]) => [s, c?.name || null])),
      profile: prof ? prof.name || prof.clip : null,
      arms: armMeshes.map((m) => m.name), knife: knifeMeshes.map((m) => m.name), camera: cam?.name || null, visible: group.visible,
      layers: layers.map((l) => ({ slot: l.slot, clip: l.clip?.name || null, w: +l.w.toFixed(4), t: +l.t.toFixed(4), time: l.action ? +l.action.time.toFixed(4) : null })),
    }),
    dispose() {
      setGold(false);
      trails?.dispose();
      mixer.stopAllAction();
      for (const c of allClips) mixer.uncacheClip(c);
      mixer.uncacheRoot(scene);
      const mats = new Set(), texs = new Set();
      for (const m of meshes) {
        m.geometry?.dispose();
        if (m.isSkinnedMesh) m.skeleton?.dispose();
        for (const x of [].concat(m.material)) if (x) mats.add(x);
      }
      for (const x of mats) { for (const v of Object.values(x)) if (v && v.isTexture) texs.add(v); x.dispose(); }
      for (const t of texs) t.dispose();
      group.removeFromParent();
    },
  };
  return api;
}

/**
 * resample a clip's tracks k times denser with a Catmull-Rom curve through the keys (quaternions: component-wise on
 * the same hemisphere, renormalised): a fast flip keyed at 30 Hz then moves along a smooth arc instead of straight
 * chords between keys. Only tracks whose node name matches `re` (all when null); scale tracks stay as they are.
 */
export function resampleClip(THREE, clip, k, re = null) {
  k = Math.max(1, Math.round(k));
  clip.tracks = clip.tracks.map((tr) => {
    const node = tr.name.slice(0, tr.name.lastIndexOf('.')), prop = tr.name.slice(tr.name.lastIndexOf('.') + 1);
    if ((re && !re.test(node)) || prop === 'scale' || tr.times.length < 3) return tr;
    const isQ = prop === 'quaternion', n = tr.times.length, w = isQ ? 4 : 3, src = tr.values;
    if (src.length !== n * w) return tr;
    const v = Float32Array.from(src);
    if (isQ) for (let i = 1; i < n; i++) { // keep neighbours on one hemisphere
      let d = 0; for (let c = 0; c < 4; c++) d += v[i * 4 + c] * v[(i - 1) * 4 + c];
      if (d < 0) for (let c = 0; c < 4; c++) v[i * 4 + c] = -v[i * 4 + c];
    }
    const m = (n - 1) * k + 1, times = new Float32Array(m), out = new Float32Array(m * w);
    const at = (i, c) => v[Math.min(n - 1, Math.max(0, i)) * w + c];
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < k; j++) {
        const t = j / k, o = (i * k + j) * w, t2 = t * t, t3 = t2 * t;
        times[i * k + j] = tr.times[i] + (tr.times[i + 1] - tr.times[i]) * t;
        for (let c = 0; c < w; c++) {
          const p0 = at(i - 1, c), p1 = at(i, c), p2 = at(i + 1, c), p3 = at(i + 2, c);
          out[o + c] = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
        }
        if (isQ) { const l = Math.hypot(out[o], out[o + 1], out[o + 2], out[o + 3]) || 1; for (let c = 0; c < 4; c++) out[o + c] /= l; }
      }
    }
    times[m - 1] = tr.times[n - 1]; for (let c = 0; c < w; c++) out[(m - 1) * w + c] = v[(n - 1) * w + c];
    const T = isQ ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
    return new T(tr.name, times, out);
  });
  return clip;
}

/**
 * speed trails: for each knife bone listed in opts.bones (regex), a ribbon from 45 % of the part's length to its far
 * end, made of the last opts.samples frame positions; each strip is lit by the part's speed there (off below
 * opts.v0 m/s, full at opts.v1), fading with age. Drawn additively, no depth write, in the viewmodel group's space.
 */
function createTrails(THREE, knifeMeshes, group, opts) {
  const N = Math.max(3, opts.samples || 10), v0 = opts.v0 ?? 1.2, v1 = opts.v1 ?? 4.5, gain = opts.gain ?? 0.55, life = opts.life ?? 0.1;
  const re = new RegExp(opts.bones || 'Navaja|Mango', 'i');
  const parts = [];
  for (const mesh of knifeMeshes) {
    if (!mesh.isSkinnedMesh) continue;
    const sk = mesh.skeleton, pos = mesh.geometry.attributes.position, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
    if (!pos || !si || !sw) continue;
    sk.bones.forEach((bone, j) => {
      if (!re.test(bone.name)) return;
      const toBone = sk.boneInverses[j].clone().multiply(mesh.bindMatrix);
      let far = null, best = 0; const p = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        let w = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === j) w += sw.getComponent(i, c);
        if (w < 0.6) continue;
        p.fromBufferAttribute(pos, i).applyMatrix4(toBone);
        const d = p.length(); if (d > best) { best = d; far = p.clone(); }
      }
      if (far && best > 0.02) parts.push({ bone, a: far.clone().multiplyScalar(0.45), b: far, hist: [] });
    });
  }
  if (!parts.length) return null;
  const geo = new THREE.BufferGeometry();
  const per = (N - 1) * 6, P = new Float32Array(parts.length * per * 3), C = new Float32Array(parts.length * per * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const col = new THREE.Color(opts.color || '#cfe6ff'), col0 = col.clone(), gain0 = gain, col2 = col.clone(); // [skins] col2: tip end
  let g = gain, duo = false, gate = null, ki = 0.15; const cA = col.clone(), cB = col.clone(); // [skins] gate(): 0..1, the skin colours' weight (attack windows); ki: the skin's inner-edge weight
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'butterfly-ext-trails'; mesh.frustumCulled = false; mesh.renderOrder = 5;
  group.add(mesh);
  const inv = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3();
  return {
    reset() { for (const q of parts) q.hist.length = 0; geo.setDrawRange(0, 0); },
    /** [skins] trail colours [inner, tip], gain and the inner edge's weight (null: the profile's own) */
    setColor(colors, k, gt = null, inner = null) { gate = colors ? gt : null; ki = colors && inner != null ? Math.min(1, Math.max(0, inner)) : 0.15; if (colors) { col.set(colors[0]); col2.set(colors[1] ?? colors[0]); duo = true; g = k ?? gain0; } else { col.copy(col0); col2.copy(col0); duo = false; g = gain0; } },
    update(dt, config) {
      if (config?.knifeTrails === false || dt <= 0) { geo.setDrawRange(0, 0); return; }
      group.updateWorldMatrix(true, true); inv.copy(group.matrixWorld).invert();
      let k = 0;
      const gw = duo && gate ? gate() : 1, gg = gain0 + (g - gain0) * gw, kin = 0.15 + (ki - 0.15) * gw; cA.copy(col0).lerp(col, gw); cB.copy(col0).lerp(col2, gw); // [skins] outside attack windows: the knife's own trail
      for (const q of parts) {
        A.copy(q.a).applyMatrix4(q.bone.matrixWorld).applyMatrix4(inv); B.copy(q.b).applyMatrix4(q.bone.matrixWorld).applyMatrix4(inv);
        const prev = q.hist[0];
        const sp = prev ? B.distanceTo(prev.b) / dt : 0;
        for (const h of q.hist) h.age += dt;
        q.hist.unshift({ a: A.clone(), b: B.clone(), age: 0, s: Math.min(1, Math.max(0, (sp - v0) / (v1 - v0))) });
        const maxAge = Math.max(life, dt * 1.5); // the trail lasts ~0.1 s (at least one segment when the frame rate is low)
        while (q.hist.length > 1 && (q.hist.length > N || q.hist[q.hist.length - 1].age > maxAge)) q.hist.pop();
        for (let i = 0; i + 1 < q.hist.length; i++) {
          const h0 = q.hist[i], h1 = q.hist[i + 1];
          const f0 = gg * h0.s * (1 - h0.age / maxAge), f1 = gg * h0.s * Math.max(0, 1 - h1.age / maxAge); // fade with age [skins] gg
          const quad = [[h0.a, f0 * kin], [h0.b, f0], [h1.b, f1], [h0.a, f0 * kin], [h1.b, f1], [h1.a, f1 * kin]]; // [skins] kin (0.15 = the knife's own)
          for (const [v, f] of quad) { const c = duo && v === h0.b || duo && v === h1.b ? cB : cA; P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z; C[k * 3] = c.r * f; C[k * 3 + 1] = c.g * f; C[k * 3 + 2] = c.b * f; k++; } // [skins] cA / cB
        }
      }
      geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
