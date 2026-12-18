// 327 Huntington Ave (亨廷顿大道327号) — Huntington row apartment building with half-basement shops — round-2 1:1 module.
// Spec: research/buildings/327-huntington/spec.md (+ facade-f3.json). Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (front roof
// 18.0 m, bay crowns 18.4, stair bulkhead 21.2). Front: cream-painted rusticated 2-storey base, four storeys of warm
// orange-red brick, FOUR canted 3-sided bays rising from the sidewalk to bracketed crowns, centre round-arched entrance
// up 4 steps with a balustraded stone balcony above, black iron fire escapes wrapping the bays (F2–F5). Basement
// storefront SHELLS (Mamacitas / Wings Over Boston) with a blank sign band — signs/awnings: shop block sb-huntington-317-331.
// Floor lines / rooflines shared with 331 (BASE 5.3, sills 5.7/8.6/11.5/14.4, cornice 16.7, parapet 18.0, crowns 18.4).
import { M, PAL, Frame, Batch, THREE, edgesOf, wallWithOpenings as wallW, windowAt, doorAt, archRing, archSpandrels, glass,
  beltCourse, cornice, stoop, railing, lamp, flatRoof, roofBox, collide, label, finish, osm, seed, glassCell } from './_kit/index.js';

export const meta = {
  name: '327 Huntington Avenue', zh: '亨廷顿大道327号', region: 'north',
  sources: ['mapillary:29775189328752879', 'mapillary:1004866105376319', 'mapillary:40193735736939983', 'mapillary:1691706162633402',
    'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w88160453'];

const C = {
  brick: '#b67f60', base: '#ddd4bd', groove: '#bdb39c', plinth: '#cbc1aa', trim: '#e2dac6', cornice: '#d9cca8',
  rear: '#8f5e4a', roof: '#454543', door: '#4a2c1a', frame: PAL.winFrameWhite, iron: PAL.black, shop: '#2b2724', bulk: '#9a968e',
};
const H = 18.0;                                  // front parapet top (shared with 331); deck 17.7
const PL = 0.2, BASE = 5.0, BELT = 5.3;          // plinth top, rusticated base top, belt course top (brick above)
const SHOP = [0.2, 2.0], BAND = [2.0, 2.45];     // storefront openings, blank sign band
const F1 = 2.85, F1H = 1.5;                      // F1 sill / window height
const SILLS = [5.7, 8.6, 11.5, 14.4], WH = 1.65; // F2..F5 sills (shared with 331)
const COR = 16.7, CROWN = 18.4;                  // flat-run cornice bottom, bay crown top
const P = 0.75;                                  // bay projection
const BAYS = [[0.75, 3.85], [6.35, 9.45], [13.15, 16.25], [18.5, 21.6]];
const DOOR_U = 11.3, ARCH_R = 1.1, STEP_TOP = 0.75, SPRING = 2.9;
const FRONT_A = [81.1, -111.3];
const PARTY = [[[81.1, -111.3], [77.2, -118.7]], [[71.9, -130.3], [69.2, -136.0]],      // 331
  [[100.9, -121.0], [96.6, -129.2]], [[91.6, -138.8], [88.0, -145.5]]];                     // 319
const COURTS = [
  [[77.2, -118.7], [76.7, -119.8], [74.2, -118.5], [69.8, -129.0], [71.9, -130.3], [72.8, -128.6], [75.0, -129.8], [78.9, -122.2], [77.3, -121.3], [78.5, -119.3]], // west, vs 331
  [[91.6, -138.8], [89.2, -137.4], [93.5, -129.7], [94.6, -130.2], [95.5, -128.6], [96.6, -129.2], [97.8, -129.9], [97.0, -131.4], [98.3, -132.1], [95.4, -137.5], [94.1, -136.8], [92.7, -139.4]], // east, vs 319
];
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
const isParty = (F) => PARTY.some(([p, q]) => (near(F.a, p) && near(F.b, q)) || (near(F.a, q) && near(F.b, p)));

// front wall run: plinth, rusticated painted base (projecting courses over a groove plane), belt, orange-red brick above
function frontRun(B, F, u0, u1, ops, top) {
  wallW(B, F, u0, u1, 0, PL, ops, { mat: M.smooth, color: C.plinth, depth: 0.25 });
  wallW(B, F, u0, u1, PL, BASE, ops, { mat: M.smooth, color: C.groove, depth: 0.25 });
  for (let y = PL; y < BASE - 0.1; y += 0.5) {
    if (y + 0.05 < BAND[1] && y + 0.5 > BAND[0]) continue;               // sign band zone is a plain fascia
    wallW(B, F, u0, u1, y + 0.05, Math.min(BASE, y + 0.5), ops, { mat: M.stone, color: C.base, w: 0.04, reveal: false });
  }
  wallW(B, F, u0, u1, BASE, BELT, ops, { mat: M.smooth, color: C.trim, depth: 0.2 });
  wallW(B, F, u0, u1, BELT, top, ops, { mat: M.brick, color: C.brick, depth: 0.2 });
  beltCourse(B, F, u0, u1, BASE, { h: BELT - BASE, proj: 0.12, mat: M.smooth, color: C.trim });
  // blank sign band over the shops (fascia + cap) — the shop block puts its signs on it
  B.box(M.smooth, C.base, F, u0, u1, BAND[0], BAND[1], -0.01, 0.07, 'ftd');
  beltCourse(B, F, u0, u1, BAND[1], { h: 0.12, proj: 0.12, mat: M.smooth, color: C.trim });
}
const win = (B, F, u, y, w, h, o = {}) => windowAt(B, F, u, y, { w, h, style: 'dh', frame: C.frame, lintel: 'flat', lintelH: 0.22, trimColor: C.trim, depth: 0.2, ...o });
const acAt = (u, y) => ((Math.round(u * 13) + Math.round(y * 3)) % 7) === 0;

// storefront shell: real opening, recessed glazing, dark frame + mullions (+ optional glazed door); no signage
function storefront(B, F, ops, s0, s1, { door = null } = {}) {
  const y0 = SHOP[0], y1 = SHOP[1], d = 0.28;
  ops.push({ u0: s0, u1: s1, y0, y1, depth: d });
  const n = Math.max(1, Math.round((s1 - s0) / 1.1));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n;
    if (door != null && door > a && door < b) {
      glass(B, F, a + 0.08, b - 0.08, y0 + 0.08, y1 - 0.45, -d + 0.03, 'door');
      glass(B, F, a, b, y1 - 0.4, y1, -d + 0.03, 'store');
    } else glass(B, F, a, b, y0 + 0.35, y1, -d + 0.03, 'store');
  }
  for (let i = 0; i <= n; i++) { const m = s0 + ((s1 - s0) * i) / n; B.box(M.smooth, C.shop, F, m - 0.04, m + 0.04, y0, y1, -d + 0.01, -d + 0.07, 'flr'); }
  B.box(M.smooth, C.shop, F, s0, s1, y0, y0 + 0.35, -d + 0.01, -d + 0.06, 'ft');      // stall riser
  B.box(M.smooth, C.shop, F, s0, s1, y1 - 0.45, y1 - 0.4, -d + 0.01, -d + 0.07, 'ftd'); // transom bar
  B.box(M.smooth, C.shop, F, s0, s1, y1 - 0.06, y1, -d + 0.01, -d + 0.07, 'fd');
}

// stone balcony on consoles with balustrade: u0..u1, floor y, depth d
function stoneBalcony(B, F, u0, u1, y, d, consoles = []) {
  B.box(M.smooth, C.trim, F, u0, u1, y - 0.25, y, 0, d);
  B.box(M.smooth, C.trim, F, u0 - 0.05, u1 + 0.05, y - 0.32, y - 0.25, 0, d + 0.05, 'fdlr');
  for (const k of consoles) {
    B.box(M.smooth, C.trim, F, k - 0.14, k + 0.14, y - 0.85, y - 0.32, 0, d - 0.12, 'fdlr');
    B.box(M.smooth, C.trim, F, k - 0.14, k + 0.14, y - 1.05, y - 0.85, 0, d - 0.35, 'fdlr');
  }
  for (let k = u0 + 0.22; k <= u1 - 0.15; k += 0.24) B.box(M.smooth, C.trim, F, k - 0.055, k + 0.055, y, y + 0.78, d - 0.17, d - 0.06, 'flr');
  for (const k of [u0 + 0.09, (u0 + u1) / 2, u1 - 0.09]) B.box(M.smooth, C.trim, F, k - 0.11, k + 0.11, y, y + 0.82, d - 0.22, d, 'lrf');
  B.box(M.smooth, C.cornice, F, u0, u1, y + 0.78, y + 0.9, d - 0.24, d + 0.02, 'ftd');
  B.box(M.smooth, C.cornice, F, u0, u0 + 0.12, y + 0.78, y + 0.9, 0, d, 'tl');
  B.box(M.smooth, C.cornice, F, u1 - 0.12, u1, y + 0.78, y + 0.9, 0, d, 'tr');
}

// mitred horizontal band around a polyline of wall points (plan [x,z], building on the left -> outward = Frame normal):
// front face at offset d1, top + bottom between d0..d1, end caps. Used for bay crown cornices (no notched corners).
function mitre(pts, d) {
  const N = []; for (let i = 0; i < pts.length - 1; i++) { const f = new Frame(pts[i], pts[i + 1]); N.push([f.nx, f.nz]); }
  return pts.map((p, i) => {
    let n;
    if (i === 0) n = N[0]; else if (i === pts.length - 1) n = N[N.length - 1];
    else { const a = N[i - 1], b = N[i], k = 1 + a[0] * b[0] + a[1] * b[1]; n = [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }
    return [p[0] + n[0] * d, p[1] + n[1] * d];
  });
}
function band(B, mat, col, pts, d0, d1, y0, y1, { top = true, bottom = true } = {}) {
  const A = mitre(pts, d0), Z = mitre(pts, d1);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = Z[i], b = Z[i + 1], c = A[i], e = A[i + 1];
    B.wquad(mat, col, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
    if (top) B.wquad(mat, col, [a[0], y1, a[1]], [b[0], y1, b[1]], [e[0], y1, e[1]], [c[0], y1, c[1]]);
    if (bottom) B.wquad(mat, col, [c[0], y0, c[1]], [e[0], y0, e[1]], [b[0], y0, b[1]], [a[0], y0, a[1]]);
  }
  const n = pts.length - 1;
  B.wquad(mat, col, [A[0][0], y0, A[0][1]], [Z[0][0], y0, Z[0][1]], [Z[0][0], y1, Z[0][1]], [A[0][0], y1, A[0][1]]);
  B.wquad(mat, col, [Z[n][0], y0, Z[n][1]], [A[n][0], y0, A[n][1]], [A[n][0], y1, A[n][1]], [Z[n][0], y1, Z[n][1]]);
}
// bracketed bay crown: frieze, brackets (scrolled consoles), bed mould, projecting corona lip
function crownCornice(B, pts, y, h, proj) {
  band(B, M.smooth, C.cornice, pts, -0.02, 0.1, y, y + h * 0.42, { top: false });                // frieze
  for (let k = 0; k < pts.length - 1; k++) {
    const Fk = new Frame(pts[k], pts[k + 1]);
    const n = Math.max(2, Math.round(Fk.len / 0.55));
    for (let i = 0; i < n; i++) {
      const u = (Fk.len * (i + 0.5)) / n;
      B.box(M.smooth, C.cornice, Fk, u - 0.07, u + 0.07, y - h * 0.15, y + h * 0.6, 0.1, proj * 0.55, 'fdlr');   // bracket body
      B.box(M.smooth, C.cornice, Fk, u - 0.07, u + 0.07, y - h * 0.28, y - h * 0.15, 0.1, 0.22, 'fdlr');           // scroll foot
    }
  }
  band(B, M.smooth, C.cornice, pts, -0.02, proj * 0.6, y + h * 0.6, y + h * 0.7);                  // bed mould
  band(B, M.smooth, C.cornice, pts, -0.02, proj, y + h * 0.7, y + h * 0.92);                        // corona
  band(B, M.smooth, C.trim, pts, -0.02, proj - 0.06, y + h * 0.92, y + h);                          // cap / cymatium
}

// fire escape platform between the wall profile and the front line w = wf over [s0,s1], with railing + end returns
function feProfile(u) {
  for (const [b0, b1] of BAYS) {
    if (u <= b0 || u >= b1) continue;
    return Math.min(P, u - b0, b1 - u);
  }
  return 0;
}
function fePlatform(B, F, s0, s1, y, wf) {
  const us = [s0, ...BAYS.flatMap(([b0, b1]) => [b0, b0 + P, b1 - P, b1]).filter((u) => u > s0 && u < s1), s1];
  const back = us.slice().reverse().map((u) => F.xz(u, feProfile(u) + 0.02));
  const ring = [F.xz(s0, wf), F.xz(s1, wf), ...back];
  let v = ring.map(([x, z]) => new THREE.Vector2(x, z));
  if (THREE.ShapeUtils.isClockWise(v)) v.reverse();
  const tris = THREE.ShapeUtils.triangulateShape(v, []);
  for (const t of tris) {
    const p = t.map((i) => v[i]);
    B.tri(M.metal, C.iron, [p[0].x, y, p[0].y], [p[2].x, y, p[2].y], [p[1].x, y, p[1].y]);
    B.tri(M.metal, C.iron, [p[0].x, y - 0.05, p[0].y], [p[1].x, y - 0.05, p[1].y], [p[2].x, y - 0.05, p[2].y]);
  }
  B.box(M.metal, C.iron, F, s0, s1, y - 0.12, y, wf - 0.04, wf, 'fbtd');                          // front channel
  railing(B, F, s0, s1, y, { w: wf - 0.02, h: 0.95, color: C.iron, step: 0.14 });
  for (const s of [s0, s1]) {
    const w0 = feProfile(s);
    B.box(M.metal, C.iron, F, s - 0.02, s + 0.02, y + 0.91, y + 0.95, w0, wf);
    B.box(M.metal, C.iron, F, s - 0.02, s + 0.02, y + 0.06, y + 0.1, w0, wf);
    for (let w = w0 + 0.15; w < wf; w += 0.15) B.box(M.metal, C.iron, F, s - 0.012, s + 0.012, y, y + 0.95, w - 0.012, w + 0.012, 'lr');
  }
  // brackets under the platform at the wall
  for (let u = s0 + 0.4; u < s1; u += 1.6) { const w0 = feProfile(u); B.box(M.metal, C.iron, F, u - 0.025, u + 0.025, y - 0.6, y - 0.05, w0, w0 + 0.05); B.wquad(M.metal, C.iron, F.p(u, y - 0.6, w0), F.p(u, y - 0.05, wf - 0.1), F.p(u, y - 0.1, wf - 0.1), F.p(u, y - 0.65, w0)); B.wquad(M.metal, C.iron, F.p(u, y - 0.65, w0), F.p(u, y - 0.1, wf - 0.1), F.p(u, y - 0.05, wf - 0.1), F.p(u, y - 0.6, w0)); }
}
// diagonal fire-escape stair at offset w from (uA, ya) to (uB, yb)
function feStair(B, F, uA, ya, uB, yb, w) {
  const wa = w - 0.3, wb = w + 0.3;
  for (const ww of [wa, wb]) {
    B.wquad(M.metal, C.iron, F.p(uA, ya, ww), F.p(uB, yb, ww), F.p(uB, yb + 0.12, ww), F.p(uA, ya + 0.12, ww));
    B.wquad(M.metal, C.iron, F.p(uA, ya + 0.12, ww), F.p(uB, yb + 0.12, ww), F.p(uB, yb, ww), F.p(uA, ya, ww));
    B.wquad(M.metal, C.iron, F.p(uA, ya + 0.9, ww), F.p(uB, yb + 0.9, ww), F.p(uB, yb + 0.94, ww), F.p(uA, ya + 0.94, ww));   // handrail
    B.wquad(M.metal, C.iron, F.p(uA, ya + 0.94, ww), F.p(uB, yb + 0.94, ww), F.p(uB, yb + 0.9, ww), F.p(uA, ya + 0.9, ww));
  }
  const n = Math.round((yb - ya) / 0.21);
  for (let i = 1; i < n; i++) {
    const t = i / n, u = uA + (uB - uA) * t, y = ya + (yb - ya) * t;
    B.box(M.metal, C.iron, F, Math.min(u, u + Math.sign(uB - uA) * 0.2), Math.max(u, u + Math.sign(uB - uA) * 0.2), y - 0.03, y, wa, wb, 'td');
  }
}

export async function build(ctx) {
  const b = osm(ctx, 'w88160453');
  if (!b) return;
  seed(327);
  const poly = b.p;
  const B = new Batch();
  const E = edgesOf(poly);
  const F = E.find((e) => near(e.a, FRONT_A) && e.len > 18);
  if (!F) { console.warn('[b/north/327-huntington] front edge not found'); return; }
  const L = F.len;

  // ------------------------------------------------------------------ front: flat runs (margins, recesses, centre)
  {
    const ops = [];
    const flats = [[0, BAYS[0][0]], [BAYS[0][1], BAYS[1][0]], [BAYS[1][1], BAYS[2][0]], [BAYS[2][1], BAYS[3][0]], [BAYS[3][1], L]];
    // recess windows (AB, CD): F1 + F2..F5, storefront below with the shop door
    for (const [u, door] of [[5.35, 5.35], [17.25, 17.25]]) {
      ops.push(win(B, F, u, F1, 0.95, F1H, { lintel: 'none', trimColor: C.trim }));
      for (const y of SILLS) ops.push(win(B, F, u, y, 0.95, WH, { ac: acAt(u, y) }));
      storefront(B, F, ops, u - 0.95, u + 0.95, { door });
    }
    // centre F3..F5 pairs; F2 paired window under a segmental hood (stands on the balcony)
    for (const u of [DOOR_U - 0.65, DOOR_U + 0.65]) for (const y of SILLS.slice(1)) ops.push(win(B, F, u, y, 0.95, WH, { ac: acAt(u, y) }));
    ops.push(win(B, F, DOOR_U, SILLS[0] + 0.1, 1.9, 1.75, { lights: [2, 1], lintel: 'none', sill: false }));
    // arched entrance opening (rectangle to the arch crown; spandrels refilled below)
    ops.push({ u0: DOOR_U - ARCH_R, u1: DOOR_U + ARCH_R, y0: STEP_TOP, y1: SPRING + ARCH_R, depth: 0.8, noSill: true });
    for (const [u0, u1] of flats) frontRun(B, F, u0, u1, ops, H);

    // entrance: rusticated arch ring with keystone + cartouche, recessed double door + fanlight, steps, lanterns
    const u = DOOR_U;
    archSpandrels(B, F, u, SPRING, ARCH_R, ARCH_R, { mat: M.stone, color: C.base, w: 0.04 });
    archRing(B, F, u, SPRING, ARCH_R, { mat: M.smooth, color: C.trim, t: 0.34, w: 0.08, key: true, fill: null });
    B.box(M.smooth, C.trim, F, u - 0.32, u + 0.32, SPRING + ARCH_R + 0.45, SPRING + ARCH_R + 0.95, 0.04, 0.16);   // cartouche
    B.box(M.smooth, C.cornice, F, u - 0.2, u + 0.2, SPRING + ARCH_R + 0.55, SPRING + ARCH_R + 0.85, 0.16, 0.2);
    for (const s of [-1, 1]) B.box(M.smooth, C.trim, F, u + s * (ARCH_R + 0.17) - 0.17, u + s * (ARCH_R + 0.17) + 0.17, STEP_TOP, SPRING, 0.0, 0.1, 'flr'); // jamb blocks
    doorAt(B, F, u, STEP_TOP, { w: 1.6, h: SPRING - STEP_TOP, leaves: 2, color: C.door, depth: 0.8 });
    B.box(M.smooth, C.door, F, u - ARCH_R, u - 0.8, STEP_TOP, SPRING, -0.8, -0.78, 'f');
    B.box(M.smooth, C.door, F, u + 0.8, u + ARCH_R, STEP_TOP, SPRING, -0.8, -0.78, 'f');
    B.box(M.smooth, C.door, F, u - ARCH_R, u + ARCH_R, SPRING - 0.1, SPRING, -0.8, -0.74, 'f');
    {
      const seg = 10, c = glassCell('door', 3);
      for (let k = 0; k < seg; k++) {
        const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg;
        const p0 = [u - Math.cos(a0) * ARCH_R, SPRING + Math.sin(a0) * ARCH_R], p1 = [u - Math.cos(a1) * ARCH_R, SPRING + Math.sin(a1) * ARCH_R];
        B.tri(M.glass, '#fff', F.p(u, SPRING, -0.78), F.p(p1[0], p1[1], -0.78), F.p(p0[0], p0[1], -0.78), [[(c[0] + c[2]) / 2, c[1]], [c[2], c[3]], [c[0], c[3]]]);
      }
    }
    B.box(M.smooth, C.plinth, F, u - ARCH_R, u + ARCH_R, 0, STEP_TOP, -0.8, 0, 't');
    ctx.walkable.addFlat([F.xz(u - ARCH_R, -0.8), F.xz(u + ARCH_R, -0.8), F.xz(u + ARCH_R, 0), F.xz(u - ARCH_R, 0)], STEP_TOP);
    stoop(B, F, u, { y0: 0.15, top: STEP_TOP, n: 4, wb: 2.4, land: 0.3, tread: 0.3, mat: M.smooth, color: C.plinth, rail: C.iron, ctx });
    for (const s of [-1, 1]) lamp(B, F, u + s * (ARCH_R + 0.55), 2.45, { s: 0.8 });
    // F2 balustrade balcony + segmental hood over the paired window
    stoneBalcony(B, F, 9.4, 13.2, 5.05, 0.75, [9.75, 12.85]);
    archRing(B, F, DOOR_U, SILLS[0] + 0.1 + 1.75, 1.0, { mat: M.smooth, color: C.trim, t: 0.24, rise: 0.38, w: 0.06, key: true, fill: { mat: M.smooth, color: C.trim } });
    B.box(M.smooth, C.trim, F, DOOR_U - 1.12, DOOR_U + 1.12, SILLS[0] + 1.85, SILLS[0] + 1.97, 0, 0.1);
    // flat-run cornice + frieze band; inner parapet face
    for (const [u0, u1] of flats) {
      cornice(B, F, u0, u1, COR, { type: 'bracket', h: 1.2, proj: 0.7, mat: M.smooth, color: C.cornice, bracketStep: 0.62 });
      B.box(M.smooth, C.cornice, F, u0, u1, COR - 0.45, COR - 0.33, -0.01, 0.08, 'ftd');
    }
  }

  // ------------------------------------------------------------------ canted bays (3 facets each, sidewalk to crown)
  BAYS.forEach(([u0, u1], bi) => {
    const pts = [F.xz(u0, 0), F.xz(u0 + P, P), F.xz(u1 - P, P), F.xz(u1, 0)];
    for (let k = 0; k < 3; k++) {
      const Fk = new Frame(pts[k], pts[k + 1]);
      const ops = [], m = Fk.len / 2, front = k === 1;
      const w = front ? 1.0 : 0.55;
      if (front) storefront(B, Fk, ops, m - 0.62, m + 0.62);
      else ops.push(win(B, Fk, m, 0.6, 0.45, 1.1, { lintel: 'none', sill: false, style: 'store', frame: C.shop }));
      ops.push(win(B, Fk, m, F1, w, F1H, { lintel: 'none' }));
      for (const y of SILLS) ops.push(win(B, Fk, m, y, w, WH, { ac: front && acAt(m + bi * 5 + k, y) }));
      frontRun(B, Fk, 0, Fk.len, ops, CROWN - 1.5);
    }
    crownCornice(B, pts, CROWN - 1.5, 1.5, 0.62);
    flatRoof(B, mitre(pts, 0.55), CROWN, { color: C.cornice });
    collide(ctx, pts, CROWN);
  });

  // ------------------------------------------------------------------ fire escapes (F2..F5), stairs, drop ladder
  {
    const WF = P + 0.6, Y = [5.25, 8.15, 11.05, 13.95];
    const spans = [[[0.1, 9.0], [13.7, 20.8]], [[0.1, 20.8]], [[0.1, 18.9]], [[0.1, 18.9]]];
    spans.forEach((ss, i) => ss.forEach(([s0, s1]) => fePlatform(B, F, s0, s1, Y[i], WF)));
    // stairs in the recesses (alternating direction), between consecutive levels
    for (let i = 0; i < 3; i++) {
      const dir = i % 2 ? -1 : 1;
      for (const [r0, r1] of [[BAYS[0][1], BAYS[1][0]], [BAYS[2][1], BAYS[3][0]]]) {
        const a = dir > 0 ? r0 + 0.15 : r1 - 0.15, c = dir > 0 ? r1 - 0.15 : r0 + 0.15;
        feStair(B, F, a, Y[i], c, Y[i + 1], 0.75);
      }
    }
    // counterweighted drop ladders (stowed) under F2 in both recesses
    for (const u of [4.3, 16.7]) {
      for (const s of [-0.22, 0.22]) B.box(M.metal, C.iron, F, u + s - 0.02, u + s + 0.02, 2.75, Y[0] - 0.1, WF - 0.35, WF - 0.31);
      for (let y = 2.9; y < Y[0] - 0.15; y += 0.3) B.box(M.metal, C.iron, F, u - 0.22, u + 0.22, y, y + 0.03, WF - 0.35, WF - 0.31, 'ft');
    }
  }

  // ------------------------------------------------------------------ light courts, rear, party walls
  for (const Fe of E) {
    if (Fe === F) continue;
    if (isParty(Fe)) {                                   // neighbour abuts: plain brick, kept 8 cm inside the line
      B.quad(M.brick, C.rear, Fe, [[0, 0, -0.08], [Fe.len, 0, -0.08], [Fe.len, H, -0.08], [0, H, -0.08]]);
      continue;
    }
    const ops = [];
    if (Fe.len >= 1.3) {
      const n = Math.max(1, Math.round((Fe.len - 0.6) / 2.4));
      for (let i = 0; i < n; i++) {
        const u = (Fe.len * (i + 0.5)) / n;
        for (const y of [F1 - 0.25, ...SILLS]) ops.push(windowAt(B, Fe, u, y, { w: Math.min(0.95, Fe.len - 0.4), h: 1.6, style: 'dhDark', frame: C.frame, lintel: 'flat', lintelH: 0.2, trimColor: C.trim, depth: 0.18, ac: acAt(u + Fe.i, y) }));
      }
    }
    wallW(B, Fe, 0, Fe.len, 0, H, ops, { mat: M.brick, color: C.rear });
    B.box(M.smooth, C.trim, Fe, 0, Fe.len, H - 0.05, H + 0.15, -0.25, 0.03, 'ftb');
  }

  // ------------------------------------------------------------------ roof: tar deck, front inner parapet, bulkhead, light well
  // central light well (BPDA 2023 true ortho: dark shaft x 80.5-84, z -131.5..-128.5): real hole in the deck, inner
  // brick walls down 3 m to a dark floor, low brick curb
  const rot = Math.atan2(-F.tz, F.tx);
  const WELL = [82.3, -130.0], WT = 1.7, WN = 1.5;            // centre, half sizes along the front / perpendicular
  const wq = [[-WT, -WN], [WT, -WN], [WT, WN], [-WT, WN]].map(([s, t]) => [WELL[0] + F.tx * s + F.nx * t, WELL[1] + F.tz * s + F.nz * t]);
  flatRoof(B, poly, H - 0.3, { color: C.roof, holes: [wq] });
  B.quad(M.brick, C.brick, F, [[L, H - 0.3, -0.3], [0, H - 0.3, -0.3], [0, H, -0.3], [L, H, -0.3]]);
  for (const Fe of edgesOf(wq)) {
    const Fi = new Frame(Fe.b, Fe.a);                          // reversed -> faces into the shaft
    B.quad(M.brick, C.rear, Fi, [[0, H - 3.3, 0], [Fi.len, H - 3.3, 0], [Fi.len, H + 0.15, 0], [0, H + 0.15, 0]]);
    B.quad(M.brick, C.rear, Fe, [[0, H - 0.3, 0], [Fe.len, H - 0.3, 0], [Fe.len, H + 0.15, 0], [0, H + 0.15, 0]]);   // curb outer face
    B.box(M.smooth, C.trim, Fe, -0.05, Fe.len + 0.05, H + 0.15, H + 0.22, -0.02, 0.12, 'ft');                       // curb coping
  }
  flatRoof(B, wq, H - 3.3, { color: '#1c1b1a' });
  roofBox(B, 85.3, -126.3, H - 0.3, 3.2, 3.2, 3.5, { rot, color: C.bulk });                 // stair bulkhead -> 21.2 (BPDA)
  roofBox(B, 85.3, -126.3, H + 3.2, 3.4, 3.4, 0.12, { rot, mat: M.metal, color: '#5d5f60' });
  // light-court floors (open shafts between 327 and 331 / 319): dark gravel roof instead of the ground lawn
  for (const ct of COURTS) flatRoof(B, ct, 0.06, { color: '#3d3b38' });
  roofBox(B, 89.8, -136.2, H - 0.3, 1.2, 1.2, 0.8, { rot, color: '#8f8b84' });               // hatch / skylight
  roofBox(B, 79.5, -125.5, H - 0.3, 0.9, 1.4, 0.9, { rot, color: '#8f8b84' });               // vent box

  collide(ctx, poly, H + 0.2);
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: F.xz(DOOR_U, 7), look: F.xz(DOOR_U, 0) });
  finish(ctx, B, '327-huntington');
}
