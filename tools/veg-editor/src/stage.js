// Renderer + lighting shared by the preview and the 3D overview: ACES filmic, exposure 0.9, sRGB output, soft shadows,
// RoomEnvironment IBL (dimmed), low hemisphere fill and a warm sun.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.9;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#7f9fbf'); gr.addColorStop(0.55, '#b9c8d6'); gr.addColorStop(1, '#d9d6cc');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeStage(renderer, { shadowSize = 2048, shadowExtent = 20 } = {}) {
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();
  const hemi = new THREE.HemisphereLight(0xc4d4e4, 0x4d4436, 0.32);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -shadowExtent; sc.right = sc.top = shadowExtent; sc.near = 0.5; sc.far = shadowExtent * 6;
  scene.add(sun, sun.target);
  const sunDir = new THREE.Vector3(-0.55, 0.72, 0.42).normalize();
  /** keep the sun's shadow frustum centred on a point of interest */
  function aimSun(target, extent = shadowExtent) {
    sc.left = sc.bottom = -extent; sc.right = sc.top = extent; sc.far = extent * 6; sc.updateProjectionMatrix();
    sun.target.position.copy(target);
    sun.position.copy(target).addScaledVector(sunDir, extent * 2.5);
  }
  aimSun(new THREE.Vector3());
  return { scene, sun, hemi, aimSun };
}
