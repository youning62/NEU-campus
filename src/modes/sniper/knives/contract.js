// 狙击对局 Sniper Duel — the knife module contract (IKnifeModule). Shared, owned by the viewmodel base: knife owners
// implement it in their own file (knives/m9Bayonet.js, knives/butterflyKnife.js, knives/karambit.js) and never edit
// this file, viewmodelConfig.ts, registry.js, knife-manager.js, rig-knife.js, knife-audio-engine.js,
// viewmodel-motion.js or composition.js.
//
// A knife module is created by its factory (`createXxx()`), registered in registry.js and driven by the knife
// manager (knife-manager.js) inside the first-person viewmodel scene:
//
//   meta                     static data, available before load(): { key: 'M9'|'BF'|'KB', id, clips (anim.json
//                            clips: dur / loop / events / windows), tune (anim.json tune) }. The gameplay state
//                            machine (weapons/knife-sim.js) reads clip lengths and hit events from it, for every actor.
//   id                       'm9' | 'butterfly' | 'karambit'
//   displayName              UI name (Chinese + English, no brand / game names)
//   defaultViewmodelConfig   { offset: [x, y, z] (m, camera space), rot: [x, y, z] (deg), scale, fov (deg, vertical),
//                              pivot: [x, y, z] (rig-space point the rot / scale turn about: the idle fist) , ...extras }
//                            viewmodelConfig.ts may override it per knife (a JSON pasted from the debug panel).
//   rootGroup                THREE.Group the module fills (the GLB scene goes inside). The manager wraps it in its
//                            own placement groups (offset / rot / scale + sway / bob / land / punch): the module never
//                            needs to touch them, and the manager never touches the module's bones or keys.
//   load(ctx) -> Promise     parse the GLB, build materials (ctx.M), add the rig to rootGroup, compile nothing.
//                            ctx = { THREE, renderer, M(color, {metal, rough}) -> material, arm: { sleeve, glove,
//                            cuff } (shared arm materials), engine (KnifeAudioEngine), config (the live viewmodel
//                            config of this knife) }
//   enterState(state, prevState, info)
//                            a new state started (any change of the sim's seq): state / prevState are STATES values;
//                            info = { anim, clip (clip name), variant, seq, t0 (clip time, may be < 0 while the
//                            previous weapon stows), blend (s, real time), blendKind, fresh (no other knife on screen:
//                            start from the deploy's first frame without a blend) }
//   update(dt, input)        per rendered frame. input = { want: 'knife' | 'stow', kn (the knife sim: idx, anim,
//                            variant, seq, t, ...), state, t (clip time incl. the fixed-step remainder), dt,
//                            animSpeed, tExtra }. While want is 'stow' the module blends to its stow pose (the
//                            deploy's first frame: below the screen) and then reports `stowed`.
//   stowed (getter)          true once the rig is fully stowed (the manager then hides it and may show another knife)
//   setGoldenOverride(on)    swap the knife's own meshes (never the arm: sleeve / glove / cuff) to a gold material
//                            and back, losslessly (the airdrop "Shadow Sprint" look)
//   registerAudio(engine)    register this knife's synthesised sounds: engine.register(key, name, synth) (see
//                            knife-audio-engine.js); event names in anim.json clips refer to them
//   dispose()                free geometries / materials / mixer / skeletons the module created
//
// Optional members the manager / debug panel use when present:
//   sockets                  { tip: Object3D, bladeBase: Object3D, ... } (composition checks: the blade tip on screen)
//   knifeMeshes / armMeshes  arrays of meshes (composition checks, gold override)
//   optionSpecs              [{ key, label, type: 'select' | 'range' | 'bool', values?, min?, max?, step? }]
//   getOption(key) / setOption(key, value)
//   layerInfo() / probe() / stats   debugging / tests
//   setSkin(skin)            [skins] weapon finish (skins/system.js; null = the knife's own look). skin = { id, tier,
//                            material(mesh, original) -> material | material[] | null, flourish(ctx) | null,
//                            trail: { colors: [a, b], gain, gate, inner } | null }. Knife meshes ONLY (never the arm). Apply with
//                            skins/apply.js applySkin(meshes, skin?.material, goldOriginals): while the gold override
//                            is on the skin goes into the remembered slot, so gold keeps winning and hands the skin
//                            back. Call skin.flourish({ kn, bones, ext, dt }) after the pose each frame (A-tier
//                            special inspect: an extra rotation the next frame's pose resets). Safe before load().
export const STATES = Object.freeze({
  DEPLOY: 'DEPLOY', IDLE: 'IDLE', INSPECT: 'INSPECT', INSPECT_RETURN: 'INSPECT_RETURN',
  ATTACK_LIGHT: 'ATTACK_LIGHT', ATTACK_HEAVY: 'ATTACK_HEAVY',
});

/** sim anim name -> contract state */
export function stateOf(anim) {
  switch (anim) {
    case 'draw': return STATES.DEPLOY;
    case 'idle': return STATES.IDLE;
    case 'inspect': return STATES.INSPECT;
    case 'inspect_return': return STATES.INSPECT_RETURN;
    case 'heavy': return STATES.ATTACK_HEAVY;
    default: return anim && anim.startsWith('light') ? STATES.ATTACK_LIGHT : STATES.IDLE;
  }
}

/** knife ids in network order (snapshot field `knife`), matching knife-anim.js KNIFE_KEYS */
export const KNIFE_IDS = ['m9', 'butterfly', 'karambit'];

const REQUIRED = ['meta', 'id', 'displayName', 'defaultViewmodelConfig', 'rootGroup', 'load', 'enterState', 'update',
  'setGoldenOverride', 'registerAudio', 'dispose'];

/** throws if a module misses a contract member (called by the registry and the tests) */
export function validateKnifeModule(m) {
  const miss = REQUIRED.filter((k) => m[k] === undefined || m[k] === null);
  if (miss.length) throw new Error(`[knives] ${m?.id || '?'} misses ${miss.join(', ')}`);
  for (const k of ['load', 'enterState', 'update', 'setGoldenOverride', 'registerAudio', 'dispose'])
    if (typeof m[k] !== 'function') throw new Error(`[knives] ${m.id}.${k} must be a function`);
  if (!m.rootGroup.isObject3D) throw new Error(`[knives] ${m.id}.rootGroup must be a THREE.Group`);
  const c = m.defaultViewmodelConfig;
  for (const k of ['offset', 'rot', 'scale', 'fov'])
    if (c[k] === undefined) throw new Error(`[knives] ${m.id}.defaultViewmodelConfig.${k} missing`);
  if (!('stowed' in m)) throw new Error(`[knives] ${m.id}.stowed getter missing`);
  return true;
}
