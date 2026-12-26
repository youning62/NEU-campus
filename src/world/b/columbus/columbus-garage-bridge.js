// Columbus Garage footbridge: the mesh-caged pedestrian bridge over the Southwest Corridor (Orange Line + Amtrak NEC)
// from the Columbus Parking Garage's rail-side stair tower to the service court behind Curry Student Center.
// Identification: OSM footway bridge (layer 1) (221,137)->(195,114) with its landing stairs/ramps (steps
// (216,133)->(226,122), ramp (216,133)->(191,161), switchback ramp + stairs at (193..220, 87..122)); BPDA 2023
// ortho shows the deck, the long ramp along the garage face and the switchback ramp along the north cut wall.
// Owner photos 2026-12 (garage-13-bridge-end, court-23/24; gitignored): galvanised mesh cage on concrete parapets with
// black handrails; tower door with "Route to 716 Columbus Place" signs (modelled in columbus-garage-walk);
// curved ramp (white pipe rails) down along the garage, stair to the NE; on the Curry side ONE straight concrete
// flight with black pipe rails on both sides running WSW from the landing past the guard booth's NE side down to the
// service drive (court-24 + BPDA ortho; booth + court belong to the site-core module), lamp posts left of its top
// platform and at the booth's NE corner. Pose of court-24 solved from landmarks: see research/.../locate-court-24-farstair.png.
// Geometry: assets/blender/columbus/columbus-garage-bridge.blend (generated from _columbus-garage/walk.json).
// This module keeps walkables, colliders, the label and the constants other modules read.
import { label } from './_kit/index.js';
import { C, BY, W, ring, helpers, yawAlong, stairFrame } from './_columbus-garage/walk.js';

export const meta = {
  name: 'Columbus Garage Footbridge',
  zh: '哥伦布停车楼铁路人行天桥',
  region: 'columbus',
  sources: ['osm:footway bridge=yes layer=1 (221,137)-(195,114)', 'bpda:ortho-2023', 'owner-photos:2026-12 (garage-13, court-23, court-24; not committed)'],
};
export const replaces = [];

/** Deck height of the bridge and both landings (m above grade). */
export const BRIDGE_DECK_Y = BY;
const SF = stairFrame();
/** Bottom of the Curry-side landing stair (foot of the last riser): on the service drive at the guard booth's NE
 *  corner (y = grade). yaw = player yaw looking away from the stair (WSW, down the drive). For the site-core module. */
export const FAR_STAIR_BOTTOM = { x: C.stairF.foot[0], y: SF.yF, z: C.stairF.foot[1], yaw: +Math.atan2(-SF.a[0], -SF.a[1]).toFixed(3) };
/** Footprint of the far stair incl. its cheek walls (world polygon), kept free by this module. */
export const FAR_STAIR_FOOTPRINT = (() => { const w = C.stairF.w / 2 + 0.25; return [SF.Q(-0.6, -w), SF.Q(SF.L, -w), SF.Q(SF.L, w), SF.Q(-0.6, w)].map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]); })();
/** Grade-level apron at the stair foot / ramp end (world polygon), kept free by this module. */
export const FAR_GRADE_APRON = ring(C.gradeF.s0, C.gradeF.s1, C.gradeF.d0, C.gradeF.d1);
/** Bottom of the garage-side ramp and stair (world x,z; grade). */
export const GARAGE_RAMP_BOTTOM = W((C.rampG.s0 + C.rampG.s1) / 2, C.rampG.dBot);
export const GARAGE_STAIR_BOTTOM = W((C.stairG.s0 + C.stairG.s1) / 2, C.stairG.dBot);

export async function build(ctx) {
  const { flat, slopeD, wall, sideD } = helpers(ctx);
  const { span: sp, landG: lg, rampG: rg, stairG: sg, landF: lf, lane1: l1, turnF: tf, lane2: l2, stairF: sf } = C;
  const { Q, L: SL, h: sh } = SF;
  const ym = BY / 2;
  // repair r7: the Curry-side grade was lowered with the red box (walk.json gradeF.y / stairF.yFoot)
  const yR = C.gradeF.y ?? 0, ymF = (BY + yR) / 2, yB = Math.min(yR, SF.yF) - 0.3;

  // ---- span over the cut: deck + cage walls (open below: trains and the cut stay visible/reachable as before)
  flat(sp.s0 - 0.05, sp.s1 + 0.05, sp.d0, sp.d1, BY);
  for (const d of [sp.d0 + 0.3, sp.d1 - 0.3]) wall([[sp.s0, d], [sp.s1, d]], BY - 0.3, BY + 3.4);

  // ---- garage-side landing (on columns): parapets with openings for the span, the ramp (SW) and the stair (NE)
  flat(lg.s0, lg.s1, lg.d0, lg.d1, BY);
  const P0 = BY - 0.3, P1 = BY + 1.05;
  wall([[lg.s0 + 0.3, lg.d0], [lg.s0 + 0.3, sp.d0 + 0.3]], P0, P1); wall([[lg.s0 + 0.3, sp.d1 - 0.3], [lg.s0 + 0.3, lg.d1]], P0, P1);
  wall([[lg.s0, lg.d0 + 0.25], [rg.s0, lg.d0 + 0.25]], P0, P1); wall([[rg.s1, lg.d0 + 0.25], [lg.s1, lg.d0 + 0.25]], P0, P1);
  wall([[lg.s0, lg.d1 - 0.25], [sg.s0, lg.d1 - 0.25]], P0, P1); wall([[sg.s1, lg.d1 - 0.25], [lg.s1, lg.d1 - 0.25]], P0, P1);
  // ramp along the garage face down to grade (solid to grade)
  slopeD(rg.s0, rg.s1, rg.dTop, rg.dBot, BY, 0);
  for (const s of [rg.s0 + 0.15, rg.s1 - 0.15]) sideD(s, rg.dTop, rg.dBot, BY, 0, 1.15);
  // NE stair (two flights, solid)
  slopeD(sg.s0, sg.s1, sg.dTop, sg.dMid0, BY, ym); flat(sg.s0, sg.s1, sg.dMid0, sg.dMid1, ym); slopeD(sg.s0, sg.s1, sg.dMid1, sg.dBot, ym, 0);
  for (const s of [sg.s0 + 0.1, sg.s1 - 0.1]) { sideD(s, sg.dTop, sg.dMid0, BY, ym, 1.0); sideD(s, sg.dMid0, sg.dMid1, ym, ym, 1.0); sideD(s, sg.dMid1, sg.dBot, ym, 0, 1.0); }

  // ---- far landing (Curry side, solid block)
  flat(lf.s0, lf.s1, lf.d0, lf.d1, BY);
  const F1 = BY + 1.05;
  wall([[lf.s1 - 0.2, lf.d0], [lf.s1 - 0.2, sp.d0 + 0.3]], yB, F1); wall([[lf.s1 - 0.2, sp.d1 - 0.3], [lf.s1 - 0.2, lf.d1]], yB, F1);
  wall([[lf.s0 + 0.15, lf.d0], [lf.s0 + 0.15, lf.d1]], yB, F1);
  // SW parapet with the opening for the stair (cheek lines cross the edge at sCut[0] / sCut[1])
  const sCut = [sAtEdge(sf.w / 2 + 0.2), sAtEdge(-(sf.w / 2 + 0.2))].sort((a, b) => a - b);
  if (sCut[0] > lf.s0) wall([[lf.s0, lf.d0 + 0.15], [sCut[0], lf.d0 + 0.15]], yB, F1);
  wall([[sCut[1], lf.d0 + 0.15], [lf.s1, lf.d0 + 0.15]], yB, F1);
  // switchback ramp along the cut wall: lane 1 (down to the turn), turn platform, lane 2 (down to grade)
  slopeD(l1.s0, l1.s1, l1.dTop, l1.dBot, BY, ymF); flat(tf.s0, tf.s1, tf.d0, tf.d1, ymF); slopeD(l2.s0, l2.s1, l2.dTop, l2.dBot, ymF, yR);
  // r7: the lowered parts (< 0.3 m) sit inside the east-zone walkable pit (site-sculpture-court ez-drape), which ignores
  // ground-level surfaces: re-add lane 2 and the stair through ctx.ezLow
  ctx.ezLow = ctx.ezLow || [];
  { const PADL = 0.3, lo = (a, b) => [Math.min(a, b) - PADL, Math.max(a, b) + PADL];
    const [s0, s1] = lo(l2.s0, l2.s1), [d0, d1] = lo(l2.dTop, l2.dBot);
    ctx.ezLow.push({ poly: ring(s0, s1, d0, d1), fn: (x, z) => { const d = (x - C.O[0]) * C.N[0] + (z - C.O[1]) * C.N[1]; return ymF + (yR - ymF) * Math.min(1, Math.max(0, (d - l2.dTop) / (l2.dBot - l2.dTop))); } }); }
  sideD(l1.s1 - 0.12, l1.dTop, l1.dBot, BY, ymF, 1.1, yB);
  sideD(l1.s0 + 0.05, l1.dTop, l1.dBot, BY, ymF, 1.1, yB);       // barrier between the lanes (covers lane 2's inner side too)
  sideD(l2.s0 + 0.12, l2.dTop, l2.dBot, ymF, yR, 1.1, yB);
  wall([[tf.s0, tf.d1 - 0.12], [tf.s1, tf.d1 - 0.12]], yB, ymF + 1.0);
  wall([[tf.s1 - 0.12, tf.d0], [tf.s1 - 0.12, tf.d1]], yB, ymF + 1.0); wall([[tf.s0 + 0.12, tf.d0], [tf.s0 + 0.12, tf.d1]], yB, ymF + 1.0);
  // ONE straight line WSW (solid to grade): deck strip, upper flight (upN risers) to the intermediate platform at yPlat
  // (court-24 camera spot), platform, main flight (n risers) down to the foot on the drive
  {
    const PAD = 0.3, hw = sf.w / 2;
    const stairPoly = [Q(-0.6 - PAD, -hw - PAD), Q(SL + PAD, -hw - PAD), Q(SL + PAD, hw + PAD), Q(-0.6 - PAD, hw + PAD)];
    const stairFn = (x, z) => { const t = (x - SF.T[0]) * SF.a[0] + (z - SF.T[1]) * SF.a[1]; return sh(t); };
    ctx.walkable.addFn(stairPoly, stairFn);
    ctx.ezLow.push({ poly: stairPoly, fn: stairFn });   // r7: see lane 2
    // cheek colliders run from the landing edge down to where the flight is < 0.5 m high (tEnd): the last steps can be
    // stepped onto from the sides too, so the foot is reachable from the drive in any direction (site-core walk probe)
    const tEnd = SL - (0.47 / (SF.yP - SF.yF)) * (SL - sf.land);
    for (const u of [-hw - 0.1, hw + 0.1]) {
      const te = tEdge(u), n = Math.ceil((tEnd - te) / 1.5);
      for (let k = 0; k < n; k++) {
        const t0 = te + (tEnd - te) * k / n, t1 = te + (tEnd - te) * (k + 1) / n;
        ctx.colliders.addPolyline([Q(t0, u), Q(t1, u)], yB, Math.max(sh(t0), sh(t1)) + 1.0);
      }
    }
    // lamp posts (Blender): tall pole from grade at the stair top (left), pole at the foot (left, booth corner)
    { const [x, z] = Q(sf.lamp1, -(hw + 0.5)); ctx.colliders.addCircle(x, z, 0.12, yB, BY + 4.0, 6); }
    ctx.colliders.addCircle(sf.lamp2[0], sf.lamp2[1], 0.12, SF.yF - 0.3, SF.yF + 4.0, 6);
  }
  // keep trees / street furniture off the structures
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  ctx.siteKeepOut.push(ring(lg.s0, lg.s1, lg.d0, lg.d1), ring(rg.s0, rg.s1, rg.dBot, rg.dTop), ring(sg.s0, sg.s1, sg.dTop, sg.dBot),
    ring(lf.s0, lf.s1, lf.d0, lf.d1), ring(tf.s0, l1.s1, l1.dTop, tf.d1), FAR_STAIR_FOOTPRINT, FAR_GRADE_APRON);

  const mid = W((sp.s0 + sp.s1) / 2, (sp.d0 + sp.d1) / 2);
  label(ctx, { name: meta.name, zh: meta.zh, x: mid[0], z: mid[1], kind: 'landmark', priority: 1,
    poly: ring(sp.s0, sp.s1, sp.d0, sp.d1),
    teleport: { x: mid[0], z: mid[1], y: BY, yaw: yawAlong(1, 0) } });
  return [];
}

// t where the stair line at offset u crosses the far landing's SW edge (d = landF.d0)
function tEdge(u) {
  const { N, O } = C, dAt = (t) => { const [x, z] = SF.Q(t, u); return (x - O[0]) * N[0] + (z - O[1]) * N[1]; };
  return (C.landF.d0 - dAt(0)) / (dAt(1) - dAt(0));
}
// s position where the stair-frame line at offset u crosses the far landing's SW edge
function sAtEdge(u) {
  const { U, O } = C, [x, z] = SF.Q(tEdge(u), u);
  return (x - O[0]) * U[0] + (z - O[1]) * U[1];
}
