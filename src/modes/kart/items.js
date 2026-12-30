// Campus Kart: item boxes and items (original names and placeholder looks).
//   加速 Nitro   short boost; sometimes a triple (3 uses)
//   滑皮 Slick   a slippery patch: hold the item key to drag it behind you as a rear shield, release to drop it;
//               whoever drives over it spins out
//   直线弹 Bolt  fired straight ahead, bounces off walls up to 4 times
//   追踪弹 Seeker follows the track and homes in on the next kart ahead
//   护盾 Bubble  5 s of invulnerability and a little extra top speed
//   牵引 Tether  (our own) latches onto the kart ahead: 2.5 s of pull + homing; touching it gives a burst
// Item distribution is weighted by race position (rubber band): leaders get defensive items, the back gets the
// strong catch-up ones.
import * as THREE from 'three';
import { boostKart, spinOut } from './kart.js';

export const ITEMS = {
  nitro: { zh: '加速', en: 'Nitro', color: '#ff8a1e' },
  nitro3: { zh: '加速×3', en: 'Nitro ×3', color: '#ff5a1e' },
  slick: { zh: '滑皮', en: 'Slick', color: '#9b6bff' },
  bolt: { zh: '直线弹', en: 'Bolt', color: '#3fd8ff' },
  seeker: { zh: '追踪弹', en: 'Seeker', color: '#ff4f6e' },
  bubble: { zh: '护盾', en: 'Bubble', color: '#57f0c0' },
  tether: { zh: '牵引', en: 'Tether', color: '#ffd23f' },
};
export const ITEM_TYPES = Object.keys(ITEMS);

// weights at race position fraction 0 (leader), 0.5, 1 (last)
const W = {
  nitro: [22, 22, 10], nitro3: [0, 8, 28], slick: [40, 15, 2], bolt: [36, 20, 6], seeker: [0, 17, 24], bubble: [2, 9, 16], tether: [0, 9, 14],
};
export function itemWeights(r) {
  const out = {};
  for (const [k, w] of Object.entries(W)) out[k] = r < 0.5 ? w[0] + (w[1] - w[0]) * (r / 0.5) : w[1] + (w[2] - w[1]) * ((r - 0.5) / 0.5);
  return out;
}
export function rollItem(r, rand) {
  const w = itemWeights(r); let sum = 0; for (const v of Object.values(w)) sum += v;
  let x = rand() * sum;
  for (const [k, v] of Object.entries(w)) { x -= v; if (x <= 0) return k; }
  return 'nitro';
}

const BOLT = { speed: 46, life: 6, bounces: 4, r: 0.3 };
const SEEKER = { speed: 36, life: 11, turn: 5.5 };
const ROLL_TIME = 0.8, BOX_RESPAWN = 3;

export function createItems(sim) {
  const { T, group, fx } = sim;
  const wrapS = (d) => { const L = T.L; d = ((d % L) + L) % L; return d > L / 2 ? d - L : d; };

  // ---- item boxes (instanced; model hook in models.js)
  const boxes = [];
  for (const row of T.data.itemRows || []) {
    const n = row.count ?? 4, s = row.at * T.L;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : -T.half + 1.4 + ((T.width - 2.8) * i) / (n - 1);
      const p = T.at(s, off, {});
      boxes.push({ x: p.x, z: p.z, y: T.heightAt(p.x, p.z) + 1.0, active: true, t: 0, phase: i * 0.7 + s });
    }
  }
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
  };
  const mat = {
    bolt: new THREE.MeshBasicMaterial({ color: '#7fe9ff' }),
    seeker: new THREE.MeshStandardMaterial({ color: '#ff4f6e', emissive: '#7a1020', roughness: 0.4 }),
    ring: new THREE.MeshBasicMaterial({ color: '#ffe0e6' }),
    slick: new THREE.MeshStandardMaterial({ color: '#7a4fe0', roughness: 0.08, metalness: 0.3, emissive: '#2a1060', transparent: true, opacity: 0.92 }),
    slickCone: new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.5 }),
    bubble: new THREE.MeshStandardMaterial({ color: '#7ff5d0', emissive: '#1d8f78', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }),
    tether: new THREE.LineBasicMaterial({ color: '#ffd23f' }),
  };
  const makeSlick = () => { const g = new THREE.Group(); const d = new THREE.Mesh(geo.slick, mat.slick); d.position.y = 0.04; const c = new THREE.Mesh(geo.slickCone, mat.slickCone); c.position.y = 0.26; g.add(d, c); return g; };

  const projectiles = [], traps = [];
  const stats = { fired: {}, hits: 0, blocked: 0, pickups: 0, bounces: 0 };
  const count = (t) => { stats.fired[t] = (stats.fired[t] || 0) + 1; };

  // per-kart attached visuals (bubble, dragged slick, tether line), created on first use
  const attach = new Map();
  const att = (k) => {
    let a = attach.get(k);
    if (!a) {
      a = { bubble: new THREE.Mesh(geo.bubble, mat.bubble), slick: makeSlick(), line: null };
      a.bubble.visible = false; a.slick.visible = false; a.bubble.renderOrder = 8;
      group.add(a.bubble, a.slick); attach.set(k, a);
    }
    return a;
  };

  function rankFraction(k) { const n = sim.karts.length; return n > 1 ? (k.rank - 1) / (n - 1) : 0; }
  function aheadOf(k) { // next kart ahead in race order (by progress)
    let best = null, bd = Infinity;
    for (const o of sim.karts) { if (o === k || o.finished) continue; const d = o.progress - k.progress; if (d > 0.5 && d < bd) { bd = d; best = o; } }
    return best;
  }

  function hitKart(k, by, what) {
    if (k.bubble > 0) { stats.blocked++; sim.emit('blocked', k, { by, what }); return 'blocked'; }
    if (spinOut(k, sim, what)) { k.hitCount++; stats.hits++; sim.emit('hit', k, { by, what }); fx.burst(k.x, k.y + 0.8, k.z, '#ffe66b', 18, 5); return 'hit'; }
    return 'immune';
  }
  function shieldBlocks(k, px, pz) { // a dragged slick blocks hits from behind
    if (!k.trailing) return false;
    const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw);
    if ((px - k.x) * fx_ + (pz - k.z) * fz_ > 0.3) return false;
    k.trailing = false; k.item = null; stats.blocked++; sim.emit('shield', k, {});
    fx.burst(k.x - fx_ * 1.8, k.y + 0.4, k.z - fz_ * 1.8, '#b69bff', 14, 4);
    return true;
  }

  function fire(k, type) {
    const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw);
    count(type === 'nitro3' ? 'nitro' : type);
    sim.emit('use', k, { type });
    switch (type) {
      case 'nitro': case 'nitro3':
        boostKart(k, 1.25, 1.2); k.boostsFired++; sim.emit('boost', k, { src: 'nitro' }); break;
      case 'bolt': {
        const sp = Math.max(0, k.speed) + BOLT.speed;
        const m = new THREE.Mesh(geo.bolt, mat.bolt); group.add(m);
        projectiles.push({ type, owner: k, x: k.x + fx_ * 1.8, z: k.z + fz_ * 1.8, y: k.y + 0.45, vx: fx_ * sp, vz: fz_ * sp, life: BOLT.life, bounces: BOLT.bounces, age: 0, mesh: m, proj: { i: k.proj.i } });
        break;
      }
      case 'seeker': {
        const m = new THREE.Group(); m.add(new THREE.Mesh(geo.seeker, mat.seeker)); const r = new THREE.Mesh(geo.seekerRing, mat.ring); m.add(r); group.add(m);
        projectiles.push({ type, owner: k, target: aheadOf(k), x: k.x + fx_ * 1.8, z: k.z + fz_ * 1.8, y: k.y + 0.6, yaw: k.yaw, sp: Math.max(SEEKER.speed, k.speed + 10), life: SEEKER.life, age: 0, mesh: m, ring: r, proj: { i: k.proj.i } });
        break;
      }
      case 'bubble': k.bubble = 5; sim.emit('bubble', k, {}); break;
      case 'tether': {
        const t = aheadOf(k);
        k.tether = 2.5; k.tetherTarget = t && Math.hypot(t.x - k.x, t.z - k.z) < 70 ? t : null;
        boostKart(k, 0.6, 0.8); sim.emit('boost', k, { src: 'tether' });
        break;
      }
      case 'slick': dropSlick(k); break;
    }
  }
  function dropSlick(k) {
    const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw), x = k.x - fx_ * 2.0, z = k.z - fz_ * 2.0;
    const m = makeSlick(); m.position.set(x, T.heightAt(x, z) + 0.05, z); group.add(m);
    traps.push({ x, z, y: T.heightAt(x, z) + 0.05, owner: k, age: 0, mesh: m });
    if (traps.length > 14) removeTrap(traps[0]);
  }
  function removeTrap(t) { group.remove(t.mesh); traps.splice(traps.indexOf(t), 1); }
  function removeProj(p) { group.remove(p.mesh); projectiles.splice(projectiles.indexOf(p), 1); }

  function consume(k) { if (!k.item) return; k.item.count--; if (k.item.count <= 0) k.item = null; }

  const api = {
    boxes, projectiles, traps, stats, hitKart,
    /** item key pressed */
    press(k) {
      if (!k.item || k.rolling > 0 || k.spin > 0) return false;
      const type = k.item.type;
      if (type === 'slick') { k.trailing = true; return true; }
      fire(k, type); consume(k); return true;
    },
    /** item key released: drop a dragged slick */
    release(k) {
      if (k.trailing && k.item && k.item.type === 'slick') { k.trailing = false; count('slick'); sim.emit('use', k, { type: 'slick' }); dropSlick(k); consume(k); return true; }
      k.trailing = false; return false;
    },
    /** debug / tests: put an item straight into a kart's slot */
    give(k, type) { k.rolling = 0; k.rollPending = null; k.trailing = false; k.item = { type, count: type === 'nitro3' ? 3 : 1 }; },
    step(dt) {
      // boxes: respawn + pickup
      for (const b of boxes) {
        if (!b.active) { b.t -= dt; if (b.t <= 0) b.active = true; continue; }
        for (const k of sim.karts) {
          if (Math.abs(k.x - b.x) > 1.7 || Math.abs(k.z - b.z) > 1.7 || Math.abs(k.y + 0.5 - b.y) > 1.6) continue;
          if ((k.x - b.x) ** 2 + (k.z - b.z) ** 2 > 1.7 * 1.7) continue;
          b.active = false; b.t = BOX_RESPAWN; stats.pickups++;
          fx.burst(b.x, b.y, b.z, '#ff8aa0', 12, 4);
          if (!k.item && k.rolling <= 0) { k.rolling = ROLL_TIME; k.rollPending = rollItem(rankFraction(k), sim.rand); sim.emit('pickup', k, {}); }
          else sim.emit('pickupFull', k, {});
          break;
        }
      }
      // roulette
      for (const k of sim.karts) if (k.rolling > 0) { k.rolling -= dt; if (k.rolling <= 0) { k.rolling = 0; const t = k.rollPending; k.item = { type: t, count: t === 'nitro3' ? 3 : 1 }; k.rollPending = null; sim.emit('gotItem', k, { type: t }); } }
      // tether timers
      for (const k of sim.karts) if (k.tether > 0) { k.tether -= dt; if (k.tether <= 0) { k.tether = 0; k.tetherTarget = null; } }
      // projectiles
      const lim = T.half + T.runoff - 0.3;
      for (let n = projectiles.length - 1; n >= 0; n--) {
        const p = projectiles[n];
        p.age += dt; p.life -= dt;
        if (p.life <= 0) { removeProj(p); continue; }
        if (p.type === 'seeker') {
          const tg = p.target && !p.target.finished ? p.target : null;
          T.project(p.x, p.z, p.proj.i, p.proj);
          let ax, az;
          const dtg = tg ? Math.hypot(tg.x - p.x, tg.z - p.z) : Infinity;
          if (tg && dtg < 20) { ax = tg.x; az = tg.z; }
          else { const q = T.at(p.proj.s + 9, tg ? tg.off * 0.5 : 0, {}); ax = q.x; az = q.z; }
          const want = Math.atan2(-(ax - p.x), -(az - p.z));
          let d = want - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
          p.yaw += Math.max(-SEEKER.turn * dt, Math.min(SEEKER.turn * dt, d));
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
          if (vn < 0) {
            if (p.type === 'bolt') { p.bounces--; if (p.bounces < 0) { fx.burst(p.x, p.y, p.z, '#7fe9ff', 10, 3); removeProj(p); continue; } p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; stats.bounces++; sim.emit('bounce', p.owner, { x: p.x, z: p.z }); }
          }
        }
        if (sim.colliders) {
          const v = { x: p.x, y: p.y - 0.4, z: p.z };
          sim.colliders.resolve(v, BOLT.r, 0.8);
          const dx = v.x - p.x, dz = v.z - p.z, dl = Math.hypot(dx, dz);
          if (dl > 1e-4) {
            p.x = v.x; p.z = v.z;
            const nx = dx / dl, nz = dz / dl, vn = p.vx * nx + p.vz * nz;
            if (p.type === 'bolt' && vn < 0) { p.bounces--; if (p.bounces < 0) { removeProj(p); continue; } p.vx -= 2 * vn * nx; p.vz -= 2 * vn * nz; stats.bounces++; sim.emit('bounce', p.owner, { x: p.x, z: p.z }); }
            if (p.type === 'seeker') { removeProj(p); continue; }
          }
        }
        p.y = T.heightAt(p.x, p.z) + (p.type === 'bolt' ? 0.45 : 0.65);
        // hits
        let gone = false;
        for (const k of sim.karts) {
          if (k === p.owner && p.age < 0.6) continue;
          if (k.ghost > 0) continue;
          const dx = k.x - p.x, dz = k.z - p.z;
          if (dx * dx + dz * dz > 1.25 * 1.25 || Math.abs(k.y + 0.5 - p.y) > 1.6) continue;
          if (!shieldBlocks(k, p.x, p.z)) hitKart(k, p.owner, p.type);
          fx.burst(p.x, p.y, p.z, p.type === 'bolt' ? '#7fe9ff' : '#ff8aa0', 14, 5);
          removeProj(p); gone = true; break;
        }
        if (gone) continue;
        for (const t of traps) { // projectiles also clear slicks
          if ((t.x - p.x) ** 2 + (t.z - p.z) ** 2 < 1.1 * 1.1) { removeTrap(t); fx.burst(p.x, p.y, p.z, '#b69bff', 10, 3); removeProj(p); gone = true; break; }
        }
      }
      // traps
      for (let n = traps.length - 1; n >= 0; n--) {
        const t = traps[n]; t.age += dt;
        for (const k of sim.karts) {
          if (k === t.owner && t.age < 0.9) continue;
          if (k.ghost > 0 || !k.onGround) continue;
          if ((k.x - t.x) ** 2 + (k.z - t.z) ** 2 > 1.35 * 1.35) continue;
          hitKart(k, t.owner, 'slick'); removeTrap(t); break;
        }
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
        p.mesh.rotation.set(0, Math.atan2(-p.vx, -p.vz), 0);
        if (p.ring) p.ring.rotation.z = time * 8;
        if (p.type === 'bolt') fx.flame(p.x, p.y, p.z, -p.vx / BOLT.speed * 0.3, -p.vz / BOLT.speed * 0.3, 0.5);
        else fx.sparks(p.x, p.y, p.z, '#ff8aa0', 0, 0, 1);
      }
      for (const t of traps) t.mesh.rotation.y = time * 0.8;
      for (const k of sim.karts) {
        const has = k.bubble > 0 || k.trailing || (k.tether > 0 && k.tetherTarget) || attach.has(k);
        if (!has) continue;
        const a = att(k);
        a.bubble.visible = k.bubble > 0 && (k.bubble > 1 || Math.floor(time * 10) % 2 === 0);
        a.bubble.position.set(k.x, k.y + 0.7, k.z);
        a.slick.visible = !!k.trailing;
        if (k.trailing) { const fx_ = -Math.sin(k.yaw), fz_ = -Math.cos(k.yaw); a.slick.position.set(k.x - fx_ * 1.9, k.y + 0.02, k.z - fz_ * 1.9); a.slick.rotation.y = k.yaw; }
        const tl = k.tether > 0 && k.tetherTarget;
        if (tl && !a.line) { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); a.line = new THREE.Line(g, mat.tether); a.line.frustumCulled = false; group.add(a.line); }
        if (a.line) {
          a.line.visible = !!tl;
          if (tl) { const P = a.line.geometry.attributes.position; P.setXYZ(0, k.x, k.y + 0.8, k.z); P.setXYZ(1, k.tetherTarget.x, k.tetherTarget.y + 0.8, k.tetherTarget.z); P.needsUpdate = true; }
        }
      }
    },
    reset() {
      while (projectiles.length) removeProj(projectiles[0]);
      while (traps.length) removeTrap(traps[0]);
      for (const b of boxes) { b.active = true; b.t = 0; }
      for (const a of attach.values()) { a.bubble.visible = false; a.slick.visible = false; if (a.line) a.line.visible = false; }
      for (const k of Object.keys(stats.fired)) delete stats.fired[k];
      stats.hits = stats.blocked = stats.pickups = stats.bounces = 0;
    },
    dispose() {
      for (const g of Object.values(geo)) g.dispose();
      for (const m of Object.values(mat)) m.dispose();
      boxModel.geometry.dispose(); boxModel.material.dispose();
      for (const a of attach.values()) if (a.line) a.line.geometry.dispose();
    },
  };
  return api;
}
