// Lane B interior: Curry Student Center (柯里学生中心). r4 stacking (research/interiors/curry-student-center/stacking.md):
// (r4.1) street doors land on the user's 1st floor = NEU Ground (L1 0.15; the real sunken entry is outside: canopy forecourt steps,
// a slope at the other entrance); the NW court door keeps the exterior's 0.6 landing + 3 steps down. L1 holds
// food court, Starbucks/afterHOURS, Crossroads, Indoor Quad pit, West Addition dining); the user's 2nd floor = NEU First (F1 4.3:
// Quad upper floor, gallery, WA mezzanine, Gallery 360 link to Ell Hall). Plan traced from the official venue packets (plan.json 'fit').
// Geometry: Blender generator assets/blender/interiors/curry-student-center.py (plan in research/interiors/curry-student-center/plan.json,
// georeferenced to src/world/b/core/curry-student-center.js), exported GLB embedded as base64.
// Door coordinates come from georef.door_world() (python3 -I assets/blender/interiors/curry-student-center/georef.py).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/curry-student-center.glb.js';

const L1 = 0.15;   // plan.json levels.L1 (user 1st floor = NEU Ground)
const LAND = 0.6;  // plan.json levels.landing: inside landing of the NW court door only (= exterior court landing), 3 steps down to L1
const SILL = 0.15; // exterior door threshold (outside)
const COURT = 0.6; // NW court landing (exterior, outside)

registerInterior({
  id: 'curry-student-center',
  name: 'Curry Student Center',
  zh: '柯里学生中心',
  center: [135.7, 76.1],
  cullRadius: 110,
  floorY: L1,
  doors: [
    { label: 'Main entrance (Curry canopy)', zh: '主入口（红色雨棚）', out: { x: 103.71, y: SILL, z: 67.2, yaw: -1.079 }, in: { x: 108.12, y: L1, z: 64.83, yaw: -2.65 }, radius: 3 },
    { label: 'Northwest court entrance', zh: '西北庭院入口', out: { x: 111.13, y: COURT, z: 73.54, yaw: -1.079 }, in: { x: 114.36, y: LAND, z: 71.82, yaw: -1.079 }, radius: 2.5 },
    { label: 'South entrance (Snell Quad)', zh: '南门（斯内尔广场）', out: { x: 150.4, y: SILL, z: 102.65, yaw: 0.492 }, in: { x: 149.22, y: L1, z: 100.44, yaw: 0.492 }, radius: 3 },
    { label: 'Southwest entrance', zh: '西南门', out: { x: 123.42, y: SILL, z: 108.83, yaw: -1.079 }, in: { x: 125.62, y: L1, z: 107.64, yaw: -1.079 }, radius: 2.5 },
    { label: 'West Addition entrance', zh: '西翼入口', out: { x: 103.08, y: SILL, z: 95.22, yaw: -1.079 }, in: { x: 105.28, y: L1, z: 94.04, yaw: -1.079 }, radius: 3 },
    // [E] atrium elevator (plan.json elevators.elev_atrium, stand points 0.9 m outside each shaft door on the axis v 14.56, from the
    // circulation zone): `out` = L1 at the +u door (plan 17.90, 14.56), `in` = F1 on the bridge at the -u door (plan 13.08, 14.56).
    // Arrival poses face away from the doors. |dy| = 4.15 > 3, so doors.js never cross-triggers the two points.
    { label: 'Elevator: 1st / 2nd floor', zh: '电梯：一楼 / 二楼', radius: 1.0,
      out: { x: 136.3, y: L1, z: 92.21, yaw: -1.079 }, in: { x: 132.05, y: 4.3, z: 94.49, yaw: 2.063 } },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
