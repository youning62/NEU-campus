// 狙击对局 Sniper Duel — M9-type bayonet knife module (IKnifeModule, see contract.js).
// Owner: the M9 knife agent. Files owned with it: assets/modes/sniper/knives/m9/* (anim.json, m9.glb, m9.blend) and
// tools/blender/knives/m9.py. Shared files (contract.js, viewmodelConfig.ts, rig-knife.js, knife-audio-engine.js,
// knife-manager.js, registry.js, viewmodel-motion.js, composition.js, vm_common.py, arm-base.json) are read-only.
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/m9/anim.json';
import { createRigKnife } from './rig-knife.js';

const KEY = 'M9', IDX = 0;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'm9', clips: ANIM.clips, tune: ANIM.tune };

export function createM9Bayonet() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-m9';
  let rig = null, goldMat = null, ctxM = null;
  const mod = {
    meta, id: 'm9', displayName: 'M9 型刺刀 Bayonet',
    defaultViewmodelConfig: { offset: [0, 0, 0], rot: [0, 0, 0], scale: 1, fov: 56, pivot: [0.13, -0.06, -0.27] },
    rootGroup,
    sockets: null, knifeMeshes: [], armMeshes: [],
    async load(ctx) {
      ctxM = ctx.M;
      const { default: bytes } = await import('../../../../assets/modes/sniper/knives/m9/m9.glb');
      rig = await createRigKnife({
        THREE: ctx.THREE, renderer: ctx.renderer, bytes, key: KEY, idx: IDX, M: ctx.M, arm: ctx.arm, materials: ANIM.materials,
        engine: ctx.engine, knifeMeshNames: ['Knife_M9'], hooks: { onLock: (e, clip) => ctx.onLock?.(e, clip) },
      });
      rootGroup.add(rig.root);
      mod.sockets = { tip: rig.bones.M9_Tip, bladeBase: rig.bones.M9_BladeBase, hand: rig.bones.Hand };
      mod.knifeMeshes = rig.knifeMeshes; mod.armMeshes = rig.armMeshes;
    },
    enterState() { /* the rig follows the sim's seq itself */ },
    update(dt, input) { rig?.update({ kn: input.kn, want: input.want, dt, tExtra: input.tExtra, animSpeed: input.animSpeed }); },
    get stowed() { return !rig || rig.stowed; },
    setGoldenOverride(on, mat = null) {
      if (!rig) return;
      if (on && !mat) mat = goldMat || (goldMat = ctxM('#e8b54a', { metal: 0.85, rough: 0.28 }));
      rig.setGold(!!on, mat);
    },
    registerAudio(engine) {
      // blade leaving the sheath: rising band-passed hiss + a thin ring
      engine.register(KEY, 'scrape', (v) => {
        v.noise(0, 0.2, { f: 2400, f1: 6800, q: 5, gain: 0.32, attack: 0.03 });
        v.noise(0.02, 0.12, { type: 'highpass', f: 6000, gain: 0.12, attack: 0.02 });
        v.tone(0.15, 0.22, { f: 5900, gain: 0.045 }); v.tone(0.15, 0.18, { f: 8850, gain: 0.025 });
      });
      // fist closing on the caught handle: low thump + leather squeeze + tiny tick
      engine.register(KEY, 'clench', (v) => {
        v.noise(0, 0.06, { type: 'lowpass', f: 650, gain: 0.55 });
        v.noise(0.005, 0.07, { f: 1300, q: 2.5, gain: 0.22 });
        v.tone(0, 0.06, { f: 150, f1: 80, gain: 0.35 });
        v.tone(0.004, 0.03, { type: 'triangle', f: 3300, gain: 0.05 });
      });
    },
    layerInfo: () => rig?.layerInfo() || [],
    probe: (names) => rig?.probe(names) || {},
    get stats() { return rig?.stats || null; },
    get bones() { return rig?.bones || {}; },
    dispose() { rig?.dispose(); rig = null; goldMat?.dispose(); goldMat = null; },
  };
  return mod;
}
