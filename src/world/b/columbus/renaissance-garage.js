// Renaissance Park Garage (OSM "Rennaissance Parking Garage", 835 Columbus Ave / BPDA 1125 Tremont St), Northeastern
// University. Round-2 1:1 rebuild. Spec: research/buildings/renaissance-garage/spec.md (+ facades/*.json).
//
// 10-deck split-level precast garage. The street (SE) face on Columbus Ave is dressed as an office block: brick base with
// tall grilled bays (0-10 m), six rows of small punched grilled windows in beige precast (10-28.3 m) and a louvred metal
// roof screen (28.3-31 m); the central 14 m bay holds the EXIT / ENTER vehicle openings, the "RENAISSANCE PARK GARAGE"
// fascia and light metal cladding with mesh openings and a sunburst emblem. Glass stair towers stand at the east corner
// (37.8 m, wide face on the NE side) and at the south end (36.6 m, recessed 2 m, maroon canopy). The NE, NW and SW faces
// are open-deck precast (spandrels), the SW corner is a blank drum facing the Ruggles vault.
// Decks: helix of sloped half-decks (pitch 3.05 m): SE half rises 1.525 m from the SW to the NE turnaround, the NW half
// rises back to the next level at the SW turnaround. BPDA BOS-PIYDC-YP7J2-0MC2Q: decks 27.5-30.5, towers 36.5 / 38.
import { makeKit, signs, label, nightGlow, THREE } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';
import { precastTex, brickTex, grilleTex, deckTex, ceilTex, metalAtlas, MA, glassAtlas, GA, makeAcc } from './_renaissance-garage/tex.js';

export const meta = {
  name: 'Renaissance Park Garage',
  zh: '文艺复兴公园停车楼',
  region: 'columbus',
  sources: [
    'mapillary:901412083773275', 'mapillary:956402051852638', 'mapillary:1032758749840474', 'mapillary:4150910728546896',
    'mapillary:1647740433512667', 'mapillary:1025408410535073', 'mapillary:1180670831063080', 'mapillary:1651676373273191',
    'mapillary:2146450875978440', 'mapillary:1828017018343729', 'mapillary:38251263401185926', 'mapillary:466912274377126',
    'mapillary:2324110795058493', 'mapillary:1441794854645829', 'mapillary:1730569048627814', 'mapillary:515372402968288',
    'commons:File:Ruggles station aerial view, December 2018.JPG',
    'bpda:BOS-PIYDC-YP7J2-0MC2Q', 'bpda:ortho-2023', 'esri:world-imagery (roof reference only)',
  ],
};
export const replaces = ['w301680529', 'Rennaissance Parking Garage'];
export const hidesAreas = [{ name: 'Rennaissance Parking Garage', k: 'amenity=parking', near: [66, 389], r: 30 }];

// ------------------------------------------------------------------ frame & measured data
const POLY = [[25.9, 403.3], [26.8, 402.4], [28.2, 400.8], [55.6, 370.4], [67.8, 357.2], [75.0, 349.4], [76.2, 350.6], [80.4, 346.4], [106.8, 369.3], [80.0, 398.5], [74.4, 404.9], [54.0, 427.7], [52.5, 426.4], [46.3, 433.9], [44.7, 432.2], [43.5, 430.8], [41.3, 433.1], [40.8, 433.4], [40.2, 433.4], [39.4, 433.3], [39.0, 433.2], [38.7, 433.1], [38.3, 432.9], [37.6, 432.5], [37.2, 432.2], [36.8, 431.9], [36.5, 431.7], [36.0, 431.3], [35.5, 430.7], [35.0, 430.2], [34.5, 429.5]];
const A2 = [54.0, 427.7];
const T = [0.670654, -0.741769];          // along the SE face (SW -> NE)
const N = [0.741769, 0.670654];           // SE face outward normal
const W = (s, d) => [A2[0] + T[0] * s - N[0] * d, A2[1] + T[1] * s - N[1] * d];
const SD = (x, z) => { const rx = x - A2[0], rz = z - A2[1]; return [rx * T[0] + rz * T[1], -(rx * N[0] + rz * N[1])]; };

const H = 3.05, HH = H / 2;               // level pitch, half level
const S0 = 5.5, S1 = 66;                  // SW / NE turnaround limits (s)
const DS = 17.4;                          // split line between SE and NW half-decks (d)
const SLAB = 0.3;
const ySE = (k, s) => (k === 0 ? (s < 50 ? 0 : HH * Math.min(1, (s - 50) / (S1 - 50))) : H * k + HH * Math.min(1, Math.max(0, (s - S0) / (S1 - S0))));
const yNW = (k, s) => H * k + HH + HH * Math.min(1, Math.max(0, (S1 - s) / (S1 - S0)));
const TOP_SE = 28.3, SCREEN = 31.0, TOP_SW = 28.55, TOP_NE = 30.1;
const LEFT_C = Array.from({ length: 9 }, (_, i) => 2.2 + 3.2 * i);     // SE window columns, s 0-30
const RIGHT_C = Array.from({ length: 9 }, (_, i) => 46.43 + 3.2 * i);  // SE window columns, s 44-74.45
const WIN_HEAD = [12.45, 15.5, 18.55, 21.6, 24.65, 27.7];
const BAY0 = 30, BAY1 = 44, EXIT = [30.6, 35.8], ENTER = [38.2, 43.4], DOOR_H = 3.6;
const TE = { s0: 74.45, d0: -0.45, d1: 10.9, top: 37.8, cap: 34.2 };                 // east tower (NE edge follows the NE face)
const TS = { top: 36.6, cap: 33.4 };                                                    // south tower
const P = {   // key footprint vertices
  e: [106.8, 369.3], n1: [80.4, 346.4], n2: [76.2, 350.6], n3: [75.0, 349.4], w: [25.9, 403.3], d0: [34.5, 429.5],
  d1: [41.3, 433.1], k1: [43.5, 430.8], k2: [44.7, 432.2], t1: [46.3, 433.9], t2: [52.5, 426.4], s: [54.0, 427.7],
};
const neS = (d) => 78.7 - 0.0201 * d;                 // NE face line s(d)
const nwD = (s) => 37.2 - (0.3 * (s + 0.74)) / 72.94;  // NW face line d(s)

// ------------------------------------------------------------------ geometry helpers
function frame(a, b, out) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = [dx / L, dz / L];
  let n = [-t[1], t[0]];
  if (out) n = out;
  else { const m = [(a[0] + b[0]) / 2 + n[0] * 0.3, (a[1] + b[1]) / 2 + n[1] * 0.3]; if (pointInPoly(m[0], m[1], POLY)) n = [-n[0], -n[1]]; }
  return { a, b, t, n, L, P: (u, y, w) => [a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w] };
}
const UVP = (su = 3.2, sv = H, uo = 0, vo = 0) => (dir, u, y, w) => (dir === 'y' || dir === '-y' ? [(u - uo) / su, w / sv] : dir === 't' || dir === '-t' ? [w / su, (y - vo) / sv] : [(u - uo) / su, (y - vo) / sv]);
const UVC = (uv) => () => uv;

export async function build(ctx) {
  const K = makeKit(ctx, 'renaissance-garage');
  const A = makeAcc();
  const S = signs(ctx);

  // ---- materials (8 keys + 1 sign page = 9 draw calls)
  K.defMat('rnPrecast', new THREE.MeshStandardMaterial({ map: precastTex(), roughness: 0.9 }));
  K.defMat('rnBrick', new THREE.MeshStandardMaterial({ map: brickTex(), roughness: 0.92 }));
  const gt = grilleTex();
  const grille = new THREE.MeshStandardMaterial({ map: gt.map, emissiveMap: gt.emissiveMap, emissive: new THREE.Color(1, 0.9, 0.72), emissiveIntensity: 0, roughness: 0.7, metalness: 0.2 });
  nightGlow(ctx, grille, 1.6);
  K.defMat('rnGrille', grille, { cast: false });
  K.defMat('rnDeck', new THREE.MeshStandardMaterial({ map: deckTex(), roughness: 0.95 }));
  const ct = ceilTex();
  const ceil = new THREE.MeshStandardMaterial({ map: ct.map, emissiveMap: ct.emissiveMap, emissive: new THREE.Color(1, 0.96, 0.86), emissiveIntensity: 0.3, roughness: 0.95 });
  ctx.time.onChange((t) => { ceil.emissiveIntensity = 0.3 + t.night * 1.4; });
  K.defMat('rnCeil', ceil, { cast: false });
  K.defMat('rnMetal', new THREE.MeshStandardMaterial({ map: metalAtlas(), roughness: 0.45, metalness: 0.35 }));
  const ga = glassAtlas();
  // private glass: dark teal like the photos (the facadeKit glass role's sky-tint day emissive would wash it out)
  const glass = new THREE.MeshStandardMaterial({ map: ga.map, emissiveMap: ga.emissiveMap, emissive: new THREE.Color(1, 0.9, 0.75), emissiveIntensity: 0, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.88 });
  nightGlow(ctx, glass, 1.0);
  K.defMat('rnGlass', glass, { cast: false });
  K.defMat('rnRed', new THREE.MeshStandardMaterial({ color: 0x7c2a2e, roughness: 0.6, metalness: 0.2 }));

  // ---- low-level emitters (frame F from frame(); dir: n,-n,t,-t,y,-y)
  const fq = (F, key, dir, u0, u1, y0, y1, w0, w1, uvf = UVP()) => {
    const Pp = F.P; let p, nrm;
    const nt = [F.t[0], 0, F.t[1]], nn = [F.n[0], 0, F.n[1]];
    if (dir === 'n' || dir === '-n') { const w = dir === 'n' ? w1 : w0; p = [[u0, y0, w], [u1, y0, w], [u1, y1, w], [u0, y1, w]]; nrm = dir === 'n' ? nn : nn.map((c) => -c); }
    else if (dir === 't' || dir === '-t') { const u = dir === 't' ? u1 : u0; p = [[u, y0, w0], [u, y0, w1], [u, y1, w1], [u, y1, w0]]; nrm = dir === 't' ? nt : nt.map((c) => -c); }
    else { const y = dir === 'y' ? y1 : y0; p = [[u0, y, w0], [u1, y, w0], [u1, y, w1], [u0, y, w1]]; nrm = dir === 'y' ? [0, 1, 0] : [0, -1, 0]; }
    A.quad(key, ...p.map((q) => Pp(...q)), nrm, ...p.map((q) => uvf(dir, q[0], q[1], q[2])));
  };
  const box = (F, key, u0, u1, y0, y1, w0, w1, faces = 'n,t,-t,y', uvf) => { for (const f of faces.split(',')) fq(F, key, f, u0, u1, y0, y1, w0, w1, uvf); };
  // wall face at w with rectangular holes [[ua,ub,ya,yb],..]
  const wallHoles = (F, key, u0, u1, y0, y1, holes, w = 0, uvf = UVP(), dir = 'n') => {
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      const cut = holes.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).map((h) => [h[0], h[1]]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [ha, hb] of cut) { if (ha > u) fq(F, key, dir, u, ha, ya, yb, w, w, uvf); u = Math.max(u, hb); }
      if (u < u1) fq(F, key, dir, u, u1, ya, yb, w, w, uvf);
    }
  };
  // opening reveals (jambs/sill/head) from w0 (back) to w1 (front); optional back panel
  const reveal = (F, key, [ua, ub, ya, yb], w0, w1, uvf = UVP(), back = null, backUv = null) => {
    fq(F, key, 't', ua, ua, ya, yb, w0, w1, uvf); fq(F, key, '-t', ub, ub, ya, yb, w0, w1, uvf);
    fq(F, key, 'y', ua, ub, ya, ya, w0, w1, uvf); fq(F, key, '-y', ua, ub, yb, yb, w0, w1, uvf);
    if (back) fq(F, back, 'n', ua, ub, ya, yb, w0, w0, backUv || UVC([0.25, 0.5]));
  };
  // sloped strip along a frame: y0(u) / y1(u) linear between ua and ub; faces outer/inner/top/bottom
  const quadH = (key, p0, p1, p2, p3, hint, uv) => {
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const L = Math.hypot(...n) || 1; n = n.map((c) => c / L);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = n.map((c) => -c);
    A.quad(key, p0, p1, p2, p3, n, ...(uv || [[0, 0], [1, 0], [1, 1], [0, 1]]));
  };
  const strip = (F, key, ua, ub, y0a, y0b, y1a, y1b, w0, w1, { faces = 'n,-n,y,-y', su = 3.2, sv = H } = {}) => {
    const Pp = F.P, nn = [F.n[0], 0, F.n[1]];
    const uv = (u, y) => [u / su, y / sv];
    for (const f of faces.split(',')) {
      if (f === 'n' || f === '-n') {
        const w = f === 'n' ? w1 : w0;
        quadH(key, Pp(ua, y0a, w), Pp(ub, y0b, w), Pp(ub, y1b, w), Pp(ua, y1a, w), f === 'n' ? nn : nn.map((c) => -c), [uv(ua, y0a), uv(ub, y0b), uv(ub, y1b), uv(ua, y1a)]);
      } else if (f === 'y') quadH(key, Pp(ua, y1a, w0), Pp(ub, y1b, w0), Pp(ub, y1b, w1), Pp(ua, y1a, w1), [0, 1, 0], [uv(ua, 0), uv(ub, 0), uv(ub, 0.1), uv(ua, 0.1)]);
      else if (f === '-y') quadH(key, Pp(ua, y0a, w0), Pp(ub, y0b, w0), Pp(ub, y0b, w1), Pp(ua, y0a, w1), [0, -1, 0], [uv(ua, 0), uv(ub, 0), uv(ub, 0.1), uv(ua, 0.1)]);
      else if (f === 't' || f === '-t') { const u = f === 't' ? ub : ua, y0 = f === 't' ? y0b : y0a, y1 = f === 't' ? y1b : y1a; quadH(key, Pp(u, y0, w0), Pp(u, y0, w1), Pp(u, y1, w1), Pp(u, y1, w0), f === 't' ? [F.t[0], 0, F.t[1]] : [-F.t[0], 0, -F.t[1]], [uv(w0, y0), uv(w1, y0), uv(w1, y1), uv(w0, y1)]); }
    }
  };
  const atlas = (R, u, v) => [R[0] + (R[2] - R[0]) * u, R[1] + (R[3] - R[1]) * v];
  // one atlas tile mapped onto a rectangle of a face
  const tile = (F, key, R, dir, u0, u1, y0, y1, w, inset = 0.004) => fq(F, key, dir, u0, u1, y0, y1, w, w, (d, u, y) => atlas(R, Math.min(1 - inset, Math.max(inset, (u - u0) / (u1 - u0))), Math.min(1 - inset, Math.max(inset, (y - y0) / (y1 - y0)))));
  const tiles = (F, key, R, dir, u0, u1, y0, y1, w, tw, th) => {
    const nu = Math.max(1, Math.round((u1 - u0) / tw)), nv = Math.max(1, Math.round((y1 - y0) / th));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) tile(F, key, R, dir, u0 + ((u1 - u0) * i) / nu, u0 + ((u1 - u0) * (i + 1)) / nu, y0 + ((y1 - y0) * j) / nv, y0 + ((y1 - y0) * (j + 1)) / nv, w);
  };
  const MPLAIN = UVC(atlas(MA.A, 0.5, 0.3)), RED = UVC([0, 0]);

  // ================================================================= SE face (Columbus Ave)
  {
    const F = frame(W(0, 0), W(78.7, 0), N);
    const uvL = UVP(3.2, H, 0.6, 10.0), uvR = UVP(3.2, H, 44.83, 10.0), uvB = UVP(2, 2);
    const sections = [[0, BAY0, LEFT_C, uvL], [BAY1, TE.s0, RIGHT_C, uvR]];
    for (const [u0, u1, cols, uvf] of sections) {
      // brick base 0.6-10 with tall grilled bays; left section: glazed storefront in the ground storey
      const bays = cols.map((c) => [c - 0.875, c + 0.875, 1.1, 9.1]);
      wallHoles(F, 'rnBrick', u0, u1, 0.6, 10.0, bays, 0, uvB);
      for (const h of bays) {
        reveal(F, 'rnBrick', h, -0.3, 0, uvB);
        const store = u0 === 0 && h[0] > 12;
        const gy = store ? 3.5 : 1.1;
        fq(F, 'rnGrille', 'n', h[0], h[1], gy, 9.1, -0.3, -0.3, (d, u, y) => [0.02 + 0.46 * (u - h[0]) / 1.75, y / 1.2]);
        if (store) tile(F, 'rnGlass', GA.store, 'n', h[0], h[1], 1.1, 3.5, -0.28);
        for (const yb of [3.75, 6.8]) box(F, 'rnMetal', h[0], h[1], yb, yb + 0.35, -0.3, -0.18, 'n,y,-y', MPLAIN);   // deck-edge bars
      }
      box(F, 'rnPrecast', u0 - 0.05, u1 + 0.05, 0, 0.6, 0, 0.06, 'n,y', UVP(3.2, H, 0, -1.2));                 // plinth
      box(F, 'rnPrecast', u0 - 0.05, u1 + 0.05, 9.95, 10.2, 0, 0.08, 'n,y,-y', UVP(3.2, H, 0, -0.4));          // ledge
      // precast 10-28.3 with punched grilled windows (1.05 x 1.2)
      const wins = [];
      for (const c of cols) for (const hd of WIN_HEAD) wins.push([c - 0.525, c + 0.525, hd - 1.2, hd]);
      wallHoles(F, 'rnPrecast', u0, u1, 10.0, TOP_SE, wins, 0, uvf);
      for (const h of wins) reveal(F, 'rnPrecast', h, -0.25, 0, UVC([0.5, 0.3]), 'rnGrille', (d, u, y) => [0.03 + 0.44 * (u - h[0]) / 1.05, (y - h[2]) / 1.2]);
      // section returns at the bay edges (visible depth)
      if (u1 === BAY0) box(F, 'rnPrecast', u1 - 0.01, u1, 0, TOP_SE, -0.3, 0.0, 't', uvf);
    }
    // SW end (s 0-5.5): precast parapet up to the lower SW roof; screen from 5.5 to the tower
    box(F, 'rnPrecast', 0, S0, TOP_SE, TOP_SW, -0.3, 0, 'n,-n,y,t', UVP(3.2, H, 0.6, 10.0));
    box(F, 'rnMetal', -0.05, S0, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y,-t', MPLAIN);
    {
      const n = Math.round((TE.s0 - S0) / 6.4), dw = (TE.s0 - S0) / n;
      for (let i = 0; i < n; i++) {
        const ua = S0 + dw * i, ub = ua + dw;
        tile(F, 'rnMetal', MA.B, 'n', ua, ub, TOP_SE, SCREEN, 0.02);
        tile(F, 'rnMetal', MA.B, '-n', ua, ub, TOP_SE, SCREEN, -0.1);
        box(F, 'rnMetal', ua - 0.1, ua + 0.1, TOP_SE, SCREEN + 0.05, -0.2, 0.1, 'n,t,-t,y,-n', MPLAIN);
      }
      box(F, 'rnMetal', S0, TE.s0, SCREEN - 0.08, SCREEN, -0.12, 0.05, 'y', MPLAIN);
      box(F, 'rnPrecast', S0, TE.s0, TOP_SE - 0.1, TOP_SE, -0.3, 0.06, 'y,n', UVP(3.2, H, 0, 0));
    }
    // cell antennas near the tower (photo f2_3 2019)
    for (const [u, y] of [[72.4, 26.3], [73.3, 26.3], [71.6, 26.3], [72.8, 20.6], [73.6, 20.6]]) box(F, 'rnMetal', u - 0.18, u + 0.18, y, y + 1.4, 0, 0.25, 'n,t,-t,y', MPLAIN);

    // ---- central garage bay (s 30-44): metal cladding, mesh rows, emblem, entrance
    const rowY = (k) => 4.9 + H * (k - 1);                   // mesh row k=1..7 bottom
    const split = (n) => { const u0 = BAY0 + 0.3, u1 = BAY1 - 0.3, mw = 0.12, ow = (u1 - u0 - (n - 1) * mw) / n; return Array.from({ length: n }, (_, i) => [u0 + i * (ow + mw), u0 + i * (ow + mw) + ow]); };
    const meshU = split(6), mesh8 = split(8);
    const holes = [];
    for (let k = 1; k <= 7; k++) for (const [i, m] of (k === 1 ? mesh8 : meshU).entries()) {
      if (k >= 6 && (i === 2 || i === 3)) continue;           // emblem
      holes.push([m[0], m[1], rowY(k), rowY(k) + 1.75]);
    }
    // panel surface: one atlas panel per level band (joints at level lines)
    const bands = [[DOOR_H + 1.3, rowY(1)], ...Array.from({ length: 7 }, (_, j) => [rowY(j + 1), rowY(j + 2)])];
    bands[7][1] = TOP_SE;
    for (const [ya, yb] of bands) {
      const hs = holes.filter((h) => h[2] >= ya - 1e-6 && h[3] <= yb + 1e-6);
      wallHoles(F, 'rnMetal', BAY0, BAY1, ya, yb, hs, 0.04, (d, u, y) => atlas(MA.A, 0.004 + 0.992 * (u - BAY0) / (BAY1 - BAY0), 0.004 + 0.992 * (y - ya) / (yb - ya)));
    }
    for (const h of holes) reveal(F, 'rnMetal', h, -0.2, 0.04, MPLAIN, 'rnGrille', (d, u, y) => [0.52 + 0.46 * (u - h[0]) / (h[1] - h[0]), (y - h[2]) / 1.75]);
    tile(F, 'rnMetal', MA.C, 'n', meshU[2][0] - 0.05, meshU[3][1] + 0.05, rowY(6) - 0.4, TOP_SE - 0.5, 0.06);
    box(F, 'rnMetal', BAY0 - 0.02, BAY1 + 0.02, TOP_SE - 0.12, TOP_SE, -0.3, 0.1, 'n,y', MPLAIN);
    // sign fascia (projects 0.35) + letters, EXIT / ENTER boards
    box(F, 'rnMetal', BAY0 - 0.1, BAY1 + 0.1, DOOR_H, DOOR_H + 1.3, 0.04, 0.18, 'n,t,-t,y,-y', UVC(atlas(MA.A, 0.5, 0.6)));
    const C = (u, w = 0) => F.P(u, 0, w);
    const rotY = Math.atan2(N[0], N[1]);
    { const q = C(37, 0.21); S.add('RENAISSANCE PARK GARAGE', { x: q[0], y: DOOR_H + 0.62, z: q[2], rotY, h: 0.8, style: 'lettersDark' }); }
    for (const [txt, u] of [['EXIT', (EXIT[0] + EXIT[1]) / 2], ['ENTER', (ENTER[0] + ENTER[1]) / 2]]) {
      box(F, 'rnMetal', u - 2.4, u + 2.4, DOOR_H - 0.55, DOOR_H, -0.4, 0.04, 'n,-y', UVC(atlas(MA.A, 0.5, 0.6)));
      box(F, 'rnRed', u - 1.2, u + 1.2, DOOR_H - 0.85, DOOR_H - 0.7, -0.45, -0.35, 'n,-y,y', RED);
      const q = C(u, 0.06); S.add(txt, { x: q[0], y: DOOR_H - 0.3, z: q[2], rotY, h: 0.26, style: 'lettersDark' });
    }
    { const q = C(BAY1 + 0.55, 0.12); S.add('P', { x: q[0], y: DOOR_H + 0.7, z: q[2], rotY, h: 0.75, style: 'black' }); }
    // entrance soffit + ground-floor back walls: openings are walk/drive-through into the garage
    box(F, 'rnCeil', EXIT[0], ENTER[1], DOOR_H, DOOR_H, -3.0, 0.04, '-y', UVC([0.2, 0.2]));
    // booth pier (s 35.8-38.2) with grilled cashier gate & little pediment, raised planter in front
    box(F, 'rnPrecast', EXIT[1], ENTER[0], 0, DOOR_H, -0.3, 0.35, 'n,t,-t', UVP(3.2, H, EXIT[1], -1.0));
    fq(F, 'rnGrille', 'n', 36.35, 37.65, 0.5, 2.6, 0.37, 0.37, (d, u, y) => [0.52 + 0.46 * (u - 36.35) / 1.3, y / 1.2]);
    box(F, 'rnPrecast', 36.2, 37.8, 2.6, 2.85, 0.35, 0.5, 'n,t,-t,y,-y', UVP(3.2, H, 0, 0));
    box(F, 'rnPrecast', EXIT[1] - 0.6, ENTER[0] + 0.6, 0, 0.55, 0.35, 2.6, 'n,t,-t,y', UVP(3.2, H, 0, -1.4));
    A.quad('rnDeck', F.P(EXIT[1] - 0.45, 0.56, 0.5), F.P(ENTER[0] + 0.45, 0.56, 0.5), F.P(ENTER[0] + 0.45, 0.56, 2.45), F.P(EXIT[1] - 0.45, 0.56, 2.45), [0, 1, 0], [0.1, 0.5], [0.2, 0.5], [0.2, 0.52], [0.1, 0.52]);
    // round stainless columns at the bay edges + bollards
    for (const u of [BAY0 + 0.35, BAY1 - 0.35]) {
      const c = C(u, 0.25), g = new THREE.CylinderGeometry(0.42, 0.42, DOOR_H, 14, 1, true); g.translate(c[0], DOOR_H / 2, c[2]);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, atlas(MA.D, 0.55 + 0.4 * uv.getX(i), 0.6)[0], atlas(MA.D, 0.5, 0.6)[1]);
      K.add('rnMetal', g);
    }
    for (const u of [EXIT[0] + 0.4, EXIT[1] - 0.25, ENTER[0] + 0.25, ENTER[1] - 0.4]) {
      const c = C(u, 0.4), g = new THREE.CylinderGeometry(0.12, 0.12, 1.0, 8); g.translate(c[0], 0.5, c[2]);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0, 0);
      K.add('rnRed', g);
    }
    // colliders: closed except the two vehicle openings
    const pl = (u0, u1, y0, y1) => ctx.colliders.addPolyline([[F.P(u0, 0, 0)[0], F.P(u0, 0, 0)[2]], [F.P(u1, 0, 0)[0], F.P(u1, 0, 0)[2]]], y0, y1);
    pl(0, EXIT[0], 0, SCREEN); pl(EXIT[1], ENTER[0], 0, SCREEN); pl(ENTER[1], TE.s0, 0, SCREEN); pl(EXIT[0], ENTER[1], DOOR_H, SCREEN);
    ctx.colliders.addBox(...(() => { const c = C(37, 1.5); return [c[0], c[2]]; })(), 3.6, 2.4, Math.atan2(T[0], T[1]) - Math.PI / 2, 0, 0.55);
  }

  // ================================================================= east stair tower (glass, wide face NE)
  {
    const se = frame(W(TE.s0, TE.d0), W(neS(TE.d0) + 0.3, TE.d0), N);                       // SE face
    const ne = frame(W(neS(TE.d0) + 0.3, TE.d0), W(neS(TE.d1) + 0.3, TE.d1));               // NE face
    for (const F of [se, ne]) {
      const L = F.L;
      box(F, 'rnPrecast', 0, 0.45, 0, TE.cap, -0.3, 0.02, 'n,t,-t', UVP(3.2, H));
      box(F, 'rnPrecast', L - 0.45, L, 0, TE.cap, -0.3, 0.02, 'n,t,-t', UVP(3.2, H));
      tiles(F, 'rnGlass', GA.tower, 'n', 0.45, L - 0.45, 3.2, TE.cap, -0.1, 1.5, HH);
      for (let y = 3.2 + HH; y < TE.cap - 0.2; y += HH) box(F, 'rnMetal', 0.45, L - 0.45, y - 0.05, y + 0.05, -0.1, 0.25, 'n,y,-y', MPLAIN);
      tiles(F, 'rnGlass', GA.store, 'n', 0.45, L - 0.45, 0.15, 3.2, -0.12, 1.6, 3.05);
      box(F, 'rnMetal', 0.4, L - 0.4, 3.05, 3.3, -0.12, 0.08, 'n,y,-y', MPLAIN);
      tiles(F, 'rnMetal', MA.D, 'n', 0, L, TE.cap, TE.top, 0.03, 6, 3.6);
      box(F, 'rnMetal', -0.03, L + 0.03, TE.top - 0.1, TE.top + 0.05, -0.3, 0.06, 'n,y', MPLAIN);
    }
    // door + red canopy + Northeastern University sign on the NE face
    { const F = ne, u = 5.2; box(F, 'rnRed', u - 2.2, u + 2.2, 3.35, 3.6, -0.1, 1.7, 'n,t,-t,y,-y', RED);
      const q = F.P(u + 3.2, 0, 0.02), rot = Math.atan2(F.n[0], F.n[1]);
      S.add('Northeastern University', { x: q[0], y: 2.2, z: q[2], rotY: rot, h: 0.3, style: 'letters' });
      box(F, 'rnMetal', u - 0.95, u + 0.95, 0.15, 2.45, -0.12, -0.05, 'n', UVC(atlas(MA.D, 0.5, 0.75))); }
    // roof
    const ring = [W(TE.s0, TE.d0), W(neS(TE.d0) + 0.3, TE.d0), W(neS(TE.d1) + 0.3, TE.d1), W(TE.s0, TE.d1)];
    A.poly('rnDeck', ring, () => TE.top, true, () => [0.5, 0.5]);
    // back faces above the main roof (NW and SW sides)
    const sw = frame(ring[3], ring[0], null), nw = frame(ring[2], ring[3], null);
    for (const F of [sw, nw]) { box(F, 'rnPrecast', 0, F.L, 26, TE.cap, -0.02, 0, 'n', UVP(3.2, H)); tiles(F, 'rnMetal', MA.D, 'n', 0, F.L, TE.cap, TE.top, 0.03, 6, 3.6); }
    ctx.colliders.addPolygon(ring, 0, TE.top);
  }

  // ================================================================= NE face (open deck) + jog walls
  {
    const a = W(neS(TE.d1), TE.d1), b = P.n1;
    const F = frame(a, b);
    const L = F.L, uS = 3.0;                       // solid strip next to the tower
    tiles(F, 'rnMetal', MA.A, 'n', 0, uS, 0, TE.top, 0.02, 3, 3.05);
    box(F, 'rnMetal', 0, uS, 0, TE.top, -0.3, 0.02, '-n,y,t', MPLAIN);
    const piers = [uS, uS + (L - uS) / 2, L];
    for (const u of piers) box(F, 'rnPrecast', u - 0.35, Math.min(L, u + 0.35), 0, TOP_NE, -0.35, 0.05, 'n,t,-t,-n', UVP(3.2, H));
    for (let k = 1; k <= 9; k++) {
      const y = H * k + HH;
      box(F, 'rnPrecast', uS, L, y - 0.35, k === 9 ? TOP_NE - 0.15 : y + 1.05, -0.3, 0, 'n,-n,y,-y', UVP(3.2, H, 0, HH - 0.35));
    }
    // ground storey: storefront glazing + band
    tiles(F, 'rnGlass', GA.store, 'n', uS + 0.35, L - 0.4, 0.15, 3.0, -0.15, 1.6, 2.85);
    box(F, 'rnPrecast', uS, L, 0, 0.15, -0.3, 0, 'n,y', UVP());
    box(F, 'rnPrecast', uS, L, 3.0, H + HH - 0.35, -0.3, 0, 'n,-n,-y', UVP(3.2, H, 0, HH - 0.35));
    box(F, 'rnRed', -0.05, L + 0.05, TOP_NE - 0.15, TOP_NE, -0.35, 0.06, 'n,y,-y', RED);
    const pl = (y0, y1) => ctx.colliders.addPolyline([a, b], y0, y1);
    pl(0, H + HH + 1.05);
    for (let k = 2; k <= 9; k++) pl(H * k + HH - 0.35, H * k + HH + 1.05);
    // jog walls (NE end of the NW face) full height precast
    for (const [p, q] of [[P.n1, P.n2], [P.n2, P.n3]]) {
      const G = frame(p, q); box(G, 'rnPrecast', 0, G.L, 0, TOP_NE, -0.3, 0, 'n,y', UVP(3.2, H)); ctx.colliders.addPolyline([p, q], 0, TOP_NE);
    }
  }

  // ================================================================= NW face (busway side; open deck, sloped spandrels — no imagery)
  {
    const F = frame(P.n3, P.w);                     // u from the NE end (s 72.2) to the W corner (s -0.74)
    const L = F.L, sAt = (u) => SD(...[F.P(u, 0, 0)[0], F.P(u, 0, 0)[2]])[0];
    const uAt = (s) => { const s0 = sAt(0), s1 = sAt(L); return (L * (s - s0)) / (s1 - s0); };
    const uS1 = uAt(S1), uS0 = uAt(S0);
    const yNWu = (k, u) => (k === 'sw' ? 0 : yNW(k, sAt(u)));
    // piers every ~9 m
    const np = 8;
    for (let i = 0; i <= np; i++) { const u = (L * i) / np; box(F, 'rnPrecast', Math.max(0, u - 0.35), Math.min(L, u + 0.35), 0, i <= 7 ? yNW(9, sAt(u)) + 1.1 : TOP_SW, -0.35, 0.05, 'n,t,-t,-n,y', UVP(3.2, H)); }
    const segs = [[0, uS1], [uS1, uS0], [uS0, L]];
    for (let k = 0; k <= 9; k++) {
      for (const [ua, ub] of segs) {
        if (k === 9 && ua >= uS0 - 0.01) continue;
        const ya = yNWu(k, ua + 0.001), yb = yNWu(k, ub - 0.001);
        strip(F, 'rnPrecast', ua, ub, (k === 0 ? 0 : ya - 0.35), (k === 0 ? 0 : yb - 0.35), ya + 1.05 + (k === 9 ? 0.05 : 0), yb + 1.05 + (k === 9 ? 0.05 : 0), -0.3, 0);
        ctx.colliders.addPolyline([[F.P(ua, 0, 0)[0], F.P(ua, 0, 0)[2]], [F.P(ub, 0, 0)[0], F.P(ub, 0, 0)[2]]], Math.min(ya, yb) - 0.35, Math.max(ya, yb) + 1.05);
      }
    }
    // SW turnaround roof parapet (s < 5.5) + step wall where the NW roof ramp ends
    strip(F, 'rnPrecast', uS0, L, 9 * H - 0.35, 9 * H - 0.35, TOP_SW, TOP_SW, -0.3, 0);
    ctx.colliders.addPolyline([[F.P(uS0, 0, 0)[0], F.P(uS0, 0, 0)[2]], P.w], 9 * H - 0.35, TOP_SW);
    box(F, 'rnMetal', uS0, L + 0.05, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y', MPLAIN);
  }

  // ================================================================= SW slanted face (ribbon slits), drum, notch
  {
    const F = frame(P.w, P.d0), L = F.L;
    const holes = [];
    for (let m = 1; m <= 8; m++) { const y = H * m; holes.push([1.2, 17.2, y + 1.15, y + 2.05], [18.2, 19.1, y + 1.15, y + 2.05]); }
    wallHoles(F, 'rnPrecast', 0, L, 0, TOP_SW, holes, 0, UVP(3.2, H));
    for (const h of holes) reveal(F, 'rnPrecast', h, -0.3, 0, UVC([0.5, 0.3]));
    box(F, 'rnMetal', -0.05, L, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y', MPLAIN);
    box(F, 'rnGrille', 6, 9, 0.3, 2.6, -0.1, -0.1, 'n', (d, u, y) => [0.02 + 0.46 * (u - 6) / 3, y / 1.2]);   // louvred service opening
    ctx.colliders.addPolyline([P.w, P.d0], 0, TOP_SW);
    // drum (blank precast, level joints from the texture)
    const arc = POLY.slice(POLY.findIndex((p) => p[0] === 40.8 && p[1] === 433.4) - 1).reverse();   // d1 .. d0 ordered drum points
    const pts = [P.d0, ...arc.filter((p) => !(p[0] === 34.5 && p[1] === 429.5) && !(p[0] === 41.3 && p[1] === 433.1)).sort((p, q) => p[0] - q[0]), P.d1];
    let u = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const G = frame(pts[i], pts[i + 1]);
      box(G, 'rnPrecast', 0, G.L, 0, TOP_SW, 0, 0, 'n', UVP(3.2, H, -u, 0));
      box(G, 'rnMetal', -0.03, G.L + 0.03, TOP_SW, TOP_SW + 0.12, -0.35, 0.05, 'n,y', MPLAIN);
      u += G.L;
    }
    ctx.colliders.addPolyline(pts, 0, TOP_SW);
    // notch wall between drum and south tower
    const G = frame(P.d1, P.k1); box(G, 'rnPrecast', 0, G.L, 0, TOP_SW, -0.3, 0, 'n,y', UVP(3.2, H)); ctx.colliders.addPolyline([P.d1, P.k1], 0, TOP_SW);
  }

  // ================================================================= south stair tower (recessed, glass front, maroon canopy)
  {
    const back = W(0.3, 5.75), back2 = SD(...P.k1);
    const ring = [P.t1, P.t2, W(0.3, SD(...P.t2)[1]), back, W(back2[0], 5.75), P.k1, P.k2];
    const front = frame(P.t1, P.t2), L = front.L;
    const pil = 1.2, pilR = 2.4;
    box(front, 'rnPrecast', 0, pil, 0, TS.cap, -0.3, 0.05, 'n,t,-t', UVP(3.2, H));
    box(front, 'rnPrecast', L - pilR, L, 0, TS.cap, -0.3, 0.05, 'n,t,-t', UVP(3.2, H));
    tiles(front, 'rnGlass', GA.tower, 'n', pil, L - pilR, 3.6, TS.cap, -0.1, 1.5, HH);
    for (let y = 3.6 + H; y < TS.cap; y += H) { box(front, 'rnMetal', pil, L - pilR, y - 0.06, y + 0.06, -0.1, 0.3, 'n,y,-y', MPLAIN); box(front, 'rnRed', pil, L - pilR, y - 0.12, y - 0.06, -0.1, 0.3, 'n,-y', RED); }
    tiles(front, 'rnGlass', GA.store, 'n', pil, L - pilR, 0.15, 3.6, -0.12, 1.5, 3.45);
    box(front, 'rnRed', pil - 0.4, L - pilR + 0.6, 3.4, 3.62, -0.1, 1.6, 'n,t,-t,y,-y', RED);       // canopy
    box(front, 'rnMetal', L - pilR + 0.5, L - pilR + 1.0, 1.0, 1.9, 0.05, 0.3, 'n,t,-t,y', UVC(atlas(MA.C, 0.02, 0.02)));   // emergency phone box
    tiles(front, 'rnMetal', MA.D, 'n', 0, L, TS.cap, TS.top, 0.06, 5, 3.2);
    // SW side (glass above the notch), NE side & back (precast) + caps
    const sides = [frame(P.k2, P.t1), frame(P.k1, P.k2), frame(ring[3], ring[4]), frame(ring[2], ring[3])];
    for (const [i, F] of sides.entries()) {
      if (i <= 1) { tiles(F, 'rnGlass', GA.tower, 'n', 0.2, F.L - 0.2, 3.6, TS.cap, -0.08, 1.4, HH); tiles(F, 'rnGlass', GA.store, 'n', 0.2, F.L - 0.2, 0.15, 3.6, -0.1, 1.4, 3.45); }
      else box(F, 'rnPrecast', 0, F.L, i === 2 ? TOP_SW - 0.5 : TOP_SW - 0.5, TS.cap, 0, 0, 'n', UVP(3.2, H));
      tiles(F, 'rnMetal', MA.D, 'n', 0, F.L, TS.cap, TS.top, 0.04, 5, 3.2);
    }
    const jog = frame(P.t2, P.s); box(jog, 'rnPrecast', 0, jog.L, 0, TOP_SW, -0.2, 0, 'n', UVP(3.2, H));
    A.poly('rnDeck', ring, () => TS.top, true, () => [0.5, 0.5]);
    ctx.colliders.addPolygon(ring, 0, TS.top);
    ctx.colliders.addPolyline([P.t2, P.s], 0, TOP_SW);
  }

  // ================================================================= decks (helix of sloped half-decks)
  {
    const toW = (q) => W(q[0], q[1]);
    const deck = (polySD, yfn, { top = true, bottom = true, walk = true, uvf } = {}) => {
      const pw = polySD.map(toW);
      const yw = (x, z) => yfn(...SD(x, z));
      const uv = uvf || ((x, z) => { const [s] = SD(x, z); return [s / 2.7, 0.5]; });
      if (top) A.poly('rnDeck', pw, yw, true, uv);
      if (bottom) A.poly('rnCeil', pw, (x, z) => yw(x, z) - SLAB, false, (x, z) => { const [s, d] = SD(x, z); return [s / 8, d / 8.7]; });
      // slab edges
      if (bottom) for (let i = 0; i < pw.length; i++) {
        const p = pw[i], q = pw[(i + 1) % pw.length], yp = yw(...p), yq = yw(...q);
        quadEdge(p, q, yp, yq);
      }
      if (walk) ctx.walkable.addFn(pw, yw);
    };
    const quadEdge = (p, q, yp, yq) => {
      const dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz) || 1, n = [dz / L, 0, -dx / L];
      A.quad('rnDeck', [p[0], yp - SLAB, p[1]], [q[0], yq - SLAB, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]], n, [0, 0.5], [L / 2.7, 0.5], [L / 2.7, 0.52], [0, 0.52]);
      A.quad('rnDeck', [q[0], yq - SLAB, q[1]], [p[0], yp - SLAB, p[1]], [p[0], yp, p[1]], [q[0], yq, q[1]], n.map((c) => -c), [0, 0.5], [L / 2.7, 0.5], [L / 2.7, 0.52], [0, 0.52]);
    };
    const nwEnd = (s) => nwD(s) - 0.05;
    const SE_R = [[S0, 0.05], [S1, 0.05], [S1, DS], [S0, DS]];
    const NW_R = [[S0, DS], [S1, DS], [S1, nwEnd(S1)], [S0, nwEnd(S0)]];
    const NE_T = [[S1, 0.05], [TE.s0 - 0.05, 0.05], [TE.s0 - 0.05, TE.d1 + 0.05], [neS(TE.d1) - 0.05, TE.d1 + 0.05], [neS(34.9) - 0.4, 34.75], [72.05, 35.05], [72.05, nwEnd(72.05)], [S1, nwEnd(S1)]];
    const dw = SD(...P.w), d0 = SD(...P.d0), d1 = SD(...P.d1), k1 = SD(...P.k1);
    const drum = POLY.filter((p) => p[1] > 429.4 && p[0] > 34.4 && p[0] < 41.4).map((p) => SD(...p)).sort((a, b) => b[1] - a[1]);
    const SW_T = [[-0.05, 0.05], [S0, 0.05], [S0, nwEnd(S0)], [dw[0] + 0.1, dw[1] - 0.05], ...drum, [k1[0], k1[1] + 0.1], [-0.05, 5.8]];
    void d0; void d1;
    const uvSE = (x, z) => { const [s, d] = SD(x, z); return [s / 2.7, d / DS]; };
    const uvNW = (x, z) => { const [s, d] = SD(x, z); return [s / 2.7, (d - DS) / (37 - DS)]; };
    for (let k = 0; k <= 9; k++) {
      const g = k === 0;
      deck(SE_R, (s) => ySE(k, s), { bottom: !g, walk: true, uvf: uvSE });
      deck(NE_T, () => H * k + HH, { bottom: !g, uvf: undefined });
      deck(NW_R, (s) => yNW(k, s), { bottom: !g, uvf: uvNW });
      deck(SW_T, () => H * (k + (g ? 0 : 0)) + (g ? 0 : 0), { bottom: !g, walk: !g });
    }
    // ground floor under the raised NW k=0 deck and NE turnaround: solid fill faces along the split line
    for (let i = 0; i < 6; i++) {
      const sa = S0 + ((S1 - S0) * i) / 6, sb = S0 + ((S1 - S0) * (i + 1)) / 6;
      const p = W(sa, DS), q = W(sb, DS), ya = yNW(0, sa), yb = yNW(0, sb), dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
      A.quad('rnPrecast', [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], yb, q[1]], [p[0], ya, p[1]], [N[0], 0, N[1]], [sa / 3.2, 0], [sb / 3.2, 0], [sb / 3.2, yb / H], [sa / 3.2, ya / H]);
      void L; void dx; void dz;
    }
    {
      const p = W(S1, 0.05), q = W(S1, DS);   // NE turnaround k=0 front edge above the SE ground deck (s 50-66 ramp meets it)
      void p; void q;
    }
    // split line: barrier walls on both halves (open at the turnarounds) + columns
    const Fsp = frame(W(S0, DS), W(S1, DS), [-N[0], -N[1]]);   // outward = towards NW
    const L = Fsp.L;
    for (let k = 0; k <= 9; k++) {
      const n = 4;
      for (let i = 0; i < n; i++) {
        const ua = (L * i) / n, ub = (L * (i + 1)) / n, sa = S0 + ua, sb = S0 + ub;
        const a0 = ySE(k, sa), b0 = ySE(k, sb);
        strip(Fsp, 'rnDeck', ua, ub, a0, b0, a0 + 1.05, b0 + 1.05, -0.25, -0.05, { faces: 'n,-n,y', su: 2.7, sv: 40 });
        const a1 = yNW(k, sa), b1 = yNW(k, sb);
        strip(Fsp, 'rnDeck', ua, ub, a1, b1, a1 + 1.05, b1 + 1.05, 0.05, 0.25, { faces: 'n,-n,y', su: 2.7, sv: 40 });
        const pa = W(sa, DS), pb = W(sb, DS);
        ctx.colliders.addPolyline([pa, pb], Math.min(a0, b0) - 0.2, Math.max(a1, b1) + 1.05);
      }
    }
    for (let s = S0 + 7.5; s < S1 - 1; s += 9.1) {
      const c = W(s, DS), top = yNW(9, s) - SLAB;
      const g = new THREE.BoxGeometry(0.55, top, 0.55); g.rotateY(Math.atan2(T[0], T[1])); g.translate(c[0], top / 2, c[1]);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 * uv.getX(i), 0.5);
      K.add('rnDeck', g);
      ctx.colliders.addCircle(c[0], c[1], 0.45, 0, top);
    }
    // roof light poles (metal) with lamp heads (lit soffit material)
    for (const [s, d, yf] of [[16, 8.7, ySE], [36, 8.7, ySE], [56, 8.7, ySE], [22, 27.3, yNW], [46, 27.3, yNW]]) {
      const c = W(s, d), y = yf(9, s);
      const g = new THREE.CylinderGeometry(0.09, 0.12, 4.5, 8); g.translate(c[0], y + 2.25, c[1]);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ...atlas(MA.A, 0.5, 0.5));
      K.add('rnMetal', g);
      const base = new THREE.BoxGeometry(0.6, 0.6, 0.6); base.translate(c[0], y + 0.3, c[1]);
      const ub = base.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setXY(i, 0.5, 0.5);
      K.add('rnDeck', base);
      for (const sg of [-1, 1]) {
        const h = new THREE.BoxGeometry(0.75, 0.18, 0.38); h.rotateY(Math.atan2(-T[1], T[0])); h.translate(c[0] + T[0] * sg * 0.45, y + 4.5, c[1] + T[1] * sg * 0.45);
        const uh = h.attributes.uv; for (let i = 0; i < uh.count; i++) uh.setXY(i, 0.5, 0.5);
        K.add('rnCeil', h);
      }
      ctx.colliders.addCircle(c[0], c[1], 0.35, y, y + 4.5);
    }
  }

  // ---------------------------------------------------------------- flush, label
  for (const [key, g] of A.geometries()) K.add(key, g);
  const meshes = K.flush(ctx.scene);
  // signs survive the Blender swap (assets/glb/columbus/renaissance-garage.glb from research/buildings/renaissance-garage/facades.py)
  const before = new Set(ctx.scene.children);
  S.build(ctx.scene);
  for (const o of ctx.scene.children) if (!before.has(o)) o.userData.module = 'b/renaissance-garage:keep';
  const tp = W(37, -15);
  label(ctx, { name: meta.name, osmName: 'Rennaissance Parking Garage', zh: meta.zh, poly: POLY, teleport: { x: tp[0], z: tp[1], yaw: (48 * Math.PI) / 180 } });
  return meshes;
}
