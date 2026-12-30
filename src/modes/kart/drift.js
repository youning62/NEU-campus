// Campus Kart: drift state machine (owner spec v2; numbers in raceConfig.ts RACE.drift).
//
//   NORMAL --Space keydown edge, on the ground--> HOPPING (0.5 m, 0.20 s; never re-triggered by holding Space)
//   HOPPING --lands, Space held + left / right--> DRIFTING_LEFT / DRIFTING_RIGHT
//           --lands, Space held, no direction---> NORMAL with a 0.1 s grace window: a direction pressed in it starts
//                                                  the drift (a direction released up to 0.1 s before landing counts too)
//           --lands, Space released------------> NORMAL (just a hop)
//   DRIFTING_* --Space keyup edge---------------> NORMAL; mini-turbo if the charge reached tier 1+
//              --speed < 40 % of top speed, a spin-out or lost control--> NORMAL, no boost
// While drifting the direction is locked. Steering into the turn: yaw 1.6x, charge 1.5x; no steer 1.0x / 1.0x;
// steering out: yaw 0.28x (wide, nearly straight, never flips), charge 0.5x. Charge passes tiers 1.0 / 2.3 / 4.0
// (blue / orange / pink sparks) for +25 / 32 / 40 % top speed during 0.65 / 1.6 / 2.5 s.
import { RACE } from './raceConfig.ts';

const D = RACE.drift, K = RACE.kart;
export const DS = Object.freeze({ NORMAL: 'NORMAL', HOPPING: 'HOPPING', LEFT: 'DRIFTING_LEFT', RIGHT: 'DRIFTING_RIGHT' });
export const DRIFT_TIERS = [{ charge: 0, pct: 0, time: 0, color: null, name: '' }, ...D.tiers];
export const DRIFT = D;
// hop: y(t) = v0 t - g t^2 / 2 with peak hopHeight at hopAirtime / 2
export const HOP_V0 = (4 * D.hopHeight) / D.hopAirtime;
export const HOP_G = (8 * D.hopHeight) / (D.hopAirtime * D.hopAirtime);
export const driftMinSpeed = () => D.minSpeedPct * K.maxSpeed;

export function tierOf(charge) { let t = 0; for (let i = 1; i < DRIFT_TIERS.length; i++) if (charge >= DRIFT_TIERS[i].charge) t = i; return t; }

function start(k, dir, world) {
  k.dstate = dir < 0 ? DS.LEFT : DS.RIGHT; k.drifting = true; k.driftDir = dir; k.driftCharge = 0; k.driftTier = 0; k.graceT = 0;
  world.emit('driftstart', k, { dir });
}
function reset(k) { k.dstate = DS.NORMAL; k.drifting = false; k.driftDir = 0; k.driftCharge = 0; k.driftTier = 0; k.graceT = 0; k.hopT = 0; k.hopY = 0; }

/** end any hop / drift without a boost (spin-outs, respawns, missile) */
export function driftCancel(k, world = null, why = 'cancel') {
  const was = k.drifting;
  reset(k);
  if (was && world) world.emit('driftcancel', k, { why });
}

/**
 * One fixed step of the drift machine. Edges are taken from the raw key (input.drift) so a key held through a
 * spin-out never fires a late hop. Returns the drift yaw rate (rad/s, + = left) while drifting, otherwise null.
 * A released drift with tier >= 1 leaves k.pendingTurbo = tier for kart.js to fire.
 */
export function driftStep(k, input, dt, world, control) {
  const raw = !!input.drift, down = raw && !k.driftKeyPrev, up = !raw && k.driftKeyPrev;
  k.driftKeyPrev = raw;
  const steer = control ? Math.max(-1, Math.min(1, input.steer || 0)) : 0;
  const dir = steer <= -D.dirThreshold ? -1 : steer >= D.dirThreshold ? 1 : 0;
  if (dir) { k.lastDir = dir; k.lastDirAge = 0; } else k.lastDirAge += dt;
  const fast = k.speed >= driftMinSpeed();
  switch (k.dstate) {
    case DS.NORMAL:
      if (k.graceT > 0) {
        k.graceT -= dt;
        if (!raw || !control) k.graceT = 0;
        else if (dir && fast) { start(k, dir, world); return null; }
      }
      if (down && control && k.onGround) { k.dstate = DS.HOPPING; k.hopT = 0; k.hopY = 0; k.graceT = 0; k.hops++; world.emit('hop', k, {}); }
      return null;
    case DS.HOPPING: {
      k.hopT += dt;
      if (k.hopT < D.hopAirtime - 1e-9 && control) { const t = k.hopT; k.hopY = Math.max(0, HOP_V0 * t - 0.5 * HOP_G * t * t); return null; }
      // landing
      k.hopT = 0; k.hopY = 0; k.dstate = DS.NORMAL;
      world.emit('hopland', k, {});
      if (raw && control) {
        const d = dir || (k.lastDirAge <= D.landGrace + 1e-9 ? k.lastDir : 0);
        if (d && fast) start(k, d, world);
        else if (!dir) k.graceT = D.landGrace;
      }
      return null;
    }
    case DS.LEFT: case DS.RIGHT: {
      if (!control) { driftCancel(k, world, 'control'); return null; }
      if (!fast) { driftCancel(k, world, 'slow'); return null; }
      if (up) { const tier = k.driftTier; reset(k); if (tier >= 1) k.pendingTurbo = tier; else world.emit('driftend', k, { tier: 0 }); return null; }
      const into = steer * k.driftDir; // +1 into the turn, -1 out of it
      const yawMul = into >= 0 ? 1 + (D.yawInMul - 1) * into : 1 + (1 - D.yawOutMul) * into;
      const chMul = into >= 0 ? 1 + (D.chargeInMul - 1) * into : 1 + (1 - D.chargeOutMul) * into;
      k.driftInto = into;
      if (k.onGround) {
        k.driftCharge += dt * D.chargeBase * chMul;
        const t = tierOf(k.driftCharge);
        if (t > k.driftTier) { k.driftTier = t; world.emit('drifttier', k, { tier: t }); }
      }
      return -k.driftDir * D.yawBase * yawMul;
    }
  }
  return null;
}
