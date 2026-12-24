// Cabot Physical Education Center (400 Huntington Ave, 1954) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/cabot-center/spec.md + facade-*.json.
// Massing: BPDA BOS-3IVZN-TXRQJ-7G2NV (shared with Barletta; split by the OSM footprint w29572600):
//   - main hall (gym) ~57.8 x 52 m, eaves 11.0-11.4 m, very low gable roof with the ridge parallel to Huntington Ave at 12.9 m
//   - low annex on the east (notch next to the quad) + a thin strip along Barletta, flat roof 7.8 m
// Geometry is Blender-only: research/buildings/cabot-center/facades.py -> assets/blender/westvillage/cabot-center.blend
//   -> assets/glb/westvillage/cabot-center.glb (this module keeps meta, replaces, colliders and the label; ?noglb shows nothing).
// Facades (Mapillary 2017-2026 panoramas): the hall is a steel "glass box": above a ~3.3-4.3 m light buff-grey brick base
// the walls are glazed to the eaves with a grid of BRONZE steel frames (~1.93 m modules, 5 rows of panes), with a thin
// dark-grey overhanging roof edge. Huntington base carries a colourful athletics photo-collage wrap; the NE base near the
// north corner a dark graphic wrap with the red "EXPERIENCE powered by Northeastern" sign. Annex: plain light grey-beige
// masonry with a ground-floor window ribbon + door on the north (quad) face.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Cabot Physical Education Center', zh: '卡伯特体育中心', region: 'westvillage',
  sources: [
    'mapillary:2073486616648182', 'mapillary:1156555716743418', 'mapillary:535352361184539', 'mapillary:1079031928513079',
    'mapillary:1630801858038049', 'mapillary:2327273371146741', 'mapillary:1714538256852159', 'mapillary:951756498973787',
    'mapillary:1494903219408892', 'mapillary:1666741855092899',
    'bpda:BOS-3IVZN-TXRQJ-7G2NV', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29572600'];

// hall corners (OSM NW + SW lines, BPDA SE line, OSM NE line) and the annex (+ strip along Barletta)
const N = [-38.2, -9.1], W = [-88.4, 19.5], E = [-12.33, 36.63], S = [-63.37, 63.65];
const HALL = [N, W, S, E];
const A_NW = [-18.4, 25.9], A_N = [-2.3, 16.7], A_E = [4.1, 28.1], A_S = [-62.1, 65.9];
const ANNEXP = [A_NW, [-11.7, 22.0], A_N, A_E, A_S, S, E];
const RIDGE = 12.9, ANNEX_H = 7.8;

export async function build(ctx) {
  const K = getKit(ctx);
  ctx.colliders.addPolygon(HALL, 0, RIDGE);
  ctx.colliders.addPolygon(ANNEXP, 0, ANNEX_H);
  // generator enclosures on the Forsyth side (geometry in the GLB), all three in front of Barletta's front block
  const rBF = Math.atan2(-0.8861, 0.4638);
  ctx.colliders.addBox(-91.89, 50.14, 2.2, 1.6, rBF, 0, 2.5);   // generator A (round 2: from the solved f0_0 pose)
  ctx.colliders.addBox(-89.31, 53.76, 2.2, 1.6, rBF, 0, 2.5);
  ctx.colliders.addBox(-87.92, 56.42, 2.2, 1.6, rBF, 0, 2.5);
  K.label({
    name: 'Cabot Physical Education Center', zh: '卡伯特体育中心',
    poly: [N, W, [-75.2, 42.8], A_S, A_E, A_N, A_NW],
    teleport: { x: -79.0, z: -22.0, yaw: 210 },
  });
  console.log('[b/westvillage/cabot-center]', 'geometry from GLB (10 materials); colliders 5');
}
