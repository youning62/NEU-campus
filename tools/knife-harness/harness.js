// Knife harness: the real first-person viewmodel (src/modes/sniper/viewmodel.js: rifle + the three knife modules, the
// shared motion layer, FOV, light sync, KnifeAudioEngine) over a small test world, without the 139 MB campus.
//   build: node tools/knife-harness/build.mjs --out=.agent/kh      open: .agent/kh/index.html (file:// works)
// Keys: 1 rifle · 2 / 3 knife (from the rifle: last knife; on a knife: the next) · Q previous weapon · F inspect ·
//       R return / reload · LMB light · RMB heavy · WASD move (bob) · Shift sprint · Space jump · B box overlay ·
//       F8 debug panel · P pause · click = mouse look (pointer lock)
// window.KH: the Playwright API (see tools/knife-harness/shoot.mjs and README.md).
import * as THREE from 'three';
import { createViewmodel } from '../../src/modes/sniper/viewmodel.js';
import { createKnifeSim } from '../../src/modes/sniper/weapons/knife-sim.js';
import { createSniperState } from '../../src/modes/sniper/weapons/sniper.js';
import { KNIFE } from '../../src/modes/sniper/weapons/knives.js';
import { createKnifeAudioEngine } from '../../src/modes/sniper/knives/knife-audio-engine.js';
import { createKnifeDebugPanel } from '../../src/modes/sniper/knives/knife-debug-panel.js';
import { VIEWMODEL } from '../../src/modes/sniper/knives/viewmodelConfig.ts';
import { CLIPS, TUNE, KNIFE_KEYS, RARE, clipName, rng32 } from '../../src/modes/sniper/knife-anim.js';
import { stateOf } from '../../src/modes/sniper/knives/contract.js';

const q = new URLSearchParams(location.search);
const H = 1 / 60;
TUNE.blend.none = 0; // KH.pose(): exact stills, no blend

// ---- renderer + test world
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, +(q.get('dpr') || window.devicePixelRatio || 1)));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(q.get('bg') || '#9cc4e8');
scene.fog = new THREE.Fog(scene.background, 30, 90);
const camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 1.62, 0); camera.rotation.order = 'YXZ';
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x6b6a5e, 0.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dd, 2.6); sun.position.set(30, 60, 20); scene.add(sun, sun.target);
{
  const g = new THREE.PlaneGeometry(200, 200, 40, 40).rotateX(-Math.PI / 2);
  const c = new THREE.Color(), cols = [];
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = Math.floor(pos.getX(i) / 5), z = Math.floor(pos.getZ(i) / 5); c.set((x + z) & 1 ? '#8f7d6a' : '#a38f79'); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  const boxM = new THREE.MeshLambertMaterial({ color: '#c9b79c' });
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 1 + (i % 4), 2), boxM); const a = (i / 14) * Math.PI * 2; b.position.set(Math.sin(a) * 18, b.geometry.parameters.height / 2, Math.cos(a) * 18); scene.add(b); }
}

// ---- audio (the same engine as the game; resumed on the first key / click)
const AC = window.AudioContext || window.webkitAudioContext;
const ac = new AC();
const master = ac.createGain(); master.gain.value = q.get('mute') === '1' ? 0 : 0.8; master.connect(ac.destination);
const engine = createKnifeAudioEngine(ac, master, {});
const resume = () => { if (ac.state === 'suspended') ac.resume().catch(() => {}); };

// ---- viewmodel
const vm = createViewmodel(renderer, { shirt: q.get('shirt') || '#ff5a4e', hat: '#ffd23f' }, { foley: engine, world: { camera, sun, hemi } });
const seed = +(q.get('seed') || 7);
const P = {
  weapon: 'knife', knife: 0, sim: createKnifeSim({ KNIFE, rand: rng32(seed) }), sn: createSniperState(),
  speed: 0, fwd: 0, side: 0, vy: 0, y: 0, onGround: true, landed: false, landVy: 0, yaw: 0, pitch: 0, mouse: [0, 0],
  manual: q.get('manual') === '1', paused: false, acc: 0, time: 0, keys: new Set(), lastKnife: 0, overlay: q.get('box') !== '0', animSpeed: 1,
};
const idFromQuery = q.get('knife');
if (idFromQuery) { const i = ['m9', 'butterfly', 'karambit'].indexOf(idFromQuery); if (i >= 0) P.knife = i; }
P.lastKnife = P.knife;
function equip(kind, idx = P.knife, fresh = false) {
  if (kind === 'knife') { P.knife = idx; P.lastKnife = idx; P.sim.equip(idx, fresh); }
  else P.sn.equip();
  P.weapon = kind;
  vm.setWeapon(kind, idx);
}
equip('knife', P.knife, true);

// ---- input
const KEYACT = { Digit1: 'rifle', Digit2: 'knife', Digit3: 'knife', KeyQ: 'quick', KeyF: 'inspect', KeyR: 'reload', Space: 'jump', KeyB: 'box', KeyP: 'pause' };
function act(a) {
  switch (a) {
    case 'rifle': equip('sniper'); break;
    case 'knife': equip('knife', P.weapon === 'knife' ? (P.knife + 1) % 3 : P.lastKnife); break;
    case 'quick': if (P.weapon === 'knife') equip('sniper'); else equip('knife', P.lastKnife); break;
    case 'inspect': if (P.weapon === 'knife') P.sim.inspect(); else P.sn.inspect(); break;
    case 'reload': if (P.weapon === 'knife') P.sim.ret(); break;
    case 'redeploy': if (P.weapon === 'knife') P.sim.equip(P.knife); break;
    case 'light': if (P.weapon === 'knife') P.sim.attack(false); break;
    case 'heavy': if (P.weapon === 'knife') { if (P.sim.attack(true)) setTimeout(() => vm.punch('heavy'), 300); } break;
    case 'jump': if (P.onGround) { P.vy = 4.6; P.onGround = false; } break;
    case 'box': P.overlay = !P.overlay; break;
    case 'pause': P.paused = !P.paused; break;
    default:
  }
}
window.addEventListener('keydown', (e) => { resume(); if (e.repeat) return; P.keys.add(e.code); const a = KEYACT[e.code]; if (a) { act(a); e.preventDefault(); } });
window.addEventListener('keyup', (e) => P.keys.delete(e.code));
renderer.domElement.addEventListener('mousedown', (e) => { resume(); if (document.pointerLockElement !== renderer.domElement && q.get('lock') !== '0') renderer.domElement.requestPointerLock?.(); act(e.button === 2 ? 'heavy' : 'light'); });
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('mousemove', (e) => { if (document.pointerLockElement === renderer.domElement) { P.mouse[0] += e.movementX; P.mouse[1] += e.movementY; } });
window.addEventListener('resize', () => { renderer.setSize(window.innerWidth, window.innerHeight); camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); vm.resize(); });

// ---- overlay: target box, crosshair, measured box, tip
const ov = document.createElement('canvas'); ov.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5';
document.body.appendChild(ov);
const og = ov.getContext('2d');
let lastMeasure = null, measureT = 0;
function drawOverlay() {
  const w = window.innerWidth, h = window.innerHeight;
  if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
  og.clearRect(0, 0, w, h);
  og.strokeStyle = '#fff'; og.lineWidth = 1.5; og.beginPath(); og.moveTo(w / 2 - 8, h / 2); og.lineTo(w / 2 + 8, h / 2); og.moveTo(w / 2, h / 2 - 8); og.lineTo(w / 2, h / 2 + 8); og.stroke();
  if (!P.overlay) return;
  // the box is defined on a 16:9 frame: map it onto the centred 16:9 region of the window
  const B = VIEWMODEL.composition, fw = Math.min(w, h * B.aspect), fh = fw / B.aspect, ox = (w - fw) / 2, oy = (h - fh) / 2;
  og.setLineDash([6, 4]); og.strokeStyle = '#2cff7a';
  og.strokeRect(ox + B.x[0] * fw, oy + B.y[0] * fh, (B.x[1] - B.x[0]) * fw, (B.y[1] - B.y[0]) * fh);
  og.strokeStyle = '#ffd23f'; og.beginPath(); og.moveTo(ox, oy + B.tipTopMin * fh); og.lineTo(ox + fw, oy + B.tipTopMin * fh); og.stroke();
  og.setLineDash([]);
  const m = lastMeasure;
  if (m?.all) {
    og.strokeStyle = m.check?.ok ? '#2cff7a' : '#ff4d4d';
    og.strokeRect(ox + m.all.x0 * fw, oy + m.all.y0 * fh, (m.all.x1 - m.all.x0) * fw, (m.all.y1 - m.all.y0) * fh);
    if (m.tip) { og.fillStyle = m.tip.inside ? '#00e5ff' : '#ff4d4d'; og.beginPath(); og.arc(ox + m.tip.x * fw, oy + m.tip.y * fh, 5, 0, 7); og.fill(); }
    if (m.fist) { og.fillStyle = '#ff9f1c'; og.beginPath(); og.arc(ox + m.fist.x * fw, oy + m.fist.y * fh, 4, 0, 7); og.fill(); }
    og.fillStyle = '#000a'; og.fillRect(8, h - 64, 470, 56); og.fillStyle = '#fff'; og.font = '12px ui-monospace,monospace';
    og.fillText(`${m.id} box x ${m.all.x0.toFixed(3)}-${m.all.x1.toFixed(3)} y ${m.all.y0.toFixed(3)}-${m.all.y1.toFixed(3)} area ${m.all.area.toFixed(3)}`, 14, h - 46);
    og.fillText(m.check?.ok ? 'composition OK' : 'X ' + (m.check?.fails || []).join('; ').slice(0, 70), 14, h - 28);
    og.fillText(`${stateOf(P.sim.anim)} ${P.sim.clip} t=${P.sim.t.toFixed(2)}`, 14, h - 12);
  }
}

// ---- loop
function stepSim(h) {
  P.time += h;
  // movement (bob / jump only)
  const fwd = (P.keys.has('KeyW') ? 1 : 0) - (P.keys.has('KeyS') ? 1 : 0), side = (P.keys.has('KeyD') ? 1 : 0) - (P.keys.has('KeyA') ? 1 : 0);
  const run = P.keys.has('ShiftLeft') || P.keys.has('ShiftRight') ? 6.4 : 4.4;
  const tv = (fwd || side) ? run : 0;
  P.speed += (tv - P.speed) * (1 - Math.exp(-h * 10));
  const n = Math.hypot(fwd, side) || 1;
  P.fwd = (fwd / n) * P.speed; P.side = (side / n) * P.speed;
  if (!P.onGround) { P.vy -= 15 * h; P.y += P.vy * h; if (P.y <= 0) { P.y = 0; P.landVy = P.vy; P.vy = 0; P.onGround = true; P.landed = true; } }
  const evs = [];
  P.sim.step(h, evs, P.animSpeed); P.sn.step(h, evs);
  if (P.keys.has('Mouse0') && P.weapon === 'knife' && P.sim.cool <= 0) P.sim.attack(false);
}
function renderFrame(dt, tExtra) {
  camera.position.y = 1.62 + P.y;
  P.yaw -= P.mouse[0] * 0.0022; P.pitch = Math.max(-1.4, Math.min(1.4, P.pitch - P.mouse[1] * 0.0022));
  camera.rotation.set(P.pitch, P.yaw, 0);
  vm.setDaylight(1);
  vm.update({ sn: P.sn, kn: P.sim, ads: 0, speed: P.speed, fwdSpeed: P.fwd, sideSpeed: P.side, vy: P.vy, landVy: P.landVy, onGround: P.onGround, crouch: 0, mouse: P.mouse, landed: P.landed, dt, tExtra, t: P.time, animSpeed: P.animSpeed });
  const pu = vm.motion.out.punch; camera.rotation.x += pu.pitch; camera.rotation.z += pu.roll;
  P.landed = false; P.mouse[0] = P.mouse[1] = 0;
  renderer.autoClear = true;
  renderer.render(scene, camera);
  vm.render(renderer);
  if (P.overlay && vm.knives && (performance.now() - measureT > 250 || P.manual)) { measureT = performance.now(); lastMeasure = vm.knives.measure(vm.scene, vm.cam); }
  drawOverlay();
}
let last = performance.now();
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (P.manual) return;
  if (!P.paused) { P.acc += dt; let k = 0; while (P.acc >= H && k < 8) { stepSim(H); P.acc -= H; k++; } }
  renderFrame(P.paused ? 0 : dt, P.paused ? 0 : P.acc);
}
requestAnimationFrame(loop);

// ---- debug panel
let panel = null;
vm.ready.then((k) => {
  if (!k) return;
  panel = createKnifeDebugPanel({ manager: k, engine, open: q.get('panel') === '1', onAction: (a) => act(a === 'return' ? 'reload' : a === 'next' ? 'knife' : a === 'deploy' ? 'redeploy' : a),
    getState: () => ({ idx: P.sim.idx, anim: P.sim.anim, variant: P.sim.variant, t: P.sim.t, clip: P.sim.clip }), measure: () => lastMeasure });
});

// ---- offline audio (WAV) for sound checks
function wavBase64(buf) {
  const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate;
  const dv = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
  dv.setUint16(22, ch, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
  ws(36, 'data'); dv.setUint32(40, n * ch * 2, true);
  const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, data[c][i])); dv.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  const u8 = new Uint8Array(dv.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function offline(seconds, fn, { sr = 48000, seed: sd = 1 } = {}) {
  const oac = new OfflineAudioContext(2, Math.ceil(seconds * sr), sr);
  const eng = createKnifeAudioEngine(oac, oac.destination, { seed: sd });
  for (const m of vm.knives.modules) m.registerAudio(eng);
  const r = fn(eng);
  const buf = await oac.startRendering();
  let peak = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
  return { wav: wavBase64(buf), peak, stats: eng.stats(), extra: r ?? null };
}

// ---- Playwright API
const IDS = ['m9', 'butterfly', 'karambit'];
const knifeIdx = (k) => (typeof k === 'number' ? k : Math.max(0, IDS.indexOf(k)));
window.KH = {
  ready: vm.ready.then((k) => !!k),
  vm, engine, P, CLIPS, TUNE, RARE, VIEWMODEL,
  manual(on = true) { P.manual = !!on; },
  /** n fixed 60 Hz steps, rendering each */
  step(n = 1) { for (let i = 0; i < n; i++) { stepSim(H); renderFrame(H, 0); } return KH.state(); },
  renderNow() { renderFrame(0, 0); },
  key(code) { const a = KEYACT[code]; if (a) act(a); else if (code === 'Mouse0') act('light'); else if (code === 'Mouse2') act('heavy'); return KH.state(); },
  act,
  /** show knife i (0 m9, 1 butterfly, 2 karambit) fresh: deploy from its first frame */
  select(k, { settle = true } = {}) { const i = knifeIdx(k); equip('knife', i, true); if (settle) for (let s = 0; s < 3; s++) { stepSim(H); renderFrame(H, 0); } return KH.state(); },
  /** exact still: knife k in anim ('draw' | 'idle' | 'inspect' | 'inspect_return' | 'light1' | 'light2' | 'heavy') at clip time t */
  pose(k, anim, t = 0, variant = '') {
    const i = knifeIdx(k);
    if (P.weapon !== 'knife' || P.sim.idx !== i || vm.knives.shownIdx() !== i) { equip('knife', i, true); for (let s = 0; s < 40; s++) { stepSim(H); renderFrame(H, 0); } }
    const s = P.sim; s.anim = anim; s.variant = variant; s.t = t; s.age = 1; s.seq++; s.blendKind = 'none'; s.cool = 0; s.hitPending = null;
    renderFrame(0, 0); renderFrame(0, 0);
    return KH.state();
  },
  state() {
    const s = P.sim, k = vm.knives;
    return { weapon: P.weapon, idx: s.idx, anim: s.anim, state: stateOf(s.anim), variant: s.variant, t: +s.t.toFixed(4), seq: s.seq, clip: s.clip, queued: s.queued,
      shown: k ? k.shownIdx() : -1, layers: k && k.shownIdx() >= 0 ? k.module(k.shownIdx()).layerInfo?.() : [], fov: +vm.cam.fov.toFixed(2) };
  },
  measure() { return vm.knives ? vm.knives.measure(vm.scene, vm.cam) : null; },
  /** composition over a whole clip: measures every 1/fps s; returns per-frame data + worst values */
  timeline(k, anim, { fps = 30, variant = '' } = {}) {
    const i = knifeIdx(k), name = clipName(i, anim, variant), c = CLIPS[name];
    const frames = [];
    for (let t = 0; t <= c.dur + 1e-6; t += 1 / fps) {
      KH.pose(i, anim, Math.min(t, c.dur - 1e-4), variant);
      const m = KH.measure();
      frames.push({ t: +t.toFixed(3), all: m?.all, knife: m?.knife, tip: m?.tip, fist: m?.fist });
    }
    const ok = frames.filter((f) => f.all);
    return {
      clip: name, dur: c.dur, frames,
      worst: {
        tipOff: frames.filter((f) => f.tip && !f.tip.inside).map((f) => f.t),
        tipMinY: Math.min(...frames.filter((f) => f.tip?.inside).map((f) => f.tip.y)),
        topMin: Math.min(...ok.map((f) => f.all.y0)), knifeTopMin: Math.min(...ok.filter((f) => f.knife).map((f) => f.knife.y0)),
        leftMin: Math.min(...ok.map((f) => f.all.x0)), knifeLeftMin: Math.min(...ok.filter((f) => f.knife).map((f) => f.knife.x0)),
        areaMax: Math.max(...ok.map((f) => f.all.area)),
      },
    };
  },
  /** WAV (base64) of a clip's sounds (the knife's registered synths), rendered offline */
  clipAudio(clipName2, { seconds = null, timeScale = null, seed: sd = 1 } = {}) {
    const c = CLIPS[clipName2]; if (!c) throw new Error('no clip ' + clipName2);
    const ts = timeScale ?? TUNE.knife[c.knife].timeScale;
    return offline(seconds ?? c.dur / ts + 0.6, (eng) => eng.previewClip(c, { timeScale: ts, offset: TUNE.eventOffset }).length, { seed: sd });
  },
  /** WAV (base64) of one sound */
  soundAudio(key, name, opts = {}, { seconds = 0.8, seed: sd = 1 } = {}) {
    return offline(seconds, (eng) => !!eng.play(name, 0.02, { knife: key, noDetune: opts.noDetune ?? true, ...opts }), { seed: sd });
  },
  /** WAV of an F/R spam pattern on the audio engine (polyphony / steal check): events = [[t, key, name, opts]] */
  patternAudio(events, { seconds = 3, seed: sd = 1 } = {}) {
    return offline(seconds, (eng) => { for (const [t, key, name, o] of events) eng.play(name, t, { knife: key, ...(o || {}) }); return eng.stats(); }, { seed: sd });
  },
  get panel() { return panel; },
};
