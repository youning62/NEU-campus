// West Village A South (西村A南楼) — 510 Parker St, the 6–7 storey L-shaped wing of West Village A along Parker St and
// Ruggles St. Spec: research/buildings/west-village-a-south/spec.md. Massing: BPDA BOS-XQKI8-9O37T-90SKZ (shared with
// A North, split along the OSM party wall): main roof 21.5 m (+ coping ring 23.0), 8 m deep strip along Ruggles St +
// rounded SW corner one storey lower (19.0 m), round rooftop screen drum (top 27.5 m) right above the gateway.
// Facades (Mapillary 2024–2026): banded salmon cast stone (same material as A North), light-grey framed punched windows
// (single / double), tall paired ground-floor windows, storefront glazing at the north end of Parker St, a 4-storey
// gateway passage through the building (grey metal siding, downlights, glazed entrance vestibule) with a white-framed
// bay window above, "NORTHEASTERN" / "UNIVERSITY" letters in the parapet band, glazed corner bays at the Tavern Way end,
// glazed column on Ruggles St, dark brown coping.
import { getKit, clipHalf } from './_kit/index.js';
import { pointInPoly } from '../../../core/util.js';

export const meta = {
  name: 'West Village A South', zh: '西村A南楼', region: 'westvillage',
  sources: ['mapillary:1475555867882168', 'mapillary:2120866378558490', 'mapillary:2652626788521995',
    'mapillary:2730405774104751', 'mapillary:4423344884571334', 'mapillary:1461450745338098',
    'mapillary:1127431666809466', 'mapillary:1839802317360044', 'mapillary:1338155826875727',
    'mapillary:4074988496129514', 'mapillary:1174809355500214', 'mapillary:1824201672120293',
    'mapillary:1538273094803064', 'mapillary:738150960185994', 'mapillary:2043678207017855',
    'bpda:BOS-XQKI8-9O37T-90SKZ', 'bpda:ortho-2023', 'esri:world-imagery (reference only)'],
};
export const replaces = ['r11777451'];

// ------------------------------------------------------------------- palette (shared with A North -> same materials)
const WALL = '#d2a68e', COURSE = 0.68;               // salmon cast stone, horizontal joints every ~0.68 m (A North key)
const FRAME = '#c3c6c4', GLASS = '#9cadb8';          // light grey frames, pale low-saturation glass (= A North after review)
const SF_FRAME = '#e1e3e2', SF_GLASS = '#b0bfc6';    // storefront (= A North)
const WFRAME = '#e6e6e2';                            // white frames of the paired ground-floor windows
const BAND_A = '#d2a68e', BAND_B = '#dab49b';        // alternating salmon / tan cast-stone courses
const SIDING_G = '#909294';                          // gateway walls: grey horizontal metal siding
const SIDING = '#c3c6c6';                            // gateway: light-grey horizontal metal siding
const WHITE = '#e8e6e0', CAP = '#5b3b2f', ROOF = '#4b4a47', LEDGE = '#cdab96';

// ------------------------------------------------------------------- vertical rhythm (BPDA 21.5 / 19.0, 7 / 6 storeys)
const G = 4.46, FH = 2.85;
const Y = (f) => (f <= 0 ? 0 : G + (f - 1) * FH);   // base of storey f (0 = ground)
const TOP7 = Y(7), TOP6 = Y(6);                      // 21.56 / 18.71 roof slabs
const PAR7 = 22.45, CAP7 = 23.0, PAR6 = 19.0, CAP6 = 19.45;
const PH = Y(4);                                     // gateway clear height (storeys 1–4 open) = 13.0
const SF_H = 3.7;
const WIN = { w: 1.25, h: 1.55, sill: 0.8 }, DBL = { w: 2.45, h: 1.55, sill: 0.8 };

// known corners of the OSM ring
const C_PN = [-314.9, 228.3], C_QN = [-302.6, 241.0], C_SE = [-315.9, 319.5], C_SW = [-344.8, 303.7];
const C_V = [-329.3, 266.2], C_IN = [-326.9, 292.9], C_NE = [-307.3, 303.5];

// ------------------------------------------------------------------- polyline helpers
function nearestIdx(p, q) { let b = 0, bd = 1e9; p.forEach((v, i) => { const d = Math.hypot(v[0] - q[0], v[1] - q[1]); if (d < bd) { bd = d; b = i; } }); return b; }
function pathBetween(ring, i, j, avoid) {
  const n = ring.length, fwd = [], bwd = [];
  for (let k = i; ; k = (k + 1) % n) { fwd.push(k); if (k === j) break; }
  for (let k = i; ; k = (k - 1 + n) % n) { bwd.push(k); if (k === j) break; }
  return (fwd.includes(avoid) ? bwd : fwd).map((k) => ring[k]);
}
function run(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L[L.length - 1];
  const at = (s) => {
    s = Math.max(0, Math.min(len, s));
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  };
  const sOf = (q) => {   // arc length of the nearest point
    let best = 0, bd = 1e9;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l2));
      const d = Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]);
      if (d < bd) { bd = d; best = L[i - 1] + t * Math.sqrt(l2); }
    }
    return best;
  };
  return { pts, len, at, sOf };
}
function hash(i) { let x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export async function build(ctx) {
  const THREE = ctx.THREE;
  const K = getKit(ctx), B = K.builder('west-village-a-south');
  const fp = K.footprint('r11777451');
  if (!fp) { console.warn('[b/westvillage/west-village-a-south] footprint r11777451 missing'); return; }
  const P = fp.p;

  // ---- materials (same keys + definitions as A North -> shared)
  // private banded stone (lead review: alternating salmon/tan courses, subtle) + grey siding with horizontal lines
  const stripes = (T, bands, joint, noise) => {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), px = N / T;
    let y = 0; let k = 0;
    while (y < T - 1e-6) { const [h, col] = bands[k % bands.length]; g.fillStyle = col; g.fillRect(0, N - (y + h) * px, N, h * px + 1); g.fillStyle = joint; g.fillRect(0, N - (y + h) * px, N, 1.2); y += h; k++; }
    for (let i = 0; i < 900; i++) { const v = Math.sin(i * 12.9898) * 43758.5453; const r = v - Math.floor(v); g.fillStyle = `rgba(${r < 0.5 ? '0,0,0' : '255,255,255'},${noise})`; g.fillRect((i * 37) % N, (i * 91 + Math.floor(r * 97)) % N, 3 + (i % 5), 1 + (i % 2)); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / T, 1 / T); t.anisotropy = 8;
    return t;
  };
  { const m = K.mat('wvasBand', { color: '#ffffff', rough: 0.85 }); if (!m.map) { m.map = stripes(COURSE * 2, [[COURSE, BAND_A], [COURSE, BAND_B]], 'rgba(120,80,64,0.35)', 0.04); m.needsUpdate = true; } }
  { const m = K.mat('wvasSiding', { color: '#ffffff', rough: 0.75, metal: 0 }); if (!m.map) { m.map = stripes(0.15 * 8, [[0.15, SIDING_G]], 'rgba(40,44,48,0.55)', 0.03); m.needsUpdate = true; } }
  K.mat('wvaWhite', { color: WHITE, rough: 0.7 });
  K.mat('wvaCap', { color: CAP, rough: 0.55, metal: 0.25 });
  K.mat('wvaRoof', { color: ROOF, rough: 0.95 });
  K.mat('wvaLedge', { color: LEDGE, rough: 0.85 });
  const S = 'wvasBand';

  // ---- atlas cells (cWin / cStore identical to A North's specs -> deduplicated)
  const cWin = K.cell({ type: 'glass', cw: WIN.w, ch: WIN.h, glass: GLASS, frame: FRAME, frameW: 0.1, mv: 1, mh: [], blinds: 0.45 });
  const cDbl = K.cell({ type: 'glass', cw: DBL.w, ch: DBL.h, glass: GLASS, frame: FRAME, frameW: 0.1, mvAt: [0.25, 0.5, 0.75], mh: [], blinds: 0.45 });
  const cWinG = K.cell({ type: 'glass', cw: WIN.w, ch: 2.0, glass: GLASS, frame: FRAME, frameW: 0.1, mv: 1, mh: [0.62], blinds: 0.35 });
  const cDblG = K.cell({ type: 'glass', cw: DBL.w, ch: 2.0, glass: GLASS, frame: FRAME, frameW: 0.1, mvAt: [0.25, 0.5, 0.75], mh: [0.62], blinds: 0.35 });
  const cStore = K.cell({ type: 'glass', cw: 1.2, ch: SF_H - 0.5, glass: SF_GLASS, frame: SF_FRAME, frameW: 0.09, mv: 0, mh: [0.13, 0.6], blinds: 0.15 });
  // tall paired ground-floor window: two lights with a light pier between, 6-light lower sash
  // paired ground-floor window (f3_0/f3_1): two 2x3-light windows in white frames with a white pier between
  const pairLight = (u0, u1) => ({ r: [u0, 0.07, u1, 1.93], mv: 1, mh: [0.333, 0.667], frame: WFRAME, frameW: 0.05, glass: GLASS, blinds: 0.3 });
  const cPair = K.cell({ cw: 2.3, ch: 2.0, wall: WFRAME, tex: 'plain', openings: [pairLight(0.07, 1.06), pairLight(1.24, 2.23)] });
  const cCurt = K.cell({ type: 'glass', cw: 1.5, ch: FH, glass: GLASS, frame: SF_FRAME, frameW: 0.08, mv: 1, mh: [0.32] });
  const cBay = K.cell({ type: 'glass', cw: 3.0, ch: 2 * FH - 0.5, glass: GLASS, frame: WHITE, frameW: 0.12, mv: 3, mh: [0.12, 0.42, 0.6, 0.9] });

  // ---- edges
  function E(a, b) {
    let e = K.edge(a, b);
    if (pointInPoly(e.mid[0] + e.nx * 0.4, e.mid[1] + e.nz * 0.4, P)) e = K.edge(b, a);
    return e;
  }
  function chords(r, s0, s1, bw) {
    const n = Math.max(1, Math.round((s1 - s0) / bw)), out = [];
    for (let k = 0; k < n; k++) out.push(E(r.at(s0 + ((s1 - s0) * k) / n), r.at(s0 + ((s1 - s0) * (k + 1)) / n)));
    return out;
  }
  function slab(e, u0, u1, y0, y1, out, inset, k) {
    const [cx, cz] = K.at(e, (u0 + u1) / 2, (out - inset) / 2);
    B.box(u1 - u0, y1 - y0, out + inset, cx, y0, cz, e.angle, k);
  }
  /** raw triangles (world [x,y,z] triples) with a constant normal -> builder */
  function tris(k, verts, n) {
    const g = new THREE.BufferGeometry(), pos = [], nrm = [], uv = [];
    for (const v of verts) { pos.push(v[0], v[1], v[2]); nrm.push(n[0], n[1], n[2]); uv.push(v[0] + v[2], v[1]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    B.add(k, g);
  }
  const W3 = (e, u, y, off = 0) => { const [x, z] = K.at(e, u, off); return [x, y, z]; };

  let colN = 0;   // running window-column counter (single / double pattern)
  const PAT = 'SDSSDSDSSD';
  /** facade zone on run r between s0..s1. o: {bw, nf: 6|7, ground: 'store'|'pair'|'wall'|'none', upper: 'punch'|'curtain',
   *  curtFrom (storey index where curtain glazing starts), yFrom (upper walls start), skip(e,i,row)->bool, cap} */
  function zone(r, s0, s1, o) {
    if (s1 - s0 < 0.05) return [];
    const es = chords(r, s0, s1, o.bw || 3.1);
    es.forEach((e, i) => {
      const L = e.len, nf = o.nf || 7, top = nf === 7 ? TOP7 : TOP6, par = nf === 7 ? PAR7 : PAR6, cap = nf === 7 ? CAP7 : CAP6;
      const type = PAT[colN++ % PAT.length];
      // ground storey
      if (o.ground === 'store') {
        B.wall(e, 0, L, 0, 0.35, 'wvaCap');
        B.grid(e, { u0: 0, u1: L, y0: 0.35, y1: SF_H, cols: Math.max(1, Math.round(L / 1.2)), rows: 1, cell: cStore, off: 0.0, litP: 0.6 });
        B.ledge(e, -0.02, L + 0.02, SF_H, SF_H + 0.12, 0.08, 'wvaWhite');
        B.wall(e, 0, L, SF_H + 0.12, G, S);
      } else if (o.ground === 'pair') {
        const w = Math.min(2.3, L - 0.5);
        B.punched(e, { y0: 0, y1: G, cols: 1, rows: 1, wall: S, litP: 0.4,
          win: L < 1.8 ? null : (L > 2.2 && i % 3 !== 1 ? { w, h: 2.0, sill: 0.9, cell: cPair, depth: 0.22 } : { w: WIN.w, h: 2.0, sill: 0.9, cell: cWinG, depth: 0.22 }),
          sill: { k: 'wvaLedge', h: 0.1, out: 0.06, ext: 0.06 } });
        if (L > 2.2 && i % 3 !== 1 && hash(colN * 7.3) < 0.35) {        // AC sleeve in the lower lights (f3_1)
          const [x, z] = K.at(e, L / 2 + (hash(colN) < 0.5 ? -0.58 : 0.58), -0.17);
          B.box(0.7, 0.45, 0.14, x, 0.97, z, e.angle, 'mech');
        }
      } else if (o.ground === 'punch') {   // Ruggles St / quad: ground windows like the upper ones, a bit taller
        B.punched(e, { y0: 0, y1: G, cols: 1, rows: 1, wall: S, litP: 0.4, depth: 0.2,
          win: L < 1.8 ? null : (type === 'D' && L > 2.9 ? { w: DBL.w, h: 2.0, sill: 1.1, cell: cDblG } : { w: WIN.w, h: 2.0, sill: 1.1, cell: cWinG }),
          sill: { k: 'wvaLedge', h: 0.08, out: 0.05, ext: 0.05 } });
      } else if (o.ground === 'wall') B.wall(e, 0, L, 0, G, S);
      // upper storeys
      const y0 = o.yFrom ?? G, f0 = Math.round((y0 - G) / FH) + 1, cf = o.upper === 'curtain' ? (o.curtFrom ?? 2) : nf;
      if (cf > f0) {
        B.punched(e, { y0, y1: Y(cf), cols: 1, rows: cf - f0, wall: S, depth: 0.2, litP: 0.35,
          win: (c, row) => {
            if (o.skip && o.skip(e, i, f0 + row)) return null;
            if (L < 1.8) return null;
            const dbl = type === 'D' && L > 2.9 && !(row === cf - f0 - 1 && hash(colN) < 0.3);
            return dbl ? { ...DBL, cell: cDbl } : { ...WIN, cell: cWin };
          },
          sill: { k: 'wvaLedge', h: 0.07, out: 0.05, ext: 0.05 } });
      }
      if (cf < nf) {
        B.grid(e, { u0: 0, u1: L, y0: Y(cf), y1: top, cols: Math.max(1, Math.round(L / 1.5)), rows: nf - cf, cell: cCurt, off: 0.0, litP: 0.4 });
        for (let f = cf; f <= nf; f++) slab(e, -0.05, L + 0.05, Y(f) - 0.12, Y(f) + 0.18, 0.25, 0.05, 'wvaWhite');
      }
      // parapet band + dark coping (rounded eave reads as a thin dark cap)
      if (o.cap !== false) {
        B.wall(e, 0, L, top, par, S);
        slab(e, -0.03, L + 0.03, par, cap, 0.35, 0.3, 'wvaCap');
      }
    });
    return es;
  }

  // ---- split the ring into runs
  const iPN = nearestIdx(P, C_PN), iQN = nearestIdx(P, C_QN), iSE = nearestIdx(P, C_SE);
  const OUT = run(pathBetween(P, iSE, iPN, iQN));     // SE corner -> Ruggles St -> SW corner -> Parker St -> A North
  const QUAD = run(pathBetween(P, iQN, iSE, iPN));    // A North -> quad (convex) -> inner corner -> leg N face -> Tavern Way
  const sSW = OUT.sOf(C_SW), sV = OUT.sOf(C_V);

  // ---- south face frame (Ruggles St): setback line of the 7th storey (8 m behind) + cut where the east block rises
  const sf = { a: C_SW, b: C_SE }, sfL = Math.hypot(sf.b[0] - sf.a[0], sf.b[1] - sf.a[1]);
  const tE = [(sf.b[0] - sf.a[0]) / sfL, (sf.b[1] - sf.a[1]) / sfL];
  let nIn = [tE[1], -tE[0]];
  { const m = [(sf.a[0] + sf.b[0]) / 2 + nIn[0] * 2, (sf.a[1] + sf.b[1]) / 2 + nIn[1] * 2]; if (!pointInPoly(m[0], m[1], P)) nIn = [-nIn[0], -nIn[1]]; }
  const SETBACK = 8.0, CUT = 26.0;
  const dIn = (p) => (p[0] - sf.a[0]) * nIn[0] + (p[1] - sf.a[1]) * nIn[1];
  const cS = [sf.a[0] + tE[0] * CUT, sf.a[1] + tE[1] * CUT];                  // cut point on the south face
  const cIn = [cS[0] + nIn[0] * SETBACK, cS[1] + nIn[1] * SETBACK];           // setback / cut corner
  const sCut = OUT.sOf(cS);
  let sSetW = sSW; while (sSetW < OUT.len && dIn(OUT.at(sSetW)) < SETBACK) sSetW += 0.05;
  const pSetW = OUT.at(sSetW);
  const cNorm = nIn[0] * sf.a[0] + nIn[1] * sf.a[1] + SETBACK, cCut = tE[0] * cS[0] + tE[1] * cS[1];
  const north7 = clipHalf(P, -nIn[0], -nIn[1], -cNorm);
  const strip6 = clipHalf(clipHalf(P, nIn[0], nIn[1], cNorm), tE[0], tE[1], cCut);
  const east7 = clipHalf(clipHalf(P, nIn[0], nIn[1], cNorm), -tE[0], -tE[1], -cCut);

  // ---- gateway passage (Parker St -> quad), centred on the facade kink at C_V
  const HW = 3.3, sA = sV - HW, sB = sV + 3.0;      // gateway jambs (Blender model, pose-fitted f3_1 / f2_0)           // sA = south jamb, sB = north jamb (s grows northward)
  const A1 = OUT.at(sA), A2 = OUT.at(sB);
  let d = [-(A2[1] - A1[1]), A2[0] - A1[0]]; { const l = Math.hypot(d[0], d[1]); d = [d[0] / l, d[1] / l]; }
  { const m = [(A1[0] + A2[0]) / 2 + d[0] * 2, (A1[1] + A2[1]) / 2 + d[1] * 2]; if (!pointInPoly(m[0], m[1], P)) d = [-d[0], -d[1]]; }
  d = [0.55 / Math.hypot(0.55, 0.835), 0.835 / Math.hypot(0.55, 0.835)];   // measured passage axis (Blender model, f2_0 pose)
  const rayHit = (p) => {
    let best = 1e9;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1];
      const den = d[0] * ez - d[1] * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den;
      if (t > 1 && u >= 0 && u <= 1 && t < best) best = t;
    }
    return [p[0] + d[0] * best, p[1] + d[1] * best];
  };
  const Q1 = rayHit(A1), Q2 = rayHit(A2);
  const sQ1 = QUAD.sOf(Q1), sQ2 = QUAD.sOf(Q2), sQa = Math.min(sQ1, sQ2), sQb = Math.max(sQ1, sQ2);
  const R = 2.2;   // rounded upper corners of the gateway opening

  /** gateway face: wall above the opening (punched storeys 5-7) + rounded-corner fillets with soffit returns */
  function gateFace(r, s0, s1, opt = {}) {
    const es = zone(r, s0, s1, { bw: (s1 - s0) / 4, nf: 7, ground: 'none', yFrom: PH, skip: opt.skip });
    for (const [sj, dir] of [[s0, 1], [s1, -1]]) {
      const e = E(r.at(sj), r.at(sj + dir * R)); // u=0 at the jamb only if the chord runs from it
      const u0 = Math.hypot(e.a[0] - r.at(sj)[0], e.a[1] - r.at(sj)[1]) < 0.01 ? 0 : e.len, du = u0 === 0 ? 1 : -1;
      const N = 7, arc = [];   // quarter circle centred at (jamb + R, PH - R): from (jamb, PH-R) to (jamb+R, PH)
      for (let k = 0; k <= N; k++) { const t = (k / N) * Math.PI / 2; arc.push([u0 + du * (R - R * Math.cos(t)), PH - R + R * Math.sin(t)]); }
      const corner = [u0, PH], n = [e.nx, 0, e.nz];
      for (let k = 0; k < N; k++) {
        const pa = W3(e, corner[0], corner[1], 0.002), pb = W3(e, arc[k][0], arc[k][1], 0.002), pc = W3(e, arc[k + 1][0], arc[k + 1][1], 0.002);
        const v1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], v2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
        const nn = [v1[1] * v2[2] - v1[2] * v2[1], v1[2] * v2[0] - v1[0] * v2[2], v1[0] * v2[1] - v1[1] * v2[0]];
        const front = nn[0] * n[0] + nn[2] * n[2] > 0 ? [pa, pb, pc] : [pa, pc, pb];
        tris(S, front, n);
        // soffit return under the arc (0.5 m deep), facing the arc centre
        const qa = W3(e, arc[k][0], arc[k][1], 0), qb = W3(e, arc[k + 1][0], arc[k + 1][1], 0);
        const ra = W3(e, arc[k][0], arc[k][1], -0.5), rb = W3(e, arc[k + 1][0], arc[k + 1][1], -0.5);
        const tm = ((k + 0.5) / N) * Math.PI / 2;
        const inU = du * Math.cos(tm), inY = -Math.sin(tm);    // direction from arc toward its centre (local)
        const nw = [e.tx * inU, inY, e.tz * inU];
        const w1 = [qb[0] - qa[0], qb[1] - qa[1], qb[2] - qa[2]], w2 = [ra[0] - qa[0], ra[1] - qa[1], ra[2] - qa[2]];
        const mm = [w1[1] * w2[2] - w1[2] * w2[1], w1[2] * w2[0] - w1[0] * w2[2], w1[0] * w2[1] - w1[1] * w2[0]];
        const ok = mm[0] * nw[0] + mm[1] * nw[1] + mm[2] * nw[2] > 0;
        tris('wvaCap', ok ? [qa, qb, ra, qb, rb, ra] : [qa, ra, qb, qb, ra, rb], nw);
      }
    }
    return es;
  }

  // ================================================================ OUTER RUN: Ruggles St, SW corner, Parker St
  const ST = { bw: 3.1 };
  zone(OUT, 0, 3.8, { bw: 3.8, nf: 7, ground: 'punch', upper: 'curtain', curtFrom: 2 });               // SE glazed corner bay
  zone(OUT, 3.8, sCut, { ...ST, nf: 7, ground: 'punch' });
  const sGC = sSW - 14.5;                                                                               // glazed column (f4_0)
  zone(OUT, sCut, sGC - 1.5, { ...ST, nf: 6, ground: 'punch' });
  zone(OUT, sGC - 1.5, sGC + 1.5, { bw: 3.0, nf: 6, ground: 'punch', upper: 'curtain', curtFrom: 3 });
  zone(OUT, sGC + 1.5, sSW, { ...ST, nf: 6, ground: 'punch' });
  zone(OUT, sSW, sSetW, { bw: 2.7, nf: 6, ground: 'punch' });                                          // rounded SW corner
  zone(OUT, sSetW, sA, { ...ST, nf: 7, ground: 'pair' });
  // gateway; white-framed 2-storey bay window above it (storeys 6-7, 3rd chord from the south)
  const gateEs = gateFace(OUT, sA, sB, { skip: (e, i, f) => i === 2 && f >= 6 });
  {
    const e = gateEs[2], u = e.len / 2, bw = 3.0, out = 0.45, y0 = Y(5) + 0.15, y1 = TOP7 - 0.2;
    const ef = K.edge(K.at(e, u - bw / 2, out), K.at(e, u + bw / 2, out)); ef.nx = e.nx; ef.nz = e.nz; ef.angle = e.angle;
    B.grid(ef, { u0: 0, u1: bw, y0: y0 + 0.25, y1: y1 - 0.25, cols: 1, rows: 1, cell: cBay, off: 0, litP: 0.6 });
    slab(e, u - bw / 2 - 0.05, u + bw / 2 + 0.05, y0, y0 + 0.25, out + 0.05, 0.0, 'wvaWhite');
    slab(e, u - bw / 2 - 0.05, u + bw / 2 + 0.05, y1 - 0.25, y1, out + 0.05, 0.0, 'wvaWhite');
    slab(e, u - bw / 2 - 0.12, u - bw / 2, y0, y1, out + 0.05, 0.0, 'wvaWhite');
    slab(e, u + bw / 2, u + bw / 2 + 0.12, y0, y1, out + 0.05, 0.0, 'wvaWhite');
    B.wall(e, u - bw / 2, u + bw / 2, Y(5), TOP7, S, -0.01);
  }
  const sStore = sB + 8.0;
  zone(OUT, sB, sStore, { ...ST, nf: 7, ground: 'pair' });
  zone(OUT, sStore, OUT.len, { ...ST, nf: 7, ground: 'store' });

  // signage: NORTHEASTERN (north of the gateway) / UNIVERSITY (south) in the parapet band
  for (const [text, s] of [['NORTHEASTERN', sB + 4.6], ['UNIVERSITY', sA - 4.2]]) {
    const e = E(OUT.at(s - 3), OUT.at(s + 3)), [x, z] = K.at(e, e.len / 2, 0.04);
    B.sign(text, { x, z, y: TOP7 + 0.12, rotY: e.angle, h: 0.62, style: 'serif' });
  }

  // ================================================================ QUAD RUN (aerial + oblique views only)
  zone(QUAD, 0, sQa, { ...ST, nf: 7, ground: 'punch' });
  gateFace(QUAD, sQa, sQb);
  const sIn = QUAD.sOf(C_IN), sNE = QUAD.sOf(C_NE);
  zone(QUAD, sQb, sIn, { ...ST, nf: 7, ground: 'punch' });
  zone(QUAD, sIn, sNE, { ...ST, nf: 7, ground: 'punch' });
  zone(QUAD, sNE, sNE + 3.6, { bw: 3.6, nf: 7, ground: 'punch', upper: 'curtain', curtFrom: 2 });     // NE glazed corner
  zone(QUAD, sNE + 3.6, QUAD.len - 3.6, { ...ST, nf: 7, ground: 'punch' });
  zone(QUAD, QUAD.len - 3.6, QUAD.len, { bw: 3.6, nf: 7, ground: 'punch', upper: 'curtain', curtFrom: 2 }); // SE glazed corner

  // ================================================================ GATEWAY interior
  {
    const mid = [(A1[0] + A2[0] + Q1[0] + Q2[0]) / 4, (A1[1] + A2[1] + Q1[1] + Q2[1]) / 4];
    const T = (a, b) => { const e = K.edge(a, b); return (mid[0] - e.mid[0]) * e.nx + (mid[1] - e.mid[1]) * e.nz > 0 ? e : K.edge(b, a); };
    const eS = T(A1, Q1), eN = T(A2, Q2);
    for (const [e, south] of [[eS, true], [eN, false]]) {
      const L = e.len;
      // storeys 2-4: punched windows in the siding
      B.punched(e, { y0: G, y1: PH, cols: Math.max(1, Math.round(L / 3.2)), rows: 3, wall: 'wvasSiding', depth: 0.15, litP: 0.4,
        win: { ...WIN, cell: cWin } });
      if (south) {
        // glazed entrance vestibule near the quad end + dark canopy (f6_2 / f2_1)
        const fromStreet = Math.hypot(e.a[0] - A1[0], e.a[1] - A1[1]) < 0.05;
        const v0 = fromStreet ? L - 8.5 : 1.0, v1 = v0 + 7.5;
        B.wall(e, 0, v0, 0, G, 'wvasSiding'); B.wall(e, v1, L, 0, G, 'wvasSiding'); B.wall(e, v0, v1, SF_H, G, 'wvasSiding');
        B.grid(e, { u0: v0, u1: v1, y0: 0, y1: SF_H, cols: 6, rows: 1, cell: cStore, off: 0.0, litP: 0.9 });
        slab(e, v0 - 0.3, v1 + 0.3, SF_H, SF_H + 0.45, 1.4, 0.0, 'wvaCap');
        for (const f of [0.25, 0.75]) { const [x, z] = K.at(e, v0 + (v1 - v0) * f, 0.8); B.box(0.5, 0.04, 0.5, x, SF_H - 0.04, z, e.angle, 'lamp'); }
        const [sx, sz] = K.at(e, (v0 + v1) / 2, 1.42);
        B.sign('WEST VILLAGE A', { x: sx, z: sz, y: SF_H + 0.08, rotY: e.angle, h: 0.3, style: 'white', off: 0.0 });
      } else {
        B.punched(e, { y0: 0, y1: G, cols: Math.max(1, Math.round(L / 3.2)), rows: 1, wall: 'wvasSiding', depth: 0.15, litP: 0.4,
          win: (c) => (c % 2 ? { w: 1.2, h: 2.6, sill: 0.6, cell: cWin } : null) });
      }
    }
    // soffit + downlights
    B.flat([A1, A2, Q2, Q1], PH, 'wvaCap', [], true);
    for (const t of [0.15, 0.32, 0.5, 0.68, 0.85]) for (const f of [0.3, 0.7]) {
      const a = [A1[0] + (A2[0] - A1[0]) * f, A1[1] + (A2[1] - A1[1]) * f], b = [Q1[0] + (Q2[0] - Q1[0]) * f, Q1[1] + (Q2[1] - Q1[1]) * f];
      B.cyl(0.14, 0.14, 0.05, a[0] + (b[0] - a[0]) * t, PH - 0.05, a[1] + (b[1] - a[1]) * t, 8, 'lamp');
    }
  }

  // ================================================================ 7th-storey setback above the Ruggles St strip
  {
    const ew = E(pSetW, cIn), L = ew.len;   // setback wall faces south
    B.punched(ew, { y0: TOP6, y1: TOP7, cols: Math.max(1, Math.round(L / 3.1)), rows: 1, wall: S, depth: 0.2, litP: 0.35, win: { ...WIN, cell: cWin } });
    B.wall(ew, 0, L, TOP7, PAR7, S);
    slab(ew, -0.03, L + 0.03, PAR7, CAP7, 0.35, 0.3, 'wvaCap');
    const ec = E(cIn, cS);                  // west side of the east block above the strip roof
    B.wall(ec, 0, ec.len, TOP6, PAR7, S);
    slab(ec, -0.03, ec.len + 0.03, PAR7, CAP7, 0.35, 0.3, 'wvaCap');
  }

  // ================================================================ ROOF
  B.flat(north7, TOP7, 'wvaRoof'); B.flat(east7, TOP7, 'wvaRoof'); B.flat(strip6, TOP6, 'wvaRoof');
  {
    // round rooftop screen drum above the gateway (BPDA ring top 27.5, Esri: open ring with mech units inside)
    const dc = [-322.8, 268.2], dr = 7.6, top = 27.4, N = 40;
    const ring = (r, inward) => {
      const pts = []; for (let k = 0; k <= N; k++) { const t = (k / N) * Math.PI * 2; pts.push([dc[0] + Math.cos(t) * r, dc[1] + Math.sin(t) * r]); }
      for (let k = 0; k < N; k++) {
        let e = K.edge(pts[k], pts[k + 1]);
        const outward = (e.mid[0] - dc[0]) * e.nx + (e.mid[1] - dc[1]) * e.nz > 0;
        if (outward === !!inward) e = K.edge(pts[k + 1], pts[k]);
        B.wall(e, 0, e.len, TOP7, top, inward ? 'mech' : 'wvasSiding');
      }
    };
    ring(dr, false); ring(dr - 0.25, true);
    const ann = []; for (let k = 0; k < N; k++) { const t = (k / N) * Math.PI * 2; ann.push([dc[0] + Math.cos(t) * dr, dc[1] + Math.sin(t) * dr]); }
    const hole = ann.map(([x, z]) => [dc[0] + (x - dc[0]) * (dr - 0.25) / dr, dc[1] + (z - dc[1]) * (dr - 0.25) / dr]);
    B.flat(ann, top, 'wvaCap', [hole]);
    B.roofUnits([[-321.0, 266.0, 3.2, 2.2, 2.4, 0.45], [-325.0, 271.5, 2.6, 1.6, 1.8, 0.45], [-319.5, 271.0, 1.6, 1.6, 1.4, 0.4]], TOP7);
    ctx.colliders.addCircle(dc[0], dc[1], dr, TOP7, top, 16);
    // other roof units (BPDA 24–25 m blocks + Esri)
    B.roofUnits([[-328.5, 286.0, 3.0, 2.0, 2.6, 0.55], [-326.0, 281.0, 2.0, 1.4, 1.2, 0.55], [-314.5, 247.0, 2.2, 1.6, 1.3, 0.25],
      [-317.5, 238.5, 1.6, 1.4, 1.1, 0.3], [-316.5, 300.0, 2.4, 1.6, 1.2, 0.5], [-334.0, 291.0, 1.4, 1.4, 1.0, 0.5]], TOP7);
    B.roofUnits([[-333.5, 309.0, 1.6, 1.2, 0.9, 0.5], [-338.0, 305.5, 1.2, 1.2, 0.8, 0.5]], TOP6);
  }

  // ---- colliders: gateway walkable (two pieces below PH), full footprint above
  const pd = [-d[1], d[0]], pS = pd[1] > 0 ? pd : [-pd[0], -pd[1]];   // across the passage, pointing south
  const pieceN = clipHalf(P, pS[0], pS[1], pS[0] * A2[0] + pS[1] * A2[1]);
  const pieceS = clipHalf(P, -pS[0], -pS[1], -(pS[0] * A1[0] + pS[1] * A1[1]));
  ctx.colliders.addPolygon(pieceN, 0, PH);
  ctx.colliders.addPolygon(pieceS, 0, PH);
  ctx.colliders.addPolygon(P, PH, CAP7);

  const r = B.flush();
  K.label({ name: 'West Village A South', zh: '西村A南楼', poly: P, teleport: { x: -356.0, z: 281.0, yaw: 300 } });
  console.log('[b/westvillage/west-village-a-south]', 'draw calls', r.drawCalls, 'tris', Math.round(r.tris));
}
