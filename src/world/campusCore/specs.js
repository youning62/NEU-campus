// Building specifications for the central academic core.
// ids: OSM ways replaced; poly: footprint (defaults to the first id's footprint).
// Heights are real-ish: classic 1930s–60s blocks are 4–5 storeys with tall floors.

const CLASSIC_WIN = { style: 'punched', w: 1.5, h: 2.45, bay: 2.9, sill: 0.85, cells: 'classic', depth: 0.22, sills: true, lintel: false, margin: 1.6 };
const MODERN_WIN = { style: 'punched', w: 2.2, h: 2.2, bay: 3.0, sill: 0.9, cells: 'modern', depth: 0.15, sills: false, margin: 1.2 };

// classic band set: plinth (default) + belt course above ground floor + cornice band under the parapet
const classicBands = (S) => [
  { y: S.floor0 + (S.groundH || S.fh) - 0.25, h: 0.38, d: 0.07 },
  { y: S.floor0 + (S.groundH || S.fh) + (S.floors - 1) * S.fh - 0.1, h: 0.55, d: 0.12 },
];
const bandsOf = (S) => classicBands(S);

export const SPECS = [
  // ---------------- Krentzman Quad frame ----------------
  {
    key: 'ell', quoins: true, name: 'Ell Hall', zh: '埃尔楼', ids: ['w88150272'],
    floors: 4, floor0: 1.2, groundH: 4.6, fh: 4.0, attic: 1.6,
    wall: 'brickRed', win: { ...CLASSIC_WIN, h: 2.6, bay: 3.1, lintel: true },
    bandsFn: bandsOf, plinth: 1.5,
    roof: { units: 4, penthouse: { w: 10, d: 6, h: 3.2 } },
    portico: { at: [87.7, -8.7] },
    entrances: [{ at: [87.7, -8.7], w: 7.5, h: 3.8, surround: false, steps: false, tall: false }],
    view: { at: [87.7, -8.7], dist: 34 },
  },
  {
    key: 'blackman', name: 'Blackman Auditorium', zh: '布莱克曼礼堂', ids: ['w88153153'],
    floors: 3, floor0: 0.3, groundH: 4.6, fh: 4.6, attic: 1.4,
    wall: 'brickRed', win: { ...CLASSIC_WIN, style: 'strip', w: 1.3, h: 3.0, bay: 4.2, sill: 0.9, lintel: false },
    ground: { style: 'punched', w: 2.6, h: 3.0, sill: 0.4, cells: 'store', sills: false, depth: 0.3 },
    bandsFn: bandsOf,
    roof: { units: 3 },
    entrances: [{ at: [90.5, 40.2], w: 4.6, h: 3.2, type: 'canopy', sign: 'BLACKMAN AUDITORIUM', signStyle: 'white' }],
  },
  {
    key: 'richards', quoins: true, name: 'Richards Hall', zh: '理查兹楼', ids: ['w29942264'],
    floors: 5, floor0: 0.9, groundH: 4.3, fh: 3.75, attic: 1.3,
    wall: 'brickRed', win: { ...CLASSIC_WIN, lintel: true },
    bandsFn: bandsOf,
    roof: { units: 4, penthouse: { w: 8, d: 6, h: 3 } },
    entrances: [
      { at: [45.2, -17.5], w: 3.4, h: 3.2, sign: 'RICHARDS HALL' },
      { at: [10, -30], w: 3, h: 3.0, sign: 'RICHARDS HALL' },
    ],
  },
  {
    key: 'link', name: null, ids: ['w694291733'],
    floors: 1, floor0: 0.15, groundH: 4.2, fh: 4.2, attic: 0.75, plinth: 0.5,
    wall: 'stone', win: { style: 'curtain', fin: 1.6 }, roof: { units: 0 },
  },
  {
    key: 'hayden', quoins: true, name: 'Hayden Hall', zh: '海登楼', ids: ['w29865738'],
    floors: 5, floor0: 0.9, groundH: 4.2, fh: 3.75, attic: 1.3,
    wall: 'brickRed', win: { ...CLASSIC_WIN },
    bandsFn: bandsOf,
    roof: { units: 4, penthouse: { w: 7, d: 5, h: 3 } },
    entrances: [
      { at: [67.3, 31.5], w: 3.2, h: 3.2, sign: 'HAYDEN HALL' },
      { at: [76.5, 83.4], w: 3.2, h: 3.2, sign: 'HAYDEN HALL' },
    ],
  },
  {
    key: 'churchill', quoins: true, name: 'Churchill Hall', zh: '丘吉尔楼', ids: ['w29618540'],
    floors: 5, floor0: 0.9, groundH: 4.2, fh: 3.75, attic: 1.3,
    wall: 'brickRed', win: { ...CLASSIC_WIN, lintel: true },
    bandsFn: bandsOf,
    roof: { units: 3, penthouse: { w: 7, d: 5, h: 3 } },
    entrances: [
      { at: [45.3, 102.7], w: 3.2, h: 3.2, sign: 'CHURCHILL HALL' },
      { at: [20, 106.5], w: 3.2, h: 3.2, sign: 'CHURCHILL HALL' },
    ],
  },
  {
    key: 'dodge', quoins: true, name: 'Dodge Hall', zh: '道奇楼', ids: ['w694291731', 'w29944923'],
    floors: 5, floor0: 0.9, groundH: 4.3, fh: 3.8, attic: 1.3,
    wall: 'brickRed', win: { ...CLASSIC_WIN, lintel: true },
    bandsFn: bandsOf,
    roof: { units: 5, penthouse: { w: 9, d: 6, h: 3.2 } },
    entrances: [
      { at: [102, -48.2], w: 3.6, h: 3.3, sign: 'DODGE HALL' },
      { at: [99.5, -82], w: 4.0, h: 3.4, sign: 'DODGE HALL' },
    ],
  },
  {
    key: 'dodgeWing', name: null, ids: ['w694291732', 'w29944923'],
    floors: 2, floor0: 0.9, groundH: 4.3, fh: 3.8, attic: 1.0,
    wall: 'brickRed', win: { ...CLASSIC_WIN }, bandsFn: bandsOf, roof: { units: 2 },
  },
  // ---------------- central campus ----------------
  {
    key: 'curry', name: 'Curry Student Center', zh: '柯里学生活动中心', ids: ['w88150271'],
    floors: 3, floor0: 0.15, groundH: 5.0, fh: 4.4, attic: 1.4,
    wall: 'brickDark', trim: 'precast', win: { ...MODERN_WIN, w: 2.4, bay: 3.4 },
    ground: { w: 2.9, h: 3.6, sill: 0.25, cells: 'store', depth: 0.25 },
    bands: [{ y: 5.0, h: 0.45, d: 0.08 }], plinth: 0.6,
    edge: (F, i, info) => (info.mid[0] < 111 && info.L > 8 && info.mid[2] > 78 && info.mid[2] < 100 ? { style: 'curtain', fin: 1.5, finD: 0.12, y0: 0.15, y1: 13.2 } : null),
    roof: { units: 6, penthouse: { w: 8, d: 6, h: 3, mat: 'metal', cap: 'darkMetal' } },
    entrances: [
      { at: [103.7, 93.6], w: 5, h: 3.2, type: 'canopy', sign: 'CURRY STUDENT CENTER', cd: 3.2 },
      { at: [163.8, 74.7], w: 4.4, h: 3.2, type: 'canopy', sign: 'CURRY STUDENT CENTER', cd: 2.6 },
      { at: [154.6, 46.1], w: 3.6, h: 3.0, type: 'canopy', sign: 'CURRY STUDENT CENTER' },
    ],
    view: { at: [103.7, 93.6], dist: 30 },
  },
  {
    key: 'snell', name: 'Snell Library', zh: '斯内尔图书馆', ids: ['w29566437'],
    floors: 5, floor0: 0.15, groundH: 4.6, fh: 3.9, attic: 1.4,
    wall: 'brickDark', trim: 'precast',
    win: { style: 'strip', w: 1.25, h: 2.6, bay: 3.3, sill: 0.7, cells: 'modern', depth: 0.3, sills: false, margin: 1.0, spandrel: 'darkMetal' },
    ground: { style: 'punched', w: 2.6, h: 3.2, sill: 0.3, cells: 'store', depth: 0.3, sills: false },
    plinth: 0.8, bands: [{ y: 4.55, h: 0.5, d: 0.1 }, { y: 20.0, h: 0.7, d: 0.1 }],
    edge: (F, i, info) => {
      // glazed entrance front facing the Husky circle
      const [x, , z] = info.mid;
      if (x > 66 && x < 90 && z > 122 && z < 138) return { style: 'curtain', fin: 1.5, y0: 0.15, y1: 13.6 };
      return null;
    },
    roof: { units: 7, penthouse: { w: 12, d: 8, h: 3.4, mat: 'brickDark' } },
    entrances: [{ at: [77.6, 130.8], w: 6, h: 3.4, type: 'canopy', sign: 'SNELL LIBRARY', cd: 4 }],
    signs: [{ at: [77.6, 130.8], text: 'SNELL LIBRARY', y: 16.9, hgt: 1.25, style: 'bronze' }],
    view: { at: [77.6, 130.8], dist: 32 },
  },
  {
    key: 'snellEng', name: 'Snell Engineering Center', zh: '斯内尔工程中心', ids: ['w88147650'],
    floors: 5, floor0: 0.15, groundH: 4.3, fh: 3.8, attic: 1.3,
    wall: 'brickTan', trim: 'precast', win: { ...CLASSIC_WIN, style: 'pair', w: 2.6, bay: 3.6, cells: 'modern', pier: 0.3, depth: 0.2 },
    bands: [{ y: 4.2, h: 0.5, d: 0.08 }, { y: 19.2, h: 0.6, d: 0.1 }], plinth: 0.7,
    roof: { units: 5, penthouse: { w: 8, d: 6, h: 3.2, mat: 'brickTan' } },
    entrances: [{ at: [20.9, 154.5], w: 4, h: 3.2, type: 'canopy', sign: 'SNELL ENGINEERING CENTER' }],
  },
  {
    key: 'mugar', name: 'Mugar Life Sciences Building', zh: '穆加尔生命科学楼', ids: ['w29618478'],
    floors: 5, floor0: 0.6, groundH: 4.2, fh: 3.8, attic: 1.4,
    wall: 'brickBrown', trim: 'precast',
    win: { style: 'strip', w: 1.6, h: 2.3, bay: 3.0, sill: 0.8, cells: 'modern', depth: 0.32, sills: false, margin: 1.2, spandrel: 'precast', fins: false },
    plinth: 1.0, bands: [{ y: 19.6, h: 0.9, d: 0.12 }],
    roof: { units: 6, penthouse: { w: 10, d: 7, h: 3.6, mat: 'brickBrown' } },
    entrances: [{ at: [138.9, 4], w: 3.4, h: 3.0, sign: 'MUGAR LIFE SCIENCES' }],
  },
  {
    key: 'dana', name: 'Dana Research Center', zh: '达纳研究中心', ids: ['w29948394'],
    floors: 5, floor0: 0.6, groundH: 4.2, fh: 3.7, attic: 1.3,
    wall: 'brickRed', win: { ...CLASSIC_WIN, style: 'pair', w: 2.4, bay: 3.4, pier: 0.35 },
    bandsFn: bandsOf,
    roof: { units: 5 },
    entrances: [{ at: [-16, 178.9], w: 3.4, h: 3.0, sign: 'DANA RESEARCH CENTER' }],
  },
  {
    key: 'egan', name: 'Maureen and Richard J. Egan Engineering and Science Research Center', zh: '伊根工程与科学研究中心', ids: ['w88147649'],
    floors: 6, floor0: 0.15, groundH: 4.6, fh: 4.0, attic: 1.6,
    wall: 'precast', trim: 'precast', reveal: 'precast',
    win: { style: 'punched', w: 2.6, h: 2.4, bay: 3.0, sill: 0.8, cells: 'modern', depth: 0.25, sills: false, margin: 0.9, mullion: true },
    plinth: 0.5, bands: [{ y: 4.6, h: 0.4, d: 0.12 }],
    edge: (F, i, info) => (F.n[1] < -0.35 && info.L > 10 ? { style: 'curtain', fin: 1.5, y0: 0.15, y1: 24.6 } : null),
    roof: { units: 8, penthouse: { w: 14, d: 8, h: 4, mat: 'metal', cap: 'darkMetal' } },
    entrances: [{ at: [51.2, 197.6], w: 5, h: 3.4, type: 'canopy', sign: 'EGAN RESEARCH CENTER', cd: 3 }],
    view: { at: [51.2, 197.6], dist: 26 },
  },
  {
    key: 'raytheon', name: 'Raytheon Amphitheater', zh: '雷神阶梯教室', ids: ['w29806482'],
    floors: 2, floor0: 0.15, groundH: 4.5, fh: 4.5, attic: 1.2,
    wall: 'precast', trim: 'precast', reveal: 'precast',
    win: { style: 'blank' },
    edge: (F, i, info) => (info.L > 6 ? { style: 'punched', w: 1.6, h: 1.6, bay: 4.5, sill: 1.6, cells: 'modern', margin: 1.2, depth: 0.25, sills: false, skipGround: true } : null),
    plinth: 0.6, bands: [{ y: 4.6, h: 0.5, d: 0.1, mat: 'darkMetal' }],
    roof: { units: 1 },
    signs: [{ at: [-11.6, 250], text: 'RAYTHEON AMPHITHEATER', y: 3.4, hgt: 0.55, style: 'carve' }],
  },
  {
    key: 'forsyth', name: 'Forsyth Building', zh: '福赛斯楼', ids: ['w29803810'],
    floors: 3, floor0: 0.6, groundH: 4.0, fh: 3.6, attic: 1.2,
    wall: 'brickTan', win: { ...CLASSIC_WIN, lintel: true, bay: 3.0 },
    bandsFn: bandsOf,
    roof: { units: 4 },
    entrances: [{ at: [-40.85, 114.95], w: 3.2, h: 3.0, sign: 'FORSYTH BUILDING' }],
  },
  {
    key: 'latinx', name: 'Latinx Student Cultural Center', zh: '拉丁裔学生文化中心', ids: ['w29945725'],
    floors: 3, floor0: 1.1, groundH: 3.4, fh: 3.2, attic: 1.1,
    wall: 'brickBrown', win: { ...CLASSIC_WIN, w: 1.05, h: 2.0, bay: 2.1, margin: 1.0, lintel: true, lintelH: 0.28 },
    plinth: 1.2, bands: [{ y: 10.8, h: 0.5, d: 0.25, mat: 'darkMetal' }],
    roof: { units: 1 },
    entrances: [{ at: [-50.5, 181.5], w: 1.6, h: 2.8, sign: '104', eh: 0.6, stepExtra: 0.3 }],
    signs: [{ at: [-50.5, 181.5], text: 'LATINX STUDENT CULTURAL CENTER', y: 0.75, hgt: 0.22, style: 'black', d: 2.6, plaque: true }],
  },
  // ---------------- east: science quad ----------------
  {
    key: 'robinson', name: 'Robinson Hall', zh: '罗宾逊楼', ids: ['w29804783'],
    floors: 4, floor0: 0.6, groundH: 4.2, fh: 3.8, attic: 1.3,
    wall: 'brickRed', trim: 'precast',
    win: { style: 'strip', w: 1.4, h: 2.4, bay: 3.0, sill: 0.8, cells: 'modern', depth: 0.28, sills: false, margin: 1.4, spandrel: 'precast' },
    bands: [{ y: 4.5, h: 0.45, d: 0.08 }, { y: 16.0, h: 0.7, d: 0.1 }],
    roof: { units: 4, penthouse: { w: 7, d: 5, h: 3, mat: 'brickRed' } },
    entrances: [{ at: [199, 50.2], w: 3.4, h: 3.0, sign: 'ROBINSON HALL' }],
  },
  {
    key: 'hurtig', name: 'Hurtig Hall', zh: '赫蒂格楼', ids: ['w29650835'],
    floors: 4, floor0: 0.6, groundH: 4.2, fh: 3.8, attic: 1.3,
    wall: 'brickTan', trim: 'precast', win: { ...CLASSIC_WIN, w: 2.0, bay: 3.0, cells: 'modern', lintel: true },
    bandsFn: bandsOf,
    roof: { units: 4, penthouse: { w: 7, d: 5, h: 3, mat: 'brickTan' } },
    entrances: [{ at: [228.6, 13.8], w: 3.4, h: 3.0, sign: 'HURTIG HALL' }],
  },
  {
    key: 'cullinane', name: 'Cullinane Hall', zh: '卡利南楼', ids: ['w29741410'],
    floors: 4, floor0: 0.6, groundH: 4.0, fh: 3.6, attic: 1.2,
    wall: 'brickBrown', win: { ...CLASSIC_WIN, style: 'pair', w: 2.3, bay: 3.2, cells: 'classic' },
    bandsFn: bandsOf,
    roof: { units: 3 },
    entrances: [{ at: [209.4, -34], w: 3, h: 3.0, sign: 'CULLINANE HALL' }],
  },
];
