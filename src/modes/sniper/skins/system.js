// 狙击对局 Sniper Duel — 皮肤 Skins: the runtime (index.js creates one per mode entry).
//
//   selection   sel[w] (localStorage / URL), tryOn[w] (test hook preview: viewmodel only, not saved / sent)
//   viewmodel   skin materials on the rifle (weapons/sniper.js part tags) and the knife modules (contract setSkin)
//   third person actors' weapons (characters.js skinPart attribute): base finish + B / A glow, from a.skinPack
//   effects     draw (B sweep + sparks, A theme draw), swing trail (inside attack windows only, blade-wide), tracer /
//               muzzle tint, A special inspect timeline + flourish, A kill effect (world, everyone) + banner / edge tint /
//               streak sound (killer only), optional A attack / shot effects
//   engine      (ENGINE_NOTES.md) material timelines on the held weapon (dissolve / heat / scan / glitch), surface
//               emission + anchors (particles stuck to / homing onto the animated weapon), bolts and rings (one lines
//               mesh per space, the swing trail included), a sprite atlas (glyphs + theme sprites), per-theme spirit
//               shapes, ctx.after sequencing, ground bounce for world particles
//   panel       the picker (B) with a turntable preview (rendered after the viewmodel pass, copied into the panel)
// All effects together draw at most 4 calls: viewmodel particles, viewmodel lines, world particles, world lines.
// Default look = the original materials, nothing added (no uniforms, no draws, no textures).
import * as THREE from 'three';
import { THEMES, WEAPONS, WEAPON_KEYS, PART_ROLES, TEX_MUL, getTheme, normId, themeFx, resolveLayer, loadSelection, saveSelection, packSkins, unpackSkins, randomSelection, knifeWeapon } from './registry.js';
import { createTextureCache } from './textures.js';
import { createSkinMaterial, createSharedUniforms, resetFx } from './material.js';
import { applySkin, boneGroups } from './apply.js';
import { createParticles, createLines, createAtlas, huskyShape, shapeFromDrawing, drawGhost, drawHusky } from './effects.js';
import { registerSkinAudio, SKIN_AUDIO_KEY } from './sound.js';
import { createTimeline, bump, turn, rifleFlourish, knifeRollFlourish, ringSpinFlourish, butterflyFlourish } from './inspect.js';
import { createKillFx } from './killfx.js';
import { createSkinPanel } from './panel.js';
import { clipName, hitTime } from '../knife-anim.js';

const PREVIEW_LAYER = 5;
const FLASH_DEFAULT = 0xffd27a;
const UP = new THREE.Vector3(0, 1, 0), X1 = new THREE.Vector3(1, 0, 0);
/** flourish windows of the generic A-tier inspect (themes without their own timeline) */
const GENERIC_FLOURISH = { rifle: { t0: 0.5, t1: 1.55, angle: 0.75 }, M9: { t0: 1.75, t1: 2.45, angle: Math.PI * 2 }, BF: { t0: 1.95, t1: 2.45, angle: 0.8 }, KB: { t0: 0.8, t1: 1.6, angle: Math.PI * 2 } };
const GENERIC_BEATS = { rifle: [0.1, 1.0], M9: [0.15, 1.6], BF: [0.1, 1.3], KB: [0.15, 1.6] };
/** follow points of the viewmodel particles (frames 0-3; the turntable uses 4-7) */
const FOLLOW = { grip: 0, tip: 1, mid: 2, front: 3 };
const FX_FADE = 0.12; // s: material effects fade out when their phase (inspect) ends early
const NOOP = { cancel() {}, get alive() { return false; } };
const PATTERN = { noise: 0, voxel: 1, stars: 2 };
const DEFAULT_KEYS = { dissolve: [[0, 1], [0.5, 0]], heat: [[0, 0], [0.6, 1], [1.2, 0]], scan: [[0, -0.1], [0.6, 1.1]], glitch: [[0, 1], [0.25, 0]] };
/** a standing body for world.body(): capsules [x0, y0, x1, y1, radius, weight] (m at 1.8 m height; x right, y up) */
const BODY = [[-0.1, 0.06, -0.09, 0.86, 0.07, 0.15], [0.1, 0.06, 0.09, 0.86, 0.07, 0.15], [0, 0.92, 0, 1.42, 0.15, 0.3], [-0.23, 1.4, -0.27, 0.82, 0.05, 0.09], [0.23, 1.4, 0.27, 0.82, 0.05, 0.09], [0, 1.6, 0, 1.66, 0.11, 0.22]];
const BODY_W = BODY.reduce((a, b) => a + b[5], 0);

export function createSkinSystem({ renderer, vm, audio, scene, camera, hud, q, canLock = () => false, lock = () => {}, isBlocked = () => false, onEquip = () => {}, ground = null }) {
  const sel = loadSelection(q), tryOn = {};
  const tex = createTextureCache(renderer);
  const timeU = { value: 0 }; // third person + keepers; each weapon and the turntable have their own glow clock
  const U = {};
  for (const k of [...WEAPON_KEYS, 'pv']) U[k] = createSharedUniforms(); // (fx.inspectPulse speeds a weapon's clock up)
  const tpU = createSharedUniforms(); tpU.skinTime = timeU; // third person: the extension effects stay at rest
  const mats = new Map();     // material key -> { mat, map, data, users }
  const slotKeys = new Map(); // slot (weapon / 'pv' / 'tp:<actor>') -> Set of material keys
  const st = { applies: 0, tpApplies: 0, compileMs: 0, draws: 0, inspects: 0, kills: 0, killsLocal: 0, sounds: 0, missing: {}, fx: {}, attacks: 0, shots: 0 };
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
      // baseScale: the theme's own tiles / m (space / flow lengths are authored at knife scale, see material.js)
      const mat = createSkinMaterial({ ...L, map, data, tint, scale: (L.scale ?? 8) * texMul, baseScale: L.scale ?? 8 }, variant === 'tp' ? tpU : U[slot], { base, variant, tp, name: key });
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
  const isSkinMat = (m) => (Array.isArray(m) ? m.some((x) => x?.userData?.skinUniforms) : !!m?.userData?.skinUniforms);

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
  // the swing trail's attack windows (light: the slash up to just after the hit; heavy: around the hit), 0..1 with
  // short ramps; draw spins and inspect flips are outside every window
  const track = { drawSeq: -1, snState: '', rifleSeq: 0, inspecting: false, w: null, kn: null };
  function attackGate(kn) {
    if (!kn || !(kn.t >= 0) || (kn.anim !== 'light1' && kn.anim !== 'light2' && kn.anim !== 'heavy')) return 0;
    const heavy = kn.anim === 'heavy', hit = hitTime(clipName(kn.idx | 0, kn.anim, kn.variant)) || (heavy ? 0.34 : 0.1);
    const a = heavy ? hit - 0.18 : Math.max(0, hit - 0.1), b = hit + (heavy ? 0.16 : 0.14), e = 0.035;
    if (kn.t < a || kn.t > b) return 0;
    return Math.max(0, Math.min(1, a <= 0 ? 1 : (kn.t - a) / e, (b - kn.t) / e));
  }
  const trailGate = () => attackGate(track.kn);
  function applyVM(w) {
    const id = vmId(w), theme = getTheme(id), keys = new Set(), fx = themeFx(theme);
    const resolve = theme.layers ? (mesh, orig) => vmMaterial(w, w, theme, mesh, orig, keys) : null;
    if (w === 'rifle') {
      applySkin(rifleMeshes, resolve);
      vm.skin?.flashMat.color.set(fx?.flash || FLASH_DEFAULT);
    } else {
      const mod = knifeMod(w); if (!mod) return false;
      if (w === 'BF') fl.BF?.apply(0); // a roll in progress is put back before the flourish changes hands
      // trail: recoloured at the knife's own strength, inside attack windows only (gate; the GLB's own speed trails keep
      // their look outside them)
      mod.setSkin?.(theme.layers ? { id, tier: theme.tier, material: resolve, flourish: theme.tier === 'A' ? knifeFlourish(w) : null, trail: fx?.trail ? { colors: fx.trail, gate: trailGate, inner: fx.trailInner ?? null } : null } : null);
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

  // ---- effect pools: 2 particle pools + 2 lines meshes (<= 4 draw calls), one sprite atlas ----------------------
  const atlas = createAtlas({ renderer });
  const vmP = createParticles({ parent: vm.scene, max: 400, name: 'skin-vm-particles', normalSlots: 48, sprite: atlas.texture });
  vmP.points.layers.enable(PREVIEW_LAYER);
  const worldP = createParticles({ parent: scene, max: 520, name: 'skin-world-particles', normalSlots: 48, sprite: atlas.texture, groundAt: ground });
  const px = { vm: 800, world: 800 }; // pixels per radian (focal length in px) of the two cameras
  const vmL = createLines({ parent: vm.scene, name: 'skin-vm-lines', cam: vm.cam, pxPerRad: () => px.vm });
  vmL.mesh.layers.enable(PREVIEW_LAYER);
  const worldL = createLines({ parent: scene, name: 'skin-world-lines', cam: camera, pxPerRad: () => px.world });
  const trail = vmL.trail;
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _size = new THREE.Vector2();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _d = new THREE.Vector3(), _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _col = new THREE.Color();
  const OV = { follow: -1, normal: false, kind: -1, cell: -1, lifeK: 1 };
  function ov(follow = -1, normal = false, kind = -1, cell = -1, lifeK = 1) { OV.follow = follow; OV.normal = normal; OV.kind = kind; OV.cell = cell; OV.lifeK = lifeK; return OV; }
  const ANCH = { obj: null, x: 0, y: 0, z: 0, mode: 1, arrive: 0.6 };

  // ---- targets: the held weapon (vm) and the turntable copy (pv) ---------------------------------------------------
  function mkTarget(slot, spiritSlot, fb, cam) {
    // g0: where the weapon axis starts (u 0). It is the grip, except on the karambit: there the grip stays the hand and
    // g0 is a point carried by the knife (kbGrip), the same point in the idle hold
    const tg = { slot, spiritSlot, fb, cam, w: null, meshes: [], grip: new THREE.Vector3(), g0: new THREE.Vector3(), tip: new THREE.Vector3(), mid: new THREE.Vector3(), front: new THREE.Vector3(), face: new THREE.Quaternion(), spirit: null, streams: [], sweep: null, flash: null, run: 0, runT: 0, u0: -0.3, u1: 1.02 };
    tg.fn = { grip: (out) => out.copy(tg.grip), tip: (out) => out.copy(tg.tip), mid: (out) => out.copy(tg.mid), front: (out) => out.copy(tg.front), axis: (out) => out.subVectors(tg.tip, tg.g0) };
    return tg;
  }
  const T = { vm: mkTarget('vm', 0, 0, vm.cam), pv: mkTarget('pv', 1, 4, null) };
  const uKey = (tg) => (tg.slot === 'pv' ? 'pv' : tg.w);
  const followIdx = (tg, f) => { const i = typeof f === 'string' ? FOLLOW[f] : typeof f === 'number' ? f : undefined; return i == null || i < 0 ? -1 : (i & 3) + tg.fb; };
  function setAxis(u, tg) { // skinOrigin (axis origin g0, 1 / length) + skinAxis (g0 -> tip / length^2, u of the back end), u of the front end
    _d.subVectors(tg.tip, tg.g0); const L2 = Math.max(1e-4, _d.lengthSq());
    u.skinOrigin.value.set(tg.g0.x, tg.g0.y, tg.g0.z, 1 / Math.sqrt(L2));
    u.skinAxis.value.set(_d.x / L2, _d.y / L2, _d.z / L2, tg.u0);
    u.skinFxB.value.z = tg.u1;
  }
  const uOf = (tg, p) => { _d.subVectors(tg.tip, tg.g0); return _v3.subVectors(p, tg.g0).dot(_d) / Math.max(1e-6, _d.lengthSq()); };

  // ---- surface sampling: area-weighted random points on the weapon, as anchors (mesh-local, or bone-local for a
  //      skinned part: its dominant bone) so particles / bolt ends can ride on the animated weapon --------------------
  const geoInfo = new WeakMap(), meshSets = new WeakMap(), toBoneM = new WeakMap();
  function triInfo(geo) {
    let e = geoInfo.get(geo); if (e) return e;
    const pos = geo.attributes.position, idx = geo.index, n = Math.floor((idx ? idx.count : pos.count) / 3);
    const cdf = new Float32Array(Math.max(1, n)); let acc = 0;
    for (let t = 0; t < n; t++) {
      const ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      _a.fromBufferAttribute(pos, ia); _b.fromBufferAttribute(pos, ib).sub(_a); _c.fromBufferAttribute(pos, ic).sub(_a);
      acc += _n.crossVectors(_b, _c).length() * 0.5; cdf[t] = acc;
    }
    e = { cdf, total: acc, n, idx, pos };
    geoInfo.set(geo, e);
    return e;
  }
  function meshSet(meshes) {
    let e = meshSets.get(meshes);
    if (e && e.n === meshes.length) return e;
    const list = [], cdf = []; let acc = 0;
    for (const m of meshes) {
      if (!m?.geometry?.attributes?.position) continue;
      const info = triInfo(m.geometry); if (!info.total) continue;
      m.updateWorldMatrix(true, false); m.getWorldScale(_s);
      acc += info.total * (m.isSkinnedMesh ? 1 : Math.abs(_s.x * _s.y)); list.push({ m, info }); cdf.push(acc);
    }
    e = { n: meshes.length, list, cdf, total: acc };
    meshSets.set(meshes, e);
    return e;
  }
  function toBone(m, j) {
    let arr = toBoneM.get(m); if (!arr) toBoneM.set(m, (arr = []));
    return (arr[j] ||= new THREE.Matrix4().copy(m.skeleton.boneInverses[j]).multiply(m.bindMatrix));
  }
  function dominantBone(m, i) {
    const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight; if (!si || !sw) return 0;
    let best = 0, j = 0; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > best) { best = w; j = si.getComponent(i, c); } }
    return j;
  }
  const SP = { obj: null, x: 0, y: 0, z: 0, p: new THREE.Vector3(), n: new THREE.Vector3(), u: 0, miss: 0 };
  const SPB = { obj: null, x: 0, y: 0, z: 0, p: new THREE.Vector3(), n: new THREE.Vector3(), u: 0, d: Infinity }; // closest miss
  /** a random point on the target's surface (area-weighted; band [u0, u1]: only where the weapon axis coordinate is
   *  inside it; a thin part such as the barrel may need many tries: after 48 misses the closest one is used).
   *  Returns the shared SP { obj, x, y, z (anchor), p (world), n (world normal), u } or null */
  function sampleSurface(tg, band = null) {
    const set = meshSet(tg.meshes); if (!set.total) return null;
    const tries = band ? 48 : 1;
    SPB.d = Infinity;
    for (let k = 0; k < tries; k++) {
      let r = Math.random() * set.total, mi = 0; while (mi < set.list.length - 1 && r > set.cdf[mi]) mi++;
      const { m, info } = set.list[mi];
      const rr = Math.random() * info.total; let lo = 0, hi = info.n - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (info.cdf[md] < rr) lo = md + 1; else hi = md; }
      const ia = info.idx ? info.idx.getX(lo * 3) : lo * 3, ib = info.idx ? info.idx.getX(lo * 3 + 1) : lo * 3 + 1, ic = info.idx ? info.idx.getX(lo * 3 + 2) : lo * 3 + 2;
      _a.fromBufferAttribute(info.pos, ia); _b.fromBufferAttribute(info.pos, ib).sub(_a); _c.fromBufferAttribute(info.pos, ic).sub(_a);
      _n.crossVectors(_b, _c).normalize();
      let r1 = Math.random(), r2 = Math.random(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
      _a.addScaledVector(_b, r1).addScaledVector(_c, r2);
      if (m.isSkinnedMesh && m.skeleton) { const j = dominantBone(m, ia), tb = toBone(m, j); _a.applyMatrix4(tb); _n.transformDirection(tb); SP.obj = m.skeleton.bones[j] || m; }
      else SP.obj = m;
      SP.x = _a.x; SP.y = _a.y; SP.z = _a.z;
      SP.p.copy(_a).applyMatrix4(SP.obj.matrixWorld); SP.n.copy(_n).transformDirection(SP.obj.matrixWorld);
      SP.u = uOf(tg, SP.p);
      if (!band || (SP.u >= band[0] && SP.u <= band[1])) { SP.miss = 0; return SP; }
      const d = SP.u < band[0] ? band[0] - SP.u : SP.u - band[1];
      if (d < SPB.d) { SPB.d = d; SPB.obj = SP.obj; SPB.x = SP.x; SPB.y = SP.y; SPB.z = SP.z; SPB.p.copy(SP.p); SPB.n.copy(SP.n); SPB.u = SP.u; }
    }
    SP.obj = SPB.obj; SP.x = SPB.x; SP.y = SPB.y; SP.z = SPB.z; SP.p.copy(SPB.p); SP.n.copy(SPB.n); SP.u = SPB.u; SP.miss = SPB.d;
    return SP;
  }
  // pooled point functions (bolt ends / paths, ring centres): anchors on an object, fixed world points, axis points
  const ANC = Array.from({ length: 96 }, () => { const a = { obj: null, x: 0, y: 0, z: 0 }; a.fn = (out) => (a.obj ? out.set(a.x, a.y, a.z).applyMatrix4(a.obj.matrixWorld) : out.set(a.x, a.y, a.z)); return a; });
  let ancI = 0;
  function anchorFn(obj, x, y, z) { const a = ANC[(ancI = (ancI + 1) % ANC.length)]; a.obj = obj; a.x = x; a.y = y; a.z = z; return a.fn; }
  const AX = Array.from({ length: 48 }, () => { const a = { tg: null, u: 0 }; a.fn = (out) => out.lerpVectors(a.tg.g0, a.tg.tip, a.u); return a; });
  let axI = 0;
  function axisFn(tg, u) { const a = AX[(axI = (axI + 1) % AX.length)]; a.tg = tg; a.u = u; return a.fn; }
  const PATHS = Array.from({ length: 32 }, () => []);
  let pathI = 0;
  const nextPath = () => { const p = PATHS[(pathI = (pathI + 1) % PATHS.length)]; p.length = 0; return p; };
  /** a point spec -> Vector3 (copied) or fn(out): 'grip' | 'tip' | 'mid' | 'front' | u (number, on the axis) |
   *  { u, surface, band } (a surface point near u) | { obj, x, y, z } (an anchor) | Vector3 | { x, y, z } | fn */
  function pointOf(tg, x) {
    if (x == null) return null;
    if (typeof x === 'string') return tg.fn[x] || tg.fn.mid;
    if (typeof x === 'number') return axisFn(tg, x);
    if (typeof x === 'function' || x.isVector3) return x;
    if (x.obj) return anchorFn(x.obj, x.x || 0, x.y || 0, x.z || 0);
    if (x.u != null) {
      if (x.surface !== false && tg.meshes.length) { const bw = x.band ?? 0.06, sp = sampleSurface(tg, [x.u - bw, x.u + bw]); if (sp && sp.miss <= bw) return anchorFn(sp.obj, sp.x, sp.y, sp.z); }
      return axisFn(tg, x.u);
    }
    if (typeof x.x === 'number') return anchorFn(null, x.x, x.y || 0, x.z || 0); // a plain { x, y, z }: that point
    return null;
  }
  /** n points from u0 to u1 along the weapon (surface anchors near each u, or the axis) */
  function weaponPath(tg, u0, u1, n, surface) {
    const arr = nextPath(), bw = (Math.abs(u1 - u0) / Math.max(1, n - 1)) * 0.5;
    for (let i = 0; i < n; i++) {
      const u = u0 + ((u1 - u0) * i) / (n - 1);
      let f = null;
      if (surface && tg.meshes.length) { const sp = sampleSurface(tg, [u - bw, u + bw]); if (sp && sp.miss <= bw) f = anchorFn(sp.obj, sp.x, sp.y, sp.z); } // else the axis point
      arr.push(f || axisFn(tg, u));
    }
    return arr;
  }
  function pathOf(tg, list) {
    const arr = nextPath();
    for (const x of list.slice(0, 12)) { const p = pointOf(tg, x); if (!p) continue; arr.push(p.isVector3 ? anchorFn(null, p.x, p.y, p.z) : p); }
    return arr.length >= 2 ? arr : null;
  }
  // rings that follow the weapon: centre at u = at, axis = the weapon axis tilted by `tilt`, precessing
  const FREC = Array.from({ length: 24 }, () => {
    const r = { tg: null, at: 0.5, tilt: 0, precess: 0, ph: 0 };
    r.center = (out) => out.lerpVectors(r.tg.g0, r.tg.tip, r.at);
    r.axis = (out, t) => {
      out.subVectors(r.tg.tip, r.tg.g0).normalize();
      if (!r.tilt) return out;
      _fa.crossVectors(out, Math.abs(out.y) < 0.95 ? UP : X1).normalize(); _fb.crossVectors(out, _fa);
      const ph = r.ph + r.precess * t, k = Math.tan(r.tilt);
      return out.addScaledVector(_fa, Math.cos(ph) * k).addScaledVector(_fb, Math.sin(ph) * k);
    };
    return r;
  });
  let frI = 0;
  const B = {}, R = {}; // scratch option objects (the lines module copies what it keeps)
  function boltOpts(o, d) {
    B.life = o.life ?? d.life; B.segs = o.segs; B.jag = o.jag ?? d.jag; B.width = o.width ?? d.width; B.minPx = o.minPx ?? d.minPx;
    B.color = o.color ?? '#ffffff'; B.color2 = o.color2 ?? o.color ?? '#9fd0ff'; B.k = (o.k ?? 1) * (o.alpha ?? 1); B.flicker = o.flicker ?? d.flicker;
    B.fork = o.fork ?? d.fork; B.forkLen = o.forkLen ?? d.forkLen; B.grow = o.grow ?? 0; B.normal = o.normal || null; B.attack = o.attack ?? 0.02; B.fade = o.fade ?? 1.5;
    B.from = B.to = B.path = null; B.cam = null;
    return B;
  }
  function ringOpts(o, d) {
    R.radius = o.radius ?? o.r0 ?? d.radius; R.radius1 = o.radius1 ?? o.r1 ?? R.radius; R.width = o.width ?? d.width; R.width1 = o.width1 ?? R.width;
    R.color = o.color ?? '#ffffff'; R.color2 = o.color2 ?? R.color; R.k = (o.k ?? 1) * (o.alpha ?? 1); R.life = o.life ?? d.life;
    R.segs = o.segs ?? d.segs; R.dash = o.dash ?? o.segments ?? 0; R.spin = o.spin ?? 0; R.ease = o.ease ?? 1; R.fadeIn = o.fadeIn ?? 0.05;
    R.minPx = o.minPx ?? d.minPx; R.tilt = o.tilt ?? 0; R.fill = !!o.fill; R.phase = o.phase; R.center = null; R.axis = null; R.cam = null;
    return R;
  }
  const VM_BOLT = { life: 0.25, jag: 0.16, width: 0.0022, minPx: 0, flicker: 0.05, fork: 0.3, forkLen: 0.06 };
  const W_BOLT = { life: 0.35, jag: 0.12, width: 0.05, minPx: 1.6, flicker: 0.045, fork: 0.5, forkLen: 4 };
  const VM_RING = { radius: 0.05, width: 0.004, life: 0.6, segs: 48, minPx: 0 };
  const W_RING = { radius: 0.3, width: 0.08, life: 0.8, segs: 56, minPx: 1 };

  // ---- spirits (per-theme silhouettes; the world head sprite lives in the atlas, so several themes can play at once)
  const shapes = new Map();
  function shapeOf(s) {
    const key = s?.key || 'husky';
    let sh = shapes.get(key);
    if (!sh) { sh = s?.draw ? shapeFromDrawing(s.draw, s.n || 170, s.seed || 7, s.pose2 || null) : huskyShape(170); shapes.set(key, sh); }
    return sh;
  }
  function ghostCell(o) {
    const s = o.shape, cols = { color: o.color || '#e6fbff', coat: o.coat || '#5fd0ff', eye: o.ghostEye || '#0b1c2e' };
    return atlas.cell(`ghost:${s?.key || 'husky'}:${cols.color}|${cols.coat}|${cols.eye}`, (g, S) => drawGhost(g, S, s?.draw || drawHusky, cols));
  }
  const spirits = [];
  function spirit(sys, slot, o, pos, face, from, auto) {
    const shape = shapeOf(o.shape);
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
    if (auto && o.ghost !== false) // world: the readable head, rising with the frost and fading at the burst (normal blending)
      sys.emit({ pos, vel: { x: 0, y: sp.rise, z: 0 }, life: (o.burstAt ?? 1.1) + 0.35, lifeJ: 0, fadeIn: 0.3, hold: 0.74, size: size * 1.05, size1: size * 1.2, alpha: 0.9, color: '#ffffff' }, 1, null, null, null, null, ov(-1, true, 3, ghostCell(o)));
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
  let worldSlot = 0;
  const nextWorldSlot = () => (worldSlot = (worldSlot + 1) % 2);

  // ---- material timelines (ctx.dissolve / heat / scan / glitch) on the shared uniforms of the held weapon ---------
  let curPhase = 'draw';
  function withPhase(phase, fn) { const p = curPhase; curPhase = phase; try { fn(); } finally { curPhase = p; } }
  const tracks = [];
  const lin = (hex, k) => { _col.set(hex ?? '#ffffff'); return _v.set(_col.r * k, _col.g * k, _col.b * k); };
  function keyAt(keys, t, smooth) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t > keys[i][0]) continue;
      const a = keys[i - 1], b = keys[i]; let f = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
      if (smooth) f = f * f * (3 - 2 * f);
      return a[1] + (b[1] - a[1]) * f;
    }
    return keys[keys.length - 1][1];
  }
  function restKind(u, kind) {
    if (!u) return;
    if (kind === 'dissolve') u.skinFxA.value.x = 0;
    else if (kind === 'heat') { u.skinFxC.value.x = 0; u.skinFxD.value.y = 0; }
    else if (kind === 'scan') u.skinFxC.value.z = -1;
    else if (kind === 'glitch') u.skinFxB.value.w = 0;
  }
  const rawHidden = new Set();
  function rawVis(tg, amount) { // parts without a skin material (the rifle's lens) vanish with a dissolved weapon
    if (!tg.meshes.some((m) => isSkinMat(m.material))) return; // gold / default look: leave everything as it is
    for (const m of tg.meshes) {
      if (isSkinMat(m.material)) continue;
      // hidden above 0.4, back only below 0.12, when the metal round it has formed (a single 0.4 brought the A03
      // rifle lens back a third of the way into the re-form, floating among the star specks)
      if (amount > 0.4) { if (m.visible) { m.visible = false; rawHidden.add(m); } } else if (amount < 0.12 && rawHidden.has(m)) { m.visible = true; rawHidden.delete(m); }
    }
  }
  function restoreRaw() { for (const m of rawHidden) m.visible = true; rawHidden.clear(); }
  /** one material effect on a target. Keys [[s from now, value], ...] (smooth between keys; the value holds after the
   *  last key until a newer call of the same effect, cancel(), or the end of the phase; a track whose last value is 0
   *  ends there, a scan / glitch always ends after its last key) */
  function fxTrack(kind, tg, o = {}) {
    const Uk = uKey(tg); if (!Uk || !U[Uk]) return NOOP;
    const u = U[Uk];
    for (const x of tracks) if (!x.dead && x.kind === kind && x.Uk === Uk) { x.dead = true; x.replaced = true; }
    let keys = Array.isArray(o.keys) && o.keys.length ? o.keys : null, fkeys = null;
    const soft = o.front ?? 0.35;
    if (kind === 'heat' && o.rise != null) { // rise -> hold -> cool: the hot region grows from one end, then cools tip first
      const r = Math.max(0.01, o.rise), h = o.hold ?? 0.3, c = Math.max(0.01, o.cool ?? 0.6), pk = o.peak ?? 1;
      keys = [[0, 0], [r, pk], [r + h, pk], [r + h + c, 0]];
      fkeys = [[0, 0], [r, 1 + soft], [r + h, 1 + soft], [r + h + c, -soft]];
    } else if (kind === 'heat' && Array.isArray(o.frontKeys)) fkeys = o.frontKeys;
    keys ||= DEFAULT_KEYS[kind];
    const tr = { kind, tg, Uk, keys, fkeys, t: 0, phase: curPhase, fade: -1, from: 0, dead: false, replaced: false, end: keys[keys.length - 1][0], smooth: o.ease !== 'linear', v: 0 };
    const w = tg.slot === 'pv' ? pv.w : tg.w;
    if (kind === 'dissolve') {
      const down = keys[0][1] > keys[keys.length - 1][1]; // materialising: the front starts where `from` says
      const sign = o.from === 'grip' ? (down ? -1 : 1) : o.from === 'tip' ? (down ? 1 : -1) : Math.sign(o.sweep || 0);
      u.skinFxA.value.set(0, o.edge ?? 0.08, PATTERN[o.pattern] ?? 0, (o.scale ?? 60) * (TEX_MUL[w] ?? 1) * (tg.slot === 'pv' ? pvTexK[w] || 1 : 1));
      u.skinFxB.value.x = sign; u.skinFxB.value.y = o.soft ?? 0.35;
      u.skinDisC.value.copy(lin(o.color || '#ffffff', o.k ?? 2));
    } else if (kind === 'heat') {
      u.skinFxC.value.y = o.bias ?? 0;
      u.skinFxD.value.set(fkeys ? fkeys[0][1] : 1, fkeys ? soft : 0, o.from === 'tip' ? -1 : 1, 0);
    } else if (kind === 'scan') {
      u.skinFxC.value.w = o.width ?? 0.12; u.skinScanC.value.copy(lin(o.color || '#9fe8ff', o.k ?? 1.5));
    }
    tracks.push(tr); st.fx[kind] = (st.fx[kind] || 0) + 1;
    stepTrack(tr, 0);
    return { cancel() { if (!tr.dead && tr.fade < 0) { tr.fade = 0; tr.from = tr.v; } }, get alive() { return !tr.dead; } };
  }
  function stepTrack(tr, dt) {
    tr.t += dt;
    const u = U[tr.Uk];
    let v;
    if (tr.fade >= 0) {
      tr.fade += dt; const k = Math.min(1, tr.fade / FX_FADE);
      v = tr.from * (1 - k);
      if (k >= 1 || tr.kind === 'scan') tr.dead = true;
    } else {
      v = keyAt(tr.keys, tr.t, tr.smooth);
      if (tr.t > tr.end && (tr.kind === 'scan' || tr.kind === 'glitch' || v <= 1e-4)) tr.dead = true;
    }
    tr.v = v;
    if (tr.dead) { restKind(u, tr.kind); if (tr.kind === 'dissolve') rawVis(tr.tg, 0); return; }
    if (tr.kind === 'dissolve') { u.skinFxA.value.x = Math.min(1, Math.max(0, v)); rawVis(tr.tg, v); }
    else if (tr.kind === 'heat') { u.skinFxC.value.x = Math.max(0, v); if (tr.fkeys) u.skinFxD.value.x = keyAt(tr.fkeys, tr.t, tr.smooth); }
    else if (tr.kind === 'scan') u.skinFxC.value.z = v;
    else if (tr.kind === 'glitch') u.skinFxB.value.w = Math.max(0, v);
  }
  function stepTracks(dt) {
    for (let i = tracks.length - 1; i >= 0; i--) { const tr = tracks[i]; if (!tr.dead) stepTrack(tr, dt); if (tr.dead) tracks.splice(i, 1); }
  }
  // ctx.after: callbacks later in the same phase (inspect callbacks are dropped when the inspect stops early)
  const afters = [];
  function schedule(s, fn, ctx, tg) {
    if (typeof fn !== 'function') return;
    if (afters.length >= 64) afters.shift();
    afters.push({ t: Math.max(0, +s || 0), fn, ctx, tg, phase: curPhase });
  }
  function stepAfters(dt) {
    for (let i = 0; i < afters.length; i++) {
      const a = afters[i]; a.t -= dt;
      if (a.t > 0) continue;
      afters.splice(i--, 1);
      withPhase(a.phase, () => { try { a.fn(a.ctx); } catch (e) { console.error('[skins] after', e); } });
    }
  }
  /** the phase of a target ends (inspect interrupted / finished, a new draw, the weapon changed): its material effects
   *  fade (now: reset at once), its pending callbacks and streams are dropped. Kill callbacks always run. */
  function endPhase(tg, phase = null, now = false) {
    for (const tr of tracks) {
      if (tr.dead || tr.tg !== tg || (phase && tr.phase !== phase)) continue;
      if (now) { tr.dead = true; restKind(U[tr.Uk], tr.kind); } else if (tr.fade < 0) { tr.fade = 0; tr.from = tr.v; }
    }
    if (now) restoreRaw();
    for (let i = afters.length - 1; i >= 0; i--) { const a = afters[i]; if (a.tg === tg && a.phase !== 'kill' && (!phase || a.phase === phase)) afters.splice(i, 1); }
    for (let i = tg.streams.length - 1; i >= 0; i--) if (!phase || tg.streams[i].phase === phase) tg.streams.splice(i, 1);
  }

  // ---- the effect context handed to themes ----------------------------------------------------------------------
  function fxCtx(target) {
    const sys = vmP, L = vmL, isPV = target.slot === 'pv';
    const mid = () => target.mid;
    const ctx = {
      weapon: null,
      preview: isPV,
      vm: {
        emit(o, n = 1) {
          const an = o.anchor; // { obj, x, y, z } (e.g. from surface(), copied): the particles ride on that point of the weapon
          if (an?.obj) { ANCH.obj = an.obj; ANCH.x = an.x; ANCH.y = an.y; ANCH.z = an.z; ANCH.mode = 1; an.obj.updateWorldMatrix(true, false); sys.emit(o, n, _c.set(an.x, an.y, an.z).applyMatrix4(an.obj.matrixWorld), null, ANCH, null, ov()); return; }
          sys.emit(o, n, null, null, null, null, ov(followIdx(target, o.follow)));
        },
        /** n particles on random surface points. o.band [u0, u1], o.out (m/s along the normal), o.stick (ride on the
         *  animated weapon, their velocity becomes a drift), o.swirl (about the weapon's middle) */
        along(n, o) {
          if (!target.meshes.length) return;
          const f = followIdx(target, o.follow);
          for (let i = 0; i < n; i++) {
            const sp = sampleSurface(target, o.band); if (!sp) continue;
            let va = null; if (o.out) va = _a.copy(sp.n).multiplyScalar(o.out * (0.6 + Math.random() * 0.8));
            let an = null; if (o.stick) { ANCH.obj = sp.obj; ANCH.x = sp.x; ANCH.y = sp.y; ANCH.z = sp.z; ANCH.mode = 1; an = ANCH; }
            sys.emit(o, 1, sp.p, o.swirl ? mid() : null, an, va, ov(an ? -1 : f));
          }
        },
        /** n particles fly onto random surface points from o.from m away (o.fromNormal: out of the surface) and stay
         *  stuck to the animated weapon; they arrive at o.arrive (0..1 of their life, default 0.7) */
        gather(n, o) {
          if (!target.meshes.length) return;
          const d = o.from ?? 0.08;
          for (let i = 0; i < n; i++) {
            const sp = sampleSurface(target, o.band); if (!sp) continue;
            if (o.fromNormal) _b.copy(sp.n); else { _b.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1); if (_b.lengthSq() < 1e-6) _b.set(0, 1, 0); _b.normalize(); }
            _c.copy(sp.p).addScaledVector(_b, d * (0.5 + Math.random()));
            ANCH.obj = sp.obj; ANCH.x = sp.x; ANCH.y = sp.y; ANCH.z = sp.z; ANCH.mode = 2; ANCH.arrive = o.arrive ?? 0.7;
            sys.emit(o, 1, _c, null, ANCH, null, ov());
          }
        },
        /** along() (or gather() with o.gather) spread over dur s at rate / s */
        stream(dur, rate, o) { if (target.streams.length < 6) target.streams.push({ t: 0, dur, rate, acc: 0, o, phase: curPhase }); },
        /** 'tip' | 'grip' | 'front' | 'mid' | u (a point on the weapon axis): a shared vector, read it at once */
        at: (name) => (typeof name === 'number' ? _v.lerpVectors(target.g0, target.tip, name) : name === 'tip' ? target.tip : name === 'grip' ? target.grip : name === 'front' ? target.front : target.mid),
        /** a random surface point (shared { p, n, u, obj, x, y, z }; band [u0, u1]) or null */
        surface: (band = null) => sampleSurface(target, band),
        spirit(o) { target.spirit = spirit(sys, target.spiritSlot, o, target.front, target.face, (out) => { const sp = sampleSurface(target); return sp ? out.copy(sp.p) : null; }, false); return target.spirit; },
        get current() { return target.spirit && !target.spirit.done ? target.spirit : null; },
        /** a jagged flickering arc: o.from / o.to (point specs, default grip -> tip) | o.along (true | { u0, u1, n,
         *  surface }: through surface points along the weapon) | o.path ([point specs]) + the look (see ENGINE_NOTES) */
        bolt(o = {}) {
          const b = boltOpts(o, VM_BOLT); b.cam = target.cam;
          if (o.along) { const a = o.along === true ? {} : o.along; b.path = weaponPath(target, a.u0 ?? 0, a.u1 ?? 1, Math.max(2, Math.min(12, a.n ?? 6)), a.surface !== false); }
          else if (o.path) b.path = pathOf(target, o.path);
          if (!b.path) { b.from = pointOf(target, o.from ?? 'grip'); b.to = pointOf(target, o.to ?? 'tip'); }
          return L.bolt(b);
        },
        /** a ring: o.follow 'weapon' / o.at (0 grip .. 1 tip): around the weapon (tilt, precess), else at o.center
         *  (point spec) facing o.axis ('camera' | 'weapon' | 'up' | Vector3) */
        ring(o = {}) {
          const r = ringOpts(o, VM_RING); r.cam = target.cam;
          if (o.follow === 'weapon' || o.at != null) {
            const f = FREC[(frI = (frI + 1) % FREC.length)]; f.tg = target; f.at = o.at ?? 0.5; f.tilt = o.tilt ?? 0; f.precess = o.precess ?? 0; f.ph = Math.random() * 6.283;
            r.center = f.center; r.axis = f.axis; r.tilt = 0;
          } else { r.center = pointOf(target, o.center ?? o.pos ?? 'mid'); r.axis = o.axis === 'weapon' ? target.fn.axis : o.axis ?? 'camera'; }
          return L.ring(r);
        },
        /** a theme sprite (atlas cell painted once by o.draw(g, S), key o.key) as a particle: o.pos (point spec or
         *  Vector3, default 'front'), o.follow, o.blend 'normal', size, life, ... (particle options) */
        sprite(o) {
          const cell = atlas.cell(o.key || 'sprite', o.draw || drawFlare);
          const p = typeof o.pos === 'string' || typeof o.pos === 'number' ? ctx.vm.at(o.pos) : o.pos || target.front;
          sys.emit(o, o.n ?? 1, p, null, null, null, ov(followIdx(target, o.follow), o.blend === 'normal', 3, cell));
        },
      },
      world: isPV ? worldNoop : worldApi,
      sweep(dur, k = 1) { target.sweep = { t: 0, dur, k }; },
      flash(k = 1, dur = 0.4) { target.flash = { t: 0, dur, k }; },
      sound: (name, p) => playSound(name, p),
      dissolve: (o) => fxTrack('dissolve', target, o),
      heat: (o) => fxTrack('heat', target, o),
      scan: (o) => fxTrack('scan', target, o),
      glitch: (o) => fxTrack('glitch', target, o),
      after(s, fn) { schedule(s, fn, ctx, target); },
    };
    return ctx;
  }
  const _bp = new THREE.Vector3(), _br = new THREE.Vector3(), _bf = new THREE.Vector3(), _gl = new THREE.Vector3(), _eye = new THREE.Vector3();
  const groundY = (x, z, y) => (ground ? ground(x, z, y) : y - 0.95);
  const worldApi = {
    emit: (o, n = 1) => worldP.emit(o, n),
    /** normal-blended (reads on bright walls / sky; dark smoke): same pool and draw call */
    emitSolid: (o, n = 1) => worldP.emit(o, n, null, null, null, null, ov(-1, true)),
    spirit(o) { camera.getWorldQuaternion(_q); return spirit(worldP, nextWorldSlot(), o, o.pos, _q, null, true); },
    bolt(o = {}) {
      const b = boltOpts(o, W_BOLT); b.cam = camera;
      if (Array.isArray(o.path)) { const arr = nextPath(); for (const p of o.path.slice(0, 12)) arr.push(typeof p === 'function' ? p : anchorFn(null, p.x, p.y, p.z)); b.path = arr.length >= 2 ? arr : null; }
      if (!b.path) { b.from = o.from || _gl.set(0, 0, 0); b.to = o.to || b.from; }
      return worldL.bolt(b);
    },
    ring(o = {}) {
      const r = ringOpts(o, W_RING); r.cam = camera;
      const c = o.center ?? o.pos; r.axis = o.axis ?? 'up';
      if (c && typeof c.x === 'number' && r.axis === 'up') r.center = _gl.set(c.x, c.y + (o.lift ?? 0.03), c.z); // just above the ground: no depth fight
      else r.center = c || _gl.set(0, 0, 0);
      return worldL.ring(r);
    },
    sprite(o) { worldP.emit(o, o.n ?? 1, o.pos, null, null, null, ov(-1, o.blend === 'normal', 3, atlas.cell(o.key || 'sprite', o.draw || drawFlare))); },
    /** the camera position (shared vector, read it at once): scale close-up effects (a knife kill happens at arm's length) */
    eye: () => camera.getWorldPosition(_eye),
    /** ground height under a point (Vector3, or x, z): the walkable surface / cover tops */
    ground: (p, z) => (typeof p === 'number' ? groundY(p, z, 50) : groundY(p.x, p.z, p.y + 0.5)),
    /** n particles on a standing body: opts { feet (Vector3 | y), height (m), facing (Vector3 | yaw rad), order 'up' |
     *  'down' (the life follows the height: the outline goes from the feet up / from the head down) } */
    body(o, n = 60, opts = {}) {
      const h = (opts.height ?? 1.8) / 1.8, fe = opts.feet;
      if (fe && typeof fe.x === 'number') _bp.set(fe.x, fe.y, fe.z); else _bp.set(o.pos?.x ?? 0, typeof fe === 'number' ? fe : (o.pos?.y ?? 0.95) - 0.95, o.pos?.z ?? 0);
      const fc = opts.facing;
      if (fc && typeof fc.x === 'number') _bf.set(fc.x, 0, fc.z); else { const yaw = typeof fc === 'number' ? fc : 0; _bf.set(-Math.sin(yaw), 0, -Math.cos(yaw)); }
      if (_bf.lengthSq() < 1e-6) _bf.set(0, 0, -1); _bf.normalize(); _br.crossVectors(_bf, UP);
      const feetX = _bp.x, feetY = _bp.y, feetZ = _bp.z;
      for (let i = 0; i < Math.min(200, n); i++) {
        let r = Math.random() * BODY_W, k = 0; while (k < BODY.length - 1 && r > BODY[k][5]) { r -= BODY[k][5]; k++; }
        const [x0, y0, x1, y1, rad] = BODY[k], t = Math.random();
        const a = Math.random() * 6.283, rr = rad * Math.sqrt(Math.random());
        const x = (x0 + (x1 - x0) * t + Math.cos(a) * rr) * h, y = (y0 + (y1 - y0) * t) * h + (k === 5 ? Math.sin(a) * rr * h : 0), z = Math.sin(a) * rr * (k === 2 ? 0.55 : 1) * h;
        _v.set(feetX + _br.x * x + _bf.x * z, feetY + y, feetZ + _br.z * x + _bf.z * z);
        const hy = Math.min(1, y / (1.75 * h)), lk = opts.order === 'up' ? 0.35 + 0.65 * hy : opts.order === 'down' ? 1 - 0.65 * hy : 1;
        worldP.emit(o, 1, _v, null, null, null, ov(-1, o.blend === 'normal', -1, -1, lk));
      }
    },
  };
  const worldNoop = { emit() {}, emitSolid() {}, spirit: () => null, bolt: () => NOOP, ring: () => NOOP, sprite() {}, ground: (p) => (p?.y ?? 0) - 0.95, body() {}, eye: () => _eye.set(0, 1e4, 0) };
  function drawFlare(g, S) { // default sprite: a soft four-ray flare
    const c = S / 2, gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,0.7)';
    for (const [w, h] of [[S, S * 0.035], [S * 0.035, S]]) g.fillRect(c - w / 2, c - h / 2, w, h);
  }
  const ctxVM = fxCtx(T.vm), ctxPV = fxCtx(T.pv);
  const warned = new Set();
  function playSound(name, p = {}) {
    if (!name || !engine || !hasAudio) return null;
    if (!engine.has?.(SKIN_AUDIO_KEY, name)) { if (!warned.has(name)) { warned.add(name); console.warn('[skins] no sound', name); } st.missing[name] = (st.missing[name] || 0) + 1; return null; }
    st.sounds++;
    return engine.play(name, engine.now() + 0.005, { knife: SKIN_AUDIO_KEY, ...p });
  }
  function stepTarget(target, dt) {
    const ctx = target === T.vm ? ctxVM : ctxPV;
    for (let i = target.streams.length - 1; i >= 0; i--) {
      const s = target.streams[i]; s.t += dt; s.acc += s.rate * dt;
      const n = Math.floor(s.acc); s.acc -= n;
      if (n > 0) withPhase(s.phase, () => (s.o.gather ? ctx.vm.gather(n, s.o) : ctx.vm.along(n, s.o)));
      if (s.t >= s.dur) target.streams.splice(i, 1);
    }
    const uk = uKey(target); if (!uk) return;
    const u = U[uk].skinFx.value;
    let sweep = -1, flash = 0;
    if (target.sweep) { const s = target.sweep; s.t += dt; const k = s.t / s.dur; if (k >= 1) target.sweep = null; else sweep = -0.15 + k * 1.3; }
    if (target.flash) { const f = target.flash; f.t += dt; const k = f.t / f.dur; if (k >= 1) target.flash = null; else flash = f.k * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.4); }
    target.run += (target.runT - target.run) * (1 - Math.exp(-dt * 5));
    u.set(sweep, target.run, flash, target.sweep ? Math.max(0, Math.min(3, target.sweep.k ?? 1)) : 1);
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
    if (theme.tier === 'B') return theme.inspect?.[w]?.events || null; // B: the theme's own events, no flourish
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
  const tl = createTimeline();
  const _g = new THREE.Vector3(), _t = new THREE.Vector3();
  const ranges = {}; // per weapon: u of the back / front end of the weapon along grip -> tip (dissolve sweeps, heat)
  function rangeOf(w, kn, rigid) {
    const tg = T.vm, key = `${tg.meshes.length}:${tg.meshes[0]?.uuid || ''}`;
    let r = ranges[w];
    if (!r || r.key !== key) r = ranges[w] = { key, u0: w === 'rifle' ? -0.45 : -0.3, u1: w === 'rifle' ? 1.0 : 1.03, done: false, pre: false };
    if (!r.done && tg.meshes.length) {
      if (w === 'rifle' || (kn?.anim === 'idle' && kn.t > 0.2)) { measureRange(tg, r); r.done = true; } // knives: in the idle pose
      else if (rigid && !r.pre) { measureRange(tg, r); r.pre = true; } // the karambit's grip is on the knife: its first draw already has its range (measured again in the hold)
    }
    return r;
  }
  function measureRange(tg, r) {
    _d.subVectors(tg.tip, tg.g0); const L2 = Math.max(1e-4, _d.lengthSq());
    let lo = Infinity, hi = -Infinity;
    for (const m of tg.meshes) {
      const pos = m.geometry?.attributes?.position; if (!pos) continue;
      const step = Math.max(1, Math.floor(pos.count / 3000));
      for (let i = 0; i < pos.count; i += step) {
        if (m.isSkinnedMesh && m.getVertexPosition) m.getVertexPosition(i, _v); else _v.fromBufferAttribute(pos, i);
        _v.applyMatrix4(m.matrixWorld);
        const u = _v.sub(tg.g0).dot(_d) / L2; if (u < lo) lo = u; if (u > hi) hi = u;
      }
    }
    if (lo < hi) { r.u0 = Math.max(-1, Math.min(-0.05, lo)); r.u1 = Math.min(1.3, Math.max(0.95, hi)); }
  }
  // The owner's butterfly GLB has no tip node (its sockets.tip is null): derive one from its blade bone, the farthest
  // vertex skinned to it (as its own speed trails find it), once per loaded GLB, as an invisible Object3D child of that
  // bone, so the grip -> tip axis follows the blade through every flip. Private to the skins (the module's sockets
  // stay as they are).
  const extTips = new WeakMap();
  function extTip(mod) {
    const key = mod?.knifeMeshes?.[0];
    if (!key) return null;
    let r = extTips.get(mod);
    if (r && r.key === key) return r.tip;
    r = { key, tip: null }; extTips.set(mod, r);
    let best = 0, bone = null;
    const far = new THREE.Vector3(), p = new THREE.Vector3(), m4 = new THREE.Matrix4();
    for (const mesh of mod.knifeMeshes) {
      if (!mesh.isSkinnedMesh) continue;
      const sk = mesh.skeleton, pos = mesh.geometry?.attributes?.position, si = mesh.geometry?.attributes?.skinIndex, sw = mesh.geometry?.attributes?.skinWeight;
      if (!sk || !pos || !si || !sw) continue;
      sk.bones.forEach((b, j) => {
        if (!/navaja|blade/i.test(b.name)) return;
        m4.copy(sk.boneInverses[j]).multiply(mesh.bindMatrix);
        for (let i = 0; i < pos.count; i++) {
          let wt = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === j) wt += sw.getComponent(i, c);
          if (wt < 0.6) continue;
          p.fromBufferAttribute(pos, i).applyMatrix4(m4);
          const d = p.length(); if (d > best) { best = d; far.copy(p); bone = b; }
        }
      });
    }
    if (bone && best > 0.02) { const o = new THREE.Object3D(); o.name = 'skin-blade-tip'; o.position.copy(far); bone.add(o); o.updateMatrixWorld(true); r.tip = o; }
    return r.tip;
  }
  // The karambit's axis origin on the knife (A2 request #10). Its grip (sockets.hand) is the arm's Hand bone, and in the
  // draw and in two stretches of the inspect the knife spins round the finger ring relative to the hand, so a
  // hand -> tip axis swung and shrank (0.155 m in the hold, 0.064 m 0.24 s into the draw) and the knife's vertices
  // spread to u 0.17 .. 1.57 on it. The axis now starts at the idle Hand position carried by the knife's root bone (the
  // ring), so u 0..1, 'mid', bands, fronts and weapon rings stay on the same parts of the knife in every pose (its
  // vertices stay at u 0.05 .. 1). The point is measured in every frame of the idle hold, where it is the Hand bone
  // itself (the idle axis, and everything tuned on it, stay as they were), kept in the ring's frame with the facing
  // half turn taken out, and put back with the current facing weight (the 'right' facing turns the knife half round
  // its handle axis; a deploy holds the baked facing for its first 0.3 s). Before the first idle hold of a session it
  // is KB_GRIP0, the same point measured in the build (the karambit's idle hold; both facings give it), so the first
  // draw needs no hold first. 'grip' itself stays the hand: while the knife spins this point swings up to 0.19 m
  // away from the fist (to the far side of the ring), and effects that follow the grip (a storm cloud above it) stay calm.
  const KB_GRIP0 = [0.0641, -0.0239, -0.0227]; // the idle Hand in the ring's frame (m), see above
  const KB_FLIP = -Math.PI;     // the 'right' facing's half turn about the ring's Z axis (karambit anim.json facing.right.flip)
  const kbGrips = new WeakMap();
  const _kl = new THREE.Vector3(), _g0 = new THREE.Vector3();
  const rotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v.x; v.x = c * x - s * v.y; v.y = s * x + c * v.y; return v; };
  function kbGrip(mod, idle, out) {
    const so = mod?.sockets, ring = so?.ring, hand = so?.hand;
    if (!ring || !hand) return false;
    let r = kbGrips.get(mod);
    if (!r || r.ring !== ring) { r = { ring, h0: new THREE.Vector3().fromArray(KB_GRIP0) }; kbGrips.set(mod, r); }
    const f = Math.min(1, Math.max(0, mod.facingWeight || 0)), a = KB_FLIP * f * f * (3 - 2 * f); // the module's smoothstep
    ring.updateWorldMatrix(true, false);
    if (idle) { hand.getWorldPosition(out); r.h0.copy(rotZ(ring.worldToLocal(_kl.copy(out)), a)); return true; }
    out.copy(rotZ(_kl.copy(r.h0), -a)).applyMatrix4(ring.matrixWorld);
    return true;
  }
  function held(me) {
    const knife = me.weapon === 'knife', w = knife ? knifeWeapon(me.knife | 0) : 'rifle';
    const tg = T.vm; tg.w = w;
    let rigid = false; // the axis origin and the tip both ride on the knife: its range does not depend on the pose
    if (!knife) {
      tg.meshes = rifleMeshes;
      vm.rifle.group.localToWorld(_g.copy(vm.rifle.sockets.grip)); vm.rifle.muzzle.getWorldPosition(_t);
    } else {
      const mod = knifeMod(w);
      tg.meshes = mod?.knifeMeshes || [];
      const so = mod?.sockets;
      if (so?.hand) so.hand.getWorldPosition(_g); else _g.set(0, 0, 0);
      rigid = w === 'KB' && kbGrip(mod, me.kn?.anim === 'idle' && me.kn.t > 0.2, _g0);
      const et = so?.tip ? null : w === 'BF' ? extTip(mod) : null;
      if (so?.tip) so.tip.getWorldPosition(_t); else if (et) et.getWorldPosition(_t); else _t.copy(_g).add(_v.set(0.05, 0.05, -0.2));
    }
    tg.grip.copy(_g); tg.g0.copy(rigid ? _g0 : _g); tg.tip.copy(_t); tg.mid.addVectors(tg.g0, _t).multiplyScalar(0.5);
    tg.front.set(-0.05, vm.cam.position.y + 0.05, -0.58);
    tg.face.identity();
    const r = rangeOf(w, me.kn, rigid); tg.u0 = r.u0; tg.u1 = r.u1;
    setAxis(U[w], tg);
    return w;
  }
  /** the held weapon changed: its effects stop at once (particles stuck to it drift away, its arcs / rings end) */
  function switchWeapon(old) {
    endPhase(T.vm, null, true);
    if (old && U[old]) resetFx(U[old]);
    vmP.unanchor((o) => !pvOwns(o)); vmL.clearCam(vm.cam); trail.reset();
    for (let i = 0; i < 4; i++) vmP.unfollow(i);
    if (T.vm.spirit) { T.vm.spirit.cancel(); T.vm.spirit = null; }
  }
  const pvOwns = (o) => { for (let p = o; p; p = p.parent) if (p === pv.root) return true; return false; };
  function onDraw(w, ctx) {
    if (w !== 'pv' && !vm.st.visible) return; // lobby / dead / death cam: no draw effect or sound
    const theme = getTheme(w === 'pv' ? pv.id : vmId(w)), fx = themeFx(theme); if (!fx) return;
    st.draws++;
    const tg = w === 'pv' ? T.pv : T.vm;
    endPhase(tg, null, true); // a new draw starts clean
    ctx.weapon = w === 'pv' ? pv.w : w;
    withPhase('draw', () => {
      if (fx.draw) fx.draw(ctx);
      else if (theme.tier === 'A') genericDraw(ctx, fx);
      else { // B: glow sweep + sparks spread over the draw (the weapon rises from below the screen), shimmer
        ctx.sweep(fx.sweep || 0.55, 1.2); ctx.vm.stream(0.45, (fx.sparks || 14) / 0.45, { vel: { x: 0, y: 0.08, z: 0 }, spread: 0.08, life: 0.5, size: 0.012, size1: 0.003, color: fx.color2, color2: fx.color, kind: 2, drag: 2.5 }); ctx.sound(fx.equipSound);
      }
      if (fx.drawSound) ctx.sound(fx.drawSound);
    });
  }
  function setFrames() {
    const f = vmP.frames;
    f[0].copy(T.vm.grip); f[1].copy(T.vm.tip); f[2].copy(T.vm.mid); f[3].copy(T.vm.front);
    f[4].copy(T.pv.grip); f[5].copy(T.pv.tip); f[6].copy(T.pv.mid); f[7].copy(T.pv.front);
  }

  function update(dt, { me, actors = [] }) {
    timeU.value += dt;
    for (const k of WEAPON_KEYS) if (k !== T.vm.w) U[k].skinTime.value += dt; // the held weapon's clock: below
    if (warm && !warm.done) stepWarm();
    syncVM();
    for (const a of actors) if (a !== me) updateActor(a);
    vm.scene.updateMatrixWorld(); // the poses of this frame (anchors on bones / meshes read matrixWorld)
    if (me) {
      track.kn = me.kn;
      const w = held(me), kn = me.kn, sn = me.sn, theme = getTheme(vmId(w)), fx = themeFx(theme);
      if (track.w !== w) { switchWeapon(track.w); track.w = w; tl.reset(); track.inspecting = false; }
      // draw
      if (me.weapon === 'knife') { if (kn.anim === 'draw' && kn.t >= 0 && kn.seq !== track.drawSeq) { track.drawSeq = kn.seq; onDraw(w, ctxVM); } }
      else if (sn.state === 'draw' && track.snState !== 'draw') onDraw('rifle', ctxVM);
      if (sn.state === 'inspect' && track.snState !== 'inspect') track.rifleSeq++;
      track.snState = sn.state;
      // special inspect (A) / run bands (B, A)
      const insT = me.weapon === 'knife' ? (kn.anim === 'inspect' ? kn.t : -1) : sn.state === 'inspect' ? sn.t : -1;
      const seq = me.weapon === 'knife' ? kn.seq : track.rifleSeq;
      const events = insT >= 0 ? inspectOf(theme, w) : null;
      if (events) {
        if (!track.inspecting) st.inspects++;
        if (track.inspecting && track.insSeq !== seq) endPhase(T.vm, 'inspect'); // a re-started inspect
        track.insSeq = seq;
        tl.step(events, `${w}:${seq}`, insT, (fn) => withPhase('inspect', () => { ctxVM.weapon = w; fn(ctxVM); }));
      } else {
        if (track.inspecting) { endPhase(T.vm, 'inspect'); T.vm.spirit?.cancel(); T.vm.spirit = null; }
        tl.reset();
      }
      track.inspecting = !!events;
      T.vm.runT = insT >= 0 && fx ? fx.inspectRun || 0 : 0;
      U[w].skinTime.value += dt * (1 + (fx?.inspectPulse || 0) * T.vm.run); // B request: glow pulses speed up while inspecting
      const rn = fx?.run; U[w].skinRun.value.set(rn?.[0] ?? 2.5, rn?.[1] ?? 1.6, rn?.[2] ?? 6, 0); // run-band shape of the theme
      // swing trail (M9 / KB, and the butterfly's own rig when its GLB is missing): attack windows only, the outer
      // 42 % of the blade, at most ~1.15 blade lengths long along the tip's path (a streak, never a sheet)
      const mod = me.weapon === 'knife' ? knifeMod(w) : null;
      const ownTrail = mod && fx?.trail && !(w === 'BF' && mod.external) && mod.sockets?.bladeBase && mod.sockets?.tip && !mod.stowed;
      if (ownTrail) {
        if (trail.theme !== theme.id) { trail.setColor(fx.trail[0], fx.trail[1], 0.65, fx.trailInner ?? 0.04, fx.trailCover); trail.theme = theme.id; }
        mod.sockets.bladeBase.getWorldPosition(_g); mod.sockets.tip.getWorldPosition(_t);
        const bl = _g.distanceTo(_t), gate = attackGate(kn); _g.lerp(_t, w === 'KB' ? 0.8 : 0.58); // the karambit's hook: a thin streak off the tip (the straight base -> tip line cuts through the air inside the curve)
        trail.update(dt, _g, _t, gate > 0, bl * 1.15, gate);
      } else trail.update(dt, _g, _t, false);
    }
    stepAfters(dt);
    stepTarget(T.vm, dt);
    stepSpirits(dt);
    if (pv.on) stepPreview(dt);
    stepTracks(dt);
    setFrames();
    // particle / line sizes follow the cameras
    renderer.getDrawingBufferSize(_size);
    px.vm = _size.y / (2 * Math.tan((vm.cam.fov * Math.PI) / 360)); px.world = _size.y / (2 * Math.tan((camera.fov * Math.PI) / 360));
    vmP.setScale(px.vm); worldP.setScale(px.world);
    vmP.update(dt); worldP.update(dt); vmL.update(dt); worldL.update(dt);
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
    const P = pos.clone(), D = dir.clone();
    withPhase('kill', () => { try { kill.world(ctxVM, P, D); } catch (e) { console.error('[skins] kill world', theme.id, e); } });
    st.kills++;
    if (isMe) {
      st.killsLocal++;
      const streak = a.streak | 0 || 1;
      killFx.show({ ...theme, kill }, streak, fx.color);
      const snd = kill.sound, p = { streak, noDetune: true };
      if (typeof snd === 'function') { // a function of the streak: returns a sound name and / or plays layers itself
        try { const r = snd(streak, { play: (name, q2) => playSound(name, { ...p, ...(q2 || {}) }) }); if (typeof r === 'string') playSound(r, p); } catch (e) { console.error('[skins] kill sound', theme.id, e); }
      } else playSound(snd, p);
    }
  }
  /** kill-feed icon (data URL) for the local player's kill with an A-tier skin, else null */
  function feedIcon(ev, a, isMe) {
    if (!a || !isMe) return null; // the killer's own feed line only (like the banner and the edge tint)
    const theme = getTheme(vmId(ev.w === 'knife' ? knifeWeapon(a.knife | 0) : 'rifle'));
    return theme.tier === 'A' ? killFx.emblem({ ...theme, kill: killOf(theme) }, 36) : null;
  }
  function onShot() {
    const fx = themeFx(getTheme(vmId('rifle'))); if (!fx) return;
    if (fx.shot) playSound(fx.shot);
    if (fx.shotFx && vm.st.visible) { st.shots++; withPhase('attack', () => { ctxVM.weapon = 'rifle'; try { fx.shotFx(ctxVM); } catch (e) { console.error('[skins] shotFx', e); } }); }
  }
  function onSwing(me) {
    const w = knifeWeapon(me.knife | 0), fx = themeFx(getTheme(vmId(w))); if (!fx) return;
    if (fx.attack) playSound(fx.attack);
    if (fx.attackFx && vm.st.visible) { st.attacks++; withPhase('attack', () => { ctxVM.weapon = w; try { fx.attackFx(ctxVM, { heavy: !!me.heavy }); } catch (e) { console.error('[skins] attackFx', e); } }); }
  }
  /** tracer colour of an actor's rifle (null: the default) */
  function tracerColor(a, isMe) { const fx = themeFx(getTheme(isMe ? vmId('rifle') : unpackSkins(a?.skinPack | 0).rifle)); return fx?.tracer || null; }

  // ---- picker panel + turntable preview -------------------------------------------------------------------------
  const pv = { on: false, w: 'rifle', id: 'default', root: new THREE.Group(), obj: null, inner: null, built: null, meshes: [], cam: new THREE.PerspectiveCamera(30, 1, 0.02, 20), t: 0, demo: null, gripL: null, tipL: null };
  T.pv.cam = pv.cam;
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
    pv.meshes = []; pv.obj?.removeFromParent(); pv.obj = null; pv.inner = null; pv.built = null;
    const src = w === 'rifle' ? rifleMeshes : knifeMod(w)?.knifeMeshes || [];
    if (!src.length) return false;
    const obj = new THREE.Group(), inner = new THREE.Group(); obj.add(inner);
    src[0].updateWorldMatrix(true, false);
    const ref = w === 'rifle' ? vm.rifle.group : src[0], inv = new THREE.Matrix4().copy(ref.matrixWorld).invert();
    const box = new THREE.Box3(), b = new THREE.Box3();
    for (const s of src) {
      if (w === 'BF' && s.isSkinnedMesh) boneGroups(s, PART_ROLES.BF_GLB); // the copy needs the part groups even if the held knife never wore a skin (skins-B #5)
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
    pv.root.add(spin); pv.obj = spin; pv.inner = inner; pv.built = w;
    src[0].getWorldScale(_s); const vmScale = _s.x;
    pv.meshes[0].updateWorldMatrix(true, false); pv.meshes[0].getWorldScale(_v);
    pvTexK[w] = vmScale / Math.max(1e-6, _v.x);
    // the real grip / tip in the copy's space (rigid parts), so sweeps and dissolves start at the right end
    pv.gripL = pv.tipL = null;
    try {
      if (w === 'rifle') { pv.gripL = vm.rifle.sockets.grip.clone(); vm.rifle.muzzle.getWorldPosition(_v); pv.tipL = _v.clone().applyMatrix4(inv); }
      else if (!src[0].isSkinnedMesh) { const so = knifeMod(w)?.sockets; if (so?.hand && so?.tip) { so.hand.getWorldPosition(_v); pv.gripL = _v.clone().applyMatrix4(inv); so.tip.getWorldPosition(_v); pv.tipL = _v.clone().applyMatrix4(inv); } }
    } catch { pv.gripL = pv.tipL = null; }
    const r = ranges[w]; T.pv.u0 = r?.u0 ?? (w === 'rifle' ? -0.45 : -0.3); T.pv.u1 = r?.u1 ?? 1.03;
    if (!pv.gripL) { T.pv.u0 = 0; T.pv.u1 = 1; }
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
    if (pv.demo) { pv.demo.t += dt; pv.obj.rotation.z = pv.demo.roll ? pv.demo.roll(pv.demo.t) : 0; if (pv.demo.t > pv.demo.end) { pv.demo = null; endPhase(T.pv, null); } }
    const tg = T.pv; tg.w = 'pv';
    tg.meshes = pv.meshes;
    pv.root.updateMatrixWorld(true);
    const r = pv.root.position;
    if (pv.gripL && pv.inner) { tg.grip.copy(pv.gripL).applyMatrix4(pv.inner.matrixWorld); tg.tip.copy(pv.tipL).applyMatrix4(pv.inner.matrixWorld); }
    else { tg.grip.set(-0.17, 0, 0).applyMatrix4(pv.obj.matrixWorld); tg.tip.set(0.17, 0, 0).applyMatrix4(pv.obj.matrixWorld); }
    tg.g0.copy(tg.grip); tg.mid.addVectors(tg.grip, tg.tip).multiplyScalar(0.5);
    tg.front.set(r.x, r.y + 0.03, r.z + 0.12); pv.cam.getWorldQuaternion(tg.face);
    setAxis(U.pv, tg);
    const pfx = themeFx(getTheme(pv.id)), rn = pfx?.run;
    U.pv.skinTime.value += dt * (1 + (pfx?.inspectPulse || 0) * tg.run); U.pv.skinRun.value.set(rn?.[0] ?? 2.5, rn?.[1] ?? 1.6, rn?.[2] ?? 6, 0);
    if (pv.demo?.events) for (const ev of pv.demo.events) if (!ev.done && pv.demo.t >= ev[0]) { ev.done = true; withPhase('inspect', () => { ctxPV.weapon = pv.w; ev[1](ctxPV); }); }
    stepTarget(T.pv, dt);
  }
  function demo(w, id) {
    if (!pv.on) return;
    const theme = getTheme(id), fx = themeFx(theme); if (!fx) return;
    onDrawPreview(theme);
    const ev = theme.tier === 'A' || theme.tier === 'B' ? inspectOf(theme, w) : null;
    const f = theme.tier === 'A' ? theme.inspect?.[w]?.flourish || GENERIC_FLOURISH[w] : null;
    const last = ev ? ev.reduce((m, e) => Math.max(m, e[0]), 0) : 0;
    pv.demo = { t: -0.6, end: Math.min(4.6, Math.max(3.2, last + 1.2)), events: ev ? ev.map((e) => [e[0] + 0.6, e[1]]) : null, roll: f ? (t) => (w === 'M9' || w === 'KB' ? f.angle * turn(t - 0.6, f.t0, f.t1) : f.angle * bump(t - 0.6, f.t0, f.t1)) : null };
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
    onClose() {
      pv.on = false; pv.demo = null; T.pv.spirit?.cancel(); endPhase(T.pv, null, true); resetFx(U.pv); vmL.clearCam(pv.cam); vmP.unanchor(pvOwns);
      for (const m of pv.meshes) m.removeFromParent(); pv.meshes = []; pv.obj?.removeFromParent(); pv.obj = null; pv.inner = null; pv.built = null; swapKeys('pv', new Set());
    },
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
   *  program when its last material is disposed, and skin switches dispose materials. The viewmodel particle / lines
   *  programs compile with the viewmodel scene; the world ones in the first campus frames (stepWarm). */
  const keepers = new Map(); // variant + base flags -> material
  function keeper(variant, base) {
    const k = `${variant}:${base?.flatShading ? 1 : 0}:${base?.side ?? 0}`;
    if (!keepers.has(k)) keepers.set(k, createSkinMaterial({ map: tex.white, data: tex.none, scale: 8 }, variant === 'tp' ? tpU : U.rifle, { base, variant, name: `keeper-${k}` }));
    return keepers.get(k);
  }
  const keep = (o) => (Array.isArray(o) ? o.map((x) => keeper('vm', x)) : keeper('vm', o));
  let atlasUp = false;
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
    if (!atlasUp) { atlasUp = true; atlas.init(); }
    // surface samplers of every weapon (area tables: built now, not at the first effect)
    try { meshSet(rifleMeshes); for (const w of ['M9', 'BF', 'KB']) { const km = knifeMod(w)?.knifeMeshes; if (km?.length) meshSet(km); } } catch (e) { console.warn('[skins] sampler', e); }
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
    if (warm.n === 3) { // the world particles' and lines' programs, in the same frame state as the kill effects
      worldP.emit({ pos: warm.m.position, life: 0.2, lifeJ: 0, size: 0.001, alpha: 0 }, 1);
      worldL.ring({ center: warm.m.position, radius: 0.001, width: 0.0001, k: 0, life: 0.2, segs: 8, cam: camera });
    }
    if (--warm.n < 0) { warm.m.removeFromParent(); st.warmed = true; warm = { done: true }; }
  }
  function stats() {
    const pV = vmP.stats(), pW = worldP.stats(), lV = vmL.stats(), lW = worldL.stats();
    const drawCalls = pV.drawCalls + pW.drawCalls + lV.drawCalls + lW.drawCalls;
    return {
      ...st, fx: { ...st.fx }, selection: { ...sel }, tryOn: { ...tryOn }, applied: { ...applied }, materials: mats.size, textures: tex.stats(), effectDrawCalls: drawCalls,
      particles: { vm: pV, world: pW, ghost: { max: 48, alive: 0, emitted: pW.normal, peak: 0, normal: pW.normal, drawCalls: 0 } /* normal-blended world particles (the old ghost pool) */ },
      lines: { vm: lV, world: lW }, atlas: atlas.stats(), tracks: tracks.length, afters: afters.length,
      spirits: spirits.length, trail: trail.visible, kill: killFx.stats(), panel: { open: panel.open, tab: panel.tab }, audio: hasAudio,
    };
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
      /** the effect context themes get (engine tests: ctx().vm.bolt({...}), ctx().world.ring({...}), ctx(true): turntable) */
      ctx: (preview = false) => (preview ? ctxPV : ctxVM),
      /** the material uniforms of a weapon (engine tests) */
      uniforms: (w) => U[w] || null,
    },
    dispose() {
      panel.dispose(); killFx.dispose();
      for (const w of WEAPON_KEYS) { tryOn[w] = 'default'; }
      try { syncVM(); } catch { /* the viewmodel may be gone */ }
      if (vm.skin) vm.skin.hooks.rifle = null;
      restoreRaw();
      vmP.dispose(); worldP.dispose(); vmL.dispose(); worldL.dispose(); atlas.dispose(); pv.root.removeFromParent();
      if (warm?.m) warm.m.removeFromParent();
      for (const e of mats.values()) e.mat.dispose();
      for (const m of keepers.values()) m.dispose();
      mats.clear(); tex.dispose();
    },
  };
  return api;
}
