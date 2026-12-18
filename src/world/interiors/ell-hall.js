// Lane B interior: Ell Hall (ell-hall) -- lobby, Blackman Auditorium foyer, main corridors (level 2 = entrance level).
// Geometry: Blender generator assets/blender/interiors/ell-hall.py (zones in assets/blender/interiors/ell-hall/), placed
// with the georeference in assets/blender/interiors/ell-hall/georef.py; brief: research/interiors/ell-hall/brief.md.
// Door poses below are georef.door_pose() outputs (plan u 23.22 = centre entrance; out v -2.2 on the terrace, in v 1.6).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/ell-hall.glb.js';

registerInterior({
  id: 'ell-hall',
  name: 'Ell Hall',
  zh: '埃尔楼',
  center: [92.5, 0.6],
  cullRadius: 110,
  floorY: 1.75,
  doors: [
    {
      label: 'Main entrance (Krentzman Quad)', zh: '正门（克伦茨曼广场）',
      out: { x: 86.87, y: 1.75, z: -10.66, yaw: 0.465 },
      in: { x: 88.57, y: 1.76, z: -7.27, yaw: 3.606 },
      radius: 3,
    },
  ],
  async build(ctx, group) {
    await loadInteriorGLB(ctx, group, b64);
  },
});
