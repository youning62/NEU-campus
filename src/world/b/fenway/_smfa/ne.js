// The 1927 School building along Museum Road (a 0..58.5, d 0..19.8): two end pavilions (9 m on Museum Rd,
// projecting 0.35 m; big cream sunburst-fan window over two arched ground windows, stone belt / frieze / cornice,
// brick attic, copper hipped roof) joined by a 2-storey arcade: 13 blind brick arches with cream sunburst fanlights
// over 6-light windows, stone imposts, stone belt, 7 tall cream 4x3 windows in blind arches above (one over every
// second ground arch), stone coping; a taller studio block behind (13.2 m, rooftop units + two silver stacks).
// Fenway face (NW pavilion side, 20 m): corner bay with lettering, arched windows with glazed fans, red door,
// frieze inscription "SCHOOL OF THE MUSEUM OF FINE ARTS".
// Sources: Commons DSC00014 (Daderot, CC0), Mapillary 468962214374037, 215886493381993, 309064250678780 (2019),
// 2335933980587768, 1440919404342357 (2026), 139315334902189 (2021), 1178029670955295 (2025); BPDA roof levels.
import { face } from './geo.js';
import { AT } from './mats.js';

const BR = 'smfaBrick', ST = 'smfaStone', CR = 'smfaCream', GL = 'smfaGlass', CU = 'smfaCopper', RF = 'smfaRoof', DK = 'dark', SG = 'smfaSign';

export const NE = { a0: 0, a1: 58.47, d1: 19.8, pw: 9, proj: 0.35, arcTop: 10.65, arcRoof: 9.6, arcBack: 9.5, rearTop: 13.2, nArch: 13 };
const Y = { base: 0.85, belt0: 5.0, belt1: 5.35, frz0: 10.85, cor0: 11.2, cor1: 11.75 };

/** decorated openings on a face; returns holes for the brick wall and draws the trim */
function openings(G, F, items, sc = {}) {
  const holes = [];
  for (const it of items) {
    const u = it.u;
    if (it.t === 'archG' || it.t === 'archGg') {           // ground arched window, solid sunburst or glazed fan
      const w = it.w || 1.9, y0 = it.y0 || 1.15, y1 = it.y1 || 4.5, R = w / 2, yr = y1 - R, rev = 0.22;
      holes.push({ u0: u - R, u1: u + R, y0, y1, arch: true, glass: GL });
      G.sash(CR, F, u - R, u + R, y0, yr, -rev, { nv: 1, nh: 2 });
      G.box(CR, F, u - R, u + R, yr - 0.05, yr + 0.05, -rev, -rev + 0.08);
      G.halfDisc(SG, F, u, R - 0.02, yr, -rev + 0.04, it.t === 'archG' ? AT.fan : AT.fanGlass);
      G.archRing(BR, F, u, R, yr, 0.3, -0.01, 0.045);
      G.box(ST, F, u - R - 0.1, u + R + 0.1, y0 - 0.12, y0, -0.02, 0.07);
    } else if (it.t === 'archU') {                          // tall arched upper window with glazed fan (Fenway face)
      const w = it.w || 1.7, y0 = 6.0, y1 = 10.2, R = w / 2, yr = y1 - R, rev = 0.22;
      holes.push({ u0: u - R, u1: u + R, y0, y1, arch: true, glass: GL });
      G.sash(CR, F, u - R, u + R, y0, yr, -rev, { nv: 1, nh: 3 });
      G.box(CR, F, u - R, u + R, yr - 0.05, yr + 0.05, -rev, -rev + 0.08);
      G.halfDisc(SG, F, u, R - 0.02, yr, -rev + 0.04, AT.fanGlass);
      G.archRing(BR, F, u, R, yr, 0.28, -0.01, 0.045);
      G.box(ST, F, u - R - 0.1, u + R + 0.1, y0 - 0.14, y0, -0.02, 0.08);
    } else if (it.t === 'fanBig') {                         // pavilion window: cream casing + solid sunburst fan
      const w = 2.7, y0 = 5.75, y1 = 10.6, R = w / 2, yr = y1 - R, rev = 0.26;
      holes.push({ u0: u - R, u1: u + R, y0, y1, arch: true, glass: GL });
      G.sash(CR, F, u - R, u + R, y0, yr, -rev, { nv: 3, nh: 4, fw: 0.1, mw: 0.045 });
      G.box(CR, F, u - R, u + R, yr - 0.07, yr + 0.07, -rev, -rev + 0.09);
      G.halfDisc(SG, F, u, R - 0.03, yr, -rev + 0.05, AT.fan);
      G.box(CR, F, u - R - 0.24, u - R, y0, yr, -0.02, 0.1, { bottom: false });
      G.box(CR, F, u + R, u + R + 0.24, y0, yr, -0.02, 0.1, { bottom: false });
      G.archRing(CR, F, u, R, yr, 0.24, -0.02, 0.1, 12);
      G.box(ST, F, u - R - 0.35, u + R + 0.35, y0 - 0.18, y0, -0.02, 0.12);
    } else if (it.t === 'rectU') {                          // arcade upper window in a blind arch
      const w = 2.5, y0 = 5.75, yr = 8.65, R = w / 2, rev = 0.2;
      holes.push({ u0: u - R, u1: u + R, y0, y1: yr + R, arch: true, glass: GL });
      G.sash(CR, F, u - R, u + R, y0, yr, -rev, { nv: 2, nh: 3, fw: 0.09 });
      G.halfDisc(BR, F, u, R + 0.01, yr, -0.1, null, 10);
      G.box(CR, F, u - R, u + R, yr - 0.02, yr + 0.1, -0.12, -0.02);
      G.archRing(BR, F, u, R, yr, 0.28, -0.01, 0.045);
      G.box(ST, F, u - R - 0.1, u + R + 0.1, y0 - 0.14, y0, -0.02, 0.08);
    } else if (it.t === 'rect') {                            // plain rectangular window (backs)
      const w = it.w || 1.6, y0 = it.y0, y1 = it.y1, rev = 0.18;
      holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: GL });
      G.sash(CR, F, u - w / 2, u + w / 2, y0, y1, -rev, { nv: it.nv ?? 1, nh: it.nh ?? 2 });
      G.box(ST, F, u - w / 2 - 0.08, u + w / 2 + 0.08, y0 - 0.12, y0, -0.02, 0.06);
    } else if (it.t === 'panel') {                          // recessed brick panel (frame strips in relief)
      const w = it.w || 1.8, y0 = it.y0 ?? 6.0, y1 = it.y1 ?? 10.3, t = 0.16;
      G.box(BR, F, u - w / 2, u - w / 2 + t, y0, y1, 0, 0.06, { back: false });
      G.box(BR, F, u + w / 2 - t, u + w / 2, y0, y1, 0, 0.06, { back: false });
      G.box(BR, F, u - w / 2 + t, u + w / 2 - t, y0, y0 + t, 0, 0.06, { back: false, ends: false });
      G.box(BR, F, u - w / 2 + t, u + w / 2 - t, y1 - t, y1, 0, 0.06, { back: false, ends: false });
    } else if (it.t === 'tablet') {                         // stone tablet in the attic
      G.box(ST, F, u - (it.w || 2.4) / 2, u + (it.w || 2.4) / 2, it.y0, it.y1, 0, 0.05);
    } else if (it.t === 'door') {                           // red door, cream frame, stone stoop
      const w = 1.8, y0 = 0.15, y1 = 3.1, rev = 0.3;
      holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: GL });
      G.panel(SG, F, u - w / 2, u + w / 2, y0, y1 - 0.75, -rev + 0.02, AT.red);
      G.sash(CR, F, u - w / 2, u + w / 2, y0, y1, -rev, { nv: 1, nh: 0, fw: 0.1 });
      G.box(CR, F, u - w / 2, u + w / 2, y1 - 0.8, y1 - 0.7, -rev, -rev + 0.08);
      G.box(ST, F, u - w / 2 - 0.25, u + w / 2 + 0.25, y1, y1 + 0.3, -0.02, 0.1);
      G.box(ST, F, u - 1.4, u + 1.4, 0, 0.15, 0, 1.3);
    } else if (it.t === 'archDoor') {                       // deep arched entry (garage side)
      const w = 2.2, y0 = 0, y1 = 3.7, R = w / 2, yr = y1 - R, rev = 0.9;
      holes.push({ u0: u - R, u1: u + R, y0, y1, arch: true, glass: GL });
      G.sash(DK, F, u - R + 0.05, u + R - 0.05, 0.02, yr, -rev, { nv: 1, nh: 1, fw: 0.07 });
      G.archRing(ST, F, u, R, yr, 0.3, -0.01, 0.06);
    } else if (it.t === 'grille') {
      const w = 0.95, y0 = it.y0, y1 = it.y0 + 0.6;
      holes.push({ u0: u - w / 2, u1: u + w / 2, y0, y1, glass: GL });
      G.sash(DK, F, u - w / 2, u + w / 2, y0, y1, -0.15, { nv: 4, nh: 2, fw: 0.05, mw: 0.03 });
      G.box(ST, F, u - w / 2 - 0.12, u + w / 2 + 0.12, y0 - 0.12, y1 + 0.12, -0.15, -0.05, { back: false });
    } else if (it.t === 'letters') {
      const lw = (it.w || 3.0) / 2, lh = lw / 2;
      G.panel(SG, F, u - lw, u + lw, Y.belt1 + 0.12, Y.belt1 + 0.12 + lh, 0.03, AT.letters);
    }
  }
  void sc;
  return holes;
}

/**
 * Pavilion face: base, belt, frieze, cornice, attic (to attTop), with openings.
 * from: y where the face starts (above the arcade roof for the exposed sides). e0/e1: extend cornice at ends.
 */
function pavFace(G, F, u0, u1, items, { attTop = 13.3, from = 0, e0 = 0, e1 = 0, frieze = null, attItems = [] } = {}) {
  const holes = openings(G, F, items);
  G.wall(BR, F, u0, u1, from, Y.frz0, holes.filter((h) => h.y1 <= Y.frz0 + 0.01), 0.22);
  if (from < Y.base) G.box(ST, F, u0 - e0 * 0.08, u1 + e1 * 0.08, 0, Y.base, -0.02, 0.08);
  if (from < Y.belt0) G.box(ST, F, u0 - e0 * 0.1, u1 + e1 * 0.1, Y.belt0, Y.belt1, -0.02, 0.1);
  G.box(ST, F, u0 - e0 * 0.04, u1 + e1 * 0.04, Y.frz0, Y.cor0, -0.02, 0.04);
  if (frieze) G.panel(SG, F, frieze.u - frieze.w / 2, frieze.u + frieze.w / 2, Y.frz0 + 0.03, Y.cor0 - 0.03, 0.045, AT.frieze);
  G.box(ST, F, u0 - e0 * 0.22, u1 + e1 * 0.22, Y.cor0, Y.cor0 + 0.22, -0.02, 0.22);
  G.box(ST, F, u0 - e0 * 0.45, u1 + e1 * 0.45, Y.cor0 + 0.22, Y.cor1, -0.02, 0.45);
  const ah = openings(G, F, attItems);
  G.wall(BR, F, u0, u1, Y.cor1, attTop, ah, 0.15);
  G.box(ST, F, u0 - e0 * 0.1, u1 + e1 * 0.1, attTop - 0.12, attTop + 0.12, -0.3, 0.1);
}

export function buildNE(G) {
  const { pw, proj, a1, d1, arcTop, arcRoof, arcBack, rearTop } = NE;
  const aA0 = pw, aA1 = a1 - pw;               // arcade between the pavilions
  const att = { nw: 13.3, se: 14.3 };          // SE pavilion attic higher (BPDA 16-19 m vs 13-15 m)

  // ---------------------------------------------------------------- Museum Rd: pavilions
  for (const [pa0, pa1, at, isNW] of [[0, pw, att.nw, true], [aA1, a1, att.se, false]]) {
    const F = face('N', pa0, pa1, -proj);
    const uc = pw / 2;
    pavFace(G, F, 0, pw, [
      { t: 'archG', u: uc - 2.15 }, { t: 'archG', u: uc + 2.15 }, { t: 'fanBig', u: uc },
      { t: 'panel', u: 0.95, w: 1.2, y0: 6.0, y1: 10.4 },
      ...(isNW ? [{ t: 'letters', u: pw - 1.5, w: 2.6 }] : [{ t: 'panel', u: pw - 0.95, w: 1.2, y0: 6.0, y1: 10.4 }]),
    ], { attTop: at, e0: 1, e1: 1, attItems: [{ t: 'tablet', u: uc, w: 2.6, y0: Y.cor1 + 0.4, y1: at - 0.45 }] });
    // returns to the arcade (0.35 m) and the pavilion sides above the arcade roof
    const sideA = isNW ? pw : aA1, kind = isNW ? 'E' : 'W';
    const Fr = face(kind, -proj, arcBack, sideA);
    const uRet0 = Fr.u(-proj), uRet1 = Fr.u(0), ur0 = Math.min(uRet0, uRet1), ur1 = Math.max(uRet0, uRet1);
    G.wall(BR, Fr, ur0, ur1, 0, arcRoof, []);
    G.box(ST, Fr, ur0, ur1, 0, Y.base, -0.02, 0.08, { back: false });
    G.box(ST, Fr, ur0, ur1, Y.belt0, Y.belt1, -0.02, 0.1, { back: false });
    pavFace(G, Fr, 0, Fr.L, [], { attTop: at, from: arcRoof, e0: isNW ? 0 : 1, e1: isNW ? 1 : 0 });
    // copper hipped roof
    const ins = 0.25;
    G.hip(CU, pa0 + ins, pa1 - ins, -proj + ins, d1 - ins, at + 0.05, isNW ? 2.0 : 3.0);
    G.flat(RF, [[pa0, -proj], [pa1, -proj], [pa1, d1], [pa0, d1]], at - 0.1);
  }

  // ---------------------------------------------------------------- Museum Rd: arcade
  {
    const F = face('N', aA0, aA1, 0), L = F.L, n = NE.nArch, sp = L / n;
    const items = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * sp;
      items.push({ t: 'archG', u });
      if (i % 2 === 0) items.push({ t: 'rectU', u });
    }
    const holes = openings(G, F, items);
    G.wall(BR, F, 0, L, 0, arcTop - 0.2, holes, 0.22);
    G.box(ST, F, 0, L, 0, Y.base, -0.02, 0.08, { ends: false });
    G.box(ST, F, 0, L, Y.belt0, Y.belt1, -0.02, 0.1, { ends: false });
    for (let i = 1; i < n; i++) G.box(ST, F, i * sp - 0.32, i * sp + 0.32, 3.45, 3.72, -0.02, 0.07);
    G.box(ST, F, 0, L, arcTop - 0.2, arcTop, -0.25, 0.08, { ends: false });
    // parapet back + arcade roof + skylight monitors
    const Fb = face('S', aA0, aA1, 0.25);
    G.wall(BR, Fb, 0, Fb.L, arcRoof, arcTop - 0.2, []);
    G.flat(RF, [[aA0, 0.25], [aA1, 0.25], [aA1, arcBack], [aA0, arcBack]], arcRoof);
    for (const a of [17.6, 24.6, 31.6, 41.6]) {
      G.blk(RF, a - 0.8, a + 0.8, 3.0, 8.0, arcRoof, arcRoof + 0.5);
      G.blk(GL, a - 0.7, a + 0.7, 3.1, 7.9, arcRoof + 0.5, arcRoof + 1.2, { bottom: false });
    }
  }

  // ---------------------------------------------------------------- studio block behind the arcade
  {
    const Fn = face('N', aA0, aA1, arcBack);   // plain wall above the arcade roof
    G.wall(BR, Fn, 0, Fn.L, arcRoof, rearTop, []);
    G.box(ST, Fn, 0, Fn.L, rearTop - 0.15, rearTop + 0.1, -0.25, 0.08, { ends: false });
    // rear (courtyard / service yard) face d = 19.8; the connector covers a 17.7..33.5 up to its roof
    const Fs = face('S', aA0, aA1, d1);
    const items = [];
    for (let a = aA0 + 1.9; a < aA1 - 1; a += 3.113) {
      if (a > 16.6 && a < 34.6) continue;
      items.push({ t: 'rect', u: Fs.u(a), w: 1.7, y0: 1.2, y1: 3.6, nh: 1 });
      items.push({ t: 'rect', u: Fs.u(a), w: 1.7, y0: 6.0, y1: 10.0, nh: 3 });
    }
    const holes = openings(G, Fs, items);
    G.wall(BR, Fs, 0, Fs.L, 0, rearTop, holes);
    G.box(ST, Fs, 0, Fs.L, Y.belt0, Y.belt1 - 0.15, -0.02, 0.06, { ends: false });
    G.box(ST, Fs, 0, Fs.L, rearTop - 0.15, rearTop + 0.1, -0.25, 0.08, { ends: false });
    G.flat(RF, [[aA0, arcBack], [aA1, arcBack], [aA1, d1], [aA0, d1]], rearTop - 0.05);
    // rooftop units (BPDA 16.5-17.5 m boxes) + the two silver exhaust stacks seen from Museum Rd
    G.blk(RF, 26.2, 30.2, 13.0, 16.6, rearTop, rearTop + 3.4);
    G.blk(RF, 35.5, 40.6, 15.0, 17.6, rearTop, rearTop + 3.6);
    G.blk(RF, 30.6, 35.0, 11.6, 13.4, rearTop, rearTop + 1.6);
    G.blk(DK, 21.0, 25.5, 14.6, 15.4, rearTop, rearTop + 0.9);
    for (const [a, d] of [[32.0, 12.5], [34.2, 12.5]]) {
      const [x, z] = G.W(a, d);
      G.B.cyl(RF, x, z, rearTop + 1.6, rearTop + 7.4, 0.75, 0.75, 14);
      G.B.cyl(RF, x, z, rearTop + 7.4, rearTop + 8.2, 0.82, 0.82, 14);
    }
  }

  // ---------------------------------------------------------------- Fenway face (NW pavilion side) and garage face
  const sideItems = (F, toU, door) => [
    { t: 'archGg', u: toU(2.6), w: 1.7, y1: 4.3 }, { t: 'letters', u: toU(2.6) },
    { t: 'panel', u: toU(2.6), w: 2.2, y0: 6.0, y1: 10.3 },
    { t: 'archGg', u: toU(7.6), w: 1.6, y1: 4.3 }, { t: 'archGg', u: toU(10.6), w: 1.6, y1: 4.3 }, { t: 'archGg', u: toU(17.0), w: 1.6, y1: 4.3 },
    door === 'door' ? { t: 'door', u: toU(13.8) } : { t: 'archDoor', u: toU(13.8) },
    { t: 'archU', u: toU(7.6) }, { t: 'archU', u: toU(10.6) }, { t: 'archU', u: toU(13.8) }, { t: 'archU', u: toU(17.0) },
  ];
  {
    const F = face('W', -proj, d1, 0);
    const toU = (d) => F.u(d);
    pavFace(G, F, 0, F.L, sideItems(F, toU, 'door'), {
      attTop: att.nw, e0: 1, e1: 1, frieze: { u: toU(12.3), w: 5.6 },
      attItems: [{ t: 'grille', u: toU(2.6), y0: Y.cor1 + 0.45 }],
    });
    // pilaster strip closing the corner bay
    G.box(BR, F, toU(5.5), toU(5.95), Y.belt1, Y.frz0, 0, 0.08);
  }
  {
    const F = face('E', -proj, d1, a1);
    const toU = (d) => F.u(d);
    pavFace(G, F, 0, F.L, sideItems(F, toU, 'arch').filter((it) => it.t !== 'letters'), {
      attTop: att.se, e0: 1, e1: 1, attItems: [{ t: 'grille', u: toU(2.6), y0: Y.cor1 + 0.45 }],
    });
    G.box(BR, F, toU(5.95), toU(5.5), Y.belt1, Y.frz0, 0, 0.08);
  }
  // pavilion backs (courtyard / service yard)
  for (const [pa0, pa1, at] of [[0, pw, att.nw], [aA1, a1, att.se]]) {
    const F = face('S', pa0, pa1, d1);
    pavFace(G, F, 0, pw, [
      { t: 'rect', u: 2.4, w: 1.5, y0: 1.2, y1: 3.8 }, { t: 'rect', u: pw - 2.4, w: 1.5, y0: 1.2, y1: 3.8 },
      { t: 'rect', u: pw / 2, w: 2.2, y0: 6.0, y1: 9.8, nv: 2, nh: 3 },
    ], { attTop: at, e0: pa0 === 0 ? 1 : 0, e1: pa0 === 0 ? 0 : 1 });
  }
}
