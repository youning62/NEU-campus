// Symphony Plaza East, 334 Massachusetts Ave (NE side of Mass Ave between St Botolph St and Huntington Ave, across Mass
// Ave from its twin Symphony Plaza West) + the Huntington Ave wing 234-238 Huntington Ave (OSM w181036055).
// Tower: 1970s residential slab of off-white precast panels (visible panel grid: a horizontal joint per floor just under
// the sills, vertical joints ~1.85 m), ground storey + 13 residential floors, parapet 44.7 m on the Mass Ave half of each
// slab and 46.1 m on the rear half (BPDA 44-46 m, step at the recessed end slots), elevator/mechanical penthouse ~51 m.
// Plan = two offset slabs: SE slab on the Mass Ave line, NW slab set back 7.7 m (re-entrant jog holds the lobby).
// Window units narrow|wide|narrow in pairs or wide singles: Mass Ave SE 1 wide + 3 pairs, Mass Ave NW pair|wide|pair,
// rear SE blank|wide|pair|pair, SE end blank + recessed slot + one pair, NW (Huntington) end small-window column.
// Ground storey: SE slab recessed colonnade on a low terrace with railing ("334 / SYMPHONY PLAZA EAST" letters on the
// fascia), NW slab storefronts on a raised terrace with a long stair to the sidewalk; rear = loading dock and services.
// Storefront openings are shells only (dressing/signs belong to the shop block symphony-plaza-east-shops).
// Wing: early-1900s buff terracotta front on Huntington Ave (5 bays, giant pilasters over floors 2-4, entablature, attic
// storey, pedimented central doorway), red-brick side/rear walls with a painted blue base and a fire escape.
// Research: research/buildings/symphony-plaza-east/ (spec.json, spec.md, compare-*.png).
import { eastKit, edgeFrame, P3, cw, yawTo, holedWall } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: 'Symphony Plaza East (334 Mass Ave)', zh: '交响广场东楼', region: 'east',
  sources: [
    'mapillary:250760037993872', 'mapillary:2298644894043576', 'mapillary:728926402597015', 'mapillary:3444771202396585',
    'mapillary:1128758986469705', 'mapillary:357574043446952', 'mapillary:1636109334668807', 'mapillary:2113800439237233',
    'mapillary:1782209502252117', 'mapillary:709543660698473', 'mapillary:643635421301497', 'mapillary:367646852268112',
    'mapillary:2436948693377602', 'mapillary:2041776246539105', 'mapillary:6611273372260018',
    'bpda:BOS-LSZY3-E642P-16VVO', 'bpda:BOS-KF7XE-KNW0Z-117WB',
  ],
};
export const replaces = ['w29719420', 'w181036055', 'w181035479'];

// ---- measured layout (metres above street grade y = 0; see spec.md) ----
const TERR = 0.75;         // terrace / ground-storey floor level on Mass Ave
const SOFF = 3.6;          // colonnade soffit / storefront head zone
const F1 = 5.3;            // first residential floor
const FH = 2.95;           // residential floor-to-floor (rectified: 2.9-2.96)
const NF = 13;             // residential floors (13 window rows above the ground storey)
const TOP_LO = 44.7, TOP_HI = 46.1;   // parapet tops: Mass Ave half / rear half of each slab
const WIN = { sill: 0.95, head: 2.25, unit: 2.45, gap: 0.3, wide: 3.6 };
const SMALL = { w: 0.75, sill: 1.0, head: 2.2 };
const GROW = { y0: 3.1, y1: 4.3 };     // ground-storey window row on the rear / SE end

const TOWER_FB = [[421.9, -286.6], [401.6, -305.4], [406.9, -311.0], [391.0, -325.8], [397.9, -333.2], [397.3, -333.7], [401.0, -337.6], [402.9, -335.8], [405.2, -338.2], [424.2, -320.5], [419.1, -315.0], [437.2, -298.2], [431.4, -292.0], [430.8, -292.5], [425.9, -287.2], [424.0, -288.9]];
const WING_FB = [[410.7, -366.2], [417.0, -360.6], [414.3, -357.6], [431.8, -341.8], [421.7, -330.7], [398.0, -352.0], [400.3, -354.6], [403.3, -357.9], [408.4, -363.6]];

// local frame on the Mass Ave face: s along Mass Ave (SE +), w inward (NE +)
const S0 = [401.6, -305.4], TS = [0.73369, 0.67948], NO = [-0.67948, 0.73369];
const L2 = (s, w) => [S0[0] + TS[0] * s - NO[0] * w, S0[1] + TS[1] * s - NO[1] * w];

/** window unit atlas 4x4: white aluminium narrow|wide|narrow units, sky-reflecting glass, blinds; warm at night */
function unitTex(seed) {
  const R = rng(seed);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ lit: R() < 0.45, blind: R() * 0.65, blindW: R() < 0.6, tint: 0.85 + R() * 0.3, open: R() < 0.2 });
  const draw = (night) => (g, w, h) => {
    const cwid = w / 4, ch = h / 4;
    for (let i = 0; i < 16; i++) {
      const c = cells[i], x0 = (i % 4) * cwid, y0 = Math.floor(i / 4) * ch;
      g.fillStyle = night ? '#000' : '#e4e3de'; g.fillRect(x0, y0, cwid, ch);
      const f = 5, panes = [[0, 0.24], [0.24, 0.76], [0.76, 1]];
      panes.forEach(([a, b], k) => {
        const px = x0 + f + (cwid - 2 * f) * a + 2, pw = (cwid - 2 * f) * (b - a) - 4, py = y0 + f, ph = ch - 2 * f;
        if (night) {
          g.fillStyle = c.lit ? `rgb(${(240 * c.tint) | 0},${(202 * c.tint) | 0},${(142 * c.tint) | 0})` : '#05070a';
          g.fillRect(px, py, pw, ph);
          if (c.lit && c.blind > 0.1) { g.fillStyle = 'rgba(120,80,40,0.55)'; g.fillRect(px, py, pw, ph * c.blind); }
        } else {
          const gr = g.createLinearGradient(px, py, px + pw * 0.4, py + ph);
          gr.addColorStop(0, `rgb(${(162 * c.tint) | 0},${(190 * c.tint) | 0},${(218 * c.tint) | 0})`);
          gr.addColorStop(0.5, `rgb(${(100 * c.tint) | 0},${(128 * c.tint) | 0},${(156 * c.tint) | 0})`);
          gr.addColorStop(1, `rgb(${(60 * c.tint) | 0},${(74 * c.tint) | 0},${(88 * c.tint) | 0})`);
          g.fillStyle = gr; g.fillRect(px, py, pw, ph);
          if (c.blind > 0.12) { g.fillStyle = c.blindW ? 'rgba(234,230,218,0.92)' : 'rgba(204,192,170,0.9)'; g.fillRect(px, py, pw, ph * c.blind * (k === 1 ? 1 : 0.8)); }
          if (c.open && k !== 1) { g.fillStyle = 'rgba(20,24,28,0.7)'; g.fillRect(px, py + ph * 0.5, pw, ph * 0.5); }
        }
      });
      if (!night) { g.fillStyle = '#e4e3de'; g.fillRect(x0 + f, y0 + ch * 0.5, (cwid - 2 * f) * 0.24, 3); g.fillRect(x0 + f + (cwid - 2 * f) * 0.76, y0 + ch * 0.5, (cwid - 2 * f) * 0.24, 3); }
    }
  };
  return { map: canvasTexture(512, 512, draw(false)), emissive: canvasTexture(256, 256, draw(true)) };
}
/** storefront / lobby glass, tile 3.6 x 3.0 m: interior with ceiling lights + sky reflection; warm at night */
function shopTex(seed) {
  const R = rng(seed);
  const items = [];
  for (let i = 0; i < 22; i++) items.push([R(), 0.45 + R() * 0.5, 0.04 + R() * 0.14, 0.05 + R() * 0.25, R()]);
  const draw = (night) => (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, night ? '#cfae7e' : '#747b82'); bg.addColorStop(0.3, night ? '#aa8c64' : '#5e656e'); bg.addColorStop(1, night ? '#6e5a40' : '#41454a');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = night ? '#fff4dc' : '#cdd0cc';
    for (let k = 0; k < 4; k++) g.fillRect(w * (0.1 + k * 0.24), h * 0.06, w * 0.12, h * 0.02);
    for (const [x, y, ww, hh, c] of items) { g.fillStyle = night ? `rgba(80,55,30,${0.3 + c * 0.4})` : `rgba(${60 + c * 90 | 0},${55 + c * 70 | 0},${50 + c * 50 | 0},0.6)`; g.fillRect(x * w, y * h, ww * w, hh * h); }
    if (!night) { const gr = g.createLinearGradient(0, 0, w * 0.7, h); gr.addColorStop(0, 'rgba(204,222,236,0.55)'); gr.addColorStop(0.5, 'rgba(164,184,202,0.25)'); gr.addColorStop(1, 'rgba(120,130,140,0.1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  };
  const rep = { repeat: [1 / 3.6, 1 / 3.0] };
  return { map: canvasTexture(256, 256, draw(false), rep), emissive: canvasTexture(128, 128, draw(true), rep) };
}
/** off-white precast panels: tile 1.85 x FH m, thin joints on the tile borders */
function panelTex(seed, base = '#dcd6ca') {
  const R = rng(seed);
  const t = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.05)'; g.fillRect(R() * w, R() * h, 1.5 + R() * 2, 1.5 + R() * 2); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.03)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(92,86,78,0.55)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 2, w, 1); g.fillRect(2, 0, 1, h);
  }, { repeat: [1 / 1.85, 1 / FH] });
  t.offset.set(0, -(((F1 + 0.6) / FH) % 1));
  return t;
}

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = ctx.THREE;
  if (!K.M.spePanel) {
    const t = unitTex(3341), sh = shopTex(3342);
    K.addMaterial('spePanel', new THREE.MeshStandardMaterial({ map: panelTex(3343), roughness: 0.82 }));
    K.addMaterial('spePanelSE', new THREE.MeshStandardMaterial({ map: panelTex(3344, '#d2bfb0'), roughness: 0.82 })); // SE slab: warm pinkish-beige precast (lead review)
    K.addMaterial('speShop', new THREE.MeshStandardMaterial({ map: sh.map, emissive: 0xffffff, emissiveMap: sh.emissive, emissiveIntensity: 0, roughness: 0.1, metalness: 0.2 }), { night: 1.0, shadow: false });
    K.addMaterial('speGlass', new THREE.MeshStandardMaterial({ map: t.map, emissive: 0xffffff, emissiveMap: t.emissive, emissiveIntensity: 0, roughness: 0.15, metalness: 0.25 }), { night: 0.9, shadow: false });
  }
  let WALL = 'spePanel';
  const GL = 'speGlass', SHOP = 'speShop';
  const SEN = new Set(['seCornerSW', 'seEndA', 'seNotch', 'seEndB', 'rearSE', 'massSE', 'seCornerSE']);
  const wallFor = (cfg) => (SEN.has(cfg.name) ? 'spePanelSE' : 'spePanel');
  const TRIM = K.mat('plain', '#e8e4da');
  const CONC = K.mat('concrete', '#a29d93');
  const TERRA = K.mat('limestone', '#d8bca4');
  const FLUTE = K.paint('#a8937c'), REVEAL = K.paint('#8f7f6e');
  const BRICK = K.mat('brick', '#8e5546');
  const MULL = K.paint('#2c2d2f'), RAIL = K.paint('#35373a'), ALU = K.paint('#b9bbb8'), DOOR = K.paint('#2a2b2c');
  const VENT = K.paint('#a9aaa6'), ROLL = K.paint('#77797a'), BLUE = K.paint('#3a4a64'), FIRE = K.paint('#202123');
  const LETTER = K.paint('#4a3f33'), DARKREC = K.paint('#5d5a55');

  let cellN = 0;
  const cell = () => (cellN++ * 7 + 3) % 16;
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;

  // ================================================================= TOWER
  const tOsm = K.osm('w29719420');
  const tpoly = cw(tOsm ? tOsm.p : TOWER_FB);
  const L = (a, cfg) => ({ a, top: TOP_LO, ...cfg });
  const LAYOUT = [
    L([424.0, -288.9], { name: 'seCornerSW', ground: 'plain' }),
    L([425.9, -287.2], { name: 'seEndA', slot: 6.55, ground: 'plain' }),
    L([430.8, -292.5], { name: 'seNotch', ground: 'plain' }),
    L([431.4, -292.0], { name: 'seEndB', top: TOP_HI, groups: [{ u: 4.2, n: 2 }], ground: 'plainWin' }),
    L([437.2, -298.2], { name: 'rearSE', top: TOP_HI, groups: [{ u: 8.6, n: 1, wide: true }, { u: 14.9, n: 2 }, { u: 21.6, n: 2 }], ground: 'rearSE' }),
    L([419.1, -315.0], { name: 'rearStep', top: TOP_HI, small: [6.6], ground: 'plain' }),
    L([424.2, -320.5], { name: 'rearNW', top: TOP_HI, groups: [{ u: 4.2, n: 2 }, { u: 10.5, n: 2 }, { u: 16.4, n: 1, wide: true }, { u: 22.0, n: 2 }], ground: 'rearNW' }),
    L([405.2, -338.2], { name: 'nwCornerA', top: TOP_HI, ground: 'plain' }),
    L([402.9, -335.8], { name: 'nwCornerB', top: TOP_HI, ground: 'plain' }),
    L([401.0, -337.6], { name: 'nwEndA', top: TOP_HI, small: [2.7], ground: 'shop' }),
    L([397.3, -333.7], { name: 'nwNotch', ground: 'plain' }),
    L([397.9, -333.2], { name: 'nwEndB', ground: 'shop' }),
    L([391.0, -325.8], { name: 'massNW', groups: [{ u: 4.0, n: 2 }, { u: 10.2, n: 1, wide: true }, { u: 16.5, n: 2 }], ground: 'shopTerr' }),
    L([406.9, -311.0], { name: 'jog', small: [6.6], ground: 'lobbyJog' }),
    L([401.6, -305.4], { name: 'massSE', groups: [{ u: 3.05, n: 1, wide: true }, { u: 9.25, n: 2 }, { u: 16.36, n: 2 }, { u: 23.3, n: 2 }], ground: 'colonnade' }),
    L([421.9, -286.6], { name: 'seCornerSE', ground: 'colEnd' }),
  ];
  const edges = [];
  for (let i = 0; i < tpoly.length; i++) {
    const a = tpoly[i], b = tpoly[(i + 1) % tpoly.length];
    const E = edgeFrame(a, b);
    if (E.L < 0.05) continue;
    edges.push({ E, cfg: LAYOUT.find((c) => near(c.a, a)) || { name: 'x', top: TOP_LO, ground: 'plain' } });
  }
  const byName = Object.fromEntries(edges.map((e) => [e.cfg.name, e.E]));
  const groundTop = (g) => (g === 'colonnade' || g === 'colEnd' ? SOFF : g === 'shopTerr' || g === 'shop' ? 3.8 : g === 'lobbyJog' ? SOFF : 3.05);

  // ---------------------------------------------------------------- upper floors (+ ground rows on rear/ends)
  for (const { E, cfg } of edges) {
    WALL = wallFor(cfg);
    const holes = [];
    const groupRow = (y, ya, yb, frame = true) => {
      for (const g of cfg.groups || []) {
        const uw = g.wide ? WIN.wide : WIN.unit, W = g.n * uw + (g.n - 1) * WIN.gap, u0 = g.u - W / 2;
        for (let k = 0; k < g.n; k++) { const ua = u0 + k * (uw + WIN.gap); holes.push({ u0: ua, u1: ua + uw, y0: ya, y1: yb, glass: GL, cell: cell() }); }
        if (!frame) continue;
        // aluminium sill + thin head flashing + divider (no raised surround on this tower)
        B.boxE(TRIM, E, u0 - 0.06, u0 + W + 0.06, ya - 0.06, ya, 0, 0.07, {});
        B.boxE(TRIM, E, u0 - 0.03, u0 + W + 0.03, yb, yb + 0.05, 0, 0.03, { bottom: false });
        for (let k = 1; k < g.n; k++) { const uu = u0 + k * (uw + WIN.gap) - WIN.gap; B.boxE(TRIM, E, uu, uu + WIN.gap, ya, yb, -0.06, 0.0, { top: false, bottom: false }); }
      }
    };
    for (let f = 0; f < NF; f++) {
      const y = F1 + f * FH;
      groupRow(y, y + WIN.sill, y + WIN.head);
      for (const u of cfg.small || []) if (u + SMALL.w / 2 < E.L) holes.push({ u0: u - SMALL.w / 2, u1: u + SMALL.w / 2, y0: y + SMALL.sill, y1: y + SMALL.head, glass: GL, cell: cell() });
      if (cfg.slot) holes.push({ u0: cfg.slot - 0.42, u1: cfg.slot + 0.42, y0: y + 0.25, y1: y + FH - 0.25, glass: GL, cell: cell(), deep: true });
    }
    if (cfg.ground === 'plainWin' || cfg.ground === 'rearSE' || cfg.ground === 'rearNW') {
      const keep = cfg.groups || [];
      for (const g of keep) {
        if (cfg.ground === 'rearSE' && Math.abs(g.u - 14.9) < 1) continue; // loading dock below
        if (cfg.ground === 'rearNW' && g.u > 9 && g.u < 15) continue;     // louvre / roll door below
        const uw = g.wide ? WIN.wide : WIN.unit, W = g.n * uw + (g.n - 1) * WIN.gap, u0 = g.u - W / 2;
        for (let k = 0; k < g.n; k++) { const ua = u0 + k * (uw + WIN.gap); holes.push({ u0: ua, u1: ua + uw, y0: GROW.y0, y1: GROW.y1, glass: GL, cell: cell() }); }
        B.boxE(TRIM, E, u0 - 0.06, u0 + W + 0.06, GROW.y0 - 0.06, GROW.y0, 0, 0.07, {});
      }
    }
    const y0 = groundTop(cfg.ground);
    const shallow = holes.filter((h) => !h.deep), deep = holes.filter((h) => h.deep);
    holedWall(B, WALL, E, 0, y0, cfg.top - 0.2, holes.map((h) => ({ ...h, glass: h.deep ? GL : h.glass })).filter((h) => !h.deep).concat([]), { reveal: 0.12, revealMat: TRIM });
    // recessed vertical slot (SE end): cut out separately with deep dark reveals
    if (deep.length) {
      // the wall above already got no hole for the slot: overlay a recessed dark strip in front (0.03) to read as a slot
      const u = cfg.slot;
      K.pbox(B, DARKREC, E, u - 0.5, u + 0.5, F1 - 0.4, cfg.top - 0.6, 0.0, 0.015, { top: false, bottom: false });
      for (const h of deep) B.quad(GL, P3(E, h.u0, h.y0 + 0.5, 0.02), P3(E, h.u1, h.y0 + 0.5, 0.02), P3(E, h.u1, h.y1 - 0.3, 0.02), P3(E, h.u0, h.y1 - 0.3, 0.02), ...uvCell(h.cell), [E.nx, 0, E.nz]);
      for (let f = 0; f < NF; f++) K.pbox(B, VENT, E, u - 0.35, u + 0.35, F1 + f * FH + 0.3, F1 + f * FH + 0.75, 0.02, 0.35); // AC sleeves
    }
    void shallow;
    // parapet coping + inner face
    B.boxE(TRIM, E, -0.04, E.L + 0.04, cfg.top - 0.2, cfg.top, -0.3, 0.04, { ends: false });
    B.quad(WALL, P3(E, E.L, cfg.top - 1.2, -0.3), P3(E, 0, cfg.top - 1.2, -0.3), P3(E, 0, cfg.top - 0.2, -0.3), P3(E, E.L, cfg.top - 0.2, -0.3), [0, 0], [E.L, 0], [E.L, 1], [0, 1], [-E.nx, 0, -E.nz]);
  }

  // ---------------------------------------------------------------- roof step walls between low (Mass Ave) and high (rear) halves
  const stepWall = (pa, pb) => {
    const E = edgeFrame(pa, pb);
    B.boxE(WALL, E, 0, E.L, TOP_LO - 0.8, TOP_HI - 0.2, -0.3, 0, { top: false, bottom: false, ends: false });
    B.boxE(TRIM, E, -0.04, E.L + 0.04, TOP_HI - 0.2, TOP_HI, -0.3, 0.04, { ends: false });
  };
  WALL = 'spePanelSE'; stepWall(L2(30.97, 10.4), L2(6.32, 10.4));   // SE slab, faces SW
  WALL = 'spePanel';
  stepWall(L2(6.32, 10.4), L2(6.32, 17.84));   // faces NW
  stepWall(L2(6.32, 17.84), L2(-22.38, 17.84)); // NW slab, faces SW
  const ROOF_LO = TOP_LO - 1.2, ROOF_HI = TOP_HI - 1.2;
  B.flat('roofTar', tpoly, ROOF_LO);
  B.flat('roofTar', cw([L2(6.32, 10.4), L2(30.97, 10.4), L2(31.0, 18.92), L2(6.32, 18.92)]), ROOF_HI);
  B.flat('roofTar', cw([L2(-22.36, 17.84), L2(6.32, 17.84), L2(6.32, 26.46), L2(-19.67, 26.46), L2(-19.7, 23.2), L2(-22.33, 23.2)]), ROOF_HI);
  // penthouse (BPDA 50.1-51.2 m) + two mechanical boxes (47.5-48.3 m) + small hatches
  const ph = [[407.4, -313.3], [411.9, -318.2], [417.8, -312.8], [413.3, -307.9]];
  B.prism(WALL, ph, ROOF_LO, 50.9, { top: true, topMat: 'roofTar' });
  B.band(TRIM, ph, 50.75, 51.05, 0.06);
  for (const [x, z] of [[407.9, -313.9], [412.0, -317.6]]) K.pboxW(B, DOOR, x + 0.0, z, 1.0, 0.1, ROOF_LO, ROOF_LO + 2.1, Math.atan2(-0.679, 0.734)); // roof doors (approx.)
  for (const q of [[[400.5, -325.6], [402.4, -323.7], [406.0, -327.4], [404.1, -329.2]], [[404.3, -321.9], [406.2, -320.0], [409.9, -323.7], [407.9, -325.7]]]) {
    B.prism(WALL, q, ROOF_HI - 0.5, 48.1, { top: true, topMat: 'roofTar' });
    B.band(TRIM, q, 47.95, 48.2, 0.04);
  }
  for (const [x, z, y] of [[424.3, -319.8, ROOF_HI], [427.2, -292.6, ROOF_HI], [416.5, -300.5, ROOF_LO], [398.5, -318.0, ROOF_LO], [428.5, -307.0, ROOF_HI], [414.0, -330.0, ROOF_HI]]) {
    K.pboxW(B, VENT, x, z, 1.2, 1.2, y, y + 1.0, Math.atan2(-0.679, 0.734));
  }

  // ---------------------------------------------------------------- ground storey
  const storefront = (E, u0, u1, d, y0, y1, bay = 1.6, lobby = false) => {
    B.quad(SHOP, P3(E, u0, y0, d), P3(E, u1, y0, d), P3(E, u1, y1, d), P3(E, u0, y1, d), [u0, y0], [u1, y0], [u1, y1], [u0, y1], [E.nx, 0, E.nz]);
    const n = Math.max(1, Math.round((u1 - u0) / bay));
    for (let k = 0; k <= n; k++) { const u = u0 + ((u1 - u0) * k) / n; K.pbox(B, MULL, E, u - 0.04, u + 0.04, y0, y1, d, d + 0.08, { bottom: false }); }
    K.pbox(B, MULL, E, u0, u1, y0, y0 + 0.12, d, d + 0.1, { ends: false });
    K.pbox(B, MULL, E, u0, u1, y1 - 0.1, y1, d, d + 0.1, { ends: false });
    K.pbox(B, MULL, E, u0, u1, y0 + 2.4, y0 + 2.47, d, d + 0.08, { ends: false });
    if (lobby) { const dc = (u0 + u1) / 2; K.pbox(B, DOOR, E, dc - 0.95, dc + 0.95, y0, y0 + 2.35, d + 0.08, d + 0.12, { bottom: false }); B.quad(SHOP, P3(E, dc - 0.88, y0 + 0.06, d + 0.13), P3(E, dc + 0.88, y0 + 0.06, d + 0.13), P3(E, dc + 0.88, y0 + 2.28, d + 0.13), P3(E, dc - 0.88, y0 + 2.28, d + 0.13), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]); K.pbox(B, DOOR, E, dc - 0.03, dc + 0.03, y0, y0 + 2.3, d + 0.12, d + 0.16); for (const s of [-1, 1]) K.pbox(B, ALU, E, dc + s * 0.22 - 0.015, dc + s * 0.22 + 0.015, y0 + 0.9, y0 + 1.25, d + 0.16, d + 0.22); }
  };
  const railing = (E, u0, u1, d, y) => {
    K.pbox(B, RAIL, E, u0, u1, y + 1.0, y + 1.06, d - 0.03, d + 0.03, { ends: false });
    K.pbox(B, RAIL, E, u0, u1, y + 0.12, y + 0.16, d - 0.02, d + 0.02, { ends: false });
    for (let u = u0; u <= u1 + 1e-3; u += 1.5) K.pbox(B, RAIL, E, u - 0.03, u + 0.03, y, y + 1.0, d - 0.03, d + 0.03, { top: false, bottom: false });
    for (let u = u0 + 0.12; u < u1; u += 0.12) K.pbox(B, RAIL, E, u - 0.008, u + 0.008, y + 0.16, y + 1.0, d - 0.008, d + 0.008, { top: false, bottom: false, ends: false });
  };
  const pier = (E, u0, u1, y0, y1, d0 = -0.3, d1 = 0) => B.boxE(WALL, E, u0, u1, y0, y1, d0, d1, { top: false, bottom: false });
  for (const { E, cfg } of edges) {
    WALL = wallFor(cfg);
    const g = cfg.ground || 'plain', Lx = E.L;
    if (g === 'colonnade') {
      // Mass Ave SE slab: overhang on square columns, terrace + low wall + railing, recessed glazing
      const R0 = -1.6;
      B.boxE(TRIM, E, 0, Lx, SOFF, SOFF + 0.001, R0, 0, { top: false, ends: false });   // soffit
      B.boxE(CONC, E, 0, Lx, 0, TERR, R0, -0.02, { bottom: false, ends: false });         // terrace slab / plinth
      for (const u of [0.45, 5.8, 13.0, 20.0, Lx - 0.4]) B.boxE(WALL, E, u - 0.38, u + 0.38, TERR, SOFF, -0.72, 0, { top: false, bottom: false });
      storefront(E, 0.85, 5.4, R0, TERR, SOFF, 1.5, true);           // lobby entrance (334)
      storefront(E, 6.2, 12.6, R0, TERR, SOFF, 1.6);                  // shop shell
      storefront(E, 13.4, 19.6, R0, TERR, SOFF, 1.6);                 // shop shell
      storefront(E, 20.4, Lx - 0.8, R0, TERR, SOFF, 1.6);             // shop shell
      for (const [a, b] of [[0, 0.85], [5.4, 6.2], [12.6, 13.4], [19.6, 20.4], [Lx - 0.8, Lx]]) B.quad(WALL, P3(E, a, TERR, R0), P3(E, b, TERR, R0), P3(E, b, SOFF, R0), P3(E, a, SOFF, R0), [a, TERR], [b, TERR], [b, SOFF], [a, SOFF], [E.nx, 0, E.nz]);
      railing(E, 1.0, 8.6, -0.3, TERR); railing(E, 11.6, Lx - 1.0, -0.3, TERR);
      // entrance from the sidewalk in bay 2 (3 steps) with the black gate portal seen in the photos
      for (let s = 0; s < 3; s++) B.boxE(CONC, E, 8.7, 11.5, 0, TERR - s * 0.2, -0.02 + s * 0.3, 0.28 + s * 0.3, { bottom: false });
      for (const u of [8.75, 11.45]) K.pbox(B, RAIL, E, u - 0.05, u + 0.05, TERR, TERR + 2.4, -0.35, -0.25);
      K.pbox(B, RAIL, E, 8.7, 11.5, TERR + 2.3, TERR + 2.45, -0.4, -0.2);
      // building name letters on the fascia above the lobby bay
      const t1 = K.sign('SYMPHONY PLAZA EAST', { font: '600 64px Helvetica, Arial, sans-serif', fg: '#3c3328', h: 80, pad: 8, letterSpacing: 6 });
      const t2 = K.sign('334', { font: '600 64px Helvetica, Arial, sans-serif', fg: '#3c3328', h: 80, pad: 8, letterSpacing: 6 });
      K.signAt(B, t1, E, 2.75, 3.7, 0.36, 0.03);
      K.signAt(B, t2, E, 0.85, 4.12, 0.3, 0.03);
      void LETTER;
    } else if (g === 'colEnd') {
      B.boxE(CONC, E, 0, Lx, 0, TERR, -1.6, 0.0, { bottom: false, ends: false });
      B.boxE(TRIM, E, 0, Lx, SOFF, SOFF + 0.001, -1.6, 0, { top: false, ends: false });
      B.quad(WALL, P3(E, 0, 0.15, -1.6), P3(E, Lx, 0.15, -1.6), P3(E, Lx, SOFF, -1.6), P3(E, 0, SOFF, -1.6), [0, 0], [Lx, 0], [Lx, 3], [0, 3], [E.nx, 0, E.nz]);
      B.boxE(WALL, E, Lx - 0.75, Lx, 0.15, SOFF, -0.75, 0, { top: false, bottom: false });
    } else if (g === 'lobbyJog') {
      // lobby glazing in the re-entrant jog (opens onto the raised terrace)
      pier(E, 0, 0.5, TERR, SOFF); pier(E, Lx - 0.5, Lx, TERR, SOFF);
      storefront(E, 0.5, Lx - 0.5, -0.3, TERR, SOFF, 1.4, true);
      B.boxE(TRIM, E, 0.5, Lx - 0.5, SOFF, SOFF + 0.001, -0.3, 0, { top: false, ends: false });
    } else if (g === 'shopTerr' || g === 'shop') {
      // storefront shells (shop block dresses them); massNW on the terrace, NW end at sidewalk level
      const y0 = g === 'shopTerr' ? TERR : 0.15, yt = 3.8;
      const cuts = g === 'shopTerr' ? [0, 2.0, 7.6, 8.2, 12.8, 13.5, 20.1, Lx] : [0, 0.4, Lx / 2 - 0.25, Lx / 2 + 0.25, Lx - 0.4, Lx];
      for (let k = 0; k + 1 < cuts.length; k++) {
        const a = cuts[k], b = cuts[k + 1];
        if (k % 2 === 0) pier(E, a, b, y0, yt);
        else storefront(E, a, b, -0.3, y0, yt - 0.2, 1.7);
      }
      B.boxE(TRIM, E, 0, Lx, yt - 0.2, yt - 0.199, -0.3, 0, { top: false, ends: false });
      K.pbox(B, DOOR, E, 0, Lx, yt - 0.2, yt, -0.3, -0.29, { ends: false });
      if (Lx < 6) { /* short NW-end piece: single shop */ }
    } else {
      // plain ground storey (rear / ends): wall with service openings
      const holes = [];
      if (cfg.name === 'rearSE') {
        holes.push({ u0: 12.7, u1: 16.7, y0: 0.15, y1: 3.0, glass: SHOP, cell: -1 }, { u0: 18.6, u1: 19.6, y0: 0.15, y1: 2.3, glass: SHOP, cell: -1 });
      }
      if (cfg.name === 'rearNW') holes.push({ u0: 13.3, u1: 16.3, y0: 0.15, y1: 3.0, glass: SHOP, cell: -1 }, { u0: 11.9, u1: 12.9, y0: 0.15, y1: 2.3, glass: SHOP, cell: -1 });
      holedWall(B, WALL, E, 0, 0.15, 3.05, holes, { reveal: 0.15, revealMat: TRIM });
      for (const h of holes) {
        if (h.u1 - h.u0 > 2) { K.pbox(B, ROLL, E, h.u0, h.u1, 0.15, h.y1, -0.14, -0.12); for (let y = 0.4; y < h.y1; y += 0.22) K.pbox(B, ALU, E, h.u0, h.u1, y, y + 0.03, -0.12, -0.1, { ends: false }); K.pbox(B, ALU, E, h.u0 - 0.2, h.u1 + 0.2, h.y1 + 0.05, h.y1 + 0.3, 0, 0.25); }
        else K.pbox(B, DOOR, E, h.u0, h.u1, 0.15, h.y1, -0.14, -0.1);
      }
      if (cfg.name === 'rearSE') K.pbox(B, VENT, E, 20.6, 21.5, 0.6, 2.6, 0, 0.04);
      if (cfg.name === 'rearNW') K.pbox(B, VENT, E, 8.0, 11.2, 0.4, 2.6, 0, 0.05);
      if (cfg.name === 'rearNW') for (let y = 0.5; y < 2.6; y += 0.18) K.pbox(B, ALU, E, 8.0, 11.2, y, y + 0.04, 0.05, 0.09, { ends: false });
    }
  }

  WALL = 'spePanel';
  // terrace + retaining wall + long stair in front of the NW slab (Mass Ave), reaching the SE slab's face line
  {
    const E = byName.massNW;
    if (E) {
      // inner terrace strip at storefront level, outer strip = long stepped walk running ALONG the facade, descending
      // from the jog (SE, terrace level) to the NW end at sidewalk level (as in f4_1 / f4_2)
      const Lx = E.L, D1 = 3.4, D2 = 5.7, nS = 5, rise = (TERR - 0.15) / nS;
      const ub = Lx - 0.6, ua = 0.4, tl = (ub - ua) / nS;
      const flatP = (u0, u1, d0, d1) => [P3(E, u0, 0, d0), P3(E, u1, 0, d0), P3(E, u1, 0, d1), P3(E, u0, 0, d1)].map(([x, , z]) => [x, z]);
      const terr = flatP(0, Lx, 0, D1);
      B.flat(CONC, terr, TERR);
      B.boxE(CONC, E, -0.3, 0, 0, TERR + 0.35, 0, D1, {});                       // NW end wall of the terrace
      B.boxE(CONC, E, ub, Lx + 0.02, 0, TERR, D1, D2, { bottom: false });       // top landing at the jog
      for (let k = 0; k < nS; k++) {                                            // treads, high (SE) -> low (NW)
        const u1 = ub - k * tl, u0 = u1 - tl, y = TERR - (k + 1) * rise;
        if (y > 0.16) B.boxE(CONC, E, u0, u1 + 0.02, 0, y, D1, D2, { bottom: false });
      }
      // terrace edge wall + railing between the terrace and the stepped walk (where the drop is > 0.3 m)
      const uR = ub - 2 * tl;
      B.boxE(CONC, E, 0, uR, 0, TERR + 0.1, D1 - 0.25, D1, {});
      railing(E, 0.1, uR - 0.1, D1 - 0.12, TERR + 0.1);
      // low wall + railing along the street edge of the upper flights, handrail along the treads
      B.boxE(CONC, E, ub - 3 * tl, Lx, 0, TERR + 0.25, D2 - 0.25, D2, {});
      railing(E, ub - 3 * tl + 0.1, Lx - 0.1, D2 - 0.12, TERR + 0.25);
      for (let k = 0; k < nS; k++) { const u1 = ub - k * tl, u0 = u1 - tl, y = TERR - (k + 1) * rise; K.pbox(B, RAIL, E, u0, u1, Math.max(0.15, y) + 0.9, Math.max(0.15, y) + 0.95, D1 + 1.15, D1 + 1.2); for (const u of [u0 + 0.1]) K.pbox(B, RAIL, E, u - 0.025, u + 0.025, Math.max(0.15, y), Math.max(0.15, y) + 0.95, D1 + 1.15, D1 + 1.2, { top: false }); }
      ctx.walkable.addFlat(terr, TERR);
      ctx.walkable.addFlat(flatP(ub, Lx, D1, D2), TERR);
      ctx.walkable.addFn(flatP(ua, ub, D1, D2), (x, z) => {
        const u = (x - E.ax) * E.tx + (z - E.az) * E.tz;
        const k = Math.floor((ub - u) / tl);
        return Math.max(0.15, TERR - (k + 1) * rise);
      });
      const c = P3(E, uR / 2, 0, D1 - 0.12);
      ctx.colliders.addBox(c[0], c[2], uR, 0.25, Math.atan2(E.nx, E.nz), 0, TERR + 1.2);
    }
    const C = byName.massSE;
    if (C) {
      const R0 = -1.6;
      const colT = [P3(C, 0, 0, 0), P3(C, C.L, 0, 0), P3(C, C.L, 0, R0), P3(C, 0, 0, R0)].map(([x, , z]) => [x, z]);
      ctx.walkable.addFlat(colT, TERR);
      for (const [a, b] of [[0.6, 8.6], [11.6, C.L - 0.6]]) { const c = P3(C, (a + b) / 2, 0, -0.3); ctx.colliders.addBox(c[0], c[2], b - a, 0.12, Math.atan2(C.nx, C.nz), 0, TERR + 1.1); }
    }
  }

  // ================================================================= HUNTINGTON AVE WING (234-238)
  const wOsm = K.osm('w181036055');
  const wpoly = cw(wOsm ? wOsm.p : WING_FB);
  const WH = 18.9;
  const FA = [410.7, -366.2], FB_ = [398.0, -352.0];   // Huntington front (NE end -> SW end)
  const EF = edgeFrame(FA, FB_);
  const onFront = (a, b) => { const d = (p) => Math.abs((p[0] - EF.ax) * EF.nx + (p[1] - EF.az) * EF.nz); return d(a) < 0.7 && d(b) < 0.7; };
  for (let i = 0; i < wpoly.length; i++) {
    const a = wpoly[i], b = wpoly[(i + 1) % wpoly.length];
    const E = edgeFrame(a, b);
    if (E.L < 0.05 || onFront(a, b)) continue;
    // brick side / rear walls: double-hung windows, painted blue base, simple brick cornice
    const holes = [];
    const nb = Math.max(0, Math.floor((E.L - 1.2) / 3.4));
    const isRear = E.L > 14 && E.L < 16;        // SE alley face (fire escape)
    const isSW = E.L > 30;                      // face toward the tower passage
    for (let k = 0; k < nb; k++) {
      const u = (E.L - (nb - 1) * 3.4) / 2 + k * 3.4;
      for (let f = 0; f < 5; f++) { const y = 4.0 + f * 2.9; holes.push({ u0: u - 0.6, u1: u + 0.6, y0: y + 0.8, y1: y + 2.45, glass: 'sash', cell: cell() }); }
      if (isSW || isRear) holes.push({ u0: u - 0.65, u1: u + 0.65, y0: 1.2, y1: 3.4, glass: 'sash', cell: cell() });
    }
    holedWall(B, BRICK, E, 0, 0.15, WH - 0.5, holes, { reveal: 0.14, revealMat: TRIM });
    for (const h of holes) { B.boxE(TRIM, E, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.1, h.y0, 0, 0.06, {}); B.boxE(TRIM, E, h.u0 - 0.08, h.u1 + 0.08, h.y1, h.y1 + 0.18, 0, 0.04, {}); }
    for (const h of holes.filter((q) => q.y0 < 2)) for (let u = h.u0 + 0.1; u < h.u1; u += 0.16) K.pbox(B, FIRE, E, u - 0.012, u + 0.012, h.y0, h.y1, 0.02, 0.05, { top: false, bottom: false }); // window bars
    K.pbox(B, BLUE, E, 0, E.L, 0.15, 1.15, 0, 0.012, { top: false, bottom: false, ends: false });
    B.boxE(BRICK, E, -0.05, E.L + 0.05, WH - 0.5, WH, -0.25, 0.12, { ends: false });
    B.quad(BRICK, P3(E, E.L, WH - 1.0, -0.25), P3(E, 0, WH - 1.0, -0.25), P3(E, 0, WH - 0.5, -0.25), P3(E, E.L, WH - 0.5, -0.25), [0, 0], [E.L, 0], [E.L, 1], [0, 1], [-E.nx, 0, -E.nz]);
    if (isRear) { // fire escape across the middle bays
      const u0 = E.L / 2 - 2.6, u1 = E.L / 2 + 2.6;
      for (let f = 0; f < 5; f++) {
        const y = 4.0 + f * 2.9 + 0.75;
        K.pbox(B, FIRE, E, u0, u1, y - 0.06, y, 0, 1.0);
        K.pbox(B, FIRE, E, u0, u1, y + 0.9, y + 0.94, 0.96, 1.0, { ends: false });
        for (let u = u0; u <= u1 + 1e-3; u += 0.65) K.pbox(B, FIRE, E, u - 0.015, u + 0.015, y, y + 0.92, 0.97, 0.99, { top: false, bottom: false });
        if (f < 4) { const a2 = P3(E, f % 2 ? u0 + 0.3 : u1 - 0.3, y, 0.55), b2 = P3(E, f % 2 ? u1 - 1.5 : u0 + 1.5, y + 2.9, 0.55); const E2 = edgeFrame([a2[0], a2[2]], [b2[0], b2[2]]); void E2; K.pq(B, FIRE, [a2[0], a2[1], a2[2]], [b2[0], b2[1], b2[2]], [b2[0], b2[1] + 0.12, b2[2]], [a2[0], a2[1] + 0.12, a2[2]], [E.nx, 0, E.nz]); }
      }
    }
  }
  // ---- terracotta front (u = 0 at the NE end, 5 bays of 3.81 m)
  {
    const E = EF, Lx = E.L, bw = Lx / 5;
    const G = 5.2, FL = [5.2, 8.4, 11.6], ENT = 14.8, ATT = 16.3, AT1 = 18.45;
    const holes = [];
    for (let k = 0; k < 5; k++) {
      const u = bw * (k + 0.5);
      holes.push({ u0: u - 0.85, u1: u + 0.85, y0: 5.85, y1: 8.1, glass: 'sash', cell: cell() });
      holes.push({ u0: u - 0.8, u1: u + 0.8, y0: 8.95, y1: 10.95, glass: 'sash', cell: cell() });
      holes.push({ u0: u - 0.8, u1: u + 0.8, y0: 12.05, y1: 13.8, glass: 'sash', cell: cell() });
      holes.push({ u0: u - 0.55, u1: u + 0.55, y0: 16.75, y1: 17.9, glass: 'sash', cell: cell() });
    }
    holedWall(B, TERRA, E, 0, G, AT1, holes, { reveal: 0.22, revealMat: TERRA });
    for (const h of holes) K.pbox(B, REVEAL, E, h.u0, h.u1, h.y1 - 0.12, h.y1, -0.22, -0.2, { top: false, bottom: false, ends: false });
    // window surrounds, balustraded floor-2 balconettes, end-bay hoods
    for (const h of holes) {
      B.boxE(TERRA, E, h.u0 - 0.12, h.u1 + 0.12, h.y0 - 0.12, h.y0, 0, 0.1, {});
      B.boxE(TERRA, E, h.u0 - 0.12, h.u0, h.y0, h.y1 + 0.1, 0, 0.06, { bottom: false });
      B.boxE(TERRA, E, h.u1, h.u1 + 0.12, h.y0, h.y1 + 0.1, 0, 0.06, { bottom: false });
      B.boxE(TERRA, E, h.u0 - 0.12, h.u1 + 0.12, h.y1 + 0.1, h.y1 + 0.24, 0, 0.09, {});
    }
    for (let k = 0; k < 5; k++) {
      const u = bw * (k + 0.5);
      // stone balustrade balconette under each floor-2 window
      B.boxE(TERRA, E, u - 1.1, u + 1.1, 5.2, 5.4, 0, 0.5, {});
      K.pbox(B, REVEAL, E, u - 1.0, u + 1.0, 5.4, 5.86, 0, 0.02, { top: false, bottom: false, ends: false });
      for (let b = u - 0.95; b <= u + 0.96; b += 0.17) { B.boxE(TERRA, E, b - 0.045, b + 0.045, 5.4, 5.86, 0.3, 0.42, { top: false, bottom: false }); B.boxE(TERRA, E, b - 0.06, b + 0.06, 5.55, 5.7, 0.28, 0.44, { top: false, bottom: false }); }
      for (const e of [-1, 1]) B.boxE(TERRA, E, u + e * 1.0 - 0.1, u + e * 1.0 + 0.1, 5.4, 5.86, 0, 0.46, { top: false, bottom: false });
      B.boxE(TERRA, E, u - 1.15, u + 1.15, 5.86, 6.02, 0, 0.52, {});
      if (k === 0 || k === 4) { // console-bracketed hoods (cornices) over the floor-3 and floor-4 windows
        for (const hy of [10.95 + 0.24, 13.8 + 0.24]) {
          B.boxE(TERRA, E, u - 1.0, u + 1.0, hy, hy + 0.22, 0, 0.18, {});                // frieze
          B.boxE(TERRA, E, u - 1.2, u + 1.2, hy + 0.22, hy + 0.42, 0, 0.55, {});         // cornice slab
          K.pbox(B, REVEAL, E, u - 1.15, u + 1.15, hy + 0.215, hy + 0.22, 0.18, 0.53, { top: false, ends: false }); // shadow line
          for (const e of [-1, 1]) {
            B.boxE(TERRA, E, u + e * 1.08 - 0.1, u + e * 1.08 + 0.1, hy - 0.55, hy + 0.22, 0, 0.22, {});
            B.boxE(TERRA, E, u + e * 1.08 - 0.1, u + e * 1.08 + 0.1, hy - 0.05, hy + 0.22, 0.22, 0.45, { }); // console scroll
          }
        }
      }
      // recessed spandrel panels between window rows
      for (const [y0, y1] of [[8.35, 8.75], [11.4, 11.85]]) B.boxE(TERRA, E, u - 0.8, u + 0.8, y0, y1, 0, 0.03, { bottom: false });
    }
    // giant pilasters (paired at the ends) floors 2-4 with capitals; short attic pilasters
    for (let k = 0; k <= 5; k++) {
      const u = bw * k, w = 0.36;
      const us = k === 0 ? [0.25, 0.75] : k === 5 ? [Lx - 0.75, Lx - 0.25] : [u - 0.22, u + 0.22];
      for (const c of us) {
        B.boxE(TERRA, E, c - w / 2, c + w / 2, G + 0.2, ENT - 0.35, 0, 0.24, { bottom: true });
        B.boxE(TERRA, E, c - w / 2 - 0.07, c + w / 2 + 0.07, ENT - 0.35, ENT, 0, 0.3, {});
        B.boxE(TERRA, E, c - w / 2 - 0.05, c + w / 2 + 0.05, G + 0.2, G + 0.45, 0, 0.28, {});
        for (const f of [-0.1, 0, 0.1]) K.pbox(B, FLUTE, E, c + f - 0.018, c + f + 0.018, G + 0.6, ENT - 0.55, 0.24, 0.247, { top: false, bottom: false, ends: false }); // flutes
        B.boxE(TERRA, E, c - w / 2, c + w / 2, ATT + 0.1, AT1 - 0.1, 0, 0.1, {});
      }
    }
    // entablature + main cornice, attic coping
    B.boxE(TERRA, E, -0.1, Lx + 0.1, ENT, ENT + 0.5, 0, 0.22, {});
    B.boxE(TERRA, E, -0.2, Lx + 0.2, ENT + 0.5, ENT + 1.0, 0, 0.08, {});
    for (let u = 0.1; u < Lx; u += 0.32) B.boxE(TERRA, E, u, u + 0.14, ENT + 1.0, ENT + 1.18, 0, 0.42, {}); // dentils / modillions
    B.boxE(TERRA, E, -0.35, Lx + 0.35, ENT + 1.18, ATT, 0, 0.75, {});
    B.boxE(TERRA, E, -0.1, Lx + 0.1, AT1, WH, 0, 0.3, {});
    B.boxE(TERRA, E, 0, Lx, AT1 - 0.6, WH, -0.25, 0, { top: false, bottom: false, ends: false, back: true });
    // ground storey: piers, storefront shells (Virtuosity bays 1-2, Rayburn Music bays 4-5), pedimented door bay 3
    const yt = 3.6;
    for (const [a, b] of [[0, 0.55], [2 * bw - 0.3, 2 * bw + 0.3], [3 * bw - 0.3, 3 * bw + 0.3], [Lx - 0.55, Lx]]) B.boxE(TERRA, E, a, b, 0.15, G, 0, 0.12, { bottom: false });
    storefront(E, 0.55, 2 * bw - 0.3, -0.35, 0.15, yt, 1.8);
    storefront(E, 3 * bw + 0.3, Lx - 0.55, -0.35, 0.15, yt, 1.8);
    for (const [a, b] of [[0.55, 2 * bw - 0.3], [3 * bw + 0.3, Lx - 0.55]]) {
      B.quad(TERRA, P3(E, a, yt, 0), P3(E, b, yt, 0), P3(E, b, G, 0), P3(E, a, G, 0), [a, yt], [b, yt], [b, G], [a, G], [E.nx, 0, E.nz]);
      B.quad(TERRA, P3(E, a, yt, -0.35), P3(E, b, yt, -0.35), P3(E, b, yt, 0), P3(E, a, yt, 0), [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
      for (const u of [a, b]) B.quad(TERRA, P3(E, u, 0.15, -0.35), P3(E, u, 0.15, 0), P3(E, u, yt, 0), P3(E, u, yt, -0.35), [0, 0], [0.35, 0], [0.35, yt], [0, yt], u === a ? [E.tx, 0, E.tz] : [-E.tx, 0, -E.tz]);
    }
    // door bay: small pedimented entrance surround between the two shops
    const dc = 2.5 * bw, a = 2 * bw + 0.3, b = 3 * bw - 0.3;
    holedWall(B, TERRA, E, 0, 0.15, G, [{ u0: dc - 0.85, u1: dc + 0.85, y0: 0.15, y1: 3.0, glass: SHOP, cell: -1 }], { reveal: 0.45, revealMat: TERRA, u0: a, u1: b });
    K.pbox(B, DOOR, E, dc - 0.85, dc + 0.85, 0.15, 2.45, -0.45, -0.4, { bottom: false });
    B.quad(SHOP, P3(E, dc - 0.75, 0.2, -0.39), P3(E, dc + 0.75, 0.2, -0.39), P3(E, dc + 0.75, 2.38, -0.39), P3(E, dc - 0.75, 2.38, -0.39), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]);
    B.quad(SHOP, P3(E, dc - 0.85, 2.5, -0.4), P3(E, dc + 0.85, 2.5, -0.4), P3(E, dc + 0.85, 2.95, -0.4), P3(E, dc - 0.85, 2.95, -0.4), [0, 0], [1, 0], [1, 1], [0, 1], [E.nx, 0, E.nz]); // transom
    for (const e of [-1, 1]) { B.boxE(TERRA, E, dc + e * 1.08 - 0.17, dc + e * 1.08 + 0.17, 0.15, 3.25, 0, 0.3, {}); B.boxE(TERRA, E, dc + e * 1.08 - 0.22, dc + e * 1.08 + 0.22, 0.15, 0.55, 0, 0.34, {}); }
    B.boxE(TERRA, E, dc - 1.4, dc + 1.4, 3.25, 3.6, 0, 0.42, {});                     // entablature
    { // triangular pediment with raking cornice and recessed tympanum
      const yb = 3.6, yt = 4.35, hw = 1.5, dF = 0.42;
      const p0 = P3(E, dc - hw, yb, dF), p1 = P3(E, dc + hw, yb, dF), p2 = P3(E, dc, yt, dF);
      B.tri(TERRA, p0, p1, p2, [0, 0], [2 * hw, 0], [hw, yt - yb], [E.nx, 0, E.nz]);
      const q0 = P3(E, dc - hw, yb, 0), q1 = P3(E, dc + hw, yb, 0), q2 = P3(E, dc, yt, 0);
      B.quad(TERRA, q0, q2, p2, p0, [0, 0], [1, 0], [1, 1], [0, 1], [-0.45 * E.tx, 0.9, -0.45 * E.tz]);
      B.quad(TERRA, q2, q1, p1, p2, [0, 0], [1, 0], [1, 1], [0, 1], [0.45 * E.tx, 0.9, 0.45 * E.tz]);
      const ti = 0.22, t0 = P3(E, dc - hw + ti * 2.2, yb + ti * 0.5, dF + 0.005), t1 = P3(E, dc + hw - ti * 2.2, yb + ti * 0.5, dF + 0.005), t2 = P3(E, dc, yt - ti * 1.1, dF + 0.005);
      K.pq(B, FLUTE, t0, t1, t2, t2, [E.nx, 0, E.nz]);
    }
    // ground cornice band (storefront head) and transom zone
    B.boxE(TERRA, E, -0.05, Lx + 0.05, G - 0.45, G, 0, 0.3, {});
  }
  B.flat('roofTar', wpoly, WH - 1.0);
  for (const [x, z] of [[412.0, -352.0], [420.5, -344.5], [406.5, -356.5]]) K.pboxW(B, VENT, x, z, 1.4, 1.0, WH - 1.0, WH - 0.2, Math.atan2(-0.679, 0.734));

  K.flush(B, 'symphony-plaza-east', { maxDraws: 12, maxTris: 60000 });

  // ---------------------------------------------------------------- colliders, label
  K.collide(tpoly, 0, TOP_HI);
  K.collide(wpoly, 0, WH);
  const E = byName.massSE || edgeFrame([401.6, -305.4], [421.9, -286.6]);
  const [tx, , tz] = P3(E, 3.2, 0, 6.5);
  const [ex, , ez] = P3(E, 3.2, 0, -1.6);
  K.label({ name: 'Symphony Plaza East (334 Mass Ave)', zh: '交响广场东楼', poly: tpoly, x: 413, z: -318, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, ex, ez) } });
  K.label({ name: '234–238 Huntington Ave', zh: '亨廷顿大道234–238号', poly: wpoly, x: 414, z: -349, priority: 1 });

  function uvCell(c) { const s = (a, b) => { const cx = c % 4, cy = Math.floor(c / 4); return [(cx + 0.01 + a * 0.98) / 4, 1 - (cy + 1 - 0.01 - b * 0.98) / 4]; }; return [s(0, 0), s(1, 0), s(1, 1), s(0, 1)]; }
}
