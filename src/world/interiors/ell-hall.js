// Lane B interior: Ell Hall (ell-hall) -- lobby, Blackman Auditorium foyer, main corridors (level 2 = entrance level).
// Geometry: Blender generator assets/blender/interiors/ell-hall.py (zones in assets/blender/interiors/ell-hall/), placed
// with the georeference in assets/blender/interiors/ell-hall/georef.py; brief: research/interiors/ell-hall/brief.md.
// Door poses below are georef.door_pose() outputs (plan u 23.22 = centre entrance; out v -2.2 on the terrace, in v 1.6).
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/ell-hall.glb.js';

registerInterior({
  id: 'ell-hall',
  name: 'Ell Hall',
  zh: '埃尔楼',
  center: [92.5, 0.6],
  cullRadius: 110,
  floorY: 1.75,
  doors: [
    // 3 entrance door pairs (plan u 19.37 / 23.22 / 27.07, 3.85 m apart -> radius 1.8 so the prompts don't overlap);
    // poses = georef.door_pose(u, -2.2, 1.75, '-v') outside on the terrace, door_pose(u, 1.6, 1.76, '+v') inside
    {
      label: 'West entrance (Krentzman Quad)', zh: '西入口（克伦茨曼广场）',
      out: { x: 83.48, y: 1.75, z: -8.84, yaw: 0.463 },
      in: { x: 85.17, y: 1.76, z: -5.45, yaw: 3.605 },
      radius: 1.8,
    },
    {
      label: 'Main entrance (Krentzman Quad)', zh: '正门（克伦茨曼广场）',
      out: { x: 86.87, y: 1.75, z: -10.66, yaw: 0.465 },
      in: { x: 88.57, y: 1.76, z: -7.27, yaw: 3.606 },
      radius: 1.8,
    },
    {
      label: 'East entrance (Krentzman Quad)', zh: '东入口（克伦茨曼广场）',
      out: { x: 90.25, y: 1.75, z: -12.48, yaw: 0.466 },
      in: { x: 91.96, y: 1.76, z: -9.1, yaw: 3.608 },
      radius: 1.8,
    },
  ],
  async build(ctx, group) {
    await loadInteriorGLB(ctx, group, b64);
    // Interior "fill light" without scene lights (a PointLight/AmbientLight would cost every material in the scene):
    // non-emissive surfaces (metals at half strength) get a self-light whose tint runs from warm by day (offsets the cool
    // sky-only light inside the shell: lobby floor R/G 1.15 vs photo003 1.12) to near-neutral warm white at night.
    // Values from the materials specialist's r2 tests (research/interiors/ell-hall/materials-notes.md, R2-1).
    const fill = [];
    group.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const m = o.material;
      if (!m.emissive || m.emissive.getHex() !== 0) return;
      m.userData.fc = m.color.clone().multiplyScalar(m.metalness > 0.5 ? 0.5 : 1);
      fill.push(m);
    });
    const dayTint = new THREE.Color(1, 0.55, 0.25), nightTint = new THREE.Color(1, 0.95, 1.0), tint = new THREE.Color();
    ctx.time?.onChange?.((t) => {
      const n = t.night || 0;
      tint.copy(dayTint).lerp(nightTint, n);
      for (const m of fill) { m.emissive.copy(m.userData.fc).multiply(tint); m.emissiveIntensity = 0.20 + 0.34 * n; }
    });
  },
});
