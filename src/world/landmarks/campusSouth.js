// campusSouth — NEU west & south campus, hand-modeled: ISEC + bridge, EXP, garages, SquashBusters,
// Leon St / Forsyth St halls, Behrakis, Ryder, Shillman, Marino, Cabot, Barletta, School of Law,
// West Village A–H, Willis, International Village, Davenport Commons, Lightview, 780 Columbus, etc.
// Helpers live in src/world/campusSouth/.
import { createKit } from '../campusSouth/kit.js';
import { defineMaterials } from '../campusSouth/materials.js';
import { createSigns } from '../campusSouth/signs.js';
import { buildISEC, buildBridge, buildEXP, buildGarages } from '../campusSouth/isec.js';
import { buildWestVillage } from '../campusSouth/westVillage.js';
import { buildHuntington } from '../campusSouth/huntington.js';
import { buildSouthEnd } from '../campusSouth/southEnd.js';
import { buildLandscape } from '../campusSouth/landscape.js';

export const replaces = [
  // ISEC + lab block part, EXP, garages, SquashBusters
  'w604056696', 'w694280336', 'w997766227', 'w29554852', 'w301680529', 'w181014014',
  // West Village A–H (+ H parts), WV garage, Willis, Behrakis, Ryder, Shillman, Leon St halls
  'r11777452', 'r11777451', 'w29842451', 'w29621703', 'w29611936', 'w240326472', 'w87905237', 'w87905235',
  'w1008206602', 'w1008206603', 'w1008206604', 'w181031026', 'w29860318', 'w240326471', 'w240326474', 'w29574944',
  'w88149479', 'w88149480', 'w88149478', 'w29650860', 'w29650865',
  // Huntington / Forsyth: Marino, Cabot, Barletta, Knowles, Dockser, Kariotis, Stearns, Cargill, 407, Burstein, Rubenstein
  'w29871354', 'w29572600', 'w181029628', 'w29738909', 'w181027879', 'w181027881', 'w181027880', 'w181027878',
  'w29615859', 'w29742597', 'r64073',
  // International Village (+parts), Davenport Commons, Lightview (+parts), 780 Columbus, Renaissance Park, 716 Columbus
  'w181005838', 'w485216232', 'w485216234', 'w694277702', 'w694277703', 'w694277894',
  'w29624725', 'r63926', 'w29714352', 'w665636671', 'w694282102', 'w694282103', 'w830162726',
  'r15644103', 'w29554005', 'w29650867',
];

export async function build(ctx) {
  const byId = new Map(ctx.data.buildings.map((b) => [b.id, b]));
  const K = createKit(ctx);
  defineMaterials(K);
  const S = createSigns(ctx);
  const steps = [
    ['ISEC', () => buildISEC(K, ctx, byId, S)],
    ['bridge', () => buildBridge(K, ctx, S)],
    ['EXP', () => buildEXP(K, ctx, byId, S)],
    ['garages', () => buildGarages(K, ctx, byId, S)],
    ['westVillage', () => buildWestVillage(K, ctx, byId, S)],
    ['huntington', () => buildHuntington(K, ctx, byId, S)],
    ['southEnd', () => buildSouthEnd(K, ctx, byId, S)],
    ['landscape', () => buildLandscape(K, ctx, byId)],
  ];
  for (const [name, fn] of steps) {
    try { fn(); } catch (e) { console.error('[campusSouth] ' + name, e); }
  }
  K.flush(ctx.scene);
  S.build(ctx.scene);
}
