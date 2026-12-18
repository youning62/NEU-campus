// World module registry. Order matters: later modules can rely on earlier ones.
// Each module: `export const replaces = [...]` (optional; OSM building ids like "w123" or exact names
// that the generic extruder must skip) and `export async function build(ctx)`.
import * as ground from './ground.js';
import * as buildings from './buildings.js';
import * as skyline from './skyline.js';
import * as greenline from './greenline.js';
import * as campusCore from './landmarks/campusCore.js';
import * as campusSouth from './landmarks/campusSouth.js';
import * as campusNorth from './landmarks/campusNorth.js';
import * as shops from './shops.js';
import * as streetscape from './streetscape.js';
import * as life from './life.js';

export const MODULES = [
  { name: 'ground', mod: ground },
  { name: 'buildings', mod: buildings },
  { name: 'skyline', mod: skyline },
  { name: 'greenline', mod: greenline },
  { name: 'campusCore', mod: campusCore },
  { name: 'campusSouth', mod: campusSouth },
  { name: 'campusNorth', mod: campusNorth },
  { name: 'shops', mod: shops },
  { name: 'streetscape', mod: streetscape },
  { name: 'life', mod: life },
];
