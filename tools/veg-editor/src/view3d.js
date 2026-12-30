// 3D overview / walk preview: base map as a ground texture, OSM buildings extruded to their heights, all planted
// vegetation batched (one draw call per material).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { makeRenderer, makeStage } from './stage.js';
import { CAMPUS } from './campus.js';
import { drawBase, PAL3D } from './map2d.js';
import { drawZones } from './zones.js';
import { generatePlant } from './veg.js';
import { batchPlants, disposeObject } from './plantObject.js';

function buildingsGeometry() {
  const pos = [], nrm = [], col = [];
  const wall = [0.62, 0.59, 0.55], roof = [0.45, 0.44, 0.42];
  for (const b of CAMPUS.buildings) {
    let p = b.p.map(([x, z]) => new THREE.Vector2(x, z));
    if (p.length < 3) continue;
    if (THREE.ShapeUtils.isClockWise(p)) p = p.reverse();
    const h = Math.max(3, b.h || 10);
    const tint = 0.9 + ((b.p.length * 7919) % 100) / 1000;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], c = p[(i + 1) % p.length];
      const dx = c.x - a.x, dz = c.y - a.y, L = Math.hypot(dx, dz) || 1;
      const n = [dz / L, 0, -dx / L];
      const quad = [[a.x, 0, a.y], [c.x, 0, c.y], [c.x, h, c.y], [a.x, 0, a.y], [c.x, h, c.y], [a.x, h, a.y]];
      for (const q of quad) { pos.push(...q); nrm.push(...n); col.push(wall[0] * tint, wall[1] * tint, wall[2] * tint * (q[1] > 0 ? 1 : 0.92)); }
    }
    const tris = THREE.ShapeUtils.triangulateShape(p, []);
    for (const t of tris) for (const i of [t[0], t[2], t[1]]) { pos.push(p[i].x, h, p[i].y); nrm.push(0, 1, 0); col.push(...roof); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

export class View3D {
  constructor(canvas, app) {
    this.canvas = canvas; this.app = app;
    this.renderer = makeRenderer(canvas);
    const st = makeStage(this.renderer, { shadowSize: 2048, shadowExtent: 90 });
    Object.assign(this, st);
    this.scene.fog = new THREE.Fog(0xc2cad0, 350, 1400);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.3, 4000);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.maxPolarAngle = Math.PI * 0.48; this.controls.screenSpacePanning = false;
    this.controls.minDistance = 3; this.controls.maxDistance = 1500;
    this.plants = null; this.cache = new Map(); this.dirtyPlants = true; this.walk = null; this.keys = {};
    this.buildGround();
    const bm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
    this.buildings = new THREE.Mesh(buildingsGeometry(), bm);
    this.buildings.castShadow = true; this.buildings.receiveShadow = true;
    this.scene.add(this.buildings);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    this.bindWalk();
    this.active = false; this.clock = new THREE.Clock(); this.needs = 2;
    this.controls.addEventListener('change', () => { this.needs = Math.max(this.needs, 1); });
    // render on demand only (camera moved / scene changed): keeps laptops cool and the UI responsive
    const loop = () => {
      requestAnimationFrame(loop);
      const dt = Math.min(0.1, this.clock.getDelta());
      if (!this.active) return;
      const moved = this.walk ? this.stepWalk(dt) : this.controls.update();
      if (moved) this.needs = Math.max(this.needs, 1);
      if (this.needs > 0) { this.needs--; this.renderNow(); }
    };
    loop();
  }
  buildGround() {
    const B = CAMPUS.bounds, W = B.x1 - B.x0, H = B.z1 - B.z0;
    const ppm = 2.4; // texture pixels per metre
    const cw = Math.min(4096, Math.round(W * ppm)), chh = Math.min(4096, Math.round(H * ppm));
    const c = document.createElement('canvas'); c.width = cw; c.height = chh;
    this.groundCanvas = c;
    this.groundTex = new THREE.CanvasTexture(c);
    this.groundTex.colorSpace = THREE.SRGBColorSpace; this.groundTex.anisotropy = 8;
    this.paintGround();
    const g = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2).translate(B.x0 + W / 2, 0, B.z0 + H / 2);
    this.ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: this.groundTex, roughness: 0.95, metalness: 0 }));
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000).rotateX(-Math.PI / 2).translate(0, -0.05, 0), new THREE.MeshStandardMaterial({ color: 0x77756e, roughness: 1 }));
    this.scene.add(far);
  }
  /** repaint the ground texture (vector map + optional custom base image) */
  paintGround() {
    const B = CAMPUS.bounds, c = this.groundCanvas, ctx = c.getContext('2d');
    const sx = c.width / (B.x1 - B.x0), sz = c.height / (B.z1 - B.z0);
    ctx.setTransform(sx, 0, 0, sz, -B.x0 * sx, -B.z0 * sz);
    const bi = this.app.state.baseImage;
    const img = () => {
      if (!bi.img || !bi.visible) return;
      ctx.save(); ctx.globalAlpha = bi.opacity; ctx.translate(bi.cx, bi.cz); ctx.rotate((bi.rot * Math.PI) / 180);
      ctx.drawImage(bi.img, -bi.width / 2, -bi.height / 2, bi.width, bi.height); ctx.restore();
    };
    drawBase(ctx, PAL3D, sx, { image: img, vectorAlpha: bi.img && bi.visible ? this.app.state.layers.vectorAlpha : 1, bldEdge: false });
    drawZones(ctx, this.app.sortedZones(), sx, null, null, true); // drawn zones on top, in layer order
    // subtle noise so lawns don't look flat
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.globalAlpha = 0.06;
    for (let i = 0; i < 60000; i++) { ctx.fillStyle = rnd() < 0.5 ? '#000' : '#fff'; ctx.fillRect(rnd() * c.width, rnd() * c.height, 2, 2); }
    ctx.globalAlpha = 1;
    this.groundTex.needsUpdate = true; this.needs = 2;
  }
  renderNow() {
    const tgt = this.walk ? this.camera.position.clone().add(this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(40)) : this.controls.target;
    this.aimSun(new THREE.Vector3(tgt.x, 0, tgt.z), Math.min(260, Math.max(40, this.camera.position.distanceTo(tgt) * 1.1)));
    this.renderer.render(this.scene, this.camera);
  }
  resize() {
    const el = this.canvas.parentElement, w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.needs = 2;
  }
  plantFor(inst) {
    const key = inst.type + '|' + JSON.stringify(inst.params);
    let p = this.cache.get(key);
    if (!p) { p = generatePlant(inst.type, inst.params); this.cache.set(key, p); }
    return p;
  }
  rebuildPlants() {
    if (this.plants) { this.scene.remove(this.plants); disposeObject(this.plants); this.plants = null; }
    const insts = this.app.state.instances;
    const t0 = performance.now();
    const used = new Set();
    const items = insts.map((inst) => {
      const plant = this.plantFor(inst); used.add(inst.type + '|' + JSON.stringify(inst.params));
      const m = new THREE.Matrix4().makeRotationY(inst.rotationY || 0).setPosition(inst.position.x, inst.position.y || 0, inst.position.z);
      return { plant, matrix: m };
    });
    for (const k of [...this.cache.keys()]) if (!used.has(k)) { const p = this.cache.get(k); for (const w of p.wood || []) w.geo?.dispose(); this.cache.delete(k); }
    if (items.length) { this.plants = batchPlants(items); this.scene.add(this.plants); }
    let tris = 0, inst = 0;
    for (const it of items) { tris += it.plant.stats.tris; inst += it.plant.stats.inst; }
    this.stats = { plants: items.length, tris, inst, ms: performance.now() - t0, draws: this.plants ? this.plants.children.length : 0 };
    this.dirtyPlants = false; this.needs = 2;
    return this.stats;
  }
  activate(on, focus) {
    this.active = on;
    if (!on) { this.setWalk(false); return; }
    this.resize();
    if (this.dirtyPlants) this.rebuildPlants();
    if (focus) this.focus(focus);
  }
  focus({ x, z, dist = 120 }) {
    this.controls.target.set(x, 0, z);
    this.camera.position.set(x + dist * 0.55, dist * 0.62, z + dist * 0.75);
    this.controls.update(); this.needs = 2;
  }
  bindWalk() {
    window.addEventListener('keydown', (e) => { if (this.walk) { this.keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); } });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    let drag = null;
    this.canvas.addEventListener('pointerdown', (e) => { if (this.walk) { drag = { x: e.clientX, y: e.clientY }; this.canvas.setPointerCapture(e.pointerId); } });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.walk || !drag) return;
      this.walk.yaw -= (e.clientX - drag.x) * 0.004; this.walk.pitch = Math.max(-1.3, Math.min(1.3, this.walk.pitch - (e.clientY - drag.y) * 0.004));
      drag = { x: e.clientX, y: e.clientY }; this.needs = Math.max(this.needs, 1);
    });
    this.canvas.addEventListener('pointerup', () => { drag = null; });
  }
  setWalk(on) {
    if (on && !this.walk) {
      const t = this.controls.target, c = this.camera.position;
      const yaw = Math.atan2(-(t.x - c.x), -(t.z - c.z));
      this.walk = { yaw, pitch: -0.05 };
      this.camera.position.set(t.x, 1.7, t.z);
      this.controls.enabled = false; this.needs = 2;
    } else if (!on && this.walk) {
      const d = this.camera.getWorldDirection(new THREE.Vector3());
      this.controls.target.set(this.camera.position.x + d.x * 30, 0, this.camera.position.z + d.z * 30);
      this.camera.position.y = 40; this.walk = null; this.controls.enabled = true; this.controls.update(); this.needs = 2;
    }
  }
  stepWalk(dt) {
    const k = this.keys, sp = (k.ShiftLeft || k.ShiftRight ? 12 : 4) * dt;
    const f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const { yaw, pitch } = this.walk;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    this.camera.position.x += (fx * f - fz * r) * sp; this.camera.position.z += (fz * f + fx * r) * sp;
    this.camera.position.y = 1.7;
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ');
    return f !== 0 || r !== 0;
  }
}
