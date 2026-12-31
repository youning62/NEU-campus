// 狙击对局 Sniper Duel — karambit knife module (IKnifeModule, see contract.js).
// Owner: the karambit knife agent. Files owned with it: assets/modes/sniper/knives/karambit/* (anim.json,
// karambit.glb, karambit.blend) and tools/blender/knives/karambit.py. Shared files (contract.js, viewmodelConfig.ts,
// rig-knife.js, knife-audio-engine.js, knife-manager.js, registry.js, viewmodel-motion.js, composition.js, vm_common.py,
// arm-base.json) are read-only.
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/karambit/anim.json';
import { createRigKnife } from './rig-knife.js';

const KEY = 'KB', IDX = 2;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'karambit', clips: ANIM.clips, tune: ANIM.tune };

export function createKarambit() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-karambit';
  let rig = null, goldMat = null, ctxM = null;
  const _p = new THREE.Vector3();
  const mod = {
    meta, id: 'karambit', displayName: '爪刀 Karambit',
    defaultViewmodelConfig: { offset: [0, 0, 0], rot: [0, 0, 0], scale: 1, fov: 56, pivot: [0.14, -0.03, -0.3] },
    rootGroup,
    sockets: null, knifeMeshes: [], armMeshes: [],
    async load(ctx) {
      ctxM = ctx.M;
      const { default: bytes } = await import('../../../../assets/modes/sniper/knives/karambit/karambit.glb');
      rig = await createRigKnife({
        THREE: ctx.THREE, renderer: ctx.renderer, bytes, key: KEY, idx: IDX, M: ctx.M, arm: ctx.arm, materials: ANIM.materials,
        engine: ctx.engine, knifeMeshNames: ['Knife_KB'], extraKeyed: ['Karambit_Root'],
        hooks: {
          onLock: (e, clip) => ctx.onLock?.(e, clip),
          // the ring centre back onto the index tip after blending + procedural layers (0 mm error, even mid-blend)
          afterMix({ bones }) {
            const kr = bones.Karambit_Root, tip = bones.IndexTip;
            if (!kr || !tip) return;
            tip.updateWorldMatrix(true, false); kr.parent.updateWorldMatrix(true, false);
            _p.setFromMatrixPosition(tip.matrixWorld);
            kr.position.copy(kr.parent.worldToLocal(_p));
            kr.updateMatrixWorld(true);
          },
        },
      });
      rootGroup.add(rig.root);
      mod.sockets = { tip: rig.bones.KB_Tip, bladeBase: rig.bones.KB_BladeBase, ring: rig.bones.Karambit_Root, hand: rig.bones.Hand };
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
      // spinning on the finger: band-passed air with a spin-rate tremolo, lasts `dur`
      engine.register(KEY, 'whoosh', (v, o) => {
        const d = Math.max(0.08, o.dur || 0.3);
        const n = v.noise(0, d + 0.06, { f: 900, f1: 2400, q: 1.6, gain: 0.0001, attack: 0.001, curve: 'lin' });
        const g = n.g.gain, t = v.t;
        g.cancelScheduledValues(t); g.setValueAtTime(0.0001, t);
        const steps = Math.max(2, Math.round(d * 12));
        for (let i = 0; i <= steps; i++) {
          const ti = t + (i / steps) * d, env = Math.sin(Math.PI * Math.min(1, (i / steps) * 1.1)) ** 0.6;
          g.linearRampToValueAtTime(0.06 + 0.32 * env * (i % 2 ? 1 : 0.45), ti);
        }
        g.linearRampToValueAtTime(0.0001, t + d + 0.05);
      });
      // braking into the fist: finger thump + the ring clinking
      engine.register(KEY, 'grip', (v) => {
        v.noise(0, 0.05, { type: 'lowpass', f: 700, gain: 0.5 });
        v.tone(0, 0.05, { f: 170, f1: 90, gain: 0.3 });
        v.tone(0.006, 0.09, { type: 'triangle', f: 3150, gain: 0.07 }); v.tone(0.006, 0.07, { f: 4720, gain: 0.04 });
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
