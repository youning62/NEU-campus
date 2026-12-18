// Building specs for the generic facade generator. Heights: real-world estimates where OSM is `est`.
const NEU60 = { // 1950s–60s Northeastern residence halls: red brick, precast bands, big steel windows
  wall: 'brickRed', trim: 'trim', plinth: 'concrete', g: 3.8, parapet: 0.8,
  win: { w: 1.6, h: 1.45, bay: 3.1, glass: 'glassD', lintel: 'none' }, gwin: { w: 1.8, h: 1.9 },
  cornice: 'simple', bands: 'one', entryType: 'canopy',
};
const APT = { // 1900s–1920s Fenway / Hemenway apartment houses
  wall: 'brickBuff', base: 'limestone', trim: 'limestone', g: 4.2, plinth: 'granite',
  win: { w: 1.1, h: 1.8, bay: 2.6, lintel: 'key' }, gwin: { w: 1.15, h: 2.1, arch: true, lintel: 'arch' },
  cornice: 'classical', entryType: 'arch',
};
const APT_RED = { ...APT, wall: 'brickRed', win: { ...APT.win, lintel: 'flat' } };
const APT_ORANGE = { ...APT, wall: 'brickOrange', win: { ...APT.win, lintel: 'flat', pair: true, bay: 3.4, w: 1.0 } };
const BROWN = { // Back Bay style rowhouses (St. Stephen St, Huntington Ave, Hemenway)
  wall: 'brickBrown', base: 'brownstone', trim: 'brownstone', plinth: 'brownstone', g: 3.6, parapet: 0.5,
  win: { w: 1.0, h: 2.0, bay: 2.3, lintel: 'hood' }, gwin: { w: 1.0, h: 1.9, y0: 1.2 },
  cornice: 'bracket', corniceMat: 'white', entries: 'street', entryType: 'stoop', stoopMat: 'brownstone', rooftop: false,
};
const BROWNSTONE = { ...BROWN, wall: 'brownstone' };

const sans = (t, o = {}) => ({ text: t, h: 0.7, opts: { font: 'bold 60px Helvetica, Arial, sans-serif', fg: '#f3eee0', h: 84, ...o } });
const serif = (t, o = {}) => ({ text: t, h: 0.55, opts: { font: '600 64px Georgia, "Times New Roman", serif', fg: '#efe7d2', h: 88, ...o } });
const lab = (zh, name) => ({ zh, name });

export const SPECS = [
  // ---- Speare / Stetson quad (north of Huntington, by Marino) ----
  { ids: ['w181033637'], ...NEU60, h: 20.5, floors: 6, sign: sans('SPEARE HALL'), label: lab('斯皮尔宿舍'),
    entries: [{ x: -6, z: -84, type: 'canopy', posts: true }] },
  { ids: ['w29809231'], ...NEU60, h: 17.4, floors: 5, sign: sans('STETSON WEST'), label: lab('斯泰森西楼') },
  { ids: ['w152566866'], ...NEU60, h: 20.5, floors: 6, sign: sans('STETSON EAST'), label: lab('斯泰森东楼'),
    entryType: 'canopy' },
  // ---- Huntington Ave (north side) residence row ----
  { ids: ['w88160454'], ...APT_RED, h: 20, floors: 6, sign: serif('337 HUNTINGTON'), label: lab('亨廷顿大道337号'), entryType: 'portico' },
  { ids: ['w88160451'], ...APT_ORANGE, h: 19, floors: 6, sign: serif('319 HUNTINGTON'), label: lab('亨廷顿大道319号'), entryType: 'portico' },
  { ids: ['w88160448'], ...BROWN, h: 15.5, floors: 4, sign: sans('ROTC', { bg: '#2a2a2a' }), label: lab('后备军官训练团办公室') },
  { ids: ['w88160449', 'w88160453'], ...BROWNSTONE, h: 16 },
  { ids: ['w181033007', 'w181033006', 'w88160452'], ...BROWN, h: 16.5, wall: 'brickRed', trim: 'limestone', base: 'limestone', plinth: 'granite' },
  // ---- St. Stephen St ----
  { ids: ['w29575663'], ...BROWN, h: 16, floors: 4, sign: null, label: lab('莱文楼及圣斯蒂芬街宿舍', 'Levine Hall and Saint Stephen Street Complex') },
  { ids: ['w181031025', 'w181031027', 'w181031028', 'w181031029'], ...BROWNSTONE, h: 15.5, floors: 4 },
  { ids: ['w29575923'], ...APT_RED, h: 17, floors: 5, entryType: 'canopy' },
  { ids: ['w29558523'], ...APT_RED, h: 19.5, floors: 6, sign: serif('LIGHT HALL'), label: lab('莱特楼'), entryType: 'canopy' },
  { ids: ['w181032245'], ...BROWN, h: 14, floors: 4, sign: sans('HILLEL', { fg: '#1d3f8a', bg: '#f1ece0' }), label: lab('东北大学希勒尔中心') },
  { ids: ['w181032248'], ...BROWNSTONE, h: 14, floors: 4, sign: serif('CATHOLIC CENTER', { bg: '#3b2a1e' }), label: lab('东北大学天主教中心') },
  { ids: ['w212127008'], ...APT_RED, h: 9, floors: 2, cornice: 'simple', entries: null },
  // ---- Hemenway St ----
  { ids: ['r64929'], ...APT_RED, h: 20, floors: 6, sign: serif('KENNEDY HALL'), label: lab('肯尼迪楼'), entryType: 'portico' },
  { ids: ['w29801640'], ...APT, h: 20, floors: 6, sign: serif('SMITH HALL'), label: lab('史密斯楼') },
  { ids: ['w87788198'], ...BROWNSTONE, h: 14, floors: 4, sign: sans('ASIAN AMERICAN CENTER', { bg: '#7a1420' }), label: lab('亚裔美国人中心') },
  { ids: ['w29867464'], ...APT_RED, h: 20, floors: 6, sign: serif('142-148 HEMENWAY'), label: lab('海明威街142-148号') },
  { ids: ['w1373698598', 'w1373698595'], ...APT, h: 17, floors: 5, wall: 'brickOrange' },
  { ids: ['w1373698596'], ...APT, h: 17, floors: 5, sign: serif('LOFTMAN HALL'), label: lab('洛夫特曼楼') },
  { ids: ['w1373698597'], ...APT_RED, h: 15, floors: 4, sign: serif('JEFFERSON HALL'), label: lab('杰斐逊楼') },
  { ids: ['w87788191'], ...APT, h: 17, floors: 5, wall: 'brickBrown', sign: serif('BURTON HALL'), label: lab('伯顿楼') },
  { ids: ['w29554351'], ...APT_RED, h: 17, floors: 5, sign: serif('REYNOLDS HALL'), label: lab('雷诺兹楼') },
  { ids: ['w87788195'], ...APT, h: 17, floors: 5, sign: serif('CHANDLER HALL'), label: lab('钱德勒楼') },
  { ids: ['w29621551', 'w29871435'], ...APT_RED, h: 17, floors: 5, per: { w29871435: { h: 12.3, floors: 3 } } },
  // ---- The Fenway ----
  { ids: ['w29738400'], ...APT, h: 19.5, floors: 6, wall: 'brickRed', sign: serif('MELVIN HALL'), label: lab('梅尔文楼'), entryType: 'portico' },
  { ids: ['w29806084'], ...APT, h: 21, floors: 6, sign: serif('KERR HALL'), label: lab('克尔楼'), quoins: true },
  { ids: ['w29650811'], ...APT_RED, h: 15, floors: 4, sign: serif('CUSHING HALL'), label: lab('库欣楼'), entryType: 'portico' },
  { ids: ['w29600467'], ...APT, h: 17, floors: 5, wall: 'brickBrown', sign: serif('CAHNERS HALL'), label: lab('卡纳斯楼') },
  { ids: ['w29859816'], ...APT_RED, h: 16, floors: 5 },
  { ids: ['w29552323'], ...NEU60, wall: 'brickBuff', trim: 'limestone', h: 15.9, floors: 4, win: { ...NEU60.win, glass: 'glassW', lintel: 'flat', w: 1.3, h: 1.7 },
    sign: serif('140 THE FENWAY'), label: lab('芬威大道140号'), entryType: 'portico' },
  // ---- YMCA block (Huntington Ave, south side) ----
  { ids: ['w668276987'], ...APT_RED, base: 'limestone', h: 26.7, floors: 7, g: 5.0, gwin: { w: 2.0, h: 3.2, arch: true, lintel: 'arch' },
    sign: serif('HASTINGS HALL'), label: lab('黑斯廷斯楼') },
  // ---- NEC / Gainsborough ----
  { ids: ['w29617064'], ...NEU60, wall: 'brickRed', trim: 'trim', h: 30.3, floors: 9, win: { ...NEU60.win, w: 1.3, bay: 2.8 }, sign: sans('NEC RESIDENCE HALL'), label: lab('新英格兰音乐学院宿舍') },
  { ids: ['w181035325', 'w29650810'], ...APT_RED, h: 15, floors: 4 },
  { ids: ['w29870891'], ...APT_RED, h: 16, floors: 4 },
  { ids: ['w181035609'], ...APT_RED, h: 9.5, floors: 2, cornice: 'simple', gwin: { w: 1.4, h: 2.4 } },
];

/** buildings modeled by hand in landmarks.js */
export const LANDMARK_IDS = [
  'w29560864', 'w240474014', 'w181035612', // Symphony Hall + roof + Cohen Wing
  'w29741813', // Horticulture Hall
  'w181035324', // Huntington Theatre
  'w29551776', // NEC Jordan Hall
  'w818553218', // NEC St. Botolph Building
  'r63938', // Museum of Fine Arts
  'w29865786', 'w485216231', 'w694623408', 'w694623409', 'w694623410', 'w694623411', // YMCA + East Village
  'w29719023', // Gainsborough garage
  'w212126995', // Fenway Center
];
