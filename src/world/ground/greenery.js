// ground hook of the 'greenery' agent (brief research/dispatch/streetscape/greenery.md).
// patchData(data) runs BEFORE planGround: returns a shallow copy of data with stale OSM areas replaced by what the
// 2023 BPDA ortho shows (traced at 0.1-0.2 m/px, scratch .agent/greenery/rug_polys.json):
//  - 'Ruggles Station Improvements' (landuse=construction, 2 polygons) -> square lawn, lawn strip by the headhouse/garage,
//    concrete path between the lawns, lawn south of the bike path; plus a brick plaza and the asphalt drive along the
//    Orange Line, drawn as overlays in build() (an amenity=parking polygon would get stall lines; plazaArea loses to grass).
//  - '840 Columbus' (construction, the "sand patch" at Columbus/Ruggles) -> surface parking lot as in the ortho.
//  - 'Pike Residence Hall' (construction) -> surface parking lot as in the ortho.
//  - unnamed construction block at x 302..454, z -232..-77 (buildings + truck yard) -> dropped (base land shows).
// The Symphony Station Accessibility polygons stay: the ortho still shows work there.
import * as THREE from 'three';

const RUG_BIG = [[-61.6, 467.6], [-35.5, 438.8], [-32.6, 435.7], [-29.8, 433.6], [-26.1, 432.1], [-12.2, 427.2], [-6.7, 424.5], [-4.6, 422.9], [0, 419.1], [3, 421], [2.5, 428], [12.5, 463.5], [6.7, 463.5], [2.5, 462.7], [-2.7, 462.1], [-6.8, 461.7], [-11.5, 461.7], [-18.4, 462.3], [-24.2, 463.4], [-32.3, 466.1], [-40.4, 469.2], [-48.8, 473.7], [-51.3, 475], [-53.5, 475.2]];
const RUG_EAST = [[0, 419.1], [3.8, 415.3], [27.3, 389.6], [37.4, 386.2], [65.2, 355.6], [67.8, 357.2], [28.2, 400.8], [25.9, 403.3], [34.5, 429.5], [29, 431.5], [22, 433], [20, 437], [23, 447], [20.5, 463], [15.8, 464.5], [5.5, 428], [3, 421]];
export const RUG_PLAZA = [[20, 437], [22, 433], [29, 431.5], [34.5, 429.5], [36, 431.3], [39, 433.2], [41.3, 433.1], [43.5, 430.8], [46.3, 433.9], [51.1, 439.1], [42.9, 446.4], [42.9, 450.5], [29.5, 462.1], [28.1, 464.3], [26.3, 469.4], [20.5, 463], [23, 447]];
export const RUG_DRIVE = [[-15.5, 400.5], [-8, 398], [3.8, 415.3], [0, 419.1], [-4.6, 422.9], [-6.7, 424.5], [-12.2, 427.2], [-26.1, 432.1], [-29.8, 433.6], [-32.6, 435.7], [-35.5, 438.8], [-61.6, 467.6], [-64.5, 466], [-67.5, 461.5], [-63.5, 457.8], [-27.4, 418], [-18.5, 404.8]];
const RUG_PATH = [[3.2, 422], [8.5, 445], [14, 465]];

const cx = (p) => p.reduce((s, q) => s + q[0], 0) / p.length;
const cz = (p) => p.reduce((s, q) => s + q[1], 0) / p.length;

export function patchData(data) {
  const areas = [];
  let n = 0;
  for (const a of data.areas) {
    if (a.k === 'landuse=construction') {
      const x = cx(a.p), z = cz(a.p);
      if (a.name === 'Ruggles Station Improvements') {
        n++;
        if (z > 469 || x < -40) areas.push({ ...a, k: 'landuse=grass', name: undefined }); // south lawn
        continue; // main polygon: replaced below
      }
      if (a.name === '840 Columbus' || a.name === 'Pike Residence Hall') { areas.push({ ...a, k: 'amenity=parking', name: undefined }); n++; continue; }
      if (!a.name && x > 300 && x < 460 && z > -235 && z < -75) { n++; continue; }
    }
    areas.push(a);
  }
  areas.push({ k: 'landuse=grass', p: RUG_BIG }, { k: 'landuse=grass', p: RUG_EAST });
  const roads = data.roads.concat([{ p: RUG_PATH, t: 'footway', w: 3, surf: 'concrete' }]);
  console.log(`[ground/greenery] patched ${n} stale construction areas`);
  return { ...data, areas, roads };
}

export async function build(ctx, plan, M, Y) {
  // brick plaza (Ruggles St side) + asphalt drive along the Orange Line, as flat overlays
  const flat = (poly, y, mat, name) => {
    const v = poly.map(([x, z]) => new THREE.Vector2(x, z));
    if (THREE.ShapeUtils.isClockWise(v)) v.reverse();
    const tris = THREE.ShapeUtils.triangulateShape(v, []);
    const pos = [], uv = [], nrm = [];
    for (const t of tris) for (const i of [t[0], t[2], t[1]]) { pos.push(v[i].x, y, v[i].y); uv.push(v[i].x, -v[i].y); nrm.push(0, 1, 0); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = name;
    m.matrixAutoUpdate = false; m.updateMatrix(); ctx.scene.add(m);
  };
  flat(RUG_DRIVE, Y.parking + 0.002, M.road, 'greenery-ruggles-drive');
  flat(RUG_PLAZA, Y.path, M.sidewalk, 'greenery-ruggles-plaza');
}
