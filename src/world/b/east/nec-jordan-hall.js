// NEC Jordan Hall building (Wheelwright & Haven, 1903), 290 Huntington Ave at Gainsborough St. Round-2 1:1 module.
// Research: research/buildings/nec-jordan-hall/ (spec.md / spec.json, mapillary/, refs/, aerial*.jpg, compare-*.png).
//
// Verified on references (Commons N 9481 2019, "NEC's Jordan Hall Building daytime", 30gainsboroughstreet.jpg,
// Mapillary 2026-11 panoramas on Huntington, 2019 photos on Gainsborough / St Botolph):
//  * Huntington Ave front (OSM facade 3, 51.9 m): three-storey Renaissance palazzo in channelled buff limestone.
//    12 bays = 3 (corner wing) + 3 (centre: 3 arched windows between 2 white engaged columns + 2 white pilasters,
//    2 storeys high) + 3 pedimented + 3 with flat hoods. Ground floor: arched windows in rusticated arches, the
//    entrance (aedicule, steps, two 2-globe bracket lanterns) under the centre, 3 doors at the SW end.
//    "NEW ENGLAND CONSERVATORY OF MUSIC" is cut into the belt course over the corner wing (not the centre).
//    Frieze with paterae over every bay, modillion cornice ~19 m. Concert-poster cases in front of the piers.
//  * Gainsborough St front (facade 2, 59.3 m): 13 bays = 3-bay pedimented end wings (rusticated corner and wing
//    strips) + 7-bay middle; the Jordan Hall entrance in the middle: 3 tall arched doors up a flight of granite steps
//    between 2 pedestals with 5-globe lamp standards, a long wrought-iron balcony on consoles above, French windows,
//    "JORDAN HALL" panel in the frieze, two NEC banners.
//  * St Botolph St (facade 1): 3-bay limestone corner pavilion (wraps from Gainsborough), the rest buff brick with
//    slit windows, ground-floor arches and a fire escape. SW side / south jog: plain buff brick.
// Massing: BPDA BOS-B8RS9-8GY8J-DONID (main roof 18.0 m, L-shaped light well at 14.0 m, hall roof / plant up to
// 24.5 m); cornice top measured 19.0 m on the frontal Huntington panorama. The BPDA roofs + inner walls are used
// (clipped to the footprint) for the roofscape; all street walls are modelled by hand.
import { eastKit, edgeFrame, P3, cw, yawTo, holedWall, column, getBpdaRaw } from './_kit/index.js';

export const meta = {
  name: 'NEC Jordan Hall', zh: '新英格兰音乐学院乔丹音乐厅', region: 'east',
  sources: [
    'mapillary:1631836767910992', 'mapillary:1170521481993535', 'mapillary:1496417729032615', 'mapillary:2388670811945675',
    'mapillary:741702443163827', 'mapillary:272555301230138', 'mapillary:314351953418172', 'mapillary:1138290819176081',
    'mapillary:539514304099546',
    'commons:File:Boston New England Conservatory N 9481 20190430.jpg',
    "commons:File:NEC's Jordan Hall Building daytime.jpg",
    'commons:File:30gainsboroughstreet.jpg',
    'bpda:BOS-B8RS9-8GY8J-DONID',
  ],
};
export const replaces = ['w29551776'];

// ---------------------------------------------------------------- footprint (OSM w29551776), facades a -> b (a = left seen from outside)
const FP = [[227.9, -83.6], [223.4, -89.0], [224.5, -90.3], [193.7, -126.8], [228.6, -165.2], [273.5, -126.4], [236.3, -88.4]];
const F0 = [[227.9, -83.6], [236.3, -88.4]];     // south jog (brick)
const F1 = [[236.3, -88.4], [273.5, -126.4]];    // St Botolph St
const F2 = [[273.5, -126.4], [228.6, -165.2]];   // Gainsborough St
const F3 = [[228.6, -165.2], [193.7, -126.8]];   // Huntington Ave
const F4 = [[193.7, -126.8], [224.5, -90.3]];    // SW side (neighbours)
const N1 = [[224.5, -90.3], [223.4, -89.0]];
const N2 = [[223.4, -89.0], [227.9, -83.6]];

const G = 0.15;          // sidewalk
const TOP = 19.0;        // cornice top
const ROOF = 18.0;       // BPDA main roof
const BTOP = 18.4;       // brick parapet coping top
const ARCH0 = 15.6;      // architrave bottom (wall top under the entablature)

const sh = (E, d) => ({ ...E, ax: E.ax + E.nx * d, az: E.az + E.nz * d, bx: E.bx + E.nx * d, bz: E.bz + E.nz * d });

export async function build(ctx) {
  const K = eastKit(ctx);
  const B = K.builder();
  const THREE = K.THREE;

  // ---------------- materials (sunlit samples: limestone #ddd3b3 winter sun / #c1bbb6 overcast; brick #d5ceb1)
  // r1 (east lead): warm grey-buff #c4b59c with joints ~#9a8c76; trim / cornice / columns the same stone, <= 5% lighter
  if (!K.M.necRustic) {
    const rus = K.tex.stone([198, 182, 156], 2901, { W: 2.4, H: 2.4, rows: 6, cols: 2, joint: 0.72, vari: 0.04, rustic: 12, grain: 7000 });
    K.addMaterial('necRustic', new THREE.MeshStandardMaterial({ map: rus, roughness: 0.85 }));
    const smo = K.tex.stone([206, 190, 164], 2902, { W: 2.4, H: 1.2, rows: 2, cols: 2, joint: 0.95, vari: 0.025, grain: 6000 });
    K.addMaterial('necTrim', new THREE.MeshStandardMaterial({ map: smo, roughness: 0.8 }));
  }
  const RU = 'necRustic';                         // channelled limestone wall
  const LS = 'necTrim';                           // smooth limestone trim, frames, cornice (same stone)
  const BR = K.mat('brick', '#d8cdb4');           // buff brick (St Botolph / SW sides)
  const pWhite = K.paint('#d2c4ab'), pIron = K.paint('#26292a'), pBal = K.paint('#2f3d3f'), pDoor = K.paint('#4a3426');
  const pRoof = K.paint('#8f8e8a'), pRoofLo = K.paint('#3e3d3a'), pPent = K.paint('#9c9890'), pCase = K.paint('#1d1e20');
  const pSoil = K.paint('#3e352c'), pShrub = K.paint('#3d4a2e'), pShrub2 = K.paint('#5a5a3a'), pPaper = K.paint('#e4e0d6'), pGran = K.paint('#a9a7a1'), pBan = K.paint('#2a4f9c');
  const pBan2 = K.paint('#7a4a8c');
  const posters = ['#7a4a40', '#9a8a5e', '#4a5e76', '#5e6a52', '#8a6248', '#5e5068'].map((h) => K.paint(h));

  // low iron picket fence (sign atlas, alpha-tested): 2.0 m x 0.95 m per quad
  const fence = K.sign('', { h: 64, w: 136, pad: 0, draw: (g, x, y, w, h) => {
    g.fillStyle = '#1e2122';
    g.fillRect(x, y + 6, w, 5); g.fillRect(x, y + h - 14, w, 4);
    for (let i = 0; i < 17; i++) { const cx = x + 3 + i * 8; g.fillRect(cx, y + 2, 2.5, h - 4); g.beginPath(); g.arc(cx + 1.2, y + 4, 2.6, 0, Math.PI * 2); g.fill(); }
  } });

  // ---------------- helpers
  const box = (m, E, u0, u1, y0, y1, d0, d1, o) => B.boxE(m, E, u0, u1, y0, y1, d0, d1, o);
  const pbox = (sw, E, u0, u1, y0, y1, d0, d1, o) => K.pbox(B, sw, E, u0, u1, y0, y1, d0, d1, o);
  const N = (E) => [E.nx, 0, E.nz];
  /** frame of 4 strips around an opening */
  function frame(m, E, u0, u1, y0, y1, w = 0.16, d = 0.07, sill = true) {
    box(m, E, u0 - w, u1 + w, y1, y1 + w, 0, d);
    if (sill) box(m, E, u0 - w, u1 + w, y0 - w, y0, 0, d);
    box(m, E, u0 - w, u0, y0, y1, 0, d, { top: false, bottom: false });
    box(m, E, u1, u1 + w, y0, y1, 0, d, { top: false, bottom: false });
  }
  /** semicircular voussoir ring R..R+w at yr; n stones alternating depth, keystone */
  function voussoirs(m, E, uc, yr, R, w, d, n = 9, key = true) {
    for (let k = 0; k < n; k++) {
      const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n, g = 0.012;
      const dd = k === (n - 1) / 2 && key ? d + 0.08 : (k % 2 ? d * 0.6 : d);
      const ww = k === (n - 1) / 2 && key ? w + 0.18 : w;
      const P = (a, r, z) => P3(E, uc + r * Math.cos(a), yr + r * Math.sin(a), z);
      const A = [a0 + g, a1 - g];
      B.quad(m, P(A[0], R, dd), P(A[0], R + ww, dd), P(A[1], R + ww, dd), P(A[1], R, dd), [0, 0], [ww, 0], [ww, 0.3], [0, 0.3], N(E));
      const am = (a0 + a1) / 2, c = Math.cos(am), s = Math.sin(am);
      B.quad(m, P(A[0], R + ww, 0), P(A[1], R + ww, 0), P(A[1], R + ww, dd), P(A[0], R + ww, dd), [0, 0], [0.3, 0], [0.3, dd], [0, dd], [E.tx * c, s, E.tz * c]);
      for (const a of A) {
        const nt = a === A[0] ? -1 : 1, ns = [E.tx * -Math.sin(a) * nt, Math.cos(a) * nt, E.tz * -Math.sin(a) * nt];
        B.quad(m, P(a, R, 0), P(a, R + ww, 0), P(a, R + ww, dd), P(a, R, dd), [0, 0], [ww, 0], [ww, dd], [0, dd], ns);
      }
    }
  }
  /** thin archivolt band R..R+w at yr */
  function archivolt(m, E, uc, yr, R, w, d, n = 10) {
    for (let k = 0; k < n; k++) {
      const a0 = Math.PI * k / n, a1 = Math.PI * (k + 1) / n;
      const P = (a, r, z) => P3(E, uc + r * Math.cos(a), yr + r * Math.sin(a), z);
      B.quad(m, P(a0, R, d), P(a0, R + w, d), P(a1, R + w, d), P(a1, R, d), [0, 0], [w, 0], [w, 0.3], [0, 0.3], N(E));
      const am = (a0 + a1) / 2;
      B.quad(m, P(a0, R + w, 0), P(a1, R + w, 0), P(a1, R + w, d), P(a0, R + w, d), [0, 0], [0.3, 0], [0.3, d], [0, d], [E.tx * Math.cos(am), Math.sin(am), E.tz * Math.cos(am)]);
    }
  }
  /** disc + ring (patera / medallion) */
  function patera(m, E, uc, yc, r, d, n = 10) {
    const nn = N(E);
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
      B.tri(m, P3(E, uc, yc, d), P3(E, uc + r * Math.cos(a0), yc + r * Math.sin(a0), d), P3(E, uc + r * Math.cos(a1), yc + r * Math.sin(a1), d), [uc, yc], [uc + r, yc], [uc, yc + r], nn);
      const am = (a0 + a1) / 2;
      B.quad(m, P3(E, uc + r * Math.cos(a0), yc + r * Math.sin(a0), 0), P3(E, uc + r * Math.cos(a1), yc + r * Math.sin(a1), 0), P3(E, uc + r * Math.cos(a1), yc + r * Math.sin(a1), d), P3(E, uc + r * Math.cos(a0), yc + r * Math.sin(a0), d), [0, 0], [0.2, 0], [0.2, d], [0, d], [E.tx * Math.cos(am), Math.sin(am), E.tz * Math.cos(am)]);
    }
  }
  /** sloped box along a rake from (ua,ya) to (ub,yb) on E, thickness t, depth d0..d1 */
  function rake(m, E, ua, ya, ub, yb, t, d0, d1) {
    const a = P3(E, ua, ya, 0), b = P3(E, ub, yb, 0);
    const dir = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...dir);
    const X = dir.map((v) => v / len), Z = [E.nx, 0, E.nz];
    let Y = [X[1] * Z[2] - X[2] * Z[1], X[2] * Z[0] - X[0] * Z[2], X[0] * Z[1] - X[1] * Z[0]];
    if (Y[1] < 0) Y = Y.map((v) => -v);
    const dm = (d0 + d1) / 2, c = [(a[0] + b[0]) / 2 + Z[0] * dm + Y[0] * t / 2, (a[1] + b[1]) / 2 + Y[1] * t / 2, (a[2] + b[2]) / 2 + Z[2] * dm + Y[2] * t / 2];
    B.boxAxes(m, c, X, Y, Z, len / 2, t / 2, (d1 - d0) / 2);
  }
  /** triangular pediment over a window: tympanum + raking cornices + bed */
  function pediment(m, E, c, hw, yb, h, d) {
    B.tri(m, P3(E, c - hw, yb, d * 0.5), P3(E, c + hw, yb, d * 0.5), P3(E, c, yb + h, d * 0.5), [c - hw, yb], [c + hw, yb], [c, yb + h], N(E));
    rake(m, E, c - hw - 0.12, yb - 0.02, c, yb + h + 0.02, 0.13, 0, d);
    rake(m, E, c, yb + h + 0.02, c + hw + 0.12, yb - 0.02, 0.13, 0, d);
  }
  /** iron grille over the lower sash (inside the reveal, 0.1 m in front of the glass) */
  function grille(E, u0, u1, y0, y1) {
    const d = -0.2;
    pbox(pIron, E, u0, u1, y1 - 0.04, y1, d, d + 0.03); pbox(pIron, E, u0, u1, y0 + 0.08, y0 + 0.12, d, d + 0.03);
    const n = Math.max(3, Math.round((u1 - u0) / 0.14));
    for (let k = 1; k < n; k++) { const u = u0 + (u1 - u0) * k / n; pbox(pIron, E, u - 0.012, u + 0.012, y0, y1, d, d + 0.03, { top: false, bottom: false }); }
  }
  /** small console bracket (2 stacked boxes) */
  function console_(m, E, u, y, w, h, d) { box(m, E, u - w / 2, u + w / 2, y - h, y, 0, d * 0.6); box(m, E, u - w / 2, u + w / 2, y - h * 0.45, y, d * 0.6, d); }
  /** rusticated quoin strip u0..u1 from y0..y1 (courses 0.45 m, alternating projection) */
  function quoins(E, u0, u1, y0, y1, d = 0.1) {
    for (let y = y0, k = 0; y < y1 - 0.05; y += 0.45, k++) box(RU, E, u0, u1, y + 0.02, Math.min(y1, y + 0.43), 0, k % 2 ? d : d * 0.7, { top: false, bottom: true });
  }
  /** entablature + modillion cornice + blocking course on E u0..u1 (e0/e1 = extend at outer corners) */
  function entablature(E, u0, u1, e0 = 0, e1 = 0, frieze = true) {
    const x = (d) => [u0 - e0 * d, u1 + e1 * d];
    box(LS, E, ...x(0.12), ARCH0, ARCH0 + 0.35, 0, 0.12);
    if (frieze) box(LS, E, ...x(0.05), ARCH0 + 0.35, 17.0, 0, 0.05, { top: false, bottom: false });
    box(LS, E, ...x(0.28), 17.0, 17.25, 0, 0.28);
    // modillions
    for (let u = u0 + 0.35; u < u1 - 0.2; u += 0.62) box(LS, E, u - 0.1, u + 0.1, 17.25, 17.62, 0, 0.78, { bottom: true, top: false });
    box(LS, E, ...x(0.2), 17.25, 17.62, 0, 0.2);
    box(LS, E, ...x(0.95), 17.62, 18.4, 0, 0.95);
    box(LS, E, ...x(1.08), 18.4, 18.72, 0, 1.08);
    box(LS, E, ...x(0.6), 18.72, TOP, -0.45, 0.6);
    box(LS, E, u0, u1, ROOF, 18.72, -0.45, -0.3, { top: false });
  }

  // ---------------- per-bay openings on a palazzo facade
  // bay: { c, g: 'arch'|'rect'|'door'|'sdoor'|'jdoor'|'narrow'|'none', p: 'ped'|'flat'|'arch'|'plain'|'french'|'none', a: true|false }
  function palazzo(E, L, bays, { y0Ground = -0.3, cells = 0 } = {}) {
    const holes = [];
    let ci = cells;
    const cell = () => (ci = (ci * 7 + 3) % 16);
    for (const b of bays) {
      const c = b.c;
      // ground
      if (b.g === 'arch') holes.push({ u0: c - 0.8, u1: c + 0.8, y0: 1.9, y1: 5.3, arch: true, glass: 'sash', cell: cell(), k: 'garch', c });
      else if (b.g === 'rect') holes.push({ u0: c - 0.62, u1: c + 0.62, y0: 1.9, y1: 4.7, glass: 'sash', cell: cell(), k: 'grect', c });
      else if (b.g === 'door') holes.push({ u0: c - 0.75, u1: c + 0.75, y0: 0.75, y1: 4.6, glass: 'door', k: 'gdoor', c });
      else if (b.g === 'sdoor') {
        holes.push({ u0: c - 0.7, u1: c + 0.7, y0: G, y1: 3.6, glass: 'door', k: 'sdoor', c });
        holes.push({ u0: c - 0.5, u1: c + 0.5, y0: 4.3, y1: 5.25, glass: 'sash', cell: cell(), k: 'mezz', c });
      } else if (b.g === 'jdoor') holes.push({ u0: c - 0.95, u1: c + 0.95, y0: 0.95, y1: 5.6, arch: true, glass: 'door', k: 'jdoor', c });
      else if (b.g === 'narrow') holes.push({ u0: c - 0.45, u1: c + 0.45, y0: 1.9, y1: 5.3, arch: true, glass: 'sash', cell: cell(), k: 'garch', c });
      // piano nobile
      if (b.p === 'ped' || b.p === 'flat' || b.p === 'plain') holes.push({ u0: c - 0.66, u1: c + 0.66, y0: 8.0, y1: 11.0, glass: 'sash', cell: cell(), k: 'p' + b.p, c });
      else if (b.p === 'arch') holes.push({ u0: c - 0.82, u1: c + 0.82, y0: 8.0, y1: 11.9, arch: true, glass: 'sash', cell: cell(), k: 'parch', c });
      else if (b.p === 'french') holes.push({ u0: c - 0.7, u1: c + 0.7, y0: 7.35, y1: 11.0, glass: 'sash', cell: cell(), k: 'pfrench', c });
      // attic
      if (b.a !== false) holes.push({ u0: c - 0.55, u1: c + 0.55, y0: 13.6, y1: 15.0, glass: 'sash', cell: cell(), k: 'attic', c });
    }
    return holes;
  }
  /** trims for palazzo holes */
  function palazzoTrim(E, holes) {
    for (const h of holes) {
      const c = h.c;
      switch (h.k) {
        case 'garch':
          box(LS, E, h.u0 - 0.12, h.u1 + 0.12, h.y0 - 0.18, h.y0, 0, 0.16);
          voussoirs(RU, E, c, h.y1 - (h.u1 - h.u0) / 2, (h.u1 - h.u0) / 2, 0.5, 0.12, 9);
          box(LS, E, h.u0 - 0.28, h.u0, h.y1 - (h.u1 - h.u0) / 2 - 0.22, h.y1 - (h.u1 - h.u0) / 2, 0, 0.12);
          box(LS, E, h.u1, h.u1 + 0.28, h.y1 - (h.u1 - h.u0) / 2 - 0.22, h.y1 - (h.u1 - h.u0) / 2, 0, 0.12);
          grille(E, h.u0, h.u1, h.y0, h.y0 + 1.45);
          break;
        case 'grect':
          frame(LS, E, h.u0, h.u1, h.y0, h.y1, 0.16, 0.08);
          box(LS, E, h.u0 - 0.3, h.u1 + 0.3, h.y1 + 0.16, h.y1 + 0.4, 0, 0.18);
          grille(E, h.u0, h.u1, h.y0, h.y0 + 1.45);
          break;
        case 'gdoor':
          box(LS, E, h.u0 - 0.45, h.u0, h.y0, 4.95, 0, 0.18); box(LS, E, h.u1, h.u1 + 0.45, h.y0, 4.95, 0, 0.18);
          box(LS, E, h.u0 - 0.55, h.u1 + 0.55, 4.95, 5.45, 0, 0.24);
          box(LS, E, h.u0 - 0.75, h.u1 + 0.75, 5.45, 5.75, 0, 0.42);
          pbox(pDoor, E, h.u0 + 0.02, h.u1 - 0.02, 3.7, 3.78, -0.24, -0.18);
          break;
        case 'sdoor':
          frame(LS, E, h.u0, h.u1, h.y0, h.y1, 0.16, 0.08, false);
          box(LS, E, h.u0 - 0.3, h.u1 + 0.3, h.y1 + 0.16, h.y1 + 0.38, 0, 0.2);
          break;
        case 'mezz':
          frame(LS, E, h.u0, h.u1, h.y0, h.y1, 0.12, 0.06);
          break;
        case 'jdoor': {
          const R = (h.u1 - h.u0) / 2, yr = h.y1 - R;
          voussoirs(RU, E, c, yr, R, 0.55, 0.14, 9);
          box(LS, E, h.u0 - 0.3, h.u0, yr - 0.25, yr, 0, 0.14); box(LS, E, h.u1, h.u1 + 0.3, yr - 0.25, yr, 0, 0.14);
          pbox(pDoor, E, h.u0 + 0.02, h.u1 - 0.02, yr - 0.08, yr, -0.32, -0.26);
          break;
        }
        case 'pped': case 'pflat': case 'pplain': case 'pfrench':
          frame(LS, E, h.u0, h.u1, h.y0, h.y1, 0.18, 0.09, false);
          box(LS, E, h.u0 - 0.32, h.u1 + 0.32, h.y0 - 0.2, h.y0, 0, 0.17);
          if (h.k !== 'pfrench') { console_(LS, E, h.u0 - 0.1, h.y0 - 0.2, 0.18, 0.35, 0.16); console_(LS, E, h.u1 + 0.1, h.y0 - 0.2, 0.18, 0.35, 0.16); }
          if (h.k === 'pplain') break;
          box(LS, E, h.u0 - 0.3, h.u1 + 0.3, h.y1 + 0.18, h.y1 + 0.42, 0, 0.12);          // frieze
          box(LS, E, h.u0 - 0.42, h.u1 + 0.42, h.y1 + 0.42, h.y1 + 0.58, 0, 0.26);        // cornice
          console_(LS, E, h.u0 - 0.27, h.y1 + 0.42, 0.14, 0.55, 0.22); console_(LS, E, h.u1 + 0.27, h.y1 + 0.42, 0.14, 0.55, 0.22);
          if (h.k === 'pped') pediment(LS, E, c, (h.u1 - h.u0) / 2 + 0.42, h.y1 + 0.58, 0.72, 0.24);
          break;
        case 'parch': {
          const R = (h.u1 - h.u0) / 2, yr = h.y1 - R;
          archivolt(LS, E, c, yr, R, 0.2, 0.1, 10);
          box(LS, E, h.u0 - 0.2, h.u0, h.y0, yr, 0, 0.1, { top: false }); box(LS, E, h.u1, h.u1 + 0.2, h.y0, yr, 0, 0.1, { top: false });
          box(LS, E, c - 0.17, c + 0.17, h.y1 - 0.1, h.y1 + 0.38, 0, 0.18);            // keystone
          box(LS, E, h.u0 - 0.35, h.u1 + 0.35, 7.25, h.y0, 0, 0.12);                   // balustrade panel
          for (let k = 0; k < 6; k++) { const u = h.u0 - 0.15 + (k + 0.5) * (h.u1 - h.u0 + 0.3) / 6; box(LS, E, u - 0.06, u + 0.06, 7.37, h.y0 - 0.1, 0.12, 0.2, { top: false, bottom: false }); }
          box(LS, E, h.u0 - 0.38, h.u1 + 0.38, h.y0 - 0.1, h.y0, 0, 0.24);
          break;
        }
        case 'attic':
          frame(LS, E, h.u0, h.u1, h.y0, h.y1, 0.14, 0.07);
          box(LS, E, h.u0 - 0.22, h.u1 + 0.22, h.y0 - 0.24, h.y0 - 0.14, 0, 0.12);
          break;
        default:
      }
    }
  }
  /** horizontal bands of a palazzo facade (water table, belt, sill course, attic sill) */
  function palazzoBands(E, u0, u1, e0 = 0, e1 = 0) {
    const x = (d) => [u0 - e0 * d, u1 + e1 * d];
    box(LS, E, ...x(0.14), -0.3, 0.95, 0, 0.14);
    box(LS, E, ...x(0.18), 0.95, 1.12, 0, 0.18);
    box(LS, E, ...x(0.1), 5.75, 6.55, 0, 0.1);        // belt course (inscription band)
    box(LS, E, ...x(0.2), 6.55, 6.75, 0, 0.2);
    box(LS, E, ...x(0.12), 7.05, 7.25, 0, 0.12);      // sill course
    box(LS, E, ...x(0.12), 12.95, 13.2, 0, 0.12);     // attic sill band
  }
  /** a complete palazzo wall run: walls (holedWall) + trims; wall plane at offset d */
  function palazzoRun(E, u0, u1, bays, opts = {}) {
    const holes = palazzo(E, u1 - u0, bays, opts).filter((h) => h.u0 >= u0 - 0.01 && h.u1 <= u1 + 0.01);
    holedWall(B, RU, E, 0, -0.3, ARCH0, holes, { reveal: 0.3, u0, u1 });
    palazzoTrim(E, holes);
    for (const b of bays) if (b.c > u0 && b.c < u1 && b.pat !== false) patera(LS, E, b.c, 16.45, 0.3, 0.07);
    return holes;
  }

  // ================================================================ Huntington Ave (facade 3)
  const EH = edgeFrame(F3[0], F3[1]), LH = EH.L;   // 51.89
  const PV0 = 12.6, PV1 = 26.2, PVD = 0.25;        // centre pavilion (projects 0.25 m)
  {
    const wing = [2.9, 6.4, 9.9].map((c) => ({ c, g: 'arch', p: 'ped' }));
    const mid = [{ c: 14.9, g: 'rect', p: 'arch' }, { c: 19.4, g: 'door', p: 'arch' }, { c: 23.9, g: 'rect', p: 'arch' }];
    const right = [28.8, 32.4, 35.9].map((c) => ({ c, g: 'arch', p: 'ped' })).concat([41.6, 44.9, 48.2].map((c) => ({ c, g: 'sdoor', p: 'flat' })));
    palazzoRun(EH, 0, PV0, wing, { cells: 1 });
    palazzoRun(EH, PV1, LH, right, { cells: 5 });
    const Ep = sh(EH, PVD);
    palazzoRun(Ep, PV0, PV1, mid, { cells: 9 });
    // pavilion side returns
    for (const u of [PV0, PV1]) box(RU, EH, u - (u === PV0 ? 0 : 0.01), u + (u === PV0 ? 0.01 : 0), -0.3, ARCH0, 0, PVD);
    palazzoBands(EH, 0, PV0, 1, 0); palazzoBands(EH, PV1, LH, 0, 1); palazzoBands(Ep, PV0, PV1, 1, 1);
    // corner quoins
    quoins(EH, 0, 1.3, 1.12, ARCH0); quoins(EH, LH - 1.2, LH, 1.12, ARCH0); quoins(EH, 38.6, 39.6, 1.12, ARCH0, 0.07);
    // white marble pilasters + engaged Ionic columns (2 storeys, sill course to architrave)
    for (const [a, b] of [[PV0, PV0 + 0.65], [PV1 - 0.65, PV1]]) { pbox(pWhite, Ep, a, b, 7.25, ARCH0, 0, 0.16); pbox(pWhite, Ep, a - 0.08, b + 0.08, ARCH0 - 0.4, ARCH0, 0, 0.24); pbox(pWhite, Ep, a - 0.06, b + 0.06, 7.25, 7.6, 0, 0.22); }
    for (const u of [17.15, 21.65]) {
      const [x, , z] = P3(Ep, u, 0, 0.3);
      const n0 = B.acc('paint').u.length;
      column(B, 'paint', x, z, 7.25, ARCH0 - 7.25, 0.4, { order: 'ionic', face: [Ep.nx, Ep.nz], seg: 12 });
      K.repaint(B, pWhite, n0);
    }
    entablature(EH, 0, PV0, 1, 0); entablature(EH, PV1, LH, 0, 1); entablature(Ep, PV0, PV1, 1, 1, true);
    // frieze inscription panels over the centre (3)
    for (const c of [14.9, 19.4, 23.9]) box(LS, Ep, c - 1.5, c + 1.5, 16.1, 16.85, 0.05, 0.1);
    // inscription in the belt course over the corner wing
    const ins = K.sign('NEW ENGLAND CONSERVATORY OF MUSIC', { font: 'bold 64px "Times New Roman", Georgia, serif', fg: '#4a4236', h: 84, pad: 6, letterSpacing: 4 });
    K.signAt(B, ins, EH, 6.75, 5.86, 0.52, 0.105);
    // entrance steps (door sill 0.75), 3 risers out to d = 1.2
    for (let k = 0; k < 3; k++) pbox(pGran, EH, 18.0 - 0.3 * k, 20.8 + 0.3 * k, -0.3, 0.75 - 0.2 * k, PVD, PVD + 0.4 + 0.4 * k);
    // bracket lanterns (2 globes) over the rect windows flanking the entrance
    for (const c of [14.9, 23.9]) {
      pbox(pIron, Ep, c - 0.05, c + 0.05, 5.0, 5.2, 0, 0.55);
      pbox(pIron, Ep, c - 0.42, c + 0.42, 5.05, 5.12, 0.45, 0.55);
      for (const s of [-0.38, 0.38]) { const [x, , z] = P3(Ep, c + s, 0, 0.5); B.lathe('lampGlow', x, z, [[0.0, 5.14], [0.15, 5.22], [0.16, 5.36], [0.1, 5.47], [0.0, 5.5]], 8); }
    }
    // poster cases on the piers, planting beds + low iron fence
    for (const [k, u] of [4.65, 8.15, 11.6, 27.0, 30.6, 34.15, 37.3].entries()) {
      for (const s of [-0.5, 0.5]) pbox(pCase, EH, u + s - 0.04, u + s + 0.04, G, 0.75, 1.62, 1.7);
      pbox(pCase, EH, u - 0.56, u + 0.56, 0.75, 2.6, 1.6, 1.74);
      pbox(pPaper, EH, u - 0.45, u + 0.45, 0.86, 2.49, 1.74, 1.745);
      pbox(posters[k % posters.length], EH, u - 0.38, u + 0.38, 0.95, 2.4, 1.745, 1.75);
    }
    for (const [a, b] of [[1.4, 17.4], [21.4, 39.0]]) bed(EH, a, b, 1.6);
  }

  // ================================================================ Gainsborough St (facade 2), u from St Botolph end
  const EG = edgeFrame(F2[0], F2[1]), LG = EG.L;   // 59.34
  const C = LG / 2;
  {
    const wingA = [3.1, 6.75, 10.4].map((c) => ({ c, g: 'arch', p: 'ped' }));
    const wingB = [3.1, 6.75, 10.4].map((c) => ({ c: LG - c, g: 'arch', p: 'ped' }));
    const mid = [
      { c: C - 12.8, g: 'arch', p: 'plain' }, { c: C - 9.1, g: 'arch', p: 'plain' }, { c: C - 6.3, g: 'narrow', p: 'none', a: false, pat: false },
      { c: C - 3.4, g: 'jdoor', p: 'french' }, { c: C, g: 'jdoor', p: 'french' }, { c: C + 3.4, g: 'jdoor', p: 'french' },
      { c: C + 6.3, g: 'narrow', p: 'none', a: false, pat: false }, { c: C + 9.1, g: 'arch', p: 'plain' }, { c: C + 12.8, g: 'arch', p: 'plain' },
    ];
    palazzoRun(EG, 0, LG, [...wingA, ...mid, ...wingB], { cells: 3 });
    palazzoBands(EG, 0, LG, 1, 1);
    for (const [a, b] of [[0, 1.3], [12.6, 13.6], [LG - 13.6, LG - 12.6], [LG - 1.3, LG]]) quoins(EG, a, b, 1.12, ARCH0);
    entablature(EG, 0, LG, 1, 1);
    // "JORDAN HALL" panel in the frieze
    box(LS, EG, C - 2.6, C + 2.6, 16.05, 16.9, 0.05, 0.1);
    const jh = K.sign('JORDAN HALL', { font: 'bold 64px "Times New Roman", Georgia, serif', fg: '#5e574b', h: 84, pad: 8, letterSpacing: 8 });
    K.signAt(B, jh, EG, C, 16.22, 0.5, 0.105);
    // granite steps up to the doors (sill 0.95): 5 risers out to d = 2.0, pedestals with 5-globe lamp standards
    for (let k = 0; k < 5; k++) pbox(pGran, EG, C - 5.0, C + 5.0, -0.3, 0.95 - 0.16 * k, 0, 0.45 + 0.39 * k, { back: false });
    for (const s of [-1, 1]) {
      const u = C + s * 5.6;
      pbox(pGran, EG, u - 0.6, u + 0.6, -0.3, 1.25, 0, 2.2);
      pbox(pGran, EG, u - 0.7, u + 0.7, 1.25, 1.4, -0.05, 2.3);
      const [x, , z] = P3(EG, u, 0, 1.4);
      const n0 = B.acc('paint').u.length;
      B.lathe('paint', x, z, [[0.22, 1.4], [0.22, 1.7], [0.1, 1.85], [0.08, 4.0], [0.12, 4.15], [0.0, 4.2]], 8);
      for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { B.box('paint', x + dx / 2, z + dz / 2, Math.abs(dx) + 0.06, Math.abs(dz) + 0.06, 4.05, 4.12); }
      K.repaint(B, pIron, n0);
      for (const [dx, dz, y] of [[0.5, 0, 4.12], [-0.5, 0, 4.12], [0, 0.5, 4.12], [0, -0.5, 4.12], [0, 0, 4.2]]) B.lathe('lampGlow', x + dx, z + dz, [[0.0, y], [0.17, y + 0.1], [0.19, y + 0.24], [0.12, y + 0.36], [0.0, y + 0.4]], 8);
    }
    // wrought-iron balcony on consoles over the entrance (sill course level)
    const b0 = C - 8.4, b1 = C + 8.4, by = 7.1;
    box(LS, EG, b0, b1, by - 0.28, by, 0, 1.05);
    for (let u = b0 + 0.4; u <= b1 - 0.3; u += 2.1) console_(LS, EG, u, by - 0.28, 0.32, 0.9, 0.95);
    pbox(pBal, EG, b0, b1, by + 0.92, by + 1.0, 0.92, 1.02);
    pbox(pBal, EG, b0, b1, by + 0.05, by + 0.12, 0.94, 1.0);
    const rail = K.sign('', { h: 64, w: 256, pad: 0, draw: (g, x, y, w, h) => {
      g.strokeStyle = '#2f3d3f'; g.lineWidth = 5;
      for (let i = 0; i < 8; i++) { const cx = x + 16 + i * 32; g.beginPath(); g.moveTo(cx, y + 2); g.lineTo(cx, y + h - 2); g.stroke(); g.beginPath(); g.ellipse(cx + 16, y + h / 2, 11, 22, 0, 0, Math.PI * 2); g.stroke(); }
    } });
    for (let u = b0; u < b1 - 0.01; u += 3.36) K.signAt(B, rail, EG, u + 1.68, by + 0.12, 0.8, 0.97);
    for (const s of [b0, b1]) pbox(pBal, EG, s - 0.04, s + 0.04, by, by + 1.0, 0, 1.02);
    // NEC banners on brackets (blue NEC + purple)
    for (const [u, sw, t] of [[C - 1.7, pBan, 'NEC'], [C + 1.7, pBan2, 'NEC']]) {
      pbox(pIron, EG, u - 0.03, u + 0.03, 13.15, 13.25, 0, 0.95);
      pbox(sw, EG, u - 0.42, u + 0.42, 9.2, 13.1, 0.83, 0.87);
      const r = K.sign(t, { font: 'bold 60px Georgia, serif', fg: '#ffffff', h: 80, pad: 10, letterSpacing: 10 });
      K.signAt(B, r, EG, u, 11.9, 0.32, 0.875);
      const r2 = K.sign('New England Conservatory', { font: '40px Georgia, serif', fg: '#ffffff', h: 56, pad: 6 });
      K.signAt(B, r2, EG, u, 11.55, 0.16, 0.875);
    }
    for (const [a, b] of [[1.4, C - 6.8], [C + 6.8, LG - 1.4]]) bed(EG, a, b, 1.5);
  }

  // ================================================================ St Botolph St (facade 1): brick + limestone corner pavilion at u 40.3..53.2
  const ES = edgeFrame(F1[0], F1[1]), LS1 = ES.L;  // 53.18
  const SP0 = LS1 - 12.9;
  {
    const pav = [3.1, 6.75, 10.4].map((c) => ({ c: LS1 - c, g: 'arch', p: 'ped' }));
    palazzoRun(ES, SP0, LS1, pav, { cells: 11 });
    palazzoBands(ES, SP0, LS1, 0, 1);
    quoins(ES, SP0, SP0 + 1.0, 1.12, ARCH0); quoins(ES, LS1 - 1.3, LS1, 1.12, ARCH0);
    entablature(ES, SP0 - 0.4, LS1, 0, 1);
    box(LS, ES, SP0 - 0.4, SP0, ARCH0, TOP, -0.45, 1.08);     // cornice return over the brick
    brickRun(ES, 0, SP0, 2.0, 2.95, true);
  }
  // ================================================================ SW side + south jog (plain buff brick, mostly against neighbours)
  brickRun(edgeFrame(F4[0], F4[1]), 0, edgeFrame(F4[0], F4[1]).L, 2.4, 4.1, false, 1.2);
  for (const F of [F0, N1, N2]) brickRun(edgeFrame(F[0], F[1]), 0, edgeFrame(F[0], F[1]).L, 1.5, 3.0, false);
  // Huntington / Gainsborough cornices return onto the brick sides for 1.2 m
  {
    const E4 = edgeFrame(F4[0], F4[1]);
    holedWall(B, RU, E4, 0, -0.3, ARCH0, [], { u0: 0, u1: 1.2 });
    entablature(E4, 0, 1.2, 0, 0, true);
  }

  /** brick wall run with slit windows; fire escape optional */
  function brickRun(E, u0, u1, first, pitch, street, keep = 0) {
    const holes = [];
    let ci = 2;
    for (let c = u0 + first + keep; c < u1 - 1.2; c += pitch) {
      if (street) holes.push({ u0: c - 0.55, u1: c + 0.55, y0: 1.6, y1: 4.6, arch: true, glass: 'sash', cell: (ci = (ci * 5 + 1) % 16) });
      holes.push({ u0: c - 0.36, u1: c + 0.36, y0: 7.6, y1: 10.9, glass: 'sash', cell: (ci = (ci * 5 + 1) % 16) });
      holes.push({ u0: c - 0.36, u1: c + 0.36, y0: 12.6, y1: 14.7, glass: 'sash', cell: (ci = (ci * 5 + 1) % 16) });
    }
    holedWall(B, BR, E, 0, -0.3, BTOP - 0.3, holes, { reveal: 0.22, u0: u0 + keep, u1 });
    for (const h of holes) box(LS, E, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.12, h.y0, 0, 0.09);
    box(LS, E, u0 + keep, u1, -0.3, 1.0, 0, 0.1);
    box(LS, E, u0 + keep, u1, 6.9, 7.1, 0, 0.08);
    box(LS, E, u0 + keep, u1, BTOP - 0.3, BTOP, -0.3, 0.14);
    box(BR, E, u0 + keep, u1, ROOF, BTOP - 0.3, -0.3, -0.29, { top: false, bottom: false, ends: false, back: true });
    if (street) {   // fire escape (black iron) at ~u 28: platform at 2nd floor, ladder stair to the ground
      const fu = u0 + 28.0;
      pbox(pIron, E, fu - 1.6, fu + 1.6, 7.2, 7.28, 0, 1.1);
      pbox(pIron, E, fu - 1.6, fu + 1.6, 8.1, 8.15, 1.05, 1.1);
      for (const u of [fu - 1.6, fu, fu + 1.6]) pbox(pIron, E, u - 0.03, u + 0.03, 7.28, 8.15, 1.04, 1.1);
      for (let k = 0; k < 12; k++) pbox(pIron, E, fu - 1.5 + k * 0.25, fu - 1.25 + k * 0.25, 7.1 - k * 0.58, 7.15 - k * 0.58, 0.3, 1.0);
      pbox(pIron, E, fu - 1.55, fu + 1.5, 0.15, 7.2, 0.98, 1.02, {});
    }
  }
  /** planting bed (soil + shrubs) d 0..dd with low picket fence at dd */
  function bed(E, a, b, dd) {
    pbox(pSoil, E, a, b, 0.0, G + 0.08, 0.0, dd);
    for (let u = a + 0.5, k = 0; u < b - 0.4; u += 1.25, k++) {
      const h = 0.35 + ((k * 7) % 5) * 0.09, w = 0.35 + ((k * 3) % 4) * 0.08;
      pbox(k % 3 ? pShrub : pShrub2, E, u - w, u + w, G + 0.08, G + 0.08 + h, 0.3, dd - 0.35);
    }
    const r = fence;
    for (let u = a; u < b - 0.01; u += 2.0) K.signAt(B, r, E, Math.min(u + 1.0, b - 1.0), G, 0.95, dd);
  }

  // ================================================================ roof from BPDA (clipped to the footprint)
  {
    const raw = await getBpdaRaw('w29551776');
    if (raw) {
      const P = raw.positions, I = raw.indices;
      const inside = (x, z) => { let c = false; for (let i = 0, j = FP.length - 1; i < FP.length; j = i++) { const [xi, zi] = FP[i], [xj, zj] = FP[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
      const segD = (x, z) => { let m = 1e9; for (let i = 0; i < FP.length; i++) { const [ax, az] = FP[i], [bx, bz] = FP[(i + 1) % FP.length]; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return m; };
      for (let t = 0; t < I.length; t += 3) {
        const a = [P[I[t] * 3], P[I[t] * 3 + 1], P[I[t] * 3 + 2]], b = [P[I[t + 1] * 3], P[I[t + 1] * 3 + 1], P[I[t + 1] * 3 + 2]], c = [P[I[t + 2] * 3], P[I[t + 2] * 3 + 1], P[I[t + 2] * 3 + 2]];
        const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
        if (!inside(cx, cz) || cy < 13.0) continue;
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(...n);
        if (nl < 1e-6) continue;
        const ny = n[1] / nl;
        let sw;
        if (ny >= 0.5) sw = cy < 16 ? pRoofLo : pRoof;
        else if (ny > -0.5) { if (segD(cx, cz) < 1.0 || Math.max(a[1], b[1], c[1]) < 13.9) continue; sw = cy < 18.2 ? pRoofLo : pPent; }
        else continue;
        const tt = [sw.u, sw.v];
        B.triN('paint', a, b, c, n.map((v) => v / nl), n.map((v) => v / nl), n.map((v) => v / nl), tt, tt, tt);
      }
    }
  }

  // ---------------------------------------------------------------- flush, colliders, label
  K.flush(B, 'nec-jordan-hall', { maxDraws: 12, maxTris: 60000 });

  K.collide(cw(FP), 0, TOP);
  // steps: Gainsborough entrance flight (walkable), Huntington entrance steps
  {
    const quad = (E, u0, u1, d0, d1) => [P3(E, u0, 0, d0), P3(E, u1, 0, d0), P3(E, u1, 0, d1), P3(E, u0, 0, d1)].map((p) => [p[0], p[2]]);
    ctx.walkable.addFn(quad(EG, C - 5.0, C + 5.0, 0, 2.01), (x, z) => {
      const d = (x - EG.ax) * EG.nx + (z - EG.az) * EG.nz;
      const k = Math.max(0, Math.min(4, Math.floor((d - 0.45) / 0.39) + 1));
      return 0.95 - 0.16 * k;
    });
    ctx.walkable.addFn(quad(EH, 18.0, 20.8, PVD, PVD + 1.2), (x, z) => {
      const d = (x - EH.ax) * EH.nx + (z - EH.az) * EH.nz - PVD;
      const k = Math.max(0, Math.min(2, Math.floor((d - 0.4) / 0.4) + 1));
      return 0.75 - 0.2 * k;
    });
    for (const s of [-1, 1]) K.collide(quad(EG, C + s * 5.6 - 0.6, C + s * 5.6 + 0.6, 0, 2.2), 0, 4.5);
  }
  const [cx, cz] = P3(EH, LH / 2, 0, -25).filter((_, i) => i !== 1);
  const [tx, , tz] = P3(EH, 19.4, 0, 7.0), [fx, , fz] = P3(EH, 19.4, 0, 0);
  K.label({ name: meta.name, zh: meta.zh, poly: cw(FP), x: cx, z: cz, teleport: { x: tx, z: tz, yaw: yawTo(tx, tz, fx, fz) } });
}
