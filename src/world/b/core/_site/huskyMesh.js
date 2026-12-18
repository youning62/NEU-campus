// Sculpted "King Husky" (1962 bronze, Ell Hall lobby), built as a smooth implicit surface (signed-distance
// primitives blended with smooth-min, carved with smooth-subtraction) and polygonised with surface nets:
// body at 12.5 mm, head at 6 mm resolution, vertex normals from the SDF gradient (smooth, no facets).
// Pose (Northeastern Global News photos 2022, reference only): seated Siberian husky, straight forelegs with paws,
// haunches and hind feet on the base, deep neck/chest ruff framing the face, head turned ~30 deg to its right,
// wedge skull with brow ridges and eye sockets, tapered muzzle, pointed ears with inner hollows, bushy tail curled
// round its right side to the front paws. Nose, muzzle top and eyes are rubbed bright (returned as `shiny`).
// Local frame: dog faces +z, y up (0 = top of the bronze base plate), dog's right = -x. Ear tips ~0.86 m.
import * as THREE from 'three';

// ---------------------------------------------------------------- SDF toolkit
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function sEll(px, py, pz, c, r) { // ellipsoid (bounded approximation, good near the surface)
  const x = (px - c[0]) / r[0], y = (py - c[1]) / r[1], z = (pz - c[2]) / r[2];
  const k0 = len3(x, y, z), k1 = len3(x / r[0], y / r[1], z / r[2]);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(r[0], r[1], r[2]);
}
function sCone(px, py, pz, a, b, ra, rb) { // tapered capsule a(ra) -> b(rb)
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const qx = px - a[0], qy = py - a[1], qz = pz - a[2];
  const L2 = bx * bx + by * by + bz * bz;
  const t = Math.max(0, Math.min(1, (qx * bx + qy * by + qz * bz) / L2));
  return len3(qx - bx * t, qy - by * t, qz - bz * t) - (ra + (rb - ra) * t);
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const ssub = (d, cut, k) => { const h = Math.max(k - Math.abs(-cut - d), 0) / k; return Math.max(d, -cut) + h * h * k * 0.25; };

// ---------------------------------------------------------------- the dog
// Proportions (front ref): ear tips 0.86 m; head (chin->crown) ~0.19 = 22 %; widest at the haunches/ruff ~0.42 m.
const TAIL = [[0.0, 0.08, -0.25, 0.046], [-0.11, 0.065, -0.23, 0.052], [-0.185, 0.055, -0.13, 0.052], [-0.195, 0.045, 0.0, 0.046], [-0.16, 0.04, 0.12, 0.038], [-0.095, 0.035, 0.205, 0.026]];
const NECK = [0, 0.6, 0.03];          // head pivot
function bodySdf(x, y, z) {
  let d = sEll(x, y, z, [0, 0.15, -0.1], [0.15, 0.15, 0.15]);                         // rump
  for (const s of [-1, 1]) d = smin(d, sEll(x, y, z, [s * 0.135, 0.125, -0.04], [0.09, 0.125, 0.145]), 0.04); // bulging haunches
  d = smin(d, sCone(x, y, z, [0, 0.2, -0.08], [0, 0.46, 0.0], 0.13, 0.11), 0.06);     // torso
  d = smin(d, sEll(x, y, z, [0, 0.39, 0.045], [0.13, 0.12, 0.085]), 0.05);           // broad chest
  // ruff: a flared fur shell wider than the head, and a bib framing the face down the chest
  let ruff = sEll(x, y, z, [0, 0.6, 0.015], [0.175, 0.13, 0.11]);
  ruff = smin(ruff, sEll(x, y, z, [0, 0.46, 0.07], [0.12, 0.13, 0.07]), 0.04);
  const rr = Math.hypot(x, (y - 0.66) * 1.1);                                          // fur rings round the face
  ruff += 0.003 * Math.sin(rr * 95 + Math.sin(x * 70) * 1.2) * Math.max(0, Math.min(1, (y - 0.36) * 10));
  d = smin(d, ruff, 0.035);
  // forelegs: two separate straight columns (tight blend so the gap between them stays open), paws on the plinth edge
  let legs = 1e9;
  for (const s of [-1, 1]) {
    let leg = sCone(x, y, z, [s * 0.055, 0.03, 0.17], [s * 0.058, 0.36, 0.1], 0.033, 0.037);
    leg = smin(leg, sEll(x, y, z, [s * 0.056, 0.022, 0.19], [0.037, 0.022, 0.048]), 0.018);    // paw
    for (const t of [-1, 0, 1]) leg = ssub(leg, sEll(x, y, z, [s * 0.056 + t * 0.018, 0.03, 0.238], [0.0025, 0.012, 0.01]), 0.004); // toe grooves
    legs = Math.min(legs, leg);
    d = smin(d, sEll(x, y, z, [s * 0.135, 0.024, 0.085], [0.04, 0.024, 0.07]), 0.03); // hind feet beside the forelegs
  }
  d = smin(d, legs, 0.02);
  let tail = 1e9;
  for (let i = 0; i < TAIL.length - 1; i++) { const a = TAIL[i], b = TAIL[i + 1]; tail = Math.min(tail, sCone(x, y, z, a, b, a[3], b[3])); }
  tail += 0.002 * Math.sin(x * 120 + z * 90);
  return smin(d, tail, 0.025);
}
// head in HEAD-LOCAL coords (before the turn); faces +z
function headSdf(x, y, z) {
  let d = sEll(x, y, z, [0, 0.755, 0.02], [0.08, 0.06, 0.075]);                       // skull
  d = smin(d, sEll(x, y, z, [0, 0.7, 0.035], [0.095, 0.062, 0.07]), 0.03);              // face mass
  d = smin(d, sEll(x, y, z, [0, 0.702, 0.11], [0.047, 0.037, 0.056]), 0.03);          // SHORT broad blunt muzzle
  d = smin(d, sEll(x, y, z, [0, 0.673, 0.1], [0.03, 0.02, 0.035]), 0.015);            // chin
  d = smin(d, sEll(x, y, z, [0, 0.712, 0.16], [0.025, 0.017, 0.014]), 0.012);         // nose leather
  d = ssub(d, sEll(x, y, z, [0, 0.69, 0.165], [0.018, 0.003, 0.01]), 0.004);           // mouth line
  for (const s of [-1, 1]) {
    let cheek = sEll(x, y, z, [s * 0.088, 0.69, 0.0], [0.048, 0.062, 0.04]);        // cheek fur tufts
    cheek += 0.003 * Math.sin(y * 210 + s * x * 60);
    d = smin(d, cheek, 0.02);
    d = smin(d, sEll(x, y, z, [s * 0.033, 0.753, 0.085], [0.03, 0.011, 0.02]), 0.012);  // brow ridge
    d = ssub(d, sEll(x, y, z, [s * 0.034, 0.735, 0.097], [0.017, 0.013, 0.012]), 0.006); // eye socket
    d = Math.min(d, len3(x - s * 0.034, y - 0.735, z - 0.089) - 0.011);                 // eyeball
    // broad triangular ear set wide, ~eye-to-crown tall; hollow on the front face
    const ez = (z - 0.0) * 2.2;
    let ear = sCone(x - s * 0.056, y - 0.785, ez, [0, 0, 0], [s * 0.016, 0.07, 0], 0.046, 0.008) / 2.2 * 1.6;
    ear = ssub(ear, sEll(x, y, z, [s * 0.062, 0.808, 0.019], [0.024, 0.034, 0.01]), 0.005);
    d = smin(d, ear, 0.012);
  }
  return d;
}

// ---------------------------------------------------------------- surface nets
const CE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
function surfaceNets(f, min, max, h) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const V = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[I(i, j, k)] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  const cx = nx - 1, cy = ny - 1, C = (i, j, k) => i + cx * (j + cy * k);
  const cv = new Int32Array(cx * cy * (nz - 1)).fill(-1), verts = [];
  const cval = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { const v = V[I(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; cval[c] = v; if (v < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of CE) {
      const va = cval[a], vb = cval[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++;
    }
    cv[C(i, j, k)] = verts.length / 3;
    verts.push(min[0] + (i + sx / n) * h, min[1] + (j + sy / n) * h, min[2] + (k + sz / n) * h);
  }
  // normals from the gradient
  const nrm = new Float32Array(verts.length), e = h * 0.5;
  for (let q = 0; q < verts.length; q += 3) {
    const x = verts[q], y = verts[q + 1], z = verts[q + 2];
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = len3(gx, gy, gz) || 1; nrm[q] = gx / l; nrm[q + 1] = gy / l; nrm[q + 2] = gz / l;
  }
  const tris = [];
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // winding: compare face normal with the averaged vertex normal
    const P = (v) => [verts[v * 3], verts[v * 3 + 1], verts[v * 3 + 2]];
    const A = P(a), B = P(b), Cc = P(c);
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    const dot = fx * (nrm[a * 3] + nrm[c * 3]) + fy * (nrm[a * 3 + 1] + nrm[c * 3 + 1]) + fz * (nrm[a * 3 + 2] + nrm[c * 3 + 2]);
    if (dot >= 0) tris.push(a, b, c, a, c, d); else tris.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = V[I(i, j, k)] < 0;
    if (i < nx - 1 && (V[I(i + 1, j, k)] < 0) !== v0) quad(cv[C(i, j - 1, k - 1)], cv[C(i, j, k - 1)], cv[C(i, j, k)], cv[C(i, j - 1, k)]);
    if (j < ny - 1 && (V[I(i, j + 1, k)] < 0) !== v0) quad(cv[C(i - 1, j, k - 1)], cv[C(i, j, k - 1)], cv[C(i, j, k)], cv[C(i - 1, j, k)]);
    if (k < nz - 1 && (V[I(i, j, k + 1)] < 0) !== v0) quad(cv[C(i - 1, j - 1, k)], cv[C(i, j - 1, k)], cv[C(i, j, k)], cv[C(i - 1, j, k)]);
  }
  return { verts, nrm, tris };
}

function toGeom({ verts, nrm, tris }, keep, M = null) {
  const pos = [], nn = [];
  const nm = M ? new THREE.Matrix3().setFromMatrix4(M) : null, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let t = 0; t < tris.length; t += 3) {
    if (keep && !keep(tris[t], tris[t + 1], tris[t + 2])) continue;
    for (let q = 0; q < 3; q++) {
      const i = tris[t + q] * 3;
      v.set(verts[i], verts[i + 1], verts[i + 2]); w.set(nrm[i], nrm[i + 1], nrm[i + 2]);
      if (M) { v.applyMatrix4(M); w.applyMatrix3(nm).normalize(); }
      pos.push(v.x, v.y, v.z); nn.push(w.x, w.y, w.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
  return g;
}

/** @returns {{bronze: THREE.BufferGeometry, shiny: THREE.BufferGeometry}} in the local frame (see header) */
export function huskyGeometry() {
  const body = surfaceNets(bodySdf, [-0.27, -0.02, -0.33], [0.27, 0.76, 0.29], 0.0115);
  const head = surfaceNets(headSdf, [-0.16, 0.6, -0.08], [0.16, 0.89, 0.2], 0.0055);
  const turn = new THREE.Matrix4().makeTranslation(NECK[0], NECK[1], NECK[2])
    .multiply(new THREE.Matrix4().makeRotationY(-0.32))
    .multiply(new THREE.Matrix4().makeRotationX(0.05))
    .multiply(new THREE.Matrix4().makeScale(1.15, 1.15, 1.15))           // head ~22 % of the statue height
    .multiply(new THREE.Matrix4().makeTranslation(-NECK[0], -NECK[1], -NECK[2]));
  // rubbed-bright parts: nose + top of the muzzle only
  const hv = head.verts;
  const isShiny = (a, b, c) => {
    const x = (hv[a * 3] + hv[b * 3] + hv[c * 3]) / 3, y = (hv[a * 3 + 1] + hv[b * 3 + 1] + hv[c * 3 + 1]) / 3, z = (hv[a * 3 + 2] + hv[b * 3 + 2] + hv[c * 3 + 2]) / 3;
    if (len3(x, y - 0.712, z - 0.16) < 0.032) return true;                 // nose
    if (z > 0.1 && y > 0.708 && Math.abs(x) < 0.042) return true;          // top of the muzzle
    return false;
  };
  const bronze = toGeom(body);
  const headB = toGeom(head, (a, b, c) => !isShiny(a, b, c), turn);
  const shiny = toGeom(head, isShiny, turn);
  const merge = (gs) => {
    const N = gs.reduce((s, g) => s + g.attributes.position.array.length, 0);
    const p = new Float32Array(N), n = new Float32Array(N);
    let o = 0;
    for (const g of gs) { p.set(g.attributes.position.array, o); n.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    return g;
  };
  return { bronze: merge([bronze, headB]), shiny };
}
