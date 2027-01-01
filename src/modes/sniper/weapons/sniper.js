// 狙击对局 Sniper Duel — the bolt-action rifle: original low-poly model, state machine, animation tracks.
//
// Model ("Campus Longshot"): long fluted barrel with a chunky brake, a BIG scope (orange turret caps, teal tube),
// blocky mint handguard, gunmetal receiver, yellow box magazine and a wood-tone stock. Built in gun space: the grip
// is the origin, the barrel points along -z, +y up. Flat shaded, bold flat colour blocks.
// States: draw -> idle <-> fire -> bolt (cycle animation) -> idle; inspect (F); reload (R, or by itself once the
// magazine is empty): old magazine out, new one in (refill at SNIPER.reloadIn), bolt cycled. The bolt + cooldown
// (SNIPER.cooldown, default 1.2 s) blocks the next shot. SNIPER.mag rounds per magazine, 0 = endless (no reloads);
// the round count lives on the actor (a.mag / a.magMax / a.noReload), a switch cancels a reload before the refill.
import * as THREE from 'three';

export const SNIPER = {
  damage: 100, range: 300, cooldown: 1.2, boltDelay: 0.16, boltDur: 0.86, drawDur: 0.55, inspectDur: 2.6,
  boltSound: false, // the bolt cycle after each shot is silent (owner's choice, v18h): only the report plays; the reload's bolt keeps its sound
  mag: 5, reloadDur: 2.3, reloadOut: 0.32, reloadIn: 1.18, reloadBolt: 1.55, // rounds per magazine (0 = endless); reload timing (s)
  hipSpread: 0.07, moveSpread: 0.06, airSpread: 0.12, adsReady: 0.92, // spread in radians (half-angle) when not scoped
};

const mats = (M) => ({
  metal: M('#3b4048', { metal: 0.55, rough: 0.42 }), dark: M('#22252b', { metal: 0.4, rough: 0.5 }),
  wood: M('#b0703c', { rough: 0.7 }), woodDark: M('#7a4a26', { rough: 0.75 }),
  guard: M('#2fc27a', { rough: 0.6 }), scope: M('#1aa7b8', { rough: 0.45, metal: 0.2 }), ring: M('#ff8a1e', { rough: 0.5 }),
  mag: M('#ffd23f', { rough: 0.55 }), knob: M('#ff4b3a', { rough: 0.4 }), chrome: M('#c9d1da', { metal: 0.8, rough: 0.25 }),
  lens: M('#7fe8ff', { rough: 0.05, metal: 0.1, emissive: '#1b4c66' }), black: M('#141414', { rough: 0.8 }),
});

/** build the viewmodel rifle. M(color, opts) -> material (shared, created by viewmodel.js) */
export function buildSniperModel(M) {
  const m = mats(M);
  for (const [k, mat] of Object.entries(m)) mat.userData.skinPart = k; // [skins] part tags for skins/registry.js PART_ROLES.rifle
  const g = new THREE.Group(); g.name = 'vm-sniper';
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, parent = g) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
  const cyl = (r0, r1, l, s = 8) => new THREE.CylinderGeometry(r0, r1, l, s);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const R = Math.PI / 2;
  // receiver + bolt housing
  add(box(0.066, 0.075, 0.30), m.metal, 0, 0.035, -0.11);
  add(cyl(0.03, 0.03, 0.2, 8), m.dark, 0, 0.06, -0.06, R);
  // barrel (tapered, fluted look via 6 sides) + brake
  add(cyl(0.017, 0.021, 0.8, 6), m.dark, 0, 0.05, -0.66, R);
  add(box(0.05, 0.05, 0.1), m.metal, 0, 0.05, -1.08);
  add(box(0.056, 0.02, 0.06), m.black, 0, 0.05, -1.08);
  // handguard (bold colour block) with a slot strip
  add(cyl(0.05, 0.05, 0.38, 6), m.guard, 0, 0.035, -0.44, R, 0, R / 3);
  add(box(0.02, 0.012, 0.3), m.dark, 0, 0.083, -0.44);
  // magazine (own group: it drops out and back in during a reload) + trigger guard + grip (wood)
  const mag = new THREE.Group(); mag.name = 'mag'; mag.position.set(0, -0.03, -0.12); mag.rotation.x = 0.08; g.add(mag);
  add(box(0.05, 0.07, 0.09), m.mag, 0, 0, 0, 0, 0, 0, mag);
  add(box(0.04, 0.012, 0.07), m.dark, 0, -0.038, 0, 0, 0, 0, mag); // floor plate
  add(box(0.012, 0.012, 0.09), m.dark, 0, -0.035, 0.005);
  add(box(0.012, 0.045, 0.012), m.dark, 0, -0.015, 0.05);
  add(box(0.048, 0.12, 0.06), m.wood, 0, -0.065, 0.06, -0.32);
  // stock: wood block, dark cheek riser, black butt pad
  add(box(0.06, 0.1, 0.3), m.wood, 0, -0.005, 0.22, 0.05);
  add(box(0.062, 0.05, 0.14), m.woodDark, 0, 0.065, 0.24, 0.05);
  add(box(0.064, 0.15, 0.04), m.black, 0, -0.02, 0.385, 0.05);
  add(box(0.058, 0.03, 0.12), m.wood, 0, -0.075, 0.3, 0.3);
  // BIG scope: tube, bells, turrets, rings, lenses
  const scope = new THREE.Group(); scope.position.set(0, 0.125, -0.15); g.add(scope);
  add(cyl(0.031, 0.031, 0.3, 8), m.scope, 0, 0, 0, R, 0, 0, scope);
  add(cyl(0.05, 0.034, 0.1, 8), m.scope, 0, 0, -0.19, R, 0, 0, scope);
  add(cyl(0.042, 0.032, 0.08, 8), m.scope, 0, 0, 0.18, -R, 0, 0, scope);
  add(cyl(0.052, 0.052, 0.012, 8), m.ring, 0, 0, -0.245, R, 0, 0, scope);
  add(cyl(0.044, 0.044, 0.012, 8), m.ring, 0, 0, 0.225, R, 0, 0, scope);
  add(cyl(0.02, 0.02, 0.04, 6), m.ring, 0, 0.045, 0, 0, 0, 0, scope);
  add(cyl(0.02, 0.02, 0.04, 6), m.ring, 0.045, 0, 0, 0, 0, R, scope);
  add(new THREE.CircleGeometry(0.044, 8), m.lens, 0, 0, -0.2525, 0, Math.PI, 0, scope);
  add(new THREE.CircleGeometry(0.036, 8), m.lens, 0, 0, 0.2325, 0, 0, 0, scope);
  for (const z of [-0.08, 0.08]) { add(box(0.07, 0.03, 0.03), m.dark, 0, -0.035, z, 0, 0, 0, scope); add(box(0.024, 0.04, 0.03), m.dark, 0, -0.065, z, 0, 0, 0, scope); }
  // bolt: pivots about the receiver axis (lift = rotation.z), slides back along +z
  const bolt = new THREE.Group(); bolt.name = 'bolt'; bolt.position.set(0, 0.06, -0.02); g.add(bolt);
  add(cyl(0.0085, 0.0085, 0.08, 6), m.chrome, 0.045, 0, 0, 0, 0, R, bolt);
  add(new THREE.IcosahedronGeometry(0.019, 0), m.knob, 0.088, -0.006, 0.0, 0, 0, 0, bolt);
  add(cyl(0.022, 0.022, 0.05, 6), m.chrome, 0, 0, 0.055, R, 0, 0, bolt);
  // muzzle flash anchor (viewmodel.js puts the flash here)
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.05, -1.15); g.add(muzzle);
  // where the hands go (gun space)
  const sockets = { grip: new THREE.Vector3(0.0, -0.05, 0.065), guard: new THREE.Vector3(0.0, 0.0, -0.46), boltKnob: new THREE.Vector3(0.09, 0.055, -0.02), mag: new THREE.Vector3(-0.01, -0.1, -0.12) };
  return { group: g, bolt, muzzle, scope, mag, magY0: mag.position.y, sockets, mats: Object.values(m) };
}

// ---- animation tracks (absolute camera-space pose of the gun rig; channels pos, rot, lift, back, rh, and for the
// reload mag (0 seated .. 1 dropped out of sight) and lh (left hand: guard 0 .. magazine 1)) ----
// hip pose: low right; ads pose: the scope axis on the camera axis
export const HIP = { pos: [0.2, -0.205, -0.5], rot: [0.0, 0.035, 0.0] };
export const ADS = { pos: [0, -0.125, -0.32], rot: [0, 0, 0] };
export const SNIPER_TRACKS = {
  draw: { dur: SNIPER.drawDur, keys: [
    { t: 0, pos: [0.25, -0.6, -0.42], rot: [-1.1, 0.4, 0.5], lift: 0, back: 0, rh: 0 },
    { t: 0.3, pos: [0.21, -0.19, -0.5], rot: [0.12, 0.05, -0.08], ease: 'out' },
    { t: 0.55, pos: HIP.pos, rot: HIP.rot, ease: 'inout' },
  ] },
  bolt: { dur: SNIPER.boltDur, keys: [
    { t: 0, pos: HIP.pos, rot: HIP.rot, lift: 0, back: 0, rh: 0 },
    { t: 0.13, pos: [0.19, -0.2, -0.49], rot: [0.05, 0.12, 0.28], rh: 1, ease: 'out' },
    { t: 0.22, lift: 1.15, ease: 'out' },
    { t: 0.36, back: 0.1, pos: [0.19, -0.2, -0.47], ease: 'out' },
    { t: 0.5, back: 0.0, pos: [0.19, -0.205, -0.5], ease: 'in' },
    { t: 0.6, lift: 0, ease: 'in' },
    { t: 0.86, pos: HIP.pos, rot: HIP.rot, rh: 0, ease: 'inout' },
  ] },
  reload: { dur: SNIPER.reloadDur, keys: [
    { t: 0, pos: HIP.pos, rot: HIP.rot, lift: 0, back: 0, rh: 0, mag: 0, lh: 0 },
    { t: 0.2, pos: [0.15, -0.16, -0.47], rot: [0.16, 0.3, 0.5], lh: 1, ease: 'out' },      // roll the mag well toward you, left hand on the mag
    { t: SNIPER.reloadOut, mag: 0 },
    { t: 0.5, mag: 1, ease: 'in' },                                                       // old magazine pulled out and away
    { t: 0.82, mag: 1, pos: [0.15, -0.165, -0.47] },
    { t: 1.1, mag: 0, ease: 'out' },                                                      // new one pushed in
    { t: SNIPER.reloadIn, pos: [0.15, -0.15, -0.47], ease: 'out' },                       // seated: a small upward knock
    { t: 1.38, lh: 0, pos: [0.18, -0.195, -0.49], rot: [0.06, 0.14, 0.3], ease: 'inout' },
    { t: 1.52, rh: 1, ease: 'out' },                                                      // chamber a round: bolt up, back, forward, down
    { t: 1.62, lift: 1.15, ease: 'out' },
    { t: 1.75, back: 0.1, ease: 'out' },
    { t: 1.88, back: 0.0, ease: 'in' },
    { t: 1.98, lift: 0, ease: 'in' },
    { t: SNIPER.reloadDur, pos: HIP.pos, rot: HIP.rot, rh: 0, ease: 'inout' },
  ] },
  inspect: { dur: SNIPER.inspectDur, keys: [
    { t: 0, pos: HIP.pos, rot: HIP.rot, lift: 0, back: 0, rh: 0 },
    { t: 0.45, pos: [0.08, -0.17, -0.55], rot: [0.12, 0.65, 0.55], ease: 'inout' },
    { t: 1.15, pos: [0.06, -0.15, -0.55], rot: [0.18, 0.75, 0.62], ease: 'inout' },
    { t: 1.55, pos: [0.12, -0.12, -0.5], rot: [0.32, -0.25, -0.35], ease: 'inout' },
    { t: 2.1, pos: [0.15, -0.16, -0.5], rot: [0.2, -0.2, -0.3], ease: 'inout' },
    { t: 2.6, pos: HIP.pos, rot: HIP.rot, ease: 'inout' },
  ] },
};

/** rifle state machine (logic in fixed steps; visuals sample tracks with the leftover time) */
export function createSniperState() {
  const s = {
    state: 'draw', t: 0, cooldown: 0, shots: 0, blocked: 0, boltPending: -1, reloads: 0, refilled: false,
    equip() { s.state = 'draw'; s.t = 0; s.boltPending = -1; s.refilled = false; }, // a switch cancels a reload
    canFire() { return s.cooldown <= 0 && s.state !== 'draw' && s.state !== 'reload'; },
    /** R / empty magazine: only from idle (not mid bolt / draw / shot); the caller checks the round count */
    reload() { if (s.state !== 'idle' && s.state !== 'inspect') return false; s.state = 'reload'; s.t = 0; s.refilled = false; s.reloads++; return true; },
    /** call when a shot is fired */
    fired() { s.shots++; s.cooldown = SNIPER.cooldown; s.boltPending = SNIPER.boltDelay; s.state = 'recoil'; s.t = 0; },
    inspect() { if (s.state === 'idle') { s.state = 'inspect'; s.t = 0; return true; } return false; },
    step(h, events) {
      s.t += h;
      if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - h);
      if (s.boltPending >= 0) { s.boltPending -= h; if (s.boltPending < 0) { s.state = 'bolt'; s.t = 0; events?.push('bolt'); } }
      if (s.state === 'draw' && s.t >= SNIPER.drawDur) { s.state = 'idle'; s.t = 0; }
      if (s.state === 'bolt' && s.t >= SNIPER.boltDur) { s.state = 'idle'; s.t = 0; }
      if (s.state === 'inspect' && s.t >= SNIPER.inspectDur) { s.state = 'idle'; s.t = 0; }
      if (s.state === 'reload') {
        if (!s.outDone && s.t >= SNIPER.reloadOut) { s.outDone = true; events?.push('reload-out'); }
        if (!s.refilled && s.t >= SNIPER.reloadIn) { s.refilled = true; events?.push('reload-in'); }
        if (!s.boltDone && s.t >= SNIPER.reloadBolt) { s.boltDone = true; events?.push('reload-bolt'); }
        if (s.t >= SNIPER.reloadDur) { s.state = 'idle'; s.t = 0; events?.push('reload-done'); }
      } else s.outDone = s.boltDone = false;
    },
  };
  return s;
}
