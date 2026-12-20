// Lane B interior & door registry.
// Each interior registers its build(ctx) function, bounds, and entrance/exit door pairs.

export const INTERIORS = [];
export const DOORS = [];

/**
 * Register a building interior and its entrance/exit doors.
 * @param {object} def
 * @param {string} def.id - slug e.g. 'snell-library'
 * @param {string} def.name - English name
 * @param {string} def.zh - Chinese name
 * @param {[number, number]} def.center - [x, z] world center for proximity culling
 * @param {number} [def.cullRadius=110] - distance in meters beyond which interior group is hidden
 * @param {number} [def.floorY=0] - ground floor y
 * @param {Array<{label:string, zh?:string, out:{x:number,y:number,z:number,yaw:number}, in:{x:number,y:number,z:number,yaw:number}, radius?:number}>} def.doors
 * @param {(ctx:any, group:THREE.Group)=>Promise<void>|void} def.build
 */
export function registerInterior(def) {
  INTERIORS.push(def);
  for (const d of def.doors || []) {
    DOORS.push({ ...d, interiorId: def.id, buildingName: def.name, buildingZh: def.zh });
  }
}
