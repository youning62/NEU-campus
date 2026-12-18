// Lane B interior: Curry Student Center (柯里学生中心), entrance level: Indoor Quad (pit + upper level + atrium), food court,
// Starbucks/afterHOURS, West Addition (tiers + mezzanine). Plan r2 traced from the official venue packets (plan.json 'fit').
// Geometry: Blender generator assets/blender/interiors/curry-student-center.py (plan in research/interiors/curry-student-center/plan.json,
// georeferenced to src/world/b/core/curry-student-center.js), exported GLB embedded as base64.
// Door coordinates come from georef.door_world() (python3 -I assets/blender/interiors/curry-student-center/georef.py).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/curry-student-center.glb.js';

const UP = 1.05;   // plan.json levels.upper (Indoor Quad upper level = entrance level inside)
const SILL = 0.15; // exterior door threshold (entry hall, vestibule landings, West Addition bottom tier)
const COURT = 0.6; // NW court landing (exterior) and the landing just inside it

registerInterior({
  id: 'curry-student-center',
  name: 'Curry Student Center',
  zh: '柯里学生中心',
  center: [135.7, 76.1],
  cullRadius: 110,
  floorY: UP,
  doors: [
    { label: 'Main entrance (Curry canopy)', zh: '主入口（红色雨棚）', out: { x: 103.71, y: SILL, z: 67.2, yaw: -1.079 }, in: { x: 108.12, y: SILL, z: 64.83, yaw: -2.094 }, radius: 3 },
    { label: 'Northwest court entrance', zh: '西北庭院入口', out: { x: 111.13, y: COURT, z: 73.54, yaw: -1.079 }, in: { x: 114.36, y: COURT, z: 71.82, yaw: -1.079 }, radius: 2.5 },
    { label: 'South entrance (Snell Quad)', zh: '南门（斯内尔广场）', out: { x: 150.4, y: SILL, z: 102.65, yaw: 0.492 }, in: { x: 149.22, y: SILL, z: 100.44, yaw: 0.492 }, radius: 3 },
    { label: 'Southwest entrance', zh: '西南门', out: { x: 123.42, y: SILL, z: 108.83, yaw: -1.079 }, in: { x: 125.62, y: SILL, z: 107.64, yaw: -1.079 }, radius: 2.5 },
    { label: 'West Addition entrance', zh: '西翼入口', out: { x: 103.08, y: SILL, z: 95.22, yaw: -1.079 }, in: { x: 105.28, y: SILL, z: 94.04, yaw: -1.079 }, radius: 3 },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
