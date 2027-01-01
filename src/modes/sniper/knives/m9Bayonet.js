// 狙击对局 Sniper Duel — M9-type bayonet knife module (IKnifeModule, see contract.js).
// Owner: the M9 knife agent. Files owned with it: assets/modes/sniper/knives/m9/* (anim.json, m9.glb, m9.blend) and
// tools/blender/knives/m9.py. Shared files (contract.js, viewmodelConfig.ts, rig-knife.js, knife-audio-engine.js,
// knife-manager.js, registry.js, viewmodel-motion.js, composition.js, vm_common.py, arm-base.json) are read-only.
//
// Feel: a heavy knife. Deploy = a spin draw that opens with the knife already in the air above the open hand (owner: no
// lead-in), finishing its turn in its own plane (flip window), dropping back in as the fist clamps shut (grip lock),
// settling into the ready pose (0.536 s). Light 1 = forehand diagonal slash (cocked up right, edge leads down-left
// across the screen), light 2 = backhand return (cocked left, the saw-back leads a flat sweep to the right, ends
// upright), heavy = drawn back beside the cheek with the blade levelled flat at the crosshair, a straight committed
// thrust, a quarter-turn twist at full reach and a rip back out. Inspect = three weighty turns (back-of-hand flat,
// palm-side flat, home), each ending in a grip lock; R during the inspect plays M9_inspect_return (swing home + lock).
// Foley (synthesised, registered under 'M9', 10 styles since v19: foley/blade-sounds.js): whoosh (heavy swing / turn),
// lock (grip lock + guard clink), drag (blade leaving the sheath; not used by the current draw).
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/m9/anim.json';
import { createRigKnife } from './rig-knife.js';
import { registerM9Sounds } from './foley/index.js';

const KEY = 'M9', IDX = 0;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'm9', clips: ANIM.clips, tune: ANIM.tune };


export function createM9Bayonet() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-m9';
  let rig = null, goldMat = null, ctxM = null, skin = null;
  const mod = {
    meta, id: 'm9', displayName: '刺刀 M9 Bayonet',
    // rig space = camera space (the GLB is authored there); pivot = the idle fist (M9_idle hand position)
    defaultViewmodelConfig: { offset: [0, 0, 0], rot: [0, 0, 0], scale: 1, fov: ANIM.fov, pivot: [0.202, -0.206, -0.441] },
    rootGroup,
    sockets: null, knifeMeshes: [], armMeshes: [],
    async load(ctx) {
      ctxM = ctx.M;
      const { default: bytes } = await import('../../../../assets/modes/sniper/knives/m9/m9.glb');
      rig = await createRigKnife({
        THREE: ctx.THREE, renderer: ctx.renderer, bytes, key: KEY, idx: IDX, M: ctx.M, arm: ctx.arm, materials: ANIM.materials,
        engine: ctx.engine, knifeMeshNames: ['Knife_M9'], tipBone: 'M9_Tip', hooks: { onLock: (e, clip) => ctx.onLock?.(e, clip) },
      });
      rootGroup.add(rig.root);
      mod.sockets = { tip: rig.bones.M9_Tip, bladeBase: rig.bones.M9_BladeBase, hand: rig.bones.Hand };
      mod.knifeMeshes = rig.knifeMeshes; mod.armMeshes = rig.armMeshes;
      if (skin) rig.setSkin(skin); // [skins] chosen before the GLB was parsed
    },
    enterState() { /* the rig follows the sim's seq itself */ },
    update(dt, input) { rig?.update({ kn: input.kn, want: input.want, dt, tExtra: input.tExtra, animSpeed: input.animSpeed }); },
    get stowed() { return !rig || rig.stowed; },
    /** [skins] optional contract member: weapon finish + A-tier flourish (contract.js setSkin) */
    setSkin(s) { skin = s || null; rig?.setSkin(skin); },
    setGoldenOverride(on, mat = null) {
      if (!rig) return;
      if (on && !mat) mat = goldMat || (goldMat = ctxM('#e8b54a', { metal: 0.85, rough: 0.28 }));
      rig.setGold(!!on, mat);
    },
    // sounds: foley/blade-sounds.js (the karambit's 10 styles, played lower and heavier): whoosh (swing / turn + the blade
    // singing), lock (grip clamp + guard clink), drag (sheath scrape; not used by the current draw)
    registerAudio(engine) { registerM9Sounds(engine, KEY); },
    layerInfo: () => rig?.layerInfo() || [],
    probe: (names) => rig?.probe(names) || {},
    get stats() { return rig?.stats || null; },
    get bones() { return rig?.bones || {}; },
    dispose() { rig?.dispose(); rig = null; goldMat?.dispose(); goldMat = null; },
  };
  return mod;
}
