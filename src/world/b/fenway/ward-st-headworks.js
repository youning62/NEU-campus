// Ward Street Headworks (MWRA, 143 Ward St) — sewage headworks behind MassArt Tree House.
// Buff-brick 3-storey block (11.7 m, BPDA) with a ribbed-metal penthouse (15.9 m) and antenna mast; 1-storey
// buff-brick wings (4.7 / 5.6 m) with a metal fascia; odour-control enclosure (9.7 m) fed by an inclined duct
// from the 20.1 m exhaust stack (yellow-railed platform, caged ladder); NE service shed + generator enclosure.
// GEOMETRY IS AUTHORED IN BLENDER: assets/blender/fenway/ward-st-headworks.blend -> assets/glb/fenway/ward-st-headworks.glb
// (main.js swaps this module's meshes for the GLB). This module owns only logic: replaces, colliders, label.
// Generator script: .agent/ward-st-headworks/build.py (local, not committed). Spec + sources:
// research/buildings/ward-st-headworks/spec.md
import { fenwayKit, yawTo } from './_kit/index.js';

export const meta = {
  name: 'Ward Street Headworks',
  zh: '沃德街污水处理站',
  region: 'fenway',
  sources: [
    'osm:w29555018', 'bpda:BOS-DSEUJ-BOR3S-TA266', 'bpda:BOS-GK5L4-2FDGB-HVMPW', 'bpda:ortho-2023',
    'mapillary:2001125576692122', 'mapillary:493849868726258', 'mapillary:160511669329282',
    'mapillary:467139834498630', 'mapillary:187834779862865',
  ],
};
export const replaces = ['w29555018'];

// collider footprints (game x,z) — printed by the Blender generator, keep in step with it
const TALL = [[-621.2, 407.4], [-636.52, 422.62], [-629.4, 429.8], [-614.07, 414.57]];
const SW_WING = [[-624.01, 424.44], [-629.4, 429.8], [-615.2, 444.09], [-609.81, 438.73]];
const NE_WING = [[-612.07, 412.58], [-624.01, 424.44], [-609.81, 438.73], [-597.87, 426.87]];
const PENT = [[-629.15, 416.42], [-632.98, 420.23], [-628.75, 424.49], [-624.92, 420.68]];
const BOX = [[-606.47, 421.52], [-613.63, 428.64], [-608.07, 434.24], [-600.9, 427.12]];
const SHED = [[-616.02, 402.26], [-619.19, 405.41], [-604.74, 419.95], [-601.57, 416.8]];
const GEN = [[-620.03, 396.94], [-623.37, 400.25], [-619.42, 404.22], [-616.09, 400.91]];
const STACK = [-616.57, 418.52];
const OSM_RING = [[-615.3, 444.2], [-636.5, 422.6], [-621.2, 407.4], [-614.1, 414.6], [-612.0, 412.6], [-597.9, 426.9]];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  K.collide(TALL, 0, 11.7);
  K.collide(SW_WING, 0, 4.7);
  K.collide(NE_WING, 0, 5.6);
  K.collide(PENT, 11.2, 15.9);
  K.collide(BOX, 5.6, 9.7);
  K.collide(SHED, 0, 3.6);
  K.collide(GEN, 0, 3.6);
  const r = 0.9, n = 12, stack = [];
  for (let i = 0; i < n; i++) stack.push([STACK[0] + r * Math.cos((i / n) * Math.PI * 2), STACK[1] + r * Math.sin((i / n) * Math.PI * 2)]);
  K.collide(stack, 5.6, 20.1);
  // teleport: Ward Street Lot service road, facing the personnel door on the NW facade
  const door = [-625.1, 411.28], tp = [-631.44, 404.89];
  K.label({ name: meta.name, zh: meta.zh, poly: OSM_RING, x: -617, z: 424,
    teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], door[0], door[1]) } });
}
