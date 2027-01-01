// 狙击对局 Sniper Duel — hit feedback and effects.
//   hitmarker   red X at screen centre whose four strokes fly outward and fade (a kill: bigger, thicker, longer)
//   numbers     floating damage numbers anchored at the world hit point, projected every frame, scale-pop then drift
//               up and fade; headshots gold, kills red and bigger
//   tracers     a bright streak from the muzzle to the impact, fading in 0.3 s
//   bursts      instanced low-poly confetti / dust puffs (one draw call for all of them)
// All animation is driven by elapsed time (frame-rate independent) so sheets and tests are deterministic.
import * as THREE from 'three';
import { easeOutCubic, easeOutBack, clamp } from './anim.js';

export function createFX(root, group, camera) {
  // ---------- hitmarker ----------
  const hm = document.createElement('div');
  hm.className = 'sn-hitmarker';
  hm.innerHTML = '<i></i><i></i><i></i><i></i>';
  root.appendChild(hm);
  const strokes = [...hm.children];
  const HM = { t: 9, dur: 0.3, kill: false, count: 0, kills: 0 };
  function hitmarker(kill = false, head = false) {
    HM.t = 0; HM.kill = kill; HM.head = head; HM.dur = kill ? 0.62 : 0.3;
    HM.count++; if (kill) HM.kills++;
  }
  function updateHM(dt) {
    HM.t += dt;
    const k = HM.t / HM.dur;
    if (k >= 1) { if (hm.style.display !== 'none') hm.style.display = 'none'; return; }
    hm.style.display = 'block';
    const big = HM.kill ? 1.7 : 1;
    const gap = (6 + 14 * easeOutCubic(k)) * big, len = (HM.kill ? 15 : 10) * (1 - 0.35 * k), thick = HM.kill ? 4 : 2.5;
    const op = k < 0.1 ? 1 : 1 - (k - 0.1) / 0.9;
    const col = HM.kill ? '#ff2a2a' : HM.head ? '#ff4d2e' : '#ff3b3b';
    strokes.forEach((s, i) => {
      const ang = 45 + i * 90;
      s.style.cssText = `position:absolute;left:0;top:0;width:${len}px;height:${thick}px;margin-top:${-thick / 2}px;background:${col};border-radius:2px;box-shadow:0 0 6px rgba(255,40,40,.75);transform:rotate(${ang}deg) translateX(${gap}px);transform-origin:0 50%;opacity:${op.toFixed(3)}`;
    });
    hm.style.transform = `translate(-50%,-50%) scale(${(HM.kill ? 1.15 : 1) * (k < 0.12 ? 1 + 0.6 * (1 - k / 0.12) : 1)})`;
  }

  // ---------- floating damage numbers ----------
  const numRoot = document.createElement('div'); numRoot.className = 'sn-numbers'; root.appendChild(numRoot);
  const nums = [];
  const _v = new THREE.Vector3();
  let numCount = 0;
  function number(pos, value, kind = 'body') {
    numCount++;
    let n = nums.find((x) => x.done);
    if (!n) { const el = document.createElement('div'); el.className = 'sn-num'; numRoot.appendChild(el); n = { el }; nums.push(n); }
    n.done = false; n.t = 0; n.pos = new THREE.Vector3().copy(pos); n.kind = kind; n.value = Math.round(value);
    n.dur = kind === 'kill' ? 1.4 : kind === 'head' ? 1.2 : 0.95;
    n.dx = (Math.random() - 0.5) * 50; n.el.textContent = String(n.value);
    n.el.className = 'sn-num ' + kind;
    n.el.style.display = 'block';
    return n;
  }
  function updateNums(dt) {
    const W = window.innerWidth, Hh = window.innerHeight;
    for (const n of nums) {
      if (n.done) continue;
      n.t += dt;
      if (n.t >= n.dur) { n.done = true; n.el.style.display = 'none'; continue; }
      _v.copy(n.pos).project(camera);
      if (_v.z > 1 || _v.z < -1) { n.el.style.opacity = 0; continue; }
      const k = n.t / n.dur;
      const big = n.kind === 'kill' ? 1.65 : n.kind === 'head' ? 1.4 : 1;
      const pop = n.t < 0.09 ? 0.3 + 1.6 * easeOutBack(n.t / 0.09, 2.5) : n.t < 0.26 ? 1.9 - 0.9 * easeOutCubic((n.t - 0.09) / 0.17) : 1;
      const x = (_v.x * 0.5 + 0.5) * W + n.dx * easeOutCubic(k), y = (-_v.y * 0.5 + 0.5) * Hh - 30 - 70 * easeOutCubic(k);
      const op = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35;
      n.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${(pop * big).toFixed(3)}) rotate(${(n.dx * 0.08 * (1 - k)).toFixed(2)}deg)`;
      n.el.style.opacity = op.toFixed(3);
    }
  }

  // ---------- tracers ----------
  const trGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -0.5);
  const trMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const tracers = [];
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(trGeo, trMat.clone()); m.visible = false; m.frustumCulled = false; m.renderOrder = 10; group.add(m); tracers.push({ m, t: 9 }); }
  function tracer(from, to, own = false, color = null) {
    const tr = tracers.reduce((a, b) => (a.t > b.t ? a : b));
    tr.t = 0; tr.m.visible = true;
    tr.m.material.color.set(color ?? 0xfff2b0); // [skins] rifle skin tracer colour (B / A tiers)
    tr.m.position.copy(from); tr.m.lookAt(to);
    const L = from.distanceTo(to);
    tr.m.scale.set(own ? 0.03 : 0.05, own ? 0.03 : 0.05, L);
    tr.dur = 0.32;
  }
  function updateTracers(dt) {
    for (const tr of tracers) {
      if (!tr.m.visible) continue;
      tr.t += dt;
      const k = tr.t / tr.dur;
      if (k >= 1) { tr.m.visible = false; continue; }
      tr.m.material.opacity = 0.9 * (1 - k) * (1 - k);
      tr.m.scale.x = tr.m.scale.y = tr.m.scale.y * (1 + dt * 2);
    }
  }

  // ---------- instanced bursts (confetti on characters, dust on walls, sparks at muzzles) ----------
  const MAX = 160;
  const bGeo = new THREE.TetrahedronGeometry(0.06, 0);
  const bMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const inst = new THREE.InstancedMesh(bGeo, bMat, MAX);
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  inst.frustumCulled = false; inst.count = 0; inst.name = 'sniper-bursts';
  group.add(inst);
  const parts = [];
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const CONFETTI = ['#ff3b3b', '#ffd23f', '#3aa0ff', '#34c47c', '#ff7ab6', '#ffffff'];
  function burst(pos, kind = 'dust', n = 10, dir = null) {
    for (let i = 0; i < n; i++) {
      if (parts.length >= MAX) parts.shift();
      const sp = kind === 'spark' ? 5 : kind === 'confetti' ? 3.5 : 2;
      const v = new THREE.Vector3((Math.random() - 0.5) * sp, Math.random() * sp * 0.8 + (kind === 'dust' ? 0.5 : 1.2), (Math.random() - 0.5) * sp);
      if (dir) v.addScaledVector(dir, kind === 'spark' ? 3 : -1.2);
      const col = kind === 'confetti' ? CONFETTI[(Math.random() * CONFETTI.length) | 0] : kind === 'spark' ? '#ffe28a' : kind === 'head' ? '#ffd23f' : '#d9d2c4';
      parts.push({ p: pos.clone(), v, r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), t: 0, dur: kind === 'spark' ? 0.18 : 0.7 + Math.random() * 0.5, col: new THREE.Color(col), s: kind === 'dust' ? 1.4 : kind === 'spark' ? 0.6 : 1 });
    }
  }
  function updateBursts(dt) {
    let j = 0;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      q.t += dt;
      if (q.t >= q.dur) continue;
      q.v.y -= 9 * dt; q.v.multiplyScalar(Math.exp(-dt * 1.5));
      q.p.addScaledVector(q.v, dt);
      parts[j++] = q;
    }
    parts.length = j;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i], k = q.t / q.dur, s = q.s * (1 - k * k);
      _e.set(q.r.x * q.t * 4, q.r.y * q.t * 4, q.r.z * q.t * 4); _q.setFromEuler(_e); _s.set(s, s, s);
      _m.compose(q.p, _q, _s); inst.setMatrixAt(i, _m); inst.setColorAt(i, q.col);
    }
    inst.count = parts.length;
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }

  return {
    hitmarker, number, tracer, burst,
    get stats() { return { hitmarkers: HM.count, killmarkers: HM.kills, numbers: numCount, liveNumbers: nums.filter((n) => !n.done).length, hmVisible: HM.t < HM.dur, hmKill: HM.kill, particles: parts.length }; },
    liveNumbers: () => nums.filter((n) => !n.done).map((n) => ({ value: n.value, kind: n.kind })),
    update(dt) { updateHM(dt); updateNums(dt); updateTracers(dt); updateBursts(dt); },
    clear() { HM.t = 9; for (const n of nums) { n.done = true; n.el.style.display = 'none'; } for (const t of tracers) t.m.visible = false; parts.length = 0; inst.count = 0; },
    dispose() {
      hm.remove(); numRoot.remove();
      trGeo.dispose(); trMat.dispose(); for (const t of tracers) t.m.material.dispose();
      bGeo.dispose(); bMat.dispose(); inst.dispose();
    },
  };
}
