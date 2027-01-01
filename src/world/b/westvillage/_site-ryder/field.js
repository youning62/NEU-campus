// Ryder Hall surroundings height field (research/buildings/site-ryder/terrain.py -> terrain.json): game y in metres,
// 0 = Ryder Lot / the walkway at the stair foot. Everything that follows the bank, Ruggles St, its tie-in east and the
// Ruggles busway deck uses these functions.
// Two layers, each a 1 m grid extended past its creases:
//   main  (h)       west of the scope line (KEEP[0]) and the tie-in strip along Ruggles St (KEEP[1])
//   deck  (deck.h)  Ruggles station's busway deck between the busway wall and the Orange Line trench, Ruggles St's north
//                   sidewalk and the apron SW of the trench (polygon deck.keep, owner: "抬高 Ruggles 平台")
// Precedence: inside the stair footprint 0 (SITE's closed solid); inside the tie-in strip main; inside deck.keep deck;
// inside the rest of KEEP (west of the scope line) main; else 0. Exact point-in-polygon on the creases, so steps are
// vertical; where the layers meet (the scope line east of the stair, the strip's north edge) terrain.py makes the deck
// grid sample the main grid's values, so there is no step.
//   H(x, z)      the field.
//   HD(x, z)     the same, but the raised value reaches BIAS m past each crease into the zero side: the visual drape
//                uses it, so the draped ground steps down 0.04..0.2 m outside a crease (inside the SITE wall / the
//                stair solid / the busway wall) instead of sagging on the raised side.
//   REGION(x, z) 1 where HD takes a raised value, else 0 (the drape refines triangles that straddle a change).
// ZONE = outline of everything within 0.15 m of H >= 0.01 (terrain.py ZONE_PAD / ZONE_MIN; on the zero side of a
// crease it ends 0.07..0.15 m out, inside the SITE wall; the stair interior is not in it). CREASE = polylines where H
// steps, CREASE_LAYER the layer of their raised side, CREASE_KIND what SITE builds there (plan.py).
import F from './terrain.json';

export const ZONE = F.zone;
export const TIE = F.tie;
export const STAIR = F.stair;
export const KEEP = F.keep;
export const DECK = F.deck;
export const CREASE = F.crease;
export const CREASE_LAYER = F.crease_layer || F.crease.map(() => 0);
export const CREASE_KIND = F.crease_kind || F.crease.map(() => 'wall');
const BIAS = 0.12;
const MAIN = { x0: F.x0, z0: F.z0, step: F.step, nx: F.nx, nz: F.nz, h: F.h };

function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ax = p[i][0], az = p[i][1], bx = p[j][0], bz = p[j][1];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}
// the same test with the edges bucketed by the rows of grid g (an edge can only cross z's horizontal line if its z range
// overlaps z's row): identical result, a few edges per query instead of all of them
function rowPip(p, g) {
  const { z0, step, nz } = g;
  const rows = Array.from({ length: nz }, () => []);
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = Math.min(p[i][1], p[j][1]), b = Math.max(p[i][1], p[j][1]);
    for (let r = Math.max(0, Math.floor((a - z0) / step)); r <= Math.min(nz - 1, Math.floor((b - z0) / step)); r++) rows[r].push(p[i][0], p[i][1], p[j][0], p[j][1]);
  }
  return (x, z) => {
    const r = Math.floor((z - z0) / step);
    if (!(r >= 0 && r < nz)) return pip(x, z, p);
    const e = rows[r];
    let c = false;
    for (let k = 0; k < e.length; k += 4) {
      const ax = e[k], az = e[k + 1], bx = e[k + 2], bz = e[k + 3];
      if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
    }
    return c;
  };
}
const keepPips = KEEP.map((p) => rowPip(p, MAIN)), stairPip = rowPip(STAIR.poly, MAIN);
const deckPip = DECK ? rowPip(DECK.keep, DECK) : () => false;
const over = new Set(DECK ? DECK.over : []);        // keep polygons the deck wins over (west of the scope line)
export const inStair = (x, z) => stairPip(x, z);
// keep polygons above the deck (the tie-in strip) / below it
const inAbove = (x, z) => { for (let k = 0; k < keepPips.length; k++) if (!over.has(k) && keepPips[k](x, z)) return true; return false; };
const inBelow = (x, z) => { for (const k of over) if (keepPips[k](x, z)) return true; return false; };
const raisedMain = (x, z) => !inStair(x, z) && (inAbove(x, z) || (inBelow(x, z) && !deckPip(x, z)));
const raisedDeck = (x, z) => !inStair(x, z) && deckPip(x, z) && !inAbove(x, z);

/** one grid layer: raised(x, z) exact test; cell classes 0 = zero side, 1 = raised, 2 = a polygon edge passes near */
function layer(g, raised, polys, creases) {
  const { x0, z0, step, nx, nz, h } = g;
  const cls = new Uint8Array(nx * nz);
  const segs = new Map();   // cell -> crease segments within 1 cell (for HD's bias)
  const mark = (ax, az, bx, bz, fn) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.25));
    for (let k = 0; k <= n; k++) {
      const i = Math.floor((ax + ((bx - ax) * k) / n - x0) / step), j = Math.floor((az + ((bz - az) * k) / n - z0) / step);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii >= 0 && jj >= 0 && ii < nx && jj < nz) fn(jj * nx + ii);
      }
    }
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) cls[j * nx + i] = raised(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step) ? 1 : 0;
  for (const p of polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const bb = [Math.min(p[i][0], p[j][0]), Math.max(p[i][0], p[j][0]), Math.min(p[i][1], p[j][1]), Math.max(p[i][1], p[j][1])];
    if (bb[1] < x0 - step || bb[0] > x0 + nx * step || bb[3] < z0 - step || bb[2] > z0 + nz * step) continue;
    mark(p[j][0], p[j][1], p[i][0], p[i][1], (c) => { cls[c] = 2; });
  }
  for (const L of creases) for (let k = 1; k < L.length; k++) {
    const s = [L[k - 1][0], L[k - 1][1], L[k][0], L[k][1]];
    mark(s[0], s[1], s[2], s[3], (c) => { let a = segs.get(c); if (!a) segs.set(c, (a = [])); if (a[a.length - 1] !== s) a.push(s); });
  }
  const cell = (x, z) => {
    const fx = (x - x0) / step, fz = (z - z0) / step;
    return fx >= 0 && fz >= 0 && fx < nx - 1 && fz < nz - 1 ? Math.floor(fz) * nx + Math.floor(fx) : -1;
  };
  return {
    /** raised in this layer (the precedence above) */
    up(x, z) { const c = cell(x, z); if (c < 0) return false; const k = cls[c]; return k === 1 || (k === 2 && raised(x, z)); },
    /** within BIAS of one of this layer's creases */
    near(x, z) {
      const c = cell(x, z), a = c < 0 ? null : segs.get(c);
      if (!a) return false;
      for (const [ax, az, bx, bz] of a) {
        const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1e-9;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
        if ((x - ax - ex * t) ** 2 + (z - az - ez * t) ** 2 < BIAS * BIAS) return true;
      }
      return false;
    },
    /** bilinear grid value (m); caller checks the cell */
    bil(x, z) {
      const fx = (x - x0) / step, fz = (z - z0) / step, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
      return ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v) / 100;
    },
  };
}
const byLayer = (l) => CREASE.filter((_, k) => CREASE_LAYER[k] === l);
const L0 = layer(MAIN, raisedMain, DECK ? [...KEEP, STAIR.poly, DECK.keep] : [...KEEP, STAIR.poly], byLayer(0));
const L1 = DECK ? layer(DECK, raisedDeck, [...KEEP, STAIR.poly, DECK.keep], byLayer(1)) : null;

/** field height (m) at world x, z */
export function H(x, z) {
  if (L0.up(x, z)) return L0.bil(x, z);
  if (L1 && L1.up(x, z)) return L1.bil(x, z);
  return 0;
}
// the layer whose value HD takes at x, z (raised there, else a crease of it within BIAS), or null
function pick(x, z) {
  if (L0.up(x, z)) return L0;
  if (L1 && L1.up(x, z)) return L1;
  if (L0.near(x, z)) return L0;
  if (L1 && L1.near(x, z)) return L1;
  return null;
}
/** region for the drape: 1 where HD is a raised value */
export function REGION(x, z) {
  return pick(x, z) ? 1 : 0;
}
/** drape height: H with the raised value BIAS m past the creases */
export function HD(x, z) {
  const l = pick(x, z);
  return l ? l.bil(x, z) : 0;
}
