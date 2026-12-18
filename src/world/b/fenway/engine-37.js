// Boston Fire Department Engine 37 / Ladder 26 — 560 Huntington Avenue (south side, next to Wentworth).
// Early-20th-century three-storey firehouse: red-brown face brick with buff cast-stone trim; Huntington front (NNW)
// with three segmental-arched apparatus bays (stone surrounds + keystones, red sectional doors lettered
// ENGINE 37 / LADDER 26 / HUNTINGTON AVE), stone belt course, giant-order stone pilasters through floors 2-3,
// paired 1/1 windows on the 3rd floor, 2nd-floor windows under red dome awnings with iron balconettes (red 'B'
// crests) and bronze plaques, narrow west bay with the BOSTON FIRE signboard and the arched red side door,
// stone architrave, dentil course, cornice and brick parapet; flagpole on the roof, stair bulkhead at the
// west notch. Engine 37's bay is modelled open (as in most refs) with a walkable apparatus floor.
// Massing: BPDA BOS-TPAKP-MLTMZ-I3B57 (roof 13.5 m, parapet ~14.0 m, bulkhead 16.4 m). Footprint OSM w29801580.
// Spec + measurements + sources: research/buildings/engine-37/spec.md
import { fenwayKit, edgeFrame, P3, yawTo } from './_kit/index.js';
import { e37Materials, DOOR_UV } from './_engine-37/mats.js';

export const meta = {
  name: 'Boston Fire Department Engine 37 / Ladder 26',
  zh: '波士顿消防局第37消防车队/第26云梯车队',
  region: 'fenway',
  sources: [
    'osm:w29801580', 'bpda:BOS-TPAKP-MLTMZ-I3B57', 'bpda:BOS-0JNKU-85EFW-TNHSI', 'bpda:ortho-2023',
    'mapillary:1116315434525469', 'mapillary:1605226177955748', 'mapillary:1136467695416392',
    'mapillary:1114842864704332', 'mapillary:1639214034565641', 'mapillary:4412044405774227',
    'mapillary:1791127588832268', 'mapillary:1682242156830717', 'mapillary:2400819714064709',
    'mapillary:1756136516073755', 'mapillary:809709539955490', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w29801580'];

// footprint in facade order (each edge: a = left end seen from outside), OSM w29801580
const A_RW = [-565.7, 305.6], A_RE = [-552.2, 298.2], A_FE = [-563.7, 277.2], A_FW = [-579.6, 286.0], A_N1 = [-573.9, 296.4], A_N2 = [-571.5, 295.0];
const RING = [A_RW, A_RE, A_FE, A_FW, A_N1, A_N2];

// heights (m above grade) — rectified Mapillary 1116315434525469 at 50 px/m + BPDA
const BELT0 = 4.85, BELT1 = 5.1;     // stone belt course (= 2nd floor line)
const F3 = 8.9;                      // 3rd floor line
const ARCH0 = 11.7, ARCH1 = 12.0;    // stone architrave over the pilasters
const COR0 = 12.55, COR1 = 13.05;    // cornice
const ROOF = 13.5;                   // roof membrane (BPDA 13.5)
const PAR = 13.78, COPE = 13.95;     // brick parapet + stone coping
const BULK = 16.4;                   // stair bulkhead (BPDA 16.4)

// apparatus bays on the Huntington front (u from the east end): centre, half span
const BAYS = [3.15, 7.4, 11.75];
const HS = 1.725, YS = 3.65, RISE = 0.4, ARCT = 0.34, JW = 0.3, REC = 0.3, PROJ = 0.1, EXT_E = 0.22;
const OPEN_BAY = 0;                  // Engine 37 door rolled up (Mapillary 1136467695416392, 1639214034565641, 4412044405774227)
const BAY_DEPTH = 10.5;
const PIL = [[0.4, 1.0], [5.0, 5.6], [9.15, 9.7], [13.55, 14.1]];   // giant-order pilasters
const UP_C = [3.0, 7.375, 11.625];   // upper bay centres (between pilasters)
const SIDE_C = 15.95;                // narrow west bay centre (side door, sign, windows)

export async function build(ctx) {
  const K = fenwayKit(ctx);
  e37Materials(K);
  const B = K.builder();
  const E = RING.map((a, i) => edgeFrame(a, RING[(i + 1) % RING.length]));
  const [E0, E1, E2, E3, EN, E4] = E;   // rear, east, front, west-front, notch, west-rear

  // ------------------------------------------------------------------ facade openings
  const W3 = { y0: 9.15, y1: 11.1 };     // 3rd floor windows
  const W2 = { y0: 6.0, y1: 7.9 };       // 2nd floor windows
  const front = { up: [], gf: [] };
  for (const c of UP_C) {
    front.up.push({ u0: c - 1.45, u1: c - 0.5, ...W3, cell: 0, sill: true });
    front.up.push({ u0: c + 0.5, u1: c + 1.45, ...W3, cell: 0, sill: true });
    front.up.push({ u0: c - 1.0, u1: c + 1.0, ...W2, cell: 1, awning: true, sill: true });
  }
  front.up.push({ u0: SIDE_C - 0.8, u1: SIDE_C + 0.8, y0: 9.35, y1: 11.1, cell: 0, pair: true, sill: true });
  front.up.push({ u0: SIDE_C - 0.55, u1: SIDE_C + 0.55, y0: 5.95, y1: 7.85, cell: 2, sill: true, hood: true });
  // east (u from the rear corner) — Mapillary 2400819714064709 (rectified), 1756136516073755
  const east = [];
  for (const c of [2.3, 4.8, 8.0, 10.2, 12.9, 15.0, 17.3, 19.2]) east.push({ u0: c - 0.48, u1: c + 0.48, y0: 9.3, y1: 11.1, cell: 0, sill: true });
  east.push({ u0: 20.9, u1: 22.8, y0: 9.3, y1: 11.1, cell: 0, pair: true, sill: true });
  east.push({ u0: 1.85, u1: 2.75, y0: 6.0, y1: 7.9, cell: 2, sill: true });
  for (const c of [8.8, 13.8, 18.0]) east.push({ u0: c - 0.95, u1: c + 0.95, ...W2, cell: 1, awning: true, sill: true });
  east.push({ u0: 21.0, u1: 22.7, y0: 6.0, y1: 7.9, cell: 1, sill: true, hood: true });
  east.push({ u0: 2.0, u1: 4.5, y0: 1.1, y1: 3.8, cell: 3, sill: true });
  east.push({ u0: 17.0, u1: 18.6, y0: 1.2, y1: 2.6, cell: 3, sill: true });
  east.push({ u0: 21.0, u1: 22.7, y0: 1.0, y1: 3.6, cell: 3, sill: true });
  // west, front part (u from the Huntington corner) — Mapillary 1791127588832268, 1682242156830717
  const west3 = [];
  for (const c of [2.4, 3.9, 5.4, 10.9]) west3.push({ u0: c - 0.5, u1: c + 0.5, y0: 9.3, y1: 11.1, cell: c > 10 ? 2 : 0, sill: true });
  for (const c of [5.4, 10.9]) west3.push({ u0: c - 0.5, u1: c + 0.5, y0: 6.1, y1: 7.9, cell: 2, sill: true });
  for (const c of [3.6, 10.3]) west3.push({ u0: c - 0.33, u1: c + 0.33, y0: 0.9, y1: 2.8, cell: 3, sill: true });
  // west, rear part (u from the notch)
  const west4 = [];
  for (const c of [2.5, 6.0, 9.5]) west4.push({ u0: c - 0.5, u1: c + 0.5, y0: 9.3, y1: 11.1, cell: 0, sill: true });
  for (const c of [6.0, 9.5]) west4.push({ u0: c - 0.5, u1: c + 0.5, y0: 6.1, y1: 7.9, cell: 2, sill: true });
  west4.push({ u0: 2.6, u1: 3.4, y0: 1.0, y1: 2.6, cell: 3, sill: true });
  const west4Door = { u0: 7.5, u1: 8.5, y0: 0, y1: 2.3 };
  // rear (u from the west end) — Mapillary 809709539955490 (2017)
  const rear = [];
  for (const c of [3.0, 7.4, 9.9, 12.1]) rear.push({ u0: c - 0.5, u1: c + 0.5, y0: 9.3, y1: 11.1, cell: 2, sill: true });
  for (const c of [3.0, 7.7, 12.1]) rear.push({ u0: c - 0.5, u1: c + 0.5, y0: 6.1, y1: 7.9, cell: 0, sill: true });
  for (const c of [7.7, 12.3]) rear.push({ u0: c - 0.55, u1: c + 0.55, y0: 1.0, y1: 2.8, cell: 3, sill: true });
  const rearDoor = { u0: 3.2, u1: 4.3, y0: 0, y1: 2.3 };

  // ------------------------------------------------------------------ walls
  // front: holes for the three arched bays (to the belt) and the side door
  const bayHoles = BAYS.map((c) => ({ u0: c - HS - JW, u1: c + HS + JW, y0: 0, y1: BELT0 }));
  const SD = { c: SIDE_C, hs: 0.6, ys: 2.45, rise: 0.6, t: 0.24, jw: 0.22 };
  const sideHole = { u0: SD.c - SD.hs - SD.jw, u1: SD.c + SD.hs + SD.jw, y0: 0, y1: SD.ys + SD.rise + SD.t + 0.12 };
  wallHoles(B, 'e37Brick', E2, 0, PAR, [...bayHoles, sideHole, ...front.up]);
  wallHoles(B, 'e37Brick', E1, 0, PAR, east);
  wallHoles(B, 'e37Brick', E3, 0, PAR, west3);
  wallHoles(B, 'e37Brick', E4, 0, PAR, [...west4, west4Door]);
  wallHoles(B, 'e37Brick', E0, 0, PAR, [...rear, rearDoor]);
  wallHoles(B, 'e37Brick', EN, 0, PAR, []);
  // granite water table (sides / rear / front piers)
  for (const e of [E0, E1, E3, EN, E4]) B.boxE('granite', e, 0, e.L, 0, 0.45, 0, 0.04, { ends: false, bottom: false });
  for (const [a, b] of pierRuns(E2.L, [...bayHoles, sideHole])) B.boxE('granite', E2, a, b, 0, 0.45, 0, 0.04, { ends: false, bottom: false });

  // windows
  for (const h of front.up) window_(B, E2, h);
  for (const h of east) window_(B, E1, h);
  for (const h of west3) window_(B, E3, h);
  for (const h of west4) window_(B, E4, h);
  for (const h of rear) window_(B, E0, h);
  plainDoor(B, E4, west4Door, [0.33, 0.45, 0.38]);
  plainDoor(B, E0, rearDoor, [0.45, 0.33, 0.28]);

  // ------------------------------------------------------------------ Huntington front details
  BAYS.forEach((c, i) => apparatusBay(B, E2, c, i, i === OPEN_BAY));
  sideDoor(B, E2, SD);
  // signboard over the side door: BOSTON FIRE / ENGINE 37 LADDER 26 / DEPARTMENT
  B.boxE('dark', E2, SIDE_C - 0.88, SIDE_C + 0.88, 3.88, 4.72, 0, 0.05);
  atlasQuad(B, 'e37Door', E2, SIDE_C - 0.85, SIDE_C + 0.85, 3.91, 4.69, 0.052, DOOR_UV.sign);
  // small bronze plaque right of the side door, red alarm light left of it
  B.boxE('dark', E2, 17.0, 17.6, 2.15, 2.5, 0, 0.03);
  B.boxE('e37Door', E2, SIDE_C - 1.05, SIDE_C - 0.9, 2.3, 2.5, 0, 0.12);
  // pilasters: base block, shaft, capital
  for (const [a, b] of PIL) {
    B.boxE('e37Stone', E2, a - 0.05, b + 0.05, BELT1, BELT1 + 0.45, 0, 0.17, { bottom: false });
    B.boxE('e37Stone', E2, a, b, BELT1 + 0.45, ARCH0 - 0.35, 0, 0.12, { bottom: false, top: false });
    B.boxE('e37Stone', E2, a - 0.06, b + 0.06, ARCH0 - 0.35, ARCH0 - 0.2, 0, 0.18);
    B.boxE('e37Stone', E2, a - 0.1, b + 0.1, ARCH0 - 0.2, ARCH0, 0, 0.2, { top: false });
  }
  // balconettes + plaques under the three 2nd-floor windows
  ['ENGINE 37', 'LADDER 26', 'HUNTINGTON AVE'].forEach((_, i) => balconette(B, E2, UP_C[i], i));
  // stone hood over the narrow-bay 2nd-floor window
  hood(B, E2, SIDE_C, 0.8, 7.95);
  hood(B, E1, 21.85, 1.05, 8.0);

  // ------------------------------------------------------------------ belt, architrave, cornice, parapet (wrap all sides)
  B.band('e37Stone', RING, BELT0, BELT1, 0.09);
  B.band('e37Stone', RING, ARCH0, ARCH1, 0.07);
  B.band('e37Stone', RING, COR0 - 0.15, COR0, 0.16, { top: false });           // bed mould
  B.band('e37Stone', RING, COR0, COR1, 0.45);                                    // corona
  B.band('e37Stone', RING, COR1, COR1 + 0.08, 0.36, { bottom: false });          // cymatium
  B.band('e37Stone', RING, PAR, COPE, 0.06, { inset: 0.32 });                    // coping
  // dentil course under the bed mould (front + east + west; rear is plain)
  for (const e of [E1, E2, E3, E4]) {
    const n = Math.floor((e.L - 0.3) / 0.36);
    for (let k = 0; k < n; k++) { const u = 0.25 + k * 0.36; B.boxE('e37Stone', e, u, u + 0.16, COR0 - 0.4, COR0 - 0.15, 0, 0.13, { top: false }); }
  }
  // parapet inner face + roof
  for (const e of E) {
    if (e.L < 0.5) continue;
    B.quad('e37Brick', P3(e, e.L, ROOF, -0.3), P3(e, 0, ROOF, -0.3), P3(e, 0, PAR, -0.3), P3(e, e.L, PAR, -0.3), [0, ROOF], [e.L, ROOF], [e.L, PAR], [0, PAR], [-e.nx, 0, -e.nz]);
  }
  B.flat('roof', offsetIn(RING, 0.3), ROOF);
  // stair bulkhead at the west notch (BPDA 16.4 m) + small elevator head (17.6 m)
  const bulk = [P3(E3, 7.3, 0, 0), P3(E3, E3.L, 0, 0), P3(E3, E3.L, 0, -4.3), P3(E3, 7.3, 0, -4.3)].map((p) => [p[0], p[2]]);
  B.prism('e37Brick', bulk, ROOF, BULK, { top: false });
  B.flat('roof', bulk, BULK);
  B.band('e37Stone', bulk, BULK - 0.05, BULK + 0.12, 0.05);
  const ev = [P3(E3, 10.6, 0, -3.3), P3(E3, 11.6, 0, -3.3), P3(E3, 11.6, 0, -4.2), P3(E3, 10.6, 0, -4.2)].map((p) => [p[0], p[2]]);
  B.prism('e37Brick', ev, BULK, 17.6, { top: true });
  // rooftop: hatch + two vents (BPDA small roof prints), flagpole on the front centreline
  for (const [u, d, w, dd, h] of [[7.6, -5.8, 1.2, 1.0, 0.9], [9.6, -9.0, 1.0, 1.0, 0.7], [13.4, -15.6, 1.2, 1.2, 0.8]]) B.boxE('dark', E2, u, u + w, ROOF, ROOF + h, d - dd, d);
  const fp = P3(E2, 7.6, 0, -1.4);
  B.cyl('e37Stone', fp[0], fp[2], ROOF, ROOF + 0.5, 0.35, 0.3, 8);
  B.cyl('dark', fp[0], fp[2], ROOF + 0.5, 21.8, 0.07, 0.035, 6, false);
  B.cyl('dark', fp[0], fp[2], 21.8, 21.95, 0.09, 0.09, 6);

  // ------------------------------------------------------------------ apron: asphalt from the bay doors to the Huntington curb
  // (laid over the sidewalk tongues at y 0.175; ends at the ground's curb line, computed from ctx.ground)
  const curb = (u) => curbDist(ctx, P3(E2, u, 0, 0), E2);
  const AU0 = 0.15, AU1 = 14.35, NS = 8, apron = [];
  for (let k = 0; k <= NS; k++) { const u = AU0 + ((AU1 - AU0) * k) / NS; apron.push([u, Math.max(0.5, curb(u) - 0.05)]); }
  for (let k = 0; k < NS; k++) {
    const [ua, da] = apron[k], [ub, db] = apron[k + 1];
    B.quad('e37Asph', P3(E2, ua, 0.175, 0), P3(E2, ub, 0.175, 0), P3(E2, ub, 0.175, db), P3(E2, ua, 0.175, da), [ua, 0], [ub, 0], [ub, db], [ua, da], [0, 1, 0]);
    B.quad('e37Asph', P3(E2, ua, 0.02, da), P3(E2, ub, 0.02, db), P3(E2, ub, 0.175, db), P3(E2, ua, 0.175, da), [ua, 0], [ub, 0], [ub, 0.13], [ua, 0.13], [E2.nx, 0, E2.nz]);
  }
  for (const s of [0, NS]) {   // apron side lips
    const [u, d] = apron[s], sg = s ? 1 : -1;
    B.quad('e37Asph', P3(E2, u, 0.02, 0), P3(E2, u, 0.02, d), P3(E2, u, 0.175, d), P3(E2, u, 0.175, 0), [0, 0], [d, 0], [d, 0.13], [0, 0.13], [E2.tx * sg, 0, E2.tz * sg]);
  }
  // yellow lane lines between the bays (Mapillary 1639214034565641)
  for (const u of [5.32, 9.57]) atlasQuad(B, 'e37Door', E2, u - 0.06, u + 0.06, 0, 0, 0, DOOR_UV.yellow, { flatD: [0.3, Math.max(0.6, curb(u) - 0.15)], y: 0.18 });

  K.flush(B, 'engine-37', { maxDraws: 12, maxTris: 40000 });

  // ------------------------------------------------------------------ colliders, label
  const bay = BAYS[OPEN_BAY];
  const xz = (p) => [p[0], p[2]];
  const coll = [A_RW, A_RE, A_FE, xz(P3(E2, bay - HS, 0, 0)), xz(P3(E2, bay - HS, 0, -BAY_DEPTH)), xz(P3(E2, bay + HS, 0, -BAY_DEPTH)), xz(P3(E2, bay + HS, 0, 0)), A_FW, A_N1, A_N2];
  ctx.colliders.addPolygon(coll, 0, COPE);
  ctx.colliders.addPolygon(bulk, ROOF, BULK);
  { const c = P3(E2, bay, 0, -5.8); ctx.colliders.addBox(c[0], c[2], 2.5, 8.4, Math.atan2(E2.nx, E2.nz), 0, 3.3); }   // fire engine
  const tp = xz(P3(E2, 9.0, 0, Math.min(4.5, curb(9.0) - 0.6))), look = xz(P3(E2, 9.0, 0, 0));
  K.label({ name: meta.name, zh: meta.zh, poly: RING, teleport: { x: tp[0], z: tp[1], yaw: yawTo(tp[0], tp[1], look[0], look[1]) } });
}

// ==================================================================== helpers
/** distance (along the facade normal) from wall point p to the Huntington Ave curb of ctx.ground; fallback 5 m */
function curbDist(ctx, p, E) {
  const roads = (ctx.ground && ctx.ground.roads) || [];
  let best = Infinity;
  for (const r of roads) {
    if (r.name !== 'Huntington Avenue' || !r.pts) continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < 0.1) continue;
      const tx = dx / L, tz = dz / L, rx = -tz, rz = tx;   // right normal (ground/geom2d convention)
      // ray from p along the facade normal: p + s*n hits the offset line (centre + side*half) ?
      const n = [E.nx, E.nz];
      for (const [side, half] of [[1, r.right], [-1, r.left]]) {
        const ox = a[0] + rx * half * side, oz = a[1] + rz * half * side;      // point on the curb line
        const den = n[0] * rz - n[1] * rx;                                       // n x t (2d) — solve p + s n = o + w t
        const cr = (n[0] * tz - n[1] * tx); if (Math.abs(cr) < 1e-3) continue;
        const qx = ox - p[0], qz = oz - p[2];
        const s = (qx * tz - qz * tx) / cr, w = (qx * n[1] - qz * n[0]) / cr;
        void den;
        if (s > 0.2 && s < 25 && w > -2 && w < L + 2) best = Math.min(best, s);
      }
    }
  }
  return Number.isFinite(best) ? best : 5;
}

/** horizontal runs of the front wall outside the given holes (for the granite base) */
function pierRuns(L, holes) {
  const hs = holes.filter((h) => h.y0 < 0.1).sort((a, b) => a.u0 - b.u0);
  const out = []; let u = 0;
  for (const h of hs) { if (h.u0 > u + 0.01) out.push([u, h.u0]); u = Math.max(u, h.u1); }
  if (L > u + 0.01) out.push([u, L]);
  return out;
}

function offsetIn(ring, d) {
  // inward offset of a clockwise-on-map ring (n = outward) by d metres (simple miter)
  const n = ring.length, E = ring.map((a, i) => edgeFrame(a, ring[(i + 1) % n]));
  return ring.map((p, i) => {
    const e1 = E[(i - 1 + n) % n], e2 = E[i];
    let mx = e1.nx + e2.nx, mz = e1.nz + e2.nz; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const k = 1 / Math.max(0.3, mx * e1.nx + mz * e1.nz);
    return [p[0] - mx * d * k, p[1] - mz * d * k];
  });
}

/** wall quads on edge frame E between y0..y1, leaving rectangular holes */
function wallHoles(B, mat, E, y0, y1, holes, ua = 0, ub = E.L) {
  const hs = holes.filter((h) => h.y1 > y0 + 1e-3 && h.y0 < y1 - 1e-3 && h.u1 > ua && h.u0 < ub);
  const U = new Set([ua, ub]), Y = new Set([y0, y1]);
  for (const h of hs) { U.add(Math.max(ua, h.u0)); U.add(Math.min(ub, h.u1)); Y.add(Math.max(y0, h.y0)); Y.add(Math.min(y1, h.y1)); }
  const us = [...U].sort((a, b) => a - b), ys = [...Y].sort((a, b) => a - b);
  const nn = [E.nx, 0, E.nz];
  for (let j = 0; j < ys.length - 1; j++) {
    const yb = ys[j], yt = ys[j + 1], yc = (yb + yt) / 2;
    if (yt - yb < 1e-4) continue;
    let run = null;
    const fl = (ue) => { if (run === null) return; B.quad(mat, P3(E, run, yb), P3(E, ue, yb), P3(E, ue, yt), P3(E, run, yt), [run, yb], [ue, yb], [ue, yt], [run, yt], nn); run = null; };
    for (let i = 0; i < us.length - 1; i++) {
      const uc = (us[i] + us[i + 1]) / 2;
      if (hs.some((h) => uc > h.u0 && uc < h.u1 && yc > h.y0 && yc < h.y1)) fl(us[i]);
      else if (run === null) run = us[i];
    }
    fl(us[us.length - 1]);
  }
}

/** reveal returns (jambs, head, sill) of a rectangular hole, depth r */
function reveal(B, E, h, r, mat) {
  const t = [E.tx, 0, E.tz];
  B.quad(mat, P3(E, h.u0, h.y0, 0), P3(E, h.u0, h.y0, -r), P3(E, h.u0, h.y1, -r), P3(E, h.u0, h.y1, 0), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], t);
  B.quad(mat, P3(E, h.u1, h.y0, -r), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y1, 0), P3(E, h.u1, h.y1, -r), [0, h.y0], [r, h.y0], [r, h.y1], [0, h.y1], [-t[0], 0, -t[2]]);
  B.quad(mat, P3(E, h.u1, h.y1, 0), P3(E, h.u0, h.y1, 0), P3(E, h.u0, h.y1, -r), P3(E, h.u1, h.y1, -r), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, -1, 0]);
  if (h.y0 > 0.01) B.quad(mat, P3(E, h.u0, h.y0, 0), P3(E, h.u1, h.y0, 0), P3(E, h.u1, h.y0, -r), P3(E, h.u0, h.y0, -r), [h.u0, 0], [h.u1, 0], [h.u1, r], [h.u0, r], [0, 1, 0]);
}

/** quad in the facade plane at depth d with an atlas sub-rectangle [u0,v0,u1,v1]; opts.flatD = horizontal quad on the ground */
function atlasQuad(B, mat, E, u0, u1, y0, y1, d, R, opts = {}) {
  if (opts.flatD) {
    const [d0, d1] = opts.flatD, y = opts.y;
    B.quad(mat, P3(E, u0, y, d1), P3(E, u1, y, d1), P3(E, u1, y, d0), P3(E, u0, y, d0), [R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]], [0, 1, 0]);
    return;
  }
  B.quad(mat, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]], [E.nx, 0, E.nz]);
}

/** box with every face mapped to one atlas point (solid colour from the atlas) */
function solidBox(B, mat, E, u0, u1, y0, y1, d0, d1, R) {
  const c = [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2];
  const P = (u, y, d) => P3(E, u, y, d), n = [E.nx, 0, E.nz], t = [E.tx, 0, E.tz];
  const Q = (a, b, cc, dd, nn) => B.quad(mat, a, b, cc, dd, c, c, c, c, nn);
  Q(P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), n);
  Q(P(u1, y0, d0), P(u0, y0, d0), P(u0, y1, d0), P(u1, y1, d0), [-n[0], 0, -n[2]]);
  Q(P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), [0, 1, 0]);
  Q(P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), t);
  Q(P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), [-t[0], 0, -t[2]]);
}

/** punched window: brick reveal 0.16, glass from the atlas cell, stone sill, optional red dome awning / stone hood */
function window_(B, E, h) {
  const r = 0.16;
  reveal(B, E, h, r, 'e37Brick');
  const cells = h.pair ? [[h.u0, (h.u0 + h.u1) / 2 - 0.05], [(h.u0 + h.u1) / 2 + 0.05, h.u1]] : [[h.u0, h.u1]];
  if (h.pair) B.boxE('dark', E, (h.u0 + h.u1) / 2 - 0.05, (h.u0 + h.u1) / 2 + 0.05, h.y0, h.y1, -r, -r + 0.06, { bottom: false, top: false });
  for (const [a, b] of cells) {
    const c = h.cell, uv = (s, t) => [(c + 0.004 + s * 0.992) / 4, t];
    B.quad('e37Win', P3(E, a, h.y0, -r), P3(E, b, h.y0, -r), P3(E, b, h.y1, -r), P3(E, a, h.y1, -r), uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1), [E.nx, 0, E.nz]);
  }
  if (h.sill) B.boxE('e37Stone', E, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, -r, 0.06);
  if (h.awning) awning(B, E, (h.u0 + h.u1) / 2, h.y1 - 0.05, (h.u1 - h.u0) / 2 + 0.15, 0.95, 0.62);
}

/** stone hood (flat lintel cap with cornice) over a window */
function hood(B, E, c, hw, y) {
  B.boxE('e37Stone', E, c - hw, c + hw, y, y + 0.22, 0, 0.1);
  B.boxE('e37Stone', E, c - hw - 0.08, c + hw + 0.08, y + 0.22, y + 0.34, 0, 0.18);
}

/** quarter-ellipsoid dome awning (red fabric) on the wall plane: centre u=c, base y, half width a, height b, projection D */
function awning(B, E, c, y, a, b, D) {
  const R = DOOR_UV.fabric, NP = 10, NQ = 4;
  const P = (phi, psi) => P3(E, c + a * Math.cos(phi) * Math.cos(psi), y + b * Math.sin(phi) * Math.cos(psi), D * Math.sin(psi));
  const uv = (i, j) => [R[0] + (R[2] - R[0]) * (i / NP), R[1] + (R[3] - R[1]) * (j / NQ)];
  for (let i = 0; i < NP; i++) for (let j = 0; j < NQ; j++) {
    const p0 = (Math.PI * i) / NP, p1 = (Math.PI * (i + 1)) / NP, q0 = (Math.PI / 2) * (j / NQ), q1 = (Math.PI / 2) * ((j + 1) / NQ);
    const pm = (p0 + p1) / 2, qm = (q0 + q1) / 2;
    const nl = [Math.cos(pm) * Math.cos(qm) / a, Math.sin(pm) * Math.cos(qm) / b, Math.sin(qm) / D];
    const hint = [E.tx * nl[0] + E.nx * nl[2], nl[1], E.tz * nl[0] + E.nz * nl[2]];
    if (j === NQ - 1) B.tri('e37Door', P(p0, q0), P(p1, q0), P(pm, q1), uv(i, j), uv(i + 1, j), uv(i, j + 1), hint);
    else B.quad('e37Door', P(p0, q0), P(p1, q0), P(p1, q1), P(p0, q1), uv(i, j), uv(i + 1, j), uv(i + 1, j + 1), uv(i, j + 1), hint);
  }
  // valance edge (bottom hem) as a thin strip
  B.boxE('e37Door', E, c - a, c + a, y - 0.12, y, D * 0.0, 0.04, { top: false });
}

/** segmental arch: intrados (half span hs, springing ys, rise) and a thicker extrados (to jamb outer edge jw,
 *  rising e at the springing); stone front at d=proj, soffit back to -rec; brick spandrels up to yTop */
function arch(B, E, c, hs, ys, rise, t, jw, e, proj, rec, yTop, segs = 12) {
  const arc = (h, r0) => { const R = (h * h + r0 * r0) / (2 * r0), cy = r0 - R, th = Math.atan2(-cy, h); return (s) => { const a = th + (Math.PI - 2 * th) * s; return [R * Math.cos(a), cy + R * Math.sin(a), a]; }; };
  const ai = arc(hs, rise), ao = arc(hs + jw, rise + t - e);
  const n = [E.nx, 0, E.nz];
  const PI_ = (s) => { const p = ai(s); return [c - p[0], ys + p[1], p[2]]; };    // s 0 = left (u small)
  const PO_ = (s) => { const p = ao(s); return [c - p[0], ys + e + p[1], p[2]]; };
  for (let i = 0; i < segs; i++) {
    const s0 = i / segs, s1 = (i + 1) / segs, a0 = PI_(s0), a1 = PI_(s1), b0 = PO_(s0), b1 = PO_(s1);
    B.quad('e37Stone', P3(E, a0[0], a0[1], proj), P3(E, a1[0], a1[1], proj), P3(E, b1[0], b1[1], proj), P3(E, b0[0], b0[1], proj), [a0[0], a0[1]], [a1[0], a1[1]], [b1[0], b1[1]], [b0[0], b0[1]], n);
    // soffit (faces the opening centre / down)
    const am = (a0[2] + a1[2]) / 2, sn = [-Math.cos(am) * -1, -Math.sin(am)];
    const hint = [E.tx * sn[0], sn[1], E.tz * sn[0]];
    B.quad('e37Stone', P3(E, a0[0], a0[1], -rec), P3(E, a1[0], a1[1], -rec), P3(E, a1[0], a1[1], proj), P3(E, a0[0], a0[1], proj), [0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3], hint);
    // extrados return (top of the projecting stone)
    const bm = (b0[2] + b1[2]) / 2, on = [Math.cos(bm) * -1, Math.sin(bm)];
    B.quad('e37Stone', P3(E, b0[0], b0[1], 0), P3(E, b1[0], b1[1], 0), P3(E, b1[0], b1[1], proj), P3(E, b0[0], b0[1], proj), [0, 0], [0.3, 0], [0.3, 0.1], [0, 0.1], [E.tx * on[0], on[1], E.tz * on[0]]);
    // brick spandrel above
    B.quad('e37Brick', P3(E, b0[0], b0[1], 0), P3(E, b1[0], b1[1], 0), P3(E, b1[0], yTop, 0), P3(E, b0[0], yTop, 0), [b0[0], b0[1]], [b1[0], b1[1]], [b1[0], yTop], [b0[0], yTop], n);
  }
  // skewback triangles between jamb tops and the extrados ends
  for (const s of [0, 1]) {
    const a = PI_(s), b = PO_(s), ju = s ? c + hs + jw : c - hs - jw;
    B.tri('e37Stone', P3(E, a[0], ys, proj), P3(E, ju, ys, proj), P3(E, b[0], b[1], proj), [0, 0], [0.3, 0], [0.3, 0.3], n);
    B.quad('e37Stone', P3(E, ju, ys, 0), P3(E, ju, ys, proj), P3(E, ju, b[1], proj), P3(E, ju, b[1], 0), [0, 0], [0.1, 0], [0.1, 0.3], [0, 0.3], [E.tx * (s ? 1 : -1), 0, E.tz * (s ? 1 : -1)]);
  }
  return { PI_, crown: ys + rise, crownOut: ys + e + rise + t - e };
}

/** apparatus bay: stone jambs + segmental arch + keystone, red sectional door (or rolled up with interior) */
function apparatusBay(B, E, c, i, open) {
  // jambs (stone, with yellow-painted bases = bumper guards)
  for (const s of [-1, 1]) {
    const a = s < 0 ? c - HS - JW : c + HS, b = s < 0 ? c - HS : c + HS + JW;
    B.boxE('e37Stone', E, a, b, 0.55, YS, -REC, PROJ, { bottom: false, top: false });
    solidBox(B, 'e37Door', E, a - 0.03, b + 0.03, 0, 0.55, -REC, PROJ + 0.08, DOOR_UV.yellow);
  }
  const A = arch(B, E, c, HS, YS, RISE, ARCT, JW, EXT_E, PROJ, REC, BELT0);
  // keystone
  B.boxE('e37Stone', E, c - 0.24, c + 0.24, A.crown - 0.06, A.crownOut + 0.22, 0, PROJ + 0.05);
  // tympanum (red panel inside the arch) at the door plane
  const R = DOOR_UV.red, rc = [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2];
  for (let k = 0; k < 12; k++) {
    const p0 = A.PI_(k / 12), p1 = A.PI_((k + 1) / 12);
    B.tri('e37Door', P3(E, c, YS, -REC), P3(E, p0[0], p0[1], -REC), P3(E, p1[0], p1[1], -REC), rc, rc, rc, [E.nx, 0, E.nz]);
  }
  // head (door frame) under the tympanum
  B.boxE('dark', E, c - HS, c + HS, YS - 0.08, YS, -REC, -REC + 0.04, { ends: false });
  if (!open) {
    atlasQuad(B, 'e37Door', E, c - HS, c + HS, 0, YS - 0.08, -REC, DOOR_UV.door(i));
    return;
  }
  // rolled-up door: curtain box at the head; interior apparatus floor, walls, ceiling lights, fire engine
  solidBox(B, 'e37Door', E, c - HS, c + HS, YS - 0.3, YS - 0.08, -REC - 0.3, -REC, DOOR_UV.red);
  const D = BAY_DEPTH, u0 = c - HS, u1 = c + HS, H = 4.3;
  B.quad('concrete', P3(E, u0, 0.175, 0.02), P3(E, u1, 0.175, 0.02), P3(E, u1, 0.175, -D), P3(E, u0, 0.175, -D), [u0, 0], [u1, 0], [u1, D], [u0, D], [0, 1, 0]);
  B.quad('dark', P3(E, u0, 0, -REC), P3(E, u0, 0, -D), P3(E, u0, H, -D), P3(E, u0, H, -REC), [0, 0], [D, 0], [D, H], [0, H], [E.tx, 0, E.tz]);
  B.quad('dark', P3(E, u1, 0, -D), P3(E, u1, 0, -REC), P3(E, u1, H, -REC), P3(E, u1, H, -D), [0, 0], [D, 0], [D, H], [0, H], [-E.tx, 0, -E.tz]);
  B.quad('dark', P3(E, u1, 0, -D), P3(E, u0, 0, -D), P3(E, u0, H, -D), P3(E, u1, H, -D), [0, 0], [3, 0], [3, H], [0, H], [E.nx, 0, E.nz]);
  // gear racks / lockers along the side walls (turnout gear) — dark blocks with lit-window strips read as clutter
  for (const [ua, ub] of [[u0, u0 + 0.5], [u1 - 0.5, u1]]) B.boxE('concrete', E, ua, ub, 0.175, 2.0, -D + 0.3, -REC - 4.5, { bottom: false });
  B.quad('dark', P3(E, u0, H, -REC), P3(E, u1, H, -REC), P3(E, u1, H, -D), P3(E, u0, H, -D), [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
  B.quad('dark', P3(E, u0, YS - 0.3, -REC - 0.3), P3(E, u1, YS - 0.3, -REC - 0.3), P3(E, u1, H, -REC - 0.3), P3(E, u0, H, -REC - 0.3), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]);
  for (const d of [-2.5, -5.5, -8.5]) B.boxE('lampGlow', E, c - 0.6, c + 0.6, H - 0.06, H - 0.02, d - 0.15, d + 0.15, { top: false });
  // fire engine (pumper), cab toward the street
  const red = DOOR_UV.red, f = -2.8, L = 7.4, w = 1.25;
  solidBox(B, 'e37Door', E, c - w, c + w, 0.55, 2.9, f - L, f - 2.2, red);         // body
  solidBox(B, 'e37Door', E, c - w, c + w, 0.55, 3.0, f - 2.2, f, red);            // cab
  B.quad('e37Win', P3(E, c - w + 0.15, 1.95, f + 0.001), P3(E, c + w - 0.15, 1.95, f + 0.001), P3(E, c + w - 0.15, 2.85, f + 0.001), P3(E, c - w + 0.15, 2.85, f + 0.001), [0.76, 0.55], [0.99, 0.55], [0.99, 0.95], [0.76, 0.95], [E.nx, 0, E.nz]);
  B.boxE('e37Stone', E, c - w, c + w, 0.45, 0.75, f - 0.1, f + 0.12);                // chrome bumper (light)
  for (const d of [f - 1.2, f - 4.6, f - 6.0]) for (const s of [-1, 1]) {
    const uc = c + s * (w - 0.15);
    B.boxE('dark', E, uc - 0.18, uc + 0.18, 0.03, 1.05, d - 0.52, d + 0.52);
  }
}

/** arched side door with stone surround and fanlight */
function sideDoor(B, E, S) {
  const { c, hs, ys, rise, t, jw } = S, rec = 0.22;
  for (const s of [-1, 1]) {
    const a = s < 0 ? c - hs - jw : c + hs, b = s < 0 ? c - hs : c + hs + jw;
    B.boxE('e37Stone', E, a, b, 0, ys, -rec, 0.08, { bottom: false, top: false });
  }
  const A = arch(B, E, c, hs, ys, rise, t, jw, 0.1, 0.08, rec, S.ys + S.rise + S.t + 0.12, 10);
  B.boxE('e37Stone', E, c - 0.12, c + 0.12, A.crown - 0.05, A.crownOut + 0.1, 0, 0.12);
  // door + fanlight from the atlas side cell (v 0.5..1 = y 0..ys+rise)
  const R = DOOR_UV.side, top = ys + rise;
  const UV = (u, y) => [R[0] + (R[2] - R[0]) * ((u - (c - hs)) / (2 * hs)), R[1] + (R[3] - R[1]) * (y / top)];
  B.quad('e37Door', P3(E, c - hs, 0.15, -rec), P3(E, c + hs, 0.15, -rec), P3(E, c + hs, ys, -rec), P3(E, c - hs, ys, -rec), UV(c - hs, 0.15), UV(c + hs, 0.15), UV(c + hs, ys), UV(c - hs, ys), [E.nx, 0, E.nz]);
  for (let k = 0; k < 10; k++) {
    const p0 = A.PI_(k / 10), p1 = A.PI_((k + 1) / 10);
    B.tri('e37Door', P3(E, c, ys, -rec), P3(E, p0[0], p0[1], -rec), P3(E, p1[0], p1[1], -rec), UV(c, ys), UV(p0[0], p0[1]), UV(p1[0], p1[1]), [E.nx, 0, E.nz]);
  }
  // granite step
  B.boxE('granite', E, c - hs - 0.1, c + hs + 0.1, 0, 0.3, -rec, 0.35, { bottom: false });
}

/** plain service door (painted steel, colour from a solid atlas spot) */
function plainDoor(B, E, h, _col) {
  reveal(B, E, h, 0.15, 'e37Brick');
  B.quad('dark', P3(E, h.u0, h.y0, -0.15), P3(E, h.u1, h.y0, -0.15), P3(E, h.u1, h.y1, -0.15), P3(E, h.u0, h.y1, -0.15), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]);
  B.boxE('e37Stone', E, h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + 0.2, 0, 0.06);
}

/** iron balconette with red fabric backing and 'B' crest, bronze plaque below on the belt course */
function balconette(B, E, c, i) {
  const w = 1.25, y0 = BELT1, y1 = 6.0, D = 0.32;
  B.boxE('dark', E, c - w, c + w, y1 - 0.05, y1, D - 0.04, D);                     // top rail
  B.boxE('dark', E, c - w, c + w, y0 + 0.02, y0 + 0.08, D - 0.04, D, { top: false }); // bottom rail
  for (const s of [-1, 1]) { const u = c + s * w; B.boxE('dark', E, u - 0.03, u + 0.03, y0, y1, 0, D); }
  for (let k = 1; k < 20; k++) { const u = c - w + (2 * w * k) / 20; B.boxE('dark', E, u - 0.012, u + 0.012, y0, y1, D - 0.03, D - 0.01, { top: false, bottom: false }); }
  atlasQuad(B, 'e37Door', E, c - w + 0.05, c + w - 0.05, y0 + 0.08, y1 - 0.05, D - 0.06, DOOR_UV.fabric);
  atlasQuad(B, 'e37Door', E, c - 0.3, c + 0.3, y0 + 0.12, y1 - 0.08, D + 0.005, DOOR_UV.crest);
  // plaque
  B.boxE('dark', E, c - 0.8, c + 0.8, 4.56, 4.9, 0, 0.13);
  atlasQuad(B, 'e37Door', E, c - 0.78, c + 0.78, 4.58, 4.88, 0.132, DOOR_UV.plaque(i));
}
