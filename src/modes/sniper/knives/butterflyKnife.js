// 狙击对局 Sniper Duel — butterfly knife (balisong) module (IKnifeModule, see contract.js).
// Owner: the butterfly knife agent. Files owned with it: assets/modes/sniper/knives/butterfly/* (anim.json,
// butterfly.glb, butterfly.blend, optional sfx/*.wav), tools/blender/knives/butterfly.py and
// src/modes/sniper/knives/butterfly/* (external GLB drop-in). Shared files (contract.js, viewmodelConfig.ts,
// rig-knife.js, knife-audio-engine.js, knife-manager.js, registry.js, viewmodel-motion.js, composition.js, vm_common.py,
// arm-base.json) are read-only.
//
// Rig (butterfly.py): Weapon > Butterfly_Root (the tang, pins fixed in it) > Pivot_Blade (> BF_BladeBase, BF_Tip),
// Pivot_Safe, Pivot_Bite > Latch. Each handle turns about its own pin through its own side only (0 open .. 180 closed),
// so the handles never cross each other or the blade. The knife lies flat across the palm (pins toward the back of
// the hand), so every flip turns in a plane in front of the palm.
// Feel: light and quick. Deploy (0.85 s) = drawn up closed, the safe handle drops out (clack 0.08), the blade swings
// open on the bite handle (clack + lock 0.24), the bite handle flips round onto the edge (clack 0.42) and back into the
// fist (double lock-in snap 0.58). Inspect = two triplets of alternating handle flips 150-160 ms apart with a wrist
// turn between them; R plays BF_inspect_return (one short flip back into the grip + lock-in).
// Foley (synthesised, registered under 'BF'): clack (a handle / the blade hitting its stop), whoosh (pivot
// micro-whoosh), lock (lock-in double snap). Recorded slices are optional: sfx/<name>.wav wins over the synth.
// Options (debug panel, stored in the live viewmodel config): butterflyArmMode and timeScale steer the external GLB
// (assets/models/butterfly_knife.glb, see butterfly/external-glb.js); without that file they change nothing.
import * as THREE from 'three';
import ANIM from '../../../../assets/modes/sniper/knives/butterfly/anim.json';
import SFX_CLACK from 'optional:assets/modes/sniper/knives/butterfly/sfx/clack.wav';
import SFX_WHOOSH from 'optional:assets/modes/sniper/knives/butterfly/sfx/whoosh.wav';
import SFX_LOCK from 'optional:assets/modes/sniper/knives/butterfly/sfx/lock.wav';
import { createRigKnife } from './rig-knife.js';
import { findExternalGlb, createExternalButterfly } from './butterfly/external-glb.js';

const KEY = 'BF', IDX = 1;
/** static data for the gameplay state machine (registry.js registers it) */
export const meta = { key: KEY, id: 'butterfly', clips: ANIM.clips, tune: ANIM.tune };

const ARM_MODES = ['own_arms', 'use_glb_arms'];
const OPTION_DEFAULTS = { butterflyArmMode: 'own_arms', timeScale: 1.2 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// foley bands [Hz, gain] (narrow band-passes pass little of the white noise: the gains make up for it)
const CLACK_BANDS = [[2400, 3.2], [3900, 2.6], [6200, 1.9], [8700, 1.4]];
const LOCK_TICK = [[3300, 2.0], [5100, 1.4], [7400, 1.0]];
const LOCK_SEAT = [[1650, 3.0], [2250, 2.4], [2950, 1.8]];

export function createButterflyKnife() {
  const rootGroup = new THREE.Group(); rootGroup.name = 'knife-butterfly';
  let rig = null, ext = null, goldMat = null, ctxM = null, cfg = null;
  let ownKnife = []; // the own knife's drawable meshes (the multi-material handles load as Groups of primitives)
  const gold = { on: false, mat: null };
  const goldOrig = new Map();
  const localOpts = { ...OPTION_DEFAULTS }; // options set before load() hands over the live config
  const opts = () => cfg || localOpts;
  const goldMaterial = (mat) => mat || goldMat || (ctxM ? (goldMat = ctxM('#e8b54a', { metal: 0.85, rough: 0.28 })) : null);

  // gold on the own knife: every primitive of the knife parts (rig-knife.js setGold swaps `.material` on the named
  // objects, which for a multi-material part is a Group and changes nothing on screen), originals restored exactly
  function setOwnGold(on, mat) {
    if (on && mat) {
      for (const m of ownKnife) {
        if (!goldOrig.has(m)) goldOrig.set(m, m.material);
        m.material = Array.isArray(goldOrig.get(m)) ? goldOrig.get(m).map(() => mat) : mat;
      }
    } else {
      for (const [m, mat0] of goldOrig) m.material = mat0;
      goldOrig.clear();
    }
  }

  function useExternal(x) { // the owner's GLB replaces the own meshes (the own rig keeps running underneath)
    ext = x;
    rootGroup.add(x.group);
    for (const m of ownKnife) m.visible = false; // the own knife goes; the own ARM stays unless the GLB's arms are used
    mod.knifeMeshes = x.knifeMeshes;
    mod.sockets = { tip: x.tip, bladeBase: null, hand: x.hand };
    applyArmMode(mod.getOption('butterflyArmMode'));
    if (gold.on) x.setGold(true, goldMaterial(gold.mat));
  }

  function applyArmMode(mode) { // own_arms (default): our arm follows the GLB's hand; use_glb_arms: the GLB's own arms
    if (!ext) return;
    ext.setArmMode(mode);
    const own = mode === 'own_arms';
    for (const m of rig.armMeshes) m.visible = own;
    mod.armMeshes = own ? rig.armMeshes : ext.armMeshes;
  }

  const mod = {
    meta, id: 'butterfly', displayName: '蝴蝶刀 Butterfly',
    // rig space = camera space (the GLB is authored there); pivot = the idle fist (BF_idle hand position).
    // Extras: the option values (butterflyArmMode, timeScale) and the external GLB's placement trim (glbOffset m,
    // glbRot deg, glbScale, glbCamera: align the GLB's own camera to the viewmodel camera).
    defaultViewmodelConfig: {
      offset: [0, 0, 0], rot: [0, 0, 0], scale: 1, fov: ANIM.fov, pivot: ANIM.poses.BF_idle.hand.slice(),
      ...OPTION_DEFAULTS, glbOffset: [0, 0, 0], glbRot: [0, 0, 0], glbScale: 1, glbCamera: true,
    },
    rootGroup,
    sockets: null, knifeMeshes: [], armMeshes: [],
    optionSpecs: [
      { key: 'butterflyArmMode', label: '手臂 arms (own = 我们的手臂)', type: 'select', values: ARM_MODES },
      { key: 'timeScale', label: '外部模型动画速度 GLB anim speed', type: 'range', min: 1.15, max: 1.25, step: 0.01 },
    ],
    getOption(key) { return opts()[key] ?? OPTION_DEFAULTS[key]; },
    setOption(key, value) {
      if (key === 'butterflyArmMode') {
        if (!ARM_MODES.includes(value)) return;
        opts()[key] = value; applyArmMode(value);
      } else if (key === 'timeScale') {
        const v = +value; if (!Number.isFinite(v)) return;
        opts()[key] = clamp(v, 1.15, 1.25); // drives the external GLB's mixer only (the own clips: tune.timeScale)
      }
    },
    async load(ctx) {
      ctxM = ctx.M;
      if (ctx.config) { cfg = ctx.config; for (const k of Object.keys(OPTION_DEFAULTS)) if (localOpts[k] !== OPTION_DEFAULTS[k]) cfg[k] = localOpts[k]; }
      const { default: bytes } = await import('../../../../assets/modes/sniper/knives/butterfly/butterfly.glb');
      rig = await createRigKnife({
        THREE: ctx.THREE, renderer: ctx.renderer, bytes, key: KEY, idx: IDX, M: ctx.M, arm: ctx.arm, materials: ANIM.materials,
        engine: ctx.engine, knifeMeshNames: ['Knife_BF_Blade', 'Knife_BF_Safe', 'Knife_BF_Bite', 'Knife_BF_Latch'], tipBone: 'BF_Tip',
        hooks: { onLock: (e, clip) => ctx.onLock?.(e, clip) },
      });
      rootGroup.add(rig.root);
      mod.sockets = { tip: rig.bones.BF_Tip, bladeBase: rig.bones.BF_BladeBase, hand: rig.bones.Hand };
      ownKnife = [];
      for (const o of rig.knifeMeshes) o.traverse((x) => { if (x.isMesh && !ownKnife.includes(x)) ownKnife.push(x); });
      mod.knifeMeshes = ownKnife; mod.armMeshes = rig.armMeshes;
      if (gold.on) setOwnGold(true, goldMaterial(gold.mat));
      // the owner's own GLB, if there is one (never fatal: the own rig stays)
      try {
        const src = await findExternalGlb();
        if (src && rig) useExternal(await createExternalButterfly({ THREE: ctx.THREE, renderer: ctx.renderer, ...src, config: opts(), profiles: ANIM.externalGlb?.profiles || [] }));
      } catch (e) { console.warn('[knives] butterfly: external GLB not used:', e?.message || e); }
    },
    enterState() { /* the rig follows the sim's seq itself */ },
    update(dt, input) {
      if (!rig) return;
      rig.update({ kn: input.kn, want: input.want, dt, tExtra: input.tExtra, animSpeed: input.animSpeed });
      ext?.update(dt, input, rig);
    },
    get stowed() { return !rig || rig.stowed; },
    setGoldenOverride(on, mat = null) {
      gold.on = !!on; gold.mat = on ? mat : null;
      const m = on ? goldMaterial(mat) : null;
      if (on && !m) return; // before load(): applied once the rig exists
      setOwnGold(!!on, m);
      ext?.setGold(!!on, m);
    },
    registerAudio(engine) {
      // L1 clack: a handle (or the blade) slapping into its stop. Four narrow noise bands (band-pass Q 18) at 2.4 / 3.9 /
      // 6.2 / 8.7 kHz ring out together: 0.7 ms attack, 22-34 ms exponential decay (the upper bands a little shorter),
      // on top of a 1.5 ms click at 4-6 kHz.
      engine.register(KEY, 'clack', (v) => {
        const d = 0.022 + v.rand() * 0.012;
        CLACK_BANDS.forEach(([f, g], i) => v.noise(0, d * (1 - 0.1 * i), { f, q: 18, gain: g, attack: 0.0007 }));
        v.click(0, { f: 4000 + v.rand() * 2000, q: 2.5, dur: 0.0015, gain: 0.5 });
      });
      // L2 whoosh: a handle whipping round its pin. Pink noise through a band-pass that sweeps 600 Hz -> 1.6 kHz at the
      // fastest moment and settles to 900 Hz, the level swelling with it, 40-70 ms (55 ms by default).
      engine.register(KEY, 'whoosh', (v, o = {}) => {
        const d = clamp(o.dur || 0.055, 0.04, 0.07), pk = d * 0.5;
        v.noise(0, d, { pink: true, f: 600, q: 2.0, gain: 0.85, attack: pk, curve: 'lin', fPath: [[pk, 1600], [d, 900]] });
      });
      // L3 lock: the handles closing on each other and the grip seating them, two hits 12-18 ms apart. The first is a
      // short bright tick (3.3 / 5.1 / 7.4 kHz bands, 12 ms); the second rings at 1.65 / 2.25 / 2.95 kHz with a ~280 Hz
      // body, both decaying in 25 ms.
      engine.register(KEY, 'lock', (v) => {
        const gap = 0.012 + v.rand() * 0.006;
        LOCK_TICK.forEach(([f, g]) => v.noise(0, 0.012, { f, q: 16, gain: g, attack: 0.0006 }));
        v.click(0, { f: 5200, q: 2.5, dur: 0.0012, gain: 0.4 });
        LOCK_SEAT.forEach(([f, g]) => v.noise(gap, 0.025, { f, q: 14, gain: g, attack: 0.0008 }));
        v.tone(gap, 0.025, { f: 285, f1: 255, gain: 0.32, attack: 0.0012 });
        v.click(gap, { f: 2300, q: 2, dur: 0.0015, gain: 0.45 });
      });
      for (const [name, data] of [['clack', SFX_CLACK], ['whoosh', SFX_WHOOSH], ['lock', SFX_LOCK]]) if (data) engine.loadSample(KEY, name, data);
    },
    layerInfo: () => rig?.layerInfo() || [],
    probe: (names) => rig?.probe(names) || {},
    get stats() { return rig?.stats || null; },
    get bones() { return rig?.bones || {}; },
    /** the owner's GLB player (null when none is loaded): info() lists its clips, state mapping, meshes, layers */
    get external() { return ext; },
    dispose() {
      setOwnGold(false); ownKnife = [];
      ext?.dispose(); ext = null;
      rig?.dispose(); rig = null;
      goldMat?.dispose(); goldMat = null;
    },
  };
  return mod;
}
