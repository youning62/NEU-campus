// Lane B interior: EXP (东北大学 EXP 科研大楼), 815 Columbus Ave. Ground-floor public spaces (main vestibule + double-height
// stair hall, robotics high bay, E-W corridor between the east (ISEC plaza side) and west (busway side) doors) + the
// 2nd-floor Ideation / lounges / cafe reached by the front stair, with the spiral stair. Plan: research/interiors/exp/
// plan.json (plan.py; fitted to the official BPDA PNF 2019 Level 1/2 plans, see brief.md),
// georeferenced to src/world/b/columbus/exp.js. Geometry: Blender generator assets/blender/interiors/exp.py -> GLB (base64).
// Door coordinates come from georef.door_world() (python3 -I assets/blender/interiors/exp/georef.py).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/exp.glb.js';

registerInterior({
  id: 'exp',
  name: 'EXP',
  zh: 'EXP 科研大楼',
  center: [128.6, 300.4],
  cullRadius: 95,
  floorY: 0,
  doors: [
    { label: 'Main entrance (Columbus Ave)', zh: '主入口（哥伦布大道）', out: { x: 135.6, y: 0, z: 332.8, yaw: 0.697 }, in: { x: 131.56, y: 0, z: 327.97, yaw: 0.697 }, radius: 3 },
    { label: 'East entrance (ISEC plaza side)', zh: '东入口（ISEC 广场一侧）', out: { x: 161.92, y: 0, z: 286.0, yaw: 2.041 }, in: { x: 156.3, y: 0, z: 288.86, yaw: 2.041 }, radius: 2.5 },
    { label: 'West entrance (busway / Ruggles side)', zh: '西入口（公交道 / Ruggles 一侧）', out: { x: 102.86, y: 0, z: 330.99, yaw: -0.986 }, in: { x: 108.13, y: 0, z: 327.52, yaw: -0.986 }, radius: 2.5 },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
