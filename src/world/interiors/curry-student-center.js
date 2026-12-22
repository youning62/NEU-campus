// Lane B interior: Curry Student Center (柯里学生中心). r5 (2026-12-21): the user's 1st floor only (NEU Ground), rebuilt from
// the PCA ground-floor plan the user supplied (traced + georeferenced in research/interiors/curry-student-center/plan_l1_r5.json,
// notes in r5-l1-notes.md). Level table: L1 0.15 = food court, hall, dining band, sunken dining pit, market, corridor,
// Starbucks lower floor; RIM 0.75 = Starbucks bar platform; r6: West Addition rims + bump at 0.45 (2 risers above L1).
// r6 (2026-12-22): Starbucks south liner follows lane A's 3 m south arcade (storefront v 3.0). r5.1: corridor rebuilt from the user's walk-through (tunnel portal to Ell, Campus Store, info
// desk, east exit), Starbucks raised platform + ring parapet + stair (left) / ramp (right). Upper floors, the elevator and the Gallery 360 link are not built in r5 (2nd floor comes later).
// Geometry: Blender generator assets/blender/interiors/curry-student-center.py (zone_l1.py), GLB embedded as base64.
// Door `out` points stand outside the exterior module's doors (src/world/b/core/curry-student-center.js, read only);
// `in` points stand just inside them on the r5 floors (plan (u, v) in comments).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/curry-student-center.glb.js';

const L1 = 0.15;   // 1st floor
const WA_RIM = 0.45; // r6: West Addition rims + bump (2 risers above the pit; photos 6/7 of 2026-12-22)
const SILL = 0.15; // exterior door threshold (outside)
const COURT = 0.6; // NW court landing (exterior, outside)

registerInterior({
  id: 'curry-student-center',
  name: 'Curry Student Center',
  zh: '柯里学生中心',
  center: [128.0, 82.0],
  cullRadius: 110,
  floorY: L1,
  doors: [
    // canopy door (exterior E1 face u 2.3, v 52) -> plan "diamond" vestibule (u 3.9, v 54.4), flat corridor floor at L1
    // (r5.3: no stairs inside the door; lane A handles that entrance)
    { label: 'Main entrance (Curry canopy)', zh: '主入口（红色雨棚）', out: { x: 103.71, y: SILL, z: 67.2, yaw: -1.079 }, in: { x: 105.14, y: L1, z: 63.71, yaw: -1.079 }, radius: 3 },
    // NW court door (exterior u 7.0, v 42.9, landing 0.6) -> hall band north of the dining (u 9.6, v 43.5)
    { label: 'Northwest court entrance', zh: '西北庭院入口', out: { x: 111.13, y: COURT, z: 73.54, yaw: -1.079 }, in: { x: 115.31, y: L1, z: 70.63, yaw: -1.079 }, radius: 2.5 },
    // south door (r6: lane A's arcade storefront door u 25.4, v 3.0): out = arcade floor W(25.4, 1.5) at the rail gap of the
    // stoop; in = Starbucks lower floor W(25.4, 4.6), inside the new liner (v 3.27)
    { label: 'South entrance (Snell Quad, Starbucks)', zh: '南门（斯内尔广场，星巴克）', out: { x: 149.08, y: SILL, z: 100.18, yaw: 0.492 }, in: { x: 147.61, y: L1, z: 97.45, yaw: 0.492 }, radius: 3 },
    // SW door (exterior u 0, v 6.0) -> SW stair enclosure (u 0.95, v 6.3), then north into the hall
    { label: 'Southwest entrance', zh: '西南门', out: { x: 123.42, y: SILL, z: 108.83, yaw: -1.079 }, in: { x: 125.26, y: L1, z: 107.5, yaw: 0.492 }, radius: 2.5 },
    // West Addition door (exterior west face u -11.5, v 27.6) -> the bump (u -10.0, v 27.6), r6: 2 risers above the pit
    { label: 'West Addition entrance', zh: '西翼入口', out: { x: 103.08, y: SILL, z: 95.22, yaw: -1.079 }, in: { x: 105.55, y: WA_RIM, z: 93.9, yaw: -1.079 }, radius: 3 },
    // r5.1 corridor east-end exit (plan exit vestibule, u 37.6 v 54.0; faces Mugar Life Sciences, Dodge Hall's ramp on its
    // left). The exterior has no door at the plan position (u 38.8): `out` uses its nearest east-facing door, the NE
    // service door on the u = 48.9 face (v 52.25), see research/interiors/requests.md
    { label: 'East exit (toward Mugar Life Sciences)', zh: '东出口（面向 Mugar 生命科学楼）', out: { x: 146.87, y: SILL, z: 43.78, yaw: 2.063 }, in: { x: 135.03, y: L1, z: 48.14, yaw: 2.063 }, radius: 2.5 },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
