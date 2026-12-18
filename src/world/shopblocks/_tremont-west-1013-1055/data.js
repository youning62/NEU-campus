// Facade data for Tremont St 1013–1055 (west side), measured on the Nov-2026 Mapillary panoramas (frontal views
// 14–16 m from each front, see research/buildings/tremont-west-1013-1055/spec.md). Pure data (no imports) so the
// research scripts can dump it to facade JSONs.
//
// Units metres. Fronts run a (SW end, left as seen from Tremont St) -> b (NE end); u = distance from a.
// h = BPDA main roof (top of cornice); g = ground-storey height; up = upper storeys; cor = cornice {h, d, c}.
// win = window columns on the upper storeys [{u, w}]; oriels = projecting 3-sided bays (floors 1..up) [{u0, u1, d, c}].
// shop elements (ground storey): kind shop | door | arch | shutter | kiosk | paint | win (see build()).
// Colours: sampled on the panoramas and exposure-corrected (the 360 rigs clip sunlit walls), cross-checked with the
// 2017 perspective photos.

const YEL = '#e4d391', YEL2 = '#dccb8e', RED = '#a85b45', RED2 = '#b0644a';

export const FRONTS = [
  {
    id: 'w405512753', num: '1053–1055', a: [268.8, 378.6], b: [274.9, 374.2], h: 16.0, g: 3.8, up: 4,
    wall: YEL, gwall: '#5b4a3c', cor: { h: 0.6, d: 0.45, c: '#cdbf96' },
    win: [{ u: 5.2, w: 0.95 }, { u: 6.5, w: 0.95 }], winFrame: '#efece4', lintel: '#bfae88',
    oriels: [{ u0: 1.1, u1: 3.9, d: 0.75, c: '#a08a6a' }],
    shop: [
      { kind: 'kiosk', u0: 0.0, u1: 3.4, d: 0.6, h: 3.1, frame: '#1f7fc4', img: 'penasWin', sign: 'penas', sy: [3.15, 3.7], poi: "Peña's Market", zh: '佩尼亚便利店' },
      { kind: 'arch', u0: 4.3, u1: 5.25, h: 2.7, c: '#1d8a55' },
    ],
    side: { c: YEL, floors: 5 },
  },
  {
    id: 'w405512915', num: '1049–1051', a: [274.9, 374.2], b: [280.3, 370.3], h: 16.5, g: 3.9, up: 4,
    wall: YEL, gwall: '#5b4a3c', cor: { h: 0.8, d: 0.5, c: '#c9b27a' },
    win: [{ u: 1.0, w: 0.95 }, { u: 2.35, w: 0.95 }], winFrame: '#efece4', lintel: '#bfae88',
    oriels: [{ u0: 3.4, u1: 6.5, d: 0.75, c: '#a08a6a' }],
    shop: [
      { kind: 'arch', u0: 0.35, u1: 1.25, h: 2.7, c: '#1d8a55' },
      { kind: 'shop', u0: 1.7, u1: 6.6, top: 2.9, frame: '#f2f2f0', kick: '#d0202a', img: 'fafaWin', sign: 'fafa', sy: [3.0, 3.75], door: 0.55, poi: 'fafa Hookah Services', zh: '水烟店' },
    ],
  },
  {
    id: 'w405513126', num: '1045–1047', a: [280.3, 370.3], b: [286.1, 366.0], h: 16.5, g: 3.9, up: 4,
    wall: YEL, gwall: '#5b4a3c', cor: { h: 0.8, d: 0.5, c: '#c9b27a' },
    win: [{ u: 4.4, w: 0.95 }, { u: 5.8, w: 0.95 }], winFrame: '#efece4', lintel: '#bfae88',
    oriels: [{ u0: 0.2, u1: 3.3, d: 0.75, c: '#a08a6a' }],
    shop: [
      { kind: 'shop', u0: 0.15, u1: 5.4, top: 2.9, frame: '#1a1a1a', kick: '#2a2a2a', img: 'tjWin', sign: 'tj', sy: [3.05, 3.6], door: 0.3, poi: 'T&J Nail Design of California', zh: '美甲店' },
      { kind: 'arch', u0: 5.95, u1: 6.85, h: 2.7, c: '#1d8a55' },
    ],
  },
  {
    id: 'w405513075', num: '1041–1043', a: [286.1, 366.0], b: [292.3, 361.5], h: 15.0, g: 4.0, up: 3,
    wall: RED, gwall: '#8f4c3a', cor: { h: 0.8, d: 0.45, c: '#e4e2da' },
    win: [{ u: 1.6, w: 1.0 }], winFrame: '#efece4', lintel: '#c9bfa8',
    oriels: [{ u0: 3.2, u1: 7.55, d: 0.8, c: '#e9e7df' }],
    shop: [
      { kind: 'door', u0: 0.3, u1: 1.15, h: 2.6, c: '#2f8a4a' },
      { kind: 'shop', u0: 1.5, u1: 7.6, top: 2.95, frame: '#a9c79c', kick: '#a9c79c', img: 'bpWin', door: 0.4, awning: { c: '#7a4434', y1: 3.95, y2: 2.95, d: 0.85, vh: 0.25, print: 'bpAwn' }, poi: 'Bangkok Pinto', zh: '曼谷品托泰国菜' },
    ],
  },
  {
    id: 'w29616760', num: '1035–1039', a: [292.3, 361.5], b: [304.1, 353.0], h: 17.0, g: 4.1, up: 4,
    wall: RED2, gwall: '#8f4c3a', cor: { h: 0.9, d: 0.55, c: '#2f4a35' },
    win: [{ u: 4.9, w: 1.0 }, { u: 7.5, w: 1.0 }, { u: 10.2, w: 1.0 }], winFrame: '#efece4', lintel: '#d6c7a2', surround: '#d6c7a2',
    oriels: [{ u0: 0.0, u1: 3.3, d: 0.8, c: '#5c8c5f' }, { u0: 11.25, u1: 14.54, d: 0.8, c: '#5c8c5f' }],
    belt: '#d6c7a2',
    shop: [
      { kind: 'shop', u0: 0.25, u1: 5.2, top: 3.1, frame: '#3a2c22', kick: '#3a2c22', img: 'shopDim', door: 1.0, pergola: true, band: '#ecebe4', poi: null },
      { kind: 'door', u0: 5.75, u1: 6.95, h: 3.0, c: '#3b7d4e', transom: true },
      { kind: 'shop', u0: 7.6, u1: 14.45, top: 3.0, frame: '#1a1a1a', kick: '#1d9ab5', kickH: 1.1, img: 'tandooriWin', door: 0.6, box: { c: '#141414', y0: 3.1, y1: 3.85, d: 0.7, print: 'tandoori', wrap: 3.2 }, poi: 'Tandoori Tales', zh: '印度餐厅' },
    ],
    side: { c: RED2, floors: 5 },
  },
  {
    id: 'w405512643', num: '1031–1033', a: [312.4, 347.5], b: [316.4, 344.6], h: 13.5, g: 3.7, up: 3,
    wall: RED, gwall: '#8f4c3a', cor: { h: 0.7, d: 0.45, c: '#e6e1d3' },
    win: [{ u: 0.75, w: 0.7 }], winFrame: '#efece4', lintel: '#d0c6b0',
    oriels: [{ u0: 1.45, u1: 4.6, d: 0.75, c: '#e6e1d3' }],
    shop: [
      { kind: 'shutter', u0: 0.15, u1: 3.3, h: 2.9, band: '#ecebe4' },
      { kind: 'door', u0: 3.6, u1: 4.5, h: 2.6, c: '#6a4a30' },
    ],
    side: { c: RED, floors: 4 },
  },
  {
    id: 'w405512787', num: '1029', a: [316.4, 344.6], b: [320.8, 341.3], h: 11.0, g: 3.6, up: 2,
    wall: RED, gwall: '#8f4c3a', cor: { h: 0.7, d: 0.45, c: '#4a5c68' },
    win: [], winFrame: '#efece4', lintel: '#d0c6b0',
    oriels: [{ u0: 0.4, u1: 5.0, d: 0.75, c: '#7894a6' }],
    shop: [
      { kind: 'door', u0: 0.35, u1: 1.4, h: 2.7, c: '#2a2a2a', recess: 0.9 },
      { kind: 'shop', u0: 2.0, u1: 5.3, top: 2.8, frame: '#f4f4f2', kick: '#f4f4f2', img: 'inkWin', door: 0, sign: 'ink', sy: [2.95, 3.4], signW: 1.9, poi: 'Ink Source', zh: '纹身店' },
    ],
  },
  {
    id: 'w405512818', num: '1027', a: [320.8, 341.3], b: [324.8, 338.3], h: 11.0, g: 3.6, up: 2,
    wall: RED, gwall: '#8f4c3a', cor: { h: 0.7, d: 0.45, c: '#55604f' },
    win: [], winFrame: '#efece4', lintel: '#d0c6b0',
    oriels: [{ u0: 0.35, u1: 4.65, d: 0.75, c: '#73806b' }],
    shop: [
      { kind: 'shop', u0: 0.1, u1: 3.3, top: 2.8, frame: '#151515', kick: '#151515', img: 'bloomWin', door: 0, sign: 'bloom', sy: [2.95, 3.4], poi: 'Bloom Theory', zh: '服装精品店' },
      { kind: 'door', u0: 3.7, u1: 4.6, h: 2.7, c: '#6b4630' },
    ],
  },
  {
    id: 'w405512802', num: '1023–1025', a: [324.8, 338.3], b: [329.9, 334.6], h: 14.0, g: 3.7, up: 3,
    wall: RED, gwall: '#2e4f3b', cor: { h: 0.75, d: 0.45, c: '#55604f' },
    win: [{ u: 1.0, w: 0.9 }, { u: 2.35, w: 0.9 }], winFrame: '#efece4', lintel: '#d0c6b0',
    oriels: [{ u0: 3.05, u1: 6.3, d: 0.75, c: '#6f7a68' }],
    fireEscape: { u0: 0.1, u1: 3.0 },
    shop: [
      { kind: 'win', u0: 0.3, u1: 2.6, y0: 0.7, y1: 2.9, img: 'greenGrille', frame: '#2e4f3b' },
      { kind: 'door', u0: 2.9, u1: 3.85, h: 2.8, c: '#3c2a1e' },
      { kind: 'win', u0: 4.2, u1: 6.0, y0: 0.7, y1: 2.9, img: 'greenGrille', frame: '#2e4f3b' },
    ],
  },
  {
    id: 'w29619170', num: '1021', a: [329.9, 334.6], b: [335.0, 330.8], h: 14.0, g: 3.7, up: 3,
    wall: YEL2, gwall: '#2b2d2e', cor: { h: 0.75, d: 0.45, c: '#5a5e58' },
    win: [{ u: 1.25, w: 0.9 }], winFrame: '#efece4', lintel: '#c4b088', panels: '#c2a46a',
    oriels: [{ u0: 2.55, u1: 6.36, d: 0.75, c: '#6b7068' }],
    shop: [
      { kind: 'door', u0: 0.4, u1: 1.3, h: 2.7, c: '#1e1e1e' },
      { kind: 'win', u0: 1.75, u1: 5.0, y0: 0.6, y1: 2.9, img: 'darkWin', frame: '#f2f2ee' },
      { kind: 'door', u0: 5.4, u1: 6.2, h: 2.7, c: '#1e1e1e' },
    ],
  },
  {
    // 1017 + 1013–1015 + 4 Burke St: one uniform 3-storey brick front (OSM splits it into 3 footprints)
    id: 'w405513101+w405512908+w405512702', num: '1017–1015 / 4 Burke', a: [335.0, 330.8], b: [347.4, 321.7], h: 9.7, g: 3.3, up: 2,
    wall: '#ad6a52', gwall: '#ad6a52', cor: { h: 0.6, d: 0.5, c: '#4a3a2e' },
    win: [0.9, 3.1, 5.6, 8.4, 11.1, 14.2].map((u) => ({ u, w: 0.9 })), winFrame: '#f2f0ea', lintel: '#ece8de', shutters: '#2f3d33',
    oriels: [],
    balconies: [{ u0: 7.4, u1: 9.4 }],
    shop: [
      { kind: 'paint', u0: 0.3, u1: 4.3, y1: 3.0, c: '#e9e6dc' },
      { kind: 'win', u0: 0.8, u1: 1.7, y0: 1.0, y1: 2.5, img: 'darkWin', frame: '#f2f2ee' },
      { kind: 'win', u0: 2.6, u1: 3.5, y0: 1.0, y1: 2.5, img: 'darkWin', frame: '#f2f2ee' },
      { kind: 'door', u0: 4.5, u1: 5.45, h: 2.6, c: '#a8352e' },
      { kind: 'win', u0: 6.1, u1: 6.7, y0: 1.3, y1: 2.1, img: 'darkWin', frame: '#f2f2ee' },
      { kind: 'win', u0: 7.0, u1: 7.6, y0: 1.3, y1: 2.1, img: 'darkWin', frame: '#f2f2ee' },
      { kind: 'door', u0: 8.2, u1: 9.3, h: 2.6, c: '#7a2a24', grille: true },
      { kind: 'door', u0: 10.0, u1: 10.95, h: 2.6, c: '#1e1e1e' },
      { kind: 'win', u0: 11.7, u1: 13.3, y0: 0.8, y1: 2.8, img: 'resGlass', frame: '#2a2a2a' },
      { kind: 'win', u0: 13.7, u1: 15.2, y0: 0.8, y1: 2.8, img: 'resGlass', frame: '#2a2a2a' },
    ],
    side: { c: '#ad6a52', floors: 3 },
  },
];

// OSM footprints (rounded) -> massing, colliders, side/back walls. h = height used for that footprint.
export const FOOTPRINTS = [
  { id: 'w405512753', h: 16.0, c: YEL, p: [[274.9, 374.2], [269.3, 378.2], [268.8, 378.6], [254.6, 359.0], [260.6, 354.6], [262.3, 356.9]] },
  { id: 'w405512915', h: 16.5, c: YEL, p: [[280.3, 370.3], [274.9, 374.2], [262.3, 356.9], [266.1, 354.1], [273.4, 364.2], [275.0, 363.0]] },
  { id: 'w405513126', h: 16.5, c: YEL, p: [[286.1, 366.0], [280.3, 370.3], [275.0, 363.0], [277.0, 361.6], [269.6, 351.4], [273.5, 348.6], [276.9, 353.4]] },
  { id: 'w405513075', h: 15.0, c: RED, p: [[292.3, 361.5], [286.1, 366.0], [276.9, 353.4], [283.1, 348.9]] },
  { id: 'w29616760', h: 17.0, c: RED2, p: [[283.1, 348.9], [281.5, 346.7], [293.3, 338.1], [304.1, 353.0], [292.3, 361.5]] },
  { id: 'w405512643', h: 13.5, c: RED, p: [[316.4, 344.6], [312.4, 347.5], [301.8, 333.2], [305.8, 330.3]] },
  { id: 'w405512787', h: 11.0, c: RED, p: [[320.8, 341.3], [316.4, 344.6], [305.8, 330.3], [309.6, 327.4], [312.5, 331.3], [313.1, 330.9]] },
  { id: 'w405512818', h: 11.0, c: RED, p: [[324.8, 338.3], [320.8, 341.3], [313.1, 330.9], [313.9, 330.3], [311.0, 326.3], [314.2, 324.0]] },
  { id: 'w405512802', h: 14.0, c: RED, p: [[329.9, 334.6], [324.8, 338.3], [314.2, 324.0], [319.3, 320.2]] },
  { id: 'w29619170', h: 14.0, c: YEL2, p: [[324.3, 316.4], [326.6, 319.5], [335.0, 330.8], [329.9, 334.6], [319.3, 320.2]] },
  { id: 'w405513101', h: 9.7, c: '#ad6a52', p: [[326.6, 319.5], [330.5, 316.6], [338.9, 327.9], [335.0, 330.8]] },
  { id: 'w405512908', h: 9.7, c: '#ad6a52', p: [[330.5, 316.6], [334.6, 313.6], [343.0, 324.9], [338.9, 327.9]] },
  { id: 'w405512702', h: 9.7, c: '#ad6a52', p: [[334.6, 313.6], [339.0, 310.4], [347.4, 321.7], [343.0, 324.9]] },
];
