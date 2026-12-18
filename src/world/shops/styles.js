// Shop classification, sign / awning styles and brand overrides.
import { rng } from '../../core/util.js';

// kinds that get a storefront
const SKIP_KIND = /^(tourism=|amenity=(library|theatre|planetarium|fuel|atm|arts_centre|university|place_of_worship|parking|bicycle|school|college|cinema|events_venue|community_centre)$)/;
// indoor campus outlets (dining halls, mailrooms) -> label only
const SKIP_NAME = /Stetson|ResMail|Outtakes|The Eatery|Social House|Mapparium/i;

export function wantsStorefront(p) {
  if (!p.name || SKIP_KIND.test(p.kind)) return false;
  if (SKIP_NAME.test(p.name)) return false;
  return /^(shop|amenity)=/.test(p.kind);
}

// interior variants (indices into the interior atlas)
export const INT = { cafe: 0, restaurant: 1, fastfood: 2, shelves: 3, clothes: 4, salon: 5, bank: 6, bar: 7, books: 8, laundry: 9, office: 10, bakery: 11, pharmacy: 12, phone: 13, florist: 14, music: 15 };

/** coarse category from OSM kind */
export function category(p) {
  const k = p.kind.split('=')[1] || '';
  const n = p.name;
  if (/pharmacy|chemist/.test(k) || /\bCVS\b|Walgreens/i.test(n)) return 'pharmacy';
  if (/^(cafe)$/.test(k)) return 'cafe';
  if (/ice_cream|bakery|chocolate|confectionery|pastry/.test(k)) return 'bakery';
  if (/fast_food|food_court/.test(k)) return 'fastfood';
  if (/restaurant/.test(k)) return 'restaurant';
  if (/^(bar|pub|biergarten|nightclub)$/.test(k)) return 'bar';
  if (/bank|bureau_de_change|money_transfer|cash/.test(k)) return 'bank';
  if (/convenience|supermarket|alcohol|wine|variety_store|kiosk|greengrocer|deli|tobacco|department_store|general/.test(k)) return 'market';
  if (/hairdresser|barber/.test(k)) return /barber/i.test(n) ? 'barber' : 'salon';
  if (/beauty|cosmetics|massage|nail|tattoo|optician/.test(k)) return 'salon';
  if (/clothes|shoes|boutique|jewelry|tailor|fashion|bag|sports|outdoor|gift/.test(k)) return 'clothes';
  if (/books|stationery|copyshop|art|frame/.test(k)) return 'books';
  if (/laundry|dry_cleaning/.test(k)) return 'laundry';
  if (/mobile_phone|electronics|computer/.test(k)) return 'phone';
  if (/florist|garden/.test(k)) return 'florist';
  if (/music|musical_instrument/.test(k)) return 'music';
  if (/post_office/.test(k)) return 'post';
  return 'other';
}

const INT_OF = { cafe: INT.cafe, bakery: INT.bakery, fastfood: INT.fastfood, restaurant: INT.restaurant, bar: INT.bar, bank: INT.bank, market: INT.shelves, barber: INT.salon, salon: INT.salon, clothes: INT.clothes, books: INT.books, laundry: INT.laundry, phone: INT.phone, florist: INT.florist, music: INT.music, post: INT.office, pharmacy: INT.pharmacy, other: INT.office };

// palettes per category: [bg, fg, font]
const SERIF = 'Georgia, "Times New Roman", "DejaVu Serif", serif';
const SANS = 'Helvetica, Arial, "Liberation Sans", sans-serif';
const HEAVY = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
const SCRIPT = '"Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive';
const PAL = {
  cafe: [['#3b2a20', '#f3e6cf', SERIF, 'italic bold'], ['#1f3b2c', '#efe6d0', SERIF, 'bold'], ['#f2ebdc', '#3a2618', SERIF, 'bold'], ['#111111', '#e9d9b5', SANS, 'bold'], ['#6b2f1e', '#fff3dc', SERIF, 'bold']],
  bakery: [['#f7d9e3', '#7a2643', SCRIPT, 'bold'], ['#fff6e8', '#8a4b20', SERIF, 'italic bold'], ['#2e6f8e', '#ffffff', SANS, 'bold']],
  restaurant: [['#141414', '#d9b25f', SERIF, 'bold'], ['#5c1220', '#f2dfb6', SERIF, 'bold'], ['#0f2b3d', '#ffffff', SERIF, 'bold'], ['#2b2b2b', '#ffffff', SANS, 'bold'], ['#7a1c12', '#ffd95e', SERIF, 'bold'], ['#f1e7d3', '#7a1f1f', SERIF, 'bold']],
  fastfood: [['#d62300', '#ffffff', HEAVY, 'bold'], ['#ffc72c', '#b5121b', HEAVY, 'bold'], ['#ffffff', '#c8102e', HEAVY, 'bold'], ['#1d5f2e', '#ffd200', HEAVY, 'bold'], ['#e35205', '#ffffff', HEAVY, 'bold']],
  bar: [['#123222', '#e6c66a', SERIF, 'bold'], ['#0d0d0d', '#e8c37a', SERIF, 'bold'], ['#3a1010', '#f0d9a0', SERIF, 'bold']],
  bank: [['#ffffff', '#012169', SANS, 'bold'], ['#0b2d5b', '#ffffff', SANS, 'bold']],
  market: [['#1a4fa0', '#ffffff', HEAVY, 'bold'], ['#c8102e', '#ffffff', HEAVY, 'bold'], ['#ffffff', '#1a4fa0', HEAVY, 'bold'], ['#ffd200', '#202020', HEAVY, 'bold'], ['#16794a', '#ffffff', HEAVY, 'bold']],
  barber: [['#ffffff', '#111111', SERIF, 'bold'], ['#111111', '#ffffff', SERIF, 'bold']],
  salon: [['#f6d5e1', '#8b1e4f', SCRIPT, 'bold'], ['#ffffff', '#b0306a', SANS, 'bold'], ['#1a1a1a', '#f2b8d0', SCRIPT, 'bold'], ['#e9e1f5', '#55307a', SERIF, 'italic bold']],
  clothes: [['#111111', '#ffffff', SANS, '300'], ['#ffffff', '#111111', SERIF, 'bold'], ['#c9b89a', '#1d1d1d', SANS, 'bold']],
  books: [['#1d3b2a', '#f2e6c4', SERIF, 'bold'], ['#4a1d1d', '#f0e2c0', SERIF, 'bold'], ['#f4efe4', '#1d1d1d', SERIF, 'bold']],
  laundry: [['#d8ecf7', '#14527a', SANS, 'bold'], ['#14527a', '#ffffff', SANS, 'bold']],
  phone: [['#0f0f0f', '#ffffff', SANS, 'bold'], ['#2a62c9', '#ffffff', SANS, 'bold']],
  florist: [['#e6f0dd', '#2f5d1e', SCRIPT, 'bold'], ['#2f5d1e', '#ffffff', SERIF, 'italic bold']],
  music: [['#141414', '#ff5a36', HEAVY, 'bold'], ['#1c1c3a', '#ffffff', SANS, 'bold']],
  post: [['#ffffff', '#004b87', SANS, 'bold']],
  pharmacy: [['#cc0000', '#ffffff', SANS, 'bold']],
  other: [['#222222', '#ffffff', SANS, 'bold'], ['#f0ece2', '#222222', SERIF, 'bold'], ['#2c4a63', '#ffffff', SANS, 'bold']],
};

// awning colors (swatch indices in the awning atlas, see textures.js AWNINGS)
const AWN = {
  cafe: [0, 1, 3, 8, 9], bakery: [10, 11, 6], restaurant: [1, 2, 3, 0, 7], fastfood: [5, 4, 12], bar: [0, 3, 1], bank: [],
  market: [4, 5, 13, 2], barber: [6, 13, 3], salon: [11, 14, 3], clothes: [3, 2, 15], books: [0, 1, 9], laundry: [13, 6],
  phone: [], florist: [0, 9, 8], music: [3, 2], post: [], pharmacy: [], other: [3, 2, 9, 15],
};

// brand overrides: regex on name -> partial style
const BRANDS = [
  [/dunkin/i, { bg: '#ffffff', fg: '#ff671f', fg2: '#da1884', font: HEAVY, weight: 'bold', text: "DUNKIN'", awn: [16], int: INT.fastfood, zh: '唐恩都乐' }],
  [/starbucks/i, { bg: '#00704a', fg: '#ffffff', font: SANS, weight: 'bold', text: 'STARBUCKS', awn: [], int: INT.cafe, zh: '星巴克' }],
  [/\bCVS\b/i, { bg: '#cc0000', fg: '#ffffff', font: SANS, weight: 'bold', text: 'CVS pharmacy', heart: true, awn: [], zh: 'CVS药房' }],
  [/7-?eleven/i, { bg: '#ffffff', fg: '#008163', stripes: ['#f47b20', '#008163', '#ee2526'], font: HEAVY, weight: 'bold', text: '7-ELEVEn', awn: [], int: INT.shelves, zh: '7-11便利店' }],
  [/bank of america/i, { bg: '#ffffff', fg: '#012169', stripes: ['#e31837', '#012169'], font: SANS, weight: 'bold', text: 'BANK OF AMERICA', awn: [], zh: '美国银行' }],
  [/santander/i, { bg: '#ec0000', fg: '#ffffff', font: SANS, weight: 'bold', text: 'Santander', awn: [], zh: '桑坦德银行' }],
  [/citizens bank/i, { bg: '#ffffff', fg: '#008555', font: SANS, weight: 'bold', awn: [], zh: '公民银行' }],
  [/credit union/i, { bg: '#ffffff', fg: '#1c3f94', font: SANS, weight: 'bold', awn: [] }],
  [/subway/i, { bg: '#00843d', fg: '#ffffff', fg2: '#ffc20d', font: HEAVY, weight: 'bold', text: 'SUBWAY', awn: [], zh: '赛百味' }],
  [/popeyes/i, { bg: '#f15a22', fg: '#ffffff', font: HEAVY, weight: 'bold', text: 'POPEYES', zh: '派派思炸鸡' }],
  [/five guys/i, { bg: '#ffffff', fg: '#c8102e', font: HEAVY, weight: 'bold', text: 'FIVE GUYS', checker: true, awn: [], zh: '五兄弟汉堡' }],
  [/panera/i, { bg: '#3e5c2b', fg: '#f3ead2', font: SERIF, weight: 'bold', text: 'PANERA BREAD', awn: [0], int: INT.cafe, zh: '帕尼罗面包' }],
  [/wendy/i, { bg: '#ffffff', fg: '#e2203d', font: SCRIPT, weight: 'bold', text: "Wendy's", awn: [], zh: '温蒂汉堡' }],
  [/t-mobile/i, { bg: '#e20074', fg: '#ffffff', font: SANS, weight: 'bold', text: 'T-Mobile', awn: [] }],
  [/ups store/i, { bg: '#351c15', fg: '#ffb500', font: SANS, weight: 'bold', text: 'The UPS Store', awn: [] }],
  [/whole foods/i, { bg: '#00674b', fg: '#ffffff', font: SERIF, weight: 'bold', text: 'WHOLE FOODS MARKET', awn: [], int: INT.shelves, zh: '全食超市' }],
  [/tatte/i, { bg: '#1b1b1b', fg: '#f4ead7', font: SERIF, weight: 'bold', text: 'TATTE', awn: [3], int: INT.bakery }],
  [/gong cha/i, { bg: '#8b1d24', fg: '#ffffff', font: SANS, weight: 'bold', zh: '贡茶' }],
  [/wollaston/i, { bg: '#0d3b2e', fg: '#ffffff', font: SANS, weight: 'bold', awn: [0], int: INT.shelves }],
  [/boston burger/i, { bg: '#111111', fg: '#ffcc00', font: HEAVY, weight: 'bold' }],
  [/j\.?p\.? licks/i, { bg: '#ffffff', fg: '#3b1f6e', font: HEAVY, weight: 'bold', text: 'J.P. LICKS', int: INT.bakery }],
  [/pavement/i, { bg: '#1c1c1c', fg: '#ffffff', font: SANS, weight: 'bold', awn: [3] }],
  [/caff[eè] nero/i, { bg: '#0c2340', fg: '#ffffff', font: SERIF, weight: 'bold', text: 'CAFFÈ NERO', awn: [2] }],
  [/papa john/i, { bg: '#0b6b3a', fg: '#ffffff', fg2: '#e31837', font: HEAVY, weight: 'bold', text: "PAPA JOHNS" }],
  [/playa bowls/i, { bg: '#ffffff', fg: '#00a6b5', font: HEAVY, weight: 'bold' }],
  [/halal guys/i, { bg: '#ffcc00', fg: '#c8102e', font: HEAVY, weight: 'bold', zh: '清真小子' }],
  [/dave'?s hot chicken/i, { bg: '#111111', fg: '#ff2a2a', font: HEAVY, weight: 'bold' }],
  [/boloco/i, { bg: '#7ab648', fg: '#ffffff', font: HEAVY, weight: 'bold' }],
  [/sweetgreen/i, { bg: '#ffffff', fg: '#0b3d2c', font: SANS, weight: 'bold' }],
  [/chipotle/i, { bg: '#451400', fg: '#ffffff', font: HEAVY, weight: 'bold', text: 'CHIPOTLE', zh: '墨西哥烧烤' }],
  [/mcdonald/i, { bg: '#da291c', fg: '#ffc72c', font: HEAVY, weight: 'bold', zh: '麦当劳' }],
  [/shake shack/i, { bg: '#1f1f1f', fg: '#ffffff', font: SANS, weight: 'bold', zh: '昔客堡' }],
  [/post office/i, { bg: '#ffffff', fg: '#004b87', font: SANS, weight: 'bold', text: 'UNITED STATES POSTAL SERVICE', zh: '美国邮局' }],
  [/true value/i, { bg: '#e31837', fg: '#ffffff', font: HEAVY, weight: 'bold' }],
  [/berklee/i, { bg: '#111111', fg: '#ffffff', font: SANS, weight: 'bold' }],
  [/flour bakery/i, { bg: '#ffffff', fg: '#7a1e1e', font: SERIF, weight: 'bold' }],
];

/** Full style record for a POI. Deterministic per name. */
export function styleFor(p) {
  const cat = category(p);
  const r = rng(p.name + (p.num || ''));
  const pal = PAL[cat] || PAL.other;
  const [bg, fg, font, weight] = pal[Math.floor(r() * pal.length)];
  const st = { cat, bg, fg, font, weight, text: p.name, int: INT_OF[cat] ?? INT.office, awn: null, zh: null };
  // awning choice
  const awnList = AWN[cat] || [];
  const awnChance = { cafe: 0.75, bakery: 0.7, restaurant: 0.7, bar: 0.6, fastfood: 0.35, market: 0.45, barber: 0.5, salon: 0.45, clothes: 0.4, books: 0.55, laundry: 0.5, florist: 0.8, music: 0.3, other: 0.35 }[cat] || 0;
  if (awnList.length && r() < awnChance) st.awn = awnList[Math.floor(r() * awnList.length)];
  st.valanceText = st.awn != null && r() < 0.55;
  st.blade = r() < ({ cafe: 0.5, bar: 0.6, restaurant: 0.4, barber: 0.7, bakery: 0.5, books: 0.5, pharmacy: 0.8, bank: 0.3 }[cat] || 0.25);
  st.sidewalk = ['cafe', 'bakery', 'restaurant', 'bar'].includes(cat) && r() < 0.65 ? 'tables' : (r() < 0.25 ? 'board' : null);
  if (cat === 'barber') st.pole = true;
  st.lamps = st.awn == null && r() < ({ restaurant: 0.6, bar: 0.7, cafe: 0.45, books: 0.6, clothes: 0.4, other: 0.25 }[cat] || 0.15);
  st.planters = ['restaurant', 'bar', 'cafe'].includes(cat) && r() < 0.4;
  st.planterCol = ['#2a2a2a', '#6b4a2f', '#8a8580', '#1f3d2b'][Math.floor(r() * 4)];
  for (const [re, o] of BRANDS) if (re.test(p.name)) {
    Object.assign(st, o);
    if (o.awn) st.awn = o.awn.length ? o.awn[0] : null;
    if (st.awn == null) st.valanceText = false;
    break;
  }
  // bulkhead / frame colors
  const frames = ['#1c1c1c', '#2a2a2a', '#3b3b3b', '#1f2e24', '#3a2219', '#20242c', '#6b6f73', '#e8e4da'];
  st.frame = frames[Math.floor(r() * frames.length)];
  if (cat === 'bank' || cat === 'pharmacy' || cat === 'phone') st.frame = ['#3b3b3b', '#6b6f73', '#9a9da0'][Math.floor(r() * 3)];
  st.bulk = ['#2f2f31', '#4a4644', '#7b756c', st.frame][Math.floor(r() * 4)];
  st.doorSide = r() < 0.5 ? -1 : (r() < 0.6 ? 1 : 0);
  st.width = ({ market: 7.5, restaurant: 7, cafe: 6, fastfood: 6.5, bank: 7.5, bar: 6.5, barber: 4.5, salon: 4.8, laundry: 6, pharmacy: 12, clothes: 6, books: 6, post: 7 }[cat] || 5.5) * (0.88 + r() * 0.24);
  if (/supermarket|department_store/.test(p.kind) || /whole foods/i.test(p.name)) st.width = 16;
  st.seed = r();
  return st;
}
