// Live single-plant preview: orbit controls, ground disc, soft shadows.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { makeRenderer, makeStage } from './stage.js';
import { generatePlant } from './veg.js';
import { plantToObject, disposeObject } from './plantObject.js';
import { getMaterials } from './materials.js';

export class Preview {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = makeRenderer(canvas);
    const st = makeStage(this.renderer, { shadowSize: 2048, shadowExtent: 12 });
    Object.assign(this, st);
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.05, 500);
    this.camera.position.set(14, 7, 18);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.addEventListener('change', () => this.dirty = true);
    const gm = getMaterials().ground.clone();
    gm.map = gm.map.clone(); gm.map.needsUpdate = true; gm.map.repeat.set(10, 10);
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), gm);
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    this.scene.fog = new THREE.Fog(0xc4ccd0, 60, 160);
    this.obj = null; this.key = ''; this.dirty = true; this.stats = null;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    const loop = () => { requestAnimationFrame(loop); this.controls.update(); if (this.dirty) { this.dirty = false; this.renderer.render(this.scene, this.camera); } };
    loop();
  }
  resize() {
    const el = this.canvas.parentElement, w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true;
  }
  show(type, params, refit = false) {
    const t0 = performance.now();
    const plant = generatePlant(type, params);
    if (this.obj) { this.scene.remove(this.obj); disposeObject(this.obj); this.obj.traverse((c) => { if (c.isMesh && !c.isInstancedMesh) c.geometry.dispose(); }); }
    this.obj = plantToObject(plant);
    if (type === 'hedge') this.obj.rotation.y = 0;
    this.scene.add(this.obj);
    this.stats = { ...plant.stats, ms: performance.now() - t0 };
    const H = params.height, R = type === 'hedge' ? Math.max(params.canopyRadius, (params.hedgeLength || 6) / 2) : params.canopyRadius;
    const size = Math.max(H, R * 2, 0.6);
    const gr = Math.max(30, size * 14);
    this.ground.scale.set(gr, 1, gr);
    this.ground.material.map.repeat.set(gr / 4, gr / 4);
    this.aimSun(new THREE.Vector3(0, H * 0.4, 0), Math.max(2, Math.max(H, R) * 1.25));
    if (refit || this.lastType !== type) {
      const d = size * 2.0 + 0.7;
      this.controls.target.set(0, H * 0.45, 0);
      const dir = new THREE.Vector3(0.62, type === 'grass' || type === 'flowers' ? 0.55 : 0.26, 0.74).normalize();
      this.camera.position.copy(this.controls.target).addScaledVector(dir, d);
      this.camera.near = Math.max(0.02, d / 200); this.camera.far = d * 20; this.camera.updateProjectionMatrix();
      this.scene.fog.near = d * 2.5; this.scene.fog.far = d * 7;
      this.lastType = type;
    }
    this.dirty = true;
    return this.stats;
  }
}
