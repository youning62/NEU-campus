// Marino Center ground-floor storefronts, 369 Huntington Ave (host building: src/world/b/westvillage/marino-center.js,
// OSM w29871354 — NOT re-modelled here). Everything is mounted 0.03–0.3 m in front of the host's glass/wall planes,
// inside the free sign-band / storefront ranges listed in research/buildings/marino-center/spec.md.
//
//  - Tatte (curved glass corner, recessed storefront 1.6 m behind the curve): warm interior hint with globe pendants
//    behind the glass, aluminium double door with "TATTE" vinyl, A-frame chalkboard, bistro tables & chairs.
//  - Huntington colonnade (5 bays between the round columns): faded red/salmon shed awnings (no lettering), light teal
//    frosted window film (units vacant / fitting out in the Nov-2026 imagery), double doors with pull handles in bays 1
//    and 5, black iron patio fence with gaps at the doors. Bay 1 = Anna's Taqueria (OSM POI): vacant per Mapillary Nov 2026 -> claimed only.
//  - Wollaston's Market (Gainsborough wing, openings 1–3): red awnings, the middle one printed "Wollaston's / your
//    neighborhood grocer", dark interior with lit shelves, logo vinyls + door in opening 3, fenced patio with tables.
// Sources: Mapillary panoramas 2026-11-22/23 (close-ups in research/buildings/marino-huntington-shops/mapillary/close*.jpg,
// CC-BY-SA 4.0), 2017-10-11 panos for the awning colour history. Details: research/buildings/marino-huntington-shops/spec.md.
import * as THREE from 'three';
import { mergeGeometries } from '../../core/util.js';
import { makeAtlas } from './_marino-huntington-shops/atlas.js';

export const meta = {
  name: 'Marino Center storefronts (369 Huntington Ave)', zh: '马里诺中心沿街商铺', region: 'westvillage',
  sources: ['mapillary:1156555716743418', 'mapillary:1153962840384462', 'mapillary:2230656714546004', 'mapillary:29085997207737306',
    'mapillary:1098495776524026', 'mapillary:1188382810307830', 'mapillary:1689845206077737', 'mapillary:965451599742402',
    'mapillary:3312983492425614', 'mapillary:1663060901927913', 'mapillary:535352361184539'],
};
// 'Tatte' alone would also claim the Mass Ave Tatte (191,-696) -> keyed form (ctx.poiKey rounds -26.5 to -26)
export const claimsPois = ['Tatte@-107,-26', "Anna's Taqueria", "Wollaston's Market@-120,-61"];
export const replaces = [];

// ---------------------------------------------------------------- host geometry (mirrors marino-center.js / spec.md)
const A0 = [-95.0, -24.4], T = [0.89489646, -0.44627382];
const CURVE = [[-119.0, -25.6], [-117.3, -24.7], [-115.8, -24.2], [-113.8, -23.7], [-111.1, -23.2], [-107.6, -23.0], [-104.0, -23.1], [-100.8, -23.3], [-97.8, -23.7], A0];
const CORNER_REC = 1.6, CORNER_GLASS_TOP = 4.3;        // corner storefront recess & head (under the dark fascia)
const COLS = [0, 1, 2, 3, 4, 5].map((k) => 10.9 + 5.24 * k);   // colonnade column centres along facade 0 (1.3 m in front)
const E4 = [-131.6, -72.5], E5 = [-121.1, -53.4], E6 = [-117.3, -45.8];
const W_SHOPS = [[0.5, 7.1], [7.9, 14.5], [15.3, 21.8], [22.6, 29.8]];   // Gainsborough storefront openings (glass 0–3.7, recess 0.6)
const W_REC = 0.6, Y0 = 0.15;                          // sidewalk/plaza top

// ---------------------------------------------------------------- tiny frame helpers (u along a->b, w outward, y up)
function frame(a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = [dx / L, dz / L]; return { a, t, n: [-t[1], t[0]], L }; }
const pt = (F, u, w) => [F.a[0] + F.t[0] * u + F.n[0] * w, F.a[1] + F.t[1] * u + F.n[1] * w];
const P3 = (F, u, w, y) => { const p = pt(F, u, w); return [p[0], y, p[1]]; };
const shiftF = (F, d) => ({ ...F, a: [F.a[0] + F.n[0] * d, F.a[1] + F.n[1] * d] });

export async function build(ctx) {
  const { R, mat: atlasMat } = makeAtlas(THREE);
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide });
  vcMat.name = 'marino-shops:paint';
  const VC = [], AT = [];
  const colCache = new Map();
  const lin = (hex) => { if (!colCache.has(hex)) colCache.set(hex, new THREE.Color(hex)); return colCache.get(hex); };
  const paint = (g, hex) => {
    const c = lin(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
  };
  /** oriented box on frame F */
  const box = (F, u0, u1, y0, y1, w0, w1, hex) => {
    const g = new THREE.BoxGeometry(Math.abs(u1 - u0), y1 - y0, Math.abs(w1 - w0)).toNonIndexed();
    g.rotateY(Math.atan2(-F.t[1], F.t[0]));
    const c = pt(F, (u0 + u1) / 2, (w0 + w1) / 2); g.translate(c[0], (y0 + y1) / 2, c[1]);
    VC.push(paint(g, hex));
  };
  const cyl = (x, z, r, y0, y1, hex, seg = 10) => { const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1).toNonIndexed(); g.translate(x, (y0 + y1) / 2, z); VC.push(paint(g, hex)); };
  /** coloured polygon from 3D points (fan), double sided material */
  const poly = (pts, hex) => {
    const pos = []; for (let i = 1; i < pts.length - 1; i++) pos.push(...pts[0], ...pts[i], ...pts[i + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    VC.push(paint(g, hex));
  };
  /** atlas quad: corners p0 (bottom-left), p1 (bottom-right), p2 (top-right), p3 (top-left) */
  const aquad = (p0, p1, p2, p3, r, nrm) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p1, ...p2, ...p0, ...p2, ...p3], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([r.u0, r.v0, r.u1, r.v0, r.u1, r.v1, r.u0, r.v0, r.u1, r.v1, r.u0, r.v1], 2));
    if (nrm) g.setAttribute('normal', new THREE.Float32BufferAttribute([...nrm, ...nrm, ...nrm, ...nrm, ...nrm, ...nrm], 3)); else g.computeVertexNormals();
    AT.push(g);
  };
  const aOn = (F, u0, u1, y0, y1, w, r) => aquad(P3(F, u0, w, y0), P3(F, u1, w, y0), P3(F, u1, w, y1), P3(F, u0, w, y1), r, [F.n[0], 0, F.n[1]]);
  /** shed awning on frame F (wall plane w=wall): top edge y1 at the wall, front edge y2 at depth d, valance vh */
  const awning = (F, u0, u1, wall, y1, y2, d, vh, hex, valHex) => {
    const A = (u, w, y) => P3(F, u, wall + w, y);
    poly([A(u0, 0, y1), A(u1, 0, y1), A(u1, d, y2), A(u0, d, y2)], hex);                 // sloped cover
    poly([A(u0, d, y2), A(u1, d, y2), A(u1, d, y2 - vh), A(u0, d, y2 - vh)], valHex);   // front valance
    for (const u of [u0, u1]) { poly([A(u, 0, y1), A(u, d, y2), A(u, d, y2 - vh), A(u, 0, y2 - vh * 0.4)], valHex); }
    box(F, u0, u1, y1 - 0.06, y1, wall, wall + 0.06, '#2b2b2b');                         // mounting rail
    return { A };
  };
  /** black iron picket fence along a polyline at height Y0 */
  const fence = (pts, h = 1.0) => {
    for (let i = 1; i < pts.length; i++) {
      const F = frame(pts[i - 1], pts[i]), iron = '#16191a';
      box(F, 0, F.L, Y0 + h - 0.04, Y0 + h, -0.02, 0.02, iron);
      box(F, 0, F.L, Y0 + 0.1, Y0 + 0.14, -0.015, 0.015, iron);
      box(F, 0, F.L, Y0 + h - 0.2, Y0 + h - 0.17, -0.015, 0.015, iron);
      const np = Math.max(1, Math.round(F.L / 2.0));
      for (let k = 0; k <= np; k++) { const u = (F.L * k) / np; box(F, u - 0.035, u + 0.035, Y0, Y0 + h + 0.08, -0.035, 0.035, iron); }
      const nk = Math.max(1, Math.round(F.L / 0.13));
      for (let k = 1; k < nk; k++) { const u = (F.L * k) / nk; box(F, u - 0.008, u + 0.008, Y0 + 0.1, Y0 + h, -0.008, 0.008, iron); }
    }
    ctx.colliders.addPolyline(pts, 0, Y0 + h);
  };
  const bistro = (x, z, rot, chairs = 2, top = '#2f3a33') => {   // dark green/black metal café table + chairs
    cyl(x, z, 0.32, Y0 + 0.72, Y0 + 0.75, top, 12); cyl(x, z, 0.025, Y0, Y0 + 0.72, '#1a1a1a', 6); cyl(x, z, 0.2, Y0, Y0 + 0.02, '#1a1a1a', 8);
    for (let k = 0; k < chairs; k++) {
      const a = rot + (k * Math.PI * 2) / chairs, cx = x + Math.cos(a) * 0.6, cz = z + Math.sin(a) * 0.6;
      const F = { a: [cx, cz], t: [-Math.sin(a), Math.cos(a)], n: [Math.cos(a), Math.sin(a)] };
      box(F, -0.21, 0.21, Y0 + 0.43, Y0 + 0.46, -0.2, 0.2, '#1c1f1d');
      box(F, -0.21, 0.21, Y0 + 0.46, Y0 + 0.86, 0.17, 0.2, '#1c1f1d');
      for (const [du, dw] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) box(F, du - 0.012, du + 0.012, Y0, Y0 + 0.43, dw - 0.012, dw + 0.012, '#1c1f1d');
    }
    ctx.colliders.addCircle(x, z, 0.45, 0, 1);
  };
  const aframe = (x, z, yaw, r) => {   // sandwich board facing yaw (outward normal angle), 0.6 x 0.95 m
    const n = [Math.sin(yaw), Math.cos(yaw)], t = [n[1], -n[0]];
    for (const s of [1, -1]) {
      const F = { a: [x + n[0] * 0.02 * s, z + n[1] * 0.02 * s], t: s > 0 ? t : [-t[0], -t[1]], n: [n[0] * s, n[1] * s] };
      const p = (u, w, y) => P3(F, u, w, y);
      aquad(p(-0.3, 0.22, Y0), p(0.3, 0.22, Y0), p(0.3, 0.0, Y0 + 0.95), p(-0.3, 0.0, Y0 + 0.95), r);
    }
  };
  const label = (name, zh, p) => ctx.labels.add({ kind: 'shop', name, zh, x: p[0], z: p[1] });

  // ================================================================ Tatte (curved corner)
  {
    const corner = [...CURVE, pt(frame(A0, [A0[0] + T[0], A0[1] + T[1]]), 4.6, 0)];
    const segs = [];
    for (let i = 0; i < corner.length - 1; i++) segs.push(frame(corner[i], corner[i + 1]));
    for (const F of segs) {
      const G = shiftF(F, -CORNER_REC);                        // recessed glass line
      aOn(G, 0.02, F.L - 0.02, 0.02, CORNER_GLASS_TOP - 0.02, 0.03, R.tatteInt);
    }
    // door: segment [-104.0,-23.1] -> [-100.8,-23.3] (tatte_c / colon_b_1 panos), 1.8 x 2.4 m, aluminium frame + pulls
    const D = shiftF(segs[6], -CORNER_REC), du = D.L / 2;
    aOn(D, du - 0.9, du + 0.9, 0.0, 2.4, 0.112, R.tatteDoor);
    box(D, du - 0.98, du + 0.98, 2.4, 2.5, 0.06, 0.14, '#cfd2d2');
    for (const s of [-1, 1]) {
      box(D, du + s * 0.9 - 0.05, du + s * 0.9 + 0.05, 0, 2.5, 0.06, 0.14, '#cfd2d2');
      box(D, du + s * 0.12 - 0.015, du + s * 0.12 + 0.015, 0.85, 1.55, 0.16, 0.19, '#b9bdbf');   // pull bars
      box(D, du + s * 0.12 - 0.015, du + s * 0.12 + 0.015, 0.85, 0.88, 0.1, 0.19, '#b9bdbf');
      box(D, du + s * 0.12 - 0.015, du + s * 0.12 + 0.015, 1.52, 1.55, 0.1, 0.19, '#b9bdbf');
    }
    aOn(D, du + 0.25, du + 0.75, 1.55, 1.8, 0.115, R.hours);
    // patio: bistro tables under/in front of the fascia between the planter and the glass
    let k = 0;
    for (const [si, u, w] of [[3, 1.3, 1.5], [4, 1.8, 1.5], [5, 1.0, 1.7], [7, 1.2, 1.6], [8, 1.4, 1.5], [4, 0.6, 3.1], [5, 2.6, 3.2], [7, 2.4, 3.1]]) {
      const p = pt(segs[si], Math.min(u, segs[si].L - 0.3), w); bistro(p[0], p[1], (k++ * 0.7) % Math.PI, 2);
    }
    { const p = pt(segs[6], du + 1.6, 1.0); aframe(p[0], p[1], Math.atan2(segs[6].n[0], segs[6].n[1]), R.menuTatte); }
    label('Tatte', '塔特面包咖啡馆', pt(segs[5], 1.5, 3));
  }

  // ================================================================ Huntington colonnade (5 bays) + Anna's Taqueria
  {
    const F = frame(A0, [A0[0] + T[0], A0[1] + T[1]]);
    aOn(F, 10.42, 39.98, 0.02, 3.42, 0.03, R.film);              // frosted film on the storefront glass below the transom
    for (let k = 0; k < 5; k++) {
      const u0 = COLS[k] + 0.36, u1 = COLS[k + 1] - 0.36;
      awning(F, u0, u1, 0.1, 4.55, 3.75, 0.9, 0.18, '#b4625b', '#a5554f');
    }
    // double doors (bay 1 centred, bay 5 left of centre): frames & pull handles ahead of the curtain mullions
    for (const uc of [(COLS[0] + COLS[1]) / 2, 34.0]) {
      aOn(F, uc - 0.9, uc + 0.9, 0.0, 2.4, 0.112, R.film);
      box(F, uc - 0.95, uc + 0.95, 2.38, 2.46, 0.08, 0.13, '#4a7676');
      for (const s of [-1, 0, 1]) box(F, uc + s * 0.9 - 0.03, uc + s * 0.9 + 0.03, 0, 2.46, 0.08, 0.13, '#4a7676');
      for (const s of [-1, 1]) {
        box(F, uc + s * 0.1 - 0.015, uc + s * 0.1 + 0.015, 0.9, 1.4, 0.16, 0.19, '#aeb3b5');
        for (const y of [0.9, 1.37]) box(F, uc + s * 0.1 - 0.015, uc + s * 0.1 + 0.015, y, y + 0.03, 0.11, 0.19, '#aeb3b5');
      }
    }
    // Anna's Taqueria (OSM POI u 14.4, bay 1): vacant per Mapillary Nov 2026 -> claimed (hidden from legacy shops), no sign/label
    // patio fence 2.7 m out (photos: left return at the stone pier, gaps in front of both doors, right return at u 39.6)
    const fw = 2.7, f = (u, w) => pt(F, u, w);
    const d1 = (COLS[0] + COLS[1]) / 2;
    fence([f(9.6, 0.5), f(9.6, fw), f(d1 - 1.0, fw)]);
    fence([f(d1 + 1.0, fw), f(33.0, fw)]);
    fence([f(35.0, fw), f(39.6, fw), f(39.6, 0.15)]);
  }

  // ================================================================ Wollaston's Market (Gainsborough wing)
  {
    const F5 = frame(E4, E5), F6 = frame(E5, E6), L5 = F5.L;
    const at = (s) => (s <= L5 ? [F5, s] : [F6, s - L5]);
    const red = '#b23d33', redV = '#a5352c';
    W_SHOPS.slice(0, 3).forEach(([s0, s1], i) => {
      const [F, u0] = at(s0), u1 = u0 + (s1 - s0);
      aOn(F, u0 + 0.02, u1 - 0.02, 0.02, 3.68, -W_REC + 0.03, i === 2 ? R.wollWin : R.wollInt);
      const { A } = awning(F, u0 - 0.1, u1 + 0.1, 0.0, 4.9, 3.95, 0.75, 0.3, red, redV);
      if (i === 1) {   // printed wordmark on the sloped face
        const um = (u0 + u1) / 2, hw = 1.8, lift = 0.012, sl = (y) => (4.9 - y) / 0.95;
        const yb = 4.0, yt = 4.85, q = (u, y) => { const p = A(u, sl(y) * 0.75, y); return [p[0], p[1] + lift, p[2]]; };
        aquad(q(um - hw, yb), q(um + hw, yb), q(um + hw, yt), q(um - hw, yt), R.wollAwn);
      }
    });
    // entrance door in opening 3 (s 19.3) + push bars
    { const [F, uc] = at(19.3);
      aOn(F, uc - 0.9, uc + 0.9, 0.0, 2.45, -W_REC + 0.06, R.wollDoor);
      box(F, uc - 0.95, uc + 0.95, 2.45, 2.52, -W_REC + 0.04, -W_REC + 0.09, '#26292a');
      for (const s of [-1, 1]) box(F, uc + s * 0.75 - 0.3, uc + s * 0.75 + 0.3, 1.0, 1.04, -W_REC + 0.1, -W_REC + 0.14, '#b0b4b6');
      aOn(F, uc + 0.2, uc + 0.7, 1.6, 1.85, -W_REC + 0.065, R.hours); }
    // fenced patio s 10.0 -> 22.3, 2.6 m out, gap 18.6-20.0 in front of the door
    const fw = 2.6, f = (s, w) => { const [F, u] = at(s); return pt(F, u, w); };
    fence([f(10.0, 0.1), f(10.0, fw), f(18.6, fw)]);
    fence([f(20.0, fw), f(21.8, fw), pt(F6, 0.5, fw), pt(F6, 0.5, 0.1)]);
    let k = 0;
    for (const [s, w] of [[11.0, 1.2], [12.6, 1.9], [14.2, 1.2], [15.8, 1.9], [17.3, 1.3], [21.0, 1.6]]) { const p = f(s, w); bistro(p[0], p[1], k++ * 0.9, 2, '#262a28'); }
    { const p = f(20.6, 3.2); aframe(p[0], p[1], Math.atan2(F5.n[0], F5.n[1]), R.menuWoll); }
    label("Wollaston's Market", '沃拉斯顿超市', f(15.8, 3.5));
  }

  // ================================================================ paving where the ground layer leaves the campus fill (green)
  // No OSM grass area here (the green is the 'amenity=university' campus fill, centroid far away) -> nothing to hide;
  // paved over at y 0.15 instead. Outer edges measured on a top-down game shot against the brick sidewalk; photos show
  // light concrete next to the building with mulch tree pits/beds (Wollaston's) and concrete pavers under Tatte's tables.
  const PV = [];
  const flat = (pts, y, hex) => {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const n = g.toNonIndexed(); n.deleteAttribute('uv'); PV.push(paint(n, hex));
  };
  {
    const F5 = frame(E4, E5), F8 = frame([-120.3, -44.1], [-119.0, -25.6]);
    const o = (P, d) => [P[0] + d[0] * 0.15, P[1] + d[1] * 0.15];
    flat([pt(F5, 1.5, -0.05), E5, E6, [-120.3, -44.1], pt(F8, 6.6, -0.05), o(pt(F8, 6.6, 0.0), F8.n), o([-122.99, -43.91], F5.n), o([-125.52, -50.96], F5.n), o([-132.98, -70.03], F5.n)], Y0, '#b7b1a6');
    const at5 = (sv, w) => pt(F5, sv, w);
    for (const [sv, w] of [[6.0, 1.9], [13.3, 2.4], [20.5, 3.4]]) {   // street-tree pits (mulch, granite edge)
      const q = [at5(sv - 0.75, w - 0.75), at5(sv + 0.75, w - 0.75), at5(sv + 0.75, w + 0.75), at5(sv - 0.75, w + 0.75)];
      flat(q, Y0 + 0.004, '#8e8a82');
      flat([at5(sv - 0.65, w - 0.65), at5(sv + 0.65, w - 0.65), at5(sv + 0.65, w + 0.65), at5(sv - 0.65, w + 0.65)], Y0 + 0.008, '#4d3a2a');
    }
    flat([at5(1.6, 0.2), at5(7.4, 0.2), at5(7.4, 1.3), at5(1.6, 1.3)], Y0 + 0.008, '#4d3a2a');   // planting bed at opening 1
    for (let k = 0; k < 7; k++) { const p = at5(2.1 + k * 0.85, 0.75); cyl(p[0], p[1], 0.28, Y0, Y0 + 0.35 + (k % 3) * 0.08, k % 2 ? '#4d5a38' : '#5d6b3f', 7); }
    // Tatte corner: inner edge = recessed glass line, outer = sidewalk edge / planter
    const inner = [];
    for (let i = 2; i <= 7; i++) { const a = CURVE[i - 1], b = CURVE[i + 1], F = frame(a, b); inner.push([CURVE[i][0] - F.n[0] * CORNER_REC, CURVE[i][1] - F.n[1] * CORNER_REC]); }
    flat([...inner, [-100.4, -23.0], [-109.8, -16.3], [-113.7, -16.4], [-116.3, -24.2]], Y0, '#bdb8ae');
  }

  // ---------------------------------------------------------------- flush: 2 meshes
  let tris = 0, calls = 0;
  const add = (list, m, shadow) => {
    if (!list.length) return;
    const g = mergeGeometries(list); const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.name = 'marino-shops:' + m.name;
    ctx.scene.add(mesh); tris += g.attributes.position.count / 3; calls++;
  };
  add(VC, vcMat, true);
  const pvMat = vcMat.clone(); pvMat.name = 'paving'; pvMat.side = THREE.FrontSide; pvMat.roughness = 0.92; pvMat.polygonOffset = true; pvMat.polygonOffsetFactor = -2; pvMat.polygonOffsetUnits = -2;
  add(PV, pvMat, false);
  add(AT, atlasMat, false);
  ctx.time.onChange((t) => { atlasMat.emissiveIntensity = 0.07 + 1.0 * t.night; });
  console.log('[shopblocks/marino-huntington-shops]', 'draw calls', calls, 'tris', Math.round(tris));
}
