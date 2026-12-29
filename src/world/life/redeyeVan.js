// RedEye campus shuttle: a high-roof Transit-style van built entirely in code.
//
//   import { createRedEyeVan, updateRedEyeWheels } from './redeyeVan.js';
//   const van = createRedEyeVan();           // THREE.Group, origin on the ground, centred
//   scene.add(van);                          // between the bumpers. Units are metres.
//   // every frame:
//   updateRedEyeWheels(van, speed * dt, steerRadians);
//
// Local frame (same as src/world/life/carModels.js): +z = forward, +y = up,
// +x = the van's LEFT side (driver side in the US).
// Overall size: 5.50 m long, 2.03 m wide (2.37 m across the mirrors), 2.66 m tall
// including the roof unit.
//
// Wheels are separate children named frontLeftWheel / frontRightWheel /
// rearLeftWheel / rearRightWheel. Each one pivots at its own wheel centre, and its
// rotation order is 'YXZ'. So rotation.y steers, and rotation.x rolls about the
// already-steered axle. Rolling forward by d metres means rotation.x += d / WHEEL_R.
//
// Materials and geometry are built once and shared by every van. Each van gets its
// own head-light and tail-light materials, so van.userData.setLights(head, brake)
// only changes that one van.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------- dimensions
const L = 5.5, W = 2.03, HW = W / 2;
const R = 0.06;            // edge chamfer between the side panels and the roof / nose / tail
const T = 0.04;            // side-panel sheet thickness
export const WHEEL_R = 0.375;
const WHEEL_W = 0.235, TRACK_X = 0.86;
const AXLE_F = 1.8, AXLE_R = -1.72;
const ARCH_R = 0.47;

// Side silhouette as [z, y] points, front bottom → over the roof → rear bottom.
const PROFILE = [
  [2.6, 0.34],    // 0 under the front bumper
  [2.72, 0.48],   // 1
  [2.74, 0.78],   // 2
  [2.7, 1.02],    // 3 hood lip
  [2.5, 1.13],    // 4
  [2.08, 1.32],   // 5 windshield base
  [1.18, 2.3],    // 6 windshield top
  [0.98, 2.45],   // 7
  [0.68, 2.52],   // 8 roof
  [-1.75, 2.52],  // 9 the roof turns black behind here, where the chevron meets it
  [-2.6, 2.52],   // 10
  [-2.73, 2.44],  // 11
  [-2.75, 2.24],  // 12 rear window top
  [-2.75, 1.34],  // 13 rear window bottom
  [-2.75, 0.5],   // 14
  [-2.68, 0.34],  // 15 under the rear bumper
];
const SEG_WINDSHIELD = 5, SEG_REARGLASS = 12, SEG_REARLOWER = 13;

// The livery canvas spans these vehicle coordinates.
const CZ0 = -2.8, CZ1 = 2.8, CY0 = 0, CY1 = 2.6;

const COL = {
  red: '#d10f17',
  black: '#141517',
  white: '#f2f2f0',
  clad: '#202124',
  neu: '#f6e8e6',
};

// ---------------------------------------------------------------- small helpers
const v2 = ([z, y]) => new THREE.Vector2(z, y);

function segNormal(a, b) {                     // outward normal in (z, y)
  const dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy);
  return [dy / l, -dz / l];
}
/** Mitred vertex normals of an open polyline, scaled so an offset of r stays r from both edges. */
function vertexNormals(P) {
  const segs = [];
  for (let i = 0; i < P.length - 1; i++) segs.push(segNormal(P[i], P[i + 1]));
  return P.map((_, i) => {
    if (i === 0) return segs[0];
    if (i === P.length - 1) return segs[segs.length - 1];
    const a = segs[i - 1], b = segs[i];
    let nz = a[0] + b[0], ny = a[1] + b[1];
    const l = Math.hypot(nz, ny); nz /= l; ny /= l;
    const k = 1 / Math.max(0.5, nz * a[0] + ny * a[1]);
    return [nz * k, ny * k];
  });
}
const PN = vertexNormals(PROFILE);
const inset = (i, r) => [PROFILE[i][0] - PN[i][0] * r, PROFILE[i][1] - PN[i][1] * r];

/** Keep only position / normal / uv so everything can be merged. */
function clean(g) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.clearGroups();
  return g;
}
function box(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return clean(g);
}
const merge = (list) => mergeGeometries(list.map(clean), false);

function roundedRect(z0, y0, z1, y1, r) {
  const s = new THREE.Path();
  s.moveTo(z0 + r, y0);
  s.lineTo(z1 - r, y0); s.absarc(z1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(z1, y1 - r); s.absarc(z1 - r, y1 - r, r, 0, Math.PI / 2, false);
  s.lineTo(z0 + r, y1); s.absarc(z0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(z0, y0 + r); s.absarc(z0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

// ---------------------------------------------------------------- side windows
// [z, y] outlines. The front-door glass follows the A-pillar, 0.2 m behind it.
const A_LINE = (y) => PROFILE[5][0] + (y - PROFILE[5][1]) * (PROFILE[6][0] - PROFILE[5][0]) / (PROFILE[6][1] - PROFILE[5][1]);
const WIN_Y0 = 1.44, WIN_Y1 = 2.2;
function windowPaths() {
  const door = new THREE.Path([
    v2([A_LINE(WIN_Y0) - 0.2, WIN_Y0]), v2([0.62, WIN_Y0]), v2([0.62, WIN_Y1]), v2([A_LINE(WIN_Y1) - 0.2, WIN_Y1]),
  ]);
  return [
    door,
    roundedRect(-0.7, WIN_Y0, 0.4, WIN_Y1, 0.07),
    roundedRect(-2.42, WIN_Y0, -0.88, WIN_Y1, 0.07),
  ];
}

/** Side outline: the profile inset by R along the top, wheel arches cut along the bottom. */
function sideOutline() {
  const top = PROFILE.map((_, i) => inset(i, R));
  const pts = top.map(v2);
  const yb = 0.36, wc = WHEEL_R;
  for (const wz of [AXLE_R, AXLE_F]) {        // walk rear → front along the sill
    pts.push(v2([wz - ARCH_R, yb]));
    for (let k = 0; k <= 14; k++) {
      const a = Math.PI - (k / 14) * Math.PI;
      pts.push(v2([wz + ARCH_R * Math.cos(a), wc + ARCH_R * Math.sin(a)]));
    }
    pts.push(v2([wz + ARCH_R, yb]));
  }
  return new THREE.Shape(pts);
}

/**
 * Re-sort the triangles of a non-indexed geometry into material groups.
 * classify(nx, ny, nz) → group index.
 */
function regroup(g, n, classify) {
  const pos = g.attributes.position.array, nor = g.attributes.normal.array, uv = g.attributes.uv.array;
  const buckets = Array.from({ length: n }, () => ({ p: [], n: [], u: [] }));
  for (let t = 0; t < pos.length / 9; t++) {
    const b = buckets[classify(nor[t * 9], nor[t * 9 + 1], nor[t * 9 + 2])];
    for (let k = 0; k < 9; k++) { b.p.push(pos[t * 9 + k]); b.n.push(nor[t * 9 + k]); }
    for (let k = 0; k < 6; k++) b.u.push(uv[t * 6 + k]);
  }
  const out = new THREE.BufferGeometry();
  const P = [], N = [], U = [];
  let start = 0;
  buckets.forEach((b, i) => {
    P.push(...b.p); N.push(...b.n); U.push(...b.u);
    out.addGroup(start, b.p.length / 3, i);
    start += b.p.length / 3;
  });
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return out;
}

/**
 * One side panel. Groups: 0 = outside (livery), 1 = inside (cabin trim), 2 = window reveals.
 * side = +1 builds the left (+x) panel, -1 the right (-x) panel.
 */
function sidePanelGeometry(side) {
  const shape = sideOutline();
  shape.holes = windowPaths();
  let g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 6 });
  g = clean(g);
  // UVs straight from the side elevation, so the canvas lines up with vehicle coordinates.
  // On the left side the front is at u = 0; on the right side the front is at u = 1.
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i), y = p.getY(i);
    const u = side > 0 ? (CZ1 - z) / (CZ1 - CZ0) : (z - CZ0) / (CZ1 - CZ0);
    uv.setXY(i, u, (y - CY0) / (CY1 - CY0));
  }
  // Extrusion runs along local +z, which becomes vehicle -x after the rotation below.
  const outerNz = side > 0 ? -1 : 1;
  g = regroup(g, 3, (nx, ny, nz) => (nz * outerNz > 0.9 ? 0 : nz * outerNz < -0.9 ? 1 : 2));
  g.rotateY(-Math.PI / 2);
  g.translate(side > 0 ? HW : -HW + T, 0, 0);
  return g;
}

function sideGlassGeometry(side, x = HW - T * 0.5) {
  const parts = windowPaths().map((p) => {
    const g = clean(new THREE.ShapeGeometry(new THREE.Shape(p.getPoints(6))));
    const pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getX(i), y = pos.getY(i);
      uv.setXY(i, side > 0 ? (CZ1 - z) / (CZ1 - CZ0) : (z - CZ0) / (CZ1 - CZ0), (y - CY0) / (CY1 - CY0));
    }
    g.rotateY(-Math.PI / 2);
    g.translate(side * x, 0, 0);
    return g;
  });
  return merge(parts);
}

// ---------------------------------------------------------------- body skin
// The roof, nose and tail, swept across the width, with a chamfer down to each side panel.
// Returns { outer, inner }. outer has vertex colours (red or black paint); inner faces
// the cabin.
function skinGeometry() {
  const red = new THREE.Color(COL.red), black = new THREE.Color(COL.black), dark = new THREE.Color(COL.clad);
  const xi = HW - R;
  const openings = {
    [SEG_WINDSHIELD]: [[-xi + 0.095, xi - 0.095]],
    [SEG_REARGLASS]: [[-0.84, -0.05], [0.05, 0.84]],
  };
  const op = [], oc = [], ip = [];
  const P3 = (x, zy) => new THREE.Vector3(x, zy[1], zy[0]);
  function quad(a, b, c, d, outward, color) {
    // Wind a-b-c-d so the face normal agrees with outward.
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.dot(outward) < 0) [b, d] = [d, b];
    for (const v of [a, b, c, a, c, d]) { op.push(v.x, v.y, v.z); oc.push(color.r, color.g, color.b); }
    for (const v of [a, c, b, a, d, c]) ip.push(v.x, v.y, v.z);
  }
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const a = PROFILE[i], b = PROFILE[i + 1];
    const sn = segNormal(a, b);
    const out = new THREE.Vector3(0, sn[1], sn[0]);
    const zc = (a[0] + b[0]) / 2;
    let color = red;
    if (i === 0 || i === PROFILE.length - 2) color = dark;
    else if (i !== SEG_REARLOWER && zc < -1.74) color = black;
    // spans of solid skin across the width
    let spans = [[-xi, xi]];
    for (const [o0, o1] of openings[i] || []) {
      spans = spans.flatMap(([s0, s1]) => {
        const r = [];
        if (o0 > s0) r.push([s0, Math.min(o0, s1)]);
        if (o1 < s1) r.push([Math.max(o1, s0), s1]);
        return r;
      });
    }
    for (const [x0, x1] of spans) quad(P3(x0, a), P3(x1, a), P3(x1, b), P3(x0, b), out, color);
    // chamfers
    for (const s of [1, -1]) {
      const ia = inset(i, R), ib = inset(i + 1, R);
      const o = new THREE.Vector3(s * 0.7, sn[1], sn[0]);
      quad(P3(s * xi, a), P3(s * HW, ia), P3(s * HW, ib), P3(s * xi, b), o, color);
    }
  }
  const outer = new THREE.BufferGeometry();
  outer.setAttribute('position', new THREE.Float32BufferAttribute(op, 3));
  outer.setAttribute('color', new THREE.Float32BufferAttribute(oc, 3));
  outer.computeVertexNormals();
  const inner = new THREE.BufferGeometry();
  inner.setAttribute('position', new THREE.Float32BufferAttribute(ip, 3));
  inner.computeVertexNormals();
  return { outer, inner: clean(inner) };
}

/** Windshield and the two rear-door windows. They sit just inside the skin. */
function endGlassGeometry() {
  const a = PROFILE[5], b = PROFILE[6], sn = segNormal(a, b), e = 0.012;
  const xw = HW - R - 0.095;
  const ws = new THREE.BufferGeometry();
  const A = [a[0] - sn[0] * e, a[1] - sn[1] * e], B = [b[0] - sn[0] * e, b[1] - sn[1] * e];
  ws.setAttribute('position', new THREE.Float32BufferAttribute([
    -xw, A[1], A[0], xw, A[1], A[0], xw, B[1], B[0],
    -xw, A[1], A[0], xw, B[1], B[0], -xw, B[1], B[0],
  ], 3));
  ws.computeVertexNormals();
  const rear = [[-0.84, -0.05], [0.05, 0.84]].map(([x0, x1]) => {
    const g = new THREE.PlaneGeometry(x1 - x0, PROFILE[12][1] - PROFILE[13][1]);
    g.rotateY(Math.PI);
    g.translate((x0 + x1) / 2, (PROFILE[12][1] + PROFILE[13][1]) / 2, -2.75 + e);
    return g;
  });
  return merge([ws, ...rear]);
}

// ---------------------------------------------------------------- livery canvas
const canvasSize = () => [2048, Math.round(2048 * (CY1 - CY0) / (CZ1 - CZ0))];
function canvasMapping(frontAtLeft, cw, ch) {
  return {
    X: (z) => (frontAtLeft ? (CZ1 - z) : (z - CZ0)) / (CZ1 - CZ0) * cw,
    Y: (y) => (CY1 - y) / (CY1 - CY0) * ch,
    S: (m) => m / (CZ1 - CZ0) * cw,
  };
}
/**
 * The big "redeye": "red" in red, "eye" in white. It sits on a diagonal that follows
 * the chevron and rises toward the rear on both sides. Part of it runs over the rear
 * side window, so it is drawn twice: on the body panel and on a see-through window
 * decal.
 */
function drawRedeye(g, X, Y, S, frontAtLeft) {
  const size = S(0.5);
  g.save();
  g.translate(X(-1.42), Y(1.56));
  g.rotate((frontAtLeft ? -1 : 1) * THREE.MathUtils.degToRad(40));
  g.font = `300 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  const wr = g.measureText('red').width, we = g.measureText('eye').width;
  const scale = Math.min(1, S(1.65) / (wr + we));
  g.scale(scale, scale);
  const x0 = -(wr + we) / 2;
  g.fillStyle = '#e3141f'; g.fillText('red', x0, 0);
  g.fillStyle = COL.white; g.fillText('eye', x0 + wr, 0);
  g.restore();
}
/** Transparent canvas with only the lettering that crosses the side windows. */
function windowDecalTexture(frontAtLeft) {
  const [cw, ch] = canvasSize();
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d');
  const { X, Y, S } = canvasMapping(frontAtLeft, cw, ch);
  drawRedeye(g, X, Y, S, frontAtLeft);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Draws one side of the livery. Shapes are placed in vehicle coordinates, so the
 * left and right sides mirror each other: red nose, black tail, white chevron between.
 * Text is always drawn reading left-to-right and is never mirrored.
 */
function liveryTexture(frontAtLeft) {
  const [cw, ch] = canvasSize();
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d');
  const { X, Y, S } = canvasMapping(frontAtLeft, cw, ch);
  const poly = (pts, fill) => {
    g.beginPath();
    pts.forEach(([z, y], i) => (i ? g.lineTo(X(z), Y(y)) : g.moveTo(X(z), Y(y))));
    g.closePath(); g.fillStyle = fill; g.fill();
  };

  g.fillStyle = COL.red; g.fillRect(0, 0, cw, ch);
  // chevron: roof → V point → sill, black behind it
  const chev = (dz) => [[-1.7 + dz, 2.7], [-0.45 + dz, 1.02], [-0.95 + dz, 0.2], [-3, 0.2], [-3, 2.7]];
  poly(chev(0.13), COL.white);
  poly(chev(0.1), '#9a9b9d');                   // thin grey keyline between white and black
  poly(chev(0.075), COL.black);
  // black lower cladding
  g.fillStyle = COL.clad;
  g.fillRect(0, Y(0.62), cw, Y(0) - Y(0.62));
  // front door shut line and handle
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = S(0.008);
  g.beginPath(); g.moveTo(X(0.52), Y(0.64)); g.lineTo(X(0.52), Y(2.36)); g.stroke();
  g.beginPath(); g.moveTo(X(A_LINE(2.3) - 0.02), Y(2.34)); g.lineTo(X(A_LINE(1.32) - 0.02), Y(1.32));
  g.lineTo(X(2.0), Y(0.64)); g.stroke();

  const text = (str, z, y, size, { font = '"Helvetica Neue", Helvetica, Arial, sans-serif', weight = '500', color = COL.white, angle = 0, maxW } = {}) => {
    g.save();
    g.translate(X(z), Y(y)); g.rotate(angle);
    g.font = `${weight} ${S(size)}px ${font}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(str, 0, 0, maxW ? S(maxW) : undefined);
    g.restore();
  };
  const serif = 'Georgia, "Times New Roman", serif';
  text('Northeastern', 1.08, 1.1, 0.12, { font: serif, weight: '600', color: COL.neu, maxW: 0.9 });
  text('University', 1.08, 0.95, 0.12, { font: serif, weight: '600', color: COL.neu, maxW: 0.9 });
  text('Safe Rides Off Campus', 0.1, 1.04, 0.085, { color: COL.neu, maxW: 0.74 });
  text('617.373.2121', -2.2, 1.1, 0.09, { maxW: 0.7 });
  text('#NUPDRedEye', -2.2, 0.96, 0.08, { maxW: 0.7 });

  drawRedeye(g, X, Y, S, frontAtLeft);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- materials
let SHARED = null;
function sharedMaterials() {
  if (SHARED) return SHARED;
  const paint = { roughness: 0.42, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.18, envMapIntensity: 0.3 };
  SHARED = {
    liveryL: new THREE.MeshPhysicalMaterial({ ...paint, map: liveryTexture(true) }),
    liveryR: new THREE.MeshPhysicalMaterial({ ...paint, map: liveryTexture(false) }),
    paint: new THREE.MeshPhysicalMaterial({ ...paint, vertexColors: true }),
    // The window shapes face -x, so the left (+x) decal shows its back face. Each decal is
    // seen only from outside, so the far side's lettering never shows through the cabin.
    decalL: new THREE.MeshStandardMaterial({ map: windowDecalTexture(true), transparent: true, roughness: 0.4, depthWrite: false, side: THREE.BackSide }),
    decalR: new THREE.MeshStandardMaterial({ map: windowDecalTexture(false), transparent: true, roughness: 0.4, depthWrite: false, side: THREE.FrontSide }),
    cabin: new THREE.MeshStandardMaterial({ color: 0x3b3e43, roughness: 0.9 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x25272b, roughness: 0.95 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide }),
    tire: new THREE.MeshStandardMaterial({ color: 0x161617, roughness: 0.92 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.25, metalness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe9eaea, roughness: 0.55 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x24343b, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.36,
      side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02,
    }),
    head: new THREE.MeshStandardMaterial({ color: 0x8d969d, roughness: 0.08, metalness: 0.85, emissive: 0xfff1d2, emissiveIntensity: 0 }),
    tail: new THREE.MeshStandardMaterial({ color: 0xa80f12, roughness: 0.25, metalness: 0.1, emissive: 0xff1a12, emissiveIntensity: 0.12 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xff9a1a, roughness: 0.3, emissive: 0xff8a00, emissiveIntensity: 0.05 }),
  };
  return SHARED;
}

// ---------------------------------------------------------------- parts
function trimGeometry() {
  const g = [];
  // front bumper, wrapping the corners
  g.push(box(2.02, 0.3, 0.24, 0, 0.52, 2.66));
  g.push(box(0.1, 0.3, 0.55, HW - 0.03, 0.52, 2.42), box(0.1, 0.3, 0.55, -HW + 0.03, 0.52, 2.42));
  g.push(box(1.86, 0.1, 0.22, 0, 0.36, 2.58));
  // grille frame
  g.push(box(1.0, 0.3, 0.05, 0, 0.86, 2.745));
  // rear bumper and step
  g.push(box(2.04, 0.26, 0.22, 0, 0.5, -2.73));
  g.push(box(0.1, 0.26, 0.45, HW - 0.03, 0.5, -2.52), box(0.1, 0.26, 0.45, -HW + 0.03, 0.5, -2.52));
  g.push(box(1.2, 0.05, 0.14, 0, 0.62, -2.82));
  // dark plate panel on the rear doors
  g.push(box(1.32, 0.42, 0.02, 0, 0.89, -2.76));
  // mirrors
  for (const s of [1, -1]) {
    g.push(box(0.2, 0.05, 0.07, s * (HW + 0.07), 1.56, 1.98));
    g.push(box(0.09, 0.32, 0.2, s * (HW + 0.18), 1.62, 1.96));
    // side step under the front door, door handles
    g.push(box(0.16, 0.05, 0.55, s * (HW - 0.05), 0.38, 0.98));
    g.push(box(0.025, 0.04, 0.18, s * (HW + 0.012), 1.3, 0.72));
    g.push(box(0.025, 0.04, 0.18, s * (HW + 0.012), 1.3, -0.62));
  }
  // windshield wipers
  g.push(box(0.62, 0.02, 0.025, -0.28, 1.37, 2.03, 0, 0, 0.12));
  g.push(box(0.62, 0.02, 0.025, 0.36, 1.37, 2.03, 0, 0, 0.18));
  // wheel-arch liners so the arches read as wells, not as holes into the body
  for (const wz of [AXLE_F, AXLE_R]) for (const s of [1, -1]) {
    const liner = new THREE.CylinderGeometry(ARCH_R - 0.01, ARCH_R - 0.01, 0.32, 16, 1, true, 0, Math.PI);
    liner.rotateZ(Math.PI / 2);
    liner.translate(s * (HW - 0.17), WHEEL_R, wz);
    const wall = new THREE.CircleGeometry(ARCH_R - 0.01, 16, 0, Math.PI);
    wall.rotateY(Math.PI / 2);
    wall.translate(s * (HW - 0.33), WHEEL_R, wz);
    g.push(liner, wall);
  }
  // underbody between the wheels
  g.push(box(1.36, 0.36, 5.0, 0, 0.52, -0.02));
  return merge(g);
}

function chromeGeometry() {
  const g = [];
  for (const y of [0.79, 0.86, 0.93]) g.push(box(0.88, 0.035, 0.03, 0, y, 2.77));
  const badge = new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20);
  badge.rotateX(Math.PI / 2); badge.translate(0, 0.86, 2.79);
  g.push(badge);
  g.push(box(0.16, 0.03, 0.025, 0, 1.22, -2.765));       // rear door handle
  return merge(g);
}

function lightGeometry() {
  const head = [], tail = [], amber = [];
  for (const s of [1, -1]) {
    head.push(box(0.36, 0.15, 0.1, s * 0.76, 1.02, 2.63, 0, s * 0.38, s * -0.08));
    amber.push(box(0.1, 0.06, 0.08, s * 0.94, 0.99, 2.52, 0, s * 0.9, 0));
    tail.push(box(0.1, 0.44, 0.07, s * 0.93, 1.38, -2.745));
    tail.push(box(0.2, 0.06, 0.04, s * 0.42, 2.36, -2.765));
    tail.push(box(0.16, 0.05, 0.03, s * 0.82, 0.5, -2.85));
  }
  return { head: merge(head), tail: merge(tail), amber: merge(amber) };
}

function roofGeometry() {
  const unit = new THREE.BoxGeometry(1.05, 0.14, 0.82);
  unit.translate(0, 2.52 + 0.07, -2.05);
  const lip = box(1.1, 0.04, 0.86, 0, 2.54, -2.05);
  return merge([unit, lip]);
}

function cabinGeometry() {
  const seats = [], cabin = [];
  cabin.push(box(1.92, 0.04, 4.6, 0, 0.84, -0.4));          // floor
  cabin.push(box(1.9, 0.34, 0.32, 0, 1.2, 1.86));           // dashboard
  const wheel = new THREE.TorusGeometry(0.19, 0.025, 6, 18);
  wheel.rotateX(-0.35); wheel.translate(0.45, 1.46, 1.56);
  cabin.push(wheel);
  const seat = (x, z, w) => {
    seats.push(box(w, 0.12, 0.5, x, 1.18, z));
    seats.push(box(w, 0.62, 0.12, x, 1.52, z - 0.25, -0.14, 0, 0));
    seats.push(box(Math.min(w, 0.3), 0.16, 0.1, x, 1.93, z - 0.3, -0.14, 0, 0));
    seats.push(box(w * 0.9, 0.34, 0.06, x, 1.0, z + 0.18));
  };
  seat(0.45, 1.12, 0.5);                 // driver (left-hand drive, +x)
  seat(-0.4, 1.12, 0.82);                // passenger double seat
  for (const z of [0.18, -0.8, -1.78]) { seat(-0.5, z, 0.82); seat(0.55, z, 0.62); }
  return { seats: merge(seats), cabin: merge(cabin) };
}

function wheelGroup(name, side, z) {
  const M = sharedMaterials();
  const grp = new THREE.Group();
  grp.name = name;
  grp.position.set(side * TRACK_X, WHEEL_R, z);
  grp.rotation.order = 'YXZ';                 // y = steer, then x = roll about the axle
  const across = (g) => { g.rotateZ(Math.PI / 2); return g; };
  const rubber = [across(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_W, 26, 1))];
  // sidewall bulge
  const bulge = across(new THREE.CylinderGeometry(WHEEL_R - 0.03, WHEEL_R - 0.03, WHEEL_W + 0.02, 26, 1));
  rubber.push(bulge);
  // hub and the stud holes of a plain steel wheel
  const hub = across(new THREE.CylinderGeometry(0.08, 0.08, WHEEL_W + 0.05, 12));
  rubber.push(hub);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const hole = across(new THREE.CylinderGeometry(0.03, 0.03, WHEEL_W + 0.045, 8));
    hole.translate(0, Math.cos(a) * 0.15, Math.sin(a) * 0.15);
    rubber.push(hole);
  }
  const rim = across(new THREE.CylinderGeometry(0.235, 0.235, WHEEL_W + 0.035, 22, 1));
  const tire = new THREE.Mesh(merge(rubber), M.tire);
  const steel = new THREE.Mesh(clean(rim), M.chrome);
  tire.castShadow = steel.castShadow = true;
  grp.add(tire, steel);
  return grp;
}

// ---------------------------------------------------------------- assembly
function buildTemplate() {
  const M = sharedMaterials();
  const van = new THREE.Group();
  van.name = 'redeyeVan';
  const add = (geom, mat, name, shadow = true) => {
    const m = new THREE.Mesh(geom, mat);
    m.name = name;
    m.castShadow = shadow; m.receiveShadow = shadow;
    van.add(m);
    return m;
  };
  add(sidePanelGeometry(1), [M.liveryL, M.cabin, M.trim], 'sideLeft');
  add(sidePanelGeometry(-1), [M.liveryR, M.cabin, M.trim], 'sideRight');
  const skin = skinGeometry();
  add(skin.outer, M.paint, 'bodyShell');
  add(skin.inner, M.cabin, 'cabinShell', false);
  add(trimGeometry(), M.trim, 'trim');
  add(chromeGeometry(), M.chrome, 'chrome');
  add(roofGeometry(), M.white, 'roofUnit');
  const lights = lightGeometry();
  add(lights.head, M.head, 'headlights', false);
  add(lights.tail, M.tail, 'taillights', false);
  add(lights.amber, M.amber, 'indicators', false);
  const cab = cabinGeometry();
  add(cab.cabin, M.cabin, 'cabin', false);
  add(cab.seats, M.seat, 'seats', false);
  const glass = add(merge([sideGlassGeometry(1), sideGlassGeometry(-1), endGlassGeometry()]), M.glass, 'glass', false);
  glass.renderOrder = 2;
  add(sideGlassGeometry(1, HW - 0.004), M.decalL, 'decalLeft', false).renderOrder = 3;
  add(sideGlassGeometry(-1, HW - 0.004), M.decalR, 'decalRight', false).renderOrder = 3;

  van.add(wheelGroup('frontLeftWheel', 1, AXLE_F));
  van.add(wheelGroup('frontRightWheel', -1, AXLE_F));
  van.add(wheelGroup('rearLeftWheel', 1, AXLE_R));
  van.add(wheelGroup('rearRightWheel', -1, AXLE_R));
  return van;
}

let TEMPLATE = null;

/**
 * Build a RedEye van. Returns a THREE.Group with:
 *   userData.wheels = { frontLeft, frontRight, rearLeft, rearRight }, which are the wheel pivots
 *   userData.setLights(headOn, braking) turns this van's lamps on or off
 */
export function createRedEyeVan() {
  if (!TEMPLATE) TEMPLATE = buildTemplate();
  const van = TEMPLATE.clone(true);
  const M = sharedMaterials();
  const head = M.head.clone(), tail = M.tail.clone();
  van.getObjectByName('headlights').material = head;
  van.getObjectByName('taillights').material = tail;
  van.userData.wheels = {
    frontLeft: van.getObjectByName('frontLeftWheel'),
    frontRight: van.getObjectByName('frontRightWheel'),
    rearLeft: van.getObjectByName('rearLeftWheel'),
    rearRight: van.getObjectByName('rearRightWheel'),
  };
  van.userData.setLights = (headOn = true, braking = false) => {
    head.emissiveIntensity = headOn ? 2.2 : 0;
    tail.emissiveIntensity = braking ? 2.5 : headOn ? 0.9 : 0.12;
  };
  return van;
}

/**
 * Roll the wheels by `distance` metres (negative to reverse) and set the front-wheel
 * steer angle in radians (positive turns left).
 */
export function updateRedEyeWheels(van, distance, steer = 0) {
  const w = van.userData.wheels;
  const dRoll = distance / WHEEL_R;
  for (const k of ['frontLeft', 'frontRight', 'rearLeft', 'rearRight']) w[k].rotation.x += dRoll;
  w.frontLeft.rotation.y = steer;
  w.frontRight.rotation.y = steer;
}

/** Free the shared GPU resources once no van is in use any more. */
export function disposeRedEyeVanResources() {
  if (TEMPLATE) TEMPLATE.traverse((o) => o.geometry && o.geometry.dispose());
  if (SHARED) for (const m of Object.values(SHARED)) { if (m.map) m.map.dispose(); m.dispose(); }
  TEMPLATE = null; SHARED = null;
}
