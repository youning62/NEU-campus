// 校园卡丁车 Campus Kart — an original arcade kart-racing mode on the NEU campus.
//
//   enter(ctx)  builds everything lazily (track furniture, karts, items, HUD, audio) and takes over the frame loop's
//               player update (ctx.mode.update); the walking player's position / view are saved.
//   exit(ctx)   disposes every kart object (geometries, materials, textures, DOM, AudioContext) and restores the
//               walking player where it was. With the mode off nothing of this exists: no meshes, no colliders
//               (the kart never registers ctx.colliders; its track walls are its own), no per-frame cost.
// Switch: HUD menu (M) "模式 Mode", or the URL ?mode=kart. Options: ?autoaccel=1|0, ?kartseed=<n>, ?kartmute=1,
// ?kartcar=1..4|golf|patrol|trolley|shuttle (that vehicle, no select screen), ?kartitems=0 (placeholder item looks).
// Vehicles (v18i): the owner's four campus vehicles (vehicles.js, assets/glb/kart/). enter() loads them, then shows the
// 选车 select screen (select.js) over a showroom orbit of the start grid; the choice is saved (localStorage
// neu.kart.vehicle). The seven AI karts take the other three looks twice and the player's once more.
// Item models: the owner's ten item GLBs (itemModels.js, assets/glb/kart/items/) load alongside the vehicles: item
// boxes, carried / dropped items, HUD icons, coins (coins.js) and the corner cones.
// Simulation: fixed 60 Hz steps (deterministic with a seeded RNG); rendering interpolates nothing, the chase camera
// smooths. Gameplay numbers: raceConfig.ts. window.__kart exposes test / debug hooks while the mode is on; F9 opens
// the in-game debug panel (give any item, spawn test AI around you, live drift / item-tier / limits readout).
import * as THREE from 'three';
import TRACK from './track-test.js';
import { RACE } from './raceConfig.ts';
import { buildTrack, buildTrackVisuals, SURF } from './track.js';
import { buildArrows } from './arrows.js';
import { createKartState, placeKart, stepKart, collideKarts, addBoost, respawnKart, kartState, kartFlags, baseTopSpeed, resetContacts } from './kart.js';
import { DRIFT_TIERS, driftCancel } from './drift.js';
import { createItems, ITEM_IDS } from './items.js';
import { createCoins } from './coins.js';
import * as itemModels from './itemModels.js';
import { lagTier, rankCap, itemTier, tierInfo, itemFilters, columnWeights, rollFromColumn, bagCheck, ruleOf } from './odds.js';
import { createAI } from './ai.js';
import { createKartHUD, fmt } from './hud.js';
import { createKartAudio } from './audio.js';
import { createFX } from './fx.js';
import * as models from './models.js';
import { VEHICLES, vehicleIndex, loadVehicles, disposeVehicles, vehicleStats } from './vehicles.js';
import { createSelectUI } from './select.js';

export const MODE_NAME = '校园卡丁车 Campus Kart';
const H = 1 / 60;
const STORE_AUTO = 'neu.kart.autoaccel';
const STORE_CAR = 'neu.kart.vehicle';
const RACERS = [
  { name: '你 You', color: '#c8102e', driver: '#ffffff' },
  { name: '红隼 Kestrel', color: '#ff8a1e', driver: '#2b2b2b', skill: 0.97 },
  { name: '苍鹭 Heron', color: '#2f7de1', driver: '#f2f2f2', skill: 0.95 },
  { name: '雨燕 Swift', color: '#1fae6b', driver: '#ffe08a', skill: 0.96 },
  { name: '翠鸟 Kingfisher', color: '#14b8c8', driver: '#ff8a1e', skill: 0.93 },
  { name: '云雀 Lark', color: '#e0c21f', driver: '#3b2a7a', skill: 0.94 },
  { name: '游隼 Falcon', color: '#8a4fe0', driver: '#ffffff', skill: 0.98 },
  { name: '鸬鹚 Cormorant', color: '#3c3f46', driver: '#ff5a6e', skill: 0.92 },
];

// the materials the invincible_star glow tints; their own emission (lamps, signs) is remembered and restored when it ends
function kartMaterials(root) {
  const out = new Set();
  root.traverse((o) => { if (o.isMesh && o.material && o.material.emissive && !o.material.userData.noHalo) out.add(o.material); });
  for (const m of out) if (!m.userData.e0) { m.userData.e0 = m.emissive.clone(); m.userData.ei0 = m.emissiveIntensity; }
  return [...out];
}
/** the player's pick + the other three looks twice: each vehicle at most twice on the grid */
function lineup(p) { const o = VEHICLES.map((v, i) => i).filter((i) => i !== p); return [p, ...o, ...o, p]; }
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function loadAuto() {
  const q = new URLSearchParams(location.search);
  if (q.has('autoaccel')) return q.get('autoaccel') !== '0';
  try { return localStorage.getItem(STORE_AUTO) === '1'; } catch { return false; }
}
function saveAuto(v) { try { localStorage.setItem(STORE_AUTO, v ? '1' : '0'); } catch { /* file:// / private mode */ } }

let S = null; // the live session
export const isActive = () => !!S;

export async function enter(ctx, opts = {}) {
  if (S) return S.api;
  // the four vehicle GLBs (parsed once per session; a failure falls back to the placeholder karts) and, alongside, the
  // ten item GLBs (itemModels.js: never rejects; a file that fails leaves its item with the placeholder look)
  const itemsLoad = itemModels.loadItemModels({ off: new URLSearchParams(location.search).get('kartitems') === '0' || opts.itemModels === false });
  let vehOK = true;
  try { await loadVehicles(); } catch (e) { vehOK = false; console.error('[kart] vehicle models failed to load, using placeholders', e); }
  await itemsLoad;
  if (S) return S.api;
  const { scene, camera, renderer, player } = ctx;
  const info0 = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures };
  const saved = { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, pitch: player.pitch, fly: player.fly, noclip: player.noclip, fov: camera.fov };
  const t0 = performance.now();
  const group = new THREE.Group(); group.name = 'kart-mode'; group.userData.module = 'kart';
  const T = buildTrack(ctx, opts.track || TRACK);
  const vis = buildTrackVisuals(ctx, T, group);
  const arrows = buildArrows(T, group);
  const fx = createFX(group);
  const seed = +(new URLSearchParams(location.search).get('kartseed') || opts.seed || 20261230);

  const sim = {
    T, group, fx, models, itemModels, colliders: ctx.colliders, karts: [], raceOn: false, time: 0, startTime: 0, phase: 'countdown', cd: 0,
    settings: { autoAccel: loadAuto(), collisionMode: RACE.collision.mode }, rand: mulberry32(seed), itemCooldown: {}, itemActive: {},
    collStats: { contacts: 0, impulses: 0, maxJ: 0, maxDvl: 0, minKeep: 1 },
    log: { events: [], miniturbo: [], spins: 0, hits: {}, laps: 0, pads: 0, uses: {} },
    countdownAccel: false,
    raceTime: () => (sim.raceOn || sim.phase !== 'countdown' ? sim.time - sim.startTime : 0),
    emit: (type, k, data) => onEvent(type, k, data),
  };
  sim.items = createItems(sim);
  sim.coins = createCoins(sim);
  const cones = itemModels.placeCornerCones(T, group); // decoration outside the sharpest corners (no colliders)

  // ---- which vehicle: ?kartcar= (no select screen) > the saved pick > the first; then the grid lineup
  const qv = new URLSearchParams(location.search);
  const urlCar = vehicleIndex(qv.get('kartcar') ?? opts.vehicle);
  let savedCar = -1; try { savedCar = vehicleIndex(localStorage.getItem(STORE_CAR)); } catch { /* file:// / private mode */ }
  let carIdx = urlCar >= 0 ? urlCar : savedCar >= 0 ? savedCar : 0;
  const skipSelect = !vehOK || urlCar >= 0 || !!opts.skipSelect;
  const L0 = lineup(carIdx);

  // ---- karts + their models (models.js hooks; vehicles.js for the campus vehicles)
  const kartVis = [];
  function makeKartModel(i, vid) {
    const r = RACERS[i];
    const kart = models.createKartModel(r.color, { name: 'kart-model-' + i, vehicle: vehOK ? VEHICLES[vid].id : null, alwaysNear: i === 0 });
    const driver = kart.userData.seat ? models.createDriverModel(r.driver, { name: 'driver-' + i }) : null; // the vehicles have no separate driver
    if (driver) driver.position.copy(kart.userData.seat);
    return { kart, driver };
  }
  /** swap kart i's vehicle (select screen / lineup); the templates' geometry is shared, only per-kart parts are freed */
  function setKartVehicle(i, vid) {
    const v = kartVis[i];
    if (v.vid === vid) return;
    v.body.remove(v.kart); if (v.driver) v.body.remove(v.driver);
    if (v.kart.userData.dispose) v.kart.userData.dispose(); else models.disposeTree(v.kart);
    if (v.driver) models.disposeTree(v.driver);
    if (v.hull) { v.body.remove(v.hull); v.hull.userData.material.dispose(); v.hull = null; }
    const { kart, driver } = makeKartModel(i, vid);
    v.body.add(kart); if (driver) v.body.add(driver);
    Object.assign(v, { kart, driver, vid, mats: kartMaterials(kart), anim: kart.userData.anim || null });
  }
  RACERS.forEach((r, i) => {
    const k = createKartState(i, { name: r.name, color: r.color, isPlayer: i === 0, statMul: i === 0 ? 1 : RACE.ai.statBase + RACE.ai.statSkill * (r.skill ?? 0.95) });
    sim.karts.push(k);
    const root = new THREE.Group(); root.name = 'kart-' + i;
    const body = new THREE.Group(); root.add(body);
    const { kart, driver } = makeKartModel(i, L0[i]);
    body.add(kart); if (driver) body.add(driver);
    group.add(root);
    kartVis.push({ root, body, kart, driver, scale: 1, hull: null, shell: null, mats: kartMaterials(kart), anim: kart.userData.anim || null, vid: L0[i] });
  });
  sim.player = sim.karts[0];
  // drawn height of a kart (vehicle height x its shrink scale): the espresso / trophy float above it
  sim.kartHeight = (k) => { const v = kartVis[k.id]; return v ? (v.kart.userData.height || 1.1) * v.scale : 1.1; };
  const ais = sim.karts.map((k, i) => createAI(k, sim, { skill: RACERS[i].skill ?? 0.97 }));
  scene.add(group);

  // ---- HUD + audio
  const hud = createKartHUD(sim, { pause: onPause, results: onResults, debug: (a, id) => onDebug(a, id), debugText: () => debugText(), canChangeVehicle: vehOK, itemIcon: (t) => itemModels.itemIcon(t) });
  const selUI = createSelectUI(VEHICLES, { pick: (i) => pickCar(i), confirm: () => confirmCar(), jump: () => previewJump(), exit: () => exit(ctx) });
  const audio = createKartAudio({ mute: !!opts.mute || new URLSearchParams(location.search).get('kartmute') === '1' });
  sim.audio = audio;
  // HUD icons from the item models, rendered in the background with a temporary renderer (freed at once); until they
  // are ready (and if they fail) the HUD draws its own icons
  const iconsReady = itemModels.renderItemIcons().then((st) => {
    if (S && S.sim === sim) { hud.refreshIcons(); if (st.last && st.last.rendered) console.log(`[kart] item icons: ${st.last.rendered} rendered in ${st.last.ms} ms ${JSON.stringify(st.last.t)}`); }
    return st;
  });
  const hiddenHud = [];
  for (const id of ['loc', 'compass', 'crosshair', 'help', 'minimap']) { const e = document.getElementById(id); if (e && !e.classList.contains('hidden')) { e.classList.add('hidden'); hiddenHud.push(e); } }
  // people / cars of the life module would wander across the track: hidden while racing, restored on exit
  const hiddenLife = [];
  for (const o of scene.children) if (o.userData.module === 'life' && o.visible) { o.visible = false; hiddenLife.push(o); }

  // ---- input (keyboard + Gamepad API)
  const keys = new Set();
  const onKey = (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    audio.resume();
    if (e.type === 'keydown') {
      keys.add(e.code);
      if (sim.phase === 'select') { // 选车 select screen: ←/A →/D switch, Enter start, Space jump, Esc back to campus
        if (e.repeat && !['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') pickCar((carIdx + VEHICLES.length - 1) % VEHICLES.length);
        else if (e.code === 'ArrowRight' || e.code === 'KeyD') pickCar((carIdx + 1) % VEHICLES.length);
        else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); confirmCar(); }
        else if (e.code === 'Space') previewJump();
        else if (e.code === 'Escape' && !ctx.ui?.modalOpen) exit(ctx);
        return;
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && sim.phase !== 'results' && !ctx.ui?.modalOpen) setPaused(!S.paused);
      if (e.code === 'F9' && !e.repeat) { e.preventDefault(); hud.debugOpen(); } // (F9 is free in core and in the sniper mode)
    } else keys.delete(e.code);
  };
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); // capture: before hud.js sees Esc
  window.addEventListener('blur', onBlur);
  let padPausePrev = false;
  function readInput() {
    const kd = (...c) => c.some((x) => keys.has(x));
    const inp = { throttle: kd('KeyW', 'ArrowUp') ? 1 : 0, brake: kd('KeyS', 'ArrowDown') ? 1 : 0, steer: (kd('KeyD', 'ArrowRight') ? 1 : 0) - (kd('KeyA', 'ArrowLeft') ? 1 : 0), drift: kd('ShiftLeft', 'ShiftRight', 'Space'), item: kd('KeyE') /* no Ctrl: Ctrl+W closes the browser tab on Windows */, respawn: kd('KeyR') };
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
    if (gp) {
      const b = (i) => (gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0);
      const ax = gp.axes[0] || 0;
      if (Math.abs(ax) > 0.15) inp.steer = Math.sign(ax) * (Math.abs(ax) - 0.15) / 0.85;
      if (b(14)) inp.steer = -1; if (b(15)) inp.steer = 1;
      inp.throttle = Math.max(inp.throttle, b(7), b(0));
      inp.brake = Math.max(inp.brake, b(6), b(1));
      inp.drift = inp.drift || b(5) > 0.5 || b(2) > 0.5;
      inp.item = inp.item || b(4) > 0.5 || b(3) > 0.5;
      inp.respawn = inp.respawn || b(8) > 0.5;
      const pp = b(9) > 0.5; if (pp && !padPausePrev && sim.phase !== 'results') setPaused(!S.paused); padPausePrev = pp;
    }
    return inp;
  }

  // ---- race control
  function resetRace() {
    sim.items.reset(); sim.coins.reset(); // (every kart's coin count goes back to 0 with its fresh state below)
    sim.results = null; sim.itemCooldown = {}; sim.itemActive = {}; resetContacts(); padCool.clear();
    sim.time = 0; sim.raceOn = false; sim.phase = 'countdown'; sim.cd = 3.6; sim.startTime = 0; sim.countdownAccel = false;
    sim.karts.forEach((k, i) => {
      const fresh = createKartState(i, { name: k.name, color: k.color, isPlayer: k.isPlayer, statMul: k.statMul });
      for (const key of Object.keys(k)) delete k[key];
      Object.assign(k, fresh);
    });
    // grid order: the player starts at the back half (genre convention), AI ahead
    const order = [5, 0, 1, 2, 3, 4, 6, 7];
    sim.karts.forEach((k, i) => { const g = T.gridSlot(order[i]); placeKart(k, T, g.s, g.off); k.progress = g.s; });
    S.firstPress = null; S.lastCdShown = null; S.resultsT = 0; S.camInit = false;
    ranking();
    hud.hideResults(); hud.countdown('');
    S.autopilot = !!S.forceAutopilot;
  }
  // ---- 选车 select screen: the showroom orbits the player's vehicle on the grid (the others hidden meanwhile)
  function enterSelect() {
    if (!vehOK) return;
    sim.phase = 'select'; S.selT = 0; S.padSel = { x: 0, a: false, b: false, t: 0 };
    hud.countdown(''); hud.show(false); selUI.show(carIdx);
    kartVis.forEach((v, i) => { v.root.visible = i === 0; });
  }
  function pickCar(i) {
    if (!(i >= 0 && i < VEHICLES.length)) return carIdx;
    if (i !== carIdx) { carIdx = i; setKartVehicle(0, i); }
    selUI.set(i);
    return carIdx;
  }
  function confirmCar() {
    if (sim.phase !== 'select') return false;
    try { localStorage.setItem(STORE_CAR, VEHICLES[carIdx].id); } catch { /* file:// / private mode: this visit only */ }
    const L = lineup(carIdx);
    for (let i = 0; i < kartVis.length; i++) setKartVehicle(i, L[i]);
    if (kartVis[0].anim) kartVis[0].anim.reset(); // a showroom jump still playing ends here
    selUI.hide(); hud.show(true);
    kartVis.forEach((v) => { v.root.visible = true; });
    resetRace();
    return true;
  }
  function previewJump() { const a = kartVis[0].anim; if (a && sim.phase === 'select') a.preview(); }
  function ranking() {
    const sorted = [...sim.karts].sort((a, b) => (a.finished && b.finished ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : b.progress - a.progress));
    sorted.forEach((k, i) => (k.rank = i + 1));
    return sorted;
  }
  function setPaused(p) {
    S.paused = p; hud.showPause(p);
    if (p) document.exitPointerLock?.();
  }
  function onPause(a) {
    if (a === 'resume') setPaused(false);
    else if (a === 'auto') { sim.settings.autoAccel = !sim.settings.autoAccel; saveAuto(sim.settings.autoAccel); hud.showPause(true); ctx.ui?.toast?.('自动加速 Auto-accelerate: ' + (sim.settings.autoAccel ? '开 ON' : '关 OFF')); }
    else if (a === 'restart') { setPaused(false); resetRace(); }
    else if (a === 'vehicle') { setPaused(false); resetRace(); enterSelect(); }
    else if (a === 'exit') exit(ctx);
  }
  function onResults(a) { if (a === 'again') resetRace(); else if (a === 'vehicle') { resetRace(); enterSelect(); } else exit(ctx); }
  function onDebug(a, id) {
    const pl = sim.player;
    if (a === 'give') { sim.items.give(pl, id); ctx.ui?.toast?.('调试 Debug: ' + id); }
    else if (a === 'spawn') spawnTestAI();
    else if (a === 'collision') { sim.settings.collisionMode = sim.settings.collisionMode === 'soft_bump' ? 'passthrough' : 'soft_bump'; resetContacts(); ctx.ui?.toast?.('碰撞 Collision: ' + sim.settings.collisionMode); }
  }
  /** debug: put three AI karts right around the player (two alongside ahead, one behind) and let them drive */
  function spawnTestAI(ids = [1, 2, 3]) {
    const pl = sim.player, slots = [[7, -2.6], [7, 2.6], [-7, 0]];
    ids.forEach((id, i) => {
      const k = sim.karts[id], [ds, off] = slots[i % slots.length];
      k.spin = 0; k.blink = 0; k.missile = 0; k.star = 0; k.ghost = 0;
      placeKart(k, T, pl.s + ds, Math.max(-T.half + 1, Math.min(T.half - 1, pl.off + off))); k.speed = Math.max(0, pl.speed); k.lap = pl.lap;
      k.progress = pl.progress + ds; k.lastCp = pl.lastCp; k.nextCp = pl.nextCp;
    });
    if (S.frozen === true) S.frozen = new Set([1, 2, 3, 4, 5, 6, 7].filter((i) => !ids.includes(i)));
    else if (S.frozen) for (const i of ids) S.frozen.delete(i);
    ranking();
  }
  function debugText() {
    const k = sim.player, n = sim.karts.length, ti = tierInfo(k, sim), lim = itemFilters(sim, k), bag = bagCheck(k, sim, -1, false);
    const tm = [['spin', k.spin], ['blink', k.blink], ['star', k.star], ['missile', k.missile], ['shrink', k.shrink], ['ink', k.ink], ['golden', k.golden], ['shield', k.shield], ['boost', k.boost]].filter((x) => x[1] > 0).map(([a, b]) => `${a} ${b.toFixed(1)}s`).join('  ');
    const short = (id) => id.replace('global_', '').replace('autopilot_', '').replace('leader_', '').replace('invincible_', '').replace('golden_', 'gold_');
    const capped = ITEM_IDS.filter((id) => Number.isFinite(ruleOf(id).maxOnMap));
    const cdIds = ITEM_IDS.filter((id) => ruleOf(id).cooldown > 0);
    const why = (id) => lim.reasons[id].map((r) => (r === 'grace' ? `grace ${lim.graceLeft[id].toFixed(1)}s` : r === 'cooldown' ? `cooldown ${lim.cooldowns[id].toFixed(1)}s` : r)).join('+');
    const rows = Object.entries(k.bag ? k.bag.picks : {}).filter(([, r]) => r.lap === k.lap).map(([row, r]) => `row${row} ${r.n}/${RACE.odds.bagging.rowRepeat}`).join(' ');
    const lr = k.lastRoll;
    return [
      `drift   ${k.dstate}  charge ${k.driftCharge.toFixed(2)}  tier ${k.driftTier}${k.drifting ? `  into ${k.driftInto >= 0 ? '+' : ''}${k.driftInto.toFixed(2)}` : ''}`,
      `speed   ${k.speed.toFixed(1)} m/s (${(k.speed * 3.6).toFixed(0)} km/h)  top ${baseTopSpeed(k).toFixed(1)} +${(Math.max(k.boostPct, k.star > 0 ? RACE.items.invincible_star.pct : 0) * 100).toFixed(0)}%`,
      `state   ${kartFlags(k).join(' + ')}`,
      `timers  ${tm || '-'}`,
      `item    ${k.item ? k.item.type + (k.item.count > 1 ? ' x' + k.item.count : '') : k.rolling > 0 ? 'rolling…' : '-'}${k.item2 ? ' | slot2 ' + k.item2.type : k.item && k.rolling > 0 ? ' | slot2 rolling…' : ''}   race ${lim.t.toFixed(1)} s`,
      `coins   ${k.coins || 0} / ${RACE.coins.max}  (+${(Math.min(RACE.coins.max, k.coins || 0) * RACE.coins.speedPerCoin * 100).toFixed(1)} % top speed)`,
      `odds    lagSeconds ${ti.lag.toFixed(2)}${ti.openArea ? ' (open area)' : ''}  distTier D${ti.distTier}  rankCap D${ti.rankCap} (rank ${k.rank}/${n})${ti.openArea ? `  areaCap D${ti.areaCap}` : ''}  -> D${ti.tier}`,
      `  off      ${ITEM_IDS.filter((id) => lim.disabled.has(id)).map((id) => `${short(id)} (${why(id)})`).join(', ') || '-'}`,
      `  bagging  ${bag.leader ? 'rank 1 exempt' : `speed ${(bag.pct * 100).toFixed(0)}% drop ${(bag.drop * 100).toFixed(0)}%${bag.exempt ? ` (exempt: ${bag.exempt})` : ''}`}  ${rows || 'no row picks this lap'}`,
      `  cooldown ${cdIds.map((id) => `${short(id)} ${lim.cooldowns[id] ? lim.cooldowns[id].toFixed(1) + 's' : '-'}`).join('  ')}`,
      `  on map   ${capped.map((id) => `${short(id)} ${lim.counts[id]}/${ruleOf(id).maxOnMap}`).join('  ')}`,
      `  last     ${lr ? `D${lr.tier} -> ${lr.item}${lr.bagged ? ` (bagging: ${lr.bagged})` : ''} at ${lr.t.toFixed(1)} s` : '-'}`,
      `collision ${sim.settings.collisionMode}`,
    ].join('\n');
  }

  function onEvent(type, k, d) {
    const L = sim.log;
    if (type === 'coin') L.coins = (L.coins || 0) + 1; // (counted only: pickups would crowd the event log)
    else if (L.events.length < 400) L.events.push([+sim.time.toFixed(3), type, k ? k.id : -1, d && (d.tier ?? d.type ?? d.what ?? d.src ?? '')]);
    const me = k === sim.player, near = k && Math.hypot(k.x - sim.player.x, k.z - sim.player.z) < 25;
    switch (type) {
      case 'hop': if (me) audio.hop(); break;
      case 'drifttier': if (me) audio.tier(d.tier); break;
      case 'miniturbo': L.miniturbo.push({ kart: k.id, tier: d.tier, time: d.time, pct: d.pct, t: sim.time }); if (me) audio.miniturbo(d.tier); break;
      case 'boost': case 'goldenpulse': if (me) audio.boost(); break;
      case 'spin': L.spins++; if (me) { audio.hit(); hud.banner('打滑! Spun out!'); } else if (near) audio.bump(4); break;
      case 'hit': L.hits[d.what] = (L.hits[d.what] || 0) + 1; sim.coins.lose(k); break; // a hit costs coins
      case 'coin': if (me) audio.coin(d.value); break;
      case 'coinlost': if (me) audio.coinLose(); break;
      case 'blocked': case 'shield': L.blocked = (L.blocked || 0) + 1; if (me || near) audio.shield(); if (me) hud.banner('护盾挡下 Blocked!'); break;
      case 'use': L.uses[d.type] = (L.uses[d.type] || 0) + 1; if (me) (d.type === 'slip_trap' ? audio.drop() : audio.fire()); break;
      case 'pickup': if (me) audio.pickup(); break;
      case 'gotItem': if (me) audio.got(); break;
      case 'pad': L.pads++; if (me) audio.pad(); break;
      case 'bump': case 'kartbump': if (me) audio.bump(d.v); break;
      case 'shieldon': if (me) audio.shield(); break;
      case 'inked': if (me) { audio.ink(); hud.banner('墨汁! Ink!'); } break;
      case 'lightning': hud.flash(); audio.thunder(); if (me) hud.banner('雷暴! Thunderstorm!'); break;
      case 'shrink': sim.coins.lose(k); if (me) { audio.shrink(); hud.banner('被雷击 Struck · 缩小 Shrunk'); } break;
      case 'star': if (me) { audio.halo(); hud.banner('冠军奖杯! Trophy!'); } break;
      case 'missile': if (me) { audio.rocket(); hud.banner('自动巡航! Cruise Rocket!'); } break;
      case 'golden': if (me) { audio.golden(); hud.banner('黄金浓缩咖啡! Golden Espresso!'); } break;
      case 'bombfly': if (sim.karts[d.target] === sim.player) hud.banner('无人机来袭! Drone incoming!'); break;
      case 'bombblast': audio.blast(); break;
      case 'respawn': if (me) hud.banner('复位 Respawned'); break;
      case 'lap':
        L.laps++;
        if (me && k.lap < T.laps) { audio.lap(); hud.banner(k.lap === T.laps - 1 ? '最后一圈! Final lap!' : `第 ${k.lap + 1} 圈 Lap ${k.lap + 1}`); }
        break;
      case 'finish': if (me) { audio.finish(); hud.banner(`完成! Finished · 第 ${k.rank} 名`, 3); S.autopilot = true; } break;
    }
  }

  // ---- one fixed simulation step
  const padCool = new Map();
  function step(h) {
    if (sim.phase === 'select') return; // the race waits for the select screen
    sim.time += h;
    const pl = sim.player;
    if (sim.phase === 'countdown') {
      sim.cd -= h;
      const inp = S.testInput || readInput();
      if (inp.throttle > 0 && S.firstPress === null) S.firstPress = sim.cd;
      if (inp.throttle <= 0 && sim.cd > 1.6) S.firstPress = null; // released again early: no penalty
      const shown = sim.cd > 3 ? '' : sim.cd > 2 ? '3' : sim.cd > 1 ? '2' : sim.cd > 0 ? '1' : '';
      if (shown !== S.lastCdShown) { S.lastCdShown = shown; if (shown) { hud.countdown(shown); audio.beep(false); } }
      sim.countdownAccel = sim.cd < 0.6; // AI rev up just before GO
      if (sim.cd <= 0) {
        sim.phase = 'race'; sim.raceOn = true; sim.startTime = sim.time;
        hud.countdown('GO!'); audio.beep(true); setTimeout(() => S && S.hud === hud && sim.phase !== 'countdown' && hud.countdown(''), 700);
        for (const k of sim.karts) k.lapStart = sim.time;
        // start boost: accelerator pressed in the window ~0.25-0.95 s before GO; held from the very start stalls
        const fp = S.firstPress;
        const SB = RACE.boosts.start, AB = RACE.boosts.aiStart;
        if (fp !== null && fp <= SB.windowEarly && fp >= SB.windowLate) { addBoost(pl, SB.pct, SB.time, sim, 'start'); hud.banner('起步加速! Rocket start!'); audio.boost(); sim.log.startBoost = true; }
        else if (fp !== null && fp > SB.stallAt) { pl.lock = SB.stallLock; hud.banner('起步过早 Too early!'); sim.log.startStall = true; }
        sim.karts.forEach((k, i) => { if (i && sim.rand() < AB.chance) addBoost(k, AB.pct, AB.time, sim, 'start'); });
      }
      return;
    }
    // inputs
    for (let i = 0; i < sim.karts.length; i++) {
      const k = sim.karts[i];
      let inp;
      if (i > 0 && S.frozen && (S.frozen === true || S.frozen.has(i))) continue; // tests: AI parked
      if (i === 0 && !S.autopilot) {
        inp = S.testInput ? { ...S.testInput } : readInput();
        if (S.steerAssist) inp.steer = ais[0].drive(h).steer; // tests: AI steering, throttle/brake from the input
        if (sim.settings.autoAccel && !(inp.brake > 0)) inp.throttle = 1; // auto-accelerate: S still brakes / reverses
      } else inp = S.kartInput && S.kartInput[i] ? { throttle: 0, brake: 0, steer: 0, drift: false, item: false, ...S.kartInput[i] } : ais[i].drive(h);
      // rubber band (AI only): faster when behind the player, a little slower when far ahead
      if (i > 0) { const A = RACE.ai, gap = pl.progress - k.progress; k.rubber = gap > 0 ? 1 + Math.min(A.rubberBehindMax, gap * A.rubberBehindPerM) : 1 - Math.min(A.rubberAheadMax, -gap * A.rubberAheadPerM); }
      if (inp.item && !k.useHeld) sim.items.press(k);
      else if (!inp.item && k.useHeld) sim.items.release(k);
      k.useHeld = !!inp.item;
      stepKart(k, inp, h, sim);
      // boost pads (a boost: clears ink too)
      if (k.onGround && k.missile <= 0 && !S.noPads) for (const [pi, p] of T.boostPads.entries()) {
        const ds = ((k.s - p.s0) % T.L + T.L) % T.L;
        const key = k.id * 16 + pi, PB = RACE.boosts.pad;
        if (ds <= p.s1 - p.s0 && k.off >= p.o0 - 0.4 && k.off <= p.o1 + 0.4) { if (!(padCool.get(key) > sim.time)) { addBoost(k, PB.pct, PB.time, sim, 'pad'); padCool.set(key, sim.time + PB.cooldown); onEvent('pad', k, {}); } }
      }
      emitKartFX(k);
    }
    collideKarts(sim.karts, sim);
    sim.items.step(h);
    sim.coins.step(h);
    fx.step(h);
    ranking();
    // finish: results once the player is done (+ a few seconds, or when everyone is in)
    if (pl.finished) {
      S.resultsT += h;
      if (sim.phase !== 'results' && (S.resultsT > 4 || sim.karts.every((k) => k.finished))) { sim.phase = 'results'; showResults(); }
    }
  }
  let fxTick = 0;
  function emitKartFX(k) {
    fxTick++;
    const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw);
    const dP = Math.hypot(k.x - sim.player.x, k.z - sim.player.z);
    if (dP >= 70) return;
    if (k.drifting && k.onGround) {
      // below tier 1: light white smoke only; tiers 1..3: blue / orange / pink sparks, bigger and denser per tier
      const tier = k.driftTier, col = DRIFT_TIERS[tier].color;
      for (const sd of [-1, 1]) {
        const wx = k.x + rx * sd * 0.75 - fx_ * 0.85, wz = k.z + rz * sd * 0.75 - fz_ * 0.85;
        if (col) fx.sparks(wx, k.y, wz, col, -fx_ - rx * k.driftDir * 0.6, -fz_ - rz * k.driftDir * 0.6, tier, [0, 1, 1.4, 1.8][tier]);
        else if (k === sim.player ? (fxTick + sd) % 3 === 0 : dP < 30 && (fxTick + sd) % 9 === 0) fx.smoke(wx, k.y, wz, '#ffffff', -fx_ * k.speed * 0.15, -fz_ * k.speed * 0.15); // (AI: lighter + near only: fill-rate)
        if (col && (fxTick + sd) % 6 === 0 && (k === sim.player || fxTick % 12 === 0)) fx.smoke(wx, k.y, wz, '#dcdcdc', -fx_ * k.speed * 0.2, -fz_ * k.speed * 0.2);
      }
    } else if (!k.onTrack && Math.abs(k.speed) > 5 && k.onGround && fxTick % 3 === 0) {
      fx.smoke(k.x - fx_ * 0.9, k.y, k.z - fz_ * 0.9, k.surface === SURF.MULCH ? '#7a5a3c' : k.surface === SURF.PAVED ? '#bdbdbd' : '#8b9a5a', -fx_ * 2, -fz_ * 2);
    }
    if (k.missile > 0) fx.flame(k.x - fx_ * 2.0, k.y + 0.9, k.z - fz_ * 2.0, -fx_, -fz_, 1.6);
    else if (k.boost > 0) {
      const ex = k.x - fx_ * 1.45 + rx * 0.32, ez = k.z - fz_ * 1.45 + rz * 0.32;
      fx.flame(ex, k.y + k.hopY + 0.42, ez, -fx_, -fz_, 0.7 + 0.8 * k.boostPct);
    }
    if (k.star > 0 && fxTick % 2 === 0) { const a = fxTick * 0.7; fx.sparks(k.x + Math.cos(a) * 0.9, k.y + 0.5, k.z + Math.sin(a) * 0.9, '#' + new THREE.Color().setHSL((visTime * 1.5 + a * 0.05) % 1, 1, 0.6).getHexString(), 0, 0, 1, 0.8); }
    if (k.spin > 0 && fxTick % 2 === 0) fx.smoke(k.x, k.y, k.z, '#eeeeee', 0, 0);
  }
  function showResults() {
    const elapsed = sim.time - sim.startTime;
    const rows = ranking().map((k) => {
      let time;
      if (k.finished) time = fmt(k.finishTime - sim.startTime);
      else { const v = Math.max(5, k.progress / Math.max(1, elapsed)); time = '~' + fmt(elapsed + (T.laps * T.L - k.progress) / v); }
      return { rank: k.rank, name: k.name, color: k.color, isPlayer: k.isPlayer, time, best: k.lapTimes.length ? fmt(Math.min(...k.lapTimes)) : '' };
    });
    sim.results = rows;
    hud.showResults(rows);
    document.exitPointerLock?.();
  }

  // ---- per rendered frame
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), _v = new THREE.Vector3(), _l = new THREE.Vector3();
  let acc = 0, shake = 0, visTime = 0;
  function render(dt) {
    visTime += dt;
    const pl = sim.player;
    const selecting = sim.phase === 'select';
    if (selecting) { S.selT += dt; pl.steer = Math.sin(S.selT * 1.1) * 0.85; } // showroom: the front wheels show the steering
    sim.karts.forEach((k, i) => {
      const v = kartVis[i];
      // the root only ever yaws (contacts never roll or pitch a kart); the body carries the cosmetic angles.
      // A campus vehicle lifts its own body with its Jump clip while it hops (anim.hopOffset = 0 then)
      v.root.position.set(k.x, k.y + (v.anim ? v.anim.hopOffset(k) : k.hopY), k.z);
      v.root.rotation.set(0, k.yaw, 0);
      const want = k.shrink > 0 ? (k.shrink < 0.4 ? 1 - (1 - RACE.items.global_lightning.scale) * (k.shrink / 0.4) : RACE.items.global_lightning.scale) : 1;
      v.scale += (want - v.scale) * (1 - Math.exp(-dt * 10)); v.root.scale.setScalar(v.scale);
      const lean = THREE.MathUtils.clamp(-k.steer * Math.min(1, Math.abs(k.speed) / 20) * 0.06, -0.1, 0.1) + k.driftRoll;
      v.body.rotation.set(THREE.MathUtils.clamp(k.onGround ? 0 : k.vy * 0.03, -0.25, 0.25), k.driftVis + k.spinAngle, lean);
      v.root.visible = (!selecting || i === 0) && !((k.ghost > 0 && Math.floor(visTime * 12) % 2 === 0) || (k.blink > 0 && Math.floor(visTime * 16) % 2 === 0));
      if (v.anim) v.anim.update(dt, k, camera.position); // rig: jump clip, steering pivots, wheel spin, near / far model
      if (v.kart.userData.pennant) v.kart.userData.pennant.visible = !selecting; // the showroom shows the vehicle alone
      // invincible_star (冠军奖杯 Trophy, the model floats above the kart: items.js): cycling emissive body + glowing outline
      if (k.star > 0 && !v.hull) { v.hull = models.createOutlineHull(v.kart); v.body.add(v.hull); }
      if (v.hull) {
        v.hull.visible = k.star > 0;
        const hue = (visTime * 1.6 + i * 0.1) % 1;
        if (k.star > 0) v.hull.userData.material.color.setHSL(hue, 1, 0.6);
        if (k.star > 0) { v.haloOn = true; for (const m of v.mats) { m.emissive.setHSL((hue + 0.5) % 1, 1, 0.5); m.emissiveIntensity = 0.55 + 0.35 * Math.sin(visTime * 18); } }
        else if (v.haloOn) { v.haloOn = false; for (const m of v.mats) { m.emissive.copy(m.userData.e0); m.emissiveIntensity = m.userData.ei0; } } // lamps and signs glow again
      }
      // 自动巡航 Cruise Rocket: the kart is swapped for the rocket shell
      if (k.missile > 0 && !v.shell) { v.shell = models.createRocketShellModel('#dfe6ee', { name: 'rocket-' + i }); v.root.add(v.shell); }
      if (v.shell) { v.shell.visible = k.missile > 0; v.body.visible = !(k.missile > 0); if (k.missile > 0) v.shell.rotation.z = Math.sin(visTime * 3) * 0.05; }
    });
    // drone beeps (faster while it hovers)
    const bomb = sim.items.projectiles.find((p) => p.type === 'leader_bomb');
    if (bomb) { S.beepT -= dt; if (S.beepT <= 0) { audio.droneBeep(bomb.phase === 'hover'); S.beepT = bomb.phase === 'hover' ? 0.12 : 0.4; } }
    sim.items.render(visTime);
    sim.coins.render(visTime);
    arrows.update(visTime);
    if (vis.boostTex) vis.boostTex.offset.y = (visTime * 1.6) % 1;
    // chase camera with speed FOV; taller vehicles get a higher, longer view so the road shows over the roof
    const fx_ = -Math.sin(pl.yaw + pl.driftVis * 0.35), fz_ = -Math.cos(pl.yaw + pl.driftVis * 0.35);
    const vh = kartVis[0].kart.userData.height || 1.1, ex = Math.max(0, vh - 1.1);
    const sp = Math.abs(pl.speed), dist = 5.4 + sp * 0.05 + ex * 1.3;
    _v.set(pl.x - fx_ * dist, pl.y + 2.1 + sp * 0.012 + ex * 1.15, pl.z - fz_ * dist);
    // keep the camera above the ground it is over
    _v.y = Math.max(_v.y, T.heightAt(_v.x, _v.z) + 0.8);
    _l.set(pl.x + fx_ * 3.2, pl.y + 0.9 + ex * 0.35, pl.z + fz_ * 3.2);
    if (selecting) { // 选车 showroom: a slow orbit round the player's vehicle
      const ang = pl.yaw + 0.85 + S.selT * 0.3, R = 4.5 + vh;
      _l.set(pl.x, pl.y + vh * 0.45 - 0.6, pl.z); // aim below the vehicle: it sits in the upper half, clear of the cards
      _v.set(pl.x - Math.sin(ang) * R, pl.y + 1.1 + vh * 0.42, pl.z - Math.cos(ang) * R);
      S.camInit = false;
    }
    const a = S.camInit ? 1 - Math.exp(-dt * 7) : 1; S.camInit = !selecting;
    camPos.lerp(_v, a); camLook.lerp(_l, a);
    if (pl.bumpT > 0.2) shake = 0.25; shake *= Math.exp(-dt * 8);
    camera.position.copy(camPos); camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake;
    camera.lookAt(camLook);
    // FOV: speed + boost, eased; a mini-turbo widens it at once by fovKickDeg (pl.kick decays in kart.js)
    const C = RACE.camera;
    const fovT = C.fovBase + Math.min(1, sp / 26) * C.fovSpeed + (pl.boost > 0 || pl.missile > 0 ? C.fovBoost : 0);
    S.fovS = S.fovS === undefined ? fovT : S.fovS + (fovT - S.fovS) * (1 - Math.exp(-dt * C.fovLerp));
    let fov = selecting ? 50 : S.fovS + pl.kick * RACE.drift.fovKickDeg;
    if (S.camOverride) { const o = S.camOverride; camera.position.set(...o.pos); camera.up.set(...(o.up || [0, 1, 0])); camera.lookAt(...o.look); camera.up.set(0, 1, 0); if (o.fov) fov = o.fov; }
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // the rest of the campus (far culling, life LOD, shadow focus, minimap) follows the kart via the player
    player.pos.set(pl.x, pl.y, pl.z);
    _v.set(0, 0, -1).applyQuaternion(camera.quaternion);
    player.yaw = Math.atan2(-_v.x, -_v.z); player.pitch = 0;
    fx.upload(camera, renderer);
    hud.update(dt);
    audio.update(pl.speed, selecting ? 0 : S.testInput ? S.testInput.throttle : (keys.has('KeyW') || keys.has('ArrowUp') || sim.settings.autoAccel ? 1 : 0), pl.boost > 0, pl.drifting && pl.onGround, pl.driftTier, { star: pl.star > 0, missile: pl.missile > 0 });
  }
  function selectPad(dt) { // gamepad on the select screen: d-pad / stick switch, A start, X jump, B back
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find((g) => g && g.connected) : null;
    if (!gp) return;
    const P = S.padSel, b = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
    const x = b(14) ? -1 : b(15) ? 1 : Math.abs(gp.axes[0] || 0) > 0.5 ? Math.sign(gp.axes[0]) : 0;
    P.t -= dt;
    if (x && (x !== P.x || P.t <= 0)) { pickCar((carIdx + (x > 0 ? 1 : VEHICLES.length - 1)) % VEHICLES.length); P.t = x !== P.x ? 0.45 : 0.22; }
    P.x = x;
    const a = b(0) || b(9), xb = b(2), bb = b(1);
    if (a && !P.a) confirmCar(); else if (xb && !P.b) previewJump(); else if (bb && !P.bb) exit(ctx);
    P.a = a; P.b = xb; P.bb = bb;
  }
  function update(dt) {
    if (sim.phase === 'select' && !ctx.ui?.modalOpen) selectPad(dt);
    if (!S) return; // the pad's B left the mode
    if (!S.manual && !S.paused && !ctx.ui?.modalOpen) {
      acc += Math.min(dt, 0.1);
      let n = 0;
      while (acc >= H && n < 6) { step(H); acc -= H; n++; }
      if (n === 6) acc = 0;
    }
    render(dt);
  }

  S = { ctx, group, T, sim, hud, audio, ais, kartVis, saved, info0, keys, onKey, onBlur, hiddenHud, hiddenLife, arrows, selUI, paused: false, manual: false, testInput: null, autopilot: false, forceAutopilot: false, firstPress: null, beepT: 0, selT: 0, padSel: { x: 0, a: false, b: false, bb: false, t: 0 } };
  resetRace();
  if (!skipSelect) enterSelect();
  ctx.mode = { name: 'kart', update, exit: () => exit(ctx) };

  // ---- test / debug hooks
  const api = {
    sim, T,
    buildMs: performance.now() - t0,
    manual(on = true) { S.manual = on; },
    step(n = 1) { for (let i = 0; i < n; i++) step(H); },
    setInput(inp) { S.testInput = inp ? { throttle: 0, brake: 0, steer: 0, drift: false, item: false, ...inp } : null; },
    autopilot(on = true) { S.autopilot = on; S.forceAutopilot = on; },
    skipCountdown() { if (sim.phase === 'select') confirmCar(); if (sim.phase === 'countdown') { sim.cd = 0.0001; step(H); } },
    /** v18i vehicles: the select screen and the rigs */
    vehicles: {
      list: VEHICLES.map((v) => v.id),
      get current() { return VEHICLES[carIdx].id; },
      get selecting() { return sim.phase === 'select'; },
      loaded: vehOK,
      pick: (i) => pickCar(typeof i === 'number' ? i : vehicleIndex(i)),
      confirm: () => confirmCar(),
      select() { resetRace(); enterSelect(); },
      jump: (holdAt) => { const a = kartVis[0].anim; if (a) a.preview(holdAt); }, // holdAt (s): freeze the pose there (screenshots)
      stats: () => vehicleStats(),
      lineup: () => kartVis.map((v) => VEHICLES[v.vid]?.id || null),
      lod: () => kartVis.map((v) => (v.anim ? (v.anim.near ? 'near' : 'far') : 'placeholder')),
      anim: (idx = 0) => (kartVis[idx].anim ? { phase: kartVis[idx].anim.phase, clip: kartVis[idx].anim.clipTime(), near: kartVis[idx].anim.near } : null),
      height: (idx = 0) => kartVis[idx].kart.userData.height || null,
    },
    give(type, idx = 0) { sim.items.give(sim.karts[idx], type); },
    use(idx = 0) { const k = sim.karts[idx]; const r = sim.items.press(k); sim.items.release(k); return r; },
    press(idx = 0) { return sim.items.press(sim.karts[idx]); },
    release(idx = 0) { return sim.items.release(sim.karts[idx]); },
    place(idx, s, off = 0, speed = 0) {
      const k = sim.karts[idx]; placeKart(k, T, s, off); k.speed = speed;
      const sm = ((s % T.L) + T.L) % T.L, cps = T.checkpoints; let c = 0; for (let i = 0; i < cps.length; i++) if (cps[i] <= sm) c = i;
      k.lastCp = c; k.nextCp = (c + 1) % cps.length; k.progress = k.lap * T.L + sm;
      if (idx === 0) S.camInit = false;
    },
    /** tests: clear every status / item / drift state of a kart */
    resetStatus(idx = 0) {
      const k = sim.karts[idx];
      Object.assign(k, { spin: 0, spinAngle: 0, blink: 0, ghost: 0, lock: 0, shield: 0, star: 0, missile: 0, shrink: 0, ink: 0, inkFade: 0, golden: 0, trailing: false, item: null, item2: null, rolling: 0, rollPending: null, boosts: [], boost: 0, boostPct: 0, kick: 0, yawRate: 0, vl: 0, stuck: 0, useHeld: false, coins: 0 });
      driftCancel(k); k.driftKeyPrev = false; k.lastDirAge = 9;
    },
    steerAssist(on = true) { S.steerAssist = on; },
    /** tests: scripted input for an AI kart (null = back to its AI) */
    setKartInput(idx, inp) { S.kartInput = S.kartInput || {}; if (inp) S.kartInput[idx] = inp; else delete S.kartInput[idx]; },
    collStats() { return { ...sim.collStats }; },
    rank: () => ranking().map((k) => k.id),
    /** tests: item boxes + boost pads + coins on / off; clearItems drops projectiles, traps, cooldowns and active windows */
    hazards(on = true) { S.noPads = !on; for (const b of sim.items.boxes) { b.active = on; b.t = on ? 0 : 1e9; } sim.coins.setOn(on); },
    /** coins (coins.js): the pickups, a kart's count, give / lose (tests) */
    coins: {
      list: () => sim.coins.list.map((c) => ({ kind: c.kind, value: c.value, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), active: c.active })),
      count: (idx = 0) => sim.karts[idx].coins || 0,
      give: (n, idx = 0) => sim.coins.give(sim.karts[idx], n),
      lose: (idx = 0, n) => sim.coins.lose(sim.karts[idx], n),
      stats: () => ({ ...sim.coins.stats, spills: sim.coins.spills.length, active: sim.coins.list.filter((c) => c.active).length }),
    },
    /** the item models (itemModels.js): templates, HUD icons, which looks are models, instances drawn, corner cones */
    itemModels: {
      stats: () => itemModels.itemModelStats(),
      icons: () => itemModels.itemIconStats().keys,
      iconsReady: () => iconsReady.then(() => itemModels.itemIconStats()),
      icon: (key) => { const c = itemModels.itemIcon(key); return c ? c.toDataURL('image/png') : null; },
      looks: () => sim.items.looks(),
      drawn: () => sim.items.drawn(),
      cones: () => (cones ? { count: cones.count, spots: cones.spots } : null),
    },
    clearItems() { const on = !S.noPads; sim.items.reset(); sim.itemCooldown = {}; sim.itemActive = {}; if (!on) for (const b of sim.items.boxes) { b.active = false; b.t = 1e9; } },
    resetCollStats() { Object.assign(sim.collStats, { contacts: 0, impulses: 0, maxJ: 0, maxDvl: 0, minKeep: 1 }); },
    vis(idx = 0) { const v = kartVis[idx]; return { root: v.root.rotation.toArray().slice(0, 3), body: v.body.rotation.toArray().slice(0, 3), scale: v.root.scale.x, y: v.root.position.y, hull: !!(v.hull && v.hull.visible), shell: !!(v.shell && v.shell.visible), bodyVisible: v.body.visible }; },
    render(dt = 1 / 60) { render(dt); },
    freeze(on = true) { S.frozen = Array.isArray(on) ? new Set(on) : on; }, // true = all AI, [ids] = those
    camera(o) { S.camOverride = o || null; },
    info: () => ({ ...renderer.info.render, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
    respawn(idx = 0) { respawnKart(sim.karts[idx], T, sim); },
    // v2 hooks
    config: RACE,
    items: ITEM_IDS,
    setCollisionMode(m) { sim.settings.collisionMode = m; resetContacts(); },
    setRaceTime(t) { sim.startTime = sim.time - t; }, // limits tests (opening protection)
    status: (idx = 0) => ({ state: kartState(sim.karts[idx]), flags: kartFlags(sim.karts[idx]) }),
    debug(open) { return hud.debugOpen(open); },
    debugText: () => debugText(),
    spawnTestAI: (ids) => spawnTestAI(ids),
    odds: {
      lagTier: (lag) => lagTier(lag),
      rankCap: (rank, n, lag) => rankCap(rank, n, lag),
      tier: (rank, n, lag, openArea = false) => itemTier({ rank, n, lag, openArea }),
      tierOfKart: (idx = 0) => tierInfo(sim.karts[idx], sim),
      setOpenArea(on) { sim.openArea = !!on; }, // force the straight-line fallback (tests)
      weights: (tier, disabled) => columnWeights(tier, disabled ? new Set(disabled) : null).w,
      sample(tier, n, disabled, seed = 1, rank = 2) { const r = mulberry32(seed), d = disabled ? new Set(disabled) : null, c = {}; for (const id of ITEM_IDS) c[id] = 0; for (let i = 0; i < n; i++) c[rollFromColumn(tier, r, d, rank)]++; return c; },
      limits(idx = 0, held) { const k = sim.karts[idx], l = held === undefined ? itemFilters(sim, k) : itemFilters(sim, k, held); return { ...l, disabled: [...l.disabled] }; },
      bag: (idx = 0, row = -1) => bagCheck(sim.karts[idx], sim, row, false),
      draw(idx = 0, force = null, row = -1) { return sim.items.drawFor(sim.karts[idx], force, row); }, // a box roll without a box
      lastRoll: (idx = 0) => sim.karts[idx].lastRoll,
    },
    setAutoAccel(on) { sim.settings.autoAccel = !!on; saveAuto(!!on); },
    pause(on) { setPaused(!!on); },
    restart() { resetRace(); },
    exit: () => exit(ctx),
    kart: (idx = 0) => sim.karts[idx],
    state() {
      const p = sim.player;
      return { phase: sim.phase, time: +sim.time.toFixed(3), raceOn: sim.raceOn, laps: T.laps, L: +T.L.toFixed(1), player: { x: +p.x.toFixed(2), y: +p.y.toFixed(3), z: +p.z.toFixed(2), speed: +p.speed.toFixed(2), lap: p.lap, rank: p.rank, s: +p.s.toFixed(1), off: +p.off.toFixed(2), drifting: p.drifting, dstate: p.dstate, charge: +p.driftCharge.toFixed(3), tier: p.driftTier, boost: +p.boost.toFixed(2), boostPct: p.boostPct, spin: +p.spin.toFixed(2), blink: +p.blink.toFixed(2), item: p.item && p.item.type, coins: p.coins || 0, finished: p.finished, onTrack: p.onTrack, flags: kartFlags(p) }, karts: sim.karts.map((k) => ({ id: k.id, lap: k.lap, rank: k.rank, progress: +k.progress.toFixed(1), finished: k.finished, spins: k.spinCount })), log: { ...sim.log, events: sim.log.events.length }, items: { ...sim.items.stats, projectiles: sim.items.projectiles.length, traps: sim.items.traps.length }, fx: fx.alive(), autoAccel: sim.settings.autoAccel, results: sim.results || null };
    },
  };
  S.api = api;
  window.__kart = api;
  const im = itemModels.itemModelStats() || {}, imOK = Object.values(im).filter(Boolean).length;
  console.log(`[kart] enter: track ${T.data.id} ${T.L.toFixed(0)} m, ${arrows.count} arrows, ${sim.items.boxes.length} item boxes, ${sim.coins.list.length} coins / cards, ${cones ? cones.count : 0} cones, item models ${imOK}/${itemModels.ITEM_MODEL_IDS.length}, build ${(performance.now() - t0).toFixed(0)} ms`);
  return api;
}

export function exit(ctx) {
  if (!S) return null;
  const { scene, camera, renderer, player } = ctx;
  const s = S;
  S = null;
  window.removeEventListener('keydown', s.onKey, true); window.removeEventListener('keyup', s.onKey, true); window.removeEventListener('blur', s.onBlur);
  scene.remove(s.group);
  s.sim.items.dispose();
  s.sim.coins.dispose();
  models.disposeTree(s.group);
  disposeVehicles(); // the parsed vehicle templates (textures, materials); the next enter() parses them again
  itemModels.disposeItemModels(); // the item templates (parsed again on the next enter(); the HUD icon canvases stay)
  s.selUI.dispose();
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
  const info1 = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures };
  delete window.__kart;
  window.__kartLastExit = { before: s.info0, after: info1, restored: { x: v.x, y: v.y, z: v.z, yaw: v.yaw } };
  console.log(`[kart] exit: GPU geometries ${s.info0.geometries} -> ${info1.geometries}, textures ${s.info0.textures} -> ${info1.textures}`);
  return window.__kartLastExit;
}
