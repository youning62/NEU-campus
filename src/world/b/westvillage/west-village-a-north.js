// West Village A North (西村A北楼) — 510 Parker St, the 14-storey curved tower of West Village A.
// Spec: research/buildings/west-village-a-north/spec.md (+ facade-*.json). Massing: BPDA BOS-XQKI8-9O37T-90SKZ
// (shared with A South, split along the OSM party wall). Curved slab: convex outer arc (Parker St / plaza) with a
// 3-storey recessed entrance portal + glass drum + bay-window column, concave inner arc on the WV quad, glazed E end.
// Salmon cast-stone with fine horizontal banding (NOT the buff of the other WV buildings), light-grey frames,
// projecting ledges every 2 floors on the flanks, dark brown roof cap, mech penthouse.
// All geometry goes through the region Builder (shared atlas cells + tiled materials) -> ~9 draw calls.
import { getKit, PAL } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'West Village A North', zh: '西村A北楼', region: 'westvillage',
  sources: ['mapillary:1151522854154273', 'mapillary:2347289006055911', 'mapillary:1640690657834239',
    'mapillary:1695045541966707', 'mapillary:3507112976155620', 'mapillary:801335284753705',
    'mapillary:427005403349764', 'mapillary:803430784598049', 'mapillary:385967444426206',
    'mapillary:1454947593508420', 'mapillary:1169745085524378',
    'bpda:BOS-XQKI8-9O37T-90SKZ', 'bpda:ortho-2023', 'esri:world-imagery (reference only)'],
};
export const replaces = ['r11777452'];

// ------------------------------------------------------------------------------------------- palette (sampled)
const WALL = '#d2a68e';      // peach-salmon cast stone (lead review: ~#c99c84 shade, ~#d8ab90 sunlit)
const COURSE = 0.68;         // horizontal panel joints every ~0.68 m (compare-f5)
const LEDGE = '#cdab96';     // cast-stone ledges / bands (slightly lighter than the wall)
const FRAME = '#c3c6c4';     // light grey anodised frames
const GLASS = '#9cadb8';      // pale, low-saturation glazing (lead review)
const SF_FRAME = '#e1e3e2', SF_GLASS = '#b0bfc6';   // light grey/white storefront frames, pale glass
const SIDING = '#c3c6c6';    // light-grey horizontal metal siding of the curved entrance volume
const WHITE = '#e8e6e0';     // white floor bands of the glazed bays (aerial)
const CAP = '#5b3b2f';       // dark brown roof cap
const ROOF = '#4b4a47';

// ------------------------------------------------------------------------------------------- vertical rhythm
const G = 4.46, FH = 3.08, NF = 14, TOP = G + (NF - 1) * FH;      // 44.5 (BPDA main roof)
const Y = (f) => (f <= 0 ? 0 : G + (f - 1) * FH);                 // base of floor f (0 = ground)
const PORTAL_H = Y(3);
const SF_H = 3.7;                                                   // storefront glazing head (wall band above)
const REC_H = Y(3);                                                 // entrance recess clear height = soffit underside (top of storey 3)
const RIM = 47.0, RIM_HI = 47.6, PENT = 49.5;
const LEDGES_FLANK = [Y(5), Y(7), Y(9), Y(11), Y(13)];            // 16.72 … 41.36: every 2 floors
const WIN = { w: 1.25, h: 1.55, sill: 0.85 }, WIN_G = { w: 1.3, h: 2.2, sill: 0.9 };

// known corners of the OSM ring (used to split it into runs, independent of ring direction)
const C_W = [-317.1, 225.8], C_EO = [-266.6, 213.9], C_EI = [-275.1, 229.6], C_SW = [-302.6, 241.0];

// ------------------------------------------------------------------------------------------- polyline helpers
function nearestIdx(p, q) { let b = 0, bd = 1e9; p.forEach((v, i) => { const d = Math.hypot(v[0] - q[0], v[1] - q[1]); if (d < bd) { bd = d; b = i; } }); return b; }
/** ring path from index i to j (inclusive) that does not pass index `avoid` */
function pathBetween(ring, i, j, avoid) {
  const n = ring.length, fwd = [], bwd = [];
  for (let k = i; ; k = (k + 1) % n) { fwd.push(k); if (k === j) break; }
  for (let k = i; ; k = (k - 1 + n) % n) { bwd.push(k); if (k === j) break; }
  return (fwd.includes(avoid) ? bwd : fwd).map((k) => ring[k]);
}
function run(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L[L.length - 1];
  const at = (s) => {
    s = Math.max(0, Math.min(len, s));
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  };
  return { pts, len, at };
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-a-north');
  const fp = K.footprint('r11777452');
  if (!fp) { console.warn('[b/westvillage/west-village-a-north] footprint r11777452 missing'); return; }
  const P = fp.p;

  // ---- materials (own keys; first call defines)
  K.mat('wvaWhite', { color: WHITE, rough: 0.7 });
  K.mat('wvaCap', { color: CAP, rough: 0.55, metal: 0.25 });
  K.mat('wvaRoof', { color: ROOF, rough: 0.95 });
  K.mat('wvaLedge', { color: LEDGE, rough: 0.85 });
  const S = 'wvBand';                    // shared region banded cast stone (A North / A South)

  // ---- atlas cells
  const cWin = K.cell({ type: 'glass', cw: WIN.w, ch: WIN.h, glass: GLASS, frame: FRAME, frameW: 0.1, mv: 1, mh: [], blinds: 0.45 });
  const cWinG = K.cell({ type: 'glass', cw: WIN_G.w, ch: WIN_G.h, glass: GLASS, frame: FRAME, frameW: 0.1, mv: 1, mh: [0.7], blinds: 0.3 });
  const cStore = K.cell({ type: 'glass', cw: 1.2, ch: SF_H - 0.5, glass: SF_GLASS, frame: SF_FRAME, frameW: 0.09, mv: 0, mh: [0.13, 0.6], blinds: 0.15 });
  const cStrip = K.cell({ type: 'glass', cw: 1.0, ch: FH, glass: SF_GLASS, frame: SF_FRAME, frameW: 0.07, mv: 0, mh: [0.35, 0.7] });
  const cCurt = K.cell({ type: 'glass', cw: 1.5, ch: FH, glass: GLASS, frame: FRAME, frameW: 0.07, mv: 1, mh: [0.3] });
  const cDoor = K.cell({ cw: 1.7, ch: 4.2, wall: SF_FRAME, tex: 'plain', openings: [{ r: [0.05, 0.0, 1.65, 4.1], kind: 'door', frame: SF_FRAME, mv: 1, mh: [0.62] }] });
  // bay unit glazing: 4 lights, a frame at every internal floor line + a transom 2.1 m above each floor (glass from +0.6)
  const bayCell = (h, nf) => K.cell({ type: 'glass', cw: 4.0, ch: h, glass: GLASS, frame: FRAME, frameW: 0.1, mv: 3,
    mh: Array.from({ length: nf }, (_, i) => [(i * FH - 0.6) / h, (i * FH + 1.5) / h]).flat().filter((f) => f > 0.03 && f < 0.97) });

  // ---- edges: chord a->b with outward normal (swap ends if the default normal points into the footprint)
  function E(a, b) {
    let e = K.edge(a, b);
    if (pointInPoly(e.mid[0] + e.nx * 0.4, e.mid[1] + e.nz * 0.4, P)) e = K.edge(b, a);
    return e;
  }
  /** chords of run r between s0..s1, about `bw` long each */
  function chords(r, s0, s1, bw) {
    const n = Math.max(1, Math.round((s1 - s0) / bw)), out = [];
    for (let k = 0; k < n; k++) out.push(E(r.at(s0 + ((s1 - s0) * k) / n), r.at(s0 + ((s1 - s0) * (k + 1)) / n)));
    return out;
  }
  /** box spanning chord u0..u1, from `inset` m inside the wall plane to `out` m outside, y0..y1 */
  function slab(e, u0, u1, y0, y1, out, inset, k) {
    const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2);
    B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k);
  }
  const punchedWin = (w, cell) => ({ ...w, cell, depth: 0.2 });

  /** generic facade zone on run r: o = {bw, ground: 'store'|'punch'|'wall'|'none', upper: 'punch'|'wall'|'none',
   *  upperFrom (floor index), ledges [y], ledgeOut, band, cap: 'brown'|'stone', capTop} */
  function zone(r, s0, s1, o) {
    const es = chords(r, s0, s1, o.bw || 2.6);
    es.forEach((e, i) => {
      const L = e.len;
      // ground floor
      if (o.ground === 'store') {
        B.wall(e, 0, L, 0, 0.5, 'mech');                                                     // solid base strip under the glass
        B.grid(e, { u0: 0, u1: L, y0: 0.5, y1: SF_H, cols: Math.max(1, Math.round(L / 1.2)), rows: 1, cell: cStore, off: 0.0, litP: 0.6 });
        B.ledge(e, -0.02, L + 0.02, SF_H, SF_H + 0.12, 0.08, 'alu');                       // storefront head
        B.wall(e, 0, L, SF_H, G, S);
      } else if (o.ground === 'punch') {
        const ent = o.entranceAt === i;
        if (ent) entrance(e, L);
        else B.punched(e, { y0: 0, y1: G, cols: Math.max(1, Math.round(L / 2.0)), rows: 1, wall: S, win: punchedWin(WIN_G, cWinG), litP: 0.4 });
      } else if (o.ground === 'wall') B.wall(e, 0, L, 0, G, S);
      // upper floors
      const f0 = o.upperFrom ?? 1;
      if (f0 > 1 && o.fill !== false) B.wall(e, 0, L, G, Y(f0), S);
      if (o.upper === 'punch') {
        B.punched(e, { y0: Y(f0), y1: TOP, cols: 1, rows: NF - f0, wall: S, win: punchedWin(WIN, cWin), litP: 0.35 });
      } else if (o.upper === 'wall') B.wall(e, 0, L, Y(f0), TOP, S);
      else if (o.upper === 'curtain') {
        B.grid(e, { u0: 0, u1: L, y0: Y(f0), y1: TOP, cols: Math.max(1, Math.round(L / 1.5)), rows: NF - f0, cell: cCurt, off: 0.0, litP: 0.4 });
        for (let f = f0 + 1; f <= NF; f++) slab(e, -0.05, L + 0.05, Y(f) - 0.2, Y(f), 0.6, 0.05, 'wvaWhite');
      }
      // projecting ledges / band
      for (const y of o.ledges || []) slab(e, -0.06, L + 0.06, y - 0.22, y, o.ledgeOut ?? 0.6, 0.05, 'wvaLedge');
      if (o.band) slab(e, -0.06, L + 0.06, o.band - 0.45, o.band, 0.5, 0.05, 'wvaLedge');
      // parapet / roof cap
      if (o.cap === 'brown') slab(e, -0.04, L + 0.04, TOP - 0.3, o.capTop ?? RIM, 0.5, 0.3, 'wvaCap');
      else if (o.cap === 'stone') {
        B.wall(e, 0, L, TOP, RIM - 0.15, S);
        slab(e, -0.05, L + 0.05, RIM - 0.15, RIM + 0.05, 0.08, 0.38, 'wvaLedge');
      }
    });
    return es;
  }
  /** quad-side entrance (unverified position): double glazed door, small canopy */
  function entrance(e, L) {
    const w = 2.0, u0 = (L - w) / 2, d = 0.4;
    B.wall(e, 0, u0, 0, G, S); B.wall(e, u0 + w, L, 0, G, S); B.wall(e, u0, u0 + w, 3.0, G, S);
    const eb = K.edge(K.at(e, u0, -d), K.at(e, u0 + w, -d)); eb.nx = e.nx; eb.nz = e.nz; eb.angle = e.angle;
    B.grid(eb, { u0: 0, u1: w, y0: 0, y1: 3.0, cols: 1, rows: 1, cell: cDoor, off: 0 });
    slab(e, u0 - 0.02, u0, 0, 3.0, 0, d, S); slab(e, u0 + w, u0 + w + 0.02, 0, 3.0, 0, d, S);
    slab(e, u0, u0 + w, 2.98, 3.0, 0, d, S);
    slab(e, u0 - 0.4, u0 + w + 0.4, 3.1, 3.35, 1.5, 0.0, 'alu');
    const [lx, lz] = K.at(e, u0 + w / 2, 1.0); B.box(0.5, 0.05, 0.5, lx, 3.06, lz, e.angle, 'lamp');
  }

  // ---- split the ring into runs
  const iW = nearestIdx(P, C_W), iEO = nearestIdx(P, C_EO), iEI = nearestIdx(P, C_EI), iSW = nearestIdx(P, C_SW);
  const outer = run(pathBetween(P, iW, iEO, iEI));      // W corner -> E corner (convex, Parker St / plaza)
  const inner = run(pathBetween(P, iEI, iSW, iW));      // E inner corner -> SW corner (concave, quad)
  const east = [P[iEO], P[iEI]];
  const sw = run(pathBetween(P, iSW, iW, iEO));          // SW corner -> (party wall) -> W corner

  // ================================================================ OUTER ARC (main facade)
  const ST = { bw: 2.6 };
  zone(outer, 0, 18.0, { bw: 3.0, ground: 'store', upper: 'punch', band: Y(5), ledges: LEDGES_FLANK.slice(1), cap: 'brown' });
  zone(outer, 18.0, 18.8, { bw: 0.8, ground: 'store', upper: 'wall', cap: 'brown' });
  zone(outer, 32.0, 37.0, { bw: 2.0, ground: 'punch', upper: 'punch', cap: 'brown', capTop: RIM });
  zone(outer, 37.0, outer.len, { ...ST, ground: 'punch', upper: 'punch', ledges: LEDGES_FLANK, cap: 'brown' });

  // ---- entrance (compare-f5 / f4_0, lead review r3): s 18.8 – 32.0 of the outer arc (13.2 m).
  // West: 2.2 m bowed glazed stair strip (3 storeys). Middle: deep recess (≈4.3 m wide, 4.5 m deep, 3 storeys) with
  // doors. East: full curved light-grey horizontal-siding drum, 6.5 m on the facade, 3 storeys. Over recess + drum: a
  // heavy soffit slab 1 m thick projecting 2.8 m, underside at the top of storey 3. Glazed bay column above.
  const E0 = 18.8, E1 = 32.0, SW_W = 2.2, DR = 3.25, SO = 2.8, SLT = 1.0;
  const ep = E(outer.at(E0), outer.at(E1)), PL = ep.len, PD = 4.5;
  const eastAt0 = ep.a[0] > ep.b[0];
  const uE = (d) => (eastAt0 ? d : PL - d), uW = (d) => (eastAt0 ? PL - d : d);   // u measured from the east / west end
  for (const [a, b, kind] of [[E0, 20.5, 'wall'], [20.5, 25.1, 'bay']]) {
    const e = E(outer.at(a), outer.at(b));
    if (kind === 'wall') B.wall(e, 0, e.len, PORTAL_H, TOP, S);
    else {
      const groups = [[3, 5], [6, 7], [8, 9], [10, 11], [12, 13]];   // floors 4–6, 7–8, … 13–14 (0-based indices)
      for (const [g0, g1] of groups) {
        const sill = g0 === 3 ? SLT + 0.3 : 0.6, y0 = Y(g0), y1 = Y(g1 + 1), h = y1 - y0 - sill - 0.6;
        B.punched(e, { y0, y1, cols: 1, rows: 1, wall: S, litP: 0.5,
          win: { w: 4.0, h, sill, depth: 0.12, cell: bayCell(h, g1 - g0 + 1) },
          sill: { k: 'alu', h: 0.14, out: 0.14, ext: 0.12 }, head: { k: 'alu', h: 0.14, out: 0.14, ext: 0.12 } });
      }
    }
    slab(e, -0.04, e.len + 0.04, TOP - 0.3, kind === 'bay' ? RIM_HI : RIM, 0.5, 0.3, 'wvaCap');
  }
  zone(outer, 25.1, E1, { bw: 2.0, ground: 'none', upper: 'punch', upperFrom: 3, fill: false, cap: 'brown', capTop: RIM });
  {
    const r0 = Math.min(uW(SW_W), uE(0)), r1 = Math.max(uW(SW_W), uE(0));        // recess + drum span (no glass strip)
    const yS = PORTAL_H, yT = PORTAL_H + SLT;
    // soffit slab: front, underside, top, ends
    const ef = K.edge(K.at(ep, r0, SO), K.at(ep, r1, SO));
    B.wall(ef, 0, ef.len, yS, yT, S);
    B.flat([K.at(ep, r0, SO), K.at(ep, r1, SO), K.at(ep, r1, -PD), K.at(ep, r0, -PD)], yS, S, [], true);
    B.flat([K.at(ep, r0, SO), K.at(ep, r1, SO), K.at(ep, r1, 0), K.at(ep, r0, 0)], yT, 'wvaLedge');
    for (const [u, dir] of [[r0, -1], [r1, 1]]) {
      let e = K.edge(K.at(ep, u, SO), K.at(ep, u, 0));
      if (e.nx * ep.tx * dir + e.nz * ep.tz * dir < 0) e = K.edge(e.b, e.a);
      B.wall(e, 0, e.len, yS, yT, S);
    }
    slab(ef, -0.02, ef.len + 0.02, yT - 0.12, yT, 0.06, 0.0, 'wvaLedge');           // drip edge
    // vertical face of the recess side of the glass strip (stone, full height)
    const wJ = uW(SW_W), dJ = eastAt0 ? -1 : 1;                                       // recess lies toward dJ*t from wJ
    { let e = K.edge(K.at(ep, wJ, 0), K.at(ep, wJ, -PD)); if ((e.nx * ep.tx + e.nz * ep.tz) * dJ < 0) e = K.edge(e.b, e.a); B.wall(e, 0, e.len, 0, yS, S); }
    // drum (east): full circle, centre 1.0 m behind the facade line -> bulges 2.25 m (under the soffit)
    const cu = uE(0.2 + DR), c = K.at(ep, cu, -1.0), N = 24, ring = [];
    for (let k = 0; k < N; k++) ring.push([c[0] + Math.cos((k / N) * Math.PI * 2) * DR, c[1] + Math.sin((k / N) * Math.PI * 2) * DR]);
    for (let k = 0; k < N; k++) {
      let e = K.edge(ring[k], ring[(k + 1) % N]);
      if ((e.mid[0] - c[0]) * e.nx + (e.mid[1] - c[1]) * e.nz < 0) e = K.edge(ring[(k + 1) % N], ring[k]);
      const w = (e.mid[0] - ep.a[0]) * ep.nx + (e.mid[1] - ep.a[1]) * ep.nz;
      if (w < -PD) continue;
      B.wall(e, 0, e.len, 0, yS, 'wvSiding');
    }
    B.cyl(DR + 0.06, DR + 0.06, 0.3, c[0], 0, c[1], N, 'mech');                      // base course
    const dW = uE(0.2 + 2 * DR);                                                     // drum west edge (u)
    // back wall of the recess: doors, band, 2nd/3rd-floor lobby glazing
    const bA = K.at(ep, Math.min(wJ, dW), -PD), bB = K.at(ep, Math.max(wJ, dW), -PD);
    let eb = K.edge(bA, bB); if (eb.nx * ep.nx + eb.nz * ep.nz < 0) eb = K.edge(bB, bA);
    B.grid(eb, { u0: 0, u1: eb.len, y0: 0, y1: 4.2, cols: 3, rows: 1, cell: cDoor, off: 0.01, litP: 1 });
    B.wall(eb, 0, eb.len, 4.2, 5.1, 'mech', 0.01);
    B.grid(eb, { u0: 0, u1: eb.len, y0: 5.1, y1: yS, cols: 3, rows: 2, cell: cStrip, off: 0.01, litP: 0.7 });
    { const [x, z] = K.at(eb, eb.len / 2, 0.03); B.sign('WEST VILLAGE A', { x, z, y: 4.4, rotY: eb.angle, h: 0.5, style: 'bronze' }); }
    for (const f of [0.15, 0.4, 0.65, 0.9]) { const [x, z] = K.at(ep, r0 + (r1 - r0) * f, SO * 0.5); B.box(0.6, 0.06, 0.6, x, yS - 0.06, z, ep.angle, 'lamp'); }
    // west glazed strip (stair): bowed curtain wall, 3 storeys
    const sa = K.at(ep, uW(0), 0), sb = K.at(ep, uW(SW_W), 0), sm = K.at(ep, uW(SW_W / 2), 0.6);
    for (const [p, q] of [[sa, sm], [sm, sb]]) {
      let e = K.edge(p, q); if (e.nx * ep.nx + e.nz * ep.nz < 0) e = K.edge(q, p);
      B.grid(e, { u0: 0, u1: e.len, y0: 0, y1: yS, cols: 1, rows: 3, cell: cStrip, off: 0, litP: 0.6 });
    }
    B.flat([sa, sm, sb], yS, 'alu', [], false);
    B.ledge(E(sa, sb), -0.1, SW_W + 0.1, yS, yS + 0.25, 0.75, 'alu');
  }
  // collider ring with the recess notched out (walkable to the doors)
  const colRing = (() => {
    const pts = outer.pts, Ls = [0];
    for (let i = 1; i < pts.length; i++) Ls.push(Ls[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    // Blender model (research/buildings/west-village-a-north/facades.py, round 2): portal s 18.6-29.0, 9.5 m high, 4.5 m deep;
    // quarter-round glass stair (west, 3.4 x 4.5), siding volume (east, 0.8 m jamb return, 2.2 x 3.7). Walkable between.
    const sA = 18.65, sB = 29.0, fa = outer.at(18.6), fb = outer.at(29.0);
    const UL = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]), t = [(fb[0] - fa[0]) / UL, (fb[1] - fa[1]) / UL];
    const W = (u, w) => [fa[0] + t[0] * u + ep.nx * w, fa[1] + t[1] * u + ep.nz * w];
    const notch = [];
    for (let k = 0; k <= 6; k++) { const q = (Math.PI / 2) * k / 6; notch.push(W(3.4 * Math.sin(q), -PD + PD * Math.cos(q))); }
    for (let k = 8; k >= 0; k--) { const q = (Math.PI / 2) * k / 8; notch.push(W(UL - 2.2 * Math.sin(q), -PD + (PD - 0.8) * Math.cos(q))); }
    notch.push(W(UL, 0));
    const o2 = [...pts.filter((_, i) => Ls[i] < sA), ...notch, ...pts.filter((_, i) => Ls[i] > sB)];
    return [...o2, ...inner.pts, ...sw.pts.slice(1, -1)];
  })();

  // ================================================================ INNER ARC (quad, aerial-only)
  const FL = { ground: 'punch', upper: 'curtain', cap: 'stone' };     // glazed end bays, white band every floor (aerial)
  zone(inner, 0, 11.0, { ...FL, bw: 2.6 });
  zone(inner, 11.0, 28.0, { bw: 2.0, ground: 'punch', upper: 'punch', cap: 'stone', entranceAt: 4 });
  zone(inner, 28.0, inner.len, { ...FL, bw: 2.2 });

  // ================================================================ EAST END
  {
    const e0 = E(east[0], east[1]), L = e0.len, sub = run([e0.a, e0.b]);
    const u1 = L * 0.25, u2 = L * 0.75;
    zone(sub, 0, u1, { bw: 2.2, ground: 'punch', upper: 'punch', cap: 'brown' });
    zone(sub, u1, u2, { bw: 1.5 * 6, ground: 'punch', upper: 'curtain', cap: 'brown' });
    zone(sub, u2, L, { bw: 2.2, ground: 'punch', upper: 'punch', cap: 'brown' });
  }

  // ================================================================ SW SIDE (stub + party wall with A South)
  {
    // sw run: SW corner -> (-314.9,228.3) -> W corner. Party wall = first ~17.7 m, stub = last ~3.3 m
    const stub0 = sw.len - Math.hypot(C_W[0] - sw.pts[sw.pts.length - 2][0], C_W[1] - sw.pts[sw.pts.length - 2][1]);
    zone(sw, 0, stub0, { bw: 2.6, ground: 'wall', upper: 'punch', upperFrom: 7, cap: 'stone' });   // plain where A South abuts; windows from 22.94 m (sills 23.8 m)
    zone(sw, stub0, sw.len, { bw: 3.3, ground: 'store', upper: 'curtain', upperFrom: 5, fill: false, cap: 'stone' });
    // floors 2–5 of the stub: punched (zone() above starts curtain at floor 5 -> fill floors 1–4 here)
    const es = E(sw.at(stub0), sw.at(sw.len));
    B.punched(es, { y0: G, y1: Y(5), cols: 1, rows: 4, wall: S, win: punchedWin(WIN, cWin) });
    slab(es, -0.06, es.len + 0.06, Y(5) - 0.45, Y(5), 0.5, 0.05, 'wvaLedge');
  }

  // ================================================================ ROOF
  B.flat(P, TOP, 'wvaRoof');
  {
    const pen = [[-302.1, 220.3], [-297.2, 228.0], [-303.5, 233.6], [-310.6, 227.5]];
    B.prism(K.orientCW(pen), TOP, PENT, S, 'wvaRoof');
    // louvre band + coping on the penthouse
    B.band(pen, PENT - 1.6, PENT - 0.6, 'mech', 0.03);
    B.band(pen, PENT - 0.1, PENT + 0.1, 'wvaLedge', 0.08);
    B.roofUnits([[-304.5, 227.0, 2.4, 1.6, 1.4, 0.7], [-301.5, 226.5, 1.4, 1.4, 1.0, 0.7]], PENT);
    B.roofUnits([
      [-286.5, 217.5, 3.0, 2.0, 1.6, 0.35], [-280.0, 219.0, 2.2, 1.6, 1.3, 0.2], [-292.0, 220.5, 1.4, 1.4, 1.1, 0.5],
      [-274.0, 220.0, 1.2, 1.2, 0.9, 0.0], [-296.0, 216.0, 1.0, 1.0, 0.8, 0.6], [-284.0, 224.0, 0.8, 0.8, 0.7, 0.0],
    ], TOP);
    B.cyl(1.1, 1.1, 1.8, -281.0, TOP, 214.5, 14, 'mech');                       // white tank (aerial)
  }

  // ---- colliders: notched ring up to the soffit (entrance recess walkable), full footprint above
  ctx.colliders.addPolygon(colRing, 0, REC_H);
  ctx.colliders.addPolygon(P, REC_H, RIM);

  const r = B.flush();
  K.label({ name: 'West Village A North', zh: '西村A北楼', poly: P, teleport: { x: -300.0, z: 183.0, yaw: 206 } });
  console.log('[b/westvillage/west-village-a-north]', 'draw calls', r.drawCalls, 'tris', Math.round(r.tris));
}
