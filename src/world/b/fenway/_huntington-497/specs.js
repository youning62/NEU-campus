// 491–497 Huntington Avenue — facade specs (facadeKit schema) + layouts measured from Mapillary.
// Mirror of research/buildings/huntington-497/facade-spec.json (keep in sync). See spec.md there for sources.
//
// Two attached early-1900s apartment houses on one OSM outline (r63753):
//   WEST "497": buff brick, rusticated light-stone basement+ground storey (0-4.9 m), 4 floors x 3.32 m to 18.2 m,
//               four projecting bays crowned by slate mini-mansard hoods with chimneys, gabled centre entrance.
//   EAST "491": red brick, limestone ground storey (0-3.3 m), 5 floors x 3.1 m to 18.8 m, parapet to 19.6,
//               limestone belt course over the 2nd floor, canted bays, round corner tower (Huntington/Museum Rd),
//               glazed vestibule with barrel canopy on Museum Rd, arched entrance on Huntington.

export const C = {
  RED: '#a8705e',     // red brick, sunlit tone (fenway lead review vs. Mapillary 128667722554503) (east building + all rear / side walls)
  BUFF: '#c8b38c',    // buff brick (west building street fronts)
  LIME: '#cfc6ae',    // limestone / cast stone: ground storeys, sills, lintels, belt courses, coping
  DARK: '#2b2a28',    // window frames (east), iron balconies, fire escapes, canopy, lamp posts
  WHITE: '#d9d6cc',   // window sashes (west building)
  GLASS: '#4a5560',
  SLATE: '#4a4d50',   // slate hoods + roof membrane
  GLOBE: '#ece6d4',   // lamp globes (lit at night)
};

// ---------------------------------------------------------------- heights
export const EAST = { G: 3.3, FH: 3.1, NF: 5, TOP: 18.8, PAR: 0.8 };   // BPDA 18.9-19.0, front parapet 19.6
export const WEST = { G: 4.92, B: 1.6, FH: 3.32, NF: 4, TOP: 18.2, PAR: 0.6, FLAT_PAR: 0.7 };  // BPDA 18.2 / hoods 19.4
// (basement 0-1.6 + 5 storeys x 3.32 m; the Huntington front is stone up to the 2nd floor, the end/side walls only to 1.6)

const rep = (v, n) => Array.from({ length: n }, () => v);

// end wall (SW, facade 7): stone only on the basement, buff brick from 1.6 m (5 storeys)
export const westEndBase = (W, n) => ({
  wall: { color: C.BUFF, material: 'brick' }, trim: { color: C.LIME }, base: WATER, floor_heights: [WEST.B], bays: { count: n, width: W / n, first_edge_x: 0 },
  window: WIN_W_BASE, bands: [{ y: WEST.B - 0.25, h: 0.25, depth: 0.08 }], lit: 0.2,
});
// window types
export const WIN_E = { w: 0.95, sill: 0.85, head: 2.6, type: 'punched', recess: 0.12, frame: C.DARK, glass: C.GLASS, mullions: { v: 0, h: 1 }, lintel: true, sill_depth: 0.06 };
export const WIN_E_PAIR = { ...WIN_E, w: 1.95, mullions: { v: 1, h: 1 } };
export const WIN_E_SIDE = { ...WIN_E, w: 0.5, mullions: { v: 0, h: 1 }, lintel: false };
export const WIN_E_G = { ...WIN_E, sill: 1.05, head: 2.8, lintel: true };
export const WIN_W = { w: 1.0, sill: 0.85, head: 2.55, type: 'punched', recess: 0.12, frame: C.WHITE, glass: C.GLASS, mullions: { v: 0, h: 1 }, lintel: true, sill_depth: 0.06 };
export const WIN_W_DOOR = { ...WIN_W, w: 0.85, sill: 0.08, head: 2.55, mullions: { v: 0, h: 1 } };   // balcony doors
export const WIN_W_G = { ...WIN_W, sill: 0.25, head: 2.6, lintel: false };                              // ground (raised) floor
export const WIN_W_BASE = { ...WIN_W, w: 0.8, sill: 0.95, head: 1.45, mullions: { v: 0, h: 0 }, lintel: false, sill_depth: 0 };
export const WIN_REAR = { w: 0.85, sill: 0.85, head: 2.4, type: 'punched', recess: 0.1, frame: C.DARK, glass: C.GLASS, mullions: { v: 0, h: 1 }, lintel: false, sill_depth: 0.05 };

/** bays helper: n equal bays across W metres */
export const bays = (W, n) => ({ count: n, width: W / Math.max(1, n), first_edge_x: 0 });

// ---------------------------------------------------------------- spec factories (facadeKit schema)
export const WATER = { h: 0.9, color: C.LIME, depth: 0.08 };   // granite/limestone water table (lead review)
export const eastGround = (W, n, win = WIN_E_G, extra = {}) => ({
  wall: { color: C.RED, material: 'brick' }, trim: { color: C.LIME }, base: WATER,
  floor_heights: [EAST.G], bays: bays(W, n), window: n ? win : { type: 'none' },
  bands: [{ y: 0.9, h: 0.16, depth: 0.06 }, { y: EAST.G - 0.22, h: 0.22, depth: 0.08 }], lit: 0.3, ...extra,
});
export const eastUpper = (W, n, win = WIN_E, extra = {}) => ({
  wall: { color: C.RED, material: 'brick' }, trim: { color: C.LIME },
  floor_heights: rep(EAST.FH, EAST.NF), bays: bays(W, n), window: n ? win : { type: 'none' },
  bands: [{ y: EAST.FH - 0.05, h: 0.32, depth: 0.08 }, { y: EAST.TOP - EAST.G - 0.45, h: 0.18, depth: 0.05 }],
  cornice: { h: 0.55, depth: 0.42 }, parapet: { h: EAST.PAR, coping: true }, lit: 0.35, ...extra,
});
export const westBase = (W, n, extra = {}) => ({
  wall: { color: C.BUFF, material: 'brick' }, trim: { color: C.LIME }, base: WATER,
  floor_heights: [WEST.B, WEST.G - WEST.B], bays: bays(W, n), window: n ? WIN_W_G : { type: 'none' },
  floor_overrides: { 0: { window: WIN_W_BASE } }, bands: [{ y: WEST.B, h: 0.18, depth: 0.07 }, { y: WEST.G - 0.3, h: 0.3, depth: 0.1 }], lit: 0.3, ...extra,
});
export const westUpper = (W, n, win = WIN_W, extra = {}) => ({
  wall: { color: C.BUFF, material: 'brick' }, trim: { color: C.LIME },
  floor_heights: rep(WEST.FH, WEST.NF), bays: bays(W, n), window: n ? win : { type: 'none' }, lit: 0.35, ...extra,
});
export const rear = (W, pitch, floors, extra = {}) => {
  const n = W >= pitch ? Math.floor(W / pitch) : 0;
  return {
    wall: { color: C.RED, material: 'brick' }, trim: { color: C.LIME },
    floor_heights: floors, bays: bays(W, n), window: n ? WIN_REAR : { type: 'none' }, lit: 0.3, ...extra,
  };
};
export const REAR_E = [EAST.G, ...rep(EAST.FH, EAST.NF)];
export const REAR_W = [WEST.B, WEST.G - WEST.B, ...rep(WEST.FH, WEST.NF)];

// ---------------------------------------------------------------- layouts (u metres from facade-0 west end a)
// facade 0 = Huntington Ave front, a = (-535.4, 220.4) -> b = (-475.0, 188.7), 68.21 m, faces SSE (az 152)
// party wall between the two houses at u = 38 (photo f0_2 + roof seam in Esri aerial + BPDA 18.2 / 18.9 roofs)
export const F0_WEST = [   // canted full-height bays (0.95 m) with slate hoods; stacked iron balconies in every recess
  { t: 'hbay', u0: 0.0, u1: 3.6 },
  { t: 'rec', u0: 3.6, u1: 5.8, balc: true },
  { t: 'hbay', u0: 5.8, u1: 9.4 },
  { t: 'centre', u0: 9.4, u1: 13.0 },            // gabled entrance section
  { t: 'hbay', u0: 13.0, u1: 16.6 },
  { t: 'rec', u0: 16.6, u1: 18.8, balc: true },
  { t: 'hbay', u0: 18.8, u1: 22.4 },
  { t: 'rec', u0: 22.4, u1: 24.6, balc: true },
  { t: 'hbay', u0: 24.6, u1: 28.2 },
  { t: 'rec', u0: 28.2, u1: 30.4, balc: true },
  { t: 'hbay', u0: 30.4, u1: 34.0 },
  { t: 'rec', u0: 34.0, u1: 36.2, balc: true },
  { t: 'flat', u0: 36.2, u1: 38.0, n: 1 },
];
export const F0_EAST = [
  { t: 'flat', u0: 38.0, u1: 39.0, n: 0 },
  { t: 'bay', u0: 39.0, u1: 42.6 },
  { t: 'rec', u0: 42.6, u1: 45.1, balc: true, n: 2 },
  { t: 'bay', u0: 45.1, u1: 48.7 },
  { t: 'rec', u0: 48.7, u1: 51.3, balc: true, n: 2, door: 50.0 },  // arched Huntington entrance
  { t: 'bay', u0: 51.3, u1: 54.9 },
  { t: 'rec', u0: 54.9, u1: 57.5, balc: true, n: 2 },
  { t: 'flat', u0: 57.5, u1: null, n: 2 },       // u1 = tower tangent point
];
// facade 1 = Museum Road (east) front, a = (-475.0, 188.7) -> b = (-499.4, 173.5), 28.75 m, faces NE (az 32)
export const F1 = [
  { t: 'flat', u0: null, u1: 7.8, n: 0 },
  { t: 'bay', u0: 7.8, u1: 11.7 },
  { t: 'rec', u0: 11.7, u1: 13.8, n: 1 },
  { t: 'bay', u0: 13.8, u1: 17.45 },
  { t: 'rec', u0: 17.45, u1: 19.3, n: 1, fire: true, vestibule: 18.9 },
  { t: 'bay', u0: 19.3, u1: 22.95 },
  { t: 'rec', u0: 22.95, u1: 24.8, n: 1 },
  { t: 'bay', u0: 24.8, u1: 28.75 },
];
export const TOWER = { R: 3.6, bulge: 1.2, facets: 12 };
export const BAY_D = 0.75;     // canted bay projection (east)
export const HBAY_D = 0.95;    // canted hooded bay projection (west)
export const HBAY_C = 0.55;    // cant (setback of the front corners)

// footprint split along the party wall (shapely split of r63753 at u = 38)
export const P_PARTY = [-501.75, 202.74];
export const Q_PARTY = [-506.58, 193.53];
export const WEST_RING = [[-506.58, 193.53], [-507.5, 195.0], [-510.6, 193.1], [-513.0, 197.0], [-520.1, 192.6], [-518.3, 189.6], [-531.1, 181.6], [-538.9, 194.4], [-540.9, 193.2], [-551.5, 210.4], [-535.4, 220.4], [-501.75, 202.74]];
export const WEST_HOLE = [[-531.7, 205.1], [-535.9, 202.5], [-531.9, 196.1], [-521.1, 202.8], [-522.4, 204.9], [-529.0, 200.8]];
export const EAST_RING = [[-501.75, 202.74], [-475.0, 188.7], [-499.4, 173.5], [-507.3, 186.3], [-503.5, 188.6], [-506.58, 193.53]];
export const A0 = [-535.4, 220.4], B0 = [-475.0, 188.7], B1 = [-499.4, 173.5], A7 = [-551.5, 210.4];

// rooftop structures from BPDA (elevator/stair penthouse with pyramid to 24.7 m, hatches ~20-21 m)
export const ROOF_BOXES = [
  { x: -500.0, z: 190.0, w: 3.6, d: 3.6, y1: 22.3, pyr: 24.7, rot: 0.48 },
  { x: -503.0, z: 177.5, w: 2.2, d: 2.2, y1: 20.5, rot: 0.48 },
  { x: -520.5, z: 196.0, w: 2.0, d: 2.0, y1: 19.6, rot: 0.48 },
  { x: -540.5, z: 207.0, w: 2.0, d: 2.0, y1: 19.7, rot: 0.48 },
  { x: -536.5, z: 209.5, w: 2.0, d: 2.0, y1: 19.7, rot: 0.48 },
];
