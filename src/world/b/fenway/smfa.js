// SMFA at Tufts — School of the Museum of Fine Arts, 230 The Fenway (OSM w29650850; BPDA BOS-MLCJS-3WZ0V-XP0M2).
// Three parts on one orthogonal outline (local frame a/d: _smfa/geo.js):
//   * 1927 school building along Museum Road (a 0..58.5, d 0..19.8): pavilion / arcade / pavilion, copper hips,
//     Fenway face of the NW pavilion with lettering, frieze inscription and the red door (_smfa/ne.js)
//   * connector with the big copper gable roof + glazed vestibule on the rhino courtyard, and the 1980s-90s
//     Louis Prang St wing with the copper-roofed glazed studio on Evans Way (_smfa/sw.js)
//   * rhino courtyard with "Bessie", arborvitae / hedges (_smfa/site.js)
// Spec + measurements + sources: research/buildings/smfa/spec.md.
import { fenwayKit, yawTo } from './_kit/index.js';
import { makeG, W, WP, O, T } from './_smfa/geo.js';
import { makeSmfaMaterials } from './_smfa/mats.js';
import { buildNE, NE } from './_smfa/ne.js';
import { buildSW, SW, CN } from './_smfa/sw.js';
import { buildSite } from './_smfa/site.js';

export const meta = {
  name: 'SMFA at Tufts — 230 The Fenway',
  zh: '塔夫茨大学波士顿美术馆学院',
  region: 'fenway',
  sources: [
    'osm:w29650850', 'bpda:BOS-MLCJS-3WZ0V-XP0M2', 'bpda:BOS-SK8M1-RJHHY-VPE2Y', 'bpda:ortho-2023',
    'commons:File:School of the Museum of Fine Arts - DSC00014.jpg',
    'commons:File:Rhinoceros Sculpture, School of the Museum of Fine Arts, Boston - DSC09370.jpg',
    'mapillary:468962214374037', 'mapillary:215886493381993', 'mapillary:309064250678780', 'mapillary:139315334902189',
    'mapillary:2335933980587768', 'mapillary:1440919404342357', 'mapillary:1508847357777815', 'mapillary:1979906782974412',
    'mapillary:1329438869277109', 'mapillary:29485233737752865', 'mapillary:1949670013073756', 'mapillary:1174478531803985',
    'mapillary:2004166980562261', 'mapillary:1422979500904146', 'mapillary:2581345412333875', 'mapillary:1178029670955295',
    'mapillary:1669555567989823', 'mapillary:2035270227170678', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29650850'];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  makeSmfaMaterials(K);
  const B = K.builder();
  const G = makeG(B);

  buildNE(G);
  buildSW(G);
  buildSite(G);

  K.flush(B, 'smfa', { maxDraws: 12, maxTris: 60000 });

  // ---------------------------------------------------------------- colliders
  const rect = (a0, a1, d0, d1) => WP([[a0, d0], [a1, d0], [a1, d1], [a0, d1]]);
  K.collide(rect(0, NE.a1, -NE.proj, NE.d1), 0, 18);
  K.collide(rect(CN.a0, CN.a1, CN.d0, CN.d1), 0, 14);
  K.collide(rect(15.0, CN.a0, 25.6, 31.4), 0, 5);
  K.collide(rect(SW.a0, SW.a1, SW.d0, SW.d1), 0, 17);
  K.collide(rect(1.0, 5.6, 31.5, 33.6), 0, 2.2);                 // Bessie on her plinth
  // Louis Prang stoop: landing 0.9 m + 5 steps descending east (walkable)
  ctx.walkable.addFn(rect(8.8, 12.7, SW.d1, SW.d1 + 1.5), (x, z) => {
    const a = (x - O[0]) * T[0] + (z - O[1]) * T[1];
    return a <= 11.2 ? 0.9 : Math.max(0, 0.9 - Math.ceil((a - 11.2) / 0.3) * 0.18);
  });

  // ---------------------------------------------------------------- label (teleport: Fenway / Museum Rd corner)
  const poly = WP([[0, -NE.proj], [NE.a1, -NE.proj], [NE.a1, SW.d1], [0, SW.d1]]);
  const tp = W(-17, -9), look = W(6, 8);
  K.label({ name: meta.name, zh: meta.zh, poly, teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], look[0], look[1]) } });
  const [bx, bz] = W(3.3, 32.55), tb = W(-6, 30);
  ctx.labels.add({ name: 'Bessie (rhinoceros sculpture)', zh: '犀牛雕塑“贝西”', x: bx, z: bz, kind: 'landmark', priority: 1, radius: 4,
    teleport: { x: tb[0], z: tb[1], yaw: yawTo(tb[0], tb[1], bx, bz) } });
}
