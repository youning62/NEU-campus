// Nightingale Hall (南丁格尔楼) — 50 Forsyth St / corner of Greenleaf St. Round-2 1:1 module (westvillage region).
// GEOMETRY LIVES IN BLENDER: assets/blender/westvillage/nightingale-hall.blend -> assets/glb/westvillage/nightingale-hall.glb,
// generated headless by research/buildings/nightingale-hall/facades.py (facade campaign 2026-12: all modelled geometry,
// dark arched doorway in arc bay 9, narrow SE awning bay). The kit geometry below is only the ?noglb fallback.
// Spec: research/buildings/nightingale-hall/spec.md (+ facade-*.json). Massing: BPDA BOS-ZXZ8N-35VYJ-S0ZB8 /
// BOS-Y4TEM-ARX42-108SE (both span Lake/Nightingale/...; clipped to OSM w88149479): main roof 19-20.5 m, rooftop
// units to 22-24 m.
// Early-20th-c. red-brown brick loft building: raised basement (segmental windows at sidewalk) + 5 storeys, big
// segmental-arched windows with cast-stone sills, parapet with cast-stone coping.
//  - East facade = one continuous ARC along Forsyth St (55.6 m) ending in a short straight run at the SE corner:
//    13 regular bays of 3.63 m (2.0 m windows); entrance with a white metal portal + "Nightingale Hall" panel (bay 2),
//    dark arched doorway (bay 9), red quarter-barrel awning door flanked by two dark banners (bay 11).
//  - NE corner PAVILION (Forsyth x Greenleaf) framed by toothed cast-stone quoin strips, a cast-stone water table
//    over the basement and keystones: Forsyth side [corner | 1 wide window | quoin | 1 window | quoin],
//    Greenleaf side [corner | 2 windows | quoin | 1 window | quoin].
//  - Greenleaf St (N) facade: pavilion + 7 regular bays of 2.66 m (1.4 m windows), then Lake Hall (separate module).
//  - S facade (to Shillman) and the courtyard facades (W/S toward the heating plant): no usable photos -> inferred
//    with the same brick / window system (see spec.md).
import * as THREE from 'three';
import { getKit } from './_kit/index.js';

export const meta = {
  name: 'Nightingale Hall', zh: '南丁格尔楼', region: 'westvillage',
  sources: [
    'mapillary:965077366445905', 'mapillary:1196972270740243', 'mapillary:244508444121926', 'mapillary:1694252920763005',
    'mapillary:1136561702422793', 'mapillary:151363993560541', 'mapillary:1821189632333981', 'mapillary:144887167621626',
    'mapillary:2209794399613931', 'mapillary:586416896095103', 'mapillary:1425762522635642', 'mapillary:4618194501540507',
    'mapillary:872226900032252', 'mapillary:1682221990236289', 'mapillary:1645539669782557', 'mapillary:588562532535347', 'mapillary:464246644743277',
    'bpda:BOS-ZXZ8N-35VYJ-S0ZB8', 'bpda:BOS-Y4TEM-ARX42-108SE', 'bpda:ortho-2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w88149479'];

// ------------------------------------------------------------------ palette (sampled, white-balanced on the cast stone)
const BRICK = '#704a40';     // red-brown brick (f8_0 sun #4b3934 raw, f4_2 overcast #5f4f48, f7_3 WB-corrected #67493f)
const MORTAR = '#9a8f86';
const STONE = '#c4b9a5';     // cast-stone quoins / water table / sills / coping (f7_3 WB ref)
const ROOF = '#4d4e4f';      // dark membrane (Esri / BPDA ortho)
const AWNING = '#a7424d';    // faded red awning (f4_0)
const FRAME = '#4a3e36';     // dark bronze window frames
const GLASS = '#5f717c';
const SHADE = '#4b3d33';     // dark brown roller shades / panels in the window heads

// ------------------------------------------------------------------ vertical rhythm (count: basement + 5 storeys)
const FL1 = 1.5;                                  // raised first floor (basement windows at the sidewalk)
const ROWS = [[0, FL1], [FL1, 5.2], [5.2, 8.7], [8.7, 12.2], [12.2, 15.7], [15.7, 19.2]];
const ROOF_Y = 19.2, PAR = 20.15, COPE = 20.3;    // BPDA 19.0-20.5
const SILL = 0.7, WH = 2.4, WH1 = 2.6;            // upper-floor sill (row-relative) / window heights (F1 taller)

// footprint key points (OSM w88149479)
const NE = [-72.0, 158.9], SE = [-61.2, 212.9], SW = [-84.1, 211.6], IN = [-82.3, 181.6], W1 = [-99.6, 180.6], NW = [-98.7, 168.1];

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('nightingale-hall');
  const fp = K.footprint('w88149479');
  if (!fp) { console.warn('[b/westvillage/nightingale-hall] footprint w88149479 missing'); return; }
  const P = fp.p;

  K.mat('ngBrick', { color: BRICK, tex: 'brick', T: 2.4, mortar: MORTAR, rough: 0.92 });
  K.mat('ngStone', { color: STONE, rough: 0.85 });
  K.mat('ngRoof', { color: ROOF, rough: 0.95 });
  K.mat('ngAwning', { color: AWNING, rough: 0.8 });

  // ---- window cells (shared region atlas)
  const win = (w, h, mv, mh, shade) => K.cell({ cw: w, ch: h, wall: BRICK, tex: 'plain', openings: [{ r: [0, 0, w, h], glass: GLASS,
    frame: FRAME, frameW: 0.07, mv, mh, blinds: 0, ...(shade ? { spandrel: { color: SHADE, v0: h * (1 - shade), v1: h } } : {}) }] });
  const C = {
    arc: win(2.2, WH, 1, [0.42], 0.16),
    wide: win(2.8, WH, 2, [0.42], 0.3),
    pav: win(1.7, WH, 1, [0.42], 0.3),
    reg: win(1.4, WH, 0, [0.45], 0.16),
    base: win(1.6, 1.0, 1, [], 0),
    door: K.cell({ cw: 2.2, ch: 3.0, wall: BRICK, tex: 'plain', openings: [{ r: [0, 0, 2.2, 3.0], kind: 'door', glass: '#2b2f33', frame: '#3a3a3a', mv: 1, mh: [0.8] }] }),
    dark: K.cell({ cw: 1.4, ch: 3.4, wall: BRICK, tex: 'plain', openings: [{ r: [0, 0, 1.4, 3.4], kind: 'door', glass: '#24272a', frame: '#2e2a27', mv: 0, mh: [0.72] }] }),
  };

  // ---- helpers
  // Edge whose front face (normal (-tz,tx), kit convention) points along `out` (unit-ish hint).
  const E = (a, b, out) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    return (-dz * out[0] + dx * out[1]) >= 0 ? K.edge(a, b) : K.edge(b, a);
  };
  const run = (pts) => {      // arc-length parametrised polyline
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; };
    return { len: L[L.length - 1], at };
  };
  const brickWall = (e, u0, u1, y0, y1) => { if (u1 - u0 > 1e-3 && y1 - y0 > 1e-3) B.wall(e, u0, u1, y0, y1, 'ngBrick'); };
  // segmental-arch infill (brick) in the upper corners of an opening: u0..u1 at head y, rise r
  const archFill = (e, u0, u1, y, r, off = 0.004) => {
    const n = 6, pos = [], nrm = [], uv = [];
    const p = (u, yy) => { const q = K.at(e, u, off); pos.push(q[0], yy, q[1]); nrm.push(e.nx, 0, e.nz); uv.push(u, yy); };
    for (let i = 0; i < n; i++) {
      const ua = u0 + (u1 - u0) * i / n, ub = u0 + (u1 - u0) * (i + 1) / n;
      const f = (u) => { const t = (u - u0) / (u1 - u0) * 2 - 1; return y - r * t * t; };
      p(ua, f(ua)); p(ub, f(ub)); p(ub, y); p(ua, f(ua)); p(ub, y); p(ua, y);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    B.add('ngBrick', g);
  };
  // B.box(w,h,d,x,y0,z,rot,k) wrapper at edge position
  const boxAt = (e, u, off, w, h, d, y0, k) => { const q = K.at(e, u, off); B.box(w, h, d, q[0], y0, q[1], e.angle, k); };
  // solid head soffit + sill plate inside a punched opening (the kit's horizontal reveal quads can face away)
  const plug = (e, u, w, d, yHead, ySill) => {
    boxAt(e, u, -d / 2, w, 0.03, d, yHead, 'ngBrick');
    if (ySill != null) boxAt(e, u, -d / 2, w, 0.03, d, ySill - 0.03, 'ngBrick');
  };

  /** One bay (chord edge e, full length) over all rows. o: {w (window width), cell, key (keystones), base (basement
   *  window width or 0), arch rise, door: {rows: n merged bottom rows, w, h, cell, arch}} */
  const bay = (e, o) => {
    const bw = e.len, mid = bw / 2;
    let r0 = 0;
    if (o.door) {
      const d = o.door, y1 = ROWS[d.rows - 1][1];
      const res = B.punched(e, { u0: 0, u1: bw, y0: 0, y1, cols: 1, rows: 1, wall: 'ngBrick', depth: 0.3,
        win: { w: d.w, h: d.h, sill: 0, cell: d.cell } });
      if (d.arch) archFill(e, mid - d.w / 2, mid + d.w / 2, d.h, d.arch);
      plug(e, mid, d.w, 0.3, d.h);
      r0 = d.rows; void res;
    }
    for (let r = r0; r < ROWS.length; r++) {
      const [y0, y1] = ROWS[r];
      if (r === 0) {
        if (!o.base) { brickWall(e, 0, bw, y0, y1); continue; }
        B.punched(e, { u0: 0, u1: bw, y0, y1, cols: 1, rows: 1, wall: 'ngBrick', depth: 0.22, win: { w: o.base, h: 1.0, sill: 0.28, cell: C.base },
          sill: { k: 'ngStone', h: 0.08, out: 0.05, ext: 0.05 } });
        archFill(e, mid - o.base / 2, mid + o.base / 2, 1.28, 0.16);
        plug(e, mid, o.base, 0.22, 1.28, 0.28);
        continue;
      }
      const h = r === 1 ? WH1 : WH, s = SILL;
      B.punched(e, { u0: 0, u1: bw, y0, y1, cols: 1, rows: 1, wall: 'ngBrick', depth: 0.25, win: { w: o.w, h, sill: s, cell: o.cell },
        sill: { k: 'ngStone', h: 0.1, out: 0.07, ext: 0.08 } });
      archFill(e, mid - o.w / 2, mid + o.w / 2, y0 + s + h, o.arch ?? Math.min(0.3, o.w * 0.11));
      plug(e, mid, o.w, 0.25, y0 + s + h, y0 + s);
      if (o.key) boxAt(e, mid, 0.05, 0.42, 0.5, 0.1, y0 + s + h - 0.14, 'ngStone');
    }
    brickWall(e, 0, bw, ROOF_Y, PAR);                        // parapet
  };
  /** toothed cast-stone quoin strip centred at s on run R (outward hint out), from y0 to y1 */
  const quoin = (R, s, out, y0 = 2.0, y1 = PAR, wide = 0.62, narrow = 0.4) => {
    const c = R.at(s), e = E(R.at(Math.max(0, s - 0.6)), R.at(Math.min(R.len, s + 0.6)), out);
    const u = Math.hypot(c[0] - e.a[0], c[1] - e.a[1]);
    const n = Math.round((y1 - y0) / 0.42), bh = (y1 - y0) / n;
    for (let i = 0; i < n; i++) boxAt(e, u, 0.035, i % 2 ? narrow : wide, bh - 0.025, 0.07, y0 + i * bh, 'ngStone');
  };
  /** corner quoins (toothed on both faces): s on R1 near its start/end, alternating */
  const cornerQuoin = (c, eA, eB, y0 = 2.0, y1 = PAR) => {
    const n = Math.round((y1 - y0) / 0.42), bh = (y1 - y0) / n;
    for (const [e, sideStart] of [[eA, eA.a], [eB, eB.a]]) {
      const atStart = Math.hypot(sideStart[0] - c[0], sideStart[1] - c[1]) < 0.05;
      for (let i = 0; i < n; i++) {
        const w = (i % 2 ? 0.4 : 0.66);
        const u = atStart ? w / 2 : e.len - w / 2;
        boxAt(e, u, 0.035, w, bh - 0.025, 0.07, y0 + i * bh, 'ngStone');
      }
    }
  };

  // ================================================================= EAST ARC (Forsyth St), s = 0 at the NE corner
  const iNE = P.findIndex((q) => Math.hypot(q[0] - NE[0], q[1] - NE[1]) < 0.3);
  const iSE = P.findIndex((q) => Math.hypot(q[0] - SE[0], q[1] - SE[1]) < 0.3);
  const arcPts = [];
  { const n = P.length; let i = iNE; for (let k = 0; k < n; k++) { arcPts.push(P[i]); if (i === iSE) break; i = iNE < iSE ? i + 1 : (i - 1 + n) % n; } }
  const A = run(arcPts), EAST = [1, 0];
  const chord = (s0, s1) => E(A.at(s0), A.at(s1), EAST);
  // pavilion: corner | A (1 wide window) | quoin | C (1 window) | quoin
  const PV = { A: [0.45, 4.45], C: [5.15, 7.75], end: 8.45 };
  bay(chord(PV.A[0], PV.A[1]), { w: 2.8, cell: C.wide, key: true, base: 2.4, arch: 0.3 });
  bay(chord(PV.C[0], PV.C[1]), { w: 1.7, cell: C.pav, key: true, base: 1.5 });
  for (const [s0, s1] of [[0, PV.A[0]], [PV.A[1], PV.C[0]], [PV.C[1], PV.end]]) {     // solid brick behind the quoins
    const e = chord(s0, s1); brickWall(e, 0, e.len, 0, PAR);
  }
  const NREG = 13, BW = (A.len - PV.end) / NREG;
  const arcBays = [];
  for (let i = 0; i < NREG; i++) {
    const s0 = PV.end + i * BW, s1 = s0 + BW, e = chord(s0, s1);
    arcBays.push(e);
    const o = { w: 2.2, cell: C.arc, base: 1.7 };
    if (i === 2) o.door = { rows: 2, w: 2.2, h: 3.0, cell: C.door };                      // portal entrance
    if (i === 9) o.door = { rows: 2, w: 1.4, h: 3.4, cell: C.dark, arch: 0.3 };            // dark arched doorway
    if (i === 11) o.door = { rows: 2, w: 1.5, h: 2.7, cell: C.door };                       // awning entrance
    bay(e, o);
  }
  // quoins on the Forsyth side of the pavilion + water table
  quoin(A, (PV.A[1] + PV.C[0]) / 2, EAST);
  quoin(A, (PV.C[1] + PV.end) / 2, EAST);
  for (const [s0, s1] of [[0, PV.A[1]], [PV.A[1], PV.end]]) { const e = chord(s0, s1); B.ledge(e, 0, e.len, FL1, 2.0, 0.09, 'ngStone'); }

  // ---- portal (bay 2): white/grey metal box frame projecting 1.1 m, "Nightingale Hall" panel above
  {
    const e = arcBays[2], m = e.len / 2, D = 1.1;
    boxAt(e, m - 1.35, D / 2, 0.25, 3.35, D, 0.15, 'ngStone');
    boxAt(e, m + 1.35, D / 2, 0.25, 3.35, D, 0.15, 'ngStone');
    boxAt(e, m, D / 2, 2.95, 0.4, D, 3.1, 'ngStone');
    boxAt(e, m, D - 0.25, 0.5, 0.05, 0.12, 3.03, 'lamp');
    const q = K.at(e, m + 0.7, 0.02);
    B.box(2.2, 0.55, 0.05, q[0], 3.9, q[1], e.angle, 'ngRoof');
    const q2 = K.at(e, m + 0.7, 0.05);
    B.sign('Nightingale Hall', { x: q2[0], y: 4.02, z: q2[1], rotY: e.angle, h: 0.3, style: 'white' });
    const c0 = K.at(e, m - 1.5, 0), c1 = K.at(e, m + 1.5, 0), c2 = K.at(e, m + 1.5, D), c3 = K.at(e, m - 1.5, D);
    ctx.colliders.addPolyline([c0, c3, c2, c1], 0, 3.5);
  }
  // ---- awning door (bay 11): red quarter-barrel awning + two dark banners + lamp
  {
    const e = arcBays[11], m = e.len / 2, R = 1.0, W = 2.0;
    const g = new THREE.CylinderGeometry(R, R, W, 10, 1, true, 0, Math.PI / 2);
    // axis along the wall tangent, quarter shell projecting outward and curving down from the wall
    g.rotateZ(Math.PI / 2);                     // axis -> local x (wall tangent); quarter runs top-at-wall .. front-low
    g.rotateY(e.angle);
    const q = K.at(e, m, 0);
    g.translate(q[0], 2.9, q[1]);
    B.add('ngAwning', g.toNonIndexed());
    for (const du of [-1.55, 1.55]) {
      boxAt(e, m + du, 0.35, 0.55, 2.6, 0.03, 2.3, 'ngRoof');
      boxAt(e, m + du, 0.18, 0.05, 0.05, 0.36, 4.85, 'ngRoof');
    }
    boxAt(e, m, 0.1, 0.25, 0.25, 0.15, 2.75, 'lamp');
  }

  // ================================================================= NORTH facade (Greenleaf St), u = 0 at the NE corner
  const N8 = run([NE, NW]), NORTH = [0, -1];
  const nch = (u0, u1) => E(N8.at(u0), N8.at(u1), NORTH);
  const PN = { B: [0.45, 5.65], C: [6.35, 8.95], end: 9.65 };
  { const half = (PN.B[1] - PN.B[0]) / 2;
    bay(nch(PN.B[0], PN.B[0] + half), { w: 1.7, cell: C.pav, base: 1.5 });
    bay(nch(PN.B[0] + half, PN.B[1]), { w: 1.7, cell: C.pav, base: 1.5 }); }
  bay(nch(PN.C[0], PN.C[1]), { w: 1.7, cell: C.pav, key: true, base: 1.5 });
  for (const [u0, u1] of [[0, PN.B[0]], [PN.B[1], PN.C[0]], [PN.C[1], PN.end]]) { const e = nch(u0, u1); brickWall(e, 0, e.len, 0, PAR); }
  { const n = 7, bw = (N8.len - PN.end) / n;
    for (let i = 0; i < n; i++) bay(nch(PN.end + i * bw, PN.end + (i + 1) * bw), { w: 1.4, cell: C.reg, base: 1.2 }); }
  quoin(N8, (PN.B[1] + PN.C[0]) / 2, NORTH);
  quoin(N8, (PN.C[1] + PN.end) / 2, NORTH);
  { const e = nch(0, PN.end); B.ledge(e, 0, e.len, FL1, 2.0, 0.09, 'ngStone'); }
  cornerQuoin(NE, chord(0, PV.A[0] + 0.3), nch(0, PN.B[0] + 0.3));
  // pavilion parapet plaques (cast-stone panels between the quoins)
  for (const [e, u] of [[chord(PV.A[0], PV.A[1]), 0], [chord(PV.C[0], PV.C[1]), 0], [nch(PN.B[0], PN.B[1]), 0], [nch(PN.C[0], PN.C[1]), 0]]) {
    void u; boxAt(e, e.len / 2, 0.03, Math.min(2.2, e.len - 0.6), 0.45, 0.05, ROOF_Y + 0.25, 'ngStone');
  }

  // ================================================================= inferred facades (no usable photos)
  // S (toward Shillman): 6 bays like the arc; courtyard S + W faces: regular narrow bays; party wall with Lake Hall.
  { const e0 = E(SE, SW, [0, 1]), n = 6, bw = e0.len / n;
    for (let i = 0; i < n; i++) bay(E(K.at(e0, i * bw), K.at(e0, (i + 1) * bw), [0, 1]), { w: 2.2, cell: C.arc, base: 1.7 }); }
  { const e0 = E(SW, IN, [-1, 0]), n = 11, bw = e0.len / n;
    for (let i = 0; i < n; i++) bay(E(K.at(e0, i * bw), K.at(e0, (i + 1) * bw), [-1, 0]), { w: 1.4, cell: C.reg, base: 1.2 }); }
  { const e0 = E(IN, W1, [0, 1]), n = 6, bw = e0.len / n;
    for (let i = 0; i < n; i++) bay(E(K.at(e0, i * bw), K.at(e0, (i + 1) * bw), [0, 1]), { w: 1.4, cell: C.reg, base: 1.2 }); }
  { const e = E(W1, NW, [-1, 0]); brickWall(e, 0, e.len, 0, PAR); }

  // ================================================================= bands, coping, roof, rooftop units
  B.band(P, 16.28, 16.4, 'ngStone', 0.05);         // continuous sill course under the top storey (f4_2, f4_1)
  B.band(P, ROOF_Y, ROOF_Y + 0.22, 'ngStone', 0.05); // belt course over the top-storey heads (f8_0)
  B.band(P, PAR, COPE, 'ngStone', 0.08);           // cast-stone coping
  B.flat(P, ROOF_Y, 'ngRoof');
  { const inner = K.offsetPoly(P, -0.3);                 // parapet inner face (facing the roof) + parapet top
    for (const e of K.edges(inner)) { const r = K.edge(e.b, e.a); B.wall(r, 0, r.len, ROOF_Y, COPE, 'ngBrick'); }
    B.flat(P, COPE, 'ngStone', [inner]); }
  // BPDA roof superstructures (levels 21-24 m) + Esri: duct runs and AHUs
  B.roofUnits([
    [-91.5, 174.4, 7.5, 1.8, 2.2, -0.33], [-81.6, 177.6, 1.5, 3.0, 2.6, 0], [-79.0, 182.6, 2.4, 4.4, 3.2, -0.06],
    [-74.4, 192.6, 2.0, 6.6, 4.6, -0.12], [-70.2, 192.2, 1.5, 4.0, 3.6, -0.12], [-74.6, 203.4, 2.0, 6.4, 4.2, -0.06],
    [-70.6, 204.0, 1.7, 4.4, 3.6, -0.06], [-76.0, 168.0, 0.9, 12.0, 0.9, -0.38], [-77.3, 186.0, 0.9, 30.0, 0.9, -0.06],
  ], ROOF_Y, 'mech');

  // ================================================================= colliders, label, report
  ctx.colliders.addPolygon(P, 0, COPE);
  K.label({ name: 'Nightingale Hall', zh: '南丁格尔楼', poly: P, teleport: { x: -65.4, z: 145.0, yaw: 192 } });
  const r = B.flush();
  console.log('[b/westvillage/nightingale-hall]', 'draw calls', r.drawCalls, 'tris', Math.round(r.tris));
}
