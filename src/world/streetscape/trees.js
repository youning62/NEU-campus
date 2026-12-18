// Tree species geometry: opaque canopy core (+trunk/branches, vertex coloured, mottled leaf texture),
// alpha-tested leaf cards around it (near LOD), and a cheap low-poly version (far LOD).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Mesher } from './mesher.js';
import { rng, canvasTexture } from '../../core/util.js';

export const SPECIES = {
  maple:   { trunkH: 2.4, trunkR: 0.17, cy: 6.0, rx: 3.3, ry: 2.9, blobs: 9, br: [1.6, 2.2], col: 0x4a7a2a, cards: 110 },
  oak:     { trunkH: 2.8, trunkR: 0.24, cy: 6.6, rx: 4.3, ry: 3.0, blobs: 12, br: [1.6, 2.3], col: 0x41662a, cards: 130 },
  locust:  { trunkH: 3.0, trunkR: 0.15, cy: 6.6, rx: 3.8, ry: 1.9, blobs: 10, br: [1.2, 1.7], col: 0x6f9334, cards: 110, airy: true },
  linden:  { trunkH: 2.2, trunkR: 0.18, cy: 6.4, rx: 2.7, ry: 3.8, blobs: 9, br: [1.5, 2.0], col: 0x507c2c, cards: 110 },
  conifer: { trunkH: 1.2, trunkR: 0.2, cy: 0, rx: 2.6, ry: 7, blobs: 0, br: [1, 1], col: 0x2c4a2a, cards: 0, conifer: true },
};

const BARK = 0x7a6a58;

function blob(r, rand, detail = 1, rough = 0.22) {
  let g = new THREE.IcosahedronGeometry(r, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-3);
  const p = g.attributes.position, v = new THREE.Vector3();
  const seed = rand() * 100;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 2.1 + seed) * Math.cos(v.y * 1.7 + seed * 0.7) * Math.sin(v.z * 2.3 + seed * 1.3);
    v.multiplyScalar(1 + n * rough + (rand() - 0.5) * rough * 0.6);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  // spherical uv for the mottled leaf texture
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    uv[i * 2] = (Math.atan2(v.z, v.x) / (Math.PI * 2) + 0.5) * 3 * r;
    uv[i * 2 + 1] = (v.y * 0.5 + 0.5) * 1.5 * r;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** colour each vertex by height within crown (darker underneath) */
function shadeByHeight(g, base, y0, y1, rand, jitter = 0.08) {
  const p = g.attributes.position, c = g.attributes.color, col = new THREE.Color(base), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1);
    const f = 0.55 + 0.6 * t + (rand() - 0.5) * jitter;
    tmp.copy(col).multiplyScalar(f);
    c.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
}

function trunk(m, s, rand, lowpoly) {
  const seg = lowpoly ? 5 : 7;
  if (lowpoly) { m.cyl(s.trunkR * 0.3, s.trunkR, s.cy - (s.conifer ? -2 : 0.5), BARK, { y: -0.2 }, 4, true); return; }
  m.cyl(s.trunkR * 0.7, s.trunkR, s.trunkH + 0.25, BARK, { y: -0.2 }, seg);
  m.cyl(s.trunkR * 0.25, s.trunkR * 0.7, s.conifer ? 5 : s.cy - s.trunkH, BARK, { y: s.trunkH + 0.04 }, seg);
  if (lowpoly || s.conifer) return;
  const nb = 4;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + rand();
    const tilt = 0.6 + rand() * 0.3;
    const L = s.rx * (0.45 + rand() * 0.2);
    m.cyl(s.trunkR * 0.12, s.trunkR * 0.32, L, BARK, { y: s.trunkH + 0.4 + rand() * 0.9, rz: -tilt, ry: a, order: 'YXZ' }, 4);
  }
}

function crownPoints(s, rand, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    // points distributed in an ellipsoid shell, more at the top
    const u = rand() * Math.PI * 2, cosT = rand() * 1.6 - 0.6; // bias upward
    const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
    const k = 0.55 + rand() * 0.25;
    pts.push([Math.cos(u) * sinT * s.rx * k, s.cy + cosT * s.ry * k, Math.sin(u) * sinT * s.rx * k]);
  }
  return pts;
}

export function buildSpecies(name, seed = 1) {
  const s = SPECIES[name];
  const rand = rng(seed + name.length * 77);
  // ---- near: core (+trunk) ----
  const core = new Mesher(), far = new Mesher(), cards = new Mesher();
  trunk(core, s, rand, false);
  trunk(far, s, rand, true);
  if (s.conifer) {
    const levels = 5;
    for (let i = 0; i < levels; i++) {
      const t = i / levels;
      const r = s.rx * (1 - t * 0.8), y = s.trunkH + t * (s.ry - 1.2), h = s.ry * 0.38;
      const g = core.add(new THREE.ConeGeometry(r, h, 9, 2), s.col, { y: y + h / 2, ry: i });
      jiggle(g, rand, 0.18);
      shadeByHeight(g, s.col, y - 0.2, y + h, rand, 0.15);
      const gf = far.add(new THREE.ConeGeometry(r, h, 6, 1, true), s.col, { y: y + h / 2, ry: i });
      shadeByHeight(gf, s.col, y - 0.2, y + h, rand, 0.1);
    }
  } else {
    const centers = crownPoints(s, rand, s.blobs);
    centers.push([0, s.cy, 0]);
    for (const [x, y, z] of centers) {
      const r = s.br[0] + rand() * (s.br[1] - s.br[0]);
      const g = core.add(blob(r * (s.airy ? 0.85 : 1), rand, 1), s.col, { x, y, z, sy: s.ry / s.rx > 1 ? 1.15 : 0.85 });
      shadeByHeight(g, s.col, s.cy - s.ry, s.cy + s.ry, rand);
    }
    // far LOD: 3 big low-detail blobs
    const fb = [[0, s.cy, 0, 1.0]];
    for (const [x, y, z, k] of fb) {
      const g = far.add(blob(1, rand, 0, 0.12), s.col, { x, y, z, sx: s.rx * k, sy: s.ry * k, sz: s.rx * k });
      shadeByHeight(g, s.col, s.cy - s.ry, s.cy + s.ry, rand, 0.05);
    }
    // leaf cards
    const cp = crownPoints(s, rand, s.cards);
    for (const [x, y, z] of cp) {
      const sz = (s.airy ? 1.3 : 1.6) + rand() * 0.7;
      const len = Math.hypot(x, (y - s.cy) * 0.6, z) || 1;
      const out = 1.18;
      const g = cards.add(new THREE.PlaneGeometry(sz, sz), s.col, {
        x: x * out + (x / len) * 0.5, y: s.cy + (y - s.cy) * out, z: z * out + (z / len) * 0.5,
        ry: Math.atan2(x, z) + (rand() - 0.5) * 0.8, rx: (rand() - 0.5) * 1.2, rz: rand() * 6.28, order: 'YXZ',
      });
      shadeByHeight(g, s.col, s.cy - s.ry, s.cy + s.ry * 1.1, rand, 0.12);
      // card normals point up-and-out so lighting matches the canopy volume
      const n = g.attributes.normal, v = new THREE.Vector3(x, (y - s.cy) + s.ry * 0.6, z).normalize();
      for (let i = 0; i < n.count; i++) n.setXYZ(i, v.x, v.y, v.z);
      // UVs: keep plane uvs (PlaneGeometry provides 0..1)
    }
  }
  return {
    core: core.geometry(),
    far: far.geometry(),
    cards: cards.parts.length ? cards.geometry() : null,
    height: s.conifer ? s.trunkH + s.ry : s.cy + s.ry,
  };
}

function jiggle(g, rand, a) {
  const p = g.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    let d = map.get(k); if (!d) map.set(k, (d = [(rand() - 0.5) * a, (rand() - 0.5) * a * 0.5, (rand() - 0.5) * a]));
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  g.computeVertexNormals();
}

// ---------- textures ----------
export function leafCardTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const rand = rng(42);
    // clusters of small leaves; mostly light grey so the vertex colour carries the hue
    for (let i = 0; i < 260; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * w * 0.42;
      const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r;
      const l = 150 + rand() * 105;
      g.fillStyle = `rgb(${l * 0.92 | 0},${l | 0},${l * 0.8 | 0})`;
      g.save(); g.translate(x, y); g.rotate(rand() * Math.PI * 2);
      g.beginPath(); g.ellipse(0, 0, 9 + rand() * 6, 4 + rand() * 3, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    // a few twigs
    g.strokeStyle = 'rgba(70,60,50,0.9)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + (rand() - 0.5) * w * 0.7, h / 2 + (rand() - 0.5) * h * 0.7); g.stroke(); }
  }, { srgb: true });
}
export function leafMottleTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, w, h);
    const rand = rng(7);
    for (let i = 0; i < 1400; i++) {
      const x = rand() * w, y = rand() * h, l = 110 + rand() * 145;
      g.fillStyle = `rgb(${l | 0},${l | 0},${l * 0.95 | 0})`;
      g.save(); g.translate(x, y); g.rotate(rand() * 6.28);
      g.beginPath(); g.ellipse(0, 0, 5 + rand() * 4, 2.5 + rand() * 2, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  }, { repeat: [1, 1] });
}
export function grateTexture() {
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#2b2b2a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#141414'; g.lineWidth = 2.5;
    for (let r = 10; r < 64; r += 7) { g.beginPath(); g.arc(64, 64, r, 0, Math.PI * 2); g.stroke(); }
    g.lineWidth = 2;
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); g.stroke(); }
    g.fillStyle = '#3a2f25'; g.beginPath(); g.arc(64, 64, 11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a3a38'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  });
}
