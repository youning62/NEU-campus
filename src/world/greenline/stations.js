// Green Line surface stations: side platforms with ramps, tactile strips, shelters, signs, railings, fences.
import * as THREE from 'three';
import { Path, sweep, strip, box, cyl, beam, yawOf, offsetPts } from './common.js';
import { RT, RAIL } from './track.js';
import { guardRail, picketFence } from './edges.js';

export const PT = RAIL + 0.22; // platform top = road-side wall top (0.62 m, Mapillary 1733165185487518)
export const SIGN_ROWS = ['Northeastern', 'Museum of Fine Arts', 'Longwood Medical Area', 'Symphony', 'Prudential', 'Ruggles', 'Massachusetts Avenue', 'Northeastern University'];

/** plane geometry facing local +z showing atlas row `row` */
export function signGeom(w, h, row, rows = SIGN_ROWS.length, uMax = 1) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, u * uMax, 1 - (row + 1 - v) / rows);
  }
  return g;
}
/** both faces */
export function signGeom2(w, h, row, uMax) {
  const a = signGeom(w, h, row, undefined, uMax), b = signGeom(w, h, row, undefined, uMax);
  b.rotateY(Math.PI);
  a.translate(0, 0, 0.006); b.translate(0, 0, -0.006);
  return [a, b];
}
export function tDisc(r) {
  const g = new THREE.CircleGeometry(r, 24);
  return g;
}

/** Transform local geometry (x along track, z to the platform side, y up) to world */
function L(g, frame) {
  g.rotateY(frame.yaw);
  g.translate(frame.x, 0, frame.z);
  return g;
}

export function buildStations(G, net) {
  const { ctx } = G;
  const plats = ctx.data.rails.filter((r) => r.t === 'platform');
  const findPoly = (name, cx, cz) => plats.find((p) => p.name === name && Math.hypot(p.p[0][0] - cx, p.p[0][1] - cz) < 200);
  const defs = [
    { label: 'Northeastern', row: 0, path: net.inPath, poly: findPoly('Northeastern (Inbound)', 0, -40), stop: [1.0, -49.3], dir: 'Inbound · to Medford/Tufts' },
    { label: 'Northeastern', row: 0, path: net.outPath, poly: findPoly('Northeastern (Outbound)', 0, -40), stop: [-89.2, -5.0], dir: 'Outbound · to Heath Street' },
    { label: 'Museum of Fine Arts', row: 1, path: net.inPath, poly: findPoly('Inbound', -470, 200), stop: [-478.2, 211.0] },
    { label: 'Museum of Fine Arts', row: 1, path: net.outPath, poly: findPoly('Outbound', -480, 200), stop: [-479.8, 207.8] },
    { label: 'Longwood Medical Area', row: 2, path: net.inPath, poly: null, stop: [-827.4, 394.5] },
    { label: 'Longwood Medical Area', row: 2, path: net.outPath, poly: null, stop: [-882.1, 418.8] },
  ];
  const stops = { in: [], out: [] };
  for (const d of defs) {
    const P = d.path;
    const st = P.project(d.stop[0], d.stop[1]);
    let s0, s1, width = 2.8;
    if (d.poly) {
      let mn = Infinity, mx = -Infinity, dmax = 0;
      for (const p of d.poly.p) { const q = P.project(p[0], p[1]); mn = Math.min(mn, q.s); mx = Math.max(mx, q.s); dmax = Math.max(dmax, Math.abs(q.d)); }
      s0 = mn + 0.5; s1 = mx - 0.5;
      width = Math.min(3.6, Math.max(2.4, dmax - 1.45));
    } else { s0 = st.s - 26; s1 = st.s + 26; }
    buildPlatform(G, net, P, s0, s1, width, d);
    (P === net.inPath ? stops.in : stops.out).push(st.s);
  }
  return stops;
}

function buildPlatform(G, net, P, s0, s1, width, d) {
  const { B, ctx } = G;
  const side = -1;                 // platforms are on the right of the travel direction (left-offset negative)
  const e0 = side * 1.47, e1 = side * (1.47 + width);
  const RAMP = 6;
  const pts = P.sub(s0, s1);
  const LP = new Path(pts);
  const len = LP.length;
  const lowEnd = (s) => { const a = LP.at(s); return net.inCrossing(a.x, a.z) || net.dipAt(a.x, a.z) > 0.15 ? 0.06 : RT; };
  const yLow0 = lowEnd(0.5), yLow1 = lowEnd(len - 0.5);
  const yAt = (s) => {
    if (s < RAMP) return yLow0 + (PT - yLow0) * (s / RAMP);
    if (s > len - RAMP) return yLow1 + (PT - yLow1) * ((len - s) / RAMP);
    return PT;
  };
  // dense points at ramp breaks
  const dense = [];
  for (const s of [0, RAMP, ...Array.from({ length: Math.ceil(len / 4) }, (_, i) => i * 4).filter((s) => s > RAMP && s < len - RAMP), len - RAMP, len]) {
    const a = LP.at(s); dense.push([a.x, a.z]);
  }
  const DP = new Path(dense);
  const yFn = (s) => yAt(s);
  const tact = side * (1.47 + 0.61);
  B.add('tactile', strip(dense, e0, tact, 0, { yFn: (s) => yFn(s) + 0.004 }));
  B.add('concrete', strip(dense, tact, e1, 0, { yFn }));
  // granite edge line along the tactile strip
  // faces: track-side wall and outer wall
  B.add('platformEdge', wallBetween(dense, e0, (s) => 0, (s) => yFn(s) + 0.004, false));
  B.add('concrete', wallBetween(dense, e1, (s) => 0, (s) => yFn(s), true));
  // road-side back edge (Mapillary 2026-11): Northeastern = curb wall + black guard rail with a black picket fence on
  // the platform behind it (1733165185487518); MFA = ~1.05 m concrete parapet wall with a rail on top (1123071553670904)
  const RP = new Path(offsetPts(dense, e1 - side * 0.15));
  const yRP = (s) => yAt(Math.min(len, s * (len / RP.length)));
  // Longwood: same ~1 m parapet (Mapillary 1810521006736308, 1681086527379167)
  if (d.label === 'Museum of Fine Arts' || d.label === 'Longwood Medical Area') {
    const o = 1.47 + width, H = 1.05;
    B.add('concrete', sweep(dense, [[-o + 0.28, PT], [-o + 0.28, H], [-o - 0.02, H], [-o - 0.02, 0]]));
    guardRail(G, RP.pts, () => H, { h: 0.3 });
  } else {
    guardRail(G, RP.pts, yRP);   // lead review 2026-12-18: wall + guard rail only, no platform pickets
  }
  ctx.colliders.addPolyline(RP.pts, 0.0, 2);
  // track-side short end railings near ramps are not needed (open to crosswalk)
  // walkable surface
  const poly = offsetPts(dense, e0).concat(offsetPts(dense, e1 + 0.05 * side).reverse());
  ctx.walkable.addFn(poly, (x, z) => yAt(DP.project(x, z).s));

  // ---- furniture
  const frameAt = (s, o) => { const a = LP.at(s); return { x: a.x + a.nx * o, z: a.z + a.nz * o, yaw: yawOf(a.dx, a.dz) }; };
  const zs = 1; // local z of platform side (right) is +
  const stopS = Math.max(RAMP + 8, Math.min(len - RAMP - 8, LP.project(...P.off(P.project(d.stop[0], d.stop[1]).s, 0)).s));
  const shelters = [stopS];
  if (len > 70) { if (stopS - 22 > RAMP + 6) shelters.push(stopS - 22); if (stopS + 22 < len - RAMP - 6) shelters.push(stopS + 22); }
  else if (len > 40) shelters.push(stopS + (stopS < len / 2 ? 16 : -16));
  if (d.label === 'Museum of Fine Arts') shelters.length = 1;   // MFA: one small shelter per platform (ortho 2023)
  for (const s of shelters) shelter(G, frameAt(s, 0), 1.47, width, d.row);
  // T roundel totems at both ends + name signs
  for (const s of [RAMP + 2, len - RAMP - 2]) totem(G, frameAt(s, 0), 1.47 + width - 0.45, d.row);
  for (const s of [stopS - 11, stopS + 11]) if (s > RAMP + 3 && s < len - RAMP - 3) nameSign(G, frameAt(s, 0), 1.47 + width - 0.2, d.row);
  // fare vending machine + trash + lamp posts
  {
    const f = frameAt(RAMP + 5, 0);
    B.add('fvm', L(box(0.85, 1.75, 0.55, 0, PT + 0.875, 1.47 + width - 0.55), f));
    B.add('mbtaGreen', L(box(0.9, 0.18, 0.6, 0, PT + 1.84, 1.47 + width - 0.55), f));
    B.add('lamp', L(box(0.45, 0.3, 0.02, 0, PT + 1.25, 1.47 + width - 0.83), f));
    const f2 = frameAt(stopS + 5, 0);
    B.add('mbtaGreen', L(cyl(0.28, 0.95, 0, PT, 1.47 + width - 0.45, 10), f2));
  }
  for (let s = RAMP + 10; s < len - RAMP - 4; s += 24) {
    const f = frameAt(s, 0);
    B.add('steelDark', L(cyl(0.07, 4.6, 0, PT, 1.47 + width - 0.25, 8), f));
    B.add('steelDark', L(box(0.1, 0.08, 1.0, 0, PT + 4.55, 1.47 + width - 0.7), f));
    B.add('lamp', L(box(0.5, 0.05, 0.25, 0, PT + 4.5, 1.47 + width - 1.1), f));
    B.add('steelDark', L(box(0.55, 0.12, 0.3, 0, PT + 4.58, 1.47 + width - 1.1), f));
  }
  // centre fence between tracks (anti-trespass picket fence) along the platform
  const other = P === net.inPath ? net.outPath : net.inPath;
  const fencePts = [];
  for (let s = RAMP; s <= len - RAMP; s += 4) {
    const a = LP.at(s);
    const q = other.project(a.x, a.z);
    if (q.dist > 6.5) { if (fencePts.length > 1) break; continue; }
    const b = other.at(q.s);
    fencePts.push([(a.x + b.x) / 2, (a.z + b.z) / 2]);
  }
  if (fencePts.length > 1 && !G._fenced.has(d.label + (P === net.inPath ? '' : 'o'))) {
    const key = d.label;
    if (!G._fenced.has(key)) {
      G._fenced.add(key);
      if (G.glb) picketFence(G, fencePts, () => RT, 1.15);   // Blender gl-picket-bay instances
      else {
        B.add('picket', sweep(fencePts, [[0, RT], [0, RT + 1.15]]));
        const FP = new Path(fencePts);
        for (let s = 0; s <= FP.length; s += 2.4) { const a = FP.at(s); B.add('steelDark', box(0.05, 1.2, 0.05, a.x, RT + 0.6, a.z)); }
        B.add('steelDark', sweep(fencePts, [[0.025, RT + 1.12], [0.025, RT + 1.17], [-0.025, RT + 1.17], [-0.025, RT + 1.12]]));
      }
      ctx.colliders.addPolyline(fencePts, 0, 2);
    }
  }
  // label
  const mid = LP.at(len / 2);
  G.stationPlatforms.push({ label: d.label, x: mid.x, z: mid.z, poly, frame: frameAt(stopS, 0), width });
}

// vertical wall along offset o between yb(s) and yt(s); faceLeft: normal points to +left
function wallBetween(pts, o, yb, yt, faceLeft) {
  const off = offsetPts(pts, o);
  const P = new Path(pts);
  const pos = [], uv = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const sa = P.cum[i], sb = P.cum[i + 1];
    const A = [off[i][0], yb(sa), off[i][1]], Bv = [off[i + 1][0], yb(sb), off[i + 1][1]];
    const C = [off[i + 1][0], yt(sb), off[i + 1][1]], D = [off[i][0], yt(sa), off[i][1]];
    // with points heading +x, left = -z. Triangle A,B,C has normal (B-A)x(C-A)
    if (faceLeft) pos.push(...A, ...C, ...Bv, ...A, ...D, ...C); else pos.push(...A, ...Bv, ...C, ...A, ...C, ...D);
    if (faceLeft) uv.push(sa, A[1], sb, C[1], sb, Bv[1], sa, A[1], sa, D[1], sb, C[1]); else uv.push(sa, A[1], sb, Bv[1], sb, C[1], sa, A[1], sb, C[1], sa, D[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// MBTA shelter: steel posts, glass back & side panels, cantilevered roof with station-name fascia, bench, map case
export function shelter(G, f, z0, width, row, len = 7.2, baseY = PT) {
  const { B } = G;
  const zb = z0 + width - 0.35;          // back wall line
  const zf = Math.max(z0 + 0.9, zb - 2.2); // front post line
  const H = 2.75;
  const add = (k, g) => B.add(k, L(g, f));
  if (G.glb) {
    // Blender gl-shelter (front faces -Y = local +z): turned to face the track, depth squeezed on narrow platforms
    // so the roof stops 0.3 m behind the platform edge (z0).
    const sz = Math.min(1, (zb - z0 - 0.3) / 2.89);
    G.items.shelter.push({ x: f.x + Math.sin(f.yaw) * zb, y: baseY, z: f.z + Math.cos(f.yaw) * zb, ry: f.yaw + Math.PI, s: [len / 7.2, 1, sz] });
    const fz = zb - sz * 2.89 - 0.035;
    for (const g of signGeom2(Math.min(3.6, len * 0.55), 0.42, row)) { g.translate(0, baseY + H + 0.04, fz - 0.005); add('signs', g); }
    const d = tDisc(0.32); d.rotateY(Math.PI); d.translate(len / 2 - 0.6, baseY + H + 0.62, fz + 0.04);
    add('tlogo', d);
    add('steel', box(0.05, 0.3, 0.05, len / 2 - 0.6, baseY + H + 0.3, fz + 0.08));
    return;
  }
  for (const x of [-len / 2 + 0.2, len / 2 - 0.2]) {
    add('steel', box(0.1, H, 0.1, x, baseY + H / 2, zb));
    add('steel', box(0.1, H - 0.1, 0.1, x, baseY + (H - 0.1) / 2, zf));
  }
  add('steel', box(0.08, 0.08, 0.08, 0, baseY + H - 0.05, zf).scale(1, 1, 1));
  // roof slab (slightly sloping back), dark grey metal
  const roofD = zb - zf + 1.0;
  const rg = box(len + 0.5, 0.14, roofD, 0, 0, 0);
  rg.rotateX(-0.06);
  rg.translate(0, baseY + H + 0.08, (zb + zf) / 2 - 0.25);
  add('roof', rg);
  // fascia band with station name on the track side
  const fz = (zb + zf) / 2 - 0.25 - roofD / 2 - 0.02;
  add('mbtaGreen', box(len + 0.5, 0.42, 0.06, 0, baseY + H + 0.12, fz + 0.03));
  for (const g of signGeom2(Math.min(3.6, len * 0.55), 0.42, row)) { g.translate(0, baseY + H + 0.12, fz - 0.005); add('signs', g); }
  // downlight strip
  add('lamp', box(len - 0.6, 0.03, 0.18, 0, baseY + H - 0.02, (zb + zf) / 2));
  // glass back + ends
  add('glass', box(len - 0.3, H - 0.35, 0.03, 0, baseY + 0.2 + (H - 0.35) / 2, zb));
  for (const x of [-len / 2 + 0.2, len / 2 - 0.2]) add('glass', box(0.03, H - 0.35, zb - zf - 0.15, x, baseY + 0.2 + (H - 0.35) / 2, (zb + zf) / 2 + 0.05));
  // mullion rails
  add('steel', box(len - 0.3, 0.05, 0.05, 0, baseY + 0.2, zb));
  add('steel', box(len - 0.3, 0.05, 0.05, 0, baseY + H - 0.15, zb));
  // bench (perforated steel)
  add('steelDark', box(2.6, 0.06, 0.45, -0.6, baseY + 0.45, zb - 0.32));
  add('steelDark', box(2.6, 0.45, 0.05, -0.6, baseY + 0.7, zb - 0.1));
  for (const x of [-1.8, -0.6, 0.6]) add('steelDark', box(0.06, 0.45, 0.4, x, baseY + 0.225, zb - 0.32));
  // map / info case at one end (lit at night)
  add('steel', box(1.3, 1.9, 0.12, len / 2 - 1.2, baseY + 1.15, zb - 0.08));
  add('mapPanel', box(1.15, 1.7, 0.02, len / 2 - 1.2, baseY + 1.15, zb - 0.15));
  // T logo on the roof end
  const d = tDisc(0.32); d.rotateY(Math.PI); d.translate(len / 2 - 0.6, baseY + H + 0.62, fz + 0.04);
  add('tlogo', d);
  add('steel', box(0.05, 0.3, 0.05, len / 2 - 0.6, baseY + H + 0.3, fz + 0.08));
}

// pole with MBTA "T" roundel and station name blade
export function totem(G, f, z, row, baseY = PT, h = 3.6) {
  const { B } = G;
  const add = (k, g) => B.add(k, L(g, f));
  add('steelDark', cyl(0.06, h, 0, baseY, z, 8));
  const d = tDisc(0.42);
  d.rotateY(Math.PI / 2); d.translate(0, baseY + h + 0.3, z);
  add('tlogo', d);
  add('steelDark', L(cyl(0.45, 0.04, 0, 0, 0, 24), { x: 0, z: 0, yaw: 0 }).rotateZ(Math.PI / 2).translate(0, baseY + h + 0.3, z));
  for (const g of signGeom2(1.6, 0.2, row)) { g.rotateY(Math.PI / 2); g.translate(0, baseY + h - 0.3, z); add('signs', g); }
}

export function nameSign(G, f, z, row, baseY = PT) {
  const { B } = G;
  const add = (k, g) => B.add(k, L(g, f));
  for (const x of [-1.25, 1.25]) add('steelDark', cyl(0.04, 2.6, x, baseY, z, 6));
  add('steelDark', box(2.8, 0.6, 0.05, 0, baseY + 2.2, z));
  for (const g of signGeom2(2.7, 0.5, row)) { g.rotateY(Math.PI); g.translate(0, baseY + 2.2, z); add('signs', g); }
}
