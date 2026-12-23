// 716 Columbus Avenue (Northeastern University offices + ResMail), Columbus Ave / Burke St / Benton St. Region `columbus`.
// GEOMETRY LIVES IN BLENDER: assets/blender/columbus/columbus-716.blend -> assets/glb/columbus/columbus-716.glb, built by the
// re-runnable headless script research/buildings/columbus-716/facades.py (measurements + sources: spec.md there).
// This module only provides colliders, the label, POI claim and `replaces` (?noglb shows the generic OSM box instead).
import { label } from './_kit/index.js';

export const meta = {
  name: '716 Columbus Avenue (Northeastern University)',
  zh: '东北大学哥伦布大道716号楼',
  region: 'columbus',
  sources: [
    'bpda:BOS-HM1OW-OWA0P-0O05O', 'bpda:ortho-2023', 'esri:aerial (reference only)',
    'mapillary:2137180666881827', 'mapillary:2366454187523994', 'mapillary:525190791824574', 'mapillary:1695589658651212',
    'mapillary:4166936023596508', 'mapillary:199193631894467', 'mapillary:195862305694537', 'mapillary:3236881766590768',
    'mapillary:1119452257128745', 'mapillary:2405929030236158',
  ],
};
export const replaces = ['w29650867'];
export const claimsPois = ['Northeastern University ResMail'];

// OSM w29650867 (outward on the right of a->b) and the 1-storey court infill (5 m)
const R = [[302.1, 241.6], [326.3, 274.5], [338.8, 265.3], [325.7, 247.5], [334.8, 240.9], [344.1, 253.5], [340.3, 256.3],
  [342.8, 259.6], [346.6, 256.8], [349.3, 260.5], [361.8, 251.2], [334.5, 214.1]];
const INFILL = [[334.8, 240.9], [339.0, 246.5], [329.7, 253.2], [325.7, 247.5]];

export async function build(ctx) {
  ctx.colliders.addPolygon(R, 0, 25.1);
  ctx.colliders.addPolygon(INFILL, 0, 5.0);
  label(ctx, {
    name: '716 Columbus Avenue (Northeastern University)', zh: '东北大学哥伦布大道716号楼（含 ResMail 邮件中心）', poly: R,
    teleport: { x: 305.5, z: 213.2, yaw: (220 * Math.PI) / 180 },
  });
}
