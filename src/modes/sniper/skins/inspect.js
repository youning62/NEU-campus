// 狙击对局 Sniper Duel — 皮肤 Skins: A-tier special inspect. A per-weapon timeline keyed to the inspect's own clock
// (knife: kn.anim === 'inspect' and kn.t in clip seconds; rifle: sn.state === 'inspect' and sn.t, SNIPER.inspectDur)
// fires the theme's effects / sounds, plus ONE flourish move that keeps the hand on the weapon. The clip, its timings
// and the owner-approved knife motions are untouched: the flourish is an extra rotation applied after the pose.
//   rifle  tilt-roll of the rifle (hands ride along: they are children of the rifle group) showing side and scope
//   M9     a full roll of the knife about its blade / grip axis (the Weapon bone, after the mixer)
//   KB     a full spin round the finger ring (Karambit_Root about the ring axis, after its pin to the index finger)
//   BF     the owner's GLB clip plays as is; a blade-axis roll only while the knife is open (measured from its bones)
import * as THREE from 'three';

export const smoother = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));
/** 0 -> 1 -> 0 over [t0, t1], ramps of `ramp` x the window on each side */
export function bump(t, t0, t1, ramp = 0.3) { if (t <= t0 || t >= t1) return 0; const u = (t - t0) / (t1 - t0); return smoother(Math.min(1, u / ramp, (1 - u) / ramp)); }
/** 0 -> 1 over [t0, t1] (zero outside, so a full turn leaves the pose exactly as it was) */
export const turn = (t, t0, t1) => (t <= t0 || t >= t1 ? 0 : smoother((t - t0) / (t1 - t0)));

/** fires the events [[t, fn], ...] that fall in (prevT, t]; restarts on a new seq or when t goes back */
export function createTimeline() {
  const s = { seq: -1, prevT: -1, list: null };
  return {
    step(list, seq, t, fire) {
      if (list !== s.list || seq !== s.seq || t < s.prevT - 1e-6) { s.list = list; s.seq = seq; s.prevT = -1e-6; }
      if (list) for (const ev of list) if (s.prevT < ev[0] && ev[0] <= t) fire(ev[1]);
      s.prevT = t;
    },
    reset() { s.seq = -1; s.prevT = -1; s.list = null; },
  };
}

const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _p = new THREE.Vector3();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _ax = new THREE.Vector3();
const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _m3 = new THREE.Matrix4(), _mw = new THREE.Matrix4();

/** rifle: roll (about the bore axis, at the muzzle height) + a slight tilt up; angle 0 restores the rest transform */
export function rifleFlourish(rifle) {
  const g = rifle.group, rest = { p: g.position.clone(), q: g.quaternion.clone() }, piv = new THREE.Vector3();
  let on = false;
  return (angle) => {
    if (!angle) { if (on) { g.position.copy(rest.p); g.quaternion.copy(rest.q); on = false; } return; }
    on = true;
    piv.set(0, rifle.muzzle.position.y, 0);
    _q.setFromAxisAngle(Z, angle).premultiply(_q2.setFromAxisAngle(X, Math.abs(angle) * 0.22));
    g.quaternion.copy(rest.q).multiply(_q);
    g.position.copy(piv).applyQuaternion(_q).negate().add(piv).applyQuaternion(rest.q).add(rest.p);
  };
}

/** M9: roll of the Weapon bone about the blade axis (blade base -> tip, both rigid children of the knife) */
export function knifeRollFlourish(bones, baseName, tipName) {
  let p0 = null, d = null;
  return (angle) => {
    const wb = bones.Weapon, tb = bones[tipName], bb = bones[baseName];
    if (!angle || !wb || !tb || !bb) return;
    if (!p0) {
      wb.updateWorldMatrix(true, true); _m.copy(wb.matrixWorld).invert();
      p0 = new THREE.Vector3().setFromMatrixPosition(bb.matrixWorld).applyMatrix4(_m);
      d = new THREE.Vector3().setFromMatrixPosition(tb.matrixWorld).applyMatrix4(_m).sub(p0).normalize();
    }
    _q.setFromAxisAngle(d, angle);
    _v.copy(p0).applyQuaternion(_q).sub(p0).negate().multiply(wb.scale).applyQuaternion(wb.quaternion); // p0 - R p0
    wb.position.add(_v); wb.quaternion.multiply(_q);
    wb.updateMatrixWorld(true);
  };
}

/** karambit: spin of Karambit_Root (the ring centre) about the ring axis = the normal of the knife's plane */
export function ringSpinFlourish(bones) {
  let axis = null;
  return (angle) => {
    const kr = bones.Karambit_Root;
    if (!angle || !kr || !bones.KB_Tip || !bones.KB_BladeBase) return;
    if (!axis) {
      kr.updateWorldMatrix(true, true); _m.copy(kr.matrixWorld).invert();
      const a = new THREE.Vector3().setFromMatrixPosition(bones.KB_Tip.matrixWorld).applyMatrix4(_m);
      const b = new THREE.Vector3().setFromMatrixPosition(bones.KB_BladeBase.matrixWorld).applyMatrix4(_m);
      axis = a.cross(b).normalize();
      if (!(axis.lengthSq() > 0.5)) axis = new THREE.Vector3(1, 0, 0);
    }
    kr.quaternion.multiply(_q.setFromAxisAngle(axis, angle));
    kr.updateMatrixWorld(true);
  };
}

/** farthest vertex (bone space) of the part a bone drives (weight >= 0.6) */
function farPoint(mesh, bone) {
  const sk = mesh.skeleton, j = sk.bones.indexOf(bone), g = mesh.geometry;
  const pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (j < 0 || !si || !sw) return null;
  const toBone = sk.boneInverses[j].clone().multiply(mesh.bindMatrix), p = new THREE.Vector3();
  let far = null, best = 0;
  for (let i = 0; i < pos.count; i++) {
    let w = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === j) w += sw.getComponent(i, c);
    if (w < 0.6) continue;
    p.fromBufferAttribute(pos, i).applyMatrix4(toBone);
    const L = p.length(); if (L > best) { best = L; far = p.clone(); }
  }
  return far;
}

/** butterfly (owner's GLB): world-space roll of the knife bones about the open knife's long axis, scaled by openness.
 *  Call apply() every frame (amp 0 outside the window): a local value the mixer did not write this frame (a bone
 *  without that track) still holds last frame's roll and is put back first, so nothing accumulates or sticks. */
export function butterflyFlourish(ext) {
  let roots = null, nav = null, han = null, farN = null, farH = null, saved = null;
  const setup = () => {
    const mesh = ext.knifeMeshes.find((m) => m.isSkinnedMesh);
    const bones = mesh?.skeleton?.bones || [];
    const set = new Set(bones.filter((b) => /navaja|mango|seguro/i.test(b.name)));
    roots = [...set].filter((b) => !set.has(b.parent) && b.parent);
    nav = bones.find((b) => /navaja/i.test(b.name)); han = bones.find((b) => /mango1/i.test(b.name)) || bones.find((b) => /mango/i.test(b.name));
    farN = nav && farPoint(mesh, nav); farH = han && farPoint(mesh, han);
    if (!(nav && han && farN && farH)) roots = [];
    // per root: the clean values (pre) and what the roll wrote (post)
    saved = roots.map(() => ({ on: false, pre: { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }, post: { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() } }));
  };
  const st = { open: 0 };
  function restore() {
    let any = false;
    roots.forEach((b, i) => {
      const k = saved[i]; if (!k.on) return;
      if (b.position.equals(k.post.p)) b.position.copy(k.pre.p);
      if (b.quaternion.equals(k.post.q)) b.quaternion.copy(k.pre.q);
      if (b.scale.equals(k.post.s)) b.scale.copy(k.pre.s);
      k.on = false; any = true;
    });
    if (any) for (const b of roots) b.updateMatrixWorld(true);
  }
  return {
    st,
    apply(amp) {
      if (roots === null) { if (!amp) return; setup(); }
      if (!roots.length) return;
      restore();
      if (!amp) return;
      ext.scene.updateMatrixWorld(true);
      const tip = _a.copy(farN).applyMatrix4(nav.matrixWorld), end = _b.copy(farH).applyMatrix4(han.matrixWorld), piv = _p.setFromMatrixPosition(nav.matrixWorld);
      const dn = _v.subVectors(tip, piv).normalize(), dh = _v2.subVectors(end, piv).normalize();
      const open = Math.min(1, Math.max(0, (-dn.dot(dh) - 0.5) / 0.4));
      st.open = open;
      if (open <= 0) return;
      _ax.subVectors(tip, end).normalize();
      _c.addVectors(piv, end).multiplyScalar(0.5); // about the handle centre: the fist keeps the handle
      _q.setFromAxisAngle(_ax, amp * open);
      _m2.makeTranslation(_c.x, _c.y, _c.z).multiply(_m.makeRotationFromQuaternion(_q)).multiply(_m3.makeTranslation(-_c.x, -_c.y, -_c.z));
      roots.forEach((b, i) => {
        const k = saved[i]; k.pre.p.copy(b.position); k.pre.q.copy(b.quaternion); k.pre.s.copy(b.scale);
        _mw.multiplyMatrices(_m2, b.matrixWorld);
        _m.copy(b.parent.matrixWorld).invert().multiply(_mw).decompose(b.position, b.quaternion, b.scale);
        k.post.p.copy(b.position); k.post.q.copy(b.quaternion); k.post.s.copy(b.scale); k.on = true;
      });
      for (const b of roots) b.updateMatrixWorld(true);
    },
  };
}
