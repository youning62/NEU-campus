// Lane B interior: Curry Student Center (柯里学生中心). r5 (2026-12-21): the user's 1st floor only (NEU Ground), rebuilt from
// the PCA ground-floor plan the user supplied (traced + georeferenced in research/interiors/curry-student-center/plan_l1_r5.json,
// notes in r5-l1-notes.md). Level table: L1 0.15 = food court, hall, dining band, sunken dining pit, market, corridor,
// Starbucks lower floor; RIM 0.75 = Starbucks bar platform; r6: West Addition rims + bump at 0.45 (2 risers above L1).
// r6 (2026-12-22): Starbucks south liner on the south storefront (r7.0 C3: main's ground glass v 2.0, liner v 2.27). r6.1: red-canopy vestibule +
// entry lobby + open CSC portal to Ell's tunnel (r6.2: V_ENT 57.40, lobby open east, seam v 68.5; r6.7: V_ENT 51.95, seam v 63.05, lobby open to the corridor), Starbucks widened to v 13.5 (plan depth), M station, bay names. r5.1: corridor rebuilt from the user's walk-through (tunnel portal to Ell, Campus Store, info
// desk, east exit), Starbucks raised platform + ring parapet + stair (left) / ramp (right). Upper floors, the elevator and the Gallery 360 link are not built in r5 (2nd floor comes later).
// Geometry: Blender generator assets/blender/interiors/curry-student-center.py (zone_l1.py), GLB embedded as base64.
// r7.0 (r7.0-brief.md): L1 -0.85, S door sill 0.75, ground clip via clipground.js.
// Door `out` points stand outside the exterior module's doors (src/world/b/core/curry-student-center.js, read only);
// `in` points stand just inside them on the r5 floors (plan (u, v) in comments).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import { sunkenFloors } from './sunken.js';
import { clipGround, clipVolume } from './clipground.js';
import b64 from './_glb/curry-student-center.glb.js';

// r7.0 C1 (r7.0-brief §2 / §3 C1): the whole GLB is exported sunk by DY -1.00, so L1 = -0.85 = NU tunnel = Ell Ground = main's
// sunken landing in the Snell-Curry court (lane A, BPDA ~0.9 below the walk; owner: tunnel 4-5 steps below the west walk).
// Main's engine has no pits, so floor heights below 0 are answered by sunkenFloors() (sunken.js).
const DY = -1.00;          // src: r7.0-brief §2 (= DY in assets/blender/interiors/curry-student-center.py; r6.8-r6.9: -2.29)
const L1 = 0.15 + DY;      // 1st floor, world -0.85
const WA_RIM = 0.45 + DY;  // r6: West Addition rims + bump (2 risers above the pit; photos 6/7 of 2026-12-22), world -0.55
// r6.9 / r7.0 C2 (owner Q1 "outside up 5, inside down 10"; r7.0-brief §2, B-0002 (a)): the Starbucks S door sill and the
// landing inside it are 10 x 0.16 above L1 (world 0.75 = walk 0.00 + 5 x 0.15 outside); then 10 risers down north into the
// lounge (zone_l1.py build_sdoor_stair)
const S_SILL = 0.15 + 1.60 + DY;   // src: r7.0-brief §2 (world 0.75)
// door `out` heights = main's walk at the out point (walkable.heightAt on main, r7.0-brief §1 / §3 C5 probe in r7.0-notes.md)
const WALK = 0.0;  // main's walk at the S, SW and east doors (probe: heightAt 0.00)
const CANOPY_WALK = 0.07;  // main's Snell-Curry court in front of E1 at W(0.99, 52.0) (r7.0-brief §1; probe 0.07)
const WA_WALK = -0.53;     // main's court surface west of the West Addition at W(-12.8, 27.6) (probe: heightAt -0.53, lane A mesh)
const COURT = 0.6; // NW court landing (exterior, outside)

// r6.9 / r7.0 C4: the terrain (ground-*, y -0.05) runs through the building and, with L1 at -0.85, the eye (~0.7) is above it
// everywhere inside. clipground.js discards ground fragments over zone_l1.py build() MAIN (0-50.4 x V_ARC 2.2-57.3) minus its
// HOLES (the open NW court and the strip west of E1: outdoors, their ground stays). Main's roof and walls cover the cut from
// outside. Remove when lane A holes the terrain.
// r7.0: v0 2.2 (C3) and main's NE notch u 48.9-50.4 x v 46.5+ left out (outdoors; east door `out` stands there).
const CLIP_UV = [[0, 50.4, 2.2, 41.0], [7.05, 50.4, 41.0, 46.5], [7.05, 48.9, 46.5, 57.3], [2.35, 7.05, 46.05, 57.3]];   // src: zone_l1.py MAIN / HOLES
// r7.0 (found in the r7.0 S stair shots): main's court facade GLB (node 'curry_court', research/buildings/curry-student-center/
// court_facades.py §3f) builds a placeholder ground-storey interior behind its v 2.0 glass: floor at 0.01, ceiling 3.6, a
// dark back wall at v 9.0, lamps and 24 tables, over u 0-44.6 x v 2.0-9.0. With our floors at -0.85 it covers the Starbucks
// lounge, the S stair and the SW enclosure (and walls off the view north from the S landing). Hidden inside our liner
// (v >= V_ARC 2.2, u 0.05-44.55, below main's band slab 3.75); main's glass (v 2.0), the u 0 stub, the SE brick volume
// (u >= 44.6) and the upper storey stay. Lane A request (B-0002 addendum): drop §3f where lane B has the interior.
const COURT_FAUX = { root: 'curry_court', uv: [[0.05, 44.55, 2.2, 9.1]], y0: -2.0, y1: 3.74 };   // src: court_facades.py U_SE 44.6, VG0 2.0, VBACK 9.0, Y_BAND0 3.75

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
    // r7.0 C5: `in` y = L1 (-0.85). The canopy sill is on main's grade (#46(a)); whether the steps down are outside or inside
    // is owner question Q-C (r7.0-brief §6), so the door stays a teleport. `out` = W(0.99, 52.0) on main's court (0.07).
    // coordinator fix: `in` moved to W(5.3, V+2.62) — at u 3.4 the player spawned inside lane A's E1 brick block (u 2.3–4.8, #46(a)) and faced a brick wall.
    { label: 'Main entrance (Curry canopy)', zh: '主入口（红色雨棚）', out: { x: 103.71, y: CANOPY_WALK, z: 67.2, yaw: -1.079 }, in: { x: 106.29, y: L1, z: 62.90, yaw: -1.079 }, radius: 3 },
    // NW court door (exterior u 7.0, v 42.9, landing 0.6) -> hall band north of the dining (u 9.6, v 43.5)
    { label: 'Northwest court entrance', zh: '西北庭院入口', out: { x: 111.13, y: COURT, z: 73.54, yaw: -1.079 }, in: { x: 115.31, y: L1, z: 70.63, yaw: -1.079 }, radius: 2.5 },
    // south door (main's court facade: ground glass v 2.0, door u 24.4-26.4; r7.0-brief §3 C3): out = W(25.4, 1.0) under
    // main's overhang (walk 0.00, r7.0-brief §1); in = the landing inside the door W(25.4, 2.9) at S_SILL (0.75); the player
    // walks down the 10 risers into the lounge. Main has no stoop yet (the 5 x 0.15 up outside are lane A's, B-0002 (a)),
    // so the door stays a teleport.
    { label: 'South entrance (Snell Quad, Starbucks)', zh: '南门（斯内尔广场，星巴克）', out: { x: 149.31, y: WALK, z: 100.62, yaw: 0.492 }, in: { x: 148.42, y: S_SILL, z: 98.94, yaw: 0.492 }, radius: 3 },
    // SW door (exterior u 0, v 6.0) -> SW stair enclosure (u 0.95, v 6.3), then north into the hall
    { label: 'Southwest entrance', zh: '西南门', out: { x: 123.42, y: WALK, z: 108.83, yaw: -1.079 }, in: { x: 125.26, y: L1, z: 107.5, yaw: 0.492 }, radius: 2.5 },
    // West Addition door (main: west face u -11.5, door s 13.4 from v 41 = v 27.6) -> the bump (u -10.0, v 27.6), 2 risers above the pit
    { label: 'West Addition entrance', zh: '西翼入口', out: { x: 103.08, y: WA_WALK, z: 95.22, yaw: -1.079 }, in: { x: 105.55, y: WA_RIM, z: 93.9, yaw: -1.079 }, radius: 3 },
    // r5.1 corridor east-end exit (plan exit vestibule, u 37.6 v 54.0; faces Mugar Life Sciences, Dodge Hall's ramp on its
    // left). The exterior has no door at the plan position (u 38.8): `out` uses its nearest east-facing door, main's NE
    // service door on the u = 48.9 face (v 52.25), see research/interiors/requests.md
    { label: 'East exit (toward Mugar Life Sciences)', zh: '东出口（面向 Mugar 生命科学楼）', out: { x: 146.87, y: WALK, z: 43.78, yaw: 2.063 }, in: { x: 135.03, y: L1, z: 48.14, yaw: 2.063 }, radius: 2.5 },
  ],
  async build(ctx, group) {
    // r6.8 C0: own floors below 0 (engine heightAt starts from 0); see sunken.js
    const sunk = sunkenFloors(ctx.walkable, 'curry-student-center');
    try { group.userData.stats = await loadInteriorGLB(ctx, group, b64); } finally { sunk.stop(); }
    clipGround(ctx, 'curry-student-center', { uv: CLIP_UV });   // r7.0 C4: eye above the terrain on every floor
    clipVolume(ctx, 'curry-student-center', COURT_FAUX);        // r7.0: main's placeholder interior behind the court glass
  },
});
