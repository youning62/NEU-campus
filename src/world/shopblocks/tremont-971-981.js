// Tremont St 971–981 (north-west side, Davenport St -> Benton St): one 4-storey red-brick commercial row
// (ground-floor storefronts under a continuous dark-green fascia, 3 upper floors of 1/1 sash windows with cream
// "eyebrow" lintels, cream quoins at both corners, dark bracketed metal cornice), six OSM buildings r15643910–15.
// Geometry lives in Blender: assets/blender/shopblocks/tremont-971-981.blend -> assets/glb/shopblocks/tremont-971-981.glb
// (built headless by .agent/tremont-971-981/build_blend.py). This module keeps only logic: replaces, claimed POIs,
// colliders and labels. No JS fallback meshes (Blender-native), so ?noglb shows nothing here.
// Shops as photographed 2026-11 (Mapillary; see research/buildings/tremont-971-981/spec.md), SW -> NE:
//  - 981 Subway (OSM) — fascia sign on Tremont + Benton St, corner door.
//  - 979 two residential doors; 977 vacant (papered windows, red oval plaque); 975 shopfront (no sign);
//    973 shop with red/white posters (white fascia board, lettering not legible);
//  - 971 corner: liquor & convenience store ("LIQUORS" boards on Tremont and Davenport St). In 2017 this was
//    Papa John's (Mapillary 2017-10) -> Papa John's closed; the label goes to the liquor store. OSM "Quick Pick"
//    (convenience) is kept as the name of that corner store (its OSM point sits on the 971/973 line).
import { label } from '../b/columbus/_kit/index.js';

export const meta = {
  name: 'Tremont St 971–981 shops', zh: '特里蒙特街971–981号商铺', region: 'columbus',
  sources: [
    'mapillary:4676428982615861', 'mapillary:1968256837465269', 'mapillary:880253375864870', 'mapillary:1948373422810822',
    'mapillary:3331556707037098', 'mapillary:181088273872473', 'mapillary:1475627984531800', 'mapillary:1476653031267157',
    'mapillary:4420644941298658', 'mapillary:958742946967560', 'mapillary:1646943258826754', 'mapillary:2222067578741054',
    'mapillary:794626344507228', 'mapillary:1123518586991007',
    'bpda:BOS-N7CFN-TFZZF-J5TNC (roof 14.0 m, front 14.5 m, headhouse 16.1 m)', 'bpda:ortho-2023',
  ],
};
export const replaces = ['r15643915', 'r15643914', 'r15643913', 'r15643912', 'r15643911', 'r15643910'];
export const claimsPois = ["Papa John's", 'Quick Pick', 'Subway@401,280'];

// block frame (same as the bpy script): origin = 981 front corner at Benton St, s along Tremont, d outward (SE)
const A0 = [398.7, 284.2], S = [0.7725254, -0.6349838], D = [0.6349838, 0.7725254];
const P = (s, d) => [A0[0] + s * S[0] + d * D[0], A0[1] + s * S[1] + d * D[1]];
const POLY = [[44.45, -18.48], [36.52, -18.91], [36.44, -16.78], [31.87, -17.04], [31.58, -10.55], [27.3, -10.7], [27.59, -17.19],
  [17.74, -17.65], [17.32, -10.36], [13.32, -10.54], [13.56, -16.81], [8.99, -17.08], [9.06, -18.58], [0.99, -18.99],
  [0, 0], [43.62, 0]].map(([s, d]) => P(s, d));
const rect = (s0, s1, d0, d1) => [P(s0, d0), P(s1, d0), P(s1, d1), P(s0, d1)];
const yawTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));

export async function build(ctx) {
  ctx.colliders.addPolygon(POLY, 0, 14.5);
  ctx.colliders.addPolygon(rect(18.8, 23.6, -7.0, -4.3), 14.0, 16.1);       // stair headhouse

  // building label, viewpoint across Tremont St (Hammond St corner)
  const [vx, vz] = P(20, 27), [tx, tz] = P(22, 0);
  label(ctx, {
    name: 'Tremont St 971–981', osmName: 'Tremont St 971–981', zh: '特里蒙特街971–981号', poly: POLY, kind: 'landmark',
    teleport: { x: vx, z: vz, yaw: yawTo(vx, vz, tx, tz) },
  });
  // shop labels on the sidewalk in front of each store
  const shop = (name, zh, s) => {
    const [x, z] = P(s, 1.2), [px, pz] = P(s, 9), [qx, qz] = P(s, 0);
    ctx.labels.add({ kind: 'shop', name, zh, x, z, radius: 6, teleport: { x: px, z: pz, yaw: yawTo(px, pz, qx, qz) } });
  };
  shop('Subway', '赛百味', 4.2);
  shop('Liquors & Convenience', '酒类便利店', 40.0); // sign reads LIQUORS / CONVENIENCE; brand unverified
}
