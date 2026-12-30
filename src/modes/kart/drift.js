// Campus Kart: drift + mini-turbo (original tuning).
// Hold the drift key while steering at speed: the kart hops, then slides in the steering direction. Steering INTO the
// drift tightens the line and charges faster; counter-steering widens it (and still charges, slower). Charge passes
// three tiers, each with its own spark colour; releasing the key fires a mini-turbo whose length grows with the tier.
export const DRIFT_TIERS = [
  { at: 0, color: null, boost: 0, name: '' },
  { at: 0.75, color: '#58c8ff', boost: 0.55, name: 'I' },   // tier 1: cyan sparks
  { at: 1.55, color: '#ffa630', boost: 1.0, name: 'II' },    // tier 2: amber sparks
  { at: 2.5, color: '#e45bff', boost: 1.55, name: 'III' },  // tier 3: violet sparks
];
export const DRIFT = {
  minSpeed: 9,       // m/s needed to start (and keep) a drift
  hop: 3.1,          // m/s vertical hop at the start
  yawBase: 1.25,     // rad/s turn while drifting with neutral steering
  yawSteer: 0.85,    // +/- rad/s from steering into / against the drift
  chargeBase: 0.8,   // charge per second, neutral steering
  chargeSteer: 0.6,  // extra charge per second when steering fully into the drift
  visualAngle: 0.5,  // rad the body is turned out of the direction of travel (visual)
};

export function tierOf(charge) { let t = 0; for (let i = 1; i < DRIFT_TIERS.length; i++) if (charge >= DRIFT_TIERS[i].at) t = i; return t; }

/** try to start a drift; returns true when started (caller plays the hop) */
export function driftStart(k, steer) {
  if (k.drifting || Math.abs(steer) < 0.25 || k.speed < DRIFT.minSpeed || !k.onGround || k.spin > 0) return false;
  k.drifting = true; k.driftDir = Math.sign(steer); k.driftCharge = 0; k.driftTier = 0; k.driftAir = true;
  k.vy = DRIFT.hop; k.onGround = false;
  return true;
}

/** per step while drifting: returns the yaw rate (rad/s, + = left as yaw grows); charges when on the ground */
export function driftYawRate(k, steer, dt) {
  const into = steer * k.driftDir; // -1 (counter-steer) .. +1 (into the drift)
  if (k.onGround) {
    k.driftAir = false;
    k.driftCharge += dt * (DRIFT.chargeBase + DRIFT.chargeSteer * Math.max(0, into));
    k.driftTier = tierOf(k.driftCharge);
  }
  return -k.driftDir * (DRIFT.yawBase + DRIFT.yawSteer * into);
}

/** end the drift; returns the mini-turbo time (s) earned (0 for tier 0 or a cancelled drift) */
export function driftEnd(k, cancelled = false) {
  if (!k.drifting) return 0;
  const tier = k.driftTier;
  k.drifting = false; k.driftCharge = 0; k.driftTier = 0; k.driftDir = 0;
  return cancelled ? 0 : DRIFT_TIERS[tier].boost;
}
