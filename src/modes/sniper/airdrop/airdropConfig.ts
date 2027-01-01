// 狙击对局 Sniper Duel — 空投 Airdrop: every gameplay / timing / look number in one place.
// The airdrop modules (airdrop/*.js) import from here and hard-code no tuning value. esbuild bundles .ts natively
// (the type annotations are erased). Units: metres, seconds, m/s, radians unless a key says Deg / Sec.
// The system clones this object at mode entry, so test overrides (window.__sniper.airdrop.config) never leak.

export type AirdropItemId = 'heavy_sniper' | 'pulse_sniper' | 'sky_pack' | 'shadow_blade';
export type PointsStackMode = 'max' | 'sum';

export const AIRDROP = {
  enabledDefault: true,          // lobby toggle 空投 Airdrop 开/关 default; ?airdrop=0 turns it off

  // ---- rhythm (host / single player, phase 'play' only)
  spawn: {
    regularMinSec: 45,           // regular timer target, re-rolled uniformly in [min, max] after every spawn;
    regularMaxSec: 60,           //   it only counts while the map has no uncollected crate or death drop
    stalemateSec: 0,             // 0 = off (owner 2026-12-31: timed drops only). > 0: no kill for this long (since the last
                                 //   kill, or the match start) -> spawn as soon as the cap allows
    maxOnMap: 1,                 // cap on uncollected crates + death drops; a spawn happens only below it (any spawn resets the timers)
  },

  // ---- fall + announcement
  fall: {
    durationSec: 4.5,            // 4..5 s vertical descent onto the landing spot
    startHeight: 55,             // crate starts this far above the ground (inside the pillar)
    chuteRadius: 1.7,            // white-box parachute dome
    chuteLift: 2.7,              // dome centre above the crate
    chuteCollapseSec: 0.6,
  },
  pillar: { height: 60, radius: 0.55, coreRadius: 0.16, opacity: 0.3, coreOpacity: 0.55, color: '#ffd23f', pulseHz: 1.3 },

  // ---- pickup ring (1 s inside, no key)
  ring: {
    radius: 2.75,                // 2.5..3.0 m
    pickupSec: 1.0,              // continuous time inside to pick up; leaving the ring or dying resets that player's progress
    verticalTol: 2.5,            // |actor feet - ring ground| that still counts as inside (a normal jump stays inside)
    lineWidth: 0.22,
    warnColor: '#ff5a1e',        // ground warning ring while the crate falls
    color: '#ffd23f',            // pickup ring + fill once landed
    fillOpacity: 0.42,
  },

  // ---- crate (white box)
  crate: { size: 1.0, height: 0.8, color: '#e2a31c', strap: '#5b3a0c' },

  // ---- low cover boards unfolded on landing
  cover: {
    count: 4,                    // 3..4 boards
    width: 2.2, height: 1.05, thick: 0.12,
    ringRadius: 3.6,             // board centres on this ring, outside the pickup ring
    angleJitterDeg: 16,          // staggered: board i at 360 * i / count + random +-jitter (gaps stay walkable)
    yawJitterDeg: 22,            // random rotation off the tangent
    removeAfterSec: 15,          // removed this long after the pickup (also on the next spawn, match end, exit)
    color: '#d8dde3', stripe: '#ff7a1a',
  },

  // ---- landing spot
  landing: {
    gridStep: 2,                 // candidate grid inside the arena bounds
    wallClearance: 5,            // from campus walls / colliders and cover props (keeps crate, boards and ring clear of geometry)
    boundsClearance: 5,          // from the arena bounds polygon
    flatRadius: 4.4,             // ground sampled on this ring (and the centre) ...
    flatTol: 0.2,                // ... must stay within this height range
    minPlayerDist: 10,           // keep away from every alive player when possible
    randomness: 1.5,             // score = spread of distances to alive players (std dev, m) + rand() * randomness
    nearMeDist: 8,               // debug "spawn near me": valid spot nearest to this far ahead of you
    // drawn ground (the walkable ground ignores thin surfacing such as the 0.15 m brick paving, and walk-through
    // plantings such as hedges): vertical rays at the centre and on rings around a spot
    surfaceRings: [1.4, 2.75, 3.6, 4.6], surfaceRays: 8,
    surfaceTol: 0.06,            // inside the pickup ring the drawn ground must be even within this (no kerb / edge crossing it)
    surfaceMaxRaise: 0.35,       // drawn ground up to this above the walkable ground is surfacing; anything higher anywhere
                                 //   in the footprint (hedge, bench, planter) rules the spot out
    vetTries: 12,                // spawn: best-scored spots checked against the drawn ground (also checked in the background)
  },

  // ---- death drop
  drop: { expireSec: 30, pillarHeight: 14, boxSize: 0.45, hover: 0.75 },

  // ---- reward pool: 4 items, one per pickup (uniform by default). Every airdrop roll (timer, landing, boards, item,
  // bot roles) uses the airdrop's own RNG: the mode's seeded S.rand with ?sniperseed (tests), else crypto-seeded
  items: {
    weights: { heavy_sniper: 1, pulse_sniper: 1, sky_pack: 1, shadow_blade: 1 } as Record<AirdropItemId, number>,
    names: {
      heavy_sniper: '瞬秒重炮狙 Heavy Sniper',
      pulse_sniper: '脉冲透视狙 Pulse Sniper',
      sky_pack: '飞天甩狙包 Sky Pack',
      shadow_blade: '影刃疾走 Shadow Sprint',
    } as Record<AirdropItemId, string>,
    short: { heavy_sniper: '重炮狙', pulse_sniper: '脉冲狙', sky_pack: '飞天包', shadow_blade: '影刃' } as Record<AirdropItemId, string>,
  },
  heavy: {
    rounds: 3,                   // consumed only by firing; switching to the knife keeps them; no reload while active
    knockback: 4,                // m/s horizontal impulse on the shooter, opposite the aim
    viewKickMul: 2.5,            // camera recoil x
    ragdollImpulseMul: 3,        // victim launch impulse x
    ragdollSpinMul: 2.2,         // victim tumble spin x
  },
  pulse: {
    rounds: 3,
    xrayAds: 0.5,                // ADS >= this: enemies drawn as red silhouettes through walls (this client only)
    xrayColor: '#ff2a2a', xrayOpacity: 0.55,
  },
  sky: {
    durationSec: 20,
    gravityMul: 0.4,
    jumpApex: 3.5,               // m; the jump speed is derived from it (and the low gravity)
  },
  shadow: {
    durationSec: 18,
    speedMul: 1.4,               // +40 % move speed whatever the weapon
    animSpeed: 1.5,              // knife animation speed x (a.animSpeed, read by the knife sim + viewmodel)
    dashDist: 5.5, dashSec: 0.15, dashCooldownSec: 3,
    dashSubstep: 0.12,           // max metres per collision sub-step (no tunnelling through 0.12 m boards)
    dashFovKick: 9,              // deg, local visual only
  },
  holder: {
    maxHoldSec: 0,               // 0 = unlimited (the rifle items have no time limit)
    holderCanPickup: false,      // a holder cannot pick up another crate or drop
  },

  // ---- score (separate from kills; the lobby target is a score target)
  points: {
    normal: 1,
    holderKill: 2,               // killer holds an effect, or the kill used the last airdrop round
    bounty: 2,                   // victim was a holder
    stackMode: 'max' as PointsStackMode, // both apply: 'max' -> 2, 'sum' -> holderKill + bounty
  },

  // ---- bots
  bots: {
    contest: { easy: 0.3, normal: 0.45, hard: 0.6 },     // run to the ring and strafe inside
    overwatch: { easy: 0.25, normal: 0.3, hard: 0.3 },   // hold a spot 20..45 m away with line of sight, scoped
    overwatchMin: 20, overwatchMax: 45,
    fightRange: 18,              // on the way in, contest / overwatch bots only break off for enemies closer than this
                                 // (inside the ring a contest bot commits to the 1 s grab)
    strafeHalf: 1.3,             // contest: strafe +- this many metres across the ring centre
    strafeSec: 0.7,
    skyJumpPerSec: 1.2,          // sky_pack holders hop this often (on the ground)
    shadowDashRange: 8,          // shadow_blade holders dash at a visible target closer than this
    shadowRushRange: 70,         // ... and rush any visible target closer than this with the knife
    nav: {                       // walk grid + A* to the drop / the overwatch spot (airdrop/nav.js)
      cell: 1,                   // grid cell, metres
      probeRadius: 0.42,         // a cell is open when a probe this wide at its centre is not pushed by the movement resolver
      maxNodes: 6000,            // A* gives up after this many expanded cells
      lookahead: 8,              // string pulling looks this many cells ahead
      replanSec: 4,              // a running path is re-planned this often (and when the grid changed or the bot got stuck)
      stuckSec: 0.7,             // slower than 0.4 m/s this long while walking a path: close the cell ahead and re-plan
      idleMs: 1.5,               // host: probe cells ahead of time for this long per frame while bots play
    },
  },

  // ---- HUD / looks
  ui: {
    bannerSec: 4.2,
    gold: '#ffc83d', goldEmissive: '#8a5200', goldEmissiveIntensity: 0.9,
    haloRadius: 0.19, haloTube: 0.035, haloLift: 0.52, // over the head centre (headC): sized for the 0.165 m head (was 0.3 / 0.05 / 0.8 for the old 0.27 m head)
  },
};
