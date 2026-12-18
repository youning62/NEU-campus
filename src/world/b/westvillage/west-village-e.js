// West Village E (西村E楼) — 10 Leon St. Round-2 1:1 module (westvillage region).
// Spec: research/buildings/west-village-e/spec.md (+ facade-*.json). Massing: BPDA BOS-JWFTR-AK7S5-G3WD6 (shared with the
// WV garage + Behrakis; split by the OSM footprint w29611936).
// Long 8-storey bar along Ruggles St (S face, 95 m) ending in a full-height salmon block on Leon St (E end):
//  - 6 storeys of uniform salmon cast stone (fine panel joints) + a thin set-back grey metal mansard (storeys 7-8) with a
//    light sloped top, over the bar and wrapping the SE corner (Mapillary f2_4 / f2_1 / f1_1);
//  - NE block (Leon St x garage) salmon to the top, 8 storeys, 3 window columns + glazed lounge strip (f3_0);
//  - E face on Leon St: upper storeys cantilever ~2.5 m over a recessed 2-storey base (f2_0 / f2_2 / f3_3);
//  - 4 stacked loggias at the SE corner (storeys 3-6), white-framed glazed bay columns along the S face (f1_0);
//  - N side sits on the WV garage (separate module) up to ~8.7 m; NW rooftop mech enclosure (BPDA 31-35.9 m).
// Glass: pale, low-saturation, white frames (atlas cells -> no facadeKit day-emissive wash).
import * as THREE from 'three';
import { getKit } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'West Village E', zh: '西村E楼', region: 'westvillage',
  sources: ['mapillary:2969136186789157', 'mapillary:1666410538194393', 'mapillary:2096468390990675', 'mapillary:708256215651921',
    'mapillary:1154890030266851', 'mapillary:963453779952842', 'mapillary:688022333989500', 'mapillary:1157789937000380',
    'mapillary:513958856619918', 'mapillary:1419288140046133', 'mapillary:1953244428168233', 'mapillary:5747599201931929',
    'mapillary:1161878336336329',
    'bpda:BOS-JWFTR-AK7S5-G3WD6', 'bpda:ortho-2023', 'esri:world-imagery (reference only)'],
};
export const replaces = ['w29611936'];

// ------------------------------------------------------------------ palette (sampled; see spec.md)
const STONE = '#cc9378';           // uniform salmon cast stone (region: #c48d72 shade .. #d49c7c sun)
const BAND = '#d3a089';            // slightly lighter cast-stone ledges / copings
const GREY = '#a7abab';            // grey metal mansard cladding (f2_4 overcast #76797d, sun ~#a6a9a6)
const SLOPE = '#b3b9bc';           // light sloped mansard top
const WHITE = '#e7e7e2';           // white frames / spandrels of the glazed columns
const GLASS = '#92a5b1';           // pale low-saturation glazing
const FRAME = '#e3e5e3';

// ------------------------------------------------------------------ vertical rhythm (8 storeys, f3_0 count)
const G = 4.6, FH = 3.15;
const Y = (f) => (f <= 0 ? 0 : G + (f - 1) * FH);
const EAVE = Y(6);                 // 20.35 top of salmon (bar)
const CORN = 21.0;                 // cornice / mansard foot
const MANS = 26.6, MTOP = 28.3;    // mansard vertical face top, sloped top (BPDA 28.5-28.7)
const TTOP = Y(8), TPAR = 27.9;    // NE block: top floor ceiling, parapet
const GAR = 8.7;                   // WV garage roof (garden) height against the N side
const OVH = 2.8;                   // E face cantilever over the 2-storey base

// footprint corners (OSM w29611936)
const SW = [-254.6, 346.7], SE = [-170.9, 392.2], NE = [-169.1, 369.7], NM = [-177.9, 365.3], N1 = [-185.0, 361.8],
  N2 = [-186.3, 364.7], N3 = [-229.9, 342.8], N4 = [-236.9, 336.2], N5 = [-245.0, 331.2], NW = [-246.9, 330.2];

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-e');
  const fp = K.footprint('w29611936');
  if (!fp) { console.warn('[b/westvillage/west-village-e] footprint w29611936 missing'); return; }
  const P = fp.p;

  // ---- materials (own keys)
  K.mat('wveStone', { color: STONE, tex: 'stone', T: 0.68 * 8, course: 0.68, joint: 0.68 * 8, rough: 0.86 });
  K.mat('wveBand', { color: BAND, rough: 0.82 });
  K.mat('wveGrey', { color: GREY, tex: 'stone', T: 6, course: 3.0, joint: 1.0, rough: 0.55, metal: 0.25 });
  K.mat('wveSlope', { color: SLOPE, rough: 0.5, metal: 0.3 });
  K.mat('wveWhite', { color: WHITE, rough: 0.7 });
  K.mat('wveRoof', { color: '#4e4d4a', rough: 0.95 });
  K.mat('wveSoffit', { color: '#5a5d5f', rough: 0.6, metal: 0.3 });   // dark grey metal soffit / fascia
  const S = 'wveStone';

  // ---- atlas cells
  const cWin = K.cell({ type: 'glass', cw: 2.3, ch: 1.85, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 1, mh: [0.22], blinds: 0.45 });
  const cWinG = K.cell({ type: 'glass', cw: 2.5, ch: 2.1, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 1, mh: [0.2], blinds: 0.35 });
  const cWinN = K.cell({ type: 'glass', cw: 0.9, ch: 1.6, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 0, mh: [0.22], blinds: 0.4 });
  const cRib = K.cell({ type: 'glass', cw: 1.6, ch: 1.5, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 0, mh: [0.22], blinds: 0.4 });
  const cCol = K.cell({ cw: 3.2, ch: FH, wall: WHITE, tex: 'plain', openings: [{ r: [0.1, 0.65, 3.1, 3.07], glass: GLASS, frame: FRAME, frameW: 0.07, mv: 2, mh: [0.2], blinds: 0.35 }] });
  const cMans = K.cell({ type: 'glass', cw: 1.5, ch: 1.5, glass: GLASS, frame: '#c9cccd', frameW: 0.08, mv: 1, mh: [], blinds: 0.4 });
  const cBayF = K.cell({ type: 'glass', cw: 1.35, ch: 1.85, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 1, mh: [0.22], blinds: 0.4 });
  const cBayS = K.cell({ type: 'glass', cw: 0.8, ch: 1.85, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 0, mh: [0.22], blinds: 0.4 });
  const cStrip = K.cell({ type: 'glass', cw: 1.3, ch: FH, glass: GLASS, frame: FRAME, frameW: 0.08, mv: 0, mh: [0.32, 0.95] });
  const cDoor = K.cell({ cw: 2.0, ch: 3.0, wall: '#9a9d9e', tex: 'plain', openings: [{ r: [0.1, 0.0, 1.9, 2.3], kind: 'door', frame: '#cfd2d2', mv: 1, mh: [] }, { r: [0.1, 2.4, 1.9, 2.9], glass: GLASS, frame: '#cfd2d2', mv: 1, mh: [] }] });

  // ---- helpers
  function E(a, b) {
    let e = K.edge(a, b);
    if (pointInPoly(e.mid[0] + e.nx * 0.3, e.mid[1] + e.nz * 0.3, P)) e = K.edge(b, a);
    return e;
  }
  function slab(e, u0, u1, y0, y1, out, inset, k) {
    const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2);
    B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k);
  }
  /** sub-edge of e from u0..u1, shifted d along the normal, keeping e's orientation */
  function sub(e, u0, u1, d = 0) { const s = K.edge(K.at(e, u0, d), K.at(e, u1, d)); s.nx = e.nx; s.nz = e.nz; s.angle = e.angle; return s; }
  const punch = (e, u0, u1, y0, y1, cols, rows, win, litP = 0.35) => {
    if (u1 - u0 < 0.05 || y1 - y0 < 0.05) return;
    B.punched(e, { u0, u1, y0, y1, cols, rows, wall: S, win, litP, sill: { k: 'wveBand', h: 0.07, out: 0.05, ext: 0.04 } });
  };
  const W1 = { w: 2.3, h: 1.85, sill: 0.7, cell: cWin, depth: 0.14 };
  const WG = { w: 2.5, h: 2.1, sill: 1.0, cell: cWinG, depth: 0.14 };
  const WN = { w: 0.9, h: 1.6, sill: 0.85, cell: cWinN, depth: 0.14 };
  /** salmon cornice band on top of a salmon run */
  const cornice = (e, u0, u1, y = EAVE, y1 = CORN) => { B.wall(e, u0, u1, y, y1 - 0.15, S); slab(e, u0 - 0.03, u1 + 0.03, y1 - 0.25, y1, 0.14, 0.2, 'wveBand'); };
  /** white-framed glazed bay column projecting `out` m over storeys f0..f1-1 (cells on its face, white returns, slabs) */
  function column(e, u0, u1, f0, f1, out = 0.35) {
    const s = sub(e, u0, u1, out);
    B.grid(s, { u0: 0, u1: s.len, y0: Y(f0), y1: Y(f1), cols: 1, rows: f1 - f0, cell: cCol, off: 0, litP: 0.4 });
    for (const u of [u0, u1]) { const [x, z] = K.at(e, u, out / 2); B.box(0.08, Y(f1) - Y(f0), out, x, Y(f0), z, e.angle, 'wveWhite'); }
    slab(e, u0 - 0.04, u1 + 0.04, Y(f1), Y(f1) + 0.2, out + 0.04, 0, 'wveWhite');
    slab(e, u0 - 0.04, u1 + 0.04, Y(f0) - 0.2, Y(f0), out + 0.04, 0, 'wveWhite');
  }

  // ================================================================ SOUTH FACE (Ruggles St, 95.3 m; f1_0 / f1_1 / f1_3)
  const eS = E(SW, SE), LS = eS.len;
  {
    // bays of ~4.3 m alternating: white-spandrel glazed column (3.2 m, storeys 2-6) | punched 2-pane window (rect f1_0)
    const uL = LS - 5.4;                                  // loggia zone starts here (4.4 m wide + 1.0 m corner pier)
    const n = Math.round(uL / 4.3), bw = uL / n;
    for (let i = 0; i < n; i++) {
      const u0 = i * bw, u1 = u0 + bw, colBay = i % 2 === 0;
      punch(eS, u0, u1, 0, G, 1, 1, colBay ? { ...WG, w: 2.8 } : WG, 0.4);
      if (colBay && !(u0 > 8 && u1 < 31)) {
        B.wall(eS, u0, u1, G, EAVE, S);
        column(eS, u0 + (bw - 3.2) / 2, u0 + (bw + 3.2) / 2, 1, 6, 0.25);
      } else if (u0 > 8 && u1 < 31) {                    // 2nd-floor ribbon (f1_0, west third)
        const sub2 = sub(eS, u0, u1);
        B.wall(eS, u0, u1, G, G + 0.8, S); B.wall(eS, u0, u1, G + 2.3, Y(2), S);
        B.grid(sub2, { u0: 0, u1: bw, y0: G + 0.8, y1: G + 2.3, cols: Math.round(bw / 1.6), rows: 1, cell: cRib, off: -0.08, litP: 0.4 });
        if (colBay) { B.wall(eS, u0, u1, Y(2), EAVE, S); column(eS, u0 + (bw - 3.2) / 2, u0 + (bw + 3.2) / 2, 2, 6, 0.25); }
        else punch(eS, u0, u1, Y(2), EAVE, 1, 4, W1);
      } else punch(eS, u0, u1, G, EAVE, 1, 5, W1);
    }
    // ribbon sill / head bands
    slab(eS, 8 + (bw - 8 % bw) % bw, 31 - (31 % bw), G + 0.72, G + 0.8, 0.06, 0, 'wveBand');
    // SE corner: ground + 2nd storey punched (with the corner pier), loggias storeys 3-6 (recess 1.5 m, slab + glass guard)
    punch(eS, uL, LS, 0, G, 1, 1, WG, 0.4);
    punch(eS, uL, LS, G, Y(2), 1, 1, W1);
    const l0 = uL + 0.2, l1 = LS - 1.0, D = 1.5;
    B.wall(eS, uL, l0, Y(2), EAVE, S); B.wall(eS, l1, LS, Y(2), EAVE, S);
    const back = sub(eS, l0, l1, -D);
    for (let f = 2; f < 6; f++) {
      const y0 = Y(f), y1 = Y(f + 1);
      B.grid(back, { u0: 0, u1: back.len, y0, y1: y1 - 0.25, cols: 2, rows: 1, cell: cStrip, off: 0, litP: 0.5 });
      B.wall(back, 0, back.len, y1 - 0.25, y1, S);
      slab(eS, l0, l1, y0 - 0.25, y0, 0.45, D, 'wveBand');                  // floor slab, projecting
      slab(eS, l0, l1, y0, y0 + 1.05, 0.45, -0.4, 'wveSlope');              // light metal/glass guard at the slab edge
    }
    slab(eS, l0, l1, EAVE - 0.25, EAVE, 0.45, D, 'wveBand');
    for (const u of [l0, l1]) {                                            // loggia side walls
      let s = K.edge(K.at(eS, u, 0), K.at(eS, u, -D));
      if ((s.nx * eS.tx + s.nz * eS.tz) * (u === l0 ? 1 : -1) < 0) s = K.edge(s.b, s.a);
      B.wall(s, 0, s.len, Y(2), EAVE, S);
    }
    cornice(eS, 0, LS);
  }

  // ================================================================ EAST FACE (Leon St, 22.6 m): cantilever over a 2-storey base
  const eE = E(SE, NE), LE = eE.len;
  const uT = LE * 5 / 6;                                    // NE salmon block = last window column of the E face (u from SE);
                                                            // the grey mansard wraps the rest of the E face (f2_4 / f2_1)
  {
    // upper storeys 3..: corner-heavy rhythm, 6 window columns (f3_0 / f3_3 / f2_4)
    const cols = 6, bw = LE / cols;
    for (let c = 0; c < cols; c++) {
      const u0 = c * bw, u1 = u0 + bw, top = u1 <= uT + 0.01 ? EAVE : TTOP, rows = u1 <= uT + 0.01 ? 4 : 6;
      if (c === cols - 1) continue;                                   // NE column: faceted bay below
      punch(eE, u0, u1, Y(2), top, 1, rows, c === 0 ? { ...W1, w: 2.6 } : W1);
    }
    // NE corner: faceted projecting bay (trapezoid plan, 3.0 m on the wall, 1.5 m front, 0.8 m out), storeys 3-8,
    // windows on the front and both angled facets (f3_0 left side); wall around it
    {
      const b0 = LE - 3.5, b1 = LE - 0.5, PR = 0.8, FW = 1.5, fm = (b0 + b1) / 2;
      B.wall(eE, LE - bw, b0, Y(2), TTOP, S); B.wall(eE, b1, LE, Y(2), TTOP, S);
      B.wall(eE, b0, b1, Y(2), TTOP, S, -0.05);                     // back wall (hidden)
      const pts = [K.at(eE, b0, 0), K.at(eE, fm - FW / 2, PR), K.at(eE, fm + FW / 2, PR), K.at(eE, b1, 0)];
      const ctr = K.at(eE, fm, -0.5);
      for (let i = 0; i < 3; i++) {
        let e = K.edge(pts[i], pts[i + 1]);
        if ((e.mid[0] - ctr[0]) * e.nx + (e.mid[1] - ctr[1]) * e.nz < 0) e = K.edge(pts[i + 1], pts[i]);
        const ww = Math.max(0.5, e.len - (i === 1 ? 0.25 : 0.2));
        B.punched(e, { y0: Y(2), y1: TTOP, cols: 1, rows: 6, wall: S, litP: 0.45,
          win: { w: ww, h: 1.85, sill: 0.7, depth: 0.08, cell: i === 1 ? cBayF : cBayS } });
      }
      const ring = K.orientCW(pts);
      B.flat(ring, Y(2), 'wveSoffit', [], true);
      B.flat(ring, TTOP, 'wveRoof');
      B.flat(ring, TPAR - 0.25, 'wveBand');
    }
    cornice(eE, 0, uT);
    // soffit of the cantilever (underside at Y(2)): dark grey metal, 0.45 m deep fascia band + recessed soffit plane (f2_0 / f2_2)
    const SD = 0.45;
    const qa = K.at(eE, 0, 0), qb = K.at(eE, LE, 0), qc = K.at(eE, LE, -OVH), qd = K.at(eE, 0, -OVH);
    B.flat(K.orientCW([qa, qb, qc, qd]), Y(2) - SD, 'wveSoffit', [], true);
    slab(eE, -0.02, LE + 0.02, Y(2) - SD, Y(2) + 0.05, 0.04, 0.3, 'wveSoffit');
    for (const [u, dir] of [[0, 1], [LE, -1]]) {                      // fascia returns at the ends
      let s = K.edge(K.at(eE, u, 0), K.at(eE, u, -OVH));
      if ((s.nx * eE.tx + s.nz * eE.tz) * dir > 0) s = K.edge(s.b, s.a);
      B.wall(s, 0, s.len, Y(2) - SD, Y(2), 'wveSoffit', 0.01);
    }
    // recessed 2-storey base (windows on both storeys, f2_2)
    const base = sub(eE, OVH * 0.08, LE - OVH * 0.4, -OVH);
    punch(base, 0, base.len, 0, Y(2) - SD, 5, 2, { ...WG, h: 1.8, sill: 0.8 }, 0.4);
    for (const [u, dir] of [[OVH * 0.08, 1], [LE - OVH * 0.4, -1]]) {   // returns (S face line / N face line)
      let s = K.edge(K.at(eE, u, 0), K.at(eE, u, -OVH));
      if ((s.nx * eE.tx + s.nz * eE.tz) * dir > 0) s = K.edge(s.b, s.a);
      B.wall(s, 0, s.len, 0, Y(2) - SD, S);
    }
    for (const f of [0.2, 0.5, 0.8]) { const [x, z] = K.at(eE, LE * f, -OVH * 0.45); B.cyl(0.18, 0.18, 0.05, x, Y(2) - SD - 0.05, z, 10, 'lamp'); }
  }

  // ================================================================ NE BLOCK north face (17.75 m; f3_0 / f3_3) + jog
  {
    const eN = E(NE, N1), LN = eN.len, uG = Math.hypot(NM[0] - NE[0], NM[1] - NE[1]);   // garage starts at NM (u 9.9)
    // exposed east part (to the ground): 3 window columns: wide, wide, narrow (f3_0); ground storey under it
    for (let c = 0; c < 3; c++) {
      const w = c === 2 ? WN : { ...W1, w: 1.9 };
      const u0 = OVH * 0.4 + c * (uG - OVH * 0.4) / 3, u1 = OVH * 0.4 + (c + 1) * (uG - OVH * 0.4) / 3;
      punch(eN, u0, u1, 0, G, 1, 1, c === 2 ? { ...WN, h: 2.0, sill: 1.0 } : { ...WG, w: 1.9 }, 0.4);
      punch(eN, u0, u1, G, TTOP, 1, 7, w);
    }
    punch(eN, 0, OVH * 0.4, Y(2), TTOP, 1, 6, { ...WN, w: 0.7 });   // corner windows over the cantilever
    // glazed lounge strip (white floor bands) just west of the garage line, from storey 3
    const g0 = uG + 0.2, g1 = uG + 2.8;
    B.wall(eN, uG, LN, 0, Y(2), S);
    B.grid(sub(eN, g0, g1, 0.15), { u0: 0, u1: g1 - g0, y0: Y(2), y1: TTOP, cols: 2, rows: 6, cell: cStrip, off: 0, litP: 0.4 });
    for (let f = 2; f <= 8; f++) slab(eN, g0 - 0.05, g1 + 0.05, Y(f) - 0.25, Y(f), 0.3, 0, 'wveWhite');
    B.wall(eN, uG, g0, Y(2), TTOP, S);
    punch(eN, g1, LN, Y(2), TTOP, 1, 6, WN);
    const eJ = E(N1, N2);
    B.wall(eJ, 0, eJ.len, 0, GAR, S);
    punch(eJ, 0, eJ.len, Y(2), EAVE, 1, 4, null);
    cornice(eJ, 0, eJ.len);
  }

  // ================================================================ NORTH SIDE above the garage (N2..NW; no public imagery)
  for (const [a, b] of [[N2, N3], [N3, N4], [N4, N5], [N5, NW]]) {
    const e = E(a, b), L = e.len;
    B.wall(e, 0, L, 0, Y(2), S);
    if (L > 3) punch(e, 0, L, Y(2), EAVE, Math.max(1, Math.round(L / 3.33)), 4, W1);
    else B.wall(e, 0, L, Y(2), EAVE, S);
    cornice(e, 0, L);
  }

  // ================================================================ WEST END (18.2 m; f0_0): glazed column, door by the garage stair
  {
    const eW = E(NW, SW), L = eW.len;                    // seen from outside: left = NW
    const c0 = L / 2 - 1.6, c1 = L / 2 + 1.6;
    punch(eW, 0, c0, 0, G, 2, 1, WG, 0.4);
    punch(eW, c1, L, 0, G, 2, 1, WG, 0.4);
    // centre ground: entrance (door + small canopy + wall lamps); "E" letter (UNVERIFIED position)
    B.wall(eW, c0, c1, 3.0, G, S);
    B.grid(sub(eW, c0 + 0.3, c1 - 0.3, -0.25), { u0: 0, u1: 2.0, y0: 0, y1: 3.0, cols: 1, rows: 1, cell: cDoor, off: 0, litP: 1 });
    B.wall(eW, c0, c0 + 0.3, 0, 3.0, S); B.wall(eW, c1 - 0.3, c1, 0, 3.0, S);
    slab(eW, c0 - 0.3, c1 + 0.3, 3.05, 3.25, 1.4, 0, 'wveSlope');
    for (const u of [c0 - 0.2, c1 + 0.2]) { const [x, z] = K.at(eW, u, 0.1); B.box(0.16, 0.3, 0.14, x, 2.3, z, eW.angle, 'lamp'); }
    { const [x, z] = K.at(eW, c1 + 0.9, 0.03); B.sign('E', { x, z, y: 2.4, rotY: eW.angle, h: 0.55, style: 'white' }); }
    { const [x, z] = K.at(eW, c0 - 1.6, 0.03); B.sign('10 Leon Street', { x, z, y: 2.3, rotY: eW.angle, h: 0.16, style: 'white' }); }
    punch(eW, 0, c0, G, EAVE, 2, 5, W1);
    punch(eW, c1, L, G, EAVE, 2, 5, W1);
    B.wall(eW, c0, c1, G, EAVE, S);
    column(eW, c0, c1, 1, 6);
    cornice(eW, 0, L);
  }

  // ================================================================ MANSARD (storeys 7-8) over the bar + SE corner
  const T1 = K.at(eE, uT, 0);
  const TD = LE - uT;
  const T2 = [N2[0] - 0.449 * TD, N2[1] + 0.894 * TD];      // NE block south line, parallel to the S face
  const bar = K.orientCW([SW, SE, T1, T2, N2, N3, N4, N5, NW]);
  const tower = K.orientCW([T1, NE, NM, N1, N2, T2]);
  const area = (p) => Math.abs(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0)) / 2;
  const inset = (poly, d) => { let r = K.offsetPoly(poly, -d); if (area(r) > area(poly)) r = K.offsetPoly(poly, d); return K.orientCW(r); };
  {
    const m0 = inset(bar, 0.6), m1 = inset(bar, 2.1);
    B.flat(bar, CORN, 'wveRoof', [m0]);
    for (const e of K.edges(m0)) {
      const L = e.len;
      // face against the NE block stays plain
      const nearTower = Math.hypot(e.mid[0] - (T1[0] + T2[0]) / 2, e.mid[1] - (T1[1] + T2[1]) / 2) < 3 && L > 15;
      if (L < 2.5 || nearTower) { B.wall(e, 0, L, CORN, MANS, 'wveGrey'); continue; }
      const cols = Math.max(1, Math.round(L / 4.3));
      B.punched(e, { u0: 0, u1: L, y0: CORN, y1: MANS, cols, rows: 2, wall: 'wveGrey', reveal: 'wveGrey', litP: 0.3,
        win: (c, r) => ({ w: 1.5, h: 1.5, sill: r === 0 ? 0.55 : 0.5, cell: cMans, depth: 0.12 }) });
      slab(e, -0.02, L + 0.02, MANS - 0.12, MANS, 0.1, 0.1, 'wveSlope');
    }
    // sloped top m0 (MANS) -> m1 (MTOP)
    const pos = [], n = m0.length;
    if (m1.length === n) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a0 = m0[i], b0 = m0[j], a1 = m1[i], b1 = m1[j];
        pos.push(a0[0], MANS, a0[1], b1[0], MTOP, b1[1], b0[0], MANS, b0[1], a0[0], MANS, a0[1], a1[0], MTOP, a1[1], b1[0], MTOP, b1[1]);
      }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const nrm = g.attributes.normal; let down = 0; for (let i = 0; i < nrm.count; i++) if (nrm.getY(i) < 0) down++;
      if (down > nrm.count / 2) {
        for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
        g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      }
      const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], pos[i + 1]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      B.add('wveSlope', g);
    }
    B.flat(m1, MTOP, 'wveRoof');
  }

  // ================================================================ NE BLOCK top: parapet over storey 8, exposed S face above the bar cornice
  {
    const eT = E(T2, T1);                                 // faces south over the mansard
    B.wall(eT, 0, eT.len, CORN, TTOP, S);                 // hidden behind the mansard
    for (const e of K.edges(tower)) {
      B.wall(e, 0, e.len, TTOP, TPAR - 0.2, S);
      slab(e, -0.03, e.len + 0.03, TPAR - 0.25, TPAR, 0.12, 0.3, 'wveBand');
    }
    // E-face upper part between the bar cornice and the NE block top already punched; close the SE part of it above CORN
    B.flat(tower, TTOP + 0.6, 'wveRoof');
    const r = -Math.atan2(eS.tz, eS.tx);
    B.roofUnits([[-180.5, 374.5, 3.2, 2.2, 1.4, r], [-176.5, 378.0, 2.4, 1.8, 1.1, r], [-186.0, 377.5, 1.4, 1.4, 1.0, r]], MTOP);
  }

  // ================================================================ ROOF: NW mech enclosure (BPDA 31-35.9 m, ortho louvred box)
  {
    const r = -Math.atan2(eS.tz, eS.tx), ax = [eS.tx, eS.tz], az = [eS.nx, eS.nz];
    const c = [-234.5, 348.5];
    const q = (u, v) => [c[0] + ax[0] * u + az[0] * v, c[1] + ax[1] * u + az[1] * v];
    const ring = K.orientCW([q(-5, -4.5), q(5, -4.5), q(5, 4.5), q(-5, 4.5)]);
    const cScreen = K.cell({ cw: 1.6, ch: 3.0, wall: '#c9ccca', tex: 'plain', openings: [{ r: [0.05, 0.05, 1.55, 2.95], kind: 'louver', color: '#b4b8b6' }] });
    for (const e of K.edges(ring)) B.grid(e, { u0: 0, u1: e.len, y0: MTOP, y1: MTOP + 3.0, cols: Math.max(1, Math.round(e.len / 1.6)), rows: 1, cell: cScreen, off: 0 });
    B.roofUnits([[c[0], c[1], 4.6, 5.6, 7.4, r]], MTOP, 'mech');
    B.roofUnits([[q(-3.0, 2.6)[0], q(-3.0, 2.6)[1], 2.2, 2.0, 1.8, r], [q(3.0, -2.6)[0], q(3.0, -2.6)[1], 2.4, 2.0, 2.0, r]], MTOP, 'mech');
    B.roofUnits([[-212.0, 362.0, 2.0, 1.6, 1.2, r], [-196.0, 370.0, 2.6, 1.8, 1.4, r], [-222.0, 356.0, 1.2, 1.2, 0.9, r]], MTOP);
  }

  // ---- colliders: base with the E-face recess cut out (walkable under the cantilever), full footprint above
  {
    const sE = K.at(eE, 0, -OVH), nE = K.at(eE, LE, -OVH);
    const low = [SW, sE, nE, NM, N1, N2, N3, N4, N5, NW];
    ctx.colliders.addPolygon(low, 0, Y(2));
    ctx.colliders.addPolygon(P, Y(2), TPAR);
  }

  const res = B.flush();
  K.label({ name: 'West Village E', zh: '西村E楼', poly: P, teleport: { x: -205.0, z: 412.0, yaw: 335 } });
  console.log('[b/westvillage/west-village-e]', 'draw calls', res.drawCalls, 'tris', Math.round(res.tris));
}
