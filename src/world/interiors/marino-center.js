// Lane B interior: Marino Recreation Center (马里诺健身中心), 369 Huntington Ave. Public route: Huntington entrance ->
// atrium (check-in gates) -> open stairs -> F2/F3 fitness floors around the atrium void -> 3-lane track around the courts,
// free weight room (F3). Layout: the official schematic EAP floor diagrams fitted to the exterior (brief.md, conf per element).
// Geometry: Blender generator assets/blender/interiors/marino-center.py (plan: research/interiors/marino-center/plan.json,
// frame = the exterior module's facade-0 frame, src/world/b/westvillage/marino-center.js), exported GLB embedded as base64.
// Door coordinates: georef.door_world() (python3 -I assets/blender/interiors/marino-center/georef.py).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/marino-center.glb.js';

const F1 = 0.15; // interior street level = sidewalk / door threshold

registerInterior({
  id: 'marino-center',
  name: 'Marino Recreation Center',
  zh: '马里诺健身中心',
  center: [-97.6, -56.6],
  cullRadius: 110,
  floorY: F1,
  doors: [
    // recessed glass doors under the steel louvre canopy "MARINO RECREATION CENTER" (plan u 4.6-8.3, v 1.4); in = vestibule, facing NNW
    { label: 'Main entrance (Huntington Ave)', zh: '主入口（亨廷顿大道）', out: { x: -88.34, y: F1, z: -25.49, yaw: 0.463 }, in: { x: -90.66, y: F1, z: -30.14, yaw: 0.463 }, radius: 3 },
    // official EAP F1 "ENTRANCE" / Forsyth exit = the full-height glass slot on Forsyth St (plan u -13.6..-10.1, v 29); in faces SSE into the atrium
    { label: 'Forsyth St entrance', zh: '福赛斯街入口', out: { x: -119.75, y: F1, z: -46.92, yaw: -2.679 }, in: { x: -117.79, y: F1, z: -42.98, yaw: -2.679 }, radius: 2.5 },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
