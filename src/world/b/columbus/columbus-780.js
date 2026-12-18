// 780 Columbus Avenue (NEU residence hall, 2002) — Columbus Ave between Cunard St and St Cyprians Pl.
// Dark red brick, cream cast-stone flared lintels / sills / sill bands, recessed brick panels framed by piers,
// a projecting copper (verdigris) bay over the arched main entrance, and a set-back copper-clad attic storey.
// Measurements: research/buildings/columbus-780/spec.md (rectified Mapillary frames + BPDA BOS-EI3Z3-FU70B-3SPNU).
import { Kit, footprintEdges } from '../../lib/facadeKit.js';
import { label } from './_kit/index.js';
import { canvasTexture, rng } from '../../../core/util.js';

export const meta = {
  name: '780 Columbus Avenue',
  zh: '哥伦布大道780号宿舍',
  region: 'columbus',
  sources: [
    'mapillary:1156530107064964', 'mapillary:1676309300775471', 'mapillary:1820791735786569', 'mapillary:1861279981557946',
    'mapillary:152870510127228', 'mapillary:327637648785976', 'mapillary:1829431901610016', 'mapillary:4058471400872181',
    'mapillary:1010059852122134', 'mapillary:1195442339819808',
    'bpda:BOS-EI3Z3-FU70B-3SPNU', 'bpda:ortho-2023',
  ],
};
export const replaces = ['r15644103'];

const POLY = [[203.6, 344.8], [218.0, 334.2], [208.4, 321.1], [178.2, 343.2], [187.8, 356.3]];
const C = {
  brick: '#925a4e', trim: '#d8cfb8', frame: '#ddd6c3', glass: '#52627a', copper: '#5e958a',
  green: '#2c3d3a', roof: '#7e7e7b', mech: '#a2a39f',
};
const BRICK_TOP = 19.4, ROOF = 22.0, ATTIC_IN = 0.5;
const PANEL_Y0 = 5.75, PANEL_Y1 = 18.4, PANEL_D = 0.1;
// window rows (sill, head) above grade: ground floor, 2nd, 3rd, 4th; attic row
const ROWS = [[3.0, 5.3], [7.5, 9.83], [11.33, 13.5], [15.17, 17.3]];
const ATTIC_ROW = [19.85, 21.4];
const BASEMENT = [0.35, 1.2];

const range = (a, step, n) => Array.from({ length: n }, (_, k) => +(a + step * k).toFixed(3));

// Per facade (u = metres from end a, the LEFT end seen from outside). Matched to footprint edges by outward azimuth.
const FACADES = {
  columbus: { az: 323.8,
    upper: [...range(1.0, 1.86, 6), ...range(23.5, 2.0, 6)], upperW: 1.25,
    narrow: [12.17, 21.1], narrowW: 0.6,
    ground: [...range(1.6, 2.0, 5), ...range(23.5, 2.0, 6)], groundW: 1.25,
    basement: [...range(1.6, 2.0, 5), ...range(23.5, 2.0, 6)],
    panels: [[0.3, 11.0], [22.2, 34.4]],
    bay: { u0: 13.17, u1: 20.0, y0: 7.0, out: 0.3, wins: [[14.0, 16.17], [17.0, 19.27]] },
    arch: { u0: 13.0, u1: 20.0 },
    plaque: [21.1, 3.3], louvres: true,
  },
  cunard: { az: 53.8,
    upper: [1.7, 3.4, 5.6, 7.9, 10.4, 12.4], upperW: 1.2,
    ground: [[0.65, 0.7], [1.9, 0.6], [10.45, 0.7], [12.25, 1.25]],
    basement: [1.9, 10.45, 12.25],
    door: [0.65, 0.8, 2.4],
    panels: [[0.8, 13.2]],
    green: { u0: 3.6, u1: 9.0, wins: [[4.0, 6.2], [6.4, 8.6]], kind: 'panel' },
  },
  stcyprian: { az: 233.8,
    upper: [2.5, 4.67, 6.83, 9.0, 11.33, 13.67], upperW: 1.2,
    ground: [[2.07, 1.2], [4.27, 1.2], [11.0, 1.2], [13.17, 1.2]],
    basement: [2.07, 4.27, 11.0, 13.17],
    panels: [[1.5, 14.8]],
    green: { u0: 6.2, u1: 9.0, wins: [[6.35, 7.55], [7.65, 8.85]], kind: 'door' },
  },
  rear: { az: 143.8 },
};

export async function build(ctx) {
  const THREE = ctx.THREE;
  const kit = new Kit(ctx, { seed: 'columbus-780' });
  const B = {
    wall: kit.bucket('wall', C.brick, 'brick'),
    trim: kit.bucket('trim', C.trim, 'limestone'),
    frame: kit.bucket('frame', C.frame),
    green: kit.bucket('frame', C.green),
    copper: kit.bucket('wall', C.copper, 'metal'),
    roof: kit.bucket('roof', C.roof),
    mech: kit.bucket('wall', C.mech, 'metal'),
    glassLit: kit.bucket('glassLit', C.glass),
  };
  const WIN = { type: 'punched', recess: 0.16, frame: C.frame, glass: C.glass, mullions: { v: 0, h: 1 }, sill_depth: 0.07, lintel: false };
  const shift = (F, a, b, w) => kit.frame([a[0] + F.n[0] * w, a[1] + F.n[1] * w], [b[0] + F.n[0] * w, b[1] + F.n[1] * w]);
  const N = (F) => [F.n[0], 0, F.n[1]];

  // flared cast-stone lintel (trapezoid prism), bottom at y
  function lintel(F, ua, ub, y, h = 0.36, d = 0.05, flare = 0.1) {
    const b0 = ua - 0.08, b1 = ub + 0.08, t0 = b0 - flare, t1 = b1 + flare, bk = B.trim, n = N(F);
    const P = (u, yy, w) => F.L(u, yy, w);
    bk.tri(P(b0, y, d), P(b1, y, d), P(t1, y + h, d), n, [b0, y], [b1, y], [t1, y + h]);
    bk.tri(P(b0, y, d), P(t1, y + h, d), P(t0, y + h, d), n, [b0, y], [t1, y + h], [t0, y + h]);
    kit.quad(F, bk, 'u', t0, t1, y, y + h, 0, d);
    kit.quad(F, bk, 'd', b0, b1, y, y + h, 0, d);
    const sl = (u0, u1, sgn) => { // slanted end faces
      const nn = [F.t[0] * sgn, 0, F.t[1] * sgn];
      bk.tri(P(u0, y, 0), P(u0, y, d), P(u1, y + h, d), nn, [0, y], [d, y], [d, y + h]);
      bk.tri(P(u0, y, 0), P(u1, y + h, d), P(u1, y + h, 0), nn, [0, y], [d, y + h], [0, y + h]);
    };
    sl(b0, t0, -1); sl(b1, t1, 1);
  }
  const win = (F, cx, w, [s, h], o = {}) => [cx - w / 2, cx + w / 2, s, h, { ...WIN, ...o }];
  const putWin = (F, hole, withLintel = true) => {
    kit.window(F, hole, B.trim, B.wall, kit.R() < 0.4);
    if (withLintel) lintel(F, hole[0], hole[1], hole[3]);
  };
  const band = (F, u0, u1, y, h = 0.14, d = 0.05) => kit.fbox(F, B.trim, u0, u1, y - h, y, 0, d, 'nudlr');

  // ---------------------------------------------------------------- street facades
  const edges = footprintEdges(POLY);
  const byAz = (az) => edges.reduce((best, e) => (Math.abs(((e.az - az + 540) % 360) - 180) < Math.abs(((best.az - az + 540) % 360) - 180) ? e : best));

  for (const [key, S] of Object.entries(FACADES)) {
    const e = byAz(S.az), F = kit.frame(e.a, e.b), L = F.len;
    if (key === 'rear') { // party wall to the Cunard St / St Cyprians Pl rowhouses (≈17.5 m): plain brick
      kit.quad(F, B.wall, 'n', 0, L, 0, BRICK_TOP, 0, 0);
      kit.fbox(F, B.trim, -0.05, L + 0.05, BRICK_TOP, BRICK_TOP + 0.14, -0.35, 0.05, 'nud');
      continue;
    }
    const lowHoles = [], midHoles = [];
    // basement windows (dark lights at grade) with cast-stone lintel
    for (const u of S.basement || []) lowHoles.push(['base', u - 0.55, u + 0.55, BASEMENT[0], BASEMENT[1]]);
    // ground floor windows
    for (const g of S.ground || []) {
      const [u, w] = Array.isArray(g) ? g : [g, S.groundW];
      lowHoles.push(['win', ...win(F, u, w, ROWS[0])]);
    }
    if (S.door) lowHoles.push(['door', S.door[0] - S.door[1] / 2, S.door[0] + S.door[1] / 2, 0, S.door[2]]);
    if (S.green) lowHoles.push(['green', S.green.u0, S.green.u1, 0, 5.3]);
    if (S.arch) lowHoles.push(['arch', S.arch.u0, S.arch.u1, 0, PANEL_Y0]);
    for (let r = 1; r < 4; r++) {
      for (const u of S.upper) midHoles.push(win(F, u, S.upperW, ROWS[r]));
      for (const u of S.narrow || []) midHoles.push(win(F, u, S.narrowW, ROWS[r], { mullions: { v: 0, h: 1 } }));
    }
    // --- zone 1: grade .. PANEL_Y0 (flush wall)
    kit.wallWithHoles(F, B.wall, 0, L, 0, PANEL_Y0, lowHoles.map((h) => (h[0] === 'win' ? h.slice(1) : [h[1], h[2], h[3], h[4]])));
    for (const h of lowHoles) {
      if (h[0] === 'win') { putWin(F, h.slice(1)); continue; }
      if (h[0] === 'base') {
        const [, ua, ub, ya, yb] = h;
        if (S.louvres) { // Columbus Ave basement lights carry white louvred grilles
          recessBox(F, ua, ub, ya, yb, 0.12, B.trim);
          for (let y = ya + 0.12; y < yb - 0.05; y += 0.14) kit.fbox(F, B.frame, ua, ub, y - 0.02, y + 0.02, -0.12, -0.07, 'nu');
        } else {
          recessBox(F, ua, ub, ya, yb, 0.12, B.green);
          kit.fbox(F, B.green, (ua + ub) / 2 - 0.03, (ua + ub) / 2 + 0.03, ya, yb, -0.12, -0.08, 'nlr');
        }
        kit.fbox(F, B.trim, ua - 0.12, ub + 0.12, yb, yb + 0.26, 0, 0.05, 'nudlr');
        kit.fbox(F, B.trim, ua - 0.05, ub + 0.05, ya - 0.06, ya, -0.12, 0.04, 'nu');
      }
      if (h[0] === 'door') { const [, ua, ub, ya, yb] = h; recessBox(F, ua, ub, ya, yb, 0.2, B.green); }
      if (h[0] === 'green') greenBay(F, S.green);
      if (h[0] === 'arch') archEntrance(F, S.arch);
    }
    // ground-floor sill band
    sillBand(F, L, ROWS[0][0], S, true);
    // --- zone 2: recessed brick panels between piers
    const cuts = [0, ...S.panels.flat(), L];
    for (let i = 0; i < cuts.length - 1; i++) {
      const u0 = cuts[i], u1 = cuts[i + 1], isPanel = i % 2 === 1;
      if (u1 - u0 < 0.01) continue;
      const Fz = isPanel ? shift(F, e.a, e.b, -PANEL_D) : F;
      const hs = midHoles.filter((h) => h[0] >= u0 - 0.01 && h[1] <= u1 + 0.01);
      kit.wallWithHoles(Fz, B.wall, u0, u1, PANEL_Y0, PANEL_Y1, hs.map((h) => h.slice(0, 4)));
      for (const h of hs) putWin(Fz, h);
      if (isPanel) { // panel reveals: jambs, sill ledge, head soffit
        kit.quad(F, B.wall, 'r', u0 - 0.001, u0, PANEL_Y0, PANEL_Y1, -PANEL_D, 0);
        kit.quad(F, B.wall, 'l', u1, u1 + 0.001, PANEL_Y0, PANEL_Y1, -PANEL_D, 0);
        kit.quad(F, B.wall, 'u', u0, u1, PANEL_Y0 - 0.001, PANEL_Y0, -PANEL_D, 0);
        kit.quad(F, B.wall, 'd', u0, u1, PANEL_Y1, PANEL_Y1 + 0.001, -PANEL_D, 0);
      }
      for (let r = 1; r < 4; r++) {
        const segs = S.bay && isPanel === false && S.bay.u0 > u0 && S.bay.u1 < u1 ? [[u0, S.bay.u0], [S.bay.u1, u1]] : [[u0, u1]];
        for (const [a0, a1] of segs) band(Fz, a0 + (isPanel ? 0 : 0), a1, ROWS[r][0] - 0.0, 0.14, 0.05);
      }
    }
    // --- zone 3: frieze above the panels, parapet coping
    kit.quad(F, B.wall, 'n', 0, L, PANEL_Y1, BRICK_TOP, 0, 0);
    kit.fbox(F, B.trim, -0.05, L + 0.05, BRICK_TOP, BRICK_TOP + 0.14, -0.35, 0.05, 'nud');
    kit.fbox(F, B.wall, 0, L, PANEL_Y1 + 0.55, PANEL_Y1 + 0.65, 0, 0.04, 'nud'); // corbel course
    if (S.bay) copperBay(F, e, S.bay);
    if (S.plaque) kit.fbox(F, B.trim, S.plaque[0] - 0.3, S.plaque[0] + 0.3, S.plaque[1] - 0.2, S.plaque[1] + 0.2, 0, 0.03, 'nudlr');
  }

  function sillBand(F, L, y, S) {
    // continuous cast-stone band under the ground-floor windows, interrupted by the green bays / arch
    const gaps = [];
    if (S.green) gaps.push([S.green.u0 - 0.15, S.green.u1 + 0.15]);
    if (S.arch) gaps.push([S.arch.u0 - 0.4, S.arch.u1 + 0.4]);
    if (S.door) gaps.push([S.door[0] - S.door[1] / 2, S.door[0] + S.door[1] / 2]);
    gaps.sort((p, q) => p[0] - q[0]);
    let u = 0;
    for (const [g0, g1] of gaps) { if (g0 > u) band(F, u, g0, y - 0.0); u = Math.max(u, g1); }
    if (u < L) band(F, u, L, y);
  }

  function recessBox(F, ua, ub, ya, yb, r, bk) {
    kit.quad(F, B.wall, 'r', ua - 0.001, ua, ya, yb, -r, 0);
    kit.quad(F, B.wall, 'l', ub, ub + 0.001, ya, yb, -r, 0);
    kit.quad(F, B.wall, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    if (ya > 0.01) kit.quad(F, B.wall, 'u', ua, ub, ya - 0.001, ya, -r, 0);
    kit.quad(F, bk, 'n', ua, ub, ya, yb, -r, -r);
  }

  // dark-green metal-panel bay over basement + ground floor (Cunard St) / green double door with transom (St Cyprians)
  function greenBay(F, G) {
    const r = 0.18;
    recessBox(F, G.u0, G.u1, 0, 5.3, r, B.green);
    for (const [a, b] of G.wins) {
      const y0 = G.kind === 'door' ? 2.75 : 3.05, y1 = 5.05;
      kit.quad(F, B.glassLit, 'n', a, b, y0, y1, -r + 0.02, -r + 0.02);
      const fw = 0.07, fd = -r + 0.07;
      kit.fbox(F, B.frame, a, b, y0, y0 + fw, -r, fd, 'nu');
      kit.fbox(F, B.frame, a, b, y1 - fw, y1, -r, fd, 'nd');
      kit.fbox(F, B.frame, a, a + fw, y0, y1, -r, fd, 'nr');
      kit.fbox(F, B.frame, b - fw, b, y0, y1, -r, fd, 'nl');
      kit.fbox(F, B.frame, (a + b) / 2 - 0.03, (a + b) / 2 + 0.03, y0, y1, -r, fd, 'nlr');
      kit.fbox(F, B.frame, a, b, (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, -r, fd, 'nud');
      if (G.kind === 'door') { // glazed upper door leaf
        kit.quad(F, B.glassLit, 'n', a + 0.15, b - 0.15, 1.2, 2.4, -r + 0.02, -r + 0.02);
      } else { // basement lights in the panel
        kit.quad(F, B.glassLit, 'n', a + 0.1, b - 0.1, BASEMENT[0], BASEMENT[1], -r + 0.015, -r + 0.015);
      }
    }
    // vertical standing seams of the metal panel
    for (let u = G.u0 + 0.6; u < G.u1 - 0.3; u += 0.6) kit.fbox(F, B.green, u - 0.02, u + 0.02, 0, 5.3, -r, -r + 0.03, 'nlr');
    // stepped cast-stone lintel
    kit.fbox(F, B.trim, G.u0 - 0.3, G.u1 + 0.3, 5.3, 5.72, 0, 0.06, 'nudlr');
    const m = (G.u0 + G.u1) / 2, hw = (G.u1 - G.u0) * 0.22;
    kit.fbox(F, B.trim, m - hw, m + hw, 5.72, 5.95, 0, 0.06, 'nulr');
    kit.fbox(F, B.trim, G.u0 - 0.3, G.u0 + 0.35, 5.72, 5.9, 0, 0.06, 'nulr');
    kit.fbox(F, B.trim, G.u1 - 0.35, G.u1 + 0.3, 5.72, 5.9, 0, 0.06, 'nulr');
  }

  // arched main entrance on Columbus Ave: segmental cast-stone arch, green storefront with arched transom
  function archEntrance(F, A) {
    const cx = (A.u0 + A.u1) / 2, yc = -2.0, rIn = 7.55, rOut = 8.0, r = 0.28, n = N(F);
    const yArc = (u, rr) => yc + Math.sqrt(Math.max(0, rr * rr - (u - cx) * (u - cx)));
    const a0 = Math.acos((A.u1 - cx) / rIn), a1 = Math.PI - a0, seg = 14;
    const yTop = yArc(A.u0, rIn); // 4.69 springing at the jambs
    // jambs
    kit.quad(F, B.wall, 'r', A.u0 - 0.001, A.u0, 0, yTop, -r, 0);
    kit.quad(F, B.wall, 'l', A.u1, A.u1 + 0.001, 0, yTop, -r, 0);
    const P = (ang, rr, w) => F.L(cx + Math.cos(ang) * rr, yc + Math.sin(ang) * rr, w);
    for (let k = 0; k < seg; k++) {
      const p = a0 + ((a1 - a0) * k) / seg, q = a0 + ((a1 - a0) * (k + 1)) / seg;
      // wall above the arch opening, from intrados up to PANEL_Y0
      const uP = cx + Math.cos(p) * rIn, uQ = cx + Math.cos(q) * rIn;
      B.wall.tri(P(p, rIn, 0), F.L(uP, PANEL_Y0, 0), F.L(uQ, PANEL_Y0, 0), n, [uP, 0], [uP, PANEL_Y0], [uQ, PANEL_Y0]);
      B.wall.tri(P(p, rIn, 0), F.L(uQ, PANEL_Y0, 0), P(q, rIn, 0), n, [uP, 0], [uQ, PANEL_Y0], [uQ, 0]);
      // soffit of the arch (faces down/in)
      const mid = (p + q) / 2, sn = [-Math.cos(mid) * F.t[0], -Math.sin(mid), -Math.cos(mid) * F.t[1]];
      B.trim.tri(P(p, rIn, 0.08), P(q, rIn, 0.08), P(q, rIn, -r), sn, [0, 0], [1, 0], [1, 1]);
      B.trim.tri(P(p, rIn, 0.08), P(q, rIn, -r), P(p, rIn, -r), sn, [0, 0], [1, 1], [0, 1]);
      // cast-stone arch ring (proud 0.08)
      B.trim.tri(P(p, rIn, 0.08), P(p, rOut, 0.08), P(q, rOut, 0.08), n, [0, 0], [0, 1], [1, 1]);
      B.trim.tri(P(p, rIn, 0.08), P(q, rOut, 0.08), P(q, rIn, 0.08), n, [0, 0], [1, 1], [1, 0]);
      const on = [Math.cos(mid) * F.t[0], Math.sin(mid), Math.cos(mid) * F.t[1]];
      B.trim.tri(P(p, rOut, 0), P(q, rOut, 0), P(q, rOut, 0.08), on, [0, 0], [1, 0], [1, 1]);
      B.trim.tri(P(p, rOut, 0), P(q, rOut, 0.08), P(p, rOut, 0.08), on, [0, 0], [1, 1], [0, 1]);
      // arched transom glass fan
      const c = F.L(cx, 3.25, -r);
      B.glassLit.tri(c, P(p, rIn, -r), P(q, rIn, -r), n, [0, 0], [0, 0], [0, 0]);
    }
    // transom: rectangle below the fan
    const tri0 = F.L(A.u0, yTop, -r), tri1 = F.L(A.u1, yTop, -r), c = F.L(cx, 3.25, -r);
    B.glassLit.tri(F.L(A.u0, 3.25, -r), F.L(A.u1, 3.25, -r), tri1, n, [0, 0], [0, 0], [0, 0]);
    B.glassLit.tri(F.L(A.u0, 3.25, -r), tri1, tri0, n, [0, 0], [0, 0], [0, 0]);
    void c;
    // storefront below: white roll-down grille (left), green posts, glazed double door (right)
    kit.quad(F, B.trim, 'n', A.u0, 16.1, 0, 3.0, -r - 0.02, -r - 0.02);
    for (let y = 0.25; y < 3.0; y += 0.25) kit.fbox(F, B.frame, A.u0, 16.1, y - 0.015, y + 0.015, -r - 0.02, -r + 0.0, 'nu');
    kit.quad(F, B.glassLit, 'n', 16.45, A.u1, 0, 3.0, -r - 0.02, -r - 0.02);
    const g = B.green, fd = -r + 0.08;
    for (const [u0, u1] of [[A.u0, A.u0 + 0.2], [16.1, 16.45], [A.u1 - 0.2, A.u1], [18.15, 18.25]]) kit.fbox(F, g, u0, u1, 0, 3.25, -r, fd, 'nlr');
    kit.fbox(F, g, A.u0, A.u1, 3.0, 3.3, -r, fd, 'nud');
    kit.fbox(F, g, 16.45, A.u1, 2.25, 2.33, -r, fd, 'nud');
    kit.fbox(F, g, 16.45, A.u1, 0.0, 0.25, -r, fd, 'nu');
    for (const u of [14.2, 15.35, cx, 17.65, 18.8]) {
      const top = yArc(u, rIn) - 0.02, wd = u === cx ? 0.12 : 0.06;
      kit.fbox(F, g, u - wd / 2, u + wd / 2, 3.3, top, -r, fd, 'nlr');
    }
    kit.fbox(F, g, A.u0, A.u1, 4.15, 4.21, -r, fd, 'nud');
    // canopy-less; door threshold
    kit.fbox(F, B.trim, A.u0, A.u1, 0, 0.16, -r, 0.35, 'nu');
  }

  // projecting copper bay (2 windows wide) from above the arch to the roof, continuous with the attic
  function copperBay(F, e, Bay) {
    const Fo = shift(F, e.a, e.b, Bay.out), cu = B.copper;
    const holes = [];
    for (const row of [...ROWS.slice(1), ATTIC_ROW]) for (const [a, b] of Bay.wins) holes.push([a, b, row[0], row[1], { ...WIN, recess: 0.14, mullions: { v: 1, h: row === ATTIC_ROW ? 0 : 1 }, sill_depth: 0.04 }]);
    kit.wallWithHoles(Fo, cu, Bay.u0, Bay.u1, Bay.y0, ROOF, holes.map((h) => h.slice(0, 4)));
    for (const h of holes) kit.window(Fo, h, cu, cu, kit.R() < 0.45);
    kit.quad(F, cu, 'l', Bay.u0 - 0.001, Bay.u0, Bay.y0, ROOF, -ATTIC_IN, Bay.out);
    kit.quad(F, cu, 'r', Bay.u1, Bay.u1 + 0.001, Bay.y0, ROOF, -ATTIC_IN, Bay.out);
    kit.quad(F, cu, 'd', Bay.u0, Bay.u1, Bay.y0, Bay.y0 + 0.001, 0, Bay.out);
    kit.quad(F, B.roof, 'u', Bay.u0, Bay.u1, ROOF - 0.001, ROOF + 0.005, -ATTIC_IN, Bay.out);
    // horizontal seam ribs / spandrel bands of the copper cladding
    for (const y of [Bay.y0 + 0.12, 10.58, 14.33, 18.5, ROOF - 0.12]) kit.fbox(Fo, cu, Bay.u0 - 0.02, Bay.u1 + 0.02, y - 0.09, y + 0.09, 0, 0.05, 'nudlr');
    for (const [a, b] of Bay.wins) for (const row of ROWS.slice(1)) kit.fbox(Fo, cu, a - 0.1, b + 0.1, row[0] - 0.4, row[0] - 0.32, 0, 0.03, 'nud');
  }

  // ---------------------------------------------------------------- set-back copper attic (19.4 .. 22.0)
  const att = insetQuad(edges.map((e) => [e.a, e.b]), ATTIC_IN);
  const attEdges = footprintEdges(att);
  for (const [key, S] of Object.entries(FACADES)) {
    const e = byAz(S.az), ea = attEdges.reduce((best, x) => (Math.abs(((x.az - S.az + 540) % 360) - 180) < Math.abs(((best.az - S.az + 540) % 360) - 180) ? x : best));
    const F = kit.frame(ea.a, ea.b), L = F.len;
    const holes = [];
    if (key !== 'rear') for (const u of [...S.upper, ...(S.narrow || [])]) {
      const ua = u - ATTIC_IN, w = (S.narrow || []).includes(u) ? 0.6 : 1.05;
      if (S.bay && ua + ATTIC_IN > S.bay.u0 - 0.6 && ua + ATTIC_IN < S.bay.u1 + 0.6) continue;
      if (ua - w / 2 < 0.2 || ua + w / 2 > L - 0.2) continue;
      holes.push([ua - w / 2, ua + w / 2, ATTIC_ROW[0], ATTIC_ROW[1], { ...WIN, recess: 0.1, mullions: { v: 0, h: 0 }, sill_depth: 0.03 }]);
    }
    kit.wallWithHoles(F, B.copper, 0, L, BRICK_TOP, ROOF, holes.map((h) => h.slice(0, 4)));
    for (const h of holes) kit.window(F, h, B.copper, B.copper, kit.R() < 0.4);
    kit.fbox(F, B.copper, -0.06, L + 0.06, ROOF - 0.22, ROOF, 0, 0.06, 'nud'); // cap flashing
    void e;
  }
  // roofs: low ring at the brick parapet, main roof on the attic
  flatPoly(POLY, BRICK_TOP + 0.02, [att]);
  flatPoly(att, ROOF, []);
  // rooftop mechanical units / stair-elevator penthouse (BPDA 23.5 m prints)
  const MECH = [
    [[192.8, 337.3], [194.4, 336.1], [195.9, 338.1], [194.3, 339.3]],
    [[193.4, 344.9], [196.1, 343.0], [197.1, 344.4], [194.4, 346.3]],
    [[194.0, 348.0], [197.6, 345.5], [198.5, 346.8], [194.9, 349.3]],
    [[197.9, 342.7], [200.0, 341.3], [201.8, 344.0], [199.7, 345.5]],
    [[210.8, 336.1], [216.0, 332.2], [217.8, 334.6], [212.5, 338.4]],
  ];
  MECH.forEach((q, i) => prismPoly(q, ROOF, i === 4 ? 23.5 : 23.4, B.mech));

  const meshes = kit.flush();
  // weathered verdigris: swap the flat kit copper for a private textured copy (same mesh -> no extra draw call)
  const cuMesh = meshes.find((m) => m.material.name === `wall|${C.copper}|metal`);
  if (cuMesh) cuMesh.material = verdigrisMaterial(THREE);
  ctx.colliders.addPolygon(POLY, 0, ROOF);

  label(ctx, {
    name: '780 Columbus Avenue', osmName: '780 Columbus Avenue', zh: meta.zh, poly: POLY, kind: 'landmark',
    teleport: { x: 180.3, z: 315.5, yaw: Math.atan2(-(199 - 180.3), -(340 - 315.5)) },
  });

  // ---------------------------------------------------------------- helpers
  function flatPoly(ring, y, holes) {
    const toV = (r) => r.map(([x, z]) => new THREE.Vector2(x, -z));
    const shape = new THREE.Shape(toV(ring));
    for (const h of holes) shape.holes.push(new THREE.Path(toV(h)));
    const g = new THREE.ShapeGeometry(shape);
    const pos = g.attributes.position, idx = g.index.array;
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [pos.getX(i), y, -pos.getY(i)]);
      B.roof.tri(v[0], v[1], v[2], [0, 1, 0], [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]]);
    }
    g.dispose();
  }
  function prismPoly(q, y0, y1, bk) {
    const cxz = q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0]);
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length];
      const mx = (a[0] + b[0]) / 2 - cxz[0], mz = (a[1] + b[1]) / 2 - cxz[1];
      let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
      if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
      const n = [nx, 0, nz], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      bk.tri([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], n, [0, y0], [L, y0], [L, y1]);
      bk.tri([a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], n, [0, y0], [L, y1], [0, y1]);
    }
    bk.tri([q[0][0], y1, q[0][1]], [q[1][0], y1, q[1][1]], [q[2][0], y1, q[2][1]], [0, 1, 0], [0, 0], [1, 0], [1, 1]);
    bk.tri([q[0][0], y1, q[0][1]], [q[2][0], y1, q[2][1]], [q[3][0], y1, q[3][1]], [0, 1, 0], [0, 0], [1, 1], [0, 1]);
  }
}

// inset a convex ring given as edges [[a,b],...] (outward normal on the right of a->b as in footprintEdges)
function insetQuad(E, d) {
  const lines = E.map(([a, b]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]];
    return { p: [a[0] - n[0] * d, a[1] - n[1] * d], t };
  });
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const A = lines[(i - 1 + lines.length) % lines.length], Bq = lines[i];
    const den = A.t[0] * Bq.t[1] - A.t[1] * Bq.t[0];
    const s = ((Bq.p[0] - A.p[0]) * Bq.t[1] - (Bq.p[1] - A.p[1]) * Bq.t[0]) / den;
    out.push([A.p[0] + A.t[0] * s, A.p[1] + A.t[1] * s]);
  }
  return out;
}

// verdigris copper cladding: canvas texture (1 tile = 4 m x 8 m), pale run-off streaks, patches, panel seams
function verdigrisMaterial(THREE) {
  const map = canvasTexture(256, 512, (g, w, h) => {
    const R = rng(780);
    g.fillStyle = '#5e958a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { // mottled patches, pale and dark
      const x = R() * w, y = R() * h, r = 6 + R() * 26, pale = R() < 0.6;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, pale ? 'rgba(170,214,200,0.45)' : 'rgba(40,92,84,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 70; i++) { // vertical run-off streaks
      const x = R() * w, y = R() * h * 0.6, len = 60 + R() * 260, wd = 1 + R() * 4;
      const gr = g.createLinearGradient(0, y, 0, y + len);
      const c = R() < 0.7 ? '190,226,214' : '52,104,96';
      gr.addColorStop(0, `rgba(${c},0.5)`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x, y, wd, len);
    }
    g.fillStyle = 'rgba(30,60,55,0.35)'; // standing seams every 0.5 m, horizontal joints every 2 m
    for (let x = 0; x < w; x += w / 8) g.fillRect(x, 0, 1.5, h);
    for (let y = 0; y < h; y += h / 4) g.fillRect(0, y, w, 1.5);
  }, { repeat: [0.25, 0.125] });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0.15, name: 'columbus-780:verdigris' });
}
