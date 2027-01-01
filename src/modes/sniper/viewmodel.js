// 狙击对局 Sniper Duel — first-person viewmodel: the rifle in cartoon arms (sleeves in the player's shirt colour,
// white mitten gloves) and the three knife modules (knives/: one Blender-built skinned arm + knife GLB each, parsed
// when the mode starts, driven by knives/knife-manager.js), drawn in their own small scene with their own camera
// (vertical FOV 62 for knives / 56 for the rifle, near 0.015, far 10) on top of the campus: depth cleared first, so
// walls never clip through the weapon, and the campus post chain is untouched. The campus sun / sky light colours,
// strengths and the sun direction (turned into view space) are copied onto the viewmodel lights every frame.
//
// Rifle, per frame: sample its track (time = logic time + the fixed-step remainder, so it is smooth at any refresh
// rate), then add procedural layers: mouse-lag sway, walk bob, landing dip, crouch tilt, the recoil kick-back +
// spring-forward and the ADS lerp. The reload track also drops the magazine out and back in (left hand on it).
// Knives: each module plays the knife state's clips (cross-fades, lock spring, weapon follower, foley on the audio
// clock); the manager places it with the shared motion layer (knives/viewmodel-motion.js: spring-damper sway,
// walk / sprint bob, jump / land buffer, camera micro-punch on lock events). A switch never pops: the rifle dips out
// while the knife waits off-screen in its deploy's first frame; a knife drops to that stow pose before the rifle
// draws or another knife deploys.
// Everything (rifle, arms, knife rig, flash) is created and shader-compiled at mode entry, so switching never hitches.
import * as THREE from 'three';
import { sample, smooth, bouncy, spring, damp, lerp, clamp } from './anim.js';
import { buildSniperModel, SNIPER_TRACKS, HIP, ADS, SNIPER } from './weapons/sniper.js';
import { TUNE } from './knife-anim.js';
import { VIEWMODEL } from './knives/viewmodelConfig.ts';
import { createMotion } from './knives/viewmodel-motion.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const VM_Y = 500; // the viewmodel scene sits high above the campus: the campus sky-visibility / lamp-pool shader
                  // patches (post.js) fade out there, so the gun is lit only by its own lights

// placement offsets on top of the rifle tracks (camera space; they fade out while scoping)
const SOFF = [0.035, -0.035, -0.02], SROT = [0.02, 0.1, 0.0];
const STOW = { pos: [0.05, -0.34, 0.12], rot: [-0.95, 0.25, 0.4] }; // rifle dip-out at the end of a switch to the knife
const EXPOSURE = 0.85;

/** opts.foley: the KnifeAudioEngine (audio.knife) or null; opts.world: { camera, sun, hemi } of the campus (light sync) */
export function createViewmodel(renderer, palette, { foley = null, world = null } = {}) {
  const scene = new THREE.Scene(); scene.name = 'sniper-viewmodel';
  // own small procedural environment (soft studio reflections for the steel), disposed on exit
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  room.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pmrem.dispose();
  scene.environment = envRT.texture; scene.environmentIntensity = 0.6;
  const CAM = VIEWMODEL.camera;
  const cam = new THREE.PerspectiveCamera(CAM.fovRifle, window.innerWidth / window.innerHeight, CAM.near, CAM.far);
  cam.position.set(0, VM_Y, 0);
  scene.add(cam);
  const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x7a6650, 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e0, 2.0); key.position.set(-0.6, VM_Y + 1.2, 0.8); key.target.position.set(0, VM_Y, -0.5); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xbfe4ff, 0.9); rim.position.set(1, VM_Y + 0.3, -1); rim.target.position.set(0, VM_Y, 0); scene.add(rim, rim.target);
  // shared materials
  const mats = [];
  const M = (color, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0, emissive: o.emissive || '#000000' });
    m.defines = { REAL_SATK: '1.0', REAL_SATM: '1.01' }; // keep the bold colour blocks bold (real.js albedo cap off)
    mats.push(m); return m;
  };
  const root = new THREE.Group(); cam.add(root);
  // ---- rifle arms (the knife arm is part of the knife rig; both share these three materials) ----
  const sleeveMat = M(palette.shirt, { rough: 0.75 }), glove = M('#ffffff', { rough: 0.55 }), cuff = M(palette.hat, { rough: 0.6 });
  sleeveMat.name = 'sleeve'; glove.name = 'glove'; cuff.name = 'cuff'; // material swaps (airdrop gold) skip the arms by name
  const sleeveGeo = new THREE.CylinderGeometry(0.034, 0.044, 1, 7).translate(0, 0.5, 0).rotateX(Math.PI / 2); // along +z, length 1
  const mitten = new THREE.IcosahedronGeometry(0.036, 1);
  const thumb = new THREE.CapsuleGeometry(0.014, 0.025, 2, 5);
  const cuffGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.03, 7).rotateX(Math.PI / 2);
  function mkHand() {
    const h = new THREE.Group();
    const palm = new THREE.Mesh(mitten, glove); palm.scale.set(1, 1.05, 1.25); h.add(palm);
    const th = new THREE.Mesh(thumb, glove); th.position.set(-0.03, 0.02, -0.025); th.rotation.set(0.6, 0, 0.8); h.add(th);
    const c = new THREE.Mesh(cuffGeo, cuff); c.position.set(0, 0, 0.05); h.add(c);
    return h;
  }
  const handR = mkHand(), handL = mkHand();
  const sleeveR = new THREE.Mesh(sleeveGeo, sleeveMat), sleeveL = new THREE.Mesh(sleeveGeo, sleeveMat);
  root.add(sleeveR, sleeveL);
  const shoulderR = new THREE.Vector3(0.3, -0.5, 0.15), shoulderL = new THREE.Vector3(-0.32, -0.55, 0.1);

  // ---- rifle ----
  const rifle = buildSniperModel(M);
  const gunRig = new THREE.Group(); gunRig.add(rifle.group); root.add(gunRig);
  rifle.group.add(handL); handL.position.copy(rifle.sockets.guard); handL.rotation.set(0.2, 0.2, 0.9);
  rifle.group.add(handR); handR.position.copy(rifle.sockets.grip); handR.rotation.set(0.4, 0, -0.3);
  // muzzle flash: two crossed star planes + a glow, additive
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.035 : 0.12; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const flashGeo = new THREE.ShapeGeometry(star);
  const flash = new THREE.Group();
  const f1 = new THREE.Mesh(flashGeo, flashMat); flash.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.15), flashMat); flash.add(f2);
  rifle.muzzle.add(flash);

  // ---- knives: the three knife modules. knife-manager.js (and the GLBs riding inside game.js) is a lazy chunk:
  // nothing of it is decoded or parsed before the mode starts. The GLB parses are async: `ready` resolves once the
  // rigs are in the scene and shader-compiled (a knife equipped before that shows from the frame the rigs arrive; the
  // sim runs anyway).
  let kvm = null, disposed = false;
  const motion = createMotion();
  const ready = import('./knives/knife-manager.js')
    .then(({ createKnifeManager }) => createKnifeManager({ THREE, renderer, M, arm: { sleeve: sleeveMat, glove, cuff }, engine: foley, onLock: () => motion.punch('lock') }))
    .then((k) => {
      if (disposed) { k.dispose(); return null; } // the mode was left while the GLBs were parsing
      kvm = k; root.add(k.root); compile(renderer);
      return k;
    })
    .catch((e) => { console.error('[sniper] knife viewmodel', e); return null; });

  const skinHooks = { rifle: null }; // [skins] set by skins/system.js
  const st = {
    weapon: 'sniper', knifeIdx: 0,
    sway: { x: spring(14), y: spring(14) }, bobT: 0, bobAmp: 0, dip: bouncy(26, 0.4), kickZ: bouncy(38, 0.42), kickR: bouncy(34, 0.38),
    flashT: 9, adsT: 0, visible: true, roll: 0, fov: CAM.fovRifle,
    stowT: 9, rifleLast: { pos: HIP.pos.slice(), rot: HIP.rot.slice() }, // rifle dip-out after a switch to the knife
  };

  function setWeapon(kind, knifeIdx = st.knifeIdx) {
    if (kind === 'knife' && st.weapon === 'sniper') st.stowT = 0; // the rifle dips out while the knife waits off-screen
    if (kind === 'sniper') st.stowT = 9;
    st.weapon = kind; st.knifeIdx = knifeIdx;
  }

  const _w = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function placeSleeve(sleeve, hand, shoulder) {
    hand.updateWorldMatrix(true, false);
    _a.setFromMatrixPosition(hand.matrixWorld); root.worldToLocal(_a);
    _a.z += 0.04;
    sleeve.position.copy(_a);
    _b.copy(shoulder);
    const L = _a.distanceTo(_b);
    sleeve.scale.set(1, 1, L);
    sleeve.lookAt(_w.copy(_b).applyMatrix4(root.matrixWorld));
  }

  /**
   * per-frame pose. f = { sn: sniperState, kn: knife sim (weapons/knife-sim.js), ads (0..1), speed, onGround,
   *   crouch, mouse: [dx,dy], landed, dt, tExtra (fixed-step remainder), t (time), animSpeed (knife clip speed) }
   */
  function update(f) {
    const dt = f.dt, animSpeed = f.animSpeed ?? 1;
    // procedural layers
    st.sway.x.step(clamp(-f.mouse[0] * 0.00045, -0.05, 0.05), dt); st.sway.y.step(clamp(f.mouse[1] * 0.00045, -0.05, 0.05), dt);
    const moving = f.onGround ? clamp(f.speed / 5, 0, 1.2) : 0;
    st.bobAmp = damp(st.bobAmp, moving, 8, dt);
    st.bobT += dt * (6 + f.speed * 1.2);
    if (f.landed) st.dip.kick(-0.5);
    st.dip.step(0, dt); st.kickZ.step(0, dt); st.kickR.step(0, dt);
    st.flashT += dt;
    st.roll = damp(st.roll, f.crouch * 0.12 + clamp(-f.mouse[0] * 0.0006, -0.06, 0.06), 10, dt);
    const knife = st.weapon === 'knife';
    const ads = knife ? 0 : f.ads, adsS = smooth(ads);
    const bobK = 1 - adsS * 0.9;
    const bx = Math.sin(st.bobT) * 0.012 * st.bobAmp * bobK, by = -Math.abs(Math.cos(st.bobT)) * 0.014 * st.bobAmp * bobK;
    const idleBreath = Math.sin(f.t * 1.6) * 0.003 * (1 - adsS);

    // ---- rifle: the held weapon, or dipping out for STOW_DUR after a switch to the knife
    const stowDur = TUNE.blend.switch / Math.max(0.05, animSpeed);
    if (knife) st.stowT += dt;
    const rifleOn = !knife || st.stowT < stowDur;
    gunRig.visible = rifleOn; sleeveR.visible = rifleOn; sleeveL.visible = rifleOn;
    if (rifleOn) {
      let pose;
      if (!knife) {
        const sn = f.sn;
        const name = sn.state === 'draw' ? 'draw' : sn.state === 'bolt' ? 'bolt' : sn.state === 'inspect' ? 'inspect' : sn.state === 'reload' ? 'reload' : null;
        if (name) pose = sample(SNIPER_TRACKS[name], sn.t + f.tExtra, st.tmp || (st.tmp = {}));
        else pose = { pos: HIP.pos.slice(), rot: HIP.rot.slice(), lift: 0, back: 0, rh: 0, mag: 0, lh: 0 };
        for (let j = 0; j < 3; j++) { st.rifleLast.pos[j] = pose.pos[j]; st.rifleLast.rot[j] = pose.rot[j]; }
      } else { // dip out from the last pose
        const u = smooth(st.stowT / stowDur);
        pose = st.tmpS || (st.tmpS = { pos: [0, 0, 0], rot: [0, 0, 0], lift: 0, back: 0, rh: 0, mag: 0, lh: 0 });
        for (let j = 0; j < 3; j++) { pose.pos[j] = st.rifleLast.pos[j] + STOW.pos[j] * u; pose.rot[j] = st.rifleLast.rot[j] + STOW.rot[j] * u; }
      }
      // ADS lerp (scope onto the camera axis)
      for (let j = 0; j < 3; j++) { pose.pos[j] = lerp(pose.pos[j], ADS.pos[j], adsS); pose.rot[j] = lerp(pose.rot[j], ADS.rot[j], adsS); }
      const hipK = 1 - adsS;
      gunRig.position.set(pose.pos[0] + SOFF[0] * hipK + st.sway.x.x * (1 - adsS * 0.8) + bx, pose.pos[1] + SOFF[1] * hipK - st.sway.y.x * (1 - adsS * 0.8) + by + st.dip.x * 0.05 + idleBreath, pose.pos[2] + SOFF[2] * hipK + st.kickZ.x);
      gunRig.rotation.set(pose.rot[0] + SROT[0] * hipK + st.kickR.x + st.sway.y.x * 0.6, pose.rot[1] + SROT[1] * hipK + st.sway.x.x * 0.8, pose.rot[2] + st.roll * hipK);
      rifle.bolt.rotation.z = pose.lift || 0; rifle.bolt.position.z = -0.02 + (pose.back || 0);
      // magazine (reload): drops out of sight and comes back up; the left hand rides along with it
      const mg = clamp(pose.mag || 0, 0, 1), lh = clamp(pose.lh || 0, 0, 1);
      rifle.mag.position.y = rifle.magY0 - mg * 0.24; rifle.mag.position.z = -0.12 + mg * 0.05; rifle.mag.visible = mg < 0.97;
      _w.copy(rifle.sockets.guard).lerp(_a.copy(rifle.sockets.mag).setY(rifle.sockets.mag.y - mg * 0.24), lh);
      handL.position.copy(_w); handL.rotation.set(0.2 - lh * 0.9, 0.2, 0.9 - lh * 0.5);
      // right hand: grip <-> bolt knob
      _w.copy(rifle.sockets.grip).lerp(_b.copy(rifle.sockets.boltKnob).add(_a.set(0.02, 0.02 + Math.sin(pose.lift || 0) * 0.04, pose.back || 0)), pose.rh || 0);
      handR.position.copy(_w); handR.rotation.set(0.4 - (pose.rh || 0) * 0.6, (pose.rh || 0) * 0.4, -0.3 + (pose.rh || 0) * 1.1);
      flash.visible = !knife && st.flashT < 0.06;
      flashMat.opacity = flash.visible ? 1 - st.flashT / 0.06 : 0;
      flash.rotation.z = st.flashRot || 0; flash.scale.setScalar(0.8 + 0.5 * (1 - st.flashT / 0.06));
      skinHooks.rifle?.(rifle, f); // [skins] A-tier inspect flourish (rifle.group roll; the hands ride along)
      root.updateMatrixWorld(true);
      placeSleeve(sleeveR, handR, shoulderR); placeSleeve(sleeveL, handL, shoulderL);
    }
    // ---- knives (stow themselves and hide while the rifle is out): shared motion layer + the manager
    const mo = motion.step({ dt, mouse: f.mouse, speed: f.speed, fwd: f.fwdSpeed, side: f.sideSpeed, onGround: f.onGround, vy: f.vy, landed: f.landed, landVy: f.landVy, t: f.t });
    mo.rot[2] += f.crouch * 0.12 * (knife ? 1 : 0);
    if (kvm) kvm.update({ kn: f.kn, want: knife ? 'knife' : 'stow', dt, tExtra: f.tExtra, animSpeed, motion: mo });
    // camera FOV: the held weapon's (knives: their config fov), eased so a switch never jumps
    const shown = kvm ? kvm.shownIdx() : -1;
    const fovT = knife && kvm ? (kvm.config(shown >= 0 ? shown : f.kn.idx)?.fov ?? CAM.fovKnife) : CAM.fovRifle;
    st.fov += (fovT - st.fov) * (1 - Math.exp(-dt * CAM.fovHz));
    if (Math.abs(cam.fov - st.fov) > 1e-4) { cam.fov = st.fov; cam.updateProjectionMatrix(); }
    syncLights();
    // fully scoped: the scope overlay replaces the viewmodel
    root.visible = st.visible && !(!knife && ads > SNIPER.adsReady);
  }

  function kick() { st.kickZ.kick(1.6); st.kickR.kick(4.5); st.flashT = 0; st.flashRot = Math.random() * Math.PI; }
  // ---- light sync: the campus sun / sky light (colour, strength, sun direction in view space) -> viewmodel lights.
  // Strengths keep a floor (the weapon stays readable at night); a sun below ~3 degrees falls back to the studio key.
  const daylight = { k: 1 };
  const KEY_DIR = new THREE.Vector3(-0.6, 1.2, 0.8).normalize();
  const _sd = new THREE.Vector3(), _iq = new THREE.Quaternion();
  function syncLights() {
    const f = 0.35 + 0.65 * Math.max(0, Math.min(1, daylight.k));
    if (!world?.sun || !world?.hemi) { hemi.intensity = 1.1 * f; key.intensity = 2.0 * f; rim.intensity = 0.9 * f; scene.environmentIntensity = 0.6 * f; return; }
    const sun = world.sun, sky = world.hemi;
    hemi.color.copy(sky.color); hemi.groundColor.copy(sky.groundColor);
    hemi.intensity = Math.max(1.1 * 0.35, sky.intensity * (1.1 / 0.9));
    key.color.copy(sun.color);
    key.intensity = Math.max(2.0 * 0.3, Math.min(2.6, sun.intensity * (2.0 / 2.6)));
    _sd.subVectors(sun.position, sun.target.position).normalize();
    if (_sd.y > 0.05 && world.camera) {
      world.camera.getWorldQuaternion(_iq).invert();
      _sd.applyQuaternion(_iq);
    } else _sd.copy(KEY_DIR);
    key.position.set(_sd.x, VM_Y + _sd.y, _sd.z); key.target.position.set(0, VM_Y, -0.4);
    rim.intensity = 0.9 * f; scene.environmentIntensity = 0.6 * f;
  }
  /** compile every material / program now (rifle, flash and the knife rig visible for the compile, then restored) */
  function compile(r) {
    const vis = []; scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; });
    const fo = flashMat.opacity; flashMat.opacity = 1;
    const tm = r.toneMapping; r.toneMapping = THREE.ACESFilmicToneMapping;
    try { r.compile(scene, cam); } finally {
      r.toneMapping = tm;
      for (const [o, v] of vis) o.visible = v;
      flashMat.opacity = fo;
    }
  }

  return {
    scene, cam, root, rifle, st, setWeapon, update, kick, ready,
    /** the rigged knife viewmodel (null until `ready`) */
    get knives() { return kvm; },
    /** held weapon for the airdrop gold swap: the rifle rig (material swap, arm skipped by name / material), or the
     *  knife manager's gold target (setGoldenOverride on every knife module: a swap keeps the gold) */
    weaponRoot: () => (st.weapon === 'sniper' || !kvm ? gunRig : kvm.goldTarget), // [airdrop] hook
    /** [skins] hooks.rifle(rifle, f): per-frame rifle layer before the sleeves are placed; flashMat: muzzle tint */
    skin: { hooks: skinHooks, flashMat },
    /** shared motion layer (camera micro-punch: motion.out.punch { pitch, roll } in radians, applied by index.js) */
    motion,
    /** camera micro-punch: 'lock' | 'heavy' | 'hit' | degrees */
    punch: (kind) => motion.punch(kind),
    /** draw on top of the already rendered frame (depth cleared). Called right after the campus render. */
    render(r) {
      if (!root.visible) return;
      const ac = r.autoClear, tm = r.toneMapping, te = r.toneMappingExposure;
      r.autoClear = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = EXPOSURE;
      r.clearDepth(); r.render(scene, cam);
      r.autoClear = ac; r.toneMapping = tm; r.toneMappingExposure = te;
    },
    /** 0 (night) .. 1 (day): dims the viewmodel lights with the campus time of day */
    setDaylight(k) { daylight.k = k; },
    resize() { cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); },
    compile,
    dispose() {
      disposed = true; kvm?.dispose(); kvm = null;
      const geos = new Set(); scene.traverse((o) => { if (o.geometry) geos.add(o.geometry); });
      for (const g of geos) g.dispose();
      for (const m of [...mats, ...rifle.mats, flashMat]) m.dispose();
      sleeveGeo.dispose(); mitten.dispose(); thumb.dispose(); cuffGeo.dispose(); flashGeo.dispose(); envRT.dispose();
    },
  };
}
