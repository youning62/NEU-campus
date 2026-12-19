// Ira Allen Building / Center for Sciences & Biomedical Engineering — Wentworth Institute of Technology, 540 Parker St.
// The 1901 Ira Allen School (red brick, rusticated basement and quoins, buff stone lintels, sheet-metal cornice,
// "1851 · IRA · ALLEN · SCHOOL · 1901" plaque) with the CSBE addition and atrium on its east side.
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/fenway/wit-ira-allen.blend -> assets/glb/fenway/wit-ira-allen.glb
// (main.js swaps this module's meshes for the GLB). This module owns only logic: replaces, colliders, label.
// Spec + sources: research/buildings/wit-ira-allen/spec.md
import { fenwayKit, yawTo } from './_kit/index.js';

export const meta = {
  name: 'Ira Allen Building / Center for Sciences & Biomedical Engineering',
  zh: '温特沃斯艾拉·艾伦楼',
  region: 'fenway',
  sources: [
    'bpda:BOS-YEB97-6S30K-M5PYV', 'bpda:ortho-2023', 'osm:w29628415', 'commons:File:Ira Allen Building.jpg',
    'mapillary:3049363005268840', 'mapillary:1558246816338717', 'mapillary:2511845996010430', 'mapillary:1148357748088415',
    'mapillary:2010929812935489', 'mapillary:1235649791913159', 'mapillary:773795518145326', 'mapillary:1804187730077040',
    'mapillary:726218319717158', 'mapillary:795764810095441', 'mapillary:1465800972192086', 'mapillary:1667229281760748',
  ],
};
export const replaces = ['w29628415'];

// collider footprints (game x,z) — keep in step with the Blender model (.agent build script, BPDA outline)
const OLD = [[-369.33, 393.54], [-367.25, 386.76], [-380.97, 380.51], [-382.75, 384.42], [-385.8, 383.03],
  [-389.97, 392.17], [-390.38, 391.99], [-396.55, 405.53], [-396.14, 405.71], [-400.32, 414.88], [-397.27, 416.27],
  [-399.28, 420.68], [-384.72, 427.32], [-380.31, 429.33]];
const ADD = [[-378.65, 423.94], [-367.1, 427.11], [-359.21, 400.91], [-362.39, 399.96], [-361.2, 395.97], [-369.32, 393.54]];
const PAV = [[-384.72, 427.32], [-385.42, 428.84], [-380.76, 430.96], [-378.65, 423.94]];
const PENT = [[-361.2, 395.97], [-370.46, 393.2], [-378.53, 420.3], [-369.27, 423.08]];
const GATES = [[-384.82, 379.08], [-386.36, 382.45], [-401.24, 415.09], [-402.78, 418.46]];
const OSM_RING = [[-381.4, 429.4], [-386.0, 427.1], [-385.3, 425.5], [-399.5, 419.4], [-397.7, 415.5], [-400.7, 414.3],
  [-385.8, 382.5], [-383.2, 383.8], [-380.9, 379.7], [-366.9, 386.2], [-370.2, 392.6], [-361.3, 395.1], [-362.2, 398.9],
  [-359.3, 399.9], [-367.3, 426.5], [-379.3, 422.8]];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  K.collide(OLD, 0, 12.0);
  K.collide(ADD, 0, 12.2);
  K.collide(PAV, 0, 12.35);
  K.collide(PENT, 0, 15.9);
  for (const [x, z] of GATES) ctx.colliders.addCircle(x, z, 0.45, 0, 2.1);
  // teleport: Parker St sidewalk, facing the arched south entrance in its west-facing recess
  const door = [-398.28, 418.48], tp = [-409.5, 413.4];
  K.label({ name: meta.name, zh: meta.zh, poly: OSM_RING, x: -380, z: 406,
    teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], door[0], door[1]) } });
}
