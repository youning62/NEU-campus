// 407 Huntington Avenue (NEU residence, early-20th-c. apartment block) — westvillage region.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/407-huntington.blend -> assets/glb/westvillage/407-huntington.glb
// (generated headless by research/buildings/407-huntington/facades.py from facade-all.json; see spec.md there).
// This module owns logic only: colliders, label, and a plain OSM-footprint massing as the ?noglb fallback.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: '407 Huntington Avenue', zh: '亨廷顿大道407号', region: 'westvillage',
  sources: [
    'mapillary:2678149132644661', 'mapillary:1614849194013003', 'mapillary:530539168322681',
    'mapillary:816655991232465', 'mapillary:1696213638840980', 'mapillary:2347308596071925',
    'mapillary:29682248004799599', 'mapillary:1162951218809777', 'mapillary:1488157206844532',
    'bpda:BOS-FTFZ3-ESNQT-K6UBH', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29615859'];

// round corner towers (centre x, z, radius, top) — must match the Blender model (facade-all.json "towers")
const TOWERS = [[-209.14, 41.61, 2.4, 18.7], [-172.35, 22.27, 2.3, 19.6], [-208.66, 3.89, 2.4, 18.7], [-224.44, 34.6, 2.2, 18.7]];   // SW: r3, full drum (f6_0)
// NE entrance canopy posts (f1, u 4.4 / 6.8, 2.5 m out)
const POSTS = [[-171.82, 17.96], [-173.92, 16.79]];
// angled bays (centre x, z of the 0.9 m projection, width, rotY facing out) — f0 x3, f6 x2
const BAYS = [[-197.31, 37.67, 3.40, 0.4864], [-188.25, 32.88, 3.20, 0.4864], [-177.86, 27.39, 3.00, 0.4864],
  [-219.26, 20.40, 3.70, -2.0368], [-221.33, 24.51, 3.50, -2.0368]];

export async function build(ctx) {
  const K = getKit(ctx);
  const fp = K.footprint('w29615859');
  if (!fp) return;
  // ?noglb fallback only (the GLB replaces these meshes): plain massing on the OSM footprint
  const kit = new Kit(ctx, { seed: '407-huntington' });
  kit.building(fp.p, {
    height: 17.3, collider: false,
    specs: { default: { wall: { color: '#c4b292', material: 'brick' }, base: { h: 5.25, color: '#cdc3ab', depth: 0.05 },
      floors: 5, ground_h: 5.25, floor_h: 2.9, window: { w: 1.0, sill: 0.8, head: 2.45, type: 'punched', frame: '#2e2b28', glass: '#3b4650' },
      bays: { width: 1.9 }, cornice: { h: 0.35, depth: 0.38 }, parapet: { h: 0.25, coping: true } } },
    roof: { color: '#8a8a87' },
  });
  const meshes = kit.flush();

  // colliders: footprint, angled bays, towers, canopy posts
  ctx.colliders.addPolygon(fp.p, 0, 17.55);
  for (const [x, z, w, rot] of BAYS) ctx.colliders.addBox(x, z, w, 0.9, rot, 0, 17.3);
  for (const [x, z, r, top] of TOWERS) ctx.colliders.addCircle(x, z, r, 0, top);
  for (const [x, z] of POSTS) ctx.colliders.addCircle(x, z, 0.12, 0, 3.0);

  K.label({ name: '407 Huntington Avenue', zh: '亨廷顿大道407号', poly: fp.p, teleport: { x: -181.0, z: 63.0, yaw: 25 } });
  console.log('[b/westvillage/407-huntington]', 'fallback draw calls', meshes.length, '(GLB replaces them)');
}
