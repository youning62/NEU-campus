// Campus Kart test track: "卡特球场 Carter Field circuit" (temporary).
//
// Where: the north artificial-turf pitch of Carter Playground (OSM leisure=pitch, ~116 x 65 m, between the Southwest
// Corridor rail cut and Columbus Ave, next to SquashBusters / Davenport Commons). It is the largest flat, obstacle-free
// surface next to the campus core: no buildings, trees (greenery keeps pitches clear), lamps or colliders inside, all at
// grade, and it stays open all year (the seasonal air dome covers the OTHER, south-west pitch). Nothing that other
// work is touching is nearby.
//
// Format (read by track.js buildTrack):
//   points      closed centreline, game metres [x, z] (x east, z south), in RACING ORDER. A centripetal Catmull-Rom
//               spline passes through every point; put points every 10-20 m on straights and every ~30 deg on arcs.
//   width       driveable ribbon width (m); runoff: extra metres to the soft barrier on each side
//   startAt     [x, z] near the centreline: the start/finish line (grid slots are painted behind it)
//   laps, checkpoints (evenly spaced, the first one is the start line)
//   boostPads   [{ at, offset, length, width }]   at = fraction of the lap after the start line, offset + = right
//   itemRows    [{ at, count }]                     a row of item boxes across the track
//   ramps       [{ at, offset, length, width, height }]
//   coinLines   [{ at, offset, count, spacing }]    coins in a line along the track (1 coin each; coins.js, RACE.coins)
//   cards       [{ at, offset, height }]            campus cards worth RACE.coins.cardValue; height = centre above the
//                                                   ground (default: standing on it), e.g. in the air after a ramp
// Keep neighbouring parts of the loop >= width + 2 * runoff apart and corner radii >= ~6 m.
//
// Redrawing it elsewhere: replace `points` (and startAt). A road zone drawn in the campus layout editor
// (tools/veg-editor, campus_layout.json: zones[] with shape "road", `centerline` [{x, z}...] and `width`, same game
// frame) becomes a track with trackFromLayoutZone(zone) below: the centreline is used as the loop (closed back to its
// first point) and the zone width as the track width.
//
// The layout below in the pitch's own frame (a along the long side from its west corner, b across): bottom straight
// b = 8 (start), hairpin right (R 8), infield straight b = 24, hairpin left (R 7), middle straight b = 38 (boost pad),
// hairpin right (R 8), top straight back (item row, ramp, boost pad), two R 14 corners down the west end.
export default {
  id: 'carter-field-test',
  name: '卡特球场赛道 Carter Field Circuit',
  width: 9,
  runoff: 2,
  laps: 3,
  checkpoints: 8,
  startAt: [343.11, 88.91],
  points: [
    [329.84, 76.76], [343.11, 88.91], [355.64, 100.38], [368.17, 111.86], [371.85, 113.78], [376.01, 113.62],
    [379.53, 111.42], [381.47, 107.78], [381.31, 103.66], [379.1, 100.18], [365.83, 88.03], [351.83, 75.2],
    [349.89, 72.16], [349.75, 68.56], [351.45, 65.37], [354.53, 63.45], [358.17, 63.31], [361.39, 64.98],
    [376.87, 79.16], [392.34, 93.34], [396.02, 95.25], [400.18, 95.09], [403.7, 92.89], [405.65, 89.25],
    [405.49, 85.14], [403.27, 81.66], [384.56, 66.55], [366.58, 52.12], [347.87, 37.02], [341.43, 33.66],
    [334.16, 33.94], [327.99, 37.79], [323.55, 42.53], [318.77, 47.64], [315.37, 54.02], [315.65, 61.21],
    [319.53, 67.31],
  ],
  boostPads: [
    { at: 0.375, offset: 0, length: 7, width: 3.6 },
    { at: 0.70, offset: 2, length: 6, width: 3.2 },
  ],
  itemRows: [
    { at: 0.06, count: 4 },
    { at: 0.595, count: 4 },
  ],
  ramps: [
    { at: 0.645, offset: -2.2, length: 4, width: 3.6, height: 0.55 },
  ],
  // lap length 345.5 m: lines of 5 on the straights (one leads into the second boost pad, one hugs the inside of the two
  // west corners); cards on risky spots: in the air 4 m past the ramp (only a kart that takes the ramp reaches it) and
  // on the inside apex of two hairpins
  coinLines: [
    { at: 0.191, offset: 2.2, count: 5, spacing: 2.5 },
    { at: 0.408, offset: -2.6, count: 5, spacing: 2.5 },
    { at: 0.660, offset: 2.0, count: 5, spacing: 2.5 },
    { at: 0.810, offset: -2.8, count: 5, spacing: 2.2 },
    { at: 0.932, offset: 0, count: 5, spacing: 2.5 },
  ],
  cards: [
    { at: 0.668, offset: -2.2, height: 1.6 },
    { at: 0.310, offset: 3.2 },
    { at: 0.501, offset: -3.2 },
  ],
};

/** campus_layout.json road zone -> track data (see the header) */
export function trackFromLayoutZone(zone, extra = {}) {
  const pts = (zone.centerline || []).map((p) => [p.x, p.z]);
  if (pts.length > 2) { const a = pts[0], b = pts[pts.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) pts.pop(); }
  return {
    id: zone.id, name: zone.label || zone.id, width: zone.width || 9, runoff: 2, laps: 3, checkpoints: 8, startAt: pts[0], points: pts,
    boostPads: [], itemRows: [{ at: 0.1, count: 4 }, { at: 0.6, count: 4 }], ramps: [],
    // a few coin lines by default (offsets are clamped to the ribbon of a narrow road)
    coinLines: [{ at: 0.25, offset: 0, count: 5 }, { at: 0.45, offset: -2, count: 5 }, { at: 0.8, offset: 2, count: 5 }], cards: [],
    ...extra,
  };
}
