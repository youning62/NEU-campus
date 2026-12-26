// St. Stephen St, south side between Levine Hall and Gainsborough St (圣斯蒂芬街南侧72-88号): National Braille Press
// (88), the 72–86 rowhouses, Hillel (70) and the Catholic Center (68). Low-detail rebuild (owner request 2026-12-20):
// OSM footprints + BPDA roof heights, 4 storeys over a raised basement, brick / brownstone fronts with stoops.
// Geometry: assets/glb/north/st-stephen-72-88.glb (Blender, .agent/ststephen/build_blend.py). This module: replaces,
// colliders, labels.
import { buildRow } from './_ststephen/common.js';

export const meta = {
  name: 'St. Stephen St 68–88 (south side)', zh: '圣斯蒂芬街68-88号', region: 'north',
  sources: ['osm:r15661283-r15661297,w181032245,w181032248', 'bpda:BOS-B1NTT-DOYH9-NF3M8'],
};
export const replaces = ['r15661283', 'r15661284', 'r15661296', 'r15661295', 'r15661294', 'r15661293', 'r15661292',
  'r15661291', 'r15661297', 'w181032245', 'w181032248'];

export async function build(ctx) {
  buildRow(ctx, 'st-stephen-72-88', [
    ['r15661297', 'National Braille Press', '国家盲文出版社'],
    ['w181032245', 'Northeastern University Hillel', '东北大学希勒尔中心'],
    ['w181032248', 'Catholic Center at Northeastern University', '东北大学天主教中心'],
  ]);
}
