// 狙击对局 Sniper Duel — knife manager (shared): owns the three knife modules inside the viewmodel scene.
//
//  - creates the modules (registry.js), validates the contract, registers their sounds in the KnifeAudioEngine and
//    loads them (GLB parse) in parallel;
//  - placement: every module's rootGroup sits inside   place (offset + pivot + shared motion)
//                                                       > turn (rot + scale about the pivot) > back (-pivot)
//    so the module's own bones / keys are never touched;
//  - selection: the selected knife is shown only after any other knife has finished stowing (its deploy's first
//    frame, below the screen), so a swap is never visible; the sim's switch delay covers the stow;
//  - states: every change of the sim's seq calls module.enterState(state, prevState, info) before update();
//  - gold: setGold(on, material) turns the knife meshes of all three modules gold (a knife swap keeps the gold);
//  - lock events of the shown knife feed the camera micro-punch (onLock).
import { createKnifeModules } from './registry.js';
import { validateKnifeModule, stateOf, STATES } from './contract.js';
import { resolveKnifeConfig } from './viewmodelConfig.ts';
import { TUNE, clipName } from '../knife-anim.js';
import { measureComposition, checkComposition } from './composition.js';

const D2R = Math.PI / 180;

/** opts: { THREE, renderer, M, arm: { sleeve, glove, cuff }, engine (KnifeAudioEngine | null), onLock(event, id) } */
export async function createKnifeManager({ THREE, renderer, M, arm, engine = null, onLock = null }) {
  const root = new THREE.Group(); root.name = 'knives';
  const modules = createKnifeModules();
  const slots = modules.map((m, i) => {
    validateKnifeModule(m);
    const config = resolveKnifeConfig(m.id, m.defaultViewmodelConfig);
    const place = new THREE.Group(), turn = new THREE.Group(), back = new THREE.Group();
    place.name = `knife-place-${m.id}`; turn.name = `knife-turn-${m.id}`; back.name = `knife-back-${m.id}`;
    place.add(turn); turn.add(back); back.add(m.rootGroup); root.add(place);
    place.visible = false;
    return { m, i, config, place, turn, back, lastSeq: -1, state: null };
  });
  if (engine) for (const m of modules) { try { m.registerAudio(engine); } catch (e) { console.error('[knives] registerAudio', m.id, e); } }
  const results = await Promise.allSettled(slots.map((s) => s.m.load({
    THREE, renderer, M, arm, engine, config: s.config,
    onLock: (e, clip) => { if (shownIdx() === s.i) onLock?.(e, s.m.id, clip); },
  })));
  results.forEach((r, i) => { if (r.status === 'rejected') console.error('[knives] load', modules[i].id, r.reason); });

  let gold = { on: false, mat: null };
  const st = { selected: -1, swaps: 0 };
  function shownIdx() { const s = slots.find((x) => !x.m.stowed); return s ? s.i : -1; }

  function place(s, motion) {
    const c = s.config, pv = c.pivot || [0, 0, 0], mo = motion || { pos: [0, 0, 0], rot: [0, 0, 0] };
    s.place.position.set(c.offset[0] + pv[0] + mo.pos[0], c.offset[1] + pv[1] + mo.pos[1], c.offset[2] + pv[2] + mo.pos[2]);
    s.turn.rotation.set(c.rot[0] * D2R + mo.rot[0], c.rot[1] * D2R + mo.rot[1], c.rot[2] * D2R + mo.rot[2], 'YXZ');
    s.turn.scale.setScalar(c.scale || 1);
    s.back.position.set(-pv[0], -pv[1], -pv[2]);
  }

  /** f: { kn (knife sim), want: 'knife' | 'stow', dt, tExtra, animSpeed, motion: { pos, rot } } */
  function update(f) {
    const kn = f.kn, animSpeed = f.animSpeed ?? 1;
    const sel = f.want === 'knife' ? kn.idx : -1;
    if (sel !== st.selected) { if (sel >= 0 && st.selected >= 0) st.swaps++; st.selected = sel; }
    const other = slots.find((s) => s.i !== sel && !s.m.stowed); // a knife still on screen (stowing)
    for (const s of slots) {
      const want = s.i === sel && !other ? 'knife' : 'stow';
      if (want === 'knife' && (s.m.stowed || kn.seq !== s.lastSeq)) {
        const state = stateOf(kn.anim);
        try {
          s.m.enterState(state, s.m.stowed ? null : s.state, {
            anim: kn.anim, clip: clipName(s.i, kn.anim, kn.variant), variant: kn.variant, seq: kn.seq, t0: kn.t,
            blend: s.m.stowed ? 0 : (TUNE.blend[kn.blendKind] ?? TUNE.blend.attack) / animSpeed, blendKind: kn.blendKind, fresh: s.m.stowed,
          });
        } catch (e) { console.error('[knives] enterState', s.m.id, e); }
        s.state = state; s.lastSeq = kn.seq;
      }
      if (want !== 'knife' && s.m.stowed) { s.place.visible = false; continue; }
      s.place.visible = true;
      place(s, f.motion);
      try { s.m.update(f.dt, { want, kn, state: s.state, t: kn.t, dt: f.dt, animSpeed, tExtra: f.tExtra || 0 }); }
      catch (e) { console.error('[knives] update', s.m.id, e); }
      if (s.m.stowed) s.place.visible = false;
    }
  }

  function setGold(on, mat = null) {
    if (gold.on === !!on && (!on || gold.mat === mat)) return;
    gold = { on: !!on, mat };
    for (const s of slots) { try { s.m.setGoldenOverride(!!on, mat); } catch (e) { console.error('[knives] gold', s.m.id, e); } }
  }

  /** the object the airdrop gold swap talks to (stable identity while a knife is held) */
  const goldTarget = { isKnifeGold: true, setGoldenOverride: (on, mat) => setGold(on, mat), get on() { return gold.on; } };

  return {
    root, modules, slots, st, update, setGold, goldTarget,
    get hidden() { return slots.every((s) => s.m.stowed); },
    /** index of the knife on screen (-1: none) */
    shownIdx,
    module: (i) => slots[i]?.m || null,
    byId: (id) => slots.find((s) => s.m.id === id)?.m || null,
    config: (i) => slots[i]?.config || null,
    /** reset a knife's live config to its module default + viewmodelConfig.ts slot */
    resetConfig(i) { const s = slots[i]; const c = resolveKnifeConfig(s.m.id, s.m.defaultViewmodelConfig); for (const k of Object.keys(s.config)) delete s.config[k]; Object.assign(s.config, c); return s.config; },
    /** composition of the knife on screen (see composition.js) */
    measure(scene, camera) {
      const i = shownIdx(); if (i < 0) return null;
      const m = slots[i].m;
      const r = measureComposition({ THREE, renderer, scene, camera, knifeMeshes: m.knifeMeshes || [], armMeshes: m.armMeshes || [], tip: m.sockets?.tip, fist: m.sockets?.hand });
      return { id: m.id, ...r, check: checkComposition(r) };
    },
    stateName: (anim) => stateOf(anim), STATES,
    dispose() {
      for (const s of slots) { try { s.m.setGoldenOverride(false); s.m.dispose(); } catch (e) { console.error('[knives] dispose', s.m.id, e); } }
      root.removeFromParent();
    },
  };
}
