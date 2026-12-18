// Huntington Ave 263–289, north side (Gainsborough St -> Symphony Hall Cohen Wing): the two-storey cream terra-cotta
// commercial row "271 Huntington" (OSM w181035609) with all of its storefronts. This shop block owns the building.
//
// Sources (see research/buildings/huntington-263-289-north/spec.md): Mapillary panoramas 2026-11-18..23 (CC-BY-SA,
// rectified to metric facade strips: 19 bays incl. 2 arched lobby entrances, pier positions in BAYS_H below),
// BPDA massing (roof 8.5 m, rooftop units to ~11 m), Esri aerial (roof equipment, reference only).
import { eastKit, edgeFrame, P3, cw, offsetPoly } from '../b/east/_kit/index.js';
import { storefront, awning } from '../b/east/_kit/storefront.js';
import { canvasTexture, rng } from '../../core/util.js';

/** brighter shop interior than the kit's shopGlass (photos show lit interiors by day): warm walls, counters, menu boards */
function interiorGlass(THREE) {
  const r = rng(26389);
  const draw = (night) => (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, night ? '#d9b97e' : '#8d8a80'); bg.addColorStop(0.55, night ? '#b89566' : '#6f6a60'); bg.addColorStop(1, night ? '#5a4632' : '#3a3833');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { g.fillStyle = night ? 'rgba(255,240,200,0.9)' : 'rgba(235,235,225,0.75)'; g.fillRect(r() * w, h * 0.04, 30 + r() * 40, 5); } // ceiling lights
    for (let i = 0; i < 6; i++) { const x = r() * w; g.fillStyle = ['#2a2a2a', '#6b3b2a', '#40563f', '#c9c2b0'][i % 4]; g.fillRect(x, h * (0.2 + r() * 0.15), 30 + r() * 30, 14 + r() * 10); } // menu boards
    g.fillStyle = night ? '#4a3a2a' : '#4b4740'; g.fillRect(0, h * 0.62, w, h * 0.1);                                         // counter
    for (let i = 0; i < 7; i++) { const x = r() * w, y = h * (0.45 + r() * 0.2); g.fillStyle = `rgba(${40 + r() * 60 | 0},${40 + r() * 50 | 0},${45 + r() * 50 | 0},0.85)`; g.fillRect(x, y, 10 + r() * 8, h * 0.3); g.beginPath(); g.arc(x + 8, y - 6, 7, 0, Math.PI * 2); g.fill(); } // people
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, night ? 'rgba(0,0,0,0)' : 'rgba(205,215,225,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  const map = canvasTexture(256, 256, draw(false), { repeat: [1 / 3.5, 1 / 3.2] }), em = canvasTexture(128, 128, draw(true), { repeat: [1 / 3.5, 1 / 3.2] });
  return new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0, roughness: 0.1, metalness: 0.15 });
}

export const meta = {
  name: 'Huntington Ave 263–289 (north side, Gainsborough–Symphony Hall)', zh: '亨廷顿大道263–289号商铺', region: 'east',
  sources: ['mapillary:1444093531225849', 'mapillary:1842699700303655', 'mapillary:1782398102835212', 'mapillary:2148870116020901',
    'mapillary:1125035753502223', 'mapillary:2179547082950544', 'mapillary:1863681514766246', 'mapillary:2047018572513014',
    'mapillary:1864717544710792', 'mapillary:1811831006755808', 'bpda:BOS-383I7-LINV0-9U4AI'],
};
export const claimsPois = ['Bank of America@220,-220', 'Gong Cha@229,-230', 'College Convenience@234,-236', 'Playa Bowls@243,-246',
  'The UPS Store@263,-267', 'Panera Bread@213,-213', "Dunkin'@224,-225", 'Five Guys@257,-261'];
export const replaces = ['w181035609'];

const SLUG = 'huntington-263-289-north';
// ---- measured vertical profile (m above road; sidewalk 0.15)
const Y0 = 0.15, SHOP_TOP = 3.3, BAND_TOP = 4.1, LEDGE_TOP = 4.3, WIN_BOT = 5.3, WIN_TOP = 7.2, FRIEZE_TOP = 8.15, ROOF = 8.5;
const REC = -0.32;        // glazing plane behind the pier face (pier face = OSM outline)
const TC = '#ece6d6';     // cream terra cotta; matched to the Cohen Wing seam value (photos: sunlit ~#d6cdb8, shade ~#99907f)
// Huntington piers [u0,u1] measured on rectified pano strips (chain-aligned, then scaled x84.28/81.3 to the OSM length)
const KH = 84.28 / 81.3;
const PIERS_H = [[0, 0.85], [4.6, 5.3], [9.0, 9.7], [13.5, 14.2], [17.45, 18.3], [20.1, 21.0], [24.8, 25.4], [28.9, 29.6], [33.3, 34.0],
  [37.7, 38.45], [42.25, 42.9], [46.6, 47.3], [51.0, 51.75], [55.2, 56.05], [58.3, 59.15], [62.6, 63.25], [66.9, 67.6], [71.1, 71.85],
  [75.6, 76.5], [80.4, 81.3]].map(([a, b]) => [a * KH, b * KH]);
// basement stair wells in front of the facade (railings), unscaled u ranges
const WELLS_H = [[8.0, 13.0], [14.25, 16.0], [28.0, 30.6], [35.0, 37.6], [47.6, 53.4], [63.8, 66.6], [70.9, 73.4]].map(([a, b]) => [a * KH, b * KH]);

// ---- shops, one per bay (index = opening between PIERS_H[i] and PIERS_H[i+1])
const F_SANS = 'bold 64px Helvetica, Arial, sans-serif';
const SHOPS_H = [
  { name: 'Panera Bread', zh: '帕纳拉面包', awning: 'panera', bulk: 0.5 },
  { name: 'Panera Bread', label: true, zh: '帕纳拉面包', sign: 'panera', doors: [{ u: 2.1, w: 1.7, h: 2.3, recess: 0.3 }], bulk: 0.5 },
  { name: 'Panera Bread', awning: 'panera', bulk: 0.9 },
  { name: 'Bank of America', label: true, zh: '美国银行', sign: 'bofa', doors: [{ u: 3.0, w: 0.95, h: 2.3 }], bulk: 0.9 },
  { arch: true, text: null },
  { name: "Dunkin'", label: true, zh: '唐恩都乐', sign: 'dunkin', doors: [{ u: 0.65, w: 0.95, h: 2.3 }], bulk: 0.35 },
  { name: 'Gong Cha', label: true, zh: '贡茶', sign: { text: 'Gong cha', bg: '#121212', fg: '#f4f1ea', font: '500 70px Georgia, "Times New Roman", serif', logo: '#c8102e' }, doors: [{ u: 1.9, w: 1.6, h: 2.3 }], bulk: 0.35, frame: '#151515', hours: true },
  { name: 'College Convenience', label: true, zh: '学院便利店', sign: { text: 'COLLEGE CONVENIENCE', sub: 'OPEN 24/7', bg: '#1d6b39', fg: '#ffffff' }, bulk: 1.0, neon: 'LOTTO' },
  { name: 'College Convenience', sign: { text: 'CONVENIENCE STORE', sub: 'CIGARETTES · LOTTERY · GROCERY', bg: '#1d6b39', fg: '#ffffff' }, doors: [{ u: 1.75, w: 1.5, h: 2.3 }], bulk: 0.5, hours: true },
  { name: 'OffCampus Apartment Finder', label: true, zh: '校外租房中介', sign: 'offcampus', doors: [{ u: 2.3, w: 0.95, h: 2.3 }], bulk: 0.45, listings: true },
  { name: 'Playa Bowls', label: true, zh: '果昔碗', sign: 'playa', doors: [{ u: 1.9, w: 1.0, h: 2.3 }], bulk: 0.45, stripe: '#2b9fd8' },
  { name: 'Desi Quick Bites (DQB)', label: true, zh: '南亚快餐', sign: 'dqb', doors: [{ u: 3.0, w: 0.95, h: 2.3 }], bulk: 0.6, neon: 'OPEN' },
  { name: 'Indian Street Food', label: true, zh: '印度街头小吃', sign: { text: 'INDIAN STREET FOOD', bg: '#f3f1ea', fg: '#1d2340', font: 'bold 66px Georgia, "Times New Roman", serif', border: '#2a2f4a' }, doors: [{ u: 1.75, w: 1.0, h: 2.3 }], bulk: 0.45 },
  { arch: true, text: ['Northeastern University', '271 HUNTINGTON'] },
  { name: "El Jefe's Taqueria", label: true, zh: '墨西哥卷饼', sign: 'jefe', doors: [{ u: 0.6, w: 0.95, h: 2.3 }], bulk: 0.45 },
  { name: 'Omi Korean Grill', label: true, zh: '韩式烤肉', sign: 'omi', doors: [{ u: 0.9, w: 0.95, h: 2.3 }], bulk: 0.45, hours: true },
  { name: 'Five Guys', label: true, zh: '五兄弟汉堡', sign: { text: 'FIVE GUYS', bg: '#c8102e', fg: '#ffffff', font: '900 76px Impact, "Arial Black", Arial, sans-serif' }, doors: [{ u: 0.7, w: 0.95, h: 2.3 }], bulk: 1.0, neon: 'OPEN' },
  { name: 'The UPS Store', label: true, zh: 'UPS快递店', sign: 'ups', doors: [{ u: 1.5, w: 0.95, h: 2.3 }], bulk: 0.45 },
  { name: null, doors: [{ u: 2.4, w: 0.95, h: 2.3 }], bulk: 0.4, dark: true }, // unsigned bay next to the Cohen Wing frontage
];

// ---- custom logo signs (drawn into the shared east sign atlas)
function logoSign(K, kind) {
  const H = 96;
  const txt = (g, s, x, y, font, col, align = 'left') => { g.font = font; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  switch (kind) {
    case 'panera': return K.sign('', { w: 470, h: H, bg: '#3f4230', draw(g, x, y) {
      txt(g, 'Panera', x + 24, y + 50, 'italic bold 60px Georgia, serif', '#f7f3e6');
      g.fillStyle = '#e8b730'; g.beginPath(); g.arc(x + 262, y + 48, 26, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3f4230'; g.beginPath(); g.arc(x + 258, y + 40, 9, 0, Math.PI * 2); g.fill();
      txt(g, 'B R E A D', x + 302, y + 52, 'bold 34px Helvetica, Arial, sans-serif', '#f7f3e6');
    } });
    case 'bofa': return K.sign('', { w: 620, h: H, bg: '#f7f7f7', draw(g, x, y) {
      txt(g, 'BANK OF AMERICA', x + 22, y + 50, 'bold 50px Helvetica, Arial, sans-serif', '#012169');
      for (let i = 0; i < 3; i++) { // flag logo
        g.fillStyle = i === 1 ? '#012169' : '#e31837';
        g.beginPath(); const ox = x + 500 + i * 14, oy = y + 30 + i * 12; g.moveTo(ox, oy + 12); g.lineTo(ox + 50, oy); g.lineTo(ox + 82, oy + 8); g.lineTo(ox + 32, oy + 20); g.closePath(); g.fill();
      }
    } });
    case 'dunkin': return K.sign('', { w: 470, h: H, bg: '#f6f4f6', border: '#9a9aa6', draw(g, x, y) {
      const f = '900 70px "Arial Black", Helvetica, Arial, sans-serif'; g.font = f; const tw = g.measureText('DUNKIN').width;
      txt(g, 'DUNKIN', x + 235 - tw / 2 - 8, y + 52, f, '#f5821f');
      txt(g, "'", x + 235 + tw / 2 - 4, y + 44, f, '#e11383');
    } });
    case 'offcampus': return K.sign('', { w: 560, h: H + 16, bg: '#1e2a6e', draw(g, x, y) {
      txt(g, 'OffCampus Apartment Finder', x + 280, y + 28, 'bold italic 40px Georgia, serif', '#f2d43a', 'center');
      g.fillStyle = '#f2d43a'; g.fillRect(x + 150, y + 54, 260, 26);
      txt(g, 'REAL ESTATE COMPANY', x + 280, y + 68, 'bold 21px Arial, sans-serif', '#1e2a6e', 'center');
      txt(g, '617-421-1700', x + 280, y + 96, 'bold 20px Arial, sans-serif', '#ffffff', 'center');
    } });
    case 'playa': return K.sign('', { w: 560, h: H, bg: '#2b9fd8', draw(g, x, y) {
      txt(g, 'PLAYA', x + 230, y + 52, 'bold 54px Helvetica, Arial, sans-serif', '#ffffff', 'right');
      txt(g, 'BOWLS', x + 330, y + 52, 'bold 54px Helvetica, Arial, sans-serif', '#ffffff');
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 280, y + 48, 36, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#23302e'; g.beginPath(); g.arc(x + 280, y + 54, 22, 0, Math.PI); g.fill();
    } });
    case 'dqb': return K.sign('', { w: 380, h: H + 10, bg: '#f5f5f2', draw(g, x, y) {
      const f = '900 84px "Arial Black", Arial, sans-serif';
      txt(g, 'D', x + 128, y + 46, f, '#e8601c', 'center'); txt(g, 'Q', x + 190, y + 46, f, '#2e8b3e', 'center'); txt(g, 'B', x + 252, y + 46, f, '#e8601c', 'center');
      txt(g, 'DESI QUICK BITES', x + 190, y + 94, 'bold 16px Arial, sans-serif', '#2e8b3e', 'center');
    } });
    case 'jefe': return K.sign('', { w: 460, h: H + 10, bg: '#f1eddc', draw(g, x, y) {
      txt(g, "EL JEFE'S", x + 230, y + 38, '900 50px "Arial Black", Arial, sans-serif', '#1d6b3a', 'center');
      txt(g, 'TAQUERIA', x + 230, y + 84, 'bold 34px Georgia, serif', '#c0272d', 'center');
    } });
    case 'omi': return K.sign('', { w: 560, h: H, bg: '#101010', draw(g, x, y) {
      g.fillStyle = '#e0202a'; g.beginPath(); g.arc(x + 52, y + 48, 32, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.arc(x + 52, y + 48, 15, 0, Math.PI * 2); g.stroke();
      txt(g, 'mi', x + 92, y + 46, 'bold 58px Helvetica, Arial, sans-serif', '#ffffff');
      txt(g, 'KOREAN GRILL', x + 172, y + 52, 'bold 40px Helvetica, Arial, sans-serif', '#ffffff');
    } });
    case 'ups': return K.sign('', { w: 520, h: H, bg: '#2c86c9', draw(g, x, y) {
      g.fillStyle = '#4b2e1e'; g.beginPath(); g.moveTo(x + 30, y + 18); g.lineTo(x + 86, y + 18); g.lineTo(x + 86, y + 56); g.quadraticCurveTo(x + 86, y + 76, x + 58, y + 84); g.quadraticCurveTo(x + 30, y + 76, x + 30, y + 56); g.closePath(); g.fill();
      txt(g, 'ups', x + 58, y + 52, 'bold 24px Arial, sans-serif', '#f4b400', 'center');
      txt(g, 'THE UPS STORE', x + 110, y + 52, 'bold 48px Helvetica, Arial, sans-serif', '#ffffff');
    } });
    case 'paneraValance': return K.sign('', { w: 400, h: 100, bg: '#2f4f47', draw(g, x, y) { // white leaf & bloom frieze
      g.fillStyle = '#eef0ea'; g.strokeStyle = '#eef0ea'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y + 70); for (let i = 0; i <= 20; i++) g.lineTo(x + i * 20, y + 70 + Math.sin(i * 1.3) * 6); g.stroke();
      for (let i = 0; i < 5; i++) {
        const cx = x + 40 + i * 80, cy = y + 52;
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.ellipse(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, 13, 6, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#2f4f47'; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#eef0ea';
        for (const [dx, dy, r] of [[34, 22, -0.5], [30, -18, 0.6], [-34, 26, 0.5], [-30, -14, -0.7], [0, 34, 0]]) { g.beginPath(); g.ellipse(cx + dx, cy + dy, 16, 6, r, 0, Math.PI * 2); g.fill(); }
      }
    } });
    default: return null;
  }
}

/** frame E shifted along its normal by d (negative = into the building) */
const shift = (E, d) => ({ ...E, ax: E.ax + E.nx * d, az: E.az + E.nz * d, bx: E.bx + E.nx * d, bz: E.bz + E.nz * d });

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = K.THREE;
  const b = K.osm('w181035609');
  if (!b) return;
  const poly = cw(b.p);
  const tcM = K.mat('stucco', TC);   // shared with symphony-hall's Cohen Wing frame (same material, seamless)
  const brickM = K.mat('brick', '#8c6a52');
  const upGlass = K.addMaterial('hunt263UpperGlass', new THREE.MeshStandardMaterial({ color: 0x55626c, roughness: 0.15, metalness: 0.35, emissive: 0x8a7350, emissiveIntensity: 0 }), { night: 0.55, shadow: false }) && 'hunt263UpperGlass';
  const P = (hex) => K.paint(hex);

  // facades (fetch_mapillary convention: a = left end seen from outside)
  const EH = edgeFrame([211.8, -205.4], [267.9, -268.3]);   // Huntington Ave (SE), u from the Gainsborough corner
  const EG = edgeFrame([186.8, -228.0], [211.8, -205.4]);   // Gainsborough St (SW), u from the rear alley
  // snap to the actual OSM vertices
  const vtx = (x, z) => poly.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? p : m));
  Object.assign(EH, edgeFrame(vtx(211.8, -205.4), vtx(267.9, -268.3)));
  Object.assign(EG, edgeFrame(vtx(186.8, -228.0), vtx(211.8, -205.4)));

  // ---------------------------------------------------------------- body (walls behind the glazing, roof)
  const body = offsetPoly(poly, -0.36);
  B.prism(brickM, body, 0, ROOF - 0.3, { top: false });
  const roofSw = P('#cfd0cb');
  let n0 = B.acc('paint').u.length; B.flat('paint', offsetPoly(poly, -0.2), ROOF - 0.3); K.repaint(B, roofSw, n0);
  // parapet on rear / NE end (street faces get the terra-cotta frieze + coping)
  const edges = K.edges(poly);
  for (const { E } of edges) {
    const isStreet = (Math.abs(E.tx - EH.tx) < 0.05 && Math.abs(E.ax - EH.ax) + Math.abs(E.az - EH.az) < 1) || (Math.abs(E.tx - EG.tx) < 0.05 && Math.abs(E.ax - EG.ax) + Math.abs(E.az - EG.az) < 1);
    if (isStreet) continue;
    B.boxE(brickM, E, 0, E.L, 0, ROOF, -0.36, -0.05, { bottom: false });
    K.pbox(B, P('#b9b3a6'), E, -0.05, E.L + 0.05, ROOF, ROOF + 0.08, -0.4, 0.0, {});
    if (E.L > 60) { // rear alley wall: service doors + upper vent louvres (rear facade not covered by imagery: kept simple)
      for (let u = 6; u < E.L - 4; u += 13) {
        K.pbox(B, P('#4a4c4e'), E, u, u + 1.1, 0.0, 2.2, -0.05, 0.0, {});
        K.pbox(B, P('#7d7f80'), E, u + 4, u + 5.2, 5.6, 6.4, -0.05, 0.0, {});
      }
    }
  }
  // rooftop: units & hatches (Esri aerial / BPDA: three larger units ~2.5 m tall near the rear)
  const ru = P('#a9aaa6'), ru2 = P('#8e908d');
  const along = (E, u, d) => [E.ax + E.tx * u + E.nx * d, E.az + E.tz * u + E.nz * d];
  const yawE = Math.atan2(-EH.tz, EH.tx);
  for (const [u, d, w, l, h] of [[22, -24, 2.2, 3.2, 2.4], [40, -22, 2.4, 3.4, 2.5], [62, -24, 2.2, 3.2, 2.5]]) {
    const [x, z] = along(EH, u, d); K.pboxW(B, ru, x, z, l, w, ROOF - 0.3, ROOF + h - 0.3, yawE);
  }
  for (let i = 0; i < 16; i++) {
    const u = 6 + i * 4.9 + ((i * 37) % 7) * 0.3, d = -8 - ((i * 53) % 4) * 4.5;
    const [x, z] = along(EH, u, d); K.pboxW(B, i % 3 ? ru : ru2, x, z, 1.2 + (i % 3) * 0.4, 1.0 + (i % 2) * 0.5, ROOF - 0.3, ROOF + 0.5 + (i % 4) * 0.25, yawE);
  }

  // ---------------------------------------------------------------- street facade (terra cotta frame + bays)
  const frameRun = (E, u0, u1, skips = []) => {
    let ua = u0;                                                                       // belt ledge over the sign band (not across arches)
    for (const [s0, s1] of [...skips, [u1, u1]]) { if (s0 > ua) B.boxE(tcM, E, ua, s0, LEDGE_TOP - 0.2, LEDGE_TOP, -0.36, -0.22, {}); ua = s1; }
    B.boxE(tcM, E, u0, u1, WIN_TOP, FRIEZE_TOP, -0.36, -0.03, { bottom: true });     // frieze
    B.boxE(tcM, E, u0, u1, FRIEZE_TOP, ROOF, -0.36, 0.06, {});                     // coping / cornice (ends flush at the corners / Cohen seam)
    K.pbox(B, P('#b8ae98'), E, u0, u1, FRIEZE_TOP - 0.06, FRIEZE_TOP, -0.03, 0.02, { top: false }); // shadow line under cornice
  };
  const pier = (E, u0, u1, opt = {}) => {
    B.boxE(tcM, E, u0, u1, Y0 - 0.15, WIN_TOP, -0.36, 0.0, { bottom: false, top: false });
    // rope-bead mouldings on the pier edges + capital block
    const bead = P('#c2b79f');
    if (!opt.corner) for (const uu of [u0 + 0.03, u1 - 0.09]) K.pbox(B, bead, E, uu, uu + 0.06, Y0 + 0.4, WIN_TOP - 0.2, 0.0, 0.03, { bottom: false });
    const ov = (o) => (opt.corner ? [u0, u1] : [u0 - o, u1 + o]);   // corner piers end flush (no overlap into the Cohen Wing)
    B.boxE(tcM, E, ...ov(0.05), WIN_TOP - 0.25, WIN_TOP, -0.36, 0.05, {});
    B.boxE(tcM, E, ...ov(0.03), Y0 - 0.15, Y0 + 0.35, -0.36, 0.03, { bottom: false }); // plinth
    for (const yb of [LEDGE_TOP + 0.35, WIN_TOP - 0.75]) B.boxE(tcM, E, ...ov(0.02), yb, yb + 0.12, -0.36, 0.04, {}); // ornament bands
  };
  const upperBay = (E, u0, u1) => {
    const Eg = shift(E, REC);
    K.pbox(B, P('#2a2d30'), Eg, u0, u1, LEDGE_TOP, WIN_BOT, 0, 0.02, { ends: false, bottom: false }); // dark spandrel panel
    B.quad(upGlass, P3(Eg, u0, WIN_BOT, 0), P3(Eg, u1, WIN_BOT, 0), P3(Eg, u1, WIN_TOP, 0), P3(Eg, u0, WIN_TOP, 0), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]);
    const fr = P('#1f2123');
    K.pbox(B, fr, Eg, u0, u1, WIN_BOT, WIN_BOT + 0.07, 0, 0.08, { ends: false });
    K.pbox(B, fr, Eg, u0, u1, WIN_TOP - 0.07, WIN_TOP, 0, 0.08, { ends: false });
    K.pbox(B, fr, Eg, u0, u1, WIN_BOT + 0.52, WIN_BOT + 0.58, 0, 0.07, { ends: false });                  // transom
    for (let i = 0; i <= 3; i++) { const u = u0 + (u1 - u0) * i / 3; K.pbox(B, fr, Eg, u - 0.04, u + 0.04, WIN_BOT, WIN_TOP, 0, 0.08, { top: false, bottom: false }); }
    // sill / reveal floor
    B.boxE(tcM, E, u0, u1, WIN_BOT - 0.05, WIN_BOT, REC, -0.02, { bottom: false, ends: false });
  };
  const signBoard = (E, u0, u1, s, glow = true) => {
    const Eg = shift(E, REC);
    if (typeof s === 'string') {
      const r = logoSign(K, s);
      const bg = { panera: '#3f4230', bofa: '#f7f7f7', dunkin: '#f6f4f6', offcampus: '#1e2a6e', playa: '#2b9fd8', dqb: '#f5f5f2', jefe: '#f1eddc', omi: '#101010', ups: '#2c86c9' }[s];
      K.pbox(B, P(bg), Eg, u0, u1, SHOP_TOP + 0.04, BAND_TOP, 0, 0.14, {});
      const maxW = (u1 - u0) * 0.96, hh = Math.min(0.76, maxW / r.aspect);
      K.signAt(B, r, Eg, (u0 + u1) / 2, SHOP_TOP + 0.04 + (BAND_TOP - SHOP_TOP - 0.04 - hh) / 2, hh, 0.145, glow);
    } else {
      K.pbox(B, P(s.bg), Eg, u0, u1, SHOP_TOP + 0.04, BAND_TOP, 0, 0.14, {});
      const r = K.sign(s.text, { font: s.font || F_SANS, fg: s.fg, bg: s.bg, h: 96, pad: 18, sub: s.sub, subFont: 'bold 30px Helvetica, Arial, sans-serif', border: s.border });
      const maxW = (u1 - u0) * (s.logo ? 0.78 : 0.92), hh = Math.min(s.sub ? 0.74 : 0.7, maxW / r.aspect);
      const uc = (u0 + u1) / 2 - (s.logo ? 0.25 : 0);
      K.signAt(B, r, Eg, uc, SHOP_TOP + 0.04 + (BAND_TOP - SHOP_TOP - 0.04 - hh) / 2, hh, 0.145, glow);
      if (s.logo) { const w = hh * r.aspect; K.pbox(B, P(s.logo), Eg, uc + w / 2 + 0.05, uc + w / 2 + 0.33, SHOP_TOP + 0.3, SHOP_TOP + 0.62, 0.14, 0.17, {}, 'paintGlow'); }
    }
  };
  const archBay = (E, u0, u1, text) => {
    const Eg = shift(E, REC + 0.01), w = u1 - u0, uc = (u0 + u1) / 2, r = w / 2, ySpring = 5.55;
    // terra cotta infill around the arch above the spring line + archivolt
    const seg = 10;
    for (let i = 0; i < seg; i++) {
      const a0 = Math.PI * i / seg, a1 = Math.PI * (i + 1) / seg;
      const x0 = uc + Math.cos(a0) * r, x1 = uc + Math.cos(a1) * r, yA = ySpring + Math.sin(a0) * r, yB = ySpring + Math.sin(a1) * r;
      // spandrel infill between arc and the frieze
      B.quad(tcM, P3(E, x0, yA, -0.36 + 0.3), P3(E, x1, yB, -0.36 + 0.3), P3(E, x1, WIN_TOP, -0.36 + 0.3), P3(E, x0, WIN_TOP, -0.36 + 0.3), [x0, yA], [x1, yB], [x1, WIN_TOP], [x0, WIN_TOP], [E.nx, 0, E.nz]);
      // soffit of the arch (reveal)
      B.quad(tcM, P3(E, x0, yA, REC - 0.05), P3(E, x1, yB, REC - 0.05), P3(E, x1, yB, -0.06), P3(E, x0, yA, -0.06), [0, 0], [1, 0], [1, 1], [0, 1], [-(Math.cos((a0 + a1) / 2)) * E.tx, -1, -(Math.cos((a0 + a1) / 2)) * E.tz]);
      // archivolt moulding
      const ro = r + 0.22;
      const xo0 = uc + Math.cos(a0) * ro, xo1 = uc + Math.cos(a1) * ro, yo0 = ySpring + Math.sin(a0) * ro, yo1 = ySpring + Math.sin(a1) * ro;
      K.pq(B, P('#cbc1aa'), P3(E, x0, yA, -0.03), P3(E, x1, yB, -0.03), P3(E, xo1, Math.min(yo1, WIN_TOP), -0.03), P3(E, xo0, Math.min(yo0, WIN_TOP), -0.03), [E.nx, 0, E.nz]);
      // glazing in the arch head
      B.tri('shopGlass', P3(Eg, uc, ySpring, 0), P3(Eg, x0, yA, 0), P3(Eg, x1, yB, 0), [uc, ySpring], [x0, yA], [x1, yB], [E.nx, 0, E.nz]);
    }
    K.pbox(B, P('#cbc1aa'), E, uc - 0.16, uc + 0.16, ySpring + r - 0.1, ySpring + r + 0.35, -0.06, 0.02, {}); // keystone
    // tall glazed opening (lobby) with transom bar and recessed doors
    B.quad('shopGlass', P3(Eg, u0, Y0, 0), P3(Eg, u1, Y0, 0), P3(Eg, u1, ySpring, 0), P3(Eg, u0, ySpring, 0), [u0, Y0], [u1, Y0], [u1, ySpring], [u0, ySpring], [E.nx, 0, E.nz]);
    const fr = P('#1c1c1c');
    for (const y of [2.55, 4.85, ySpring]) K.pbox(B, fr, Eg, u0, u1, y - 0.05, y + 0.05, 0, 0.08, { ends: false });
    for (const u of [u0, uc - 0.02, u1 - 0.08]) K.pbox(B, fr, Eg, u, u + 0.08, Y0, ySpring, 0, 0.08, { top: false, bottom: false });
    K.pbox(B, fr, Eg, u0 + 0.35, u1 - 0.35, Y0, 2.5, -0.6, -0.55, {}); // inner vestibule doors
    if (text) {
      const rt = K.sign(text[0], { font: 'bold 34px Georgia, serif', fg: '#f2f2ee', h: 72, pad: 10, sub: text[1], subFont: 'bold 30px Helvetica, Arial, sans-serif' });
      K.signAt(B, rt, Eg, uc, 2.75, Math.min(0.45, (w - 0.3) / rt.aspect), 0.09, true);
    }
    // goose-neck globe lamps on the arch piers
    for (const uu of [u0 - 0.55, u1 + 0.55]) {
      K.pbox(B, P('#2a2a2a'), E, uu - 0.03, uu + 0.03, 4.0, 4.05, 0, 0.45, {});
      K.pbox(B, P('#f4ecd4'), E, uu - 0.11, uu + 0.11, 3.72, 3.98, 0.3, 0.52, {}, 'paintGlow');
    }
  };
  const decorate = (E, u0, u1, s) => {
    const Eg = shift(E, REC);
    if (s.listings) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const ua = u0 + 0.25 + i * 0.36, yb = Y0 + s.bulk + 0.25 + j * 0.5;
      K.pbox(B, P('#f2f2ef'), Eg, ua, ua + 0.28, yb, yb + 0.38, 0.03, 0.04, {}, 'paintGlow');
    }
    if (s.stripe) K.pbox(B, P(s.stripe), Eg, u0 + 0.1, u1 - 0.1, Y0 + s.bulk + 0.02, Y0 + s.bulk + 0.2, 0.03, 0.05, {});
    if (s.neon) { const r = K.sign(s.neon, { font: 'bold 54px Arial', fg: s.neon === 'OPEN' ? '#ff3b30' : '#ff5a8a', bg: '#140708', h: 72, pad: 14 }); K.signAt(B, r, Eg, u0 + (u1 - u0) * 0.62, Y0 + s.bulk + 0.7, 0.24, 0.05, true); }
    if (s.atm) { K.pbox(B, P('#5d6770'), Eg, u0 + 0.5, u0 + 1.3, Y0 + 0.9, Y0 + 2.2, 0.03, 0.06, {}); K.pbox(B, P('#7fb8e6'), Eg, u0 + 0.62, u0 + 1.18, Y0 + 1.55, Y0 + 1.95, 0.06, 0.07, {}, 'paintGlow'); }
  };

  // Huntington face
  const labelsDone = new Set();
  for (let i = 0; i < PIERS_H.length; i++) {
    const [p0, p1] = PIERS_H[i];
    pier(EH, p0, p1, { corner: i === 0 || i === PIERS_H.length - 1 });
    if (i === PIERS_H.length - 1) break;
    const u0 = p1, u1 = PIERS_H[i + 1][0], s = SHOPS_H[i];
    if (s.arch) { archBay(EH, u0, u1, s.text); continue; }
    upperBay(EH, u0, u1);
    const Eg = shift(EH, REC);
    storefront(K, B, Eg, u0, u1, {
      d: 0, y0: Y0, h: SHOP_TOP - Y0, bulkhead: s.bulk, frame: s.frame || (s.dark ? '#141414' : '#1d1d1d'), mull: s.dark ? 0.95 : 1.8,
      doors: s.doors, hours: !!s.hours, transom: s.dark ? true : false,
    });
    if (s.sign) signBoard(EH, u0, u1, s.sign);
    else K.pbox(B, P(s.awning ? '#2f4f47' : '#232527'), Eg, u0, u1, SHOP_TOP + 0.04, BAND_TOP, 0, 0.1, {}); // plain band behind awnings / unsigned
    if (s.awning) paneraAwning(EH, u0, u1);
    decorate(EH, u0, u1, s);
    if (s.label && s.name && !labelsDone.has(s.name)) {
      labelsDone.add(s.name);
      const [x, z] = along(EH, (u0 + u1) / 2, 2.0);
      ctx.labels.add({ name: s.name, zh: s.zh, kind: 'shop', x, z });
    }
  }
  frameRun(EH, 0, EH.L, SHOPS_H.map((s, i) => (s.arch ? [PIERS_H[i][1], PIERS_H[i + 1][0]] : null)).filter(Boolean));

  function paneraAwning(E, u0, u1) {
    const Ea = shift(E, REC);
    awning(K, B, Ea, u0 + 0.02, u1 - 0.02, { y: SHOP_TOP - 0.05, h: 0.85, depth: 0.8, color: '#2f4f47', type: 'shed', valance: 0.5 });
    const r = logoSign(K, 'paneraValance');
    const w = u1 - u0 - 0.1, hh = Math.min(0.46, w / r.aspect);
    // stretch the frieze along the valance: place several copies
    const n = Math.max(1, Math.round(w / (hh * r.aspect)));
    for (let k = 0; k < n; k++) K.signAt(B, r, Ea, u0 + 0.05 + (k + 0.5) * w / n, SHOP_TOP - 0.03, Math.min(hh, (w / n) / r.aspect), 0.81, false);
  }

  // Gainsborough face: 7 bays (pitch ~4.66 m); the three nearest Huntington are Panera (sign + 2 floral awnings).
  // The four rear bays were only seen obliquely / hidden: modelled as plain unsigned storefront glazing.
  {
    const L = EG.L, pw = 0.65, cwid = 0.85, nB = 7, bw = (L - 2 * cwid - (nB - 1) * pw) / nB;
    let u = 0;
    pier(EG, 0, cwid, { corner: true }); u = cwid;
    for (let j = 0; j < nB; j++) {
      const u0 = u, u1 = u0 + bw;
      upperBay(EG, u0, u1);
      const Eg = shift(EG, REC), pan = j >= nB - 3;
      storefront(K, B, Eg, u0, u1, { d: 0, y0: Y0, h: SHOP_TOP - Y0, bulkhead: 0.5, frame: '#1d1d1d', mull: 1.8, transom: false, doors: j === nB - 1 ? [{ u: 1.0, w: 0.95, h: 2.3 }] : [] });
      if (j === nB - 1) signBoard(EG, u0, u1, 'panera');
      else K.pbox(B, P(pan ? '#2f4f47' : '#232527'), Eg, u0, u1, SHOP_TOP + 0.04, BAND_TOP, 0, 0.1, {});
      if (pan && j !== nB - 1) paneraAwning(EG, u0, u1);
      u = u1;
      if (j < nB - 1) { pier(EG, u, u + pw); u += pw; }
    }
    pier(EG, L - cwid, L, { corner: true });
    frameRun(EG, 0, L);
  }

  // ---------------------------------------------------------------- basement stair wells (railings) in front of the Huntington face
  const rail = P('#1b1c1e'), well = P('#151515'), step = P('#55524c');
  for (const [w0, w1] of WELLS_H) {
    const D = 1.25;
    K.pbox(B, well, EH, w0, w1, Y0 + 0.005, Y0 + 0.012, 0.0, D, { ends: false });
    for (let k = 1; k < 5; k++) K.pbox(B, step, EH, w0 + 0.1, w1 - 0.1, Y0 + 0.013, Y0 + 0.016, D * k / 5 - 0.03, D * k / 5, { ends: false });
    K.pbox(B, rail, EH, w0, w1, Y0 + 1.0, Y0 + 1.05, D - 0.03, D + 0.03, {});
    K.pbox(B, rail, EH, w0, w1, Y0 + 0.12, Y0 + 0.16, D - 0.02, D + 0.02, {});
    for (const ue of [w0, w1]) K.pbox(B, rail, EH, ue - 0.025, ue + 0.025, Y0 + 1.0, Y0 + 1.05, 0.0, D, {});
    for (let u = w0; u <= w1 + 1e-3; u += 0.14) K.pbox(B, rail, EH, u - 0.012, u + 0.012, Y0, Y0 + 1.0, D - 0.012, D + 0.012, { top: false, bottom: false });
    for (const ue of [w0, w1]) for (let dd = 0.14; dd < D; dd += 0.14) K.pbox(B, rail, EH, ue - 0.012, ue + 0.012, Y0, Y0 + 1.0, dd - 0.012, dd + 0.012, { top: false, bottom: false });
    const [x, z] = along(EH, (w0 + w1) / 2, D / 2);
    ctx.colliders.addBox(x, z, w1 - w0, D, yawE, 0, Y0 + 1.05);
  }

  // swap the kit's dark shopGlass for the brighter private interior (same single draw call)
  K.addMaterial('hunt263ShopGlass', interiorGlass(THREE), { night: 1.0, shadow: false });
  for (const a of B.groups.values()) if (a.mat === 'shopGlass') a.mat = 'hunt263ShopGlass';
  K.flush(B, SLUG, { maxDraws: 12, maxTris: 60000 });

  // ---------------------------------------------------------------- colliders, label
  K.collide(poly, 0, ROOF);
  const [tx, tz] = along(EH, 42, 6.5);
  K.label({ name: '271 Huntington', zh: '亨廷顿大道271号（商铺楼）', poly, x: (EH.ax + EH.bx) / 2, z: (EH.az + EH.bz) / 2, kind: 'area', priority: 1,
    teleport: { x: tx, z: tz, yaw: Math.atan2(EH.nx, EH.nz) } });
}
