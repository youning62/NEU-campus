// 狙击对局 Sniper Duel — 空投 Airdrop: the mechanic (logic only; looks in visuals.js, UI in hud.js, numbers in
// airdropConfig.ts). Created by the mode's enter(); everything it builds goes away with dispose().
//
// Authority: the host (or single player) runs the rhythm, landing, pickup progress, item choice, effect timers, death
// drops, scoring and the one-shot rules. Every state change goes out through the mode's emit() as an event
// { e: 'ad', k: <kind>, ... } and is applied by apply() on every peer (host included), exactly like the mode's own
// events. Pickup progress / holder timers ride on the 20 Hz snapshot (netSnap / applyNetSnap); a late joiner gets the
// whole state in the welcome message (snapshot / restore).
// Guests move client-side, so they apply their own movement effects locally (low gravity, speed, dash) and their own
// x-ray / crosshair; the host validates heavy and melee one-shots against its own holder state.
//
// Event bus: airdrop.on(name, cb) for spawn, land, pickupProgress, pickup, effectEnd, holderKilled, drop, dropPickup,
// coverRemoved (+ crateRemoved, dropRemoved, rounds, dash). The visual layer and the HUD subscribe; audio can too.
//
// Hooks the mode calls (each marked // [airdrop] at the call site):
//   step(h) render(dt) apply(ev) matchStart() matchEnd() edge(a, e) blocksWalk(a) preMove(a, intent, h) noSpread(a)
//   fired(a, dir) consumeShot(a) shotDone(a, adShot) damage(att, vic, dmg, info) kill(att, vic, kill, info)
//   afterKill(att, vic) snapshot() restore(s) netSnap() applyNetSnap(s) botThink(a, B, h, api) dispose()
import * as THREE from 'three';
import { AIRDROP } from './airdropConfig.ts';
import { createLanding } from './landing.js';
import { createAirdropHUD } from './hud.js';
import { createAirdropVisuals } from './visuals.js';
import { createAirdropBots } from './bots.js';
import { MOVE } from '../player-fps.js';
import { SNIPER } from '../weapons/sniper.js';
import { hitboxes } from '../hitreg.js';
import { rng } from '../anim.js';

export const ITEMS = ['heavy_sniper', 'pulse_sniper', 'sky_pack', 'shadow_blade'];
const RIFLE = new Set(['heavy_sniper', 'pulse_sniper']);
const TIMED = new Set(['sky_pack', 'shadow_blade']);
const r2 = (v) => Math.round(v * 100) / 100;
const clone = (o) => JSON.parse(JSON.stringify(o));
const DASH_KEYS = ['ShiftLeft', 'ShiftRight', 'KeyF'];

/**
 * env: { S (the mode session), emit(ev), equip(a, kind, idx), H (fixed step) }
 */
export function createAirdrop(env) {
  const { S, emit, equip, H } = env;
  const { ctx, world, arena, me, vm } = S;
  const C = clone(AIRDROP);
  const q = new URLSearchParams(location.search);
  if (S.cfg.airdrop === undefined) S.cfg.airdrop = q.get('airdrop') === '0' ? 0 : q.get('airdrop') === '1' ? 1 : (C.enabledDefault ? 1 : 0);
  const guest = () => S.net?.role === 'guest';
  /** airdrops on for this session: the match toggle, or in the 训练场 training range its own toggle (default off) */
  const enabled = () => !!(S.training ? S.cfg.trainAirdrop : S.cfg.airdrop);
  const esc = (s) => String(s);
  // The airdrop's own RNG, used by every airdrop roll (regular timer, landing spot, boards, item, bot roles). With
  // ?sniperseed it IS the mode's seeded S.rand, so tests replay exactly. Without it, it is seeded from
  // crypto.getRandomValues: the mode's default seed is fixed, so S.rand alone would replay the same stream every visit.
  const seeded = q.has('sniperseed');
  const cryptoSeed = () => { const u = new Uint32Array(1); if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(u); else u[0] = Math.random() * 4294967296; return u[0] || 1; };
  const freshRng = () => rng(cryptoSeed());
  const AR = seeded ? S.rand : freshRng();

  // ---- state
  const st = {
    ents: new Map(),       // id -> crate { kind:'crate', x, y, z, fall, t, landed, progress: Map, lead, leadId } | drop { kind:'drop', item, rounds, timeLeft, ... }
    boards: new Map(),     // crate id -> { defs: [{x, y, z, yaw}], handles: [world box ids], removeIn: null | s }
    nextId: 1,
    running: false,        // host: rhythm on (phase 'play' + toggle)
    regT: 0, regTarget: 50, stT: 0,
  };
  const holders = new Set(); // actors with an effect (also catches holders that leave the game)
  const log = { spawns: [], picks: [], ends: [], drops: [], roles: [], botActs: {}, bus: [], banners: [], dashes: [], shots: [] };

  // ---- event bus
  const subs = new Map();
  function on(name, cb) { if (!subs.has(name)) subs.set(name, []); subs.get(name).push(cb); return () => { const l = subs.get(name); const i = l.indexOf(cb); if (i >= 0) l.splice(i, 1); }; }
  function fire(name, data = {}) {
    if (name !== 'pickupProgress' && log.bus.length < 500) log.bus.push(name);
    for (const cb of subs.get(name) || []) { try { cb(data); } catch (e) { console.error('[airdrop] bus ' + name, e); } }
  }

  // ---- helpers
  const byId = (id) => S.actors.find((a) => a.id === id);
  const nameOf = (a) => (a ? a.name : '?');
  const itemName = (it) => C.items.names[it] || it;
  function active(a) { const d = a && a.ad; return !!d && (RIFLE.has(d.item) ? d.rounds > 0 : d.timeLeft > 0); }
  function goldHeld(a) { const it = a.ad?.item; return it === 'shadow_blade' ? a.weapon === 'knife' : RIFLE.has(it) ? a.weapon === 'sniper' : !!it; }
  function rollRegular() { return C.spawn.regularMinSec + AR() * (C.spawn.regularMaxSec - C.spawn.regularMinSec); }
  function resetTimers() { st.regT = 0; st.regTarget = rollRegular(); st.stT = 0; }
  function pickItem(rand = AR) {
    const w = C.items.weights, tot = ITEMS.reduce((s, k) => s + Math.max(0, w[k] || 0), 0);
    let r = rand() * tot;
    for (const k of ITEMS) { r -= Math.max(0, w[k] || 0); if (r < 0) return k; }
    return ITEMS[ITEMS.length - 1];
  }
  function amountOf(item) { return RIFLE.has(item) ? { rounds: C[item === 'heavy_sniper' ? 'heavy' : 'pulse'].rounds, time: 0 } : { rounds: 0, time: C[item === 'sky_pack' ? 'sky' : 'shadow'].durationSec }; }
  function amountText(item, rounds, time) { return RIFLE.has(item) ? `剩 ${rounds} 发` : `剩 ${Math.ceil(time)} 秒`; }
  function aliveSpots() { return S.actors.filter((a) => a.alive && a.spawned !== false && !a.spectator).map((a) => ({ x: a.pos.x, z: a.pos.z })); }

  const landing = createLanding(world, arena, C, ctx.scene, S.group);
  const hud = createAirdropHUD(S.hud.root, { onDebug: (a, item) => debugAction(a, item), names: Object.fromEntries(ITEMS.map((k) => [k, C.items.short[k]])) });
  const sys = { C, S, st, log, on, fire, active, goldHeld, hud, rand: AR, dash: (a, dir) => requestDash(a, dir) };
  const vis = createAirdropVisuals(sys);
  const bots = createAirdropBots(sys);

  // ---- effects (all peers) -----------------------------------------------------------------------------------
  function jumpVelFor(apex, gMul) { const g = MOVE.gravity * gMul; return Math.sqrt(2 * g * apex) + 0.5 * g * H; } // half-step correction: the discrete apex lands on `apex`
  function applyMods(a) {
    const it = a.ad?.item;
    a.speedMul = it === 'shadow_blade' ? C.shadow.speedMul : 1;
    a.gravMul = it === 'sky_pack' ? C.sky.gravityMul : 1;
    a.jumpVel = it === 'sky_pack' ? jumpVelFor(C.sky.jumpApex, C.sky.gravityMul) : undefined;
    a.noSway = it === 'pulse_sniper';
    a.animSpeed = it === 'shadow_blade' ? C.shadow.animSpeed : 1;
  }
  function setDashKeys(on) { for (const k of DASH_KEYS) S.input.setOverride?.(k, on ? 'dash' : null); }
  function giveEffect(a, item, rounds, time, how) {
    if (a.ad) endEffect(a, 'replaced', true);
    a.ad = { item, rounds: RIFLE.has(item) ? rounds : 0, timeLeft: TIMED.has(item) ? time : 0, held: 0, how };
    if (RIFLE.has(item)) { a.ad.savedMag = a.mag; a.ad.savedNoReload = a.noReload; a.noReload = true; } // port: own 3-round count, R / auto-reload suspended
    holders.add(a);
    applyMods(a);
    const local = a === me || (a.isBot && !guest());
    if (local && a.alive) {
      if (RIFLE.has(item)) equip(a, 'sniper');
      else if (item === 'shadow_blade') equip(a, 'knife', a.knife);
    }
    if (a === me && item === 'shadow_blade') setDashKeys(true);
    log.picks.push({ id: a.id, item, rounds, time: r2(time), how, t: +S.time.toFixed(2) });
  }
  function endEffect(a, reason, silent = false) {
    const ad = a.ad; if (!ad) return;
    a.ad = null; holders.delete(a);
    if (RIFLE.has(ad.item)) { if (ad.savedMag !== undefined) a.mag = ad.savedMag; a.noReload = ad.savedNoReload ?? false; }
    applyMods(a);
    a.dashT = 0; a.dashReq = null;
    if (a === me) setDashKeys(false);
    log.ends.push({ id: a.id, item: ad.item, reason, t: +S.time.toFixed(2) });
    fire('effectEnd', { actor: a, item: ad.item, reason, silent });
  }

  // ---- host: rhythm, spawn, land, pickup -------------------------------------------------------------------------
  function spawn(opts = {}) {
    let spot;
    if (opts.at) spot = { x: opts.at.x, z: opts.at.z, y: landing.surfaceY(opts.at.x, opts.at.z) };
    else if (opts.near) spot = landing.choose([], AR, { near: opts.near });
    else spot = landing.choose(aliveSpots(), AR);
    if (!spot) { st.regT = Math.max(0, st.regTarget - 1); return null; }
    const id = st.nextId++;
    emit({ e: 'ad', k: 'spawn', id, x: r2(spot.x), y: +spot.y.toFixed(3), z: r2(spot.z), fall: C.fall.durationSec, why: opts.why || 'regular' });
    return id;
  }
  function placeBoards(e) {
    const Cc = C.cover, out = [];
    const base = AR() * Math.PI * 2, jit = (Cc.angleJitterDeg * Math.PI) / 180, yj = (Cc.yawJitterDeg * Math.PI) / 180;
    for (let i = 0; i < Cc.count; i++) {
      const ang = base + (i / Cc.count) * Math.PI * 2 + (AR() * 2 - 1) * jit;
      const x = e.x + Math.cos(ang) * Cc.ringRadius, z = e.z + Math.sin(ang) * Cc.ringRadius;
      const yaw = Math.atan2(-Math.cos(ang), -Math.sin(ang)) + (AR() * 2 - 1) * yj; // long side along the tangent (+ jitter)
      out.push({ x: r2(x), y: +landing.surfaceY(x, z, world.groundAt(x, z, e.y + 1)).toFixed(3), z: r2(z), yaw: +yaw.toFixed(3) }); // on the drawn ground
    }
    return out;
  }
  function pickupStep(e, h) {
    const R = C.ring.radius;
    let best = null;
    for (const a of S.actors) {
      const p = e.progress.get(a.id) || 0;
      const ok = a.alive && a.spawned !== false && !a.spectator && !a.dummy && (C.holder.holderCanPickup || !active(a)); // training dummies never pick up
      const inside = ok && Math.hypot(a.pos.x - e.x, a.pos.z - e.z) <= R && Math.abs(a.pos.y - e.y) <= C.ring.verticalTol;
      if (inside) { const np = p + h; e.progress.set(a.id, np); if (!best || np > best.p + 1e-9) best = { a, p: np }; }
      else if (p) e.progress.delete(a.id);
    }
    const lead = best ? best.p : 0, leadId = best ? best.a.id : null;
    if (lead !== e.lead || leadId !== e.leadId) { e.lead = lead; e.leadId = leadId; fire('pickupProgress', { ent: e, lead, leadId }); }
    if (best && best.p >= C.ring.pickupSec - 1e-6) {
      const a = best.a;
      if (e.kind === 'crate') { const item = e.forceItem || pickItem(), am = amountOf(item); emit({ e: 'ad', k: 'pickup', id: e.id, by: a.id, item, rounds: am.rounds, time: am.time }); }
      else emit({ e: 'ad', k: 'dropPickup', id: e.id, by: a.id, item: e.item, rounds: e.rounds, time: r2(e.timeLeft) });
    }
  }
  function emitEnd(a, reason) { emit({ e: 'ad', k: 'end', by: a.id, reason }); }
  function hostStep(h) {
    if (S.phase !== 'play') return;
    for (const e of [...st.ents.values()]) {
      e.t += h;
      if (e.kind === 'crate' && !e.landed && e.t >= e.fall - 1e-9) emit({ e: 'ad', k: 'land', id: e.id, b: placeBoards(e) });
      if (e.kind === 'drop' && e.t >= C.drop.expireSec) { emit({ e: 'ad', k: 'expire', id: e.id }); continue; }
      if (st.ents.has(e.id) && (e.kind === 'drop' || e.landed)) pickupStep(e, h);
    }
    for (const [id, b] of st.boards) if (b.removeIn !== null) { b.removeIn -= h; if (b.removeIn <= 0) emit({ e: 'ad', k: 'cover', id }); }
    for (const a of S.actors) {
      if (!a.ad) continue;
      const ad = a.ad;
      if (TIMED.has(ad.item)) { ad.timeLeft = Math.max(0, ad.timeLeft - h); if (ad.timeLeft <= 1e-9) { emitEnd(a, 'time'); continue; } }
      if (C.holder.maxHoldSec > 0) { ad.held += h; if (ad.held >= C.holder.maxHoldSec) { emitEnd(a, 'time'); continue; } }
    }
    // holders that left the game (host): their effect drops where they stood
    for (const a of [...holders]) if (!S.actors.includes(a)) { dropFrom(a, null); endEffect(a, 'left', true); }
    if (st.running) {
      const n = st.ents.size;
      if (n === 0) st.regT += h;
      st.stT += h;
      if (n < C.spawn.maxOnMap) {
        if (C.spawn.stalemateSec > 0 && st.stT >= C.spawn.stalemateSec) spawn({ why: 'stalemate' }); // 0 = off (default)
        else if (st.regT >= st.regTarget) spawn({ why: 'regular' });
      }
    }
  }
  function guestStep(h) {
    for (const e of st.ents.values()) e.t += h;
    for (const a of S.actors) if (a.ad && TIMED.has(a.ad.item)) a.ad.timeLeft = Math.max(0, a.ad.timeLeft - h);
  }
  function step(h) {
    for (const a of S.actors) if (a.dashCd > 0) a.dashCd = Math.max(0, a.dashCd - h);
    if (guest()) guestStep(h); else hostStep(h);
  }

  // ---- death drops ------------------------------------------------------------------------------------------------
  const _p = new THREE.Vector3();
  function dropSpot(pos) {
    // the drop sits where the holder died, snapped to the ground, nudged so its ring stays clear of walls
    _p.set(pos.x, world.groundAt(pos.x, pos.z, pos.y + 0.6), pos.z);
    const R = C.ring.radius;
    for (let i = 0; i < 2; i++) { ctx.colliders.resolve(_p, R, 1.8); world.resolveLocal(_p, R, 1.8); }
    world.bound(_p, 0.6);
    _p.y = landing.surfaceY(_p.x, _p.z, world.groundAt(_p.x, _p.z, pos.y + 0.6)); // on the drawn ground (e.g. brick paving)
    return _p;
  }
  function dropFrom(vic, killer) {
    const ad = vic.ad; if (!ad) return;
    if (!active(vic)) { emitEnd(vic, 'death'); return; }
    const p = dropSpot(vic.pos);
    emit({ e: 'ad', k: 'drop', id: st.nextId++, from: vic.id, fromName: vic.name, killer: killer ? killer.id : null, x: r2(p.x), y: r2(p.y), z: r2(p.z), item: ad.item, rounds: ad.rounds, time: r2(ad.timeLeft) });
  }

  // ---- apply: every peer -------------------------------------------------------------------------------------------
  function newEnt(o) { return { progress: new Map(), lead: 0, leadId: null, t: 0, ...o }; }
  function addBoardSet(id, defs, removeIn = null) {
    removeBoardSet(id, true);
    const handles = defs.map((d) => world.addBox({ x: d.x, z: d.z, y0: d.y, w: C.cover.width, d: C.cover.thick, h: C.cover.height, yaw: d.yaw }));
    st.boards.set(id, { defs, handles, removeIn });
    if (!guest()) bots.boardsChanged(defs); // the bots' walk grid
  }
  function removeBoardSet(id, silent = false) {
    const b = st.boards.get(id); if (!b) return;
    for (const h of b.handles) world.removeBox(h);
    st.boards.delete(id);
    if (!guest()) bots.boardsChanged(b.defs);
    if (!silent) fire('coverRemoved', { id });
  }
  function apply(ev) {
    switch (ev.k) {
      case 'spawn': {
        for (const id of [...st.boards.keys()]) removeBoardSet(id); // old boards go when the next airdrop spawns
        const e = newEnt({ id: ev.id, kind: 'crate', x: ev.x, y: ev.y, z: ev.z, fall: ev.fall, landed: false });
        st.ents.set(e.id, e);
        st.nextId = Math.max(st.nextId, ev.id + 1);
        if (!guest()) { resetTimers(); bots.assignRoles(e); }
        log.spawns.push({ id: e.id, x: e.x, z: e.z, why: ev.why, t: +S.time.toFixed(2) });
        fire('spawn', { ent: e, why: ev.why });
        break;
      }
      case 'land': {
        const e = st.ents.get(ev.id); if (!e) break;
        e.landed = true; e.t = Math.max(e.t, e.fall);
        addBoardSet(e.id, ev.b);
        fire('land', { ent: e, boards: ev.b });
        break;
      }
      case 'pickup': case 'dropPickup': {
        const e = st.ents.get(ev.id), a = byId(ev.by);
        st.ents.delete(ev.id);
        if (ev.k === 'pickup') { const b = st.boards.get(ev.id); if (b && !guest()) b.removeIn = C.cover.removeAfterSec; }
        if (!guest()) bots.clearRoles(ev.id);
        if (a) giveEffect(a, ev.item, ev.rounds, ev.time, ev.k === 'pickup' ? 'crate' : 'drop');
        fire(ev.k, { id: ev.id, ent: e, actor: a, item: ev.item, rounds: ev.rounds, time: ev.time });
        break;
      }
      case 'grant': { // debug: give an item directly
        const a = byId(ev.by); if (!a) break;
        giveEffect(a, ev.item, ev.rounds, ev.time, 'debug');
        fire('pickup', { id: null, actor: a, item: ev.item, rounds: ev.rounds, time: ev.time, debug: true });
        break;
      }
      case 'rounds': { const a = byId(ev.by); if (a?.ad) a.ad.rounds = ev.n; fire('rounds', { actor: a, n: ev.n }); break; }
      case 'end': { const a = byId(ev.by); if (a) endEffect(a, ev.reason); break; }
      case 'drop': {
        const v = byId(ev.from), k = ev.killer ? byId(ev.killer) : null;
        if (v) endEffect(v, 'death', true);
        const e = newEnt({ id: ev.id, kind: 'drop', x: ev.x, y: ev.y, z: ev.z, item: ev.item, rounds: ev.rounds, timeLeft: ev.time });
        st.ents.set(e.id, e);
        st.nextId = Math.max(st.nextId, ev.id + 1);
        log.drops.push({ id: e.id, from: ev.from, killer: ev.killer, item: ev.item, rounds: ev.rounds, time: ev.time, x: ev.x, z: ev.z, t: +S.time.toFixed(2) });
        if (!guest()) bots.assignRoles(e);
        fire('holderKilled', { killer: k, victim: v, victimName: ev.fromName, item: ev.item });
        fire('drop', { ent: e, killer: k, victim: v });
        break;
      }
      case 'expire': { st.ents.delete(ev.id); if (!guest()) bots.clearRoles(ev.id); fire('dropRemoved', { id: ev.id, expired: true }); break; }
      case 'remove': { const e = st.ents.get(ev.id); st.ents.delete(ev.id); if (!guest()) bots.clearRoles(ev.id); fire(e?.kind === 'drop' ? 'dropRemoved' : 'crateRemoved', { id: ev.id }); break; }
      case 'cover': removeBoardSet(ev.id); break;
      case 'state': restore(ev.s); break;
    }
  }
  function clearAll(reason) {
    for (const a of [...holders]) endEffect(a, reason, true);
    for (const id of [...st.ents.keys()]) { const e = st.ents.get(id); st.ents.delete(id); fire(e.kind === 'drop' ? 'dropRemoved' : 'crateRemoved', { id }); }
    for (const id of [...st.boards.keys()]) removeBoardSet(id);
    bots.clearRoles(null);
    hud.progress(null);
  }
  function matchStart() {
    clearAll('reset');
    for (const a of S.actors) { a.dashCd = 0; a.dashT = 0; a.dashReq = null; a.adHop = false; }
    st.running = !guest() && enabled();
    resetTimers();
  }
  function matchEnd() { clearAll('matchEnd'); st.running = false; }

  // ---- shooting / damage / score hooks (host-side rules; fired() runs for every locally simulated shooter) --------
  function fired(a, d) {
    const ad = a.ad;
    let kick = 1;
    if (ad && RIFLE.has(ad.item) && ad.rounds > 0) {
      if (ad.item === 'heavy_sniper') {
        const L = Math.hypot(d.x, d.z) || 1;
        a.vel.x -= (d.x / L) * C.heavy.knockback; a.vel.z -= (d.z / L) * C.heavy.knockback;
        kick = C.heavy.viewKickMul;
      }
      if (guest() && a === me) ad.rounds--; // prediction; the host's 'rounds' / 'end' event is authoritative
    }
    return kick;
  }
  /** host: a rifle shot by `a` is being resolved: spend an airdrop round. -> { item, left, last } | null */
  function consumeShot(a) {
    const ad = a.ad;
    if (!ad || !RIFLE.has(ad.item) || ad.rounds <= 0) return null;
    ad.rounds--;
    const r = { item: ad.item, left: ad.rounds, last: ad.rounds === 0 };
    log.shots.push({ id: a.id, ...r, t: +S.time.toFixed(2) });
    return r;
  }
  function shotDone(a, adShot) {
    if (!adShot) return;
    if (adShot.left > 0) emit({ e: 'ad', k: 'rounds', by: a.id, n: adShot.left });
    else if (a.ad) emitEnd(a, 'used');
  }
  function damage(att, vic, dmg, info) {
    if (!att || att === vic) return dmg;
    if (info.w === 'sniper' && info.ad?.item === 'heavy_sniper') return Math.max(dmg, vic.hp); // any part kills
    if (info.w === 'knife' && active(att) && att.ad.item === 'shadow_blade') return Math.max(dmg, vic.hp); // every melee hit kills
    return dmg;
  }
  function kill(att, vic, isKill, info) {
    const out = { pts: 0, impMul: 1, spin: 0 };
    if (!isKill) return out;
    st.stT = 0; // the stalemate timer counts from the last kill
    if (!att || att === vic) return out;
    const P = C.points;
    const holderK = active(att) || !!info.ad, bounty = active(vic);
    const kp = holderK ? P.holderKill : P.normal;
    out.pts = !bounty ? kp : (P.stackMode === 'sum' && holderK ? kp + P.bounty : Math.max(kp, P.bounty));
    out.bounty = bounty; out.holderKill = holderK;
    if (info.w === 'sniper' && info.ad?.item === 'heavy_sniper') { out.impMul = C.heavy.ragdollImpulseMul; out.spin = C.heavy.ragdollSpinMul; }
    return out;
  }
  function afterKill(att, vic) { if (vic.ad) dropFrom(vic, att); }

  // ---- movement / input hooks (local) ------------------------------------------------------------------------------
  function requestDash(a, dir = null) {
    if (!a.alive || !active(a) || a.ad.item !== 'shadow_blade' || (a.dashCd || 0) > 0 || (a.dashT || 0) > 0) return false;
    a.dashReq = { dir };
    return true;
  }
  function edge(a, e) {
    if (e !== 'dash') return false;
    requestDash(a);
    return true;
  }
  function blocksWalk(a) { return active(a) && a.ad.item === 'shadow_blade'; }
  function preMove(a, intent, h) {
    if (a.adHop) { // a sky_pack bot's hop (bots.js): stand up, then jump
      if (!a.alive || !active(a) || a.ad.item !== 'sky_pack') a.adHop = false;
      else if (intent) { intent.crouch = false; if (a.onGround && a.crouch < 0.6) { intent.jump = true; a.adHop = false; } }
    }
    if (a.dashReq && active(a)) {
      let dx, dz;
      if (a.dashReq.dir) { dx = a.dashReq.dir.x; dz = a.dashReq.dir.z; }
      else {
        const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
        dx = fx * (intent?.mz || 0) + rx * (intent?.mx || 0); dz = fz * (intent?.mz || 0) + rz * (intent?.mx || 0);
        if (Math.hypot(dx, dz) < 0.1) { dx = fx; dz = fz; } // no input: the facing direction
      }
      const L = Math.hypot(dx, dz) || 1;
      a.dashDir = { x: dx / L, z: dz / L }; a.dashT = C.shadow.dashSec; a.dashCd = C.shadow.dashCooldownSec;
      a.dashAcc = { x: 0, z: 0 }; // the dash's own displacement (walls included, normal movement excluded)
      log.dashes.push({ id: a.id, x: r2(a.pos.x), z: r2(a.pos.z), dir: [r2(a.dashDir.x), r2(a.dashDir.z)], t: +S.time.toFixed(2) });
      fire('dash', { actor: a });
    }
    a.dashReq = null;
    if (!(a.dashT > 0)) return;
    const dt = Math.min(h, a.dashT), dist = (C.shadow.dashDist / C.shadow.dashSec) * dt;
    const n = Math.max(1, Math.ceil(dist / C.shadow.dashSubstep)), bx = a.pos.x, bz = a.pos.z;
    for (let i = 0; i < n; i++) {
      a.pos.x += (a.dashDir.x * dist) / n; a.pos.z += (a.dashDir.z * dist) / n;
      world.resolve(a.pos, MOVE.radius, MOVE.height - a.crouch * 0.6); // collides with walls, cover, boards, bounds
    }
    if (a.dashAcc) { a.dashAcc.x += a.pos.x - bx; a.dashAcc.z += a.pos.z - bz; }
    a.dashT -= dt;
    if (a.dashT <= 1e-9) {
      a.dashT = 0;
      for (let i = log.dashes.length - 1; i >= 0; i--) if (log.dashes[i].id === a.id) { if (a.dashAcc) log.dashes[i].dist = r2(Math.hypot(a.dashAcc.x, a.dashAcc.z)); break; }
    }
  }
  function noSpread(a) { return active(a) && a.ad.item === 'sky_pack' && !a.onGround; }

  // ---- HUD wiring (banners for everyone) ------------------------------------------------------------------------
  on('spawn', (d) => { if (!d.restore) { hud.banner('空投来袭！Airdrop incoming', 'big'); S.audio.boop?.(); } });
  on('land', (d) => { if (!d.restore) hud.banner('空投已落地 Airdrop landed'); });
  on('pickup', (d) => { if (d.actor && !d.restore) hud.banner(`${nameOf(d.actor)} 拿到了 ${itemName(d.item)}`, 'big'); if (d.actor === me) S.audio.kill?.(); });
  on('dropPickup', (d) => { if (d.actor) hud.banner(`${nameOf(d.actor)} 接手了 ${itemName(d.item)}（${amountText(d.item, d.rounds, d.time)}）`); });
  on('effectEnd', (d) => { if (!d.silent) hud.banner(`${nameOf(d.actor)} 的 ${itemName(d.item)} 效果结束 · effect over`); });
  on('holderKilled', (d) => { const vn = d.victim ? d.victim.name : d.victimName || '?'; hud.banner(d.killer ? `${nameOf(d.killer)} 反杀空投持有者 ${vn} 赏金 +${C.points.bounty}` : `${vn} 的空投掉落了 · dropped`, 'red'); });
  on('dropRemoved', (d) => { if (d.expired) hud.banner('掉落的空投已消失 · drop expired'); });
  on('effectEnd', (d) => { if (d.actor === me) hud.xhair(false); });

  // ---- per frame --------------------------------------------------------------------------------------------------
  function render(dt) {
    if (!guest() && enabled()) { landing.idle(); bots.idle(); } // background: drawn-ground grid / vet one more landing candidate; bots' walk grid
    vis.update(dt, S.manual ? 0 : S.acc, performance.now() / 1000);
    // local HUD: own progress, badge, dash cooldown, sky crosshair
    let myP = 0, myKind = null;
    for (const e of st.ents.values()) { const p = e.progress.get(me.id) || 0; if (p > myP) { myP = p; myKind = e.kind; } }
    hud.progress(myP > 0 && me.alive ? myP / C.ring.pickupSec : null, myKind === 'drop' ? '接手 Taking over…' : '拾取空投 Picking up…');
    if (active(me) && me.alive) {
      const ad = me.ad;
      hud.badge({ name: '★ ' + itemName(ad.item), detail: RIFLE.has(ad.item) ? `剩 ${ad.rounds} 发 rounds · 无需换弹` : `${ad.timeLeft.toFixed(1)} 秒 s` + (ad.item === 'shadow_blade' ? ' · Shift / F 冲刺 dash' : '') });
      hud.dash(ad.item === 'shadow_blade' ? (me.dashCd || 0) / C.shadow.dashCooldownSec : null);
    } else { hud.badge(null); hud.dash(null); }
    const scoped = me.weapon === 'sniper' && me.ads > SNIPER.adsReady;
    hud.xhair(me.alive && active(me) && me.ad.item === 'sky_pack' && !scoped && !S.camOverride);
    hud.update(dt, debugText);
  }

  // ---- net: snapshot (welcome), per-snapshot progress -------------------------------------------------------------
  function snapshot() {
    return {
      ents: [...st.ents.values()].map((e) => ({ id: e.id, kind: e.kind, x: e.x, y: e.y, z: e.z, fall: e.fall, t: r2(e.t), landed: !!e.landed, item: e.item, rounds: e.rounds, time: e.timeLeft !== undefined ? r2(e.timeLeft) : undefined })),
      boards: [...st.boards.entries()].map(([id, b]) => ({ id, defs: b.defs })),
      holders: S.actors.filter((a) => a.ad).map((a) => ({ id: a.id, item: a.ad.item, rounds: a.ad.rounds, time: r2(a.ad.timeLeft) })),
      nextId: st.nextId,
    };
  }
  function restore(s) {
    if (!s) return;
    clearAll('restore');
    for (const o of s.ents || []) {
      const e = newEnt(o.kind === 'crate' ? { id: o.id, kind: 'crate', x: o.x, y: o.y, z: o.z, fall: o.fall, t: o.t, landed: o.landed } : { id: o.id, kind: 'drop', x: o.x, y: o.y, z: o.z, item: o.item, rounds: o.rounds, timeLeft: o.time, t: o.t });
      st.ents.set(e.id, e);
      if (e.kind === 'crate') fire('spawn', { ent: e, restore: true }); else fire('drop', { ent: e, restore: true });
    }
    for (const b of s.boards || []) { addBoardSet(b.id, b.defs); const e = st.ents.get(b.id); if (e) fire('land', { ent: e, boards: b.defs, restore: true }); else fire('land', { ent: { id: b.id }, boards: b.defs, restore: true }); }
    for (const hld of s.holders || []) { const a = byId(hld.id); if (a) { giveEffect(a, hld.item, hld.rounds, hld.time, 'restore'); fire('pickup', { id: null, actor: a, item: hld.item, restore: true }); } }
    st.nextId = Math.max(st.nextId, s.nextId || 1);
  }
  function netSnap() {
    const p = [], ht = [];
    for (const e of st.ents.values()) for (const [id, v] of e.progress) p.push([e.id, id, r2(v)]);
    for (const a of S.actors) if (a.ad && TIMED.has(a.ad.item)) ht.push([a.id, r2(a.ad.timeLeft)]);
    return p.length || ht.length ? { p, ht } : null;
  }
  function applyNetSnap(s) {
    for (const e of st.ents.values()) {
      const before = e.lead;
      e.progress.clear();
      let lead = 0, leadId = null;
      for (const [eid, id, v] of s?.p || []) if (eid === e.id) { e.progress.set(id, v); if (v > lead) { lead = v; leadId = id; } }
      e.lead = lead; e.leadId = leadId;
      if (before !== lead) fire('pickupProgress', { ent: e, lead, leadId });
    }
    for (const [id, t] of s?.ht || []) { const a = byId(id); if (a?.ad) a.ad.timeLeft = t; }
  }

  // ---- debug panel (F9) + test hooks --------------------------------------------------------------------------------
  function forward(d) { return { x: me.pos.x - Math.sin(me.yaw) * d, z: me.pos.z - Math.cos(me.yaw) * d }; }
  function debugAction(a, item) {
    if (guest()) { hud.banner('调试仅限房主 · debug is host only'); return false; }
    if (S.phase !== 'play') { hud.banner('先开始对局 · start a match first'); return false; }
    if (a === 'spawn') return spawnNearMe();
    if (a === 'land') return landNow();
    if (a === 'give') return grant(me, item);
    if (a === 'end') { if (me.ad) emitEnd(me, 'debug'); return !!me.ad; }
    return false;
  }
  function spawnNearMe() {
    for (const e of [...st.ents.values()]) if (e.kind === 'crate') emit({ e: 'ad', k: 'remove', id: e.id });
    return spawn({ near: forward(C.landing.nearMeDist), why: 'debug' });
  }
  function landNow() {
    let n = 0;
    for (const e of [...st.ents.values()]) if (e.kind === 'crate' && !e.landed) { e.t = e.fall; emit({ e: 'ad', k: 'land', id: e.id, b: placeBoards(e) }); n++; }
    return n;
  }
  function grant(a, item, amount = null) {
    if (!a || !ITEMS.includes(item)) return false;
    const am = amountOf(item);
    emit({ e: 'ad', k: 'grant', by: a.id, item, rounds: amount ?? am.rounds, time: amount ?? am.time });
    return true;
  }
  function debugText() {
    const lines = [];
    const n = st.ents.size;
    lines.push(`空投 Airdrop ${enabled() ? '开 on' : '关 off'}${S.training ? ' (训练场 training range)' : ''} · phase ${S.phase}${guest() ? ' · guest (host runs it)' : ''}`);
    lines.push(`常规刷新 next regular: ${n ? '暂停 paused (map has ' + n + ')' : Math.max(0, st.regTarget - st.regT).toFixed(1) + ' s'} (target ${st.regTarget.toFixed(1)} s)`);
    lines.push(C.spawn.stalemateSec > 0 ? `僵局 stalemate: ${(C.spawn.stalemateSec - st.stT).toFixed(1)} s since last kill ${st.stT.toFixed(1)} s${n >= C.spawn.maxOnMap ? ' (cap: waits)' : ''}` : '僵局 stalemate: 关 off');
    for (const e of st.ents.values()) {
      if (e.kind === 'crate') lines.push(`箱 crate #${e.id} ${e.landed ? 'landed' : 'falling ' + Math.max(0, e.fall - e.t).toFixed(1) + ' s'} @${e.x.toFixed(1)},${e.z.toFixed(1)} lead ${e.lead.toFixed(2)}${e.leadId ? ' ' + e.leadId : ''}`);
      else lines.push(`掉落 drop #${e.id} ${e.item} ${amountText(e.item, e.rounds, e.timeLeft)} · expires ${Math.max(0, C.drop.expireSec - e.t).toFixed(1)} s · lead ${e.lead.toFixed(2)}`);
    }
    for (const [id, b] of st.boards) lines.push(`掩体 boards #${id}: ${b.handles.length}${b.removeIn !== null ? ' · remove in ' + b.removeIn.toFixed(1) + ' s' : ''}`);
    const hs = S.actors.filter((a) => a.ad);
    lines.push(hs.length ? '持有者 holders: ' + hs.map((a) => `${a.name} ${a.ad.item} ${amountText(a.ad.item, a.ad.rounds, a.ad.timeLeft)}`).join(' | ') : '持有者 holders: -');
    return lines.join('\n');
  }
  const onKey = (e) => {
    if (e.code !== 'F9' || e.repeat) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    e.preventDefault();
    const open = hud.debug();
    if (open) document.exitPointerLock?.();
  };
  window.addEventListener('keydown', onKey);

  vis.compile(ctx.renderer, ctx.camera, ctx.scene);

  const testApi = {
    config: C, st, log, landing, vis, hud, on,
    /** tests: drop every crate / drop / board set / effect and restart the clocks (this peer only) */
    clear() { clearAll('test'); resetTimers(); },
    state() {
      return {
        on: enabled(), running: st.running, regT: r2(st.regT), regTarget: r2(st.regTarget), stT: r2(st.stT),
        ents: [...st.ents.values()].map((e) => ({ id: e.id, kind: e.kind, x: r2(e.x), y: r2(e.y), z: r2(e.z), t: r2(e.t), landed: e.landed, item: e.item, rounds: e.rounds, time: e.timeLeft !== undefined ? r2(e.timeLeft) : undefined, lead: r2(e.lead), leadId: e.leadId, progress: Object.fromEntries([...e.progress].map(([k, v]) => [k, r2(v)])) })),
        boards: [...st.boards.entries()].map(([id, b]) => ({ id, n: b.handles.length, defs: b.defs, removeIn: b.removeIn === null ? null : r2(b.removeIn) })),
        holders: S.actors.filter((a) => a.ad).map((a) => ({ id: a.id, item: a.ad.item, rounds: a.ad.rounds, time: r2(a.ad.timeLeft), active: active(a) })),
        me: { ad: me.ad ? { item: me.ad.item, rounds: me.ad.rounds, time: r2(me.ad.timeLeft) } : null, speedMul: me.speedMul ?? 1, gravMul: me.gravMul ?? 1, jumpVel: me.jumpVel ?? null, noSway: !!me.noSway, animSpeed: me.animSpeed ?? 1, dashCd: r2(me.dashCd || 0), dashT: r2(me.dashT || 0), score: me.score },
        vis: vis.stats, hud: hud.state, worldBoxes: world.dynCount(),
      };
    },
    spawnNear: () => spawnNearMe(),
    spawnAt: (x, z, why = 'test') => { for (const e of [...st.ents.values()]) if (e.kind === 'crate') emit({ e: 'ad', k: 'remove', id: e.id }); return spawn({ at: { x, z }, why }); },
    spawn: (why = 'test') => spawn({ why }),
    land: () => landNow(),
    grant: (item, id = me.id, amount = null) => grant(byId(id), item, amount),
    end: (id = me.id) => { const a = byId(id); if (a?.ad) { emitEnd(a, 'debug'); return true; } return false; },
    forceItem(item) { for (const e of st.ents.values()) if (e.kind === 'crate') e.forceItem = item; },
    debug: (a, item) => debugAction(a, item),
    panel: (on) => hud.debug(on),
    debugText,
    /** fast-forward the airdrop clocks only (no actor movement / combat) by `sec` seconds of fixed steps */
    ff(sec) { const n = Math.round(sec / H); for (let i = 0; i < n; i++) { S.time += H; step(H); } return n; },
    choose: (players) => landing.choose(players || aliveSpots(), AR),
    /** the airdrop RNG: seeded (?sniperseed: it is the mode's S.rand) or crypto-seeded. draws(n): item counts of n rolls
     *  from a fresh unseeded RNG (what a session without ?sniperseed uses); firstItems(k): first roll of k fresh ones;
     *  sample(n): n draws from the live airdrop RNG (advances it: with ?sniperseed that is the mode's stream too) */
    rng: {
      seeded,
      isModeRng: () => AR === S.rand,
      sample: (n = 3) => Array.from({ length: n }, () => AR()),
      draws(n = 4000) { const r = freshRng(), c = Object.fromEntries(ITEMS.map((k) => [k, 0])); for (let i = 0; i < n; i++) c[pickItem(r)]++; return c; },
      firstItems: (k = 20) => Array.from({ length: k }, () => pickItem(freshRng())),
    },
    vet: (c) => landing.vet(c), surfaceY: (x, z) => landing.surfaceY(x, z),
    check: (x, z) => landing.check(x, z),
    /** tests: visible campus geometry on the vertical line through (x, z) between heights y0 and y1 (absolute),
     *  nearest first: [{ name, y, ny (normal y) }]. overhead(x, z): from 0.4 m above the ground up to 60 m (canopies, roofs) */
    probe(x, z, y0, y1) {
      const rc = new THREE.Raycaster(new THREE.Vector3(x, y1, z), new THREE.Vector3(0, -1, 0), 0, y1 - y0);
      const hits = [];
      for (const o of ctx.scene.children) if (o !== S.group && o.visible && !o.isLight && !o.isCamera) for (const h of rc.intersectObject(o, true)) {
        let vis = true; for (let p = h.object; p; p = p.parent) if (!p.visible) { vis = false; break; }
        if (vis && !h.object.isSprite && !h.object.isPoints && !h.object.isLine) hits.push({ name: h.object.name || h.object.parent?.name || h.object.type, y: +h.point.y.toFixed(3), ny: h.face ? +h.face.normal.clone().transformDirection(h.object.matrixWorld).y.toFixed(2) : null, d: h.distance });
      }
      return hits.sort((a, b) => a.d - b.d).map(({ d, ...r }) => r);
    },
    overhead(x, z) { const y = world.groundAt(x, z, 5); return testApi.probe(x, z, y + 0.4, y + 60); },
    /** tests: centre of a body-part hitbox of an actor as this peer poses it right now (root put at the actor, as
     *  aimAt does): [x, y, z] (first match) */
    part(id, part) {
      const a = byId(id); if (!a?.char) return null;
      a.char.root.position.copy(a.pos); a.char.root.rotation.y = a.yaw;
      const h = hitboxes(a.char).find((b) => b.part === part); if (!h) return null;
      const c = h.type === 'sphere' ? h.a : h.a.clone().lerp(h.b, 0.5);
      return [+c.x.toFixed(3), +c.y.toFixed(3), +c.z.toFixed(3)];
    },
    busLog: () => log.bus.slice(),
    banners: () => hud.banners,
    /** the bots' walk grid (null until a bot needed it): { path, clear, openAt, stats, ... } */
    nav: () => bots.nav(),
  };

  return {
    C, st, log, on, active, goldHeld, hud, vis, landing, api: testApi,
    step, render, apply, matchStart, matchEnd, edge, blocksWalk, preMove, noSpread, fired, consumeShot, shotDone, damage, kill, afterKill,
    snapshot, restore, netSnap, applyNetSnap, dash: requestDash,
    botThink: (a, B, h, api) => bots.think(a, B, h, api),
    dispose() {
      window.removeEventListener('keydown', onKey);
      for (const a of [...holders]) endEffect(a, 'exit', true);
      for (const id of [...st.boards.keys()]) removeBoardSet(id, true);
      st.ents.clear();
      vis.dispose();
      hud.dispose();
      subs.clear();
    },
  };
}
