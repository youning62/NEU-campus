// Campus Kart: arcade kart physics and the kart status machine (owner spec v2; numbers in raceConfig.ts).
// Motion: the kart travels along its heading `yaw` at `speed` (m/s, negative = reverse) plus a decaying lateral
// velocity `vl` (nudges, wall glances). Drifting turns the heading (drift.js) and swings the body out visually.
// Ground: the campus height under the kart (track height cache) + the track ribbon; ramps launch; gravity when airborne.
// Walls: the track's soft barrier (lateral offset limit), campus colliders (ctx.colliders) and the other karts.
//
// Status (kartState / kartFlags):
//   primary, highest first: AUTOPILOT_MISSILE > INVINCIBLE_STAR > SPINOUT > INVULN_BLINK > NORMAL
//   modifiers on top:       SHRUNK (lightning), INKED (ink), plus a shield charge
// Incoming attack (applyHit), checked in this order:
//   1. star or missile        -> immune (nothing happens, a shield is not used up)
//   2. spinning / blinking / respawn ghost -> immune to another spin-out
//   3. shield                 -> absorbs it, the shield is used up
//   4. otherwise              -> spin-out (item-specific time), speed to 30 %, then 1.0 s blink
// Ink is not a hit: only star / missile keep it off; any boost clears it.
import { RACE } from './raceConfig.ts';
import { driftStep, driftCancel, DRIFT_TIERS } from './drift.js';
import { SURF, SURF_GRIP } from './track.js';
import { resetBagRows } from './odds.js';

const K = RACE.kart, SP = RACE.spin, COL = RACE.collision, IT = RACE.items, RS = RACE.respawn, DR = RACE.drift, CO = RACE.coins;
export const KART = K;
export const ST = Object.freeze({ NORMAL: 'NORMAL', SPINOUT: 'SPINOUT', INVULN_BLINK: 'INVULN_BLINK', INVINCIBLE_STAR: 'INVINCIBLE_STAR', AUTOPILOT_MISSILE: 'AUTOPILOT_MISSILE', SHRUNK: 'SHRUNK', INKED: 'INKED' });

export function createKartState(id, opts = {}) {
  return {
    id, name: opts.name || `Kart ${id + 1}`, color: opts.color || '#c8102e', isPlayer: !!opts.isPlayer,
    x: 0, y: 0, z: 0, yaw: 0, speed: 0, vl: 0, vy: 0, steer: 0, yawRate: 0, onGround: true, surface: SURF.PAVED, onTrack: true,
    statMul: opts.statMul ?? 1, rubber: 1,
    // drift machine (drift.js)
    dstate: 'NORMAL', drifting: false, driftDir: 0, driftCharge: 0, driftTier: 0, driftInto: 0, driftKeyPrev: false,
    hopT: 0, hopY: 0, hops: 0, graceT: 0, lastDir: 0, lastDirAge: 9, pendingTurbo: 0, driftVis: 0, driftRoll: 0, kick: 0,
    // boosts: a stack of {pct, t}; the strongest active one sets the top speed bonus
    boosts: [], boost: 0, boostPct: 0,
    // status
    spin: 0, spinTotal: 0, spinAngle: 0, blink: 0, ghost: 0, lock: 0,
    shield: 0, star: 0, missile: 0, missileT: 0, mS: 0, mOff: 0, shrink: 0, shrinkTotal: 0, ink: 0, inkFade: 0, inkSeed: 0, golden: 0,
    item: null, item2: null, rolling: 0, rollPending: null, rollTier: 0, trailing: false, useHeld: false,
    coins: 0, // coins.js: 0..RACE.coins.max, each one +speedPerCoin top speed
    bag: null, lastRoll: null, // anti-bagging counters / speed history and the last box roll (odds.js)
    // race
    proj: { i: -1, s: 0, off: 0, d: 0 }, s: 0, off: 0, prevS: 0, lap: 0, nextCp: 1, lastCp: 0, progress: 0,
    lapTimes: [], lapStart: 0, finished: false, finishTime: 0, rank: 1,
    stuck: 0, airTime: 0, bumpT: 0, onRamp: null, hitCount: 0, spinCount: 0, boostsFired: 0, lastMiniTurboTier: 0,
  };
}

const wrap = (d, L) => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function kartState(k) {
  if (k.missile > 0) return ST.AUTOPILOT_MISSILE;
  if (k.star > 0) return ST.INVINCIBLE_STAR;
  if (k.spin > 0) return ST.SPINOUT;
  if (k.blink > 0) return ST.INVULN_BLINK;
  return ST.NORMAL;
}
export function kartFlags(k) { const f = [kartState(k)]; if (k.shrink > 0) f.push(ST.SHRUNK); if (k.ink > 0) f.push(ST.INKED); return f; }
export const isInvincible = (k) => k.star > 0 || k.missile > 0;
/** base top speed of this kart now (before boosts): kart stats, rubber band, shrink, coins held */
export const baseTopSpeed = (k) => K.maxSpeed * k.statMul * k.rubber * (k.shrink > 0 ? IT.global_lightning.speedMul : 1) * (1 + Math.min(CO.max, k.coins || 0) * CO.speedPerCoin);

/** place a kart on the track at arc length s, lateral offset off, facing the racing direction */
export function placeKart(k, T, s, off) {
  const p = T.at(s, off, {});
  k.x = p.x; k.z = p.z; k.yaw = p.yaw; k.y = T.heightAt(p.x, p.z) + K.ribbonY;
  k.speed = 0; k.vl = 0; k.vy = 0; k.onGround = true; k.steer = 0; k.yawRate = 0;
  k.proj.i = -1; T.project(k.x, k.z, -1, k.proj); k.s = k.prevS = k.proj.s; k.off = k.proj.off;
}

function refreshBoost(k) { let p = 0, t = 0; for (const b of k.boosts) { if (b.pct > p) p = b.pct; if (b.t > t) t = b.t; } k.boostPct = p; k.boost = t; }
export function clearInk(k, world, src) { if (k.ink > 0 || k.inkFade > 0) { k.ink = 0; k.inkFade = 0; if (world) world.emit('inkclear', k, { src }); } }
/** a boost of +pct top speed for `time` s; any boost clears ink */
export function addBoost(k, pct, time, world, src = 'boost') {
  k.boosts.push({ pct, t: time }); if (k.boosts.length > 8) k.boosts.shift();
  refreshBoost(k);
  clearInk(k, world, src);
}

/** spin-out. Returns false when the kart is protected (star / missile / already spinning or blinking / ghost). */
export function spinOut(k, world, time = SP.time, src = 'hit') {
  if (isInvincible(k) || k.spin > 0 || k.blink > 0 || k.ghost > 0) return false;
  driftCancel(k, world, 'spin');
  k.spin = time; k.spinTotal = time; k.spinAngle = 0; k.boosts.length = 0; refreshBoost(k);
  if (k.golden > 0) { k.golden = 0; if (k.item && k.item.type === 'golden_turbo') k.item = null; world.emit('goldenend', k, { why: 'hit' }); }
  k.speed *= SP.speedFactor; k.spinCount++;
  world.emit('spin', k, { src, time });
  return true;
}

/** an attack or trap reaches kart k: 'immune' | 'blocked' | 'hit' (see the precedence at the top) */
export function applyHit(k, what, world, o = {}) {
  if (isInvincible(k)) { world.emit('immune', k, { what }); return 'immune'; }
  if (k.spin > 0 || k.blink > 0 || k.ghost > 0) return 'immune';
  if (k.shield > 0) { k.shield = 0; world.emit('blocked', k, { what, by: o.by }); return 'blocked'; }
  spinOut(k, world, o.spin ?? SP.time, what);
  k.hitCount++;
  world.emit('hit', k, { what, by: o.by });
  return 'hit';
}

export function startStar(k, world) { k.star = IT.invincible_star.time; clearInk(k, world, 'star'); world.emit('star', k, {}); }
export function startMissile(k, world) {
  driftCancel(k, world, 'missile');
  k.missile = IT.autopilot_missile.time; k.missileT = 0; k.mS = k.s; k.mOff = k.off; k.spin = 0; k.spinAngle = 0;
  clearInk(k, world, 'missile'); world.emit('missile', k, {});
}

export function respawnKart(k, T, world) {
  driftCancel(k, world, 'respawn');
  const s = T.checkpoints[k.lastCp] + 2;
  let off = 0; // a free lateral slot (not on top of another kart)
  for (const o of [0, -3, 3, -5, 5]) { const p = T.at(s, o, {}); if (!world.karts.some((q) => q !== k && Math.hypot(q.x - p.x, q.z - p.z) < 2.2)) { off = o; break; } }
  placeKart(k, T, s, off);
  k.y += RS.drop; k.onGround = false; // drop in
  k.spin = 0; k.spinAngle = 0; k.blink = 0; k.boosts.length = 0; refreshBoost(k); k.lock = RS.lock; k.ghost = RS.ghost; k.stuck = 0; k.missile = 0;
  resetBagRows(k); // anti-bagging: the per-row pickup counts start again after a respawn
  world.emit('respawn', k, {});
}

function curvMax(T, s0, s1) { let m = 0; for (let s = s0; s <= s1; s += 2) m = Math.max(m, Math.abs(T.ks[T.idx(s)])); return m; }
const _p = {};

/** AUTOPILOT_MISSILE: drives itself along the spline at +50 %, easing away from the barriers */
function stepMissile(k, dt, world) {
  const T = world.T, M = IT.autopilot_missile;
  k.missileT += dt; k.missile -= dt;
  if (k.missile <= 0) {
    // ends only on a roughly straight piece with the nose along the track (hard limit maxTime)
    const sharp = curvMax(T, k.mS - 2, k.mS + 10) > M.straightCurv;
    const hd = Math.abs(wrapA(k.yaw - T.at(k.mS, 0, _p).yaw));
    if ((sharp || hd > (M.headingTolDeg * Math.PI) / 180) && k.missileT < M.maxTime) k.missile = 1e-3;
    else { k.missile = 0; world.emit('missileend', k, { t: k.missileT }); return false; }
  }
  const v = K.maxSpeed * k.statMul * (1 + M.pct);
  k.speed += Math.max(-M.accel * dt, Math.min(M.accel * dt, v - k.speed));
  const lim = T.half - M.laneMargin, tgt = Math.max(-lim, Math.min(lim, k.mOff));
  k.mOff += (tgt - k.mOff) * (1 - Math.exp(-M.laneRate * dt));
  k.mS += k.speed * dt;
  T.at(k.mS, k.mOff, _p);
  const ox = k.x, oz = k.z;
  k.x = _p.x; k.z = _p.z;
  const want = Math.atan2(-(k.x - ox), -(k.z - oz));
  const prevYaw = k.yaw;
  if (Math.hypot(k.x - ox, k.z - oz) > 1e-4) k.yaw += wrapA(want - k.yaw) * Math.min(1, dt * 12);
  k.yawRate = wrapA(k.yaw - prevYaw) / dt;
  k.vl = 0; k.vy = 0; k.onGround = true; k.airTime = 0; k.y = T.heightAt(k.x, k.z) + K.ribbonY;
  k.surface = SURF.PAVED; k.onTrack = true;
  return true;
}

function raceProgress(k, world) {
  const T = world.T;
  if (!world.raceOn || k.finished) return;
  const cps = T.checkpoints, n = cps.length;
  const target = cps[k.nextCp];
  const moved = wrap(k.s - k.prevS, T.L);
  if (moved > 0 && moved < 30) {
    const d0 = wrap(k.prevS - target, T.L), d1 = wrap(k.s - target, T.L);
    if (d0 < 0 && d1 >= 0) {
      k.lastCp = k.nextCp;
      if (k.nextCp === 0) {
        k.lap++;
        k.lapTimes.push(world.time - k.lapStart); k.lapStart = world.time;
        world.emit('lap', k, { lap: k.lap });
        if (k.lap >= T.laps) { k.finished = true; k.finishTime = world.time; world.emit('finish', k, {}); }
      }
      k.nextCp = (k.nextCp + 1) % n;
    }
  }
  k.progress = k.lap * T.L + cps[k.lastCp] + wrap(k.s - cps[k.lastCp], T.L);
}

/**
 * One fixed step. input: {throttle 0..1, brake 0..1, steer -1..1 (+ = right), drift bool, respawn bool}
 * world: {T, colliders, karts, emit(type, kart, data), raceOn, time}
 */
export function stepKart(k, input, dt, world) {
  const { T } = world;
  // ---- timers
  k.ghost = Math.max(0, k.ghost - dt); k.lock = Math.max(0, k.lock - dt); k.bumpT = Math.max(0, k.bumpT - dt);
  if (k.boosts.length) { for (const b of k.boosts) b.t -= dt; k.boosts = k.boosts.filter((b) => b.t > 0); refreshBoost(k); }
  if (k.spin > 0) {
    k.spin -= dt; k.spinAngle += dt * ((Math.PI * 2 * SP.turns) / k.spinTotal);
    if (k.spin <= 0) { k.spin = 0; k.spinAngle = 0; k.blink = SP.blinkTime; world.emit('blink', k, {}); }
  } else if (k.blink > 0) k.blink = Math.max(0, k.blink - dt);
  if (k.shield > 0) { k.shield -= dt; if (k.shield <= 0) { k.shield = 0; world.emit('shieldoff', k, {}); } }
  if (k.star > 0) { k.star -= dt; if (k.star <= 0) { k.star = 0; world.emit('starend', k, {}); } }
  if (k.shrink > 0) { k.shrink -= dt; if (k.shrink <= 0) { k.shrink = 0; world.emit('grow', k, {}); } }
  if (k.ink > 0) { k.ink -= dt; if (k.ink <= 0) { k.ink = 0; k.inkFade = IT.ink_splat.fade; world.emit('inkfade', k, {}); } }
  else if (k.inkFade > 0) k.inkFade = Math.max(0, k.inkFade - dt);
  if (k.golden > 0) { k.golden -= dt; if (k.golden <= 0) { k.golden = 0; if (k.item && k.item.type === 'golden_turbo') k.item = null; world.emit('goldenend', k, { why: 'time' }); } }
  k.kick = Math.max(0, k.kick - dt * DR.fovKickDecay);

  // ---- AUTOPILOT_MISSILE drives itself
  if (k.missile > 0 && stepMissile(k, dt, world)) {
    T.project(k.x, k.z, k.proj.i, k.proj); k.prevS = k.s; k.s = k.proj.s; k.off = k.proj.off;
    raceProgress(k, world);
    return;
  }

  const control = world.raceOn && k.spin <= 0 && k.lock <= 0;
  let throttle = control ? input.throttle || 0 : 0, brake = control ? input.brake || 0 : 0;
  const steerIn = control ? Math.max(-1, Math.min(1, input.steer || 0)) : 0;
  k.steer += (steerIn - k.steer) * (1 - Math.exp(-K.steerLerp * dt));

  // ---- surface under the kart (on the ribbon = full grip; off it = campus class); a boost or star ignores grass
  k.onTrack = Math.abs(k.off) <= T.half + 0.4;
  k.surface = k.onTrack ? SURF.PAVED : T.surfaceAt(k.x, k.z);
  const grip = k.onTrack ? 1 : SURF_GRIP[k.surface];
  const bonus = Math.max(k.boostPct, k.star > 0 ? IT.invincible_star.pct : 0);
  const offroad = !k.onTrack && bonus <= 0;

  // ---- drift machine (hop on the key edge, direction at landing, locked while drifting)
  const driftYaw = driftStep(k, input, dt, world, control);
  if (k.pendingTurbo) {
    const tier = k.pendingTurbo, row = DRIFT_TIERS[tier]; k.pendingTurbo = 0;
    addBoost(k, row.pct, row.time, world, 'miniturbo'); k.boostsFired++; k.lastMiniTurboTier = tier; k.kick = 1;
    world.emit('miniturbo', k, { tier, time: row.time, pct: row.pct });
  }

  // ---- longitudinal
  const vmax = baseTopSpeed(k) * (1 + bonus) * (offroad ? grip : 1);
  if (k.onGround && k.spin <= 0) {
    if (bonus > 0 && control) throttle = Math.max(throttle, 1); // a boost always pushes
    if (brake > 0 && k.speed > 0.5) k.speed -= K.brake * brake * dt;
    else if (brake > 0) k.speed = Math.max(-K.reverseMax, k.speed - K.accel * 0.6 * brake * dt);
    else if (throttle > 0) {
      if (k.speed < vmax) {
        const a = (K.accel * (k.blink > 0 ? SP.recoverAccelMul : 1) + K.boostAccel * bonus) * Math.pow(Math.max(0, 1 - Math.max(0, k.speed) / vmax), 0.6) + 1.5;
        k.speed = Math.min(vmax, k.speed + a * throttle * dt + (k.speed < 0 ? K.brake * dt : 0));
      }
    } else { const c = K.coast * dt; k.speed = Math.abs(k.speed) <= c ? 0 : k.speed - Math.sign(k.speed) * c; }
    if (k.speed > vmax) k.speed = Math.max(vmax, k.speed - (offroad ? K.excessBleedOffroad : K.excessBleed) * dt);
  }
  // (spinning: the speed stays at the 30 % it dropped to; the body turns on the spot visually)

  // ---- steering / drift yaw, with a cap on how fast the yaw rate may change
  let yawRate;
  if (driftYaw !== null) yawRate = driftYaw * Math.min(1, k.speed / 12);
  else {
    const v = Math.abs(k.speed);
    const rate = K.turn * Math.min(1, v / 5) * (1 - 0.32 * Math.min(1, v / K.maxSpeed)) * (offroad ? K.offroadTurnMul : 1);
    yawRate = -k.steer * rate * Math.sign(k.speed || 1);
  }
  if (k.ink > 0) yawRate *= IT.ink_splat.steerMul;
  if (!k.onGround) yawRate *= 0.6;
  const dmax = K.yawAccelMax * dt;
  yawRate = Math.max(k.yawRate - dmax, Math.min(k.yawRate + dmax, yawRate));
  k.yawRate = yawRate;
  k.yaw += yawRate * dt;
  // body angles (visual): yawed a further visualYawDeg into the turn, rolled rollDeg; eased in and back out
  const ease = 1 - Math.exp(-DR.visualLerp * dt);
  k.driftVis += ((k.drifting ? -k.driftDir * (DR.visualYawDeg * Math.PI) / 180 : 0) - k.driftVis) * ease;
  k.driftRoll += ((k.drifting ? k.driftDir * (DR.rollDeg * Math.PI) / 180 : 0) - k.driftRoll) * ease;

  // ---- integrate
  const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw);
  const gripL = k.drifting ? DR.grip : K.grip * (offroad ? K.offroadGripMul : 1);
  k.vl *= Math.exp(-gripL * dt);
  const ox = k.x, oz = k.z;
  k.x += (fx * k.speed + rx * k.vl) * dt; k.z += (fz * k.speed + rz * k.vl) * dt;

  // ---- vertical: campus ground + ribbon (+ ramps). The drift hop is a separate offset (k.hopY).
  let floor = T.heightAt(k.x, k.z) + K.ribbonY;
  T.project(k.x, k.z, k.proj.i, k.proj);
  k.prevS = k.s; k.s = k.proj.s; k.off = k.proj.off;
  k.onRamp = null;
  for (const r of T.ramps) {
    const ds = wrap(k.s - r.s0, T.L), len = r.s1 - r.s0;
    if (ds >= 0 && ds <= len && Math.abs(k.off - r.off) <= r.half) { floor += r.h * (ds / len); k.onRamp = r; }
  }
  if (k.onGround) {
    const gap = k.y - floor;
    if (gap < 0.3 && gap > -K.stepUp) { // follow the ground (small steps up / down, ramp surface)
      k.y = floor; k.vy = k.onRamp ? Math.max(0, k.speed) * (k.onRamp.h / (k.onRamp.s1 - k.onRamp.s0)) * 1.3 : 0;
    } else if (gap >= 0.3) { k.onGround = false; } // off a ramp end / a ledge: fly with the current vy
    else if (gap > -K.climbMax) k.y = floor; // big step up (no collider there): climb
    // (more than climbMax below the floor: fell through / into something -> respawn below)
  }
  if (!k.onGround) {
    k.airTime += dt; k.vy -= K.gravity * dt; k.y += k.vy * dt;
    if (k.y <= floor && k.y > floor - RS.fallDepth) { // (far below the floor = fell through: the respawn check catches it)
      if (k.airTime > 0.25) world.emit('land', k, { air: k.airTime });
      k.y = floor; k.vy = 0; k.onGround = true; k.airTime = 0;
    }
  }

  // ---- walls: the track's soft barrier
  const lim = T.half + T.runoff - K.radius * 0.6;
  if (Math.abs(k.off) > lim) {
    const p = T.at(k.s, Math.sign(k.off) * lim, {});
    const nx = -p.rx * Math.sign(k.off), nz = -p.rz * Math.sign(k.off); // into the track
    k.x = p.x; k.z = p.z; k.off = Math.sign(k.off) * lim;
    wallResponse(k, nx, nz, world, 'barrier');
  }
  // ---- campus colliders (fences, posts, walls) — the same resolver the walking player uses
  if (world.colliders) {
    const pos = world._v || (world._v = { x: 0, y: 0, z: 0 });
    pos.x = k.x; pos.y = k.y; pos.z = k.z;
    world.colliders.resolve(pos, K.radius, 1.1);
    const dx = pos.x - k.x, dz = pos.z - k.z, d = Math.hypot(dx, dz);
    if (d > 1e-4) { k.x = pos.x; k.z = pos.z; wallResponse(k, dx / d, dz / d, world, 'wall'); }
  }

  raceProgress(k, world);

  // ---- stuck / fallen -> respawn at the last checkpoint
  const trying = (input.throttle > 0.5 || input.brake > 0.5) && control;
  if (trying && Math.abs(k.speed) < 1.2 && Math.hypot(k.x - ox, k.z - oz) < 0.02) k.stuck += dt; else k.stuck = Math.max(0, k.stuck - dt * 2);
  if (k.y < floor - RS.fallDepth || k.y < -6 || k.stuck > RS.stuckTime || (input.respawn && k.lock <= 0 && k.spin <= 0) || k.proj.d > T.half + T.runoff + RS.farOff) respawnKart(k, T, world);
}

function wallResponse(k, nx, nz, world, what) {
  const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw);
  let vx = fx * k.speed + rx * k.vl, vz = fz * k.speed + rz * k.vl;
  const vn = vx * nx + vz * nz;
  if (vn >= 0) return;
  const tvx = vx - vn * nx, tvz = vz - vn * nz;
  vx = tvx * 0.9 - vn * 0.35 * nx; vz = tvz * 0.9 - vn * 0.35 * nz;
  k.speed = vx * fx + vz * fz; k.vl = vx * rx + vz * rz;
  // turn the nose along the wall a little so a kart scraping a barrier does not stay stuck nose-in
  const tl = Math.hypot(tvx, tvz);
  if (tl > 1 && k.speed > 0) { const want = Math.atan2(-tvx, -tvz); const d = wrapA(want - k.yaw); k.yaw += d * 0.25; }
  if (-vn > 3 && k.bumpT <= 0) { k.bumpT = 0.25; world.emit('bump', k, { v: -vn, what }); }
}

/**
 * kart-kart contacts.
 *   'passthrough': none.
 *   'soft_bump': horizontal separation only (no Y impulse, no roll / pitch, yaw untouched), one capped impulse with
 *   restitution 0.12 at the start of each contact, applied mostly sideways: each kart keeps 92..100 % of its speed
 *   along its own heading. Nose-to-tail contacts are turned sideways so the faster kart slides past.
 *   A star / missile kart touching a normal kart spins the victim out instead (RACE.items.ram.spin).
 */
const touching = new Set();
export function collideKarts(karts, world) {
  const mode = (world.settings && world.settings.collisionMode) || COL.mode;
  if (mode === 'passthrough') { touching.clear(); return; }
  const seen = world._seen || (world._seen = new Set());
  seen.clear();
  for (let a = 0; a < karts.length; a++) for (let b = a + 1; b < karts.length; b++) {
    const A = karts[a], B = karts[b];
    if (A.ghost > 0 || B.ghost > 0) continue;
    const rA = K.radius * (A.shrink > 0 ? COL.shrunkRadiusMul : 1), rB = K.radius * (B.shrink > 0 ? COL.shrunkRadiusMul : 1);
    const dx = B.x - A.x, dz = B.z - A.z, d2 = dx * dx + dz * dz, R = rA + rB;
    if (d2 >= R * R || Math.abs(A.y - B.y) > COL.verticalGap) continue;
    const key = A.id * 64 + B.id; seen.add(key);
    const first = !touching.has(key);
    const st = world.collStats; // optional counters (tests / debug panel)
    if (st) st.contacts++;
    // ramming: invincible vs normal
    const aInv = isInvincible(A), bInv = isInvincible(B);
    if (aInv !== bInv && first) {
      const rammer = aInv ? A : B, victim = aInv ? B : A;
      applyHit(victim, rammer.missile > 0 ? 'autopilot_missile' : 'invincible_star', world, { spin: IT.ram.spin, by: rammer });
    }
    const d = Math.sqrt(d2) || 1e-3;
    let nx = dx / d, nz = dz / d;
    // nose-to-tail: turn the push sideways (towards the side B already is on; by id when dead centre)
    const fxA = -Math.sin(A.yaw), fzA = -Math.cos(A.yaw);
    const al = nx * fxA + nz * fzA;
    if (Math.abs(al) > COL.rearAlign) {
      const rxA = Math.cos(A.yaw), rzA = -Math.sin(A.yaw);
      let side = Math.sign(nx * rxA + nz * rzA); if (!side) side = (A.id + B.id) % 2 ? 1 : -1;
      nx += rxA * side * COL.rearSideBias; nz += rzA * side * COL.rearSideBias;
      const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    }
    const push = (R - d) / 2 + 1e-3;
    A.x -= nx * push; A.z -= nz * push; B.x += nx * push; B.z += nz * push;
    if (!first) continue;
    const va = vel(A), vb = vel(B);
    const rel = (vb[0] - va[0]) * nx + (vb[1] - va[1]) * nz;
    if (rel >= 0) continue;
    const j = Math.min(COL.maxImpulse, ((1 + COL.restitution) * -rel) / 2);
    const sa = A.speed, sb = B.speed, la = A.vl, lb = B.vl;
    nudge(A, -j * nx, -j * nz); nudge(B, j * nx, j * nz);
    if (st) {
      st.impulses++; st.maxJ = Math.max(st.maxJ, j); st.maxDvl = Math.max(st.maxDvl, Math.abs(A.vl - la), Math.abs(B.vl - lb));
      if (sa > 0) st.minKeep = Math.min(st.minKeep, A.speed / sa); if (sb > 0) st.minKeep = Math.min(st.minKeep, B.speed / sb);
    }
    if (-rel > 3) world.emit('kartbump', A, { other: B, v: -rel });
  }
  for (const key of touching) if (!seen.has(key)) touching.delete(key);
  for (const key of seen) touching.add(key);
}
/** apply a velocity change (dvx, dvz): sideways part to vl (capped), along-heading part kept within 92..100 % */
function nudge(k, dvx, dvz) {
  const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw);
  const df = dvx * fx + dvz * fz, dl = dvx * rx + dvz * rz;
  if (k.speed > 0) k.speed = Math.max(k.speed * COL.keepSpeedMin, Math.min(k.speed * COL.keepSpeedMax, k.speed + df));
  k.vl = Math.max(-COL.maxLateral, Math.min(COL.maxLateral, k.vl + dl));
}
function vel(k) { const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw); return [fx * k.speed + rx * k.vl, fz * k.speed + rz * k.vl]; }
export function resetContacts() { touching.clear(); }
