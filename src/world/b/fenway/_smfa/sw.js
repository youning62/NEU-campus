// Louis Prang St wing (a 0..58.6, d 36.5..55.6, 13 m, modular red brick with cast-stone bands, small square
// punched windows, glass-block strips, "S M F a" tiles over four poster windows, painted "SMFa" door with red
// railings) whose Evans Way end carries the top-lit studio: glazing band under a copper gable roof (ridge 17 m)
// between brick corner piers, a roof terrace on the courtyard side, art panels and the "150" banner at the corner.
// Connector (a 17.7..33.5, d 19.8..36.5): 6 m brick walls under a big copper gable roof (ridge 14 m, skylights)
// with the glazed, copper-gabled entrance vestibule on the rhino courtyard.
// Sources: Mapillary 1329438869277109, 29485233737752865, 1949670013073756, 1174478531803985, 1508847357777815,
// 1979906782974412, 2004166980562261, 1422979500904146, 2581345412333875 (2026-11); BPDA roof levels.
import { face } from './geo.js';
import { AT } from './mats.js';

const B2 = 'smfaBrick2', ST = 'smfaStone', CR = 'smfaCream', GL = 'smfaGlass', CU = 'smfaCopper', RF = 'smfaRoof', DK = 'dark', SG = 'smfaSign', RD = 'smfaRed';
export const SW = { a0: 0, a1: 58.62, d0: 36.5, d1: 55.6, H: 13.0, terr: 11.8, studioD: 44.0, studioA: 10.0, ridgeA: 5.5, ridgeY: 17.0 };
export const CN = { a0: 17.7, a1: 33.5, d0: 19.8, d1: 36.5, H: 6.0, ridge: 14.0 };

/** punched modern windows: thin light frame, 0.14 reveal */
function win(G, F, holes, u, w, y0, y1, { nv = 0, nh = 0, poster = null } = {}) {
  holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: GL });
  if (poster) G.panel(SG, F, u - w / 2, u + w / 2, y0, y1, -0.12, poster);
  G.sash(CR, F, u - w / 2, u + w / 2, y0, y1, -0.14, { nv, nh, fw: 0.06, mw: 0.04 });
}
const sq = (G, F, u, y) => G.box(ST, F, u - 0.15, u + 0.15, y - 0.15, y + 0.15, -0.01, 0.03);

export function buildSW(G) {
  const s = SW;
  // ---------------------------------------------------------------- Louis Prang St (facade 11)
  {
    const F = face('S', s.a0, s.a1, s.d1), h = [];
    // west group: painted door + mid row + long stone panel
    h.push({ u0: 9.1, u1: 10.9, y0: 0.9, y1: 3.4, glass: GL });
    G.panel(SG, F, 9.1, 10.9, 0.9, 3.4, -0.1, AT.smfaDoor);
    G.sash(CR, F, 9.1, 10.9, 0.9, 3.4, -0.12, { nv: 0, nh: 0, fw: 0.07 });
    for (const a of [6.3, 8.6, 11.0, 13.5]) win(G, F, h, a, 1.0, 5.3, 6.4);
    G.box(ST, F, 5.7, 14.2, 4.45, 4.9, -0.01, 0.04);
    for (const a of [4.0, 11.2, 14.8]) win(G, F, h, a, 1.2, 9.5, 10.7);
    // poster windows + S M F a tiles
    [22.2, 26.1, 29.9, 33.6].forEach((a, i) => {
      win(G, F, h, a, 1.4, 1.3, 4.9, { poster: AT['poster' + i], nh: 0 });
      G.panel(SG, F, a - 0.65, a + 0.65, 5.6, 6.9, 0.03, AT['tile' + i]);
      G.box(ST, F, a - 0.78, a + 0.78, 1.18, 1.3, -0.01, 0.06);
    });
    for (const a of [22.8, 33.3]) win(G, F, h, a, 1.2, 9.5, 10.7);
    // east-middle group: glass block strips, mid row, band, ground windows
    G.panel(SG, F, 39.2, 42.7, 7.0, 7.7, 0.012, AT.glassBlock);
    G.panel(SG, F, 44.0, 47.3, 7.0, 7.7, 0.012, AT.glassBlock);
    for (const a of [39.9, 42.3, 44.8, 47.2]) win(G, F, h, a, 0.9, 5.3, 6.5);
    G.box(ST, F, 39.5, 48.2, 4.55, 4.8, -0.01, 0.04);
    for (const a of [43.0, 45.5]) win(G, F, h, a, 0.8, 1.3, 2.6);
    win(G, F, h, 42.8, 1.2, 9.5, 10.7);
    // east end: boarded window on the band, upper pair with stone panels above
    h.push({ u0: 52.0, u1: 53.1, y0: 1.5, y1: 2.9, glass: GL });
    G.panel(SG, F, 52.0, 53.1, 1.5, 2.9, -0.1, AT.creamPanel);
    G.sash(CR, F, 52.0, 53.1, 1.5, 2.9, -0.12, { fw: 0.06 });
    for (const a of [50.3, 54.0]) { win(G, F, h, a, 1.2, 8.5, 9.7); G.box(ST, F, a - 0.9, a + 0.9, 10.15, 10.7, -0.01, 0.03); }
    G.wall(B2, F, 0, F.L, 0, s.H - 0.15, h, 0.14);
    G.box(ST, F, 0, F.L, 2.0, 2.25, -0.01, 0.04, { ends: false });
    G.box(ST, F, 0, F.L, 11.05, 11.35, -0.01, 0.04, { ends: false });
    G.box(ST, F, 0, F.L, s.H - 0.15, s.H + 0.05, -0.25, 0.06, { ends: false });
    for (const a of [4.0, 11.2, 22.8, 33.3, 42.8, 52.2]) sq(G, F, a, 11.85);
    for (const a of [20.4, 35.4, 38.3, 49.2]) for (const y of [2.75, 3.4, 4.05]) sq(G, F, a, y);
    for (const a of [16.6, 18.6, 37.0, 55.6]) sq(G, F, a, 1.55);
    // stoop: landing + 5 steps descending east, red pipe railings
    G.blk(ST, 8.8, 11.2, s.d1, s.d1 + 1.5, 0, 0.9);
    for (let k = 0; k < 5; k++) G.blk(ST, 11.2 + k * 0.3, 11.5 + k * 0.3, s.d1, s.d1 + 1.5, 0, 0.9 - (k + 1) * 0.18 + 0.001);
    for (const dd of [0.06, 1.44]) {
      const P = (a, y) => [...G.W(a, s.d1 + dd)].concat(y);
      void P;
      G.blk(RD, 8.8, 11.2, s.d1 + dd - 0.025, s.d1 + dd + 0.025, 1.82, 1.87);
      for (const a of [8.85, 11.15]) G.blk(RD, a - 0.025, a + 0.025, s.d1 + dd - 0.025, s.d1 + dd + 0.025, 0.9, 1.87);
      // sloped rail along the steps (as short segments)
      for (let k = 0; k < 5; k++) G.blk(RD, 11.2 + k * 0.3, 11.5 + k * 0.3, s.d1 + dd - 0.025, s.d1 + dd + 0.025, 1.82 - (k + 1) * 0.18, 1.87 - k * 0.18);
      G.blk(RD, 12.67, 12.72, s.d1 + dd - 0.025, s.d1 + dd + 0.025, 0, 0.97);
    }
  }

  // ---------------------------------------------------------------- Evans Way end (facade 10): studio
  {
    const F = face('W', s.d0, s.d1, 0), h = [];
    const uS = s.studioD - s.d0;           // 7.5: start of the gabled studio
    const uP = 16.6;                        // corner pier
    for (const u of [1.6, 4.3, 8.2, 11.0, 15.7]) win(G, F, h, u, 0.95, 6.2, 7.3);
    win(G, F, h, 3.2, 1.8, 8.3, 10.5, { nv: 1 });
    G.wall(B2, F, 0, uS, 0, s.terr - 0.1, h.filter((x) => x.u1 <= uS + 0.01), 0.14);
    G.wall(B2, F, uS, uP, 0, 9.6, h.filter((x) => x.u0 >= uS - 0.01), 0.14);
    G.wall(B2, F, uP, F.L, 0, s.H - 0.15, [], 0.14);
    G.box(ST, F, 0, uS, s.terr - 0.15, s.terr + 0.05, -0.25, 0.06);
    G.box(DK, F, 1.9, 4.5, 8.15, 8.3, 0, 1.0);                       // balcony slab + rail
    G.box(DK, F, 1.9, 4.5, 9.2, 9.25, 0.95, 1.0);
    for (const u of [1.95, 3.2, 4.45]) G.box(DK, F, u - 0.02, u + 0.02, 8.3, 9.2, 0.96, 1.0);
    // terrace railing (set back)
    G.box(DK, F, 0.2, uS - 0.2, s.terr + 0.95, s.terr + 1.0, -0.65, -0.6);
    for (let u = 0.3; u < uS - 0.1; u += 1.2) G.box(DK, F, u - 0.02, u + 0.02, s.terr + 0.05, s.terr + 0.95, -0.64, -0.6);
    // glazing band under the copper eave
    G.box(ST, F, uS, uP, 9.45, 9.75, -0.02, 0.1);
    G.panel(GL, F, uS, uP, 9.75, 12.65, -0.3);
    G.box(CR, F, uS, uP, 9.75, 9.83, -0.3, -0.24);
    G.box(CR, F, uS, uP, 11.15, 11.21, -0.3, -0.25);
    G.box(CR, F, uS, uP, 12.57, 12.65, -0.3, -0.24);
    for (let k = 0; k <= 6; k++) { const u = uS + (uP - uS) * k / 6; G.box(CR, F, u - 0.04, u + 0.04, 9.75, 12.65, -0.3, -0.24); }
    G.box(B2, F, uS - 0.01, uS + 0.35, 9.6, 12.7, -0.3, 0, { back: false });   // jamb pier on the terrace side
    // pier cap, bands, art panels, banner
    G.box(ST, F, uP, F.L, 12.35, 12.6, -0.01, 0.05);
    G.box(ST, F, uP, F.L, s.H - 0.15, s.H + 0.05, -0.25, 0.06);
    G.box(ST, F, 0, F.L, 0.85, 1.05, -0.01, 0.04, { ends: false });
    G.panel(SG, F, 2.05, 3.55, 1.2, 3.8, 0.04, AT.art0);
    G.panel(SG, F, 7.85, 9.35, 1.2, 3.8, 0.04, AT.art1);
    G.panel(SG, F, F.L - 1.45, F.L - 0.15, 4.3, 11.2, 0.42, AT.banner150);
    G.panel(SG, F, F.L - 1.35, F.L - 0.25, 11.45, 12.55, 0.42, AT.bannerTop);
    for (const y of [4.25, 11.3, 12.6]) G.box(DK, F, F.L - 0.85, F.L - 0.75, y - 0.04, y + 0.04, 0, 0.42);
  }

  // ---------------------------------------------------------------- courtyard face (facade 9) and service-yard face (facade 1)
  {
    const F = face('N', s.a0, 17.7, s.d0), h = [];   // u = 17.7 - a
    for (const a of [3.0, 6.0, 13.0, 16.0]) { win(G, F, h, F.u(a), 1.0, 5.3, 6.4); }
    for (const a of [13.0, 16.0]) win(G, F, h, F.u(a), 1.2, 9.3, 10.5);
    win(G, F, h, F.u(11.6), 2.4, 0.6, 3.6, { nv: 2, nh: 1 });
    win(G, F, h, F.u(7.0), 2.2, 8.4, 10.6, { nv: 1 });
    const uT = F.u(s.studioA);
    G.wall(B2, F, 0, uT, 0, s.H - 0.15, h.filter((x) => x.u1 <= uT), 0.14);
    G.wall(B2, F, uT, F.L, 0, s.terr - 0.1, h.filter((x) => x.u0 >= uT), 0.14);
    G.box(ST, F, 0, F.L, 2.0, 2.25, -0.01, 0.04, { ends: false });
    G.box(ST, F, 0, uT, s.H - 0.15, s.H + 0.05, -0.25, 0.06);
    G.box(ST, F, uT, F.L, s.terr - 0.15, s.terr + 0.05, -0.25, 0.06);
    G.panel(SG, F, F.u(15.5), F.u(12.7), 2.75, 3.25, 0.04, AT.tablet);
  }
  {
    const F = face('N', CN.a1, s.a1, s.d0), h = [];
    for (let a = 36.0; a < 58; a += 4.0) { win(G, F, h, F.u(a), 1.0, 5.3, 6.4); win(G, F, h, F.u(a), 1.2, 9.5, 10.7); }
    h.push({ u0: F.u(46.2), u1: F.u(43.8), y0: 0, y1: 3.0, glass: GL });
    G.sash(DK, F, F.u(46.2), F.u(43.8), 0.02, 3.0, -0.14, { nv: 1, nh: 0, fw: 0.08 });
    G.wall(B2, F, 0, F.L, 0, s.H - 0.15, h, 0.14);
    G.box(ST, F, 0, F.L, 2.0, 2.25, -0.01, 0.04, { ends: false });
    G.box(ST, F, 0, F.L, 11.05, 11.35, -0.01, 0.04, { ends: false });
    G.box(ST, F, 0, F.L, s.H - 0.15, s.H + 0.05, -0.25, 0.06, { ends: false });
    G.box(DK, F, F.u(52), F.u(42), 2.95, 3.1, 0, 1.3);           // service canopy (BPDA 3 m)
  }
  // ---------------------------------------------------------------- MFA-garage end (facade 0)
  {
    const F = face('E', s.d0, s.d1, s.a1), h = [];             // u = 55.6 - d
    for (const u of [3.6, 6.4]) win(G, F, h, u, 1.0, 5.5, 6.6);
    for (const u of [12.6, 15.4]) win(G, F, h, u, 1.0, 9.3, 10.4);
    win(G, F, h, 9.5, 1.0, 1.2, 2.5);
    G.wall(B2, F, 0, F.L, 0, s.H - 0.15, h, 0.14);
    G.panel(SG, F, 8.3, 10.7, 7.2, 7.9, 0.012, AT.glassBlock);
    for (const [u, y] of [[5.0, 8.3], [14.0, 8.0], [14.0, 4.6]]) G.box(ST, F, u - 1.1, u + 1.1, y, y + 0.5, -0.01, 0.03);
    G.box(ST, F, 0, F.L, 2.3, 2.55, -0.01, 0.04);
    G.box(ST, F, 0, F.L, 11.7, 12.0, -0.01, 0.04);
    G.box(ST, F, 0, F.L, s.H - 0.15, s.H + 0.05, -0.25, 0.06);
  }

  // ---------------------------------------------------------------- roofs: main flat, terrace, studio copper gable
  G.flat(RF, [[s.studioA, s.d0], [s.a1, s.d0], [s.a1, s.d1], [s.studioA, s.d1]], s.H - 0.05);
  G.flat(RF, [[s.a0, s.d0], [s.studioA, s.d0], [s.studioA, s.studioD], [s.a0, s.studioD]], s.terr - 0.05);
  {
    const Fs = face('W', s.d0, s.studioD, s.studioA);           // step wall terrace -> main roof
    G.wall(B2, Fs, 0, Fs.L, s.terr - 0.1, s.H - 0.15, []);
    G.box(ST, Fs, 0, Fs.L, s.H - 0.15, s.H + 0.05, -0.25, 0.06);
    const Fn = face('N', s.a0, s.studioA, s.studioD);           // studio end wall over the terrace
    G.wall(B2, Fn, 0, Fn.L, s.terr - 0.1, 12.7, [{ u0: 2.5, u1: 5.5, y0: s.terr + 0.1, y1: 12.4, glass: GL }], 0.14);
    // copper gable: west slope (eave over the glazing) and east slope, ridge along d
    const e0 = -0.45, y0 = 12.7, ra = s.ridgeA, ry = s.ridgeY, yE = s.H - 0.05, dA = s.studioD - 0.3, dB = s.d1 + 0.3;
    const sW = Math.hypot(ra - e0, ry - y0), sE = Math.hypot(s.studioA - ra, ry - yE);
    G.quadL(CU, [[e0, dB, y0], [e0, dA, y0], [ra, dA, ry], [ra, dB, ry]], [-(ry - y0) / (ra - e0), 0, 1], [[0, 0], [dB - dA, 0], [dB - dA, sW], [0, sW]]);
    G.quadL(CU, [[s.studioA, dA, yE], [s.studioA, dB, yE], [ra, dB, ry], [ra, dA, ry]], [(ry - yE) / (s.studioA - ra), 0, 1], [[0, 0], [dB - dA, 0], [dB - dA, sE], [0, sE]]);
    // gable ends (copper-clad triangles + soffit edge)
    for (const [d, sgn] of [[dA, -1], [dB, 1]]) {
      G.triL(CU, [[e0, d, y0], [s.studioA, d, yE], [ra, d, ry]], [0, sgn, 0], [[e0, y0], [s.studioA, yE], [ra, ry]]);
      G.quadL(CU, [[e0, d, y0 - 0.25], [s.studioA, d, yE - 0.25], [s.studioA, d, yE], [e0, d, y0]], [0, sgn, 0], [[0, 0], [10, 0], [10, 0.25], [0, 0.25]]);
    }
    G.quadL(CU, [[e0, dA, y0 - 0.25], [e0, dB, y0 - 0.25], [e0, dB, y0], [e0, dA, y0]], [-1, 0, 0], [[0, 0], [dB - dA, 0], [dB - dA, 0.25], [0, 0.25]]);
    G.quadL(CU, [[e0, dA, y0 - 0.25], [0, dA, y0 - 0.25], [0, dB, y0 - 0.25], [e0, dB, y0 - 0.25]], [0, 0, -1]);
  }

  // ---------------------------------------------------------------- connector + entrance vestibule
  {
    const c = CN;
    const Fw = face('W', c.d0, c.d1, c.a0), hw = [];            // u = d - 19.8 (rhino courtyard side)
    for (const d of [22.2, 34.1]) win(G, Fw, hw, d - c.d0, 1.4, 1.0, 4.6, { nv: 1, nh: 2 });
    G.wall(B2, Fw, 0, Fw.L, 0, c.H - 0.15, hw, 0.14);
    G.box(ST, Fw, 0, Fw.L, c.H - 0.2, c.H, -0.2, 0.08, { ends: false });
    const Fe = face('E', c.d0, c.d1, c.a1), he = [];            // service yard side
    for (const u of [3.0, 13.5]) win(G, Fe, he, u, 1.4, 1.0, 4.6, { nv: 1, nh: 2 });
    he.push({ u0: 7.4, u1: 9.4, y0: 0, y1: 2.6, glass: GL });
    G.sash(DK, Fe, 7.4, 9.4, 0.02, 2.6, -0.14, { nv: 1, nh: 0, fw: 0.08 });
    G.wall(B2, Fe, 0, Fe.L, 0, c.H - 0.15, he, 0.14);
    G.box(ST, Fe, 0, Fe.L, c.H - 0.2, c.H, -0.2, 0.08, { ends: false });
    // big copper gable (ridge along d), with skylights
    const ac = (c.a0 + c.a1) / 2, e = 0.45, y0 = c.H, yr = c.ridge, L = c.d1 - c.d0;
    const sl = Math.hypot(ac - c.a0 + e, yr - y0);
    G.quadL(CU, [[c.a0 - e, c.d1, y0], [c.a0 - e, c.d0, y0], [ac, c.d0, yr], [ac, c.d1, yr]], [-(yr - y0) / (ac - c.a0 + e), 0, 1], [[0, 0], [L, 0], [L, sl], [0, sl]]);
    G.quadL(CU, [[c.a1 + e, c.d0, y0], [c.a1 + e, c.d1, y0], [ac, c.d1, yr], [ac, c.d0, yr]], [(yr - y0) / (ac - c.a1 - e), 0, 1], [[0, 0], [L, 0], [L, sl], [0, sl]]);
    for (const d of [c.d0, c.d1]) G.triL(B2, [[c.a0 - e, d, y0], [c.a1 + e, d, y0], [ac, d, yr]], [0, d === c.d0 ? -1 : 1, 0], [[0, y0], [16, y0], [8, yr]]);
    const k = (yr - y0) / (ac - c.a0 + e);
    for (const [sa, sb] of [[c.a0 + 1.2, c.a0 + 4.4], [c.a1 - 4.4, c.a1 - 1.2]]) {
      const yA = (a) => (a < ac ? y0 + (a - c.a0 + e) * k : y0 + (c.a1 + e - a) * k) + 0.08;
      for (const [d0, d1] of [[22.5, 26.5], [29.8, 33.8]]) {
        G.quadL(GL, [[sa, d0, yA(sa)], [sb, d0, yA(sb)], [sb, d1, yA(sb)], [sa, d1, yA(sa)]], [sa < ac ? -k : k, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
    // vestibule: glass box with copper gable (ridge along a), double door facing the courtyard
    const v = { a0: 15.0, a1: c.a0, d0: 25.6, d1: 31.4, h: 3.6 };
    const Fv = face('W', v.d0, v.d1, v.a0), Fvn = face('N', v.a0, v.a1, v.d0), Fvs = face('S', v.a0, v.a1, v.d1);
    for (const F of [Fv, Fvn, Fvs]) {
      G.panel(GL, F, 0, F.L, 0.15, v.h, 0);
      G.box(CR, F, 0, F.L, v.h - 0.12, v.h, -0.05, 0.05);
      G.box(CR, F, 0, F.L, 0.0, 0.18, -0.05, 0.05);
      const n = Math.max(1, Math.round(F.L / 1.2));
      for (let i = 0; i <= n; i++) { const u = F.L * i / n; G.box(CR, F, u - 0.05, u + 0.05, 0.18, v.h - 0.12, -0.05, 0.05); }
      G.box(CR, F, 0, F.L, 2.6, 2.66, -0.04, 0.04);
    }
    G.box(DK, Fv, 2.0, 3.8, 0.18, 2.55, 0.02, 0.06, { back: false });       // door frames
    G.panel(GL, Fv, 2.08, 3.72, 0.22, 2.5, 0.065);
    const vr = 5.2, vm = (v.d0 + v.d1) / 2, vs = Math.hypot(vm - v.d0 + 0.3, vr - v.h);
    G.quadL(CU, [[v.a0 - 0.3, v.d0 - 0.3, v.h], [v.a1, v.d0 - 0.3, v.h], [v.a1, vm, vr], [v.a0 - 0.3, vm, vr]], [0, -1, 1], [[0, 0], [3, 0], [3, vs], [0, vs]]);
    G.quadL(CU, [[v.a1, v.d1 + 0.3, v.h], [v.a0 - 0.3, v.d1 + 0.3, v.h], [v.a0 - 0.3, vm, vr], [v.a1, vm, vr]], [0, 1, 1], [[0, 0], [3, 0], [3, vs], [0, vs]]);
    G.triL(GL, [[v.a0, v.d0, v.h], [v.a0, v.d1, v.h], [v.a0, vm, vr - 0.1]], [-1, 0, 0]);
    G.blk(ST, v.a0 - 1.2, v.a1, v.d0 - 0.4, v.d1 + 0.4, 0, 0.15);
  }
}
