// Campus Kart: AI drivers. Each follows a racing line built from the track spline (inside of corners, its own lateral
// preference and a slow weave), brakes for the curvature ahead, drifts through the tighter corners (hop on the drift
// key edge, direction held through the landing, release at the tier it wants), dodges slicks, uses all 12 items with
// simple tactics and is rubber-banded toward the player (index.js). Item odds and limits are the same as the
// player's: rolls happen in items.js for every kart. Inked AI steer with extra noise (their "ink on screen").
// The same controller drives the player's kart in autopilot (tests, after the finish).
import { RACE } from './raceConfig.ts';
import { driftMinSpeed, DS } from './drift.js';

export function createAI(k, sim, opts = {}) {
  const { T } = sim;
  const R = sim.rand;
  const P = {
    skill: opts.skill ?? 0.95,                 // top-speed / cornering multiplier
    bias: opts.bias ?? (R() - 0.5) * 0.5,      // lateral preference (fraction of half width)
    weave: 0.6 + R() * 0.8, phase: R() * 6.28, // slow lateral wander
    aggro: opts.aggro ?? 0.6 + R() * 0.4,      // item eagerness
    driftSkill: opts.driftSkill ?? 0.7 + R() * 0.3,
    react: 0.15 + R() * 0.25,                  // item reaction delay (s)
  };
  const S = { driftCool: 0, itemT: 0, holdT: 0, dodge: 0, dodgeT: 0, hopDir: 0, toggle: false, noise: 0 };
  const _p = {};
  const wrap = (d) => { const L = T.L; d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };
  const curvAhead = (s, a, b) => { let m = 0, sg = 0; for (let d = a; d <= b; d += 2) { const c = T.ks[T.idx(s + d)]; if (Math.abs(c) > Math.abs(m)) m = c; sg += c; } return { max: m, sum: sg }; };

  function drive(dt) {
    const input = { throttle: 1, brake: 0, steer: 0, drift: false, item: false };
    if (!sim.raceOn) { input.throttle = sim.countdownAccel ? 1 : 0; return input; }
    const v = Math.max(0, k.speed);
    // ---- racing line target
    const la = 4.5 + v * 0.42;
    const sT = k.s + la;
    const cNear = curvAhead(k.s, 4, 4 + la * 1.4);
    const inside = -Math.sign(cNear.max) * Math.min(1, Math.abs(cNear.max) * 26) * T.half * 0.62;
    let off = inside + P.bias * T.half * (1 - Math.min(1, Math.abs(cNear.max) * 30)) + Math.sin(k.s * 0.025 * P.weave + P.phase) * 0.9;
    // dodge slicks ahead
    S.dodgeT -= dt;
    if (S.dodgeT <= 0) {
      S.dodge = 0;
      for (const t of sim.items.traps) {
        const pr = T.project(t.x, t.z, k.proj.i, {}); const ahead = wrap(pr.s - k.s);
        if (ahead > 0 && ahead < 22 && Math.abs(pr.off - off) < 2.2) { S.dodge = pr.off > 0 ? -2.8 : 2.8; S.dodgeT = 0.6; break; }
      }
    }
    off += S.dodge;
    off = Math.max(-T.half + 1, Math.min(T.half - 1, off));
    T.at(sT, off, _p);
    const dx = _p.x - k.x, dz = _p.z - k.z;
    const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw), rx = Math.cos(k.yaw), rz = -Math.sin(k.yaw);
    const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
    input.steer = Math.max(-1, Math.min(1, ang * 2.4));
    // ---- speed for the curvature ahead
    const cFar = curvAhead(k.s, 2, 8 + v * 1.1);
    const vCorner = Math.sqrt((RACE.ai.cornerGrip * P.skill * (k.shrink > 0 ? RACE.items.global_lightning.speedMul : 1)) / Math.max(1e-3, Math.abs(cFar.max)));
    if (!k.drifting && v > vCorner + 1.5) { input.throttle = 0; if (v > vCorner + 4) input.brake = 0.7; }
    // ---- drift through the tighter corners: press (hop), hold the direction through the landing, release at the tier
    S.driftCool -= dt;
    const kc = curvAhead(k.s, 3, 12);
    if (k.dstate === DS.HOPPING) { input.drift = true; input.steer = S.hopDir; }
    else if (k.drifting) {
      const cont = curvAhead(k.s, 0, 9);
      const turning = Math.abs(cont.max) > 1 / 40 && Math.sign(cont.max) === k.driftDir;
      const wantTier = P.driftSkill > 0.85 ? 2 : 1;
      input.drift = turning || (k.driftTier < wantTier && Math.abs(cont.max) > 1 / 70);
      input.steer = Math.max(-1, Math.min(1, ang * 3.2));
      if (!input.drift) S.driftCool = 0.9;
      input.throttle = 1; input.brake = 0;
    } else if (S.driftCool <= 0 && v > driftMinSpeed() + 3 && Math.abs(kc.max) > (1 / 16) * (1.3 - P.driftSkill * 0.3) && k.onGround && k.boost <= 0 && k.missile <= 0 && !k.driftKeyPrev) {
      S.hopDir = Math.sign(kc.max); // + = right turn = steer right
      input.drift = true; input.steer = S.hopDir; S.driftCool = 0.25;
    }
    // ---- inked: noisy, weaker steering
    if (k.ink > 0) { S.noise += (R() - 0.5) * 0.6 - S.noise * dt * 3; input.steer = Math.max(-1, Math.min(1, input.steer + S.noise * RACE.items.ink_splat.aiSteerNoise)); }
    // ---- items
    if (k.item && k.rolling <= 0) {
      S.itemT += dt;
      if (S.itemT > P.react) decideItem(input, dt);
    } else S.itemT = 0;
    return input;
  }

  function decideItem(input, dt) {
    const t = k.item.type;
    const fx = -Math.sin(k.yaw), fz = -Math.cos(k.yaw);
    let ahead = null, ad = Infinity, behind = null, bd = Infinity;
    for (const o of sim.karts) {
      if (o === k) continue;
      const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz), fwd = (dx * fx + dz * fz) / (d || 1);
      if (fwd > 0.95 && d < ad && d < 35) { ad = d; ahead = o; }
      if (fwd < -0.6 && d < bd && d < 16) { bd = d; behind = o; }
    }
    const straight = Math.abs(curvAhead(k.s, 0, 30).max) < 1 / 60;
    const threat = sim.items.projectiles.some((p) => p.owner !== k && (p.type === 'leader_bomb' ? p.target === k : Math.hypot(p.x - k.x, p.z - k.z) < 14));
    S.holdT += dt;
    const press = (cond) => { input.item = cond; if (cond) S.holdT = 0; };
    switch (t) {
      case 'single_boost': case 'triple_boost': press(straight && R() < 0.06 * P.aggro + (k.rank > 4 ? 0.04 : 0)); break;
      case 'golden_turbo': // start it on a straight, then keep pressing whenever the last pulse runs out
        S.toggle = !S.toggle;
        if (k.golden > 0) input.item = S.toggle && k.boost < 0.15;
        else press(straight || S.holdT > 2);
        break;
      case 'shield': press(threat || S.holdT > 4 + P.aggro * 4); break;
      case 'straight_proj': press(!!ahead && R() < 0.25 * P.aggro); break;
      case 'homing_proj': press(k.rank > 1 && R() < 0.05 * P.aggro); break;
      case 'ink_splat': press(k.rank > 1 && R() < 0.04 * P.aggro); break;
      case 'global_lightning': press(k.rank > 1 && R() < 0.04 * P.aggro); break;
      case 'invincible_star': press(threat || (straight && R() < 0.05) || !!behind || S.holdT > 3); break;
      case 'autopilot_missile': press(Math.abs(curvAhead(k.s, 0, 15).max) < 1 / 25 && R() < 0.08); break;
      case 'leader_bomb': press(k.rank > 1 && R() < 0.05 * P.aggro); break; // never on itself
      case 'slip_trap':
        // drag it as a shield; drop it when someone is right behind or after a while
        input.item = !(behind && S.holdT > 0.8) && S.holdT < 6 + P.aggro * 4;
        if (!input.item) S.holdT = 0;
        break;
    }
  }
  return { drive, params: P };
}
