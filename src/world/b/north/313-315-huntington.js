// 313–315 Huntington Ave (亨廷顿大道313-315号) — two 5-storey orange-buff brick apartment houses joined behind an open
// light court, over a continuous one-storey shop front projecting ~2 m onto the sidewalk — round-2 1:1 module.
// Spec: research/buildings/313-315-huntington/spec.md. Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (shop strip + court floor 5.0,
// main roof 19 m in BPDA; parapet set to 18.2 from photo proportions so it meets 319's 18.0/18.35 at the party wall).
// 315 (west): one broad swell bow, 3 windows/floor. 313 (east): WEST half of the 313/311 twin — round bow + flat middle
// (the twin's east bow is 311, in 309-311's lot); light court at the OSM position.
// Roofline: corbelled brick frieze + panelled parapet + stone coping (NOT the 327–337 bracketed cornice — photos).
// Storefront SHELLS only; signs/awnings/POIs belong to shop block sb-huntington-303-315.
import { M, PAL, Frame, Batch, edgesOf, wallWithOpenings as wallW, windowAt, doorAt, glass, lamp,
  flatRoof, roofBox, collide, label, finish, osm, seed } from './_kit/index.js';

export const meta = {
  name: '313–315 Huntington Ave', zh: '亨廷顿大道313-315号', region: 'north',
  sources: ['mapillary:964419523137878', 'mapillary:4108764616096547', 'mapillary:1903801964365767', 'mapillary:2065304974172980',
    'mapillary:1889999915507669', 'mapillary:1775504313540828', 'mapillary:2646988972431086', 'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w181033007'];

const C = {
  brick: '#c98d62', corbel: '#d6a37c', panel: '#b9785a', coping: '#d8c3a4', sill: '#d8c3a4', lintel: '#a86a4c',
  court: '#b97f5e', corner: '#e4ded2', rear: '#9a5a40', roof: '#c4c2bb', shopRoof: '#8d8a84', gravel: '#3d3b38',
  pier: '#d9ccb0', fascia: '#4a3a32', frieze: '#9a7562', cornice: '#8a6552', cartouche: '#a8785c', shop: '#2b2724',
  frame: PAL.winFrameWhite, bulk: '#9a948a', iron: PAL.black,
};
const A = [119.9, -131.3], BE = [138.9, -141.7];          // front line: 319 party corner -> 309-311 party corner
const C1 = 8.14, C2 = 12.26;                               // light court mouth u range = OSM vertices (127.1,-135.1)/(130.6,-137.3) snapped to the front line
const CB1 = [118.5, -151.4], CB2 = [122.2, -153.4];      // OSM court back corners
const EXT = 2.0, SHOP = 4.85;                              // shop extension depth / top
const EXT_GLB = 1.4;                                       // shop strip depth as modelled in the .blend/GLB (north lead 2026-12-19: ortho/photos 1.2–1.4 m); EXT = ?noglb fallback
const SILLS = [5.5, 8.6, 11.7, 14.75], WW = 0.85, WH = 1.65;   // = 311 (twin half in 309-311): heads 16.4
const COR = 16.6, PAR = 17.3, TOP = 18.0, COP = 18.2, DECK = 17.95;
// u0,u1,sagitta,facets,window facets. 315: one broad swell bow. 313: WEST bow of the 313/311 twin (its east bow is in
// 309-311's lot) + flat middle continuing into 311.
const BOWS = [[0.35, 7.75, 0.9, 7, [1, 3, 5]], [12.41, 16.21, 1.0, 6, [1, 4]]];
const FLAT_WIN = [17.95, 20.45];
const acAt = (k, y) => ((k * 7 + Math.round(y * 3)) % 4) === 0;

// arc (swell bow) in frame coords from u0 to u1 with sagitta s, n facets -> [[u,w]...]
function arc(u0, u1, s, n) {
  const c = u1 - u0, R = (c * c / 4 + s * s) / (2 * s), um = (u0 + u1) / 2, th = Math.asin(c / 2 / R);
  return Array.from({ length: n + 1 }, (_, k) => { const f = -th + (2 * th * k) / n; return [um + R * Math.sin(f), s - R + R * Math.cos(f)]; });
}
// mitred strip offset outward from a wall polyline (as 331): front, top, bottom faces + end caps
function strip(B, mat, col, pts, y0, y1, d, w0 = 0) {
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [-dz / L, dx / L]; };
  const off = (dd) => pts.map((p, i) => {
    const n1 = i > 0 ? nrm(pts[i - 1], p) : null, n2 = i < pts.length - 1 ? nrm(p, pts[i + 1]) : null;
    const n = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2);
    const L = Math.hypot(n[0], n[1]); const m = [n[0] / L, n[1] / L];
    const k = dd / Math.max(0.5, m[0] * (n1 || n2)[0] + m[1] * (n1 || n2)[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
  const I = off(w0), O = off(d), P3 = (q, y) => [q[0], y, q[1]];
  for (let i = 0; i < pts.length - 1; i++) {
    B.wquad(mat, col, P3(O[i], y0), P3(O[i + 1], y0), P3(O[i + 1], y1), P3(O[i], y1));
    B.wquad(mat, col, P3(O[i], y1), P3(O[i + 1], y1), P3(I[i + 1], y1), P3(I[i], y1));
    B.wquad(mat, col, P3(I[i], y0), P3(I[i + 1], y0), P3(O[i + 1], y0), P3(O[i], y0));
  }
  const n = pts.length - 1;
  B.wquad(mat, col, P3(I[0], y0), P3(O[0], y0), P3(O[0], y1), P3(I[0], y1));
  B.wquad(mat, col, P3(O[n], y0), P3(I[n], y0), P3(I[n], y1), P3(O[n], y1));
}
const win = (B, F, u, y, o = {}) => windowAt(B, F, u, y, { w: WW, h: WH, style: 'dh', frame: C.frame, lintel: 'soldier',
  lintelColor: C.lintel, sill: { color: C.sill, mat: M.smooth }, depth: 0.2, ...o });

// one front wall piece (flat or facet): windows on F2..F5, wall 4.6..TOP, recessed parapet panel
function frontPiece(B, F, wins, kSeed) {
  const ops = [];
  wins.forEach((u, i) => SILLS.forEach((y, j) => ops.push(win(B, F, u, y, { ac: acAt(kSeed + i, y) }))));
  wallW(B, F, 0, F.len, 4.6, TOP, ops, { mat: M.brick, color: C.brick });
  if (F.len > 0.9) B.box(M.brick, C.panel, F, 0.2, F.len - 0.2, PAR + 0.18, TOP - 0.18, 0, 0.015, 'f');   // panel (patterned brick)
}

export async function build(ctx) {
  if (!osm(ctx, 'w181033007')) return;
  seed(313);
  const B = new Batch();
  const F = new Frame(A, BE), L = F.len;
  const poly = [F.xz(C2), BE, [125.2, -166.0], [106.5, -156.8], [107.3, -155.4], [110.6, -149.0], [115.7, -139.4], A,
    F.xz(C1), CB1, CB2];

  // ------------------------------------------------------------------ upper front (two houses)
  const fronts = [[0, C1, [BOWS[0]], []], [C2, L, [BOWS[1]], FLAT_WIN]];
  let kSeed = 0;
  for (const [u0, u1, bows, flatWins] of fronts) {
    const line = [[u0, 0]];                       // frame polyline (u,w) of this house front for the roofline strips
    let u = u0;
    for (const [b0, b1, s, n, wf] of bows) {
      if (b0 > u + 0.01) {                         // flat piece before the bow
        const Fp = new Frame(F.xz(u), F.xz(b0));
        frontPiece(B, Fp, flatWins.filter((x) => x > u && x < b0).map((x) => x - u), kSeed++);
      }
      const pts = arc(b0, b1, s, n);
      for (let k = 0; k < n; k++) {
        const Fk = new Frame(F.xz(pts[k][0], pts[k][1]), F.xz(pts[k + 1][0], pts[k + 1][1]));
        frontPiece(B, Fk, wf.includes(k) ? [Fk.len / 2] : [], kSeed++);
      }
      line.push(...pts);
      flatRoof(B, pts.map(([a, w]) => F.xz(a, w)).reverse(), DECK, { color: C.roof });
      // raised parapet block over the bow centre
      const m = arc(b0, b1, s, 2)[1], Fm = new Frame(F.xz(m[0] - 0.6, m[1]), F.xz(m[0] + 0.6, m[1]));
      B.box(M.brick, C.brick, Fm, 0, 1.2, COP, COP + 0.25, -0.3, 0.02, 'ftblr');
      B.box(M.smooth, C.coping, Fm, -0.05, 1.25, COP + 0.25, COP + 0.33, -0.33, 0.06, 'ftdlr');
      u = b1;
    }
    if (u1 > u + 0.01) {
      const Fp = new Frame(F.xz(u), F.xz(u1));
      frontPiece(B, Fp, flatWins.filter((x) => x > u && x < u1).map((x) => x - u), kSeed++);
    }
    line.push([u1, 0]);
    if (u0 === C2) {                               // raised blocks over 313's flat middle (two)
      for (const x of FLAT_WIN) {
        const Fm = new Frame(F.xz(x - 0.5), F.xz(x + 0.5));
        B.box(M.brick, C.brick, Fm, 0, 1.0, COP, COP + 0.2, -0.3, 0.02, 'ftblr');
        B.box(M.smooth, C.coping, Fm, -0.05, 1.05, COP + 0.2, COP + 0.28, -0.33, 0.06, 'ftdlr');
      }
    }
    // roofline: three corbelled courses, cap, coping (follow the bows)
    const P = line.map(([a, w]) => F.xz(a, w));
    strip(B, M.brick, C.corbel, P, COR, COR + 0.18, 0.06);
    strip(B, M.brick, C.corbel, P, COR + 0.18, COR + 0.36, 0.12);
    strip(B, M.brick, C.corbel, P, COR + 0.36, COR + 0.54, 0.18);
    strip(B, M.smooth, C.coping, P, COR + 0.54, PAR, 0.24);
    strip(B, M.smooth, C.coping, P, TOP, COP, 0.08, -0.32);
    // inner parapet face (seen from the roof)
    B.quad(M.brick, C.brick, F, [[u1, DECK, -0.3], [u0, DECK, -0.3], [u0, TOP, -0.3], [u1, TOP, -0.3]]);
  }

  // ------------------------------------------------------------------ one-storey shop front (shells, no signs)
  {
    const Fx = new Frame(F.xz(0, EXT), F.xz(L, EXT));
    const ops = [];
    const shopWin = (a, b) => {                    // display window on a tiled bulkhead
      ops.push({ u0: a, u1: b, y0: 0.65, y1: 2.85, depth: 0.15 });
      glass(B, Fx, a, b, 0.65, 2.85, -0.12, 'store');
      const n = Math.max(1, Math.round((b - a) / 1.6));
      for (let i = 0; i <= n; i++) { const m = a + ((b - a) * i) / n; B.box(M.metal, C.shop, Fx, m - 0.04, m + 0.04, 0.65, 2.85, -0.14, -0.08, 'flr'); }
      B.box(M.metal, C.shop, Fx, a, b, 2.79, 2.85, -0.14, -0.08, 'fd');
      B.box(M.metal, C.shop, Fx, a, b, 0.65, 0.71, -0.14, -0.08, 'ft');
    };
    const shopDoor = (a, b) => { ops.push(doorAt(B, Fx, (a + b) / 2, 0.15, { w: b - a, h: 2.7, glassDoor: true, color: C.shop, depth: 0.6, transom: 0.0 })); };
    shopWin(0.6, 3.6); shopDoor(3.8, 5.1); shopWin(5.3, 8.25);                 // A — 315 (Boston Shawarma in 2026 imagery)
    shopWin(10.3, 13.4); shopDoor(13.6, 15.0); shopWin(15.2, 21.1);            // B — 313 (Poké Station)
    ops.push(doorAt(B, Fx, 9.25, 0.15, { w: 0.95, h: 2.6, color: '#3a2a20', depth: 0.3, transom: 0.4 }));   // residential "313" door
    lamp(B, Fx, 9.25, 3.0, { s: 0.7 });
    wallW(B, Fx, 0, L, 0, 2.95, ops, { mat: M.smooth, color: C.pier });
    for (let u = 0.3; u < L; u += 0.6) B.box(M.smooth, '#cbbd9f', Fx, u - 0.005, u + 0.005, 0.15, 2.95, 0, 0.006, 'f');   // tile joints
    // transom/fascia/frieze/cornice (sign band 2.95..4.0 left plain for the shop block)
    B.box(M.smooth, C.fascia, Fx, 0, L, 2.95, 4.0, -0.01, 0.04, 'ftd');
    B.box(M.smooth, C.frieze, Fx, 0, L, 4.0, 4.6, -0.01, 0.07, 'f');
    for (let u = 0.2; u < L - 0.2; u += 0.36) {
      B.box(M.smooth, C.cornice, Fx, u, u + 0.2, 4.15, 4.45, 0.07, 0.1, 'ftdlr');                    // relief panels
      B.box(M.smooth, C.frieze, Fx, u + 0.06, u + 0.14, 4.24, 4.36, 0.1, 0.12, 'f');
    }
    B.box(M.smooth, C.cornice, Fx, -0.05, L + 0.05, 4.6, 4.72, -0.01, 0.2, 'ftdlr');
    B.box(M.smooth, C.cornice, Fx, -0.05, L + 0.05, 4.72, SHOP, -0.01, 0.3, 'ftdlr');
    // cartouche over the residential door (rises above the cornice, f4_3 / f6_0)
    const cu = 9.25;
    B.box(M.smooth, C.cartouche, Fx, cu - 0.45, cu + 0.45, 4.15, 5.35, 0.1, 0.32, 'ftdlr');
    B.box(M.smooth, C.cartouche, Fx, cu - 0.3, cu + 0.3, 4.35, 5.15, 0.32, 0.42, 'ftdlr');
    for (const s of [-1, 1]) {
      B.box(M.smooth, C.cartouche, Fx, cu + s * 0.45 - (s < 0 ? 0.35 : 0), cu + s * 0.45 + (s > 0 ? 0.35 : 0), 4.5, 5.0, 0.1, 0.26, 'ftdlr');
      B.box(M.smooth, C.cartouche, Fx, cu + s * 0.8 - 0.1, cu + s * 0.8 + 0.1, 4.6, 5.15, 0.1, 0.3, 'ftdlr');
    }
    B.box(M.smooth, C.cartouche, Fx, cu - 0.2, cu + 0.2, 5.35, 5.6, 0.12, 0.3, 'ftdlr');
    // side returns + roof (tar) with a few condensers
    B.box(M.smooth, C.pier, F, 0.02, L - 0.02, 0, SHOP, 0, EXT, 'lr');
    const ext = [F.xz(0, 0), F.xz(L, 0), F.xz(L, EXT), F.xz(0, EXT)];
    flatRoof(B, ext.slice().reverse(), SHOP - 0.1, { color: C.shopRoof });
    const rot = -F.angle;
    for (const [u, w] of [[15.6, 0.9], [17.2, 0.9], [20.3, 1.0], [2.2, 0.8]]) {
      const [x, z] = F.xz(u, w);
      roofBox(B, x, z, SHOP - 0.1, 0.9, 0.7, 0.75, { rot, color: '#b9b7b0' });
    }
    collide(ctx, [F.xz(0, 0), F.xz(L, 0), F.xz(L, EXT_GLB), F.xz(0, EXT_GLB)], SHOP);   // collider = GLB strip front (1.4 m)
  }

  // ------------------------------------------------------------------ court, party walls, rear
  const E = edgesOf(poly);
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
  const court = [F.xz(C1), CB1, CB2, F.xz(C2)];
  const partyStarts = [BE, [106.5, -156.8], [107.3, -155.4], [110.6, -149.0], [115.7, -139.4]];
  const rearA = [125.2, -166.0];
  for (const Fe of E) {
    if (near(Fe.a, A) || near(Fe.a, F.xz(C2))) continue;            // front pieces done above
    if (partyStarts.some((p) => near(Fe.a, p))) {                    // party walls: plain brick 5 cm inside the line
      B.quad(M.brick, C.rear, Fe, [[0, 0, -0.05], [Fe.len, 0, -0.05], [Fe.len, COP, -0.05], [0, COP, -0.05]]);
      continue;
    }
    const isCourt = court.some((p) => near(Fe.a, p));
    const ops = [];
    if (isCourt) {                                                   // cream glazed-brick light court above the 1-storey base
      const n = Math.max(1, Math.round(Fe.len / 2.6));
      for (let i = 0; i < n; i++) for (const y of SILLS) {
        const u = (Fe.len * (i + 0.5)) / n;
        ops.push(windowAt(B, Fe, u, y, { w: Math.min(0.8, Fe.len - 0.5), h: 1.45, style: 'dhDark', frame: C.frame, lintel: 'none', sill: { color: C.sill, mat: M.smooth }, ac: acAt(i + 3, y + Fe.len) }));
      }
      wallW(B, Fe, 0, Fe.len, SHOP, COP, ops, { mat: M.brick, color: C.court });
      // pale (painted) vertical strip at the court-mouth corners (rf0 / f4: white edge of 313 and 315)
      if (near(Fe.b, F.xz(C2))) B.box(M.smooth, C.corner, Fe, Fe.len - 0.45, Fe.len, SHOP, COP, 0, 0.012, 'f');
      if (near(Fe.a, F.xz(C1))) B.box(M.smooth, C.corner, Fe, 0, 0.45, SHOP, COP, 0, 0.012, 'f');
      B.box(M.smooth, C.coping, Fe, 0, Fe.len, COP - 0.05, COP + 0.05, -0.3, 0.04, 'ftd');
      continue;
    }
    if (near(Fe.a, rearA)) {                                         // rear (alley): two half-round bows
      const bows = [[4.5, 7.5], [11.0, 14.0]];
      const flatWins = [1.6, 2.9, 9.2, 16.0, 17.6, 19.2];
      const sills = [2.2, ...SILLS];
      let u = 0, k = 0;
      const piece = (Fp, wins) => {
        const o2 = [];
        wins.forEach((x, i) => sills.forEach((y) => o2.push(windowAt(B, Fp, x, y, { w: 0.8, h: WH, style: 'dhDark', frame: C.frame, lintel: 'soldier', lintelColor: '#7e4632', sill: { color: C.sill, mat: M.smooth }, ac: acAt(k + i, y) }))));
        wallW(B, Fp, 0, Fp.len, 0, COP, o2, { mat: M.brick, color: C.rear });
        B.box(M.smooth, C.coping, Fp, 0, Fp.len, COP - 0.05, COP + 0.05, -0.3, 0.05, 'ftd');
        k += 3;
      };
      for (const [b0, b1] of bows) {
        piece(new Frame(Fe.xz(u), Fe.xz(b0)), flatWins.filter((x) => x > u + 0.5 && x < b0 - 0.5).map((x) => x - u));
        const pts = arc(b0, b1, 1.2, 5);
        for (let j = 0; j < 5; j++) {
          const Fk = new Frame(Fe.xz(...pts[j]), Fe.xz(...pts[j + 1]));
          piece(Fk, j >= 1 && j <= 3 ? [Fk.len / 2] : []);
        }
        flatRoof(B, pts.map(([a, w]) => Fe.xz(a, w)).reverse(), DECK, { color: C.roof });
        collide(ctx, pts.map(([a, w]) => Fe.xz(a, w)), COP);
        u = b1;
      }
      piece(new Frame(Fe.xz(u), Fe.xz(Fe.len)), flatWins.filter((x) => x > u + 0.5).map((x) => x - u));
      continue;
    }
    wallW(B, Fe, 0, Fe.len, 0, COP, [], { mat: M.brick, color: C.rear });
  }
  flatRoof(B, court.slice().reverse(), SHOP, { color: C.gravel });     // court floor = dark gravel roof of the base

  // ------------------------------------------------------------------ roof: tar deck, bulkheads, vents
  flatRoof(B, poly, DECK, { color: C.roof });
  const rot = -F.angle;
  for (const [x, z] of [[110.9, -154.0], [124.2, -161.0]]) {
    roofBox(B, x, z, DECK, 3.0, 3.4, 3.0, { rot, color: C.bulk });
    roofBox(B, x, z, DECK + 3.0, 3.2, 3.6, 0.15, { rot, mat: M.metal, color: '#5d5f60' });
    roofBox(B, x, z, DECK + 3.15, 2.2, 3.0, 0.45, { rot, mat: M.metal, color: '#5d5f60' });
  }
  for (const [u, w] of [[3.5, -6], [15.5, -6], [15.0, -12], [18.5, -14]]) { const [x, z] = F.xz(u, w); roofBox(B, x, z, DECK, 0.9, 0.9, 0.8, { rot, color: '#8f8b84' }); }

  collide(ctx, poly, COP);
  for (const bw of BOWS) collide(ctx, arc(bw[0], bw[1], bw[2], bw[3]).map(([a, w]) => F.xz(a, w)), COP, 4.85);
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: F.xz(9.25, 9), look: F.xz(9.25, 0) });
  finish(ctx, B, '313-315-huntington');
}
