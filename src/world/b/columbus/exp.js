// Northeastern EXP (Payette, 2023) — 815 Columbus Ave, between ISEC and Ruggles.  Region `columbus`, round 2 (1:1).
//
// Massing: BPDA LOD-3 model BOS-V63SN-U44BI-473BL (heights 52 / 38.5 / 34 m, 4.5 m floors above a 5 m ground floor).
// The BPDA model sits ~10 m NE of the as-built footprint and is rotated ~4° (it is the design-stage model), so its
// three height zones were re-registered onto the OSM footprint (best IoU: translate (-6.5, +8), rotate +4°) and
// cross-checked with the Esri aerial (L-shaped lower roof with two skylights, garden terrace on the east block,
// exhaust stacks + lattice-screened mech yard on the high roof):
//   T  (52.0 m)  west "chevron" along the tracks / Ruggles side, wrapping the S corner on Columbus Ave
//   L  (38.5 m)  L-shaped middle band (white roof, 2 skylight domes); its SE arm ends at the blue-glass slot
//   E  (34.0 m)  east block toward ISEC / Columbus Ave, planted roof terrace
// Facade (Mapillary refs, research/buildings/exp/spec.md): dark blue-grey glass curtain wall wrapped by continuous
// horizontal anodised-aluminium fins that follow the rounded corners — 3 fins per 4.5 m floor (1.5 m pitch, 32 fins
// on the tower), a dark, slightly recessed glazed ground floor with slim round columns, and a full-height bright-blue
// glass slot (no fins) in the reentrant notch on Columbus Ave between the tower and the east wing.
// Site interface (2026-12, owner photos): along the NE face toward ISEC (from just round the N corner to 6 m down the
// E face) the ground storey is buried under the level-2 terrace of the ISEC / EXP upper plaza (y 4.55, built by
// site-isec-exp.js). There the glazing is recessed 4 m behind the facade under a soffit at the second floor line, with
// slim columns, and the ISEC-plaza entrance opens onto the terrace; the cut-metal EXP sign is on the site's wall.
// Facade campaign (2026-12-23): the game geometry is now assets/glb/columbus/exp.glb, built from the same plan by
// research/buildings/exp/facades.py (real glass lites, mullions, spandrels, blades, door frames; no textures).
// The meshes below are only the ?noglb fallback; colliders and the label stay authoritative here.
import { makeKit, signs, label, nightGlow, canvasTexture, THREE } from './_kit/index.js';
import { pointInPoly as pip } from '../../../core/util.js';
const pointInPoly = (q, poly) => pip(q[0], q[1], poly);

export const meta = {
  name: 'Northeastern EXP',
  zh: '东北大学 EXP 科研大楼',
  region: 'columbus',
  sources: [
    'bpda:BOS-V63SN-U44BI-473BL',
    'mapillary:2161323698064939', 'mapillary:1828017018343729', 'mapillary:1060517443275790', 'mapillary:1455022156819019',
    'mapillary:1605843891070382', 'mapillary:1441934244033477', 'mapillary:2224675538092222', 'mapillary:1831829071507649',
    'mapillary:1131909162569960', 'mapillary:1846573333211189', 'mapillary:2807483326319728', 'mapillary:1440930494778264',
    'osm:w997766227', 'aerial:BPDA 2023 ortho', 'aerial:Esri World Imagery (reference only)',
  ],
};
export const replaces = ['w997766227'];

// ------------------------------------------------------------------ plan (game coords, metres)
// corner points [x, z, filletRadius]; straight-line corners from the OSM footprint edges (see spec.md)
const P = {
  N: [126.53, 257.41, 6], NN: [158.0, 286.8, 0.8], EN: [160.0, 285.1, 1.0], E: [170.43, 305.61, 7],
  NC: [137.7, 331.4, 1.2], NB: [136.8, 330.1, 0.6], NI: [132.5, 333.7, 0.6], SN: [136.24, 339.23, 2.5],
  S: [118.32, 352.0, 6], W: [91.43, 311.36, 6.5], NW: [107.4, 281.2, 14],
  X1: [133.2, 263.64, 0], TL1: [134.0, 291.0, 4], TL2: [119.0, 313.5, 4],
  LE1: [146.0, 299.5, 9], LE2: [134.0, 308.5, 6], LE3: [129.0, 313.5, 3],
};
const RING = {
  F: ['N', 'NN', 'EN', 'E', 'NC', 'NB', 'NI', 'SN', 'S', 'W', 'NW'],          // whole footprint, 0–34 m
  S1: ['N', 'NN', 'LE1', 'LE2', 'LE3', 'NB', 'NI', 'SN', 'S', 'W', 'NW'],      // T ∪ L, 34–38.5 m
  T: ['N', 'X1', 'TL1', 'TL2', 'NI', 'SN', 'S', 'W', 'NW'],                   // tower, 38.5–52 m
  L: ['X1', 'NN', 'LE1', 'LE2', 'LE3', 'NB', 'NI', 'TL2', 'TL1'],
  E: ['NN', 'EN', 'E', 'NC', 'NB', 'LE3', 'LE2', 'LE1'],
};
const G = 5.0, HE = 34.0, HL = 38.5, HT = 52.0;
const FIN_D = 0.55, FIN_T = 0.1, PITCH = 0.75;   // thin blades: depth (glass line -> tip), thickness, pitch (6 per 4.5 m floor)
const GROUND_IN = 1.8;                            // ground-floor glazing recess behind the fin line (upper floors overhang)
const SLOT = [134.4, 333.2];                      // blue glass slot (notch on Columbus Ave): no fins below HL
const H_UP = 4.55, Y2 = G + 4.5 - 0.06;            // terrace floor (site-isec-exp.js upper plaza), recessed-terrace soffit
const REC = 4.0;                                   // terrace glazing recess behind the facade line
const TERRACE_A = [123.6, 261.2], TERRACE_B = [162.72, 290.45];   // stretch ends (same as make_site.py / plan.py)

// ------------------------------------------------------------------ polygon helpers
function fillet(names) {
  const pts = names.map((n) => P[n]);
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const A = pts[(i - 1 + n) % n], B = pts[i], C = pts[(i + 1) % n];
    let r = B[2];
    if (!r) { out.push([B[0], B[1]]); continue; }
    const ax = A[0] - B[0], az = A[1] - B[1], la = Math.hypot(ax, az), cx = C[0] - B[0], cz = C[1] - B[1], lc = Math.hypot(cx, cz);
    const u1 = [ax / la, az / la], u2 = [cx / lc, cz / lc];
    const cos = Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1]));
    const th = Math.acos(cos) / 2;                     // half of the interior angle
    if (th > 1.52) { out.push([B[0], B[1]]); continue; }
    let t = r / Math.tan(th);
    const tmax = 0.48 * Math.min(la, lc);
    if (t > tmax) { t = tmax; r = t * Math.tan(th); }
    const p1 = [B[0] + u1[0] * t, B[1] + u1[1] * t], p2 = [B[0] + u2[0] * t, B[1] + u2[1] * t];
    let bx = u1[0] + u2[0], bz = u1[1] + u2[1]; const bl = Math.hypot(bx, bz); bx /= bl; bz /= bl;
    const d = r / Math.sin(th), c = [B[0] + bx * d, B[1] + bz * d];
    let a1 = Math.atan2(p1[1] - c[1], p1[0] - c[0]), a2 = Math.atan2(p2[1] - c[1], p2[0] - c[0]);
    let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const seg = Math.max(2, Math.ceil(Math.abs(da) * r / 0.9));
    for (let k = 0; k <= seg; k++) { const a = a1 + (da * k) / seg; out.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); }
  }
  // CCW in (x,z) as seen from above with z south = signedArea > 0 ... normalise so outward normal = (dz, -dx)
  return orientOut(out);
}
function sArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }
// ensure the outward normal of edge (dx,dz) is (dz,-dx)/L
function orientOut(p) {
  const a = p[0], b = p[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const m = [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / L) * 0.05, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / L) * 0.05];
  return pointInPoly(m, p) ? p.slice().reverse() : p;
}
// per-vertex outward miter normals (scaled so an offset of d moves both edges by d)
function vNormals(p) {
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    let l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const n1 = [(b[1] - a[1]) / l1, -(b[0] - a[0]) / l1], n2 = [(c[1] - b[1]) / l2, -(c[0] - b[0]) / l2];
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const k = 1 / Math.max(0.35, mx * n1[0] + mz * n1[1]);
    out.push([mx, mz, k]);
  }
  return out;
}
function offset(p, d) { const N = vNormals(p); return p.map((q, i) => [q[0] + N[i][0] * N[i][2] * d, q[1] + N[i][1] * N[i][2] * d]); }
const distPt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ------------------------------------------------------------------ geometry builders (raw BufferGeometry)
function geo(pos, nrm, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** horizontal fin rings along outline p at height y (bottom), skipping edges where skip(i) is true. */
function finRing(p, y, skip) {
  const N = vNormals(p), n = p.length;
  // profile (out offset from tip, dy): inner-bottom -> nose -> inner-top (rounded nose)
  const T = FIN_T, D = FIN_D;
  const prof = [[-D, 0], [-0.05, 0], [0, T * 0.5], [-0.05, T], [-D, T]];   // blade with rounded (chamfered) nose
  const pn = [];  // per profile segment: (horizontal out, up) normal
  for (let k = 0; k < prof.length - 1; k++) {
    const [o0, y0] = prof[k], [o1, y1] = prof[k + 1];
    const dx = o1 - o0, dy = y1 - y0, l = Math.hypot(dx, dy);
    pn.push([dy / l, -dx / l]); // rotate (dx,dy) by -90° -> outward for this winding
  }
  const pos = [], nrm = [], uv = [];
  const P3 = (i, k) => { const [nx, nz, s] = N[i], o = prof[k][0] * s; return [p[i][0] + nx * o, y + prof[k][1], p[i][1] + nz * o]; };
  const caps = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (skip && skip(i)) continue;
    if (skip && skip((i - 1 + n) % n)) caps.push([i, -1]);
    if (skip && skip(j)) caps.push([j, 1]);
    for (let k = 0; k < prof.length - 1; k++) {
      const a0 = P3(i, k), a1 = P3(i, k + 1), b0 = P3(j, k), b1 = P3(j, k + 1);
      const [ho, up] = pn[k];
      const na = [N[i][0] * ho, up, N[i][1] * ho], nb = [N[j][0] * ho, up, N[j][1] * ho];
      // winding: edge i->j has outward (dz,-dx); profile goes bottom->top on the outside
      pos.push(...a0, ...a1, ...b0, ...b0, ...a1, ...b1);
      nrm.push(...na, ...na, ...nb, ...nb, ...na, ...nb);
      uv.push(0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1);
    }
  }
  // end caps where a run is interrupted (slot)
  for (const [i, dir] of caps) {
    const a = p[i], b = p[(i + dir + n) % n], L = distPt(a, b) || 1;
    const tn = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L];
    const pts = prof.map((_, k) => P3(i, k));
    for (let k = 1; k < pts.length - 1; k++) {   // double-sided cap
      for (const tri of [[pts[0], pts[k], pts[k + 1]], [pts[0], pts[k + 1], pts[k]]]) for (const v of tri) { pos.push(...v); nrm.push(...tn); uv.push(0, 0); }
    }
  }
  return geo(pos, nrm, uv);
}
/** vertical walls along closed outline p (outward = (dz,-dx)), uv: u = metres/uScale, v = (y - vBase)/vScale */
function wallRing(p, y0, y1, { uScale = 12, vBase = G, vScale = 9, filter = null, flip = false } = {}) {
  const pos = [], nrm = [], uv = [];
  let u = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], L = distPt(a, b);
    if (L < 1e-4) continue;
    if (filter && !filter(i, a, b)) { u += L; continue; }
    let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
    const u0 = u / uScale, u1 = (u + L) / uScale, v0 = (y0 - vBase) / vScale, v1 = (y1 - vBase) / vScale;
    if (!flip) {
      pos.push(a[0], y0, a[1], a[0], y1, a[1], b[0], y0, b[1], b[0], y0, b[1], a[0], y1, a[1], b[0], y1, b[1]);
      uv.push(u0, v0, u0, v1, u1, v0, u1, v0, u0, v1, u1, v1);
    } else {
      nx = -nx; nz = -nz;
      pos.push(a[0], y0, a[1], b[0], y0, b[1], a[0], y1, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
      uv.push(u0, v0, u1, v0, u0, v1, u1, v0, u1, v1, u0, v1);
    }
    for (let k = 0; k < 6; k++) nrm.push(nx, 0, nz);
    u += L;
  }
  return geo(pos, nrm, uv);
}

// ------------------------------------------------------------------ private materials
function curtainMaterial(ctx) {
  // 1024 x 1024 tile = 12 m (8 modules of 1.5 m) x 9 m (2 floors of 4.5 m); v = 0 at a floor line
  const W = 1024, H = 1024, mod = W / 8, fl = H / 2;
  const R = mulberry(7);
  const lit = [];
  for (let f = 0; f < 2; f++) for (let m = 0; m < 8; m++) lit.push(R());
  const map = canvasTexture(W, H, (g) => {
    for (let f = 0; f < 2; f++) {
      const y0 = H - (f + 1) * fl;
      const grd = g.createLinearGradient(0, y0, 0, y0 + fl);
      grd.addColorStop(0, '#2a5590'); grd.addColorStop(0.55, '#1c3d6c'); grd.addColorStop(1, '#122a4c');
      g.fillStyle = grd; g.fillRect(0, y0, W, fl);
      for (let m = 0; m < 8; m++) {                          // slight per-pane tint variation + sky reflection streaks
        g.fillStyle = `rgba(${60 + 40 * R()},${90 + 50 * R()},${140 + 60 * R()},${0.10 + 0.12 * R()})`;
        g.fillRect(m * mod, y0 + fl * 0.12, mod, fl * 0.66);
      }
      g.fillStyle = '#2e3843'; g.fillRect(0, y0 + fl * 0.84, W, fl * 0.16);   // slab edge / spandrel band
      g.fillStyle = '#5d6a76'; g.fillRect(0, y0 + fl * 0.84, W, 5); g.fillRect(0, y0 + fl - 5, W, 5);
      g.fillStyle = '#3f6fb0'; g.fillRect(0, y0 + fl * 0.78, W, fl * 0.06);   // blue tinted lite above the slab
    }
    g.fillStyle = '#8c939a';
    for (let m = 0; m <= 8; m++) g.fillRect(m * mod - 3, 0, 6, H);           // vertical mullions every 1.5 m
    for (let f = 0; f < 2; f++) g.fillRect(0, H - f * fl - fl * 0.86 - 2, W, 4); // transom at the slab line
  });
  const emi = canvasTexture(W, H, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let f = 0; f < 2; f++) for (let m = 0; m < 8; m++) {
      const v = lit[f * 8 + m];
      if (v < 0.25) continue;
      const y0 = H - (f + 1) * fl;
      const c = v > 0.8 ? '#fff2dc' : v > 0.5 ? '#e8f1ff' : '#8f8a80';
      g.fillStyle = c; g.fillRect(m * mod + 4, y0 + fl * 0.1, mod - 8, fl * 0.7);
    }
  });
  map.wrapS = map.wrapT = emi.wrapS = emi.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: new THREE.Color(1, 0.92, 0.8), emissiveIntensity: 0, roughness: 0.06, metalness: 0.7, envMapIntensity: 1.4 });
  nightGlow(ctx, m, 0.7);
  return m;
}
// ground-floor glazing: reflective grey-blue (#2b3a46) with light mullions every 1.5 m, faint lobby interior;
// tile = 6 m (4 modules) x 5 m (one 5 m storey), lit interior at night via the emissive map
function lobbyMaterial() {
  const W = 512, H = 512, mod = W / 4;
  const map = canvasTexture(W, H, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, '#3a4b58'); grd.addColorStop(0.5, '#2b3a46'); grd.addColorStop(1, '#25313b');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(205,195,175,0.10)'; g.fillRect(0, H * 0.12, W, H * 0.06);          // lobby ceiling / light line
    g.fillStyle = 'rgba(150,140,125,0.10)'; g.fillRect(0, H * 0.62, W, H * 0.38);          // floor & furniture zone
    for (let m = 0; m < 4; m++) { g.fillStyle = 'rgba(120,110,95,0.12)'; g.fillRect(m * mod + mod * 0.3, H * 0.55, mod * 0.35, H * 0.3); }
    g.fillStyle = '#c4c9cd';
    for (let m = 0; m <= 4; m++) g.fillRect(m * mod - 3, 0, 6, H);                         // mullions
    g.fillRect(0, H - 6, W, 6); g.fillRect(0, 0, W, 5); g.fillRect(0, H * 0.18, W, 3);     // sill, head, transom
  });
  const emi = canvasTexture(W, H, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b89a70'; g.fillRect(0, H * 0.2, W, H * 0.8);
    g.fillStyle = '#fff0d8'; g.fillRect(0, H * 0.12, W, H * 0.06);
    g.fillStyle = '#000'; for (let m = 0; m <= 4; m++) g.fillRect(m * mod - 3, 0, 6, H);
  });
  map.wrapS = map.wrapT = emi.wrapS = emi.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, emissiveMap: emi, emissive: new THREE.Color(1, 0.9, 0.75), emissiveIntensity: 0, roughness: 0.08, metalness: 0.45, envMapIntensity: 1.2 });
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ build
export async function build(ctx) {
  const K = makeKit(ctx, 'exp');
  K.defMat('expGlass', curtainMaterial(ctx), { cast: true });
  K.defMat('expSlot', new THREE.MeshStandardMaterial({ color: 0x2d4f9e, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.3, emissive: 0x9ab8ff, emissiveIntensity: 0 }));
  nightGlow(ctx, K.mats.expSlot, 0.25);
  // anodised aluminium fins (sampled: lit #dbd7dd / #95959b, shade #66686b)
  // ground floor / lobby glazing: very dark (#090c0d sampled), warm glow at night
  K.defMat('expLobby', lobbyMaterial());
  nightGlow(ctx, K.mats.expLobby, 0.8);
  K.defMat('expFin', new THREE.MeshStandardMaterial({ color: 0xd9dde0, roughness: 0.2, metalness: 0.9, envMapIntensity: 1.4 }));

  const F = fillet(RING.F), S1 = fillet(RING.S1), T = fillet(RING.T), L = fillet(RING.L), E = fillet(RING.E);
  const Fin = offset(F, -FIN_D), S1in = offset(S1, -FIN_D), Tin = offset(T, -FIN_D);
  const nearSlot = (p, i) => { const a = p[i], b = p[(i + 1) % p.length]; return distPt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], SLOT) < 3.6; };

  // --- terrace stretch (edge indices [FI0, FI1) of F): ground storey under the site's terrace slab
  const nearestIdx = (q) => { let bi = 0, bd = Infinity; F.forEach((p, i) => { const d = distPt(p, q); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const FI0 = nearestIdx(TERRACE_A), FI1 = nearestIdx(TERRACE_B);
  const inStretch = (i) => (FI1 >= FI0 ? i >= FI0 && i < FI1 : i >= FI0 || i < FI1);
  const edgeOf = (q) => { let bi = 0, bd = Infinity; for (let i = 0; i < F.length; i++) { const a = F[i], b = F[(i + 1) % F.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9; const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L2)); const d = Math.hypot(a[0] + dx * t - q[0], a[1] + dz * t - q[1]); if (d < bd) { bd = d; bi = i; } } return bi; };
  const Frec = offset(F, -REC);
  /** horizontal quads between rings A and B (same vertex count) on edges where keep(i), at height y; down = facing down */
  const ringBand = (A, B, y, keep, down) => {
    const pos = [], nrm = [], uv = [];
    for (let i = 0; i < A.length; i++) {
      if (!keep(i)) continue;
      const j = (i + 1) % A.length, a = A[i], b = A[j], c = B[j], d = B[i];
      const tri = down ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
      for (const q of tri) { pos.push(q[0], y, q[1]); nrm.push(0, down ? -1 : 1, 0); uv.push(q[0] / 4, q[1] / 4); }
    }
    return geo(pos, nrm, uv);
  };

  // --- ground floor: dark glazing recessed behind the fin line, aluminium soffit, slim round columns
  const Fg = offset(F, -GROUND_IN);
  const DOORS = [[155.5, 318.5, 6.4, 'EXP'], [141.5, 271.5, 6.4, 'EXP', true], [108.5, 280.5, 4.8, null]];   // Columbus Ave, ISEC plaza (terrace level), busway
  const proj = (poly, x, z) => {
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const px = a[0] + dx * t, pz = a[1] + dz * t, dd = Math.hypot(px - x, pz - z);
      if (!best || dd < best.d) best = { d: dd, px, pz };
    }
    return best;
  };
  const doorPts = DOORS.map(([x, z, w]) => { const q = proj(Fg, x, z); return [q.px, q.pz, w / 2 + 0.15]; });
  const Fgd = [];                                                                // densified glazing line (cut at doors)
  for (let i = 0; i < Fg.length; i++) {
    const a = Fg[i], b = Fg[(i + 1) % Fg.length], n = Math.max(1, Math.ceil(distPt(a, b) / 0.5));
    for (let k = 0; k < n; k++) Fgd.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  K.add('expLobby', wallRing(Fgd, 0, G - 0.05, { uScale: 6, vBase: 0, vScale: 5, filter: (i, a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return !inStretch(edgeOf(m)) && !doorPts.some(([x, z, r]) => distPt(m, [x, z]) < r); } }));
  K.add('metalGrey', ringBand(F, Fg, G - 0.06, (i) => !inStretch(i), true));       // soffit (down-facing)
  // terrace stretch: glazing 4 m back from H_UP to the second-floor soffit, soffit, return walls at both ends
  const [tdx, tdz, tdw] = DOORS[1];
  const tdq = proj(Frec, tdx, tdz);
  const Frd = [];
  for (let i = 0; i < Frec.length; i++) {
    if (!inStretch(i)) continue;
    const a = Frec[i], b = Frec[(i + 1) % Frec.length], n = Math.max(1, Math.ceil(distPt(a, b) / 0.5));
    for (let k = 0; k < n; k++) Frd.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  Frd.push(Frec[FI1]);
  K.add('expLobby', wallRing(Frd, H_UP, Y2 - 0.02, { uScale: 6, vBase: H_UP, vScale: 5, filter: (i, a, b) => i < Frd.length - 1 && distPt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [tdq.px, tdq.pz]) > tdw / 2 + 0.15 }));
  K.add('metalGrey', ringBand(F, Frec, Y2, inStretch, true));
  for (const i of [FI0, FI1]) for (const flip of [true, false]) K.add('metalGrey', wallRing([Fin[i], Frec[i], Frec[i]], H_UP, Y2, { filter: (k) => k === 0, flip, vBase: 0, vScale: 3, uScale: 3 }));
  {
    let acc = 0; const Fc = offset(F, -1.0);
    for (let i = 0; i < Fc.length; i++) {
      const a = Fc[i], b = Fc[(i + 1) % Fc.length], Ls = distPt(a, b);
      for (let s = (8.5 - acc); s < Ls; s += 8.5) {
        const t = s / Ls, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        if (distPt([x, z], SLOT) <= 4.5) continue;
        if (inStretch(i)) { K.cyl(0.22, 0.22, Y2 - H_UP, x, H_UP, z, 10, 'metalGrey', true); ctx.colliders.addCircle(x, z, 0.25, H_UP, Y2); }
        else { K.cyl(0.22, 0.22, G - 0.06, x, 0, z, 10, 'metalGrey', true); ctx.colliders.addCircle(x, z, 0.25, 0, G); }
      }
      acc = (acc + Ls) % 8.5;
    }
  }

  // --- curtain wall (glass line) per height zone
  const notSlot = (p) => (i) => !nearSlot(p, i);
  K.add('expGlass', wallRing(Fin, G, HE, { filter: (i) => !nearSlot(Fin, i) && !inStretch(i) }));
  K.add('expGlass', wallRing(Fin, Y2, HE, { filter: (i) => !nearSlot(Fin, i) && inStretch(i), vBase: Y2 }));
  K.add('expGlass', wallRing(S1in, HE, HL, { filter: notSlot(S1in) }));
  K.add('expGlass', wallRing(Tin, HL, HT));
  // blue-glass slot (full height up to the L roof)
  K.add('expSlot', wallRing(Fin, G, HE, { filter: (i) => nearSlot(Fin, i) }));
  K.add('expSlot', wallRing(S1in, HE, HL, { filter: (i) => nearSlot(S1in, i) }));

  // --- horizontal aluminium fins: 1.5 m pitch, following the cross-section outline at each height
  const zone = (y) => (y < HE ? [F, (i) => nearSlot(F, i)] : y < HL ? [S1, (i) => nearSlot(S1, i)] : [T, null]);
  const ys = [];
  for (let y = G; y < HT - 0.6; y += PITCH) ys.push(y);
  ys.push(HT - FIN_T);
  for (const top of [HE, HL]) {                                                    // a fin exactly at each roof edge
    const k = ys.findIndex((y) => Math.abs(y + FIN_T - top) < 0.8);
    if (k >= 0) ys[k] = top - FIN_T; else ys.push(top - FIN_T);
  }
  for (const y of ys) {
    const [poly, skip] = zone(y + 0.01);
    K.add('expFin', finRing(poly, y, y < Y2 - 0.01 && poly === F ? (i) => skip(i) || inStretch(i) : skip));
    // where a lower roof meets a higher zone, the top fin of the lower zone also runs along the inner walls
  }

  // --- roofs
  K.flat(offset(T, -0.05), HT, 'roofWhite');
  K.flat(offset(L, -0.05), HL, 'roofWhite');
  // east block: planted roof terrace (pavers, planting beds, glass guard rail)
  const Ein = offset(E, -0.2);
  K.flat(Ein, HE, 'paver');
  const R = mulberry(31), placed = [];
  // planting beds (Esri: most of the terrace is planted, with paved paths between): random ellipses that fit inside
  const Ebed = offset(E, -2.2);
  let nb = 0;
  for (let tries = 0; tries < 400 && nb < 14; tries++) {
    const cx = 128 + R() * 44, cz = 284 + R() * 48, rx = 2.2 + R() * 3.2, rz = 1.6 + R() * 2.2, rot = R() * Math.PI;
    const pts = [];
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, rr = 1 + 0.12 * (R() - 0.5); const u = Math.cos(a) * rx * rr, v = Math.sin(a) * rz * rr; pts.push([cx + u * Math.cos(rot) - v * Math.sin(rot), cz + u * Math.sin(rot) + v * Math.cos(rot)]); }
    if (!pts.every((q) => pointInPoly(q, Ebed))) continue;
    if (placed.some(([x, z, r]) => Math.hypot(x - cx, z - cz) < r + Math.max(rx, rz) + 1.4)) continue;
    placed.push([cx, cz, Math.max(rx, rz)]); nb++;
    K.walls(pts, HE, HE + 0.45, 'paver'); K.flat(pts, HE + 0.45, 'hedge');
  }
  K.add('glassRail', wallRing(offset(E, -FIN_D - 0.15), HE, HE + 1.1, { filter: (i, a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return !pointInPoly(m, offset(S1, 0.3)); } }));
  // planted edges along the step-back terraces (visible from the street in f6): planter + shrubs inside the rail
  for (const [poly, y] of [[E, HE], [L, HL]]) {
    const o = offset(poly, -FIN_D - 0.25), i = offset(poly, -FIN_D - 1.35);
    K.add('paver', wallRing(o, y, y + 0.55, { vBase: 0, vScale: 1, uScale: 1 }));
    K.add('paver', wallRing(i, y, y + 0.55, { vBase: 0, vScale: 1, uScale: 1, flip: true }));
    K.flat(o, y + 0.55, 'hedge', [i]);
    const ob = offset(poly, -FIN_D - 0.8);
    for (let k = 0; k < ob.length; k += 3) { const [x, z] = ob[k]; if (pointInPoly([x, z], poly)) K.cyl(0.2, 0.55, 0.9, x, y + 0.55, z, 6, 'hedge'); }
  }
  // L roof: two skylight domes
  for (const [x, z] of [[137, 297], [128.5, 308]]) { K.cyl(2.3, 2.6, 0.6, x, HL, z, 20, 'expFin'); K.cyl(0.4, 2.2, 1.0, x, HL + 0.6, z, 20, 'glassRail'); }
  // high roof: 2 x 6 lab exhaust stacks + lattice-screened mechanical yard at the S end (Esri aerial)
  for (let gi = 0; gi < 2; gi++) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x = 106.5 + gi * 6.5 + c * 2.6, z = 309 + r * 2.8 + gi * 0.8;
    K.cyl(0.9, 0.9, 1.2, x, HT, z, 12, 'expFin');
    K.cyl(0.55, 0.62, 4.2, x, HT + 1.2, z, 12, 'expFin');
  }
  {
    const ang = Math.atan2(340.9 - 349.8, 133.9 - 121.4);         // along the Columbus Ave face
    const cx = 124.5, cz = 340.0, w = 13, d = 8.5, hh = 4.2;
    const c = Math.cos(ang), s = Math.sin(ang);
    const rect = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]);
    K.walls(rect, HT, HT + hh, 'meshScreen');
    K.walls(rect.slice().reverse(), HT, HT + hh, 'meshScreen');
    for (const [u, v] of [[-3, 0], [3, 0]]) {
      const x = cx + u * c - v * s, z = cz + u * s + v * c;
      K.box(5, 2.2, 5, x, HT, z, -ang, 'expFin');
      K.cyl(1.9, 1.9, 0.5, x, HT + 2.2, z, 18, 'expFin');
    }
  }

  // --- entrances: aluminium-framed glass door groups in the ground-floor glazing + canopy fascia
  const S = signs(ctx);
  const doorAt = (x, z, w, txt, terrace = false) => {
    // nearest edge of the recessed ground glazing (terrace door: the recessed terrace glazing, floor at H_UP)
    let best = null;
    const line = terrace ? Frec : Fg, y0 = terrace ? H_UP : 0, yTop = terrace ? Y2 : G;
    for (let i = 0; i < line.length; i++) {
      if (terrace && !inStretch(i)) continue;
      const a = line[i], b = line[(i + 1) % line.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const px = a[0] + dx * t, pz = a[1] + dz * t, dd = Math.hypot(px - x, pz - z);
      if (!best || dd < best.d) { const Ls = Math.sqrt(L2); best = { d: dd, px, pz, tx: dx / Ls, tz: dz / Ls, nx: dz / Ls, nz: -dx / Ls }; }
    }
    const e = best, rot = Math.atan2(e.nx, e.nz);
    const nd = Math.max(2, Math.round(w / 1.6)), rc = 0.7;      // door group recessed rc behind the glazing
    const cx = e.px - e.nx * rc, cz = e.pz - e.nz * rc;
    for (let k = 0; k <= nd; k++) {
      const u = -w / 2 + (w * k) / nd;
      K.box(0.12, 3.1, 0.18, cx + e.tx * u, y0, cz + e.tz * u, rot, 'metalGrey');
    }
    K.box(w + 0.3, 0.4, 0.22, cx, y0 + 3.1, cz, rot, 'metalGrey');
    K.box(w + 0.3, 0.05, rc + 0.2, e.px - e.nx * rc / 2, y0 + 3.5, e.pz - e.nz * rc / 2, rot, 'metalGrey');   // vestibule head
    for (const sgn of [-1, 1]) K.box(0.15, 3.5, rc, e.px + e.tx * sgn * (w / 2 + 0.15) - e.nx * rc / 2, y0, e.pz + e.tz * sgn * (w / 2 + 0.15) - e.nz * rc / 2, rot, 'metalGrey');
    { const hw = w / 2 + 0.15; K.add('expLobby', wallRing([[e.px - e.tx * hw, e.pz - e.tz * hw], [e.px + e.tx * hw, e.pz + e.tz * hw], [e.px - e.nx * 0.01, e.pz - e.nz * 0.01]], y0 + 3.5, yTop - 0.05, { uScale: 6, vBase: y0, vScale: 5, filter: (k) => k === 0 })); }   // transom over the recess
    K.add('expLobby', wallRing([[cx - e.tx * w / 2, cz - e.tz * w / 2], [cx + e.tx * w / 2, cz + e.tz * w / 2], [cx + e.tx * w / 2 - e.nx * 0.01, cz + e.tz * w / 2 - e.nz * 0.01]], y0, y0 + 3.1, { uScale: 6, vBase: y0, vScale: 5, filter: (i) => i === 0 }));
    if (txt) S.add(txt, { x: e.px + e.nx * 0.2, y: y0 + 3.85, z: e.pz + e.nz * 0.2, rotY: rot, h: 0.42, style: 'letters' });
    return e;
  };
  for (const [x, z, w, txt, terr] of DOORS) doorAt(x, z, w, txt, !!terr);
  // building name on the soffit fascia over the Columbus Ave entrance and toward the ISEC plaza
  {
    const along = (x, z, txt, h) => {
      let best = null;
      for (let i = 0; i < F.length; i++) {
        const a = F[i], b = F[(i + 1) % F.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
        const px = a[0] + dx * t, pz = a[1] + dz * t, dd = Math.hypot(px - x, pz - z);
        if (!best || dd < best.d) { const Ls = Math.sqrt(L2); best = { d: dd, px, pz, nx: dz / Ls, nz: -dx / Ls }; }
      }
      S.add(txt, { x: best.px + best.nx * 0.06, y: G + 0.62, z: best.pz + best.nz * 0.06, rotY: Math.atan2(best.nx, best.nz), h, style: 'letters' });
    };
    along(152.5, 320.8, 'Northeastern University  EXP', 0.5);
    // (the ISEC-plaza side's cut-metal sign is on the terrace wall in site-isec-exp)
  }

  K.flush(ctx.scene);
  S.build(ctx.scene);

  // --- colliders, label
  // ground storey / recessed terrace: per vertex, the terrace glazing line on the stretch, else the lobby glazing / facade
  const Fc0 = offset(F, -GROUND_IN + 0.2), FcR = offset(F, -REC + 0.2);
  const onS = (i) => inStretch(i) || inStretch((i - 1 + F.length) % F.length);
  ctx.colliders.addPolygon(F.map((q, i) => (onS(i) ? FcR[i] : Fc0[i])), 0, G);
  ctx.colliders.addPolygon(F.map((q, i) => (onS(i) ? FcR[i] : q)), G, Y2 + 0.06);
  ctx.colliders.addPolygon(F, Y2 + 0.06, HE);
  ctx.colliders.addPolygon(S1, HE, HL);
  ctx.colliders.addPolygon(T, HL, HT + 1);
  label(ctx, { name: 'Northeastern EXP', zh: '东北大学 EXP 科研大楼', poly: F, teleport: { x: 139, z: 362, yaw: (25 * Math.PI) / 180 } });
}
