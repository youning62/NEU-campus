// 狙击对局 Sniper Duel — shared rig animator for one knife GLB built by tools/blender/knives/<knife>.py (skinned arm +
// glove + the knife's bones under 'Weapon', one action per clip). Knife modules call createRigKnife() from load() and
// delegate their contract methods to it; knife-specific procedural layers go in hooks.afterMix (e.g. the karambit
// ring pin). Shared, read-only for the knife owners.
//
// Per frame, on top of the sim's knife state (anim / variant / seq / clip time):
//   1. layer stack: every clip change cross-fades from the CURRENT blended pose (weights captured at the moment of
//      the change, smoothstep ramp, weights always sum to 1, so the bind pose never leaks in). Spam just
//      re-captures: no pops, no T-pose. An outgoing layer coasts: it keeps its speed at the cut and slows to a stop
//      as it fades, and every bone blends along the arc that stays continuous (no shortest-arc flip mid-spin).
//   2. stow: 'stow' blends into the deploy's first frame (below the screen) and then hides the rig; the knife manager
//      shows another knife only after that, so a swap is never visible.
//   3. lock spring: every lock event kicks a damped spring on the wrist (dip down-right, spring back), tune
//      overshoot / settleHz / settleDamp; hooks.onLock(event) fires at the same moment (camera micro-punch).
//   4. weapon follower: inside a clip's "free" windows (the knife is airborne) the Weapon bone trails its keyed path
//      by tune lagFrames.
//   5. hooks.afterMix(ctx): knife-specific procedural layers after blending (ctx = { bones, rig, rigInv, dt, target,
//      THREE }).
//   6. foley: events are scheduled on the WebAudio clock with a look-ahead, at now + real time until the event
//      (flip-window time warp included), so a lock click lands on its frame; a cancelled clip drops its sounds that
//      have not started (KnifeAudioEngine handles: started voices decay naturally).
import { CLIPS, TUNE, clipName, clipRate, advanceClip, realBetween, freeWeight, eventTime } from '../knife-anim.js';
import { getGLTFLoader } from '../../../world/lib/glb.js';
import { applySkin } from '../skins/apply.js'; // [skins]

const MAX_LAYERS = 6;
const smooth = (x) => x * x * (3 - 2 * x); // cross-fade curve (peak slope 1.5: a fast target clip never spikes)
const FOLLOW_MAX = 0.012;                   // m, largest weapon-follower offset (airborne knife)

/**
 * opts: { THREE, renderer, bytes (Uint8Array GLB) | gltf (already parsed), key: 'M9'|'BF'|'KB', idx (knife index),
 *         M(color, {metal, rough}) -> material, arm: { sleeve, glove, cuff } (shared arm materials),
 *         materials: { name: [hex, metal, rough] } (anim.json materials), engine (KnifeAudioEngine | null),
 *         knifeMeshNames: [mesh names of the knife parts], hooks: { afterMix(ctx), onLock(event, clip), onEvent(event, clip) },
 *         dip: { axis: [x, y, z], drop: [x, y, z], kick: 5.5 } (lock spring shape) }
 */
export async function createRigKnife(opts) {
  const { THREE, M, arm, engine = null, key, idx, hooks = {} } = opts;
  const DIP_AXIS = new THREE.Vector3(...(opts.dip?.axis || [0.25, 0, 1])).normalize(); // wrist dip: knife tip tips down-right
  const DIP_DROP = new THREE.Vector3(...(opts.dip?.drop || [0.002, -0.008, 0]));        // and the fist drops (per rad / 0.07)
  const LOCK_KICK = opts.dip?.kick ?? 5.5;
  let gltf = opts.gltf;
  if (!gltf) {
    const b = opts.bytes;
    gltf = await getGLTFLoader({ THREE, renderer: opts.renderer }).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  }
  const root = new THREE.Group(); root.name = `knife-rig-${key}`;
  const rig = gltf.scene; root.add(rig);
  const bones = {};
  const meshes = [];
  const oldMats = new Set();
  const mats = {};
  const matFor = (name) => {
    const n = (name || '').replace(/\.\d+$/, '');
    if (arm[n]) return arm[n];
    if (!mats[n]) {
      const d = opts.materials?.[n] || ['#ff00ff', 0, 0.6];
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
  // knife parts by name. A part with several materials loads as a Group of meshes (one per material), so collect every
  // mesh under each named part (never the skinned arm): gold and the composition checks act on what is drawn.
  const knifeMeshes = [...new Set((opts.knifeMeshNames || []).flatMap((n) => {
    const o = rig.getObjectByName(n), out = [];
    o?.traverse((x) => { if (x.isMesh && !x.isSkinnedMesh) out.push(x); });
    return out;
  }))];
  const armMeshes = meshes.filter((m) => m.isSkinnedMesh);

  // bones the procedural layers edit after the mixer (their keyed values are restored before every mixer update)
  const keyed = ['Hand', 'Weapon', ...(opts.extraKeyed || [])].filter((n) => bones[n])
    .map((n) => ({ b: bones[n], p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), ok: false }));

  // ---- mixer + action pool (a clip can run in two layers at once, e.g. an inspect restart): clones on demand
  const mixer = new THREE.AnimationMixer(rig);
  const clipSrc = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
  const allClips = [...gltf.animations];
  const pool = {};
  const warned = new Set();
  function srcClip(name) {
    if (clipSrc[name]) return name;
    const fb = `${key}_idle`;
    if (!warned.has(name)) { warned.add(name); console.warn(`[knives] ${key}: clip ${name} is not in the GLB, using ${fb}`); }
    return fb;
  }
  function takeAction(name) {
    const list = pool[name] || (pool[name] = []);
    let a = list.find((x) => !x._kvBusy);
    if (!a) {
      const src = clipSrc[srcClip(name)];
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
  // flips to the other side the moment it passes 180 degrees from the incoming pose. Here every layer's sample keeps
  // the sign of its own sample of the frame before (a layer that has just started takes the sign of the bone's
  // rotation on screen) and the layers are blended along the arc that joins those samples.
  let curAction = null;
  function trackAction(a) { const up = a._update; a._update = function (t, dt, dir, acc) { curAction = this; return up.call(this, t, dt, dir, acc); }; }
  const _ref = new Float64Array(4), _r = new Float64Array(4);
  function slerpInto(buf, o, q, t) {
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
    const plain = pm.accumulate, prev = new Map();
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
  const stats = { transitions: 0, maxLayers: 1, late: 0, scheduled: 0, stopped: 0, log: [], shows: 0, stows: 0 };
  function transition(name, dur, { t0 = 0, paused = false, seq = -1 } = {}) {
    for (const l of layers) { l.w0 = l.w; l.r0 = l.rate; if (l.held) l.paused = true; }
    const l = { name, clip: CLIPS[name] || CLIPS[`${key}_idle`], action: takeAction(name), w: 0, w0: 0, t: t0, paused, seq, held: false, rate: 1, r0: 1, adv: 0 };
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
      const r = l === target ? 1 : l.r0 * (1 - s);
      l.adv = dt * 0.5 * (l.rate + r); l.rate = r;
    }
    if (s >= 1 && layers.length > 1) settle();
  }

  // ---- state
  const st = { shown: false, stowing: false, lastSeq: -1, spring: { x: 0, v: 0 }, fol: { p: new THREE.Vector3(), init: false }, prevT: 0, prevClip: null, lastBlend: null };
  const sched = { key: null, done: new Set(), pending: [], startT: 0 };
  root.visible = false;
  const stowName = `${key}_deploy`;
  function simTime(kn, clip, tExtra, animSpeed) {
    if (kn.t < 0) return 0;
    const v = advanceClip(clip, Math.max(0, kn.t), tExtra, animSpeed);
    return clip.loop ? v : Math.min(clip.dur, v);
  }
  function enterSim(kn, blend) {
    const name = clipName(idx, kn.anim, kn.variant), t0 = Math.max(0, kn.t);
    const floor = blend > 0 && layers.length ? blendFloor(name, t0) : 0;
    st.lastBlend = { name, blend, floor };
    transition(name, Math.max(blend, floor), { t0, seq: kn.seq });
    st.lastSeq = kn.seq;
  }
  // Interrupt cross-fade floor: pose the incoming clip at t0 once (dry run, every other layer at weight 0), measure how
  // far the hand and the blade tip must travel from the pose on screen, and stretch the fade so that at its steepest
  // point (smoothstep slope 1.5) neither moves more than TUNE.blendLimit.hand / .tip per 60 Hz frame. Input stays
  // instant (the sim already runs the new state); only the visual fade gets longer, up to blendLimit.max.
  const tipBone = bones[opts.tipBone] || Object.values(bones).find((b) => /_Tip$/.test(b.name)) || null;
  const allBones = Object.values(bones);
  const _save = allBones.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }));
  const _h0 = new THREE.Vector3(), _t0 = new THREE.Vector3(), _h1 = new THREE.Vector3(), _t1 = new THREE.Vector3();
  function probeHT(h, t) {
    rig.updateMatrixWorld(true); _mi.copy(rig.matrixWorld).invert();
    if (bones.Hand) h.setFromMatrixPosition(bones.Hand.matrixWorld).applyMatrix4(_mi);
    if (tipBone) t.setFromMatrixPosition(tipBone.matrixWorld).applyMatrix4(_mi);
  }
  function blendFloor(name, t0) {
    const L = TUNE.blendLimit; if (!L || !(L.max > 0) || !clipSrc[srcClip(name)]) return 0;
    probeHT(_h0, _t0); // the pose on screen (last frame, procedural layers included)
    allBones.forEach((b, i) => { _save[i].p.copy(b.position); _save[i].q.copy(b.quaternion); _save[i].s.copy(b.scale); });
    const a = takeAction(name);
    try {
      for (const l of layers) l.action.setEffectiveWeight(0);
      const d = CLIPS[name]?.dur || a.getClip().duration;
      a.time = CLIPS[name]?.loop ? t0 % d : Math.min(t0, d - 1e-5); a.setEffectiveWeight(1);
      mixer.update(0);
      probeHT(_h1, _t1);
    } finally {
      freeAction(a);
      allBones.forEach((b, i) => { b.position.copy(_save[i].p); b.quaternion.copy(_save[i].q); b.scale.copy(_save[i].s); });
      rig.updateMatrixWorld(true);
    }
    const need = Math.max(bones.Hand ? 1.5 * _h0.distanceTo(_h1) / (L.hand * 60) : 0, tipBone ? 1.5 * _t0.distanceTo(_t1) / (L.tip * 60) : 0);
    return Math.min(L.max, need);
  }

  const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _p2 = new THREE.Vector3(), _v = new THREE.Vector3();

  /** f: { kn (knife sim state), want: 'knife' | 'stow', dt, tExtra, animSpeed } */
  function update(f) {
    const kn = f.kn, dt = Math.max(0, f.dt || 0), animSpeed = f.animSpeed ?? 1;
    // ---- what should be on screen
    if (f.want !== 'knife') {
      if (!st.shown) return;
      if (!st.stowing) { st.stowing = true; stats.stows++; transition(stowName, TUNE.blend.switch / animSpeed, { paused: true }); stopPending(); }
    } else if (!st.shown) { // coming from the rifle / another knife: the deploy starts at its stow frame, no blend
      st.shown = true; root.visible = true; st.stowing = false; stats.shows++;
      enterSim(kn, 0); st.fol.init = false; st.spring.x = st.spring.v = 0;
    } else if (kn.seq !== st.lastSeq || st.stowing) { // a new state, or back to this knife while it was stowing
      st.stowing = false;
      const kind = kn.blendKind || 'attack';
      enterSim(kn, (TUNE.blend[kind] ?? TUNE.blend.attack) / animSpeed);
    }
    // ---- weights + layer times
    stepWeights(dt);
    if (st.stowing && target.paused && layers.length === 1 && f.want !== 'knife') { // fully stowed (off-screen)
      st.shown = false; st.stowing = false; root.visible = false; return;
    }
    for (const l of layers) {
      if (l === target && !l.paused && l.seq === kn.seq) { l.t = simTime(kn, l.clip, f.tExtra || 0, animSpeed); l.held = kn.t < 0; }
      else if (!l.paused) l.t = l.clip.loop ? advanceClip(l.clip, l.t, l.adv, animSpeed) : Math.min(l.clip.dur, advanceClip(l.clip, l.t, l.adv, animSpeed));
      const a = l.action, d = l.clip.dur;
      a.time = l.clip.loop ? l.t % d : Math.min(l.t, d - 1e-5);
      a.setEffectiveWeight(l.w);
    }
    // three's PropertyMixer only writes a bone when its blended value changed since the last update, so a bone the
    // procedural layers moved last frame keeps that edit while its clip value is static: put the keyed values back
    for (const k of keyed) if (k.ok) { k.b.position.copy(k.p); k.b.quaternion.copy(k.q); k.b.scale.copy(k.s); }
    mixer.update(0);
    for (const k of keyed) { k.p.copy(k.b.position); k.q.copy(k.b.quaternion); k.s.copy(k.b.scale); k.ok = true; }
    // ---- procedural layers
    rig.updateMatrixWorld(true);
    _mi.copy(rig.matrixWorld).invert();
    const tc = target.t, clip = target.clip, tk = TUNE.knife[clip.knife];
    const live = !target.paused && target.seq === kn.seq;
    if (live) scheduleFoley(clip, tc, dt, animSpeed, kn);
    // lock spring (substepped: settleHz up to ~12 Hz stays stable at 20 fps)
    const sp = st.spring, w0 = 2 * Math.PI * tk.settleHz, z = tk.settleDamp;
    const n = Math.min(8, Math.max(1, Math.ceil(dt / (1 / 240))));
    for (let i = 0; i < n; i++) { const h = dt / n; sp.v += (-w0 * w0 * sp.x - 2 * z * w0 * sp.v) * h; sp.x += sp.v * h; }
    const hand = bones.Hand;
    if (hand && Math.abs(sp.x) > 1e-5) {
      hand.parent.updateWorldMatrix(true, false);
      _m.multiplyMatrices(_mi, hand.parent.matrixWorld).decompose(_p, _q, _s);
      _q2.setFromAxisAngle(DIP_AXIS, -sp.x);
      _q3.copy(_q).invert();
      hand.quaternion.premultiply(_q2.premultiply(_q3).multiply(_q));
      _v.copy(DIP_DROP).multiplyScalar(sp.x / 0.07).applyQuaternion(_q3);
      hand.position.add(_v);
      hand.updateMatrixWorld(true);
    }
    // weapon follower in free windows (knife airborne)
    const wb = bones.Weapon;
    const wf = live ? freeWeight(clip, tc) * target.w : 0;
    if (wb) {
      wb.updateWorldMatrix(true, false);
      _p.setFromMatrixPosition(wb.matrixWorld).applyMatrix4(_mi);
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
    hooks.afterMix?.({ bones, rig, rigInv: _mi, dt, target, live, THREE });
    if (skin?.flourish) skin.flourish({ kn, bones, dt }); // [skins] A-tier inspect flourish (undone by the next pose)
    st.prevT = tc; st.prevClip = target;
  }

  // ---- foley scheduler
  function stopPending() {
    for (const p of sched.pending) if (p.handle && p.handle.cancel()) stats.stopped++;
    sched.pending.length = 0;
  }
  function scheduleFoley(clip, tc, dt, animSpeed, kn) {
    const k = target;
    const first = sched.key !== k;
    if (first) { // a new clip instance: drop what the old one still had queued (not started yet)
      stopPending(); sched.key = k; sched.done = new Set(); sched.startT = tc;
      // A clip the sim started this very tick is first drawn one step in (the sim steps right after the key press):
      // the events of that first step still play, at once (not late). A clip entered mid-way (back to a knife that
      // was still stowing) skips what lies before.
      const fresh = (kn.age ?? 1) <= 1.5 * Math.max(dt, 1 / 60) + 1e-6;
      sched.freshUntil = fresh ? tc : -1;
      for (const e of clip.events) if (eventTime(e) < (fresh ? 0 : tc) - 1e-6) sched.done.add(e.i);
    }
    const now = engine ? engine.now() : performance.now() / 1000;
    const look = Math.max(1 / 60, 1.5 * dt);
    const rate = clipRate(clip, tc, animSpeed);
    for (const e of clip.events) {
      const te = eventTime(e);
      const seen = first ? sched.freshUntil >= 0 && te >= 0 && te <= tc : st.prevClip === k && st.prevT < te && te <= tc;
      if (seen) { // the visual moment
        if (e.lock) { st.spring.v += LOCK_KICK * TUNE.knife[clip.knife].overshoot; hooks.onLock?.(e, clip); }
        hooks.onEvent?.(e, clip);
      }
      if (sched.done.has(e.i) || e.snd === 'hit') continue;
      let late = false, delay;
      if (te < tc - 1e-6) { late = te >= sched.freshUntil - 1e-6; delay = 0; } // first-step events of a fresh clip are on time
      else if (realBetween(clip, tc, te, animSpeed) <= look) delay = realBetween(clip, tc, te, animSpeed);
      else continue;
      sched.done.add(e.i);
      if (late) stats.late++;
      const when = now + delay;
      const handle = engine ? engine.play(e.snd, when, { knife: key, dur: e.dur / Math.max(0.05, rate), rate, gain: e.gain, anim: kn.anim, variant: kn.variant }) : null;
      sched.pending.push({ when, handle });
      if (sched.pending.length > 24) sched.pending.shift();
      stats.scheduled++;
      stats.log.push({ snd: e.snd, clip: clip.name, seq: kn.seq, te: +te.toFixed(4), tc: +tc.toFixed(4), delay: +delay.toFixed(4), late, lock: e.lock });
      if (stats.log.length > 200) stats.log.shift();
    }
  }

  // ---- gold override (knife meshes only; the arm keeps sleeve / glove / cuff)
  const goldOrig = new Map();
  // [skins] weapon finish on the knife meshes (contract setSkin); while gold is on it goes into goldOrig
  let skin = null;
  function setSkin(s) { skin = s || null; applySkin(knifeMeshes, skin?.material, goldOrig); }
  function setGold(on, goldMat) {
    if (on) {
      for (const m of knifeMeshes) {
        if (!goldOrig.has(m)) goldOrig.set(m, m.material);
        m.material = Array.isArray(goldOrig.get(m)) ? goldOrig.get(m).map(() => goldMat) : goldMat;
      }
    } else {
      for (const [m, mat] of goldOrig) m.material = mat;
      goldOrig.clear();
    }
  }

  return {
    root, rig, bones, meshes, knifeMeshes, armMeshes, st, stats, mixer, update, setGold, setSkin,
    get stowed() { return !st.shown; },
    get hidden() { return !root.visible; },
    /** current pose of named bones in rig space: { name: Matrix4 elements } */
    probe(names = Object.keys(bones)) {
      rig.updateMatrixWorld(true); _mi.copy(rig.matrixWorld).invert();
      const out = {};
      for (const nm of names) { const b = bones[nm]; if (b) out[nm] = _m.multiplyMatrices(_mi, b.matrixWorld).toArray(); }
      return out;
    },
    layerInfo: () => layers.map((l) => ({ name: l.name, w: +l.w.toFixed(4), t: +l.t.toFixed(4), paused: l.paused })),
    clipNames: () => Object.keys(clipSrc),
    dispose() {
      stopPending();
      setGold(false);
      mixer.stopAllAction();
      for (const c of allClips) mixer.uncacheClip(c);
      mixer.uncacheRoot(rig);
      for (const m of meshes) { m.geometry?.dispose(); if (m.isSkinnedMesh) m.skeleton?.dispose(); }
      for (const m of Object.values(mats)) m.dispose();
      root.removeFromParent();
    },
  };
}
