// Renaissance Park (1135 Tremont St) — measured layout. Shared by the module and by the spec-JSON dump.
// Units: metres, game coords (x east, z south). Facade u = metres from end a (left end seen from outside).
// Sources: BPDA BOS-AXDQP-WRO9T-9JIXD (massing), Mapillary refs listed in renaissance-park.js meta.sources.

// ---- massing (BPDA footprint; OSM w29554005 is ~3 m off to the NW) ----------------------------------------
export const P = {
  N: [82.0, 440.4],   // north corner of the 9-storey block
  E: [109.5, 484.0],  // east corner (Tremont St / NE lot)
  S1: [85.5, 499.2],  // south corner of the brick Tremont face
  NT: [83.1, 495.5],  // inner corner of the re-entrant south notch
  S2: [79.1, 498.0],  // south corner of the cream SW strip
  W: [54.0, 458.1],   // west corner
  PC: [58.0, 455.6],  // NW face: start of the cream SW strip (= low wing corner)
};
export const MAIN = [P.N, P.E, P.S1, P.NT, P.S2, P.W];
// 2-storey low wing along the NW face (BPDA 9 m), + 4.5 m storefront canopy at its SW end
export const WING = [[82.0, 440.4], [78.5, 435.3], [57.3, 454.7], [58.0, 455.6]];
// rooftop mechanical penthouse ring (BPDA 40 m)
export const PENT = [[61.3, 464.7], [76.7, 454.8], [91.8, 478.6], [76.4, 488.4]];

// ---- vertical grid (rectified Tremont facade, 25 px/m) -----------------------------------------------------
export const G = 5.6;                 // ground floor (precast) top
export const F3 = 9.4;                // floor 3 level (= top of the belt course over floor 2)
export const FH = 3.76;               // typical floor-to-floor
export const yF = (k) => (k <= 1 ? 0 : k === 2 ? G : F3 + (k - 3) * FH);   // k = storey 1..9
export const ROOF = 35.3, PARAPET = 36.2, WING_TOP = 9.0, WING_ROOF = 8.6, PENT_TOP = 40.0;

// ---- colours (sampled; panoramas are over-exposed in sun -> cross-checked with phone photos in shade/sun) ------
export const C = {
  brick: '#b9877c',     // muted red-brown brick (f3_3 #a78284 sunlit-hazy, f1_0 shade #5e4445, f05 #6b3f3a)
  precast: '#e3dccb',   // cream precast (SW strip, ground floor, penthouse)
  trim: '#efece2',      // belt courses, spandrel panels, accent squares, coping
  dark: '#5c5d5b',      // granite base, louvres, loading doors, canopies
  frame: '#d4d6d2',     // white/light-grey aluminium window frames
  glass: '#4a5560',
  awning: '#2b4c7e',    // blue quarter-round storefront awnings
  roof: '#8e8f8b',
};

// ---- column layouts per brick face (u centre, kind n = narrow 1.6 m, w = wide 3.1 m) ------------------------
export const COLS = {
  // Tremont (SE) face, 28.41 m, a = S1
  se: [[2.0, 'n'], [6.7, 'w'], [11.4, 'w'], [16.1, 'w'], [20.9, 'w'], [25.8, 'n']],
  // NW face of the tower above the low wing, 28.41 m, a = N
  nw: [[2.0, 'n'], [6.7, 'w'], [11.4, 'w'], [16.1, 'w'], [20.9, 'w'], [25.8, 'n']],
  // NE (lot) face, 51.55 m, a = E   (f0_6 2017 frontal + f0_4/f0_5)
  ne: [[1.6, 'n'], [6.0, 'w'], [10.5, 'w'], [15.0, 'w'], [19.5, 'w'], [24.0, 'w'], [28.4, 'n'], [33.2, 'w'], [38.2, 'w'], [43.2, 'w'], [48.2, 'n']],
};
// floor-2 windows (sill 6.0, head 7.7): [u, w]
export const F2 = {
  se: [[1.7, 1.4], [6.1, 2.2], [11.7, 2.2], [15.8, 2.3], [21.5, 2.2], [26.1, 1.4]],
  ne: [[1.6, 1.4], [6.0, 2.2], [10.5, 2.2], [15.0, 2.2], [19.5, 2.2], [24.0, 2.2], [28.4, 1.4], [33.2, 2.2], [38.2, 2.2], [43.2, 2.2], [48.2, 1.4]],
};
// SW cream face, 47.14 m, a = W: 4 bays | glazed slot | 4 bays, symmetric about the centre
export const SW = { L: 47.14, cols: [3.72, 8.02, 12.32, 16.62, 30.52, 34.82, 39.12, 43.42], slot: [20.8, 26.3], winW: 2.4, entrances: [12.32, 39.12] };
// storefronts / openings on the ground floors: [u0, u1]
export const GROUND = {
  se: { shops: [[0.3, 7.4], [11.4, 17.6], [20.6, 27.2]], door: [13.6, 15.4] },
  ne: { shops: [[0.3, 4.6]], small: [10, 16, 22], door: 28.4, docks: [[33.5, 37.1], [38.5, 42.1], [43.5, 47.1]] },
  wingNW: { louver: [6.7, 11.8], louverTop: 3.8, door: [12.0, 15.2], shop: [19.0, 28.2], awning: [18.6, 28.74], f2: [4.3, 10.1, 14.7, 20.9, 25.3] },
};
