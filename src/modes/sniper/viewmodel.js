// 狙击对局 Sniper Duel — first-person viewmodel: cartoon arms (sleeves in the player's shirt colour, white mitten
// gloves), the rifle and the three knives, drawn in their own small scene on top of the campus (depth cleared),
// with their own lights, so walls never clip through the gun and the campus post chain is untouched.
//
// Per frame: sample the active weapon's track (time = logic time + the fixed-step remainder, so it is smooth at any
// refresh rate), cross-fade from the previous pose when a new animation starts, then add procedural layers:
// mouse-lag sway, walk bob, landing dip, crouch tilt, the recoil kick-back + spring-forward, and the ADS lerp.
// Everything (all weapons, arms, flash) is created and shader-compiled at mode entry, so switching never hitches.
import * as THREE from 'three';
import { sample, blendPose, clonePose, smooth, bouncy, spring, damp, lerp, clamp } from './anim.js';
import { buildSniperModel, SNIPER_TRACKS, HIP, ADS, SNIPER } from './weapons/sniper.js';
import { buildKnifeModels, KNIFE_TRACKS, applyKnifeExtras } from './weapons/knives.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const VM_Y = 500; // the viewmodel scene sits high above the campus: the campus sky-visibility / lamp-pool shader
                  // patches (post.js) fade out there, so the gun is lit only by its own lights

// placement offsets on top of the tracks (camera space): rifle (fades out while scoping) and knives
const SOFF = [0.035, -0.035, -0.02], SROT = [0.02, 0.1, 0.0], KOFF = [-0.03, 0.085, 0.06], KNIFE_SCALE = 1.55;
const EXPOSURE = 0.85;

export function createViewmodel(renderer, palette) {
  const scene = new THREE.Scene(); scene.name = 'sniper-viewmodel';
  // own small procedural environment (soft studio reflections for the steel), disposed on exit
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  room.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pmrem.dispose();
  scene.environment = envRT.texture; scene.environmentIntensity = 0.6;
  const cam = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.01, 20);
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
  // ---- arms ----
  const sleeveMat = M(palette.shirt, { rough: 0.75 }), glove = M('#ffffff', { rough: 0.55 }), cuff = M(palette.hat, { rough: 0.6 });
  sleeveMat.name = 'sleeve'; glove.name = 'glove'; cuff.name = 'cuff'; // [airdrop-shim] material swaps (gold) skip the arms by name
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

  // ---- weapons ----
  const rifle = buildSniperModel(M);
  const gunRig = new THREE.Group(); gunRig.add(rifle.group); root.add(gunRig);
  rifle.group.add(handL); handL.position.copy(rifle.sockets.guard); handL.rotation.set(0.2, 0.2, 0.9);
  // muzzle flash: two crossed star planes + a glow, additive
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.035 : 0.12; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const flashGeo = new THREE.ShapeGeometry(star);
  const flash = new THREE.Group();
  const f1 = new THREE.Mesh(flashGeo, flashMat); flash.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.15), flashMat); flash.add(f2);
  rifle.muzzle.add(flash);
  const knifeBuild = buildKnifeModels(M);
  const knifeRig = new THREE.Group(); root.add(knifeRig);
  knifeRig.add(handR); // the right hand is re-parented between rigs (rifle grip / knife)
  const knives = knifeBuild.knives;
  for (const k of knives) { knifeRig.add(k.group); k.group.visible = false; k.group.scale.setScalar(KNIFE_SCALE); }

  const st = {
    weapon: 'sniper', knifeIdx: 0, pose: null, blendFrom: null,
    sway: { x: spring(14), y: spring(14) }, bobT: 0, bobAmp: 0, dip: bouncy(26, 0.4), kickZ: bouncy(38, 0.42), kickR: bouncy(34, 0.38),
    flashT: 9, adsT: 0, visible: true, roll: 0,
  };

  function setWeapon(kind, knifeIdx = st.knifeIdx) {
    st.weapon = kind; st.knifeIdx = knifeIdx;
    gunRig.visible = kind === 'sniper';
    knifeRig.visible = kind === 'knife';
    knives.forEach((k, i) => (k.group.visible = kind === 'knife' && i === knifeIdx));
    if (kind === 'sniper') { rifle.group.add(handR); handR.position.copy(rifle.sockets.grip); handR.rotation.set(0.4, 0, -0.3); sleeveL.visible = true; }
    else { knifeRig.add(handR); handR.position.set(0, 0, 0); handR.rotation.set(0, 0, 0); sleeveL.visible = false; }
    st.pose = null; st.blendFrom = null;
  }
  setWeapon('sniper');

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
   * per-frame pose. f = { sn: sniperState, kn: knifeState, ads (0..1), speed, onGround, crouch, mouse: [dx,dy],
   *   landed, dt, tExtra (fixed-step remainder), t (time) }
   */
  function update(f) {
    const dt = f.dt;
    // procedural layers
    st.sway.x.step(clamp(-f.mouse[0] * 0.00045, -0.05, 0.05), dt); st.sway.y.step(clamp(f.mouse[1] * 0.00045, -0.05, 0.05), dt);
    const moving = f.onGround ? clamp(f.speed / 5, 0, 1.2) : 0;
    st.bobAmp = damp(st.bobAmp, moving, 8, dt);
    st.bobT += dt * (6 + f.speed * 1.2);
    if (f.landed) st.dip.kick(-0.5);
    st.dip.step(0, dt); st.kickZ.step(0, dt); st.kickR.step(0, dt);
    st.flashT += dt;
    st.roll = damp(st.roll, f.crouch * 0.12 + clamp(-f.mouse[0] * 0.0006, -0.06, 0.06), 10, dt);
    const ads = f.ads, adsS = smooth(ads);
    const bobK = 1 - adsS * 0.9;
    const bx = Math.sin(st.bobT) * 0.012 * st.bobAmp * bobK, by = -Math.abs(Math.cos(st.bobT)) * 0.014 * st.bobAmp * bobK;
    const idleBreath = Math.sin(f.t * 1.6) * 0.003 * (1 - adsS);

    let pose;
    if (st.weapon === 'sniper') {
      const sn = f.sn;
      const name = sn.state === 'draw' ? 'draw' : sn.state === 'bolt' ? 'bolt' : sn.state === 'inspect' ? 'inspect' : null;
      if (name) pose = sample(SNIPER_TRACKS[name], sn.t + f.tExtra, st.tmp || (st.tmp = {}));
      else pose = { pos: HIP.pos.slice(), rot: HIP.rot.slice(), lift: 0, back: 0, rh: 0 };
      // ADS lerp (scope onto the camera axis)
      for (let j = 0; j < 3; j++) { pose.pos[j] = lerp(pose.pos[j], ADS.pos[j], adsS); pose.rot[j] = lerp(pose.rot[j], ADS.rot[j], adsS); }
      const hipK = 1 - adsS;
      gunRig.position.set(pose.pos[0] + SOFF[0] * hipK + st.sway.x.x * (1 - adsS * 0.8) + bx, pose.pos[1] + SOFF[1] * hipK - st.sway.y.x * (1 - adsS * 0.8) + by + st.dip.x * 0.05 + idleBreath, pose.pos[2] + SOFF[2] * hipK + st.kickZ.x);
      gunRig.rotation.set(pose.rot[0] + SROT[0] * hipK + st.kickR.x + st.sway.y.x * 0.6, pose.rot[1] + SROT[1] * hipK + st.sway.x.x * 0.8, pose.rot[2] + st.roll * hipK);
      rifle.bolt.rotation.z = pose.lift; rifle.bolt.position.z = -0.02 + pose.back;
      // right hand: grip <-> bolt knob
      _w.copy(rifle.sockets.grip).lerp(_b.copy(rifle.sockets.boltKnob).add(_a.set(0.02, 0.02 + Math.sin(pose.lift) * 0.04, pose.back)), pose.rh);
      handR.position.copy(_w); handR.rotation.set(0.4 - pose.rh * 0.6, pose.rh * 0.4, -0.3 + pose.rh * 1.1);
      flash.visible = st.flashT < 0.06;
      flashMat.opacity = flash.visible ? 1 - st.flashT / 0.06 : 0;
      flash.rotation.z = st.flashRot || 0; flash.scale.setScalar(0.8 + 0.5 * (1 - st.flashT / 0.06));
      root.updateMatrixWorld(true);
      placeSleeve(sleeveR, handR, shoulderR); placeSleeve(sleeveL, handL, shoulderL);
    } else {
      const kn = f.kn, k = knives[kn.idx];
      const tr = kn.track();
      const cur = sample(tr, Math.min(tr.dur, kn.t + f.tExtra * (f.animSpeed ?? 1)), st.tmp2 || (st.tmp2 = {})); // [airdrop-shim] animSpeed
      if (kn.wantBlend) { st.blendFrom = st.pose ? clonePose(st.pose) : null; kn.wantBlend = false; }
      pose = (st.blendFrom && kn.blendT < 1) ? blendPose(st.blendFrom, cur, smooth(kn.blendT), st.tmp3 || (st.tmp3 = {})) : cur;
      knifeRig.position.set(pose.pos[0] + KOFF[0] + st.sway.x.x + bx, pose.pos[1] + KOFF[1] - st.sway.y.x + by + st.dip.x * 0.05 + idleBreath, pose.pos[2] + KOFF[2]);
      knifeRig.rotation.set(pose.rot[0] + st.sway.y.x * 0.8, pose.rot[1] + st.sway.x.x, pose.rot[2] + st.roll);
      applyKnifeExtras(kn.idx, k, pose);
      root.updateMatrixWorld(true);
      placeSleeve(sleeveR, handR, shoulderR);
    }
    st.pose = clonePose(pose);
    // fully scoped: the scope overlay replaces the viewmodel
    root.visible = st.visible && !(st.weapon === 'sniper' && ads > SNIPER.adsReady);
  }

  function kick() { st.kickZ.kick(1.6); st.kickR.kick(4.5); st.flashT = 0; st.flashRot = Math.random() * Math.PI; }

  return {
    scene, cam, root, rifle, knives, st, setWeapon, update, kick,
    weaponRoot: () => (st.weapon === 'sniper' ? gunRig : knifeRig), // [airdrop-shim] held weapon subtree (gold swap target)
    /** draw on top of the already rendered frame (depth cleared). Called right after the campus render. */
    render(r) {
      if (!root.visible) return;
      const ac = r.autoClear, tm = r.toneMapping, te = r.toneMappingExposure;
      r.autoClear = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = EXPOSURE;
      r.clearDepth(); r.render(scene, cam);
      r.autoClear = ac; r.toneMapping = tm; r.toneMappingExposure = te;
    },
    /** 0 (night) .. 1 (day): dims the viewmodel lights with the campus time of day */
    setDaylight(k) { const f = 0.35 + 0.65 * Math.max(0, Math.min(1, k)); hemi.intensity = 1.1 * f; key.intensity = 2.0 * f; rim.intensity = 0.9 * f; scene.environmentIntensity = 0.6 * f; },
    resize() { cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); },
    /** compile every material / program now (all weapons visible for the compile, then restored) */
    compile(r) {
      const vis = []; scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; });
      flashMat.opacity = 1;
      const tm = r.toneMapping; r.toneMapping = THREE.ACESFilmicToneMapping;
      r.compile(scene, cam);
      r.toneMapping = tm;
      for (const [o, v] of vis) o.visible = v;
      flashMat.opacity = 0;
    },
    dispose() {
      const geos = new Set(); scene.traverse((o) => { if (o.geometry) geos.add(o.geometry); });
      for (const g of geos) g.dispose();
      for (const m of [...mats, ...rifle.mats, ...knifeBuild.mats, flashMat]) m.dispose();
      sleeveGeo.dispose(); mitten.dispose(); thumb.dispose(); cuffGeo.dispose(); flashGeo.dispose(); envRT.dispose();
    },
  };
}
