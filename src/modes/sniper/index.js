// 狙击对局 Sniper Duel — a low-poly, goofy sniper / knife deathmatch on the NEU campus (Krentzman Quad).
//
//   enter(ctx)  lazily builds everything (cover props, characters, viewmodel, HUD, audio, input) and takes over the
//               frame loop's player update (ctx.mode.update). The walking player's position / view are saved.
//   exit(ctx)   disposes all of it (geometries, materials, DOM, AudioContext, peer connections, listeners), restores
//               the renderer hook, the campus HUD, the life module and the walking player where it was.
// With the mode off none of this exists: no meshes, no colliders (the mode never writes ctx.colliders or
// ctx.walkable; cover is its own), no per-frame cost. Switch: HUD menu (M) "狙击对局", or ?mode=sniper.
// URL options: ?sniperauto=1 (skip the lobby: bot match now), ?bots=1..5, ?diff=easy|normal|hard, ?kills=N,
//   ?time=seconds, ?sniperseed=N (default: random each start), ?stun=stun:host:port[,..]|none, ?snipermute=1, ?airdrop=0 (no airdrops) [airdrop],
//   ?knifetune=1 (knife tuning panel), ?knife_rare=1 (always the rare butterfly deploy / inspect),
//   ?shotsound=1..10 (rifle sound style for this visit; the F7 panel / lobby choice is saved in localStorage),
//   ?kbsound= / ?bfsound= / ?m9sound=1..10 (karambit / butterfly / M9 sound style for this visit, same saving),
//   ?sniperauto=training or ?training=1 (skip the lobby: straight into the 训练场 training range, training.js).
// B: skin panel (skins/, see README 皮肤 Skins), in the lobby, a match or training; ?skin_rifle= / ?skin_m9= / ?skin_bf= /
//   ?skin_kb=C03|B01|A01.. (this visit; the panel's choice is saved in localStorage neu-sniper-skin-<weapon>). [skins]
// F7: sound panel (sound-panel.js), in the lobby, a match or training: tabs 枪声 (the 10 rifle styles of audio.js) and
//     爪刀 / 蝴蝶刀 / M9 (the 10 sound styles of each knife, knives/foley/index.js: ▶ the draw 切刀, the inspect 检视, pick).
// Simulation: fixed 60 Hz steps (seeded RNG -> deterministic tests); the camera / viewmodel sample with the
// remainder. window.__sniper exposes test / debug hooks while the mode is on.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import ARENA from './arena-test.js';
import { createCharacterKit, createCharacter, PALETTES, DUMMY_PALETTE } from './characters.js';
import { createRagdoll } from './ragdoll.js';
import { createWorld, traceShot, meleeTrace, PART_MUL, hitboxes } from './hitreg.js';
import { createInput, createActor, stepMovement, createCameraRig, FOV, SENS, MOVE } from './player-fps.js';
import { createViewmodel } from './viewmodel.js';
import { createSniperState, SNIPER } from './weapons/sniper.js';
import { KNIFE, KNIFE_NAMES } from './weapons/knives.js';
import { createKnifeSim } from './weapons/knife-sim.js';
import { TUNE, RARE, TUNE_PANEL, CLIPS, KNIFE_KEYS, rng32, clipName, realBetween, rollRare, advanceClip, hasClip } from './knife-anim.js';
import { createKnifeDebugPanel } from './knives/knife-debug-panel.js';
import { VIEWMODEL } from './knives/viewmodelConfig.ts';
import { createBotBrain, createDummyBrain, BOT_NAMES } from './bots.js';
import { createNet, stunFromURL } from './net.js';
import { createFX } from './fx.js';
import { createAudio, SHOT_STYLES, shotStyleIndex, renderPreviewsOffline } from './audio.js';
import { createSoundPanel } from './sound-panel.js';
import { KNIFE_SOUND_STYLES, KNIFE_SOUND_TABS, KNIFE_SOUND_DEFAULTS, KNIFE_SOUND_PARAMS, knifeSoundStorageKey, knifeSoundIndex } from './knives/foley/index.js';
import { createTraining, TRAIN_RESPAWN } from './training.js';
import { createSniperHUD } from './hud.js';
import { rng, clamp, damp, lerp } from './anim.js';
import { createAirdrop } from './airdrop/index.js'; // [airdrop]
import { createSkinSystem } from './skins/system.js'; // [skins]

export const MODE_NAME = '狙击对局 Sniper Duel';
const H = 1 / 60, RESPAWN = 3, SNAP_DT = 0.05, INPUT_DT = 1 / 30, INTERP = 0.1;
// localStorage: the chosen shot sound style id. '-v2' since v18h, when the default became 消音器 Suppressed: a choice
// saved by an older build no longer overrides the new default (pick again in F7 / the lobby to keep another style).
const SOUND_KEY = 'neu-sniper-shotsound-v2';
const DEFAULT_SHOT_STYLE = 'suppressed';
/** Q: 'last' (previous weapon, rifle <-> knife) or 'nextKnife'; ?qmode=next picks the latter */
const QMODE = (() => { try { return new URLSearchParams(location.search).get('qmode') === 'next' ? 'nextKnife' : VIEWMODEL.qMode; } catch { return VIEWMODEL.qMode; } })();
let S = null;
export const isActive = () => !!S;

// ---------------------------------------------------------------------------------------------------------------
// cover props: merged vertex-coloured low-poly geometry, one mesh each
const _col = new THREE.Color();
function vpart(geo, color, x = 0, y = 0, z = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z);
  _col.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = _col.r; c[i * 3 + 1] = _col.g; c[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}
function coverGeometry(c) {
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const P = [];
  const crate = (x, z, s, h, col = '#d39a5c') => {
    P.push(vpart(B(s, h, s), col, x, h / 2, z));
    for (const [ex, ez] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(vpart(B(0.09, h + 0.02, 0.09), '#8a5a2e', x + ex * (s / 2 - 0.03), h / 2, z + ez * (s / 2 - 0.03)));
    P.push(vpart(B(s + 0.02, 0.08, 0.1), '#8a5a2e', x, h - 0.04, z - s / 2 + 0.04)); P.push(vpart(B(s + 0.02, 0.08, 0.1), '#8a5a2e', x, h - 0.04, z + s / 2 - 0.04));
    P.push(vpart(B(0.08, s * 1.3, 0.04), '#8a5a2e', x, h / 2, z - s / 2 - 0.01, 0, 0.8)); P.push(vpart(B(0.08, s * 1.3, 0.04), '#8a5a2e', x, h / 2, z + s / 2 + 0.01, 0, -0.8));
  };
  if (c.kind === 'crate') crate(0, 0, c.w, c.h);
  else if (c.kind === 'crates') { crate(-c.w / 4, 0, c.w / 2, c.h, '#d39a5c'); crate(c.w / 4, 0, c.w / 2 - 0.05, c.h * 0.8, '#e0b070'); crate(c.w / 4 - 0.05, 0.02, c.w / 2 - 0.25, c.h * 0.45 + c.h * 0.8, '#c88a4c'); }
  else if (c.kind === 'barrier') {
    P.push(vpart(B(c.w, c.h * 0.45, c.d), '#ff7a1a', 0, c.h * 0.225, 0));
    P.push(vpart(B(c.w, c.h * 0.55, c.d * 0.55), '#ff7a1a', 0, c.h * 0.725, 0));
    for (let i = 0; i < 4; i++) P.push(vpart(B(0.3, c.h * 0.5, c.d * 0.58), '#ffffff', -c.w / 2 + 0.45 + i * (c.w - 0.9) / 3, c.h * 0.72, 0, 0, 0.5));
    P.push(vpart(B(c.w + 0.04, 0.06, c.d * 0.6), '#333333', 0, c.h, 0));
  } else if (c.kind === 'bales') {
    for (const [x, z, hh] of [[-c.w / 4, 0, 0], [c.w / 4, 0, 0]]) {
      P.push(vpart(B(c.w / 2 - 0.04, c.h, c.d), '#f2c94c', x, c.h / 2 + hh, z));
      P.push(vpart(B(0.06, c.h + 0.02, c.d + 0.02), '#b5872a', x - c.w / 8, c.h / 2, z)); P.push(vpart(B(0.06, c.h + 0.02, c.d + 0.02), '#b5872a', x + c.w / 8, c.h / 2, z));
    }
  } else if (c.kind === 'kiosk') {
    P.push(vpart(B(c.w, c.h * 0.45, c.d), '#1fb5c4', 0, c.h * 0.225, 0));
    P.push(vpart(B(c.w + 0.1, 0.08, c.d + 0.1), '#ffffff', 0, c.h * 0.45, 0));
    for (const [ex, ez] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(vpart(B(0.08, c.h * 0.5, 0.08), '#eeeeee', ex * (c.w / 2 - 0.05), c.h * 0.7, ez * (c.d / 2 - 0.05)));
    for (let i = 0; i < 6; i++) P.push(vpart(B(c.w / 6 + 0.01, 0.14, c.d + 0.4), i % 2 ? '#ffffff' : '#ff5a4e', -c.w / 2 + c.w / 12 + (i * c.w) / 6, c.h - 0.04, 0));
    P.push(vpart(B(c.w * 0.7, 0.45, 0.05), '#ffd23f', 0, c.h * 0.3, c.d / 2 + 0.03));
    P.push(vpart(B(c.w * 0.7, 0.45, 0.05), '#ffd23f', 0, c.h * 0.3, -c.d / 2 - 0.03));
  }
  const g = mergeGeometries(P); for (const p of P) p.dispose();
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
export function enter(ctx, opts = {}) {
  if (S) return S.api;
  const { scene, camera, renderer, player } = ctx;
  const q = new URLSearchParams(location.search);
  const t0 = performance.now();
  // pointer lock needs a user gesture; newer browsers reject the promise otherwise (no unhandled rejection then)
  const lockPointer = () => { try { renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); } catch { /* not allowed now */ } };
  const info0 = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 };
  const saved = { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, pitch: player.pitch, fly: player.fly, noclip: player.noclip, fov: camera.fov };
  // a fresh seed each time the mode starts; ?sniperseed=N (or opts.seed) keeps a run reproducible for the tests. The old
  // fixed default replayed the same random stream every match (owner 2026-12-31: always the same airdrop item)
  const seed = +(q.get('sniperseed') || opts.seed || crypto.getRandomValues(new Uint32Array(1))[0] || 20261230);
  const rand = rng(seed);
  const group = new THREE.Group(); group.name = 'sniper-mode'; group.userData.module = 'sniper';
  scene.add(group);

  // ---- arena: cover props (own collision, never ctx.colliders)
  const propMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); propMat.name = 'sniper-prop';
  const coverBoxes = [];
  for (const c of ARENA.cover) {
    const y0 = ctx.walkable.heightAt(c.x, c.z, 5);
    const m = new THREE.Mesh(coverGeometry(c), propMat);
    m.position.set(c.x, y0, c.z); m.rotation.y = c.yaw; m.castShadow = true; m.receiveShadow = true; m.name = 'sniper-cover-' + c.kind;
    group.add(m);
    coverBoxes.push({ ...c, y0 });
  }
  const arena = { ...ARENA, cover: coverBoxes };
  const world = createWorld(ctx, arena, coverBoxes);

  // ---- characters, viewmodel, fx, audio, hud, input
  const kit = createCharacterKit();
  const me = createActor('h', '你 You', { isLocal: true, palIndex: 0 });
  const audio = createAudio({ mute: !!opts.mute || q.get('snipermute') === '1' });
  { // shot sound style: ?shotsound=1..10 (this visit) > the saved choice > 3 消音器 Suppressed (DEFAULT_SHOT_STYLE)
    let saved = -1; try { saved = shotStyleIndex(localStorage.getItem(SOUND_KEY)); } catch { /* storage blocked */ }
    const fromUrl = shotStyleIndex(q.get('shotsound'));
    audio.setStyle(fromUrl >= 0 ? fromUrl : saved >= 0 ? saved : Math.max(0, shotStyleIndex(DEFAULT_SHOT_STYLE)));
  }
  for (const key of KNIFE_KEYS) { // knife sound styles (v19): ?kbsound= etc. (this visit) > the saved choice > the default
    let saved = -1; try { saved = knifeSoundIndex(key, localStorage.getItem(knifeSoundStorageKey(key))); } catch { /* storage blocked */ }
    const fromUrl = knifeSoundIndex(key, q.get(KNIFE_SOUND_PARAMS[key]));
    audio.knife?.setStyle(key, fromUrl >= 0 ? fromUrl : saved >= 0 ? saved : Math.max(0, knifeSoundIndex(key, KNIFE_SOUND_DEFAULTS[key])));
  }
  const vm = createViewmodel(renderer, PALETTES[0], { foley: audio.knife, world: { camera, sun: ctx.sun, hemi: ctx.hemi } }); // the knife modules load async (vm.ready)
  const hud = createSniperHUD({ onLobby: lobbyAction, onEnd: endAction, onResume: () => lockPointer() });
  const fx = createFX(hud.root, group, camera);
  const input = createInput(renderer.domElement, { isActive: () => !!S && !ctx.ui?.modalOpen, onKeyDown: () => audio.resume(), captureTab: () => !!S && S.phase !== 'lobby' });
  const camRig = createCameraRig(camera);

  // campus HUD pieces and life NPCs are hidden while the mode is on (restored on exit)
  const hiddenHud = [];
  for (const id of ['loc', 'compass', 'crosshair', 'help', 'minimap', 'clock']) { const e = document.getElementById(id); if (e && !e.classList.contains('hidden')) { e.classList.add('hidden'); hiddenHud.push(e); } }
  const hiddenLife = [];
  for (const o of scene.children) if (o.userData.module === 'life' && o.visible) { o.visible = false; hiddenLife.push(o); }

  // viewmodel pass: drawn right after the campus frame (works with or without the post chain)
  const prevRender = renderer.render;
  const renderHook = (s, c) => { const r = prevRender(s, c); if (S && S.renderHook === renderHook && s === scene && c === camera && renderer.getRenderTarget() === null) { vm.render(renderer); S.skins?.renderPreview(renderer); } return r; }; // [skins] the picker's turntable after the viewmodel
  renderer.render = renderHook;
  const onResize = () => vm.resize();
  window.addEventListener('resize', onResize);

  S = {
    ctx, group, world, arena, kit, me, vm, hud, fx, audio, input, camRig, rand, seed, saved, info0, hiddenHud, hiddenLife, propMat,
    prevRender, renderHook, onResize,
    actors: [], phase: 'lobby', time: 0, acc: 0, manual: false, visPause: false, adsToggle: false, slashHold: false, frozen: false, god: false,
    cfg: { bots: clamp(+(q.get('bots') || 3), 1, 5), diff: ['easy', 'normal', 'hard'].includes(q.get('diff')) ? q.get('diff') : 'normal', kills: +(q.get('kills') || 10), time: +(q.get('time') || 300), shotSound: audio.style, knifeSound: Object.fromEntries(KNIFE_KEYS.map((k) => [k, audio.knife?.getStyle(k) ?? 0])), trainAirdrop: 0 },
    training: null, soundPanel: null, // 训练场 training range (training.js) while it is on; the F7 sound panel
    log: { events: [], shots: 0, blocked: 0, melee: [], ragdolls: 0, matches: 0, spawns: 0 },
    net: null, netInfo: { role: null, status: '', offer: '', answer: '', peers: 0, stun: stunFromURL().join(', ') || '无 none' },
    showHelpT: 0, camOverride: null, stepPhase: 0, landed: false, deathCam: null, frameMouse: [0, 0], netT: 0, inT: 0, pingT: 0, rtt: 0,
  };
  S.equip = equip; S.fire = (a) => tryFire(a); S.melee = (a, heavy) => tryMelee(a, heavy); S.weapons = (a) => ({ sn: a.sn, kn: a.kn });
  addActor(me);
  me.char.root.visible = false; // first person: the body exists for hitboxes / ragdoll only

  // ---- compile everything now (no hitch on first shot / switch): characters + props in the campus scene, viewmodel
  {
    const tmp = [];
    for (let i = 0; i < 6; i++) { const c = createCharacter(kit, i, 'warm'); c.root.position.set(arena.center.x, -50, arena.center.z); group.add(c.root); tmp.push(c); }
    try { renderer.compile(group, camera, scene); } catch (e) { console.warn('[sniper] compile', e); }
    for (const c of tmp) group.remove(c.root);
    vm.compile(renderer);
  }
  S.airdrop = createAirdrop({ S, emit, equip, H }); // [airdrop] the airdrop mechanic (airdrop/): state, visuals, HUD, F9 debug panel
  // F7 sound panel: 枪声 the 10 rifle styles, then the 10 sound styles of each knife, with preview / use (on top of every
  // other HUD piece); opened with a knife in hand it shows that knife's tab
  S.soundPanel = createSoundPanel({
    root: hud.root,
    tabs: [
      { id: 'shot', zh: '枪声', en: 'Shot', url: '?shotsound=1..10', styles: SHOT_STYLES, get: () => audio.style, select: (i) => setShotStyle(i), preview: (i) => previewShot(i),
        note: '▶ 试听 = 开一枪（和游戏里一样，开枪后不再有拉栓声）· 选用 = 用作我的枪声 · 其他玩家的枪声也用你选的风格 · other players\' shots use your choice too',
        previews: [{ kind: 'shot', label: '▶', title: '试听 Preview' }] },
      ...KNIFE_SOUND_TABS.map((t) => ({
        id: t.key, zh: t.zh, en: t.en, note: `${t.note} · ▶ 切刀 = 掏出这把刀的声音 the draw · 检视 = F 检视 the inspect`,
        url: `?${KNIFE_SOUND_PARAMS[t.key]}=1..10`, styles: KNIFE_SOUND_STYLES[t.key],
        get: () => audio.knife?.getStyle(t.key) ?? 0, select: (i) => setKnifeSound(t.key, i), preview: (i, kind) => previewKnife(t.key, i, kind),
        previews: [{ kind: 'deploy', label: '▶ 切刀', title: '试听切刀 Preview the draw' }, { kind: 'inspect', label: '检视', title: '试听检视 Preview the inspect' }],
      })),
    ],
    initialTab: () => (me.weapon === 'knife' ? KNIFE_KEYS[me.knife] : null),
    canLock: () => !!S && S.phase === 'play' && me.alive, lock: lockPointer, isBlocked: () => !ctx.mode || !!ctx.ui?.modalOpen,
  });
  // [skins] weapon skins (skins/): B / lobby picker, viewmodel + third-person finishes, effects, A-tier kill effects.
  // Skin programs are compiled now (and again once the knife rigs are in), the third-person variant in the first frames.
  S.skins = createSkinSystem({ renderer, vm, audio, scene: group, camera, hud, q,
    canLock: () => !!S && S.phase === 'play' && me.alive, lock: lockPointer, isBlocked: () => !ctx.mode || !!ctx.ui?.modalOpen,
    onEquip: (pack) => { me.skinPack = pack; }, ground: (x, z, y) => world.groundAt(x, z, y) }); // [skins] ground: world particles bounce on the walkable height
  me.skinPack = S.skins.pack;
  S.skins.compile(); S.skins.warmTP(kit.tpSniper, kit.mat);
  // knife debug panel (F8; ?knifetune=1 opens it at start): live viewmodel config + tune of the held knife, copy JSON,
  // module options, sound preview, composition readout. Created once the knife modules are loaded.
  S.tune = null;
  const knifeAction = (a) => {
    if (!me.alive || S.phase !== 'play') return;
    if (a === 'next' || me.weapon !== 'knife') equip(me, 'knife', me.weapon === 'knife' ? (me.knife + 1) % 3 : me.knife);
    else if (a === 'deploy') { me.kn.equip(me.knife); vm.setWeapon('knife', me.knife); }
    else if (a === 'inspect') me.kn.inspect();
    else if (a === 'return') me.kn.ret();
  };
  S.knivesReady = false;
  vm.ready.then((k) => {
    if (!S || S.vm !== vm) return;
    S.knivesReady = !!k;
    if (k) S.skins.compile(); // [skins] the knife rigs' skin variants
    if (k) S.tune = createKnifeDebugPanel({ manager: k, engine: audio.knife, open: TUNE_PANEL, onAction: knifeAction,
      getState: () => ({ idx: me.kn.idx, anim: me.kn.anim, variant: me.kn.variant, t: me.kn.t, clip: me.kn.clip }),
      measure: () => k.measure(vm.scene, vm.cam) });
  });


  // ---------------------------------------------------------------------------------------------------------
  function addActor(a) {
    a.char = createCharacter(kit, a.palIndex, 'sniper-' + a.id, a.dummy ? DUMMY_PALETTE : null); // training targets: their own palette + bullseye
    group.add(a.char.root);
    a.sn = createSniperState(); a.kn = createKnifeSim({ KNIFE, rand: rng32(seed ^ strHash(a.id)) });
    a.magMax = SNIPER.mag; a.mag = a.magMax; a.noReload = false; a.wantReload = false;
    a.prev = a.pos.clone(); a.hist = []; a.snaps = [];
    S.actors.push(a);
    return a;
  }
  function removeActor(a) {
    if (a.ragdoll) { for (const it of a.ragdoll.items) group.remove(it.mesh); a.ragdoll = null; }
    for (const s of Object.values(a.char.segs)) s.mesh.removeFromParent();
    a.char.weaponMeshes.sniper.removeFromParent(); a.char.weaponMeshes.knife.removeFromParent();
    group.remove(a.char.root);
    S.skins?.forget(a); // [skins] its third-person finish materials
    S.actors.splice(S.actors.indexOf(a), 1);
  }
  function byId(id) { return S.actors.find((a) => a.id === id); }
  function strHash(str) { let x = 2166136261; for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619); return x >>> 0; }
  function placeAt(a, sp) {
    a.pos.set(sp.x, world.groundAt(sp.x, sp.z, 5), sp.z); a.prev.copy(a.pos); a.vel.set(0, 0, 0);
    a.yaw = sp.yaw; a.pitch = 0; a.onGround = true;
  }
  function equip(a, kind, idx = a.knife) {
    if (a.weapon === kind && (kind === 'sniper' || idx === a.knife) && a.equipped) return;
    a.equipped = true;
    a.weapon = kind; a.knife = idx;
    a.wantReload = false;
    if (kind === 'sniper') a.sn.equip(); // (a reload in progress is cancelled: the refill only happens at its 'reload-in')
    else { if (a.sn.state === 'reload') a.sn.equip(); a.kn.equip(idx); }
    a.char.setWeapon(a.dummy ? 'none' : kind); // training targets hold nothing
    if (a.isLocal) { vm.setWeapon(kind, idx); if (kind === 'sniper') audio.draw(); S.adsToggle = false; S.slashHold = false; } // a held button never carries into the next weapon
  }
  /** the four weapons in wheel order: rifle, M9, butterfly, karambit */
  const SLOTS = [['sniper', 0], ['knife', 0], ['knife', 1], ['knife', 2]];
  const slotOf = (a) => (a.weapon === 'sniper' ? 0 : 1 + a.knife);

  // ---- spawns / match flow --------------------------------------------------------------------------------
  function pickSpawn(a) {
    let best = null, bd = -1;
    for (const sp of arena.spawns) {
      let dmin = 1e9;
      for (const e of S.actors) if (e !== a && e.alive && e.spawned) dmin = Math.min(dmin, Math.hypot(e.pos.x - sp.x, e.pos.z - sp.z));
      const score = dmin + rand() * 6;
      if (score > bd) { bd = score; best = sp; }
    }
    return best;
  }
  function respawn(a) {
    const sp = a.home || pickSpawn(a); // training range: every target on its own spot, the player on the firing line
    emit({ e: 'spawn', id: a.id, x: +sp.x.toFixed(2), z: +sp.z.toFixed(2), yaw: +sp.yaw.toFixed(3) });
  }
  /** training: the 训练场 range (single player): targets instead of bots, the player cannot die, no target / timer */
  function startMatch(cfg = S.cfg, { online = false, training = false } = {}) {
    Object.assign(S.cfg, cfg);
    setTraining(training && !online);
    // bots: drop the old ones (and training targets), make new ones (online: only if asked for)
    for (const a of S.actors.slice()) if (a.isBot) removeActor(a);
    if (S.training) for (const spec of S.training.targets) addDummy(spec);
    else {
      const nb = online ? (S.cfg.netBots || 0) : S.cfg.bots;
      for (let i = 0; i < nb; i++) {
        const b = addActor(createActor('b' + (i + 1), BOT_NAMES[i % BOT_NAMES.length], { isBot: true, palIndex: (i + 1) % PALETTES.length }));
        b.brain = createBotBrain(b, S, S.cfg.diff);
        b.skinPack = S.skins.randomPack(rng32((seed ^ strHash(b.id) ^ 0x5c1a) >>> 0)); // [skins] seeded random looks
      }
    }
    S.time = 0; S.phase = 'play'; S.log.matches++;
    for (const a of S.actors) { a.kills = 0; a.deaths = 0; a.hs = 0; a.spawned = false; a.score = 0; } // [airdrop] score
    for (const a of S.actors) { a.alive = false; respawn(a); }
    hud.hideLobby(); hud.hideResults(); hud.message('');
    S.showHelpT = 9; hud.showHelp(true);
    emit({ e: 'match', phase: 'play', kills: S.cfg.kills, time: S.cfg.time, roster: roster() });
  }
  // ---- 训练场 training range (training.js): on / off, targets, reset ------------------------------------------
  function setTraining(on) {
    if (S.training) { S.training.dispose(); S.training = null; delete me.home; input.setOverride('Backspace', null); }
    if (!on) return;
    S.training = createTraining({ me, hud, group, camera, world, layout: arena.training, actors: () => S.actors, onAction: trainingAction });
    const F = S.training.fire;
    me.home = { x: F.x, z: F.z, yaw: F.yaw };
    input.setOverride('Backspace', 'train-reset');
  }
  function addDummy(spec) {
    const d = createActor('t-' + spec.id, spec.name, { isBot: true, palIndex: 0 });
    d.dummy = spec; d.home = { x: spec.x, z: spec.z, yaw: spec.yaw }; d.respawnSec = TRAIN_RESPAWN;
    addActor(d);
    d.brain = createDummyBrain(d, S);
    return d;
  }
  /** from the lobby: single player only (a joined room keeps its peers; an unanswered room code is dropped) */
  function startTraining() {
    if (S.net && (S.net.role === 'guest' || S.net.openPeers().length)) { netStatus('训练场只能单人进入, 请先离开房间 · The training range is single player: leave the room first'); return false; }
    if (S.net) { try { S.net.close(); } catch { /* closed */ } S.net = null; Object.assign(S.netInfo, { role: null, status: '', offer: '', answer: '', peers: 0 }); }
    startMatch(S.cfg, { training: true });
    return true;
  }
  function endTraining() {
    setTraining(false);
    for (const a of S.actors.slice()) if (a.dummy) removeActor(a);
    S.airdrop.matchEnd(); // range airdrops (if on): crates, effects, timers
  }
  /** Backspace / the panel's reset: zero the stats, every target and the player back on their spots */
  function trainingReset() {
    if (!S.training || S.phase !== 'play') return false;
    S.training.reset();
    for (const a of S.actors) { a.kills = 0; a.deaths = 0; a.hs = 0; a.score = 0; a.streak = 0; }
    for (const a of S.actors) { a.alive = false; respawn(a); }
    fx.clear();
    return true;
  }
  function trainingAction(a) {
    if (a === 'reset') trainingReset();
    else if (a === 'lobby') showLobby();
    else if (a === 'leave') { if (ctx.setMode) ctx.setMode('walk'); else exit(ctx); }
  }
  // ---- shot sound style (audio.js SHOT_STYLES): lobby row, F7 panel, ?shotsound ------------------------------------
  function setShotStyle(i, save = true) {
    i = audio.setStyle(i); S.cfg.shotSound = i;
    if (save) { try { localStorage.setItem(SOUND_KEY, SHOT_STYLES[i].id); } catch { /* storage blocked: this visit only */ } }
    if (S.phase === 'lobby' && hud.lobbyVisible) hud.lobby(S.cfg, S.netInfo);
    S.soundPanel?.refresh();
    return i;
  }
  function previewShot(i) { audio.resume(); return audio.preview(i); }
  // ---- knife sound styles (knives/foley/index.js): lobby rows, F7 tabs, ?kbsound / ?bfsound / ?m9sound ----------------
  function setKnifeSound(key, i, save = true) {
    if (!audio.knife || !KNIFE_SOUND_STYLES[key]?.[i]) return -1;
    i = audio.knife.setStyle(key, i); S.cfg.knifeSound[key] = i;
    if (save) { try { localStorage.setItem(knifeSoundStorageKey(key), KNIFE_SOUND_STYLES[key][i].id); } catch { /* storage blocked: this visit only */ } }
    if (S.phase === 'lobby' && hud.lobbyVisible) hud.lobby(S.cfg, S.netInfo);
    S.soundPanel?.refresh();
    return i;
  }
  let knifePreview = [];
  /** the knife's draw ('deploy') or inspect clip events in style i; a new preview fades the last one out */
  function previewKnife(key, i, kind = 'deploy') {
    const eng = audio.knife, clip = CLIPS[`${key}_${kind}`];
    if (!eng || !clip) return 0;
    audio.resume();
    for (const h of knifePreview) h.kill();
    knifePreview = eng.previewClip(clip, { timeScale: TUNE.knife[key]?.timeScale ?? 1, offset: TUNE.eventOffset || {}, style: i });
    return knifePreview.length;
  }

  function endMatch(reason) {
    if (S.phase !== 'play') return;
    const rows = standings();
    emit({ e: 'match', phase: 'end', reason, rows });
  }
  function standings() {
    return [...S.actors].filter((a) => !a.spectator && !a.dummy).sort((x, y) => (y.score || 0) - (x.score || 0) || y.kills - x.kills || x.deaths - y.deaths).map((a) => ({ id: a.id, name: a.name, score: a.score || 0, kills: a.kills, deaths: a.deaths, hs: a.hs || 0, color: PALETTES[a.palIndex % PALETTES.length].shirt, me: a === me, bot: a.isBot })); // [airdrop] by score, then kills
  }
  function roster() { return S.actors.map((a) => ({ id: a.id, name: a === me ? '房主 Host' : a.name, pal: a.palIndex, bot: a.isBot, sk: a.skinPack | 0 })); } // [skins] sk
  function showLobby() {
    if (S.training) endTraining();
    S.phase = 'lobby'; hud.hideResults(); hud.message('');
    document.exitPointerLock?.();
    hud.lobby(S.cfg, S.netInfo);
  }
  function lobbyAction(a, vals) {
    audio.resume();
    if (a === 'start') { if (S.net?.role === 'guest') return; startMatch(S.cfg, { online: !!S.net && S.net.openPeers().length > 0 }); lockPointer(); }
    else if (a === 'training') { if (startTraining()) lockPointer(); }
    else if (a === 'shotsound') setShotStyle(vals.style);
    else if (a === 'shot-preview') previewShot(vals.style ?? audio.style);
    else if (a === 'sound-panel') S.soundPanel.toggle(true, false, 'shot');
    else if (a === 'knifesound') setKnifeSound(vals.knife, vals.style);
    else if (a === 'knife-preview') previewKnife(vals.knife, vals.style ?? audio.knife?.getStyle(vals.knife) ?? 0, 'deploy');
    else if (a === 'knife-panel') S.soundPanel.toggle(true, false, vals.knife || 'KB');
    else if (a === 'skin-panel') { S.soundPanel.toggle(false); S.skins.panel.toggle(true, false); } // [skins]
    else if (a === 'exit') ctx.setMode ? ctx.setMode('walk') : exit(ctx);
    else if (a === 'host' || a === 'more') netHost().catch((e) => netStatus('错误 Error: ' + e.message));
    else if (a === 'join') { S.netInfo.role = 'guest'; S.netInfo.offer = ''; S.netInfo.answer = ''; netStatus('粘贴房间码 Paste the room code'); }
    else if (a === 'make-answer') netJoin(vals.offer).catch((e) => netStatus('错误 Error: ' + e.message));
    else if (a === 'accept') netAccept(vals.answer).catch((e) => netStatus('错误 Error: ' + e.message));
    else if (a === 'netstart') { startMatch(S.cfg, { online: true }); lockPointer(); }
    else if (a === 'copy-offer' || a === 'copy-answer') { try { navigator.clipboard?.writeText(a === 'copy-offer' ? S.netInfo.offer : S.netInfo.answer); netStatus('已复制 Copied'); } catch { /* clipboard blocked: select manually */ } }
  }
  function endAction(a) {
    if (a === 'again') { if (S.net?.role === 'guest') return; startMatch(S.cfg, { online: !!S.net && S.net.openPeers().length > 0 }); lockPointer(); }
    else if (a === 'lobby') showLobby();
    else if (ctx.setMode) ctx.setMode('walk'); else exit(ctx);
  }

  // ---- events: every state change that peers must see goes through emit -> applyEvent ----------------------
  function emit(ev) {
    if (S.net?.role === 'guest') return; // guests never author events
    applyEvent(ev);
    if (S.net) S.net.send('*', { t: 'ev', ev }, true);
  }
  function applyEvent(ev) {
    if (S.log.events.length < 2000) S.log.events.push(ev);
    switch (ev.e) {
      case 'spawn': {
        const a = byId(ev.id); if (!a) break;
        if (a.ragdoll) { a.ragdoll.dispose(); a.ragdoll = null; }
        placeAt(a, { x: ev.x, z: ev.z, yaw: ev.yaw });
        a.hp = 100; a.alive = true; a.spawned = true; a.deadT = 0; a.ads = 0; a.crouch = 0; a.snaps = [];
        a.equipped = false; equip(a, 'sniper');
        a.mag = a.magMax; a.wantReload = false; // a fresh magazine every life
        if (a.brain) a.brain.reset();
        if (a === me) { me.char.root.visible = false; S.deathCam = null; hud.message(''); camRig.reset(); S.adsToggle = false; }
        S.log.spawns++;
        break;
      }
      case 'shot': {
        const a = byId(ev.a);
        const from = new THREE.Vector3(...ev.f), to = new THREE.Vector3(...ev.to);
        if (a !== me) {
          fx.tracer(from, to, false, S.skins.tracerColor(a, false)); fx.burst(from, 'spark', 5); // [skins] tracer colour
          audio.shot(posInfo(from));
        }
        if (!ev.hitActor) fx.burst(to, 'dust', 8);
        if (S.training && a === me) S.training.shot();
        break;
      }
      case 'hit': {
        const a = byId(ev.a), v = byId(ev.v); if (!v) break;
        v.hp = ev.hp;
        const pt = new THREE.Vector3(...ev.pt);
        fx.burst(pt, ev.hs ? 'head' : 'confetti', ev.kill ? 22 : 10);
        if (a === me) {
          fx.hitmarker(ev.kill, ev.hs); fx.number(pt, ev.dmg, ev.kill ? 'kill' : ev.hs ? 'head' : 'body');
          audio.hit(ev.hs); if (ev.kill) audio.kill();
          if (ev.hs) hud.callout('爆头 HEADSHOT', 'red');
          if (ev.kill) {
            if (ev.ns) hud.callout('盲狙 NO-SCOPE');
            if (ev.air) hud.callout('空中击杀 AIRBORNE', 'blue');
            if (ev.bs) hud.callout('背刺 BACKSTAB');
            if (a.streak >= 2) hud.callout(a.streak >= 4 ? `${a.streak + 1} 连杀 RAMPAGE!` : `${a.streak + 1} 连杀 MULTI-KILL`);
          }
        }
        if (v === me) { hud.hurt(ev.dmg); audio.hurt(); }
        S.training?.hit(ev, a, v); // last hit, hits / headshots / kills
        if (ev.kill) {
          v.alive = false; v.deadT = 0; v.deaths++; v.streak = 0; v.ads = 0;
          if (a && a !== v) { a.kills++; a.streak = (a.streak || 0) + 1; if (ev.hs) a.hs = (a.hs || 0) + 1; a.score = (a.score || 0) + (ev.pts ?? 1); } // [airdrop] score
          S.skins.onKill(ev, a, v, a === me); // [skins] A tier: world effect (everyone), banner / edge tint / streak sound (killer)
          const imp = new THREE.Vector3(...(ev.imp || [0, 0, 0]));
          v.ragdoll = createRagdoll(v.char, group, { vel: v.vel.clone(), impulse: imp, seed: ev.seed, hitY: pt.y, ground: (x, z) => world.groundAt(x, z, 50), collide: (p, r) => world.collideParticle(p, r), spin: ev.spin || 1 }); // [airdrop] spin
          S.log.ragdolls++;
          const tag = [ev.hs && '爆头', ev.ns && '盲狙', ev.air && '空中', ev.bs && '背刺', ev.w === 'knife' && '🔪'].filter(Boolean).join(' ');
          hud.feed(a ? a.name : '?', v.name, tag, a === me || v === me, S.skins.feedIcon(ev, a, a === me)); // [skins] A-tier icon
          if (v === me) { S.deathCam = { killer: ev.a, t: 0 }; hud.message(`被 ${esc(a ? a.name : '?')} 淘汰 · Eliminated<small>${RESPAWN} 秒后复活 Respawning…</small>`); }
        }
        break;
      }
      case 'match': {
        if (ev.phase === 'play') {
          S.phase = 'play'; S.cfg.kills = ev.kills; S.cfg.time = ev.time; S.time = 0;
          hud.hideLobby(); hud.hideResults(); hud.message(''); S.showHelpT = 9; hud.showHelp(true);
          if (S.net?.role === 'guest') syncRoster(ev.roster);
          S.airdrop.matchStart(); // [airdrop]
        } else if (ev.phase === 'end') {
          S.phase = 'end'; S.results = ev.rows;
          S.airdrop.matchEnd(); // [airdrop]
          const winner = ev.rows[0];
          hud.results(ev.rows.map((r) => ({ ...r, me: r.id === me.id })), winner ? `🏆 ${winner.name} 获胜 wins!` : '对局结束 Match over');
          document.exitPointerLock?.(); hud.message(''); fx.clear();
          S.log.lastEnd = { reason: ev.reason, rows: ev.rows };
        }
        break;
      }
      case 'ad': S.airdrop.apply(ev); break; // [airdrop] every airdrop state change
    }
  }
  function esc(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  const _pv = new THREE.Vector3(), _rt = new THREE.Vector3();
  function posInfo(p) {
    _pv.subVectors(p, camera.position); const d = _pv.length();
    _rt.set(1, 0, 0).applyQuaternion(camera.quaternion);
    return { dist: d, pan: d > 0.01 ? _pv.dot(_rt) / d : 0 };
  }

  // ---- shooting ---------------------------------------------------------------------------------------------
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  function aimRay(a, o, d) {
    if (a === me) { camera.updateMatrixWorld(); o.copy(camera.position); camera.getWorldDirection(d); }
    else { o.set(a.pos.x, a.pos.y + a.eye, a.pos.z); d.set(-Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), -Math.cos(a.yaw) * Math.cos(a.pitch)); }
  }
  function spreadDir(a, d) {
    if (S.airdrop.noSpread(a)) return d; // [airdrop] sky_pack: airborne shots are exact
    const scoped = a.ads >= SNIPER.adsReady;
    let cone = scoped ? 0 : SNIPER.hipSpread + Math.min(1, a.speed / 5) * SNIPER.moveSpread;
    if (!a.onGround) cone += SNIPER.airSpread * (scoped ? 0.5 : 1);
    if (scoped && a.speed > 1.5) cone += 0.01 * Math.min(1, a.speed / 5);
    if (cone <= 0) return d;
    const r = Math.sqrt(rand()) * cone, th = rand() * Math.PI * 2;
    _r.crossVectors(d, Math.abs(d.y) > 0.9 ? _u.set(1, 0, 0) : _u.set(0, 1, 0)).normalize(); _u.crossVectors(_r, d);
    d.addScaledVector(_r, Math.cos(th) * r).addScaledVector(_u, Math.sin(th) * r).normalize();
    return d;
  }
  function muzzleOf(a, o, d, out) {
    if (a === me) {
      _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion);
      return out.copy(o).addScaledVector(d, 0.9).addScaledVector(_r, a.ads > 0.5 ? 0 : 0.14).addScaledVector(_u, a.ads > 0.5 ? -0.06 : -0.12);
    }
    a.char.joints.grip.getWorldPosition(out);
    return out.addScaledVector(d, 0.95);
  }
  /** the actor's magazine counts (SNIPER.mag > 0, not suspended by an airdrop rifle's own rounds) */
  const usesMag = (a) => a.magMax > 0 && !a.noReload;
  function tryFire(a, forced = null) {
    if (a.weapon !== 'sniper' || !a.alive || S.phase === 'end') return false;
    if (!a.sn.canFire()) { a.sn.blocked++; S.log.blocked++; return false; }
    if (usesMag(a) && a.mag <= 0) { a.sn.blocked++; S.log.blocked++; a.wantReload = true; return false; } // empty: reload
    aimRay(a, _o, _d);
    if (forced) _d.copy(forced);
    else spreadDir(a, _d);
    const noscope = a.ads < SNIPER.adsReady, air = !a.onGround;
    a.sn.fired(); S.log.shots++;
    if (usesMag(a)) a.mag--;
    const kick = S.airdrop.fired(a, _d); // [airdrop] heavy_sniper: shooter knockback + bigger view kick
    if (a === me) { camRig.kick(rand, kick); vm.kick(); audio.shot(null); S.skins.onShot(); S.adsToggleBeforeShot = S.adsToggle; } // [airdrop] kick (was 1) [skins] onShot: B / A sound layer
    const muzzle = muzzleOf(a, _o, _d, new THREE.Vector3());
    if (a === me && S.net?.role === 'guest') {
      // client: predicted visuals now, the host decides the hit
      const wt = world.rayWorld(_o, _d, SNIPER.range);
      const end = _o.clone().addScaledVector(_d, Math.min(wt, SNIPER.range));
      fx.tracer(muzzle, end, true, S.skins.tracerColor(me, true)); // [skins]
      S.net.send('h', { t: 'shot', o: v3(_o), d: v3(_d, 5), ns: noscope ? 1 : 0, air: air ? 1 : 0 }, true);
      return true;
    }
    return resolveShot(a, _o.clone(), _d.clone(), muzzle, noscope, air);
  }
  function v3(v, p = 3) { return [+v.x.toFixed(p), +v.y.toFixed(p), +v.z.toFixed(p)]; }
  function resolveShot(a, o, d, muzzle, noscope, air, rewind = 0) {
    const restore = rewind > 0 ? rewindActors(a, rewind) : null;
    const tr = traceShot(world, o, d, SNIPER.range, S.actors, a.id);
    if (restore) restore();
    if (a === me) fx.tracer(muzzle, tr.end, true, S.skins.tracerColor(me, true)); // [skins]
    emit({ e: 'shot', a: a.id, f: v3(muzzle), to: v3(tr.end), hitActor: !!tr.hit });
    const adShot = S.airdrop.consumeShot(a); // [airdrop] spends an airdrop rifle round (host)
    if (tr.hit) damage(a, tr.hit.actor, SNIPER.damage, tr.hit.part, { w: 'sniper', point: tr.hit.point, dir: d, noscope, air: air || !tr.hit.actor.onGround, ad: adShot }); // [airdrop] ad
    S.airdrop.shotDone(a, adShot); // [airdrop]
    return tr.hit ? { id: tr.hit.actor.id, part: tr.hit.part } : true;
  }
  function damage(att, vic, base, part, info) {
    if (!vic.alive || S.phase === 'end') return;
    if ((S.god || S.training) && vic === me) return; // training range: the player cannot die
    const mul = info.w === 'knife' ? 1 : PART_MUL[part] ?? 1;
    const dmg = S.airdrop.damage(att, vic, Math.round(base * mul), info); // [airdrop] heavy_sniper / shadow_blade one-shots (was: Math.round(base * mul))
    const hp = Math.max(0, vic.hp - dmg), kill = hp <= 0;
    const adk = S.airdrop.kill(att, vic, kill, info); // [airdrop] points (1 / holder 2 / bounty 2), ragdoll launch
    const imp = kill ? info.dir.clone().multiplyScalar((info.w === 'knife' ? 7 : part === 'head' ? 14 : 10) * adk.impMul) : null; // [airdrop] impMul
    emit({ e: 'hit', a: att.id, v: vic.id, dmg, part, w: info.w, pt: v3(info.point), hp, kill, hs: part === 'head', ns: !!(kill && info.noscope), air: !!(kill && info.air), bs: !!info.backstab, seed: kill ? (rand() * 1e9) | 0 : 0, imp: imp ? v3(imp) : null, pts: adk.pts, spin: adk.spin || undefined }); // [airdrop] pts, spin
    if (kill) S.airdrop.afterKill(att, vic); // [airdrop] a holder's death drop
  }
  function tryMelee(a, heavy) {
    if (a.weapon !== 'knife' || !a.alive || S.phase === 'end') return false;
    const ok = a.kn.attack(heavy);
    if (ok) {
      a.swing = 0; a.heavy = heavy; a.swingSide = a.kn.lightSide % 2 ? 1 : -1;
      if (a === me) { audio.swish(heavy); S.skins.onSwing(me); } // [skins] B / A swing layer
    }
    return ok;
  }
  function meleeHit(a, heavy) {
    if (a === me && S.net?.role === 'guest') { S.net.send('h', { t: 'melee', heavy: heavy ? 1 : 0, yaw: +a.yaw.toFixed(3) }, true); return; }
    const A = heavy ? KNIFE.heavy : KNIFE.light;
    const hit = meleeTrace(world, a, A.range, A.cone, S.actors);
    S.log.melee.push({ a: a.id, heavy, hit: hit ? hit.actor.id : null, bs: hit ? hit.backstab : false });
    if (!hit) return;
    if (a === me) { audio.stab(); if (heavy) vm.punch('heavy'); } // camera micro-punch on a heavy hit
    const dir = new THREE.Vector3(hit.actor.pos.x - a.pos.x, 0.25, hit.actor.pos.z - a.pos.z).normalize();
    damage(a, hit.actor, hit.backstab ? A.back : A.dmg, 'torso', { w: 'knife', point: hit.point, dir, backstab: hit.backstab, air: !a.onGround });
  }
  // lag compensation for guest shots: put everyone where the shooter saw them, then put them back
  function rewindActors(shooter, dtBack) {
    const tBack = S.time - dtBack, saved = [];
    for (const a of S.actors) {
      if (a === shooter || !a.alive || !a.hist.length) continue;
      let best = a.hist[a.hist.length - 1];
      for (const hh of a.hist) if (Math.abs(hh.t - tBack) < Math.abs(best.t - tBack)) best = hh;
      saved.push([a, a.char.root.position.clone(), a.char.root.rotation.y, a.pos.clone()]);
      a.char.root.position.set(best.x, best.y, best.z); a.char.root.rotation.y = best.yaw; a.pos.set(best.x, best.y, best.z);
    }
    return () => { for (const [a, p, y, pos] of saved) { a.char.root.position.copy(p); a.char.root.rotation.y = y; a.pos.copy(pos); } };
  }

  // ---- networking glue --------------------------------------------------------------------------------------
  function netStatus(s) { S.netInfo.status = s; if (S.phase === 'lobby') hud.lobby(S.cfg, S.netInfo); }
  function ensureNet() {
    if (S.net) return S.net;
    S.net = createNet({ stun: stunFromURL(), iceWait: +(q.get('icewait') || 3500), onMessage: netMessage, onPeer: netPeer });
    return S.net;
  }
  async function netHost() {
    const n = ensureNet();
    if (n.role === 'guest') throw new Error('已作为客人加入 Already joined as a guest');
    S.netInfo.role = 'host'; netStatus('正在生成房间码… Gathering network candidates…');
    const code = await n.createOffer();
    S.netInfo.offer = code; S.netInfo.answer = '';
    netStatus(`房间码已生成 (${code.length} 字符) · 发送给好友 Room code ready (${code.length} chars)`);
    return code;
  }
  async function netJoin(code) {
    const n = ensureNet();
    S.netInfo.role = 'guest'; S.netInfo.offer = code; netStatus('正在生成回复码… Making the reply code…');
    const ans = await n.acceptOffer(code);
    S.netInfo.answer = ans; me.id = n.myId;
    netStatus('把回复码发回房主, 等待连接 Send the reply code back, waiting for the host…');
    return ans;
  }
  async function netAccept(code) {
    const id = await ensureNet().acceptAnswer(code);
    netStatus(`正在连接 ${id}… Connecting…`);
    return id;
  }
  function netPeer(id, state) {
    if (!S || !S.net) return; // late channel events after exit
    if (state === 'open') {
      if (S.net.role === 'guest') { S.net.send('h', { t: 'hello', name: me.name === '你 You' ? '玩家 Player' : me.name, pal: me.palIndex, sk: me.skinPack | 0 }, true); netStatus('已连接房主 Connected · 等待房主开始 Waiting for the host to start'); } // [skins] sk
      else { S.netInfo.peers = S.net.openPeers().length; netStatus(`${id} 已连接 connected · ${S.netInfo.peers} 位好友 friend(s)`); }
    } else if (state === 'closed') {
      if (S.net?.role === 'host') { const a = byId(id); if (a) removeActor(a); S.netInfo.peers = S.net.openPeers().length; hud.feed(id, '离开 left', '', false); }
      else hud.message('与房主断开 Disconnected from the host');
    }
  }
  function netMessage(from, m) {
    if (!S || !S.net) return;
    const n = S.net;
    if (n.role === 'host') {
      const a = byId(from);
      if (m.t === 'hello') {
        if (!a) {
          const used = new Set(S.actors.map((x) => x.palIndex));
          let pal = 1; while (used.has(pal) && pal < PALETTES.length - 1) pal++;
          const g = addActor(createActor(from, `好友 Friend ${from.slice(1)}`, { isRemote: true, palIndex: pal }));
          g.alive = false; g.skinPack = m.sk | 0; // [skins]
          if (S.phase === 'play') respawn(g);
        }
        n.send(from, { t: 'welcome', id: from, pal: byId(from).palIndex, roster: roster(), phase: S.phase, kills: S.cfg.kills, time: S.cfg.time, ad: S.airdrop.snapshot() }, true); // [airdrop] ad: state for late joiners
        n.send('*', { t: 'roster', roster: roster() }, true);
        S.netInfo.peers = n.openPeers().length; netStatus(`${from} 已加入 joined`);
      } else if (!a) return;
      else if (m.t === 'in') {
        a.pos.set(m.p[0], m.p[1], m.p[2]); a.vel.set(m.v[0], m.v[1], m.v[2]); a.yaw = m.yaw; a.pitch = m.pitch;
        a.crouch = m.c; a.ads = m.ads; a.onGround = !!m.og; a.speed = m.sp; a.fwdSpeed = m.fs; a.sideSpeed = m.ss; a.swing = m.sw; a.heavy = !!m.hv; a.swingSide = m.sd;
        if (m.w !== a.weapon || m.k !== a.knife) { a.weapon = m.w; a.knife = m.k; a.char.setWeapon(m.w); }
        a.rtt = m.rtt || 0;
        if (m.sk !== undefined) a.skinPack = m.sk | 0; // [skins]
        a.netT = S.time;
      } else if (m.t === 'shot') {
        if (!a.alive || S.phase !== 'play') return;
        const o = new THREE.Vector3(...m.o), d = new THREE.Vector3(...m.d).normalize();
        const muzzle = o.clone().addScaledVector(d, 0.9);
        S.log.shots++;
        resolveShot(a, o, d, muzzle, !!m.ns, !!m.air, (a.rtt || 0) / 2000 + INTERP);
      } else if (m.t === 'melee') {
        if (!a.alive) return;
        a.yaw = m.yaw; meleeHit(a, !!m.heavy);
      } else if (m.t === 'ping') n.send(from, { t: 'pong', ts: m.ts }, false);
    } else {
      // guest
      if (m.t === 'welcome') { me.id = m.id; me.palIndex = m.pal; syncRoster(m.roster); if (m.phase === 'play') { S.phase = 'play'; S.cfg.kills = m.kills; S.cfg.time = m.time; hud.hideLobby(); } S.airdrop.restore(m.ad); } // [airdrop] restore
      else if (m.t === 'roster') syncRoster(m.roster);
      else if (m.t === 'ev') applyEvent(m.ev);
      else if (m.t === 'snap') applySnap(m);
      else if (m.t === 'pong') S.rtt = performance.now() - m.ts;
    }
  }
  function syncRoster(list) {
    if (!list) return;
    for (const r of list) {
      if (r.id === me.id) continue;
      if (!byId(r.id)) { const a = addActor(createActor(r.id, r.name, { isRemote: true, isBot: r.bot, palIndex: r.pal })); a.alive = false; }
      byId(r.id).skinPack = r.sk | 0; // [skins]
    }
    for (const a of S.actors.slice()) if (a !== me && !list.find((r) => r.id === a.id)) removeActor(a);
  }
  // snapshot: [id, x, y, z, yaw, pitch, crouch, ads, weapon(0/1), knife, hp, alive, swing, heavy, onGround, speed, fwd, side, swingSide, time, kills, deaths] // [airdrop] + score (21) [skins] + skin pack (22)
  function makeSnap() {
    return { t: 'snap', ts: +S.time.toFixed(3), a: S.actors.map((a) => [a.id, +a.pos.x.toFixed(3), +a.pos.y.toFixed(3), +a.pos.z.toFixed(3), +a.yaw.toFixed(3), +a.pitch.toFixed(3), +a.crouch.toFixed(2), +a.ads.toFixed(2), a.weapon === 'knife' ? 1 : 0, a.knife, a.hp, a.alive ? 1 : 0, +(a.swing ?? -1).toFixed(2), a.heavy ? 1 : 0, a.onGround ? 1 : 0, +a.speed.toFixed(2), +(a.fwdSpeed || 0).toFixed(2), +(a.sideSpeed || 0).toFixed(2), a.swingSide || 1, a.kills, a.deaths, a.score || 0, a.skinPack | 0]), time: +S.time.toFixed(2), phase: S.phase, ad: S.airdrop.netSnap() }; // [airdrop] score (21), ad: pickup progress / holder clocks
  }
  function applySnap(m) {
    const now = performance.now() / 1000;
    if (m.phase === 'play') S.time = m.time;
    S.airdrop.applyNetSnap(m.ad); // [airdrop]
    for (const r of m.a) {
      const a = byId(r[0]);
      if (!a) continue;
      a.hp = r[10]; a.kills = r[19]; a.deaths = r[20]; a.score = r[21] ?? a.score; // [airdrop] score
      if (a === me) continue; // own movement is predicted locally
      if (r[22] !== undefined) a.skinPack = r[22]; // [skins]
      a.snaps.push({ t: now, x: r[1], y: r[2], z: r[3], yaw: r[4], pitch: r[5], crouch: r[6], ads: r[7], w: r[8] ? 'knife' : 'sniper', k: r[9], alive: !!r[11], swing: r[12], heavy: !!r[13], og: !!r[14], sp: r[15], fs: r[16], ss: r[17], sd: r[18] });
      if (a.snaps.length > 30) a.snaps.shift();
    }
  }
  function interpRemote(a) {
    const sn = a.snaps; if (!sn.length) return;
    const rt = performance.now() / 1000 - INTERP;
    let i = sn.length - 1; while (i > 0 && sn[i - 1].t > rt) i--;
    const b = sn[i], p = sn[Math.max(0, i - 1)];
    const k = b.t > p.t ? clamp((rt - p.t) / (b.t - p.t), 0, 1) : 1;
    a.pos.set(lerp(p.x, b.x, k), lerp(p.y, b.y, k), lerp(p.z, b.z, k));
    a.yaw = p.yaw + Math.atan2(Math.sin(b.yaw - p.yaw), Math.cos(b.yaw - p.yaw)) * k; a.pitch = lerp(p.pitch, b.pitch, k);
    a.crouch = b.crouch; a.ads = b.ads; a.onGround = b.og; a.speed = b.sp; a.fwdSpeed = b.fs; a.sideSpeed = b.ss; a.swing = b.swing; a.heavy = b.heavy; a.swingSide = b.sd;
    if (b.w !== a.weapon || b.k !== a.knife) { a.weapon = b.w; a.knife = b.k; a.char.setWeapon(b.w); }
  }
  function netTick(dt) {
    const n = S.net; if (!n || !n.openPeers().length) return;
    if (n.role === 'host') { S.netT += dt; if (S.netT >= SNAP_DT) { S.netT = 0; n.send('*', makeSnap(), false); } }
    else {
      S.inT += dt; S.pingT += dt;
      if (S.inT >= INPUT_DT) {
        S.inT = 0;
        n.send('h', { t: 'in', p: v3(me.pos), v: v3(me.vel, 2), yaw: +me.yaw.toFixed(3), pitch: +me.pitch.toFixed(3), c: +me.crouch.toFixed(2), ads: +me.ads.toFixed(2), og: me.onGround ? 1 : 0, sp: +me.speed.toFixed(2), fs: +(me.fwdSpeed || 0).toFixed(2), ss: +(me.sideSpeed || 0).toFixed(2), sw: +(me.swing ?? -1).toFixed(2), hv: me.heavy ? 1 : 0, sd: me.swingSide || 1, w: me.weapon, k: me.knife, rtt: Math.round(S.rtt), sk: me.skinPack | 0 }, false); // [skins] sk
      }
      if (S.pingT > 1) { S.pingT = 0; n.send('h', { t: 'ping', ts: performance.now() }, false); }
    }
  }

  // ---- one fixed simulation step ------------------------------------------------------------------------------
  const intent = { mx: 0, mz: 0, jump: false, crouch: false, walk: false };
  function localControls(h) {
    const I = input;
    intent.jump = false;
    const alive = me.alive && S.phase === 'play';
    while (I.edges.length) {
      const e = I.edges.shift();
      if (e === 'help') { hud.showHelp(!hud.helpVisible); S.showHelpT = 0; continue; }
      if (S.training?.edge(e)) continue; // Backspace: reset the range
      if (!alive) continue;
      if (S.airdrop.edge(me, e)) continue; // [airdrop] 'dash' (Shift / F during shadow_blade)
      if (e === 'fire') { if (me.weapon === 'sniper') tryFire(me); else S.slashHold = tryMelee(me, false); } // knife: dropped during the draw's wind-up
      else if (e === 'alt') { if (me.weapon === 'knife') tryMelee(me, true); }
      else if (e === 'ads') { if (me.weapon === 'sniper') S.adsToggle = !S.adsToggle; else tryMelee(me, true); }
      else if (e === 'rifle') equip(me, 'sniper');
      else if (e === 'knife') equip(me, 'knife', me.weapon === 'knife' ? (me.knife + 1) % 3 : me.knife); // 2 / 3: the last knife; on a knife: the next one (its deploy)
      else if (e === 'quick') { // Q: back to the previous weapon (rifle <-> knife); ?qmode=next or Shadow Sprint (knife-only): the next knife
        if (QMODE === 'nextKnife' || S.airdrop.blocksWalk(me)) equip(me, 'knife', me.weapon === 'knife' ? (me.knife + 1) % 3 : me.knife);
        else if (me.weapon === 'knife') equip(me, 'sniper'); else equip(me, 'knife', me.knife);
      }
      else if (e === 'wheel+1' || e === 'wheel-1') { const sl = SLOTS[(slotOf(me) + (e === 'wheel+1' ? 1 : 3)) % 4]; equip(me, sl[0], sl[0] === 'knife' ? sl[1] : me.knife); }
      else if (e === 'reload') { if (me.weapon === 'sniper') { if (usesMag(me) && me.mag < me.magMax) me.wantReload = true; } else me.kn.ret(); } // knife: inspect -> its return clip, else back to idle
      else if (e === 'inspect') { if (me.weapon === 'sniper') me.sn.inspect(); else me.kn.inspect(); }
      else if (e === 'jump') intent.jump = true;
    }
    if (!alive) { intent.mx = intent.mz = 0; intent.crouch = false; intent.walk = false; return; }
    intent.mz = (I.has('KeyW', 'ArrowUp') ? 1 : 0) - (I.has('KeyS', 'ArrowDown') ? 1 : 0);
    intent.mx = (I.has('KeyD', 'ArrowRight') ? 1 : 0) - (I.has('KeyA', 'ArrowLeft') ? 1 : 0);
    intent.crouch = I.has('KeyC'); // no Ctrl: Ctrl+W closes the browser tab on Windows
    intent.walk = I.has('ShiftLeft', 'ShiftRight') && !S.airdrop.blocksWalk(me); // [airdrop] Shift dashes instead during shadow_blade
    // hold to keep slashing: only after a press that started a slash with this knife (not a press from the rifle, or
    // one made during the draw's wind-up), until the button is let go
    if (!I.st.lmb || me.weapon !== 'knife') S.slashHold = false;
    if (S.slashHold && me.kn.canAttack) tryMelee(me, false);
  }
  function stepWeapons(a, h) {
    const evs = [];
    // magazine: an airdrop rifle (own rounds) takes over mid-reload -> the reload is dropped, the new gun draws;
    // otherwise R (queued until the rifle is free) or an empty magazine starts a reload
    if (!usesMag(a) && a.sn.state === 'reload') a.sn.equip();
    if (a.weapon === 'sniper' && a.alive && usesMag(a) && a.mag < a.magMax && (a.wantReload || a.mag <= 0) && a.sn.reload()) a.wantReload = false;
    a.sn.step(h, evs); a.kn.step(h, evs, a.animSpeed ?? 1); // a.animSpeed: knife clip speed ([airdrop] shadow_blade 1.5)
    for (const e of evs) {
      if (e === 'bolt' && a === me) audio.bolt();
      else if (e === 'melee-light' || e === 'melee-heavy') meleeHit(a, e === 'melee-heavy');
      else if (e === 'reload-in') { if (usesMag(a)) a.mag = a.magMax; if (a === me) audio.reload('in'); }
      else if (e === 'reload-out' && a === me) audio.reload('out');
      else if (e === 'reload-bolt' && a === me) audio.reload('bolt');
    }
    // knife swing phase for the 3rd-person animation
    if (a.weapon === 'knife' && (a.kn.anim.startsWith('light') || a.kn.anim === 'heavy')) a.swing = clamp(a.kn.t / (a.kn.anim === 'heavy' ? KNIFE.heavy.dur : KNIFE.light.dur), 0, 1);
    else a.swing = -1;
    // ADS (local: RMB hold or E toggle; bots: brain): blocked while drawing / cycling the bolt
    let want = 0;
    if (a === me) want = (input.st.rmb || S.adsToggle) ? 1 : 0;
    else if (a.brain) want = a.brain.B.wantAds;
    else want = a.ads;
    if (a.weapon !== 'sniper' || !a.alive || a.sn.state === 'draw' || a.sn.cooldown > 0 || a.sn.state === 'inspect' || a.sn.state === 'reload') want = 0;
    if (!a.isRemote) a.ads = clamp(a.ads + (want ? 1 : -1) * (h / FOV.adsTime), 0, 1);
    if (want && a.sn.state === 'inspect') a.sn.state = 'idle';
  }
  function step(h) {
    S.time += h;
    const guest = S.net?.role === 'guest';
    localControls(h);
    // local player
    if (me.alive || guest) {
      me.prev.copy(me.pos);
      if (me.alive) { S.airdrop.preMove(me, intent, h); stepMovement(me, intent, h, world); } // [airdrop] dash
      if (me.justLanded) { S.landed = true; if (me.lastVy < -5) audio.land(); }
      // footsteps
      if (me.onGround && me.speed > 2.5 && !intent.walk && me.crouch < 0.5) { S.stepPhase += h * me.speed * 0.42; if (S.stepPhase > 1) { S.stepPhase = 0; audio.step(null); } }
    }
    stepWeapons(me, h);
    S.airdrop.step(h); // [airdrop] rhythm, landing, pickup, timers (host); clocks (guest)
    if (!guest) {
      // bots
      for (const a of S.actors) {
        if (!a.isBot) continue;
        a.prev.copy(a.pos);
        if (!a.alive || S.frozen || S.phase !== 'play') { if (a.alive) stepMovement(a, { mx: 0, mz: 0 }, h, world); stepWeapons(a, h); continue; }
        const it = a.brain.think(h);
        S.airdrop.preMove(a, it, h); // [airdrop] dash
        stepMovement(a, it, h, world);
        stepWeapons(a, h);
      }
      // history for lag compensation (host)
      for (const a of S.actors) { a.hist.push({ t: S.time, x: a.pos.x, y: a.pos.y, z: a.pos.z, yaw: a.yaw }); if (a.hist.length > 60) a.hist.shift(); }
      // deaths -> respawn, match end
      if (S.phase === 'play') {
        for (const a of S.actors) if (!a.alive && a.spawned !== false) { a.deadT += h; if (a.deadT >= (a.respawnSec ?? RESPAWN)) { a.deadT = -99; respawn(a); } } // training targets: 1.5 s
        const top = Math.max(0, ...S.actors.map((a) => a.score || 0)); // [airdrop] score target (cfg key 'kills'), was: kills
        if (S.training) { /* the range has no score target and no timer */ }
        else if (top >= S.cfg.kills) endMatch('score'); // [airdrop] reason 'score' (was 'kills')
        else if (S.time >= S.cfg.time) endMatch('time');
      }
    }
  }

  // ---- per frame ----------------------------------------------------------------------------------------------
  const _look = new THREE.Vector3();
  function render(dt) {
    const vdt = S.visPause ? 0 : dt;
    const alpha = S.manual ? 1 : clamp(S.acc / H, 0, 1);
    const guest = S.net?.role === 'guest';
    // characters
    for (const a of S.actors) {
      if (a.isRemote && guest) interpRemote(a);
      else if (a.isRemote && !guest) { /* host: latest received */ }
      const c = a.char;
      if (a.alive) {
        if (a.isRemote) c.root.position.copy(a.pos);
        else c.root.position.lerpVectors(a.prev, a.pos, alpha);
        c.root.rotation.y = a.yaw;
        c.animate(vdt, { speed: a.speed, fwdSpeed: a.fwdSpeed || 0, sideSpeed: a.sideSpeed || 0, onGround: a.onGround, crouch: a.crouch, aimPitch: a.pitch, ads: a.ads, swing: a.swing ?? -1, heavy: a.heavy, swingSide: a.swingSide, justLanded: a.justLanded, vy: a.lastVy });
        a.justLanded = false;
      }
      if (a.ragdoll) a.ragdoll.update(vdt);
    }
    // camera: first person, death cam or a test override
    const mouse = input.takeMouse();
    S.frameMouse = mouse;
    if (S.camOverride) {
      const o = S.camOverride;
      camera.position.set(...o.pos); camera.lookAt(...o.look);
      if (o.fov && camera.fov !== o.fov) { camera.fov = o.fov; camera.updateProjectionMatrix(); }
      vm.st.visible = !!o.vm;
    } else if (!me.alive && me.ragdoll) {
      const c = me.ragdoll.center();
      if (!S.deathCam) S.deathCam = { t: 0 };
      S.deathCam.t += vdt;
      const k = Math.min(1, S.deathCam.t / 0.8);
      _look.set(c.x + Math.sin(me.yaw) * 3.2 * k, c.y + 1.2 + 1.8 * k, c.z + Math.cos(me.yaw) * 3.2 * k);
      camera.position.lerp(_look, 1 - Math.exp(-vdt * 6)); camera.lookAt(c.x, c.y + 0.4, c.z);
      if (Math.abs(camera.fov - FOV.hip) > 0.1) { camera.fov = FOV.hip; camera.updateProjectionMatrix(); }
      vm.st.visible = false;
    } else if (S.phase === 'lobby' && !S.net) {
      const ov = arena.overview, t = performance.now() / 1000;
      camera.position.set(ov[0] + Math.sin(t * 0.05) * 4, ov[1], ov[2]);
      camera.rotation.set((ov[4] * Math.PI) / 180, (ov[3] * Math.PI) / 180 + Math.sin(t * 0.07) * 0.08, 0);
      if (Math.abs(camera.fov - 60) > 0.1) { camera.fov = 60; camera.updateProjectionMatrix(); }
      vm.st.visible = false;
    } else {
      const ps = me.pos.clone(); me.pos.lerpVectors(me.prev, me.pos, alpha);
      camRig.update(vdt, me, me.ads, input.has('ShiftLeft', 'ShiftRight'));
      me.pos.copy(ps);
      vm.st.visible = me.alive;
    }
    // viewmodel
    vm.setDaylight(ctx.time.day ?? 1);
    vm.update({ sn: me.sn, kn: me.kn, ads: me.ads, speed: me.speed, fwdSpeed: me.fwdSpeed || 0, sideSpeed: me.sideSpeed || 0, vy: me.vel.y, landVy: me.lastVy, onGround: me.onGround, crouch: me.crouch, mouse, landed: S.landed, dt: vdt, tExtra: S.manual ? 0 : S.acc, t: S.time, animSpeed: me.animSpeed ?? 1 });
    // camera micro-punch (knife lock events / heavy hits): render-only, on top of the camera rig's look
    if (!S.camOverride && me.alive && S.phase === 'play') { const pu = vm.motion.out.punch; camera.rotation.x += pu.pitch; camera.rotation.z += pu.roll; }
    S.landed = false;
    S.skins.update(vdt, { me, actors: S.actors }); // [skins] materials, third-person finishes, effects, preview (runs while paused too)
    fx.update(vdt);
    // HUD
    const scoped = me.alive && me.weapon === 'sniper' && me.ads > SNIPER.adsReady && !S.camOverride;
    hud.setScope(scoped, camRig.st.breath, camRig.st.holding);
    hud.setHP(me.hp);
    const left = Math.max(0, S.cfg.time - S.time), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    const top = S.actors.reduce((b, a) => ((a.score || 0) > b ? a.score || 0 : b), 0); // [airdrop] score
    if (S.training) hud.setTop(`训练场 Training range · 击杀 Kills ${me.kills}`, '∞');
    else hud.setTop(`分 ${me.score || 0} · 击杀 ${me.kills} · 最高 ${top}/${S.cfg.kills}`, `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`); // [airdrop] score
    hud.setWeapon(me.weapon, KNIFE_NAMES[me.knife], me.sn.cooldown / SNIPER.cooldown, { mag: me.mag, max: me.magMax, reloading: me.sn.state === 'reload', inf: !usesMag(me) });
    if (S.showHelpT > 0) { S.showHelpT -= dt; if (S.showHelpT <= 0) hud.showHelp(false); }
    const wantScore = (input.has('Tab', 'Backquote') || S.forceScore) && S.phase !== 'lobby';
    if (wantScore || hud.scoreVisible) hud.scoreboard(standings().map((r) => ({ ...r, ping: r.id === me.id ? (S.net?.role === 'guest' ? Math.round(S.rtt) : 0) : byId(r.id)?.rtt ?? (byId(r.id)?.isBot ? 'BOT' : '-') })), wantScore);
    if (S.phase === 'play' && document.pointerLockElement !== renderer.domElement && input.st.hasMouse && me.alive && !hud.resultsVisible && !S.soundPanel.open && !S.skins.panel.open) hud.message('点击继续 Click to play<small>Esc 释放鼠标 · M 菜单</small>'); // [skins] panel
    else if ((S.soundPanel.open || S.skins.panel.open) && S.phase === 'play' && me.alive) hud.message('');
    else if (me.alive && S.phase === 'play' && !S.deathCam && document.pointerLockElement === renderer.domElement) hud.message('');
    S.airdrop.render(vdt); // [airdrop] visuals, x-ray, gold, banners, progress, badge
    if (S.training && S.phase === 'play') S.training.render(); // distance labels over the targets
    // the campus (far culling, shadows, minimap) follows the player
    player.pos.copy(me.pos); player.yaw = me.yaw; player.pitch = 0;
    netTick(dt);
  }
  function update(dt) {
    dt = Math.min(dt, 0.1);
    // mouse look every frame (sensitivity scaled while zoomed)
    const pend = input.st;
    if (me.alive && S.phase === 'play' && !S.camOverride) {
      const k = SENS.base * camRig.sensScale(me.ads);
      me.yaw -= pend.dx * k; me.pitch = clamp(me.pitch - pend.dy * k, -1.45, 1.45);
    }
    const single = !S.net || !S.net.openPeers().length;
    const paused = single && (ctx.ui?.modalOpen || (S.phase === 'play' && input.st.hasMouse && document.pointerLockElement !== renderer.domElement && !S.manual));
    if (!S.manual && !paused) {
      S.acc += dt;
      let n = 0;
      while (S.acc >= H && n < 8) { step(H); S.acc -= H; n++; }
      if (n === 8) S.acc = 0;
    }
    render(dt);
    // keep the per-frame mouse delta for the sway layer, then clear
    pend.dx = 0; pend.dy = 0;
  }

  // ---- test / debug hooks -------------------------------------------------------------------------------------
  const api = {
    S, buildMs: 0, arena, world,
    manual(on = true) { S.manual = on; },
    step(n = 1) { for (let i = 0; i < n; i++) { step(H); render(H); } },
    input: (ev) => input.inject(ev),
    start: (cfg = {}) => startMatch({ ...S.cfg, ...cfg }),
    lobby: () => showLobby(),
    freezeBots(on = true) { S.frozen = on; },
    god(on = true) { S.god = on; },
    visPause(on = true) { S.visPause = on; },
    camera(o) { S.camOverride = o || null; if (!o) vm.st.visible = true; },
    scoreboard(on) { S.forceScore = !!on; },
    actors: () => S.actors.map((a) => ({ id: a.id, name: a.name, x: +a.pos.x.toFixed(2), y: +a.pos.y.toFixed(2), z: +a.pos.z.toFixed(2), yaw: +a.yaw.toFixed(3), hp: a.hp, alive: a.alive, kills: a.kills, deaths: a.deaths, score: a.score || 0, bot: a.isBot, remote: a.isRemote, weapon: a.weapon, ragdoll: !!a.ragdoll, state: a.brain?.B.state })), // [airdrop] score
    place(id, x, z, yaw = null) { const a = byId(id); if (!a) return false; placeAt(a, { x, z, yaw: yaw ?? a.yaw }); if (a.char) { a.char.root.position.copy(a.pos); a.char.root.rotation.y = a.yaw; } return true; },
    look(yaw, pitch) { me.yaw = yaw; me.pitch = pitch; camRig.reset(); },
    /** aim exactly at a body part of an actor (default head) using its live hitboxes */
    aimAt(id, part = 'head') {
      const a = byId(id); if (!a) return null;
      a.char.root.position.copy(a.pos); a.char.root.rotation.y = a.yaw;
      const hb = hitboxes(a.char);
      const h = hb.find((x) => x.part === part) || hb[0];
      const tgt = h.type === 'sphere' ? h.a.clone() : h.a.clone().lerp(h.b, 0.5);
      const eye = new THREE.Vector3(me.pos.x, me.pos.y + me.eye, me.pos.z);
      const d = tgt.sub(eye);
      me.yaw = Math.atan2(-d.x, -d.z); me.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      camRig.reset(); camRig.update(0, me, me.ads, false); camera.updateMatrixWorld();
      S.aimLock = d.normalize(); // the next fire() goes exactly here (scope sway / spread left out: deterministic tests)
      return { yaw: me.yaw, pitch: me.pitch };
    },
    fire: () => { const f = S.aimLock; S.aimLock = null; if (f) { me.prev.copy(me.pos); camera.position.set(me.pos.x, me.pos.y + me.eye, me.pos.z); } return tryFire(me, f); },
    equip: (kind, idx = 0) => { equip(me, kind, idx); return me.weapon; },
    inspect: () => (me.weapon === 'sniper' ? me.sn.inspect() : me.kn.inspect()),
    attack: (heavy = false) => tryMelee(me, heavy),
    /** R: rifle reload (queued until the rifle is free) / knife cancel */
    reload: () => { input.inject({ edge: 'reload' }); },
    /** the rigged knife viewmodel: resolves once it is parsed + compiled (knivesReady), null if it failed */
    ready: vm.ready,
    get knivesReady() { return !!S?.knivesReady; },
    /** knife timing at animSpeed 1 (real seconds): switch delay, blends, deploy / inspect lengths, tune */
    knifeTiming() {
      const real = (name) => (CLIPS[name] ? +realBetween(CLIPS[name], 0, CLIPS[name].dur, 1).toFixed(4) : null);
      return {
        switchDelay: TUNE.blend.switch, blend: { ...TUNE.blend }, rareChance: TUNE.rareChance,
        deploy: Object.fromEntries(KNIFE_KEYS.map((K) => [K, real(K + '_deploy')])), deployRare: Object.fromEntries(KNIFE_KEYS.map((K) => [K, real(K + '_deploy_rare')])),
        inspect: Object.fromEntries(KNIFE_KEYS.map((K) => [K, real(K + '_inspect')])), inspectRare: Object.fromEntries(KNIFE_KEYS.map((K) => [K, real(K + '_inspect_rare')])),
        inspectReturn: Object.fromEntries(KNIFE_KEYS.map((K) => [K, real(K + '_inspect_return')])), inspectGate: TUNE.inspectGate,
        timeScale: Object.fromEntries(KNIFE_KEYS.map((K) => [K, TUNE.knife[K].timeScale])),
        clip: clipName(me.kn.idx, me.kn.anim, me.kn.variant),
      };
    },
    /** force / un-force the rare deploy / inspect variants of the knives that have them (?knife_rare=1 sets it at start) */
    knifeRare(on = true) { RARE.force = !!on; },
    /** the rigged knife viewmodel (null until knivesReady), the local knife sim and the clip tables (test.mjs knife checks) */
    knifeRig: () => ({ vm: vm.knives, kn: me.kn, me, CLIPS, TUNE, RARE, rng32, rollRare, advanceClip, realBetween, hasClip, viewmodel: vm, engine: audio.knife }),
    /** screen composition of the knife on screen (knives/composition.js; null while no knife is shown) */
    knifeMeasure: () => vm.knives?.measure(vm.scene, vm.cam) || null,
    /** one render pass without a sim step (dt 0: pose the viewmodel at the current sim state) */
    renderNow(dt = 0) { render(dt); },
    /** damage an actor as if `by` (default: anyone else) hit it in the torso, no trace (tests: deaths on demand) */
    hurt(id, dmg = 999, by = null) {
      const v = byId(id), a = byId(by) || S.actors.find((x) => x !== v); if (!v || !a) return false;
      damage(a, v, dmg, 'torso', { w: 'sniper', point: v.pos.clone(), dir: new THREE.Vector3(0, 0, -1) });
      return !v.alive;
    },
    setAds(v) { me.ads = v; },
    state() {
      return {
        phase: S.phase, time: +S.time.toFixed(2), cfg: { ...S.cfg }, myId: me.id,
        me: { x: +me.pos.x.toFixed(2), y: +me.pos.y.toFixed(2), z: +me.pos.z.toFixed(2), hp: me.hp, alive: me.alive, ads: +me.ads.toFixed(3), weapon: me.weapon, knife: me.knife, yaw: +me.yaw.toFixed(3), pitch: +me.pitch.toFixed(3), kills: me.kills, deaths: me.deaths, mag: me.mag, magMax: me.magMax, noReload: !!me.noReload },
        sniper: { state: me.sn.state, cooldown: +me.sn.cooldown.toFixed(3), shots: me.sn.shots, blocked: me.sn.blocked, t: +me.sn.t.toFixed(3), reloads: me.sn.reloads },
        knife: { idx: me.kn.idx, anim: me.kn.anim, t: +me.kn.t.toFixed(3), swings: me.kn.swings, variant: me.kn.variant, clip: me.kn.clip, seq: me.kn.seq, ready: !!S.knivesReady, winding: me.kn.winding },
        ammo: hud.ammoText,
        fov: +camera.fov.toFixed(2), scope: hud.scopeVisible, vmVisible: vm.root.visible,
        crosshair: (() => { const c = document.getElementById('crosshair'); return !!c && getComputedStyle(c).display !== 'none' && !c.classList.contains('hidden'); })(),
        fx: fx.stats, numbers: fx.liveNumbers(), callouts: hud.callouts, log: { shots: S.log.shots, blocked: S.log.blocked, ragdolls: S.log.ragdolls, matches: S.log.matches, spawns: S.log.spawns, melee: S.log.melee.slice(-10), events: S.log.events.length, lastEnd: S.log.lastEnd || null },
        hits: S.log.events.filter((e) => e.e === 'hit').slice(-20),
        net: S.net ? { role: S.net.role, myId: S.net.myId, open: S.net.openPeers(), stats: { ...S.net.stats, byType: { ...S.net.stats.byType } }, rtt: Math.round(S.rtt), peers: [...S.net.peers.values()].map((p) => [p.id, p.state, p.pc.connectionState, p.pc.iceConnectionState, p.u?.readyState, p.r?.readyState]) } : null,
        lobby: hud.lobbyVisible, results: hud.resultsVisible, score: hud.scoreVisible, help: hud.helpVisible,
        audioShots: audio.count, shotStyle: audio.style, soundPanel: S.soundPanel.open, training: !!S.training,
      };
    },
    info: () => ({ ...renderer.info.render, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 }),
    net: {
      host: () => netHost(),
      join: (code) => netJoin(code),
      accept: (code) => netAccept(code),
      start: (cfg = {}) => startMatch({ ...S.cfg, ...cfg }, { online: true }),
      status: () => ({ ...S.netInfo, open: S.net ? S.net.openPeers() : [] }),
    },
    /** 训练场 training range: start (from anywhere: the lobby flow without its single-player checks), state, reset */
    training: {
      start: (cfg = {}) => startMatch({ ...S.cfg, ...cfg }, { training: true }),
      fromLobby: () => startTraining(),
      state: () => S.training?.state() ?? null,
      reset: () => trainingReset(),
      action: (a) => (a === 'ammo' || a === 'strafe' ? S.training?.action(a) : trainingAction(a)),
      layout: () => arena.training,
    },
    /** shot sound styles: pick (saved), preview, the F7 panel, live source count, offline render lab (peak / clipping) */
    sound: {
      styles: SHOT_STYLES,
      get: () => audio.style,
      set: (i, save = true) => setShotStyle(i, save),
      preview: (i) => previewShot(i),
      panel: (on) => S.soundPanel.toggle(on),
      get panelOpen() { return S.soundPanel.open; },
      stats: () => audio.stats(),
      lab: (plan, o) => renderPreviewsOffline(plan, o),
    },
    /** knife sound styles: pick (saved), preview the draw / inspect, the F7 tab */
    knifeSound: {
      styles: KNIFE_SOUND_STYLES,
      get: (key) => audio.knife?.getStyle(key) ?? 0,
      set: (key, i, save = true) => setKnifeSound(key, i, save),
      preview: (key, i, kind = 'deploy') => previewKnife(key, i, kind),
      panel: (on, key = 'KB') => S.soundPanel.toggle(on, false, key),
      get tab() { return S.soundPanel.tab; },
      stats: () => audio.knife?.stats() ?? null,
    },
    exit: () => exit(ctx),
  };
  S.api = api;
  api.airdrop = S.airdrop.api; // [airdrop] test / debug hooks (window.__sniper.airdrop)
  api.skins = S.skins.test; // [skins] window.__sniper.skins: list / get / set / preview / stats / demo / kill
  // ---- go: take over the frame loop, lobby (or straight into a bot match with ?sniperauto=1)
  placeAt(me, arena.spawns[0]);
  equip(me, 'sniper');
  hud.setMode('🎯');
  let errs = 0;
  const safeUpdate = (dt) => { try { update(dt); } catch (e) { if (errs++ < 5) console.error('[sniper] update', e); } }; // never kill the campus frame loop
  ctx.mode = { name: 'sniper', update: safeUpdate, exit: () => exit(ctx) };
  const auto = opts.autostart ?? (q.get('sniperauto') === '1');
  const autoTrain = opts.training ?? (q.get('sniperauto') === 'training' || q.get('training') === '1');
  if (autoTrain) startMatch(S.cfg, { training: true }); else if (auto) startMatch(); else showLobby();
  api.buildMs = performance.now() - t0;
  window.__sniper = api;
  console.log(`[sniper] enter: arena ${arena.id}, ${world.campusCount} campus wall segments + ${world.coverCount} cover, build ${api.buildMs.toFixed(0)} ms`);
  return api;
}

export function exit(ctx) {
  if (!S) return null;
  const { scene, camera, renderer, player } = ctx;
  const s = S;
  S = null;
  try { s.net?.close(); } catch { /* closed */ }
  const preExit = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 };
  try { s.airdrop?.dispose(); } catch (e) { console.error('[sniper] airdrop dispose', e); } // [airdrop] boards, effects, materials, DOM, F9 listener
  try { s.training?.dispose(); s.training = null; } catch (e) { console.error('[sniper] training dispose', e); } // range marks, labels, panel
  try { s.skins?.dispose(); } catch (e) { console.error('[sniper] skins dispose', e); } // [skins] B listener, panel, materials, textures, effects
  s.soundPanel?.dispose(); // F7 listener, panel
  s.tune?.dispose();
  s.input.dispose();
  window.removeEventListener('resize', s.onResize);
  if (renderer.render === s.renderHook) renderer.render = s.prevRender; // else: the hook is inert (checks S)
  for (const a of s.actors) if (a.ragdoll) a.ragdoll.dispose();
  scene.remove(s.group);
  const geos = new Set(), mats = new Set();
  s.group.traverse((o) => { if (o.geometry) geos.add(o.geometry); if (o.material) [].concat(o.material).forEach((m) => mats.add(m)); });
  s.fx.dispose();
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  s.kit.dispose(); s.propMat.dispose();
  s.vm.dispose();
  s.hud.dispose();
  s.audio.close();
  for (const e of s.hiddenHud) e.classList.remove('hidden');
  for (const o of s.hiddenLife) o.visible = true;
  ctx.mode = null;
  const v = s.saved;
  player.teleport(v.x, v.z, v.y, v.yaw);
  player.pitch = v.pitch; player.fly = v.fly; player.noclip = v.noclip;
  camera.fov = v.fov; camera.updateProjectionMatrix();
  camera.position.set(v.x, v.y + 1.68, v.z); camera.rotation.set(v.pitch, v.yaw, 0);
  if (document.pointerLockElement) document.exitPointerLock?.();
  const info1 = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 };
  delete window.__sniper;
  const freed = { geometries: preExit.geometries - info1.geometries, textures: preExit.textures - info1.textures, programs: preExit.programs - info1.programs };
  window.__sniperLastExit = { before: s.info0, preExit, after: info1, freed, restored: { x: v.x, y: v.y, z: v.z, yaw: v.yaw } };
  console.log(`[sniper] exit: freed ${freed.geometries} geometries, ${freed.textures} textures, ${freed.programs} programs (renderer.info ${preExit.geometries} -> ${info1.geometries})`);
  return window.__sniperLastExit;
}
