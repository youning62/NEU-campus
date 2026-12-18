// Behrakis Health Sciences Center (30 Leon St, 2002) — round-2 1:1 module (westvillage region).
// Spec & measurements: research/buildings/behrakis-center/spec.md + facade-arc.json.
// Massing: BPDA BOS-JWFTR-AK7S5-G3WD6 (shared with WV E + WV Garage; split by the OSM footprint) + 2023 ortho:
//   quarter-fan plan = straight north face + circular arc (centre (-194.83, 332.33), r 29.34, fit to the BPDA rim)
//   + SW face shared with the WV Garage (roof deck 8.7 m). Glass rim 30.5 m, louvre screen to 35.0 m, mech penthouse 36.0 m (BPDA).
// Facades (Mapillary 2017/2026 + Commons): light blue-teal curtain wall, 5 floors x 4.4 m (2 glass rows per floor,
//   ~1.35 m modules, thin silver frames) over a 1.3 m silver fascia; ground storey (7.2 m) recessed 2.6 m behind round
//   silver columns; main entrance portal "The Behrakis Health Sciences Center" / "30" on the NE (Centennial Common);
//   brick stair parapet with the T-rex graffiti mural at the Leon St (SE) end; teal glass shaft on the SW face.
import * as THREE from 'three';
import { getKit, Kit } from './_kit/index.js';
import { mergeGeometries } from '../../../core/util.js';

export const meta = {
  name: 'Behrakis Health Sciences Center', zh: '贝拉基斯健康科学中心', region: 'westvillage',
  sources: [
    'mapillary:1153031427511833', 'mapillary:2268952983662989', 'mapillary:1008818028937685', 'mapillary:1982906649347545',
    'mapillary:782818755765491', 'mapillary:2449767532097054', 'mapillary:529841215063559', 'mapillary:174157211262391',
    'mapillary:616791123055194', 'mapillary:1726845800830944',
    'commons:File:Behrakis Health Sciences Center, Northeastern University.jpg (Piotrus, CC BY-SA 2.5)',
    'commons:File:Behrakis Health Sciences Center.jpg (Michelle Callinan, CC BY 2.0)',
    'bpda:BOS-JWFTR-AK7S5-G3WD6', 'bpda-ortho-2023', 'esri-world-imagery (reference only)',
  ],
};
export const replaces = ['w240326471'];

// ---------------------------------------------------------------- measured constants (spec.md)
const GLASS = '#527d94';    // blue-teal reflective glass (refs #5e8492 .. #8db4c2)
const GGLASS = '#2f4442';   // ground-storey glazing in the shade of the overhang (green-grey, Commons 00 #808f84 sunlit)
const FRAME = '#b8c0c6';    // thin clear-anodised / silver mullions
const ALU = '#d0d7dc';      // columns, portal, rails (sunlit #cddae5, shade #b0babf)
const DARK = '#4b5157';     // dark grey metal fascia + soffit band over the colonnade (lead review of f2_0 / f3_0)
const BRICK = '#a26b4c';    // orange-brown brick stair parapet (sunlit; shade #6c4e3c)
const TEAL = '#466b76';     // teal glass shaft
const C = [-194.83, 332.33], R = 29.34;                // arc
const NW = [-219.3, 299.3], WC = [-222.0, 314.3], SEB = [-168.2, 343.5];   // NW corner, west corner, SW line end
const GF = 7.2, FASCIA = 8.5, RIM = 30.5, TOP = 35.0, PH = 36.0, PH_IN = 6.0, FLOOR = 4.4;
const RECESS = 2.6, CROWN_IN = 0.45;
const GARAGE = 8.7;

// ---------------------------------------------------------------- geometry helpers
const D2R = Math.PI / 180;
const arcPt = (r, th) => [C[0] + r * Math.cos(th * D2R), C[1] + r * Math.sin(th * D2R)];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** intersection of lines p+t*d and q+s*e */
function isect(p, p2, q, q2) {
  const d = [p2[0] - p[0], p2[1] - p[1]], e = [q2[0] - q[0], q2[1] - q[1]];
  const den = d[0] * e[1] - d[1] * e[0];
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}
/** shift line a->b by d along the facade outward normal n = (-t.z, t.x) (negative = inward) */
function shift(a, b, d) {
  const L = dist(a, b), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
  return [[a[0] - tz * d, a[1] + tx * d], [b[0] - tz * d, b[1] + tx * d]];
}
/** angle (deg) where the circle of radius r meets the line a->b (the solution with the larger angle) */
function arcLineTheta(r, a, b) {
  const d = [b[0] - a[0], b[1] - a[1]], f = [a[0] - C[0], a[1] - C[1]];
  const A = d[0] * d[0] + d[1] * d[1], Bq = 2 * (f[0] * d[0] + f[1] * d[1]), Cq = f[0] * f[0] + f[1] * f[1] - r * r;
  const disc = Math.sqrt(Math.max(0, Bq * Bq - 4 * A * Cq));
  const ths = [(-Bq - disc) / (2 * A), (-Bq + disc) / (2 * A)].map((t) => Math.atan2(a[1] + d[1] * t - C[1], a[0] + d[0] * t - C[0]) / D2R);
  return Math.max(...ths);
}
/** tangent angle (deg) of the line from point P to the circle (north-side tangent) */
function tangentTheta(P) {
  const dx = P[0] - C[0], dz = P[1] - C[1], d = Math.hypot(dx, dz);
  return (Math.atan2(dz, dx) + Math.acos(R / d)) / D2R;
}
/** arc polyline from th0 down to th1 (facade order: decreasing angle = left->right seen from outside) */
function arcRun(r, th0, th1, maxLen = 1.35) {
  const n = Math.max(1, Math.ceil((Math.abs(th0 - th1) * D2R * r) / maxLen)), out = [];
  for (let i = 0; i <= n; i++) out.push(arcPt(r, th0 + ((th1 - th0) * i) / n));
  return out;
}
/** split a straight run a->b into pieces of <= maxLen (returns points) */
function lineRun(a, b, maxLen = 1.35) {
  const n = Math.max(1, Math.ceil(dist(a, b) / maxLen)), out = [];
  for (let i = 0; i <= n; i++) out.push(lerp2(a, b, i / n));
  return out;
}
/** generic quad [p0(bottom-left), p1(bottom-right), p2(top-right), p3(top-left)] in 3D with uvs; normal from winding */
function quad3(P, UV, want = null) {
  const g = new THREE.BufferGeometry();
  let idx = [0, 1, 2, 0, 2, 3];
  if (want) {
    const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], e2 = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) idx = [0, 2, 1, 0, 3, 2];
  }
  const pos = [], uv = [];
  for (const i of idx) { pos.push(...P[i]); uv.push(...UV[i]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
/** vertical strip along polyline pts (facade order -> outward = (-dz,dx)), y0..y1 (numbers or fn(i)), offset `off` out */
function strip(pts, y0, y1, off = 0, uvFn = null) {
  const gs = [];
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = shift(pts[i], pts[i + 1], off), L = dist(a, b);
    const ya0 = typeof y0 === 'function' ? y0(i) : y0, yb0 = typeof y0 === 'function' ? y0(i + 1) : y0;
    const ya1 = typeof y1 === 'function' ? y1(i) : y1, yb1 = typeof y1 === 'function' ? y1(i + 1) : y1;
    const UV = uvFn ? uvFn(s, s + L, ya0, yb0, ya1, yb1) : [[s, ya0], [s + L, yb0], [s + L, yb1], [s, ya1]];
    gs.push(quad3([[a[0], ya0, a[1]], [b[0], yb0, b[1]], [b[0], yb1, b[1]], [a[0], ya1, a[1]]], UV));
    s += L;
  }
  return gs;
}

// ---------------------------------------------------------------- crown louvre + mural atlas (one texture, 1024²)
function atlasMaterial() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  // top half: louvre screen module (1.35 m wide): light grey panel, 5 vertical ribs + horizontal blades
  g.fillStyle = '#e1e5e7'; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 16) { g.fillStyle = 'rgba(70,78,84,0.12)'; g.fillRect(0, y, 1024, 5); }
  for (let k = 0; k < 5; k++) { const x = k * 204.8; g.fillStyle = '#e2e6e8'; g.fillRect(x, 0, 26, 512); g.fillStyle = 'rgba(60,66,72,0.45)'; g.fillRect(x + 26, 0, 8, 512); }
  g.fillStyle = '#dfe3e5'; g.fillRect(0, 0, 1024, 18); g.fillRect(0, 494, 1024, 18);
  // bottom half: graffiti mural (transparent background) — T-rex + triceratops on a white paint splash, colour streaks
  const Y0 = 512, H = 512;
  const R = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  g.save(); g.beginPath(); g.rect(0, Y0, 1024, H); g.clip();
  g.fillStyle = '#f2f1ec';
  const blob = (x, y, r) => { g.beginPath(); for (let a = 0; a <= 24; a++) { const t = (a / 24) * Math.PI * 2, rr = r * (0.75 + R() * 0.5); g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr * 0.8); } g.fill(); };
  for (let i = 0; i < 26; i++) blob(60 + R() * 560, Y0 + 120 + R() * 330, 40 + R() * 70);
  for (let i = 0; i < 22; i++) blob(560 + R() * 440, Y0 + 380 + R() * 110, 20 + R() * 40);
  for (let i = 0; i < 40; i++) { const x = R() * 800, y = Y0 + 100 + R() * 250; g.fillRect(x, y, 3 + R() * 4, 20 + R() * 60); } // drips
  const streak = (col, y, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(240, y); g.bezierCurveTo(500, y - 40, 700, y + 50, 1020, y - 10); g.stroke(); };
  streak('#c0303a', Y0 + 400, 14); streak('#7a3d8c', Y0 + 425, 12); streak('#e59a2a', Y0 + 450, 12); streak('#3e7fc1', Y0 + 470, 8); streak('#f0d040', Y0 + 488, 6);
  // T-rex (dark grey), left, leaping to the right
  g.fillStyle = '#3c3f43';
  g.beginPath(); g.ellipse(250, Y0 + 300, 120, 80, -0.3, 0, Math.PI * 2); g.fill();                 // body
  g.beginPath(); g.moveTo(140, Y0 + 330); g.quadraticCurveTo(40, Y0 + 400, 20, Y0 + 470); g.lineTo(60, Y0 + 460); g.quadraticCurveTo(110, Y0 + 400, 180, Y0 + 370); g.fill(); // tail
  g.beginPath(); g.moveTo(320, Y0 + 240); g.quadraticCurveTo(340, Y0 + 150, 330, Y0 + 110); g.lineTo(420, Y0 + 95); g.lineTo(470, Y0 + 140); g.lineTo(400, Y0 + 165); g.lineTo(380, Y0 + 250); g.fill(); // neck + head
  g.fillStyle = '#5c6066'; g.beginPath(); g.moveTo(400, Y0 + 165); g.lineTo(470, Y0 + 150); g.lineTo(460, Y0 + 185); g.lineTo(395, Y0 + 190); g.fill(); // jaw
  g.fillStyle = '#c0303a'; g.fillRect(420, Y0 + 158, 70, 6);                                              // tongue
  g.fillStyle = '#2a2c30';
  g.beginPath(); g.moveTo(230, Y0 + 350); g.lineTo(200, Y0 + 450); g.lineTo(250, Y0 + 455); g.lineTo(290, Y0 + 360); g.fill();   // legs
  g.beginPath(); g.moveTo(300, Y0 + 330); g.lineTo(340, Y0 + 430); g.lineTo(380, Y0 + 420); g.lineTo(340, Y0 + 320); g.fill();
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8a8f96' : '#5c6066'; g.beginPath(); g.arc(170 + R() * 180, Y0 + 260 + R() * 90, 10 + R() * 18, 0, Math.PI * 2); g.fill(); }
  // triceratops / bird shapes (grey), right of the T-rex
  g.fillStyle = '#6b7077';
  g.beginPath(); g.ellipse(560, Y0 + 330, 80, 50, 0.2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(600, Y0 + 300); g.lineTo(700, Y0 + 230); g.lineTo(640, Y0 + 320); g.fill();
  for (let i = 0; i < 6; i++) { g.fillStyle = '#2a2c30'; const x = 450 + R() * 300, y = Y0 + 80 + R() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y + 6); g.lineTo(x + 36, y); g.lineTo(x + 18, y + 12); g.fill(); }
  g.restore();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.7, metalness: 0.1 });
  m.name = 'behrakis:atlas';
  return m;
}

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('behrakis-center');
  const kit = new Kit(ctx, { seed: 'behrakis-center' });
  K.mat('bhAlu', { color: ALU, rough: 0.4, metal: 0.45 });
  K.mat('bhDark', { color: DARK, rough: 0.45, metal: 0.4 });
  K.mat('bhBrick', { tex: 'brick', color: BRICK, T: 2, mortar: '#b9ab98' });
  const atlasGeo = [];

  // ---------------------------------------------------------------- plan
  const thT = tangentTheta(NW);                            // north face tangent point (~ -82 deg)
  const thSE = arcLineTheta(R, WC, SEB);                   // arc meets the SW line (~ +20 deg)
  const T = arcPt(R, thT);
  const SE = arcPt(R, thSE);
  const arcO = arcRun(R, thSE, thT);                       // outer arc, facade order (SE -> north)
  const UP = [...arcO, NW, WC];                            // upper volume ring (facade order)
  // ground storey: arc + north face recessed by RECESS; west + SW flush
  const Ri = R - RECESS;
  const thSEi = arcLineTheta(Ri, WC, SEB);
  const [nA, nB] = shift(T, NW, -RECESS);                  // north line moved inward (stays tangent to the inner arc)
  const NWi = isect(nA, nB, NW, WC);
  const arcI = arcRun(Ri, thSEi, thT, 1.5);
  const GROUND = [...arcI, NWi, WC];

  // ---------------------------------------------------------------- curtain wall (upper floors)
  const cwSpec = (len, floors, o = {}) => ({
    wall: { color: o.glass ?? GLASS, material: 'glass' }, window: { type: 'curtain', glass: o.glass ?? GLASS }, floor_heights: floors,
    curtain: { module_w: o.module ?? len, mullion_w: o.mw ?? 0.07, transom_h: o.transom ?? [2.2], frame: FRAME }, lit: o.lit ?? 0.4,
  });
  const UPF = Array(5).fill(FLOOR);
  for (let i = 0; i < arcO.length - 1; i++) kit.facade(arcO[i], arcO[i + 1], cwSpec(dist(arcO[i], arcO[i + 1]), UPF), { y0: FASCIA, y1: RIM });
  kit.facade(T, NW, cwSpec(0, UPF, { module: 1.35 }), { y0: FASCIA, y1: RIM });          // north (f5)
  kit.facade(NW, WC, cwSpec(0, UPF, { module: 1.35 }), { y0: FASCIA, y1: RIM });         // west (f6) - unverified
  kit.facade(WC, SE, cwSpec(0, [FASCIA + FLOOR - GARAGE, ...UPF.slice(1)], { module: 1.35 }), { y0: GARAGE, y1: RIM }); // SW (courtyard over garage) - unverified
  B.add('concrete', strip([WC, SE], 0, GARAGE, 0)[0]);                                        // party face hidden by the garage

  // ---------------------------------------------------------------- fascia, soffit, ground storey
  // fascia band (7.2-8.5) on arc + north (+ west), projecting 0.08 m; thin dark reveal line above it
  for (const g of strip([...arcO, NW, WC], GF, FASCIA, 0.08)) B.add('bhDark', g);
  { // fascia bottom edge (to the soffit) and panel joints every ~2.7 m
    for (let i = 0; i < arcO.length - 1; i += 2) { const p = shift(arcO[i], arcO[i + 1], 0.1)[0]; B.box(0.04, FASCIA - GF, 0.04, p[0], GF, p[1], 0, 'concrete'); }
  }
  // soffit (down-facing) between upper face and recessed glass
  B.flat([...arcO, NW, NWi, ...[...arcI].reverse()], GF, 'bhDark', [], true);
  // recessed storefront glazing (two transoms), skipping the entrance portal span
  const thE = -52, halfE = (5.6 / 2 / Ri) / D2R;            // main entrance centre (arc chord f4, az 38 deg)
  const gSpec = (len, o = {}) => cwSpec(len, [GF], { transom: [3.4, 5.3], lit: 0.55, mw: 0.08, glass: GGLASS, ...o });
  let portal = null;
  for (let i = 0; i < arcI.length - 1; i++) {
    const thm = Math.atan2((arcI[i][1] + arcI[i + 1][1]) / 2 - C[1], (arcI[i][0] + arcI[i + 1][0]) / 2 - C[0]) / D2R;
    if (Math.abs(thm - thE) < halfE) continue;
    kit.facade(arcI[i], arcI[i + 1], gSpec(dist(arcI[i], arcI[i + 1])), { y0: 0, y1: GF });
  }
  {
    const pa = arcPt(Ri, thE + halfE), pb = arcPt(Ri, thE - halfE);
    // short returns of the glass line to the portal chord
    portal = kit.frame(pa, pb);
    kit.facade(pa, pb, cwSpec(0, [2.5, 0.45, GF - 2.95], { module: 0.93, transom: [], lit: 1, mw: 0.09, glass: GGLASS }), { y0: 0, y1: GF });
  }
  kit.facade(nA, NWi, gSpec(0, { module: 1.5 }), { y0: 0, y1: GF });                     // north ground storey
  kit.facade(NWi, WC, gSpec(0, { module: 1.5 }), { y0: 0, y1: GF });                     // west ground storey (flush, unverified)
  // granite base under the storefront glazing
  for (const g of strip([...arcI, NWi, WC], 0, 0.4, 0.04)) B.add('concrete', g);

  // ---------------------------------------------------------------- main entrance portal (Commons 00, f4_1, f5_0)
  {
    const F = portal, W = F.len, ang = Math.atan2(F.n[0], F.n[1]);
    const P = (u, w) => { const p = F.L(u, 0, w); return [p[0], p[2]]; };
    const box = (u0, u1, y0, y1, w0, w1, k = 'bhAlu') => { const [x, z] = P((u0 + u1) / 2, (w0 + w1) / 2); B.box(u1 - u0, y1 - y0, w1 - w0, x, y0, z, ang, k); };
    box(-0.4, 0.05, 0, 3.45, -0.1, 0.45);           // jambs
    box(W - 0.05, W + 0.4, 0, 3.45, -0.1, 0.45);
    box(-0.4, W + 0.4, 2.95, 3.6, -0.1, 0.5);        // sign band / head
    box(-0.5, W + 0.5, 0, 0.03, 0, 2.0, 'concrete'); // granite apron
    const [sx, sz] = P(W / 2, 0.5);
    B.sign('The Behrakis Health Sciences Center', { x: sx, y: 3.06, z: sz, rotY: ang, h: 0.42, style: { color: '#4b5359', font: '500 44px Georgia, "Times New Roman", serif' }, off: 0.02 });
    const [nx, nz] = P(W / 2, 0.02);
    B.sign('30', { x: nx, y: 2.52, z: nz, rotY: ang, h: 0.4, style: 'black', off: 0.03 });
    // two pairs of double doors: brushed frames (stiles + head), granite threshold
    const d0 = W / 2 - 2.3;
    for (const u of [d0, d0 + 0.9, d0 + 1.8, W - d0 - 1.8, W - d0 - 0.9, W - d0]) box(u - 0.06, u + 0.06, 0, 2.45, 0, 0.12);
    box(d0 - 0.06, d0 + 1.86, 2.4, 2.5, 0, 0.12); box(W - d0 - 1.86, W - d0 + 0.06, 2.4, 2.5, 0, 0.12);
    for (const u of [d0 + 0.45, d0 + 1.35, W - d0 - 1.35, W - d0 - 0.45]) box(u - 0.2, u + 0.2, 1.0, 1.04, 0, 0.16);   // push bars
    for (const u of [0.8, W / 2, W - 0.8]) { const [x, z] = P(u, 0.25); B.box(0.25, 0.05, 0.25, x, 2.9, z, ang, 'lamp'); }
  }

  // ---------------------------------------------------------------- columns under the overhang
  const colR = 0.375, colAt = [];
  for (const th of [thE + 7.4, thE - 7.4, thE + 7.4 + 16.6, thE + 7.4 + 33.2, thE - 7.4 - 16.6]) colAt.push(arcPt(R - 0.9, th));
  { // north face: continue at ~8.5 m from the last arc column along the (inset) north line
    const [cA, cB] = shift(T, NW, -0.9), L = dist(cA, cB);
    for (let u = 6.0; u < L - 1.5; u += 8.5) colAt.push(lerp2(cA, cB, u / L));
  }
  for (const [x, z] of colAt) { B.cyl(colR, colR, GF, x, 0, z, 16, 'bhAlu'); ctx.colliders.addCircle(x, z, colR + 0.05, 0, GF, 10); }
  // soffit downlights along the overhang
  { const run = [...arcRun(R - 1.3, thSE - 6, thT, 4.2), ...lineRun(...shift(T, NW, -1.3), 4.2).slice(1)];
    for (const [x, z] of run) B.box(0.3, 0.04, 0.3, x, GF - 0.04, z, 0, 'lamp'); }

  // ---------------------------------------------------------------- SE end: brick stair parapet with mural (f1_0, f2_0, f3_0)
  {
    const th0 = -24, rS = R - 0.7, run = 32 * 0.29, thStairEnd = th0 + (run / rS) / D2R;
    const stairY = (th) => (th <= th0 ? 0 : Math.min(32, Math.floor(((th - th0) * D2R * rS) / 0.29) + 1) * 0.17);
    const wallTop = (th) => (th >= thStairEnd ? 6.5 : Math.max(1.1, Math.min(6.5, stairY(th) + 1.1)));
    // parapet wall: outer face on the arc line, 0.3 m thick, stepped top
    const ths = []; for (let th = thSE; th > th0 - 4.01; th -= 0.6) ths.push(th);
    const outer = ths.map((t) => arcPt(R + 0.6, t)), inner = ths.map((t) => arcPt(R + 0.3, t));
    const top = (i) => wallTop(ths[i]);
    for (const g of strip(outer, 0, top, 0)) B.add('bhBrick', g);
    for (const g of strip([...inner].reverse(), 0, (i) => top(ths.length - 1 - i), 0)) B.add('bhBrick', g);
    for (let i = 0; i < ths.length - 1; i++) {   // coping/top faces
      const y0 = top(i), y1 = top(i + 1), o0 = outer[i], o1 = outer[i + 1], i0 = inner[i], i1 = inner[i + 1];
      B.add('bhBrick', quad3([[o0[0], y0, o0[1]], [i0[0], y0, i0[1]], [i1[0], y1, i1[1]], [o1[0], y1, o1[1]]], [[0, 0], [0.3, 0], [0.3, 0.6], [0, 0.6]], [0, 1, 0]));
    }
    { const e0 = outer[outer.length - 1], e1 = inner[inner.length - 1];      // north end cap
      B.add('bhBrick', quad3([[e1[0], 0, e1[1]], [e0[0], 0, e0[1]], [e0[0], 1.1, e0[1]], [e1[0], 1.1, e1[1]]], [[0, 0], [0.3, 0], [0.3, 1.1], [0, 1.1]])); }
    // mural on the outer face (atlas bottom half), slightly proud of the brick
    const Lw = (thSE - th0 + 4) * D2R * (R + 0.6);
    for (const g of strip(outer, 0.05, (i) => top(i) - 0.05, 0.015, (s0, s1, a0, b0, a1, b1) => {
      const v = (y) => Math.min(0.498, (y / 6.5) * 0.5);
      return [[s0 / Lw, v(a0)], [s1 / Lw, v(b0)], [s1 / Lw, v(b1)], [s0 / Lw, v(a1)]];
    })) atlasGeo.push(g);
    // concrete stair (solid flights) between the parapet and the recessed glass, landing at the garage-deck end
    for (let k = 0; k < 32; k++) {
      const ta = th0 + ((k * 0.29) / rS) / D2R, tb = th0 + (((k + 1) * 0.29) / rS) / D2R, tm = (ta + tb) / 2;
      const [x, z] = arcPt(rS, tm);
      B.box(0.3, (k + 1) * 0.17, 2.0, x, 0, z, Math.atan2(Math.cos(tm * D2R), Math.sin(tm * D2R)), 'concrete');
    }
    for (let th = thStairEnd; th < thSE; th += 1.2) {
      const [x, z] = arcPt(rS, th + 0.6);
      B.box(0.65, 5.44, 2.0, x, 0, z, Math.atan2(Math.cos(th * D2R), Math.sin(th * D2R)), 'concrete');
    }
    // handrail on the glass side (thin silver)
    for (let k = 0; k < 32; k += 4) { const t = th0 + ((k * 0.29 + 0.15) / rS) / D2R, [x, z] = arcPt(R - 1.7, t); B.box(0.05, 1.0, 0.05, x, stairY(t), z, 0, 'bhAlu'); }
    ctx.colliders.addPolyline(outer, 0, 6.5);
  }

  // ---------------------------------------------------------------- teal glass shaft on the SW face (BPDA 23.5-24 m, f1_0)
  {
    const e = K.edge(WC, SE, [WC[0] - (SE[1] - WC[1]), WC[1] + (SE[0] - WC[0])]);
    const u = dist(WC, [-181.3, 336.4]);
    const [x, z] = K.at(e, u, -1.2);
    const F = kit.frame(...[K.at(e, u - 0.75, 0), K.at(e, u + 0.75, 0)]);
    kit.fbox(F, kit.bucket('glass', GGLASS), 0, 1.5, GARAGE, 24.0, -3.4, 1.0, 'nlru');
    for (let y = GARAGE + 3.0; y < 24; y += 3.0) B.box(1.56, 0.08, 4.46, x, y, z, e.angle, 'bhAlu');
  }

  // ---------------------------------------------------------------- crown: inclined louvre screen + roof
  {
    const thTc = thT, Rc = R - CROWN_IN;
    const arcC = arcRun(Rc, arcLineTheta(Rc, ...shift(WC, SE, -CROWN_IN)), thTc);
    const [ncA, ncB] = shift(T, NW, -CROWN_IN), [wcA, wcB] = shift(NW, WC, -CROWN_IN), [scA, scB] = shift(WC, SE, -CROWN_IN);
    const NWc = isect(ncA, ncB, wcA, wcB), WCc = isect(wcA, wcB, scA, scB);
    const ring = (pairs) => {
      for (const [o0, o1, i0, i1] of pairs) atlasGeo.push(quad3(
        [[o0[0], RIM, o0[1]], [o1[0], RIM, o1[1]], [i1[0], TOP, i1[1]], [i0[0], TOP, i0[1]]], [[0, 0.502], [1, 0.502], [1, 1], [0, 1]]));
    };
    // arc: outer arcO (SE->north) and crown arc sampled at the same angles
    const pairs = [];
    const thsO = arcO.map((p) => Math.atan2(p[1] - C[1], p[0] - C[0]) / D2R);
    const thSEc = arcLineTheta(Rc, scA, scB);
    for (let i = 0; i < arcO.length - 1; i++) {
      const cl = (t) => Math.min(thSEc, t);
      pairs.push([arcO[i], arcO[i + 1], arcPt(Rc, cl(thsO[i])), arcPt(Rc, cl(thsO[i + 1]))]);
    }
    const straight = (o0, o1, c0, c1) => { const n = Math.max(1, Math.round(dist(o0, o1) / 1.35)); for (let k = 0; k < n; k++) pairs.push([lerp2(o0, o1, k / n), lerp2(o0, o1, (k + 1) / n), lerp2(c0, c1, k / n), lerp2(c0, c1, (k + 1) / n)]); };
    straight(T, NW, arcPt(Rc, thT), NWc);
    straight(NW, WC, NWc, WCc);
    straight(WC, SE, WCc, arcPt(Rc, thSEc));
    ring(pairs);
    const roof = [...arcC, NWc, WCc];
    B.flat(roof, TOP, 'concrete');
    B.flat(UP, RIM - 0.02, 'concrete');
    // mechanical penthouse behind the screen: BPDA has 435 m2 of flat roof at 36.0 m inside the Behrakis footprint
    // (sloped CyberCity faces to 38.5 m); hidden from street level by the 35 m screen, louvred walls like the crown
    {
      const Rp = R - PH_IN, [pnA, pnB] = shift(T, NW, -PH_IN), [pwA, pwB] = shift(NW, WC, -PH_IN), [psA, psB] = shift(WC, SE, -PH_IN);
      const NWp = isect(pnA, pnB, pwA, pwB), WCp = isect(pwA, pwB, psA, psB);
      const arcP = arcRun(Rp, arcLineTheta(Rp, psA, psB), thT);
      const ringP = [...arcP, ...lineRun(pnA, NWp).slice(1), ...lineRun(NWp, WCp).slice(1), ...lineRun(WCp, arcP[0]).slice(1)];
      for (const g of strip(ringP, TOP, PH, 0, (s0, s1, a0, b0, a1, b1) => [[0, 0.502], [1, 0.502], [1, 0.75], [0, 0.75]])) atlasGeo.push(g);
      B.flat([...arcP, NWp, WCp], PH, 'concrete');
    }   // closes the volume under the crown (seen through gaps / from inside)
    // roof items (2023 ortho): triangular skylight, mech box, round vent, small unit
    const tri = [[-196.6, 317.0], [-194.6, 323.8], [-198.6, 323.8]];
    { const gk = kit.bucket('glass', GGLASS);
      for (let i = 0; i < 3; i++) { const F = kit.frame(tri[i], tri[(i + 1) % 3]); kit.fbox(F, gk, 0, F.len, PH, PH + 0.7, 0, 0, 'ns'); } }
    B.flat(tri, PH + 0.7, 'concrete');
    B.roofUnits([[-186.0, 321.0, 3.0, 2.6, 2.2, 0.6], [-182.5, 326.0, 1.3, 1.3, 1.1, 0.6]], PH, 'concrete');
    B.cyl(1.0, 1.0, 1.5, -186.5, PH, 326.0, 16, 'concrete');
  }

  // ---------------------------------------------------------------- flush
  const km = kit.flush();
  let atlasMesh = null;
  if (atlasGeo.length) {
    const merged = mergeGeometries(atlasGeo);
    if (merged) {
      atlasMesh = new THREE.Mesh(merged, atlasMaterial());
      atlasMesh.castShadow = true; atlasMesh.receiveShadow = true;
      atlasMesh.matrixAutoUpdate = false; atlasMesh.updateMatrix();
      ctx.scene.add(atlasMesh);
    }
  }
  const r = B.flush();
  let tris = r.tris + (atlasMesh ? atlasMesh.geometry.attributes.position.count / 3 : 0);
  for (const m of km) tris += m.geometry.attributes.position.count / 3;

  // ---------------------------------------------------------------- colliders, label
  ctx.colliders.addPolygon(GROUND, 0, GF);
  ctx.colliders.addPolygon(UP, GF, PH);
  K.label({ name: 'Behrakis Health Sciences Center', zh: '贝拉基斯健康科学中心', poly: UP, teleport: { x: -152.0, z: 289.0, yaw: 135 } });
  console.log('[b/westvillage/behrakis-center]', 'draw calls', km.length + r.drawCalls + (atlasMesh ? 1 : 0),
    '(kit', km.length, '+ B', r.drawCalls, '+ atlas', atlasMesh ? 1 : 0, ')', 'tris', Math.round(tris));
}
