// Campus Kart: arcade kart physics (original tuning), one fixed step at a time.
// Motion: the kart travels along its heading `yaw` at `speed` (m/s, negative = reverse) plus a decaying lateral
// velocity `vl` (knock-backs, wall glances). Drifting turns the heading (drift.js) and swings the body out visually.
// Ground: the campus height under the kart (track height cache) + the track ribbon; ramps launch; gravity when airborne.
// Walls: the track's soft barrier (lateral offset limit), campus colliders (ctx.colliders) and the other karts.
import { driftStart, driftYawRate, driftEnd, DRIFT } from './drift.js';
import { SURF, SURF_GRIP } from './track.js';

export const KART = {
  maxSpeed: 25,        // m/s on the track (90 km/h)
  accel: 16,           // m/s^2 from standstill
  brake: 30,           // m/s^2
  reverseMax: 8,
  coast: 3.5,          // m/s^2 rolling drag without throttle
  turn: 2.3,           // rad/s peak steering rate
  steerLerp: 9,        // 1/s steering smoothing
  grip: 10,            // lateral velocity decay (1/s)
  gravity: 22,
  radius: 0.85,        // collision radius (m)
  boostSpeed: 8.5,     // extra top speed at boost power 1
  boostAccel: 28,
  spinTime: 1.15,      // spin-out: no control, speed bleeds off
  ribbonY: 0.05,
};

export function createKartState(id, opts = {}) {
  return {
    id, name: opts.name || `Kart ${id + 1}`, color: opts.color || '#c8102e', isPlayer: !!opts.isPlayer,
    x: 0, y: 0, z: 0, yaw: 0, speed: 0, vl: 0, vy: 0, steer: 0, onGround: true, surface: SURF.PAVED, onTrack: true,
    statMul: opts.statMul ?? 1, rubber: 1,
    drifting: false, driftDir: 0, driftCharge: 0, driftTier: 0, driftAir: false, driftVis: 0, driftKeyPrev: false,
    boost: 0, boostPower: 0, spin: 0, spinAngle: 0, immune: 0, ghost: 0, lock: 0,
    bubble: 0, tether: 0, tetherTarget: null,
    item: null, rolling: 0, rollPending: null, trailing: false, useHeld: false,
    // race
    proj: { i: -1, s: 0, off: 0, d: 0 }, s: 0, off: 0, prevS: 0, lap: 0, nextCp: 1, lastCp: 0, progress: 0,
    lapTimes: [], lapStart: 0, finished: false, finishTime: 0, rank: 1,
    stuck: 0, airTime: 0, bumpT: 0, onRamp: null, hitCount: 0, spinCount: 0, boostsFired: 0, lastMiniTurboTier: 0,
  };
}

const wrap = (d, L) => { d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };

/** place a kart on the track at arc length s, lateral offset off, facing the racing direction */
export function placeKart(k, T, s, off) {
  const p = T.at(s, off, {});
  k.x = p.x; k.z = p.z; k.yaw = p.yaw; k.y = T.heightAt(p.x, p.z) + KART.ribbonY;
  k.speed = 0; k.vl = 0; k.vy = 0; k.onGround = true; k.steer = 0;
  k.proj.i = -1; T.project(k.x, k.z, -1, k.proj); k.s = k.prevS = k.proj.s; k.off = k.proj.off;
}

export function boostKart(k, time, power = 1) {
  k.boost = Math.max(k.boost, time); k.boostPower = Math.max(k.boost > 0 ? k.boostPower : 0, power);
}

/** spin-out (hit by an item or a slick). Returns false when the kart is protected. */
export function spinOut(k, world, src = 'hit') {
  if (k.immune > 0 || k.ghost > 0 || k.bubble > 0) return false;
  driftEnd(k, true);
  k.spin = KART.spinTime; k.spinAngle = 0; k.boost = 0; k.boostPower = 0; k.tether = 0;
  k.speed *= 0.35; k.immune = KART.spinTime + 0.7; k.spinCount++;
  world.emit('spin', k, { src });
  return true;
}

export function respawnKart(k, T, world) {
  driftEnd(k, true);
  const s = T.checkpoints[k.lastCp] + 2;
  // a free lateral slot (not on top of another kart)
  let off = 0;
  for (const o of [0, -3, 3, -5, 5]) { const p = T.at(s, o, {}); if (!world.karts.some((q) => q !== k && Math.hypot(q.x - p.x, q.z - p.z) < 2.2)) { off = o; break; } }
  placeKart(k, T, s, off);
  k.y += 1.2; k.onGround = false; // drop in
  k.spin = 0; k.boost = 0; k.lock = 0.9; k.ghost = 2.0; k.stuck = 0; k.tether = 0;
  world.emit('respawn', k, {});
}

/**
 * One fixed step. input: {throttle 0..1, brake 0..1, steer -1..1 (+ = right), drift bool}
 * world: {T, colliders, karts, emit(type, kart, data), raceOn, time}
 */
export function stepKart(k, input, dt, world) {
  const { T } = world;
  // ---- timers
  k.immune = Math.max(0, k.immune - dt); k.ghost = Math.max(0, k.ghost - dt); k.lock = Math.max(0, k.lock - dt);
  k.bubble = Math.max(0, k.bubble - dt); k.bumpT = Math.max(0, k.bumpT - dt);
  if (k.boost > 0) { k.boost -= dt; if (k.boost <= 0) { k.boost = 0; k.boostPower = 0; } }

  const control = world.raceOn && k.spin <= 0 && k.lock <= 0;
  let throttle = control ? input.throttle || 0 : 0, brake = control ? input.brake || 0 : 0;
  const steerIn = control ? Math.max(-1, Math.min(1, input.steer || 0)) : 0;
  k.steer += (steerIn - k.steer) * (1 - Math.exp(-KART.steerLerp * dt));

  // ---- surface under the kart (on the ribbon = full grip; off it = campus class)
  k.onTrack = Math.abs(k.off) <= T.half + 0.4;
  k.surface = k.onTrack ? SURF.PAVED : T.surfaceAt(k.x, k.z);
  const grip = k.onTrack ? 1 : SURF_GRIP[k.surface];
  const offroad = !k.onTrack && k.boost <= 0; // a boost carries you over the grass at full speed

  // ---- drift key
  const driftKey = control && !!input.drift;
  if (driftKey && !k.driftKeyPrev) { if (driftStart(k, steerIn)) world.emit('hop', k, {}); }
  if (k.drifting && (!driftKey || k.speed < DRIFT.minSpeed * 0.8 || !control)) {
    const tier = k.driftTier, b = driftEnd(k, !control || k.speed < DRIFT.minSpeed * 0.8);
    if (b > 0) { boostKart(k, b, 1); k.boostsFired++; k.lastMiniTurboTier = tier; world.emit('miniturbo', k, { tier, time: b }); }
  }
  k.driftKeyPrev = driftKey;
  // late drift start: key held, steering pressed after the key
  if (driftKey && !k.drifting && k.onGround && Math.abs(steerIn) > 0.5 && k.speed > DRIFT.minSpeed && k.airTime === 0 && k.driftHeld > 0.05 && k.driftHeld < 0.3) { if (driftStart(k, steerIn)) world.emit('hop', k, {}); }
  k.driftHeld = driftKey ? (k.driftHeld || 0) + dt : 0;

  // ---- longitudinal
  const bp = k.boost > 0 ? k.boostPower : 0;
  const vmax = (KART.maxSpeed * k.statMul * k.rubber + KART.boostSpeed * bp + (k.bubble > 0 ? 2.2 : 0) + (k.tether > 0 ? 4 : 0)) * (offroad ? grip : 1);
  if (k.onGround) {
    if (bp > 0 && control) throttle = Math.max(throttle, 1); // a boost always pushes
    if (brake > 0 && k.speed > 0.5) k.speed -= KART.brake * brake * dt;
    else if (brake > 0) { k.speed = Math.max(-KART.reverseMax, k.speed - KART.accel * 0.6 * brake * dt); }
    else if (throttle > 0) {
      if (k.speed < vmax) {
        const a = (KART.accel + KART.boostAccel * bp) * Math.pow(Math.max(0, 1 - Math.max(0, k.speed) / vmax), 0.6) + 1.5;
        k.speed = Math.min(vmax, k.speed + a * throttle * dt + (k.speed < 0 ? KART.brake * dt : 0));
      }
    } else { const c = KART.coast * dt; k.speed = Math.abs(k.speed) <= c ? 0 : k.speed - Math.sign(k.speed) * c; }
    if (k.speed > vmax) k.speed = Math.max(vmax, k.speed - (offroad ? 22 : 7) * dt); // bleed off excess (end of boost, grass)
  }
  if (k.spin > 0) { k.spin -= dt; k.spinAngle += dt * (Math.PI * 4 / KART.spinTime); k.speed *= Math.exp(-2.6 * dt); if (k.spin <= 0) { k.spin = 0; k.spinAngle = 0; } }

  // ---- steering / drift yaw
  let yawRate = 0;
  if (k.drifting) yawRate = driftYawRate(k, k.steer, dt) * Math.min(1, k.speed / 12);
  else {
    const v = Math.abs(k.speed);
    const rate = KART.turn * Math.min(1, v / 5) * (1 - 0.32 * Math.min(1, v / KART.maxSpeed)) * (offroad ? 0.85 : 1);
    yawRate = -k.steer * rate * Math.sign(k.speed || 1);
  }
  if (!k.onGround) yawRate *= 0.6;
  // tether: homing nudge toward the target
  if (k.tether > 0 && k.tetherTarget) {
    const t = k.tetherTarget, dx = t.x - k.x, dz = t.z - k.z;
    const want = Math.atan2(-dx, -dz); let d = wrap(want - k.yaw, Math.PI * 2);
    yawRate += Math.max(-1.4, Math.min(1.4, d * 3));
  }
  k.yaw += yawRate * dt;
  k.driftVis += ((k.drifting ? k.driftDir * DRIFT.visualAngle : 0) - k.driftVis) * (1 - Math.exp(-8 * dt));

  // ---- integrate
  const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw);
  const gripL = k.drifting ? 2.2 : KART.grip * (offroad ? 0.6 : 1);
  k.vl *= Math.exp(-gripL * dt); // (the drift slide is drawn by the body angle; travel follows the heading)
  const ox = k.x, oz = k.z;
  k.x += (fx * k.speed + rx * k.vl) * dt; k.z += (fz * k.speed + rz * k.vl) * dt;

  // ---- vertical: campus ground + ribbon (+ ramps)
  let floor = T.heightAt(k.x, k.z) + KART.ribbonY;
  T.project(k.x, k.z, k.proj.i, k.proj);
  k.prevS = k.s; k.s = k.proj.s; k.off = k.proj.off;
  k.onRamp = null;
  for (const r of T.ramps) {
    const ds = wrap(k.s - r.s0, T.L), len = r.s1 - r.s0;
    if (ds >= 0 && ds <= len && Math.abs(k.off - r.off) <= r.half) { floor += r.h * (ds / len); k.onRamp = r; }
  }
  if (k.onGround) {
    const gap = k.y - floor;
    if (gap < 0.3 && gap > -0.65) { // follow the ground (small steps up / down, ramp surface)
      k.y = floor; k.vy = k.onRamp ? Math.max(0, k.speed) * (k.onRamp.h / (k.onRamp.s1 - k.onRamp.s0)) * 1.3 : 0;
    } else if (gap >= 0.3) { k.onGround = false; } // off a ramp end / a ledge: fly with the current vy
    else if (gap > -3) k.y = floor; // big step up (no collider there): climb
    // (more than 3 m below the floor: fell through / into something -> respawn below)
  }
  if (!k.onGround) {
    k.airTime += dt; k.vy -= KART.gravity * dt; k.y += k.vy * dt;
    if (k.y <= floor && k.y > floor - 3) { // (far below the floor = fell through: the respawn check below catches it)
      if (k.airTime > 0.25) world.emit('land', k, { air: k.airTime });
      k.y = floor; k.vy = 0; k.onGround = true; k.airTime = 0;
    }
  }

  // ---- walls: the track's soft barrier
  const lim = T.half + T.runoff - KART.radius * 0.6;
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
    world.colliders.resolve(pos, KART.radius, 1.1);
    const dx = pos.x - k.x, dz = pos.z - k.z, d = Math.hypot(dx, dz);
    if (d > 1e-4) { k.x = pos.x; k.z = pos.z; wallResponse(k, dx / d, dz / d, world, 'wall'); }
  }

  // ---- checkpoints / laps
  if (world.raceOn && !k.finished) {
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

  // ---- stuck / fallen -> respawn at the last checkpoint
  const trying = (input.throttle > 0.5 || input.brake > 0.5) && control;
  if (trying && Math.abs(k.speed) < 1.2 && Math.hypot(k.x - ox, k.z - oz) < 0.02) k.stuck += dt; else k.stuck = Math.max(0, k.stuck - dt * 2);
  if (k.y < floor - 3 || k.y < -6 || k.stuck > 2.5 || (input.respawn && k.lock <= 0 && k.spin <= 0) || k.proj.d > T.half + T.runoff + 12) respawnKart(k, T, world);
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
  if (tl > 1 && k.speed > 0) { const want = Math.atan2(-tvx, -tvz); const d = wrap(want - k.yaw, Math.PI * 2); k.yaw += d * 0.25; }
  if (-vn > 3 && k.bumpT <= 0) { k.bumpT = 0.25; world.emit('bump', k, { v: -vn, what }); if (-vn > 9 && k.drifting) driftEnd(k, true); }
}

/** kart-kart contacts: push apart, exchange the normal velocity (equal masses, e = 0.4) */
export function collideKarts(karts, world) {
  const R2 = (KART.radius * 2) ** 2;
  for (let a = 0; a < karts.length; a++) for (let b = a + 1; b < karts.length; b++) {
    const A = karts[a], B = karts[b];
    if (A.ghost > 0 || B.ghost > 0) continue;
    const dx = B.x - A.x, dz = B.z - A.z, d2 = dx * dx + dz * dz;
    if (d2 >= R2 || Math.abs(A.y - B.y) > 1.2) continue;
    const d = Math.sqrt(d2) || 1e-3, nx = dx / d, nz = dz / d, push = (KART.radius * 2 - d) / 2;
    A.x -= nx * push; A.z -= nz * push; B.x += nx * push; B.z += nz * push;
    const va = vel(A), vb = vel(B);
    const rel = (vb[0] - va[0]) * nx + (vb[1] - va[1]) * nz;
    if (rel < 0) {
      // a bubble kart shoves the other harder
      const ja = B.bubble > 0 ? 1.6 : 1, jb = A.bubble > 0 ? 1.6 : 1;
      const j = -(1 + 0.4) * rel / 2;
      setVel(A, va[0] - j * nx * ja, va[1] - j * nz * ja); setVel(B, vb[0] + j * nx * jb, vb[1] + j * nz * jb);
      if (-rel > 3) world.emit('kartbump', A, { other: B, v: -rel });
      if (A.tether > 0 && A.tetherTarget === B) world.emit('tetherhit', A, { other: B });
      if (B.tether > 0 && B.tetherTarget === A) world.emit('tetherhit', B, { other: A });
    }
  }
}
function vel(k) { const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw); return [fx * k.speed + rx * k.vl, fz * k.speed + rz * k.vl]; }
function setVel(k, vx, vz) { const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw); k.speed = vx * fx + vz * fz; k.vl = vx * rx + vz * rz; }
