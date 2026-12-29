// Preview of the RedEye van. Build it with: node tools/redeye-preview/build.mjs
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createRedEyeVan, updateRedEyeWheels } from '../../src/world/life/redeyeVan.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x3a3c40);
// Reflections: the clear-coat paint and the glass need an environment map to look glossy.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;

const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x3a3530, 0.6);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(6, 10, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
scene.add(hemi, sun);

const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const van = createRedEyeVan();
scene.add(van);

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.2, 0);
const VIEWS = {
  left: [14, 1.3, 0], right: [-14, 1.3, 0], front: [0, 1.4, 13], rear: [0, 1.4, -13],
  top: [0, 16, 0.001], bottom: [0, -12, 0.001], three: [7, 3.2, 8],
};
function setView(name) {
  const p = VIEWS[name];
  camera.position.set(p[0], p[1], p[2]);
  ground.visible = name !== 'bottom';
  controls.update();
}
setView('three');
window.__setView = setView;

let driving = false, night = false, t = 0;
document.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => setView(b.dataset.view));
document.getElementById('drive').onclick = (e) => { driving = !driving; e.target.classList.toggle('on', driving); };
document.getElementById('night').onclick = (e) => {
  night = !night; e.target.classList.toggle('on', night);
  sun.intensity = night ? 0.15 : 1.6; hemi.intensity = night ? 0.08 : 0.6;
  scene.environmentIntensity = night ? 0.1 : 0.6;
  van.userData.setLights(night, false);
};
window.__night = () => document.getElementById('night').click();

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (driving) {
    // drive a 9 m circle: speed 4 m/s, steer chosen for that radius
    const speed = 4, radius = 9;
    t += dt;
    const a = t * speed / radius;
    van.position.set(Math.cos(a) * radius - radius, 0, Math.sin(a) * radius);
    van.rotation.y = -a;
    updateRedEyeWheels(van, speed * dt, -Math.atan(3.52 / radius)); // this circle turns right
  }
  controls.update();
  renderer.render(scene, camera);
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
