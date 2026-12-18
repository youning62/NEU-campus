// Site: rhino courtyard (paving, pebble bed, bamboo) with "Bessie" (Katharine Lane Weems' bronze Indian
// rhinoceros, OSM artwork POI at (-634.1, 132.4) = local a 1.8 / d 32.9), arborvitae row + hedges at the
// Evans Way / Louis Prang corner (Mapillary 1422979500904146, 2004166980562261, 1508847357777815).
import { W } from './geo.js';
import { rng } from '../../../../core/util.js';

const CU = 'smfaCopper', ST = 'smfaStone', HG = 'hedge', DK = 'dark';

export function buildSite(G) {
  // courtyard paving (a 0..17.7, d 19.8..36.5), open to Evans Way
  G.flat(ST, [[0, 19.8], [15.0, 19.8], [15.0, 36.5], [0, 36.5]], 0.04);
  G.flat(ST, [[15.0, 19.8], [17.7, 19.8], [17.7, 25.2], [15.0, 25.2]], 0.04);
  G.flat(ST, [[15.0, 31.8], [17.7, 31.8], [17.7, 36.5], [15.0, 36.5]], 0.04);
  // pebble bed + plinth + rhino
  G.blk(DK, 0.6, 7.4, 29.6, 35.4, 0.0, 0.08);
  G.blk(CU, 1.3, 5.3, 31.6, 33.5, 0.08, 0.3);
  rhino(G, 3.3, 32.55, 0.3);
  // bamboo screen along the Louis Prang wing wall
  const r = rng(321);
  for (let a = 0.8; a < 14.5; a += 0.9) {
    const h = 3.0 + r() * 1.3;
    G.blk(HG, a - 0.4, a + 0.45, 35.5, 36.45, 0.04, h);
  }
  // arborvitae row in front of the studio end + low hedges wrapping the corner
  for (let d = 45.6; d < 55.4; d += 1.25) {
    const [x, z] = W(-1.25, d), hh = 4.4 + r() * 1.2;
    G.B.lathe(HG, x, z, [[0.12, 0], [0.62, 0.5], [0.58, hh * 0.45], [0.38, hh * 0.8], [0.0, hh]], 8);
  }
  G.blk(HG, -2.4, -0.25, 44.0, 57.8, 0.0, 0.95);
  G.blk(HG, -0.25, 9.0, 55.85, 57.8, 0.0, 0.95);
  G.blk(HG, -2.4, -0.3, 37.0, 43.5, 0.0, 0.7);
}

/** Bessie: bronze Indian rhinoceros ~3 m long, head toward Evans Way (-a) */
function rhino(G, a, d, y) {
  const m = CU;
  G.ellipsoid(m, a, d, y + 1.05, 1.25, 0.62, 0.66, 12, 8);          // body
  G.ellipsoid(m, a + 0.75, d, y + 1.08, 0.6, 0.6, 0.62, 10, 7);     // rump
  G.ellipsoid(m, a - 0.95, d, y + 1.15, 0.55, 0.58, 0.6, 10, 7);    // shoulders / armour fold
  G.ellipsoid(m, a - 1.55, d, y + 1.0, 0.42, 0.36, 0.33, 10, 7);    // neck
  G.ellipsoid(m, a - 2.0, d, y + 0.82, 0.48, 0.3, 0.27, 10, 7);     // head
  G.ellipsoid(m, a - 2.42, d, y + 0.66, 0.16, 0.16, 0.17, 8, 5);    // muzzle
  // horn + ears
  const [hx, hz] = W(a - 2.32, d);
  G.B.lathe(m, hx, hz, [[0.1, y + 0.85], [0.07, y + 1.05], [0.0, y + 1.25]], 6);
  for (const s of [-1, 1]) { const [ex, ez] = W(a - 1.72, d + s * 0.2); G.B.lathe(m, ex, ez, [[0.06, y + 1.2], [0.05, y + 1.38], [0.0, y + 1.45]], 5); }
  // legs
  for (const [da, dd] of [[-0.85, -0.38], [-0.85, 0.38], [0.85, -0.38], [0.85, 0.38]]) {
    const [lx, lz] = W(a + da, d + dd);
    G.B.lathe(m, lx, lz, [[0.24, y], [0.22, y + 0.1], [0.2, y + 0.55], [0.26, y + 0.85], [0.0, y + 0.86]], 8);
  }
  // tail
  G.blk(m, a + 1.62, a + 1.72, d - 0.04, d + 0.04, y + 0.75, y + 1.2);
}
