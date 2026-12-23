// Lane B interior: Curry Student Center (柯里学生中心). r5 (2026-12-21): the user's 1st floor only (NEU Ground), rebuilt from
// the PCA ground-floor plan the user supplied (traced + georeferenced in research/interiors/curry-student-center/plan_l1_r5.json,
// notes in r5-l1-notes.md). Level table: L1 0.15 = food court, hall, dining band, sunken dining pit, market, corridor,
// Starbucks lower floor; RIM 0.75 = Starbucks bar platform; r6: West Addition rims + bump at 0.45 (2 risers above L1).
// r6 (2026-12-22): Starbucks south liner follows lane A's 3 m south arcade (storefront v 3.0). r6.1: red-canopy vestibule +
// entry lobby + open CSC portal to Ell's tunnel (r6.2: V_ENT 57.40, lobby open east, seam v 68.5; r6.7: V_ENT 51.95, seam v 63.05, lobby open to the corridor), Starbucks widened to v 13.5 (plan depth), M station, bay names. r5.1: corridor rebuilt from the user's walk-through (tunnel portal to Ell, Campus Store, info
// desk, east exit), Starbucks raised platform + ring parapet + stair (left) / ramp (right). Upper floors, the elevator and the Gallery 360 link are not built in r5 (2nd floor comes later).
// Geometry: Blender generator assets/blender/interiors/curry-student-center.py (zone_l1.py), GLB embedded as base64.
// Door `out` points stand outside the exterior module's doors (src/world/b/core/curry-student-center.js, read only);
// `in` points stand just inside them on the r5 floors (plan (u, v) in comments).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import { sunkenFloors } from './sunken.js';
import b64 from './_glb/curry-student-center.glb.js';

// r6.8 C1 (r6.8-brief §2 / §4 C1, the user: "the floor is 4-5 steps below the outside ground"): the whole GLB is exported
// sunk by DY (= lane A's PIT 2.29), so L1 = -2.14 = lane A's canopy door threshold. Door `out` poses (lane A's outside)
// are unchanged; every `in.y` follows DY. Floor heights below 0 are answered by sunkenFloors() (sunken.js).
const DY = -2.29;          // src: r6.8-brief §4 C1 (= DY in assets/blender/interiors/curry-student-center.py)
const L1 = 0.15 + DY;      // 1st floor, world -2.14
const WA_RIM = 0.45 + DY;  // r6: West Addition rims + bump (2 risers above the pit; photos 6/7 of 2026-12-22), world -1.84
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
    // canopy door. r6.7 (r6.7-brief §3 C3, the user's playtest 2026-12-23): the entry group moved -5.45 (V_ENT 51.95, seam
    // V_P 63.05); the outer doors are on the corridor's west wall (u 2.3, v 52.92-56.22). `in` = W(3.4, 54.57) in the
    // red-canopy vestibule, facing +u toward the inner sliding opening (centre (5.87, 54.90)) -> entry lobby, open to the
    // corridor (Crossroads desk / BOOKSTORE / CSC portal to Ell on the left, ATM ahead). `out` intentionally STAYS at lane A's
    // current canopy door (u 1.0, v 52.0) until lane A does request #46(a) (door to v 52.92-56.22, centre 54.57); then
    // `out` becomes W(1.0, 54.57) = (102.50, 64.93) (outside the outer doors) with the same yaw.
    // r6.8: `in` y = L1 (-2.14, flush with lane A's threshold; the steps down are outside in lane A's forecourt).
    // coordinator fix: `in` moved to W(5.3, V+2.62) — at u 3.4 the player spawned inside lane A's E1 brick block (u 2.3–4.8, #46(a)) and faced a brick wall.
    { label: 'Main entrance (Curry canopy)', zh: '主入口（红色雨棚）', out: { x: 103.71, y: SILL, z: 67.2, yaw: -1.079 }, in: { x: 106.29, y: L1, z: 62.90, yaw: -1.079 }, radius: 3 },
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
    // r6.8 C0/C1: own floors below 0 (engine heightAt starts from 0); see sunken.js
    const sunk = sunkenFloors(ctx.walkable, 'curry-student-center');
    try { group.userData.stats = await loadInteriorGLB(ctx, group, b64); } finally { sunk.stop(); }
  },
});
