// MFA local frame + small geometry helpers.
// The whole museum is orthogonal in a frame aligned with Huntington Ave:
//   a = metres along the Huntington facade, +a = east (toward Forsyth Way)
//   d = metres out of the Huntington facade, +d = toward Huntington Ave (SSE), -d = toward the Fens
// Origin = centre of the Huntington portico (round-1 data, matches the OSM portico bump and the statue axis).
import { edgeFrame, P3 } from '../_kit/index.js';

export const TE = [0.8893691648, -0.4571897731];
export const NN = [0.4571897731, 0.8893691648];
export const O = [-388.6, 79.0];
/** rotation.y of an object whose local +x = +a and local +z = +d */
export const ROT = Math.atan2(NN[0], NN[1]);

/** local (a, d) -> world [x, z] */
export const W = (a, d) => [O[0] + a * TE[0] + d * NN[0], O[1] + a * TE[1] + d * NN[1]];
/** world -> local [a, d] */
export const L = (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * TE[0] + dz * TE[1], dx * NN[0] + dz * NN[1]]; };
export const WP = (poly) => poly.map(([a, d]) => W(a, d));

// Facade frames. u runs left -> right as seen from outside, n = outward.
/** facade facing +d (Huntington), wall plane d, from a0 (left/west) to a1 */
export const FS = (a0, a1, d) => edgeFrame(W(a0, d), W(a1, d));
/** facade facing -d (Fens), left = east */
export const FN = (a0, a1, d) => edgeFrame(W(a1, d), W(a0, d));
/** facade facing +a (east), left = south (+d) */
export const FE = (d0, d1, a) => edgeFrame(W(a, d1), W(a, d0));
/** facade facing -a (west), left = north (-d) */
export const FW = (d0, d1, a) => edgeFrame(W(a, d0), W(a, d1));

/** box in local coords (a0..a1, d0..d1, y0..y1) */
export function blk(B, m, a0, a1, d0, d1, y0, y1, opts) {
  const [x, z] = W((a0 + a1) / 2, (d0 + d1) / 2);
  B.box(m, x, z, a1 - a0, d1 - d0, y0, y1, ROT, opts);
}

/** vertical prism of a local polygon */
export function prismL(B, m, poly, y0, y1, opts) { B.prism(m, WP(poly), y0, y1, opts); }

/** flat horizontal polygon in local coords */
export function flatL(B, m, poly, y, holes = null, down = false) { B.flat(m, WP(poly), y, holes ? holes.map(WP) : null, down); }

/** world point from local + y */
export const V3 = (a, d, y) => { const [x, z] = W(a, d); return [x, y, z]; };

/** quad from local corner points [[a,d,y]x4], auto-oriented to face hint (world vector) */
export function quadL(B, m, pts, hint, uvs) {
  const P = pts.map(([a, d, y]) => V3(a, d, y));
  const uv = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]];
  B.quad(m, P[0], P[1], P[2], P[3], uv[0], uv[1], uv[2], uv[3], hint);
}
/** local direction -> world direction */
export const dirL = (da, dd, dy = 0) => [da * TE[0] + dd * NN[0], dy, da * TE[1] + dd * NN[1]];

/**
 * Hipped roof over the local rectangle a0..a1 x d0..d1, eaves at y0, ridge at y0 + h.
 * Ridge runs along the longer side; meter UVs.
 */
export function hipRoof(B, m, a0, a1, d0, d1, y0, h) {
  const la = a1 - a0, ld = d1 - d0;
  const up = (da, dd) => { const v = dirL(da, dd, 1); const l = Math.hypot(...v); return v.map((c) => c / l); };
  if (la >= ld) {
    const r = ld / 2, ar0 = a0 + Math.min(r, la / 2), ar1 = a1 - Math.min(r, la / 2), dc = (d0 + d1) / 2, yt = y0 + h;
    const s = Math.hypot(r, h);
    quadL(B, m, [[a0, d1, y0], [a1, d1, y0], [ar1, dc, yt], [ar0, dc, yt]], up(0, h / r), [[0, 0], [la, 0], [ar1 - a0, s], [ar0 - a0, s]]);
    quadL(B, m, [[a1, d0, y0], [a0, d0, y0], [ar0, dc, yt], [ar1, dc, yt]], up(0, -h / r), [[0, 0], [la, 0], [a1 - ar0, s], [a1 - ar1, s]]);
    B.tri(m, V3(a1, d1, y0), V3(a1, d0, y0), V3(ar1, dc, yt), [0, 0], [ld, 0], [ld / 2, s], up(h / r, 0));
    B.tri(m, V3(a0, d0, y0), V3(a0, d1, y0), V3(ar0, dc, yt), [0, 0], [ld, 0], [ld / 2, s], up(-h / r, 0));
  } else {
    const r = la / 2, dr0 = d0 + Math.min(r, ld / 2), dr1 = d1 - Math.min(r, ld / 2), ac = (a0 + a1) / 2, yt = y0 + h;
    const s = Math.hypot(r, h);
    quadL(B, m, [[a1, d1, y0], [a1, d0, y0], [ac, dr0, yt], [ac, dr1, yt]], up(h / r, 0), [[0, 0], [ld, 0], [d1 - dr0, s], [d1 - dr1, s]]);
    quadL(B, m, [[a0, d0, y0], [a0, d1, y0], [ac, dr1, yt], [ac, dr0, yt]], up(-h / r, 0), [[0, 0], [ld, 0], [dr1 - d0, s], [dr0 - d0, s]]);
    B.tri(m, V3(a0, d1, y0), V3(a1, d1, y0), V3(ac, dr1, yt), [0, 0], [la, 0], [la / 2, s], up(0, h / r));
    B.tri(m, V3(a1, d0, y0), V3(a0, d0, y0), V3(ac, dr0, yt), [0, 0], [la, 0], [la / 2, s], up(0, -h / r));
  }
}

/** gable (pitched) roof, ridge along a (axis 'a') or d, gable ends closed with wall material gm */
export function gableRoof(B, m, gm, a0, a1, d0, d1, y0, h, axis = 'a') {
  const up = (da, dd) => { const v = dirL(da, dd, 1); const l = Math.hypot(...v); return v.map((c) => c / l); };
  if (axis === 'a') {
    const dc = (d0 + d1) / 2, r = (d1 - d0) / 2, yt = y0 + h, s = Math.hypot(r, h);
    quadL(B, m, [[a0, d1, y0], [a1, d1, y0], [a1, dc, yt], [a0, dc, yt]], up(0, h / r), [[0, 0], [a1 - a0, 0], [a1 - a0, s], [0, s]]);
    quadL(B, m, [[a1, d0, y0], [a0, d0, y0], [a0, dc, yt], [a1, dc, yt]], up(0, -h / r), [[0, 0], [a1 - a0, 0], [a1 - a0, s], [0, s]]);
    if (gm) for (const a of [a0, a1]) B.tri(gm, V3(a, d0, y0), V3(a, d1, y0), V3(a, dc, yt), [d0, y0], [d1, y0], [dc, yt], dirL(a === a0 ? -1 : 1, 0));
  } else {
    const ac = (a0 + a1) / 2, r = (a1 - a0) / 2, yt = y0 + h, s = Math.hypot(r, h);
    quadL(B, m, [[a1, d1, y0], [a1, d0, y0], [ac, d0, yt], [ac, d1, yt]], up(h / r, 0), [[0, 0], [d1 - d0, 0], [d1 - d0, s], [0, s]]);
    quadL(B, m, [[a0, d0, y0], [a0, d1, y0], [ac, d1, yt], [ac, d0, yt]], up(-h / r, 0), [[0, 0], [d1 - d0, 0], [d1 - d0, s], [0, s]]);
    if (gm) for (const d of [d0, d1]) B.tri(gm, V3(a0, d, y0), V3(a1, d, y0), V3(ac, d, yt), [a0, y0], [a1, y0], [ac, yt], dirL(0, d === d0 ? -1 : 1));
  }
}

export { P3 };
