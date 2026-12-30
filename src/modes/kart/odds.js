// Campus Kart: item odds (owner spec v3: lag-seconds tiers + anti-bagging). Every number comes from raceConfig.ts
// (RACE.odds, RACE.items.slots), read at call time so the F9 panel / tests can change them live.
//   lagTier(lag)                  -> 0..6   how many lag thresholds the kart has reached (D0..D6)
//   rankCap(rank, n, lag)         -> 0..6   the highest tier this race position may roll
//   itemTier({rank, n, lag, openArea}) -> { distTier, rankCap, areaCap, tier }   tier = min of the three
//   tierInfo(k, sim)              -> the same for a kart now (lag from progress, or straight-line distance as fallback)
//   itemFilters(sim, k, held)     -> which items can't be drawn now and why: grace / cooldown / cap / pair
//   columnWeights(tier, disabled) -> { id: percent }  disabled items get 0, the rest are renormalised to 100
//   rollFromColumn(tier, rand, disabled, rank) -> id  (fallback item when nothing survives)
//   bagCheck(k, sim, row, commit) -> anti-bagging verdict for a box pickup ('row' | 'slow' | null)
//   rollFor(k, sim, rand, row)    -> the full box roll every kart (player and AI) goes through
import { RACE } from './raceConfig.ts';

const O = RACE.odds;
export const ITEM_IDS = Object.keys(O.weights);
export const TIER_COUNT = O.weights[ITEM_IDS[0]].length; // 7: D0..D6
export const tierName = (t) => 'D' + t;
const NO_RULE = { grace: 0, cooldown: 0, maxOnMap: Infinity };
export const ruleOf = (id) => O.rules[id] || NO_RULE;

// ---- tier
export function lagTier(lag) {
  let t = 0;
  for (const th of O.lagThresholds) if (lag >= th) t++;
  return t;
}
export function rankCap(rank, n, lag = 0) {
  const R = O.rankCap;
  if (rank <= 1) return R.leader;
  if (rank === 2) return n === 2 && lag >= R.duelLag ? R.secondDuel : R.second;
  const r = (rank - 1) / Math.max(1, n - 1);
  for (const [rMax, cap] of R.byR) if (r <= rMax) return cap;
  return R.rest;
}
export function itemTier({ rank, n, lag, openArea = false }) {
  const distTier = lagTier(lag), cap = rankCap(rank, n, lag), areaCap = openArea ? O.openAreaCapTier : TIER_COUNT - 1;
  return { lag, distTier, rankCap: cap, areaCap, openArea, tier: Math.min(distTier, cap, areaCap) };
}
export const leaderOf = (sim) => sim.karts.reduce((a, b) => (b.rank < a.rank ? b : a), sim.karts[0]);

/** tier of kart k now. Distance behind the leader along progress (laps x L + s); a track without progress distance
 * (or sim.openArea, for tests) uses the straight-line distance and the open-area cap */
export function tierInfo(k, sim, openArea = !!sim.openArea) {
  const lead = leaderOf(sim), v = RACE.kart.maxSpeed;
  const prog = !openArea && sim.T && sim.T.L > 0 && Number.isFinite(k.progress) && Number.isFinite(lead.progress);
  const dist = lead === k ? 0 : prog ? Math.max(0, lead.progress - k.progress) : Math.hypot(lead.x - k.x, lead.z - k.z);
  return itemTier({ rank: k.rank, n: sim.karts.length, lag: dist / v, openArea: !prog });
}

// ---- limits
/** items on the map: held (both slots + a roll in progress) + active / in flight, over all karts */
export function onMapCounts(sim, t = sim.raceTime ? sim.raceTime() : 0) {
  const c = {};
  for (const id of ITEM_IDS) c[id] = 0;
  for (const k of sim.karts) {
    if (k.item) c[k.item.type]++;
    if (k.item2) c[k.item2.type]++;
    if (k.rollPending) c[k.rollPending]++;
    if (k.missile > 0) c.autopilot_missile++;
    if (k.star > 0) c.invincible_star++;
  }
  if (sim.items) for (const p of sim.items.projectiles) c[p.type]++;
  const act = sim.itemActive || {};
  for (const id of ['ink_splat', 'global_lightning']) if ((act[id] ?? -1) > t) c[id]++;
  return c;
}
/** the item already in the other slot when a roll for kart k lands (pair rules; only with a second slot) */
export function heldFor(k) {
  if (!k || (RACE.items.slots || 1) < 2) return null;
  return k.item ? k.item.type : null;
}
export function pairBlocked(id, held) {
  if (!held) return false;
  const P = O.pair;
  if (id === held && !P.dupAllowed.includes(id)) return true;
  if (held === 'golden_turbo' && P.goldenBlocks.includes(id)) return true;
  return false;
}
/** what can't be drawn now: { t, counts, disabled Set, reasons {id: ['grace'|'cooldown'|'cap'|'pair']},
 * graceLeft {id: s}, cooldowns {id: s left}, held } */
export function itemFilters(sim, k = null, held = heldFor(k)) {
  const t = sim.raceTime ? sim.raceTime() : 0, countdown = sim.phase === 'countdown';
  const counts = onMapCounts(sim, t), cd = sim.itemCooldown || {};
  const disabled = new Set(), reasons = {}, graceLeft = {}, cooldowns = {};
  const off = (id, why) => { disabled.add(id); (reasons[id] = reasons[id] || []).push(why); };
  for (const id of ITEM_IDS) {
    const r = ruleOf(id);
    if (r.grace > 0 && (countdown || t < r.grace)) { graceLeft[id] = r.grace - t; off(id, 'grace'); }
    if ((cd[id] ?? -Infinity) > t) { cooldowns[id] = cd[id] - t; off(id, 'cooldown'); }
    if (counts[id] >= r.maxOnMap) off(id, 'cap');
    if (pairBlocked(id, held)) off(id, 'pair');
  }
  return { t, counts, disabled, reasons, graceLeft, cooldowns, held };
}

// ---- weights + roll
export function columnWeights(tier, disabled) {
  const out = {};
  let sum = 0;
  for (const id of ITEM_IDS) { const w = disabled && disabled.has(id) ? 0 : O.weights[id][tier]; out[id] = w; sum += w; }
  if (sum > 0) for (const id of ITEM_IDS) out[id] = (out[id] * 100) / sum;
  return { w: out, sum };
}
export const fallbackFor = (rank) => (rank <= 1 ? O.fallbackLeader : O.fallback);
export function rollFromColumn(tier, rand, disabled, rank = 2) {
  const { w, sum } = columnWeights(tier, disabled);
  if (sum <= 0) return fallbackFor(rank); // nothing survives the filters
  let x = rand() * 100, last = null;
  for (const id of ITEM_IDS) { if (w[id] <= 0) continue; last = id; x -= w[id]; if (x < 0) return id; }
  return last;
}

// ---- anti-bagging
function bagOf(k) {
  return k.bag || (k.bag = { picks: {}, dqT: [], dqV: [], exemptUntil: -Infinity });
}
/** why a slowdown of k right now doesn't count (hit / spin / blink / ink / shrink / respawn / wall bump) */
const slowExemptNow = (k) => k.spin > 0 || k.blink > 0 || k.ink > 0 || k.shrink > 0 || k.lock > 0 || k.ghost > 0 || k.bumpT > 0;
/** every simulation step, every kart: speed history (peak over the last dropWindow s) + exemption timer */
export function trackSpeed(k, now) {
  const B = O.bagging, b = bagOf(k), v = Math.max(0, k.speed);
  while (b.dqV.length && b.dqV[b.dqV.length - 1] <= v) { b.dqV.pop(); b.dqT.pop(); }
  b.dqV.push(v); b.dqT.push(now);
  while (b.dqT.length > 1 && b.dqT[0] < now - B.dropWindow) { b.dqT.shift(); b.dqV.shift(); }
  if (slowExemptNow(k)) b.exemptUntil = now + B.exemptTail;
}
/** respawn (R key or rescue): row counters start again */
export function resetBagRows(k) { if (k.bag) k.bag.picks = {}; }
/** anti-bagging verdict for kart k taking a box of item row `row` now; commit = count this pickup */
export function bagCheck(k, sim, row = -1, commit = false) {
  const B = O.bagging, b = bagOf(k), now = sim.time, t = sim.raceTime ? sim.raceTime() : 0;
  let n = 0;
  if (row >= 0) {
    let rec = b.picks[row];
    if (!rec || rec.lap !== k.lap) rec = { lap: k.lap, n: 0 };
    n = rec.n + 1;
    if (commit) { rec.n = n; b.picks[row] = rec; }
  }
  const v = Math.max(0, k.speed), peak = Math.max(v, b.dqV.length ? b.dqV[0] : v);
  const pct = v / RACE.kart.maxSpeed, drop = peak > 0 ? (peak - v) / peak : 0;
  const exempt = slowExemptNow(k) ? 'status' : now < b.exemptUntil ? 'recent' : t < B.startGrace ? 'start' : null;
  const leader = k.rank <= 1;
  const rowHit = row >= 0 && n >= B.rowRepeat, slowHit = !exempt && (pct < B.slowPct || drop > B.dropPct);
  const trigger = leader ? null : rowHit ? 'row' : slowHit ? 'slow' : null;
  return { row, n, pct, drop, peak, exempt, leader, trigger };
}

// ---- the box roll
/** the full roll for kart k at a box of row `row` (-1: not a box row, e.g. a test draw); counts the pickup */
export function rollFor(k, sim, rand, row = -1) {
  const info = tierInfo(k, sim), lim = itemFilters(sim, k), bag = bagCheck(k, sim, row, true);
  let item;
  if (bag.trigger) {
    const weak = O.bagging.weak.filter((id) => !lim.disabled.has(id));
    item = weak.length ? weak[Math.min(weak.length - 1, Math.floor(rand() * weak.length))] : fallbackFor(k.rank);
  } else item = rollFromColumn(info.tier, rand, lim.disabled, k.rank);
  k.lastRoll = { t: lim.t, ...info, item, bagged: bag.trigger, row, off: Object.fromEntries(Object.entries(lim.reasons).map(([id, r]) => [id, r.join('+')])) };
  return { item, info, lim, bag };
}
