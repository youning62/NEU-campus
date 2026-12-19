// Lane B interior: ISEC (Interdisciplinary Science and Engineering Complex, 805 Columbus Ave), ground-floor public atrium:
// atrium floor, Caffe Strega, classroom frontage under the lab block, east (Columbus Ave plaza) entries, west entrance hall
// (bridge side), the white helical stair + west straight stair to level 2, and the full-height atrium (balconies L2..L6,
// lab curtain wall, wood ceiling with 3 oval skylights) as seen from the ground.
// Plan: official "ISEC Atrium" layouts (eventvenues.sites.northeastern.edu, reference only), traced and georeferenced in
// research/interiors/isec/trace.py -> plan.json (fit: east door exact, 3 IFACE columns RMS 0.10 m). Brief: research/interiors/isec/brief.md
// Geometry: Blender generator assets/blender/interiors/isec.py -> assets/glb/interiors/isec.glb (embedded as base64).
// Door coordinates: georef.door_world() on the exterior door frames of src/world/b/columbus/isec.js (doorAt + recess connector).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/isec.glb.js';

const FLOOR = 0.05;   // atrium terrazzo (plan.json / georef LEVELS.floor)
const ALONG = 0.862;  // yaw looking down the atrium from the east end (plan -u)

registerInterior({
  id: 'isec',
  name: 'Interdisciplinary Science & Engineering Complex (ISEC)',
  zh: '跨学科科学与工程综合楼',
  center: [175.95, 240.76],
  cullRadius: 70,
  floorY: FLOOR,
  doors: [
    { label: 'Main entrance (Columbus Ave plaza)', zh: '主入口（哥伦布大道广场）', out: { x: 202.0, y: 0.0, z: 255.65, yaw: ALONG }, in: { x: 200.4, y: FLOOR, z: 253.12, yaw: ALONG }, radius: 3 },
    { label: 'West entrance (ISEC bridge)', zh: '西入口（ISEC天桥）', out: { x: 147.85, y: 0.15, z: 231.91, yaw: -0.98 }, in: { x: 152.67, y: FLOOR, z: 228.68, yaw: -0.98 }, radius: 3 },
    { label: 'Caffè Strega', zh: 'Caffè Strega 咖啡馆', out: { x: 180.65, y: 0.0, z: 265.26, yaw: -0.309 }, in: { x: 182.42, y: FLOOR, z: 259.73, yaw: -0.309 }, radius: 2.5 },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
