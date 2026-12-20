// Beatty Hall — Wentworth Institute of Technology, 103 Ward St (Brutalist concrete, 5 storeys; Douglas D. Schumann
// Library & Learning Commons, William H. Flanagan Campus Center glass pavilion on the quad, Dunkin' inside).
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/fenway/wit-beatty.blend -> assets/glb/fenway/wit-beatty.glb
// (main.js swaps this module's meshes for the GLB). This module owns only logic: replaces, colliders, label.
// Spec + sources: research/buildings/wit-beatty/spec.md
import { fenwayKit, yawTo } from './_kit/index.js';

export const meta = {
  name: 'Beatty Hall (Wentworth)',
  zh: '温特沃斯比蒂楼',
  region: 'fenway',
  sources: [
    'bpda:BOS-UP94R-DJUUZ-PMGUP', 'bpda:ortho-2023', 'osm:w29717385',
    'commons:File:Drone Photos Fall 2023-42.jpg', "commons:File:Wentworth's Quad.jpg",
    "commons:File:Wentworth Institute's Quad.jpg", "commons:File:Wentworth's Douglas D. Schumann Library & Learning Commons.jpg",
    'mapillary:2225327374736637', 'mapillary:2063700004328083', 'mapillary:2373057116500490', 'mapillary:5559232160967715',
    'mapillary:152559280085353', 'mapillary:1637306059791667', 'mapillary:229880428938402', 'mapillary:2913857142200336',
  ],
};
export const replaces = ['w29717385'];

// collider footprints (game x,z) — keep in step with the Blender model
const MAIN = [[-555.3, 475.0], [-540.8, 444.4], [-543.9, 442.9], [-541.7, 438.4], [-538.4, 439.9], [-536.4, 435.7],
  [-495.9, 456.4], [-508.7, 480.6], [-505.7, 482.4], [-509.1, 488.8], [-511.7, 487.4], [-516.4, 496.0],
  [-539.9, 483.4], [-542.7, 481.7], [-544.7, 484.8], [-548.6, 483.3], [-546.9, 480.0]];
const PAV = [[-524.2, 437.3], [-493.1, 452.9], [-495.7, 456.5], [-526.0, 440.4]];
const WING = [[-540.1, 484.3], [-545.5, 494.9], [-522.1, 506.9], [-517.2, 497.3]];
const T_SE = [[-513.6, 481.6], [-506.5, 485.2], [-508.5, 489.2], [-515.6, 485.6]];
const T_SW = [[-541.0, 478.8], [-545.2, 476.6], [-548.8, 483.6], [-544.6, 485.8]];
const OSM_RING = [[-522.2, 506.7], [-545.5, 494.6], [-539.9, 483.4], [-542.7, 481.7], [-544.7, 484.8], [-548.6, 483.3],
  [-546.9, 480.0], [-555.3, 475.0], [-540.8, 444.4], [-543.9, 442.9], [-542.7, 440.5], [-541.7, 438.4], [-538.4, 439.9],
  [-536.4, 435.7], [-526.0, 440.4], [-524.2, 437.3], [-521.9, 438.5], [-493.1, 452.9], [-495.5, 456.7], [-496.3, 455.9],
  [-508.7, 480.6], [-505.7, 482.4], [-509.1, 488.8], [-511.7, 487.4]];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  K.collide(MAIN, 0, 19.9);
  K.collide(PAV, 0, 6.9);
  K.collide(WING, 0, 6.7);
  K.collide(T_SE, 0, 22.35);
  K.collide(T_SW, 0, 22.15);
  // teleport: on the quad, facing the Flanagan Campus Center doors (north pavilion, near its west end, by the NW tower)
  const door = [-521.2, 438.8], tp = [-515.0, 423.0];
  K.label({ name: meta.name, zh: meta.zh, poly: OSM_RING, x: -525, z: 466,
    teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], door[0], door[1]) } });
}
