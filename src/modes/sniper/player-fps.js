// 狙击对局 Sniper Duel — input, shared actor movement and the local first-person camera.
//
// Input: own capture-phase listeners (only while the mode is on). Mouse buttons and look need pointer lock (the
// canvas click handler in core/player.js requests it); tests drive the same paths through inject().
// Movement: one stepMovement() for every actor (local player, bots, remote players on the host): run / walk
// (Shift) / crouch (C; no Ctrl: Ctrl+W closes the tab on Windows) / jump (Space), campus colliders + cover + arena bounds via world.resolve().
// Camera: aim yaw/pitch + recoil spring (strong vertical kick, small random horizontal jitter, smooth recovery)
// + scoped breathing sway (Shift holds the breath for a few seconds), FOV zoom with sensitivity scaled by zoom.
import * as THREE from 'three';
import { spring, damp, clamp } from './anim.js';

export const MOVE = { run: 5.2, knifeRun: 6.2, walkMul: 0.48, crouchMul: 0.45, adsMul: 0.45, jump: 5.7, gravity: 15, radius: 0.35, eye: 1.62, eyeCrouch: 1.08, height: 1.8 };
export const FOV = { hip: 74, ads: 17, adsTime: 0.16 };
export const SENS = { base: 0.0022 };

/** the mode's key bindings: key code -> edge action. One table for real keydowns and inject() (tests); a key can be
 *  rebound for a while with input.setOverride(code, action) (e.g. the airdrop dash on Shift / F) and given back with
 *  setOverride(code, null). 2, 3 and Q are the same knife key (from the rifle: the last knife; on a knife: the next
 *  one). Held keys (move, crouch, walk, Tab / ` scoreboard) are read with input.has(). */
export const KEYMAP = Object.freeze({
  KeyE: 'ads', Digit1: 'rifle', Digit2: 'knife', Digit3: 'knife', KeyQ: 'quick', KeyR: 'reload', KeyF: 'inspect', Space: 'jump', KeyH: 'help',
});

/** keyboard / mouse state with edge events. dom = canvas. captureTab(): true while Tab belongs to the scoreboard
 *  (a match is on: not in the lobby), so the campus menu does not open on it then (the menu stays on M). */
export function createInput(dom, { isActive, onKeyDown, captureTab = () => false } = {}) {
  const keys = new Set();
  const edges = [];        // queued discrete events: 'fire', 'alt', 'ads', 'rifle', 'knife', 'quick', 'reload', 'wheel+1', 'wheel-1', 'inspect', 'jump', 'help' (+ overrides)
  const st = { lmb: false, rmb: false, dx: 0, dy: 0, hasMouse: false, locked: false };
  const owned = new Set(['KeyE', 'KeyF', 'KeyQ', 'Backquote', 'KeyH', 'Digit1', 'Digit2', 'Digit3', 'KeyC', 'Space', 'KeyR']);
  const quiet = new Set(['KeyH', 'KeyF', 'KeyE', 'KeyC', 'KeyQ', 'KeyR', 'Backquote']); // the walking player / campus HUD never sees these
  const overrides = new Map();
  const actionOf = (code) => (overrides.has(code) ? overrides.get(code) : KEYMAP[code]);
  const onKey = (e) => {
    if (e.code === 'Tab') e.preventDefault(); // while the mode is up, Tab never moves the browser focus (down and up)
    if (!isActive()) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const tab = e.code === 'Tab' && captureTab();
    if (e.code === 'Tab' && !tab) { keys.delete('Tab'); return; } // lobby: Tab still opens the campus menu
    const down = e.type === 'keydown';
    if (down) {
      if (!e.repeat) {
        keys.add(e.code);
        const act = actionOf(e.code);
        if (act) edges.push(act);
        onKeyDown?.(e);
      }
    } else keys.delete(e.code);
    if (tab) { e.stopPropagation(); return; } // scoreboard (also under pointer lock): the campus menu does not see it
    if (owned.has(e.code) || overrides.has(e.code)) {
      if (e.code === 'Space' || e.code === 'Backspace' || e.code.startsWith('Control')) e.preventDefault(); // Backspace: the training range's reset (an override)
      if (quiet.has(e.code) || overrides.has(e.code)) e.stopPropagation();
    }
  };
  const onDown = (e) => {
    if (!isActive()) return;
    st.locked = document.pointerLockElement === dom;
    if (!st.locked) return;
    st.hasMouse = true;
    if (e.button === 0) { st.lmb = true; edges.push('fire'); }
    if (e.button === 2) { st.rmb = true; edges.push('alt'); }
  };
  const onUp = (e) => { if (e.button === 0) st.lmb = false; if (e.button === 2) st.rmb = false; };
  const onMove = (e) => {
    if (!isActive() || document.pointerLockElement !== dom) return;
    st.dx += e.movementX; st.dy += e.movementY;
  };
  const onWheel = (e) => { if (!isActive() || document.pointerLockElement !== dom) return; edges.push(e.deltaY > 0 ? 'wheel+1' : 'wheel-1'); };
  const onCtx = (e) => { if (isActive()) e.preventDefault(); };
  const onBlur = () => { keys.clear(); st.lmb = st.rmb = false; };
  window.addEventListener('keydown', onKey, true); window.addEventListener('keyup', onKey, true);
  dom.addEventListener('mousedown', onDown); window.addEventListener('mouseup', onUp);
  document.addEventListener('mousemove', onMove); dom.addEventListener('wheel', onWheel, { passive: true });
  dom.addEventListener('contextmenu', onCtx); window.addEventListener('blur', onBlur);
  return {
    keys, edges, st,
    has: (...c) => c.some((k) => keys.has(k)),
    takeMouse() { const d = [st.dx, st.dy]; st.dx = st.dy = 0; return d; },
    /** tests: synthesize input without pointer lock. {key, down} | {button, down} | {edge} | {look:[dx,dy]} */
    inject(ev) {
      if (ev.key) { if (ev.down) { if (!keys.has(ev.key)) { keys.add(ev.key); const act = actionOf(ev.key); if (act) edges.push(act); } } else keys.delete(ev.key); }
      if (ev.button !== undefined) { if (ev.button === 0) { st.lmb = !!ev.down; if (ev.down) edges.push('fire'); } if (ev.button === 2) { st.rmb = !!ev.down; if (ev.down) edges.push('alt'); } }
      if (ev.edge) edges.push(ev.edge);
      if (ev.look) { st.dx += ev.look[0]; st.dy += ev.look[1]; }
    },
    /** rebind one key to another edge action until setOverride(code, null) ([airdrop] dash) */
    setOverride(code, action) { if (action == null) overrides.delete(code); else overrides.set(code, action); },
    /** the action a key code fires now (override or KEYMAP) */
    actionOf,
    overrides,
    dispose() {
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('keyup', onKey, true);
      dom.removeEventListener('mousedown', onDown); window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mousemove', onMove); dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onCtx); window.removeEventListener('blur', onBlur);
    },
  };
}

/** new actor record (shared by local player, bots and remote players) */
export function createActor(id, name, opts = {}) {
  return {
    id, name, isBot: !!opts.isBot, isLocal: !!opts.isLocal, isRemote: !!opts.isRemote, palIndex: opts.palIndex ?? 0,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: true, crouch: 0, eye: MOVE.eye,
    hp: 100, alive: true, deadT: 0, kills: 0, deaths: 0, streak: 0, weapon: 'sniper', knife: 0, ads: 0, swing: -1, swingSide: 1, heavy: false,
    justLanded: false, airT: 0, lastVy: 0, speed: 0, fwdSpeed: 0, char: null, ragdoll: null, hb: null, score: 0,
    animSpeed: 1, // knife clip speed multiplier (knife sim + viewmodel; [airdrop] shadow_blade 1.5)
    mag: 0, magMax: 0, noReload: false, wantReload: false, // rifle magazine (index.js fills it from SNIPER.mag; [airdrop] rifles suspend it)
  };
}

/**
 * one movement step. intent: { mx, mz (local: +z forward, +x right, -1..1), jump, crouch, walk }
 */
export function stepMovement(a, intent, dt, world) {
  const crouchT = intent.crouch ? 1 : 0;
  a.crouch = damp(a.crouch, crouchT, 14, dt);
  a.eye = MOVE.eye + (MOVE.eyeCrouch - MOVE.eye) * a.crouch;
  let speed = a.weapon === 'knife' ? MOVE.knifeRun : MOVE.run;
  if (intent.walk) speed *= MOVE.walkMul;
  if (a.ads > 0.5) speed *= MOVE.adsMul;
  speed *= 1 - (1 - MOVE.crouchMul) * a.crouch;
  speed *= a.speedMul ?? 1; // [airdrop] shadow_blade +40 %
  const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
  let wx = fx * (intent.mz || 0) + rx * (intent.mx || 0), wz = fz * (intent.mz || 0) + rz * (intent.mx || 0);
  const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  const k = 1 - Math.exp(-dt * (a.onGround ? 14 : 2.2));
  a.vel.x += (wx * speed - a.vel.x) * k; a.vel.z += (wz * speed - a.vel.z) * k;
  a.justLanded = false;
  if (intent.jump && a.onGround && a.crouch < 0.6) { a.vel.y = a.jumpVel ?? MOVE.jump; a.onGround = false; } // [airdrop] sky_pack jump
  a.vel.y -= MOVE.gravity * (a.gravMul ?? 1) * dt; // [airdrop] sky_pack low gravity
  const px = a.pos.x, pz = a.pos.z;
  a.pos.x += a.vel.x * dt; a.pos.z += a.vel.z * dt; a.pos.y += a.vel.y * dt;
  const floor = world.groundAt(a.pos.x, a.pos.z, a.pos.y + 0.5);
  if (a.pos.y <= floor) {
    if (!a.onGround) { a.justLanded = true; a.lastVy = a.vel.y; }
    a.pos.y = floor; a.vel.y = 0; a.onGround = true;
  } else if (a.onGround && a.pos.y - floor < 0.3 && a.vel.y <= 0) { a.pos.y = floor; a.vel.y = 0; }
  else a.onGround = false;
  a.airT = a.onGround ? 0 : a.airT + dt;
  world.resolve(a.pos, MOVE.radius, MOVE.height - a.crouch * 0.6);
  // effective horizontal velocity after collision (animation speed)
  const vx = (a.pos.x - px) / dt, vz = (a.pos.z - pz) / dt;
  a.speed = Math.hypot(vx, vz);
  a.fwdSpeed = vx * fx + vz * fz; a.sideSpeed = vx * rx + vz * rz;
}

/** local camera rig: recoil, sway, FOV. Applies to ctx.camera. */
export function createCameraRig(camera) {
  // critically damped: a kick of v0 peaks at v0 / (omega e) after 1/omega s, then settles smoothly back
  const recoilP = spring(10), recoilY = spring(10);
  const st = { fov: FOV.hip, breath: 1, holding: false, holdT: 0, swayT: 0, shake: 0, recoilPitch: 0, recoilYaw: 0, swayX: 0, swayY: 0 };
  return {
    st,
    /** shot recoil: big up-kick + random small horizontal */
    kick(rand, strength = 1) {
      recoilP.kick(2.2 * strength); recoilY.kick((rand() - 0.5) * 0.5 * strength);
      st.shake = 0.6 * strength;
    },
    update(dt, a, ads, wantHold) {
      recoilP.step(0, dt); recoilY.step(0, dt);
      st.recoilPitch = recoilP.x; st.recoilYaw = recoilY.x;
      // breathing sway when scoped; Shift holds the breath up to 4 s, then it gets worse for a moment
      st.swayT += dt;
      if (wantHold && ads > 0.8 && st.breath > 0) { st.holding = true; st.breath = Math.max(0, st.breath - dt / 4); }
      else { st.holding = false; st.breath = Math.min(1, st.breath + dt / (wantHold ? 6 : 2.5)); }
      const tired = st.breath <= 0.02 ? 2.2 : 1;
      const amp = (st.holding ? 0.0006 : 0.0045 * tired) * ads * (1 + Math.min(1, a.speed / 3) * 2);
      st.swayX = damp(st.swayX, Math.sin(st.swayT * 0.9) * amp + Math.sin(st.swayT * 2.3) * amp * 0.3, 6, dt);
      st.swayY = damp(st.swayY, Math.sin(st.swayT * 1.7 + 1) * amp * 0.8, 6, dt);
      if (a.noSway) { st.swayX = 0; st.swayY = 0; st.breath = 1; st.holding = false; } // [airdrop] pulse_sniper: no sway, no breath limit
      st.shake *= Math.exp(-dt * 14);
      // FOV: smooth zoom
      const target = FOV.hip + (FOV.ads - FOV.hip) * smoothAds(ads);
      st.fov = target;
      camera.position.set(a.pos.x, a.pos.y + a.eye, a.pos.z);
      camera.rotation.set(clamp(a.pitch + st.recoilPitch + st.swayY, -1.5, 1.5), a.yaw + st.recoilYaw + st.swayX, (Math.random() - 0.5) * st.shake * 0.01);
      if (Math.abs(camera.fov - st.fov) > 0.01) { camera.fov = st.fov; camera.updateProjectionMatrix(); }
    },
    /** mouse sensitivity scale at the current zoom (keeps the on-screen speed constant) */
    sensScale(ads) {
      const f = FOV.hip + (FOV.ads - FOV.hip) * smoothAds(ads);
      return Math.tan((f * Math.PI) / 360) / Math.tan((FOV.hip * Math.PI) / 360);
    },
    reset() { recoilP.reset(); recoilY.reset(); st.breath = 1; },
  };
}
const smoothAds = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
