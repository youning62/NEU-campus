// Tremont St east side 980–1012 (Lower Roxbury, opposite Roxse Homes): shop block + building fronts.
// Geometry is modelled in Blender (source of truth):
//   assets/blender/shopblocks/tremont-east-980-1012.blend -> assets/glb/shopblocks/tremont-east-980-1012.glb
//   (generated headless by .agent/tremont-east-980-1012/build_blend.py; see research/buildings/tremont-east-980-1012/spec.md).
// This module only provides meta, replaces/claimsPois, colliders and labels; main.js adds the GLB meshes.
// NE -> SW along the parking lot / Tremont St, as photographed in 2026-11 (Mapillary CC-BY-SA):
//  - 980 (w29738083): 3-storey brick, 11.1 m (BPDA), set back behind the trees.
//  - 988 (w830470853): 4-storey brick row house, brownstone ground storey, 4 narrow bays.
//  - 990 (w407834029): 3 brick storeys + slate mansard with 2 dormers; JayCutz Barbershop (not in OSM).
//  - 994–996 (w29611472): 4 storeys, segmental heads, dark storefront + red door.
//  - 998 (w407833902): 4 storeys, 15.5 m, brighter brick, arched doorway.
//  - 1002 (w29716534): 3 storeys, Ba Kala'O Kitchenette (black awning wrapping the corner).
//  - 1008–1012 (w813966377): 4 storeys 13.5 m, brick + grey panel centre bay; JF Barbershop, Whittier Health Pharmacy.
import { label } from '../b/columbus/_kit/index.js';

export const meta = {
  name: 'Tremont St 980–1012 (east side)', zh: '特里蒙特街980-1012号', region: 'columbus',
  sources: ['mapillary:1134824262767075', 'mapillary:4135182490109521', 'mapillary:3331556707037098', 'mapillary:1173020458627654',
    'mapillary:2195460685181952', 'mapillary:1008171859029596', 'mapillary:1820394755851266', 'mapillary:1438586071283278',
    'mapillary:1651290859703658', 'mapillary:1113157368195611', 'mapillary:1655996292591081', 'mapillary:1623090203195365',
    'mapillary:1869742300816141', 'mapillary:974568813357115', 'mapillary:1814661806509593', 'mapillary:1861418928186180',
    'mapillary:1008784495621837', 'mapillary:2652320628519264', 'mapillary:1910779783304253',
    'bpda:BOS-T4TLU-2E4Q1-VADQO', 'bpda:BOS-MNCV0-HDNS1-C0CWL', 'bpda:BOS-0DHGS-1ERHT-4YSL7', 'bpda:BOS-KMZUJ-AW970-6PZBN',
    'bpda:ortho-2023'],
};
export const claimsPois = ["Ba Kala'O Kitchenette"];
export const replaces = ['w29738083', 'w830470853', 'w407834029', 'w29611472', 'w407833902', 'w29716534', 'w813966377'];

// footprints (OSM, game x/z) and heights (BPDA; must match the .blend)
const B = {
  w29738083: { h: 11.07, p: [[423.2, 332.0], [413.4, 324.8], [418.8, 317.4], [428.6, 324.6]] },
  w830470853: { h: 13.8, p: [[423.7, 339.7], [417.9, 335.4], [407.5, 327.8], [411.0, 323.0], [413.4, 324.8], [423.2, 332.0], [427.2, 334.9]] },
  w407834029: { h: 14.5, p: [[403.5, 333.3], [407.5, 327.8], [417.9, 335.4], [413.9, 340.9]] },
  w29611472: { h: 14.5, p: [[400.1, 337.9], [403.5, 333.3], [413.9, 340.9], [419.8, 345.3], [416.4, 349.9], [413.7, 347.9]] },
  w407833902: { h: 15.5, p: [[413.7, 347.9], [409.3, 354.0], [395.7, 344.0], [400.1, 337.9]] },
  w29716534: { h: 10.0, p: [[383.3, 340.0], [375.7, 330.2], [382.1, 325.3], [387.8, 332.9]] },
  w813966377: { h: 13.5, p: [[358.1, 343.1], [375.7, 330.2], [383.3, 340.0], [378.0, 347.0], [374.8, 351.9], [373.9, 355.5], [373.8, 357.7], [374.0, 360.4], [371.8, 362.3]] },
};

export async function build(ctx) {
  for (const id of replaces) ctx.colliders.addPolygon(B[id].p, 0, B[id].h);
  // awnings / sign boxes stick out ~1 m but stay above head height: no colliders needed

  // block label (the whole row) + per-shop labels with street-level teleports
  label(ctx, { name: 'Tremont St 980–1012', zh: '特里蒙特街980-1012号沿街商铺',
    x: 396, z: 334, kind: 'landmark', priority: 1, teleport: { x: 381.5, z: 311.5, yaw: yawTo(381.5, 311.5, 400, 338) } });
  const shop = (name, zh, x, z, vx, vz) => ctx.labels.add({ kind: 'shop', name, zh, x, z, radius: 6, teleport: { x: vx, z: vz, yaw: yawTo(vx, vz, x, z) } });
  shop("Ba Kala'O Kitchenette", '巴卡拉奥小厨', 379.6, 326.3, 372.0, 320.5);
  shop('JayCutz Barbershop', '杰伊理发店', 405.0, 330.0, 398.0, 324.0);
  shop('JF Barbershop', 'JF理发店', 371.5, 332.0, 366.5, 325.5);
  shop('Whittier Health Pharmacy', '惠蒂尔健康药房', 366.5, 337.0, 361.5, 330.5);
}

/** yaw (game convention: 0 = looking north/-z, 90 = west) from viewpoint (vx,vz) towards (x,z) */
function yawTo(vx, vz, x, z) { return Math.atan2(-(x - vx), -(z - vz)); }
