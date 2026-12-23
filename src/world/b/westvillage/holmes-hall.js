// Holmes Hall (39 Leon St) — westvillage region. See research/buildings/holmes-hall/spec.md.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/holmes-hall.blend -> assets/glb/westvillage/holmes-hall.glb
// (rebuilt headless by research/buildings/holmes-hall/facades.py, shared kit research/buildings/lake-hall/millkit.py). Red-brick mill block between Lake Hall
// (north) and Meserve Hall (south): raised basement + 5 storeys, Leon St face divided by buff-brick pilasters and
// toothed quoins into groups of narrow round-arched sash windows, buff top storey and parapet over a stone cornice,
// stone-framed entrance with steps at the south end. This module owns logic only: colliders, steps, label, and a
// plain OSM-footprint massing as the ?noglb fallback.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Holmes Hall', zh: '霍姆斯楼', region: 'westvillage',
  sources: [
    'mapillary:2540190233139770', 'mapillary:2940083876238658', 'mapillary:789255332016510', 'mapillary:1059635883819172',
    'mapillary:1144793548008706', 'mapillary:2056222921599488', 'mapillary:320000429522241',
    'commons:File:Leon Street in Boston, March 2020.jpg (Edward Orde, CC BY-SA 4.0)',
    'commons:File:Meserve Hall, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'bpda:BOS-ZXZ8N-35VYJ-S0ZB8', 'bpda:BOS-Y4TEM-ARX42-108SE', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
    'osm:w88149478 (addr 39 Leon St)',
  ],
};
export const replaces = ['w88149478'];

const TOP = 21.4;                                   // parapet coping (BPDA 21.4 on the Leon St elevation)
// entrance on the Leon St edge (a = (-142.4, 202.0) north end, b = (-143.6, 221.4)), must match facade-west.json
const EA = [-142.4, 202.0], EB = [-143.6, 221.4];
const ENTR = { u: 17.32, w: 1.4, sill: 0.6, steps: 3, riser: 0.2, tread: 0.3 };

export async function build(ctx) {
  const K = getKit(ctx);
  const fp = K.footprint('w88149478');
  if (!fp) return;
  // ?noglb fallback only (the GLB replaces these meshes): plain massing on the OSM footprint
  const kit = new Kit(ctx, { seed: 'holmes-hall' });
  kit.building(fp.p, {
    height: TOP, collider: false,
    specs: { default: { wall: { color: '#76503f', material: 'brick' }, base: { h: 1.4, color: '#b8b1a2', depth: 0.05 },
      floors: 5, ground_h: 4.95, floor_h: 3.55, window: { w: 0.8, sill: 0.55, head: 3.3, type: 'arched', frame: '#3b3532', glass: '#3f4d5a' },
      bays: { width: 1.12 }, cornice: { h: 0.5, depth: 0.3 }, parapet: { h: 1.75, coping: true } } },
    roof: { color: '#cfcfca' },
  });
  const meshes = kit.flush();

  // colliders: footprint (walls + parapet), entrance step block with its railings
  ctx.colliders.addPolygon(fp.p, 0, TOP);
  const L = Math.hypot(EB[0] - EA[0], EB[1] - EA[1]);
  const tx = (EB[0] - EA[0]) / L, tz = (EB[1] - EA[1]) / L;
  const nx = -tz, nz = tx;                          // outward (west) normal of the Leon St edge
  const P = (u, o) => [EA[0] + tx * u + nx * o, EA[1] + tz * u + nz * o];
  const rot = Math.atan2(nx, nz);
  const depth = ENTR.steps * ENTR.tread;
  for (const du of [-ENTR.w / 2 - 0.05, ENTR.w / 2 + 0.05]) {
    const [x, z] = P(ENTR.u + du, depth / 2); ctx.colliders.addBox(x, z, 0.06, depth, rot, 0, 1.5);
  }
  const hw = ENTR.w / 2 + 0.1;
  ctx.walkable.addFn([P(ENTR.u - hw, -0.6), P(ENTR.u + hw, -0.6), P(ENTR.u + hw, depth), P(ENTR.u - hw, depth)], (x, z) => {
    const o = (x - EA[0]) * nx + (z - EA[1]) * nz;
    if (o <= 0) return ENTR.sill;
    return ENTR.sill - ENTR.riser * Math.min(ENTR.steps - 1, Math.floor(o / ENTR.tread)) ;
  });

  K.label({ name: 'Holmes Hall', zh: '霍姆斯楼', poly: fp.p, teleport: { x: -153.5, z: 231.0, yaw: 335 } });
  console.log('[b/westvillage/holmes-hall]', 'fallback draw calls', meshes.length, '(GLB replaces them)');
}
