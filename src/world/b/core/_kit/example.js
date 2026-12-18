// EXAMPLE ONLY (not an entry): shows the kit API on a fake building. Copy patterns, not this file.
import { Kit, bays, floors, PAL } from './index.js';
export const meta = { name: 'kit selftest', region: 'core' };
export const replaces = [];
export async function build(ctx) {
  const K = new Kit(ctx, 'selftest');
  const wall = K.brick(PAL.neuBuff, { mortar: PAL.neuBuffMortar });
  const lime = K.stone(PAL.neuLimestone);
  const steel = K.metal(PAL.steelFrame);
  const poly = [[40, -120], [80, -120], [80, -100], [40, -100]];
  const m = K.mass(poly, { y1: 18, wall });
  m.zone(0, 1.5, lime);
  const i = m.edgeNear(60, -100);
  const F = m.F[i];
  for (const [s, w] of bays(9, 2.4, 4.0, { mid: F.L / 2 })) m.strip(i, s - w / 2, s + w / 2, 1.5, 15.5, [[2, 5, 'steel3x5'], [5.6, 8.6, 'steel3x4'], [9.2, 12.2, 'steel3x4'], [12.8, 15.3, 'steel3x3']], { spandrel: steel, depth: 0.3 });
  m.door(m.edgeNear(60, -120), 20, 3, 3, { type: 'door2', surround: { mat: lime }, steps: { n: 3, mat: lime }, sign: { text: 'TEST HALL', h: 0.4, color: '#333' }, y: 0.5 });
  m.band(15.6, 16.0, 0.08, lime);
  m.cornice(17.4, [[0.2, 0.05], [0.3, 0.15]], lime);
  m.roof({ parapet: 0.8, coping: { mat: lime } });
  K.sign(F, F.L / 2, 16.7, 'NORTHEASTERN UNIVERSITY', { h: 0.55, color: '#3a3a3a', font: 'Georgia, serif', weight: 'normal', spacing: 0.25 });
  K.collide();
  K.finish();
}
