// West Village Parking Garage (西村停车场), Leon St. Round-2 module (westvillage region), Blender-authored.
// Geometry: assets/blender/westvillage/west-village-garage.blend -> assets/glb/westvillage/west-village-garage.glb
// (headless build script kept in .agent/west-village-garage/build_garage.py). Spec: research/buildings/west-village-garage/spec.md
// Three-level garage between West Village E (south) and Behrakis (north) with a flat roof deck at 8.7 m (garden: landscape
// agent). Leon St face: tan brick block to a 9.6 m parapet, two vehicle openings, grey fascia, two bands of ribbed vent
// screens, "WEST VILLAGE GARAGE" letters; open stair bay at the NE corner (landing 5.44 m = Behrakis stair top, flight to the
// deck). W + NW faces: brick with vent screens + exterior stairs up to the NW deck corner (inferred, no close imagery).
// This file keeps meta, replaces, colliders, walkable surfaces and the label; the JS meshes are only the ?noglb massing.
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'West Village Parking Garage', zh: '西村停车场', region: 'westvillage',
  sources: ['mapillary:1155135906971345', 'mapillary:1854535362354528', 'mapillary:1879821776505056', 'mapillary:1153031427511833',
    'mapillary:1663981512088898', 'mapillary:1814786686234267', 'mapillary:5119344234959352', 'mapillary:152217536867140',
    'mapillary:495026868614998', 'mapillary:1161878336336329',
    'bpda:BOS-JWFTR-AK7S5-G3WD6', 'bpda:ortho-2023', 'osm:w181031026', 'esri:world-imagery (reference only)'],
};
export const replaces = ['w181031026'];
// the unnamed leisure=garden polygon traced over the garage (its roof garden) is drawn by the ground module as an
// at-grade lawn that shows in the open NE stair bay; the roof garden belongs on the 8.7 m deck (landscape agent).
// The Leon St forecourt (base land in the ground module) is paved by this module's brick apron (GLB 'wvgPaving').
export const hidesAreas = [{ k: 'leisure=garden', near: [-205.5, 343.3], r: 4 }];

// ---------------------------------------------------------------- constants (match build_garage.py)
const DECK = 8.7, PAR = 9.6, LAND = 5.44, U_BLOCK = 16.3, G2 = 0.26;
const P = {
  0: [-248.4, 328.4], 1: [-237.9, 308.1], 2: [-222.0, 314.3], 3: [-170.1, 342.4], 4: [-168.2, 343.5],
  6: [-177.9, 365.3], 7: [-185.0, 361.8], 8: [-186.3, 364.7], 9: [-229.9, 342.8], 10: [-236.9, 336.2],
  11: [-245.0, 331.2], 12: [-246.9, 330.2],
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const len = (a) => Math.hypot(a[0], a[1]);
const norm = (a) => { const l = len(a); return [a[0] / l, a[1] / l]; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

// Leon St frame: origin J (junction with WV E), t toward the NE corner, n outward (east)
const J = P[6], TE = norm(sub(P[4], J)), NE_ = TE[1] > 0 ? [TE[1], -TE[0]] : [-TE[1], TE[0]];
const NEo = NE_[0] > 0 ? NE_ : [-NE_[0], -NE_[1]];
const eP = (u, v = 0) => add(add(J, TE, u), NEo, v);
const uP3 = dot(sub(P[3], J), TE), vP3 = dot(sub(P[3], J), NEo);
const RB = eP(U_BLOCK, vP3), RC = eP(U_BLOCK, 0);
const BUILT = [P[0], P[1], P[2], P[3], RB, RC, P[6], P[7], P[8], P[9], P[10], P[11], P[12]];
const BAY = [P[4], P[3], RB, RC];
const APRON = [J, RC, RB, P[3], P[4], [-165.46, 344.72], [-171.64, 368.43]];

function pip(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const OSM = [P[0], P[1], P[2], P[3], P[4], P[6], P[7], P[8], P[9], P[10], P[11], P[12]];
/** facade frame of edge a->b with n pointing out of the footprint */
function fr(a, b) {
  const t = norm(sub(b, a)); let n = [t[1], -t[0]];
  const m = add([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n, 0.05);
  if (pip(m[0], m[1], OSM)) n = [-n[0], -n[1]];
  return { a, t, n, L: len(sub(b, a)), at: (u, v = 0) => add(add(a, t, u), n, v), uv: (x, z) => [dot(sub([x, z], a), t), dot(sub([x, z], a), n)] };
}
const quadUV = (f, u0, u1, v0, v1) => [f.at(u0, v0), f.at(u1, v0), f.at(u1, v1), f.at(u0, v1)];

/** exterior stair on face f rising along +u from u0: [flight N, landing 1.5, flight N], top at DECK; returns {poly, fn, uTop} */
function stairRamp(f, u0, N) {
  const h = DECK / (2 * N), run = (N - 1) * G2;
  const u1 = u0 + run, u2 = u1 + 1.5, u3 = u2 + run, zL = N * h;
  const z = (u) => (u < u0 ? h : u < u1 ? h + ((u - u0) / run) * (zL - h)
    : u < u2 ? zL : u < u3 ? zL + h + ((u - u2) / run) * (DECK - zL - h) : DECK);
  return { poly: quadUV(f, u0 - 0.3, u3, 0.06, 2.46), fn: (x, zz) => z(f.uv(x, zz)[0]), uTop: u3, u1, u2, zL };
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-garage');

  // ---- ?noglb massing only (the GLB replaces these meshes)
  K.mat('wvgJsMassBrick', { color: '#a97d60', rough: 0.9 });
  K.mat('wvgJsMassDeck', { color: '#a29e96', rough: 0.9 });
  const ring = K.orientCW(BUILT);
  for (const e of K.edges(ring)) B.wall(e, 0, e.len, 0, PAR, 'wvgJsMassBrick');
  B.flat(ring, DECK, 'wvgJsMassDeck');
  B.flat(K.orientCW(BAY), LAND, 'wvgJsMassDeck');

  // ---- colliders: garage block to the deck, parapets on the exposed faces (openings onto the stairs at the NW corner)
  ctx.colliders.addPolygon(BUILT, 0, DECK);
  const fW = fr(P[0], P[1]), fNW = fr(P[1], P[2]), fE = fr(RC, J);
  ctx.colliders.addPolyline([P[12], P[0], fW.at(fW.L - 2.6)], DECK, PAR);
  ctx.colliders.addPolyline([fNW.at(2.6), P[2]], DECK, PAR);
  ctx.colliders.addPolyline([RB, RC, J], DECK, PAR);
  // deck edge over the stair bay: rail except where the bay flight arrives (u 16.3..17.6)
  ctx.colliders.addPolyline([eP(17.7, vP3 - 0.15), eP(uP3 - 0.3, vP3 - 0.15)], DECK, DECK + 1.05);

  // ---- walkable: roof deck (flat slab for the landscape agent), NE bay landing + flight, exterior stairs + corner landing
  ctx.walkable.addFlat(BUILT, DECK);
  ctx.walkable.addFlat(APRON, 0.16);                // Leon St forecourt brick apron (flush with the sidewalk)
  ctx.walkable.addFlat(BAY, LAND);
  ctx.colliders.addPolyline([add(RC, TE, 0.4), sub(P[4], [TE[0] * 0.2, TE[1] * 0.2])].map((p) => add(p, NEo, -0.1)), LAND, LAND + 1.05);
  {
    const RIS = (DECK - LAND) / 19, u0 = 17.6, u1 = u0 + 19 * 0.28;
    const poly = [eP(U_BLOCK + 0.35, vP3 + 0.3), eP(u1, vP3 + 0.3), eP(u1, vP3 + 1.5), eP(U_BLOCK + 0.35, vP3 + 1.5)];
    ctx.walkable.addFn(poly, (x, z) => {
      const u = dot(sub([x, z], J), TE);
      return u <= u0 ? DECK : Math.max(LAND, DECK - ((u - u0) / 0.28) * RIS);
    });
    ctx.colliders.addPolyline([eP(u0, vP3 + 1.5), eP(u1, vP3 + 1.5)], LAND, DECK + 1.0);
  }
  const fN2 = fr(P[2], P[1]);                       // NW stair rises from near Behrakis toward the corner
  const sW = stairRamp(fW, 2.0, 26), sN = stairRamp(fN2, 1.0, 26);
  for (const [f, s] of [[fW, sW], [fN2, sN]]) {
    ctx.walkable.addFn(s.poly, s.fn);
    ctx.colliders.addPolyline([f.at(2.0 - 0.3, 2.56), f.at(s.u1, 2.56)], 0, s.zL + 1.0);
    ctx.colliders.addPolyline([f.at(s.u1, 2.56), f.at(s.uTop, 2.56)], s.zL - 0.5, DECK + 1.0);
  }
  {
    const cW = fW.at(sW.uTop, 0.06), cN = fN2.at(sN.uTop, 0.06), nW = fW.n, nN = fNW.n;
    const oW = add(cW, nW, 2.4), oN = add(cN, nN, 2.4);
    // outer corner = intersection of the two offset lines
    const d1 = fW.t, d2 = fNW.t, den = d1[0] * d2[1] - d1[1] * d2[0];
    const tt = ((oN[0] - oW[0]) * d2[1] - (oN[1] - oW[1]) * d2[0]) / den;
    const corner = add(oW, d1, tt);
    ctx.walkable.addFlat([cW, oW, corner, oN, cN, P[1]], DECK);
    ctx.colliders.addPolyline([oW, corner, oN], DECK, DECK + 1.05);
  }

  const res = B.flush();
  // teleport: on Leon St, framing the garage entrance + lettering (yaw 66 = looking WSW at the face)
  const tp = eP(9.0, 17.0);
  K.label({ name: 'West Village Parking Garage', zh: '西村停车场', poly: OSM, teleport: { x: tp[0], z: tp[1], yaw: 66 } });
  console.log('[b/westvillage/west-village-garage]', 'noglb draw calls', res.drawCalls, 'deck', DECK, 'fE', fE.L.toFixed(1));
}
