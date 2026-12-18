// Tremont St 1013–1055, west side (between Cunard St and Burke St, Coventry St in the middle): the 13 OSM building
// footprints are rebuilt here (fronts, oriels, cornices, storefronts, side/back walls, roofs) together with the shops.
//
// SW -> NE (Nov-2026 Mapillary panoramas, research/buildings/tremont-west-1013-1055/spec.md):
//   1053–55 yellow brick corner, tan corner oriel, blue projecting kiosk of Peña's Market, 2 green arched doors (+ 1049)
//   1049–51 / 1045–47 mirror pair, yellow brick, adjoining tan oriels: "fafa HOOKAH SERVICES", "T&J NAIL DESIGN OF CALIFORNIA"
//   1041–43 red brick + white oriel, 4 storeys: Bangkok Pinto (brown awning, light-green frames)
//   1035–39 5-storey red brick with limestone surrounds and two green oriels: unsigned unit (metal pergola), residential
//           door, Tandoori Tales (black box awning wrapping onto Coventry St, cyan panels) — former Ali's Roti
//   --- Coventry St ---
//   1031–33 red brick + cream oriel: graffiti shutter (closed; former Sun rise Chinese Food), wooden door
//   1029    blue-grey oriel, 3 storeys: Ink Source        1027  grey-green oriel: Bloom Theory (boutique)
//   1023–25 fire escape + grey-green oriel, dark-green ground storey with grilles      1021  yellow brick + grey oriel
//   1017 / 1013–15 / 4 Burke St: one 3-storey brick front, shutters, white/red/black doors
// Elegance Salon, iWorld Accessories, Streets Boutique: no longer present in the 2026 imagery -> claimed, not drawn.
import * as THREE from 'three';
import { rng } from '../../core/util.js';
import { makeAtlas } from './_tremont-west-1013-1055/atlas.js';
import { FRONTS, FOOTPRINTS } from './_tremont-west-1013-1055/data.js';

export const meta = {
  name: 'Tremont St 1013–1055 (west side)', zh: '特里蒙特街1013–1055号（西侧）', region: 'columbus',
  sources: ['mapillary:970312832554615', 'mapillary:1881843949658467', 'mapillary:1140046305477702', 'mapillary:1473036955010761',
    'mapillary:1637472301756747', 'mapillary:1453237470255482', 'mapillary:1796624228263166', 'mapillary:902379739567553',
    'mapillary:29337245209249290', 'mapillary:1454813803534292', 'mapillary:1119061660971560', 'mapillary:1127292993628456',
    'mapillary:1681755910310327', 'mapillary:1111148441835453', 'mapillary:1823937822177778', 'mapillary:3547939672033146',
    'mapillary:1620229463171339', 'mapillary:2652320628519264', 'mapillary:1416458190653603',
    'bpda:BOS-LIWXS-JBUEM-8VKPT', 'bpda:BOS-M50DT-9BJKW-LRUA3', 'bpda:BOS-ZUDC9-9D4XT-MESDD'],
};
export const claimsPois = ['Sun rise Chinese Food', "Ali's Roti", 'Elegance Salon', 'Bangkok Pinto', 'T&J Nails Design',
  'iWorld Accessories', 'Streets Boutique', "Peña's Market"];
export const replaces = ['w405512908', 'w405513101', 'w29619170', 'w405512802', 'w405512818', 'w405512787', 'w405512643',
  'w29616760', 'w405513075', 'w405513126', 'w405512915', 'w405512753', 'w405512702'];

const Y0 = 0.15; // sidewalk top

// ------------------------------------------------------------------ geometry batch (one mesh per material key)
class Batch {
  constructor() { this.b = {}; this.col = new Map(); }
  c(hex) { if (!this.col.has(hex)) this.col.set(hex, new THREE.Color(hex)); return this.col.get(hex); }
  B(key) { return (this.b[key] ||= { p: [], n: [], uv: [], c: [] }); }
  tri(key, a, b, c, n, hex, ua, ub, uc) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    const bk = this.B(key), col = this.c(hex || '#ffffff');
    for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) {
      bk.p.push(p[0], p[1], p[2]); bk.n.push(n[0], n[1], n[2]); bk.c.push(col.r, col.g, col.b);
      if (u) bk.uv.push(u[0], u[1]);
      else if (Math.abs(n[1]) > 0.5) bk.uv.push(p[0] * 0.5, p[2] * 0.5);
      else bk.uv.push((p[0] * n[2] - p[2] * n[0]) * 0.5, p[1] * 0.5);   // metres along the wall / 2 m texture repeat
    }
  }
  quad(key, P, n, hex, uvs) { this.tri(key, P[0], P[1], P[2], n, hex, uvs?.[0], uvs?.[1], uvs?.[2]); this.tri(key, P[0], P[2], P[3], n, hex, uvs?.[0], uvs?.[2], uvs?.[3]); }
}

function frame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), t = [dx / L, dz / L], n = [-t[1], t[0]];
  return { a, b, t, n, L, P: (u, y, w) => [a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w] };
}
const ringArea = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; };
const outwardRing = (p) => (ringArea(p) < 0 ? p.slice() : p.slice().reverse());
function inPoly(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; }
function onSeg(q, a, b, tol = 0.4) {
  const F = frame(a, b), dx = q[0] - a[0], dz = q[1] - a[1];
  const u = dx * F.t[0] + dz * F.t[1], w = dx * F.n[0] + dz * F.n[1];
  return Math.abs(w) < tol && u > -tol && u < F.L + tol;
}

export async function build(ctx) {
  const K = new Batch();
  const { R, mat: atlasMat } = makeAtlas(THREE);
  const AT = [];   // atlas quads
  const R0 = rng(1013);

  // ---------------------------------------------------------------- primitives in a facade frame F
  const N = (F, f) => (f === 'n' ? [F.n[0], 0, F.n[1]] : f === 's' ? [-F.n[0], 0, -F.n[1]] : f === 'l' ? [-F.t[0], 0, -F.t[1]] : f === 'r' ? [F.t[0], 0, F.t[1]] : f === 'u' ? [0, 1, 0] : [0, -1, 0]);
  const face = (F, key, hex, f, u0, u1, y0, y1, w0, w1) => {
    const P = F.P; let Q;
    if (f === 'n' || f === 's') { const w = f === 'n' ? w1 : w0; Q = [P(u0, y0, w), P(u1, y0, w), P(u1, y1, w), P(u0, y1, w)]; }
    else if (f === 'l' || f === 'r') { const u = f === 'l' ? u0 : u1; Q = [P(u, y0, w0), P(u, y0, w1), P(u, y1, w1), P(u, y1, w0)]; }
    else { const y = f === 'u' ? y1 : y0; Q = [P(u0, y, w0), P(u1, y, w0), P(u1, y, w1), P(u0, y, w1)]; }
    K.quad(key, Q, N(F, f), hex);
  };
  const box = (F, key, hex, u0, u1, y0, y1, w0, w1, faces = 'nlrud') => { for (const f of faces) face(F, key, hex, f, u0, u1, y0, y1, w0, w1); };
  const aq = (F, u0, u1, y0, y1, w, r) => {   // atlas quad facing outward of F
    const P = F.P, n = [F.n[0], 0, F.n[1]];
    const p = [P(u0, y0, w), P(u1, y0, w), P(u1, y1, w), P(u0, y0, w), P(u1, y1, w), P(u0, y1, w)];
    const uv = [r.u0, r.v0, r.u1, r.v0, r.u1, r.v1, r.u0, r.v0, r.u1, r.v1, r.u0, r.v1];
    AT.push({ p: p.flat(), n, uv });
  };
  const aqRaw = (pts, n, r) => { AT.push({ p: [pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]].flat(), n, uv: [r.u0, r.v0, r.u1, r.v0, r.u1, r.v1, r.u0, r.v0, r.u1, r.v1, r.u0, r.v1] }); };
  /** wall plane w=0 between u0..u1, y0..y1 with rectangular holes [ua,ub,ya,yb] */
  const wallHoles = (F, key, hex, u0, u1, y0, y1, holes) => {
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      const cut = holes.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).map((h) => [Math.max(u0, h[0]), Math.min(u1, h[1])]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [ha, hb] of cut) { if (ha > u) face(F, key, hex, 'n', u, ha, ya, yb, 0, 0); u = Math.max(u, hb); }
      if (u < u1) face(F, key, hex, 'n', u, u1, ya, yb, 0, 0);
    }
  };
  const reveals = (F, key, hex, ua, ub, ya, yb, r, bottom = true) => {
    face(F, key, hex, 'r', ua - 0.001, ua, ya, yb, -r, 0);
    face(F, key, hex, 'l', ub, ub + 0.001, ya, yb, -r, 0);
    face(F, key, hex, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    if (bottom) face(F, key, hex, 'u', ua, ub, ya - 0.001, ya, -r, 0);
  };
  /** sash window in a hole (2-over-2 / 1-over-1), recess r */
  const sash = (F, ua, ub, ya, yb, o) => {
    const r = o.r ?? 0.14;
    reveals(F, o.wk || 'brick', o.wc, ua, ub, ya, yb, r);
    face(F, o.lit ? 'glassLit' : 'glass', '#3e4a55', 'n', ua, ub, ya, yb, -r, -r);
    const fc = o.frame || '#efece4', fw = 0.055, d = -r + 0.045;
    box(F, 'paint', fc, ua, ub, ya, ya + fw, -r, d, 'nu'); box(F, 'paint', fc, ua, ub, yb - fw, yb, -r, d, 'nd');
    box(F, 'paint', fc, ua, ua + fw, ya, yb, -r, d, 'nr'); box(F, 'paint', fc, ub - fw, ub, ya, yb, -r, d, 'nl');
    const ym = ya + (yb - ya) * 0.52; box(F, 'paint', fc, ua, ub, ym - 0.04, ym + 0.04, -r, d + 0.02, 'nud');
    if (ub - ua > 1.3) { const um = (ua + ub) / 2; box(F, 'paint', fc, um - 0.04, um + 0.04, ya, yb, -r, d, 'nlr'); }
    if (o.sill) box(F, 'paint', o.sill, ua - 0.07, ub + 0.07, ya - 0.09, ya, -r, 0.06, 'nlrud');
    if (o.lintel) box(F, 'paint', o.lintel, ua - 0.1, ub + 0.1, yb, yb + 0.2, 0, 0.04, 'nlrd');
  };

  // ---------------------------------------------------------------- oriel (3-sided bay) on frame F
  const oriel = (F, o, y0, y1, floorYs, frameCol, capCol, capH) => {
    const d = o.d, A = [o.u0, 0], B = [o.u0 + d, d], C = [o.u1 - d, d], D = [o.u1, 0];
    const W = (q) => { const p = F.P(q[0], 0, q[1]); return [p[0], p[2]]; };
    const segs = [[A, B], [B, C], [C, D]];
    for (const [p, q] of segs) {
      const G = frame(W(p), W(q));
      const holes = [], wins = [];
      for (const [fa, fb] of floorYs) {
        const nW = G.L > 2.3 ? 2 : 1, pad = G.L > 2.3 ? 0.22 : 0.18;
        const ww = (G.L - pad * (nW + 1)) / nW;
        for (let k = 0; k < nW; k++) { const ua = pad + k * (ww + pad); const h = [ua, ua + ww, fa + 0.65, fb - 0.5]; holes.push(h); wins.push(h); }
      }
      wallHoles(G, 'paint', o.c, 0, G.L, y0, y1, holes);
      for (const h of wins) sash(G, h[0], h[1], h[2], h[3], { r: 0.07, wk: 'paint', wc: o.c, frame: frameCol, lit: R0() < 0.4, sill: o.c });
      for (const [fa] of floorYs) { box(G, 'paint', o.c, -0.02, G.L + 0.02, fa - 0.05, fa + 0.22, 0, 0.06, 'nud'); box(G, 'paint', o.c, 0.12, G.L - 0.12, fa + 0.25, fa + 0.6, 0, 0.03, 'nlrud'); }
      box(G, 'paint', capCol, -0.06, G.L + 0.06, y1, y1 + capH, 0, 0.14, 'nlrud');
    }
    // soffit (corbelled base) and roof of the bay
    const yb = y0, P3 = (q, y) => F.P(q[0], y, q[1]);
    for (const [y, nn] of [[yb, [0, -1, 0]], [y1 + capH, [0, 1, 0]]]) { K.quad('paint', [P3(A, y), P3(B, y), P3(C, y), P3(D, y)], nn, nn[1] < 0 ? o.c : capCol); }
    const Fb = frame(W(A), W(D));
    box(F, 'paint', o.c, o.u0 + 0.3, o.u1 - 0.3, yb - 0.45, yb, 0, d * 0.55, 'nlrd');   // bracket / corbel block
    void Fb;
  };

  // ---------------------------------------------------------------- one front
  const fronts = [];
  const shopLabels = [];
  for (const f of FRONTS) {
    const F = frame(f.a, f.b), L = F.L;
    const top = f.h - f.cor.h, fh = (top - f.g) / f.up;
    const floorYs = []; for (let i = 0; i < f.up; i++) floorYs.push([f.g + i * fh, f.g + (i + 1) * fh]);
    fronts.push({ f, F });
    // upper wall + windows
    const holes = [], wins = [];
    for (const [fa, fb] of floorYs) for (const c of f.win) {
      const h = [c.u - c.w / 2, c.u + c.w / 2, fa + 0.75, Math.min(fb - 0.45, fa + 0.75 + 1.75)];
      holes.push(h); wins.push(h);
    }
    wallHoles(F, 'brick', f.wall, 0, L, f.g, top, holes);
    for (const h of wins) {
      sash(F, h[0], h[1], h[2], h[3], { wc: f.wall, frame: f.winFrame, lit: R0() < 0.4, sill: f.lintel, lintel: f.surround ? null : f.lintel });
      if (f.surround) {   // limestone quoined surrounds (1035–39)
        const s = f.surround;
        for (let y = h[2] - 0.1; y < h[3] + 0.1; y += 0.36) { const wq = ((y - h[2]) / 0.36) % 2 < 1 ? 0.26 : 0.17; box(F, 'paint', s, h[0] - wq, h[0], y, Math.min(y + 0.32, h[3] + 0.1), 0, 0.04, 'nlrud'); box(F, 'paint', s, h[1], h[1] + wq, y, Math.min(y + 0.32, h[3] + 0.1), 0, 0.04, 'nlrud'); }
        box(F, 'paint', s, h[0] - 0.3, h[1] + 0.3, h[3] + 0.1, h[3] + 0.42, 0, 0.06, 'nlrud');
      }
      if (f.shutters) { const sw = (h[1] - h[0]) / 2; box(F, 'paint', f.shutters, h[0] - sw - 0.02, h[0] - 0.02, h[2], h[3], 0, 0.04, 'nlrud'); box(F, 'paint', f.shutters, h[1] + 0.02, h[1] + sw + 0.02, h[2], h[3], 0, 0.04, 'nlrud'); }
      if (f.panels) box(F, 'paint', f.panels, h[0], h[1], h[2] - 0.62, h[2] - 0.16, 0, 0.035, 'nlrud');
    }
    if (f.belt) box(F, 'paint', f.belt, -0.02, L + 0.02, f.g - 0.05, f.g + 0.3, 0, 0.08, 'nud');
    // cornice: frieze + stepped crown (+ brackets)
    box(F, 'paint', f.cor.c, 0, L, top - 0.35, top, 0, 0.05, 'nud');
    box(F, 'paint', f.cor.c, -0.02, L + 0.02, top, top + f.cor.h * 0.55, 0, f.cor.d * 0.6, 'nud');
    box(F, 'paint', f.cor.c, -0.02, L + 0.02, top + f.cor.h * 0.55, f.h, 0, f.cor.d, 'nud');
    for (let u = 0.35; u < L - 0.2; u += 1.2) box(F, 'paint', f.cor.c, u - 0.08, u + 0.08, top - 0.3, top + f.cor.h * 0.55, 0, f.cor.d * 0.6, 'nlr');
    // oriels
    for (const o of f.oriels) oriel(F, o, f.g, top, floorYs, f.winFrame === '#efece4' ? '#f2efe8' : f.winFrame, f.cor.c, f.cor.h);
    // fire escape (1023–25)
    if (f.fireEscape) {
      const { u0, u1 } = f.fireEscape, iron = '#1b1c1d';
      floorYs.forEach(([fa], i) => {
        box(F, 'paint', iron, u0, u1, fa + 0.02, fa + 0.08, 0, 0.95, 'nlrud');
        box(F, 'paint', iron, u0, u1, fa + 1.0, fa + 1.05, 0.9, 0.95, 'nlrud');
        for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 6) box(F, 'paint', iron, u - 0.015, u + 0.015, fa + 0.08, fa + 1.0, 0.92, 0.94, 'nlr');
        box(F, 'paint', iron, u0, u0 + 0.03, fa + 0.08, fa + 1.0, 0, 0.95, 'nlr'); box(F, 'paint', iron, u1 - 0.03, u1, fa + 0.08, fa + 1.0, 0, 0.95, 'nlr');
        // stair to the floor above (or drop ladder below the first platform)
        const ya = fa + 0.08, yb = i < floorYs.length - 1 ? floorYs[i + 1][0] : null;
        if (yb) { const P = F.P; K.quad('paint', [P(u0 + 0.3, ya, 0.35), P(u0 + 1.7, yb, 0.35), P(u0 + 1.7, yb, 0.85), P(u0 + 0.3, ya, 0.85)], [0, 1, 0], iron); K.quad('paint', [P(u0 + 0.3, ya, 0.35), P(u0 + 1.7, yb, 0.35), P(u0 + 1.7, yb, 0.85), P(u0 + 0.3, ya, 0.85)], [0, -1, 0], iron); }
      });
    }
    for (const bl of f.balconies || []) for (const [fa] of floorYs) {
      const iron = '#1b1c1d';
      box(F, 'paint', iron, bl.u0, bl.u1, fa + 0.0, fa + 0.06, 0, 0.7, 'nlrud');
      box(F, 'paint', iron, bl.u0, bl.u1, fa + 0.95, fa + 1.0, 0.65, 0.7, 'nlrud');
      for (let u = bl.u0; u <= bl.u1 + 0.01; u += 0.14) box(F, 'paint', iron, u - 0.01, u + 0.01, fa, fa + 0.95, 0.66, 0.69, 'nlr');
    }

    // ---------------------------------------------------------- ground storey
    const gh = [];
    for (const e of f.shop) {
      if (e.kind === 'shop') gh.push([e.u0, e.u1, Y0, e.top]);
      else if (e.kind === 'door' || e.kind === 'arch' || e.kind === 'shutter') gh.push([e.u0, e.u1, 0, e.h]);
      else if (e.kind === 'win') gh.push([e.u0, e.u1, e.y0, e.y1]);
    }
    wallHoles(F, 'brick', f.gwall, 0, L, 0, f.g, gh);
    for (const e of f.shop) {
      if (e.kind === 'shop') {
        const r = 0.3, kh = Y0 + (e.kickH ?? 0.45);
        reveals(F, 'paint', e.frame, e.u0, e.u1, Y0, e.top, r, false);
        face(F, 'paint', e.kick, 'n', e.u0, e.u1, Y0, kh, -r, -r + 0.01);
        aq(F, e.u0, e.u1, kh, e.top - 0.05, -r + 0.015, R[e.img]);
        // frame: posts, transom, door
        const fd = -r + 0.06;
        box(F, 'paint', e.frame, e.u0, e.u0 + 0.1, Y0, e.top, -r, fd, 'nr'); box(F, 'paint', e.frame, e.u1 - 0.1, e.u1, Y0, e.top, -r, fd, 'nl');
        box(F, 'paint', e.frame, e.u0, e.u1, kh - 0.05, kh + 0.03, -r, fd, 'nu');
        box(F, 'paint', e.frame, e.u0, e.u1, e.top - 0.55, e.top - 0.48, -r, fd, 'nud');
        box(F, 'paint', e.frame, e.u0, e.u1, e.top - 0.08, e.top, -r, fd, 'nd');
        if (e.door != null && e.door > 0) {
          const d0 = e.u0 + e.door, d1 = d0 + 0.95;
          face(F, 'paint', e.frame, 'n', d0, d1, Y0, kh, -r + 0.012, -r + 0.02);
          box(F, 'paint', e.frame, d0 - 0.05, d0 + 0.05, Y0, e.top - 0.48, -r, fd + 0.02, 'nlr'); box(F, 'paint', e.frame, d1 - 0.05, d1 + 0.05, Y0, e.top - 0.48, -r, fd + 0.02, 'nlr');
          box(F, 'paint', '#b8bcbe', d1 - 0.2, d1 - 0.17, Y0 + 0.9, Y0 + 1.5, fd, fd + 0.06, 'nlr');
        }
        const span = e.u1 - e.u0;
        for (let k = 1; k < Math.round(span / 1.6); k++) { const u = e.u0 + (span * k) / Math.round(span / 1.6); if (e.door && u > e.u0 + e.door - 0.2 && u < e.u0 + e.door + 1.15) continue; box(F, 'paint', e.frame, u - 0.035, u + 0.035, kh, e.top, -r, fd, 'nlr'); }
        if (e.sign) {   // sign board on the wall above the opening
          const um = (e.u0 + e.u1) / 2, hw = (e.signW ?? (e.u1 - e.u0)) / 2;
          box(F, 'paint', '#2a2a2a', um - hw - 0.03, um + hw + 0.03, e.sy[0] - 0.03, e.sy[1] + 0.03, 0, 0.06, 'nlrud');
          aq(F, um - hw, um + hw, e.sy[0], e.sy[1], 0.065, R[e.sign]);
        }
        if (e.band) face(F, 'paint', e.band, 'n', e.u0, e.u1, e.top + 0.12, f.g - 0.25, 0.02, 0.02);
        if (e.awning) {   // shed awning, printed slope
          const a = e.awning, u0 = e.u0 - 0.05, u1 = e.u1 + 0.05, P = F.P;
          const dn = [F.n[0] * 0.53, 0.85, F.n[1] * 0.53];
          K.quad('paint', [P(u0, a.y1, 0), P(u1, a.y1, 0), P(u1, a.y2, a.d), P(u0, a.y2, a.d)], dn, a.c);
          K.quad('paint', [P(u0, a.y1, 0), P(u1, a.y1, 0), P(u1, a.y2, a.d), P(u0, a.y2, a.d)], [-dn[0], -dn[1], -dn[2]], '#4a281e');
          box(F, 'paint', a.c, u0, u1, a.y2 - a.vh, a.y2, a.d - 0.01, a.d, 'nsd');
          for (const u of [u0, u1]) K.quad('paint', [P(u, a.y1, 0), P(u, a.y2, a.d), P(u, a.y2 - a.vh, a.d), P(u, a.y2 - a.vh * 0.2, 0)], u === u0 ? [-F.t[0], 0, -F.t[1]] : [F.t[0], 0, F.t[1]], a.c);
          if (a.print) {   // print across the slope, lifted 1.5 cm
            const um = (u0 + u1) / 2, hw = Math.min(2.6, (u1 - u0) / 2 - 0.2), s0 = 0.18, s1 = 0.92;
            const q = (u, s) => { const p = P(u, a.y1 + (a.y2 - a.y1) * s, a.d * s); return [p[0] + dn[0] * 0.015, p[1] + dn[1] * 0.015, p[2] + dn[2] * 0.015]; };
            aqRaw([q(um - hw, s1), q(um + hw, s1), q(um + hw, s0), q(um - hw, s0)], dn, R[a.print]);
          }
        }
        if (e.box) {   // box awning with printed front (+ wrap round the corner onto the side street)
          const bx = e.box;
          box(F, 'paint', bx.c, e.u0 - 0.05, L + 0.02, bx.y0, bx.y1, 0, bx.d, 'nlrud');
          aq(F, e.u0 + 0.6, Math.min(L - 0.4, e.u0 + 0.6 + 3.6 * (bx.y1 - bx.y0) / 0.75 * 1.4), bx.y0 + 0.04, bx.y1 - 0.04, bx.d + 0.012, R[bx.print]);
          if (bx.wrap) {
            const S = frame(f.b, [f.b[0] - F.n[0] * 10, f.b[1] - F.n[1] * 10]);   // side street wall, a = this corner
            box(S, 'paint', bx.c, -bx.d, bx.wrap, bx.y0, bx.y1, 0, bx.d, 'nlrud');
            aq(S, 0.2, bx.wrap - 0.2, bx.y0 + 0.04, bx.y1 - 0.04, bx.d + 0.012, R[bx.print]);
            aq(S, 0.3, bx.wrap - 0.2, Y0 + 0.02, 3.0, 0.03, R[e.img]);
            box(S, 'paint', e.frame, 0.3, bx.wrap - 0.2, 3.0, 3.08, 0, 0.06, 'nud');
          }
        }
        if (e.pergola) {   // black steel frame canopy without fabric (1035 SW unit)
          const iron = '#1a1a1a', yp = e.top + 0.25;
          box(F, 'paint', iron, e.u0 - 0.1, e.u1 + 0.1, yp, yp + 0.08, 0.85, 0.95, 'nlrud');
          for (const u of [e.u0 - 0.1, e.u1 + 0.02]) { box(F, 'paint', iron, u, u + 0.08, yp, yp + 0.08, 0, 0.95, 'nlrud'); box(F, 'paint', iron, u, u + 0.08, yp - 0.6, yp, 0, 0.06, 'nlr'); }
          for (let u = e.u0 + 0.4; u < e.u1; u += 0.6) box(F, 'paint', iron, u - 0.02, u + 0.02, yp + 0.08, yp + 0.12, 0, 0.95, 'nlru');
        }
        if (e.poi) shopLabels.push({ name: e.poi, zh: e.zh, p: F.P((e.u0 + e.u1) / 2, 0, 2.5) });
      } else if (e.kind === 'door' || e.kind === 'arch') {
        const r = e.recess ?? 0.25;
        reveals(F, 'brick', f.gwall, e.u0, e.u1, 0, e.h, r, false);
        const w = e.u1 - e.u0;
        if (e.kind === 'arch') {   // round-headed door: fill the spandrels at the wall plane, fan-shaped door top
          const rad = w / 2, yc = e.h - rad, uc = (e.u0 + e.u1) / 2, P = F.P, nn = [F.n[0], 0, F.n[1]], seg = 8;
          for (let k = 0; k < seg; k++) {
            const a0 = Math.PI * (k / seg), a1 = Math.PI * ((k + 1) / seg);
            const pa = (a, ww) => P(uc - Math.cos(a) * rad, yc + Math.sin(a) * rad, ww);
            K.tri('brick', k < seg / 2 ? P(e.u0, e.h, 0) : P(e.u1, e.h, 0), pa(a1, 0), pa(a0, 0), nn, f.gwall);
            K.tri('paint', P(uc, yc, -r), pa(a0, -r), pa(a1, -r), nn, e.c);
          }
          face(F, 'paint', e.c, 'n', e.u0, e.u1, Y0, yc, -r, -r);
          face(F, 'glass', '#2a3238', 'n', e.u0 + w * 0.3, e.u1 - w * 0.3, Y0 + 1.2, yc - 0.1, -r + 0.01, -r + 0.01);
          box(F, 'paint', '#f0efe8', uc - 0.12, uc + 0.12, Y0 + 0.9, Y0 + 1.1, -r, -r + 0.02, 'n');   // round number plaque
          box(F, 'paint', '#d8d6cc', uc - 0.15, uc + 0.15, e.h + 0.35, e.h + 0.65, 0, 0.03, 'nlrud');  // wall lamp disc above
        } else {
          face(F, 'paint', e.c, 'n', e.u0, e.u1, Y0, e.h, -r, -r);
          if (e.transom) { face(F, 'glassLit', '#3e4a55', 'n', e.u0 + 0.08, e.u1 - 0.08, e.h - 0.65, e.h - 0.08, -r + 0.01, -r + 0.01); box(F, 'paint', e.c, e.u0 - 0.2, e.u0, 0, e.h + 0.3, 0, 0.08, 'nlr'); box(F, 'paint', e.c, e.u1, e.u1 + 0.2, 0, e.h + 0.3, 0, 0.08, 'nlr'); box(F, 'paint', e.c, e.u0 - 0.25, e.u1 + 0.25, e.h, e.h + 0.35, 0, 0.12, 'nlrud'); }
          face(F, 'glass', '#2a3238', 'n', e.u0 + w * 0.2, e.u1 - w * 0.2, Y0 + 1.1, e.h - (e.transom ? 0.8 : 0.3), -r + 0.01, -r + 0.01);
          if (e.grille) for (let u = e.u0 + 0.08; u < e.u1; u += 0.12) box(F, 'paint', e.c, u - 0.012, u + 0.012, Y0, e.h, -0.06, -0.03, 'nlr');
        }
      } else if (e.kind === 'shutter') {
        reveals(F, 'brick', f.gwall, e.u0, e.u1, 0, e.h, 0.12, false);
        aq(F, e.u0, e.u1, Y0, e.h, -0.1, R.shutter);
        box(F, 'paint', '#7e8082', e.u0 - 0.05, e.u1 + 0.05, e.h, e.h + 0.35, 0, 0.22, 'nlrud');
        if (e.band) face(F, 'paint', e.band, 'n', e.u0, e.u1, e.h + 0.45, f.g - 0.25, 0.02, 0.02);
      } else if (e.kind === 'win') {
        reveals(F, 'paint', e.frame, e.u0, e.u1, e.y0, e.y1, 0.12);
        aq(F, e.u0, e.u1, e.y0, e.y1, -0.11, R[e.img]);
        box(F, 'paint', e.frame, e.u0, e.u1, e.y1 - 0.06, e.y1, -0.12, -0.07, 'nd'); box(F, 'paint', e.frame, e.u0, e.u1, e.y0, e.y0 + 0.06, -0.12, -0.07, 'nu');
        box(F, 'paint', '#cfcac0', e.u0 - 0.06, e.u1 + 0.06, e.y0 - 0.08, e.y0, -0.12, 0.05, 'nlrud');
      } else if (e.kind === 'paint') {
        const ph = f.shop.filter((q) => q !== e && q.u0 < e.u1 && q.u1 > e.u0).map((q) => (q.kind === 'win' ? [q.u0, q.u1, q.y0, q.y1] : [q.u0, q.u1, 0, q.h ?? q.top ?? 3]));
        const Fp = { ...F, P: (u, y, w) => F.P(u, y, w + 0.012) };
        wallHoles(Fp, 'paint', e.c, e.u0, e.u1, Y0 + 0.25, e.y1, ph);
      } else if (e.kind === 'kiosk') {   // Peña's projecting blue/white kiosk storefront
        const d = e.d, fr = e.frame, H = e.h;
        aq(F, e.u0 + 0.1, e.u1 - 0.1, Y0 + 0.7, H - 0.2, d - 0.02, R[e.img]);
        face(F, 'paint', '#f4f4f2', 'n', e.u0, e.u1, Y0, Y0 + 0.7, d - 0.02, d - 0.02);
        for (const [s, u] of [[-1, e.u0], [1, e.u1]]) {
          const S = frame(F.P(u, 0, s < 0 ? 0 : d).filter((_, i) => i !== 1), F.P(u, 0, s < 0 ? d : 0).filter((_, i) => i !== 1));
          aq(S, 0.05, d - 0.05, Y0 + 0.7, H - 0.2, 0.0, R[e.img]); face(S, 'paint', '#f4f4f2', 'n', 0, d, Y0, Y0 + 0.7, 0, 0);
        }
        for (const u of [e.u0, (e.u0 + e.u1) / 2, e.u1]) box(F, 'paint', fr, u - 0.07, u + 0.07, Y0, H, d - 0.1, d + 0.03, 'nlrud');
        for (const y of [Y0 + 0.68, H - 0.22]) box(F, 'paint', fr, e.u0, e.u1, y, y + 0.08, d - 0.08, d + 0.02, 'nlrud');
        box(F, 'paint', fr, e.u0 - 0.1, e.u1 + 0.1, H - 0.2, H, -0.0, d + 0.12, 'nlrud');
        box(F, 'paint', '#ffffff', e.u0 - 0.1, e.u1 + 0.1, H, H + 0.03, 0, d + 0.12, 'u');
        box(F, 'paint', '#2a2a2a', e.u0 - 0.03, e.u1 + 0.03, e.sy[0] - 0.03, e.sy[1] + 0.03, 0, 0.06, 'nlrud');
        aq(F, e.u0, e.u1, e.sy[0], e.sy[1], 0.065, R[e.sign]);
        const c0 = F.P(e.u0, 0, 0), c1 = F.P(e.u1, 0, d + 0.12), cm = [(c0[0] + c1[0]) / 2, (c0[2] + c1[2]) / 2];
        ctx.colliders.addBox(cm[0], cm[1], e.u1 - e.u0 + 0.2, d + 0.12, Math.atan2(-F.t[1], F.t[0]), 0, H);
        if (e.poi) shopLabels.push({ name: e.poi, zh: e.zh, p: F.P((e.u0 + e.u1) / 2, 0, 2.5) });
      }
    }
  }

  // ---------------------------------------------------------------- massing: side / back walls, roofs, colliders
  const frontSegs = fronts.map(({ f }) => [f.a, f.b]);
  const fpPolys = FOOTPRINTS.map((p) => p.p);
  const frontOf = (id) => FRONTS.find((f) => f.id.includes(id));
  for (const fp of FOOTPRINTS) {
    const ring = outwardRing(fp.p), fr = frontOf(fp.id);
    const g = fr.g, top = fp.h - fr.cor.h, nUp = fr.up, fh = (top - g) / nUp;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      if (frontSegs.some(([p, q]) => onSeg(a, p, q) && onSeg(b, p, q))) continue;
      const F = frame(a, b);
      if (F.L < 0.05) continue;
      // exposed (street / yard) side? -> punched windows; party walls stay blank
      const m = F.P(F.L / 2, 0, 0.8);
      const inMine = fpPolys.some((p) => p !== fp.p && inPoly(m[0], m[2], p));
      const other = !inMine && ctx.footprints?.at ? ctx.footprints.at(m[0], m[2]) : null;
      const exposed = !inMine && !other && F.L >= 3.0;
      const holes = [], wins = [];
      if (exposed) {
        const n = Math.max(1, Math.floor((F.L - 0.8) / 2.5)), sp = F.L / n;
        for (let k = 0; k < n; k++) {
          const u = sp * (k + 0.5);
          for (let j = 0; j < nUp; j++) { const ya = g + j * fh + 0.8, yb = Math.min(g + (j + 1) * fh - 0.45, ya + 1.6); const h = [u - 0.45, u + 0.45, ya, yb]; holes.push(h); wins.push(h); }
          const h0 = [u - 0.45, u + 0.45, 1.2, Math.min(g - 0.5, 2.9)]; holes.push(h0); wins.push(h0);
        }
      }
      wallHoles(F, 'brick', fp.c, 0, F.L, 0, fp.h, holes);
      for (const h of wins) sash(F, h[0], h[1], h[2], h[3], { wc: fp.c, frame: '#e8e6e0', lit: R0() < 0.35, sill: '#c8c0b0' });
      if (exposed) box(F, 'paint', '#5a5652', 0, F.L, fp.h - 0.25, fp.h, 0, 0.12, 'nud');   // coping
    }
    // roof
    const tris = THREE.ShapeUtils.triangulateShape(fp.p.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const [i, j, k] of tris) K.tri('paint', [fp.p[i][0], fp.h, fp.p[i][1]], [fp.p[j][0], fp.h, fp.p[j][1]], [fp.p[k][0], fp.h, fp.p[k][1]], [0, 1, 0], '#3d3e40');
    // parapet lip round the roof + rooftop clutter (hatch, chimney) — aerial: dark flat roofs, hatches, chimneys
    const cx = fp.p.reduce((s, q) => s + q[0], 0) / fp.p.length, cz = fp.p.reduce((s, q) => s + q[1], 0) / fp.p.length;
    const Fr = frame([cx, cz], [cx + fr.b[0] - fr.a[0], cz + fr.b[1] - fr.a[1]]);
    box(Fr, 'paint', '#6c6a66', -0.5, 0.5, fp.h, fp.h + 0.6, -0.5, 0.5, 'nslru');
    box(Fr, 'paint', '#7a4a3a', -2.4, -1.8, fp.h, fp.h + 1.3, 2.0, 2.8, 'nslru');
    ctx.colliders.addPolygon(fp.p, 0, fp.h);
  }

  // ---------------------------------------------------------------- flush
  const brickTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, 512, 512);
    const r = rng(77), rows = 26, ch = 512 / rows, bw = 512 / 10;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 11; x++) { const v = 175 + r() * 80; g.fillStyle = `rgb(${v},${v * 0.98},${v * 0.96})`; g.fillRect(x * bw + (y % 2) * bw / 2 + 1.5, y * ch + 1.5, bw - 3, ch - 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  })();
  const mats = {
    brick: new THREE.MeshStandardMaterial({ vertexColors: true, map: brickTex, roughness: 0.9 }),
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1, emissive: new THREE.Color('#7088a0'), emissiveIntensity: 0.22 }),
    glassLit: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1, emissive: new THREE.Color('#7088a0'), emissiveIntensity: 0.22 }),
  };
  let calls = 0, tris = 0;
  for (const [key, bk] of Object.entries(K.b)) {
    if (!bk.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(bk.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(bk.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mats[key]); m.name = 'tremont-west:' + key;
    m.castShadow = key === 'brick' || key === 'paint'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    ctx.scene.add(m); calls++; tris += bk.p.length / 9;
  }
  if (AT.length) {
    const pos = [], nrm = [], uv = [];
    for (const q of AT) { pos.push(...q.p); for (let i = 0; i < 6; i++) nrm.push(...q.n); uv.push(...q.uv); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, atlasMat); m.name = 'tremont-west:atlas'; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    ctx.scene.add(m); calls++; tris += pos.length / 9;
  }
  const warm = new THREE.Color('#ffd49a'), sky = new THREE.Color('#7088a0');
  ctx.time.onChange((t) => {
    atlasMat.emissiveIntensity = 0.08 + 1.1 * t.night;
    mats.glass.emissiveIntensity = 0.22 * (1 - t.night * 0.85);
    mats.glassLit.emissive.copy(sky).lerp(warm, t.night); mats.glassLit.emissiveIntensity = 0.22 * (1 - t.night) + 1.0 * t.night;
  });

  // ---------------------------------------------------------------- labels
  for (const s of shopLabels) ctx.labels.add({ kind: 'shop', name: s.name, zh: s.zh, x: s.p[0], z: s.p[2] });
  ctx.labels.add({ kind: 'area', name: meta.name, zh: meta.zh, x: 305, z: 350, radius: 30, teleport: { x: 301.0, z: 372.5, yaw: (38 * Math.PI) / 180 } });
  console.log('[shopblocks/tremont-west-1013-1055]', 'draw calls', calls, 'tris', Math.round(tris));
}
