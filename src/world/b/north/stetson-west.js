// Stetson West (斯泰森西楼) — NEU residence hall, 5/11 Speare Place, with the Social House / Outtakes dining pavilion.
// Research: research/buildings/stetson-west/spec.md (+ facade-*.json, compare-*.png).
// Massing: BPDA BOS-IR2H6-GATAL-CZVEI (slab parapet 15.8 m, penthouses 17.3 / 18.5 m, pavilion roof 7.5 m with
// five roof monitors to 8.8 m). Facades from Mapillary 2021–2026 + Commons (Piotrus, CC BY-SA 2.5).
import { M, PAL, Batch, Frame, glassCell, wallWithOpenings, glass, doorAt, lamp, stoop, flatRoof, roofBox, collide, label, Signs, finish } from './_kit/index.js';

export const meta = {
  name: 'Stetson West', zh: '斯泰森西楼', region: 'north',
  sources: [
    'mapillary:1159825509620084', 'mapillary:1686376946328793', 'mapillary:1783073370055135', 'mapillary:955570055191068',
    'mapillary:1721516502927550', 'mapillary:1696228172131316', 'mapillary:1865636661137348', 'mapillary:846107408168997',
    'mapillary:3915167095370574', 'mapillary:28689274710750499', 'mapillary:298995138594224',
    'commons:File:Stetson West Rear Northeastern University.jpg', 'commons:File:Stetson West Northeastern University.jpg',
    'bpda:BOS-IR2H6-GATAL-CZVEI',
  ],
};
export const replaces = ['w29809231'];
export const claimsPois = ['Social House at Stetson West', 'Outtakes at Stetson West'];

// ------------------------------------------------------------------------------------------- measurements
const WALL = '#d8d3ca';        // painted brick (sunlit #ece4d6, shade #c0b7b0)
const SPAND = '#2b2d2f';       // dark spandrel panels in the window strips
const FRAME = '#1f2122';       // black/bronze window frames
const COPING = '#3a3b3c';
const COPPER = '#8a4f2e';      // pavilion fascia (edge faces only)
const ROOFC = '#d2d0ca';       // pavilion membrane roof (light grey/white in the ortho)
const MULL = '#7a4a2c';        // pavilion curtain-wall mullions (bronze/copper)
const GRANITE = '#cfcac4';     // light granite piers
const PERGOLA = '#8d9195';
const H = 15.5, ROOF = 15.2, LOW = 7.5, MON = 8.8;
const SY0 = 0.3, FH = 3.2, NF = 4, SPH = 0.9;       // window strips: base, floor height, floors, spandrel height

// slab corners (OSM) and pavilion ring (OSM vertices 14..4, outward-consistent order)
const SW = [-122.4, -96.8], NW = [-143.6, -136.1], NE = [-128.2, -144.3], SE = [-107.4, -104.9];
const SLAB = [SW, NW, NE, SE];
const LOWP = [[-114.8, -118.4], [-113.5, -119.1], [-112.5, -119.7], [-111.2, -117.2], [-95.8, -125.5], [-94.4, -126.2],
  [-98.4, -133.5], [-96.0, -134.8], [-93.87, -137.17], [-103.77, -155.47], [-126.9, -141.8]];   // party vertices nudged 0.15 m E into stetson-east's inset party wall (no slit)

export async function build(ctx) {
  const B = new Batch();
  // Bs: entry terrace, steps, pergolas, signs, lamps (kept from JS in the Blender source, see
  // research/buildings/stetson-west/facades.py); B: the building itself (replaced by the Blender facades when the GLB exists)
  const Bs = new Batch();
  const S = new Signs(1024, 512);
  const bronze = { font: '600 64px "Helvetica Neue", Arial, sans-serif', fg: '#4a3a2c', h: 76, pad: 8 };
  const sStetson = S.text('STETSON', bronze), sHall = S.text('HALL', bronze), sWest = S.text('WEST', bronze);
  const sNeu = S.text('Northeastern  |  Stetson West', { font: '600 44px Arial, sans-serif', fg: '#f2efe8', bg: '#1d1d1f', h: 72, pad: 26 });
  const sSocial = S.text('SOCIAL HOUSE', { font: '700 58px Arial, sans-serif', fg: '#f4ecdc', h: 72, pad: 10 });
  const sOut = S.text('outtakes', { font: '700 62px Arial, sans-serif', fg: '#f4ecdc', h: 72, pad: 10 });
  const sMural = S.draw(300, 150, (g, x, y) => {             // 2026: "DREAM BIG" mural panel behind the courtyard glass
    g.fillStyle = '#1e2124'; g.fillRect(x, y, 300, 150);
    g.font = '900 54px "Comic Sans MS", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const cols = ['#f2a7c3', '#f6d35b', '#7ec8e3', '#f48c5f', '#b9a5f0'];
    'DREAM'.split('').forEach((c, i) => { g.fillStyle = cols[i % 5]; g.fillText(c, x + 70 + i * 40, y + 42 + (i % 2) * 6); });
    'BIG'.split('').forEach((c, i) => { g.fillStyle = cols[(i + 2) % 5]; g.fillText(c, x + 110 + i * 40, y + 92); });
    g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(x + 150, y + 112); g.lineTo(x + 162, y + 146); g.lineTo(x + 140, y + 146); g.fill();
  });

  // ---------------------------------------------------------------- slab: window strip helper
  // one continuous vertical strip u0..u0+w: per floor a dark charcoal spandrel + glass cropped from the dark part of the
  // shared atlas cell (no light muntin grid / curtain edges) with thin dark mullions -> reads as one dark band
  // (same treatment as speare-hall / stetson-east).
  let vi = 0;
  const dglass = (F, u0, u1, y0, y1, w) => {
    const c = glassCell('fixed', (vi = (vi * 5 + 3) % 8)), cw = c[2] - c[0], ch = c[3] - c[1];
    const a = c[0] + cw * 0.25, b = c[0] + cw * 0.75, v0 = c[1] + ch * 0.03, v1 = c[1] + ch * 0.28;
    B.quad(M.glass, '#fff', F, [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]], [[a, v0], [b, v0], [b, v1], [a, v1]]);
  };
  const strip = (F, ops, u0, w, { j0 = 0, ac = [] } = {}) => {
    const u1 = u0 + w, gw = -0.13, y0 = SY0 + j0 * FH, y1 = SY0 + NF * FH;
    ops.push({ u0, u1, y0, y1, depth: 0.15, noSill: false });
    for (let j = j0; j < NF; j++) {
      const yf = SY0 + j * FH, yg = yf + SPH, yt = yf + FH;
      B.quad(M.dark, SPAND, F, [[u0, yf, gw], [u1, yf, gw], [u1, yg, gw], [u0, yg, gw]]);
      const um = (u0 + u1) / 2, ym = yg + (yt - yg) * 0.62;
      dglass(F, u0, um, yg, ym, gw - 0.005); dglass(F, um, u1, yg, ym, gw - 0.005);
      dglass(F, u0, um, ym, yt, gw - 0.005); dglass(F, um, u1, ym, yt, gw - 0.005);
      const fw = gw + 0.02;
      B.box(M.dark, FRAME, F, um - 0.02, um + 0.02, yg, yt, gw, fw, 'flr');
      B.box(M.dark, FRAME, F, u0, u1, ym - 0.015, ym + 0.015, gw, fw, 'ftd');
      if (ac.includes(j)) B.box(M.smooth, '#c9c6bd', F, um - 0.75, um - 0.1, yg + 0.05, yg + 0.45, gw - 0.1, 0.12);
    }
  };
  const top = (F) => {   // coping + inner parapet face
    B.box(M.metal, COPING, F, -0.05, F.len + 0.05, H - 0.22, H + 0.02, -0.35, 0.06, 'ftd');
    B.quad(M.smooth, WALL, F, [[F.len, ROOF, -0.3], [0, ROOF, -0.3], [0, H - 0.22, -0.3], [F.len, H - 0.22, -0.3]]);
  };

  // ---------------------------------------------------------------- W facade (edge 7, main, 44.65 m)
  const FW = new Frame(NW, SW);
  {
    const ops = [];
    const pitch = 3.66, sw = 2.4, first = 1.15;
    for (let k = 0; k < 12; k++) {
      const u0 = first + k * pitch;
      strip(FW, ops, u0, sw, { j0: k === 2 || k === 3 ? 1 : 0, ac: k === 0 || k === 1 || k === 7 ? [0] : k === 10 ? [1] : [] });
    }
    // entrance lobby (u 9.0..14.9): recessed glazed front behind a light concrete portal frame
    const e0 = 9.0, e1 = 14.9, eT = 3.5, ED = 1.2;
    ops.push({ u0: e0, u1: e1, y0: 0, y1: eT, depth: ED, noSill: true });
    const yb = 0.95;
    for (let u = e0; u < e1 - 0.01; u += (e1 - e0) / 4) glass(B, FW, u + 0.04, u + (e1 - e0) / 4 - 0.04, yb, eT - 0.1, -ED + 0.02, 'store');
    for (let i = 0; i <= 4; i++) { const u = e0 + i * (e1 - e0) / 4; B.box(M.metal, FRAME, FW, u - 0.05, u + 0.05, yb, eT, -ED, -ED + 0.08, 'flr'); }
    B.box(M.metal, FRAME, FW, e0, e1, yb + 2.35, yb + 2.45, -ED, -ED + 0.08, 'ftd');
    B.box(M.metal, '#5c5f62', FW, 11.0, 12.9, yb, yb + 2.35, -ED + 0.02, -ED + 0.07, 'f');     // pair of glass doors (frame)
    glass(B, FW, 11.08, 11.92, yb + 0.1, yb + 2.25, -ED + 0.08, 'door'); glass(B, FW, 11.98, 12.82, yb + 0.1, yb + 2.25, -ED + 0.08, 'door');
    B.quad(M.dark, '#3a3632', FW, [[e0, yb, -ED], [e1, yb, -ED], [e1, yb, 0], [e0, yb, 0]]);   // lobby floor
    const PF = '#bdbab3';
    B.box(M.smooth, PF, FW, e0 - 0.35, e0, 0, eT + 0.45, -0.05, 0.6);
    B.box(M.smooth, PF, FW, e1, e1 + 0.35, 0, eT + 0.45, -0.05, 0.6);
    B.box(M.smooth, PF, FW, e0 - 0.35, e1 + 0.35, eT, eT + 0.45, -0.05, 0.6, 'ftdlr');
    S.quad(Bs, FW, (e0 + e1) / 2, eT + 0.07, 0.32, sNeu, { w: 0.62 });
    lamp(Bs, FW, 8.5, 2.6);
    lamp(Bs, FW, 15.4, 2.6);
    wallWithOpenings(B, FW, 0, FW.len, 0, H, ops, { mat: M.smooth, color: WALL, depth: 0.15 });
    top(FW);
    // raised entry terrace (top 0.95) + wide granite steps to the sidewalk, with iron rails
    const TT = 0.95, TD = 3.6;
    Bs.box(M.stone, '#9c6a5a', FW, 1.5, 8.0, 0, TT, 0, TD, 'ftlr');
    Bs.box(M.stone, '#9c6a5a', FW, 20.0, 23.0, 0, TT, 0, TD, 'ftlr');
    ctx.walkable.addFlat([FW.xz(1.5, 0), FW.xz(23, 0), FW.xz(23, TD), FW.xz(1.5, TD)], TT);
    stoop(Bs, FW, 14, { y0: 0.15, top: TT, n: 5, wb: 12, tread: 0.32, land: TD, mat: M.stone, color: '#a7a39b', ctx, cheeks: false });
    ctx.colliders.addPolyline([FW.xz(1.5, 0), FW.xz(1.5, TD), FW.xz(8, TD)], 0, TT - 0.4);
    ctx.colliders.addPolyline([FW.xz(20, TD), FW.xz(23, TD), FW.xz(23, 0)], 0, TT - 0.4);
    // grey timber pergolas flanking the entrance (double posts, beams, rafters)
    for (const [p0, p1] of [[2.3, 8.3], [15.8, 22.3]]) {
      const pt = 3.35, pd = 3.3;
      for (const u of [p0, (p0 + p1) / 2, p1]) for (const du of [-0.17, 0.17]) {
        Bs.box(M.smooth, PERGOLA, FW, u + du - 0.09, u + du + 0.09, TT, pt, pd - 0.09, pd + 0.09);
        const [x, z] = FW.xz(u + du, pd); ctx.colliders.addCircle(x, z, 0.12, TT, pt);
      }
      for (const w of [pd - 0.17, pd + 0.17]) Bs.box(M.smooth, PERGOLA, FW, p0 - 0.6, p1 + 0.6, pt - 0.3, pt, w - 0.06, w + 0.06);
      for (let u = p0 - 0.4; u <= p1 + 0.41; u += 0.6) Bs.box(M.smooth, PERGOLA, FW, u - 0.05, u + 0.05, pt, pt + 0.22, 0.15, pd + 0.6);
    }
  }

  // ---------------------------------------------------------------- end facades S (edge 0) and N (edge 6)
  const ends = [new Frame(SW, SE), new Frame(NE, NW)];
  ends.forEach((F, idx) => {
    const ops = [];
    const cs = idx === 0 ? [4.2, 7.6, 11.0] : [4.4, 7.8, 11.2];           // strip left edges (seen from outside)
    cs.forEach((u0, k) => strip(F, ops, u0, 2.5, { j0: k === 0 ? 1 : 0, ac: idx === 1 && k === 0 ? [1] : [] }));
    // glazed entry door at the bottom of the first strip
    const u0 = cs[0], u1 = u0 + 2.5;
    ops.push({ u0, u1, y0: 0, y1: SY0 + FH, depth: 0.3, noSill: true });
    B.quad(M.metal, SPAND, F, [[u0, 2.45, -0.28], [u1, 2.45, -0.28], [u1, SY0 + FH, -0.28], [u0, SY0 + FH, -0.28]]);
    glass(B, F, u0 + 0.05, u0 + 1.0, 0.15, 2.4, -0.27, 'door');
    glass(B, F, u0 + 1.05, u1 - 0.05, 0.15, 2.4, -0.27, 'fixed', 7);
    B.box(M.metal, FRAME, F, u0 + 0.98, u0 + 1.06, 0.1, 2.45, -0.3, -0.24, 'flr');
    wallWithOpenings(B, F, 0, F.len, 0, H, ops, { mat: M.smooth, color: WALL, depth: 0.15 });
    top(F);
    // "STETSON / HALL / WEST" bronze letters near the W corner
    const uS = idx === 0 ? 1.5 : F.len - 1.5;
    S.quad(Bs, F, uS, 2.62, 0.2, sStetson, { w: 0.03 }); S.quad(Bs, F, uS, 2.34, 0.2, sHall, { w: 0.03 }); S.quad(Bs, F, uS, 2.06, 0.2, sWest, { w: 0.03 });
    for (const u of [cs[1] - 0.45, cs[2] - 0.45, cs[2] + 2.95]) lamp(Bs, F, u, 2.5, { s: 0.6 });
  });

  // ---------------------------------------------------------------- E facade of the slab (edge 1 + above the pavilion)
  {
    const F = new Frame(SE, NE);
    const ops = [];
    const pitch = 3.66, sw = 2.4, first = 1.1, cut = 15.4;
    for (let k = 0; k < 12; k++) { const u0 = first + k * pitch; strip(F, ops, u0, sw, { j0: u0 + sw > cut ? 2 : 0 }); }
    wallWithOpenings(B, F, 0, cut, 0, H, ops, { mat: M.smooth, color: WALL, depth: 0.15 });
    wallWithOpenings(B, F, cut, F.len, LOW, H, ops, { mat: M.smooth, color: WALL, depth: 0.15 });
    top(F);
  }
  flatRoof(B, SLAB, ROOF, { color: '#9d9b95' });
  // penthouses (BPDA): stair/mech bulkhead 12 x 4.7 m (top 17.3) and elevator overrun (top 18.5)
  {
    const c = [(-123 - 117.4 - 127.2 - 121.5) / 4, (-118.7 - 108.2 - 116.6 - 106.0) / 4];
    const ang = Math.atan2(SW[1] - NW[1], SW[0] - NW[0]);
    roofBox(B, c[0], c[1], ROOF, 12.0, 4.7, 17.3 - ROOF, { rot: -ang, color: '#bdb9b1' });
    roofBox(B, -126.6, -120.7, ROOF, 3.0, 1.9, 18.5 - ROOF, { rot: -ang, color: '#bdb9b1' });
    roofBox(B, -131.5, -125.0, ROOF, 1.6, 1.2, 0.9, { rot: -ang, color: '#8f8d88' });
  }
  collide(ctx, SLAB, H);

  // ---------------------------------------------------------------- dining pavilion (Social House / Outtakes)
  const P = LOWP;
  // S courtyard curtain wall (edge 2, 19.06 m)
  {
    const F = new Frame(P[3], P[5]);
    const gw = -0.12, gT = 6.1, piers = [[14.8, 15.8], [18.1, F.len]];
    const runs = [[0, 14.8], [15.8, 18.1]];
    const mul = [0, 3.3, 6.6, 8.3, 11.9, 14.8, 15.8, 18.1];
    for (const [a, b] of runs) for (let i = 0; i < mul.length - 1; i++) {
      const u0 = Math.max(a, mul[i]), u1 = Math.min(b, mul[i + 1]);
      if (u1 - u0 < 0.2) continue;
      for (const [y0, y1] of [[0.15, 2.6], [2.6, 5.0], [5.0, gT]]) {
        if (y0 < 5 && u0 >= 9.0 && u1 <= 14.8 && u1 > 9.0) continue;          // mural panel zone
        glass(B, F, u0 + 0.04, u1 - 0.04, y0 + 0.03, y1 - 0.03, gw, 'store');
      }
    }
    // mural panel (2026) in bays u 8.3..14.8 below the top transom
    B.quad(M.dark, '#1e2124', F, [[8.3, 0.15, gw], [14.8, 0.15, gw], [14.8, 5.0, gw], [8.3, 5.0, gw]]);
    S.quad(Bs, F, 11.55, 1.2, 3.2, sMural, { w: gw + 0.02, wm: 6.0 });
    for (const u of mul) B.box(M.metal, MULL, F, u - 0.06, u + 0.06, 0, gT, gw - 0.02, gw + 0.1, 'flr');
    for (const y of [0.15, 2.6, 5.0, gT]) for (const [a, b] of runs) B.box(M.metal, MULL, F, a, b, y - 0.05, y + 0.05, gw - 0.02, gw + 0.1, 'ftd');
    B.box(M.metal, '#c8c23a', F, 0.1, 14.7, 0.55, 0.68, gw - 0.1, gw - 0.04, 'f');            // yellow ledge band inside
    for (const [a, b] of piers) B.box(M.stone, GRANITE, F, a, b, 0, LOW - 1.3, -0.2, 0.15);
    B.quad(M.smooth, WALL, F, [[0, gT, -0.15], [F.len, gT, -0.15], [F.len, LOW, -0.15], [0, LOW, -0.15]]);
    // copper fascia canopy, 1.4 m deep, running across the corner notch to the slab
    B.box(M.metal, COPPER, F, -2.75, F.len + 0.3, LOW - 1.3, LOW + 0.1, -3.0, 1.4, 'fdlr');
    B.quad(M.roof, ROOFC, F, [[-2.75, LOW + 0.1, 1.4], [F.len + 0.3, LOW + 0.1, 1.4], [F.len + 0.3, LOW + 0.1, -3.0], [-2.75, LOW + 0.1, -3.0]]);
    S.quad(Bs, F, 0.4, LOW - 1.05, 0.62, sSocial, { w: 1.43 });
  }
  // corner notch (Social House entrance) — two short glazed faces with orange frames
  {
    const F1 = new Frame(P[0], P[2]), F2 = new Frame(P[2], P[3]);
    for (const F of [F1, F2]) {
      glass(B, F, 0.05, F.len - 0.05, 0.15, LOW - 1.4, -0.05, 'store');
      for (const u of [0.03, F.len / 2, F.len - 0.03]) B.box(M.metal, '#c8642a', F, u - 0.05, u + 0.05, 0.15, LOW - 1.3, -0.08, 0.02, 'flr');
      B.box(M.metal, '#c8642a', F, 0, F.len, 2.45, 2.55, -0.08, 0.02, 'ftd');
      B.quad(M.smooth, WALL, F, [[0, LOW - 1.3, -0.1], [F.len, LOW - 1.3, -0.1], [F.len, LOW, -0.1], [0, LOW, -0.1]]);
    }
    glass(B, F1, 0.5, 2.1, 0.15, 2.4, -0.02, 'door');
    for (let i = 0; i < 3; i++) B.box(M.glow, '#f2c230', F2, 0.5 + i * 0.8, 0.62 + i * 0.8, 0.6, 2.2, -0.12, -0.06, 'f');   // yellow lit fins (Commons)
  }
  // E face (edge 3) with the Outtakes door, + two short jogs
  {
    const F = new Frame(P[5], P[6]);
    const ops = [doorAt(B, F, 1.4, 0.15, { w: 1.9, h: 2.6, glassDoor: true, color: '#c8642a', depth: 0.25 })];
    ops.push({ u0: 2.6, u1: 7.6, y0: 0.6, y1: 5.6, depth: 0.15 });
    glass(B, F, 2.65, 5.1, 0.65, 5.55, -0.12, 'store'); glass(B, F, 5.1, 7.55, 0.65, 5.55, -0.12, 'store');
    B.box(M.metal, MULL, F, 5.05, 5.15, 0.6, 5.6, -0.13, -0.05, 'flr');
    wallWithOpenings(B, F, 0, F.len, 0, LOW, ops, { mat: M.smooth, color: WALL, depth: 0.15 });
    B.box(M.metal, COPPER, F, -0.3, F.len, LOW - 1.3, LOW + 0.1, -0.2, 0.35, 'fdlr');
    B.quad(M.roof, ROOFC, F, [[-0.3, LOW + 0.1, 0.35], [F.len, LOW + 0.1, 0.35], [F.len, LOW + 0.1, -0.2], [-0.3, LOW + 0.1, -0.2]]);
    S.quad(Bs, F, 1.4, 3.05, 0.5, sOut, { w: 0.05 });
    lamp(Bs, F, 2.65, 2.4, { s: 0.7 });
    for (const [a, b] of [[P[6], P[7]], [P[7], P[8]]]) {
      const G = new Frame(a, b);
      wallWithOpenings(B, G, 0, G.len, 0, LOW, [], { mat: M.smooth, color: WALL });
      B.box(M.metal, COPING, G, -0.05, G.len + 0.05, LOW - 0.15, LOW + 0.1, -0.3, 0.05, 'ftd');
    }
  }
  // N face (edge 5, service yard) with the five roof monitors
  {
    const F = new Frame(P[9], P[10]);
    const ops = [];
    const mons = [0, 1, 2, 3, 4].map((k) => 6.0 + k * 3.7);
    for (const u0 of mons) {
      // tall dark glazed bays between white fins, nearly full height (reads as a colonnade from Hemenway St)
      ops.push({ u0, u1: u0 + 3.0, y0: 0.6, y1: LOW, depth: 0.5 });
      B.quad(M.metal, SPAND, F, [[u0, 0.15, -0.46], [u0 + 3.0, 0.15, -0.46], [u0 + 3.0, 0.6, -0.46], [u0, 0.6, -0.46]]);
      for (const [a, b] of [[0.6, 4.4], [4.4, LOW]]) { glass(B, F, u0, u0 + 1.5, a, b, -0.48, 'fixed', 7); glass(B, F, u0 + 1.5, u0 + 3.0, a, b, -0.48, 'fixed', 7); }
      B.box(M.metal, FRAME, F, u0, u0 + 3.0, 4.35, 4.45, -0.48, -0.42, 'ftd');
    }
    // service doors (roll-up + two steel doors) outside the glazed bays
    ops.push({ u0: 1.2, u1: 4.2, y0: 0.15, y1: 3.3, depth: 0.2, noSill: true });
    B.quad(M.metal, '#6a6d6b', F, [[1.2, 0.15, -0.18], [4.2, 0.15, -0.18], [4.2, 3.3, -0.18], [1.2, 3.3, -0.18]]);
    ops.push(doorAt(B, F, 5.0, 0.15, { w: 0.9, h: 2.3, color: '#4b5048' }));
    ops.push(doorAt(B, F, 24.9, 0.15, { w: 1.0, h: 2.3, color: '#4b5048' }));
    wallWithOpenings(B, F, 0, F.len, 0, LOW, ops, { mat: M.smooth, color: WALL, depth: 0.15 });
    B.box(M.metal, COPING, F, -0.05, F.len + 0.05, LOW - 0.15, LOW + 0.1, -0.3, 0.05, 'ftd');
    // monitors: glazed north end above the roof, white sides & slab roof, running 13 m back (parallel to the slab)
    const D = 13;
    for (const u0 of mons) {
      const u1 = u0 + 3.0;
      glass(B, F, u0, u0 + 1.5, LOW, MON - 0.35, -0.48, 'fixed', 7); glass(B, F, u0 + 1.5, u1, LOW, MON - 0.35, -0.48, 'fixed', 7);
      B.box(M.smooth, '#e4e0d8', F, u0 - 0.15, u1 + 0.15, MON - 0.35, MON, -D, 0.3, 'fdlrb');
      B.quad(M.roof, '#a9a7a1', F, [[u0 - 0.15, MON, 0.3], [u1 + 0.15, MON, 0.3], [u1 + 0.15, MON, -D], [u0 - 0.15, MON, -D]]);
      B.box(M.smooth, WALL, F, u0 - 0.15, u0 + 0.0, 0.15, MON - 0.35, -D, 0.3, 'flr');
      B.box(M.smooth, WALL, F, u1, u1 + 0.15, 0.15, MON - 0.35, -D, 0.3, 'flr');
      B.quad(M.smooth, WALL, F, [[u1, LOW, -D], [u0, LOW, -D], [u0, MON - 0.35, -D], [u1, MON - 0.35, -D]]);
    }
  }
  flatRoof(B, P, LOW, { color: ROOFC });
  collide(ctx, P, LOW);

  label(ctx, { name: 'Stetson West', zh: '斯泰森西楼', poly: SLAB, view: FW.xz(12, 13), look: FW.xz(12, 0) });
  finish(ctx, B, 'stetson-west');
  finish(ctx, Bs, 'stetson-west-site');
}
