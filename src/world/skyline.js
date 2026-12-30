// Boston skyline: far buildings (Back Bay, Downtown) + hand-modelled signature towers, haze & night lights.
import * as THREE from 'three';
import data from '../data/osm.json';
import { buildFar } from './skyline/generic.js';
import { hookTime } from './skyline/materials.js';
import { buildNightLights } from './skyline/lights.js';
import { buildTowers, TOWER_REPLACES } from './skyline/towers.js';
import { buildCSPlaza, CS_REPLACES } from './skyline/csplaza.js';

export const replaces = [
  ...TOWER_REPLACES,
  ...CS_REPLACES,
  // all far buildings are rendered by this module (generic extruder must skip them)
  ...data.buildings.filter((b) => b.far).map((b) => b.id),
];

export async function build(ctx) {
  const root = new THREE.Group();
  root.name = 'skyline';
  ctx.scene.add(root);
  hookTime(ctx);
  const towers = buildTowers(ctx, root);
  await buildCSPlaza(ctx, root);
  // far generic: everything far that the hand-modelled towers do not cover
  const far = buildFar(ctx, root, { skip: new Set(TOWER_REPLACES) });
  buildNightLights(ctx, root, [...far.lights, ...towers.lights]);
}
