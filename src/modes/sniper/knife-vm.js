// 狙击对局 Sniper Duel — rigged first-person knife arm (Blender-built GLB, three AnimationMixer).
//
// assets/modes/sniper/sniper-viewmodel.glb (built headless by tools/blender/sniper_viewmodel.py from
// knife-anim.json) holds one skinned arm + glove, the three knives parented to their bones and one action per clip.
// It is parsed lazily when the mode starts (the bytes ride inside game.js, so file:// works) and disposed on exit.
//
// Per frame, on top of the sim's knife state (anim / variant / seq / clip time):
//   1. layer stack: every clip change cross-fades from the CURRENT blended pose (weights captured at the moment of
//      the change, smoothstep ramp, weights always sum to 1, so the bind pose never leaks in). Spam just
//      re-captures: no pops, no T-pose. An outgoing layer coasts: it keeps its speed at the cut and slows to a stop
//      as it fades, and every bone blends along the arc that stays continuous (no shortest-arc flip mid-spin).
//   2. knife swap: a different knife only appears after the old one has been stowed off-screen (its deploy's
//      first frame is the stow pose), so the swap is never visible.
//   3. lock spring: every lock event kicks a damped spring on the wrist (dip down-right, spring back), tune
//      overshoot / settleHz / settleDamp.
//   4. weapon follower: inside a clip's "free" windows (the knife is airborne) the Weapon bone trails its keyed
//      path by tune lagFrames.
//   5. karambit pin: the ring centre is re-pinned onto the index tip after blending (0 mm error, even mid-blend).
//   6. foley: events are scheduled on the WebAudio clock with a lookahead, at now + real time until the event
//      (flip-window time warp included), so a lock click lands on its frame; cancelled clips stop their pending
//      sounds.
import * as THREE from 'three';
import VM_GLB from '../../../assets/modes/sniper/sniper-viewmodel.glb';
import ANIM from '../../../assets/modes/sniper/knife-anim.json';
import { getGLTFLoader } from '../../world/lib/glb.js';
import { CLIPS, TUNE, KNIFE_KEYS, clipName, clipRate, advanceClip, realBetween, freeWeight, eventTime } from './knife-anim.js';

const KNIFE_MESHES = { M9: ['Knife_M9'], BF: ['Knife_BF_Blade', 'Knife_BF_Safe', 'Knife_BF_Bite'], KB: ['Knife_KB'] };
const PROBE = ['Shoulder', 'Forearm', 'Hand', 'Weapon', 'Index1', 'Index2', 'Index3', 'IndexTip', 'Middle1', 'Middle2', 'Middle3',
  'Ring1', 'Ring2', 'Ring3', 'Pinky1', 'Pinky2', 'Pinky3', 'Thumb1', 'Thumb2', 'ThumbTip', 'M9_Root', 'M9_BladeBase', 'M9_Tip',
  'SafeHandle_Root', 'Blade', 'BiteHandle', 'BF_BladeBase', 'BF_Tip', 'Karambit_Root', 'KB_BladeBase', 'KB_Mid', 'KB_Tip'];
const MAX_LAYERS = 6;
const smooth = (x) => x * x * (3 - 2 * x); // cross-fade curve (peak slope 1.5: a fast target clip never spikes)
const DIP_AXIS = new THREE.Vector3(0.25, 0, 1).normalize(); // wrist dip: knife tip tips down-right
const DIP_DROP = new THREE.Vector3(0.002, -0.008, 0);        // and the fist drops a little (per rad of dip / 0.07)
const FOLLOW_MAX = 0.012;                                    // m, largest weapon-follower offset (airborne knife)

/**
 * opts: { renderer, ctx, M(color, {metal, rough}) -> material (owned by the caller), arm: {sleeve, glove, cuff}
 *         materials (shared with the rifle arms), foley: { now(), play(snd, when, {dur}) -> {stop()} } | null }
 */
export async function createKnifeVM({ ctx, M, arm, foley = null }) {
  const bytes = VM_GLB;
  const gltf = await getGLTFLoader(ctx).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  const root = new THREE.Group(); root.name = 'knife-vm';
  const rig = gltf.scene; root.add(rig);
  const bones = {};
  const meshes = [];
  const oldMats = new Set();
  const mats = {};
  const matFor = (name) => {
    const n = (name || '').replace(/\.\d+$/, '');
    if (arm[n]) return arm[n];
    if (!mats[n]) {
      const d = ANIM.materials[n] || ['#ff00ff', 0, 0.6];
      mats[n] = M(d[0], { metal: d[1], rough: d[2] }); mats[n].name = n;
    }
    return mats[n];
  };
  rig.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (o.isMesh) {
      meshes.push(o);
      o.frustumCulled = false; // bones swing far from the bind-pose bounds
      const swap = (m) => { oldMats.add(m); return matFor(m.name); };
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    }
  });
  for (const m of oldMats) m.dispose();
  const knifeMeshes = KNIFE_KEYS.map((K) => KNIFE_MESHES[K].map((n) => rig.getObjectByName(n)).filter(Boolean));
  const armMeshes = meshes.filter((m) => m.isSkinnedMesh);
  const showKnife = (i) => knifeMeshes.forEach((list, k) => list.forEach((m) => (m.visible = k === i)));

  // bones the procedural layers edit after the mixer (their keyed values are restored before every mixer update)
  const keyed = ['Hand', 'Weapon', 'Karambit_Root'].filter((n) => bones[n])
    .map((n) => ({ b: bones[n], p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), ok: false }));

  // ---- mixer + action pool (a clip can run in two layers at once, e.g. an inspect restart): clones on demand
  const mixer = new THREE.AnimationMixer(rig);
  const clipSrc = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
  const allClips = [...gltf.animations];
  const pool = {};
  function takeAction(name) {
    const list = pool[name] || (pool[name] = []);
    let a = list.find((x) => !x._kvBusy);
    if (!a) {
      const src = clipSrc[name];
      const clip = list.length ? src.clone() : src;
      if (clip !== src) allClips.push(clip);
      a = mixer.clipAction(clip);
      a.setLoop(THREE.LoopRepeat, Infinity);
      trackAction(a);
      for (const pm of a._propertyBindings) coherent(pm);
      list.push(a);
    }
    a._kvBusy = true; a._kvGen = (a._kvGen || 0) + 1; a.enabled = true; a.paused = false; a.play();
    return a;
  }
  function freeAction(a) { a.stop(); a._kvBusy = false; }
  // three blends quaternions along the shortest arc, so a toss / flip / spin that keeps running under a cross-fade
  // flips to the other side the moment it passes 180 degrees from the incoming pose (a one-frame jump of up to half a
  // turn). Here every layer's sample keeps the sign of its own sample of the frame before (a layer that has just
  // started takes the sign of the bone's rotation on screen, i.e. it joins on the shortest arc from the pose shown)
  // and the layers are blended along the arc that joins those samples, so the blend is as continuous as the layers.
  let curAction = null; // the action whose samples the property mixers are accumulating
  function trackAction(a) { const up = a._update; a._update = function (t, dt, dir, acc) { curAction = this; return up.call(this, t, dt, dir, acc); }; }
  const _ref = new Float64Array(4), _r = new Float64Array(4);
  function slerpInto(buf, o, q, t) { // buf[o..o+4) := slerp(buf[o..o+4), q, t) along the arc that joins them as given
    const cos = Math.max(-1, Math.min(1, buf[o] * q[0] + buf[o + 1] * q[1] + buf[o + 2] * q[2] + buf[o + 3] * q[3]));
    const th = Math.acos(cos), s = Math.sin(th);
    const wa = s > 1e-6 ? Math.sin((1 - t) * th) / s : 1 - t, wb = s > 1e-6 ? Math.sin(t * th) / s : t;
    let l = 0;
    for (let i = 0; i < 4; i++) { _r[i] = wa * buf[o + i] + wb * q[i]; l += _r[i] * _r[i]; }
    l = Math.sqrt(l);
    for (let i = 0; i < 4; i++) buf[o + i] = l > 1e-9 ? _r[i] / l : q[i];
  }
  function coherent(pm) {
    const node = pm.binding?.node;
    if (pm._kvCoherent || pm.valueSize !== 4 || pm.binding?.parsedPath?.propertyName !== 'quaternion' || !node?.quaternion) return;
    pm._kvCoherent = true;
    const plain = pm.accumulate, prev = new Map(); // action -> { gen, q }: its sample of the frame before
    pm.accumulate = function (accuIndex, weight) {
      const a = curAction;
      if (!a) return plain.call(this, accuIndex, weight);
      const buf = this.buffer, o = accuIndex * 4 + 4;
      let e = prev.get(a);
      if (!e) prev.set(a, (e = { gen: -1, q: new Float64Array(4) }));
      let ref = e.q;
      if (e.gen !== a._kvGen) { const n = node.quaternion; _ref[0] = n.x; _ref[1] = n.y; _ref[2] = n.z; _ref[3] = n.w; ref = _ref; }
      const sg = buf[0] * ref[0] + buf[1] * ref[1] + buf[2] * ref[2] + buf[3] * ref[3] < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) e.q[i] = sg * buf[i];
      e.gen = a._kvGen;
      if (this.cumulativeWeight === 0) { for (let i = 0; i < 4; i++) buf[o + i] = e.q[i]; this.cumulativeWeight = weight; }
      else { const cw = this.cumulativeWeight + weight; slerpInto(buf, o, e.q, weight / cw); this.cumulativeWeight = cw; }
    };
  }

  // ---- layer stack
  const layers = []; // { name, clip, action, w, w0, t, paused, seq, held, rate, r0, adv }
  let target = null;
  const fade = { t: 1, dur: 1 };
  function transition(name, dur, { t0 = 0, paused = false, seq = -1 } = {}) {
    // an outgoing layer coasts: a deploy / inspect under way plays on at its current speed and slows to a stop as it
    // fades (no velocity jump at the cut, and a fast segment just after the cut never plays at full speed under the
    // blend). One the sim was still holding at its first frame (the switch delay before a deploy) stays held: it must
    // not start its deploy only to fade out (a switch spam faster than the switch delay)
    for (const l of layers) { l.w0 = l.w; l.r0 = l.rate; if (l.held) l.paused = true; }
    const l = { name, clip: CLIPS[name], action: takeAction(name), w: 0, w0: 0, t: t0, paused, seq, held: false, rate: 1, r0: 1, adv: 0 };
    layers.push(l); target = l;
    if (layers.length > MAX_LAYERS) { // drop the faintest old layers, renormalise what is left
      layers.sort((a, b) => (a === target) - (b === target) || b.w0 - a.w0);
      while (layers.length > MAX_LAYERS) { const x = layers.splice(layers.length - 2, 1)[0]; freeAction(x.action); }
      const s = layers.reduce((acc, x) => acc + (x === target ? 0 : x.w0), 0);
      for (const x of layers) if (x !== target) x.w0 = s > 0 ? x.w0 / s : 0;
    }
    fade.t = 0; fade.dur = Math.max(0, dur);
    if (fade.dur === 0 || layers.length === 1) settle();
    stats.transitions++; stats.maxLayers = Math.max(stats.maxLayers, layers.length);
    return l;
  }
  function settle() {
    for (const l of layers) if (l !== target) freeAction(l.action);
    layers.length = 0; layers.push(target); target.w = target.w0 = 1; fade.t = fade.dur = 1;
  }
  function stepWeights(dt) {
    fade.t += dt;
    const s = fade.dur > 0 ? smooth(Math.min(1, fade.t / fade.dur)) : 1;
    for (const l of layers) {
      l.w = l === target ? l.w0 + (1 - l.w0) * s : l.w0 * (1 - s);
      const r = l === target ? 1 : l.r0 * (1 - s); // outgoing clip-time rate (trapezoid step over the frame)
      l.adv = dt * 0.5 * (l.rate + r); l.rate = r;
    }
    if (s >= 1 && layers.length > 1) settle();
  }

  // ---- state
  const st = {
    shown: null,          // knife index whose mesh is visible (null: rig hidden)
    stowing: false,       // fading into the shown knife's stow pose before a swap / hide
    lastSeq: -1,
    spring: { x: 0, v: 0 },
    fol: { p: new THREE.Vector3(), init: false },
    prevT: 0, prevClip: null,
  };
  const stats = { transitions: 0, maxLayers: 1, late: 0, scheduled: 0, stopped: 0, log: [], swaps: 0 };
  const sched = { key: null, done: new Set(), pending: [], startT: 0 };
  root.visible = false; showKnife(-1);

  function stowName(i) { return `${KNIFE_KEYS[i]}_deploy`; }
  function simTime(kn, clip, tExtra, animSpeed) {
    const t = Math.max(0, kn.t);
    if (kn.t < 0) return 0;
    const v = advanceClip(clip, t, tExtra, animSpeed);
    return clip.loop ? v : Math.min(clip.dur, v);
  }
  function enterSim(kn, blend) {
    const name = clipName(kn.idx, kn.anim, kn.variant);
    transition(name, blend, { t0: Math.max(0, kn.t), seq: kn.seq });
    st.lastSeq = kn.seq;
  }

  const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _p2 = new THREE.Vector3(), _v = new THREE.Vector3();

  /**
   * f: { kn (knife sim state), want: 'knife' | 'stow', dt, tExtra, animSpeed, pos: [x,y,z], rot: [x,y,z] (rig
   *      placement: the viewmodel's sway / bob / kick offsets) }
   */
  function update(f) {
    const kn = f.kn, dt = Math.max(0, f.dt || 0), animSpeed = f.animSpeed ?? 1;
    rig.position.set(f.pos?.[0] || 0, f.pos?.[1] || 0, f.pos?.[2] || 0);
    rig.rotation.set(f.rot?.[0] || 0, f.rot?.[1] || 0, f.rot?.[2] || 0, 'YXZ');
    // ---- what should be on screen
    if (f.want !== 'knife') {
      if (st.shown === null) return;
      if (!st.stowing) { st.stowing = true; transition(stowName(st.shown), TUNE.blend.switch / animSpeed, { paused: true }); stopPending(); }
    } else if (st.shown === null) { // coming from the rifle / spawn: the deploy starts at its stow frame, no blend
      st.shown = kn.idx; showKnife(kn.idx); root.visible = true; st.stowing = false; stats.swaps++;
      enterSim(kn, 0); st.fol.init = false;
    } else if (kn.idx !== st.shown) {
      if (!st.stowing) { st.stowing = true; transition(stowName(st.shown), TUNE.blend.switch / animSpeed, { paused: true }); stopPending(); }
    } else if (kn.seq !== st.lastSeq) {
      st.stowing = false;
      const kind = kn.blendKind || 'attack';
      enterSim(kn, (TUNE.blend[kind] ?? TUNE.blend.attack) / animSpeed);
    }
    // ---- weights + layer times
    stepWeights(dt);
    if (st.stowing && target.paused && layers.length === 1) { // fully stowed (off-screen)
      if (f.want !== 'knife') { st.shown = null; st.stowing = false; root.visible = false; showKnife(-1); return; }
      st.shown = kn.idx; showKnife(kn.idx); st.stowing = false; stats.swaps++; st.fol.init = false;
      const deploy = kn.anim === 'draw';
      enterSim(kn, deploy ? 0 : TUNE.blend.attack / animSpeed);
      stepWeights(0);
    }
    for (const l of layers) {
      if (l === target && !l.paused && l.seq === kn.seq && kn.idx === st.shown) { l.t = simTime(kn, l.clip, f.tExtra || 0, animSpeed); l.held = kn.t < 0; }
      else if (!l.paused) l.t = l.clip.loop ? advanceClip(l.clip, l.t, l.adv, animSpeed) : Math.min(l.clip.dur, advanceClip(l.clip, l.t, l.adv, animSpeed));
      const a = l.action, d = l.clip.dur;
      a.time = l.clip.loop ? l.t % d : Math.min(l.t, d - 1e-5);
      a.setEffectiveWeight(l.w);
    }
    // three's PropertyMixer only writes a bone when its blended value changed since the last update, so a bone the
    // procedural layers moved last frame keeps that edit while its clip value is static (the edits would pile up):
    // put the keyed values back first
    for (const k of keyed) if (k.ok) { k.b.position.copy(k.p); k.b.quaternion.copy(k.q); k.b.scale.copy(k.s); }
    mixer.update(0);
    for (const k of keyed) { k.p.copy(k.b.position); k.q.copy(k.b.quaternion); k.s.copy(k.b.scale); k.ok = true; }
    // ---- procedural layers
    rig.updateMatrixWorld(true);
    _mi.copy(rig.matrixWorld).invert();
    const tc = target.t, clip = target.clip, tk = TUNE.knife[clip.knife];
    const live = !target.paused && target.seq === kn.seq;
    // foley + lock kicks
    if (live) scheduleFoley(clip, tc, dt, animSpeed, kn);
    // lock spring (substepped: settleHz up to ~12 Hz stays stable at 20 fps)
    const sp = st.spring, w0 = 2 * Math.PI * tk.settleHz, z = tk.settleDamp;
    const n = Math.min(8, Math.max(1, Math.ceil(dt / (1 / 240))));
    for (let i = 0; i < n; i++) { const h = dt / n; sp.v += (-w0 * w0 * sp.x - 2 * z * w0 * sp.v) * h; sp.x += sp.v * h; }
    const hand = bones.Hand;
    if (hand && Math.abs(sp.x) > 1e-5) {
      // camera-space dip applied to the wrist: q_local' = (P^-1 * Qdip * P) * q_local, P = parent world (rig space)
      hand.parent.updateWorldMatrix(true, false);
      _m.multiplyMatrices(_mi, hand.parent.matrixWorld).decompose(_p, _q, _s);
      _q2.setFromAxisAngle(DIP_AXIS, -sp.x);
      _q3.copy(_q).invert();
      hand.quaternion.premultiply(_q2.premultiply(_q3).multiply(_q));
      _v.copy(DIP_DROP).multiplyScalar(sp.x / 0.07).applyQuaternion(_q3);
      hand.position.add(_v);
      hand.updateMatrixWorld(true);
    }
    // weapon follower in free windows (knife airborne): its position trails the keyed path by lagFrames
    // (exponential, offset clamped to FOLLOW_MAX), its spin stays exactly as keyed
    const wb = bones.Weapon;
    const wf = live ? freeWeight(clip, tc) * target.w : 0;
    if (wb) {
      wb.updateWorldMatrix(true, false);
      _p.setFromMatrixPosition(wb.matrixWorld).applyMatrix4(_mi); // rig space
      const fo = st.fol;
      if (!fo.init || wf <= 0) { fo.p.copy(_p); fo.init = true; }
      else {
        fo.p.lerp(_p, 1 - Math.exp(-dt / Math.max(1e-3, tk.lagFrames / 60)));
        _v.subVectors(fo.p, _p);
        const L = _v.length();
        if (L > FOLLOW_MAX) { _v.multiplyScalar(FOLLOW_MAX / L); fo.p.copy(_p).add(_v); }
        _p2.copy(_p).addScaledVector(_v, wf).applyMatrix4(rig.matrixWorld);
        wb.position.copy(wb.parent.worldToLocal(_p2));
        wb.updateMatrixWorld(true);
      }
    }
    // karambit: ring centre back onto the index tip (after blending + procedural layers)
    const kr = bones.Karambit_Root, tip = bones.IndexTip;
    if (kr && tip) {
      tip.updateWorldMatrix(true, false); kr.parent.updateWorldMatrix(true, false);
      _p.setFromMatrixPosition(tip.matrixWorld);
      kr.position.copy(kr.parent.worldToLocal(_p));
      kr.updateMatrixWorld(true);
    }
    st.prevT = tc; st.prevClip = target;
  }

  // ---- foley scheduler
  function stopPending() {
    const now = foley ? foley.now() : 0;
    for (const p of sched.pending) if (p.when > now + 0.002 && p.handle) { p.handle.stop(); stats.stopped++; }
    sched.pending.length = 0;
  }
  function scheduleFoley(clip, tc, dt, animSpeed, kn) {
    const key = target;
    if (sched.key !== key) { // a new clip instance: drop what the old one still had queued
      stopPending(); sched.key = key; sched.done = new Set(); sched.startT = tc;
      for (const e of clip.events) if (eventTime(e) < tc - 1e-6) sched.done.add(e.i); // entered mid-clip: skipped, not late
    }
    const now = foley ? foley.now() : performance.now() / 1000;
    const look = Math.max(1 / 60, 1.5 * dt);
    const rate = clipRate(clip, tc, animSpeed);
    for (const e of clip.events) {
      const te = eventTime(e);
      // lock kick at the visual moment
      if (e.lock && st.prevClip === key && st.prevT < te && te <= tc) st.spring.v += 5.5 * TUNE.knife[clip.knife].overshoot;
      if (sched.done.has(e.i) || e.snd === 'hit') continue;
      let late = false, delay;
      if (te < tc - 1e-6) { late = true; delay = 0; }
      else if (realBetween(clip, tc, te, animSpeed) <= look) delay = realBetween(clip, tc, te, animSpeed);
      else continue;
      sched.done.add(e.i);
      if (late) stats.late++;
      const when = now + delay;
      const handle = foley ? foley.play(e.snd, when, { dur: e.dur / Math.max(0.05, rate), knife: clip.knife }) : null;
      sched.pending.push({ when, handle });
      if (sched.pending.length > 16) sched.pending.shift();
      stats.scheduled++;
      stats.log.push({ snd: e.snd, clip: clip.name, seq: kn.seq, te: +te.toFixed(4), tc: +tc.toFixed(4), delay: +delay.toFixed(4), late, lock: e.lock });
      if (stats.log.length > 200) stats.log.shift();
    }
  }

  return {
    root, bones, meshes, armMeshes, st, stats, update,
    /** true while nothing of the knife rig is on screen */
    get hidden() { return !root.visible; },
    /** current pose of the probe bones in rig space (camera space before sway): { name: Matrix4 elements } */
    probe() {
      rig.updateMatrixWorld(true); _mi.copy(rig.matrixWorld).invert();
      const out = {};
      for (const n of PROBE) { const b = bones[n]; if (b) out[n] = _m.multiplyMatrices(_mi, b.matrixWorld).toArray(); }
      return out;
    },
    /** world-space pose of a bone relative to the camera (for the tests / screen checks) */
    layerInfo: () => layers.map((l) => ({ name: l.name, w: +l.w.toFixed(4), t: +l.t.toFixed(4), paused: l.paused })),
    /** the held knife's subtree (arm meshes inside are filtered by name / material by the caller) */
    weaponRoot: () => rig,
    dispose() {
      stopPending();
      mixer.stopAllAction();
      for (const c of allClips) mixer.uncacheClip(c);
      mixer.uncacheRoot(rig);
      for (const m of meshes) { m.geometry?.dispose(); if (m.isSkinnedMesh) m.skeleton?.dispose(); }
      for (const m of Object.values(mats)) m.dispose();
      root.removeFromParent();
    },
  };
}
