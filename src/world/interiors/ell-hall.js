// Lane B interior: Ell Hall (ell-hall) -- lobby, Blackman Auditorium foyer, main corridors (level 2 = entrance level),
// r3: NU tunnel from the Curry portal, Ground Floor corridor (0.15) and the two stairs up to the lobby (1.75).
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
    // r3 tunnel doors on Blackman's west face (research/interiors/ell-hall/r3-brief.md section 7; R3-D0, the CSC portal at
    // Curry v 63.05 since r6.7 (68.5 in r6.2-r6.6), is a walk-through, no door). Poses = georef.door_pose_c(0.8, v, 0, '-u') outside (walk grade y 0)
    // on the west walk, door_pose_c(4.35, v, 0.15, '+v') inside the tunnel (Curry frame; v from the Street View / OSM west-wall solve)
    {
      label: 'Tunnel door "Ell Hall" (Blackman west side)', zh: '隧道门 “Ell Hall”（Blackman 西侧）',
      out: { x: 82.89, y: 0, z: 28.78, yaw: 2.063 },
      in: { x: 86.02, y: 0.15, z: 27.1, yaw: 0.492 },
      radius: 1.5,
    },
    {
      label: 'Tunnel exit (Blackman west side)', zh: '隧道出口（Blackman 西侧）',
      out: { x: 91.18, y: 0, z: 44.24, yaw: 2.063 },
      in: { x: 94.31, y: 0.15, z: 42.57, yaw: 0.492 },
      radius: 1.5,
    },
    // TEMPORARY seam door (lead, 2026-12-22): lane A's exterior colliders (Blackman K.collide north edge + Ell's south-face
    // ring, y 0-19.5) close the tunnel at the Blackman/Ell seam, Curry v 105.45 (requests.md #38/#39, re-pinged in #44).
    // Remove this door once those openings are cut. Poses = door_pose_c(4.35, 104.4, 0.15, '-v') on the Blackman side,
    // door_pose_c(4.35, 106.5, 0.15, '+v') on the Ell side.
    {
      label: 'Tunnel → Ell Hall Ground Floor', zh: '隧道 → 埃尔楼地下层',
      out: { x: 81.91, y: 0.15, z: 19.43, yaw: 3.634 },
      in: { x: 80.92, y: 0.15, z: 17.58, yaw: 0.492 },
      radius: 1.2,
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
