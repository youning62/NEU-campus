// Kariotis Hall (55 Forsyth St, NU School of Law) — westvillage region. See research/buildings/kariotis-hall/spec.md.
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/kariotis-hall.blend -> assets/glb/westvillage/kariotis-hall.glb
// (generated headless by research/buildings/kariotis-hall/facades.py from facade-*.json). Plan = circle (R 14.7 m) cut by a straight
// SW chord facing the brick plaza at the north end of Leon St: rusticated cast-stone base, red brick with cast-stone bands
// and cornice, a cantilevered drum bay with white-gridded ribbon windows, a cast-stone entrance bay with canopy and a
// low glazed stair tower at the west corner, toothed quoins at the SE corner. This module owns logic only: colliders,
// label, and a plain massing as the ?noglb fallback.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Kariotis Hall', zh: '卡里奥蒂斯楼', region: 'westvillage',
  sources: [
    'mapillary:1691654485938371', 'mapillary:1727101782260859', 'mapillary:1492392956190587', 'mapillary:1731766615201008',
    'mapillary:912686546179229',
    'bpda:BOS-VQO95-XD3TG-HYTLC', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
    'osm:w181027881 (addr 55 Forsyth St)',
  ],
};
export const replaces = ['w181027881'];

const TOP = 15.0;                                   // cast-stone cornice top (BPDA roof 14.5, parapets 15.0)
const C = [-140.28, 133.76], R = 14.71;             // plan circle (fitted to the OSM arc, all vertices within 0.35 m)
const A = [-153.83, 128.04], B = [-127.31, 140.70]; // SW chord ends on the circle (Blender generator snaps the same way)
const TOWER = { u0: -1.2, u1: 2.4, off0: -2.0, off1: 0.3, h: 10.5 };   // glazed stair tower at the west corner
const DRUM = { u: 8.8, inset: 1.1, r: 3.6, z0: 6.8 };                   // cantilevered bay (storeys 3-4)

export async function build(ctx) {
  const K = getKit(ctx);
  const fp = K.footprint('w181027881');
  if (!fp) return;
  // plan polygon: chord A->B then the arc back to A (game coords, z south)
  const thB = Math.atan2(B[1] - C[1], B[0] - C[0]), thA = Math.atan2(A[1] - C[1], A[0] - C[0]);
  let sweep = thA - thB; if (sweep > 0) sweep -= 2 * Math.PI;           // B -> north -> A runs clockwise in game x/z
  const poly = [A, B];
  const N = 40;
  for (let i = 1; i < N; i++) { const a = thB + sweep * i / N; poly.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }

  // ?noglb fallback only (the GLB replaces these meshes): plain massing on the plan polygon
  const kit = new Kit(ctx, { seed: 'kariotis-hall' });
  kit.building(poly, {
    height: TOP, collider: false,
    specs: { default: { wall: { color: '#9a5543', material: 'brick' }, base: { h: 3.3, color: '#cdbfa6', depth: 0.06 },
      floors: 4, ground_h: 3.6, floor_h: 3.5, window: { w: 1.5, sill: 0.9, head: 2.3, type: 'punched', frame: '#e6e6e0', glass: '#4e5f70' },
      bays: { width: 5.0 }, cornice: { h: 1.4, depth: 0.08 } } },
    roof: { color: '#8e8e88' },
  });
  const meshes = kit.flush();

  // colliders: plan polygon, glazed stair tower, drum (cantilevered from 6.8 m, so only above head height)
  ctx.colliders.addPolygon(poly, 0, TOP);
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L;
  const nx = -tz, nz = tx;                          // outward (SW) normal of the chord in game x/z
  const P = (u, o) => [A[0] + tx * u + nx * o, A[1] + tz * u + nz * o];
  const rot = Math.atan2(nx, nz);                   // addBox: w along the chord, d along the normal
  {
    const [x, z] = P((TOWER.u0 + TOWER.u1) / 2, (TOWER.off0 + TOWER.off1) / 2);
    ctx.colliders.addBox(x, z, TOWER.u1 - TOWER.u0, TOWER.off1 - TOWER.off0, rot, 0, TOWER.h);
  }
  {
    const dp = [];
    const a = Math.acos(DRUM.inset / DRUM.r), ph = Math.atan2(nz, nx), [cx, cz] = P(DRUM.u, -DRUM.inset);
    for (let i = 0; i <= 10; i++) { const t = ph - a + 2 * a * i / 10; dp.push([cx + DRUM.r * Math.cos(t), cz + DRUM.r * Math.sin(t)]); }
    ctx.colliders.addPolygon(dp, DRUM.z0, TOP);
  }

  K.label({ name: 'Kariotis Hall', zh: '卡里奥蒂斯楼', poly, teleport: { x: -136.5, z: 156.0, yaw: 8 } });
  console.log('[b/westvillage/kariotis-hall]', 'fallback draw calls', meshes.length, '(GLB replaces them)');
}
