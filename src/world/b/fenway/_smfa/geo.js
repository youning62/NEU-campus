// SMFA local frame + geometry primitives.
// The whole complex is orthogonal (OSM w29650850, 16 pts, all edges at 31.8 / 121.8 deg):
//   a = metres along Museum Road, from the Fenway/Evans Way corner (a = 0) toward the MFA garage (a = 58.5)
//   d = metres away from Museum Road (d = 0 = Museum Rd wall line) toward Louis Prang St (d = 55.6)
// Origin = OSM vertex (-618.3, 103.5) = Museum Rd / Fenway corner of the 1927 building.
import { edgeFrame, holedWall } from '../_kit/index.js';

export const O = [-618.3, 103.5];
export const T = [0.85000855, 0.52676586];
export const N = [-0.52676586, 0.85000855];
export const W = (a, d) => [O[0] + a * T[0] + d * N[0], O[1] + a * T[1] + d * N[1]];
export const WP = (poly) => poly.map(([a, d]) => W(a, d));
export const V3 = (a, d, y) => { const [x, z] = W(a, d); return [x, y, z]; };
export const dirL = (da, dd, dy = 0) => [da * T[0] + dd * N[0], dy, da * T[1] + dd * N[1]];
/** rotation.y of an object with local +x = +a, local +z = +d */
export const ROT = Math.atan2(N[0], N[1]);

/**
 * Facade frame. kind: 'N' faces -d (Museum Rd side), 'S' faces +d (Louis Prang side),
 * 'W' faces -a (Fenway / Evans Way side), 'E' faces +a (MFA garage side).
 * c0 < c1 along the wall (a for N/S, d for W/E), fixed = wall plane coordinate.
 * u(c) = kit u (left -> right seen from outside).
 */
export function face(kind, c0, c1, fixed) {
  let E, flip;
  if (kind === 'N') { E = edgeFrame(W(c1, fixed), W(c0, fixed)); flip = true; }
  else if (kind === 'S') { E = edgeFrame(W(c0, fixed), W(c1, fixed)); flip = false; }
  else if (kind === 'W') { E = edgeFrame(W(fixed, c0), W(fixed, c1)); flip = false; }
  else { E = edgeFrame(W(fixed, c1), W(fixed, c0)); flip = true; }
  const u = (c) => (flip ? c1 - c : c - c0);
  return { kind, c0, c1, fixed, E, u, L: c1 - c0, flip };
}

/** geometry helper bound to a builder */
export function makeG(B) {
  const P = (F, u, y, w = 0) => [F.E.ax + F.E.tx * u + F.E.nx * w, y, F.E.az + F.E.tz * u + F.E.nz * w];
  const nrm = (F) => [F.E.nx, 0, F.E.nz];
  const G = {
    B, P, W,
    /** box on a facade: u0..u1 (kit u), y0..y1, w0..w1 out of the wall (negative = into the wall) */
    box(m, F, u0, u1, y0, y1, w0, w1, o) { if (u1 - u0 > 1e-4 && y1 - y0 > 1e-4) B.boxE(m, F.E, u0, u1, y0, y1, w0, w1, o); },
    /** box in a-coordinates on a facade (handles the flip) */
    boxA(m, F, c0, c1, y0, y1, w0, w1, o) { const a = F.u(c0), b = F.u(c1); G.box(m, F, Math.min(a, b), Math.max(a, b), y0, y1, w0, w1, o); },
    wall(m, F, u0, u1, y0, y1, holes = [], rev = 0.2) { holedWall(B, m, F.E, 0, y0, y1, holes, { reveal: rev, u0, u1 }); },
    /** flat quad parallel to the wall at depth w, uv either rect (atlas) or metres */
    panel(m, F, u0, u1, y0, y1, w, rect = null) {
      const uv = rect ? [[rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1]] : [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
      B.quad(m, P(F, u0, y0, w), P(F, u1, y0, w), P(F, u1, y1, w), P(F, u0, y1, w), uv[0], uv[1], uv[2], uv[3], nrm(F));
    },
    /** half disc (arch tympanum) centred at uc, spring yr, radius R, at depth w; rect = atlas (maps the square uc-R..uc+R x yr..yr+R) */
    halfDisc(m, F, uc, R, yr, w, rect = null, seg = 12) {
      const uv = (u, y) => (rect ? [rect.u0 + (rect.u1 - rect.u0) * ((u - uc + R) / (2 * R)), rect.v0 + (rect.v1 - rect.v0) * ((y - yr) / R)] : [u, y]);
      for (let k = 0; k < seg; k++) {
        const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg;
        const p0 = [uc + R * Math.cos(a0), yr + R * Math.sin(a0)], p1 = [uc + R * Math.cos(a1), yr + R * Math.sin(a1)];
        B.tri(m, P(F, uc, yr, w), P(F, p0[0], p0[1], w), P(F, p1[0], p1[1], w), uv(uc, yr), uv(p0[0], p0[1]), uv(p1[0], p1[1]), nrm(F));
      }
    },
    /** semicircular ring (arch voussoirs / casing) radius R..R+t, from depth w0 to w1 (front face + outer face) */
    archRing(m, F, uc, R, yr, t, w0, w1, seg = 10) {
      for (let k = 0; k < seg; k++) {
        const a0 = Math.PI * k / seg, a1 = Math.PI * (k + 1) / seg;
        const q = (a, r, w) => P(F, uc + r * Math.cos(a), yr + r * Math.sin(a), w);
        B.quad(m, q(a0, R, w1), q(a0, R + t, w1), q(a1, R + t, w1), q(a1, R, w1), [0, 0], [t, 0], [t, 0.3], [0, 0.3], nrm(F));
        const am = (a0 + a1) / 2, on = [F.E.tx * Math.cos(am), Math.sin(am), F.E.tz * Math.cos(am)];
        B.quad(m, q(a0, R + t, w1), q(a0, R + t, w0), q(a1, R + t, w0), q(a1, R + t, w1), [0, 0], [w1 - w0, 0], [w1 - w0, 0.3], [0, 0.3], on);
      }
    },
    /** window sash: frame + muntins inside an opening u0..u1, y0..y1 at depth w (frame depth 0.07) */
    sash(m, F, u0, u1, y0, y1, w, { nv = 1, nh = 1, fw = 0.08, mw = 0.035 } = {}) {
      G.box(m, F, u0, u0 + fw, y0, y1, w, w + 0.07, { back: false, bottom: false });
      G.box(m, F, u1 - fw, u1, y0, y1, w, w + 0.07, { back: false, bottom: false });
      G.box(m, F, u0 + fw, u1 - fw, y0, y0 + fw, w, w + 0.07, { back: false, ends: false, bottom: false });
      G.box(m, F, u0 + fw, u1 - fw, y1 - fw, y1, w, w + 0.07, { back: false, ends: false, top: false });
      for (let i = 1; i < nv + 1; i++) { const u = u0 + (u1 - u0) * i / (nv + 1); G.box(m, F, u - mw / 2, u + mw / 2, y0 + fw, y1 - fw, w, w + 0.04, { back: false, top: false, bottom: false }); }
      for (let j = 1; j < nh + 1; j++) { const y = y0 + (y1 - y0) * j / (nh + 1); G.box(m, F, u0 + fw, u1 - fw, y - mw / 2, y + mw / 2, w, w + 0.04, { back: false, ends: false, bottom: false }); }
    },
    /** world-space quad from local [a,d,y] points with facing hint (local da, dd, dy) and metre uvs */
    quadL(m, pts, hint, uvs) {
      const p = pts.map(([a, d, y]) => V3(a, d, y));
      const uv = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]];
      B.quad(m, p[0], p[1], p[2], p[3], uv[0], uv[1], uv[2], uv[3], dirL(...hint));
    },
    triL(m, pts, hint, uvs) {
      const p = pts.map(([a, d, y]) => V3(a, d, y));
      const uv = uvs || [[0, 0], [1, 0], [0.5, 1]];
      B.tri(m, p[0], p[1], p[2], uv[0], uv[1], uv[2], dirL(...hint));
    },
    /** box in local coords */
    blk(m, a0, a1, d0, d1, y0, y1, o) { const [x, z] = W((a0 + a1) / 2, (d0 + d1) / 2); B.box(m, x, z, a1 - a0, d1 - d0, y0, y1, ROT, o); },
    /** flat local polygon */
    flat(m, poly, y, down = false) { B.flat(m, WP(poly), y, null, down); },
  };

  /** hipped roof over a0..a1 x d0..d1, eaves y0, ridge y0 + h (ridge along the longer side) */
  G.hip = (m, a0, a1, d0, d1, y0, h) => {
    const la = a1 - a0, ld = d1 - d0, up = (da, dd) => { const v = dirL(da, dd, 1); const l = Math.hypot(...v); return v.map((c) => c / l); };
    if (ld >= la) {
      const r = la / 2, dr0 = d0 + r, dr1 = d1 - r, ac = (a0 + a1) / 2, yt = y0 + h, s = Math.hypot(r, h);
      G.quadL(m, [[a1, d1, y0], [a1, d0, y0], [ac, dr0, yt], [ac, dr1, yt]], [h / r, 0, 1], [[0, 0], [ld, 0], [d1 - dr0, s], [d1 - dr1, s]]);
      G.quadL(m, [[a0, d0, y0], [a0, d1, y0], [ac, dr1, yt], [ac, dr0, yt]], [-h / r, 0, 1], [[0, 0], [ld, 0], [dr1 - d0, s], [dr0 - d0, s]]);
      G.triL(m, [[a0, d1, y0], [a1, d1, y0], [ac, dr1, yt]], [0, h / r, 1], [[0, 0], [la, 0], [la / 2, s]]);
      G.triL(m, [[a1, d0, y0], [a0, d0, y0], [ac, dr0, yt]], [0, -h / r, 1], [[0, 0], [la, 0], [la / 2, s]]);
      void up;
    } else {
      const r = ld / 2, ar0 = a0 + r, ar1 = a1 - r, dc = (d0 + d1) / 2, yt = y0 + h, s = Math.hypot(r, h);
      G.quadL(m, [[a0, d1, y0], [a1, d1, y0], [ar1, dc, yt], [ar0, dc, yt]], [0, h / r, 1], [[0, 0], [la, 0], [ar1 - a0, s], [ar0 - a0, s]]);
      G.quadL(m, [[a1, d0, y0], [a0, d0, y0], [ar0, dc, yt], [ar1, dc, yt]], [0, -h / r, 1], [[0, 0], [la, 0], [a1 - ar0, s], [a1 - ar1, s]]);
      G.triL(m, [[a1, d1, y0], [a1, d0, y0], [ar1, dc, yt]], [h / r, 0, 1], [[0, 0], [ld, 0], [ld / 2, s]]);
      G.triL(m, [[a0, d0, y0], [a0, d1, y0], [ar0, dc, yt]], [-h / r, 0, 1], [[0, 0], [ld, 0], [ld / 2, s]]);
    }
  };
  /** ellipsoid (for the rhino): centre local (a,d,y), radii ra (along a), ry, rd */
  G.ellipsoid = (m, a, d, y, ra, ry, rd, nu = 10, nv = 7) => {
    const pt = (i, j) => { const th = (i / nu) * Math.PI * 2, ph = (j / nv) * Math.PI - Math.PI / 2; return [Math.cos(ph) * Math.cos(th), Math.sin(ph), Math.cos(ph) * Math.sin(th)]; };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      const P3 = q.map(([x, yy, z]) => V3(a + x * ra, d + z * rd, y + yy * ry));
      const Nn = q.map(([x, yy, z]) => { const v = [...dirL(x / ra, z / rd, 0)]; v[1] = yy / ry; const l = Math.hypot(...v) || 1; return v.map((c) => c / l); });
      const tri = (i0, i1, i2) => {
        const A = P3[i0], Bq = P3[i1], Cq = P3[i2];
        const ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], vx = Cq[0] - A[0], vy = Cq[1] - A[1], vz = Cq[2] - A[2];
        const fn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        if (Math.hypot(...fn) < 1e-9) return;
        const nn = Nn[i0];
        if (fn[0] * nn[0] + fn[1] * nn[1] + fn[2] * nn[2] < 0) B.triN(m, A, Cq, Bq, Nn[i0], Nn[i2], Nn[i1], [0, 0], [1, 1], [1, 0]);
        else B.triN(m, A, Bq, Cq, Nn[i0], Nn[i1], Nn[i2], [0, 0], [1, 0], [1, 1]);
      };
      tri(0, 1, 2); tri(0, 2, 3);
    }
  };
  return G;
}
