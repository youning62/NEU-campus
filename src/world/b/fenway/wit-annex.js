// Wentworth Annex (Central / North / South) — 550 Parker St / 55 & 75 Annunciation Rd (early-20th-c. red-brick
// industrial / school blocks: Annex North long wing, west wing with Gothic limestone entrance on Parker St,
// middle block, one-storey east wing, red corner block + painted buff block on Annunciation Rd, Annex South).
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/fenway/wit-annex.blend -> assets/glb/fenway/wit-annex.glb
// (generator: .agent/wit-annex/build_blend.py). This module owns only logic: replaces, colliders, walkable, label.
// Spec + sources: research/buildings/wit-annex/spec.md
import { fenwayKit, yawTo } from './_kit/index.js';

export const meta = {
  name: 'Wentworth Annex (Central / North / South)',
  zh: '温特沃斯附楼',
  region: 'fenway',
  sources: [
    'bpda:BOS-LNZEN-772XJ-D70M5', 'bpda:BOS-GFEVN-8AX1F-1T2H6', 'bpda:BOS-6KNUL-IA2YQ-JYI2J', 'bpda:ortho-2023',
    'osm:w29650905', 'osm:w29650915', 'osm:w29628092', 'osm:w29741647',
    'mapillary:806094155642069', 'mapillary:914925644918164', 'mapillary:1140750278677171', 'mapillary:1667229281760748',
    'mapillary:1690946259288757', 'mapillary:1828286665169806', 'mapillary:4546091798939521', 'mapillary:2298578790874962',
    'mapillary:1140937322013204', 'mapillary:1461277242763897', 'mapillary:2025965861419157',
  ],
};
// w29741647 = the courtyard between the west wing and the Annunciation Rd blocks (OSM draws it as a 12 m building;
// BPDA shows only a 3-4 m corridor + sheds there, which this module models).
export const replaces = ['w29650905', 'w29650915', 'w29628092', 'w29741647'];

// building-local frame (same as the Blender generator): origin = N wing NW corner, u along the N wing, v across.
const O = [-400.8, 431.7], A = 28.358963 * Math.PI / 180, UX = Math.cos(A), UZ = Math.sin(A);
const P = (u, v) => [O[0] + u * UX - v * UZ, O[1] + u * UZ + v * UX];
const R = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];

// [u0, u1, v0, v1, height] — keep in step with BLOCKS in build_blend.py
const BLOCKS = [
  [0, 80, 0, 17.6, 13.45], [55, 60.6, 17.6, 22.7, 20.7], [14, 19.7, 17.6, 22.7, 13.5], [7, 14, 17.6, 22.7, 5.9],
  [6.15, 26.9, 22.7, 69.4, 15.4], [26.9, 44.4, 36.6, 54.7, 11.3], [44.4, 60.6, 30.4, 61.2, 5.5],
  [6.3, 19.8, 69.4, 72.1, 12.9], [19.8, 44.4, 69.4, 72.1, 3.4], [44.4, 51.8, 61.2, 72.1, 4.4],
  [0.5, 20, 72.1, 91.5, 12.9], [20, 62.7, 72.1, 91.5, 8.6],
  [70.7, 76, 57.5, 91.2, 11.9], [76, 99.2, 57.5, 87.5, 14.5], [76, 98.5, 87.5, 91.2, 8.8], [92, 99.1, 54, 57.5, 8.8],
  [31.5, 36.5, 56.5, 59.5, 3.0], [32, 35.5, 31, 36, 2.8], [23, 26.5, 62, 66, 3.4],
];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  for (const [u0, u1, v0, v1, h] of BLOCKS) K.collide(R(u0, u1, v0, v1), 0, h);
  // Parker St entrance terrace (top 1.3 m) in front of the west-wing frontispiece (centre v = 46.05); steps climb on their own
  const c = 46.05;
  ctx.walkable.addFlat(R(3.15, 6.15, c - 6, c + 7), 1.3);
  ctx.colliders.addPolyline([P(3.0, c - 6), P(3.0, c - 2.4)], 0, 2.25);
  ctx.colliders.addPolyline([P(3.0, c + 2.4), P(3.0, c + 7)], 0, 3.3);
  ctx.colliders.addPolyline([P(3.0, c - 6), P(6.15, c - 6)], 0, 2.25);
  ctx.colliders.addPolyline([P(3.0, c + 7), P(6.15, c + 7)], 0, 2.25);
  // teleport: Parker St sidewalk facing the main entrance
  const door = P(6.15, c), tp = P(-4.5, c);
  const ring = K.osm('w29650905');
  K.label({ name: meta.name, zh: meta.zh, poly: ring ? ring.p : R(0, 62.7, 0, 91.5), x: P(30, 50)[0], z: P(30, 50)[1],
    teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], door[0], door[1]) } });
}
