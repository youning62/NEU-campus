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
// Foley (synthesised, registered under 'M9'): drag (blade leaving the sheath; not used by the current draw), whoosh (heavy swing), lock (grip lock).
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/m9/anim.json';
import { createRigKnife } from './rig-knife.js';

const KEY = 'M9', IDX = 0;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'm9', clips: ANIM.clips, tune: ANIM.tune };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createM9Bayonet() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-m9';
  let rig = null, goldMat = null, ctxM = null;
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
      // L1 drag: the blade scraping out of the sheath. A resonant band-pass (Q 4) sweeping 700 Hz -> 2.4 kHz over the
      // white noise, a softer gritty band riding along, and the steel's ringing partials at 1.2 / 2.1 / 3.6 kHz
      // (narrow noise bands + faint sines) that bloom in one after another as the blade slides out. 180-260 ms.
      engine.register(KEY, 'drag', (v, o = {}) => {
        const d = clamp(o.dur || 0.22, 0.18, 0.26);
        v.noise(0, d, { f: 700, f1: 2400, q: 4, gain: 0.55, attack: 0.03, curve: 'lin' });
        v.noise(0.012, d * 0.85, { f: 950, f1: 3100, q: 1.5, gain: 0.1, attack: 0.025 });
        [[1200, 0.02, 0.2, 0.05], [2100, 0.05, 0.15, 0.035], [3600, 0.08, 0.1, 0.022]].forEach(([f, at, g, gt]) => {
          v.noise(at, d - at + 0.04, { f, q: 32, gain: g, attack: 0.03 });
          v.tone(at, d - at + 0.06, { f, f1: f * 1.012, gain: gt, attack: 0.03 });
        });
      });
      // L2 whoosh: one heavy swing. Pink noise through a band-pass that rises 180 -> 520 Hz into the fastest moment
      // (42 % of the sound) and falls to 150 Hz, the level swelling with it; a faint upper band traces the same arc.
      // 150-200 ms.
      engine.register(KEY, 'whoosh', (v, o = {}) => {
        const d = clamp(o.dur || 0.18, 0.15, 0.2), pk = d * 0.42;
        v.noise(0, d, { pink: true, f: 180, q: 1.3, gain: 1.0, attack: pk, curve: 'lin', fPath: [[pk, 520], [d, 150]] });
        v.noise(0.004, d * 0.92, { pink: true, f: 480, q: 0.9, gain: 0.16, attack: pk, curve: 'lin', fPath: [[pk, 1250], [d * 0.92, 400]] });
      });
      // L3 grip lock: the fist clamping down on the handle. A 55 ms sine falling 130 -> 50 Hz (the weight landing in the
      // palm; linear fade so the low end of the fall stays audible) and a low-passed glove impact (leather on rubber,
      // nothing above ~600 Hz).
      engine.register(KEY, 'lock', (v) => {
        v.tone(0, 0.055, { f: 130, f1: 50, gain: 0.6, attack: 0.002, curve: 'lin' });
        v.noise(0, 0.045, { type: 'lowpass', f: 600, q: 0.7, gain: 0.7, attack: 0.0015 });
        v.noise(0.003, 0.03, { type: 'lowpass', f: 360, q: 1.1, gain: 0.4, attack: 0.0015 });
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
