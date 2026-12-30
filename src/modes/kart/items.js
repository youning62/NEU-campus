// Campus Kart: item boxes and the 12 items (owner spec v2, odds v3; numbers in raceConfig.ts RACE.items, odds in odds.js).
// Original display names and placeholder looks (no character, mascot or face anywhere):
//   single_boost      加速罐 Nitro          +35 % top speed for 1.0 s
//   triple_boost      三连加速 Nitro ×3     three single_boost charges
//   shield            护盾 Bubble           absorbs one attack or trap (or runs out after 12 s)
//   slip_trap         滑皮 Slick            dropped behind (hold the key to drag it as a rear shield); 1.0 s spin
//   straight_proj     直线弹 Bolt           straight shot, reflects off walls 4 times, spin-out on hit
//   homing_proj       追踪弹 Seeker         homes on the nearest kart ahead, spin-out on hit
//   ink_splat         墨汁 Ink Splash       ink on everyone ranked ahead: 6 s of blots (human HUD) / noisy steering
//                                           (AI) and -15 % steering; any boost clears it
//   global_lightning  雷暴 Thunderstorm     every opponent: 0.6 s spin, item lost, shrunk to 0.5x at -20 % top
//                                           speed for 11 s (1st) .. 5 s (last)
//   golden_turbo      金色涡轮 Gold Turbo   9.5 s of unlimited +35 % / 0.85 s presses; a hit ends it
//   invincible_star   无敌光环 Halo         7.5 s: +33 %, no grass slowdown, immune, rams spin karts out
//   autopilot_missile 自动巡航 Cruise Rocket 6.5 s (up to 8 s to finish a turn): drives itself at +50 %, immune
//   leader_bomb       头名无人机 Leader Drone flies to the current 1st, hovers, blasts a 6 m radius (1.4 s spins)
// Tether (an earlier own item) was removed in v2: it is not in the owner's 12.
import * as THREE from 'three';
import { RACE } from './raceConfig.ts';
import { addBoost, applyHit, spinOut, isInvincible, startStar, startMissile } from './kart.js';
import { ITEM_IDS, rollFor, trackSpeed } from './odds.js';

const IT = RACE.items, ODDS = RACE.odds;
export const ITEMS = {
  single_boost: { zh: '加速罐', en: 'Nitro', color: '#ff8a1e' },
  triple_boost: { zh: '三连加速', en: 'Nitro ×3', color: '#ff5a1e' },
  shield: { zh: '护盾', en: 'Bubble', color: '#57f0c0' },
  slip_trap: { zh: '滑皮', en: 'Slick', color: '#9b6bff' },
  straight_proj: { zh: '直线弹', en: 'Bolt', color: '#3fd8ff' },
  homing_proj: { zh: '追踪弹', en: 'Seeker', color: '#ff4f6e' },
  ink_splat: { zh: '墨汁', en: 'Ink Splash', color: '#30303c' },
  global_lightning: { zh: '雷暴', en: 'Thunderstorm', color: '#ffe14a' },
  golden_turbo: { zh: '金色涡轮', en: 'Gold Turbo', color: '#ffc21a' },
  invincible_star: { zh: '无敌光环', en: 'Halo', color: '#ff7ad9' },
  autopilot_missile: { zh: '自动巡航', en: 'Cruise Rocket', color: '#dfe6ee' },
  leader_bomb: { zh: '头名无人机', en: 'Leader Drone', color: '#ff3b30' },
};
export { ITEM_IDS };
export const ITEM_TYPES = ITEM_IDS;

export function createItems(sim) {
  const { T, group, fx } = sim;

  // ---- item boxes (instanced; model hook in models.js)
  const boxes = [];
  (T.data.itemRows || []).forEach((row, ri) => { // ri: the row index (anti-bagging counts pickups per row)
    const n = row.count ?? 4, s = row.at * T.L;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : -T.half + 1.4 + ((T.width - 2.8) * i) / (n - 1);
      const p = T.at(s, off, {});
      boxes.push({ x: p.x, z: p.z, y: T.heightAt(p.x, p.z) + 1.0, active: true, t: 0, phase: i * 0.7 + s, row: ri });
    }
  });
  const boxModel = sim.models.createItemBoxModel();
  const boxMesh = new THREE.InstancedMesh(boxModel.geometry, boxModel.material, Math.max(1, boxes.length));
  boxMesh.name = 'kart-item-boxes'; boxMesh.castShadow = true; boxMesh.count = boxes.length;
  boxMesh.frustumCulled = false;
  group.add(boxMesh);

  // ---- shared looks (placeholders)
  const geo = {
    bolt: new THREE.CapsuleGeometry(0.2, 0.7, 4, 8).rotateX(Math.PI / 2),
    seeker: new THREE.ConeGeometry(0.32, 1.0, 8).rotateX(-Math.PI / 2),
    seekerRing: new THREE.TorusGeometry(0.42, 0.06, 6, 16),
    slick: new THREE.CylinderGeometry(0.8, 0.9, 0.06, 16),
    slickCone: new THREE.ConeGeometry(0.2, 0.45, 4),
    bubble: new THREE.SphereGeometry(1.55, 24, 16),
    blast: new THREE.SphereGeometry(1, 24, 14),
    ring: new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2),
  };
  const mat = {
    bolt: new THREE.MeshBasicMaterial({ color: '#7fe9ff' }),
    seeker: new THREE.MeshStandardMaterial({ color: '#ff4f6e', emissive: '#7a1020', roughness: 0.4 }),
    ring: new THREE.MeshBasicMaterial({ color: '#ffe0e6' }),
    slick: new THREE.MeshStandardMaterial({ color: '#7a4fe0', roughness: 0.08, metalness: 0.3, emissive: '#2a1060', transparent: true, opacity: 0.92 }),
    slickCone: new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.5 }),
    bubble: new THREE.MeshStandardMaterial({ color: '#7ff5d0', emissive: '#1d8f78', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }),
    bolt3: new THREE.LineBasicMaterial({ color: '#fff7c0', transparent: true }),
  };
  const makeSlick = () => { const g = new THREE.Group(); const d = new THREE.Mesh(geo.slick, mat.slick); d.position.y = 0.04; const c = new THREE.Mesh(geo.slickCone, mat.slickCone); c.position.y = 0.26; g.add(d, c); return g; };

  const projectiles = [], traps = [], flashes = [];
  const stats = { fired: {}, hits: 0, blocked: 0, immune: 0, pickups: 0, bounces: 0, goldenPresses: 0, blasts: 0 };
  const count = (t) => { stats.fired[t] = (stats.fired[t] || 0) + 1; };

  // per-kart attached visuals (shield bubble, dragged slick), created on first use
  const attach = new Map();
  const att = (k) => {
    let a = attach.get(k);
    if (!a) {
      a = { bubble: new THREE.Mesh(geo.bubble, mat.bubble), slick: makeSlick() };
      a.bubble.visible = false; a.slick.visible = false; a.bubble.renderOrder = 8;
      group.add(a.bubble, a.slick); attach.set(k, a);
    }
    return a;
  };

  const leader = () => sim.karts.reduce((a, b) => (b.rank < a.rank ? b : a), sim.karts[0]);
  function aheadOf(k) { // nearest opponent ahead in race order (by progress)
    let best = null, bd = Infinity;
    for (const o of sim.karts) { if (o === k || o.finished) continue; const d = o.progress - k.progress; if (d > 0.5 && d < bd) { bd = d; best = o; } }
    return best;
  }
  const now = () => (sim.raceTime ? sim.raceTime() : sim.time);

  function hitKart(k, by, what, spin) {
    const r = applyHit(k, what, sim, { by, spin: spin ?? (IT[what] && IT[what].spin) });
    if (r === 'hit') { stats.hits++; fx.burst(k.x, k.y + 0.8, k.z, '#ffe66b', 18, 5); }
    else if (r === 'blocked') stats.blocked++;
    else stats.immune++;
    return r;
  }
  function shieldBlocks(k, px, pz) { // a dragged slick blocks hits from behind
    if (!k.trailing) return false;
    const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw);
    if ((px - k.x) * fx_ + (pz - k.z) * fz_ > 0.3) return false;
    k.trailing = false; k.item = null; stats.blocked++; sim.emit('shield', k, {});
    fx.burst(k.x - fx_ * 1.8, k.y + 0.4, k.z - fz_ * 1.8, '#b69bff', 14, 4);
    return true;
  }
  function dropItem(k) { k.item = null; k.item2 = null; k.rolling = 0; k.rollPending = null; k.trailing = false; if (k.golden > 0) { k.golden = 0; sim.emit('goldenend', k, { why: 'lost' }); } }

  // ---- the area items
  function castInk(k) {
    const I = IT.ink_splat, victims = [];
    for (const o of sim.karts) {
      if (o === k || o.rank >= k.rank) continue; // everyone ranked ahead of the user
      if (isInvincible(o)) { stats.immune++; sim.emit('immune', o, { what: 'ink_splat' }); continue; }
      o.ink = I.time; o.inkFade = 0; o.inkSeed = (sim.rand() * 1e9) | 0; victims.push(o.id);
      fx.burst(o.x, o.y + 1.4, o.z, '#15151c', 16, 3);
      sim.emit('inked', o, { by: k });
    }
    sim.itemActive.ink_splat = now() + I.time + I.fade;
    sim.emit('inkcast', k, { victims });
  }
  function castLightning(k) {
    const L = IT.global_lightning, n = sim.karts.length, victims = [];
    let until = now();
    for (const o of sim.karts) {
      if (o === k) continue;
      if (isInvincible(o)) { stats.immune++; sim.emit('immune', o, { what: 'global_lightning' }); continue; }
      bolt(o);
      if (o.shield > 0) { o.shield = 0; stats.blocked++; sim.emit('blocked', o, { what: 'global_lightning', by: k }); continue; }
      dropItem(o);
      spinOut(o, sim, L.spin, 'global_lightning'); // (no new spin while already spinning / blinking)
      const r = (o.rank - 1) / Math.max(1, n - 1);
      o.shrink = o.shrinkTotal = L.recoverFirst + (L.recoverLast - L.recoverFirst) * r;
      until = Math.max(until, now() + o.shrink);
      victims.push(o.id); stats.hits++;
      sim.emit('shrink', o, { time: o.shrink, by: k });
    }
    sim.itemActive.global_lightning = until;
    sim.emit('lightning', k, { victims });
  }
  function bolt(o) { // a jagged white line from the sky (visual, 0.3 s)
    const pts = [], h = 26; let x = o.x + (Math.random() - 0.5) * 4, z = o.z + (Math.random() - 0.5) * 4;
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(x + (o.x - x) * t + (Math.random() - 0.5) * 1.6 * (1 - t), o.y + h * (1 - t), z + (o.z - z) * t + (Math.random() - 0.5) * 1.6 * (1 - t))); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat.bolt3); l.frustumCulled = false; group.add(l);
    flashes.push({ obj: l, t: 0.3, max: 0.3, geo: l.geometry });
    fx.burst(o.x, o.y + 0.8, o.z, '#fff7c0', 14, 6);
  }
  function launchBomb(k) {
    const m = sim.models.createDroneModel();
    group.add(m);
    const tg = leader();
    const p = { type: 'leader_bomb', owner: k, x: k.x, z: k.z, y: k.y + 1.5, phase: tg === k ? 'hover' : 'fly', target: tg, hover: 0, age: 0, life: IT.leader_bomb.maxLife, mesh: m };
    projectiles.push(p);
    sim.emit('bombfly', k, { target: tg.id });
    if (p.phase === 'hover') sim.emit('bombhover', tg, { by: k });
  }
  function explode(p) {
    const B = IT.leader_bomb, hits = [];
    for (const k of sim.karts) {
      const inR = Math.hypot(k.x - p.x, k.z - p.z) <= B.radius || k === p.target;
      if (!inR) continue;
      // a dragged slick is cleared (it does not protect against the blast); a shield still absorbs it
      if (k.trailing) { k.trailing = false; if (k.item && k.item.type === 'slip_trap') k.item = null; }
      const r = hitKart(k, p.owner, 'leader_bomb', B.spin);
      hits.push([k.id, r]);
    }
    stats.blasts++;
    fx.burst(p.x, p.y, p.z, '#ff6b3d', 40, 12); fx.burst(p.x, p.y, p.z, '#ffe08a', 24, 7);
    const s = new THREE.Mesh(geo.blast, new THREE.MeshBasicMaterial({ color: '#ff8a3d', transparent: true, opacity: 0.55, depthWrite: false }));
    s.position.set(p.x, p.y - 1, p.z); group.add(s);
    const ring = new THREE.Mesh(geo.ring, new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.position.set(p.x, T.heightAt(p.x, p.z) + 0.15, p.z); group.add(ring);
    flashes.push({ obj: s, t: 0.6, max: 0.6, grow: B.radius, mat: s.material }, { obj: ring, t: 0.8, max: 0.8, grow: B.radius * 1.15, mat: ring.material });
    sim.emit('bombblast', p.target, { x: p.x, z: p.z, hits, by: p.owner });
    return hits;
  }

  function fire(k, type) {
    const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw);
    count(type);
    sim.emit('use', k, { type });
    if (type !== 'leader_bomb') startCooldown(type, 'use'); // the drone's cooldown starts when it explodes / disappears
    switch (type) {
      case 'single_boost': case 'triple_boost':
        addBoost(k, IT.single_boost.pct, IT.single_boost.time, sim, type); k.boostsFired++; sim.emit('boost', k, { src: type }); break;
      case 'shield': k.shield = IT.shield.maxTime; sim.emit('shieldon', k, {}); break;
      case 'straight_proj': {
        const P = IT.straight_proj, sp = Math.max(0, k.speed) + P.speed;
        const m = new THREE.Mesh(geo.bolt, mat.bolt); group.add(m);
        projectiles.push({ type, owner: k, x: k.x + fx_ * 1.8, z: k.z + fz_ * 1.8, y: k.y + 0.45, vx: fx_ * sp, vz: fz_ * sp, life: P.life, bounces: P.bounces, age: 0, mesh: m, proj: { i: k.proj.i } });
        break;
      }
      case 'homing_proj': {
        const P = IT.homing_proj;
        const m = new THREE.Group(); m.add(new THREE.Mesh(geo.seeker, mat.seeker)); const r = new THREE.Mesh(geo.seekerRing, mat.ring); m.add(r); group.add(m);
        projectiles.push({ type, owner: k, target: aheadOf(k), x: k.x + fx_ * 1.8, z: k.z + fz_ * 1.8, y: k.y + 0.6, yaw: k.yaw, sp: Math.max(P.speed, k.speed + 10), life: P.life, age: 0, mesh: m, ring: r, proj: { i: k.proj.i } });
        break;
      }
      case 'ink_splat': castInk(k); break;
      case 'global_lightning': castLightning(k); break;
      case 'invincible_star': startStar(k, sim); break;
      case 'autopilot_missile': startMissile(k, sim); break;
      case 'leader_bomb': launchBomb(k); break;
      case 'slip_trap': dropSlick(k); break;
    }
  }
  function goldenPulse(k) {
    const G = IT.golden_turbo;
    addBoost(k, G.pct, G.pulse, sim, 'golden_turbo'); k.boostsFired++; stats.goldenPresses++;
    sim.emit('goldenpulse', k, {});
  }
  function dropSlick(k) {
    const P = IT.slip_trap, fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw), x = k.x - fx_ * P.dropBack, z = k.z - fz_ * P.dropBack;
    const m = makeSlick(); m.position.set(x, T.heightAt(x, z) + 0.05, z); group.add(m);
    traps.push({ x, z, y: T.heightAt(x, z) + 0.05, owner: k, age: 0, mesh: m });
    if (traps.length > P.maxOnMap) removeTrap(traps[0]);
  }
  function removeTrap(t) { group.remove(t.mesh); traps.splice(traps.indexOf(t), 1); }
  function removeProj(p, clearing = false) {
    group.remove(p.mesh); projectiles.splice(projectiles.indexOf(p), 1);
    if (p.type === 'leader_bomb') { sim.models.disposeTree(p.mesh); if (!clearing) startCooldown('leader_bomb', 'use'); }
  }
  /** per-item cooldown (RACE.odds.rules[id].cooldown), started at the moment RACE.odds.cooldownFrom names */
  function startCooldown(type, moment) {
    const r = ODDS.rules[type];
    if (!r || !(r.cooldown > 0) || (ODDS.cooldownFrom || 'use') !== moment) return;
    sim.itemCooldown[type] = now() + r.cooldown;
  }
  /** a free slot for a box roll: slot 1 empty (and no golden_turbo running), or a second slot that is empty */
  function hasFreeSlot(k) {
    if (k.rolling > 0) return false;
    const two = (IT.slots || 1) >= 2;
    return !k.item ? two || k.golden <= 0 : two && !k.item2;
  }
  /** a box roll for kart k (row = item-box row index, -1 = none); force: tests, skip the random pick */
  function draw(k, row = -1, force = null) {
    const r = rollFor(k, sim, sim.rand, row), type = force || r.item;
    k.rolling = IT.rollTime; k.rollTier = r.info.tier; k.rollPending = type;
    startCooldown(type, 'draw');
    sim.emit('pickup', k, { tier: r.info.tier, bagged: r.bag.trigger, row, item: type });
    return { item: type, tier: r.info.tier, bagged: r.bag.trigger, lag: r.info.lag };
  }
  function consume(k) { if (!k.item) return; k.item.count--; if (k.item.count <= 0) k.item = null; }

  const api = {
    boxes, projectiles, traps, stats, hitKart, aheadOf, explode,
    /** item key pressed (edge) */
    press(k) {
      if (!k.item || k.spin > 0 || k.missile > 0) return false; // (slot 1 stays usable while a second slot rolls)
      const type = k.item.type;
      if (type === 'slip_trap') { k.trailing = true; return true; }
      if (type === 'golden_turbo') { // the item stays in the slot while its timer runs; every press is a boost
        if (k.golden <= 0) { k.golden = IT.golden_turbo.time; count(type); sim.emit('use', k, { type }); startCooldown(type, 'use'); sim.emit('golden', k, {}); }
        goldenPulse(k); return true;
      }
      fire(k, type); consume(k); return true;
    },
    /** item key released: drop a dragged slick */
    release(k) {
      if (k.trailing && k.item && k.item.type === 'slip_trap') { k.trailing = false; count('slip_trap'); sim.emit('use', k, { type: 'slip_trap' }); startCooldown('slip_trap', 'use'); dropSlick(k); consume(k); return true; }
      k.trailing = false; return false;
    },
    /** debug / tests: put an item straight into a kart's slot */
    give(k, type) { k.rolling = 0; k.rollPending = null; k.trailing = false; k.golden = 0; k.item2 = null; k.item = { type, count: type === 'triple_boost' ? IT.triple_boost.charges : 1 }; },
    /** tests / debug: a box roll without a box (row -1 unless given); force = the item to hand out */
    drawFor(k, force = null, row = -1) { return hasFreeSlot(k) ? draw(k, row, force) : null; },
    hasFreeSlot,
    step(dt) {
      // slot 2 moves up when slot 1 is used; speed history for anti-bagging (every kart, frozen ones too)
      for (const k of sim.karts) {
        if (!k.item && k.item2) { k.item = k.item2; k.item2 = null; }
        trackSpeed(k, sim.time);
      }
      // boxes: respawn + pickup (every kart rolls through odds.js with the same tiers and limits)
      for (const b of boxes) {
        if (!b.active) { b.t -= dt; if (b.t <= 0) b.active = true; continue; }
        for (const k of sim.karts) {
          if (Math.abs(k.x - b.x) > 1.7 || Math.abs(k.z - b.z) > 1.7 || Math.abs(k.y + 0.5 - b.y) > 1.6) continue;
          if ((k.x - b.x) ** 2 + (k.z - b.z) ** 2 > 1.7 * 1.7) continue;
          b.active = false; b.t = IT.boxRespawn; stats.pickups++;
          fx.burst(b.x, b.y, b.z, '#ff8aa0', 12, 4);
          if (hasFreeSlot(k)) draw(k, b.row);
          else sim.emit('pickupFull', k, {});
          break;
        }
      }
      // roulette
      for (const k of sim.karts) if (k.rolling > 0) {
        k.rolling -= dt;
        if (k.rolling <= 0) {
          k.rolling = 0; const t = k.rollPending, it = { type: t, count: t === 'triple_boost' ? IT.triple_boost.charges : 1 };
          if (!k.item) k.item = it; else k.item2 = it; // slot 2 only exists with RACE.items.slots >= 2
          k.rollPending = null; sim.emit('gotItem', k, { type: t, slot: k.item === it ? 1 : 2 });
        }
      }
      // projectiles
      const lim = T.half + T.runoff - 0.3;
      for (let n = projectiles.length - 1; n >= 0; n--) {
        const p = projectiles[n];
        p.age += dt; p.life -= dt;
        if (p.life <= 0) { removeProj(p); continue; }
        if (p.type === 'leader_bomb') { stepBomb(p, dt); continue; }
        if (p.type === 'homing_proj') {
          const P = IT.homing_proj, tg = p.target && !p.target.finished ? p.target : null;
          T.project(p.x, p.z, p.proj.i, p.proj);
          let ax, az;
          const dtg = tg ? Math.hypot(tg.x - p.x, tg.z - p.z) : Infinity;
          if (tg && dtg < P.lockRange) { ax = tg.x; az = tg.z; }
          else { const q = T.at(p.proj.s + 9, tg ? tg.off * 0.5 : 0, {}); ax = q.x; az = q.z; }
          const want = Math.atan2(-(ax - p.x), -(az - p.z));
          let d = want - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
          p.yaw += Math.max(-P.turn * dt, Math.min(P.turn * dt, d));
          p.vx = -Math.sin(p.yaw) * p.sp; p.vz = -Math.cos(p.yaw) * p.sp;
        }
        p.x += p.vx * dt; p.z += p.vz * dt;
        // walls: track barrier, then campus colliders
        T.project(p.x, p.z, p.proj.i, p.proj);
        if (Math.abs(p.proj.off) > lim) {
          const q = T.at(p.proj.s, Math.sign(p.proj.off) * lim, {});
          const nx = -q.rx * Math.sign(p.proj.off), nz = -q.rz * Math.sign(p.proj.off);
          p.x = q.x; p.z = q.z;
          const vn = p.vx * nx + p.vz * nz;
          if (vn < 0 && p.type === 'straight_proj') { p.bounces--; if (p.bounces < 0) { fx.burst(p.x, p.y, p.z, '#7fe9ff', 10, 3); removeProj(p); continue; } p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; stats.bounces++; sim.emit('bounce', p.owner, { x: p.x, z: p.z }); }
        }
        if (sim.colliders) {
          const v = { x: p.x, y: p.y - 0.4, z: p.z };
          sim.colliders.resolve(v, IT.straight_proj.radius, 0.8);
          const dx = v.x - p.x, dz = v.z - p.z, dl = Math.hypot(dx, dz);
          if (dl > 1e-4) {
            p.x = v.x; p.z = v.z;
            const nx = dx / dl, nz = dz / dl, vn = p.vx * nx + p.vz * nz;
            if (p.type === 'straight_proj' && vn < 0) { p.bounces--; if (p.bounces < 0) { removeProj(p); continue; } p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; stats.bounces++; sim.emit('bounce', p.owner, { x: p.x, z: p.z }); }
            if (p.type === 'homing_proj') { removeProj(p); continue; }
          }
        }
        p.y = T.heightAt(p.x, p.z) + (p.type === 'straight_proj' ? 0.45 : 0.65);
        // hits
        let gone = false;
        const hr = IT[p.type].hitRadius;
        for (const k of sim.karts) {
          if (k === p.owner && p.age < 0.6) continue;
          if (k.ghost > 0) continue;
          const dx = k.x - p.x, dz = k.z - p.z;
          if (dx * dx + dz * dz > hr * hr || Math.abs(k.y + 0.5 - p.y) > 1.6) continue;
          if (!shieldBlocks(k, p.x, p.z)) hitKart(k, p.owner, p.type);
          fx.burst(p.x, p.y, p.z, p.type === 'straight_proj' ? '#7fe9ff' : '#ff8aa0', 14, 5);
          removeProj(p); gone = true; break;
        }
        if (gone) continue;
        for (const t of traps) { // projectiles also clear slicks
          if ((t.x - p.x) ** 2 + (t.z - p.z) ** 2 < 1.1 * 1.1) { removeTrap(t); fx.burst(p.x, p.y, p.z, '#b69bff', 10, 3); removeProj(p); gone = true; break; }
        }
      }
      // traps
      const P = IT.slip_trap;
      for (let n = traps.length - 1; n >= 0; n--) {
        const t = traps[n]; t.age += dt;
        for (const k of sim.karts) {
          if (k === t.owner && t.age < P.armTime) continue;
          if (k.ghost > 0 || !k.onGround || k.hopY > 0.25) continue;
          if ((k.x - t.x) ** 2 + (k.z - t.z) ** 2 > P.hitRadius * P.hitRadius) continue;
          hitKart(k, t.owner, 'slip_trap', P.spin); removeTrap(t); break;
        }
      }
      // short-lived visuals (lightning bolts, blast)
      for (let n = flashes.length - 1; n >= 0; n--) {
        const f = flashes[n]; f.t -= dt;
        const a = Math.max(0, f.t / f.max);
        if (f.grow) { const s = 0.3 + (1 - a) * f.grow; f.obj.scale.setScalar(s); }
        if (f.mat) f.mat.opacity = 0.7 * a;
        if (f.t <= 0) { group.remove(f.obj); if (f.geo) f.geo.dispose(); if (f.mat) f.mat.dispose(); flashes.splice(n, 1); }
      }
    },
    render(time) {
      const o = new THREE.Object3D();
      boxes.forEach((b, i) => {
        const s = b.active ? 1 : Math.max(0, 1 - b.t / 0.4) * (b.t < 0.4 ? 1 : 0);
        o.position.set(b.x, b.y + Math.sin(time * 2.2 + b.phase) * 0.12, b.z);
        o.rotation.set(0.35, time * 1.6 + b.phase, 0.2); o.scale.setScalar(Math.max(0.0001, s)); o.updateMatrix();
        boxMesh.setMatrixAt(i, o.matrix);
      });
      boxMesh.instanceMatrix.needsUpdate = true;
      for (const p of projectiles) {
        p.mesh.position.set(p.x, p.y, p.z);
        if (p.type === 'leader_bomb') {
          p.mesh.rotation.set(0, time * 3, 0);
          const rot = p.mesh.userData.rotors; if (rot) for (const r of rot) r.rotation.y = time * 40;
          const led = p.mesh.userData.led; if (led) led.visible = p.phase !== 'hover' || Math.floor(time * (6 + 10 * (p.hover / IT.leader_bomb.hover))) % 2 === 0;
          continue;
        }
        p.mesh.rotation.set(0, Math.atan2(-p.vx, -p.vz), 0);
        if (p.ring) p.ring.rotation.z = time * 8;
        if (p.type === 'straight_proj') fx.flame(p.x, p.y, p.z, (-p.vx / IT.straight_proj.speed) * 0.3, (-p.vz / IT.straight_proj.speed) * 0.3, 0.5);
        else fx.sparks(p.x, p.y, p.z, '#ff8aa0', 0, 0, 1);
      }
      for (const t of traps) t.mesh.rotation.y = time * 0.8;
      for (const k of sim.karts) {
        const has = k.shield > 0 || k.trailing || attach.has(k);
        if (!has) continue;
        const a = att(k);
        a.bubble.visible = k.shield > 0 && (k.shield > 1.5 || Math.floor(time * 10) % 2 === 0);
        a.bubble.position.set(k.x, k.y + k.hopY + 0.7, k.z);
        a.slick.visible = !!k.trailing;
        if (k.trailing) { const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw); a.slick.position.set(k.x - fx_ * 1.9, k.y + 0.02, k.z - fz_ * 1.9); a.slick.rotation.y = k.yaw; }
      }
    },
    reset() {
      while (projectiles.length) removeProj(projectiles[0], true);
      while (traps.length) removeTrap(traps[0]);
      while (flashes.length) { const f = flashes.pop(); group.remove(f.obj); if (f.geo) f.geo.dispose(); if (f.mat) f.mat.dispose(); }
      for (const b of boxes) { b.active = true; b.t = 0; }
      for (const a of attach.values()) { a.bubble.visible = false; a.slick.visible = false; }
      for (const k of Object.keys(stats.fired)) delete stats.fired[k];
      for (const k of Object.keys(stats)) if (typeof stats[k] === 'number') stats[k] = 0;
    },
    dispose() {
      api.reset();
      for (const g of Object.values(geo)) g.dispose();
      for (const m of Object.values(mat)) m.dispose();
      boxModel.geometry.dispose(); boxModel.material.dispose();
    },
  };

  function stepBomb(p, dt) {
    const B = IT.leader_bomb;
    if (p.phase === 'fly') {
      const tg = leader(); p.target = tg; // always the CURRENT 1st
      const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz), st = B.speed * dt;
      if (d <= Math.max(2.5, st)) { p.x = tg.x; p.z = tg.z; p.phase = 'hover'; sim.emit('bombhover', tg, { by: p.owner }); }
      else { p.x += (dx / d) * st; p.z += (dz / d) * st; }
      p.y += (tg.y + B.height + 2 - p.y) * Math.min(1, dt * 4);
      return;
    }
    // hover over the locked target, sinking a little, then blast
    const tg = p.target;
    p.hover += dt;
    p.x = tg.x; p.z = tg.z;
    p.y += (tg.y + B.height - 1.2 * (p.hover / B.hover) - p.y) * Math.min(1, dt * 8);
    if (p.hover >= B.hover) { explode(p); removeProj(p); }
  }
  return api;
}
