// 狙击对局 Sniper Duel — 皮肤 Skins: the runtime (index.js creates one per mode entry).
//
//   selection   sel[w] (localStorage / URL), tryOn[w] (test hook preview: viewmodel only, not saved / sent)
//   viewmodel   skin materials on the rifle (weapons/sniper.js part tags) and the knife modules (contract setSkin)
//   third person actors' weapons (characters.js skinPart attribute): base finish + B / A glow, from a.skinPack
//   effects     draw (B sweep + sparks, A theme draw), swing trails, tracer / muzzle tint, A special inspect timeline +
//               flourish, A kill effect (world, everyone) + banner / edge tint / streak sound (killer only)
//   panel       the picker (B) with a turntable preview (rendered after the viewmodel pass, copied into the panel)
// Default look = the original materials, nothing added (no uniforms, no draws, no textures).
import * as THREE from 'three';
import { THEMES, WEAPONS, WEAPON_KEYS, PART_ROLES, TEX_MUL, getTheme, normId, themeFx, resolveLayer, loadSelection, saveSelection, packSkins, unpackSkins, randomSelection, knifeWeapon } from './registry.js';
import { createTextureCache } from './textures.js';
import { createSkinMaterial, createSharedUniforms } from './material.js';
import { applySkin, boneGroups } from './apply.js';
import { createParticles, createRibbon, huskyShape, ghostTexture } from './effects.js';
import { registerSkinAudio, SKIN_AUDIO_KEY } from './sound.js';
import { createTimeline, bump, turn, rifleFlourish, knifeRollFlourish, ringSpinFlourish, butterflyFlourish } from './inspect.js';
import { createKillFx } from './killfx.js';
import { createSkinPanel } from './panel.js';

const PREVIEW_LAYER = 5;
const FLASH_DEFAULT = 0xffd27a;
const UP = new THREE.Vector3(0, 1, 0);
/** flourish windows of the generic A-tier inspect (themes without their own timeline) */
const GENERIC_FLOURISH = { rifle: { t0: 0.5, t1: 1.55, angle: 0.75 }, M9: { t0: 1.75, t1: 2.45, angle: Math.PI * 2 }, BF: { t0: 1.95, t1: 2.45, angle: 0.8 }, KB: { t0: 0.8, t1: 1.6, angle: Math.PI * 2 } };
const GENERIC_BEATS = { rifle: [0.1, 1.0], M9: [0.15, 1.6], BF: [0.1, 1.3], KB: [0.15, 1.6] };

export function createSkinSystem({ renderer, vm, audio, scene, camera, hud, q, canLock = () => false, lock = () => {}, isBlocked = () => false, onEquip = () => {} }) {
  const sel = loadSelection(q), tryOn = {};
  const tex = createTextureCache(renderer);
  const timeU = { value: 0 };
  const U = {};
  for (const k of [...WEAPON_KEYS, 'pv']) { U[k] = createSharedUniforms(); U[k].skinTime = timeU; }
  const tpU = { skinTime: timeU, skinOrigin: { value: new THREE.Vector4(0, 0, 0, 0) }, skinFx: { value: new THREE.Vector4(-1, 0, 0, 0) } };
  const mats = new Map();     // material key -> { mat, map, data, users }
  const slotKeys = new Map(); // slot (weapon / 'pv' / 'tp:<actor>') -> Set of material keys
  const st = { applies: 0, tpApplies: 0, compileMs: 0, draws: 0, inspects: 0, kills: 0, killsLocal: 0, sounds: 0, missing: {} };
  const engine = audio?.knife || null;
  const hasAudio = registerSkinAudio(engine);

  // ---- materials ----------------------------------------------------------------------------------------------
  const avg = new Map();
  function avgColor(key, painter) { // mean colour of a painter (third-person secondary / accent parts)
    if (typeof painter === 'string') return painter;
    if (!avg.has(key)) {
      const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true });
      let col = '#777777';
      try {
        painter(g, 32, () => 0.5); const d = g.getImageData(0, 0, 32, 32).data; let r = 0, gg = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4; col = `rgb(${Math.round(r / n)},${Math.round(gg / n)},${Math.round(b / n)})`;
      } catch { /* keep grey */ }
      avg.set(key, col);
    }
    return avg.get(key);
  }
  const pvTexK = {};
  function layerMat(slot, w, theme, role, base, keys, variant = 'vm') {
    const L = resolveLayer(theme, w, role); if (!L) return null;
    const k = slot === 'pv' ? pvTexK[w] || 1 : 1;
    const key = `${variant}:${slot}:${w}:${L.key}:${base?.flatShading ? 1 : 0}:${base?.side ?? 0}:${k.toFixed(3)}`;
    let e = mats.get(key);
    if (!e) {
      const size = Math.min(variant === 'tp' ? 128 : 512, L.size ?? 256);
      const map = typeof L.albedo === 'function' ? tex.acquire(`${L.key}:a`, size, L.albedo) : tex.white;
      const data = typeof L.data === 'function' ? tex.acquire(`${L.key}:d`, size, L.data, { srgb: false }) : tex.none;
      const tint = typeof L.albedo === 'string' ? L.albedo : L.tint || '#ffffff';
      let tp = null;
      if (variant === 'tp') { const s = resolveLayer(theme, w, 'secondary'), a = resolveLayer(theme, w, 'accent'); tp = { p1: avgColor(s.key, s.albedo), p2: avgColor(a.key, a.albedo) }; }
      const texMul = TEX_MUL[variant === 'tp' ? (w === 'rifle' ? 'tpRifle' : 'tpKnife') : w] * k;
      const mat = createSkinMaterial({ ...L, map, data, tint, scale: (L.scale ?? 8) * texMul }, variant === 'tp' ? tpU : U[slot], { base, variant, tp, name: key });
      e = { mat, map, data, users: 0 };
      mats.set(key, e);
    }
    keys?.add(key);
    return e.mat;
  }
  function swapKeys(slot, keys) {
    const old = slotKeys.get(slot) || new Set();
    for (const k of keys) if (!old.has(k)) mats.get(k).users++;
    for (const k of old) {
      if (keys.has(k)) continue;
      const e = mats.get(k); if (!e) continue;
      if (--e.users <= 0) { e.mat.dispose(); tex.release(e.map); tex.release(e.data); mats.delete(k); }
    }
    slotKeys.set(slot, keys);
  }
  function vmMaterial(slot, w, theme, mesh, orig, keys) {
    if (Array.isArray(orig)) return orig.map((o) => vmMaterial(slot, w, theme, mesh, o, keys) || o);
    if (mesh.isSkinnedMesh && w === 'BF') return boneGroups(mesh, PART_ROLES.BF_GLB).map((r) => layerMat(slot, w, theme, r, orig, keys));
    if (mesh.userData.skinGroups && w === 'BF') return mesh.userData.skinGroups.map((r) => layerMat(slot, w, theme, r, orig, keys)); // preview copy
    const role = w === 'rifle' ? PART_ROLES.rifle[orig?.userData?.skinPart] : PART_ROLES[w]?.[(orig?.name || '').replace(/\.\d+$/, '')];
    return role ? layerMat(slot, w, theme, role, orig, keys) : null;
  }

  // ---- viewmodel ----------------------------------------------------------------------------------------------
  const rifleMeshes = [];
  vm.rifle.group.traverse((o) => { if (o.isMesh && o.material?.userData?.skinPart) rifleMeshes.push(o); });
  const knifeMod = (w) => vm.knives?.module(WEAPONS.find((x) => x.key === w).knifeIdx) || null;
  const applied = {};
  const vmId = (w) => normId(tryOn[w] ?? sel[w]);
  const fl = {}; // lazily built flourish movers per weapon
  function flourishWin(w) {
    const t = getTheme(vmId(w));
    if (t.tier !== 'A') return null;
    return t.inspect?.[w]?.flourish || GENERIC_FLOURISH[w];
  }
  function knifeFlourish(w) {
    return (c) => {
      const f = flourishWin(w), kn = c.kn;
      if (w === 'BF' && fl.BF && (!f || !kn || kn.anim !== 'inspect')) { fl.BF.apply(0); return; } // put back what the roll wrote
      if (!f || !kn || kn.anim !== 'inspect') return;
      const amt = (w === 'BF' ? bump : turn)(kn.t, f.t0, f.t1);
      if (amt <= 0) { if (w === 'BF' && fl.BF) fl.BF.apply(0); return; }
      if (w === 'M9') (fl.M9 ||= knifeRollFlourish(c.bones, 'M9_BladeBase', 'M9_Tip'))(f.angle * amt);
      else if (w === 'KB') (fl.KB ||= ringSpinFlourish(c.bones))(f.angle * amt);
      else if (w === 'BF' && c.ext) (fl.BF ||= butterflyFlourish(c.ext)).apply(f.angle * amt);
    };
  }
  function applyVM(w) {
    const id = vmId(w), theme = getTheme(id), keys = new Set(), fx = themeFx(theme);
    const resolve = theme.layers ? (mesh, orig) => vmMaterial(w, w, theme, mesh, orig, keys) : null;
    if (w === 'rifle') {
      applySkin(rifleMeshes, resolve);
      vm.skin?.flashMat.color.set(fx?.flash || FLASH_DEFAULT);
    } else {
      const mod = knifeMod(w); if (!mod) return false;
      if (w === 'BF') fl.BF?.apply(0); // a roll in progress is put back before the flourish changes hands
      mod.setSkin?.(theme.layers ? { id, tier: theme.tier, material: resolve, flourish: theme.tier === 'A' ? knifeFlourish(w) : null, trail: fx?.trail ? { colors: fx.trail } : null /* recoloured, at the knife's own trail strength */ } : null);
    }
    swapKeys(w, keys); applied[w] = id; st.applies++;
    return true;
  }
  function syncVM() { for (const w of WEAPON_KEYS) if (applied[w] !== vmId(w)) applyVM(w); }
  // rifle flourish: called by viewmodel.js inside its update, before the sleeves are placed
  const rifleRoll = rifleFlourish(vm.rifle);
  if (vm.skin) vm.skin.hooks.rifle = (rifle, f) => {
    const w = flourishWin('rifle'), sn = f.sn;
    rifleRoll(w && sn?.state === 'inspect' && vm.st.weapon === 'sniper' ? w.angle * bump(sn.t + (f.tExtra || 0), w.t0, w.t1, 0.28) : 0);
  };

  // ---- third person -------------------------------------------------------------------------------------------
  function updateActor(a) {
    const W = a.char?.weaponMeshes; if (!W) return;
    const key = `${a.skinPack | 0}:${a.knife | 0}`;
    if (a._skinKey === key) return;
    a._skinKey = key;
    const s = unpackSkins(a.skinPack | 0), kw = knifeWeapon(a.knife | 0), tr = getTheme(s.rifle), tk = getTheme(s[kw]), keys = new Set();
    applySkin([W.sniper], tr.layers ? (m, o) => layerMat('tp', 'rifle', tr, 'primary', o, keys, 'tp') : null);
    applySkin([W.knife], tk.layers ? (m, o) => layerMat('tp', kw, tk, 'primary', o, keys, 'tp') : null);
    swapKeys(`tp:${a.id}`, keys); st.tpApplies++;
  }

  // ---- effects ------------------------------------------------------------------------------------------------
  const vmP = createParticles({ parent: vm.scene, max: 360, name: 'skin-vm-particles' });
  vmP.points.layers.enable(PREVIEW_LAYER);
  const worldP = createParticles({ parent: scene, max: 480, name: 'skin-world-particles' });
  // the world spirit's glowing head: a tiny normal-blended pool (same program), drawn under the additive frost
  const worldG = createParticles({ parent: scene, max: 4, name: 'skin-world-ghost', renderOrder: 5, blending: THREE.NormalBlending });
  const ghostTex = new Map(); // colours -> texture (made at the first kill of a theme, 128 px)
  function ghostFor(o) {
    const k = `${o.color}|${o.coat}|${o.eye}`;
    if (!ghostTex.has(k)) { const t = ghostTexture({ color: o.color, coat: o.coat, eye: o.ghostEye || '#0b1c2e' }); renderer.initTexture?.(t); ghostTex.set(k, t); }
    return ghostTex.get(k);
  }
  const trail = createRibbon({ parent: vm.scene, segs: 12, life: 0.12 });
  let shape = null;
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _size = new THREE.Vector2();
  const mkTarget = (slot, spiritSlot) => ({ slot, spiritSlot, meshes: [], grip: new THREE.Vector3(), tip: new THREE.Vector3(), front: new THREE.Vector3(), face: new THREE.Quaternion(), spirit: null, streams: [], sweep: null, flash: null, run: 0, runT: 0 });
  const T = { vm: mkTarget('vm', 0), pv: mkTarget('pv', 1) };
  const spirits = [];
  function surfacePoint(meshes, out) {
    for (let tries = 0; tries < 6; tries++) {
      const m = meshes[Math.floor(Math.random() * meshes.length)];
      const pos = m?.geometry?.attributes?.position; if (!pos) continue;
      const i = Math.floor(Math.random() * pos.count);
      if (m.isSkinnedMesh && m.getVertexPosition) m.getVertexPosition(i, out); else out.fromBufferAttribute(pos, i);
      return out.applyMatrix4(m.matrixWorld);
    }
    return null;
  }
  function spirit(sys, slot, o, pos, face, from, auto) {
    shape ||= huskyShape(170);
    const old = spirits.find((s) => s.sys === sys && s.slot === slot && !s.done); if (old) old.cancel();
    const sl = sys.slots[slot]; sl.pts = shape.neutral; sl.pts2 = shape.howl; sl.morph = 0; sl.live = true;
    let size = o.size || 0.25;
    if (auto) { camera.getWorldPosition(_s); size *= Math.min(1.6, Math.max(0.5, _s.distanceTo(pos) / 6)); } // world: readable near and far
    const dot = o.dot ?? (auto ? 1.8 : 1); // particle size factor (world spirits are seen from farther away)
    const sp = { sys, slot, sl, o, t: 0, pos: pos.clone(), face: face.clone(), size, rise: o.rise || 0, howling: false, done: false, auto };
    sp.center = () => _v2.copy(sp.pos).addScaledVector(UP, sp.rise * sp.t);
    sp.howl = () => { sp.howling = true; };
    sp.burst = () => {
      if (sp.done) return; sp.done = true;
      const c = sp.center();
      sys.release(slot, c, sp.size * 2.4, 0.75);
      sys.emit({ pos: c, spread: sp.size * 4, life: 0.9, size: sp.size * 0.14, size1: sp.size * 0.06, color: '#ffffff', color2: o.coat || '#7fd8ff', kind: 1, grav: sp.size * 6, drag: 0.8, jitter: sp.size * 0.25 }, 22);
      sys.emit({ pos: c, spread: sp.size * 2, life: 0.5, size: sp.size * 0.3, size1: sp.size * 0.05, color: o.color || '#ffffff', color2: o.coat || '#7fd8ff', alpha: 0.6, drag: 3, jitter: sp.size * 0.3 }, 10);
    };
    sp.cancel = () => { if (sp.done) return; sp.done = true; sys.release(slot, sp.center(), sp.size * 0.5, 0.3); };
    _m.compose(sp.pos, sp.face, _s.setScalar(sp.size)); sl.matrix.copy(_m);
    const life = auto ? (o.burstAt ?? 1.2) + 0.3 : 5;
    if (auto && o.ghost !== false) { // world: the readable head, rising with the frost and fading at the burst
      worldG.setSprite(ghostFor(o));
      worldG.emit({ pos, vel: { x: 0, y: sp.rise, z: 0 }, life: (o.burstAt ?? 1.1) + 0.35, lifeJ: 0, fadeIn: 0.3, hold: 0.74, size: size * 1.05, size1: size * 1.2, alpha: 0.9, kind: 3, color: '#ffffff' }, 1);
    }
    for (let i = 0; i < shape.n; i++) {
      const tone = shape.tone[i];
      const p0 = from ? from(_v) : _v.copy(pos).addScaledVector(UP, -sp.size * 0.6).add(_s.set((Math.random() - 0.5) * sp.size, (Math.random() - 0.5) * sp.size * 0.6, (Math.random() - 0.5) * sp.size));
      sys.emit({ pos: p0 || pos, slot, index: i, pull: 3 + Math.random() * 3, life, lifeJ: 0, fadeIn: 0.2, alpha: tone === 2 ? 1 : 0.85, size: sp.size * dot * (tone === 2 ? 0.09 : 0.055), size1: sp.size * dot * (tone === 2 ? 0.09 : 0.05), color: tone === 2 ? o.eye || '#ffffff' : tone === 1 ? o.coat || '#7fd8ff' : o.color || '#ffffff', kind: tone === 2 ? 2 : 0 }, 1);
    }
    spirits.push(sp);
    return sp;
  }
  function stepSpirits(dt) {
    for (let i = spirits.length - 1; i >= 0; i--) {
      const sp = spirits[i];
      sp.t += dt;
      if (!sp.done) {
        sp.sl.matrix.compose(sp.center(), sp.face, _s.setScalar(sp.size));
        sp.sl.morph += ((sp.howling ? 1 : 0) - sp.sl.morph) * (1 - Math.exp(-dt * 9));
        if (sp.auto) { if (!sp.howling && sp.t >= (sp.o.howlAt ?? 0.5)) sp.howl(); if (sp.t >= (sp.o.burstAt ?? 1.1)) sp.burst(); }
        if (sp.t > 6) sp.cancel();
      }
      if (sp.done) spirits.splice(i, 1);
    }
  }
  const scaled = (o) => o; // effects are authored for viewmodel distances; the preview is normalised to the same size
  function fxCtx(target) {
    const sys = vmP;
    return {
      weapon: null,
      vm: {
        emit: (o, n = 1) => sys.emit(scaled(o), n),
        along(n, o) {
          if (!target.meshes.length) return;
          const c = _s.addVectors(target.grip, target.tip).multiplyScalar(0.5);
          for (let i = 0; i < n; i++) { const p = surfacePoint(target.meshes, _v); if (p) sys.emit(o, 1, p, o.swirl ? c : null); }
        },
        stream(dur, rate, o) { if (target.streams.length < 4) target.streams.push({ t: 0, dur, rate, acc: 0, o }); },
        at: (name) => (name === 'tip' ? target.tip : name === 'grip' ? target.grip : name === 'front' ? target.front : _v.addVectors(target.grip, target.tip).multiplyScalar(0.5)),
        spirit(o) { target.spirit = spirit(sys, target.spiritSlot, o, target.front, target.face, (out) => surfacePoint(target.meshes, out), false); return target.spirit; },
        get current() { return target.spirit && !target.spirit.done ? target.spirit : null; },
      },
      world: {
        emit: (o, n = 1) => worldP.emit(o, n),
        spirit(o) { camera.getWorldQuaternion(_q); return spirit(worldP, nextWorldSlot(), o, o.pos, _q, null, true); },
      },
      sweep(dur, k = 1) { target.sweep = { t: 0, dur, k }; },
      flash(k = 1, dur = 0.4) { target.flash = { t: 0, dur, k }; },
      sound: (name, p) => playSound(name, p),
    };
  }
  let worldSlot = 0;
  const nextWorldSlot = () => (worldSlot = (worldSlot + 1) % 2);
  const ctxVM = fxCtx(T.vm), ctxPV = fxCtx(T.pv);
  const warned = new Set();
  function playSound(name, p = {}) {
    if (!name || !engine || !hasAudio) return null;
    if (!engine.has?.(SKIN_AUDIO_KEY, name)) { if (!warned.has(name)) { warned.add(name); console.warn('[skins] no sound', name); } st.missing[name] = (st.missing[name] || 0) + 1; return null; }
    st.sounds++;
    return engine.play(name, engine.now() + 0.005, { knife: SKIN_AUDIO_KEY, ...p });
  }
  function stepTarget(target, dt) {
    for (let i = target.streams.length - 1; i >= 0; i--) {
      const s = target.streams[i]; s.t += dt; s.acc += s.rate * dt;
      const n = Math.floor(s.acc); s.acc -= n;
      if (n > 0) (target === T.vm ? ctxVM : ctxPV).vm.along(n, s.o);
      if (s.t >= s.dur) target.streams.splice(i, 1);
    }
    const u = U[target.slot === 'vm' ? target.w || 'rifle' : 'pv'].skinFx.value;
    let sweep = -1, flash = 0;
    if (target.sweep) { const s = target.sweep; s.t += dt; const k = s.t / s.dur; if (k >= 1) target.sweep = null; else sweep = -0.15 + k * 1.3; }
    if (target.flash) { const f = target.flash; f.t += dt; const k = f.t / f.dur; if (k >= 1) target.flash = null; else flash = f.k * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.4); }
    target.run += (target.runT - target.run) * (1 - Math.exp(-dt * 5));
    u.set(sweep, target.run, flash, 0);
  }
  /** generic A tier (placeholder themes): draw burst, inspect beats, kill burst in the theme colours */
  function genericDraw(ctx, fx) {
    ctx.vm.stream(0.5, 50, { vel: { x: 0, y: 0.15, z: 0 }, spread: 0.05, life: 0.6, size: 0.012, size1: 0.003, color: fx.color2, color2: fx.color, kind: 2, drag: 2 });
    ctx.sweep(fx.sweep || 0.6, 1.4); ctx.sound('A:draw');
  }
  function genericInspect(w, fx) {
    const [a, b] = GENERIC_BEATS[w];
    return [[a, (ctx) => { ctx.vm.along(24, { spread: 0.15, life: 0.7, size: 0.012, size1: 0.003, color: fx.color2, color2: fx.color, kind: 2, drag: 3 }); ctx.flash(0.6, 0.4); ctx.sound('A:burst'); }],
      [b, (ctx) => { ctx.vm.emit({ pos: ctx.vm.at('front'), spread: 0.25, life: 0.8, size: 0.02, size1: 0.004, color: fx.color2, color2: fx.color, kind: 2, drag: 2.5 }, 40); ctx.flash(1, 0.7); ctx.sound('A:burst'); }]];
  }
  const genericIns = new Map();
  function inspectOf(theme, w) {
    if (theme.tier !== 'A') return null;
    if (theme.inspect?.[w]) return theme.inspect[w].events;
    const k = `${theme.id}:${w}`;
    if (!genericIns.has(k)) genericIns.set(k, genericInspect(w, themeFx(theme)));
    return genericIns.get(k);
  }
  function genericKill(theme, fx) {
    return {
      banner: { zh: theme.zh, en: theme.en, color: fx.color, emblem: (g, S) => { // a star badge in the theme colours
        g.translate(S / 2, S / 2); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? S * 0.2 : S * 0.46; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.closePath(); g.fillStyle = fx.color; g.fill(); g.lineWidth = S * 0.04; g.strokeStyle = fx.color2; g.stroke(); } },
      world(ctx, pos, dir) {
        ctx.world.emit({ pos, vel: { x: dir.x, y: 1.5, z: dir.z }, spread: 3, life: 0.9, size: 0.16, size1: 0.04, color: fx.color2, color2: fx.color, kind: 2, drag: 2.5, jitter: 0.3 }, 40);
        ctx.world.emit({ pos, vel: { x: dir.x * 2, y: 3, z: dir.z * 2 }, spread: 3.5, life: 1.1, size: 0.12, color: '#ffffff', color2: fx.color, kind: 1, grav: 9, jitter: 0.2 }, 20);
      },
      sound: 'A:kill',
    };
  }
  const killOf = (theme) => (theme.kill ? theme.kill : genericKill(theme, themeFx(theme)));

  // ---- per-frame state of the local weapon ----------------------------------------------------------------------
  const track = { drawSeq: -1, snState: '', rifleSeq: 0, inspecting: false, w: null };
  const tl = createTimeline();
  const _g = new THREE.Vector3(), _t = new THREE.Vector3();
  function held(me) {
    const knife = me.weapon === 'knife', w = knife ? knifeWeapon(me.knife | 0) : 'rifle';
    const tg = T.vm; tg.w = w;
    if (!knife) {
      tg.meshes = rifleMeshes;
      vm.rifle.group.localToWorld(_g.copy(vm.rifle.sockets.grip)); vm.rifle.muzzle.getWorldPosition(_t);
    } else {
      const mod = knifeMod(w);
      tg.meshes = mod?.knifeMeshes || [];
      const so = mod?.sockets;
      if (so?.hand) so.hand.getWorldPosition(_g); else _g.set(0, 0, 0);
      if (so?.tip) so.tip.getWorldPosition(_t); else _t.copy(_g).add(_v.set(0.05, 0.05, -0.2));
    }
    tg.grip.copy(_g); tg.tip.copy(_t);
    tg.front.set(-0.05, vm.cam.position.y + 0.05, -0.58);
    tg.face.identity();
    const u = U[w].skinOrigin.value; u.set(_g.x, _g.y, _g.z, 1 / Math.max(0.05, _g.distanceTo(_t)));
    return w;
  }
  function onDraw(w, ctx) {
    if (w !== 'pv' && !vm.st.visible) return; // lobby / dead / death cam: no draw effect or sound
    const theme = getTheme(w === 'pv' ? pv.id : vmId(w)), fx = themeFx(theme); if (!fx) return;
    st.draws++;
    if (fx.draw) fx.draw(ctx);
    else if (theme.tier === 'A') genericDraw(ctx, fx);
    else { // B: glow sweep + sparks spread over the draw (the weapon rises from below the screen), shimmer
      ctx.sweep(fx.sweep || 0.55, 1.2); ctx.vm.stream(0.45, (fx.sparks || 14) / 0.45, { vel: { x: 0, y: 0.08, z: 0 }, spread: 0.08, life: 0.5, size: 0.012, size1: 0.003, color: fx.color2, color2: fx.color, kind: 2, drag: 2.5 }); ctx.sound(fx.equipSound);
    }
    if (fx.drawSound) ctx.sound(fx.drawSound);
  }

  function update(dt, { me, actors = [] }) {
    timeU.value += dt;
    if (warm && !warm.done) stepWarm();
    syncVM();
    for (const a of actors) if (a !== me) updateActor(a);
    if (me) {
      const w = held(me), kn = me.kn, sn = me.sn, theme = getTheme(vmId(w)), fx = themeFx(theme);
      // draw
      if (me.weapon === 'knife') { if (kn.anim === 'draw' && kn.t >= 0 && kn.seq !== track.drawSeq) { track.drawSeq = kn.seq; onDraw(w, ctxVM); } }
      else if (sn.state === 'draw' && track.snState !== 'draw') onDraw('rifle', ctxVM);
      if (sn.state === 'inspect' && track.snState !== 'inspect') track.rifleSeq++;
      track.snState = sn.state;
      // special inspect (A) / run bands (B, A)
      const insT = me.weapon === 'knife' ? (kn.anim === 'inspect' ? kn.t : -1) : sn.state === 'inspect' ? sn.t : -1;
      const seq = me.weapon === 'knife' ? kn.seq : track.rifleSeq;
      const events = insT >= 0 ? inspectOf(theme, w) : null;
      if (events) { if (!track.inspecting) st.inspects++; tl.step(events, `${w}:${seq}`, insT, (fn) => { ctxVM.weapon = w; fn(ctxVM); }); }
      else { if (track.inspecting) { T.vm.spirit?.cancel(); T.vm.spirit = null; } tl.reset(); }
      track.inspecting = !!events;
      T.vm.runT = insT >= 0 && fx ? fx.inspectRun || 0 : 0;
      if (track.w !== w) { if (T.vm.spirit) { T.vm.spirit.cancel(); T.vm.spirit = null; } track.w = w; }
      // swing trail (M9 / KB, and the butterfly's own rig when its GLB is missing)
      const mod = me.weapon === 'knife' ? knifeMod(w) : null;
      const ownTrail = mod && fx?.trail && !(w === 'BF' && mod.external) && mod.sockets?.bladeBase && mod.sockets?.tip && !mod.stowed;
      if (ownTrail) {
        if (trail.theme !== theme.id) { trail.setColor(fx.trail[0], fx.trail[1], 0.6); trail.theme = theme.id; }
        mod.sockets.bladeBase.getWorldPosition(_g); mod.sockets.tip.getWorldPosition(_t); _g.lerp(_t, 0.4); // outer 60 % of the blade
        trail.update(dt, _g, _t, true);
      } else trail.update(dt, _g, _t, false);
    }
    stepTarget(T.vm, dt);
    stepSpirits(dt);
    if (pv.on) stepPreview(dt);
    // particle sizes follow the cameras
    renderer.getDrawingBufferSize(_size);
    vmP.setScale(_size.y / (2 * Math.tan((vm.cam.fov * Math.PI) / 360)));
    worldP.setScale(_size.y / (2 * Math.tan((camera.fov * Math.PI) / 360))); worldG.setScale(_size.y / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    vmP.update(dt); worldP.update(dt); worldG.update(dt);
  }

  // ---- kills, shots, swings (index.js) --------------------------------------------------------------------------
  const killFx = createKillFx(hud.root);
  /** a replicated 'hit' event with kill: world effect for everyone, banner / tint / sound for the local killer */
  function onKill(ev, a, v, isMe) {
    if (!a || !v || a === v) return;
    const w = ev.w === 'knife' ? knifeWeapon(a.knife | 0) : 'rifle';
    const id = isMe ? vmId(w) : unpackSkins(a.skinPack | 0)[w];
    const theme = getTheme(id);
    if (theme.tier !== 'A') return;
    const kill = killOf(theme), fx = themeFx(theme);
    const pos = _v.set(v.pos.x, v.pos.y + 0.95, v.pos.z);
    const dir = _v2.set(v.pos.x - a.pos.x, 0, v.pos.z - a.pos.z); if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
    try { kill.world(ctxVM_world, pos.clone(), dir.clone()); } catch (e) { console.error('[skins] kill world', theme.id, e); }
    st.kills++;
    if (isMe) {
      st.killsLocal++;
      killFx.show({ ...theme, kill }, a.streak | 0 || 1, fx.color);
      playSound(kill.sound, { streak: a.streak | 0 || 1, noDetune: true });
    }
  }
  const ctxVM_world = ctxVM; // kill.world uses ctx.world (the campus scene pool)
  /** kill-feed icon (data URL) for the local player's kill with an A-tier skin, else null */
  function feedIcon(ev, a, isMe) {
    if (!a || !isMe) return null; // the killer's own feed line only (like the banner and the edge tint)
    const theme = getTheme(vmId(ev.w === 'knife' ? knifeWeapon(a.knife | 0) : 'rifle'));
    return theme.tier === 'A' ? killFx.emblem({ ...theme, kill: killOf(theme) }, 36) : null;
  }
  function onShot() { const fx = themeFx(getTheme(vmId('rifle'))); if (fx?.shot) playSound(fx.shot); }
  function onSwing(me) { const fx = themeFx(getTheme(vmId(knifeWeapon(me.knife | 0)))); if (fx?.attack) playSound(fx.attack); }
  /** tracer colour of an actor's rifle (null: the default) */
  function tracerColor(a, isMe) { const fx = themeFx(getTheme(isMe ? vmId('rifle') : unpackSkins(a?.skinPack | 0).rifle)); return fx?.tracer || null; }

  // ---- picker panel + turntable preview -------------------------------------------------------------------------
  const pv = { on: false, w: 'rifle', id: 'default', root: new THREE.Group(), obj: null, built: null, meshes: [], cam: new THREE.PerspectiveCamera(30, 1, 0.02, 20), t: 0, demo: null };
  pv.root.position.set(0, vm.cam.position.y + 40, 0); vm.scene.add(pv.root);
  pv.cam.layers.set(PREVIEW_LAYER); pv.cam.position.set(0, pv.root.position.y + 0.06, 0.62); pv.cam.lookAt(0, pv.root.position.y, 0);
  vm.scene.traverse((o) => { if (o.isLight) o.layers.enable(PREVIEW_LAYER); });
  const swatches = new Map();
  function swatch(t) {
    if (!t.layers) return 'linear-gradient(135deg,#6d7682,#c9ced6 45%,#8a939e)';
    if (!swatches.has(t.id)) {
      const L = t.layers.primary, c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d', { willReadFrequently: true });
      try { if (typeof L.albedo === 'function') L.albedo(g, 64, (() => { let a = 7; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })()); else { g.fillStyle = L.albedo; g.fillRect(0, 0, 64, 64); } }
      catch { g.fillStyle = t.swatch || '#888'; g.fillRect(0, 0, 64, 64); }
      if (t.layers.primary.glow) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(0, 0, 64, 64); }
      swatches.set(t.id, `url(${c.toDataURL('image/png')})`);
    }
    return swatches.get(t.id);
  }
  function buildPreview(w) {
    for (const m of pv.meshes) m.removeFromParent();
    pv.meshes = []; pv.obj?.removeFromParent(); pv.obj = null; pv.built = null;
    const src = w === 'rifle' ? rifleMeshes : knifeMod(w)?.knifeMeshes || [];
    if (!src.length) return false;
    const obj = new THREE.Group(), inner = new THREE.Group(); obj.add(inner);
    src[0].updateWorldMatrix(true, false);
    const ref = w === 'rifle' ? vm.rifle.group : src[0], inv = new THREE.Matrix4().copy(ref.matrixWorld).invert();
    const box = new THREE.Box3(), b = new THREE.Box3();
    for (const s of src) {
      const m = new THREE.Mesh(s.geometry, s.userData.skinOrig ?? s.material);
      m.userData.skinOrig = s.userData.skinOrig ?? s.material;
      if (s.userData.skinGroups) m.userData.skinGroups = s.userData.skinGroups;
      if (s.isSkinnedMesh) m.matrix.identity(); else m.matrix.multiplyMatrices(inv, s.matrixWorld);
      m.matrixAutoUpdate = false; m.layers.set(PREVIEW_LAYER); m.frustumCulled = false;
      s.geometry.computeBoundingBox?.(); if (s.geometry.boundingBox) box.union(b.copy(s.geometry.boundingBox).applyMatrix4(m.matrix));
      inner.add(m); pv.meshes.push(m);
    }
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = 0.34 / Math.max(1e-4, size.x, size.y, size.z);
    inner.position.copy(c).multiplyScalar(-1);
    const ax = size.x >= size.y && size.x >= size.z ? 'x' : size.y >= size.z ? 'y' : 'z'; // long axis -> horizontal
    const spin = new THREE.Group(); spin.add(obj); obj.scale.setScalar(k);
    if (ax === 'y') obj.rotation.z = Math.PI / 2; else if (ax === 'z') obj.rotation.y = Math.PI / 2;
    pv.root.add(spin); pv.obj = spin; pv.built = w;
    src[0].getWorldScale(_s); const vmScale = _s.x;
    pv.meshes[0].updateWorldMatrix(true, false); pv.meshes[0].getWorldScale(_v);
    pvTexK[w] = vmScale / Math.max(1e-6, _v.x);
    pv.len = 0.34; return true;
  }
  function applyPreview() {
    if (!pv.on) return;
    if (pv.built !== pv.w && !buildPreview(pv.w)) return;
    const theme = getTheme(pv.id), keys = new Set();
    applySkin(pv.meshes, theme.layers ? (mesh, orig) => vmMaterial('pv', pv.w, theme, mesh, orig, keys) : null);
    swapKeys('pv', keys);
  }
  function stepPreview(dt) {
    if (!pv.obj) return;
    pv.t += dt;
    pv.obj.rotation.set(0.35, pv.t * 0.7, 0);
    if (pv.demo) { pv.demo.t += dt; pv.obj.rotation.z = pv.demo.roll ? pv.demo.roll(pv.demo.t) : 0; if (pv.demo.t > 3.2) pv.demo = null; }
    const tg = T.pv; tg.w = 'pv';
    tg.meshes = pv.meshes;
    pv.root.updateMatrixWorld(true);
    const r = pv.root.position;
    tg.grip.set(-0.17, 0, 0).applyMatrix4(pv.obj.matrixWorld); tg.tip.set(0.17, 0, 0).applyMatrix4(pv.obj.matrixWorld);
    tg.front.set(r.x, r.y + 0.03, r.z + 0.12); pv.cam.getWorldQuaternion(tg.face);
    U.pv.skinOrigin.value.set(tg.grip.x, tg.grip.y, tg.grip.z, 1 / 0.34);
    if (pv.demo?.events) for (const ev of pv.demo.events) if (!ev.done && pv.demo.t >= ev[0]) { ev.done = true; ev[1](ctxPV); }
    stepTarget(T.pv, dt);
  }
  function demo(w, id) {
    if (!pv.on) return;
    const theme = getTheme(id), fx = themeFx(theme); if (!fx) return;
    onDrawPreview(theme);
    const ev = theme.tier === 'A' ? (theme.inspect?.[w]?.events || inspectOf(theme, w)) : null;
    const f = theme.tier === 'A' ? theme.inspect?.[w]?.flourish || GENERIC_FLOURISH[w] : null;
    pv.demo = { t: -0.6, events: ev ? ev.map((e) => [e[0] + 0.6, e[1]]) : null, roll: f ? (t) => (w === 'M9' || w === 'KB' ? f.angle * turn(t - 0.6, f.t0, f.t1) : f.angle * bump(t - 0.6, f.t0, f.t1)) : null };
    T.pv.runT = fx.inspectRun || 0; setTimeout(() => { T.pv.runT = 0; }, 3000);
  }
  function onDrawPreview(theme) { const keep = pv.id; pv.id = theme.id; onDraw('pv', ctxPV); pv.id = keep; }
  const panel = createSkinPanel({
    root: hud.root,
    get: (w) => sel[w],
    equip(w, id) { set(w, id); },
    preview(w, id) { pv.w = w; pv.id = normId(id); applyPreview(); },
    demo,
    swatch,
    tabFor: () => (vm.st.weapon === 'knife' ? knifeWeapon(vm.st.knifeIdx | 0) : 'rifle'),
    onOpen() { pv.on = true; applyPreview(); },
    onClose() { pv.on = false; pv.demo = null; T.pv.spirit?.cancel(); for (const m of pv.meshes) m.removeFromParent(); pv.meshes = []; pv.obj?.removeFromParent(); pv.obj = null; pv.built = null; swapKeys('pv', new Set()); },
    canLock, lock, isBlocked,
  });
  const _vp = new THREE.Vector4(), _sc = new THREE.Vector4(), _cc = new THREE.Color();
  let g2d = null;
  /** draw the turntable with the game's renderer into the canvas region under the panel's frame (called right after
   *  the viewmodel pass), then copy that region into the panel's own canvas (same frame: the drawing buffer is valid) */
  function renderPreview(r) {
    if (!pv.on || !pv.obj) return;
    const rect = panel.viewRect(), cr = r.domElement.getBoundingClientRect();
    if (!rect || rect.width < 8 || rect.height < 8) return;
    if (rect.right <= cr.left || rect.bottom <= cr.top || rect.left >= cr.right || rect.top >= cr.bottom) return; // off the canvas (a partly hidden frame is clipped)
    const pr = r.getPixelRatio(), x = rect.left - cr.left, y = cr.bottom - rect.bottom, w = rect.width, h = rect.height;
    const cv = panel.canvas, cw = Math.max(2, Math.round(w * pr)), ch = Math.max(2, Math.round(h * pr));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix();
    r.getViewport(_vp); r.getScissor(_sc); const sct = r.getScissorTest(), ac = r.autoClear, tm = r.toneMapping, te = r.toneMappingExposure, ca = r.getClearAlpha(); r.getClearColor(_cc);
    try {
      r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true);
      r.setClearColor(0x12151d, 1); r.clear(true, true, false);
      r.autoClear = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
      vmP.setScale((h * pr) / (2 * Math.tan((pv.cam.fov * Math.PI) / 360))); // particle px for this camera / viewport
      r.render(vm.scene, pv.cam);
      g2d ||= cv.getContext('2d');
      g2d.drawImage(r.domElement, Math.round(x * pr), Math.round((rect.top - cr.top) * pr), cw, ch, 0, 0, cw, ch);
    } finally {
      r.setViewport(_vp); r.setScissor(_sc); r.setScissorTest(sct); r.autoClear = ac; r.toneMapping = tm; r.toneMappingExposure = te; r.setClearColor(_cc, ca);
    }
  }

  // ---- selection / compile / stats ------------------------------------------------------------------------------
  function set(w, id) {
    if (!WEAPON_KEYS.includes(w)) return null;
    sel[w] = normId(id); delete tryOn[w]; saveSelection(w, sel[w]); syncVM(); onEquip(packSkins(sel)); panel.refresh();
    return sel[w];
  }
  /** compile every skin program variant now (viewmodel: flat / smooth-skinned; preview copies), so no skin ever
   *  compiles on selection or draw. "Keeper" materials (no painted textures) stay alive for the session: three drops a
   *  program when its last material is disposed, and skin switches dispose materials. */
  const keepers = new Map(); // variant + base flags -> material
  function keeper(variant, base) {
    const k = `${variant}:${base?.flatShading ? 1 : 0}:${base?.side ?? 0}`;
    if (!keepers.has(k)) keepers.set(k, createSkinMaterial({ map: tex.white, data: tex.none, scale: 8 }, variant === 'tp' ? tpU : U.rifle, { base, variant, name: `keeper-${k}` }));
    return keepers.get(k);
  }
  const keep = (o) => (Array.isArray(o) ? o.map((x) => keeper('vm', x)) : keeper('vm', o));
  function compile() {
    const t0 = performance.now(), undo = [], tmps = [];
    const swap = (m) => { undo.push([m, m.material]); m.material = keep(m.userData.skinOrig ?? m.material); };
    if (rifleMeshes[0]) swap(rifleMeshes[0]);
    for (const w of ['M9', 'BF', 'KB']) for (const m of knifeMod(w)?.knifeMeshes || []) swap(m);
    // the turntable draws un-skinned copies: the butterfly GLB (the one skinned knife mesh) needs those variants too,
    // with the skin and with its own material (default look). Same lights as the preview camera (layer 5 enabled).
    const bfGlb = (knifeMod('BF')?.knifeMeshes || []).find((m) => m.isSkinnedMesh);
    if (bfGlb) {
      const o = bfGlb.userData.skinOrig ?? bfGlb.material;
      for (const mat of [keep(o), o]) { const t = new THREE.Mesh(bfGlb.geometry, mat); t.layers.set(PREVIEW_LAYER); t.frustumCulled = false; pv.root.add(t); tmps.push(t); }
    }
    try { vm.compile(renderer); } finally {
      for (let i = undo.length - 1; i >= 0; i--) undo[i][0].material = undo[i][1];
      for (const t of tmps) t.removeFromParent();
    }
    st.compileMs = +(st.compileMs + performance.now() - t0).toFixed(1);
    for (const w of WEAPON_KEYS) applied[w] = null; // re-apply (knife modules may have arrived since)
    return st.compileMs;
  }
  /** third-person variant: drawn once, tiny, in the campus frame (same render target / tone mapping state as the real
   *  draws), for `frames` frames at mode entry. geo: a third-person weapon geometry, base: its material */
  let warm = null;
  function warmTP(geo, base, frames = 3) {
    if (warm || !geo) return;
    const m = new THREE.Mesh(geo, keeper('tp', base)); m.scale.setScalar(1e-3); m.frustumCulled = false; m.name = 'skin-tp-warmup';
    scene.add(m); warm = { m, n: frames };
  }
  function stepWarm() {
    if (!warm) return;
    camera.getWorldDirection(_v); warm.m.position.copy(camera.position).addScaledVector(_v, 0.5);
    if (warm.n === 3) worldP.emit({ pos: warm.m.position, life: 0.2, lifeJ: 0, size: 0.001, alpha: 0 }, 1); // the world particles' program, same frame state
    if (--warm.n < 0) { warm.m.removeFromParent(); st.warmed = true; warm = { done: true }; }
  }
  function stats() {
    const drawCalls = vmP.stats().drawCalls + worldP.stats().drawCalls + worldG.stats().drawCalls + (trail.mesh.visible ? 1 : 0);
    return { ...st, selection: { ...sel }, tryOn: { ...tryOn }, applied: { ...applied }, materials: mats.size, textures: tex.stats(), effectDrawCalls: drawCalls, particles: { vm: vmP.stats(), world: worldP.stats(), ghost: worldG.stats() }, spirits: spirits.length, trail: trail.mesh.visible, kill: killFx.stats(), panel: { open: panel.open, tab: panel.tab }, audio: hasAudio };
  }

  const api = {
    sel, panel, update, updateActor, onKill, feedIcon, onShot, onSwing, tracerColor, renderPreview, compile, warmTP, stats, set,
    /** my selection as the network code */
    get pack() { return packSkins(sel); },
    randomPack: (rand) => packSkins(randomSelection(rand)),
    /** forget an actor (left the match): its third-person materials are released */
    forget(a) { swapKeys(`tp:${a.id}`, new Set()); a._skinKey = null; },
    /** window.__sniper.skins */
    test: {
      list: (w) => THEMES.map((t) => ({ id: t.id, tier: t.tier, zh: t.zh, en: t.en, wip: !!t.wip, fx: !!themeFx(t), inspect: t.tier === 'A', kill: t.tier === 'A', weapon: w || null })),
      get: (w) => (w ? { equipped: sel[w], shown: vmId(w) } : { ...sel }),
      set: (w, id) => set(w, id),
      /** show a look on the local viewmodel without saving / sending it (id null: back to the equipped one); also the
       *  panel's turntable when it is open */
      preview(w, id) { if (id == null) delete tryOn[w]; else tryOn[w] = normId(id); syncVM(); if (panel.open) { pv.w = w; pv.id = normId(id ?? sel[w]); applyPreview(); } return vmId(w); },
      stats,
      demo: (w, id) => demo(w, id),
      kill: (ev, a, v, isMe) => onKill(ev, a, v, isMe),
      /** the picker: open on a weapon tab / close; turntable angle (radians, for stills) */
      panel: (on = true, w = null) => panel.toggle(on, false, w),
      turntable(angle) { pv.t = angle / 0.7; },
      /** network code of a selection { rifle, M9, BF, KB } (bots / peers: a.skinPack) */
      pack: (s) => packSkins(s || sel),
    },
    dispose() {
      panel.dispose(); killFx.dispose();
      for (const w of WEAPON_KEYS) { tryOn[w] = 'default'; }
      try { syncVM(); } catch { /* the viewmodel may be gone */ }
      if (vm.skin) vm.skin.hooks.rifle = null;
      vmP.dispose(); worldP.dispose(); worldG.dispose(); trail.dispose(); pv.root.removeFromParent();
      for (const t of ghostTex.values()) t.dispose();
      if (warm?.m) warm.m.removeFromParent();
      for (const e of mats.values()) e.mat.dispose();
      for (const m of keepers.values()) m.dispose();
      mats.clear(); tex.dispose();
    },
  };
  return api;
}
