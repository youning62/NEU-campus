// 校园卡丁车 Campus Kart — an original arcade kart-racing mode on the NEU campus.
//
//   enter(ctx)  builds everything lazily (track furniture, karts, items, HUD, audio) and takes over the frame loop's
//               player update (ctx.mode.update); the walking player's position / view are saved.
//   exit(ctx)   disposes every kart object (geometries, materials, textures, DOM, AudioContext) and restores the
//               walking player where it was. With the mode off nothing of this exists: no meshes, no colliders
//               (the kart never registers ctx.colliders; its track walls are its own), no per-frame cost.
// Switch: HUD menu (M) "模式 Mode", or the URL ?mode=kart. Options: ?autoaccel=1|0, ?kartseed=<n>.
// Simulation: fixed 60 Hz steps (deterministic with a seeded RNG); rendering interpolates nothing, the chase camera
// smooths. window.__kart exposes test / debug hooks while the mode is on.
import * as THREE from 'three';
import TRACK from './track-test.js';
import { buildTrack, buildTrackVisuals, SURF } from './track.js';
import { buildArrows } from './arrows.js';
import { createKartState, placeKart, stepKart, collideKarts, boostKart, respawnKart, KART } from './kart.js';
import { DRIFT_TIERS } from './drift.js';
import { createItems } from './items.js';
import { createAI } from './ai.js';
import { createKartHUD, fmt } from './hud.js';
import { createKartAudio } from './audio.js';
import { createFX } from './fx.js';
import * as models from './models.js';

export const MODE_NAME = '校园卡丁车 Campus Kart';
const H = 1 / 60;
const STORE_AUTO = 'neu.kart.autoaccel';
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

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function loadAuto() {
  const q = new URLSearchParams(location.search);
  if (q.has('autoaccel')) return q.get('autoaccel') !== '0';
  try { return localStorage.getItem(STORE_AUTO) === '1'; } catch { return false; }
}
function saveAuto(v) { try { localStorage.setItem(STORE_AUTO, v ? '1' : '0'); } catch { /* file:// / private mode */ } }

let S = null; // the live session
export const isActive = () => !!S;

export function enter(ctx, opts = {}) {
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
    T, group, fx, models, colliders: ctx.colliders, karts: [], raceOn: false, time: 0, startTime: 0, phase: 'countdown', cd: 0,
    settings: { autoAccel: loadAuto() }, rand: mulberry32(seed), log: { events: [], miniturbo: [], spins: 0, hits: {}, laps: 0, pads: 0, uses: {} },
    countdownAccel: false,
    raceTime: () => (sim.raceOn || sim.phase !== 'countdown' ? sim.time - sim.startTime : 0),
    emit: (type, k, data) => onEvent(type, k, data),
  };
  sim.items = createItems(sim);

  // ---- karts + their placeholder models (models.js hooks)
  const kartVis = [];
  RACERS.forEach((r, i) => {
    const k = createKartState(i, { name: r.name, color: r.color, isPlayer: i === 0, statMul: i === 0 ? 1 : 0.9 + 0.1 * (r.skill ?? 0.95) });
    sim.karts.push(k);
    const root = new THREE.Group(); root.name = 'kart-' + i;
    const body = new THREE.Group(); root.add(body);
    const kart = models.createKartModel(r.color, { name: 'kart-model-' + i });
    const driver = models.createDriverModel(r.driver, { name: 'driver-' + i });
    driver.position.copy(kart.userData.seat);
    body.add(kart, driver);
    group.add(root);
    kartVis.push({ root, body, kart, driver });
  });
  sim.player = sim.karts[0];
  const ais = sim.karts.map((k, i) => createAI(k, sim, { skill: RACERS[i].skill ?? 0.97 }));
  scene.add(group);

  // ---- HUD + audio
  const hud = createKartHUD(sim, { pause: onPause, results: onResults });
  const audio = createKartAudio({ mute: !!opts.mute || new URLSearchParams(location.search).get('kartmute') === '1' });
  sim.audio = audio;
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
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && sim.phase !== 'results' && !ctx.ui?.modalOpen) setPaused(!S.paused);
    } else keys.delete(e.code);
  };
  const onBlur = () => keys.clear();
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true); // capture: before hud.js sees Esc window.addEventListener('blur', onBlur);
  let padPausePrev = false;
  function readInput() {
    const kd = (...c) => c.some((x) => keys.has(x));
    const inp = { throttle: kd('KeyW', 'ArrowUp') ? 1 : 0, brake: kd('KeyS', 'ArrowDown') ? 1 : 0, steer: (kd('KeyD', 'ArrowRight') ? 1 : 0) - (kd('KeyA', 'ArrowLeft') ? 1 : 0), drift: kd('ShiftLeft', 'ShiftRight', 'Space'), item: kd('KeyE', 'ControlLeft', 'ControlRight'), respawn: kd('KeyR') };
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
    sim.items.reset();
    sim.results = null;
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
    else if (a === 'exit') exit(ctx);
  }
  function onResults(a) { if (a === 'again') resetRace(); else exit(ctx); }

  function onEvent(type, k, d) {
    const L = sim.log;
    if (L.events.length < 400) L.events.push([+sim.time.toFixed(3), type, k ? k.id : -1, d && (d.tier ?? d.type ?? d.what ?? d.src ?? '')]);
    const me = k === sim.player, near = k && Math.hypot(k.x - sim.player.x, k.z - sim.player.z) < 25;
    switch (type) {
      case 'hop': if (me) audio.hop(); break;
      case 'miniturbo': L.miniturbo.push({ kart: k.id, tier: d.tier, time: d.time, t: sim.time }); if (me) audio.boost(); break;
      case 'boost': if (me) audio.boost(); break;
      case 'spin': L.spins++; if (me) { audio.hit(); hud.banner('打滑! Spun out!'); } else if (near) audio.bump(4); break;
      case 'hit': L.hits[d.what] = (L.hits[d.what] || 0) + 1; break;
      case 'blocked': case 'shield': if (me || near) audio.shield(); break;
      case 'use': L.uses[d.type] = (L.uses[d.type] || 0) + 1; if (me) (d.type === 'slick' ? audio.drop() : audio.fire()); break;
      case 'pickup': if (me) audio.pickup(); break;
      case 'gotItem': if (me) audio.got(); break;
      case 'pad': L.pads++; if (me) audio.pad(); break;
      case 'bump': case 'kartbump': if (me) audio.bump(d.v); break;
      case 'tetherhit': k.tether = 0; k.tetherTarget = null; boostKart(k, 0.8, 1.2); fx.burst(k.x, k.y + 0.8, k.z, '#ffd23f', 14, 4); break;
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
        if (fp !== null && fp <= 0.95 && fp >= 0.15) { boostKart(pl, 1.0, 1.1); hud.banner('起步加速! Rocket start!'); audio.boost(); sim.log.startBoost = true; }
        else if (fp !== null && fp > 1.6) { pl.lock = 0.7; hud.banner('起步过早 Too early!'); sim.log.startStall = true; }
        sim.karts.forEach((k, i) => { if (i && sim.rand() < 0.45) boostKart(k, 0.8, 1.0); });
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
      } else inp = ais[i].drive(h);
      // rubber band (AI only): faster when behind the player, a little slower when far ahead
      if (i > 0) { const gap = pl.progress - k.progress; k.rubber = gap > 0 ? 1 + Math.min(0.12, gap / 350) : 1 - Math.min(0.07, -gap / 500); }
      if (inp.item && !k.useHeld) sim.items.press(k);
      else if (!inp.item && k.useHeld) sim.items.release(k);
      k.useHeld = !!inp.item;
      const tierBefore = k.driftTier;
      stepKart(k, inp, h, sim);
      if (k === pl && k.driftTier > tierBefore) audio.tier(k.driftTier);
      // boost pads
      if (k.onGround) for (const [pi, p] of T.boostPads.entries()) {
        const ds = ((k.s - p.s0) % T.L + T.L) % T.L;
        const key = k.id * 16 + pi;
        if (ds <= p.s1 - p.s0 && k.off >= p.o0 - 0.4 && k.off <= p.o1 + 0.4) { if (!(padCool.get(key) > sim.time)) { boostKart(k, 1.1, 1.2); padCool.set(key, sim.time + 1); onEvent('pad', k, {}); } }
      }
      emitKartFX(k);
    }
    collideKarts(sim.karts, sim);
    sim.items.step(h);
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
    const near = Math.hypot(k.x - sim.player.x, k.z - sim.player.z) < 70;
    if (!near) return;
    if (k.drifting && k.onGround) {
      const tier = k.driftTier, col = DRIFT_TIERS[tier].color;
      for (const sd of [-1, 1]) {
        const wx = k.x + rx * sd * 0.75 - fx_ * 0.85, wz = k.z + rz * sd * 0.75 - fz_ * 0.85;
        if (col) fx.sparks(wx, k.y, wz, col, -fx_ - rx * k.driftDir * 0.6, -fz_ - rz * k.driftDir * 0.6, tier);
        if ((fxTick + sd) % 5 === 0 && (k === sim.player || fxTick % 10 === 0)) fx.smoke(wx, k.y, wz, '#dcdcdc', -fx_ * k.speed * 0.2, -fz_ * k.speed * 0.2);
      }
    } else if (!k.onTrack && Math.abs(k.speed) > 5 && k.onGround && fxTick % 3 === 0) {
      fx.smoke(k.x - fx_ * 0.9, k.y, k.z - fz_ * 0.9, k.surface === SURF.MULCH ? '#7a5a3c' : k.surface === SURF.PAVED ? '#bdbdbd' : '#8b9a5a', -fx_ * 2, -fz_ * 2);
    }
    if (k.boost > 0) {
      const ex = k.x - fx_ * 1.45 + rx * 0.32, ez = k.z - fz_ * 1.45 + rz * 0.32;
      fx.flame(ex, k.y + 0.42, ez, -fx_, -fz_, 0.7 + 0.3 * k.boostPower);
    }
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
    sim.karts.forEach((k, i) => {
      const v = kartVis[i];
      v.root.position.set(k.x, k.y, k.z);
      v.root.rotation.set(0, k.yaw, 0);
      const lean = THREE.MathUtils.clamp(-k.steer * Math.min(1, Math.abs(k.speed) / 20) * 0.08 - k.driftDir * 0.06, -0.15, 0.15);
      v.body.rotation.set(THREE.MathUtils.clamp(k.onGround ? 0 : k.vy * 0.03, -0.25, 0.25), k.driftVis + k.spinAngle, lean);
      v.root.visible = !(k.ghost > 0 && Math.floor(visTime * 12) % 2 === 0);
    });
    sim.items.render(visTime);
    arrows.update(visTime);
    if (vis.boostTex) vis.boostTex.offset.y = (visTime * 1.6) % 1;
    // chase camera with speed FOV
    const fx_ = -Math.sin(pl.yaw + pl.driftVis * 0.35), fz_ = -Math.cos(pl.yaw + pl.driftVis * 0.35);
    const sp = Math.abs(pl.speed), dist = 5.4 + sp * 0.05;
    _v.set(pl.x - fx_ * dist, pl.y + 2.1 + sp * 0.012, pl.z - fz_ * dist);
    // keep the camera above the ground it is over
    _v.y = Math.max(_v.y, T.heightAt(_v.x, _v.z) + 0.8);
    _l.set(pl.x + fx_ * 3.2, pl.y + 0.9, pl.z + fz_ * 3.2);
    const a = S.camInit ? 1 - Math.exp(-dt * 7) : 1; S.camInit = true;
    camPos.lerp(_v, a); camLook.lerp(_l, a);
    if (pl.bumpT > 0.2) shake = 0.25; shake *= Math.exp(-dt * 8);
    camera.position.copy(camPos); camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake;
    camera.lookAt(camLook);
    let fov = 68 + Math.min(1, sp / 26) * 12 + (pl.boost > 0 ? 7 : 0);
    if (S.camOverride) { const o = S.camOverride; camera.position.set(...o.pos); camera.up.set(...(o.up || [0, 1, 0])); camera.lookAt(...o.look); camera.up.set(0, 1, 0); if (o.fov) { fov = o.fov; camera.fov = o.fov - 0.1; } }
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 5)); camera.updateProjectionMatrix(); }
    // the rest of the campus (far culling, life LOD, shadow focus, minimap) follows the kart via the player
    player.pos.set(pl.x, pl.y, pl.z);
    _v.set(0, 0, -1).applyQuaternion(camera.quaternion);
    player.yaw = Math.atan2(-_v.x, -_v.z); player.pitch = 0;
    fx.upload(camera, renderer);
    hud.update(dt);
    audio.update(pl.speed, S.testInput ? S.testInput.throttle : (keys.has('KeyW') || keys.has('ArrowUp') || sim.settings.autoAccel ? 1 : 0), pl.boost > 0, pl.drifting && pl.onGround, pl.driftTier);
  }
  function update(dt) {
    if (!S.manual && !S.paused && !ctx.ui?.modalOpen) {
      acc += Math.min(dt, 0.1);
      let n = 0;
      while (acc >= H && n < 6) { step(H); acc -= H; n++; }
      if (n === 6) acc = 0;
    }
    render(dt);
  }

  S = { ctx, group, T, sim, hud, audio, ais, kartVis, saved, info0, keys, onKey, onBlur, hiddenHud, hiddenLife, arrows, paused: false, manual: false, testInput: null, autopilot: false, forceAutopilot: false, firstPress: null };
  resetRace();
  ctx.mode = { name: 'kart', update, exit: () => exit(ctx) };

  // ---- test / debug hooks
  const api = {
    sim, T,
    buildMs: performance.now() - t0,
    manual(on = true) { S.manual = on; },
    step(n = 1) { for (let i = 0; i < n; i++) step(H); },
    setInput(inp) { S.testInput = inp ? { throttle: 0, brake: 0, steer: 0, drift: false, item: false, ...inp } : null; },
    autopilot(on = true) { S.autopilot = on; S.forceAutopilot = on; },
    skipCountdown() { if (sim.phase === 'countdown') { sim.cd = 0.0001; step(H); } },
    give(type, idx = 0) { sim.items.give(sim.karts[idx], type); },
    use(idx = 0) { const k = sim.karts[idx]; const r = sim.items.press(k); sim.items.release(k); return r; },
    press(idx = 0) { return sim.items.press(sim.karts[idx]); },
    release(idx = 0) { return sim.items.release(sim.karts[idx]); },
    place(idx, s, off = 0, speed = 0) { const k = sim.karts[idx]; placeKart(k, T, s, off); k.speed = speed; k.progress = k.lap * T.L + (((s % T.L) + T.L) % T.L); if (idx === 0) S.camInit = false; },
    steerAssist(on = true) { S.steerAssist = on; },
    freeze(on = true) { S.frozen = Array.isArray(on) ? new Set(on) : on; }, // true = all AI, [ids] = those
    camera(o) { S.camOverride = o || null; },
    info: () => ({ ...renderer.info.render, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
    respawn(idx = 0) { respawnKart(sim.karts[idx], T, sim); },
    setAutoAccel(on) { sim.settings.autoAccel = !!on; saveAuto(!!on); },
    pause(on) { setPaused(!!on); },
    restart() { resetRace(); },
    exit: () => exit(ctx),
    kart: (idx = 0) => sim.karts[idx],
    state() {
      const p = sim.player;
      return { phase: sim.phase, time: +sim.time.toFixed(3), raceOn: sim.raceOn, laps: T.laps, L: +T.L.toFixed(1), player: { x: +p.x.toFixed(2), y: +p.y.toFixed(3), z: +p.z.toFixed(2), speed: +p.speed.toFixed(2), lap: p.lap, rank: p.rank, s: +p.s.toFixed(1), off: +p.off.toFixed(2), drifting: p.drifting, tier: p.driftTier, boost: +p.boost.toFixed(2), spin: +p.spin.toFixed(2), item: p.item && p.item.type, finished: p.finished, onTrack: p.onTrack }, karts: sim.karts.map((k) => ({ id: k.id, lap: k.lap, rank: k.rank, progress: +k.progress.toFixed(1), finished: k.finished, spins: k.spinCount })), log: { ...sim.log, events: sim.log.events.length }, items: { ...sim.items.stats, projectiles: sim.items.projectiles.length, traps: sim.items.traps.length }, fx: fx.alive(), autoAccel: sim.settings.autoAccel, results: sim.results || null };
    },
  };
  S.api = api;
  window.__kart = api;
  console.log(`[kart] enter: track ${T.data.id} ${T.L.toFixed(0)} m, ${arrows.count} arrows, ${sim.items.boxes.length} item boxes, build ${(performance.now() - t0).toFixed(0)} ms`);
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
  models.disposeTree(s.group);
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
