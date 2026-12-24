// Burstein Hall (OSM w29742597): 444-452 Huntington Ave at Parker St, westvillage region.
// See research/buildings/burstein-hall/spec.md (+ facade-*.json).
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/burstein-hall.blend -> assets/glb/westvillage/burstein-hall.glb
// (generated headless by research/buildings/burstein-hall/facades.py from the facade JSONs). A single-storey wedge (parapet 4.4 m from solved photo poses; BPDA 4.5-4.8).
// Huntington face: 7 cream pilasters, a frieze and cornice, and 6 bays. From the W end these are the University Pizza
// shopfront (its sign belongs to the shop block), a boarded bay, two bays of the former Punter's Pub, and 2 boarded bays.
// The Parker St face is painted charcoal grey, with pilasters, panel mouldings and one recessed former opening.
// The W side is a party wall with Rubenstein Hall, and the roof fills Rubenstein's east notch.
// This module owns logic only: colliders, label, and a plain massing as the ?noglb fallback.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Burstein Hall', zh: '伯斯坦楼', region: 'westvillage',
  sources: [
    'mapillary:1942538480063290', 'mapillary:1866739423920087', 'mapillary:1780825249668881', 'mapillary:2296630491070622',
    'mapillary:1491050702900014', 'mapillary:1842807700094143', 'mapillary:2074185872980457', 'mapillary:2551774978334058',
    'mapillary:910943019483906',
    'bpda:BOS-CLJ5R-VKY3T-HS69X', 'bpda:BOS-QZZ5E-9UIY4-7WOMX', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29742597'];

// footprint (must match research/buildings/burstein-hall/facades.py): Huntington line from Rubenstein's NE corner to the BPDA tip,
// 1.8 m chamfer, Parker St face to Rubenstein's corner, then Rubenstein's notch + shared wall back to the start.
const POLY = [[-309.6, 135.3], [-286.6, 122.6], [-285.3, 123.8], [-301.3, 155.6],
  [-302.9, 151.8], [-308.6, 154.7], [-311.5, 149.0], [-305.0, 145.7]];
const TOP = 4.4;   // parapet top from the solved photo poses (round 2); BPDA 4.5-4.8 includes the roof unit

export async function build(ctx) {
  const K = getKit(ctx);
  const B = K.builder('burstein-hall');

  // ?noglb fallback only (the GLB replaces these meshes): plain massing
  K.mat('bursteinGreyJS', { color: '#5c5b57' });
  B.prism(POLY, 0, TOP, 'bursteinGreyJS', 'roofMembrane');
  const r = B.flush();

  // collider: the whole block (entrances are shop doors, no interiors)
  ctx.colliders.addPolygon(POLY, 0, TOP);

  K.label({ name: 'Burstein Hall', zh: '伯斯坦楼', poly: POLY.slice(0, 4), teleport: { x: -305.5, z: 113.5, yaw: 208 } });
  console.log('[b/westvillage/burstein-hall]', 'noglb draw calls', r.drawCalls, 'tris', Math.round(r.tris), '(GLB replaces them)');
}
