// Street-tree archetypes for the greenery agent. Smooth geometry only (spheres / cylinders / cones >= 16 segments,
// noise-displaced with shared vertices -> smooth normals). Three LODs per archetype:
//   near: trunk + branches + crown lumps (16x10) + alpha leaf cards       (one material, atlas map)
//   mid : trunk + 3-4 crown lumps (16x8)                                   (same material)
//   far : crossed impostor quads + a top quad, all archetypes in ONE instanced mesh (canvas atlas, cell per archetype)
// Vertex attribute `leaf` (0 bark, 1 foliage) limits the per-instance species tint (instanceColor) to foliage.
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, canvasTexture } from '../../../core/util.js';

// reference size of each archetype's geometry: crown width W0 (m), total height H0 (m)
// lumps: crown blobs; cy/rx/ry crown ellipsoid; trunk: clear trunk height, radius
export const ARCH = [ // W0 x H0 = the Blender models' crown width x total height (r4: research/streets/greenery/make_trees3.py)
  /*0 locust */ { W0: 13.1, H0: 13.35, trunkH: 2.6, trunkR: 0.2, cy: 7.4, rx: 4.6, ry: 2.8, lumps: 8, lr: 1.6, cards: 130, cardS: 1.25, flat: 0.75, bark: 0x5e5248 },
  /*1 plane  */ { W0: 13.7, H0: 15.9, trunkH: 2.8, trunkR: 0.3, cy: 8.8, rx: 5.2, ry: 4.4, lumps: 8, lr: 2.3, cards: 120, cardS: 1.6, bark: 0x8a8275, mottled: true },
  /*2 upright*/ { W0: 10.8, H0: 13.4, trunkH: 1.8, trunkR: 0.24, cy: 7.8, rx: 3.9, ry: 5.6, lumps: 8, lr: 1.9, cards: 100, cardS: 1.4, taper: true, bark: 0x6b6259 },
  /*3 oval   */ { W0: 12.5, H0: 14.1, trunkH: 2.2, trunkR: 0.24, cy: 7.3, rx: 3.8, ry: 4.4, lumps: 8, lr: 2.0, cards: 110, cardS: 1.5, bark: 0x6e6358 },
  /*4 vase   */ { W0: 13.0, H0: 14.8, trunkH: 2.2, trunkR: 0.26, cy: 8.6, rx: 5.0, ry: 3.6, lumps: 8, lr: 1.9, cards: 120, cardS: 1.45, vase: true, bark: 0x7a7066 },
  /*5 small  */ { W0: 8.2, H0: 7.6, trunkH: 1.3, trunkR: 0.15, cy: 3.9, rx: 3.0, ry: 2.0, lumps: 6, lr: 1.3, cards: 80, cardS: 1.1, bark: 0x5a4a40 },
  /*6 conifer*/ { W0: 6.6, H0: 14.2, trunkH: 0.8, trunkR: 0.24, conifer: true, bark: 0x5b4a3e },
  /*7 oak    */ { W0: 16.7, H0: 15.3, trunkH: 2.6, trunkR: 0.38, cy: 8.2, rx: 6.8, ry: 3.6, lumps: 9, lr: 2.5, cards: 120, cardS: 1.7, flat: 0.8, bark: 0x5f574e },
  /*8 willow */ { W0: 14, H0: 13, trunkH: 2.4, trunkR: 0.42, cy: 7.0, rx: 6.2, ry: 5.2, lumps: 9, lr: 2.4, cards: 120, cardS: 1.2, weep: true, bark: 0x6a5e50 },
];

const SEG = 16;

/** accumulator of parts with position/normal/uv/color/leaf */
class Parts {
  constructor() { this.list = []; }
  add(g, color, leaf, m) {
    g = g.index ? g.toNonIndexed() : g;
    if (m) g.applyMatrix4(m);
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.attributes.color) {
      const c = new THREE.Color(color), a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    g.setAttribute('leaf', new THREE.BufferAttribute(new Float32Array(n).fill(leaf), 1));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color', 'leaf'].includes(k)) g.deleteAttribute(k);
    this.list.push(g);
    return g;
  }
  geometry() { const g = mergeGeometries(this.list); g.computeBoundingSphere(); return g; }
}
const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

/** smooth lumpy sphere: noise displacement on shared vertices, smooth normals, spherical uv in the atlas' opaque half */
function lump(r, ws, hs, rand, rough = 0.16) {
  let g = new THREE.SphereGeometry(r, ws, hs);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3(), s = rand() * 50;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x / r * 2.3 + s) * Math.cos(v.y / r * 2.1 + s * 0.6) * Math.sin(v.z / r * 2.7 + s * 1.7);
    v.multiplyScalar(1 + n * rough);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    uv[i * 2] = 0.02 + (Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5) * 0.46;
    uv[i * 2 + 1] = 0.02 + (v.y * 0.5 + 0.5) * 0.96;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** shade foliage vertices: darker underneath / inside, brighter on top */
function shade(g, y0, y1, rand, base = 1, jit = 0.06) {
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
    const f = (0.5 + 0.62 * t + (rand() - 0.5) * jit) * base;
    c[i * 3] = f; c[i * 3 + 1] = f; c[i * 3 + 2] = f;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
function crownCenters(a, rand, n) {
  const pts = [[0, a.cy, 0]];
  for (let i = 0; i < n; i++) {
    const u = (i / n) * Math.PI * 2 + rand() * 0.6;
    const ct = a.vase ? 0.15 + rand() * 0.75 : rand() * 1.5 - 0.55;
    const st = Math.sqrt(Math.max(0, 1 - ct * ct));
    let k = 0.58 + rand() * 0.18, w = 1;
    if (a.vase) w = 0.55 + 0.5 * (ct + 0.2);
    if (a.taper) w = 1 - Math.max(0, ct) * 0.45;
    pts.push([Math.cos(u) * st * a.rx * k * w, a.cy + ct * a.ry * k * (a.flat || 1), Math.sin(u) * st * a.rx * k * w]);
  }
  return pts;
}
function trunk(P, a, rand, near) {
  const top = a.conifer ? a.trunkH + 6 : a.cy - a.ry * 0.2;
  P.add(new THREE.CylinderGeometry(a.trunkR * 0.75, a.trunkR, a.trunkH + 0.3, SEG, 1, true).translate(0, (a.trunkH + 0.3) / 2 - 0.3, 0), a.bark, 0);
  P.add(new THREE.CylinderGeometry(a.trunkR * 0.3, a.trunkR * 0.75, top - a.trunkH, near ? SEG : 8, 1, true).translate(0, (top - a.trunkH) / 2 + a.trunkH, 0), a.bark, 0);
  if (!near || a.conifer) return;
  const nb = a.vase ? 5 : 4;
  for (let i = 0; i < nb; i++) {
    const ang = (i / nb) * Math.PI * 2 + rand(), tilt = a.vase ? 0.45 + rand() * 0.2 : 0.7 + rand() * 0.3;
    const L = a.rx * (0.55 + rand() * 0.2);
    const g = new THREE.CylinderGeometry(a.trunkR * 0.18, a.trunkR * 0.42, L, 8, 1, true).translate(0, L / 2, 0);
    P.add(g, a.bark, 0, M4(0, a.trunkH - 0.1 + rand() * 0.5, 0, 0, ang, -tilt));
  }
}

export function buildArch(i, lod) {
  const a = ARCH[i], rand = rng(911 + i * 131 + (lod === 'near' ? 0 : 7));
  const P = new Parts();
  trunk(P, a, rand, lod === 'near');
  if (a.conifer) {
    const levels = lod === 'near' ? 6 : 4;
    for (let k = 0; k < levels; k++) {
      const t = k / levels, r = a.W0 / 2 * (1 - t * 0.78), h = (a.H0 - a.trunkH) * 0.34, y = a.trunkH + t * (a.H0 - a.trunkH - h);
      let g = new THREE.ConeGeometry(r, h, SEG, lod === 'near' ? 4 : 2, false);
      g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
      const p = g.attributes.position;
      for (let q = 0; q < p.count; q++) { const yy = p.getY(q); if (yy < h / 2 - 0.01) { const f = 1 + Math.sin(Math.atan2(p.getZ(q), p.getX(q)) * 5 + k) * 0.08; p.setXYZ(q, p.getX(q) * f, yy, p.getZ(q) * f); } }
      g.computeVertexNormals();
      g.translate(0, y + h / 2, 0);
      const uv = new Float32Array(p.count * 2); for (let q = 0; q < p.count; q++) { uv[q * 2] = 0.02 + (Math.atan2(p.getZ(q), p.getX(q)) / 6.283 + 0.5) * 0.46; uv[q * 2 + 1] = 0.02 + (p.getY(q) / a.H0) * 0.96; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      shade(g, y - 0.5, y + h, rand, 0.9);
      P.add(g, 0, 1);
    }
    return P.geometry();
  }
  const near = lod === 'near';
  const centers = crownCenters(a, rand, near ? a.lumps : 3);
  const y0 = a.cy - a.ry, y1 = a.cy + a.ry;
  for (const [x, y, z] of centers) {
    const r = a.lr * (near ? 0.85 + rand() * 0.3 : 1.45) * (centers[0][1] === y && x === 0 ? 1.1 : 1);
    const g = lump(r, SEG, near ? 10 : 8, rand);
    g.scale(1, a.flat ? 0.8 : 1, 1); g.translate(x, y, z);
    shade(g, y0, y1, rand, a.vase ? 0.95 : 1);
    P.add(g, 0, 1);
  }
  if (near) {
    // leaf cards just outside the lumps: alpha leaf clusters (atlas right half), normals pointing out of the crown
    for (let k = 0; k < a.cards; k++) {
      const c = centers[1 + Math.floor(rand() * (centers.length - 1))];
      const u = rand() * Math.PI * 2, ct = rand() * 1.6 - 0.6, st = Math.sqrt(1 - ct * ct);
      const rr = a.lr * (0.9 + rand() * 0.35);
      const x = c[0] + Math.cos(u) * st * rr, y = c[1] + ct * rr * (a.flat ? 0.8 : 1), z = c[2] + Math.sin(u) * st * rr;
      const s = a.cardS * (0.8 + rand() * 0.5);
      const g = new THREE.PlaneGeometry(s, s);
      const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, 0.5 + uv.getX(q) * 0.5);
      g.applyMatrix4(M4(x, y, z, (rand() - 0.5) * 1.2, Math.atan2(x, z) + (rand() - 0.5) * 0.9, rand() * 6.28));
      const nv = new THREE.Vector3(x, (y - a.cy) + a.ry * 0.6, z).normalize(), nn = g.attributes.normal;
      for (let q = 0; q < nn.count; q++) nn.setXYZ(q, nv.x, nv.y, nv.z);
      shade(g, y0, y1 + 0.5, rand, 1.02, 0.1);
      P.add(g, 0, 1);
    }
  }
  return P.geometry();
}

// ---------------------------------------------------------------- materials
/** atlas 512x512: left = opaque mottle (crown cores, bark), right = two alpha leaf sprays (cards: top / bottom cell).
 * r4 (photo-fix): sprays are open twig fans of small leaflets with sky gaps (compound-leaf / small-leaf street trees),
 * not a solid disc; neutral grey (the species tint colours them), lighter leaf tops, darker undersides. */
function atlasTexture() {
  return canvasTexture(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, 256, 512);
    const r = rng(77);
    for (let i = 0; i < 5200; i++) {
      const x = r() * 256, y = r() * 512, l = 120 + r() * 135;
      g.fillStyle = `rgb(${l | 0},${l | 0},${l * 0.96 | 0})`;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath(); g.ellipse(0, 0, 3 + r() * 3, 1.6 + r() * 1.4, 0, 0, 6.283); g.fill(); g.restore();
    }
    // bark strip (u 0.005-0.055, the r4 Blender templates' trunks / limbs): low-contrast vertical fissures
    g.fillStyle = '#b4b2ae'; g.fillRect(0, 0, 30, 512);
    for (let i = 0; i < 260; i++) {
      const x = r() * 30, y = r() * 512, l = 140 + r() * 70;
      g.fillStyle = `rgb(${l | 0},${l * 0.98 | 0},${l * 0.95 | 0})`; g.fillRect(x, y, 1.5 + r() * 2.5, 12 + r() * 40);
    }
    for (const cy of [128, 384]) {
      const cx = 384;
      // twigs fanning out from a point below the cell centre; leaflets along each twig, gaps between twigs
      const nt = 9 + Math.floor(r() * 3);
      for (let t = 0; t < nt; t++) {
        const ang = -Math.PI / 2 + (t / (nt - 1) - 0.5) * 2.9 + (r() - 0.5) * 0.25, len = 70 + r() * 45;
        const x0 = cx + (r() - 0.5) * 20, y0 = cy + 40 + (r() - 0.5) * 16;
        const bend = (r() - 0.5) * 0.5;
        g.strokeStyle = 'rgb(118,112,100)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, y0);
        const pts = [];
        for (let k = 1; k <= 8; k++) { const u = k / 8, a2 = ang + bend * u; pts.push([x0 + Math.cos(a2) * len * u, y0 + Math.sin(a2) * len * u, a2]); }
        for (const [px, py] of pts) g.lineTo(px, py);
        g.stroke();
        for (let k = 1; k < pts.length; k++) {
          const [px, py, a2] = pts[k];
          for (const side of [-1, 1]) {
            if (r() < 0.12) continue; // a missing leaflet now and then
            const la = a2 + side * (0.75 + r() * 0.45), L = 11 + r() * 6 - k * 0.4, Wd = 4.6 + r() * 1.8;
            const lx = px + Math.cos(la) * L * 0.55, ly = py + Math.sin(la) * L * 0.55;
            const l = 165 + r() * 80, top = Math.sin(la) < 0 ? 1 : 0.9; // leaflets pointing up catch more light
            g.fillStyle = `rgb(${l * top | 0},${l * top | 0},${l * top * 0.97 | 0})`;
            g.save(); g.translate(lx, ly); g.rotate(la); g.beginPath(); g.ellipse(0, 0, L * 0.55, Wd * 0.55, 0, 0, 6.283); g.fill(); g.restore();
          }
          if (k === pts.length - 1) { const l = 190 + r() * 60; g.fillStyle = `rgb(${l | 0},${l | 0},${l * 0.97 | 0})`; g.save(); g.translate(px + Math.cos(a2) * 6, py + Math.sin(a2) * 6); g.rotate(a2); g.beginPath(); g.ellipse(0, 0, 8, 3.2, 0, 0, 6.283); g.fill(); g.restore(); }
        }
      }
    }
  }, { srgb: true });
}
// species tint (instanceColor) only on foliage: foliage vertex colours are neutral grey, bark is brown (r > b)
const tintVertex = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `
#if defined( USE_COLOR_ALPHA )
  vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
  vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
  vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
  #ifdef USE_COLOR
    float leafMask = 1.0 - step( 0.03, color.r - color.b );
  #else
    float leafMask = 1.0;
  #endif
  vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, leafMask );
#endif`);
};
export function treeMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlasTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  // r4: leaf cards carry crown normals (out of the crown); keep them on both faces (no back-face flip), so a card seen
  // from behind is lit like the crown around it instead of going dark
  m.onBeforeCompile = (sh) => {
    tintVertex(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal );');
  };
  m.customProgramCacheKey = () => 'greenery-tree';
  return m;
}

// ---------------------------------------------------------------- far impostors
export const NCELL = ARCH.length + 1; // archetypes + 1 top view
function impostorAtlas() {
  return canvasTexture(NCELL * 128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < NCELL; i++) {
      const a = i < ARCH.length ? ARCH[i] : null, ox = i * 128, r = rng(300 + i);
      const blob = (x, y, rx, ry, l) => { g.fillStyle = `rgb(${l | 0},${l | 0},${l | 0})`; g.beginPath(); g.ellipse(ox + x, y, rx, ry, 0, 0, 6.283); g.fill(); };
      if (!a) { // top view: round crown seen from above
        for (let k = 0; k < 260; k++) { const ang = r() * 6.283, rr = Math.sqrt(r()) * 58; const x = 64 + Math.cos(ang) * rr, y = 128 + Math.sin(ang) * rr; blob(x, y, 9, 9, 120 + 110 * (1 - rr / 70) * (0.7 + r() * 0.3)); }
        continue;
      }
      const sx = 120 / a.W0, sy = 250 / a.H0, X = (m) => 64 + m * sx, Y = (m) => 253 - m * sy;
      g.fillStyle = '#4a4038'; g.fillRect(X(-a.trunkR * 1.4), Y(a.conifer ? a.H0 * 0.5 : a.cy), a.trunkR * 2.8 * sx, (a.conifer ? a.H0 * 0.5 : a.cy) * sy);
      if (a.conifer) {
        for (let k = 0; k < 420; k++) { const t = r(), y = a.trunkH + t * (a.H0 - a.trunkH), half = a.W0 / 2 * (1 - t * 0.92); const xx = (r() * 2 - 1) * half; blob(X(xx), Y(y), 7, 6, 90 + 90 * t * (0.7 + r() * 0.3)); }
        continue;
      }
      if (a.weep) {
        for (let k = 0; k < 560; k++) {
          const xx = (r() * 2 - 1) * a.rx * 0.95, top = a.cy + a.ry * 0.9 * Math.sqrt(Math.max(0, 1 - (xx / a.rx) ** 2));
          const y = top - r() * (top - 1.6) * (0.4 + 0.6 * Math.abs(xx) / a.rx);
          blob(X(xx), Y(y), 3.5, 7, (95 + 110 * (y / a.H0)) * (0.75 + r() * 0.3));
        }
        continue;
      }
      // r4: silhouette of the Blender templates (make_trees3.py): clear trunk forking at ~0.2 H into leaning limbs,
      // broad open crown from ~0.25 H to the top filling the full W0, built of leaf clusters with sky gaps
      const base = (i === 5 ? 0.3 : 0.24) * a.H0, cyc = (base + a.H0) / 2, ryc = (a.H0 - base) / 2, rxc = a.W0 / 2;
      const fork = base * 0.8;
      g.strokeStyle = '#4a4038'; g.lineCap = 'round';
      for (let k = 0; k < 4; k++) { const tx = (k / 3 - 0.5) * rxc * 1.1; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), Y(fork)); g.lineTo(X(tx), Y(cyc + ryc * 0.1)); g.stroke(); }
      const shp = (dx, dy) => i === 4 ? 0.62 + 0.42 * (dy * 0.5 + 0.5) : i === 2 ? 1 - 0.32 * Math.max(0, dy) ** 1.5 : 1 - 0.15 * Math.max(0, dy) ** 2;
      const CL = [];
      for (let k = 0; k < 60 && CL.length < 22; k++) {
        const ang = r() * 6.283, dx = Math.cos(ang), dy = Math.sin(ang), d = 0.35 + 0.55 * Math.sqrt(r()), f = shp(dx, dy) * d;
        if (dy < -0.6) continue;
        const cx = dx * rxc * f, cy = cyc + dy * ryc * f;
        if (CL.some(([x, y]) => Math.hypot((x - cx) * sx, (y - cy) * sy) < 15)) continue;
        CL.push([cx, cy]);
      }
      for (const [cx, cy] of CL) {
        const t = THREE.MathUtils.clamp((cy - base) / (2 * ryc), 0, 1), cr = 13 + r() * 6;
        for (let k = 0; k < 34; k++) {
          const ang = r() * 6.283, rr = Math.sqrt(r()) * cr;
          blob(X(cx) + Math.cos(ang) * rr, Y(cy) + Math.sin(ang) * rr * 0.85, 3.2 + r() * 1.6, 2.6 + r() * 1.4, (110 + 115 * t) * (0.78 + r() * 0.3) * (cx < 0 ? 1.05 : 0.95));
        }
      }
    }
  }, { srgb: true });
}
/** one crossed-quad impostor geometry in archetype-unit space (W0 x H0 per instance via scale 1 -> use per-arch scale) */
export function impostorGeometry() {
  // unit tree: width 1, height 1; instance scale = [W, H, W]. Vertical quads use uv.x in [0,1] (cell offset added in
  // the shader); the top quad uses uv.x in [7,8] (fixed top-view cell).
  const gs = [];
  for (const ang of [0, Math.PI / 2]) {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(ang);
    gs.push(g);
  }
  const top = new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2).translate(0, 0.62, 0);
  const uv = top.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, NCELL - 1 + uv.getX(q));
  gs.push(top);
  const g = mergeGeometries(gs);
  const n = g.attributes.normal; for (let q = 0; q < n.count; q++) n.setXYZ(q, 0, 1, 0);
  return g;
}
export function impostorMaterial() {
  const m = new THREE.MeshStandardMaterial({ map: impostorAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', 'attribute float iCell;\n#include <common>')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv.x = ( uv.x < 1.5 ? ( iCell + uv.x ) : uv.x ) / ${NCELL.toFixed(1)};
#endif`);
  };
  m.customProgramCacheKey = () => 'greenery-impostor';
  return m;
}

// ---------------------------------------------------------------- grates & pits
/** atlas 256x128: left = square steel grate, right = soil/mulch pit with brick edging */
export function pitTexture() {
  return canvasTexture(256, 128, (g) => {
    // grate
    g.fillStyle = '#2e2d2b'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#3b3027'; g.beginPath(); g.arc(64, 64, 16, 0, 6.283); g.fill();
    g.strokeStyle = '#171716'; g.lineWidth = 2.2;
    for (let r = 20; r < 62; r += 6) { g.beginPath(); g.arc(64, 64, r, 0, 6.283); g.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18); g.lineTo(64 + Math.cos(a) * 90, 64 + Math.sin(a) * 90); g.stroke(); }
    g.strokeStyle = '#45443f'; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
    g.strokeStyle = '#1a1a19'; g.lineWidth = 1; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.stroke();
    // pit: brick/granite edge + mulch
    g.fillStyle = '#8f8a82'; g.fillRect(128, 0, 128, 128);
    g.fillStyle = '#4a3324'; g.fillRect(136, 8, 112, 112);
    const r = rng(5);
    for (let i = 0; i < 900; i++) { const l = 40 + r() * 60; g.fillStyle = `rgb(${l + 25 | 0},${l * 0.8 + 10 | 0},${l * 0.5 | 0})`; g.fillRect(136 + r() * 110, 8 + r() * 110, 2 + r() * 3, 1 + r() * 2); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,110,45,${0.4 + r() * 0.4})`; g.beginPath(); g.arc(140 + r() * 104, 12 + r() * 104, 2 + r() * 4, 0, 6.283); g.fill(); }
  }, { srgb: true });
}
export function pitGeometry(kind, w, d) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, (kind ? 0.5 : 0) + uv.getX(q) * 0.5);
  return g;
}
