// Northeastern Central Heating Plant (41 Leon St, OSM w29650865) — westvillage region.
// See research/buildings/heating-plant/spec.md (+ facade-*.json, roof.json).
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/heating-plant.blend -> assets/glb/westvillage/heating-plant.glb
// (generated headless by research/buildings/heating-plant/facades.py from the spec JSONs). Landlocked red-brick boiler house in the yard between Lake, Holmes,
// Nightingale and Shillman halls: rounded-corner plan, two flat roofs (parapets 10.0 m north / 9.5 m south, BPDA),
// tall steel-sash windows, louvres and a roll-up door on the service-lane (south) face, and the 42.6 m buff-brick
// chimney at the NW corner with an aluminium-jacketed breeching duct across the roof.
// This module owns logic only: colliders, label, and a plain massing as the ?noglb fallback.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Northeastern Central Heating Plant (41 Leon St)', zh: '东北大学供热站', region: 'westvillage',
  sources: [
    'mapillary:1153031427511833 (chimney from Field St)', 'bpda:BOS-BNXHG-R6785-2FYUZ', 'bpda:ortho2023',
    'esri:world-imagery (reference only)', 'osm:w29650865', 'osm:chimney node (-114, 200)',
  ],
};
export const replaces = ['w29650865'];

// must match research/buildings/heating-plant/facades.py / roof.json
const STEP = [[-118.8, 201.4], [-91.0, 204.2]];           // roof step line (north roof 9.5, south roof 9.0)
const TOP_N = 10.0, TOP_S = 9.5;                        // coping tops
const CHIMNEY = { x: -116.0, z: 197.2, r: 2.1, top: 42.6 };

export async function build(ctx) {
  const K = getKit(ctx);
  const B = K.builder('heating-plant');
  const fp = K.footprint('w29650865');
  const poly = fp ? fp.p : [[-115.1, 213.1], [-118.8, 209.8], [-118.1, 196.9], [-113.3, 197.2], [-113.1, 193.8],
    [-108.8, 190.0], [-94.7, 190.8], [-91.0, 195.1], [-91.8, 210.4], [-95.2, 214.2]];

  // ?noglb fallback only (the GLB replaces these meshes): plain massing + chimney
  K.mat('plantBrickJS', { color: '#8c5a48', tex: 'brick', T: 2 });
  K.mat('plantChimneyJS', { color: '#bba48a', tex: 'brick', T: 2 });
  B.prism(poly, 0, TOP_S, 'plantBrickJS', 'roofMembrane');
  const ch = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ch.push([CHIMNEY.x + CHIMNEY.r * Math.cos(a), CHIMNEY.z + CHIMNEY.r * Math.sin(a)]); }
  B.prism(ch, 0, CHIMNEY.top, 'plantChimneyJS', 'concrete');
  const r = B.flush();

  // colliders: building (taller north block is within a few cm of the same outline) + chimney
  ctx.colliders.addPolygon(poly, 0, TOP_N);
  ctx.colliders.addPolygon(ch, 0, CHIMNEY.top);

  // teleport: east end of the service lane between Nightingale and Shillman, looking west at the south face + chimney
  K.label({ name: 'Northeastern Central Heating Plant', zh: '东北大学供热站', poly, teleport: { x: -78.0, z: 218.5, yaw: 78 } });
  console.log('[b/westvillage/heating-plant]', 'noglb draw calls', r.drawCalls, 'tris', Math.round(r.tris), '(GLB replaces them)', STEP.length);
}
