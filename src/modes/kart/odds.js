// Campus Kart: item odds (owner spec v2). Pure functions; every number comes from raceConfig.ts (RACE.odds).
//   itemTierFor(rank, n, gapLap)  -> 1..5   race position tier, with the distance gate and the N=2 duel rule
//   limitState(sim)               -> which items are switched off right now and why (opening protection,
//                                    global cooldowns, on-map caps counting held + rolling + active)
//   itemWeights(tier, disabled)   -> { id: percent }  disabled items get 0, the rest are renormalised to 100
//   rollItem(tier, rand, disabled) -> id
import { RACE } from './raceConfig.ts';

const O = RACE.odds;
export const ITEM_IDS = Object.keys(O.weights);

export function itemTierFor(rank, n, gapLap = 0) {
  if (rank <= 1) return 1;
  if (n === 2) return gapLap > O.duelT4Lap ? 4 : gapLap > O.duelT3Lap ? 3 : 2; // duel: 2nd is T2, raised when far behind
  const r = (rank - 1) / Math.max(1, n - 1);
  let t = r <= O.tierR[0] ? 2 : r <= O.tierR[1] ? 3 : r <= O.tierR[2] ? 4 : 5;
  if (t > 3 && gapLap < O.distanceGateLap) t = 3; // close to the leader: no catch-up items
  return t;
}

/** the tier a kart rolls with right now */
export function tierForKart(k, sim) {
  const lead = sim.karts.reduce((a, b) => (b.rank < a.rank ? b : a), sim.karts[0]);
  const gap = Math.max(0, lead.progress - k.progress) / sim.T.L;
  return itemTierFor(k.rank, sim.karts.length, gap);
}

export function itemWeights(tier, disabled) {
  const out = {};
  let sum = 0;
  for (const id of ITEM_IDS) { const w = disabled && disabled.has(id) ? 0 : O.weights[id][tier - 1]; out[id] = w; sum += w; }
  if (sum <= 0) { for (const id of ITEM_IDS) out[id] = 0; out[O.fallback] = 100; return out; }
  for (const id of ITEM_IDS) out[id] = (out[id] * 100) / sum;
  return out;
}

export function rollItem(tier, rand, disabled) {
  const w = itemWeights(tier, disabled);
  let x = rand() * 100, last = O.fallback;
  for (const id of ITEM_IDS) { if (w[id] <= 0) continue; last = id; x -= w[id]; if (x < 0) return id; }
  return last;
}

/** limits in force: race time t, disabled Set, reasons {id: 'opening'|'cooldown'|'cap'}, cooldowns {id: s left}, counts */
export function limitState(sim) {
  const t = sim.raceTime ? sim.raceTime() : 0;
  const counts = {};
  for (const id of Object.keys(O.caps)) counts[id] = 0;
  const add = (id) => { if (id in counts) counts[id]++; };
  for (const k of sim.karts) {
    if (k.item) add(k.item.type);
    if (k.rollPending) add(k.rollPending);
    if (k.missile > 0) add('autopilot_missile');
  }
  if (sim.items) for (const p of sim.items.projectiles) if (p.type === 'leader_bomb') add('leader_bomb');
  const act = sim.itemActive || {};
  for (const id of ['ink_splat', 'global_lightning']) if ((act[id] ?? -1) > t) add(id);
  const disabled = new Set(), reasons = {}, cooldowns = {};
  const prot = sim.phase === 'countdown' || t < O.openingProtection;
  if (prot) for (const id of O.protectedItems) { disabled.add(id); reasons[id] = 'opening'; }
  const cd = sim.itemCooldown || {};
  for (const id of O.cooldownItems) if ((cd[id] ?? -1) > t) { cooldowns[id] = cd[id] - t; disabled.add(id); reasons[id] = reasons[id] || 'cooldown'; }
  for (const [id, cap] of Object.entries(O.caps)) if (counts[id] >= cap) { disabled.add(id); reasons[id] = reasons[id] || 'cap'; }
  return { t, protected: prot, disabled, reasons, cooldowns, counts };
}
