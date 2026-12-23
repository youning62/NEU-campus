// 780 Columbus Avenue (NEU residence hall, 2002) — Columbus Ave between Cunard St and St Cyprians Pl. Region `columbus`.
// GEOMETRY LIVES IN BLENDER: assets/blender/columbus/columbus-780.blend -> assets/glb/columbus/columbus-780.glb, built by the
// re-runnable headless script research/buildings/columbus-780/facades.py (measurements + sources: spec.md there).
// This module only provides the collider, the label and `replaces`.
import { label } from './_kit/index.js';

export const meta = {
  name: '780 Columbus Avenue',
  zh: '哥伦布大道780号宿舍',
  region: 'columbus',
  sources: [
    'mapillary:1156530107064964', 'mapillary:1676309300775471', 'mapillary:1820791735786569', 'mapillary:1861279981557946',
    'mapillary:152870510127228', 'mapillary:327637648785976', 'mapillary:1829431901610016', 'mapillary:4058471400872181',
    'mapillary:1010059852122134', 'mapillary:1195442339819808',
    'bpda:BOS-EI3Z3-FU70B-3SPNU', 'bpda:ortho-2023',
  ],
};
export const replaces = ['r15644103'];

const POLY = [[203.6, 344.8], [218.0, 334.2], [208.4, 321.1], [178.2, 343.2], [187.8, 356.3]];

export async function build(ctx) {
  ctx.colliders.addPolygon(POLY, 0, 22.0);
  label(ctx, {
    name: '780 Columbus Avenue', osmName: '780 Columbus Avenue', zh: meta.zh, poly: POLY, kind: 'landmark',
    teleport: { x: 180.3, z: 315.5, yaw: Math.atan2(-(199 - 180.3), -(340 - 315.5)) },
  });
}
