// 319 Huntington Ave (亨廷顿大道319号) — NEU residence hall in the Huntington Ave row — round-2 1:1 module.
// Spec: research/buildings/319-huntington/spec.md (+ facade-f2.json). Massing: BPDA BOS-0E3V2-DPLAX-2TIH0 (front roof
// 18.0 m, rear 18.5/19.0 simplified to 18.3, roof box to 20.0). Front: pale buff brick over a cream rusticated base
// (half-sunk basement + raised F1), FOUR canted 3-sided bays rising to raised crowns, black iron balconies F2–F5 in the
// three recesses, centre segmental-arched glazed entrance ("319") up a 7-step stoop, dark red-brown bracketed sheet-metal
// cornice (row standard profile of 331). No shops (Boston Shawarma is 313's one-storey front).
import { M, PAL, Frame, Batch, edgesOf, wallWithOpenings as wallW, windowAt, doorAt, archRing, archSpandrels, glass,
  beltCourse, stoop, railing, flatRoof, roofBox, collide, label, finish, osm, seed, glassCell, Signs } from './_kit/index.js';

export const meta = {
  name: '319 Huntington Ave', zh: '亨廷顿大道319号', region: 'north',
  sources: ['mapillary:1449383233972390', 'mapillary:1175153591739225', 'mapillary:4764213710535015', 'mapillary:1002319069038798',
    'mapillary:1904621210949108', 'mapillary:2065304974172980', 'mapillary:40193735736939983', 'bpda:BOS-0E3V2-DPLAX-2TIH0'],
};
export const replaces = ['w88160451'];

const C = {
  brick: '#d6c49f', stone: '#dccfb1', groove: '#bdb095', plinth: '#cdc1a6', trim: '#e3d8bf', cornice: '#9a5444',
  corniceCap: '#a85e4c', rear: '#94654e', roof: '#bdbcb6', door: '#2a221c', frame: '#3a2e26', iron: PAL.black, bulk: '#a29e96',
};
const H = 18.0, HR = 18.3;                        // front parapet top (row standard); court/rear walls (BPDA 18.5/19.0)
const PL = 0.25, BASE = 4.45, F1 = 1.25;          // plinth top, rusticated base top (belt course), F1 floor (7 risers)
const F1S = 1.95, F1H = 1.85, SILLS = [5.0, 8.0, 11.0, 14.0], WH = 1.7;
const COR = 16.75, LIP = 17.75, CROWN = 18.35, BAY_LIP = 18.1;
const BAYS = [[0.35, 3.95], [5.65, 9.25], [12.35, 15.95], [17.65, 21.25]], P = 0.8, RUN = 0.9;
const DOOR_U = 10.8, DOOR_W = 2.3, SPRING = 3.65, RISE = 0.45;
const RECESS_WIN = [[4.8], [10.05, 11.55], [16.8]];
const FRONT_A = [100.9, -121.0];
const PARTY = [[[96.6, -129.2], [100.9, -121.0]], [[88.0, -145.5], [91.6, -138.8]],          // 327
  [[119.9, -131.3], [115.7, -139.4]], [[110.6, -149.0], [107.3, -155.4]]];                    // 313-315
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
const isParty = (F) => PARTY.some(([p, q]) => (near(F.a, p) && near(F.b, q)) || (near(F.a, q) && near(F.b, p)));

// front wall run: plinth, rusticated cream base (courses over a groove plane), belt course, buff brick above
function frontRun(B, F, u0, u1, ops, top) {
  wallW(B, F, u0, u1, 0, PL, ops, { mat: M.smooth, color: C.plinth, depth: 0.2 });
  wallW(B, F, u0, u1, PL, BASE, ops, { mat: M.smooth, color: C.groove, depth: 0.22 });
  for (let y = PL; y < BASE - 0.1; y += 0.5) wallW(B, F, u0, u1, y + 0.05, Math.min(BASE, y + 0.5), ops, { mat: M.stone, color: C.stone, w: 0.035, reveal: false });
  wallW(B, F, u0, u1, BASE, top, ops, { mat: M.brick, color: C.brick, depth: 0.2 });
  beltCourse(B, F, u0, u1, BASE, { h: 0.3, proj: 0.12, mat: M.smooth, color: C.trim });
  B.box(M.smooth, C.trim, F, u0, u1, BASE + 0.3, BASE + 0.36, 0, 0.16, 'ftd');                      // belt drip
  beltCourse(B, F, u0, u1, PL, { h: 0.08, proj: 0.06, mat: M.smooth, color: C.trim });
}
const win = (B, F, u, y, w, h, o = {}) => windowAt(B, F, u, y, { w, h, style: 'dh', frame: C.frame, lintel: 'flat', lintelH: 0.2, trimColor: C.trim, depth: 0.2, ...o });
// half-sunk basement window with iron grille
function basementWin(B, F, ops, u, w) {
  ops.push(win(B, F, u, 0.32, w, 0.62, { lintel: 'none', sill: false, style: 'dhDark', frame: C.frame }));
  const n = Math.max(2, Math.round(w / 0.14));
  for (let k = 1; k < n; k++) { const uu = u - w / 2 + (w * k) / n; B.box(M.metal, C.iron, F, uu - 0.012, uu + 0.012, 0.32, 0.94, -0.06, -0.035, 'flr'); }
  B.box(M.metal, C.iron, F, u - w / 2, u + w / 2, 0.6, 0.63, -0.06, -0.035, 'ftd');
}
const acAt = (u, y) => ((Math.round(u * 11) + Math.round(y * 3)) % 7) === 0;   // rear/court only

// mitred strip offset outward from a wall polyline (same as 331's: front, top, bottom faces + end caps)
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
// row-standard sheet-metal cornice: bed band, paired scroll brackets on the frieze, bed moulding, lip (proj 0.82), cap
function sheetCornice(B, pts, yb, yl, ext0, ext1, { pairs = null } = {}) {
  const col = C.cornice;
  strip(B, M.smooth, col, pts, yb, yb + 0.16, 0.12, ext0, ext1);
  strip(B, M.smooth, col, pts, yl - 0.2, yl, 0.32, ext0, ext1);
  strip(B, M.smooth, col, pts, yl, yl + 0.25, 0.82, ext0, ext1);
  strip(B, M.smooth, C.corniceCap, pts, yl + 0.25, yl + 0.29, 0.86, ext0, ext1);
  for (let i = 0; i < pts.length - 1; i++) {
    const Fs = new Frame(pts[i], pts[i + 1]);
    const n = pairs ? pairs[i] : Math.max(1, Math.round(Fs.len / 1.05));
    for (let j = 0; j < n; j++) {
      const uc = (Fs.len * (j + 0.5)) / n;
      for (const s of [-0.12, 0.12]) {
        const a = uc + s - 0.05, b = uc + s + 0.05;
        B.box(M.smooth, col, Fs, a, b, yb + 0.25, yl - 0.2, 0.0, 0.2, 'flr');
        B.box(M.smooth, col, Fs, a, b, yl - 0.55, yl - 0.2, 0.2, 0.62, 'fdlr');
        B.box(M.smooth, col, Fs, a, b, yb + 0.1, yb + 0.4, 0.0, 0.28, 'fdlr');
      }
    }
  }
}
// iron balcony filling a recess r0..r1 between two canted bays: hexagonal steel platform (follows the bay side facets
// out to the bay-front plane, then straight to depth d), dark underside, picket railing on the front + short sides.
function recessBalcony(B, F, r0, r1, y, d = 0.88) {
  const col = C.iron, t = 0.08;
  const ring = [[r0, 0.02], [r1, 0.02], [r1 + RUN, P], [r1 + RUN, d], [r0 - RUN, d], [r0 - RUN, P]];
  const top = ring.map(([u, w]) => F.p(u, y, w)), bot = ring.map(([u, w]) => F.p(u, y - t, w));
  for (let k = 1; k < ring.length - 1; k++) {
    B.tri(M.metal, col, top[0], top[k + 1], top[k]);
    B.tri(M.metal, col, bot[0], bot[k], bot[k + 1]);
  }
  for (let k = 2; k < 5; k++) { const a = ring[k], b = ring[k + 1]; B.wquad(M.metal, col, F.p(b[0], y - t, b[1]), F.p(a[0], y - t, a[1]), F.p(a[0], y, a[1]), F.p(b[0], y, b[1])); }
  railing(B, F, r0 - RUN + 0.03, r1 + RUN - 0.03, y, { w: d - 0.03, h: 0.95, color: col, step: 0.12 });
  for (const uu of [r0 - RUN + 0.03, r1 + RUN - 0.03]) {
    B.box(M.metal, col, F, uu - 0.02, uu + 0.02, y + 0.91, y + 0.95, P - 0.05, d);
    for (let w = P; w < d; w += 0.12) B.box(M.metal, col, F, uu - 0.012, uu + 0.012, y, y + 0.95, w - 0.012, w + 0.012, 'flr');
  }
  for (const uu of [r0 + 0.1, r1 - 0.1]) B.box(M.metal, col, F, uu - 0.015, uu + 0.015, y - 0.25, y - t, 0.02, 0.06, 'fdlr');   // wall brackets
}

export async function build(ctx) {
  const b = osm(ctx, 'w88160451');
  if (!b) return;
  seed(319);
  const poly = b.p;
  const B = new Batch();
  const E = edgesOf(poly);
  const F = E.find((e) => near(e.a, FRONT_A) && e.len > 15);
  if (!F) { console.warn('[b/north/319-huntington] front edge not found'); return; }
  const S = new Signs(256, 64);

  // ------------------------------------------------------------------ front: flat runs (ends, recesses, centre)
  {
    const ops = [];
    RECESS_WIN.forEach((us, ri) => {
      for (const u of us) {
        for (const y of SILLS) ops.push(win(B, F, u, y, 0.9, WH));
        if (ri !== 1) { ops.push(win(B, F, u, F1S, 0.9, F1H)); basementWin(B, F, ops, u, 0.8); }
      }
    });
    // entrance: segmental-arched opening (rectangle to the crown; spandrels refilled below)
    const u = DOOR_U, R = DOOR_W / 2;
    ops.push({ u0: u - R, u1: u + R, y0: F1, y1: SPRING + RISE, depth: 0.5, noSill: true });
    const runs = [[0, BAYS[0][0]], [BAYS[0][1], BAYS[1][0]], [BAYS[1][1], BAYS[2][0]], [BAYS[2][1], BAYS[3][0]], [BAYS[3][1], F.len]];
    for (const [u0, u1] of runs) frontRun(B, F, u0, u1, ops, H);

    archSpandrels(B, F, u, SPRING, R, RISE, { mat: M.stone, color: C.stone, w: 0.035 });
    archRing(B, F, u, SPRING, R, { rise: RISE, mat: M.smooth, color: C.trim, t: 0.28, w: 0.07, key: true, fill: null });
    for (const s of [-1, 1]) B.box(M.smooth, C.trim, F, u + s * R - (s > 0 ? 0 : 0.22), u + s * R + (s > 0 ? 0.22 : 0), F1, SPRING, -0.02, 0.07);   // jambs
    doorAt(B, F, u, F1, { w: 1.7, h: SPRING - F1 - 0.05, leaves: 2, glassDoor: true, color: C.door, depth: 0.5 });
    for (const s of [-1, 1]) {                                                     // sidelights
      const a = s < 0 ? u - R : u + 0.85, c = s < 0 ? u - 0.85 : u + R;
      glass(B, F, a + 0.05, c - 0.05, F1 + 0.9, SPRING - 0.1, -0.47, 'door');
      B.box(M.smooth, C.door, F, a, c, F1, SPRING, -0.5, -0.48, 'f');
    }
    B.box(M.smooth, C.door, F, u - R, u + R, SPRING - 0.08, SPRING, -0.5, -0.44, 'f');   // transom bar
    {
      const seg = 10, c = glassCell('door', 3), rr = (R * R + RISE * RISE) / (2 * RISE), yc = SPRING + RISE - rr;
      const a0 = Math.asin(R / rr);
      for (let k = 0; k < seg; k++) {
        const t0 = -a0 + (2 * a0 * k) / seg, t1 = -a0 + (2 * a0 * (k + 1)) / seg;
        const p0 = [u + Math.sin(t0) * rr, yc + Math.cos(t0) * rr], p1 = [u + Math.sin(t1) * rr, yc + Math.cos(t1) * rr];
        B.tri(M.glass, '#fff', F.p(u, SPRING, -0.47), F.p(p1[0], p1[1], -0.47), F.p(p0[0], p0[1], -0.47), [[(c[0] + c[2]) / 2, c[1]], [c[2], c[3]], [c[0], c[3]]]);
      }
      // the wall face behind the arch opening sides (between rectangle and arc) closed by the spandrels above
    }
    S.quad(B, F, u, SPRING + 0.05, 0.22, S.text('319', { font: '600 52px Georgia, serif', fg: '#d9b45a', h: 64, pad: 10 }), { w: -0.455 });
    B.box(M.glow, '#ffd9a0', F, u - 0.09, u + 0.09, SPRING - 0.32, SPRING - 0.12, -0.46, -0.3);       // lantern in the fanlight
    B.box(M.smooth, C.plinth, F, u - R, u + R, 0, F1, -0.5, 0, 't');                                 // recess floor
    ctx.walkable.addFlat([F.xz(u - R, -0.5), F.xz(u + R, -0.5), F.xz(u + R, 0), F.xz(u - R, 0)], F1);
    stoop(B, F, u, { y0: 0.15, top: F1, n: 7, wb: 2.6, land: P + 0.05, tread: 0.3, mat: M.smooth, color: C.plinth, rail: C.iron, ctx });

    // flat-run cornice pieces (overlapping 0.3 into the bays, like 331)
    for (const [u0, u1] of runs) {
      const a = Math.max(0, u0 - 0.3), c = Math.min(F.len, u1 + 0.3);
      sheetCornice(B, [F.xz(a), F.xz(c)], COR, LIP, null, null, { pairs: [Math.max(0, Math.round((c - a - 0.6) / 1.05))] });
    }
    // recess balconies F2..F5
    RECESS_WIN.forEach((us, ri) => {
      const r0 = BAYS[ri][1], r1 = BAYS[ri + 1][0];
      for (const y of SILLS) recessBalcony(B, F, r0, r1, y - 0.4);
    });
  }

  // ------------------------------------------------------------------ canted bays (3 facets each) to raised crowns
  BAYS.forEach(([u0, u1]) => {
    const pts = [F.xz(u0, 0), F.xz(u0 + RUN, P), F.xz(u1 - RUN, P), F.xz(u1, 0)];
    for (let k = 0; k < 3; k++) {
      const Fk = new Frame(pts[k], pts[k + 1]);
      const ops = [], m = Fk.len / 2, front = k === 1;
      const w = front ? 1.05 : 0.6;
      basementWin(B, Fk, ops, m, front ? 1.0 : 0.5);
      ops.push(win(B, Fk, m, F1S, w, F1H));
      for (const y of SILLS) ops.push(win(B, Fk, m, y, w, WH));
      frontRun(B, Fk, 0, Fk.len, ops, CROWN);
    }
    sheetCornice(B, pts, COR, BAY_LIP, F.xz(u0 - 1), F.xz(u1 + 1), { pairs: [1, 2, 1] });
    flatRoof(B, pts, CROWN, { color: C.cornice });
    B.quad(M.brick, C.brick, F, [[u1, H - 0.3, 0], [u0, H - 0.3, 0], [u0, CROWN, 0], [u1, CROWN, 0]]);   // crown back face
    collide(ctx, pts, CROWN);
  });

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
        const u = (Fe.len * (i + 0.5)) / n, ww = Math.min(0.9, Fe.len - 0.4);
        for (const y of [F1S, ...SILLS]) ops.push(windowAt(B, Fe, u, y, { w: ww, h: 1.6, style: 'dhDark', frame: C.frame, lintel: 'flat', lintelH: 0.2, trimColor: C.stone, ac: acAt(u + Fe.i, y) }));
      }
    }
    wallW(B, Fe, 0, Fe.len, 0, HR, ops, { mat: M.brick, color: C.rear });
    B.box(M.smooth, C.stone, Fe, 0, Fe.len, HR - 0.05, HR + 0.15, -0.25, 0.03, 'ftb');
  }

  // E light court floor (gap between 319 and 313-315's straight party line): dark gravel, same as 327's W court floor.
  // The W court (shared with 327) is floored by 327-huntington — not duplicated here.
  flatRoof(B, [[115.7, -139.4], [114.5, -138.7], [113.8, -140.2], [112.6, -139.6], [109.7, -145.0], [110.9, -145.7], [109.4, -148.4], [110.6, -149.0]], 0.06, { color: '#3d3b38' });

  // ------------------------------------------------------------------ roof: membrane deck, front inner parapet, roof box
  flatRoof(B, poly, H - 0.3, { color: C.roof });
  B.quad(M.brick, C.brick, F, [[F.len, H - 0.3, -0.3], [0, H - 0.3, -0.3], [0, H, -0.3], [F.len, H, -0.3]]);
  const rot = Math.atan2(-F.tz, F.tx);
  roofBox(B, 104.5, -137.0, H - 0.3, 3.6, 3.6, 2.3, { rot, color: C.bulk });                 // stair / skylight box -> 20.0
  roofBox(B, 104.5, -137.0, H + 2.0, 3.8, 3.8, 0.12, { rot, mat: M.metal, color: '#6a6c6d' });
  roofBox(B, 98.5, -138.5, H - 0.3, 1.2, 1.2, 0.8, { rot, color: '#9a968e' });               // hatch / vents
  roofBox(B, 106.0, -149.5, H - 0.3, 1.0, 1.4, 0.9, { rot, color: '#9a968e' });

  collide(ctx, poly, HR);
  label(ctx, { name: meta.name, zh: meta.zh, poly, view: F.xz(DOOR_U, 7), look: F.xz(DOOR_U, 0) });
  finish(ctx, B, '319-huntington');
}
