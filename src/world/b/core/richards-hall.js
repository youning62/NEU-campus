// Richards Hall (1938), 360 Huntington Ave — C-plan block between Huntington Ave (N), Krentzman Quad (E) and
// Forsyth St (W), plus the one-storey link w694291733 to Hayden Hall (Hayden itself = another agent's module).
// Round-2 1:1 module (core region). Measurements & sources: research/buildings/richards-hall/spec.md and
// facade-*.json (spec JSONs inlined below; research/ is never imported by the game).
// Massing: BPDA BOS-VOSCJ-FPURC-JC4OG (main roof 19.0 m, eaves 18.5, spine penthouse 22.5 m).
import { Kit, frameBox } from './_kit/index.js';

export const meta = {
  name: 'Richards Hall', zh: '理查兹楼', region: 'core',
  sources: [
    'mapillary:1733165185487518', 'mapillary:1359673692847169', 'mapillary:2266382684220962',
    'mapillary:1839031104042607', 'mapillary:1920023236072881', 'mapillary:3322993157902594',
    'mapillary:934893420642818', 'mapillary:221083926070559', 'mapillary:1121362114235347',
    'mapillary:1436880138106297', 'mapillary:1027260797062210', 'mapillary:2409534029781887',
    'mapillary:4302713689864771',
    'commons:File:Krentzman Quad 01, Northeastern University.jpg',
    'commons:File:Krentzman Quad 02, Northeastern University.jpg',
    'bpda:BOS-VOSCJ-FPURC-JC4OG',
  ],
};
export const replaces = ['w29942264', 'w694291733'];

const TOP = 19.2;                       // parapet / coping top (BPDA eaves 18.5–19.0, roof 19.0)
const PAR = 0.7;                        // parapet height above the roof membrane
const FFL = [2.0, 5.7, 9.4, 13.1];      // main floor levels (basement half below grade)
const STRIP_TOP = 17.4;
const TR = 0.28;                        // half height of the metal transom at each floor line in the strips
const G = 0.15, TER = 1.75;             // quad paving top; main-entrance landing / door sill (10 risers of 0.16)

// OSM w29942264 (game coords)
const POLY = [[28.7, 28.2], [19.3, 11.7], [34.6, 2.9], [30.9, -3.8], [28.2, -8.4], [26.5, -11.5], [22.8, -18.0],
  [7.5, -9.2], [-1.4, -24.8], [30.7, -43.1], [45.2, -17.5], [60.7, 9.9], [57.3, 11.8]];
// OSM w694291733 — link to Hayden Hall
const LINK = [[57.3, 11.8], [59.9, 17.4], [62.3, 22.7], [33.4, 38.3], [28.7, 28.2]];
// BPDA spine penthouse (22.5 m)
const PENT = [[19.3, -23.3], [25.5, -26.8], [42.1, 4.4], [35.9, 7.8]];

// facade-1.json / facade-court.json (punched, stacked paired windows; x from end a)
const PUNCHED = {
  trim: { color: '#bdbab2' },
  floor_heights: [2.0, 3.7, 3.7, 3.7, 4.3],
  window: { w: 2.15, sill: 0.2, head: 3.4, type: 'punched', recess: 0.18, atlas: 'steelL2x4', sill_depth: 0.05 },
  floor_overrides: {
    0: { window: { w: 1.9, sill: 0.5, head: 1.4, atlas: 'alu2x1', sill_depth: 0 } },
    1: { window: { sill: 0.95, head: 3.3 } },
    4: { window: { sill: 0.2, head: 4.1 } },
  },
};

/** glass rows of a strip from y0 to STRIP_TOP: two atlas rows per floor, transoms at the floor lines */
function stripRows(y0, louver = null) {
  const cuts = [y0, ...FFL.filter((f) => f > y0 + 0.3)];
  const rows = [];
  for (let k = 0; k < cuts.length; k++) {
    const a = k === 0 ? y0 : cuts[k] + TR;
    const b = k + 1 < cuts.length ? cuts[k + 1] - TR : STRIP_TOP;
    if (louver && louver[0] >= a && louver[1] <= b) {
      rows.push([a, louver[0], 'steelL2x2'], [louver[0], louver[1], 'louver'], [louver[1], b, 'steelL2x2']);
    } else {
      const m = (a + b) / 2;
      rows.push([a, m, 'steelL2x2'], [m, b, 'steelL2x2']);
    }
  }
  return rows;
}

export async function build(ctx) {
  const K = new Kit(ctx, 'richards-hall');
  const brick = K.brick('#c8c7c2', { mortar: '#d6d5d0', vary: 0.1 });      // light cool-grey brick (as Ell Hall)
  const stone = K.stone('#bdbab2');                                         // limestone sills / band / surrounds
  const frameM = K.metal('#c4c7c6', { rough: 0.75, metalness: 0.15 });     // light-grey spandrel panels, transoms, roof units
  const dark = K.metal('#3a3d40', { rough: 0.6, metalness: 0.4 });          // coping, door frames
  const roofM = K.roofMat('#5f605e');                                       // dark membrane (Esri)

  // ------------------------------------------------------------------ main C-plan block
  const m = K.mass(POLY, { y0: 0, y1: TOP, wall: brick });
  const E = {
    quad: m.edgeNear(45.7, -16.6),      // facade 1 (ENE, Krentzman Quad)
    hunt: m.edgeNear(14.65, -33.95),    // facade 2 (NNW, Huntington Ave)
    fors: m.edgeNear(3.05, -17.0),      // facade 3 (WSW, Forsyth St end of north wing)
    c4: m.edgeNear(15.15, -13.6),       // court, south face of north wing
    c5: m.edgeNear(28.7, -7.5),         // court, west face of spine
    c6: m.edgeNear(26.95, 7.3),         // court, north face of south wing
    sw: m.edgeNear(24.0, 19.95),        // facade 7 (WSW, south wing end)
    south: m.edgeNear(44.7, 19.05),     // facade 0 (SSE, over the link, facing Hayden)
  };
  // s along edge i of the point at distance x from world point A toward B (orientation-proof)
  const sAt = (i, A, B, x) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]); return m.sOf(i, A[0] + (B[0] - A[0]) * x / L, A[1] + (B[1] - A[1]) * x / L); };
  const strip = (i, A, B, x0, x1, y0, louver = null) => {
    let s0 = sAt(i, A, B, x0), s1 = sAt(i, A, B, x1);
    if (s0 > s1) [s0, s1] = [s1, s0];
    m.strip(i, s0, s1, y0, STRIP_TOP, stripRows(y0, louver), { spandrel: frameM, depth: 0.22, sill: (y0 > 1 && i !== E.sw) ? null : { mat: stone, h: 0.1, d: 0.05, ext: 0.04 } });
    return [s0, s1];
  };
  const basementWin = (i, s0, s1) => m.opening(i, s0, s1, 0.5, 1.4, { type: 'alu2x1', depth: 0.2 });

  // continuous limestone sill band (2.75–2.95 m) on the brick-base facades
  m.band(2.75, 2.95, 0.05, stone, { edges: [E.quad, E.hunt, E.c4, E.c5, E.c6] });

  // ---- facade 2, Huntington Ave: 10 framed glass strips, pitch 3.43 m, from the east corner. Per floor (rect of
  // f2_0/f2_1 @40 px/m): dark vision band + light-grey panel band; top floor reads bright (sky reflection).
  {
    const A = [30.7, -43.1], B = [-1.4, -24.8];
    const ROWS = [[3.0, 4.4, 'steelL2x2'], [6.2, 7.8, 'steelL2x2'], [9.8, 11.5, 'steelL2x2'], [12.95, 14.8, 'steelL2x2'], [14.8, STRIP_TOP, 'steelB2x5']];
    for (let k = 0; k < 10; k++) {
      const c = 3.17 + 3.43 * k;
      let s0 = sAt(E.hunt, A, B, c - 1.0), s1 = sAt(E.hunt, A, B, c + 1.0);
      if (s0 > s1) [s0, s1] = [s1, s0];
      m.strip(E.hunt, s0, s1, 3.0, STRIP_TOP, ROWS, { spandrel: frameM, depth: 0.2 });
      basementWin(E.hunt, s0 + 0.05, s1 - 0.05);
    }
  }

  // ---- facade 3, Forsyth St end: blank NW part, strips A/B/C, entrance under B
  {
    const A = [-1.4, -24.8], B = [7.5, -9.2];
    strip(E.fors, A, B, 5.8, 8.2, 0.5, [3.3, 4.3]);
    strip(E.fors, A, B, 9.5, 11.8, 3.0);
    strip(E.fors, A, B, 12.8, 14.7, 0.5);
    const s = sAt(E.fors, A, B, 10.65);
    m.door(E.fors, s, 1.5, 2.55, { y: 0.15, type: 'door2', depth: 0.35, transom: [0.55, 'alu2x1'], surround: { mat: stone, w: 0.3, d: 0.1, top: 0.15 } });
    const F = m.F[E.fors];
    frameBox(K.bk(stone), F, s - 1.15, s + 1.15, 2.85, 2.98, -0.02, 0.28);        // small hood over the door
  }

  // ---- facade 7, south wing end: same composition as facade 3
  {
    const A = [19.3, 11.7], B = [28.7, 28.2];
    for (const c of [7.6, 11.0, 14.4]) strip(E.sw, A, B, c - 0.95, c + 0.95, 3.0);
    for (const c of [7.6, 11.0, 14.4]) { const s = sAt(E.sw, A, B, c); basementWin(E.sw, s - 0.9, s + 0.9); }
  }

  // ---- facade 1, Krentzman Quad: 17 vertical strips (2.15 m, pier 1.25 m, pitch 3.4 m) through the main floors
  // with thin light-grey spandrels (rect of Mapillary 1121362114235347), basement windows, centre entrance (assumed)
  {
    const F = m.F[E.quad];
    const flip = Math.hypot(F.a[0] - 60.7, F.a[1] - 9.9) > 5;   // x measured from the south end (60.7, 9.9)
    const first = flip ? F.L - 2.1 - 17 * 3.4 : 2.1;
    const ROWS = [[2.95, 5.3, 'steelB2x5'], [5.85, 9.1, 'steelB2x5'], [9.6, 12.8, 'steelB2x5'], [13.3, 17.2, 'steelB2x5']];
    // fronts pass 2026-12-21 (owner photos 3/4, OSM steps w/ quad foot at (55.2,-23.2)): the main entrance is the three
    // central bays (k 7-9) at the main-floor landing TER, reached by a wide granite stair; the ramp runs south (left
    // seen from the quad). Stair, ramp, cheek walls, rails and lanterns are Blender (fronts_rich_* in richards-hall.blend);
    // the door bays' strips start at the 2nd floor, and the basement windows behind the stair/ramp (k 7-13) are dropped.
    for (let k = 0; k < 17; k++) {
      const c = first + (k + 0.5) * 3.4;
      const door = k >= 7 && k <= 9;
      m.strip(E.quad, c - 1.075, c + 1.075, door ? 5.85 : 2.95, 17.2, door ? ROWS.slice(1) : ROWS, { spandrel: frameM, depth: 0.2 });
      if (k < 7 || k > 13) basementWin(E.quad, c - 0.95, c + 0.95);
    }
    const sDoor = first + 8.5 * 3.4;
    // centre: tall glazed door + transom in a broad limestone frame; sides: door + transom with a narrow surround
    m.door(E.quad, sDoor, 2.0, 3.4, { y: TER, type: 'door2', depth: 0.4, transom: [1.0, 'alu2x1'], surround: { mat: stone, w: 0.4, d: 0.12, top: 0.6 } });
    for (const ds of [-3.4, 3.4]) m.door(E.quad, sDoor + ds, 1.7, 2.9, { y: TER, type: 'door2', depth: 0.35, transom: [0.6, 'alu2x1'], surround: { mat: stone, w: 0.25, d: 0.1, top: 0.3 } });
    frontStair(ctx, F, sDoor);
  }

  // ---- court facades 4/5/6 (facade-court.json)
  for (const i of [E.c4, E.c5, E.c6]) {
    const L = m.F[i].L, n = Math.floor((L - 1.6) / 3.4);
    m.applySpec(i, { ...PUNCHED, bays: { count: n, width: 3.4, first_edge_x: (L - n * 3.4) / 2 } });
  }
  // ---- facade 0 over the link (faces Hayden): windows only above the link roof
  {
    const L = m.F[E.south].L, n = Math.floor((L - 1.6) / 3.4);
    m.applySpec(E.south, { ...PUNCHED, bays: { count: n, width: 3.4, first_edge_x: (L - n * 3.4) / 2 },
      floor_overrides: { ...PUNCHED.floor_overrides, 0: { window: { type: 'none' } }, 1: { window: { type: 'none' } } } });
  }

  m.roof({ parapet: PAR, mat: roofM, coping: { mat: dark, h: 0.08, d: 0.05 } });

  // ------------------------------------------------------------------ rooftop
  const pentM = K.flat('#7a7b79', { rough: 0.85 });                          // penthouse cladding (reads mid-grey in f1_2/f1_3)
  const pm = K.mass(PENT, { y0: TOP - PAR - 0.1, y1: 22.5, wall: pentM, collide: false });
  pm.roof({ parapet: 0.35, mat: roofM, coping: { mat: dark, h: 0.08, d: 0.04 } });
  // louvre bands on the penthouse long sides
  for (let i = 0; i < pm.F.length; i++) {
    const F = pm.F[i];
    if (F.L > 20) for (let s = 4; s < F.L - 4; s += 9) pm.opening(i, s, s + 3.0, 19.3, 21.2, { type: 'louver', depth: 0.1 });
  }
  // BPDA roof boxes (rooftop units)
  const roofY = TOP - PAR;
  K.prism(frameM, [[31.2, -36.8], [33.2, -37.9], [35.0, -34.6], [32.9, -33.5]], roofY, 21.0);
  K.prism(frameM, [[26.2, 15.5], [28.4, 14.4], [29.7, 16.9], [27.5, 18.0]], roofY, 20.5);
  K.prism(frameM, [[35.2, 10.2], [40.1, 7.8], [41.3, 10.1], [36.5, 12.7]], roofY, 21.9);

  // ------------------------------------------------------------------ link to Hayden Hall (w694291733)
  const lk = K.mass(LINK, { y0: 0, y1: 5.1, wall: brick });
  const iR = lk.edgeNear(43.0, 20.0), iH = lk.edgeNear(47.85, 30.5);   // shared with Richards / Hayden
  lk.hideEdges(iR, iH);
  for (const [x, z] of [[59.8, 17.2], [31.05, 33.25]]) {               // glazed entrance fronts (quad / court ends)
    const i = lk.edgeNear(x, z), F = lk.F[i], c = F.L / 2;
    lk.opening(i, 0.8, c - 1.2, 0.15, 3.4, { type: 'storeAlu', depth: 0.15 });
    lk.opening(i, c + 1.2, F.L - 0.8, 0.15, 3.4, { type: 'storeAlu', depth: 0.15 });
    // quad end: the entrance is down a sunken stair near Hayden (owner photo 9; modelled with the corridor pits in
    // blackman-auditorium.blend, pit_path_*), so the middle bay here is glazed like its neighbours
    if (x > 50) lk.opening(i, c - 1.0, c + 1.0, 0.15, 3.4, { type: 'storeAlu', depth: 0.15 });
    else lk.door(i, c, 2.0, 2.5, { y: 0.15, type: 'door2', depth: 0.3, transom: [0.4, 'alu2x1'] });
    lk.band(3.6, 3.8, 0.04, stone, { edges: [i] });
  }
  lk.roof({ parapet: 0.4, mat: roofM, coping: { mat: dark, h: 0.08, d: 0.04 } });

  K.collide();
  K.label({ name: 'Richards Hall', zh: '理查兹楼', teleport: { x: 86, z: -30, yaw: 110 } });
  K.finish();
}

/**
 * Quad (main) entrance stair + double-back ramp: walkable + colliders only (geometry: fronts_rich_* in
 * assets/blender/core/richards-hall.blend, built by .agent/fronts/rich_stair.py; keep the numbers in step).
 * Frame: u along the facade from the centre door (+u = south), d outward. 10 risers 0.16 / 0.40 from the quad to a 3.0 m
 * landing at the three doors, 10.8 m between 0.6 m sloping granite cheek walls; ramp 1:12 south along the wall: upper
 * lane d 0-1.8 from the landing (u 8.0) down to a turn landing (u 17.6-19.4, 0.95), lower lane d 2.2-3.7 back to grade at u 8.0.
 */
function frontStair(ctx, F, sC) {
  const HW = 5.4, CW = 0.6, LAND = 3.0, RISE = 0.16, RUN = 0.40, N = 10, dEnd = LAND + N * RUN;
  const RS0 = 8.0, RS1 = 17.6, TURN1 = 19.4, MIDH = TER - (RS1 - RS0) / 12;
  // F runs from the south corner (60.7, 9.9) northward, so u = sC - s puts +u to the south
  const quad = (a, b, d0, d1) => [F.P(sC - a, 0, d0), F.P(sC - b, 0, d0), F.P(sC - b, 0, d1), F.P(sC - a, 0, d1)].map((p) => [p[0], p[2]]);
  const loc = (x, z) => [sC - ((x - F.a[0]) * F.t[0] + (z - F.a[1]) * F.t[1]), (x - F.a[0]) * F.n[0] + (z - F.a[1]) * F.n[1]];
  ctx.walkable.addFn(quad(-HW - CW, HW, 0, dEnd + 0.05), (x, z) => {
    const [u, d] = loc(x, z);
    if (d <= LAND) return TER;
    if (u >= -HW) return Math.max(G, TER - Math.ceil((d - LAND) / RUN - 1e-6) * RISE);
    return 0;
  });
  ctx.walkable.addFn(quad(HW, TURN1, 0, 3.7), (x, z) => {
    const [u, d] = loc(x, z);
    if (d <= 1.8) return u <= RS0 ? TER : u <= RS1 ? TER - (u - RS0) / 12 : MIDH;
    if (u > RS1) return MIDH;
    if (d >= 2.2 && u >= RS0) return MIDH - (RS1 - u) / 12;
    return 0;
  });
  // cheek walls (sloping parapets 0.45 m over the nosings), ramp divider / guard / end walls
  for (const [a, b, d0] of [[-HW - CW, -HW, 0], [HW, HW + CW, 2.2]]) {
    ctx.colliders.addPolygon(quad(a, b, d0, LAND + 5 * RUN), 0, TER + 0.5);
    ctx.colliders.addPolygon(quad(a, b, LAND + 5 * RUN, dEnd + 0.15), 0, 1.4);
  }
  ctx.colliders.addPolygon(quad(HW, RS1, 1.8, 2.2), 0, TER + 0.95);
  ctx.colliders.addPolygon(quad(RS0, TURN1 + 0.2, 3.7, 3.9), 0, MIDH + 0.95);
  ctx.colliders.addPolygon(quad(TURN1, TURN1 + 0.2, 0, 3.9), 0, MIDH + 0.95);
}
