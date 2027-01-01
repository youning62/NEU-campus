// 狙击对局 Sniper Duel — karambit knife module (IKnifeModule, see contract.js).
// Owner: the karambit knife agent. Files owned with it: assets/modes/sniper/knives/karambit/* (anim.json,
// karambit.glb, karambit.blend) and tools/blender/knives/karambit.py. Shared files (contract.js, viewmodelConfig.ts,
// rig-knife.js, knife-audio-engine.js, knife-manager.js, registry.js, viewmodel-motion.js, composition.js, vm_common.py,
// arm-base.json) are read-only.
//
// Reverse grip, index finger through the ring; the ring centre is the pivot (Karambit_Root pinned onto the IndexTip
// socket after every blend, 0 mm error). Option karambitFacing:
//   'forward_left'  the baked hold (default): the claw curls forward-left of the fist, edge toward the target, the
//                   curve seen side-on against the background, the forearm in profile never covers it
//   'right'         a runtime layer: the whole arm turns about the wrist (anim.json facing.right: yaw / pitch / roll,
//                   lift) and the knife gets a half turn about its handle axis, so the claw hangs below the fist with
//                   its edge facing screen-right. Switching blends over facing.blend seconds in any state (no pop).
//                   A deploy runs the baked hold for its first facing.deployHold seconds (the hand rises from below
//                   the frame; a turned forearm would sweep up through the view) and turns into 'right' after it.
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/karambit/anim.json';
import { createRigKnife } from './rig-knife.js';
import { registerKarambitSounds } from './foley/index.js';

const KEY = 'KB', IDX = 2;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'karambit', clips: ANIM.clips, tune: ANIM.tune };

const FACINGS = ['right', 'forward_left'];
const FACING = ANIM.facing;
const OPTION_DEFAULTS = { karambitFacing: FACING.default };
const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (x) => x * x * (3 - 2 * x);

export function createKarambit() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-karambit';
  // the facing layer turns everything under this node (arm + knife) about the wrist; rig space (probe, blends,
  // metrics) is the rig inside it, so the layer never shows up in rig-space measurements
  const facingGroup = new THREE.Group(); facingGroup.name = 'knife-karambit-facing'; facingGroup.matrixAutoUpdate = false;
  rootGroup.add(facingGroup);
  let rig = null, goldMat = null, ctxM = null, cfg = null, skin = null; // [skins] skin
  const localOpts = { ...OPTION_DEFAULTS }; // options set before load() hands over the live config
  const opts = () => cfg || localOpts;
  const face = { w: -1, snap: false };      // facing blend weight (0 forward_left .. 1 right), -1 = not started
  const _p = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _P = new THREE.Matrix4(), _Pi = new THREE.Matrix4();
  const Z = new THREE.Vector3(0, 0, 1);    // Karambit_Root bone axis along the handle (the model's handle axis)

  /** facing weight goal: 1 for 'right', except during the first deployHold seconds of a deploy */
  function facingGoal(target) {
    if (opts().karambitFacing !== 'right') return 0;
    return target && target.name === `${KEY}_deploy` && target.t < (FACING.deployHold || 0) ? 0 : 1;
  }

  /** after blending + the shared layers: facing weight, ring pin, knife half turn, arm turn (all procedural) */
  function afterMix({ bones, rig: scene, rigInv, dt, target }) {
    const kr = bones.Karambit_Root, tip = bones.IndexTip, hand = bones.Hand;
    if (!kr || !tip) return;
    const goal = facingGoal(target);
    // first frame / shown fresh from stowed / hidden: nothing on screen to blend from
    if (face.w < 0 || face.snap || !rig?.root.visible) { face.w = goal; face.snap = false; }
    else face.w += clamp(goal - face.w, -dt / FACING.blend, dt / FACING.blend);
    const e = smooth(face.w), R = FACING.right;
    // ring centre onto the index tip (0 mm error, mid-blend too), then the half turn about the handle axis (the ring
    // stays on the finger: it turns about its own centre)
    tip.updateWorldMatrix(true, false); kr.parent.updateWorldMatrix(true, false);
    _p.setFromMatrixPosition(tip.matrixWorld);
    kr.position.copy(kr.parent.worldToLocal(_p));
    if (e > 1e-4) kr.quaternion.multiply(_q.setFromAxisAngle(Z, R.flip * D2R * e));
    kr.updateMatrixWorld(true);
    // arm turn about the current wrist (rig space), lifted: T(c + lift) * Rot * T(-c), carried into facingGroup space
    if (e > 1e-4 && hand) {
      _c.setFromMatrixPosition(hand.matrixWorld).applyMatrix4(rigInv);
      _r.makeRotationFromEuler(_e.set(R.pitch * D2R * e, R.yaw * D2R * e, R.roll * D2R * e, 'YXZ'));
      _m.makeTranslation(_c.x + R.lift[0] * e, _c.y + R.lift[1] * e, _c.z + R.lift[2] * e).multiply(_r);
      _m.multiply(_r.makeTranslation(-_c.x, -_c.y, -_c.z));
      rig.root.updateMatrix(); scene.updateMatrix();
      _P.multiplyMatrices(rig.root.matrix, scene.matrix); _Pi.copy(_P).invert();
      facingGroup.matrix.multiplyMatrices(_P, _m).multiply(_Pi);
    } else facingGroup.matrix.identity();
    facingGroup.matrixWorldNeedsUpdate = true;
    facingGroup.updateMatrixWorld(true);
  }

  const mod = {
    meta, id: 'karambit', displayName: '爪刀 Karambit',
    // rig space = camera space (the GLB is authored there); pivot = the idle fist (KB_idle hand position)
    defaultViewmodelConfig: { offset: [0, 0, 0], rot: [0, 0, 0], scale: 1, fov: ANIM.fov, pivot: ANIM.poses.KB_idle.hand.slice(), ...OPTION_DEFAULTS },
    rootGroup,
    sockets: null, knifeMeshes: [], armMeshes: [],
    optionSpecs: [{ key: 'karambitFacing', label: '刀刃朝向 Blade facing', type: 'select', values: FACINGS }],
    getOption(key) { return opts()[key] ?? OPTION_DEFAULTS[key]; },
    setOption(key, value) {
      if (key === 'karambitFacing' && FACINGS.includes(value)) opts()[key] = value; // blends in afterMix
    },
    async load(ctx) {
      ctxM = ctx.M;
      if (ctx.config) { cfg = ctx.config; for (const k of Object.keys(OPTION_DEFAULTS)) if (localOpts[k] !== OPTION_DEFAULTS[k]) cfg[k] = localOpts[k]; }
      const { default: bytes } = await import('../../../../assets/modes/sniper/knives/karambit/karambit.glb');
      rig = await createRigKnife({
        THREE: ctx.THREE, renderer: ctx.renderer, bytes, key: KEY, idx: IDX, M: ctx.M, arm: ctx.arm, materials: ANIM.materials,
        engine: ctx.engine, knifeMeshNames: ['Knife_KB'], extraKeyed: ['Karambit_Root'], tipBone: 'KB_Tip',
        hooks: { onLock: (e, clip) => ctx.onLock?.(e, clip), afterMix },
      });
      facingGroup.add(rig.root);
      mod.sockets = { tip: rig.bones.KB_Tip, bladeBase: rig.bones.KB_BladeBase, ring: rig.bones.Karambit_Root, hand: rig.bones.Hand };
      mod.knifeMeshes = rig.knifeMeshes; mod.armMeshes = rig.armMeshes;
      if (skin) rig.setSkin(skin); // [skins] chosen before the GLB was parsed
    },
    enterState(state, prev, info) { if (info?.fresh) face.snap = true; /* the rig follows the sim's seq itself */ },
    update(dt, input) { rig?.update({ kn: input.kn, want: input.want, dt, tExtra: input.tExtra, animSpeed: input.animSpeed }); },
    get stowed() { return !rig || rig.stowed; },
    /** [skins] optional contract member: weapon finish + A-tier flourish (contract.js setSkin) */
    setSkin(s) { skin = s || null; rig?.setSkin(skin); },
    setGoldenOverride(on, mat = null) {
      if (!rig) return;
      if (on && !mat) mat = goldMat || (goldMat = ctxM('#e8b54a', { metal: 0.85, rough: 0.28 }));
      rig.setGold(!!on, mat); // the knife meshes only (arm keeps its materials)
    },
    // sounds: foley/blade-sounds.js (10 styles, metal + the blade tearing the air; the engine hands each synth the chosen
    // style): unsheathe (steel scrape + the ring blooming), spin (one whoosh per turn + the blade singing), catch (grip + tick)
    registerAudio(engine) { registerKarambitSounds(engine, KEY); },
    layerInfo: () => rig?.layerInfo() || [],
    probe: (names) => rig?.probe(names) || {},
    get stats() { return rig?.stats || null; },
    get bones() { return rig?.bones || {}; },
    /** debug: current facing blend weight (0 forward_left .. 1 right) */
    get facingWeight() { return Math.max(0, face.w); },
    dispose() {
      rig?.dispose(); if (rig) facingGroup.remove(rig.root); rig = null;
      goldMat?.dispose(); goldMat = null;
    },
  };
  return mod;
}
