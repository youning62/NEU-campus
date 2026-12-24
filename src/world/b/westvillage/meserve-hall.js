// Meserve Hall (梅瑟夫楼) — 35-37 Leon St. Round-2 1:1 module (westvillage region).
// Geometry is authored in Blender: assets/blender/westvillage/meserve-hall.blend -> assets/glb/westvillage/meserve-hall.glb
// (main.js swaps this module's meshes for the GLB), rebuilt headless by research/buildings/meserve-hall/facades.py. This file owns meta, replaces, colliders, the label and a minimal
// ?noglb massing. Spec: research/buildings/meserve-hall/spec.md.
// Early-1900s red-brick mill loft: raised basement + 4 storeys of segmental-arched windows (granite sills, dark bronze
// double-hung sashes, window AC units), low brick parapet with metal coping at 16.5 m (BPDA). Leon St (west) face:
// door bay at the Holmes Hall end + 14 bays; alley (east) face: 2 | 6 | 6 bays split by brick pilasters that rise as
// chimney stacks; south face: windowless wall with a large painted mural, twin arched doorways under a red
// quarter-barrel awning, side door with landing and steps. North face = party wall with Holmes Hall (plain).
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Meserve Hall', zh: '梅瑟夫楼', region: 'westvillage',
  sources: [
    'mapillary:851037878104062', 'mapillary:1407864606213979', 'mapillary:486714929416958', 'mapillary:601280170832561',
    'mapillary:1629599392298434', 'mapillary:1133068806280233', 'mapillary:1294989616135745', 'mapillary:2540190233139770',
    'mapillary:320000429522241',
    'commons:Meserve_Hall,_Northeastern_University.jpg (Piotrus, CC BY-SA 2.5)',
    'commons:Leon_Street_in_Boston,_March_2020.jpg (Edward Orde, CC BY-SA 4.0)',
    'bpda:BOS-ZXZ8N-35VYJ-S0ZB8', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29650860'];

// game coords (x east, z south): OSM footprint corners
const NW = [-143.6, 221.4], SW = [-145.7, 258.8], SE = [-130.2, 259.7], NE = [-128.1, 222.6];
const COPE = 16.5;

export async function build(ctx) {
  const K = getKit(ctx);
  const B = K.builder('meserve-hall');
  const fp = K.footprint('w29650860');
  const P = fp && fp.p && fp.p.length >= 4 ? fp.p : [NW, SW, SE, NE];

  // ?noglb fallback: plain brick massing (the GLB replaces it)
  K.mat('mesBrickJS', { color: '#74493d', tex: 'brick', T: 2 });
  B.prism(P, 0, COPE, 'mesBrickJS', 'roofMembrane');

  // colliders: body, east pilasters + areaway wall, south landing/steps
  ctx.colliders.addPolygon([NW, SW, SE, NE], 0, COPE);
  const ex = (z) => -130.2 + (2.1 * (259.7 - z)) / 37.1;           // east wall x at game z
  ctx.colliders.addPolygon([[ex(261.0) + 3.35, 261.0], [ex(248.0) + 3.35, 248.0], [ex(248.0) + 3.6, 248.0], [ex(261.0) + 3.6, 261.0]], 0, 1.5);
  ctx.colliders.addPolygon([[ex(248.25), 248.0], [ex(248.25) + 3.6, 248.0], [ex(248.25) + 3.6, 248.25], [ex(248.25), 248.25]], 0, 1.5);
  // south side door landing (u 5.15..6.75 from the SW corner, 1.4 m deep) + steps to u 4.55 (Commons 2008 solved pose)
  const su = (u, d) => [SW[0] + (SE[0] - SW[0]) * (u / 15.53) - 0.058 * d, SW[1] + (SE[1] - SW[1]) * (u / 15.53) + 0.998 * d];
  ctx.colliders.addPolygon([su(4.55, 0), su(6.75, 0), su(6.75, 1.4), su(4.55, 1.4)], 0, 0.55);

  const r = B.flush();
  K.label({ name: 'Meserve Hall', zh: '梅瑟夫楼', poly: P, teleport: { x: -158.0, z: 272.0, yaw: 326 } });
  console.log('[b/westvillage/meserve-hall]', 'noglb draw calls', r.drawCalls, 'tris', Math.round(r.tris));
}
