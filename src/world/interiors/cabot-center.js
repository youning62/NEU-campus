// Lane B interior: Cabot Physical Education Center (卡伯特体育中心), 400 Huntington Ave. Round 1 scope: floor 1 = the
// entrance level: annex lobby (Cabot Quad entrance), main office, stairs/hallway, and the Cage (indoor track + turf
// infield under the glazed steel hall). Brief: research/interiors/cabot-center/brief.md; plan frame = the exterior's hall
// corners (src/world/b/westvillage/cabot-center.js, read only); door numbers from
// `python3 -I assets/blender/interiors/cabot-center/georef.py` (plan.json door `quad_main`).
//
// Geometry: Blender GLB (assets/blender/interiors/cabot-center.py -> assets/glb/interiors/cabot-center.glb, embedded as
// ./_glb/cabot-center.glb.js by research/interiors/tools/glb2js.py); helpers COL_/WALK_ become colliders/walkables.
// Not yet imported by src/ui/laneB.js: the coordinator registers it there (lead may not edit laneB.js).
import { registerInterior } from './registry.js';
import { loadInteriorGLB } from './glb.js';
import b64 from './_glb/cabot-center.glb.js';

const GRADE = 0.15; // quad paving at the foot of the entrance steps (exterior convention)
const L1 = 0.79;    // entrance landing / annex floor 1 = grade + 4 risers (photo count; riser 0.16 assumed, to measure)

registerInterior({
  id: 'cabot-center',
  name: 'Cabot Physical Education Center',
  zh: '卡伯特体育中心',
  center: [-40.8, 26.9],
  cullRadius: 95,
  floorY: L1,
  doors: [
    // annex north face on Cabot Quad, plan (u -2.87, v 40.23) = exterior door (-15.9, 24.5); out at the foot of the (still
    // missing, request) steps, in = lobby 1.6 m inside, both facing +v (SSE, into the building)
    { label: 'Main entrance (Cabot Quad)', zh: '主入口（卡伯特广场）', out: { x: -16.98, y: GRADE, z: 22.59, yaw: -2.627 }, in: { x: -15.11, y: L1, z: 25.89, yaw: -2.627 }, radius: 3 },
    // Cage door: the second of the 2 grey steel door groups in the hall's NE brick base (plan u 0, v 16.85-19.85, Street View
    // X1Jb ray-cast, shell-notes); the annex -> Cage connection is unknown (closed wall), so this is the only sourced way into
    // the Cage. out on the quad 2 m off the face, in on the turf 2 m inside, both facing +u (into the Cage, yaw 119.7 deg)
    { label: 'Cage door (Cabot Quad)', zh: '跑道馆侧门（卡伯特广场）', out: { x: -27.43, y: GRADE, z: 5.88, yaw: 2.089 }, in: { x: -30.9, y: GRADE, z: 7.86, yaw: 2.089 }, radius: 2.5 },
  ],
  async build(ctx, group) {
    const r = await loadInteriorGLB(ctx, group, b64);
    group.userData.stats = r;
  },
});
