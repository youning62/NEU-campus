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
// r6.9 (r6.9-brief §2 S1 / §3, the user: "outside up ~5 steps, then inside down ~10"; "the walk outside the Starbucks door is
// as high as the walk west of the tunnel"): the Starbucks S door sill is 10 x 0.15 above L1; a landing inside the door, then
// 10 risers down north into the lounge (zone_l1.py build_sdoor_stair)
const S_SILL = 0.15 + 1.50 + DY;   // src: r6.9-brief §3 (world -0.64)
const SILL = 0.15; // exterior door threshold (outside)
const COURT = 0.6; // NW court landing (exterior, outside)

// r6.9 (found in the r6.9 landing shot): the terrain layers (ground-*, y -0.05, single-sided) run through the building. Every
// Curry floor was below them until r6.8; the S door landing (eye 0.93) and the flight (eye > -0.05 for its upper half) look
// DOWN onto them and saw grass/asphalt instead of the stair and the lounge (same for the green stair and canopy stair landings).
// Same fix as snell-library.js clipGroundOverShaft(): discard ground fragments inside the interior's main block, in plan
// (u, v) = zone_l1.py build() MAIN (0-50.4 x 3.2-57.3) minus its HOLES (the open NW court and the strip west of E1, both
// outdoors: their ground stays). Lane A's roof and walls cover the cut from outside. Remove when lane A holes the terrain.
const CLIP_UV = [[0, 50.4, 3.2, 41.0], [7.05, 50.4, 41.0, 57.3], [2.35, 7.05, 46.05, 57.3]];   // src: zone_l1.py MAIN / HOLES
function clipGroundOverCurry(ctx) {
  const T = ctx.THREE; if (!T || !ctx.scene) return;
  const rects = CLIP_UV.map(([u0, u1, v0, v1]) => new T.Vector4(u0, u1, v0, v1));
  ctx.scene.traverse((o) => {
    if (!o.isMesh || !/^ground-/.test(o.name)) return;
    for (const m of [].concat(o.material)) {
      if (!m || m.userData.curryClip) continue;
      m.userData.curryClip = true;
      const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
      m.onBeforeCompile = function (sh, r) {
        if (prev) prev.call(this, sh, r);
        sh.uniforms.curryR = { value: rects };
        sh.vertexShader = 'varying vec2 vCurryW;\n' + sh.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n  vCurryW = (modelMatrix * vec4(transformed, 1.0)).xz;');
        // plan (u, v) of the fragment: georef.py UV() (O 127.4, 113.5; TU 0.8813619, -0.47244174; NV -0.47244174, -0.8813619)
        sh.fragmentShader = 'uniform vec4 curryR[3];\nvarying vec2 vCurryW;\n' + sh.fragmentShader.replace('void main() {', `void main() {
  {
    vec2 d = vCurryW - vec2(127.4, 113.5);
    float cu = d.x * 0.8813619 - d.y * 0.47244174, cv = -d.x * 0.47244174 - d.y * 0.8813619;
    for (int i = 0; i < 3; i++) {
      vec4 q = curryR[i];
      if (cu > q.x && cu < q.y && cv > q.z && cv < q.w) discard;
    }
  }`);
      };
      m.customProgramCacheKey = () => (prevKey ? prevKey.call(m) : '') + '|curryClip';
      m.needsUpdate = true;
    }
  });
}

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
    // stoop. r6.9 (r6.9-brief §3): in = the landing inside the door W(25.4, 3.9) at S_SILL (-0.64); the player walks down the
    // 10 risers into the lounge. `out` stays at lane A's current stoop until lane A's request #47(e) (5 x 0.16 up from the
    // ring -1.44 to a door landing at -0.64); then `out` y becomes that bay landing (-0.64) and a later round opens the door.
    { label: 'South entrance (Snell Quad, Starbucks)', zh: '南门（斯内尔广场，星巴克）', out: { x: 149.08, y: SILL, z: 100.18, yaw: 0.492 }, in: { x: 147.94, y: S_SILL, z: 98.06, yaw: 0.492 }, radius: 3 },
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
    clipGroundOverCurry(ctx);   // r6.9: eye above the terrain on the S door landing / upper flight
  },
});
