// Facade campaign 2026-12-23: geometry is Blender-authored (assets/blender/westvillage/west-village-h.blend -> assets/glb/
// westvillage/west-village-h.glb, built by research/buildings/west-village-h/facades.py). The meshes below are only the
// ?noglb fallback; meta, colliders and the label stay here.
// West Village H (440 Huntington Ave, Huntington Ave x Parker St) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/west-village-h/spec.md + facade-*.json.
// Massing from BPDA BOS-49V8I-Y1CI3-3U42Z (mis-named "West Campus Residence Halls B and C"):
//   glass blade along Huntington (w1008206602) 0-67.5 m; white precast tower body (w1008206603) roof deck 62.0 m with a
//   5.4 m mech screen wall to 67.4 m; 3-storey glass "low wing" along Parker St + podium strip (w1008206604) 14.3 m,
//   long clerestory/skylight 16.5 m. Floor lines from the rectified Huntington facade: 5.6 / 10.1 / 14.3 / 18.6 m,
//   then 13 residential floors of 3.34 m up to the 62.0 m roof (17 storeys).
// NOTE: references (Mapillary 2024-2026) show a blue-green glass + white precast tower, NOT the buff cast stone of WV A-G.
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'West Village H', zh: '西村H楼', region: 'westvillage',
  sources: [
    'mapillary:1442449674624979', 'mapillary:2224997568061013', 'mapillary:1523231289018547',
    'mapillary:1870880023922568', 'mapillary:2347308596071925', 'mapillary:2606663663184703',
    'mapillary:1473138194770294', 'mapillary:1076963078691361', 'mapillary:1055959380852501',
    'mapillary:1578864037334815', 'mapillary:1842807700094143', 'mapillary:438365788765099',
    'mapillary:1963327835073529', 'mapillary:1761016294965777', 'mapillary:1572429439966935',
    'bpda:BOS-49V8I-Y1CI3-3U42Z', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w87905235', 'w1008206602', 'w1008206603', 'w1008206604'];

// ---------------------------------------------------------------- measured constants
const GLASS = '#5f8a88';        // teal-green reflective glass (region-lead review; refs #365873 sunny .. #677778 overcast)
const FRAME = '#aeb5b8';        // clear-anodised curtain wall frames / window frames
const WHITE = '#d5d7d4';        // white precast panels (tower body, low-wing north end)
const GREY = '#a9aeb0';         // light grey metal panels (low-wing south end / courtyard)
const PODIUM = [5.6, 4.5, 4.2, 4.3];                 // 0 -> 18.6
const TYP = Array(13).fill((62.0 - 18.6) / 13);      // 18.6 -> 62.0 (3.338 m)
const FLOORS = [...PODIUM, ...TYP];
const ROOF = 62.0, SCREEN = 67.4, BLADE_TOP = 67.5, LW = 14.3, CLER = 16.5;

// footprints (OSM, game metres)
const BLADE = [[-235.7, 102.3], [-264.3, 117.6], [-262.0, 121.7], [-259.9, 120.7], [-236.9, 108.3], [-233.4, 106.4]];
const BODY = [[-259.9, 120.7], [-258.6, 122.8], [-250.2, 138.3], [-230.7, 128.0], [-227.3, 126.2], [-236.9, 108.3]];
const WING = [[-258.6, 122.8], [-267.3, 127.5], [-267.8, 127.4], [-281.2, 171.7], [-266.1, 176.5], [-265.0, 172.6], [-260.5, 174.1],
  [-251.8, 144.8], [-228.5, 132.5], [-230.7, 128.0], [-250.2, 138.3]];

const OUTLINE = [[-228.5, 132.5], [-230.7, 128.0], [-227.3, 126.2], [-236.9, 108.3], [-233.4, 106.4], [-235.7, 102.3], [-264.3, 117.6], [-262.0, 121.7],
  [-259.9, 120.7], [-258.6, 122.8], [-267.3, 127.5], [-267.8, 127.4], [-270.8, 137.1], [-281.2, 171.7], [-266.1, 176.5], [-265.0, 172.6], [-260.5, 174.1], [-251.8, 144.8]];

// ---------------------------------------------------------------- helpers
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function seg(a, b, u0, u1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [lerp2(a, b, u0 / L), lerp2(a, b, u1 / L)]; }
/** shift a facade line a->b by d metres along its outward normal (negative = into the building) */
function shift(a, b, d) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx;
  return [[a[0] + nx * d, a[1] + nz * d], [b[0] + nx * d, b[1] + nz * d]];
}
/** region-kit edge object for facade a->b (outward = facadeKit convention n = (-t.z, t.x)) */
function E(a, b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, nx = -tz, nz = tx;
  return { a, b, len, tx, tz, nx, nz, angle: Math.atan2(nx, nz) };
}
const curtain = (floors, o = {}) => ({
  wall: { color: GLASS, material: 'glass' }, window: { type: 'curtain', glass: GLASS }, floor_heights: floors,
  curtain: { module_w: o.module ?? 1.62, mullion_w: 0.07, transom_h: o.transom ?? [1.05], spandrel: o.spandrel, spandrel_h: o.spandrel_h ?? 0.75, frame: FRAME },
  lit: o.lit ?? 0.4,
});
const WIN = { w: 1.35, sill: 0.85, head: 2.65, type: 'punched', recess: 0.18, frame: FRAME, glass: GLASS, mullions: { v: 1, h: 0 }, sill_depth: 0 };
/** white precast tower face. floors: list from y0; bays; stagger offsets per floor (m); podiumFloors: taller windows */
function precast(floors, bays, { stagger = null, podium = 0, parapet = SCREEN - ROOF } = {}) {
  const ov = {};
  floors.forEach((_, fi) => {
    const o = {};
    if (fi < podium) o.window = { w: 1.5, sill: 0.9, head: Math.min(3.6, floors[fi] - 0.6), mullions: { v: 1, h: 1 } };
    if (stagger) o.bays = { first_edge_x: (bays.first_edge_x ?? 0) + stagger[fi % stagger.length] };
    ov[fi] = o;
  });
  return {
    wall: { color: WHITE, material: 'precast' }, floor_heights: floors, bays, window: WIN, floor_overrides: ov,
    parapet: parapet > 0 ? { h: parapet, coping: false } : undefined, lit: 0.4,
  };
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('west-village-h');
  const kit = new Kit(ctx, { seed: 'west-village-h' });
  K.mat('wvhFin', { color: '#dfe6e7', rough: 0.45 });   // light fins / rails / coping (one material)
  const wallW = () => kit.bucket('wall', WHITE, 'precast');

  // ============================================================== 1. glass blade along Huntington (w1008206602)
  {
    const [P1, P2, P3, P4, P5, P6] = BLADE;
    const runs = [[P1, P2], [P2, P3], [P3, P4], [P5, P6], [P6, P1]];
    const BASE = 14.3, OUT = 0.6;   // Huntington base (3 storeys) steps out 0.6 m, thin fascia on top
    const floorBands = (a, b, ys, out = 0.1) => { const e = E(a, b); for (const y of ys) B.ledge(e, 0, e.len, y - 0.12, y + 0.12, out, 'wvhFin'); };
    const TYP_Y = TYP.map((_, i) => 18.6 + i * TYP[0]).concat([ROOF]);
    for (const [a, b] of runs) {
      const hunt = a === P1;
      if (hunt) {
        const [oa, ob] = shift(a, b, OUT);
        kit.facade(oa, ob, curtain(PODIUM.slice(1, 3), { transom: [1.1], lit: 0.5 }), { y0: 5.6, y1: BASE });      // projecting glazed base (floors 2-3)
        kit.facade(a, b, curtain([5.6], { transom: [3.6], lit: 0.7 }), { y0: 0, y1: 5.6 });                         // ground storey recessed under it
        B.ledge(E(a, b), 0, E(a, b).len, 5.45, 5.6, OUT, 'mech');                                                  // dark soffit over the ground storey
        kit.facade(a, oa, curtain([BASE - 5.6], { module: OUT, transom: [], lit: 0 }), { y0: 5.6, y1: BASE });               // base end returns
        kit.facade(ob, b, curtain([BASE - 5.6], { module: OUT, transom: [], lit: 0 }), { y0: 5.6, y1: BASE });
        B.ledge(E(a, b), -0.15, E(a, b).len + 0.15, BASE, BASE + 0.35, OUT + 0.35, 'wvhFin');                   // thin overhang / fascia
        kit.facade(a, b, curtain([4.3], { transom: [1.1] }), { y0: BASE, y1: 18.6 });
        const eO = E(oa, ob);
        for (const y of [5.6, 10.1]) B.ledge(eO, 0.2, eO.len - 0.2, y + 1.0, y + 1.08, 0.12, 'wvhFin');      // lounge guard rails
      } else {
        kit.facade(a, b, curtain(PODIUM, { transom: [1.1] }), { y0: 0, y1: 18.6 });                          // lounges / common floors
      }
      kit.facade(a, b, curtain(TYP, { transom: [] }), { y0: 18.6, y1: ROOF });                                 // residential floors
      floorBands(a, b, TYP_Y);                                                                                 // thin light band per floor
      kit.facade(a, b, curtain([BLADE_TOP - ROOF], { transom: [2.7], lit: 0 }), { y0: ROOF, y1: BLADE_TOP }); // crown screen
    }
    B.flat(BLADE, BLADE_TOP, 'roofMembrane');
    ctx.colliders.addPolygon(BLADE, 0, BLADE_TOP);
    { const [oa, ob] = shift(P1, P2, 0.6); ctx.colliders.addPolygon([P1, P2, ob, oa], 5.6, 14.3); }   // projecting base
  }

  // ============================================================== 2. tower body (w1008206603)
  {
    const NE_A = [-227.3, 126.2], NE_B = [-236.9, 108.3];   // facade 0 (az 62)
    const [cnA, cnB] = seg(NE_A, NE_B, 15.7, 20.31);         // glass connector at the north end of the NE face
    const [wA] = seg(NE_A, NE_B, 0, 15.7);
    // NE: white, 5 regular window columns (Mapillary 2606663663184703), floors 0-3 taller podium windows
    kit.facade(NE_A, cnA, precast(FLOORS, { count: 5, width: 3.14, first_edge_x: 0 }, { podium: 4 }), { y0: 0, y1: ROOF });
    // SE (above podium strip) and SW (above low wing): staggered windows (Mapillary 438365788765099 / 1761016294965777)
    const up = [4.3, ...TYP];
    kit.facade([-250.2, 138.3], [-227.3, 126.2], precast(up, { count: 8, width: 3.24, first_edge_x: 0 }, { stagger: [0, 0.9, -0.7] }), { y0: LW, y1: ROOF });
    kit.facade([-258.6, 122.8], [-250.2, 138.3], precast(up, { count: 6, width: 2.93, first_edge_x: 0 }, { stagger: [0.4, -0.5, 0.8] }), { y0: LW, y1: ROOF });
    // glass connector (lounge stack between blade and white body): NE face + short west face
    kit.facade(cnA, cnB, curtain(TYP, { module: 1.55 }), { y0: 18.6, y1: ROOF });
    for (const [a, b] of [[cnA, cnB], [[-259.9, 120.7], [-258.6, 122.8]]]) {           // thin light floor bands (as blade)
      const e = E(a, b); for (let i = 0; i <= TYP.length; i++) { const y = 18.6 + i * TYP[0]; B.ledge(e, 0, e.len, y - 0.12, y + 0.12, 0.1, 'wvhFin'); }
    }
    kit.facade(cnA, cnB, curtain(PODIUM.slice(1), { module: 1.55, transom: [1.1] }), { y0: 5.6, y1: 18.6 });
    kit.facade([-259.9, 120.7], [-258.6, 122.8], curtain(TYP, { module: 1.25 }), { y0: 18.6, y1: ROOF });
    kit.facade([-259.9, 120.7], [-258.6, 122.8], curtain(PODIUM, { module: 1.25 }), { y0: 0, y1: 18.6 });
    // main entrance (lobby, ground floor of the connector): glass recessed 1.2 m under a white portal frame
    {
      const [ga, gb] = shift(cnA, cnB, -1.2), F = kit.frame(cnA, cnB), W = F.len;
      kit.facade(ga, gb, curtain([5.6], { module: 1.15, transom: [2.5], lit: 1 }), { y0: 0, y1: 5.6 });
      const wb = wallW(), fb = kit.bucket('frame', FRAME);
      kit.fbox(F, wb, 0, 0.45, 0, 5.6, -1.2, 0.0, 'nlr');                  // pier against the white body
      kit.fbox(F, wb, W - 0.5, W, 0, 5.6, -1.2, 0.05, 'nlr');              // corner column under the blade
      kit.fbox(F, wb, 0, W, 4.9, 5.6, -1.2, 0.05, 'nd');                   // portal lintel / soffit
      // double doors in the recessed glass
      for (const u of [1.6, 2.6, 3.6]) kit.fbox(F, fb, u - 0.05, u + 0.05, 0, 2.5, -1.2, -1.12, 'nlr');
      for (const u of [1.9, 3.3]) { const p = F.L(u, 0, -0.6); B.box(0.35, 0.06, 0.35, p[0], 4.84, p[2], 0, 'lamp'); }   // soffit downlights
    }
    // roof deck + inner face of the north screen wall (other screen walls = facade parapets)
    B.flat(BODY, ROOF, 'roofMembrane');
    const sA = [-234.72, 112.36], sB = [-257.62, 124.61];
    kit.facade(sB, sA, { wall: { color: WHITE, material: 'precast' }, window: { type: 'none' }, floor_heights: [SCREEN - ROOF] }, { y0: ROOF, y1: SCREEN });
    kit.facade(sA, sB, { wall: { color: WHITE, material: 'precast' }, window: { type: 'none' }, floor_heights: [SCREEN - ROOF] }, { y0: ROOF, y1: SCREEN });
    // rooftop mechanical (BPDA 63.2-67.4 m blocks; Esri: units + frame), local axes of the body
    const r = Math.atan2(0.467, 0.884);   // local +x along the SE face
    B.roofUnits([
      [-247.4, 117.1, 6.9, 3.4, 1.4, r],
      [-243.9, 123.2, 7.2, 7.4, 2.6, r],
      [-240.8, 129.6, 7.4, 4.6, 3.7, r],
      [-235.2, 123.9, 2.8, 6.8, 3.6, r],
      [-235.6, 116.7, 2.3, 5.5, 4.0, r],
      [-250.3, 129.4, 3.4, 14.0, 5.2, r],
    ], ROOF, 'mech');
    ctx.colliders.addPolygon(BODY, 0, SCREEN);
  }

  // ============================================================== 3. low wing along Parker St + podium strip (w1008206604)
  {
    const grey = (floors, bays, win, extra = {}) => ({
      wall: { color: GREY, material: 'metal' }, floor_heights: floors, bays, window: { ...WIN, ...win }, parapet: { h: 0.35, coping: false }, lit: 0.45, ...extra,
    });
    // --- north end (f2): white precast, 3 floors x 3 punched windows (Mapillary 1055959380852501)
    kit.facade([-258.6, 122.8], [-267.3, 127.5], {
      wall: { color: WHITE, material: 'precast' }, floor_heights: [4.7, 4.6, 5.0], bays: { count: 3, width: 2.6, first_edge_x: 1.6 },
      window: { ...WIN, w: 1.6, sill: 0.9, head: 2.9, mullions: { v: 1, h: 1 } }, floor_overrides: { 0: { window: { sill: 0.7, head: 2.9 } } },
      parapet: { h: 0.35, coping: false }, lit: 0.5,
    }, { y0: 0, y1: LW });
    kit.facade([-267.3, 127.5], [-267.8, 127.4], { wall: { color: WHITE, material: 'precast' }, window: { type: 'none' }, floor_heights: [LW], parapet: { h: 0.35, coping: false } }, { y0: 0, y1: LW });

    // --- Parker St face (f3) + west 8 m of the south end (f4): recessed storefront, soffit band, glass with fins
    const PA = [-267.8, 127.4], PB = [-281.2, 171.7], SA = PB, SEnd = [-266.1, 176.5];
    const [sgA, sgB] = seg(SA, SEnd, 0, 8.0);
    for (const [a, b] of [[PA, PB], [sgA, sgB]]) {
      const e = E(a, b);
      const [ra, rb] = shift(a, b, -0.8);
      kit.facade(ra, rb, curtain([5.0], { module: 1.55, transom: [3.4], lit: 0.6 }), { y0: 0, y1: 5.0 });   // storefront
      kit.facade(a, b, curtain([4.1, 4.1], { module: 1.55, transom: [1.0, 2.9] }), { y0: 5.7, y1: 13.9 });  // upper floors
      B.ledge(E(ra, rb), 0, e.len, 5.0, 5.7, 0.95, 'mech');                 // cantilever soffit / dark band
      B.ledge(e, -0.1, e.len + 0.1, 13.9, 14.45, 0.5, 'wvhFin');              // metal coping
      const n = Math.round(e.len / 0.775), du = e.len / n;                 // vertical white-frit glass fins, 2 per module
      for (let k = 1; k < n; k++) {
        const [x, z] = K.at(e, k * du, 0.28);
        B.box(0.05, 8.3, 0.5, x, 5.7, z, e.angle + 0.35, 'wvhFin');
      }
    }
    // storefront recess end returns (north end against the white end wall)
    { const F = kit.frame(PA, PB); kit.fbox(F, wallW(), -0.3, 0, 0, 5.0, -0.8, 0, 'r'); }

    // --- south end, east part (f4 u 8-15.8) + returns: grey metal panels, tall glass slot, service door (Mapillary 1963327835073529)
    const [geA] = seg(SA, SEnd, 8.0, 15.84);
    kit.facade(geA, SEnd, grey([LW], { count: 1, width: 1.0, first_edge_x: 1.2 }, { w: 0.85, sill: 0.4, head: 12.8, mullions: { v: 0, h: 5 } }), { y0: 0, y1: LW });
    { const F = kit.frame(geA, SEnd); kit.fbox(F, kit.bucket('frame', FRAME), 4.2, 6.0, 0, 2.6, 0, 0.04, 'nlru'); }   // service door
    kit.facade(SEnd, [-265.0, 172.6], grey([LW], {}, { type: 'none' }), { y0: 0, y1: LW });
    kit.facade([-265.0, 172.6], [-260.5, 174.1], grey([LW], {}, { type: 'none' }), { y0: 0, y1: LW });

    // --- courtyard faces (f5 east 30.6 m, f6 podium strip SE 26.4 m, NE end 5 m) — no public imagery: glass ground
    //     floor + grey panels with wide punched windows on the low-wing floor lines (UNVERIFIED)
    const court = (a, b) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3.1));
      kit.facade(a, b, grey([5.0, 4.6, 4.7], { count: n, width: L / n, first_edge_x: 0 }, { w: 2.4, sill: 0.9, head: 3.0, mullions: { v: 1, h: 0 } },
        { floor_overrides: { 0: { window: { w: L / n - 0.35, sill: 0.15, head: 3.9, mullions: { v: 1, h: 1 } } } } }), { y0: 0, y1: LW });
    };
    court([-260.5, 174.1], [-251.8, 144.8]);
    court([-251.8, 144.8], [-228.5, 132.5]);
    court([-228.5, 132.5], [-230.7, 128.0]);

    // --- roofs: main 14.3 m, long clerestory / skylight 16.5 m (BPDA 16.0-16.5 m; dark in the 2023 ortho)
    B.flat(WING, LW, 'roofMembrane');
    const eP = E(PA, PB);
    const c0 = K.at(eP, 8, -2.0), c1 = K.at(eP, 36, -2.0), c2 = K.at(eP, 36, -8.5), c3 = K.at(eP, 8, -8.5);
    const cl = [c0, c1, c2, c3];
    const clSpec = { wall: { color: GREY, material: 'metal' }, floor_heights: [CLER - LW], bays: { width: 1.55 }, pilasters: undefined,
      window: { ...WIN, type: 'ribbon', sill: 0.35, head: 1.9, mullions: { v: 0, h: 0 } }, lit: 0.5 };
    for (let i = 0; i < 4; i++) kit.facade(cl[i], cl[(i + 1) % 4], clSpec, { y0: LW, y1: CLER });
    B.flat(cl, CLER, 'glassDark');
    // north end roof (2023 ortho / Esri): screened yard with 3 rows of condenser units
    {
      const units = [];
      for (const u of [2.3, 3.9, 5.5]) for (const w of [-3.1, -5.0, -6.9]) { const [x, z] = K.at(eP, u, w); units.push([x, z, 1.2, 1.1, 1.2, eP.angle]); }
      B.roofUnits(units, LW, 'mech');
      const sc = [[1.2, -2.2], [6.6, -2.2], [6.6, -7.9], [1.2, -7.9]];
      for (let i = 0; i < 4; i++) {
        const p = K.at(eP, ...sc[i]), q = K.at(eP, ...sc[(i + 1) % 4]);
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(q[0] - p[0], q[1] - p[1]) + Math.PI / 2;
        B.box(len, 2.0, 0.08, (p[0] + q[0]) / 2, LW, (p[1] + q[1]) / 2, ang, 'wvhFin');   // louvred screen
      }
    }
    B.roofUnits([[-276.4, 165.8, 2.4, 1.6, 1.3, eP.angle], [-275.2, 169.2, 2.4, 1.6, 1.3, eP.angle], [-262.0, 160.0, 3.0, 2.0, 1.6, eP.angle]], LW, 'mech');
    ctx.colliders.addPolygon(WING, 0, LW + 0.35);
  }

  const km = kit.flush();
  const r = B.flush();
  let tris = r.tris;
  for (const m of km) tris += m.geometry.attributes.position.count / 3;
  K.label({ name: 'West Village H', zh: '西村H楼', poly: OUTLINE, teleport: { x: -266.5, z: 72.0, yaw: 200 } });
  console.log('[b/westvillage/west-village-h]', 'draw calls', km.length + r.drawCalls, '(kit', km.length, '+ B', r.drawCalls + ')', 'tris', Math.round(tris));
}
