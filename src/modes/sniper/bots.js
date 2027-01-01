// 狙击对局 Sniper Duel — AI bots (free-for-all).
//
// Each bot runs a small state machine every fixed step:
//   patrol  walk the lanes between the lawns (arena.patrol waypoints), rifle out
//   engage  an enemy is in view: wait its reaction time, scope in, turn onto the target with a turn-rate limit and an
//           aim error that shrinks while it holds still, fire when settled; after the shot, cover or reposition
//   cover   run to the far side of the nearest cover prop from the threat, crouch, wait
//   peek    strafe out of cover, scope, look for the threat; back to engage or cover
//   melee   enemy within a few metres: knife out, charge, light slashes (a heavy one when behind the target)
//   hunt    lost the target: go to where it was last seen
// Difficulty (easy / normal / hard) sets reaction time, aim error, turn rate, how often it goes for the head and how
// keen it is on knives. Everything uses the session's seeded RNG (deterministic for tests).
import * as THREE from 'three';
import { clamp } from './anim.js';

export const DIFF = {
  easy: { reaction: 1.0, aimErr: 0.03, turn: 2.6, head: 0.05, settle: 0.9, melee: 5, think: 0.5, coverP: 0.35 },
  normal: { reaction: 0.6, aimErr: 0.014, turn: 4.2, head: 0.18, settle: 0.6, melee: 7, think: 0.32, coverP: 0.55 },
  hard: { reaction: 0.32, aimErr: 0.006, turn: 7.0, head: 0.38, settle: 0.35, melee: 8, think: 0.2, coverP: 0.7 },
};
export const BOT_NAMES = ['铁憨憨 Dummy', '小飞侠 Zippy', '瞄不准 Wobbles', '蹲坑王 Camper', '大番薯 Yam', '跳跳虎 Bouncer', '老六 Sneaky'];

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _hp = new THREE.Vector3();
/** the centre of e's head as the hitboxes see it (the animated headC joint, moved along with e.pos: the drawn body
 *  can trail the sim by a frame), so a head shot aims at the real head however it is posed (crouched, scoped,
 *  running). Without a character: the head sits a little above the eye. */
export function headPoint(e, out) {
  const c = e.char, j = c?.joints?.headC;
  if (!j) return out.set(e.pos.x, e.pos.y + e.eye + 0.06, e.pos.z);
  c.root.updateMatrixWorld(true);
  j.getWorldPosition(_hp);
  return out.set(_hp.x - c.root.position.x + e.pos.x, _hp.y - c.root.position.y + e.pos.y, _hp.z - c.root.position.z + e.pos.z);
}

/**
 * @param a     actor (isBot)
 * @param S     session: { actors, world, arena, rand, fire(actor), melee(actor, heavy), weapons(actor) }
 */
export function createBotBrain(a, S, diffName = 'normal') {
  const D = DIFF[diffName] || DIFF.normal;
  const R = S.rand;
  const B = {
    state: 'patrol', target: null, seenT: 0, lostT: 0, lastSeen: new THREE.Vector3(), goal: null, stuckT: 0,
    thinkT: R() * 0.3, stateT: 0, errYaw: 0, errPitch: 0, settleT: 0, aimHead: false, coverPt: null, peekDir: 1, waitT: 0,
    shots: 0, intent: { mx: 0, mz: 0, jump: false, crouch: false, walk: false }, wantAds: 0, diff: diffName,
  };
  const eye = new THREE.Vector3(), tp = new THREE.Vector3(), tmp = new THREE.Vector3();
  const eyeOf = (ac, out) => out.set(ac.pos.x, ac.pos.y + ac.eye, ac.pos.z);

  function visibleEnemies() {
    eyeOf(a, eye);
    const out = [];
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
    for (const e of S.actors) {
      if (e === a || !e.alive || e.spectator) continue;
      const dx = e.pos.x - a.pos.x, dz = e.pos.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d > 120) continue;
      const inCone = d < 6 || (dx * fx + dz * fz) / (d || 1) > Math.cos(1.05);
      if (!inCone) continue;
      tp.set(e.pos.x, e.pos.y + e.eye * 0.85, e.pos.z);
      if (!S.world.los(eye, tp)) continue;
      out.push({ e, d });
    }
    out.sort((x, y) => x.d - y.d);
    return out;
  }
  function pickWaypoint() {
    const P = S.arena.patrol;
    let best = null, bd = -1;
    for (let i = 0; i < 3; i++) { const p = P[Math.floor(R() * P.length) % P.length]; const d = Math.hypot(p.x - a.pos.x, p.z - a.pos.z); if (d > bd) { bd = d; best = p; } }
    return new THREE.Vector3(best.x, 0, best.z);
  }
  function pickCover(threat) {
    let best = null, bd = Infinity;
    for (const c of S.arena.cover) {
      const dx = c.x - threat.pos.x, dz = c.z - threat.pos.z, L = Math.hypot(dx, dz) || 1;
      const off = Math.max(c.w, c.d) / 2 + 0.9;
      const p = new THREE.Vector3(c.x + (dx / L) * off, 0, c.z + (dz / L) * off);
      const d = Math.hypot(p.x - a.pos.x, p.z - a.pos.z);
      if (d < bd && d < 26 && S.world.inside(p.x, p.z)) { bd = d; best = p; }
    }
    return best;
  }
  function moveToward(p, run = true, face = true) {
    const dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.6) { B.intent.mx = B.intent.mz = 0; return true; }
    const wx = dx / d, wz = dz / d;
    if (face) a.yawTarget = Math.atan2(-wx, -wz);
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
    B.intent.mz = wx * fx + wz * fz; B.intent.mx = wx * rx + wz * rz; B.intent.walk = !run;
    return false;
  }
  function turnTo(yawT, pitchT, h) {
    const md = D.turn * h * (a.weapon === 'knife' ? 1.6 : 1);
    a.yaw += clamp(wrap(yawT - a.yaw), -md, md);
    a.pitch += clamp(pitchT - a.pitch, -md, md);
  }
  function aimAngles(e) {
    eyeOf(a, eye);
    if (B.aimHead) headPoint(e, tp);
    else tp.set(e.pos.x, e.pos.y + 1.15 - e.crouch * 0.3, e.pos.z);
    tmp.subVectors(tp, eye);
    const yaw = Math.atan2(-tmp.x, -tmp.z), pitch = Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z));
    return { yaw, pitch, d: tmp.length() };
  }
  function newErr() {
    const k = D.aimErr * (1 + a.speed * 0.15);
    B.errYaw = (R() - 0.5) * 2 * k * 2.2; B.errPitch = (R() - 0.5) * 2 * k * 1.6;
    B.aimHead = R() < D.head;
  }
  function setState(s) { B.state = s; B.stateT = 0; }
  const AD_API = { moveToward, turnTo, aimAngles, setState, visibleEnemies, pickWaypoint, D, R }; // [airdrop] helpers for airdrop/bots.js

  function think(h) {
    B.stateT += h; B.thinkT -= h;
    B.intent.jump = false;
    if (!a.alive) { B.intent.mx = B.intent.mz = 0; B.wantAds = 0; return B.intent; }
    // perception (throttled)
    if (B.thinkT <= 0) {
      B.thinkT = D.think * (0.7 + R() * 0.6);
      const vis = visibleEnemies();
      const cur = B.target && vis.find((v) => v.e === B.target);
      const pick = cur || vis[0];
      if (pick) {
        if (B.target !== pick.e) { B.target = pick.e; B.seenT = 0; newErr(); }
        B.lastSeen.copy(pick.e.pos); B.lostT = 0; B.visible = true; B.dist = pick.d;
      } else { B.visible = false; }
    }
    if (B.target && !B.target.alive) { B.target = null; B.visible = false; setState('patrol'); }
    if (B.visible) B.seenT += h; else B.lostT += h;
    const w = S.weapons(a);

    // melee override: close enough to charge
    if (B.target && B.visible && B.dist < D.melee && B.state !== 'melee') { setState('melee'); S.equip(a, 'knife'); }

    if (!S.airdrop?.botThink(a, B, h, AD_API)) switch (B.state) { // [airdrop] item use / contest / overwatch (true: it drove the bot)
      case 'patrol': {
        B.wantAds = 0; B.intent.crouch = false;
        if (a.weapon !== 'sniper') S.equip(a, 'sniper');
        if (!B.goal) B.goal = pickWaypoint();
        if (moveToward(B.goal, R() < 0.995)) B.goal = null;
        if (a.yawTarget !== undefined) turnTo(a.yawTarget, 0, h);
        if (B.target && B.visible) setState('engage');
        break;
      }
      case 'engage': {
        if (!B.target) { setState('patrol'); break; }
        if (!B.visible) { if (B.lostT > 0.8) setState('hunt'); break; }
        B.intent.mx = B.intent.mz = 0; B.intent.walk = true;
        const ang = aimAngles(B.target);
        // aim error shrinks while settled
        B.settleT += h;
        const k = Math.max(0.25, 1 - B.settleT / (D.settle * 2));
        turnTo(ang.yaw + B.errYaw * k, ang.pitch + B.errPitch * k, h);
        B.wantAds = B.seenT > D.reaction * 0.5 ? 1 : 0;
        const onTarget = Math.abs(wrap(ang.yaw + B.errYaw * k - a.yaw)) < 0.01 && Math.abs(ang.pitch + B.errPitch * k - a.pitch) < 0.01;
        if (B.seenT > D.reaction && onTarget && a.ads > 0.9 && w.sn.canFire() && B.settleT > D.settle) {
          S.fire(a); B.shots++; B.settleT = 0; newErr();
          if (R() < D.coverP) { B.coverPt = pickCover(B.target); if (B.coverPt) setState('cover'); }
        }
        break;
      }
      case 'cover': {
        B.wantAds = 0;
        if (!B.coverPt) { setState('patrol'); break; }
        const arrived = moveToward(B.coverPt, true);
        if (a.yawTarget !== undefined) turnTo(a.yawTarget, 0, h);
        if (arrived) { B.intent.crouch = true; B.waitT = 0.8 + R() * 1.4; setState('wait'); }
        if (B.stateT > 6) setState('patrol');
        break;
      }
      case 'wait': {
        B.intent.mx = B.intent.mz = 0;
        if (B.target) { const ang = aimAngles(B.target); turnTo(ang.yaw, 0, h); }
        if (B.stateT > B.waitT) { B.intent.crouch = false; B.peekDir = R() < 0.5 ? -1 : 1; setState('peek'); }
        break;
      }
      case 'peek': {
        B.intent.mz = 0; B.intent.mx = B.peekDir * 0.6; B.intent.walk = true;
        if (B.target) { const ang = aimAngles(B.target); turnTo(ang.yaw, ang.pitch, h); }
        B.wantAds = 1;
        if (B.visible && B.target) { B.settleT = D.settle * 0.5; setState('engage'); }
        else if (B.stateT > 1.2) { B.goal = null; setState(B.target ? 'hunt' : 'patrol'); }
        break;
      }
      case 'hunt': {
        B.wantAds = 0;
        if (a.weapon !== 'sniper') S.equip(a, 'sniper');
        if (moveToward(B.lastSeen, true) || B.stateT > 7) { B.target = null; setState('patrol'); }
        if (a.yawTarget !== undefined) turnTo(a.yawTarget, 0, h);
        if (B.visible) setState('engage');
        break;
      }
      case 'melee': {
        B.wantAds = 0; B.intent.crouch = false;
        if (!B.target || (!B.visible && B.lostT > 1.5) || (B.dist > D.melee * 1.6)) { S.equip(a, 'sniper'); setState(B.target ? 'engage' : 'patrol'); break; }
        const e = B.target;
        moveToward(e.pos, true, false);
        const ang = aimAngles(e); turnTo(ang.yaw, ang.pitch * 0.3, h);
        const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
        const dx = e.pos.x - a.pos.x, dz = e.pos.z - a.pos.z;
        B.intent.mz = (dx * fx + dz * fz) > 1.1 ? 1 : 0; B.intent.mx = clamp((dx * rx + dz * rz) * 0.8, -1, 1);
        const d = Math.hypot(dx, dz);
        if (d < 1.75 && Math.abs(wrap(ang.yaw - a.yaw)) < 0.4) {
          const behind = (dx * -Math.sin(e.yaw) + dz * -Math.cos(e.yaw)) / (d || 1) > 0.45;
          S.melee(a, behind || R() < 0.15);
        }
        if (R() < 0.004) B.intent.jump = true; // goofy hop
        break;
      }
    }
    // stuck: sidestep / hop and pick another waypoint
    const wantsMove = Math.abs(B.intent.mx) + Math.abs(B.intent.mz) > 0.3;
    B.stuckT = wantsMove && a.speed < 0.4 ? B.stuckT + h : 0;
    if (B.stuckT > 0.9) { B.stuckT = 0; B.goal = pickWaypoint(); B.intent.jump = R() < 0.5; B.coverPt = null; if (B.state === 'cover') setState('patrol'); }
    a.pitch = clamp(a.pitch, -1.2, 1.2);
    return B.intent;
  }
  return { B, think, reset() { B.state = 'patrol'; B.target = null; B.goal = null; B.visible = false; B.wantAds = 0; B.intent.crouch = false; } };
}

/**
 * 训练场 Training range dummy (a.dummy = its layout entry from arena.training.targets). Never shoots, aims, chases or
 * picks up anything; it only moves on its own spot, always facing the firing point:
 *   stand / crouch  holds its spot (walks back if pushed off it)
 *   strafe          side-steps between the lane ends a and b; speed = S.training.strafeMul (slow / fast toggle)
 *   peek            hides behind cover, steps out sideways, holds a moment, steps back, waits (seeded random times)
 * It takes hits through the normal hitreg like any actor (index.js respawns it on its spot after a.respawnSec).
 */
export function createDummyBrain(a, S) {
  const spec = a.dummy, R = S.rand;
  const B = { state: 'dummy-' + spec.kind, phase: 'hide', phaseT: 0, wait: 1, dir: 1, wantAds: 0, diff: 'dummy', intent: { mx: 0, mz: 0, jump: false, crouch: false, walk: false } };
  // drive toward (x, z) at mul x run speed, slowing down over the last half metre; true once within eps
  function go(p, mul, eps) {
    const dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d < eps) { B.intent.mx = B.intent.mz = 0; return true; }
    const k = mul * Math.min(1, 0.35 + d * 1.3);
    const wx = dx / d, wz = dz / d, fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
    B.intent.mz = (wx * fx + wz * fz) * k; B.intent.mx = (wx * rx + wz * rz) * k;
    return false;
  }
  function think(h) {
    B.intent.jump = false; B.intent.walk = false; B.wantAds = 0;
    if (!a.alive) { B.intent.mx = B.intent.mz = 0; return B.intent; }
    a.yaw = spec.yaw; a.pitch = 0; a.yawTarget = undefined;
    B.intent.crouch = spec.kind === 'crouch';
    B.phaseT += h;
    if (spec.kind === 'strafe') {
      const mul = S.training?.strafeMul ?? 0.35;
      if (go(B.dir > 0 ? spec.b : spec.a, mul, 0.15)) B.dir = -B.dir;
    } else if (spec.kind === 'peek') {
      const P = (ph, w) => { B.phase = ph; B.phaseT = 0; B.wait = w; };
      if (B.phase === 'hide') { go(spec.hide, 0.4, 0.2); if (B.phaseT > B.wait) P('out', 0); }
      else if (B.phase === 'out') { if (go(spec.out, 0.62, 0.15)) P('hold', 1.0 + R() * 0.6); }
      else if (B.phase === 'hold') { go(spec.out, 0.4, 0.3); if (B.phaseT > B.wait) P('back', 0); }
      else if (go(spec.hide, 0.62, 0.15)) P('hide', 1.4 + R() * 1.4);
    } else go(spec, 0.4, 0.35); // stand / crouch: hold the spot
    return B.intent;
  }
  return { B, think, reset() { B.phase = 'hide'; B.phaseT = 0; B.wait = 0.8 + R() * 1.2; B.dir = 1; B.intent.mx = B.intent.mz = 0; } };
}
