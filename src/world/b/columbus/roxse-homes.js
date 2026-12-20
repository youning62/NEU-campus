// Roxse Homes (1030-1070 Tremont St): the 8-storey affordable-housing slab on Tremont St plus its 2-3 storey
// townhouse wing along the street behind the parking lot (OSM w29558322). Round-2 1:1 rebuild.
// Geometry is modelled in Blender (assets/blender/columbus/roxse-homes.blend, script .agent/roxse-homes/build_roxse.py)
// and loaded from assets/glb/columbus/roxse-homes.glb by src/main.js. This module keeps only logic: replaces,
// colliders and the label. Spec: research/buildings/roxse-homes/spec.md.
//
// What the references show (Mapillary 2017-2026, BPDA massing + 2023 ortho):
//  - SLAB 111.7 x 18.1 m, roof 22.5 m (BPDA), elevator penthouse to 26.5 m. Cream precast slab-edge bands and piers
//    with salmon spandrel panels; 10 m pier modules [wide window | panel | narrow | cream | narrow | panel | wide].
//    Tremont side: recessed ground floor and 2nd floor behind pilotis, central glazed entrance core with a green
//    "1050" canopy and a green gable-top "ROXSE HOMES" sign; 8th floor recessed ribbon glazing under a deep fascia.
//    Rear (parking lot) side: 6 punched floors over a cream ground floor, central rear entrance, SW stair shaft.
//    Both ends blank cream with one column of small windows near the rear corner.
//  - WING: cream stucco townhouses, pink/grey panel strips, green-framed windows, green 2-storey oriels, green
//    door canopies and copings; 3-storey end blocks (9.0 m), 2-storey middle (6.5 m), 2-storey annex (5.6 m).
import { label } from './_kit/index.js';

export const meta = {
  name: 'Roxse Homes',
  zh: '罗克斯之家（特里蒙特街1050号）',
  region: 'columbus',
  sources: [
    'mapillary:1456060033389673', 'mapillary:1111148441835453', 'mapillary:111481290987892', 'mapillary:1681755910310327',
    'mapillary:1149016611397637', 'mapillary:2094883824566790', 'mapillary:4606749189571588', 'mapillary:1766436121260346',
    'mapillary:382765306396456', 'mapillary:467456304346774', 'mapillary:486371682601686',
    'bpda:BOS-6W1H0-JF9GP-W346T', 'bpda:BOS-9D6PB-VTCHX-696UD', 'bpda:BOS-RXMBO-G87JU-9O35D',
    'bpda:2023 orthophoto (PDDL)', 'esri:World Imagery (reference only)',
  ],
};
export const replaces = ['w29626021', 'w29558322'];

const SLAB = [[263.6, 446.6], [253.0, 431.9], [343.6, 366.5], [354.2, 381.2]];
// townhouse wing blocks (game x,z) + roof height, from BPDA roof levels (same blocks as the .blend)
const WING = [
  [[[333.34, 464.55], [339.8, 455.52], [330.69, 449.0], [324.24, 458.03]], 9.0],
  [[[342.97, 471.43], [348.22, 464.11], [338.59, 457.22], [333.34, 464.55]], 5.6],
  [[[354.9, 468.1], [361.42, 458.99], [352.59, 452.68], [346.08, 461.79]], 9.0],
  [[[361.42, 458.99], [386.49, 423.94], [379.17, 418.7], [354.1, 453.75]], 6.5],
  [[[386.49, 423.94], [394.11, 413.28], [386.79, 408.05], [379.17, 418.7]], 9.0],
  [[[380.89, 416.3], [386.79, 408.05], [385.26, 406.95], [379.36, 415.21]], 9.0],
  [[[340.21, 458.38], [343.41, 453.91], [341.79, 452.74], [338.59, 457.22]], 3.3],
  [[[351.59, 454.09], [353.29, 451.7], [352.6, 451.21], [350.89, 453.59]], 3.3],
  [[[366.31, 436.68], [367.94, 434.4], [365.99, 433.0], [364.36, 435.28]], 3.3],
  [[[377.89, 417.26], [379.35, 415.22], [378.88, 414.89], [377.43, 416.93]], 3.5],
];

// slab-local (x along NE from the SW end, y from the rear face towards Tremont) -> game x,z (same frame as the .blend)
const SL = (x, y) => [263.6 + x * 0.8108 - y * 0.5853, 446.6 - x * 0.5853 - y * 0.8108];
const SL_L = 111.74, SL_D = 18.12, SL_RECESS = 2.5, SL_WRAP = 8.0, SL_GROUND = 3.35;
// ground storey: Tremont wall 2.5 m behind the pier line, recess wrapping the NE corner for 8 m
const SLAB_GROUND = [SL(0, 0), SL(0, SL_D - SL_RECESS), SL(SL_L - SL_RECESS, SL_D - SL_RECESS), SL(SL_L - SL_RECESS, SL_D - SL_WRAP),
  SL(SL_L, SL_D - SL_WRAP), SL(SL_L, 0)];

export async function build(ctx) {
  ctx.colliders.addPolygon(SLAB_GROUND, 0, SL_GROUND);
  ctx.colliders.addPolygon(SLAB, SL_GROUND, 26.5);
  // pilotis on the Tremont pier lines (0.5 x 0.5 m) + the NE corner column
  const rot = (35.83 * Math.PI) / 180;
  for (const side of [1, -1]) for (let k = 0; k < 6; k++) {
    const s = 2.75 + 10 * k + 0.25, [x, z] = SL(SL_L / 2 + side * s, SL_D - 0.1);
    ctx.colliders.addBox(x, z, 0.5, 0.5, rot, 0, SL_GROUND);
  }
  { const [x, z] = SL(SL_L - 0.25, SL_D - 0.25); ctx.colliders.addBox(x, z, 0.5, 0.5, rot, 0, SL_GROUND); }
  // entrance core (glazing 1.2 m behind the pier line)
  ctx.colliders.addPolygon([SL(SL_L / 2 - 2.75, SL_D - SL_RECESS), SL(SL_L / 2 - 2.75, SL_D - 1.2 + 0.3), SL(SL_L / 2 + 2.75, SL_D - 1.2 + 0.3), SL(SL_L / 2 + 2.75, SL_D - SL_RECESS)], 0, SL_GROUND);
  // freestanding entrance sign in front of the Tremont entrance (2 posts, panel 3 m wide)
  ctx.colliders.addBox(291.9, 401.4, 3.5, 0.3, (35.8 * Math.PI) / 180, 0, 3.0);
  for (const [poly, h] of WING) ctx.colliders.addPolygon(poly, 0, h);

  label(ctx, {
    name: meta.name, osmName: 'Roxse Homes', zh: meta.zh, poly: SLAB,
    teleport: { x: 283.7, z: 378.9, yaw: (216 * Math.PI) / 180 },
  });
  label(ctx, {
    name: 'Roxse Homes townhouses', osmName: 'Roxse Homes townhouses', zh: '罗克斯之家联排住宅', poly: WING[3][0],
    teleport: { x: 386.2, z: 450.2, yaw: (54 * Math.PI) / 180 },
  });
}
