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
  /** where the camera sits for the match overview sheet / spectating: x, y, z, yawDeg, pitchDeg */
  overview: [P(0, 68)[0], 28, P(0, 68)[1], (yawTo(P(0, 68), P(0, 28)) * 180) / Math.PI, -30],
  /** frame helpers for tools */
  frame: { O, U, V },
};
