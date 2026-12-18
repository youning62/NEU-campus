// Facade wrapper: a face is described in LOCAL coordinates (a or d along the face), mapped to the kit frame u.
import { FS, FN, FE, FW } from './frame.js';
import { lowellRun, entab, G, GR, GS, Y } from './classic.js';
import { holedWall } from '../_kit/index.js';

/**
 * kind: 'S' (faces +d, c = a), 'N' (faces -d, c = a), 'E' (faces +a, c = d), 'W' (faces -a, c = d)
 * c0 < c1 along the face, fixed = the other coordinate of the wall plane.
 */
export function face(kind, c0, c1, fixed) {
  const E = kind === 'S' ? FS(c0, c1, fixed) : kind === 'N' ? FN(c0, c1, fixed) : kind === 'E' ? FE(c0, c1, fixed) : FW(c0, c1, fixed);
  const flip = kind === 'N' || kind === 'E';
  const u = (c) => (flip ? c1 - c : c - c0);
  return { kind, c0, c1, fixed, E, u, L: c1 - c0, flip };
}

/** map convexity flags given at c0 / c1 to kit u-ends (left e0 / right e1) */
export const ends = (F, x0, x1) => (F.flip ? { e0: x1, e1: x0 } : { e0: x0, e1: x1 });

/** detailed Lowell run on face F between c0..c1 (local), bays in local coords */
export function run(B, F, c0, c1, bays, { x0 = 0, x1 = 0, ...opts } = {}) {
  const ua = F.u(c0), ub = F.u(c1);
  const u0 = Math.min(ua, ub), u1 = Math.max(ua, ub);
  const e = F.flip ? { e0: x1, e1: x0 } : { e0: x0, e1: x1 };
  const bb = bays.map((b) => (typeof b === 'number' ? { u: F.u(b) } : { ...b, u: F.u(b.c) }));
  lowellRun(B, F.E, u0, u1, bb, { ...e, ...opts });
}

/** plain granite wall c0..c1 from y0..y1 (no windows), optional entablature at y */
export function plain(B, F, c0, c1, y0, y1, { m = G, x0 = 0, x1 = 0, ent = null, holes = [] } = {}) {
  const ua = F.u(c0), ub = F.u(c1);
  const u0 = Math.min(ua, ub), u1 = Math.max(ua, ub);
  holedWall(B, m, F.E, 0, y0, y1, holes, { reveal: 0.3, u0, u1 });
  if (ent != null) { const e = F.flip ? { e0: x1, e1: x0 } : { e0: x0, e1: x1 }; entab(B, F.E, u0, u1, ent, { ...e }); }
}

export { G, GR, GS, Y };
