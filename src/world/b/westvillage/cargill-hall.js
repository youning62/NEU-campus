// Cargill Hall (NU School of Law, Huntington Ave at the head of the West Village path) — westvillage region.
// See research/buildings/cargill-hall/spec.md.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/cargill-hall.blend -> assets/glb/westvillage/cargill-hall.glb
// (generated headless by research/buildings/cargill-hall/facades.py, all modelled geometry). Plan = an octagonal volume
// with vertical walls clad in modelled slate panels under a tilted slate roof field (9.2 m at the portal, 4.0 m at the
// east tip), a light-grey stone portal block on the west face (9.6 m, oculus, recessed glazed entrance, engraved
// SCHOOL OF LAW / CARGILL HALL, arched niche on the north return) and a low paved terrace podium to the east (OSM east
// part) fronted on Huntington Ave by a sloping mural wall. This module owns logic only:
// colliders, label, and a plain massing as the ?noglb fallback.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Cargill Hall', zh: '嘉吉楼', region: 'westvillage',
  sources: [
    'mapillary:1220990140617654', 'mapillary:134981168652048', 'mapillary:1857200421968295',
    'mapillary:2188710598393675', 'mapillary:1020732904398264', 'mapillary:2590771494774739', 'mapillary:947148182765136',
    'bpda:BOS-SNBRF-1BVY7-DTAJY', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
    'osm:w181027878',
  ],
};
export const replaces = ['w181027878'];

// plan in game coords (x east, z south); must match .agent/cargill-hall/build.py (Blender generator)
const OCT = [[-211.5, 89.6], [-204.4, 86.0], [-198.5, 88.0], [-195.4, 95.2], [-197.1, 101.4],
  [-203.3, 104.4], [-209.7, 101.8], [-213.1, 95.7]];
const TERR = [[-194.5, 81.8], [-197.4, 80.9], [-199.1, 82.1], [-199.1, 83.0], [-204.1, 85.9], [-204.4, 86.0],
  [-198.5, 88.0], [-195.4, 95.2], [-197.1, 101.4], [-203.3, 104.4], [-203.0, 105.2], [-198.0, 107.1],
  [-193.2, 104.7], [-190.5, 109.9], [-181.2, 104.9], [-192.3, 83.4]];
const TOP = 9.6;          // portal block top (BPDA max 9.45)
const SLATE_TOP = 8.2;    // tilted top of the slate volume (west end)

export async function build(ctx) {
  const K = getKit(ctx);
  const fp = K.footprint('w181027878');
  if (!fp) return;

  // ?noglb fallback only (the GLB replaces these meshes): plain massing
  const kit = new Kit(ctx, { seed: 'cargill-hall' });
  kit.building(OCT, {
    height: SLATE_TOP, collider: false,
    specs: { default: { wall: { color: '#57535a', material: 'stone' }, floors: 2, ground_h: 4, floor_h: 4,
      window: { type: 'none' }, bays: { width: 4 } } },
    roof: { color: '#57535a' },
  });
  kit.building(TERR, {
    height: 1.0, collider: false,
    specs: { default: { wall: { color: '#4a484b', material: 'stone' }, floors: 1, ground_h: 1, window: { type: 'none' } } },
    roof: { color: '#b4aea4' },
  });
  const meshes = kit.flush();

  // colliders: slate volume + portal (portal sits inside the octagon outline), terrace podium with parapets
  ctx.colliders.addPolygon(OCT, 0, TOP);
  ctx.colliders.addPolygon(TERR, 0, 2.0);

  K.label({ name: 'Cargill Hall', zh: '嘉吉楼', poly: OCT, teleport: { x: -231.0, z: 93.0, yaw: 263 } });
  console.log('[b/westvillage/cargill-hall]', 'fallback draw calls', meshes.length, '(GLB replaces them)');
}
