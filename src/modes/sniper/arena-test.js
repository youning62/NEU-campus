// 狙击对局 Sniper Duel — arena data (edit freely; nothing else hard-codes the arena).
//
// Arena: Krentzman Quadrangle (克伦茨曼广场), the NEU academic core between Ell Hall (south), Richards Hall (west),
// Dodge Hall (east) and Huntington Ave (north). Why here:
//  - three sides are tall, solid building walls (natural, believable bounds; only the Huntington side needs the
//    soft out-of-bounds push),
//  - ~58 x 54 m of flat brick paving: no stairs or pits, cheap and exact ground height,
//  - the central oval lawn plus four lawn wedges cut the plaza into crossing lanes: long diagonal sightlines
//    (up to ~80 m) for scoped duels and short flanks for knife plays,
//  - it is where the walking player starts, so the campus around it is already loaded and close (no extra cost),
//  - and it is well away from the areas other work is touching (Sculpture Park, ISEC bridge, kart track).
//
// Coordinates use the quad's own axis frame (same as src/world/b/core/site-krentzman-quad.js):
//   origin O = Ell Hall main doors, t = metres toward Huntington Ave, s = metres toward Dodge Hall.
// P(s, t) -> world [x, z]. Yaw: 0 looks north (-z), like the walking player.
const O = [87.85, -8.7], U = [-0.474, -0.88], V = [0.88, -0.474];
export const P = (s, t) => [O[0] + U[0] * t + V[0] * s, O[1] + U[1] * t + V[1] * s];
const yawTo = (from, to) => Math.atan2(-(to[0] - from[0]), -(to[1] - from[1]));
const CENTER = P(0, 30);

/** spawn points: [s, t] in the quad frame; yaw faces the centre */
const SPAWN_ST = [[-25, 8], [25, 8], [-26, 52], [26, 52], [0, 6], [0, 54], [-27, 30], [27, 30]];

/** cover props (procedural, low-poly; only exist while the mode is on). kind: crate | crates | barrier | bales | kiosk
 *  w = width along s, d = depth along t, h = height (m), rot = extra yaw (rad) */
const COVER_ST = [
  { s: -12, t: 14, kind: 'crates', w: 2.4, d: 1.2, h: 1.25 },
  { s: 13, t: 15, kind: 'barrier', w: 3.2, d: 0.6, h: 1.1, rot: 0.3 },
  { s: -19, t: 30, kind: 'kiosk', w: 2.2, d: 2.2, h: 2.4 },
  { s: 19, t: 31, kind: 'bales', w: 2.6, d: 1.3, h: 1.0 },
  { s: -11, t: 44, kind: 'barrier', w: 3.2, d: 0.6, h: 1.1, rot: -0.35 },
  { s: 12, t: 45, kind: 'crates', w: 2.4, d: 1.2, h: 1.25, rot: 0.2 },
  { s: 0, t: 18.5, kind: 'crate', w: 1.3, d: 1.3, h: 1.3 },
  { s: 0, t: 41.5, kind: 'crate', w: 1.3, d: 1.3, h: 1.3, rot: 0.5 },
  { s: -23, t: 18, kind: 'bales', w: 2.6, d: 1.3, h: 1.0, rot: 1.2 },
  { s: 23, t: 43, kind: 'kiosk', w: 2.2, d: 2.2, h: 2.4 },
];

/** bot patrol waypoints [s, t] (open paving, the lanes between the lawns) */
const PATROL_ST = [[-20, 10], [0, 10], [20, 10], [-22, 22], [22, 22], [-14, 30], [14, 30], [-22, 38], [22, 38], [-20, 50], [0, 50], [20, 50], [0, 30]];

/** [airdrop] hand-picked airdrop landing spots [s, t]: the fallback when the automatic grid finds no valid spot
 *  (open, flat, >= 5 m from walls / cover / bounds, no hedge / kerb in the footprint: the central lawn and the
 *  south paving; see airdrop/landing.js) */
const AIRDROP_ST = [[-0.5, 29], [-4.8, 29.4], [5.1, 30.9], [0.4, 26.5], [-1.2, 31.9], [1, 10.5], [-0.9, 11.3]]; // [airdrop]

/** 训练场 Training range (training.js): the firing point in the Ell Hall / Dodge Hall corner and the targets fanned out
 *  over the quad toward the far (Richards Hall / Huntington Ave) corner, so that none hides another from the firing
 *  point. Every spot was checked from the firing eye (1.62 m): clear line of sight to the head, chest, hips, knees and
 *  shins, 0.2 m to either side too (crouched: head, chest, knees), no wall / cover / kerb within 0.45 m; the strafe lanes
 *  are clear end to end from the knees up (a low kerb hides the far strafer's feet). Nothing is left in the far corner
 *  past 70 m that a bench, lamp post or barrier does not partly cover, so 70 m is the longest shot.
 *  r = metres from the firing point, b = bearing in degrees to the left of the +t axis (0 = straight toward Huntington
 *  Ave along the Dodge Hall side); or st = [s, t]. kind: stand | crouch | strafe (half = lane half-length, the lane is
 *  square to the line of sight) | peek (hides behind the north-east kiosk, steps out to the left, holds, steps back). */
const TRAIN_FIRE_ST = [26.5, 5.5];
const TRAIN_ST = [
  { id: 'r10', kind: 'stand', r: 10, b: 33 },
  { id: 'r20', kind: 'stand', r: 20, b: 12 },
  { id: 'r35', kind: 'stand', r: 35, b: 27 },
  { id: 'r50', kind: 'stand', r: 50, b: 43.5 },
  { id: 'r60', kind: 'stand', r: 60, b: 39.5 },
  { id: 'r70', kind: 'stand', st: [-27, 50] },            // ~70 m, toward the far corner
  { id: 'crouch', kind: 'crouch', r: 24, b: 18 },
  { id: 'strafe1', kind: 'strafe', r: 27, b: 68, half: 2.5 },
  { id: 'strafe2', kind: 'strafe', r: 47.5, b: 57, half: 2.5 },
  { id: 'peek', kind: 'peek', hide: [23.0, 45.0], out: [20.5, 45.2] }, // the kiosk at (23, 43) covers the hide spot
];
const D2R = Math.PI / 180;
const trainST = (it) => (it.st ? it.st : [TRAIN_FIRE_ST[0] - it.r * Math.sin(it.b * D2R), TRAIN_FIRE_ST[1] + it.r * Math.cos(it.b * D2R)]);
const xz = (st) => { const p = P(st[0], st[1]); return { x: p[0], z: p[1] }; };
function trainingLayout() {
  const F = P(...TRAIN_FIRE_ST);
  const face = (st) => yawTo(P(st[0], st[1]), F); // a target faces the firing point
  const targets = TRAIN_ST.map((it) => {
    const st = it.kind === 'peek' ? it.hide : trainST(it);
    const o = { id: it.id, kind: it.kind, ...xz(st), yaw: face(st) };
    if (it.kind === 'strafe') { // lane ends, square to the line of sight
      const b = it.b * D2R, ax = Math.cos(b) * it.half, at = Math.sin(b) * it.half;
      o.a = xz([st[0] - ax, st[1] - at]); o.b = xz([st[0] + ax, st[1] + at]);
    }
    if (it.kind === 'peek') { o.hide = xz(it.hide); o.out = xz(it.out); }
    return o;
  });
  // the firing line: a strip square to the middle of the fan (bearing 40), 0.8 m in front of the firing point
  const mid = 40 * D2R, fwd = [-Math.sin(mid), Math.cos(mid)], side = [Math.cos(mid), Math.sin(mid)];
  const lc = [TRAIN_FIRE_ST[0] + fwd[0] * 0.8, TRAIN_FIRE_ST[1] + fwd[1] * 0.8];
  return {
    fire: { x: F[0], z: F[1], yaw: yawTo(F, P(TRAIN_FIRE_ST[0] + fwd[0] * 40, TRAIN_FIRE_ST[1] + fwd[1] * 40)) },
    line: [xz([lc[0] - side[0] * 1.8, lc[1] - side[1] * 1.8]), xz([lc[0] + side[0] * 1.8, lc[1] + side[1] * 1.8])],
    targets,
  };
}

export default {
  id: 'krentzman-quad',
  name: '克伦茨曼广场 Krentzman Quad',
  center: { x: CENTER[0], z: CENTER[1] },
  /** playable area polygon (world x, z). Outside it the player is pushed back in (soft wall, 2 m fade). */
  bounds: [P(-28, 4), P(28, 4), P(28, 56), P(-28, 56)],
  /** ground height fallback when ctx.walkable says 0 (the quad paving is at +0.15) */
  groundY: 0.15,
  spawns: SPAWN_ST.map(([s, t]) => { const p = P(s, t); return { x: p[0], z: p[1], yaw: yawTo(p, CENTER) }; }),
  cover: COVER_ST.map((c) => { const p = P(c.s, c.t); return { ...c, x: p[0], z: p[1], yaw: Math.atan2(-V[1], V[0]) + (c.rot || 0) }; }),
  patrol: PATROL_ST.map(([s, t]) => { const p = P(s, t); return { x: p[0], z: p[1] }; }),
  airdropSpots: AIRDROP_ST.map(([s, t]) => P(s, t)), // [airdrop] world [x, z]
  /** 训练场 Training range: { fire: {x, z, yaw}, line: [{x, z}, {x, z}], targets: [{ id, kind, x, z, yaw, a?, b?, hide?, out? }] } */
  training: trainingLayout(),
  /** where the camera sits for the match overview sheet / spectating: x, y, z, yawDeg, pitchDeg */
  overview: [P(0, 68)[0], 28, P(0, 68)[1], (yawTo(P(0, 68), P(0, 28)) * 180) / Math.PI, -30],
  /** frame helpers for tools */
  frame: { O, U, V },
};
