// Gainsborough Parking Garage, 10 Gainsborough St (OSM w29719023; BPDA BOS-5B85I-2701O-P02BT).
// Cream-stucco 2-3 storey block with dark-blue framed ribbon windows (BPDA roof 9.5 m, ~12.4 m block at the NE corner,
// 12.2 m stair tower at the north corner); the NE frontage on the rail-side service road has the big garage door.
// Geometry: assets/blender/east/gainsborough-garage.blend (built by research/buildings/gainsborough-garage/build_blend.py)
// -> assets/glb/east/gainsborough-garage.glb. This module owns colliders + label only.
import GEO from './_gainsborough-garage/geo.json';

export const meta = {
  name: 'Gainsborough Parking Garage', zh: '盖恩斯伯勒停车场', region: 'east',
  sources: ['osm:w29719023', 'bpda:BOS-5B85I-2701O-P02BT', 'user street photos of the rail-side service road (reference only)'],
};
export const replaces = ['w29719023'];
export const hidesAreas = ['Gainsborough Parking Garage'];

export async function build(ctx) {
  const ring = GEO.ring;
  ctx.colliders.addPolygon(ring, 0, 10.1);
  ctx.colliders.addPolygon(GEO.tower, 0, 12.2);
  let cx = 0, cz = 0;
  for (const p of ring) { cx += p[0]; cz += p[1]; }
  cx /= ring.length; cz /= ring.length;
  // teleport: on the service road in front of the garage door, facing it
  const [gx, gz] = GEO.garage, dx = gx - cx, dz = gz - cz, L = Math.hypot(dx, dz);
  const tx = gx + (dx / L) * 6, tz = gz + (dz / L) * 6;
  ctx.labels.add({ kind: 'landmark', priority: 2, name: meta.name, zh: meta.zh, poly: ring, x: cx, z: cz,
    teleport: { x: tx, z: tz, yaw: Math.atan2(tx - gx, tz - gz) } });
}
