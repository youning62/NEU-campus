// Stearns Center (Stearns Cooperative Education Center, 420 Huntington Ave, NU School of Law) — westvillage region.
// See research/buildings/stearns-center/spec.md (+ facade-*.json).
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/stearns-center.blend -> assets/glb/westvillage/stearns-center.glb
// (generated headless by research/buildings/stearns-center/facades.py, all modelled geometry). Free-standing 27.4 x 17.8 m box, parapet 20.0 m (BPDA 19.5-20.5), light
// buff-grey brick with recessed vertical window strips (7 per face, 2.42 m pitch, 4 upper floors of blue vision glass over
// dark spandrels), a smooth precast band at 4.7-6.1 m over a brick podium with large ground-floor windows, the
// "STEARNS COOPERATIVE EDUCATION CENTER" stone panel on the Huntington face, a rooftop penthouse and units.
// This module owns logic only: colliders, label, and a plain massing as the ?noglb fallback.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Stearns Center', zh: '斯特恩斯中心', region: 'westvillage',
  sources: [
    'mapillary:1130201803138281', 'mapillary:1020732904398264', 'mapillary:1142712574901945', 'mapillary:1275254904823253',
    'mapillary:1683337693378473', 'mapillary:1638006488059310', 'mapillary:3505730932964888', 'mapillary:1137381988886234',
    'mapillary:2678149132644661',
    'bpda:BOS-TUKM8-4G30H-X96PJ', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w181027880'];

// plan rectangle (same frame as the Blender generator): N corner, u along the plaza face, v along the Huntington face
const E0 = [-176.4, 71.2], EU = [0.4748, 0.8801], EV = [-0.8801, 0.4748], UL = 27.38, VL = 17.77;
const TOP = 20.15;
const P = (u, v) => [E0[0] + u * EU[0] + v * EV[0], E0[1] + u * EU[1] + v * EV[1]];

export async function build(ctx) {
  const K = getKit(ctx);
  const poly = [P(0, 0), P(UL, 0), P(UL, VL), P(0, VL)];

  // ?noglb fallback only (the GLB replaces these meshes): plain massing
  const kit = new Kit(ctx, { seed: 'stearns-center' });
  kit.building(poly, {
    height: 20.0, collider: false,
    specs: { default: { wall: { color: '#d0cfca', material: 'brick' }, base: { h: 1.2, color: '#bdb8ad', depth: 0.04 },
      floors: 5, ground_h: 6.1, floor_h: 3.05, window: { w: 1.3, sill: 0.9, head: 3.05, type: 'punched', frame: '#2e3338', glass: '#4d6a88' },
      bays: { width: 2.42 }, bands: [{ y: 4.7, h: 1.4, depth: 0.06 }] } },
    roof: { color: '#c9c9c4' },
  });
  const meshes = kit.flush();

  // colliders: main box; courtyard entrance canopy is at 3.6 m (above head height), so no collider for it
  ctx.colliders.addPolygon(poly, 0, TOP);

  K.label({ name: 'Stearns Center', zh: '斯特恩斯中心', poly, teleport: { x: -197.0, z: 51.0, yaw: 209 } });
  console.log('[b/westvillage/stearns-center]', 'fallback draw calls', meshes.length, '(GLB replaces them)');
}
