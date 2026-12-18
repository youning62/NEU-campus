// Site: Huntington forecourt (portico terrace, steps, ramps, urn pedestals, granite curbs around the OSM lawns,
// hedges), the Calderwood Courtyard garden, Fenway lawn sculptures ("Night" and "Day", Antonio Lopez Garcia).
// The forecourt pavement, drive and lawns themselves are drawn by the ground module (OSM areas); we only add
// raised/stone elements on top. Layout measured on the BPDA 2023 orthophoto rotated into the MFA frame.
import { W, V3, blk, flatL, quadL, dirL, WP, L } from './frame.js';
import { DIM } from './lowell.js';
import { ellip } from './statue.js';

const G = 'mfaGranite', GS = 'mfaGraniteSmooth', BZ = 'bronze';

export function buildSite(B, ctx, walk) {
  const D = DIM, yF = D.floor;
  // ---------------------------------------------------- portico terrace (landing at y 1.45)
  const T = { a0: -15.4, a1: 15.4, d0: D.cpInD, d1: 15.0 };
  const stA = 10.0, nst = 9, rise = (yF - 0.2) / nst, tread = 0.4;
  // landing slab between the ramps
  blk(B, 'paving', -12.4, 12.4, D.cpOutD, T.d1, 0, yF, { bottom: false });
  walk.flat([[-12.4, D.cpOutD], [12.4, D.cpOutD], [12.4, T.d1], [-12.4, T.d1]], yF);
  // steps down to the drive
  for (let k = 0; k < nst; k++) {
    const d0 = T.d1 + k * tread, y = yF - rise * (k + 1);
    blk(B, GS, -stA, stA, d0, d0 + tread, 0, y, { bottom: false });
    walk.flat([[-stA, d0], [stA, d0], [stA, d0 + tread], [-stA, d0 + tread]], y);
  }
  // bronze handrails on the steps (3)
  for (const a of [-6.5, 0, 6.5]) {
    const p0 = V3(a, T.d1 + 0.1, yF + 0.9), p1 = V3(a, T.d1 + nst * tread, 0.2 + 0.9);
    const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const dv = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l, (p1[2] - p0[2]) / l], side = dirL(1, 0);
    const up = [dv[1] * side[2] - dv[2] * side[1], dv[2] * side[0] - dv[0] * side[2], dv[0] * side[1] - dv[1] * side[0]];
    B.boxAxes(BZ, c, dv, up, side, l / 2, 0.03, 0.03);
    for (const f of [0.1, 0.9]) { const q = [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, p0[2] + (p1[2] - p0[2]) * f]; B.box(BZ, q[0], q[2], 0.05, 0.05, q[1] - 0.9, q[1], 0); }
  }
  // urn pedestals at the front corners of the steps, with bronze tazza urns
  for (const s of [-1, 1]) {
    const a0 = s * stA, a1 = s * (stA + 2.4), d0 = T.d1 - 0.2, d1 = T.d1 + 2.4;
    const A0 = Math.min(a0, a1), A1 = Math.max(a0, a1);
    blk(B, GS, A0 - 0.1, A1 + 0.1, d0 - 0.1, d1 + 0.1, 0, 0.5, { bottom: false });
    blk(B, G, A0, A1, d0, d1, 0.5, 2.3, { bottom: false });
    blk(B, GS, A0 - 0.12, A1 + 0.12, d0 - 0.12, d1 + 0.12, 2.3, 2.55, { bottom: false });
    const [x, z] = W((A0 + A1) / 2, (d0 + d1) / 2);
    B.lathe(BZ, x, z, [[0.45, 2.55], [0.3, 2.75], [0.18, 2.95], [0.25, 3.1], [0.75, 3.3], [0.95, 3.6], [0.9, 3.7], [0.3, 3.68]], 16);
    B.lathe('lawn', x, z, [[0.85, 3.62], [0.6, 3.9], [0.1, 4.0]], 10);
    ctx.colliders.addPolygon(WP([[A0, d0], [A1, d0], [A1, d1], [A0, d1]]), 0, 3.6);
  }
  // side ramps (a ±12.4..15.4) descending from the landing to the drive, with parapet walls
  for (const s of [-1, 1]) {
    const r0 = s * 12.4, r1 = s * 15.4, A0 = Math.min(r0, r1), A1 = Math.max(r0, r1);
    const dTop = D.cpOutD + 1.5, dBot = T.d1 + nst * tread;
    const yAt = (dd) => dd <= dTop ? yF : yF - (yF - 0.2) * Math.min(1, (dd - dTop) / (dBot - dTop));
    blk(B, 'paving', A0, A1, D.cpOutD, dTop, 0, yF, { bottom: false });
    quadL(B, 'paving', [[A0, dTop, yF], [A1, dTop, yF], [A1, dBot, 0.2], [A0, dBot, 0.2]], [0, 1, 0], [[0, 0], [3, 0], [3, 12], [0, 12]]);
    walk.fn([[A0, D.cpOutD], [A1, D.cpOutD], [A1, dBot], [A0, dBot]], (x, z) => yAt(L(x, z)[1]));
    // ramp side wall (outer, with parapet) and inner face toward the steps/pedestal
    const ao = s < 0 ? A0 - 0.45 : A1, ai = s < 0 ? A1 : A0 - 0.45;
    slopedWall(B, GS, ao, ao + 0.45, D.cpOutD, dTop, dBot, yF + 1.0, 0.2 + 0.95);
    ctx.colliders.addPolygon(WP([[ao, D.cpOutD], [ao + 0.45, D.cpOutD], [ao + 0.45, dBot], [ao, dBot]]), 0, yF + 1.0);
    // inner retaining wall below the ramp edge (between ramp and steps): solid block
    const wv = [[ai, dTop], [ai + 0.45, dTop], [ai + 0.45, T.d1 - 0.2], [ai, T.d1 - 0.2]];
    void wv;
    // ramp handrail (bronze)
    const hA = s < 0 ? A1 - 0.15 : A0 + 0.15;
    const p0 = V3(hA, dTop, yF + 0.9), p1 = V3(hA, dBot, 0.2 + 0.9);
    const c = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
    const dv = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l, (p1[2] - p0[2]) / l], side = dirL(1, 0);
    const up = [dv[1] * side[2] - dv[2] * side[1], dv[2] * side[0] - dv[0] * side[2], dv[0] * side[1] - dv[1] * side[0]];
    B.boxAxes(BZ, c, dv, up, side, l / 2, 0.03, 0.03);
    for (let f = 0; f <= 1.001; f += 0.25) { const q = [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, p0[2] + (p1[2] - p0[2]) * f]; B.box(BZ, q[0], q[2], 0.05, 0.05, q[1] - 0.9, q[1], 0); }
  }
  // terrace side faces toward the lawns are covered by the ramp walls; front of landing behind pedestals
  // ---------------------------------------------------- granite curbs around the OSM lawns + hedges
  const lawns = ctx.data.areas.filter((ar) => ar.k === 'landuse=grass' && ar.p.some(([x, z]) => { const [a, d] = L(x, z); return a > -110 && a < 110 && d > -5 && d < 56; }));
  for (const ar of lawns) {
    const pts = ar.p.map(([x, z]) => L(x, z));
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < 0.3) continue;
      // skip edges running along building walls
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (onBuilding(mid)) continue;
      const [xa, za] = W(p[0], p[1]), [xb, zb] = W(q[0], q[1]);
      const cx = (xa + xb) / 2, cz = (za + zb) / 2, rot = Math.atan2(-(zb - za), xb - xa);
      B.box(GS, cx, cz, len + 0.15, 0.22, 0.0, 0.36, rot, { bottom: false });
    }
  }
  // forecourt granite paving (plaza + drive are one paved surface in reality) and the oval statue lawn
  {
    const oval = ctx.data.areas.find((ar) => {
      if (ar.k !== 'landuse=grass' || ar.p.length < 4) return false;
      let sa = 0, sd = 0; for (const [x, z] of ar.p) { const [a, d] = L(x, z); sa += a; sd += d; }
      sa /= ar.p.length; sd /= ar.p.length;
      return Math.abs(sa) < 6 && sd > 38 && sd < 49;
    });
    const plaza = [[-29.3, 53.0], [-29.3, 20.6], [-14.1, 20.1], [-14.8, 3.3], [14.2, 2.6], [14.3, 19.6], [29.4, 19.6], [29.9, 53.0]];
    if (oval) {
      const op = oval.p.map(([x, z]) => L(x, z));
      // drop the closing duplicate vertex (triangulateShape silently fails on it)
      while (op.length > 3 && Math.hypot(op[0][0] - op[op.length - 1][0], op[0][1] - op[op.length - 1][1]) < 0.05) op.pop();
      flatL(B, 'paving', plaza, 0.2, [op]);
      // the oval statue lawn itself (BPDA 2023 ortho: a -18.5..19, d 35.5..51.5), drawn above the ground
      // module's pedestrian area so it is not covered by the forecourt pavement
      flatL(B, 'lawn', op, 0.22);
    } else flatL(B, 'paving', plaza, 0.2);
  }
  // hedges in the side lawns (a ±22..33, d 15..21) and along the wing fronts
  for (const s of [-1, 1]) {
    const a0 = s < 0 ? -31.5 : 22, a1 = s < 0 ? -22 : 33;
    hedge(B, a0, a1, 15.2, 20.6, 1.25);
    hedge(B, s < 0 ? -34.6 : 12, s < 0 ? -12 : 34.6, 0.5, 1.7, 1.1);
  }
  // ---------------------------------------------------- Calderwood Courtyard garden (OSM hole)
  {
    const c = [[-48.0, -86.8], [-10.2, -86.8], [-10.2, -45.6], [-48.0, -45.6]];
    flatL(B, 'paving', c, 0.16);
    flatL(B, 'lawn', [[-44, -82], [-14, -82], [-14, -50], [-44, -50]], 0.18);
    flatL(B, 'paving', [[-38, -76], [-19, -76], [-19, -55], [-38, -55]], 0.2);
    hedge(B, -44, -40, -82, -50, 1.0);
    hedge(B, -18, -14, -82, -50, 1.0);
  }
  // ---------------------------------------------------- Fenway lawn: "Night" and "Day" (2008) bronze baby heads
  for (const [a, d, ang] of [[-44.5, -122.0, 0.4], [41.5, -121.5, -0.5]]) {
    const [x, z] = W(a, d);
    const X = [Math.cos(ang), 0, Math.sin(ang)], Z = [-Math.sin(ang), 0, Math.cos(ang)];
    ellip(B, BZ, [x, 1.15, z], X, [0, 1, 0], Z, 1.2, 1.15, 0.95, 14, 9);
    ctx.colliders.addCircle(x, z, 1.2, 0, 2.5);
  }
}

function hedge(B, a0, a1, d0, d1, h) {
  blk(B, 'lawn', a0, a1, d0, d1, 0.1, h, { bottom: false });
}

/** rough test: is local point on/inside the modelled building outline (to skip curbs along walls) */
function onBuilding([a, d]) {
  const D = DIM;
  if (d < 0.4 && a > -76 && a < 76) return true;
  if (Math.abs(a) > D.pavIn - 0.4 && Math.abs(a) < D.pavFr + 0.4 && d < D.frontiD + 0.4) return true;
  if (Math.abs(a) > D.pavFr - 0.4 && Math.abs(a) < D.pavOut + 0.4 && d < D.frontD + 0.4) return true;
  if (Math.abs(a) < D.cpOut + 0.4 && d < D.cpInD + 0.4) return true;
  if (Math.abs(a) < 15.6 && d < 15.2) return true; // portico terrace
  return false;
}

/** wall a0..a1 (thin, along d) from dA to dB whose top is flat (yA) until dT, then slopes to yB at dB */
function slopedWall(B, m, a0, a1, dA, dT, dB, yA, yB) {
  const prof = [[dA, yA], [dT, yA], [dB, yB]];
  for (let i = 0; i < prof.length - 1; i++) {
    const [d0, y0] = prof[i], [d1, y1] = prof[i + 1];
    for (const [a, sgn] of [[a0, -1], [a1, 1]]) quadL(B, m, [[a, d0, 0], [a, d1, 0], [a, d1, y1], [a, d0, y0]], dirL(sgn, 0), [[d0, 0], [d1, 0], [d1, y1], [d0, y0]]);
    quadL(B, m, [[a0, d0, y0], [a1, d0, y0], [a1, d1, y1], [a0, d1, y1]], [0, 1, 0], [[a0, d0], [a1, d0], [a1, d1], [a0, d1]]);
  }
  quadL(B, m, [[a0, dB, 0], [a1, dB, 0], [a1, dB, yB], [a0, dB, yB]], dirL(0, 1), [[0, 0], [a1 - a0, 0], [a1 - a0, yB], [0, yB]]);
}
