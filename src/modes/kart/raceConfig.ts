// 校园卡丁车 Campus Kart: every gameplay number in one place (owner spec v2; item odds v3).
// kart.js, drift.js, items.js, odds.js, ai.js and index.js import from here; none of them hard-codes a tuning value
// (track geometry stays in track-test.js, looks and colours stay with the visuals). esbuild bundles .ts natively (type annotations are erased), and Node >= 22 can import it
// for the harnesses. Units: metres, seconds, m/s, radians unless a key says Deg / Pct.

export type KartCollisionMode = 'soft_bump' | 'passthrough';
export type ItemId =
  | 'single_boost' | 'triple_boost' | 'shield' | 'slip_trap' | 'straight_proj' | 'homing_proj'
  | 'ink_splat' | 'leader_bomb' | 'golden_turbo' | 'invincible_star' | 'autopilot_missile' | 'global_lightning';

export const RACE = {
  // ---- kart physics (arcade)
  kart: {
    maxSpeed: 25,          // base top speed on the track (90 km/h); every "+x %" below is relative to this
    accel: 16,             // m/s^2 from standstill
    brake: 30,             // m/s^2
    reverseMax: 8,
    coast: 3.5,            // m/s^2 rolling drag without throttle
    turn: 2.3,             // rad/s peak steering rate
    steerLerp: 9,          // 1/s steering smoothing
    grip: 10,              // lateral velocity decay (1/s)
    offroadGripMul: 0.6,   // lateral grip off the ribbon
    offroadTurnMul: 0.85,
    gravity: 22,
    radius: 0.85,          // collision radius
    boostAccel: 60,        // extra m/s^2 per +100 % boost
    excessBleed: 7,        // m/s^2 when above the current top speed (end of a boost)
    excessBleedOffroad: 22,
    yawAccelMax: 14,       // rad/s^2: no sudden change of yaw rate (steering, drift, contacts)
    ribbonY: 0.05,
    stepUp: 0.65,          // follow the ground up/down this much per step; more = climb (< climbMax) or fall
    climbMax: 3,
  },

  // ---- kart vs kart contact
  collision: {
    mode: 'soft_bump' as KartCollisionMode, // 'passthrough' = no kart-kart response at all
    restitution: 0.12,     // 0.10..0.15
    maxImpulse: 1.6,       // m/s: cap of the separation impulse per kart (a gentle nudge)
    maxLateral: 3.0,       // m/s: cap of the resulting sideways velocity
    keepSpeedMin: 0.92,    // each kart keeps 92..100 % of its speed along its own heading
    keepSpeedMax: 1.0,
    rearSideBias: 0.7,     // nose-to-tail contacts: share of the push turned sideways (karts slide past)
    rearAlign: 0.85,       // |cos| above which a contact counts as nose-to-tail
    verticalGap: 1.2,      // no contact when the karts are this far apart in height
    shrunkRadiusMul: 0.6,
  },

  // ---- spin-out (hits) and the invulnerability that follows
  spin: {
    time: 1.2,             // default spin (projectiles, rams); item-specific values below override it
    speedFactor: 0.3,      // speed drops to 30 % and is held while spinning
    turns: 2,              // visual body turns during a spin
    blinkTime: 1.0,        // INVULN_BLINK after the spin
    recoverAccelMul: 2.4,  // fast speed recovery while blinking
  },

  respawn: { lock: 0.9, ghost: 2.0, drop: 1.2, stuckTime: 2.5, fallDepth: 3, farOff: 12 },

  // ---- drift state machine: NORMAL -> HOPPING -> DRIFTING_LEFT / DRIFTING_RIGHT
  drift: {
    hopHeight: 0.5,        // 0.4..0.6 m peak
    hopAirtime: 0.2,       // 0.18..0.22 s
    landGrace: 0.1,        // s: direction may arrive this late (or leave this early) around the landing
    dirThreshold: 0.3,     // |steer| that counts as a direction
    minSpeedPct: 0.4,      // below 40 % of kart.maxSpeed the drift cancels (no boost)
    yawBase: 1.25,         // rad/s with no steer (1.0x)
    yawInMul: 1.6,         // steering into the drift 1.5..1.7x
    yawOutMul: 0.28,       // steering out 0.2..0.35x (wide, never flips)
    chargeBase: 1.0,       // charge per second with no steer
    chargeInMul: 1.5,
    chargeOutMul: 0.5,
    grip: 2.2,             // lateral decay while drifting
    visualYawDeg: 27,      // body yawed a further 22..32 deg into the turn
    rollDeg: 6,            // 5..8 deg body roll
    visualLerp: 8,         // 1/s easing of the body angles (in and back out)
    fovKickDeg: 8,         // instant FOV widen on a mini-turbo (5..10)
    fovKickDecay: 2.2,     // 1/s
    // tier rows: charge threshold -> boost (+pct of top speed, seconds), spark colour
    tiers: [
      { charge: 1.0, pct: 0.25, time: 0.65, color: '#46b4ff', name: 'I' },
      { charge: 2.3, pct: 0.32, time: 1.6, color: '#ff9326', name: 'II' },
      { charge: 4.0, pct: 0.40, time: 2.5, color: '#ff4fd2', name: 'III' },
    ],
  },

  // ---- track boosts
  boosts: {
    pad: { pct: 0.35, time: 1.1, cooldown: 1.0 },
    start: { pct: 0.35, time: 1.0, windowEarly: 0.95, windowLate: 0.15, stallAt: 1.6, stallLock: 0.7 },
    aiStart: { chance: 0.45, pct: 0.3, time: 0.8 },
  },

  // ---- the 12 items
  items: {
    slots: 1,              // item slots per kart (2 = a second slot; odds.pair then filters what slot 2 can get)
    rollTime: 0.8,
    boxRespawn: 3,
    single_boost: { pct: 0.35, time: 1.0 },
    triple_boost: { charges: 3 },
    shield: { hits: 1, maxTime: 12 },                 // absorbs one attack or trap, or expires
    slip_trap: { spin: 1.0, dropBack: 2.0, armTime: 0.9, hitRadius: 1.35, maxOnMap: 14 },
    straight_proj: { speed: 46, life: 6, bounces: 4, radius: 0.3, hitRadius: 1.25, spin: 1.2 },
    homing_proj: { speed: 36, life: 11, turn: 5.5, lockRange: 20, hitRadius: 1.25, spin: 1.2 },
    ink_splat: { time: 6.0, fade: 0.8, steerMul: 0.85, aiSteerNoise: 0.35 },
    global_lightning: { spin: 0.6, scale: 0.5, speedMul: 0.8, recoverLast: 5.0, recoverFirst: 11.0, flash: 0.35 },
    golden_turbo: { time: 9.5, pct: 0.35, pulse: 0.85 },
    invincible_star: { time: 7.5, pct: 0.33 },
    autopilot_missile: { time: 6.5, maxTime: 8.0, pct: 0.5, laneMargin: 1.8, laneRate: 2.5, straightCurv: 1 / 60, headingTolDeg: 10, accel: 40 },
    leader_bomb: { speed: 70, height: 3.5, hover: 0.7, radius: 6.0, spin: 1.4, maxLife: 20 },
    ram: { spin: 1.2 },                                // star / missile ramming a normal kart
  },

  // ---- coins (track data coinLines / cards, coins.js): a coin is worth 1, a card cardValue; every coin held adds
  // speedPerCoin to the top speed (kart.js baseTopSpeed). A hit (spin-out) or a lightning shrink costs loseOnHit.
  coins: {
    max: 10,               // held at most
    speedPerCoin: 0.005,   // +0.5 % top speed per coin (+5 % at 10)
    loseOnHit: 3,          // lost per hit / shrink (up to 3 pop out of the kart and fade)
    respawn: 10,           // s until a collected coin or card is back
    pickRadius: 1.2,       // m, horizontal distance kart centre - coin
    pickHeight: 0.75,      // m, |(kart y + 0.6) - coin centre|: ground coins need a grounded kart, floating ones a jump
    cardValue: 3,
  },

  // ---- item odds: lag-seconds tiers D0..D6, rank caps, per-item limits, anti-bagging (owner spec v3)
  odds: {
    // tier from lag seconds: lag = distance behind the race leader along progress (laps x L + s) / kart.maxSpeed.
    // D-tier = how many of these thresholds lag has reached (D0: leader or < 1 s, D6: >= 18 s)
    lagThresholds: [1.0, 2.5, 5.0, 8.0, 12.0, 18.0],
    // fallback for a track without progress distance: straight-line distance to the leader / kart.maxSpeed, and the
    // tier is capped at this (only when the fallback is used)
    openAreaCapTier: 4,
    // rank cap, r = (rank-1)/max(1,N-1): rank 1 -> leader; rank 2 -> second (secondDuel if N = 2 and lag >= duelLag);
    // otherwise the first byR row with r <= its bound, else rest. Final tier = min(lag tier, rank cap, open-area cap)
    rankCap: { leader: 0, second: 3, secondDuel: 4, duelLag: 10.0, byR: [[0.45, 4], [0.70, 5]] as [number, number][], rest: 6 },
    // weights per tier D0..D6 (each column sums to 100; this key order is also the item id order)
    weights: {
      single_boost: [5, 15, 25, 30, 15, 8, 5],
      triple_boost: [0, 5, 20, 35, 44, 40, 28],
      shield: [25, 10, 5, 0, 0, 0, 0],
      slip_trap: [40, 20, 5, 0, 0, 0, 0],
      straight_proj: [30, 15, 10, 5, 0, 0, 0],
      homing_proj: [0, 35, 30, 14, 5, 0, 0],
      ink_splat: [0, 0, 5, 6, 5, 2, 0],
      leader_bomb: [0, 0, 0, 3, 4, 3, 2],
      golden_turbo: [0, 0, 0, 2, 10, 15, 20],
      invincible_star: [0, 0, 0, 5, 12, 17, 18],
      autopilot_missile: [0, 0, 0, 0, 4, 12, 22],
      global_lightning: [0, 0, 0, 0, 1, 3, 5],
    } as Record<ItemId, number[]>,
    // per item: grace = s after GO before it can be drawn; cooldown = s it can't be drawn by anyone after it was
    // used (per item); maxOnMap = held (slots + rolling) + active / in flight, over all karts. Unlisted items: 0 / 0 / unlimited
    rules: {
      global_lightning: { grace: 30, cooldown: 30, maxOnMap: 1 },
      autopilot_missile: { grace: 30, cooldown: 0, maxOnMap: 2 },
      golden_turbo: { grace: 30, cooldown: 0, maxOnMap: Infinity },
      leader_bomb: { grace: 30, cooldown: 30, maxOnMap: 1 },
      ink_splat: { grace: 20, cooldown: 30, maxOnMap: 1 },
      invincible_star: { grace: 15, cooldown: 0, maxOnMap: Infinity },
    } as Partial<Record<ItemId, { grace: number; cooldown: number; maxOnMap: number }>>,
    // when a cooldown starts: 'use' = when the item is used (leader_bomb: when the drone explodes or disappears);
    // 'draw' = when a kart draws it from a box
    cooldownFrom: 'use' as 'use' | 'draw',
    // anti-bagging (rank 1 exempt): a random weak item instead of the roll when the kart
    //  (a) takes a box from the same row for the rowRepeat-th time or more in one lap (reset on respawn), or
    //  (b) arrives slow: speed < slowPct x kart.maxSpeed, or speed dropped by more than dropPct of its peak in the
    //      last dropWindow s; not counted while a hit / spin / blink / ink / shrink / respawn / wall bump is
    //      active or exemptTail s after it, nor in the first startGrace s after GO
    bagging: {
      weak: ['slip_trap', 'straight_proj', 'single_boost'] as ItemId[],
      rowRepeat: 3,
      slowPct: 0.35,
      dropPct: 0.40,
      dropWindow: 1.0,
      exemptTail: 1.0,
      startGrace: 6.0,
    },
    // only when a kart has a second slot (items.slots >= 2): what the roll for slot 2 may give, given slot 1
    pair: {
      dupAllowed: ['slip_trap', 'straight_proj', 'homing_proj', 'single_boost'] as ItemId[], // the same item twice
      goldenBlocks: ['single_boost'] as ItemId[],                                          // not next to golden_turbo
    },
    // if every item of the tier is filtered out: rank 1 gets fallbackLeader, everyone else fallback
    fallbackLeader: 'slip_trap' as ItemId,
    fallback: 'single_boost' as ItemId,
    basicItems: ['single_boost', 'triple_boost'] as ItemId[], // test: every tier D1..D6 keeps one of these (no grace)
  },

  // ---- AI
  ai: {
    statBase: 0.9, statSkill: 0.1,                    // AI top-speed multiplier = statBase + statSkill * skill
    rubberBehindMax: 0.12, rubberBehindPerM: 1 / 350, // faster when behind the player
    rubberAheadMax: 0.07, rubberAheadPerM: 1 / 500,   // a little slower when far ahead
    cornerGrip: 19,                                   // m/s^2 lateral the AI plans corner speeds with
  },

  // ---- chase camera
  camera: { fovBase: 68, fovSpeed: 12, fovBoost: 7, fovLerp: 5 },
};

export default RACE;
