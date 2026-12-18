// Symphony Plaza West, 333 Massachusetts Ave (south corner of Mass Ave x Huntington Ave, SE of Symphony Hall).
// 1970s painted-concrete residential slab, ground storey + 16 residential floors, BPDA roof ~52.5 m with an elevator /
// mechanical penthouse (57.5 m) and small roof boxes. Plan = two offset slabs: NW wing pushed out to the SW (rear alley),
// SE wing pushed out 7.3 m toward Mass Ave; the re-entrant notch on Mass Ave holds the main lobby.
// Facades: cream painted concrete, punched aluminium window units (narrow | wide | narrow) mostly in PAIRS inside a
// light raised surround; Mass Ave SE wing 4 pairs/floor, NW wing pair | single | pair; SE end one pair + recessed slot
// with small windows; NW end small-window column + single-unit column. Ground storey sits on a ~1.2 m terrace behind a
// concrete retaining wall with railing; SE wing ground storey is a recessed colonnade under the slab overhang.
// Ground-floor storefront openings are shells only (dressing/signs belong to the shop block symphony-plaza-west-shops).
// Research: research/buildings/symphony-plaza-west/ (spec.json, spec.md, compare-*.png).
import { eastKit, edgeFrame, P3, cw, yawTo, holedWall, cellUV } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'Symphony Plaza West (333 Mass Ave)', zh: '交响广场西楼', region: 'east',
  sources: [
    'mapillary:2220318688867593', 'mapillary:719520170228635', 'mapillary:1128758986469705', 'mapillary:2229929877216046',
    'mapillary:1277924330272654', 'mapillary:1823808235411123', 'mapillary:1297031332568879', 'mapillary:1428062092270615',
    'mapillary:246345770605548', 'mapillary:2330406781131664', 'mapillary:4591029281144564', 'mapillary:1494803756114083',
    'bpda:BOS-JN1C8-ZUUQQ-OLSTM',
  ],
};
export const replaces = ['w181035322'];

// ---- measured layout (metres above street grade y=0; see spec.md) ----
const TERR = 1.4;          // ground-storey / terrace floor level
const F1 = 5.7;            // first residential floor level
const FH = 3.05;           // residential floor-to-floor
const NF = 15;             // residential floors
const TOP = 52.5;          // parapet top (BPDA 52-53)
const ROOF = 52.15;        // roof membrane inside parapet
const WIN = { sill: 0.85, head: 2.3, unit: 2.4, gap: 0.22 }; // window unit (narrow|wide|narrow)
const SMALL = { w: 0.7, sill: 1.2, head: 2.15 };

const FALLBACK = [[361.0, -291.5], [355.3, -285.3], [355.7, -284.9], [354.3, -283.5], [353.6, -284.1], [350.0, -280.1], [351.7, -278.6], [349.6, -276.3], [368.6, -258.8], [373.7, -264.4], [392.0, -247.6], [397.8, -254.0], [396.9, -254.8], [401.9, -260.2], [400.3, -261.7], [402.1, -263.6], [381.9, -282.2], [377.0, -276.8]];

/** window unit atlas: 4x4 cells, each a white-framed narrow|wide|narrow unit, sky-reflecting glass, some blinds;
 *  emissive: warm interiors for ~45 % of cells at night. */
function unitTex(seed) {
  const R = rng(seed);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ lit: R() < 0.45, blind: R() * 0.6, blindW: R() < 0.5, tint: 0.85 + R() * 0.3, open: R() < 0.2 });
  const draw = (night) => (g, w, h) => {
    const cwid = w / 4, ch = h / 4;
    for (let i = 0; i < 16; i++) {
      const c = cells[i], x0 = (i % 4) * cwid, y0 = Math.floor(i / 4) * ch;
      g.fillStyle = night ? '#000' : '#e2e2dc'; g.fillRect(x0, y0, cwid, ch); // frame
      const f = 5, panes = [[0, 0.22], [0.22, 0.78], [0.78, 1]];
      panes.forEach(([a, b], k) => {
        const px = x0 + f + (cwid - 2 * f) * a + 2, pw = (cwid - 2 * f) * (b - a) - 4, py = y0 + f, ph = ch - 2 * f;
        if (night) {
          g.fillStyle = c.lit ? `rgb(${(240 * c.tint) | 0},${(200 * c.tint) | 0},${(140 * c.tint) | 0})` : '#05070a';
          g.fillRect(px, py, pw, ph);
          if (c.lit && c.blind > 0.1) { g.fillStyle = 'rgba(120,80,40,0.55)'; g.fillRect(px, py, pw, ph * c.blind); }
        } else {
          const gr = g.createLinearGradient(px, py, px + pw * 0.4, py + ph);
          gr.addColorStop(0, `rgb(${(150 * c.tint) | 0},${(182 * c.tint) | 0},${(212 * c.tint) | 0})`);
          gr.addColorStop(0.55, `rgb(${(92 * c.tint) | 0},${(122 * c.tint) | 0},${(150 * c.tint) | 0})`);
          gr.addColorStop(1, `rgb(${(58 * c.tint) | 0},${(72 * c.tint) | 0},${(86 * c.tint) | 0})`);
          g.fillStyle = gr; g.fillRect(px, py, pw, ph);
          if (c.blind > 0.12) { g.fillStyle = c.blindW ? 'rgba(232,228,214,0.92)' : 'rgba(200,190,168,0.9)'; g.fillRect(px, py, pw, ph * c.blind * (k === 1 ? 1 : 0.8)); }
          if (c.open && k !== 1) { g.fillStyle = 'rgba(20,24,28,0.7)'; g.fillRect(px, py + ph * 0.5, pw, ph * 0.5); }
        }
      });
      if (!night) { g.fillStyle = '#e2e2dc'; g.fillRect(x0 + f, y0 + ch * 0.52, (cwid - 2 * f) * 0.22, 3); g.fillRect(x0 + f + (cwid - 2 * f) * 0.78, y0 + ch * 0.52, (cwid - 2 * f) * 0.22, 3); }
    }
  };
  return { map: canvasTexture(512, 512, draw(false)), emissive: canvasTexture(256, 256, draw(true)) };
}
/** storefront / lobby glass, tile 3.6 x 3.4 m: grey interior with ceiling lights + sky reflection; warm at night */
function shopTex(seed) {
  const R = rng(seed);
  const items = [];
  for (let i = 0; i < 22; i++) items.push([R(), 0.45 + R() * 0.5, 0.04 + R() * 0.14, 0.05 + R() * 0.25, R()]);
  const draw = (night) => (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, night ? '#c9a878' : '#6d747a'); bg.addColorStop(0.3, night ? '#a88a62' : '#59606a'); bg.addColorStop(1, night ? '#6e5a40' : '#3e4247');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = night ? '#fff4dc' : '#c8ccc8';
    for (let k = 0; k < 4; k++) g.fillRect(w * (0.1 + k * 0.24), h * 0.06, w * 0.12, h * 0.02); // ceiling lights
    for (const [x, y, ww, hh, c] of items) { g.fillStyle = night ? `rgba(80,55,30,${0.3 + c * 0.4})` : `rgba(${60 + c * 90 | 0},${55 + c * 70 | 0},${50 + c * 50 | 0},0.6)`; g.fillRect(x * w, y * h, ww * w, hh * h); }
    if (!night) { const gr = g.createLinearGradient(0, 0, w * 0.7, h); gr.addColorStop(0, 'rgba(200,218,232,0.55)'); gr.addColorStop(0.5, 'rgba(160,180,198,0.25)'); gr.addColorStop(1, 'rgba(120,130,140,0.1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  };
  const rep = { repeat: [1 / 3.6, 1 / 3.4] };
  return { map: canvasTexture(256, 256, draw(false), rep), emissive: canvasTexture(128, 128, draw(true), rep) };
}

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = ctx.THREE;
  if (!K.M.spwGlass) {
    const t = unitTex(3331);
    const sh = shopTex(3332);
    K.addMaterial('spwShop', new THREE.MeshStandardMaterial({ map: sh.map, emissive: 0xffffff, emissiveMap: sh.emissive, emissiveIntensity: 0, roughness: 0.1, metalness: 0.15 }), { night: 1.0, shadow: false });
    K.addMaterial('spwGlass', new THREE.MeshStandardMaterial({ map: t.map, emissive: 0xffffff, emissiveMap: t.emissive, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 }), { night: 0.9, shadow: false });
  }
  const WALL = K.mat('stucco', '#dcc9ad');
  const TRIM = K.mat('plain', '#e7e1d2');
  const CONC = K.mat('concrete', '#9c968c');
  const GL = 'spwGlass', SHOP = 'spwShop';
  const FASCIA = K.paint('#3f362e'), MULL = K.paint('#2c2d2f'), RAIL = K.paint('#3a3c3e'), ALU = K.paint('#b9bbb8');
  const SPAN = K.paint('#7f9fb4'), DOOR = K.paint('#262829'), CAP = K.paint('#cfc8b8'), VENT = K.paint('#a7a8a5');

  const osm = K.osm('w181035322');
  const poly = cw(osm ? osm.p : FALLBACK);
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.4;
  let cellN = 0;
  const cell = () => (cellN++ * 7 + 3) % 16;

  // ---------------------------------------------------------------- per-edge layouts (keyed by start point a)
  // groups: {u, n: units (1|2)}  small: [u]  ground: 'shop' | 'colonnade' | 'lobby' | 'plain' | 'shopEnd'
  const L = (a, cfg) => ({ a, ...cfg });
  const pairs4 = (len, m = 0.9) => {
    const g = 2 * WIN.unit + WIN.gap, gap = (len - 4 * g - 2 * m) / 3;
    return [0, 1, 2, 3].map((k) => ({ u: m + g / 2 + k * (g + gap), n: 2 }));
  };
  const LAYOUT = [
    L([361.0, -291.5], { name: 'nwEnd', small: [1.15], ground: 'shopEnd' }),
    L([353.6, -284.1], { name: 'nwEndMid', groups: [{ u: 2.7, n: 1, span: true }], ground: 'shopEnd' }),
    L([349.6, -276.3], { name: 'rearNW', groups: pairs4(25.83), ground: 'plain' }),
    L([368.6, -258.8], { name: 'rearNotch', small: [1.0], ground: 'plain' }),
    L([373.7, -264.4], { name: 'rearSE', groups: pairs4(24.84), ground: 'plain' }),
    L([392.0, -247.6], { name: 'seEnd', groups: [{ u: 4.32, n: 2 }], ground: 'plainWin' }),
    L([397.8, -254.0], { name: 'seSlot', small: [0.6], ground: 'plain' }),
    L([396.9, -254.8], { name: 'seEnd2', ground: 'colonnadeEnd' }),
    L([402.1, -263.6], { name: 'massSE', groups: pairs4(27.46), ground: 'colonnade' }),
    L([381.9, -282.2], { name: 'notch', small: [6.45], ground: 'lobby' }),
    L([377.0, -276.8], { name: 'massNW', groups: [{ u: 4.67, n: 2 }, { u: 10.87, n: 1 }, { u: 17.07, n: 2 }], ground: 'shop' }),
  ];
  const edges = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const E = edgeFrame(a, b);
    if (E.L < 0.05) continue;
    edges.push({ E, cfg: LAYOUT.find((c) => near(c.a, a)) || { name: 'jog' } });
  }
  const byName = Object.fromEntries(edges.map((e) => [e.cfg.name, e.E]));

  // ---------------------------------------------------------------- upper floors
  for (const { E, cfg } of edges) {
    const holes = [];
    for (let f = 0; f < NF; f++) {
      const y = F1 + f * FH;
      for (const g of cfg.groups || []) {
        const W = g.n * WIN.unit + (g.n - 1) * WIN.gap, u0 = g.u - W / 2;
        const ya = y + WIN.sill, yb = y + WIN.head;
        for (let k = 0; k < g.n; k++) {
          const ua = u0 + k * (WIN.unit + WIN.gap);
          holes.push({ u0: ua, u1: ua + WIN.unit, y0: ya, y1: yb, glass: GL, cell: cell() });
        }
        // raised light surround around the group + divider between the units
        const s = 0.13, d = 0.06;
        B.boxE(TRIM, E, u0 - s, u0, ya - s, yb + s, 0, d, { bottom: true });
        B.boxE(TRIM, E, u0 + W, u0 + W + s, ya - s, yb + s, 0, d, { bottom: true });
        B.boxE(TRIM, E, u0, u0 + W, yb, yb + s, 0, d, { ends: false, bottom: false });
        B.boxE(TRIM, E, u0 - 0.05 - s, u0 + W + s + 0.05, ya - s - 0.04, ya, 0, d + 0.04, {});
        for (let k = 1; k < g.n; k++) { const uu = u0 + k * (WIN.unit + WIN.gap) - WIN.gap; B.boxE(TRIM, E, uu, uu + WIN.gap, ya, yb, 0, d * 0.6, { top: false, bottom: false }); }
        if (g.span) K.pbox(B, SPAN, E, u0, u0 + W, y + 0.08, ya - s - 0.06, -0.04, 0.02, { ends: false, top: false, bottom: false });
      }
      for (const u of cfg.small || []) {
        if (u + SMALL.w / 2 > E.L) continue;
        holes.push({ u0: u - SMALL.w / 2, u1: u + SMALL.w / 2, y0: y + SMALL.sill, y1: y + SMALL.head, glass: GL, cell: cell() });
      }
    }
    holedWall(B, WALL, E, 0, F1 - 0.4, TOP - 0.18, holes, { reveal: 0.12, revealMat: TRIM });
    // parapet coping (slight cap band seen in the photos)
    B.boxE(TRIM, E, -0.04, E.L + 0.04, TOP - 0.18, TOP, -0.3, 0.05, { ends: false });
    B.boxE(TRIM, E, -0.02, E.L + 0.02, TOP - 0.75, TOP - 0.62, 0, 0.03, { ends: false, bottom: false }); // top band
    // inner face of the parapet
    B.quad(WALL, P3(E, E.L, ROOF, -0.3), P3(E, 0, ROOF, -0.3), P3(E, 0, TOP - 0.18, -0.3), P3(E, E.L, TOP - 0.18, -0.3), [0, 0], [E.L, 0], [E.L, 0.3], [0, 0.3], [-E.nx, 0, -E.nz]);
  }

  // ---------------------------------------------------------------- ground storey
  const slabBand = (E, u0, u1) => B.boxE(WALL, E, u0, u1, F1 - 0.4, F1 - 0.4 + 0.02, 0, 0.01, { ends: false }); // (seam)
  const storefront = (E, u0, u1, d, y0, y1, bay = 1.6) => {
    B.quad(SHOP, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [u0, y0], [u1, y0], [u1, y1], [u0, y1], [E.nx, 0, E.nz]);
    const n = Math.max(1, Math.round((u1 - u0) / bay));
    for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; K.pbox(B, MULL, E, u - 0.04, u + 0.04, y0, y1, d, d + 0.08, { bottom: false }); }
    K.pbox(B, MULL, E, u0, u1, y0, y0 + 0.12, d, d + 0.1, { ends: false });
    K.pbox(B, MULL, E, u0, u1, y1 - 0.08, y1, d, d + 0.1, { ends: false });
    K.pbox(B, MULL, E, u0, u1, y0 + 2.45, y0 + 2.52, d, d + 0.08, { ends: false });
  };
  const railing = (E, u0, u1, d, y) => {
    K.pbox(B, RAIL, E, u0, u1, y + 1.0, y + 1.06, d - 0.03, d + 0.03, { ends: false });
    K.pbox(B, RAIL, E, u0, u1, y + 0.12, y + 0.16, d - 0.02, d + 0.02, { ends: false });
    for (let u = u0; u <= u1 + 1e-3; u += 1.5) K.pbox(B, RAIL, E, u - 0.03, u + 0.03, y, y + 1.0, d - 0.03, d + 0.03, { top: false, bottom: false });
    for (let u = u0 + 0.12; u < u1; u += 0.12) K.pbox(B, RAIL, E, u - 0.008, u + 0.008, y + 0.16, y + 1.0, d - 0.008, d + 0.008, { top: false, bottom: false, ends: false });
  };
  for (const { E, cfg } of edges) {
    const g = cfg.ground || 'plain', Lx = E.L;
    if (g === 'colonnade' || g === 'colonnadeEnd') {
      // Mass Ave SE wing: slab overhang, square columns on the face line, terrace + railing, recessed storefront line
      const R0 = -2.4, soff = F1 - 0.4;
      B.boxE(WALL, E, 0, Lx, soff, F1 - 0.4 + 0.001, R0, 0, { top: false, ends: false }); // soffit (bottom face)
      B.boxE(CONC, E, 0, Lx, 0, TERR, R0, -0.05, { bottom: false, ends: false });          // terrace slab
      const cols = g === 'colonnade' ? [0.35, 7.24, 13.73, 20.21, Lx - 0.35] : [Lx - 0.35];
      for (const u of cols) B.boxE(WALL, E, u - 0.35, u + 0.35, 0, soff, -0.7, 0, { top: false, bottom: false });
      if (g === 'colonnade') {
        storefront(E, 0.2, 17.4, R0, TERR, 4.6, 1.75);
        storefront(E, 17.4, Lx - 0.2, R0, TERR, 4.6, 1.75); // (lobby-side shop)
        B.quad(WALL, P3(E, 0, 4.6, R0), P3(E, Lx, 4.6, R0), P3(E, Lx, soff, R0), P3(E, 0, soff, R0), [0, 4.6], [Lx, 4.6], [Lx, soff], [0, soff], [E.nx, 0, E.nz]);
        railing(E, 0.7, Lx - 0.7, -0.35, TERR);
        // building name letters on the wall band above the colonnade, near the lobby end
        const t1 = K.sign('SYMPHONY PLAZA WEST', { font: '600 64px Helvetica, Arial, sans-serif', fg: '#3a3229', h: 80, pad: 8, letterSpacing: 6 });
        const t2 = K.sign('333', { font: '600 64px Helvetica, Arial, sans-serif', fg: '#3a3229', h: 80, pad: 8, letterSpacing: 6 });
        K.signAt(B, t1, E, 22.4, F1 - 0.25, 0.42, 0.03);
        K.signAt(B, t2, E, 25.6, F1 + 0.25, 0.42, 0.03);
      } else {
        B.quad(WALL, P3(E, 0, 0, R0), P3(E, Lx, 0, R0), P3(E, Lx, soff, R0), P3(E, 0, soff, R0), [0, 0], [Lx, 0], [Lx, soff], [0, soff], [E.nx, 0, E.nz]);
        storefront(E, 0.8, Lx - 1.2, R0 - 0.01, TERR, 4.2, 1.6);
      }
      slabBand(E, 0, Lx);
    } else if (g === 'shop' || g === 'shopEnd') {
      // NW wing: storefront shells at the face line, dark fascia band (shop block dresses it), terrace in front
      const d = -0.3;
      B.boxE(CONC, E, 0, Lx, 0, TERR, d, 0, { bottom: false, ends: false });
      B.boxE(WALL, E, 0, 0.45, TERR, F1 - 0.4, d, 0, { top: false, bottom: false });
      B.boxE(WALL, E, Lx - 0.45, Lx, TERR, F1 - 0.4, d, 0, { top: false, bottom: false });
      storefront(E, 0.45, Lx - 0.45, d, TERR, 4.55, 1.8);
      K.pbox(B, FASCIA, E, 0, Lx, 4.55, F1 - 0.4, -0.02, 0.06, { ends: true });
      B.quad(WALL, P3(E, 0, 4.55, d), P3(E, Lx, 4.55, d), P3(E, Lx, 4.55, 0), P3(E, 0, 4.55, 0), [0, 0], [Lx, 0], [Lx, 1], [0, 1], [0, -1, 0]);
    } else if (g === 'lobby') {
      // main entrance in the Mass Ave notch: tall glazed lobby, lit interior, doors
      const d = -0.6, u0 = 0.7, u1 = Lx - 0.5;
      B.boxE(CONC, E, 0, Lx, 0, TERR, 0, 0.02, { bottom: false, ends: false });
      B.quad(WALL, P3(E, 0, TERR, 0), P3(E, u0, TERR, 0), P3(E, u0, F1 - 0.4, 0), P3(E, 0, F1 - 0.4, 0), [0, 0], [u0, 0], [u0, 4], [0, 4], [E.nx, 0, E.nz]);
      B.quad(WALL, P3(E, u1, TERR, 0), P3(E, Lx, TERR, 0), P3(E, Lx, F1 - 0.4, 0), P3(E, u1, F1 - 0.4, 0), [0, 0], [1, 0], [1, 4], [0, 4], [E.nx, 0, E.nz]);
      B.quad(WALL, P3(E, u0, 4.5, 0), P3(E, u1, 4.5, 0), P3(E, u1, F1 - 0.4, 0), P3(E, u0, F1 - 0.4, 0), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]);
      B.boxE(TRIM, E, u0, u1, 4.5, 4.5 + 0.001, d, 0, { top: false, ends: false }); // lobby soffit
      B.quad(TRIM, P3(E, u0, TERR, d), P3(E, u0, TERR, 0), P3(E, u0, 4.5, 0), P3(E, u0, 4.5, d), [0, 0], [1, 0], [1, 1], [0, 1], [E.tx, 0, E.tz]);
      B.quad(TRIM, P3(E, u1, TERR, 0), P3(E, u1, TERR, d), P3(E, u1, 4.5, d), P3(E, u1, 4.5, 0), [0, 0], [1, 0], [1, 1], [0, 1], [-E.tx, 0, -E.tz]);
      storefront(E, u0, u1, d, TERR, 4.5, 1.2);
      const dc = (u0 + u1) / 2 + 0.8;
      K.pbox(B, DOOR, E, dc - 1.0, dc + 1.0, TERR, TERR + 2.3, d + 0.02, d + 0.1, { bottom: false }); // door frame band
      B.quad(SHOP, P3(E, dc - 0.92, TERR + 0.05, d + 0.11), P3(E, dc + 0.92, TERR + 0.05, d + 0.11), P3(E, dc + 0.92, TERR + 2.22, d + 0.11), P3(E, dc - 0.92, TERR + 2.22, d + 0.11), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]);
      K.pbox(B, DOOR, E, dc - 0.03, dc + 0.03, TERR, TERR + 2.25, d + 0.1, d + 0.14);
      for (const s of [-1, 1]) K.pbox(B, ALU, E, dc + s * 0.25 - 0.015, dc + s * 0.25 + 0.015, TERR + 0.9, TERR + 1.2, d + 0.14, d + 0.2); // pulls
    } else {
      // plain ground storey (rear / ends): wall with a few service windows / doors
      B.boxE(CONC, E, 0, Lx, 0, TERR, 0, 0.03, { bottom: false, ends: false, top: false });
      const holes = [];
      if (g === 'plainWin' || (cfg.groups && Lx > 15)) {
        const us = g === 'plainWin' ? [Lx / 2] : (cfg.groups || []).map((q) => q.u);
        for (const u of us) holes.push({ u0: u - 1.4, u1: u + 1.4, y0: 2.2, y1: 4.2, glass: GL, cell: cell() });
      }
      if (cfg.name === 'rearNW') holes.push({ u0: 12.0, u1: 13.8, y0: TERR, y1: TERR + 2.3, glass: SHOP, cell: -1 });
      if (cfg.name === 'rearSE') holes.push({ u0: 8.0, u1: 11.0, y0: 0.15, y1: 3.2, glass: SHOP, cell: -1 });
      holedWall(B, WALL, E, 0, TERR, F1 - 0.4, holes.filter((h) => h.y0 >= TERR), { reveal: 0.12, revealMat: TRIM });
      if (cfg.name === 'rearSE') { // service / loading door from the alley
        const h = holes[holes.length - 1];
        K.pbox(B, VENT, E, h.u0, h.u1, 0.15, 3.2, -0.12, -0.08);
        for (let y = 0.4; y < 3.2; y += 0.2) K.pbox(B, ALU, E, h.u0, h.u1, y, y + 0.03, -0.08, -0.06, { ends: false });
      }
    }
  }
  // terrace + retaining wall + railing + stair in front of the NW wing (Mass Ave) and the lobby notch
  {
    const E = byName.massNW, N = byName.notch;
    if (E && N) {
      // terrace strip d 0..3 along the NW wing + landing in front of the lobby notch (u 0..LU, d 3..DL); the entrance
      // stair runs PARALLEL to Mass Ave along the retaining wall, rising toward the lobby (SE) — f8_3 / f7_0.
      const D = 3.0, Lx = E.L, LU = 2.6, DL = 5.4;
      const nS = 7, rise = (TERR - 0.15) / nS, run = 0.32, SU = LU + nS * run; // stair from u=SU (bottom) to u=LU (top)
      const pts = (q) => q.map(([u, d]) => { const p = P3(E, u, 0, d); return [p[0], p[2]]; });
      const terr = pts([[-0.02, 0], [Lx + 0.6, 0], [Lx + 0.6, D], [LU, D], [LU, DL], [-0.02, DL]]);
      B.flat(CONC, terr, TERR);
      const wall = (u0, u1, d0, d1) => {
        B.boxE(CONC, E, u0, u1, 0.0, TERR + 0.35, d0, d1, {});
        const c = P3(E, (u0 + u1) / 2, 0, (d0 + d1) / 2);
        ctx.colliders.addBox(c[0], c[2], u1 - u0, d1 - d0, Math.atan2(E.nx, E.nz), 0, TERR + 1.4);
      };
      wall(LU, Lx + 0.6, D - 0.3, D); railing(E, LU + 0.15, Lx + 0.45, D - 0.15, TERR + 0.35);   // front retaining wall
      wall(Lx + 0.3, Lx + 0.6, 0, D);                                                             // NW return
      wall(-0.02, LU, DL - 0.3, DL); railing(E, 0.15, LU - 0.15, DL - 0.15, TERR + 0.35);        // landing front
      // stair treads (run along u), between the retaining wall (d=D) and the outer edge (d=DL)
      for (let s2 = 0; s2 < nS; s2++) B.boxE(CONC, E, LU + s2 * run, LU + (s2 + 1) * run, 0, TERR - (s2 + 1) * rise + 0.001 + rise, D, DL, { bottom: false, ends: true });
      // stair outer handrail (sloped, in segments) + posts
      for (let s2 = 0; s2 < nS; s2++) {
        const y = TERR - s2 * rise + 0.9;
        K.pbox(B, RAIL, E, LU + s2 * run, LU + (s2 + 1) * run, y - 0.04, y, DL - 0.13, DL - 0.07, { ends: false });
      }
      for (const u of [LU + 0.05, SU - 0.05]) { const y = u < LU + 0.1 ? TERR : 0.15 + rise; K.pbox(B, RAIL, E, u - 0.025, u + 0.025, y, y + 0.95, DL - 0.13, DL - 0.07, { top: false }); }
      K.pbox(B, CAP, E, LU, SU, 0.15, 0.2, DL - 0.02, DL + 0.02, { ends: false }); // nosing line at the sidewalk edge
      ctx.walkable.addFlat(terr, TERR);
      const stairPoly = pts([[LU, D], [SU, D], [SU, DL], [LU, DL]]);
      ctx.walkable.addFn(stairPoly, (x, z) => {
        const u = (x - E.ax) * E.tx + (z - E.az) * E.tz - LU;
        return Math.max(0.15, TERR - Math.max(0, Math.floor(u / run)) * rise);
      });
    }
  }

  // ---------------------------------------------------------------- roof: membrane, penthouse, mechanical boxes
  B.flat('roofTar', poly, ROOF);
  const ROT = Math.atan2(-0.677, 0.736);
  const phouse = [[374.5, -264.8], [379.6, -270.3], [374.7, -274.9], [369.0, -269.9]];
  B.prism(WALL, phouse, ROOF, 57.3, { top: true, topMat: 'roofTar' });
  B.band(TRIM, phouse, 57.15, 57.5, 0.08);
  for (const [x, z, w, d, h] of [[360.4, -278.9, 3.4, 2.4, 54.7], [364.3, -276.0, 3.4, 2.4, 54.6], [399.0, -258.8, 2.6, 2.2, 53.5]]) {
    B.box(WALL, x, z, w, d, ROOF, h, ROT);
  }
  // small vents / exhausts seen as white dots on the aerial
  const R = rng(77);
  for (let i = 0; i < 26; i++) {
    const t = R(), side = R();
    const a = [355 + t * 42, 0], x = a[0], z = -282 + t * 30 + (side - 0.5) * 8;
    const inside = (() => { let c = false; for (let j = 0, k = poly.length - 1; j < poly.length; k = j++) { const [xi, zi] = poly[j], [xk, zk] = poly[k]; if ((zi > z) !== (zk > z) && x < ((xk - xi) * (z - zi)) / (zk - zi) + xi) c = !c; } return c; })();
    if (inside) K.pboxW(B, VENT, x, z, 0.6, 0.6, ROOF, ROOF + 0.7, ROT);
  }

  K.flush(B, 'symphony-plaza-west', { maxDraws: 12, maxTris: 60000 });

  // ---------------------------------------------------------------- colliders, label
  K.collide(poly, 0, TOP);
  const E = byName.massNW || edgeFrame([377.0, -276.8], [361.0, -291.5]);
  const [tx, , tz] = P3(E, 6.2, 0, 9.5);
  const [ex, , ez] = P3(byName.notch || E, 3.5, 0, 0);
  K.label({ name: 'Symphony Plaza West (333 Mass Ave)', zh: '交响广场西楼', poly, x: 374, z: -272, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
  void cellUV;
}
