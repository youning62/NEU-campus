// 狙击对局 Sniper Duel — 空投 Airdrop: bot behaviour on top of bots.js (called from the brain every step, after its
// perception and melee override; returning true skips the brain's own state switch for that step).
//   roles   rolled per bot when a crate spawns or a death drop appears, by difficulty (airdropConfig bots):
//           contest   run to the ring (through a gap between the cover boards) and strafe inside it
//           overwatch take a spot 20..45 m from the drop with line of sight to it, scope and watch
//           none      carry on normally
//   Combat interrupts: with a visible enemy closer than bots.fightRange (any visible enemy once at the overwatch spot)
//   the brain's engage / melee states run as usual; a contest bot inside the ring commits to the 1 s grab.
//   Bots walk to the drop / their spot along an A* path on a walk grid (nav.js), round to a gap in the cover boards.
//   items   heavy / pulse: just shoot (normal behaviour; rounds are spent by firing); sky: frequent hops;
//           shadow: knife out, rush the nearest visible target, dash at it within 8 m.
import * as THREE from 'three';
import { clamp } from '../anim.js';
import { createNav } from './nav.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createAirdropBots(sys) {
  const { C, S } = sys;
  const rand = sys.rand; // the airdrop RNG (index.js): S.rand with ?sniperseed, else crypto-seeded
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  let nav = null;
  const getNav = () => (nav ||= createNav(S.world, S.arena, C));
  const blocked = []; // cells closed because a bot got stuck there: opened again for the next drop

  /** roll a role for every bot brain toward entity e (host only) */
  function assignRoles(e) {
    if (nav) { for (const [x, z] of blocked) nav.invalidate(x, z, 0.1); blocked.length = 0; }
    for (const a of S.actors) {
      if (!a.isBot || !a.brain || a.dummy) continue; // training-range dummies only stand / strafe / peek
      const B = a.brain.B;
      if (sys.active(a) && !C.holder.holderCanPickup) { B.ad = null; continue; }
      const d = B.diff || 'normal', r = rand();
      const pc = C.bots.contest[d] ?? C.bots.contest.normal, po = C.bots.overwatch[d] ?? C.bots.overwatch.normal;
      const role = r < pc ? 'contest' : r < pc + po ? 'overwatch' : null;
      B.ad = role ? { role, ent: e.id, spot: null, strafeT: 0, strafeSide: rand() < 0.5 ? -1 : 1, axis: rand() * Math.PI, arrivedT: 0 } : null;
      sys.log.roles.push({ bot: a.id, ent: e.id, role: role || 'none', t: +S.time.toFixed(2) });
    }
  }
  function clearRoles(entId) { for (const a of S.actors) if (a.brain?.B.ad && (entId == null || a.brain.B.ad.ent === entId)) a.brain.B.ad = null; }

  // overwatch spot: 20..45 m away, inside the arena, line of sight (eye -> crate top and ring centre), nearest to the bot
  function overwatchSpot(a, e) {
    let best = null, bd = Infinity;
    const top = tmpB.set(e.x, e.y + 0.9, e.z);
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + rand() * 0.15;
      for (const r of [C.bots.overwatchMin + 2, (C.bots.overwatchMin + C.bots.overwatchMax) / 2, C.bots.overwatchMax - 3]) {
        const x = e.x + Math.cos(ang) * r, z = e.z + Math.sin(ang) * r;
        if (!S.world.inside(x, z)) continue;
        const y = S.world.groundAt(x, z, e.y + 3);
        if (Math.abs(y - e.y) > 1.5) continue;
        tmpA.set(x, y + 1.6, z);
        if (!S.world.los(tmpA, top)) continue;
        // not inside a wall: a point that the movement resolver would push is no spot
        const p = new THREE.Vector3(x, y, z); S.world.resolve(p, 0.4, 1.8);
        if (Math.hypot(p.x - x, p.z - z) > 0.05) continue;
        if (!getNav().openAt(x, z)) continue; // a cell bots can stand in (and walk to)
        const d = Math.hypot(x - a.pos.x, z - a.pos.z);
        if (d < bd) { bd = d; best = { x, z }; }
      }
    }
    return best;
  }
  // walk to (x, z) along an A* path (re-planned every few seconds, when the grid changed or when stuck: the cell in
  // front is closed first); straight at it when there is no path. mem: the bot's role state. True once there.
  function goTo(a, mem, x, z, h, api) {
    const nv = getNav(), NC = C.bots.nav, key = `${x.toFixed(1)},${z.toFixed(1)}`;
    let P = mem.nav;
    if (!P || P.key !== key || P.ver !== nv.stats.version || P.replanT <= 0) {
      P = mem.nav = { key, ver: nv.stats.version, pts: nv.path(a.pos.x, a.pos.z, x, z), i: 0, replanT: NC.replanSec, stuckT: 0 };
    }
    P.replanT -= h;
    let wp = { x, z };
    if (P.pts) {
      while (P.i < P.pts.length - 1 && Math.hypot(P.pts[P.i].x - a.pos.x, P.pts[P.i].z - a.pos.z) < 0.8) P.i++;
      wp = P.pts[P.i];
    }
    const last = !P.pts || P.i === P.pts.length - 1;
    if (api.moveToward(wp, true) && last) return true;
    P.stuckT = a.speed < 0.4 ? P.stuckT + h : 0;
    if (P.stuckT > NC.stuckSec) {
      const dx = wp.x - a.pos.x, dz = wp.z - a.pos.z, L = Math.hypot(dx, dz) || 1, bx = a.pos.x + (dx / L) * 0.9, bz = a.pos.z + (dz / L) * 0.9;
      nv.block(bx, bz); blocked.push([bx, bz]);
      P.replanT = 0; P.stuckT = 0;
    }
    return false;
  }
  /** cover boards came or went: their cells are probed again (and running paths re-planned) */
  function boardsChanged(defs) {
    if (!nav) return;
    for (const d of defs) nav.invalidate(d.x, d.z, C.cover.width / 2 + 1);
  }
  // a body-wide line at knee height from (x, z) to the ring centre is free of walls and cover boards
  function clearPath(x, z, e) {
    const dx = e.x - x, dz = e.z - z, L = Math.hypot(dx, dz) || 1, px = (-dz / L) * 0.32, pz = (dx / L) * 0.32;
    for (let s = -1; s <= 1; s++) {
      tmpA.set(x + px * s, e.y + 0.5, z + pz * s); tmpB.set(e.x + px * s, e.y + 0.5, e.z + pz * s);
      if (!S.world.los(tmpA, tmpB)) return false;
    }
    return true;
  }
  // contest: an entry point just outside the boards with a clear way in, nearest to the bot's bearing (null: straight in)
  function approachPoint(a, e, skip = null) {
    if (clearPath(a.pos.x, a.pos.z, e)) return null;
    const me = Math.atan2(a.pos.z - e.z, a.pos.x - e.x), r = C.cover.ringRadius + 1.6;
    let best = null, bd = Infinity;
    for (let i = 0; i < 24; i++) {
      const g = (i / 24) * Math.PI * 2, x = e.x + Math.cos(g) * r, z = e.z + Math.sin(g) * r;
      if (skip && Math.hypot(x - skip.x, z - skip.z) < 1) continue;
      if (!S.world.inside(x, z) || !clearPath(x, z, e)) continue;
      const d = Math.abs(wrap(g - me));
      if (d < bd) { bd = d; best = { x, z }; }
    }
    return best;
  }

  /**
   * a: bot actor, B: brain state, h: step, api: { moveToward(p, run, face), turnTo(yaw, pitch, h), aimAngles(e),
   * setState(s), visibleEnemies(), D (difficulty table), R (rng) }. Returns true when it drove the bot this step.
   */
  function think(a, B, h, api) {
    // ---- holders use their item
    if (sys.active(a)) {
      B.ad = null;
      const item = a.ad.item;
      // sky: decide a hop here; preMove (after the brain) stands the bot up and jumps, so crouching in cover can't swallow it
      if (item === 'sky_pack') { if (a.onGround && !a.adHop && rand() < C.bots.skyJumpPerSec * h) a.adHop = true; return false; }
      if (item === 'shadow_blade') return shadow(a, B, h, api);
      return false; // heavy / pulse: just shoot
    }
    const ad = B.ad;
    if (!ad) return false;
    const e = sys.st.ents.get(ad.ent);
    if (!e) { B.ad = null; return false; }
    const dx = e.x - a.pos.x, dz = e.z - a.pos.z, d = Math.hypot(dx, dz);
    const inside = d < C.ring.radius - 0.5;
    // combat interrupts: any visible enemy for a bot watching from its overwatch spot; on the way in only a close one
    // (snipers far away are ignored: the bot runs for it); a contest bot inside the ring commits to the 1 s grab
    if (B.target && B.visible) {
      const watching = ad.role === 'overwatch' && ad.arrivedT > 0;
      if (watching || (!(ad.role === 'contest' && inside) && (B.dist ?? 0) < C.bots.fightRange)) return false;
    }
    if (B.state !== 'patrol' && B.state !== 'hunt') api.setState('patrol');
    if (ad.role === 'contest') {
      B.wantAds = 0; B.intent.crouch = false;
      if (a.weapon !== 'sniper' && a.weapon !== 'knife') S.equip(a, 'sniper');
      if (!inside) {
        // with cover boards up: walk to an entry point just outside them with a clear way in (nearest to the bot's
        // bearing; re-picked when the boards change or the bot got stuck there), then straight in through the gap
        const set = sys.st.boards.get(e.id) || null;
        if (ad.boards !== set) { ad.boards = set; ad.entry = undefined; }
        if (ad.entry === undefined) ad.entry = set ? approachPoint(a, e) : null;
        if (ad.entry && Math.hypot(ad.entry.x - a.pos.x, ad.entry.z - a.pos.z) < 0.8) ad.entry = null;
        const tgt = ad.entry || e;
        const n0 = blocked.length;
        goTo(a, ad, tgt.x, tgt.z, h, api);
        if (blocked.length > n0 && set && d < C.cover.ringRadius + 3) ad.entry = approachPoint(a, e, ad.entry) || null; // stuck at the boards
        if (a.yawTarget !== undefined) api.turnTo(a.yawTarget, 0, h);
        ad.arrivedT = 0;
      } else {
        // strafe across the centre on a random axis, facing out (where shots would come from)
        ad.arrivedT += h; ad.strafeT -= h;
        if (ad.strafeT <= 0) { ad.strafeT = C.bots.strafeSec * (0.7 + rand() * 0.6); ad.strafeSide = -ad.strafeSide; }
        const s = C.bots.strafeHalf * ad.strafeSide;
        api.moveToward({ x: e.x + Math.cos(ad.axis) * s, z: e.z + Math.sin(ad.axis) * s }, true, false);
        api.turnTo(Math.atan2(dx, dz) + ad.arrivedT * 0.6, 0, h); // face out from the centre, slowly scanning around
      }
      sys.log.botActs[a.id] = 'contest';
      return true;
    }
    if (ad.role === 'overwatch') {
      if (!ad.spot) { ad.spot = overwatchSpot(a, e); if (!ad.spot) { B.ad = null; return false; } }
      const arrived = goTo(a, ad, ad.spot.x, ad.spot.z, h, api);
      if (!arrived) { if (a.yawTarget !== undefined) api.turnTo(a.yawTarget, 0, h); B.wantAds = 0; ad.arrivedT = 0; }
      else {
        ad.arrivedT += h;
        B.intent.mx = B.intent.mz = 0; B.intent.crouch = false;
        if (a.weapon !== 'sniper') S.equip(a, 'sniper');
        tmpA.set(a.pos.x, a.pos.y + a.eye, a.pos.z);
        const yaw = Math.atan2(-(e.x - a.pos.x), -(e.z - a.pos.z)), pitch = Math.atan2(e.y + 0.8 - tmpA.y, Math.hypot(e.x - a.pos.x, e.z - a.pos.z));
        api.turnTo(yaw, pitch, h);
        B.wantAds = ad.arrivedT > 0.4 ? 1 : 0;
      }
      sys.log.botActs[a.id] = arrived ? 'overwatch-watch' : 'overwatch-move';
      return true;
    }
    return false;
  }

  function shadow(a, B, h, api) {
    if (a.weapon !== 'knife') S.equip(a, 'knife', a.knife);
    B.wantAds = 0; B.intent.crouch = false;
    const vis = api.visibleEnemies();
    const t = vis.find((v) => v.d < C.bots.shadowRushRange);
    if (!t) { // nobody in sight: keep moving (patrol waypoints) with the knife out
      if (!B.goal || api.moveToward(B.goal, true)) B.goal = api.pickWaypoint();
      if (a.yawTarget !== undefined) api.turnTo(a.yawTarget, 0, h);
      sys.log.botActs[a.id] = 'shadow-roam';
      return true;
    }
    const e = t.e;
    B.target = e; B.visible = true;
    api.moveToward(e.pos, true, false);
    const ang = api.aimAngles(e); api.turnTo(ang.yaw, ang.pitch * 0.3, h);
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
    const dx = e.pos.x - a.pos.x, dz = e.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    B.intent.mz = (dx * fx + dz * fz) > 1.1 ? 1 : 0; B.intent.mx = clamp((dx * rx + dz * rz) * 0.8, -1, 1);
    if (d < C.bots.shadowDashRange && d > 2.2 && (a.dashCd || 0) <= 0) sys.dash(a, { x: dx / d, z: dz / d });
    if (d < 1.75 && Math.abs(wrap(ang.yaw - a.yaw)) < 0.5) S.melee(a, false);
    sys.log.botActs[a.id] = 'shadow-rush';
    return true;
  }

  /** host, every frame while bots play: probe the walk grid ahead of time */
  function idle() { if (S.actors.some((a) => a.isBot && !a.dummy)) getNav().idle(); }

  return { assignRoles, clearRoles, think, boardsChanged, idle, nav: () => nav };
}
