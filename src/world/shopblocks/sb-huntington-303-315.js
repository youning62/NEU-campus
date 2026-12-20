// Huntington Ave 301–315 (north side) storefronts — shop block mounted on the accepted host shells (NOT edited):
//   313-315-huntington.js (w181033007), 309-311-huntington.js (w181033006), 303-307-huntington.js (w88160452),
//   huntington-gainsborough-corner.js (w88160866: Sal's infill + Huntington range A, #301).
// West -> east, as photographed in 2026-11 (Mapillary CC-BY-SA, see meta.sources / research/buildings/sb-huntington-303-315/spec.md):
//  - 315 Boston Shawarma: red box sign (brush script + shawarma cone), food posters, OPEN neon, AC unit over the door.
//  - "315 313" brown address box over the residential door (the door itself is kept clear).
//  - 313 Poké Station: red box sign with the round bowl logo, window decals, OPEN neon.
//  - 311 Boston Vape & Smoke (not in OSM -> added): black box sign, SMOKE SHOP / OPEN / TOBACCO window column.
//  - 309 Amelia's Cluck & Smash (OSM "Amelia's Taqueria" -> replaced): black box sign over the frieze, 4 goosenecks,
//    BREAKFAST / AMELIA'S WAY neon, food posters, two white A-frames.
//  - 303-307 centre: sprout (charcoal/green awning) + gyro·scope (blue awning), blue tile riser, planter, blue A-frames.
//  - 303-307 E-bay doorway: "PIZZA" transom sign (OSM Boston House of Pizza; label moved here from the W doorway).
//  - Sal's Barber Shop (corner infill): slate awning, OPEN neon, barber pole.
//  - #301 Huntington Wine & Spirits (range A1–A3): black awnings, paper signs, "SYMPHONY COMING SOON" posters, NOW LEASING.
//  - A4 "Fresh Pani…" panini shop (not in OSM -> added): slate-teal awning.
//  - Symphony Cleaners (OSM): gone (that frontage is the wine shop) -> claimed so the legacy shop disappears; nothing built.
import * as THREE from 'three';
import { M, Batch, Frame, nightHook } from '../b/north/_kit/index.js';
import { makeAtlas } from './_sb-huntington-303-315/atlas.js';

export const meta = {
  name: 'Huntington Ave 303–315 (north side) shops', zh: '亨廷顿大道303-315号商铺', region: 'north',
  sources: ['mapillary:1889999915507669', 'mapillary:1775504313540828', 'mapillary:2646988972431086', 'mapillary:1496008085735245',
    'mapillary:1872161410635178', 'mapillary:1671881564731355', 'mapillary:1583391730258030', 'mapillary:1685744503185508',
    'mapillary:1419854493673500', 'mapillary:1110117195342532', 'mapillary:1490961959845312', 'mapillary:2208182953435838',
    'mapillary:1736575904707384', 'mapillary:984148434769728', 'mapillary:2052587165306494'],
};
export const claimsPois = ['Poke Station', "Amelia's Taqueria", 'Boston House of Pizza', "Sal's Barber Shop", 'Huntington Wine & Spirits',
  'Symphony Cleaners', 'Boston Shawarma'];
export const replaces = [];

// ---------------------------------------------------------------- host frames (mirror the host modules; see spec.md)
const Y0 = 0.15;                                                       // sidewalk top
const A0 = [152.7, -150.2], T = [0.872, -0.490], N = [0.490, 0.872];  // 303-307 front frame (host refit)
const UV = (u, v) => [A0[0] + T[0] * u + N[0] * v, A0[1] + T[1] * u + N[1] * v];

export async function build(ctx) {
  const { R, mat: AT } = makeAtlas(THREE);
  const B = new Batch();
  const uvq = (r) => [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]];
  /** atlas quad on a wall plane w */
  const decal = (F, u0, u1, y0, y1, w, r) => B.quad(AT, '#fff', F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]], uvq(r));
  /** box sign: painted box + atlas face */
  const sign = (F, u0, u1, y0, y1, w0, w1, hex, r) => {
    B.box(M.smooth, hex, F, u0, u1, y0, y1, w0, w1, 'ftdlr');
    decal(F, u0 + 0.01, u1 - 0.01, y0 + 0.01, y1 - 0.01, w1 + 0.004, r);
  };
  /** tiled atlas region over a rectangle, cell size cw x ch (partial cells clip the UVs) */
  const tiled = (F, u0, u1, y0, y1, w, r, cw, ch) => {
    for (let u = u0; u < u1 - 1e-3; u += cw) for (let y = y0; y < y1 - 1e-3; y += ch) {
      const ue = Math.min(u + cw, u1), ye = Math.min(y + ch, y1);
      const fu = (ue - u) / cw, fy = (ye - y) / ch, rr = { u0: r.u0, v0: r.v0, u1: r.u0 + (r.u1 - r.u0) * fu, v1: r.v0 + (r.v1 - r.v0) * fy };
      decal(F, u, ue, y, ye, w, rr);
    }
  };
  const dquad = (mat, col, F, c) => { B.quad(mat, col, F, c); B.quad(mat, col, F, [c[0], c[3], c[2], c[1]]); };
  /** shed awning: wall top edge y=top at w0, front edge y=front at w0+d, vertical valance of height val */
  const awning = (F, u0, u1, o) => {
    const { top, w0 = 0.06, front, d, val, col, under, valCol = col, slopeR, valR, flapR } = o;
    const wf = w0 + d, yv = front - val;
    const slope = [[u0, front, wf], [u1, front, wf], [u1, top, w0], [u0, top, w0]];
    if (slopeR) B.quad(AT, '#fff', F, slope, uvq(slopeR)); else B.quad(M.smooth, col, F, slope);
    B.quad(M.smooth, under, F, [slope[0], slope[3], slope[2], slope[1]]);                       // underside
    const vf = [[u0, yv, wf], [u1, yv, wf], [u1, front, wf], [u0, front, wf]];
    if (valR) B.quad(AT, '#fff', F, vf, uvq(valR)); else B.quad(M.smooth, valCol, F, vf);
    B.quad(M.smooth, under, F, [[u1, yv, wf - 0.01], [u0, yv, wf - 0.01], [u0, front, wf - 0.01], [u1, front, wf - 0.01]]);
    for (const [u, s] of [[u0, -1], [u1, 1]]) {                                                  // side flaps
      const c = s < 0 ? [[u, yv, wf], [u, front, wf], [u, top, w0], [u, top - 0.3, w0]] : [[u, top - 0.3, w0], [u, top, w0], [u, front, wf], [u, yv, wf]];
      if (flapR) {
        B.quad(AT, '#fff', F, c, s < 0 ? [[flapR.u1, flapR.v0], [flapR.u1, flapR.v1], [flapR.u0, flapR.v1], [flapR.u0, flapR.v0]] : [[flapR.u0, flapR.v0], [flapR.u0, flapR.v1], [flapR.u1, flapR.v1], [flapR.u1, flapR.v0]]);
        B.quad(M.smooth, under, F, [c[0], c[3], c[2], c[1]]);
      } else dquad(M.smooth, valCol, F, c);
    }
    B.box(M.metal, '#202020', F, u0, u1, front - 0.03, front + 0.01, wf - 0.04, wf - 0.005, 'fd');   // front rail
  };
  /** sidewalk A-frame board parallel to the wall, centred at (u, wc); collider at (u, cw) (= GLB position) */
  const aframe = (F, u, wc, r, edge, cw = wc) => {
    const h = 0.95, s = 0.24, hw = 0.3;
    for (const k of [1, -1]) {
      B.quad(AT, '#fff', F, k > 0 ? [[u - hw, Y0, wc + s], [u + hw, Y0, wc + s], [u + hw, Y0 + h, wc], [u - hw, Y0 + h, wc]]
        : [[u + hw, Y0, wc - s], [u - hw, Y0, wc - s], [u - hw, Y0 + h, wc], [u + hw, Y0 + h, wc]], uvq(r));
      for (const e of [-hw, hw]) B.box(M.metal, edge, F, u + e - 0.02, u + e + 0.02, Y0, Y0 + h, wc + (k > 0 ? 0 : -s), wc + (k > 0 ? s : 0), 'flrt');
    }
    const [x, z] = F.xz(u, cw); ctx.colliders.addCircle(x, z, 0.35, 0, 1.1);
  };
  const yawTo = (F) => Math.atan2(F.nx, F.nz);         // teleport yaw looking at the facade (kit label() convention)
  const shopLabel = (name, zh, F, u, wf) => {
    const [x, z] = F.xz(u, wf + 1.0), [vx, vz] = F.xz(u, wf + 9.0);
    ctx.labels.add({ kind: 'shop', name, zh, x, z, radius: 6, teleport: { x: vx, z: vz, yaw: yawTo(F) } });
  };

  // ================================================================ 313-315 strip (shop plane w 2.0, fascia 2.95–4.0)
  const F15 = new Frame([119.9, -131.3], [138.9, -141.7]);
  {
    // Boston Shawarma (shop A)
    sign(F15, 0.3, 8.5, 2.98, 3.98, 2.03, 2.13, '#b3202b', R.shawarma);
    decal(F15, 0.7, 3.5, 0.72, 1.32, 1.93, R.foodA);
    decal(F15, 5.4, 8.15, 0.72, 1.32, 1.93, R.foodA);
    decal(F15, 6.3, 6.9, 2.2, 2.46, 1.93, R.openGreen);
    B.box(M.smooth, '#d9d7d0', F15, 4.4, 5.05, 2.45, 2.84, 1.8, 2.16, 'ftdlr');                 // window AC over the door
    B.box(M.smooth, '#8a8882', F15, 4.45, 5.0, 2.5, 2.79, 2.16, 2.165, 'f');
    shopLabel('Boston Shawarma', '波士顿沙威玛', F15, 4.4, 2.0);
    // "315 313" address box over the residential door
    sign(F15, 8.78, 9.72, 2.98, 3.98, 2.03, 2.2, '#5b3b30', R.addr313);
    // Poké Station (shop B)
    sign(F15, 9.95, 21.4, 2.98, 3.98, 2.03, 2.17, '#b51e2b', R.poke);
    for (const u of [10.9, 12.6, 19.9]) decal(F15, u - 0.28, u + 0.28, 1.9, 2.46, 1.93, R.pokeDecal);
    decal(F15, 10.4, 13.3, 0.72, 1.3, 1.93, R.foodB);
    decal(F15, 15.4, 18.3, 0.72, 1.3, 1.93, R.foodB);
    decal(F15, 10.45, 11.05, 2.5, 2.77, 1.93, R.open);
    shopLabel('Poké Station', '波奇站夏威夷拌饭', F15, 15.5, 2.0);
  }

  // ================================================================ 309-311 strip (shop plane w 2.0, fascia 3.1–4.05)
  const F09 = new Frame([138.9, -141.7], [152.7, -150.2]);
  {
    // Boston Vape & Smoke (311, not in OSM)
    sign(F09, 0.3, 5.3, 3.12, 4.03, 2.02, 2.12, '#141414', R.vape);
    decal(F09, 1.75, 2.45, 1.0, 2.5, 1.92, R.vapeWin);
    shopLabel('Boston Vape & Smoke', '波士顿电子烟烟草店', F09, 2.8, 2.0);
    // Amelia's Cluck & Smash (309; OSM "Amelia's Taqueria")
    sign(F09, 8.15, 16.15, 3.1, 4.55, 2.02, 2.36, '#121212', R.amelia);
    for (const u of [9.0, 11.4, 13.0, 15.4]) {                                                   // gooseneck lamps on the cap
      B.box(M.metal, '#1c1c1c', F09, u - 0.022, u + 0.022, 4.55, 5.0, 2.1, 2.14, 'flrt');
      B.box(M.metal, '#1c1c1c', F09, u - 0.022, u + 0.022, 4.96, 5.0, 2.14, 2.6, 'flrtd');
      B.box(M.metal, '#1c1c1c', F09, u - 0.08, u + 0.08, 4.9, 4.98, 2.52, 2.7, 'ftlrd');
      B.box(M.glow, '#ffe2b0', F09, u - 0.06, u + 0.06, 4.88, 4.9, 2.54, 2.68, 'd');
    }
    decal(F09, 13.0, 15.3, 2.15, 2.92, 1.92, R.ameliaNeon);
    decal(F09, 12.4, 15.45, 0.85, 1.55, 1.92, R.foodB);
    decal(F09, 8.3, 9.7, 0.8, 1.4, 1.92, R.foodB);
    // colliders 0.6 m back with the GLB boards (strip trimmed to 1.4 m, north lead 2026-12-19); JS boards = ?noglb fallback
    aframe(F09, 9.9, 3.0, R.aframeWhite, '#d8d6d0', 2.4);
    aframe(F09, 11.9, 3.15, R.aframeWhite, '#d8d6d0', 2.55);
    shopLabel("Amelia's Cluck & Smash", '阿米莉亚炸鸡汉堡', F09, 12.2, 2.0);
  }

  // ================================================================ 303-307 centre bay: sprout + gyro·scope
  const Fc = new Frame(UV(5.43, 1.56), UV(12.0, 1.56));
  {
    const aw = { top: 4.85, w0: 0.06, front: 3.75, d: 1.1, val: 0.42 };
    awning(Fc, 0.55, 3.95, { ...aw, col: '#4a4f52', under: '#2c2f31', slopeR: R.sproutSlope, valR: R.sproutVal });
    awning(Fc, 3.95, 6.02, { ...aw, col: '#3d9fd9', under: '#245f86', slopeR: R.gyroSlope, valR: R.gyroVal });
    B.box(M.smooth, '#e4e6e8', Fc, 0.58, 5.99, Y0, 1.0, -0.28, 0.12, 'ftlr');                  // tile riser
    tiled(Fc, 0.58, 5.99, Y0, 1.0, 0.125, R.tile, 0.425 * 192 / 40, 0.425);
    B.box(M.smooth, '#e9e7e1', Fc, 0.6, 5.97, 1.0, 1.2, -0.05, 0.3, 'ftlr');                   // planter box
    for (let u = 0.7, k = 0; u < 5.9; u += 0.22, k++) {
      B.box(M.smooth, k % 3 ? '#4f6e34' : '#5d7d3a', Fc, u, u + 0.18, 1.2, 1.36 + (k % 4) * 0.03, 0.02, 0.24, 'ftlr');
      if (k % 2) B.box(M.smooth, k % 4 === 1 ? '#c8323a' : '#d8485a', Fc, u + 0.04, u + 0.14, 1.36, 1.44, 0.06, 0.2, 'ftlr');
    }
    aframe(Fc, 1.8, 1.0, R.aframeBlue, '#1f63b8');
    aframe(Fc, 4.8, 1.05, R.aframeBlue, '#1f63b8');
    shopLabel('sprout / gyro·scope', '芽·地中海风味沙拉 / 希腊卷饼', Fc, 3.3, 1.1);
  }
  // E-bay doorway "PIZZA" (Boston House of Pizza)
  const Fe = new Frame(UV(12.6, 2.41), UV(14.55, 2.41));
  {
    decal(Fe, 0.53, 1.42, 2.47, 2.86, -0.3, R.pizza);
    shopLabel('Boston House of Pizza', '波士顿披萨屋', Fe, 0.975, 0.0);
  }

  // ================================================================ corner building: Sal's infill + range A (#301)
  const Fi = new Frame([166.7, -156.3], [169.7, -159.1]);
  {
    awning(Fi, 0.22, 3.88, { top: 4.25, w0: 0.05, front: 3.45, d: 0.95, val: 0.4, col: '#5a616b', under: '#3a3f45', valR: R.salsVal });
    decal(Fi, 1.2, 2.5, 1.7, 2.45, -0.25, R.barber);
    shopLabel("Sal's Barber Shop", '萨尔理发店', Fi, 2.05, 0.0);
  }
  const FA = new Frame([169.7, -159.1], [187.7, -173.8]);
  {
    const aw = { top: 4.38, w0: 0.09, front: 3.55, d: 1.0, val: 0.42, col: '#161616', under: '#0d0d0d' };
    awning(FA, 2.75, 6.55, { ...aw, valR: R.wineA1, flapR: R.wineFlap });   // A1 starts at 2.75: host turret corbel above u 0.3–2.3
    awning(FA, 7.25, 11.75, { ...aw, valR: R.wineA2 });
    awning(FA, 12.55, 16.95, { ...aw, valR: R.wineA3, flapR: R.wineFlap });
    decal(FA, 0.8, 2.8, 1.15, 1.65, -0.25, R.paper);
    decal(FA, 4.3, 6.3, 1.15, 1.65, -0.25, R.paper);
    for (const u of [8.03, 9.5, 10.97, 16.17]) decal(FA, u - 0.4, u + 0.4, 1.0, 2.15, -0.25, R.comingSoon);
    decal(FA, 11.9, 12.4, 1.4, 2.25, 0.09, R.nowLeasing);
    shopLabel('Huntington Wine & Spirits', '亨廷顿酒类专卖店', FA, 9.5, 0.0);
    // A4 panini shop (not in OSM)
    awning(FA, 17.85, 22.45, { ...aw, col: '#2e4552', under: '#1e2e38', valR: R.a4Val });
    shopLabel('Fresh Panini', '帕尼尼三明治店', FA, 20.1, 0.0);
  }

  // ---------------------------------------------------------------- flush + night lighting
  nightHook(ctx);
  const s = B.flush(ctx.scene, { name: 'sb-huntington-303-315' });
  ctx.time.onChange((t) => { AT.emissiveIntensity = 0.08 + 1.25 * t.night; });
  console.log('[shopblocks/sb-huntington-303-315]', 'draw calls', s.calls, 'tris', Math.round(s.tris));
}
