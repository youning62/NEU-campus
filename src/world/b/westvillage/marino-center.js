// Roger M. and Michelle S. Marino Recreation Center (1996), 369 Huntington Ave at Gainsborough St — round-2 1:1
// module (westvillage region). Spec & measurements: research/buildings/marino-center/spec.md + facade-*.json.
// Massing from BPDA BOS-VNI5T-D8O6L-1GAK0: 3-storey podium/wings roof 14.5 m (parapet top), gym barrel vault over the
// NE part (springing 17.2 m, crest 19.0 m, axis perpendicular to Huntington), sloped skylight 16.7 m, mech units.
// Facades: buff ashlar cast stone (rock-faced base), curved teal curtain-wall corner with "NORTHEASTERN UNIVERSITY /
// MARINO CENTER", entrance canopy "MARINO RECREATION CENTER", Huntington colonnade of 6 round columns in front of a
// curtain wall + glass canopy, gym arch clerestory. Storefront awnings/signs (Tatte, Anna's, Wollaston's) belong to
// the shop block `marino-huntington-shops`; their sign band areas are left plain (x ranges in spec.md).
import { getKit, Kit } from './_kit/index.js';

export const meta = {
  name: 'Marino Recreation Center', zh: '马里诺健身中心', region: 'westvillage',
  sources: [
    'mapillary:2345386932881120', 'mapillary:2073486616648182', 'mapillary:29085997207737306', 'mapillary:1188382810307830',
    'mapillary:1663060901927913', 'mapillary:4750024205287145', 'mapillary:1778945129883495', 'mapillary:1504006144922560',
    'mapillary:2415766989239422', 'mapillary:1114411698086787', 'mapillary:152844763484147',
    'commons:File:Marino Recreation Center on Huntington Avenue with the Back Bay skyline, Northeastern University, Boston, 2026-12-01.jpg',
    'commons:File:Northeastern University Marino Recreation Center.jpg',
    'commons:File:Marino Center Entrance, Northeastern University.jpg',
    'bpda:BOS-VNI5T-D8O6L-1GAK0', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w29871354'];

// ---------------------------------------------------------------- measured constants (see spec.md)
const STONE = '#d6c8ad';   // warm buff/cream ashlar precast (sun #d7be9c, neutral #cac4b8) - region-lead review
const ROCK = '#c3b49d';    // rock-faced base courses
const LIGHT = '#ddd3c1';   // copings, round columns, fascias
const GLASS = '#2c4648';   // dark reflective teal-green curtain-wall glass (region-lead review)
const FRAME = '#2f363b';   // dark steel (entrance canopy, louvres, fins, fascia)
const MULL = '#9aa0a3';    // silver-grey curtain-wall mullions / window frames
const GRANITE = '#8f8c86', PLANT = '#5a7038';
const ROOF = '#d4d5d1';    // white membrane roof + rooftop units (aerial)
const VAULT = '#464b4d';   // dark standing-seam gym vault (aerial)
const TOP = 14.0;          // podium wall top (parapet to 14.5 = BPDA 14.5)
const PAR = 0.5;
const SPRING = 17.2, CREST = 19.0;   // gym vault (BPDA 17.1-17.5 edges, 19.0 crest)
const GF = 4.6;            // ground-floor storefront head / soffit

// facade-0 frame (Huntington): u along facade 0 from its west end, w inward (north-west)
const A0 = [-95.0, -24.4], T = [0.89489646, -0.44627382], N = [0.44627382, 0.89489646];
const P = (u, w) => [A0[0] + T[0] * u - N[0] * w, A0[1] + T[1] * u - N[1] * w];

// footprint in facadeKit order (outward normal on the right-hand side seen from above = (-t.z, t.x))
const C_E0B = [-56.9, -43.4], C_E1B = [-60.0, -49.1], C_E2B = [-58.8, -49.9], C_E3B = [-84.7, -97.7], C_E4B = [-131.6, -72.5];
const C_E5B = [-121.1, -53.4], C_E6B = [-117.3, -45.8], C_E7B = [-120.3, -44.1], C_E8B = [-119.0, -25.6];
const CURVE = [C_E8B, [-117.3, -24.7], [-115.8, -24.2], [-113.8, -23.7], [-111.1, -23.2], [-107.6, -23.0], [-104.0, -23.1], [-100.8, -23.3], [-97.8, -23.7], A0];

// gym vault footprint (u,w): west wall u = 5, south (arch) wall w = WS, east = facade 1 line, north = facade 2 line
const WS = 6.6, UW = 5.0;
const uE = (w) => 43.8 + (41.9 - 43.8) * (w - 6.7) / (61.0 - 6.7);          // facade 1 line
const wN = (u) => 59.4 + (u + 11.3) * (1.6 / 53.2);                          // facade 2 line
const vaultY = (s) => SPRING + (CREST - SPRING) * (1 - (2 * s - 1) ** 2);

const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function seg(a, b, u0, u1) { const L = dist(a, b); return [lerp2(a, b, u0 / L), lerp2(a, b, u1 / L)]; }
function shift(a, b, d) { // move line a->b by d along its outward normal (negative = inward)
  const L = dist(a, b), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  return [[a[0] - tz * d, a[1] + tx * d], [b[0] - tz * d, b[1] + tx * d]];
}

// ---------------------------------------------------------------- facade specs (mirrors research/.../facade-*.json)
const curtain = (floors, module = 1.5, lit = 0.4) => ({
  wall: { color: GLASS, material: 'glass' }, trim: { color: LIGHT }, window: { type: 'curtain', glass: GLASS },
  floor_heights: floors, curtain: { module_w: module, mullion_w: 0.05, frame: MULL }, lit,
});
const UPPER = curtain(Array(8).fill((TOP - GF) / 8));                 // 4.6 -> 14.0, transoms every 1.175 m
const STORE = curtain([3.45, GF - 3.45], 1.31, 0.6);                  // storefront with transom at 3.45 m
const STORE_C = curtain([3.45, GF - 0.3 - 3.45], 1.45, 0.6);          // recessed corner storefront (under the 0.3 m fascia)
const DOORS = curtain([2.4, GF - 0.3 - 2.4], 1.2, 0.8);
const SLOT = curtain([3.5, 3.5, 3.5, 3.5], 0.9, 0.3);                 // full-height stair glass strips
const COLON = curtain(Array(8).fill((TOP - GF) / 8), 1.31);          // colonnade curtain wall (4 lights per 5.24 m bay)
const stone = (o = {}) => ({
  wall: { color: STONE, material: 'limestone' }, trim: { color: LIGHT },
  base: o.base === false ? undefined : { h: o.baseH ?? 4.0, color: ROCK, depth: 0.07 },
  window: { type: 'none' }, floors: 1, ground_h: 3,
  parapet: o.parapet === false ? undefined : { h: PAR, coping: true }, lit: 0.35, ...o.extra,
});
const PLAIN = stone();
const PLAIN_GYM = stone({ parapet: false });
const GYM_UP = stone({ parapet: false, base: false });
const W_FRAME = { frame: MULL, glass: GLASS, sill_depth: 0.05, recess: 0.14 };
// Gainsborough wing (E5 + E6 = one 30.3 m facade): 3 storeys. Upper floors: three long, deeply recessed ribbon runs
// per floor (slim mullions ~1.5 m); ground: full-height dark storefront glass recessed 0.6 m behind 0.8 m square
// precast piers, plain sign/awning band 3.7-5.0 m left for marino-huntington-shops.
const RUNS = [[0.6, 9.85], [10.45, 19.7], [20.3, 29.7]];          // along E5+E6 (E5 = 0..21.8)
const SHOPS = [[0.5, 7.1], [7.9, 14.5], [15.3, 21.8], [22.6, 29.8]]; // storefront glass, piers between
const F3 = (off, len) => { // off = start of this edge along the combined facade
  const clip = (list) => list.map(([a, b]) => [Math.max(a, off) - off, Math.min(b, off + len) - off]).filter(([a, b]) => b - a > 0.5);
  const run = clip(RUNS), shop = clip(SHOPS);
  return { run, shop };
};
const F2_GYM = (len) => stone({ // rear (gym): rock base with small windows, high clerestory band
  parapet: false,
  extra: {
    floors: undefined, floor_heights: [4.0, 9.6, SPRING - 13.6],
    bays: { count: Math.floor((len - 3) / 1.5), width: 1.5, first_edge_x: 1.5 },
    window: { ...W_FRAME, type: 'punched', w: 1.44, sill: 0.35, head: 2.45, mullions: { v: 0, h: 0 } },
    floor_overrides: {
      0: { bays: { count: Math.floor((len - 2) / 3.6), width: 3.6, first_edge_x: 1.0 }, window: { w: 1.1, sill: 1.5, head: 2.6 } },
      1: { window: { type: 'none' } },
    },
  },
});
const F2_WING = (len) => stone({
  extra: {
    floors: undefined, floor_heights: [4.0, TOP - 4.0],
    bays: { count: Math.floor((len - 2) / 3.6), width: 3.6, first_edge_x: 1.0 },
    window: { ...W_FRAME, type: 'punched', w: 1.1, sill: 1.5, head: 2.6, mullions: { v: 0, h: 0 } },
    floor_overrides: { 1: { window: { type: 'none' } } },
  },
});

// ---------------------------------------------------------------- build
export async function build(ctx) {
  const THREE = ctx.THREE;
  const K = getKit(ctx), B = K.builder('marino-center');
  const fp = K.footprint('w29871354');
  const kit = new Kit(ctx, { seed: 'marino-center' });
  const bWall = kit.bucket('wall', STONE, 'limestone'), bRock = kit.bucket('trim', ROCK, 'limestone');
  const bLight = kit.bucket('trim', LIGHT, 'limestone'), bFrame = kit.bucket('frame', FRAME);
  const bGlass = kit.bucket('glass', GLASS), bGlassLit = kit.bucket('glassLit', GLASS), bMull = kit.bucket('frame', MULL);
  const bGranite = kit.bucket('trim', GRANITE, 'limestone'), bPlant = kit.bucket('roof', PLANT);
  const bRoof = kit.bucket('roof', ROOF), bVault = kit.bucket('roof', VAULT);
  const fac = (a, b, spec, y0, y1) => kit.facade(a, b, spec, { y0, y1 });
  const topBand = (a, b) => { const F = kit.frame(a, b); kit.fbox(F, bLight, 0, F.len, TOP, TOP + PAR, -0.3, 0.04, 'nus'); kit.fbox(F, bLight, -0.05, F.len + 0.05, TOP + PAR, TOP + PAR + 0.1, -0.35, 0.08, 'nud'); };
  const tri = (bk, p, q, r, n) => bk.tri(p, q, r, n, [0, p[1]], [dist([p[0], p[2]], [q[0], q[2]]), q[1]], [dist([p[0], p[2]], [r[0], r[2]]), r[1]]);
  const quad3 = (bk, a, b, c, d, n) => { tri(bk, a, b, c, n); tri(bk, a, c, d, n); };
  function cyl(bk, x, z, r, y0, y1, segs = 14) {
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI * 2, a1 = ((k + 1) / segs) * Math.PI * 2, am = (a0 + a1) / 2;
      const p = (a, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r], n = [Math.cos(am), 0, Math.sin(am)];
      bk.tri(p(a0, y0), p(a1, y0), p(a1, y1), n, [a0 * r, y0], [a1 * r, y0], [a1 * r, y1]);
      bk.tri(p(a0, y0), p(a1, y1), p(a0, y1), n, [a0 * r, y0], [a1 * r, y1], [a0 * r, y1]);
    }
  }
  const FU = kit.frame(P(0, 0), P(1, 0));            // u/w frame: fbox(FU, bk, u0, u1, y0, y1, -w1, -w0)
  const ubox = (bk, u0, u1, w0, w1, y0, y1, faces = 'nslrud') => kit.fbox(FU, bk, u0, u1, y0, y1, -w1, -w0, faces);

  // ---- 1. curved glass corner (Huntington x Gainsborough) + facade 0 up to the entrance bay
  const CORNER = [...CURVE, P(4.6, 0)];
  const cornerLen = CORNER.slice(1).reduce((s, p, i) => s + dist(CORNER[i], p), 0);
  for (let i = 0; i < CORNER.length - 1; i++) {
    const a = CORNER[i], b = CORNER[i + 1], F = kit.frame(a, b);
    fac(a, b, UPPER, GF, TOP);
    const [ra, rb] = shift(a, b, -1.6);
    fac(ra, rb, STORE_C, 0, GF - 0.3);
    kit.fbox(F, bFrame, -0.02, F.len + 0.02, GF - 0.3, GF, -1.65, 0.02, 'nd');   // dark spandrel/fascia band + soffit
    topBand(a, b);
  }
  { // round columns set back behind the glass line, under the fascia band
    let s = 0;
    const L = [0]; for (let i = 1; i < CORNER.length; i++) L.push(L[i - 1] + dist(CORNER[i - 1], CORNER[i]));
    for (let d = 2.2; d < cornerLen - 1.5; d += (cornerLen - 4.4) / 4) {   // 5 round columns (f5 photo)
      let i = 1; while (i < L.length - 1 && L[i] < d) i++;
      const a = CORNER[i - 1], b = CORNER[i], F = kit.frame(a, b), u = d - L[i - 1];
      const c = F.L(u, 0, -0.65); cyl(bLight, c[0], c[2], 0.26, 0, GF - 0.3, 14); ctx.colliders.addCircle(c[0], c[2], 0.3, 0, 4);
      s++;
    }
  }
  // corner-glass lettering (white serif applied letters on the top glass band)
  {
    const wf = { color: '#f4f4f0', font: '600 44px Georgia, "Times New Roman", serif' };
    const put = (txt, i0, i1, y, h, sq) => {
      const a = CURVE[i0], b = CURVE[i1], F = kit.frame(a, b);
      let off = 0; for (let i = i0 + 1; i < i1; i++) off = Math.max(off, (CURVE[i][0] - a[0]) * F.n[0] + (CURVE[i][1] - a[1]) * F.n[1]);
      const m = F.L(F.len / 2, 0, off + 0.15);
      B.sign(txt, { x: m[0], y, z: m[2], rotY: Math.atan2(F.n[0], F.n[1]), h, squash: sq, style: wf });
    };
    put('NORTHEASTERN', 1, 5, 12.55, 1.6, 0.85);
    put('UNIVERSITY', 5, 8, 12.55, 1.6, 0.85);
    put('MARINO  CENTER', 4, 7, 11.85, 0.9, 0.95);
  }

  // ---- 1b. forecourt: low curved granite "NORTHEASTERN UNIVERSITY" wall with a planting bed in front (f5 photos,
  //          Commons 01). Arc parallel to the glass curve, ~7 m out; sidewalk top 0.15.
  {
    const G0 = 0.15, H = 0.95, TH = 0.45, OFF = 7.0, BED = 1.7;
    const pts = [];
    for (let i = 2; i <= 7; i++) { // offset curve vertices along the averaged normal
      const p = CURVE[i], q0 = CURVE[i - 1], q1 = CURVE[i + 1];
      const tx = q1[0] - q0[0], tz = q1[1] - q0[1], l = Math.hypot(tx, tz);
      pts.push([p[0] - (tz / l) * OFF, p[1] + (tx / l) * OFF]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const F = kit.frame(pts[i], pts[i + 1]);
      kit.fbox(F, bGranite, -0.12, F.len + 0.12, G0, G0 + H, -TH, 0, 'nslrud');            // wall
      kit.fbox(F, bGranite, -0.12, F.len + 0.12, G0 + H, G0 + H + 0.08, -TH - 0.04, 0.04, 'nslrud'); // cap
      kit.fbox(F, bGranite, -0.1, F.len + 0.1, G0, G0 + 0.35, BED, BED + 0.25, 'nslrud');   // bed curb
      kit.fbox(F, bPlant, -0.1, F.len + 0.1, G0 + 0.3, G0 + 0.42, 0, BED, 'u');            // planting
    }
    { const F = kit.frame(pts[0], pts[1]); kit.fbox(F, bGranite, -0.35, -0.1, G0, G0 + 0.35, 0, BED + 0.25, 'nslrud'); }
    { const n = pts.length - 1, F = kit.frame(pts[n - 1], pts[n]); kit.fbox(F, bGranite, F.len + 0.1, F.len + 0.35, G0, G0 + 0.35, 0, BED + 0.25, 'nslrud'); }
    ctx.colliders.addPolyline(pts, 0, G0 + H + 0.1);
    const curb = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = dist(a, b); return [p[0] - ((b[1] - a[1]) / l) * (BED + 0.25), p[1] + ((b[0] - a[0]) / l) * (BED + 0.25)]; });
    ctx.colliders.addPolyline(curb, 0, G0 + 0.4);
    // carved letters (dark serif) on the outward face, one word per chord, raised by the chord sagitta
    const word = (txt, i0, i1) => {
      const a = pts[i0], b = pts[i1], F = kit.frame(a, b);
      let off = 0; for (let i = i0 + 1; i < i1; i++) off = Math.max(off, (pts[i][0] - a[0]) * F.n[0] + (pts[i][1] - a[1]) * F.n[1]);
      const m = F.L(F.len / 2, 0, off + 0.02);
      B.sign(txt, { x: m[0], y: G0 + 0.22, z: m[2], rotY: Math.atan2(F.n[0], F.n[1]), h: 0.62, squash: 0.95, style: 'serif' });
    };
    word('NORTHEASTERN', 0, 3); word('UNIVERSITY', 3, 5);
  }

  // ---- 2. facade 0 (Huntington): entrance bay, stone pier, colonnade, east end block
  {
    // entrance bay u 4.6-8.3: recessed glass doors, curtain above, steel louvre canopy with sign
    const [a, b] = [P(4.6, 0), P(8.3, 0)];
    fac(a, b, UPPER, GF, TOP); topBand(a, b);
    const [ra, rb] = shift(a, b, -1.4); fac(ra, rb, DOORS, 0, GF - 0.3);
    const F = kit.frame(a, b);
    kit.fbox(F, bFrame, 0, F.len, GF - 0.3, GF, -1.4, 0.02, 'nd');
    kit.fbox(F, bRock, -0.01, 0.01, 0, GF - 0.3, -1.4, 0, 'r');                    // left reveal
    ubox(bFrame, 4.3, 8.6, -2.8, 0, GF - 0.15, GF + 0.42, 'nslrud');               // canopy box fascia
    for (let k = 0; k < 7; k++) ubox(bFrame, 4.4, 8.5, -2.6 + k * 0.36, -2.6 + k * 0.36 + 0.14, GF - 0.45, GF - 0.15, 'nslrd'); // louvres
    for (let k = 0; k < 3; k++) { const u = 5.2 + k * 1.3, m = FU.L(u, 0, 1.2); bGlassLit.tri([m[0] - 0.15, GF - 0.46, m[2] - 0.15], [m[0] + 0.15, GF - 0.46, m[2] - 0.15], [m[0] + 0.15, GF - 0.46, m[2] + 0.15], [0, -1, 0], [0, 0], [1, 0], [1, 1]); }
    const cm = FU.L(6.45, 0, 2.83);
    B.sign('MARINO  RECREATION  CENTER', { x: cm[0], y: GF - 0.05, z: cm[2], rotY: Math.atan2(N[0], N[1]), h: 0.36, squash: 0.95, style: { color: '#f2f2ee', font: '500 44px Georgia, "Times New Roman", serif' } });
    // stone pier u 8.3-10.4 (rock-faced to 4.6 m, smooth ashlar to the coping)
    ubox(bRock, 8.3, 10.4, -0.45, 0, 0, GF, 'nlr');
    ubox(bWall, 8.3, 10.4, -0.45, 0, GF, TOP + PAR + 0.3, 'nlru');
    ubox(bLight, 8.25, 10.45, -0.5, 0, TOP + PAR + 0.3, TOP + PAR + 0.42, 'nlrud');
    // colonnade u 10.4-40.0: storefront + curtain wall, 6 round columns in front, glass canopy at the column heads
    const [c0, c1] = [P(10.4, 0), P(40.0, 0)];
    fac(c0, c1, STORE, 0, GF); fac(c0, c1, COLON, GF, TOP); topBand(c0, c1);
    for (let k = 0; k <= 4; k++) { const u = 10.9 + 5.24 * k + 2.62; ubox(bFrame, u - 0.1, u + 0.1, -0.3, 0, GF, 13.6, 'nlr'); } // dark fins between bays
    for (let k = 0; k < 6; k++) {
      const u = 10.9 + 5.24 * k, [x, z] = FU.L(u, 0, 1.3).filter((_, i) => i !== 1);
      cyl(bLight, x, z, 0.34, 0.15, 13.3);
      cyl(bLight, x, z, 0.26, 13.3, 13.65, 10);
      ctx.colliders.addCircle(x, z, 0.4, 0, 13.6);
    }
    ubox(bGlass, 8.3, 40.3, -2.5, 0, 13.65, 13.7, 'ud');                          // glass canopy
    ubox(bFrame, 8.3, 40.3, -2.6, -2.4, 13.55, 13.8);                              // front edge beam
    for (let u = 8.4; u <= 40.3; u += 2.62) ubox(bFrame, u - 0.05, u + 0.05, -2.5, 0, 13.6, 13.68, 'lrd');
    // east end block u 40.0-42.6 (+ return edges)
    fac(P(40.0, 0), C_E0B, PLAIN, 0, TOP);
    fac(C_E0B, C_E1B, PLAIN, 0, TOP);
    fac(C_E1B, C_E2B, PLAIN, 0, TOP);
  }

  // ---- 3. facade 1 (east, gym side wall to the vault springing)
  fac(C_E2B, C_E3B, PLAIN_GYM, 0, SPRING);
  { const F = kit.frame(C_E2B, C_E3B); kit.fbox(F, bLight, -0.05, F.len, SPRING - 0.25, SPRING, 0, 0.1, 'nud'); }

  // ---- 4. facade 2 (rear): gym part to 17.2 m with clerestory band, wing part 14.0 m
  {
    const L4 = dist(C_E3B, C_E4B), gymL = 36.9;
    const [g0, g1] = seg(C_E3B, C_E4B, 0, gymL), [w0, w1] = seg(C_E3B, C_E4B, gymL, L4);
    fac(g0, g1, F2_GYM(gymL), 0, SPRING);
    { const F = kit.frame(g0, g1); kit.fbox(F, bLight, 0, F.len, SPRING - 0.25, SPRING, 0, 0.1, 'nud'); }
    fac(w0, w1, F2_WING(L4 - gymL), 0, TOP);
  }

  // ---- 5. facade 3 (Gainsborough St wing: storefronts + ribbon windows)
  {
    const L5 = dist(C_E4B, C_E5B);
    for (const [a, b, off] of [[C_E4B, C_E5B, 0], [C_E5B, C_E6B, L5]]) {
      const len = dist(a, b), { run, shop } = F3(off, len), F = kit.frame(a, b);
      // wall with holes: storefronts (0..3.7, recess 0.6) and ribbon runs (8.0-9.3 / 12.2-13.4, recess 0.4)
      const holes = [...shop.map(([u0, u1]) => [u0, u1, 0, 3.7, 0.6]), ...run.flatMap(([u0, u1]) => [[u0, u1, 8.0, 9.3, 0.4], [u0, u1, 12.2, 13.4, 0.4]])];
      kit.wallWithHoles(F, bWall, 0, len, 0, TOP, holes);
      for (const [u0, u1, y0, y1, r] of holes) {
        kit.quad(F, bWall, 'r', u0 - 0.001, u0, y0, y1, -r, 0); kit.quad(F, bWall, 'l', u1, u1 + 0.001, y0, y1, -r, 0);
        kit.quad(F, bWall, 'd', u0, u1, y1, y1 + 0.001, -r, 0); if (y0 > 0) kit.quad(F, bLight, 'u', u0, u1, y0 - 0.001, y0, -r, 0.03);
        const n = Math.max(1, Math.round((u1 - u0) / (y0 > 0 ? 1.5 : 1.65)));
        for (let k = 0; k < n; k++) kit.quad(F, (k * 7 + Math.round(y0)) % 3 === 0 ? bGlassLit : bGlass, 'n', u0 + (u1 - u0) * k / n, u0 + (u1 - u0) * (k + 1) / n, y0, y1, -r, -r);
        for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n; kit.fbox(F, bMull, Math.max(u0, u - 0.025), Math.min(u1, u + 0.025), y0, y1, -r, -r + 0.05, 'nlr'); }
        kit.fbox(F, bMull, u0, u1, y0, y0 + 0.05, -r, -r + 0.05, 'nu'); kit.fbox(F, bMull, u0, u1, y1 - 0.05, y1, -r, -r + 0.05, 'nd');
        if (y0 === 0) kit.fbox(F, bMull, u0, u1, 2.85, 2.9, -r, -r + 0.05, 'nud');
      }
      kit.fbox(F, bRock, -0.06, len + 0.06, -0.3, 0.6, 0, 0.06, 'nud');      // low base course on the piers
      // parapet + coping
      kit.fbox(F, bWall, 0, len, TOP, TOP + PAR, -0.3, 0, 'nus'); kit.fbox(F, bLight, -0.05, len + 0.05, TOP + PAR, TOP + PAR + 0.12, -0.35, 0.05, 'nud');
    }
  }

  // ---- 6. glass slot + pylon + facade 4 (sign wall)
  {
    fac(C_E6B, C_E7B, SLOT, 0, TOP); topBand(C_E6B, C_E7B);
    const L8 = dist(C_E7B, C_E8B);
    const [p0, p1] = seg(C_E7B, C_E8B, 0, 1.0), [s0, s1] = seg(C_E7B, C_E8B, 1.0, 3.6), [w0, w1] = seg(C_E7B, C_E8B, 3.6, L8 - 0.6), [d0, d1] = seg(C_E7B, C_E8B, L8 - 0.6, L8);
    fac(s0, s1, SLOT, 0, TOP); topBand(s0, s1);
    fac(w0, w1, PLAIN, 0, TOP);
    fac(d0, d1, SLOT, 0, TOP); topBand(d0, d1);
    const F8 = kit.frame(C_E7B, C_E8B);
    kit.fbox(F8, bWall, 0, 1.0, 0, 17.0, -0.6, 0.35, 'nlrus');                     // pylon
    kit.fbox(F8, bLight, -0.05, 1.05, 17.0, 17.15, -0.65, 0.4, 'nlrud');
    ctx.colliders.addBox(...F8.L(0.5, 0, -0.1).filter((_, i) => i !== 1), 1.0, 1.0, Math.atan2(F8.n[0], F8.n[1]), 0, 17);
    // sign (dark bronze serif letters), centred on the stone wall
    const sf = { color: '#3d3226', font: '600 44px Georgia, "Times New Roman", serif' };
    const m1 = F8.L(3.6 + (L8 - 4.2) * 0.5, 0, 0.0), rot = Math.atan2(F8.n[0], F8.n[1]);
    B.sign('ROGER M. AND MICHELLE S. MARINO', { x: m1[0], y: 4.8, z: m1[2], rotY: rot, h: 1.1, squash: 1.05, style: sf, off: 0.04 });
    const m2 = F8.L(3.6 + (L8 - 4.2) * 0.52, 0, 0.0);
    B.sign('RECREATION CENTER', { x: m2[0], y: 4.17, z: m2[2], rotY: rot, h: 1.1, squash: 1.05, style: sf, off: 0.04 });
  }

  // ---- 7. podium roof + gym vault + skylight + rooftop units
  {
    const shape = new THREE.Shape(fp.p.map(([x, z]) => new THREE.Vector2(x, -z)));
    const rg = new THREE.ShapeGeometry(shape); rg.rotateX(-Math.PI / 2);
    const pos = rg.attributes.position, idx = rg.index.array;
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [pos.getX(i), TOP + 0.02, pos.getZ(i)]);
      bRoof.tri(v[0], v[1], v[2], [0, 1, 0], [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]]);
    }
    // gym west wall (above the wing roof) and south arch wall (glass clerestory)
    fac(P(UW, wN(UW)), P(UW, WS), GYM_UP, TOP, SPRING);
    { const F = kit.frame(P(UW, wN(UW)), P(UW, WS)); kit.fbox(F, bLight, 0, F.len, SPRING - 0.25, SPRING, 0, 0.1, 'nud'); }
    const NS = 24, S = [], Nn = [];
    for (let i = 0; i <= NS; i++) {
      const s = i / NS, y = vaultY(s);
      const us = UW + s * (uE(WS) - UW);
      let w = 60; for (let it = 0; it < 3; it++) w = wN(UW + s * (uE(w) - UW));
      const un = UW + s * (uE(w) - UW);
      S.push({ u: us, y, p: P(us, WS) }); Nn.push({ u: un, w, y, p: P(un, w) });
    }
    const nS = [N[0], 0, N[1]];
    for (let i = 0; i < NS; i++) {
      const a = S[i], b = S[i + 1], c = Nn[i + 1], d = Nn[i];
      const A = [a.p[0], a.y, a.p[1]], Bp = [b.p[0], b.y, b.p[1]], C = [c.p[0], c.y, c.p[1]], D = [d.p[0], d.y, d.p[1]];
      const e1 = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], e2 = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
      let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const l = Math.hypot(...n); n = n.map((v) => v / l); if (n[1] < 0) n = n.map((v) => -v);
      bVault.tri(A, Bp, C, n, [a.u, 0], [b.u, 0], [b.u, 50]); bVault.tri(A, C, D, n, [a.u, 0], [b.u, 50], [a.u, 50]);
      // south arch: glass from the podium roof up to the vault edge, light fascia along the arch
      quad3(bGlass, [a.p[0], TOP, a.p[1]], [b.p[0], TOP, b.p[1]], Bp, A, nS);
      const o = (p, y, dw) => { const q = P(p.u, WS - dw); return [q[0], y, q[1]]; };
      quad3(bLight, o(a, a.y - 0.45, 0.06), o(b, b.y - 0.45, 0.06), o(b, b.y + 0.05, 0.06), o(a, a.y + 0.05, 0.06), nS);
      quad3(bLight, o(a, a.y + 0.05, 0.06), o(b, b.y + 0.05, 0.06), o(b, b.y + 0.05, -0.3), o(a, a.y + 0.05, -0.3), [0, 1, 0]);
      // north gable on the facade-2 line (stone)
      const F2 = kit.frame(C_E3B, C_E4B), n2 = [F2.n[0], 0, F2.n[1]];
      quad3(bWall, [d.p[0], SPRING, d.p[1]], [c.p[0], SPRING, c.p[1]], C, D, n2);
      quad3(bLight, [d.p[0] + F2.n[0] * 0.06, d.y - 0.3, d.p[1] + F2.n[1] * 0.06], [c.p[0] + F2.n[0] * 0.06, c.y - 0.3, c.p[1] + F2.n[1] * 0.06], [c.p[0] + F2.n[0] * 0.06, c.y + 0.05, c.p[1] + F2.n[1] * 0.06], [d.p[0] + F2.n[0] * 0.06, d.y + 0.05, d.p[1] + F2.n[1] * 0.06], n2);
    }
    // arch clerestory mullions + transom
    const FS = kit.frame(P(UW, WS), P(uE(WS), WS));
    for (let u = 1.5; u < FS.len - 0.5; u += 1.5) { const s = u / FS.len; kit.fbox(FS, bMull, u - 0.025, u + 0.025, TOP, vaultY(s) - 0.4, 0, 0.06, 'nlr'); }
    kit.fbox(FS, bMull, 0, FS.len, 15.6, 15.65, 0, 0.06, 'nud');
    kit.fbox(FS, bLight, 0, FS.len, TOP, TOP + 0.35, 0, 0.1, 'nu');
    // sloped skylight between corner block and wing (BPDA 15-16.7 m), glazed slope + frame
    {
      const u0 = -13.4, u1 = 4.4, wa = 26.3, wb = 29.3, ya = TOP + 0.6, yb = 16.7;
      const p = (u, w, y) => { const q = P(u, w); return [q[0], y, q[1]]; };
      const sl = [0, (wb - wa), (yb - ya)], ln = Math.hypot(...sl), ns = [N[0] * sl[2] / ln, sl[1] / ln, N[1] * sl[2] / ln];
      quad3(bGlass, p(u0, wa, ya), p(u1, wa, ya), p(u1, wb, yb), p(u0, wb, yb), ns);
      for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 10) quad3(bFrame, p(u - 0.05, wa, ya + 0.04), p(u + 0.05, wa, ya + 0.04), p(u + 0.05, wb, yb + 0.04), p(u - 0.05, wb, yb + 0.04), ns);
      ubox(bFrame, u0, u1, wa - 0.1, wa, TOP, ya, 'nlru');
      ubox(bFrame, u0, u1, wb, wb + 0.1, TOP, yb, 'slru');
      for (const u of [u0, u1]) { const q = [p(u, wa, TOP), p(u, wb, TOP), p(u, wb, yb), p(u, wa, ya)]; quad3(bFrame, ...q, [u === u0 ? -T[0] : T[0], 0, u === u0 ? -T[1] : T[1]]); }
    }
    // rooftop units (Esri / BPDA): [u, w, lenU, lenW, h]
    for (const [u, w, lu, lw, h] of [[-3.0, 54.9, 7, 2.5, 2.8], [-2.4, 50.1, 9, 3, 3.0], [-1.3, 38.8, 10, 3, 3.2], [-2.3, 34.0, 9, 3, 3.0], [2.3, 44.5, 2.5, 7, 2.6], [-4.0, 44.5, 6, 6, 1.1], [-8.5, 15.5, 2.2, 2.2, 1.0], [-3.0, 19.0, 1.4, 1.4, 0.8]]) {
      ubox(bRoof, u - lu / 2, u + lu / 2, w - lw / 2, w + lw / 2, TOP, TOP + h, 'nslru');
    }
  }

  ctx.colliders.addPolygon(fp.p, 0, CREST);
  ctx.colliders.addBox(...FU.L(9.35, 0, 0.22).filter((_, i) => i !== 1), 2.1, 0.45, Math.atan2(N[0], N[1]), 0, 15);

  const km = kit.flush();
  // Private dark teal-green glass (facadeKit's shared glass role adds a 0.32 sky-tint day emissive that washes the
  // colour out). Same meshes -> same draw calls. Vertex colours darken the Gainsborough storefront glass to ~#1b2426.
  {
    const base = new THREE.Color('#22383a'), warm = new THREE.Color('#ffd49a');
    const mk = () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0.1, vertexColors: true, emissive: base.clone(), emissiveIntensity: 0.06 });
    const gDay = mk(), gLit = mk(); gDay.name = 'marino-glass'; gLit.name = 'marino-glassLit';
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const dark = new THREE.Color('#1b2426');
    for (const m of km) {
      const nm = m.material.name || '';
      if (!nm.startsWith('glass|' + GLASS) && !nm.startsWith('glassLit|' + GLASS)) continue;
      const pos = m.geometry.attributes.position, col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const shop = y < 3.8 && Math.min(segD(x, z, C_E4B, C_E5B), segD(x, z, C_E5B, C_E6B)) < 1.0;
        const c = shop ? dark : base; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m.material = nm.startsWith('glassLit') ? gLit : gDay;
    }
    ctx.time.onChange((t) => {
      gDay.emissiveIntensity = 0.06 * (1 - t.night) + 0.03 * t.night;
      gLit.emissive.copy(base).lerp(warm, t.night); gLit.emissiveIntensity = 0.06 + (1.1 - 0.06) * t.night;
    });
  }
  const r = B.flush();
  let tris = r.tris; for (const m of km) tris += m.geometry.attributes.position.count / 3;
  K.label({ name: 'Marino Recreation Center', zh: '马里诺健身中心', poly: fp.p, teleport: { x: -122, z: -6, yaw: 312 } });
  console.log('[b/westvillage/marino-center]', 'draw calls', km.length + r.drawCalls, '(kit', km.length, '+ B', r.drawCalls + ')', 'tris', Math.round(tris));
}
