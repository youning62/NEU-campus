// 校园卡丁车 Campus Kart — coins (numbers in raceConfig.ts RACE.coins, placement in the track data).
//
//   track data   coinLines [{ at, offset, count, spacing }] (HuskyCoin.glb, worth 1) and cards [{ at, offset, height }]
//                (HuskyCard.glb, worth RACE.coins.cardValue); upright, turning with the model's Idle clip
//   pickup       every kart (AI too) within pickRadius and pickHeight collects it: k.coins += value (at most max); it
//                comes back after `respawn` s with the model's Jump clip
//   speed        kart.js baseTopSpeed: +speedPerCoin per coin held (+5 % at 10)
//   loss         index.js calls lose(k) on 'hit' and 'shrink': loseOnHit coins, up to 3 pop out of the kart and fade
// Drawn instanced (one InstancedMesh per material: coins + spilled coins share a set, cards their own). Without the
// models (a GLB failed) a plain gold disc / white card stands in. Events: 'coin' { value, total, kind }, 'coinlost'.
import * as THREE from 'three';
import { RACE } from './raceConfig.ts';

const C = RACE.coins;
const SPILL_CAP = 24, SPILL_LIFE = 1.1, GOT_TIME = 0.3;

export function createCoins(sim) {
  const { T, group, fx } = sim;
  const M = sim.itemModels || null; // itemModels.js (index.js); without it the coins work but are not drawn
  const S = M ? M.ITEM_SCALE : 0.8;
  const own = []; // fallback template resources (disposed with the coins)
  const fallback = (kind) => {
    if (!M) return null;
    const geometry = kind === 'card'
      ? new THREE.BoxGeometry(1.296, 0.82, 0.048).translate(0, 0.41, 0)
      : new THREE.CylinderGeometry(0.39, 0.39, 0.077, 28).rotateX(Math.PI / 2).translate(0, 0.39, 0);
    const material = kind === 'card'
      ? new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.3, metalness: 0.1 })
      : new THREE.MeshStandardMaterial({ color: '#f0b21c', roughness: 0.25, metalness: 0.85 });
    own.push(geometry, material);
    return M.makeTemplate('fallback-' + kind, [{ geometry, material }]);
  };
  const tplCoin = (M && M.itemModel('coin')) || fallback('coin');
  const tplCard = (M && M.itemModel('card')) || fallback('card');

  // ---- the pickups
  const list = [];
  const clampOff = (o) => Math.max(-T.half + 0.8, Math.min(T.half - 0.8, o));
  const h = (tpl) => (tpl ? tpl.size[1] * S : 0.62);
  function add(kind, s, off, height, phase) {
    const p = T.at(s, clampOff(off), {}), g = T.heightAt(p.x, p.z), hh = h(kind === 'card' ? tplCard : tplCoin);
    const base = height != null ? g + height - hh / 2 : g + 0.22; // the model's bottom (the Idle bob adds up to 0.1 m)
    list.push({ kind, value: kind === 'card' ? C.cardValue : 1, x: p.x, z: p.z, base, y: base + hh / 2, yaw: p.yaw, active: true, t: 0, phase, popAt: -1e9, gotAt: -1e9 });
  }
  (T.data.coinLines || []).forEach((ln, li) => {
    const n = ln.count ?? 5, sp = ln.spacing ?? 2.5, s0 = ln.at * T.L;
    for (let i = 0; i < n; i++) add('coin', s0 + i * sp, ln.offset ?? 0, null, li * 0.9 + i * 0.24); // a wave along the line
  });
  (T.data.cards || []).forEach((cd, ci) => add('card', cd.at * T.L, cd.offset ?? 0, cd.height ?? null, ci * 0.7));
  const nCoins = list.filter((c) => c.kind === 'coin').length, nCards = list.length - nCoins;

  // ---- instanced looks (coins + spills share one set)
  const coinSet = M && list.length ? M.createItemInstances(tplCoin, nCoins + SPILL_CAP, { name: 'kart-coins' }) : null;
  const cardSet = M && nCards ? M.createItemInstances(tplCard, nCards, { name: 'kart-cards' }) : null;
  if (coinSet) group.add(coinSet.group);
  if (cardSet) group.add(cardSet.group);

  const spills = [];
  const stats = { coins: 0, cards: 0, value: 0, lost: 0, spilled: 0 };
  let on = true;

  function lose(k, n = C.loseOnHit) {
    const lost = Math.min(k.coins || 0, n);
    if (lost <= 0) return 0;
    k.coins -= lost; stats.lost += lost;
    for (let i = 0; i < Math.min(lost, 3); i++) { // visual only: Math.random (the race RNG stays untouched)
      const a = k.yaw + Math.PI + (i - 1) * 0.9 + (Math.random() - 0.5) * 0.6, v = 2.2 + Math.random() * 1.6;
      spills.push({ x: k.x, y: k.y + 0.9, z: k.z, vx: -Math.sin(a) * v + k.speed * -Math.sin(k.yaw) * 0.35, vy: 4.6 + Math.random() * 1.8, vz: -Math.cos(a) * v + k.speed * -Math.cos(k.yaw) * 0.35, yaw: Math.random() * 6.28, spin: 9 + Math.random() * 6, age: 0, bounced: false });
      stats.spilled++;
    }
    while (spills.length > SPILL_CAP) spills.shift();
    sim.emit('coinlost', k, { lost, total: k.coins });
    return lost;
  }

  const pose = M ? M.newPose() : null;
  const jumpDur = (tpl) => (M && tpl ? M.clipDuration(tpl, 'jump') : 0.62);
  const api = {
    list, spills, stats, lose,
    get on() { return on; },
    /** tests: coins and cards on / off (index.js hazards()) */
    setOn(v) { on = !!v; for (const c of list) { c.active = on; c.t = on ? 0 : 1e9; c.popAt = c.gotAt = -1e9; } },
    /** debug / tests: set a kart's coin count */
    give(k, n) { k.coins = Math.max(0, Math.min(C.max, n)); },
    step(dt) {
      const R = C.pickRadius;
      for (const c of list) {
        if (!c.active) { c.t -= dt; if (c.t <= 0 && on) { c.active = true; c.popAt = sim.time; } continue; }
        for (const k of sim.karts) {
          const dx = k.x - c.x, dz = k.z - c.z;
          if (Math.abs(dx) > R || Math.abs(dz) > R || dx * dx + dz * dz > R * R) continue;
          if (Math.abs(k.y + 0.6 - c.y) > C.pickHeight) continue;
          c.active = false; c.t = C.respawn; c.gotAt = sim.time;
          k.coins = Math.min(C.max, (k.coins || 0) + c.value);
          stats[c.kind === 'card' ? 'cards' : 'coins']++; stats.value += c.value;
          fx.burst(c.x, c.y, c.z, c.kind === 'card' ? '#fff1b0' : '#ffd24a', c.kind === 'card' ? 16 : 8, 3.2);
          sim.emit('coin', k, { value: c.value, total: k.coins, kind: c.kind });
          break;
        }
      }
      for (let i = spills.length - 1; i >= 0; i--) { // spilled coins: thrown up and back, one bounce, then they fade
        const p = spills[i];
        p.age += dt; p.vy -= 18 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const g = T.heightAt(p.x, p.z) + 0.05;
        if (p.y < g) { p.y = g; if (!p.bounced && p.vy < -1) { p.vy *= -0.38; p.bounced = true; } else p.vy = 0; p.vx *= 0.55; p.vz *= 0.55; }
        if (p.age >= SPILL_LIFE) { fx.burst(p.x, p.y + 0.3, p.z, '#ffe27a', 4, 1.5); spills.splice(i, 1); }
      }
    },
    render(time) {
      if (!pose) return;
      const now = sim.time;
      if (coinSet) coinSet.begin();
      if (cardSet) cardSet.begin();
      for (const c of list) {
        const set = c.kind === 'card' ? cardSet : coinSet;
        if (!set) continue;
        const tpl = set.tpl;
        let sc = S, y = c.base, yaw = c.yaw;
        if (c.active) {
          M.samplePose(tpl, 'idle', time + c.phase, pose);
          const jt = now - c.popAt, jd = jumpDur(tpl);
          if (jt >= 0 && jt < jd) { M.samplePose(tpl, 'jump', jt, pose, 5); sc *= Math.min(1, 0.1 + jt / 0.12); } // back: pops in
        } else {
          const gt = now - c.gotAt;
          if (!(gt >= 0 && gt < GOT_TIME)) continue;
          const u = gt / GOT_TIME; // collected: flies up, spinning fast, and shrinks away
          M.samplePose(tpl, 'idle', time + c.phase, pose); y += u * 1.3; sc *= 1 - u * u; yaw += u * u * 9;
        }
        set.place(c.x, y, c.z, yaw, sc, pose);
      }
      if (coinSet) for (const p of spills) {
        const f = p.age < SPILL_LIFE * 0.6 ? 1 : Math.max(0, 1 - (p.age - SPILL_LIFE * 0.6) / (SPILL_LIFE * 0.4));
        M.samplePose(coinSet.tpl, null, 0, pose);
        coinSet.place(p.x, p.y, p.z, p.yaw + p.age * p.spin, S * 0.85 * f, pose);
      }
      if (coinSet) coinSet.end();
      if (cardSet) cardSet.end();
    },
    reset() {
      for (const c of list) { c.active = on; c.t = on ? 0 : 1e9; c.popAt = c.gotAt = -1e9; }
      spills.length = 0;
      for (const k of Object.keys(stats)) stats[k] = 0;
    },
    dispose() {
      spills.length = 0;
      if (coinSet) coinSet.dispose();
      if (cardSet) cardSet.dispose();
      for (const x of own) x.dispose();
    },
  };
  return api;
}
