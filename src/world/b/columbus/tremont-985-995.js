// Tremont St 985–999 (west side, Burke St → Benton St) + Columbus Ave 748–752.
// Geometry lives in Blender: assets/blender/columbus/tremont-985-995.blend -> assets/glb/columbus/tremont-985-995.glb
// (built headless by .agent/tremont-985-995/build_blend.py). This module keeps only logic: replaces, colliders,
// walkable stoops and labels. No JS fallback meshes (the building is Blender-native), so ?noglb shows nothing here.
import { label } from './_kit/index.js';

export const meta = {
  name: 'Tremont St 985–999 rowhouses & Columbus Ave 748–752',
  zh: '特里蒙特街985–999号联排公寓及哥伦布大道748–752号',
  region: 'columbus',
  sources: [
    'mapillary:1961830058123473', 'mapillary:1173020458627654', 'mapillary:1968256837465269', 'mapillary:1113157368195611',
    'mapillary:217563749738047', 'mapillary:1847596898751127', 'mapillary:1121960011542779', 'mapillary:1681755910310327',
    'mapillary:1149016611397637', 'mapillary:1401443315404809', 'mapillary:1109981375144626', 'mapillary:4752248721670961',
    'mapillary:1038977469208250',
    'bpda:BOS-OY6WW-75ZT7-BE5CK + BOS-YHMLE-X1WHL-0AYE3', 'bpda:ortho-2023',
  ],
};
export const replaces = ['w29942163', 'w29739508', 'w405513085', 'w405512918'];
export const claimsPois = [];

// local frames (same as the bpy script): s along the street front, d outward (toward the street)
const frame = (o, s, d) => ({ xz: (u, v) => [o[0] + u * s[0] + v * d[0], o[1] + u * s[1] + v * d[1]], s, d });
const T = frame([358.5, 311.5], [0.80783, -0.58942], [0.58942, 0.80783]);       // Tremont front, u from Burke end
const C = frame([280.1, 261.9], [-0.80196, 0.59738], [-0.59738, -0.80196]);     // Columbus front, u from Lightview

const TREMONT = [[355.3, 315.1], [351.9, 310.4], [352.5, 309.9], [347.4, 302.9], [353.3, 298.6], [354.0, 299.5], [360.7, 294.6],
  [359.9, 293.6], [362.6, 291.6], [363.3, 292.7], [369.9, 288.0], [369.1, 286.9], [371.9, 284.8], [372.7, 285.9], [375.6, 283.8],
  [374.9, 282.9], [380.8, 278.6], [386.0, 285.7], [386.8, 285.2], [390.1, 289.8], [386.1, 292.7], [385.5, 291.8], [358.5, 311.5], [359.1, 312.4]];
const COL = {
  748: [[289.7, 274.8], [281.9, 280.6], [272.3, 267.7], [280.1, 261.9]],
  750: [[281.9, 280.6], [276.0, 285.0], [266.4, 272.1], [272.3, 267.7]],
  752: [[276.0, 285.0], [270.1, 289.4], [260.5, 276.5], [266.4, 272.1]],
};
const rect = (F, u0, u1, v0, v1) => [F.xz(u0, v0), F.xz(u1, v0), F.xz(u1, v1), F.xz(u0, v1)];

export async function build(ctx) {
  // colliders: brick mass + mansard (13.3 m), corner towers (14.4 m), Columbus row (11.7 m), bays and bows
  ctx.colliders.addPolygon(TREMONT, 0, 13.3);
  ctx.colliders.addPolygon(rect(T, -4.7, 0, -4.8, 1.05), 0, 14.4);
  ctx.colliders.addPolygon(rect(T, 33.42, 38.35, -4.6, 1.1), 0, 14.4);
  for (const [a, b] of [[2.6, 6.1], [7.1, 10.3], [14.3, 17.5], [18.6, 22.1], [26.3, 30.0]]) ctx.colliders.addPolygon(rect(T, a, b, 0, 0.5), 0.45, 12.5);
  for (const k of ['748', '750', '752']) ctx.colliders.addPolygon(COL[k], 0, 11.7);
  ctx.colliders.addPolygon(rect(C, 9.3, 13.0, 0, 0.85), 3.95, 11.7);                     // 750 bow (floors 2-3)
  ctx.colliders.addPolygon(rect(C, 21.4, 24.75, -3.0, 0.3), 0, 11.7);                    // 752 round corner bay
  ctx.colliders.addPolygon(rect({ ...C, xz: (u, v) => C.xz(24.44 + v, u) }, -10.4, -7.3, 0, 0.7), 0, 11.7); // Coventry canted bay

  // walkable stoops: Tremont entrances (3 risers to 0.6 m), Columbus arched entries (6 risers to 1.35 m)
  const ramp = (F, u0, u1, run, h) => {
    const poly = rect(F, u0, u1, 0, run);
    const [ox, oz] = F.xz(0, 0);
    ctx.walkable.addFn(poly, (x, z) => {
      const d = (x - ox) * F.d[0] + (z - oz) * F.d[1];
      return Math.max(0, Math.min(h, h * (1 - d / run) + h / 6));
    });
  };
  for (const [a, b] of [[11.45, 13.15], [23.3, 25.0], [30.85, 32.55]]) ramp(T, a - 0.25, b + 0.25, 0.96, 0.6);
  for (const [a, b] of [[0.75, 2.05], [15.85, 17.55]]) ramp(C, a - 0.35, b + 0.35, 1.8, 1.35);

  const yawTo = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
  label(ctx, {
    name: 'Tremont St 985–999 rowhouses', zh: '特里蒙特街985–999号联排公寓', poly: TREMONT, kind: 'landmark',
    teleport: { x: 383.0, z: 318.5, yaw: yawTo(383.0, 318.5, 371, 301) },
  });
  label(ctx, {
    name: 'Columbus Ave 748–752', zh: '哥伦布大道748–752号', poly: [...COL['748'].slice(0, 1), ...COL['752'].slice(1, 3), COL['748'][3]], kind: 'landmark',
    teleport: { x: 261.8, z: 247.2, yaw: yawTo(261.8, 247.2, 272, 274) },
  });
}
