// Rubenstein Hall (鲁宾斯坦楼) — 464 Huntington Ave, westvillage region.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/rubenstein-hall.blend -> assets/glb/westvillage/rubenstein-hall.glb
// (generated headless by research/buildings/rubenstein-hall/facades.py from facade-all.json; see spec.md there).
// Three joined early-20th-c. apartment blocks: a tan-brick U (basement + 4 storeys, 14.0 m) opening onto Huntington,
// a grey limestone block at its west end (5 storeys, 17.0-17.3 m, penthouse 20.1 m), and plain rear parts
// (red brick to the south, white-painted brick on Parker St). OSM r64073 (outer ring + light-well hole).
// This module owns logic only: colliders, label, and a plain OSM-footprint massing as the ?noglb fallback.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Rubenstein Hall', zh: '鲁宾斯坦楼', region: 'westvillage',
  sources: [
    'mapillary:25374600362173439', 'mapillary:1463467438505230', 'mapillary:1189747246431019',
    'mapillary:1467514147654525', 'mapillary:1626595118635948', 'mapillary:1677715117216519',
    'mapillary:146496954122514', 'mapillary:1122534483819778', 'mapillary:1730943981928841',
    'mapillary:2937956919893159', 'mapillary:1128635593357086', 'mapillary:1815630583046353',
    'mapillary:811593788439573', 'mapillary:1770294037366197', 'mapillary:1743997553338153',
    'mapillary:1075674518831288', 'mapillary:1162952146673854', 'mapillary:802375847364039',
    'mapillary:777693626276846', 'mapillary:945583641824505', 'mapillary:1140514975225313',
    'mapillary:1177677568104302', 'mapillary:1780679509682290', 'mapillary:482674137425228',
    'bpda:BOS-QZZ5E-9UIY4-7WOMX', 'bpda-ortho-2023',
  ],
};
export const replaces = ['r64073'];

// grey limestone block + cream rear + west walls (17.0-17.3 m); the rest of the footprint is the 14.0 m block.
// Must match the Blender model (facade-all.json split points A / S and the light-well west wall).
const HIGH = [[-344.51, 153.52], [-363.8, 163.8], [-359.4, 172.4], [-358.6, 181.8], [-335.69, 179.71], [-340.9, 171.3], [-343.8, 165.7]];
// pavilions and the two angled corner bays on the Huntington fronts (f1, f5)
const PROTR = [
  [[-309.6, 135.3], [-309.74, 135.04], [-313.61, 137.13], [-313.47, 137.4]],
  [[-319.01, 140.4], [-320.23, 140.04], [-322.34, 141.18], [-322.7, 142.4]],
  [[-331.4, 147.1], [-332.61, 146.71], [-334.75, 147.81], [-335.13, 149.02]],
  [[-340.47, 151.77], [-340.6, 151.51], [-348.78, 155.72], [-348.64, 155.99]],
  [[-359.53, 161.6], [-359.67, 161.33], [-363.94, 163.53], [-363.8, 163.8]],
];
// stone steps of the two wing entrances (3 risers to 0.9 m)
const STEPS = [
  [[-314.15, 137.77], [-314.65, 136.84], [-316.23, 137.7], [-315.73, 138.62]],
  [[-338.18, 150.59], [-338.66, 149.66], [-340.26, 150.48], [-339.78, 151.42]],
];

export async function build(ctx) {
  const K = getKit(ctx);
  const fp = K.footprint('r64073');
  if (!fp) { console.warn('[b/westvillage/rubenstein-hall] footprint r64073 missing'); return; }
  // ?noglb fallback only (the GLB replaces these meshes): plain massing on the OSM footprint
  const kit = new Kit(ctx, { seed: 'rubenstein-hall' });
  kit.building(fp.p, {
    height: 14.0, collider: false,
    specs: { default: { wall: { color: '#b9a084', material: 'brick' }, base: { h: 1.6, color: '#8b8a84', depth: 0.05 },
      floors: 4, ground_h: 4.7, floor_h: 2.95, window: { w: 1.0, sill: 0.75, head: 2.5, type: 'punched', frame: '#2b2723', glass: '#3a434b' },
      bays: { width: 2.3 }, cornice: { h: 0.45, depth: 0.35 }, parapet: { h: 0.28, coping: true } } },
    roof: { color: '#55585a' },
  });
  const meshes = kit.flush();

  // colliders: 14 m block (whole footprint), 17.3 m west block, front pavilions/bays, entrance steps
  ctx.colliders.addPolygon(fp.p, 0, 14.0);
  ctx.colliders.addPolygon(HIGH, 0, 17.3);
  for (const p of PROTR) ctx.colliders.addPolygon(p, 0, 14.0);
  for (const p of STEPS) ctx.colliders.addPolygon(p, 0, 0.9);

  K.label({ name: 'Rubenstein Hall', zh: '鲁宾斯坦楼', poly: fp.p, teleport: { x: -360.2, z: 131.4, yaw: 207 } });
  console.log('[b/westvillage/rubenstein-hall]', 'fallback draw calls', meshes.length, '(GLB replaces them)');
}
