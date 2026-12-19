// Tansey Gymnasium — Wentworth Institute of Technology, 95-99 Ward St (Annunciation Rd frontage).
// Precast-concrete gym box (9.35 m) with 14-bay pilaster rhythm on the long sides, light concrete base panels,
// deep fascia; 3-storey NE annex (12.45 m) with cantilevered top storey and slit windows, rooftop penthouse.
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/fenway/wit-tansey.blend -> assets/glb/fenway/wit-tansey.glb
// (main.js swaps this module's meshes for the GLB). This module owns only logic: replaces, colliders, label.
// Spec + sources: research/buildings/wit-tansey/spec.md
import { fenwayKit, yawTo } from './_kit/index.js';

export const meta = {
  name: 'Tansey Gymnasium (Wentworth)',
  zh: '温特沃斯坦西体育馆',
  region: 'fenway',
  sources: [
    'bpda:BOS-8N5HW-1VR0K-1NM3P', 'bpda:ortho-2023', 'osm:w29611938',
    'mapillary:2236332494428302', 'mapillary:1910755189909567', 'mapillary:829635490019120', 'mapillary:1104777635591863',
    'mapillary:2385969912213279', 'mapillary:3049196215432466', 'mapillary:1795559168374307',
    'mapillary:1886788002755405', 'mapillary:1852005458585076', 'mapillary:1173309017426974',
    'mapillary:1179360647996404', 'mapillary:944582451926301', 'mapillary:1644870373583371',
  ],
};
export const replaces = ['w29611938'];

// collider footprints (game x,z) — keep in step with the Blender model (.agent/wit-tansey/build.py)
// gym box with the recessed main entrance (bay 10 of the Annunciation Rd facade) left open
const GYM = [[-483.5, 540.0], [-518.0, 523.5], [-495.3, 475.5], [-460.7, 492.0],
  [-465.887, 502.92], [-467.332, 502.234], [-468.319, 504.312], [-466.874, 504.998]];
const ANNEX = [[-484.6, 480.6], [-481.3, 473.5], [-478.6, 474.8], [-475.9, 468.9], [-471.3, 471.1], [-468.7, 465.7],
  [-452.0, 473.6], [-457.5, 485.2], [-461.5, 483.3], [-464.7, 490.1]];
const PENT = [[-473.7, 468.6], [-477.0, 475.2], [-473.9, 476.8], [-470.6, 470.2]];
const OSM_RING = [[-483.5, 540.0], [-518.0, 523.5], [-495.3, 475.5], [-484.6, 480.6], [-481.3, 473.5], [-478.6, 474.8],
  [-475.9, 468.9], [-471.3, 471.1], [-468.7, 465.7], [-452.0, 473.6], [-457.5, 485.2], [-461.5, 483.3], [-464.7, 490.1],
  [-460.7, 492.0]];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  K.collide(GYM, 0, 9.35);
  K.collide(ANNEX, 0, 12.45);
  K.collide(PENT, 12.2, 15.37);
  // teleport: Annunciation Rd sidewalk, facing the recessed main entrance (bay 10 of the east facade)
  const door = [-466.381, 503.959], tp = [-460.69, 506.662];
  K.label({ name: meta.name, zh: meta.zh, poly: OSM_RING, x: -488, z: 505,
    teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], door[0], door[1]) } });
}
