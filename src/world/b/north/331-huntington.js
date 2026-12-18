// 331 Huntington Ave (亨廷顿大道331号) — Back Bay-style apartment row building (twin of 335 ROTC) — round-2 1:1 module.
// Spec: research/buildings/331-huntington/spec.md (+ facade-f2.json). Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (roof 18.0 m,
// bay crowns 18.4, roof bulkhead to 21.0). Front: cream-painted brick over a rusticated base, two canted 3-sided bays
// rising to raised cornice crowns, centre round-arched entrance up 4 steps between two columns carrying a balustraded
// stone balcony (F2), stone balconies F3/F5, iron balconies, basement storefront SHELLS (signs/awnings: shop block
// sb-huntington-317-331). Light courts both sides, rear bows on the alley.
import { M, PAL, Frame, Batch, edgesOf, wallWithOpenings as kitWall, windowAt, doorAt, archRing, archSpandrels, glass,
  beltCourse, cornice, stoop, railing, lamp, column, flatRoof, roofBox, collide, label, finish, osm, seed, glassCell } from './_kit/index.js';

export const meta = {
  name: '331 Huntington Avenue', zh: '亨廷顿大道331号', region: 'north',
  sources: ['mapillary:1133122639361141', 'mapillary:1131444349464438', 'mapillary:1693092152394105', 'mapillary:1483121523791264',
    'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w88160449'];

const C = {
  brick: '#d4cbb5', stone: '#d8cfb9', groove: '#b3a993', plinth: '#c9bfa8', trim: '#ddd5c2', cornice: '#dcd2b8',
  rear: '#a8876c', roof: '#4a4b4a', door: '#3a2416', frame: PAL.winFrameWhite, iron: PAL.black, shop: '#2b2724', bulk: '#9a968e',
};
const H = 18.0;                                  // roof parapet coping (centre); deck 17.7
const PL = 0.2, BASE = 5.3;                      // plinth top, rusticated base top (belt course)
const SILLS = [5.7, 8.6, 11.5, 14.4];            // F2..F5 sills; F1 sill 2.6
const COR = 16.75, LIP = 17.75, CROWN = 18.35, BAY_LIP = 18.1;   // frieze bottom; centre lip 17.75-18.0; bays raised crown lip 18.1-18.35
const BAYS = [[0.35, 4.95], [10.6, 15.2]], P = 0.9;
const DOOR_U = 8.15, ARCH_R = 1.35, STEP_TOP = 0.72, SPRING = 2.9;
const FRONT_A = [67.5, -104.4];
const PARTY = [[67.5, -104.4], [56.6, -124.6], [81.1, -111.3], [71.9, -130.3]];   // start points of edges shared with 335 / 327
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;

// Kit wallWithOpenings() winds reveals into the wall (back-face culled) -> same fill, reveals re-emitted outward.
function wallW(B, F, u0, u1, y0, y1, ops = [], o = {}) {
  kitWall(B, F, u0, u1, y0, y1, ops, { ...o, reveal: false });
  if (o.reveal === false) return;
  const w = o.w ?? 0, mat = o.revealMat || o.mat || M.brick, col = o.revealColor || o.color;
  for (const r of ops) {
    if (!r || !(r.u1 > u0 && r.u0 < u1 && r.y1 > y0 && r.y0 < y1)) continue;
    const a = Math.max(r.u0, u0), b = Math.min(r.u1, u1), c = Math.max(r.y0, y0), e = Math.min(r.y1, y1);
    const wa = w, wb = w - (r.depth ?? 0.18);
    if (a === r.u0) B.quad(mat, col, F, [[a, c, wa], [a, c, wb], [a, e, wb], [a, e, wa]]);
    if (b === r.u1) B.quad(mat, col, F, [[b, c, wb], [b, c, wa], [b, e, wa], [b, e, wb]]);
    if (e === r.y1) B.quad(mat, col, F, [[b, e, wa], [a, e, wa], [a, e, wb], [b, e, wb]]);
    if (c === r.y0 && !r.noSill) B.quad(mat, col, F, [[b, c, wb], [a, c, wb], [a, c, wa], [b, c, wa]]);
  }
}

// front wall run: plinth, rusticated base (projecting courses over a groove plane), cream brick above
function frontRun(B, F, u0, u1, ops, top) {
  wallW(B, F, u0, u1, 0, PL, ops, { mat: M.smooth, color: C.plinth, depth: 0.2 });
  wallW(B, F, u0, u1, PL, BASE, ops, { mat: M.smooth, color: C.groove, depth: 0.22 });
  for (let y = PL; y < BASE - 0.1; y += 0.51) wallW(B, F, u0, u1, y + 0.05, Math.min(BASE, y + 0.51), ops, { mat: M.stone, color: C.stone, w: 0.04, reveal: false });
  wallW(B, F, u0, u1, BASE, top, ops, { mat: M.brick, color: C.brick });
  beltCourse(B, F, u0, u1, BASE, { h: 0.3, proj: 0.1, mat: M.smooth, color: C.trim });
  beltCourse(B, F, u0, u1, 1.62, { h: 0.16, proj: 0.08, mat: M.smooth, color: C.trim });   // sign band cap over the shops
}
const win = (B, F, u, y, w, h, o = {}) => windowAt(B, F, u, y, { w, h, style: 'dh', frame: C.frame, lintel: 'flat', lintelH: 0.22, trimColor: C.trim, depth: 0.2, ...o });
const acAt = (u, y) => ((Math.round(u * 17) + Math.round(y * 3)) % 6) === 0;   // rear/court only
// front AC units seen in the photos: [bay, facet, sill]
const AC_FRONT = [[0, 2, 2.6], [0, 1, 8.6], [1, 1, 11.5], [1, 2, 5.7]];

// stone balcony on consoles with balustrade: u0..u1, floor y, depth d
function stoneBalcony(B, F, u0, u1, y, d, { consoles = 2 } = {}) {
  B.box(M.smooth, C.stone, F, u0, u1, y - 0.22, y, 0, d);
  for (let i = 0; i < consoles; i++) {
    const k = u0 + 0.3 + ((u1 - u0 - 0.6) * i) / Math.max(1, consoles - 1);
    B.box(M.smooth, C.stone, F, k - 0.13, k + 0.13, y - 0.8, y - 0.22, 0, d - 0.12);
  }
  for (let k = u0 + 0.2; k <= u1 - 0.15; k += 0.25) B.box(M.smooth, C.stone, F, k - 0.055, k + 0.055, y, y + 0.8, d - 0.16, d - 0.05, 'flr');
  for (const k of [u0 + 0.08, u1 - 0.08]) B.box(M.smooth, C.stone, F, k - 0.08, k + 0.08, y, y + 0.85, 0, d, 'lrft');
  B.box(M.smooth, C.cornice, F, u0, u1, y + 0.8, y + 0.9, d - 0.2, d, 'ftd');
  for (const k of [u0 + 0.08, u1 - 0.08]) B.box(M.smooth, C.cornice, F, k - 0.08, k + 0.08, y + 0.8, y + 0.9, 0, d, 'tlr');
}
// mitred strip offset outward from a wall polyline (pts [x,z], outward = Frame normal); ext0/ext1 = virtual
// neighbours used only for the end mitres. Front, top, bottom faces + end caps.
function strip(B, mat, col, pts, y0, y1, d, ext0, ext1, w0 = 0) {
  const all = [ext0, ...pts, ext1];
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [-dz / L, dx / L]; };
  const off = (dd) => pts.map((p, i) => {
    const a = all[i], c = all[i + 2];
    const n1 = a ? nrm(a, p) : null, n2 = c ? nrm(p, c) : null;
    const n = n1 && n2 ? [n1[0] + n2[0], n1[1] + n2[1]] : (n1 || n2);
    const L = Math.hypot(n[0], n[1]); const m = [n[0] / L, n[1] / L];
    const k = dd / Math.max(0.5, m[0] * (n1 || n2)[0] + m[1] * (n1 || n2)[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
  const I = off(w0), O = off(d), P3 = (q, y) => [q[0], y, q[1]];
  for (let i = 0; i < pts.length - 1; i++) {
    B.wquad(mat, col, P3(O[i], y0), P3(O[i + 1], y0), P3(O[i + 1], y1), P3(O[i], y1));
    B.wquad(mat, col, P3(O[i], y1), P3(O[i + 1], y1), P3(I[i + 1], y1), P3(I[i], y1));
    B.wquad(mat, col, P3(I[i], y0), P3(I[i + 1], y0), P3(O[i + 1], y0), P3(O[i], y0));
  }
  const n = pts.length - 1;
  B.wquad(mat, col, P3(I[0], y0), P3(O[0], y0), P3(O[0], y1), P3(I[0], y1));
  B.wquad(mat, col, P3(O[n], y0), P3(I[n], y0), P3(I[n], y1), P3(O[n], y1));
}
// continuous sheet-metal cornice along a polyline: bed band at the frieze bottom, paired scroll brackets on the
// frieze (per segment), moulding under the lip, projecting lip (proj 0.8) + thin cap.
function sheetCornice(B, pts, yb, yl, ext0, ext1, { pairs = null } = {}) {
  const col = C.cornice;
  strip(B, M.smooth, col, pts, yb, yb + 0.16, 0.12, ext0, ext1);
  strip(B, M.smooth, col, pts, yl - 0.2, yl, 0.32, ext0, ext1);
  strip(B, M.smooth, col, pts, yl, yl + 0.25, 0.82, ext0, ext1);
  strip(B, M.smooth, '#e6dfcc', pts, yl + 0.25, yl + 0.29, 0.86, ext0, ext1);
  for (let i = 0; i < pts.length - 1; i++) {
    const Fs = new Frame(pts[i], pts[i + 1]);
    const n = pairs ? pairs[i] : Math.max(1, Math.round(Fs.len / 1.05));
    for (let j = 0; j < n; j++) {
      const uc = (Fs.len * (j + 0.5)) / n;
      for (const s of [-0.12, 0.12]) {
        const a = uc + s - 0.05, b = uc + s + 0.05;
        B.box(M.smooth, col, Fs, a, b, yb + 0.25, yl - 0.2, 0.0, 0.2, 'flr');             // scroll stem
        B.box(M.smooth, col, Fs, a, b, yl - 0.55, yl - 0.2, 0.2, 0.62, 'fdlr');           // upper scroll
        B.box(M.smooth, col, Fs, a, b, yb + 0.1, yb + 0.4, 0.0, 0.28, 'fdlr');            // lower scroll / drop
      }
    }
  }
}
// black iron stair fire escape on frame F: landings (u0..u1, depth d) at ys, steep stairs between them on the outer
// half, drop ladder under the lowest landing.
function fireStair(B, F, u0, u1, ys, d, ladderTo) {
  const col = C.iron;
  for (const y of ys) {
    B.box(M.metal, col, F, u0, u1, y - 0.06, y, 0.05, d);
    railing(B, F, u0, u1, y, { w: d, h: 0.95, color: col, step: 0.12, returns: true });
    for (const uu of [u0 + 0.1, u1 - 0.1]) B.box(M.metal, col, F, uu - 0.02, uu + 0.02, y - 0.6, y - 0.06, 0.05, d * 0.7);   // brackets
  }
  const wa = d - 0.55, wb = d - 0.1;
  for (let i = 0; i < ys.length - 1; i++) {
    const ya = ys[i], yb = ys[i + 1], left = i % 2 === 0;
    const ua = left ? u0 + 0.25 : u1 - 0.25, ub = left ? u1 - 0.45 : u0 + 0.45;
    for (const w of [wa, wb]) {                       // stringers (double-sided thin quads)
      const p = [F.p(ua, ya, w), F.p(ub, yb, w), F.p(ub, yb + 0.12, w), F.p(ua, ya + 0.12, w)];
      B.wquad(M.metal, col, p[0], p[1], p[2], p[3]); B.wquad(M.metal, col, p[3], p[2], p[1], p[0]);
    }
    const nT = 12;
    for (let k = 1; k < nT; k++) {
      const t = k / nT, u = ua + (ub - ua) * t, y = ya + (yb - ya) * t;
      B.box(M.metal, col, F, u - 0.1, u + 0.1, y, y + 0.03, wa, wb, 'ftd');
    }
    const p = [F.p(ua, ya + 0.95, wa - 0.02), F.p(ub, yb + 0.95, wa - 0.02)];   // handrail
    B.wquad(M.metal, col, p[0], p[1], [p[1][0], p[1][1] + 0.04, p[1][2]], [p[0][0], p[0][1] + 0.04, p[0][2]]);
    B.wquad(M.metal, col, [p[0][0], p[0][1] + 0.04, p[0][2]], [p[1][0], p[1][1] + 0.04, p[1][2]], p[1], p[0]);
  }
  const ul = u1 - 0.5, y0 = ys[0];                  // drop ladder (counter-balanced, stowed up)
  for (const uu of [ul - 0.2, ul + 0.2]) B.box(M.metal, col, F, uu - 0.02, uu + 0.02, ladderTo, y0 + 0.9, d - 0.06, d - 0.02);
  for (let y = ladderTo + 0.15; y < y0 + 0.9; y += 0.3) B.box(M.metal, col, F, ul - 0.2, ul + 0.2, y, y + 0.025, d - 0.055, d - 0.025, 'ftd');
}
// small iron balcony on a thin stone slab
function ironBalcony(B, F, u0, u1, y, d = 0.55) {
  B.box(M.smooth, C.stone, F, u0, u1, y - 0.14, y, 0, d);
  railing(B, F, u0 + 0.03, u1 - 0.03, y, { w: d - 0.05, h: 0.9, color: C.iron, step: 0.12, returns: true });
}

export async function build(ctx) {
  const b = osm(ctx, 'w88160449');
  if (!b) return;
  seed(331);
  const poly = b.p;
  const B = new Batch();
  const E = edgesOf(poly);
  const F = E.find((e) => near(e.a, FRONT_A) && e.len > 10);
  if (!F) { console.warn('[b/north/331-huntington] front edge not found'); return; }

  // ------------------------------------------------------------------ front: flat runs (margins + centre)
  {
    const ops = [];
    // centre windows: F2 three narrow, F3-F5 pairs
    for (const u of [DOOR_U - 1.1, DOOR_U, DOOR_U + 1.1]) ops.push(win(B, F, u, SILLS[0], 0.65, 1.55, { lintel: 'none' }));
    for (const u of [DOOR_U - 0.85, DOOR_U + 0.85]) for (const y of SILLS.slice(1)) ops.push(win(B, F, u, y, 0.95, 1.65, { ac: u > DOOR_U && y === SILLS[2] }));
    // arched entrance opening (rectangle to the arch crown; spandrels refilled below)
    ops.push({ u0: DOOR_U - ARCH_R, u1: DOOR_U + ARCH_R, y0: STEP_TOP, y1: SPRING + ARCH_R, depth: 0.8, noSill: true });
    // small basement windows beside the stoop
    for (const u of [5.55, 10.25 - 0.05]) ops.push(win(B, F, u, 0.35, 0.55, 0.75, { lintel: 'none', sill: false, style: 'dhDark', frame: C.shop }));
    for (const [u0, u1] of [[0, BAYS[0][0]], [BAYS[0][1], BAYS[1][0]], [BAYS[1][1], F.len]]) frontRun(B, F, u0, u1, ops, H);

    // entrance: arch ring, spandrels, recessed double door + fanlight, recess floor, columns, stoop, lamps
    const u = DOOR_U;
    archSpandrels(B, F, u, SPRING, ARCH_R, ARCH_R, { mat: M.stone, color: C.stone, w: 0.04 });
    archRing(B, F, u, SPRING, ARCH_R, { mat: M.smooth, color: C.trim, t: 0.32, w: 0.06, key: true, fill: null });
    doorAt(B, F, u, STEP_TOP, { w: 1.7, h: SPRING - STEP_TOP, leaves: 2, color: C.door, depth: 0.8 });
    B.box(M.smooth, C.door, F, u - ARCH_R, u - 0.85, STEP_TOP, SPRING, -0.8, -0.78, 'f');      // side panels in the recess
    B.box(M.smooth, C.door, F, u + 0.85, u + ARCH_R, STEP_TOP, SPRING, -0.8, -0.78, 'f');
    B.box(M.smooth, C.door, F, u - ARCH_R, u + ARCH_R, SPRING - 0.08, SPRING, -0.8, -0.74, 'f'); // transom bar
    {
      const seg = 10, c = glassCell('door', 3);
      for (let k = 0; k < seg; k++) {
        const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg;
        const p0 = [u - Math.cos(a0) * ARCH_R, SPRING + Math.sin(a0) * ARCH_R], p1 = [u - Math.cos(a1) * ARCH_R, SPRING + Math.sin(a1) * ARCH_R];
        B.tri(M.glass, '#fff', F.p(u, SPRING, -0.78), F.p(p1[0], p1[1], -0.78), F.p(p0[0], p0[1], -0.78), [[(c[0] + c[2]) / 2, c[1]], [c[2], c[3]], [c[0], c[3]]]);
      }
    }
    B.box(M.smooth, C.plinth, F, u - ARCH_R, u + ARCH_R, 0, STEP_TOP, -0.8, 0, 't');          // recess floor
    ctx.walkable.addFlat([F.xz(u - ARCH_R, -0.8), F.xz(u + ARCH_R, -0.8), F.xz(u + ARCH_R, 0), F.xz(u - ARCH_R, 0)], STEP_TOP);
    stoop(B, F, u, { y0: 0.0, top: STEP_TOP, n: 4, wb: 2.7, land: 0.35, tread: 0.3, mat: M.smooth, color: C.plinth, rail: C.iron, ctx });
    for (const s of [-1, 1]) {
      const uc = u + s * 1.8;
      B.box(M.smooth, C.stone, F, uc - 0.3, uc + 0.3, 0, STEP_TOP + 0.5, 0, 0.62);                 // pedestal
      column(B, F, uc, 0.31, STEP_TOP + 0.5, 4.45, { r: 0.2, mat: M.smooth, color: C.stone });
      lamp(B, F, u + s * (ARCH_R + 0.12), 2.5, { s: 0.8 });
    }
    // F2 balcony on the columns (entablature + balustrade), F3 + F5 stone balconies
    B.box(M.smooth, C.trim, F, u - 2.25, u + 2.25, 4.45, 4.85, 0, 0.72);
    stoneBalcony(B, F, u - 2.35, u + 2.35, 5.05, 0.78, { consoles: 0 });
    stoneBalcony(B, F, u - 2.15, u + 2.15, SILLS[1] - 0.1, 0.7, { consoles: 3 });
    stoneBalcony(B, F, u - 1.75, u + 1.75, SILLS[3] - 0.1, 0.65, { consoles: 2 });
    // centre cornice + frieze band + parapet face up to H
    for (const [u0, u1] of [[0, BAYS[0][0] + 0.3], [BAYS[0][1] - 0.3, BAYS[1][0] + 0.3], [BAYS[1][1] - 0.3, F.len]]) {
      sheetCornice(B, [F.xz(u0), F.xz(u1)], COR, LIP, null, null, { pairs: [Math.max(0, Math.round((u1 - u0 - 0.6) / 1.05))] });
    }
  }

  // ------------------------------------------------------------------ front canted bays (3 facets each)
  BAYS.forEach(([u0, u1], bi) => {
    const pts = [F.xz(u0, 0), F.xz(u0 + P, P), F.xz(u1 - P, P), F.xz(u1, 0)];
    for (let k = 0; k < 3; k++) {
      const Fk = new Frame(pts[k], pts[k + 1]);
      const ops = [], m = Fk.len / 2, front = k === 1;
      const w = front ? 1.1 : 0.6;
      if (front) {
        // basement storefront shell: wide glazed opening, dark frame + mullion, sign band left blank for the shop block
        const s0 = m - 1.0, s1 = m + 1.0;
        ops.push({ u0: s0, u1: s1, y0: PL, y1: 1.55, depth: 0.25 });
        glass(B, Fk, s0, s1, PL, 1.55, -0.22, 'store');
        for (const uu of [s0, m - 0.03, s1 - 0.06]) B.box(M.smooth, C.shop, Fk, uu, uu + 0.06, PL, 1.55, -0.24, -0.2, 'f');
        B.box(M.smooth, C.shop, Fk, s0, s1, PL, PL + 0.08, -0.24, -0.19, 'ft');
        B.box(M.smooth, C.shop, Fk, s0, s1, 1.49, 1.55, -0.24, -0.19, 'fd');
      } else {
        ops.push(win(B, Fk, m, 0.4, w - 0.1, 0.75, { lintel: 'none', sill: false, style: 'dhDark', frame: C.shop }));
      }
      const hasAc = (y) => AC_FRONT.some(([b2, k2, y2]) => b2 === bi && k2 === k && y2 === y);
      ops.push(win(B, Fk, m, 2.6, w, 1.85, { lintel: 'none', ac: hasAc(2.6) }));
      for (const y of SILLS) ops.push(win(B, Fk, m, y, w, 1.65, { ac: hasAc(y) }));
      frontRun(B, Fk, 0, Fk.len, ops, CROWN);
      // small iron balconies on the bay fronts: W bay F4; E bay F2..F4 (f2-1483121523791264)
      if (front && bi === 0) ironBalcony(B, Fk, m - 0.8, m + 0.8, SILLS[2] - 0.05);
      if (front && bi === 1) for (const y of SILLS.slice(0, 3)) ironBalcony(B, Fk, m - 0.8, m + 0.8, y - 0.05);
    }
    // raised crown: same continuous bracketed cornice, lip lifted 0.35 m over the bay (row panorama f2-1133122639361141)
    sheetCornice(B, pts, COR, BAY_LIP, F.xz(u0 - 1), F.xz(u1 + 1), { pairs: [1, 3, 1] });
    flatRoof(B, pts, CROWN, { color: C.cornice });
    B.quad(M.brick, C.brick, F, [[u1, H - 0.3, 0], [u0, H - 0.3, 0], [u0, CROWN, 0], [u1, CROWN, 0]]);   // crown back face over the roof
    collide(ctx, pts, CROWN);
  });

  // ------------------------------------------------------------------ E bay fire escape (landings F2..F5 at the
  // centre / E-bay junction, steep stairs between them, drop ladder)
  fireStair(B, F, BAYS[1][0] - 0.05, BAYS[1][0] + 1.55, SILLS.map((y) => y - 0.75), 1.5, 2.3);

  // ------------------------------------------------------------------ rear, light courts, party walls
  for (const Fe of E) {
    if (Fe === F) continue;
    if (PARTY.some((p) => near(Fe.a, p))) {             // neighbour abuts: plain brick, kept 8 cm inside the line
      B.quad(M.brick, C.rear, Fe, [[0, 0, -0.08], [Fe.len, 0, -0.08], [Fe.len, H, -0.08], [0, H, -0.08]]);
      continue;
    }
    const ops = [];
    if (Fe.len >= 1.3) {
      const n = Math.max(1, Math.round((Fe.len - 0.6) / 2.4));
      for (let i = 0; i < n; i++) {
        const u = (Fe.len * (i + 0.5)) / n;
        for (const y of [2.6, ...SILLS]) ops.push(windowAt(B, Fe, u, y, { w: Math.min(0.95, Fe.len - 0.4), h: 1.6, style: 'dhDark', frame: C.frame, lintel: 'flat', lintelH: 0.2, trimColor: C.stone, ac: acAt(u + Fe.i, y) }));
      }
    }
    wallW(B, Fe, 0, Fe.len, 0, H, ops, { mat: M.brick, color: C.rear });
    B.box(M.smooth, C.stone, Fe, 0, Fe.len, H - 0.05, H + 0.2, -0.25, 0.03, 'ftb');
  }

  // ------------------------------------------------------------------ roof: tar deck, inner parapet of the front, bulkhead
  flatRoof(B, poly, H - 0.3, { color: C.roof });
  B.quad(M.brick, C.brick, F, [[F.len, H - 0.3, -0.3], [0, H - 0.3, -0.3], [0, H, -0.3], [F.len, H, -0.3]]);
  const rot = Math.atan2(-F.tz, F.tx);
  roofBox(B, 69.0, -124.0, H - 0.3, 3.6, 4.0, 3.3, { rot, color: C.bulk });                 // stair/skylight bulkhead -> 21.0
  roofBox(B, 69.0, -124.0, H + 3.0, 3.8, 4.2, 0.12, { rot, mat: M.metal, color: '#5d5f60' });
  roofBox(B, 62.5, -131.0, H - 0.3, 1.3, 1.3, 0.9, { rot, color: '#8f8b84' });             // hatch / vent boxes
  roofBox(B, 73.5, -113.0, H - 0.3, 1.0, 1.6, 1.0, { rot, color: '#8f8b84' });

  collide(ctx, poly, H + 0.2);
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: F.xz(DOOR_U, 6), look: F.xz(DOOR_U, 0) });
  finish(ctx, B, '331-huntington');
}
