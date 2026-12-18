// Davenport Commons B — measured layout (shared by davenport-b.js and the research JSON dump).
// All x positions are metres from facade end a (left end seen from outside), heights in metres above grade.
// Sources: Mapillary f4_0 1659212769318920 (rectified, Columbus Ave), f3_0 2193467421271589 (NE end),
// f5_0 1867856847574630 / f5_2 462473884839403 (SW corner), Davenport St drive-by 1146830619119130 /
// 471268674197379 / 195857712376062, f2_0 3117600785095131 (courtyard side); BPDA BOS-0MYHM-DMLNL-LNSSB (roof 20.2–20.3,
// penthouse 24.0, mech 21.4–22.9).

// ring in facadeKit orientation (signedArea < 0 -> outward normal on the right of a->b)
export const RING = [
  [407.3, 202.9], // P0 S corner (Davenport St / parking lot)
  [422.2, 191.6], // P1 E corner of the south wing
  [413.9, 180.3], // P2 inner jog
  [411.5, 182.1], // P3 inner jog
  [407.2, 177.4], // P4 inner corner
  [431.1, 156.9], // P5 E corner of the north wing (Douglass Park)
  [416.8, 144.1], // P6 N corner (Columbus Ave / Douglass Park)
  [384.4, 172.0], // P7 W corner (Columbus Ave / Davenport St)
];

export const LEVEL = {
  ground: 3.85,                   // floor 2 level
  floorH: 3.1,                    // typical floor (5 upper floors)
  levels: [3.85, 6.95, 10.05, 13.15, 16.25],
  sill: 0.55, winH: 1.65,         // upper windows (double-hung) sill / height above floor
  gSill: 0.75, gHead: 3.0,        // ground-floor windows
  beltY0: 3.2, beltY1: 4.15,       // precast belt over the charcoal-brick ground floor
  roof: 19.5,                     // roof membrane
  wallTop: 19.9, cornTop: 20.3,   // BPDA main roof 20.2-20.3 (parapet + precast cornice)
  towerTop: 21.8,                 // Columbus Ave centre tower cap (photo: ~1.5 m above the cornice)
  penthouse: 24.0,                // BPDA 24.0 (light-grey clad penthouse on the SW wing)
};

// colours sampled from the sunlit refs (pano exposure corrected against f5_2 / f3_0)
export const COLOR = {
  buff: '#e2ac80',        // tan/peach brick, floors 2-6
  red: '#c99484',         // red-brown brick panels of the two corner bays
  charcoal: '#8f8077',    // grey-brown ground-floor brick (lead review: reads #7a706a sun / #5a5450 shade)
  precast: '#cbb995',     // cream precast belt, bands, sills, cornice
  cream: '#d6cdb5',       // cream precast at the tower base (ground + floor 2)
  panel: '#c3c8c8',       // light-grey metal/EIFS panels of the centre tower and penthouse
  frame: '#dedcd4',       // white window frames
  dark: '#3e4144',        // canopy, door frames, fence
  glass: '#5f7488',       // sky-reflecting double-hung glazing
  roof: '#4f5154',
  hedge: '#3d5a2c',
  tile: '#b4473f',        // red square tiles of the tower parapet
};

// opening lists per facade: [type, centre x, (optional) width]; types:
//   double (2 sashes 1.7 m), triple (3 sashes 2.7 m), single (0.85 m), narrow (0.75 m tower lights)
const doubles = (x0, step, n) => Array.from({ length: n }, (_, k) => +(x0 + k * step).toFixed(2));

export const FACADES = {
  // E6 — Columbus Ave (NW), a = N corner P6, b = W corner P7, 42.76 m. Symmetric about the centre tower.
  columbus: {
    edge: 6, len: 42.76,
    bayNE: [0, 5.4], bayW: [37.36, 42.76],       // red-brick corner bays (project 0.3 m), triples on floors 2-6
    tower: [17.03, 25.73, 0.5],                   // light-grey centre tower, projects 0.5 m, cream base (0-6.4)
    upper: doubles(6.73, 3.1, 4).concat(doubles(26.68, 3.1, 4)).map((x) => ['double', x]),
    ground: [['double', 6.73], ['double', 9.88], ['door', 11.45, 1.0], ['door', 14.5, 1.0], ['double', 16.08 - 0.2],
      ['double', 26.68 + 0.2], ['double', 29.78], ['double', 32.88], ['double', 36.03]],
    entrance: { x0: 19.2, x1: 23.6, recess: 1.5, canopy: [19.4, 23.4, 3.1, 1.6] },
    storefront: [18.3, 24.8],
  },
  // E7 — Davenport St (SW), a = W corner P7, b = S corner P0, 38.46 m
  davenport: {
    edge: 7, len: 38.46,
    bay: [0, 5.3],
    upper: [['single', 6.5]].concat(doubles(9.0, 3.1, 10).map((x) => ['double', x])),
    oculus: { x: 6.5, floor: 4 },                 // round window on the top floor beside the corner bay
    ground: [['double', 6.6], ['garage', 10.4, 2.8]].concat(doubles(15.2, 3.1, 8).map((x) => ['double', x])),
  },
  // E5 — Douglass Park (NE), a = E corner P5, b = N corner P6, 19.19 m
  douglass: {
    edge: 5, len: 19.19,
    bay: [14.89, 19.19],                          // floor 2 triple, floors 3-6 single
    upper: [['single', 2.0], ['single', 11.0]],
    ground: [['double', 2.0], ['single', 6.5], ['single', 11.0]],
  },
  // E4 — courtyard face of the north wing (SE), a = inner corner P4, b = P5, 31.49 m
  courtN: { edge: 4, len: 31.49, upper: doubles(2.6, 3.1, 10).map((x) => ['double', x]), ground: doubles(2.6, 3.1, 10).map((x) => ['wide', x]) },
  // E1 — courtyard face of the south wing (NE), a = P1, b = P2, 14.02 m
  courtS: { edge: 1, len: 14.02, upper: doubles(2.4, 3.1, 4).map((x) => ['double', x]), ground: doubles(2.4, 3.1, 4).map((x) => ['wide', x]) },
  // E0 — SE end of the south wing (parking lot / service drive), a = P0, b = P1, 18.70 m
  southEnd: { edge: 0, len: 18.7, upper: doubles(3.15, 3.1, 5).map((x) => ['double', x]), ground: [['double', 3.15], ['double', 6.25], ['door', 9.35, 1.8], ['double', 12.45], ['double', 15.55]] },
  // E2/E3 — inner stair jog
  jogA: { edge: 2, len: 3.0, upper: [], ground: [] },
  jogB: { edge: 3, len: 6.37, upper: [['single', 3.2]], ground: [['door', 3.2, 1.0]] },
};

// BPDA roof superstructures (game coords)
export const ROOFTOP = {
  penthouse: [[399.9, 169.9], [411.9, 184.5], [407.6, 187.8], [399.6, 185.1], [392.2, 176.5]],
  mech: [
    { p: [[408.3, 194.1], [413.0, 190.7], [414.3, 192.5], [409.6, 195.9]], h: 21.8 },
    { p: [[409.4, 163.0], [410.8, 164.6], [406.4, 168.3], [405.0, 166.7]], h: 22.9 },
    { p: [[413.6, 158.1], [417.0, 162.1], [415.2, 163.6], [411.8, 159.6]], h: 21.4 },
  ],
};
