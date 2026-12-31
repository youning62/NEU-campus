// 狙击对局 Sniper Duel — butterfly knife module (IKnifeModule, see contract.js).
// Owner: the butterfly knife agent. Files owned with it: assets/modes/sniper/knives/butterfly/* (anim.json,
// butterfly.glb, butterfly.blend) and tools/blender/knives/butterfly.py. Shared files (contract.js, viewmodelConfig.ts,
// rig-knife.js, knife-audio-engine.js, knife-manager.js, registry.js, viewmodel-motion.js, composition.js, vm_common.py,
// arm-base.json) are read-only.
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/butterfly/anim.json';
import { createRigKnife } from './rig-knife.js';

const KEY = 'BF', IDX = 1;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'butterfly', clips: ANIM.clips, tune: ANIM.tune };

export function createButterflyKnife() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-butterfly';
  let rig = null, goldMat = null, ctxM = null;
  const mod = {
    meta, id: 'butterfly', displayName: '蝴蝶刀 Butterfly',
    defaultViewmodelConfig: { offset: [0, 0, 0], rot: [0, 0, 0], scale: 1, fov: 56, pivot: [0.14, -0.065, -0.27] },
    rootGroup,
    sockets: null, knifeMeshes: [], armMeshes: [],
    async load(ctx) {
      ctxM = ctx.M;
      const { default: bytes } = await import('../../../../assets/modes/sniper/knives/butterfly/butterfly.glb');
      rig = await createRigKnife({
        THREE: ctx.THREE, renderer: ctx.renderer, bytes, key: KEY, idx: IDX, M: ctx.M, arm: ctx.arm, materials: ANIM.materials,
        engine: ctx.engine, knifeMeshNames: ['Knife_BF_Blade', 'Knife_BF_Safe', 'Knife_BF_Bite'],
        hooks: { onLock: (e, clip) => ctx.onLock?.(e, clip) },
      });
      rootGroup.add(rig.root);
      mod.sockets = { tip: rig.bones.BF_Tip, bladeBase: rig.bones.BF_BladeBase, hand: rig.bones.Hand };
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
      // blade swinging open against the stop: sharp metallic click
      engine.register(KEY, 'clack', (v) => {
        v.noise(0, 0.025, { type: 'highpass', f: 3200, gain: 0.7 });
        v.tone(0, 0.035, { type: 'square', f: 2300, f1: 1500, gain: 0.07 });
        v.tone(0, 0.06, { type: 'triangle', f: 4100, gain: 0.05 });
      });
      // handle whipping around: short rising whir
      engine.register(KEY, 'flip', (v) => {
        v.noise(0, 0.11, { f: 2200, f1: 5600, q: 3, gain: 0.26, attack: 0.025, curve: 'lin' });
        v.tone(0.03, 0.06, { f: 6400, f1: 7600, gain: 0.025 });
      });
      // handles slapping shut / latching: hard double click
      engine.register(KEY, 'lock', (v) => {
        v.noise(0, 0.02, { f: 4200, q: 6, gain: 0.85 });
        v.tone(0, 0.05, { type: 'triangle', f: 950, f1: 700, gain: 0.16 });
        v.noise(0.018, 0.018, { f: 5600, q: 7, gain: 0.45 });
        v.tone(0.018, 0.04, { type: 'square', f: 3000, gain: 0.04 });
      });
      // caught after an aerial toss
      engine.register(KEY, 'catch', (v) => {
        v.noise(0, 0.05, { type: 'lowpass', f: 900, gain: 0.5 });
        v.noise(0, 0.02, { f: 3600, q: 4, gain: 0.4 });
        v.tone(0, 0.05, { f: 190, f1: 100, gain: 0.3 });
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
