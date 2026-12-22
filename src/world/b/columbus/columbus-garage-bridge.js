// Columbus Garage footbridge: the mesh-caged pedestrian bridge over the Southwest Corridor (Orange Line + Amtrak NEC)
// from the Columbus Parking Garage's rail-side stair tower to the service court behind Curry Student Center.
// Identification: OSM footway bridge (layer 1) (221,137)->(195,114) with its landing stairs/ramps (steps
// (216,133)->(226,122), ramp (216,133)->(191,161), switchback ramp + stairs at (193..220, 87..122)); BPDA 2023
// ortho shows the deck, the long ramp along the garage face and the switchback ramp along the north cut wall.
// Owner photos 2026-12 (garage-13-bridge-end, court-23/24; gitignored): galvanised mesh cage on concrete parapets with
// black handrails; tower door with "Route to 716 Columbus Place" signs (modelled in columbus-garage-walk);
// curved ramp (white pipe rails) down along the garage, stair to the NE; on the Curry side a concrete stair with
// black pipe rails down to the service drive beside the guard booth (booth + court belong to the site-core module).
// Geometry: assets/blender/columbus/columbus-garage-bridge.blend (generated from _columbus-garage/walk.json).
// This module keeps walkables, colliders, the label and the constants other modules read.
import { label } from './_kit/index.js';
import { C, BY, W, ring, helpers, yawAlong } from './_columbus-garage/walk.js';

export const meta = {
  name: 'Columbus Garage Footbridge',
  zh: '哥伦布停车楼铁路人行天桥',
  region: 'columbus',
  sources: ['osm:footway bridge=yes layer=1 (221,137)-(195,114)', 'bpda:ortho-2023', 'owner-photos:2026-12 (garage-13, court-23, court-24; not committed)'],
};
export const replaces = [];

/** Deck height of the bridge and both landings (m above grade). */
export const BRIDGE_DECK_Y = BY;
/** Bottom of the Curry-side landing stair: on the service drive next to the guard booth (y = grade).
 *  yaw = player yaw looking away from the stair (towards the drive). For the site-core module. */
export const FAR_STAIR_BOTTOM = (() => {
  const sf = C.stairF, [x, z] = W((sf.s0b + sf.s1b) / 2, sf.dTop + 0.4);
  return { x: +x.toFixed(2), y: 0, z: +z.toFixed(2), yaw: +yawAlong(0, 1).toFixed(3) };
})();
/** Grade-level apron at the stair foot / ramp end (world polygon), kept free by this module. */
export const FAR_GRADE_APRON = ring(C.gradeF.s0, C.gradeF.s1, C.gradeF.d0, C.gradeF.d1);
/** Bottom of the garage-side ramp and stair (world x,z; grade). */
export const GARAGE_RAMP_BOTTOM = W((C.rampG.s0 + C.rampG.s1) / 2, C.rampG.dBot);
export const GARAGE_STAIR_BOTTOM = W((C.stairG.s0 + C.stairG.s1) / 2, C.stairG.dBot);

export async function build(ctx) {
  const { flat, slopeD, wall, sideD } = helpers(ctx);
  const { span: sp, landG: lg, rampG: rg, stairG: sg, landF: lf, lane1: l1, turnF: tf, lane2: l2, stairF: sf } = C;
  const ym = BY / 2;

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
  wall([[lf.s1 - 0.2, lf.d0], [lf.s1 - 0.2, sp.d0 + 0.3]], 0, F1); wall([[lf.s1 - 0.2, sp.d1 - 0.3], [lf.s1 - 0.2, lf.d1]], 0, F1);
  wall([[lf.s0 + 0.15, sf.dTop], [lf.s0 + 0.15, lf.d1]], 0, F1);
  wall([[sf.s1a, lf.d0], [lf.s1, lf.d0]], 0, F1);          // stub between the stair and the cut parapet
  // switchback ramp along the cut wall: lane 1 (down to the turn), turn platform, lane 2 (down to grade)
  slopeD(l1.s0, l1.s1, l1.dTop, l1.dBot, BY, ym); flat(tf.s0, tf.s1, tf.d0, tf.d1, ym); slopeD(l2.s0, l2.s1, l2.dTop, l2.dBot, ym, 0);
  sideD(l1.s1 - 0.12, l1.dTop, l1.dBot, BY, ym, 1.1);
  sideD(l1.s0 + 0.05, l1.dTop, l1.dBot, BY, ym, 1.1);       // barrier between the lanes (covers lane 2's inner side too)
  sideD(l2.s0 + 0.12, l2.dTop, l2.dBot, ym, 0, 1.1);
  wall([[tf.s0, tf.d1 - 0.12], [tf.s1, tf.d1 - 0.12]], 0, ym + 1.0);
  wall([[tf.s1 - 0.12, tf.d0], [tf.s1 - 0.12, tf.d1]], 0, ym + 1.0); wall([[tf.s0 + 0.12, tf.d0], [tf.s0 + 0.12, tf.d1]], 0, ym + 1.0);
  // switchback stair (SW): flight a down to the mid landing, flight b back down to the drive
  slopeD(sf.s0a, sf.s1a, sf.dTop, sf.dMid0, BY, ym);
  flat(sf.s0b, sf.s1a, sf.dMid1, sf.dMid0, ym);
  slopeD(sf.s0b, sf.s1b, sf.dMid0, sf.dTop, ym, 0);
  sideD(sf.s1a - 0.1, sf.dTop, sf.dMid0, BY, ym, 1.0);
  wall([[sf.s1b, sf.dMid0], [sf.s1b, sf.dTop], [sf.s0a, sf.dTop], [sf.s0a, sf.dMid0]], 0, BY + 1.0);   // wall between the flights
  wall([[sf.s0b, sf.dMid1 + 0.1], [sf.s1a, sf.dMid1 + 0.1]], 0, ym + 1.0);
  wall([[sf.s1a - 0.1, sf.dMid1], [sf.s1a - 0.1, sf.dMid0]], 0, ym + 1.0);
  sideD(sf.s0b + 0.1, sf.dMid1, sf.dTop, ym, 0, 1.0);

  // keep trees / street furniture off the structures
  ctx.siteKeepOut = ctx.siteKeepOut || [];
  ctx.siteKeepOut.push(ring(lg.s0, lg.s1, lg.d0, lg.d1), ring(rg.s0, rg.s1, rg.dBot, rg.dTop), ring(sg.s0, sg.s1, sg.dTop, sg.dBot),
    ring(lf.s0, lf.s1, lf.d0, lf.d1), ring(tf.s0, l1.s1, l1.dTop, tf.d1), ring(sf.s0b, sf.s1a, sf.dMid1, sf.dTop), FAR_GRADE_APRON);

  const mid = W((sp.s0 + sp.s1) / 2, (sp.d0 + sp.d1) / 2);
  label(ctx, { name: meta.name, zh: meta.zh, x: mid[0], z: mid[1], kind: 'landmark', priority: 1,
    poly: ring(sp.s0, sp.s1, sp.d0, sp.d1),
    teleport: { x: mid[0], z: mid[1], y: BY, yaw: yawAlong(1, 0) } });
  return [];
}
