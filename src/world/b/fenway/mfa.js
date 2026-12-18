// Museum of Fine Arts, Boston (465 Huntington Ave) — the whole museum as one landmark module.
//   Huntington Ave front: Guy Lowell 1907-09, light grey Maine granite, 152 m: central temple-front pavilion
//     (4 fluted Ionic columns in antis, "MVSEVM OF FINE ARTS" frieze, pediment with anthemion acroteria,
//     3 bronze doors over a granite terrace with urn pedestals and ramps), 7-bay connecting wings, end pavilions
//     with pedimented two-column frontispieces and loggias; rotunda roof behind (BPDA apex 28.9 m).
//   Fenway front: Evans Wing 1915, 18 fluted Ionic columns between solid end blocks, central staircase.
//   East: Art of the Americas Wing (Foster + Partners 2010): granite cubes, glass pavilion, Shapiro Courtyard roof.
//   West: Linde Family Wing (I. M. Pei 1981): ashlar granite, glazed galleria vault, saw-tooth skylights.
//   Site: Dallin's "Appeal to the Great Spirit" (1909) on its pedestal, forecourt stonework, Calderwood Courtyard.
// Local frame (a along Huntington, d toward Huntington): _mfa/frame.js. Spec: research/buildings/mfa/spec.md.
import { fenwayKit, yawTo } from './_kit/index.js';
import { W, WP } from './_mfa/frame.js';
import { buildLowell, DIM } from './_mfa/lowell.js';
import { buildEvans, EV } from './_mfa/evans.js';
import { buildAmericas, buildPei } from './_mfa/modern.js';
import { buildSite } from './_mfa/site.js';
import { buildStatue } from './_mfa/statue.js';
import { makeSignAtlas } from './_mfa/atlas.js';
import { makeMfaMaterials } from './_mfa/mats.js';

export const meta = {
  name: 'Museum of Fine Arts',
  zh: '波士顿美术馆',
  region: 'fenway',
  sources: [
    'osm:r63938', 'bpda:BOS-3E07U-O3HT3-8U178', 'bpda:BOS-PH17J-IAH3T-N1LR7', 'bpda:ortho-2023',
    'commons:File:2018 Museum of Fine Arts Boston Huntington Avenue entrance.jpg',
    'commons:File:2018 Museum of Fine Arts Boston Huntington Avenue Facade from north.jpg',
    'commons:File:2018 Museum of Fine Arts Boston Huntington Avenue facade from east.jpg',
    'commons:File:2018 Museum of Fine Arts Boston Huntington Avenue facade from northeast.jpg',
    'commons:File:2010 MFA Boston Fenway.jpg',
    'mapillary:2692589914364351', 'mapillary:1934929417716894', 'mapillary:827763086510761', 'mapillary:1546739710656532',
    'mapillary:1151856823920531', 'mapillary:980821446058838', 'mapillary:157019683040829', 'mapillary:1130864866402279',
    'mapillary:2224351608482175', 'mapillary:1416965173553442', 'mapillary:1517260423558655', 'mapillary:2008864633232613',
    'mapillary:1357446765859107', 'mapillary:2254700491774019', 'mapillary:1179370711496246',
  ],
};
export const replaces = ['r63938'];

export async function build(ctx) {
  const K = fenwayKit(ctx);
  const B = K.builder();
  makeMfaMaterials(K);
  const env = { sign: makeSignAtlas(K) };
  const walk = {
    flat: (poly, y) => ctx.walkable.addFlat(WP(poly), y),
    fn: (poly, f) => ctx.walkable.addFn(WP(poly), f),
  };

  buildLowell(B, ctx, env);
  buildEvans(B, ctx, env, walk);
  buildAmericas(B, ctx);
  buildPei(B, ctx);
  buildSite(B, ctx, walk);
  const st = buildStatue(B, ctx, -0.1, 43.9, env);

  K.flush(B, 'mfa', { maxDraws: 12, maxTris: 150000 });

  // ---------------------------------------------------------------- colliders (modelled outline)
  const D = DIM, e = EV;
  const outline = [
    [-D.pavOut, D.frontD], [-D.pavFr, D.frontD], [-D.pavFr, D.frontiD], [-D.pavIn, D.frontiD], [-D.pavIn, 0],
    [-D.cpOut, 0], [-D.cpOut, D.cpOutD], [-D.cpIn, D.cpOutD], [-D.cpIn, D.cpInD], [D.cpIn, D.cpInD], [D.cpIn, D.cpOutD],
    [D.cpOut, D.cpOutD], [D.cpOut, 0], [D.pavIn, 0], [D.pavIn, D.frontiD], [D.pavFr, D.frontiD], [D.pavFr, D.frontD],
    [D.pavOut, D.frontD], [D.pavOut, 0], [50.3, 0], [50.3, -22.8], [95.5, -22.8], [95.5, -44.7], [87, -44.7], [87, -50.2],
    [95.5, -50.2], [95.5, -84.7], [87, -84.7], [87, -90.1], [95.5, -90.1], [95.5, -112.8], [74.4, -112.8], [74.4, -100.4],
    [e.a1, -100.4], [e.a1, e.front], [e.a1 - e.endW, e.front], [e.a1 - e.endW, e.wall], [e.a0 + e.endW, e.wall],
    [e.a0 + e.endW, e.front], [e.a0, e.front], [e.a0, -99.7], [-90.9, -99.7], [-90.9, -29.4], [-D.pavOut, -29.4],
  ];
  K.collide(WP(outline), 0, 30);

  // ---------------------------------------------------------------- labels
  const poly = WP(outline);
  const tp = W(-6, 30);
  K.label({ name: 'Museum of Fine Arts', zh: '波士顿美术馆', poly, teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], ...W(0, 3)) } });
  const ts = W(-4.5, 53);
  ctx.labels.add({ name: 'Appeal to the Great Spirit', zh: '《向大神灵祈求》雕像', x: st.x, z: st.z, kind: 'landmark', priority: 2, radius: 4,
    teleport: { x: ts[0], z: ts[1], yaw: yawTo(ts[0], ts[1], st.x, st.z) } });
}
