// Campus Kart: item boxes and the 12 items (owner spec v2, odds v3; numbers in raceConfig.ts RACE.items, odds in odds.js).
// Display names; [model] = the owner's item GLB that draws it (itemModels.js, sim.itemModels), the others are original
// placeholder looks (no character, mascot or face anywhere):
//   single_boost      冰咖啡 Iced Coffee        [IcedCoffeeBoost] +35 % top speed for 1.0 s (a cup pops up on use)
//   triple_boost      三杯冰咖啡 Iced Coffee ×3 [IcedCoffeeBoost] three single_boost charges; while held, one small
//                                               cup per charge orbits the kart
//   shield            护盾 Bubble               absorbs one attack or trap (or runs out after 12 s)
//   slip_trap         黑冰块 Black Ice          [BlackIce + a translucent ice patch] dropped behind (hold the key to
//                                               drag it as a rear shield); 1.0 s spin
//   straight_proj     冰球 Puck                 [HockeyPuck, sliding flat and spinning] straight shot, reflects off
//                                               walls 4 times, spin-out on hit
//   homing_proj       追踪冰球 Red Puck         [HockeyPuckRed] homes on the nearest kart ahead, spin-out on hit
//   ink_splat         墨汁 Ink Splash           ink on everyone ranked ahead: 6 s of blots (human HUD) / noisy steering
//                                               (AI) and -15 % steering; any boost clears it
//   global_lightning  雷暴 Thunderstorm         every opponent: 0.6 s spin, item lost, shrunk to 0.5x at -20 % top
//                                               speed for 11 s (1st) .. 5 s (last)
//   golden_turbo      黄金浓缩咖啡 Golden Espresso [GoldenEspresso, floating above the kart while it runs] 9.5 s of
//                                               unlimited +35 % / 0.85 s presses; a hit ends it
//   invincible_star   冠军奖杯 Trophy           [BeanpotTrophy, floating above the kart while it runs] 7.5 s: +33 %,
//                                               no grass slowdown, immune, rams spin karts out
//   autopilot_missile 自动巡航 Cruise Rocket     6.5 s (up to 8 s to finish a turn): drives itself at +50 %, immune
//   leader_bomb       头名无人机 Leader Drone    flies to the current 1st, hovers, blasts a 6 m radius (1.4 s spins)
// Item boxes: [ResMailBox] at full size, each playing its Idle clip with its own phase, instanced; a box that comes
// back plays Jump once. Carried / dropped models are drawn at ITEM_SCALE (0.8, like the karts). A model that failed to
// load leaves its item with the placeholder below. Tether (an earlier own item) was removed in v2.
import * as THREE from 'three';
import { RACE } from './raceConfig.ts';
import { addBoost, applyHit, spinOut, isInvincible, startStar, startMissile } from './kart.js';
import { ITEM_IDS, rollFor, trackSpeed } from './odds.js';

const IT = RACE.items, ODDS = RACE.odds, RY = RACE.kart.ribbonY; // RY: the road ribbon's height above the ground
export const ITEMS = {
  single_boost: { zh: '冰咖啡', en: 'Iced Coffee', color: '#ff8a1e' },
  triple_boost: { zh: '三杯冰咖啡', en: 'Iced Coffee ×3', color: '#ff5a1e' },
  shield: { zh: '护盾', en: 'Bubble', color: '#57f0c0' },
  slip_trap: { zh: '黑冰块', en: 'Black Ice', color: '#9b6bff' },
  straight_proj: { zh: '冰球', en: 'Puck', color: '#3fd8ff' },
  homing_proj: { zh: '追踪冰球', en: 'Red Puck', color: '#ff4f6e' },
  ink_splat: { zh: '墨汁', en: 'Ink Splash', color: '#30303c' },
  global_lightning: { zh: '雷暴', en: 'Thunderstorm', color: '#ffe14a' },
  golden_turbo: { zh: '黄金浓缩咖啡', en: 'Golden Espresso', color: '#ffc21a' },
  invincible_star: { zh: '冠军奖杯', en: 'Trophy', color: '#ff7ad9' },
  autopilot_missile: { zh: '自动巡航', en: 'Cruise Rocket', color: '#dfe6ee' },
  leader_bomb: { zh: '头名无人机', en: 'Leader Drone', color: '#ff3b30' },
};
export { ITEM_IDS };
export const ITEM_TYPES = ITEM_IDS;

export function createItems(sim) {
  const { T, group, fx } = sim;
  const M = sim.itemModels || null; // itemModels.js (index.js passes it; tests / harnesses may not)
  const S = M ? M.ITEM_SCALE : 0.8;
  const pose = M ? M.newPose() : null, pose2 = M ? M.newPose() : null;
  const instances = (id, n, name, opts) => { const s = M ? M.createItemInstances(id, n, { name, ...opts }) : null; if (s) group.add(s.group); return s; };

  // ---- item boxes: the ResMailBox model, instanced (placeholder from models.js if it failed to load)
  const boxes = [];
  (T.data.itemRows || []).forEach((row, ri) => { // ri: the row index (anti-bagging counts pickups per row)
    const n = row.count ?? 4, s = row.at * T.L;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : -T.half + 1.4 + ((T.width - 2.8) * i) / (n - 1);
      const p = T.at(s, off, {});
      boxes.push({ x: p.x, z: p.z, y: T.heightAt(p.x, p.z) + 1.0, yaw: p.yaw, active: true, t: 0, phase: i * 0.7 + s, row: ri, popAt: -1e9 });
    }
  });
  const boxSet = instances('box', boxes.length, 'kart-item-boxes');
  const boxMid = boxSet ? (boxSet.tpl.box.min.y + boxSet.tpl.box.max.y) / 2 : 0; // b.y is the box centre (as before)
  const boxModel = boxSet ? null : sim.models.createItemBoxModel();
  const boxMesh = boxSet ? null : new THREE.InstancedMesh(boxModel.geometry, boxModel.material, Math.max(1, boxes.length));
  if (boxMesh) {
    boxMesh.name = 'kart-item-boxes'; boxMesh.castShadow = true; boxMesh.count = boxes.length;
    boxMesh.frustumCulled = false;
    group.add(boxMesh);
  }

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

  // ---- the owner's item models (instanced sets; null = that model failed and the placeholder is used)
  const nk = Math.max(8, (sim.karts || []).length); // (index.js creates the 8 karts after the items)
  const trapCap = IT.slip_trap.maxOnMap + nk + 2;
  const patch = M && M.itemModel('ice') ? makeIcePatch(trapCap) : null; // before the block: drawn under it
  if (patch) group.add(patch.mesh);
  const iceSet = instances('ice', trapCap, 'kart-black-ice');
  const cupSet = instances('coffee', nk * 3 + 8, 'kart-iced-coffee'); // orbiting cups (3 per kart) + use pops
  const espSet = instances('espresso', nk, 'kart-golden-espresso');
  const troSet = instances('trophy', nk, 'kart-trophy');
  const CUP_SCALE = 0.5, JUMP_LAND = 0.4; // small orbiting cups; a dropped block plays the Jump clip's landing from here
  const jumpDur = (set) => (set ? M.clipDuration(set.tpl, 'jump') : 0.62);
  const kartTop = (k) => k.y + k.hopY + (sim.kartHeight ? sim.kartHeight(k) : 1.9);
  const pops = [];       // boost cups popping up on use: { k, at }
  // the first two frames also draw one invisible (0.0001 scale, inside the kart) instance of every carried / dropped
  // model, so that their shaders compile at the start (select screen / countdown), not mid-race at the first use
  let warm = M ? 2 : 0, warmObjs = null;
  const floats = new Map(); // espresso / trophy over a kart: on / off transition times (pop in, shrink out)

  const projectiles = [], traps = [], flashes = [];
  const stats = { fired: {}, hits: 0, blocked: 0, immune: 0, pickups: 0, bounces: 0, goldenPresses: 0, blasts: 0 };
  const count = (t) => { stats.fired[t] = (stats.fired[t] || 0) + 1; };

  // per-kart attached visuals (shield bubble, dragged placeholder slick), created on first use; a dragged Black Ice
  // model is an instance of iceSet (render)
  const attach = new Map();
  const att = (k) => {
    let a = attach.get(k);
    if (!a) {
      a = { bubble: new THREE.Mesh(geo.bubble, mat.bubble), slick: iceSet ? null : makeSlick() };
      a.bubble.visible = false; a.bubble.renderOrder = 8; group.add(a.bubble);
      if (a.slick) { a.slick.visible = false; group.add(a.slick); }
      attach.set(k, a);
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
        addBoost(k, IT.single_boost.pct, IT.single_boost.time, sim, type); k.boostsFired++; sim.emit('boost', k, { src: type });
        if (cupSet) { pops.push({ k, at: sim.time }); if (pops.length > 8) pops.shift(); }
        break;
      case 'shield': k.shield = IT.shield.maxTime; sim.emit('shieldon', k, {}); break;
      case 'straight_proj': {
        const P = IT.straight_proj, sp = Math.max(0, k.speed) + P.speed;
        const o = puckObject('puck'), m = o || new THREE.Mesh(geo.bolt, mat.bolt); group.add(m);
        projectiles.push({ type, owner: k, x: k.x + fx_ * 1.8, z: k.z + fz_ * 1.8, y: k.y + 0.45, vx: fx_ * sp, vz: fz_ * sp, life: P.life, bounces: P.bounces, age: 0, mesh: m, model: !!o, proj: { i: k.proj.i } });
        break;
      }
      case 'homing_proj': {
        const P = IT.homing_proj, o = puckObject('puckRed');
        let m = o, r = null;
        if (!m) { m = new THREE.Group(); m.add(new THREE.Mesh(geo.seeker, mat.seeker)); r = new THREE.Mesh(geo.seekerRing, mat.ring); m.add(r); }
        group.add(m);
        projectiles.push({ type, owner: k, target: aheadOf(k), x: k.x + fx_ * 1.8, z: k.z + fz_ * 1.8, y: k.y + 0.6, yaw: k.yaw, sp: Math.max(P.speed, k.speed + 10), life: P.life, age: 0, mesh: m, ring: r, model: !!o, proj: { i: k.proj.i } });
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
  /** a puck projectile: the model lying flat (spun and moved in render), or null for the placeholder */
  function puckObject(id) {
    const o = M && M.createItemObject(id, { name: 'kart-' + id });
    if (!o) return null;
    o.root.scale.setScalar(S);
    return o.root;
  }
  function dropSlick(k) { // the slip_trap drop: a Black Ice block on its ice patch (or the placeholder slick)
    const P = IT.slip_trap, fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw), x = k.x - fx_ * P.dropBack, z = k.z - fz_ * P.dropBack;
    const m = iceSet ? null : makeSlick();
    if (m) { m.position.set(x, T.heightAt(x, z) + 0.05, z); group.add(m); }
    traps.push({ x, z, y: T.heightAt(x, z) + 0.05, owner: k, age: 0, mesh: m, yaw: k.yaw, at: sim.time });
    if (traps.length > P.maxOnMap) removeTrap(traps[0]);
  }
  function removeTrap(t) { if (t.mesh) group.remove(t.mesh); traps.splice(traps.indexOf(t), 1); }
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
  /**
   * The flat translucent ice patch under a Black Ice block: an irregular disc (r ~1.25 m) with a drawn frost / crack
   * texture, instanced (one per block; begin / add / end like the model sets). After the road decals, under the block.
   */
  function makeIcePatch(cap) {
    const nv = 28, R = 1.25, pos = [0, 0, 0], nor = [0, 1, 0], uv = [0.5, 0.5], ix = [];
    for (let i = 0; i < nv; i++) {
      const a = (i / nv) * Math.PI * 2, r = R * (0.88 + 0.07 * Math.sin(3 * a + 0.7) + 0.05 * Math.sin(5 * a + 2.1) + 0.03 * Math.sin(9 * a + 0.3));
      const x = Math.cos(a) * r, z = -Math.sin(a) * r; // counter-clockwise seen from above: faces up
      pos.push(x, 0, z); nor.push(0, 1, 0); uv.push(0.5 + x / (2.3 * R), 0.5 - z / (2.3 * R));
      ix.push(0, 1 + i, 1 + ((i + 1) % nv));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    // texture: a pale blue sheen fading out at the rim, white cracks and frost specks (same drawing every time)
    const W = 128, cv = document.createElement('canvas'); cv.width = cv.height = W;
    const c = cv.getContext('2d'), rnd = ((seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; })(91);
    const gr = c.createRadialGradient(W / 2, W / 2, 2, W / 2, W / 2, W * 0.49);
    gr.addColorStop(0, 'rgba(232,248,255,0.66)'); gr.addColorStop(0.62, 'rgba(196,232,255,0.52)'); gr.addColorStop(0.86, 'rgba(176,220,255,0.34)'); gr.addColorStop(1, 'rgba(170,215,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, W, W);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineCap = 'round';
    for (let i = 0; i < 7; i++) { // cracks from near the middle outwards, one branch each
      let a = (i / 7) * Math.PI * 2 + rnd() * 0.6, x = W / 2 + (rnd() - 0.5) * 14, y = W / 2 + (rnd() - 0.5) * 14;
      c.lineWidth = 1.1 + rnd() * 0.7; c.beginPath(); c.moveTo(x, y);
      const steps = 4 + Math.floor(rnd() * 3);
      for (let j = 0; j < steps; j++) {
        a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; c.lineTo(x, y);
        if (j === 1) { const b = a + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.5); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * 12, y + Math.sin(b) * 12); c.moveTo(x, y); }
      }
      c.stroke();
    }
    for (let i = 0; i < 110; i++) { // frost specks
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * W * 0.44;
      c.fillStyle = `rgba(255,255,255,${(0.25 + rnd() * 0.4).toFixed(2)})`;
      c.beginPath(); c.arc(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, 0.5 + rnd() * 1.1, 0, Math.PI * 2); c.fill();
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: tex, color: '#eaf8ff', roughness: 0.06, metalness: 0.1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const mesh = new THREE.InstancedMesh(g, m, Math.max(1, cap));
    mesh.name = 'kart-ice-patches'; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false;
    mesh.receiveShadow = true; mesh.renderOrder = 4.5; // after the decals (2), pads (3) and arrows (4); before the models
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const o = new THREE.Object3D();
    let used = 0;
    return {
      mesh, count: () => used,
      begin() { used = 0; },
      add(x, y, z, yaw, sc) { if (used >= cap) return; o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.set(sc, 1, sc); o.updateMatrix(); mesh.setMatrixAt(used++, o.matrix); },
      end() { mesh.count = used; mesh.visible = used > 0; mesh.instanceMatrix.needsUpdate = true; },
      dispose() { mesh.removeFromParent(); mesh.dispose(); g.dispose(); m.dispose(); tex.dispose(); },
    };
  }
  /** the espresso / trophy over a kart: pops in with the Jump clip when its effect starts, shrinks away when it ends */
  function floatOver(set, k, slot, active, time, extra = 0) {
    if (!set) return;
    const key = k.id * 2 + slot;
    let st = floats.get(key);
    if (!st) { st = { on: false, t: -9 }; floats.set(key, st); }
    if (active !== st.on) { st.on = active; st.t = time; }
    const age = time - st.t;
    let sc = S;
    if (!active) { if (!(age >= 0 && age < 0.2)) return; sc *= 1 - age / 0.2; }
    M.samplePose(set.tpl, 'idle', time + k.id * 0.37, pose2);
    if (active && age < jumpDur(set)) { M.samplePose(set.tpl, 'jump', age, pose2, 5); sc *= Math.min(1, 0.15 + age / 0.12); }
    set.place(k.x, kartTop(k) + 0.2 + extra, k.z, k.yaw, sc, pose2);
  }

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
        if (!b.active) { b.t -= dt; if (b.t <= 0) { b.active = true; b.popAt = sim.time; } continue; } // back: plays Jump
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
      const now = sim.time; // clips started by race events (box back, drop, boost use) run on race time
      const wk = warm > 0 ? sim.player || sim.karts[0] : null; // (see `warm`)
      const warmUp = (s) => { if (wk && s) { M.samplePose(s.tpl, null, 0, pose); s.place(wk.x, wk.y + 0.6, wk.z, 0, 1e-4, pose); } };
      if (wk) {
        warm--;
        if (!warmObjs) { // the pucks are single objects: two hidden ones for these frames
          warmObjs = ['puck', 'puckRed'].map((id) => M.createItemObject(id, { name: 'kart-warm-' + id })).filter(Boolean);
          for (const o of warmObjs) { o.root.position.set(wk.x, wk.y + 0.6, wk.z); o.root.scale.setScalar(1e-4); o.root.traverse((m) => { m.frustumCulled = false; }); group.add(o.root); }
        }
      } else if (warmObjs) { for (const o of warmObjs) group.remove(o.root); warmObjs = null; }
      if (boxSet) { // each box plays Idle with its own phase; a box that came back plays Jump (position + squash) once
        const jd = jumpDur(boxSet);
        boxSet.begin();
        for (const b of boxes) {
          if (!b.active) continue;
          M.samplePose(boxSet.tpl, 'idle', time + b.phase, pose);
          const jt = now - b.popAt;
          let sc = 1;
          if (jt >= 0 && jt < jd) { M.samplePose(boxSet.tpl, 'jump', jt, pose, 5); sc = Math.min(1, 0.1 + jt / 0.12); }
          boxSet.place(b.x, b.y - boxMid, b.z, b.yaw, sc, pose);
        }
        boxSet.end();
      } else {
        const o = new THREE.Object3D();
        boxes.forEach((b, i) => {
          const s = b.active ? 1 : Math.max(0, 1 - b.t / 0.4) * (b.t < 0.4 ? 1 : 0);
          o.position.set(b.x, b.y + Math.sin(time * 2.2 + b.phase) * 0.12, b.z);
          o.rotation.set(0.35, time * 1.6 + b.phase, 0.2); o.scale.setScalar(Math.max(0.0001, s)); o.updateMatrix();
          boxMesh.setMatrixAt(i, o.matrix);
        });
        boxMesh.instanceMatrix.needsUpdate = true;
      }
      for (const p of projectiles) {
        if (p.type === 'leader_bomb') {
          p.mesh.position.set(p.x, p.y, p.z);
          p.mesh.rotation.set(0, time * 3, 0);
          const rot = p.mesh.userData.rotors; if (rot) for (const r of rot) r.rotation.y = time * 40;
          const led = p.mesh.userData.led; if (led) led.visible = p.phase !== 'hover' || Math.floor(time * (6 + 10 * (p.hover / IT.leader_bomb.hover))) % 2 === 0;
          continue;
        }
        if (p.model) { // a puck sliding flat on the road, spinning, with a thin spray behind it
          const gy = T.heightAt(p.x, p.z) + RY + 0.01, v = Math.hypot(p.vx, p.vz) || 1, bx = -p.vx / v, bz = -p.vz / v;
          p.mesh.position.set(p.x, gy, p.z);
          p.mesh.rotation.set(0, time * (p.type === 'homing_proj' ? -14 : 14), 0);
          fx.sparks(p.x + bx * 0.35, gy + 0.02, p.z + bz * 0.35, p.type === 'straight_proj' ? '#dff5ff' : '#ff8aa0', bx * 0.5, bz * 0.5, 1, 0.5);
          continue;
        }
        p.mesh.position.set(p.x, p.y, p.z);
        p.mesh.rotation.set(0, Math.atan2(-p.vx, -p.vz), 0);
        if (p.ring) p.ring.rotation.z = time * 8;
        if (p.type === 'straight_proj') fx.flame(p.x, p.y, p.z, (-p.vx / IT.straight_proj.speed) * 0.3, (-p.vz / IT.straight_proj.speed) * 0.3, 0.5);
        else fx.sparks(p.x, p.y, p.z, '#ff8aa0', 0, 0, 1);
      }
      if (iceSet) { // dropped and dragged Black Ice: the block (slowly turning; a drop plays the Jump landing) on its patch
        const jd = jumpDur(iceSet);
        iceSet.begin(); patch.begin();
        const ice = (x, z, top, yaw, pyaw, land) => { // top: the road surface there (ribbon)
          M.samplePose(iceSet.tpl, null, 0, pose);
          if (land >= 0 && JUMP_LAND + land < jd) M.samplePose(iceSet.tpl, 'jump', JUMP_LAND + land, pose, 5);
          iceSet.place(x, top + 0.01, z, yaw, S, pose);
          patch.add(x, top + 0.035, z, pyaw, land >= 0 ? Math.min(1, 0.35 + land / 0.25) : 1);
        };
        for (const t of traps) ice(t.x, t.z, T.heightAt(t.x, t.z) + RY, t.yaw + time * 0.8, t.yaw, now - t.at);
        for (const k of sim.karts) if (k.trailing) { const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw), x = k.x - fx_ * 1.9, z = k.z - fz_ * 1.9; ice(x, z, k.y, k.yaw, k.yaw, -1); }
        if (wk) { warmUp(iceSet); patch.add(wk.x, wk.y + 0.6, wk.z, 0, 1e-4); }
        iceSet.end(); patch.end();
      } else for (const t of traps) t.mesh.rotation.y = time * 0.8;
      for (const k of sim.karts) {
        const has = k.shield > 0 || k.trailing || attach.has(k);
        if (!has) continue;
        const a = att(k);
        a.bubble.visible = k.shield > 0 && (k.shield > 1.5 || Math.floor(time * 10) % 2 === 0);
        a.bubble.position.set(k.x, k.y + k.hopY + 0.7, k.z);
        if (a.slick) {
          a.slick.visible = !!k.trailing;
          if (k.trailing) { const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw); a.slick.position.set(k.x - fx_ * 1.9, k.y + 0.02, k.z - fz_ * 1.9); a.slick.rotation.y = k.yaw; }
        }
      }
      // carried models: small cups orbiting a kart that holds triple_boost (one per charge left), the espresso over a
      // golden_turbo kart, the trophy over an invincible_star kart, a cup popping up on every boost use
      if (cupSet) cupSet.begin();
      if (espSet) espSet.begin();
      if (troSet) troSet.begin();
      for (const k of sim.karts) {
        const held = k.item && k.item.type === 'triple_boost' ? k.item.count : 0;
        if (cupSet) for (let i = 0; i < held; i++) {
          const a = time * 2.3 + (i * Math.PI * 2) / 3 + k.id;
          M.samplePose(cupSet.tpl, 'idle', time + i * 0.8 + k.id * 0.3, pose);
          cupSet.place(k.x + Math.cos(a) * 1.5, k.y + k.hopY + 0.55, k.z + Math.sin(a) * 1.5, -a, CUP_SCALE, pose);
        }
        floatOver(espSet, k, 0, k.golden > 0, time);
        floatOver(troSet, k, 1, k.star > 0, time, k.golden > 0 ? 1.0 : 0);
      }
      warmUp(espSet); warmUp(troSet);
      if (cupSet) {
        const jd = jumpDur(cupSet);
        for (let i = pops.length - 1; i >= 0; i--) {
          const q = pops[i], age = now - q.at;
          if (age < 0 || age >= jd + 0.15) { pops.splice(i, 1); continue; }
          M.samplePose(cupSet.tpl, 'jump', Math.min(age, jd), pose);
          cupSet.place(q.k.x, kartTop(q.k) - 0.25, q.k.z, q.k.yaw, 0.7 * (age < jd ? Math.min(1, 0.2 + age / 0.1) : 1 - (age - jd) / 0.15), pose);
        }
        warmUp(cupSet);
        cupSet.end();
      }
      if (espSet) espSet.end();
      if (troSet) troSet.end();
    },
    reset() {
      while (projectiles.length) removeProj(projectiles[0], true);
      while (traps.length) removeTrap(traps[0]);
      while (flashes.length) { const f = flashes.pop(); group.remove(f.obj); if (f.geo) f.geo.dispose(); if (f.mat) f.mat.dispose(); }
      for (const b of boxes) { b.active = true; b.t = 0; b.popAt = -1e9; }
      for (const a of attach.values()) { a.bubble.visible = false; if (a.slick) a.slick.visible = false; }
      pops.length = 0; floats.clear();
      for (const k of Object.keys(stats.fired)) delete stats.fired[k];
      for (const k of Object.keys(stats)) if (typeof stats[k] === 'number') stats[k] = 0;
    },
    /** tests / debug: which looks are the owner's models (true) and which placeholders */
    looks: () => ({ box: !!boxSet, ice: !!iceSet, coffee: !!cupSet, espresso: !!espSet, trophy: !!troSet, puck: !!(M && M.itemModel('puck')), puckRed: !!(M && M.itemModel('puckRed')) }),
    /** tests: instances drawn per model set in the last render */
    drawn: () => ({ box: boxSet ? boxSet.count : boxes.length, ice: iceSet ? iceSet.count : traps.length, patch: patch ? patch.count() : 0, coffee: cupSet ? cupSet.count : 0, espresso: espSet ? espSet.count : 0, trophy: troSet ? troSet.count : 0, pucks: projectiles.filter((p) => p.model).length }),
    dispose() {
      api.reset();
      for (const g of Object.values(geo)) g.dispose();
      for (const m of Object.values(mat)) m.dispose();
      if (boxModel) { boxModel.geometry.dispose(); boxModel.material.dispose(); }
      for (const s of [boxSet, iceSet, cupSet, espSet, troSet]) if (s) s.dispose();
      if (patch) patch.dispose();
      if (warmObjs) { for (const o of warmObjs) group.remove(o.root); warmObjs = null; }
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
