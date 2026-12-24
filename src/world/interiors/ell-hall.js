// Lane B interior: Ell Hall (ell-hall) -- lobby, Blackman Auditorium foyer, main corridors (level 2 = entrance level),
// r3: NU tunnel from the Curry portal, Ground Floor corridor and the two stairs up to the lobby (1.75).
// r6.8 (research/interiors/curry-student-center/r6.8-brief.md §4 E1 / E6, notes research/interiors/ell-hall/r6.8-notes.md):
// the tunnel and Ell Ground are on the sunken lower-ground datum -2.14 (= Curry L1; lane A PIT 2.29 below the 0.15
// threshold), the stairs rise 3.89 m (24 risers). The engine's heightAt starts from 0, so the GLB is loaded inside the lane B
// sunkenFloors() lookup (./sunken.js, r6.8 C0). The #44 seam teleport is removed: at -2.14 the lane A colliders at the
// Blackman / Ell seam (y0 = 0) pass over the player's head (r6.8-trial-notes §3).
// r7.0 (research/interiors/curry-student-center/r7.0-brief.md §2 / §4 E5): re-levelled on main's grade: tunnel = Ell Ground =
// Curry L1 = -0.85 (export translate -1.00), stairs 2.60 m = 16 risers. sunkenFloors() stays (floors are still below 0); the
// tunnel west-door `in` points are at y -0.85 (thresholds flush, the steps are outside: lane A, B-0002 (c)).
// Geometry: Blender generator assets/blender/interiors/ell-hall.py (zones in assets/blender/interiors/ell-hall/), placed
// with the georeference in assets/blender/interiors/ell-hall/georef.py; brief: research/interiors/ell-hall/brief.md.
// Door poses below are georef.door_pose() outputs (plan u 23.22 = centre entrance; out v -2.2 on the terrace, in v 1.6).
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import { sunkenFloors } from './sunken.js';
import { clipGround } from './clipground.js';
import b64 from './_glb/ell-hall.glb.js';

// r7.0 E5: terrain clip regions (src/world/interiors/clipground.js).
// Tunnel band in the Curry plan frame (CURRY_FRAME = Curry georef.py): u 2.70 (west wall inner face, zone_tunnel U_W; Blackman's
// face u 2.30 -> 2.05 lies west of it, so the west walk stays solid) .. 7.50 (zone_tunnel U_BACK: the store nook and the shallow
// display behind the store glass u 6.0-7.5 are our floors too), v 63.05 (portal seam V_P = plan.json tunnel_r3.portal_v; Curry
// clips its own side) .. 110.67 (zone_tunnel v_north_end, the Ell Ground junction).
const CLIP_TUNNEL_UV = [[2.70, 7.50, 63.05, 110.67]];
// Ell Ground footprint as WORLD quads (Ell's georef.T() is a similarity fit, scale 1.0000 / 1.0015, so its corners are passed,
// not Ell (u, v)); corners = georef.T() of: corridor + west vestibule along the OSM axis, Ell u 0.20 .. 46.24 (both end walls),
// n +-(GW / 2 + partition) = +-1.90 (split at u 23.2); Stair 1 hall u 39.30-46.04 x v 9.75 .. corridor north face + 0.05;
// STAIR 2 + gallery (the stair well and the B landing; the gallery floor above hides the rest) u 0.40-4.80 x v 4.75-12.28.
const CLIP_ELL_GROUND = [
  [[72.86, 13.01], [93.37, 2.35], [95.07, 5.74], [74.54, 16.42]],
  [[93.37, 2.35], [113.91, -8.33], [115.64, -4.96], [95.07, 5.74]],
  [[106.42, -7.67], [112.38, -10.88], [113.85, -8.01], [107.84, -4.89]],
  [[69.84, 6.38], [73.73, 4.29], [77.05, 11.05], [73.16, 13.16]],
];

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
    // on the west walk (lane A's outside; unchanged until lane A's 4-riser areaways, request #47(d)), door_pose_c(4.35, v, F, '+v')
    // inside the tunnel (Curry frame; v from the Street View / OSM west-wall solve: RE-SOURCE, r7.0-brief §5). r7.0 E5: F = -0.85
    // (r6.8 -2.14), the thresholds are flush with the tunnel floor (the user: the steps are all outside).
    {
      label: 'Tunnel door "Ell Hall" (Blackman west side)', zh: '隧道门 “Ell Hall”（Blackman 西侧）',
      out: { x: 82.89, y: 0, z: 28.78, yaw: 2.063 },
      in: { x: 86.02, y: -0.85, z: 27.1, yaw: 0.492 },
      radius: 1.5,
    },
    {
      label: 'Tunnel exit (Blackman west side)', zh: '隧道出口（Blackman 西侧）',
      out: { x: 91.18, y: 0, z: 44.24, yaw: 2.063 },
      in: { x: 94.31, y: -0.85, z: 42.57, yaw: 0.492 },
      radius: 1.5,
    },
    // r6.8 E6: the TEMPORARY #44 seam door "Tunnel → Ell Hall Ground Floor" (Curry v 104.4 <-> 106.5) is removed; the tunnel
    // and Ell Ground are walked through at -2.14 (r6.8-trial-notes §3: the lane A colliders there start at y 0).
  ],
  async build(ctx, group) {
    // r6.8 E6: own floor lookup for the sunken tunnel / Ground (and every other Ell surface; outside them nothing changes)
    const sunk = sunkenFloors(ctx.walkable, 'ell-hall');
    try { await loadInteriorGLB(ctx, group, b64); } finally { sunk.stop(); }
    // r7.0 E5 (r7.0-brief §4 E5, shared helper of C4): the eye (floor -0.85 + ~1.57) is above the terrain (-0.05) everywhere
    // on our lower level, so the ground-* meshes are discarded over it: the tunnel band and the Ell Ground footprint.
    clipGround(ctx, 'ell-hall', { uv: CLIP_TUNNEL_UV, quads: CLIP_ELL_GROUND });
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
