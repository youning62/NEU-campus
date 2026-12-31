// 狙击对局 Sniper Duel — first-person viewmodel configuration (shared). Owned by the viewmodel base; knife owners read
// it and keep their own defaults in their module's `defaultViewmodelConfig`.
//
// `knives.<id>` is a reserved slot per knife: null = use the module's defaultViewmodelConfig; an object (e.g. the JSON
// the debug panel's "copy JSON" button produces) overrides it field by field.

export type Vec3 = [number, number, number];

export interface KnifeViewmodelConfig {
  offset: Vec3;          // m, camera space (x right, y up, -z forward), added to the rig placement
  rot: Vec3;             // deg, [pitch, yaw, roll] about `pivot`
  scale: number;         // uniform, about `pivot`
  fov: number;           // vertical FOV of the viewmodel camera while this knife is held (deg)
  pivot?: Vec3;          // rig-space point (m) the rot / scale turn about: put it at the idle fist
  [extra: string]: unknown; // knife-specific fields (e.g. karambitFacing, butterflyArmMode, timeScale)
}

export const VIEWMODEL = {
  camera: {
    fovKnife: 62,        // default vertical FOV for knives (60-65), decoupled from the world camera
    fovRifle: 56,        // the rifle keeps its approved framing
    near: 0.015,
    far: 10,
    fovHz: 14,           // FOV follow rate when switching weapons (1/s)
  },
  // the box every knife's IDLE pose must fit, as fractions of a 16:9 screen (y = 0 at the TOP edge)
  composition: {
    aspect: 16 / 9,
    x: [0.58, 0.90] as [number, number],   // hand + knife bounding box, horizontal
    y: [0.36, 1.0] as [number, number],    // vertical (the arm enters from the bottom-right corner)
    tipTopMin: 0.35,                         // the blade tip stays at least this far below the top edge (never clipped)
    crosshairClear: 0.08,                    // the fist keeps this much screen width right of the crosshair (x = 0.5)
    area: [0.12, 0.18] as [number, number],  // bounding-box area / screen area
  },
  // shared motion layer (viewmodel-motion.js), applied to the knife placement groups
  motion: {
    sway: { pos: 0.00042, rot: 0.0011, maxPos: 0.045, maxRot: 0.09, hz: 7.5, damp: 0.55 }, // per pixel of mouse motion
    moveLag: { pos: 0.006, hz: 5, damp: 0.7 },                // strafe / forward lag (m per m/s, clamped)
    bob: { walkHz: 1.9, sprintHz: 2.5, walkAmp: [0.010, 0.012], sprintAmp: [0.018, 0.020], sprintTilt: 0.05 },
    jump: { kick: -0.018, vyK: 0.0016, landK: 0.006, hz: 6.5, damp: 0.42, maxDip: 0.05 },
    breath: { amp: 0.0025, hz: 0.27 },
  },
  // camera micro-punch on lock events / heavy hits (deg, roll + pitch), spring back
  punch: { lock: 0.45, heavy: 1.1, hit: 0.8, hz: 11, damp: 0.55, max: 1.2 },
  // Q: 'last' = quick switch to the previous weapon (rifle <-> knife); 'nextKnife' = the older "Q / 2 / 3 = knife" rule
  qMode: 'last' as 'last' | 'nextKnife',
  // reserved override slots, one per knife (null = module defaults)
  knives: {
    m9: null as Partial<KnifeViewmodelConfig> | null,
    butterfly: null as Partial<KnifeViewmodelConfig> | null,
    karambit: null as Partial<KnifeViewmodelConfig> | null,
  },
};

/** the live config of a knife: module defaults, then the reserved slot, then runtime edits (debug panel) */
export function resolveKnifeConfig(id: string, defaults: KnifeViewmodelConfig): KnifeViewmodelConfig {
  const slot = (VIEWMODEL.knives as Record<string, Partial<KnifeViewmodelConfig> | null>)[id] || {};
  const c = { ...JSON.parse(JSON.stringify(defaults)), ...JSON.parse(JSON.stringify(slot)) } as KnifeViewmodelConfig;
  if (!c.pivot) c.pivot = [0.14, -0.08, -0.28];
  return c;
}
