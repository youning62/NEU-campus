// Street-name blades (texture atlas), traffic signals (mast arms + ped heads), stop signs.
import * as THREE from 'three';
import { Mesher } from './mesher.js';
import { canvasTexture } from '../../core/util.js';

const GALV = 0x8d9296;
const SIG = 0x1b1c1d;

export function abbrev(name) {
  return name
    .replace(/\bAvenue\b/, 'Ave').replace(/\bStreet\b/, 'St').replace(/\bRoad\b/, 'Rd').replace(/\bPlace\b/, 'Pl')
    .replace(/\bBoulevard\b/, 'Blvd').replace(/\bDrive\b/, 'Dr').replace(/\bSquare\b/, 'Sq').replace(/\bTerrace\b/, 'Ter')
    .replace(/\bCourt\b/, 'Ct').replace(/\bSaint\b/, 'St').replace(/^Massachusetts Ave$/, 'Massachusetts Av');
}

/** Atlas of green street-name blades. names -> {texture, uv(name) -> [u0,v0,u1,v1]} */
export function nameAtlas(names) {
  const COLS = 4, CW = 256, CH = 48, W = 1024;
  const rows = Math.ceil(names.length / COLS), H = Math.min(1024, Math.max(64, 2 ** Math.ceil(Math.log2(rows * CH))));
  const maxN = COLS * Math.floor(H / CH);
  const list = names.slice(0, maxN);
  const idx = new Map(list.map((n, i) => [n, i]));
  const tex = canvasTexture(W, H, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    list.forEach((n, i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
      g.fillStyle = '#0d6b3a'; g.fillRect(x, y, CW, CH);
      g.strokeStyle = '#f2f2f2'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, CW - 8, CH - 8);
      const label = abbrev(n);
      let fs = 30;
      g.font = `bold ${fs}px "Helvetica Neue", Arial, sans-serif`;
      while (g.measureText(label).width > CW - 22 && fs > 14) { fs -= 1; g.font = `bold ${fs}px "Helvetica Neue", Arial, sans-serif`; }
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, x + CW / 2, y + CH / 2 + 1);
    });
  }, { mipmaps: true });
  return {
    texture: tex, has: (n) => idx.has(n),
    uv(n) {
      const i = idx.get(n); const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
      return [x / W, 1 - (y + CH) / H, (x + CW) / W, 1 - y / H];
    },
  };
}

/** two-sided blade quad, centred at (x,y,z), long axis along (ux,uz) */
export function bladeGeometry(x, y, z, ux, uz, uv, L = 0.95, Hh = 0.18) {
  const nx = -uz, nz = ux, t = 0.012;
  const pos = [], nrm = [], uvs = [];
  const [u0, v0, u1, v1] = uv;
  for (const side of [1, -1]) {
    const ox = nx * t * side, oz = nz * t * side;
    // corners: left/right along u, bottom/top
    const lx = x - ux * L / 2 * side + ox, lz = z - uz * L / 2 * side + oz;
    const rx = x + ux * L / 2 * side + ox, rz = z + uz * L / 2 * side + oz;
    const quad = [[lx, y - Hh / 2, lz, u0, v0], [rx, y - Hh / 2, rz, u1, v0], [rx, y + Hh / 2, rz, u1, v1],
      [lx, y - Hh / 2, lz, u0, v0], [rx, y + Hh / 2, rz, u1, v1], [lx, y + Hh / 2, lz, u0, v1]];
    // winding: make it face +n*side
    const a = quad[0], b = quad[1], c = quad[2];
    const cx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const facing = cx * nx * side + cz * nz * side;
    const tris = facing >= 0 ? quad : [quad[0], quad[2], quad[1], quad[3], quad[5], quad[4]];
    for (const q of tris) { pos.push(q[0], q[1], q[2]); uvs.push(q[3], q[4]); nrm.push(nx * side, 0, nz * side); }
  }
  // thin edge box for thickness is skipped (2.4 cm)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

export function stopTexture() {
  return canvasTexture(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const oct = (r, fill) => {
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
      g.closePath(); g.fillStyle = fill; g.fill();
    };
    oct(63, '#ffffff'); oct(57, '#c4161c');
    g.fillStyle = '#fff'; g.font = 'bold 36px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('STOP', 64, 66);
  });
}

/** Traffic signal hardware. All functions push world-space parts into the given Meshers. */
export function signalHead(m, lens, x, y, z, ry, state = 'r') {
  // vertical 3-light head facing +z (local), centred at y
  const o = { x, y, z, ry };
  const P = (dx, dy, dz) => ({ x: x + Math.cos(ry) * dx + Math.sin(ry) * dz, y: y + dy, z: z - Math.sin(ry) * dx + Math.cos(ry) * dz, ry });
  m.box(0.34, 0.98, 0.26, SIG, o);
  m.box(0.52, 1.16, 0.02, 0x111111, P(0, 0, -0.14)); // backplate
  const cols = { r: [0xff2a1a, 0x3a2a08, 0x0a2a12], g: [0x3a0a08, 0x3a2a08, 0x30ff90], y: [0x3a0a08, 0xffb020, 0x0a2a12] }[state];
  [0.3, 0, -0.3].forEach((dy, i) => {
    lens.add(new THREE.CircleGeometry(0.105, 12), cols[i], P(0, dy, 0.135));
    m.add(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 10, 1, true, -Math.PI / 2, Math.PI), SIG, { ...P(0, dy + 0.02, 0.22), rx: Math.PI / 2, order: 'YXZ' });
  });
}
export function pedHead(m, lens, x, y, z, ry, walk = false) {
  const P = (dx, dy, dz) => ({ x: x + Math.cos(ry) * dx + Math.sin(ry) * dz, y: y + dy, z: z - Math.sin(ry) * dx + Math.cos(ry) * dz, ry });
  m.box(0.36, 0.36, 0.22, SIG, P(0, 0, 0));
  m.box(0.4, 0.04, 0.2, SIG, P(0, 0.2, 0.1));
  lens.add(new THREE.PlaneGeometry(0.26, 0.26), walk ? 0xf0f6ff : 0xff7a20, P(0, 0, 0.115));
}

export function signalPole(m, lens, x, z, armDir, armLen, faceRy, heads, pedFaces, base = 0.15) {
  // pole
  m.cyl(0.22, 0.26, 0.5, 0x7d8286, { x, y: base - 0.15, z }, 10);
  m.cyl(0.11, 0.15, 6.6, GALV, { x, y: base + 0.3, z }, 10);
  m.cyl(0.13, 0.13, 0.08, GALV, { x, y: base + 6.85, z }, 10);
  if (armLen > 0) {
    const [ax, az] = armDir;
    const ry = Math.atan2(ax, az);
    m.add(new THREE.CylinderGeometry(0.06, 0.1, armLen, 8).translate(0, armLen / 2, 0), GALV, { x, y: base + 6.1, z, rx: Math.PI / 2 - 0.04, ry, order: 'YXZ' });
    // tie rod
    m.add(new THREE.CylinderGeometry(0.02, 0.02, armLen * 0.55, 4).translate(0, armLen * 0.275, 0), GALV, { x, y: base + 7.0, z, rx: Math.PI / 2 + 0.12, ry, order: 'YXZ' });
    for (const t of heads) {
      const hx = x + ax * armLen * t, hz = z + az * armLen * t;
      m.box(0.04, 0.3, 0.04, SIG, { x: hx, y: base + 5.95, z: hz });
      signalHead(m, lens, hx, base + 5.3, hz, faceRy, 'g');
    }
  }
  // near-side head on the pole itself
  signalHead(m, lens, x, base + 3.4, z, faceRy + Math.PI, 'r');
  for (const [ry, walk] of pedFaces) {
    const hx = x + Math.sin(ry) * 0.3, hz = z + Math.cos(ry) * 0.3;
    pedHead(m, lens, hx, base + 2.6, hz, ry, walk);
  }
  // push-button box
  m.box(0.1, 0.16, 0.08, 0xd8c020, { x, y: base + 1.1, z: z + 0.16 });
}
