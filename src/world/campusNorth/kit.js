// campusNorth kit: procedural textures, shared materials, and a fast geometry accumulator
// (one merged mesh per material per chunk). Units: meters. x east, z south, y up.
import * as THREE from 'three';
import { canvasTexture, signedArea, rng } from '../../core/util.js';

// ---------------------------------------------------------------- textures
function noiseFill(g, w, h, r, amt) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}
const rgb = (c, f = 1) => `rgb(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;

/** Running-bond brick, tile = 2.52 m square (12 bricks x 36 courses). */
function brickTex(base, mortar, seed, vari = 0.16) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgb(mortar); g.fillRect(0, 0, w, h);
    const bw = w / 12, bh = h / 36;
    for (let row = 0; row < 36; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i < 13; i++) {
        const f = 1 + (r() - 0.5) * vari * 2;
        const hue = (r() - 0.5) * 14;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.3) | 0})`;
        g.fillRect(i * bw + off + 1.2, row * bh + 1.2, bw - 2.4, bh - 2.2);
      }
    }
    noiseFill(g, w, h, r, 14);
  }, { repeat: [1 / 2.52, 1 / 2.52] });
}
/** Ashlar stone blocks. tile = size meters. */
function stoneTex(base, seed, { size = 2.4, rows = 4, cols = 2, joint = 0.82, vari = 0.06, grain = 10 } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgb(base, joint); g.fillRect(0, 0, w, h);
    const bh = h / rows;
    for (let row = 0; row < rows; row++) {
      const bw = w / cols, off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        g.fillStyle = rgb(base, 1 + (r() - 0.5) * vari * 2);
        g.fillRect(i * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
      }
    }
    noiseFill(g, w, h, r, grain);
  }, { repeat: [1 / size, 1 / size] });
}
function plainTex(base, seed, amt = 12, size = 4) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = rgb(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2 + r() * 20, 2 + r() * 20); }
    noiseFill(g, w, h, r, amt);
  }, { repeat: [1 / size, 1 / size] });
}
/** Window atlas 4x4 cells; returns {map, emissive}. frame: css color. */
function windowAtlas(frame, seed, modern = false) {
  const r = rng(seed);
  const cells = [];
  for (let i = 0; i < 16; i++) cells.push({ lit: r() < 0.55, curtain: r() < 0.5, blind: r() < 0.3, warm: r() });
  const draw = (g, w, h, night) => {
    const c = w / 4;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * c, y = Math.floor(i / 4) * c, s = cells[i];
      if (night) {
        if (s.lit) {
          const gr = g.createLinearGradient(x, y, x, y + c);
          const k = 0.75 + s.warm * 0.25;
          gr.addColorStop(0, `rgb(${255 * k | 0},${200 * k | 0},${130 * k | 0})`);
          gr.addColorStop(1, `rgb(${200 * k | 0},${140 * k | 0},${80 * k | 0})`);
          g.fillStyle = gr;
        } else g.fillStyle = '#05070a';
        g.fillRect(x, y, c, c);
        if (s.lit && s.curtain) { g.fillStyle = 'rgba(120,70,30,0.55)'; g.fillRect(x, y, c * 0.25, c); g.fillRect(x + c * 0.75, y, c * 0.25, c); }
        if (s.lit && s.blind) { g.fillStyle = 'rgba(60,40,20,0.5)'; g.fillRect(x, y, c, c * 0.35); }
      } else {
        const gr = g.createLinearGradient(x, y, x + c * 0.3, y + c);
        gr.addColorStop(0, '#8aa2b8'); gr.addColorStop(0.45, '#3b4a58'); gr.addColorStop(1, '#1d252e');
        g.fillStyle = gr; g.fillRect(x, y, c, c);
        // faint interior / reflection streak
        g.fillStyle = 'rgba(255,255,255,0.08)';
        g.beginPath(); g.moveTo(x + c * (0.2 + r() * 0.3), y); g.lineTo(x + c * 0.9, y); g.lineTo(x + c * 0.5, y + c); g.lineTo(x, y + c); g.fill();
        if (s.curtain) { g.fillStyle = 'rgba(225,215,195,0.85)'; g.fillRect(x, y, c * 0.22, c); g.fillRect(x + c * 0.78, y, c * 0.22, c); }
        if (s.blind) { g.fillStyle = 'rgba(235,230,215,0.9)'; g.fillRect(x, y, c, c * (0.2 + r() * 0.4)); }
      }
      // frame & mullions
      g.fillStyle = night ? '#000' : frame;
      const fw = c * 0.06;
      g.fillRect(x, y, c, fw); g.fillRect(x, y + c - fw, c, fw); g.fillRect(x, y, fw, c); g.fillRect(x + c - fw, y, fw, c);
      if (modern) { g.fillRect(x + c / 2 - fw / 3, y, fw * 0.66, c); }
      else {
        g.fillRect(x, y + c / 2 - fw / 2, c, fw); // meeting rail (sash)
        if (i % 3 === 0) { g.fillRect(x + c / 3, y, fw * 0.5, c); g.fillRect(x + 2 * c / 3, y, fw * 0.5, c); g.fillRect(x, y + c / 4, c, fw * 0.4); g.fillRect(x, y + 3 * c / 4, c, fw * 0.4); }
      }
    }
  };
  return {
    map: canvasTexture(512, 512, (g, w, h) => draw(g, w, h, false)),
    emissive: canvasTexture(512, 512, (g, w, h) => draw(g, w, h, true)),
  };
}
/** Curtain wall glazing: tile 6 m wide (4 panels) x 3.4 m tall (one floor). */
function curtainTex(seed, tint = [70, 92, 112], mull = '#bfc5c9') {
  const r = rng(seed);
  const lit = []; for (let i = 0; i < 4; i++) lit.push(r() < 0.6);
  const draw = (g, w, h, night) => {
    const pw = w / 4;
    for (let i = 0; i < 4; i++) {
      if (night) { g.fillStyle = lit[i] ? '#e8c890' : '#06080b'; g.fillRect(i * pw, 0, pw, h); continue; }
      const gr = g.createLinearGradient(i * pw, 0, i * pw + pw, h);
      gr.addColorStop(0, rgb(tint, 1.6)); gr.addColorStop(0.5, rgb(tint, 0.9)); gr.addColorStop(1, rgb(tint, 0.55));
      g.fillStyle = gr; g.fillRect(i * pw, 0, pw, h);
    }
    g.fillStyle = night ? '#111' : mull;
    for (let i = 0; i <= 4; i++) g.fillRect(i * pw - 3, 0, 6, h);
    g.fillRect(0, 0, w, 14); g.fillRect(0, h * 0.72, w, 5);
    if (night) { g.fillStyle = '#000'; g.fillRect(0, 0, w, 22); }
  };
  const o = { repeat: [1 / 6, 1 / 3.4] };
  return { map: canvasTexture(256, 256, (g, w, h) => draw(g, w, h, false), o), emissive: canvasTexture(256, 256, (g, w, h) => draw(g, w, h, true), o) };
}
function slateTex(seed) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3b3d44'; g.fillRect(0, 0, w, h);
    const rows = 16, cols = 8;
    for (let row = 0; row < rows; row++) for (let i = -1; i <= cols; i++) {
      g.fillStyle = rgb([62, 64, 74], 0.8 + r() * 0.4);
      g.fillRect(i * w / cols + (row % 2) * w / cols / 2 + 1, row * h / rows + 1, w / cols - 2, h / rows - 1);
    }
    noiseFill(g, w, h, r, 10);
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}
function panelTex(base, seed, pw = 1.5, ph = 1.2, size = 6) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = rgb(base, 0.7); g.fillRect(0, 0, w, h);
    const nx = Math.round(size / pw), ny = Math.round(size / ph);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      g.fillStyle = rgb(base, 0.93 + r() * 0.12);
      g.fillRect(i * w / nx + 1.5, j * h / ny + 1.5, w / nx - 3, h / ny - 3);
    }
    noiseFill(g, w, h, r, 6);
  }, { repeat: [1 / size, 1 / size] });
}
function roofTex(seed) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#5d5d5a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) { g.fillStyle = rgb([90, 90, 86], 0.6 + r() * 0.8); g.fillRect(r() * w, r() * h, 2, 2); }
    g.strokeStyle = 'rgba(30,30,30,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  }, { repeat: [1 / 8, 1 / 8] });
}
function garageTex() {
  return canvasTexture(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#16171a'); gr.addColorStop(1, '#2a2b2e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3b3e'; for (let i = 0; i < 4; i++) g.fillRect(i * 32 + 12, 0, 8, h);
  });
}

// ---------------------------------------------------------------- materials
export function makeMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  const M = {};
  M.brickRed = std({ map: brickTex([150, 66, 46], [178, 168, 152], 11) });
  M.brickDark = std({ map: brickTex([112, 46, 36], [150, 140, 128], 12) });
  M.brickOrange = std({ map: brickTex([172, 92, 58], [196, 186, 170], 13) });
  M.brickBuff = std({ map: brickTex([196, 160, 116], [210, 200, 182], 14, 0.1) });
  M.brickBrown = std({ map: brickTex([128, 78, 56], [168, 158, 142], 15) });
  M.brownstone = std({ map: stoneTex([122, 80, 64], 21, { rows: 6, cols: 2, vari: 0.08 }) });
  M.limestone = std({ map: stoneTex([214, 204, 182], 22, { rows: 4, cols: 2, joint: 0.92, vari: 0.03, grain: 8 }) });
  M.granite = std({ map: stoneTex([206, 202, 194], 23, { size: 3.0, rows: 5, cols: 2, joint: 0.93, vari: 0.025, grain: 9 }), roughness: 0.75 });
  M.granitePink = std({ map: stoneTex([178, 156, 146], 24, { size: 3, rows: 4, cols: 2, grain: 24 }) });
  M.trim = std({ map: plainTex([222, 214, 196], 25, 10, 3), roughness: 0.7 }); // smooth limestone / precast
  M.stoneSmooth = std({ map: plainTex([200, 198, 192], 31, 12, 3), roughness: 0.7 });
  M.concrete = std({ map: plainTex([170, 168, 162], 26, 16, 4) });
  M.precast = std({ map: panelTex([222, 206, 176], 27, 3, 1.7, 6) });
  M.metal = std({ map: panelTex([196, 200, 204], 28, 1.2, 3.4, 6), metalness: 0.55, roughness: 0.4 });
  M.dark = std({ color: 0x24272b, roughness: 0.5, metalness: 0.5 }); // mullions, railings, canopies
  M.white = std({ color: 0xe9e6dd, roughness: 0.6 });
  M.roof = std({ map: roofTex(29), roughness: 0.95 });
  M.slate = std({ map: slateTex(30), roughness: 0.8 });
  M.copper = std({ color: 0x6f9e8a, roughness: 0.6, metalness: 0.2 });
  M.bronze = std({ color: 0x4a3d2c, roughness: 0.45, metalness: 0.7 });
  M.door = std({ map: canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3b2416'; g.fillRect(0, 0, w, h);
    for (const x0 of [0, w / 2]) {
      g.fillStyle = '#4a2e1c'; g.fillRect(x0 + 10, 10, w / 2 - 20, h - 20);
      const gr = g.createLinearGradient(0, 20, 0, h * 0.55); gr.addColorStop(0, '#6f8597'); gr.addColorStop(1, '#1f262d');
      g.fillStyle = gr; g.fillRect(x0 + 22, 22, w / 2 - 44, h * 0.5);
      g.fillStyle = '#2a190f'; g.fillRect(x0 + 22, h * 0.62, w / 2 - 44, h * 0.3);
      g.fillStyle = '#c9a85a'; g.fillRect(x0 === 0 ? w / 2 - 22 : w / 2 + 14, h * 0.55, 8, 26);
    }
    g.fillStyle = '#1c110a'; g.fillRect(w / 2 - 3, 0, 6, h);
  }), roughness: 0.55 });
  M.garage = std({ map: garageTex(), roughness: 0.95 });
  const gw = windowAtlas('#e8e4da', 41), gd = windowAtlas('#2b2b2b', 42, true);
  const glass = (a) => std({ map: a.map, emissive: 0xffffff, emissiveMap: a.emissive, emissiveIntensity: 0, roughness: 0.18, metalness: 0.3, envMapIntensity: 2.5 });
  M.glassW = glass(gw);
  M.glassD = glass(gd);
  const cw = curtainTex(43), cg = curtainTex(44, [96, 120, 120], '#8c9496');
  M.curtain = glass(cw);
  M.curtainG = glass(cg);
  M.lampGlow = std({ color: 0xfff1d0, emissive: 0xffd590, emissiveIntensity: 0, roughness: 0.4 });
  return M;
}

// ---------------------------------------------------------------- geometry accumulator
class Acc { constructor() { this.p = []; this.n = []; this.u = []; } }

export class Builder {
  constructor() { this.groups = new Map(); this.chunk = 'a'; this.uvScale = 1; }
  acc(m) {
    const k = this.chunk + '|' + m;
    let a = this.groups.get(k);
    if (!a) { a = new Acc(); a.mat = m; a.chunk = this.chunk; this.groups.set(k, a); }
    return a;
  }
  /** raw triangle with explicit normals */
  triN(m, p0, p1, p2, n0, n1, n2, t0, t1, t2) {
    const a = this.acc(m);
    a.p.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    a.n.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
    a.u.push(t0[0], t0[1], t1[0], t1[1], t2[0], t2[1]);
  }
  /** flat triangle; if hint given, orient to face hint */
  tri(m, p0, p1, p2, t0 = [0, 0], t1 = [0, 0], t2 = [0, 0], hint = null) {
    let n = faceNormal(p0, p1, p2);
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [p1, p2] = [p2, p1]; [t1, t2] = [t2, t1]; n = [-n[0], -n[1], -n[2]]; }
    this.triN(m, p0, p1, p2, n, n, n, t0, t1, t2);
  }
  /** flat quad p0..p3 (CCW seen from front). hint: desired facing normal */
  quad(m, p0, p1, p2, p3, t0 = [0, 0], t1 = [1, 0], t2 = [1, 1], t3 = [0, 1], hint = null) {
    let n = faceNormal(p0, p1, p2);
    if (n[0] === 0 && n[1] === 0 && n[2] === 0) n = faceNormal(p0, p2, p3);
    if (hint && n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) {
      [p1, p3] = [p3, p1]; [t1, t3] = [t3, t1]; n = [-n[0], -n[1], -n[2]];
    }
    this.triN(m, p0, p1, p2, n, n, n, t0, t1, t2);
    this.triN(m, p0, p2, p3, n, n, n, t0, t2, t3);
  }
  /** box in an edge frame E: u along edge, y up, d outward from wall */
  boxE(m, E, u0, u1, y0, y1, d0, d1, { top = true, bottom = true, ends = true, back = false } = {}) {
    const P = (u, y, d) => [E.ax + E.tx * u + E.nx * d, y, E.az + E.tz * u + E.nz * d];
    const n = [E.nx, 0, E.nz], t = [E.tx, 0, E.tz];
    const w = u1 - u0, h = y1 - y0, dd = d1 - d0;
    this.quad(m, P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), [u0, y0], [u1, y0], [u1, y1], [u0, y1], n);
    if (back) this.quad(m, P(u1, y0, d0), P(u0, y0, d0), P(u0, y1, d0), P(u1, y1, d0), [0, y0], [w, y0], [w, y1], [0, y1], [-n[0], 0, -n[2]]);
    if (top) this.quad(m, P(u0, y1, d1), P(u1, y1, d1), P(u1, y1, d0), P(u0, y1, d0), [u0, 0], [u1, 0], [u1, dd], [u0, dd], [0, 1, 0]);
    if (bottom) this.quad(m, P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [u0, 0], [u1, 0], [u1, dd], [u0, dd], [0, -1, 0]);
    if (ends) {
      this.quad(m, P(u1, y0, d1), P(u1, y0, d0), P(u1, y1, d0), P(u1, y1, d1), [0, y0], [dd, y0], [dd, y1], [0, y1], t);
      this.quad(m, P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0), [0, y0], [dd, y0], [dd, y1], [0, y1], [-t[0], 0, -t[2]]);
    }
  }
  /** world box centered at (x, y0..y1, z), size w (local x) x d (local z), rotated rotY */
  box(m, x, z, w, d, y0, y1, rotY = 0, opts) {
    const E = frameAt(x, z, rotY);
    this.boxE(m, E, -w / 2, w / 2, y0, y1, -d / 2, d / 2, { back: true, ...opts });
  }
  /** box with arbitrary axes: center c, unit axes X,Y,Z, half sizes */
  boxAxes(m, c, X, Y, Z, hx, hy, hz) {
    const P = (a, b, cc) => [c[0] + X[0] * a + Y[0] * b + Z[0] * cc, c[1] + X[1] * a + Y[1] * b + Z[1] * cc, c[2] + X[2] * a + Y[2] * b + Z[2] * cc];
    const F = [
      [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], X],
      [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1], neg(X)],
      [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1], Y],
      [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1], neg(Y)],
      [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], Z],
      [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], neg(Z)],
    ];
    for (const [a, b, cc, d, n] of F) {
      const q = [a, b, cc, d].map((v) => P(v[0] * hx, v[1] * hy, v[2] * hz));
      this.quad(m, q[0], q[1], q[2], q[3], [0, 0], [1, 0], [1, 1], [0, 1], n);
    }
  }
  /** lathe around vertical axis at (x,z): profile [[r,y],...] bottom->top, smooth normals */
  lathe(m, x, z, prof, seg = 16, { a0 = 0, a1 = Math.PI * 2, uvScale = 1 } = {}) {
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1];
      const dr = r1 - r0, dy = y1 - y0, L = Math.hypot(dr, dy) || 1;
      const nr = dy / L, ny = -dr / L; // outward normal in (r,y)
      for (let i = 0; i < seg; i++) {
        const t0 = a0 + (a1 - a0) * (i / seg), t1 = a0 + (a1 - a0) * ((i + 1) / seg);
        const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
        const A = [x + c0 * r0, y0, z + s0 * r0], B = [x + c1 * r0, y0, z + s1 * r0], C = [x + c1 * r1, y1, z + s1 * r1], D = [x + c0 * r1, y1, z + s0 * r1];
        const nA = [c0 * nr, ny, s0 * nr], nB = [c1 * nr, ny, s1 * nr];
        const u0 = t0 * Math.max(r0, r1) * uvScale, u1 = t1 * Math.max(r0, r1) * uvScale;
        // winding: seen from outside, A->B goes clockwise around +y... choose order D,C,B / D,B,A and check
        this.triN(m, A, C, B, nA, nB, nB, [u0, y0], [u1, y1], [u1, y0]);
        this.triN(m, A, D, C, nA, nA, nB, [u0, y0], [u0, y1], [u1, y1]);
      }
    }
  }
  /** vertical prism for polygon (walls + optional top/bottom) */
  prism(m, poly, y0, y1, { top = true, bottom = false, topMat = null, walls = true, uOff = 0 } = {}) {
    const pts = cw(poly);
    if (walls) {
      let u = uOff;
      for (let i = 0; i < pts.length; i++) {
        const E = edgeFrame(pts[i], pts[(i + 1) % pts.length]);
        if (E.L < 1e-3) continue;
        this.quad(m, P3(E, 0, y0), P3(E, E.L, y0), P3(E, E.L, y1), P3(E, 0, y1), [u, y0], [u + E.L, y0], [u + E.L, y1], [u, y1], [E.nx, 0, E.nz]);
        u += E.L;
      }
    }
    if (top) this.flat(topMat || m, pts, y1, null, false);
    if (bottom) this.flat(m, pts, y0, null, true);
  }
  /** horizontal polygon (with holes) */
  flat(m, poly, y, holes = null, down = false) {
    const outer = poly.map(([x, z]) => new THREE.Vector2(x, z));
    const hs = (holes || []).map((h) => h.map(([x, z]) => new THREE.Vector2(x, z)));
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(outer, hs); } catch (e) { return; }
    const all = outer.concat(...hs);
    const hint = [0, down ? -1 : 1, 0];
    for (const t of tris) {
      const a = all[t[0]], b = all[t[1]], c = all[t[2]];
      this.tri(m, [a.x, y, a.y], [b.x, y, b.y], [c.x, y, c.y], [a.x, -a.y], [b.x, -b.y], [c.x, -c.y], hint);
    }
  }
  /** ring band around polygon: from y0..y1, protruding `out` beyond the wall (with top & bottom rings) */
  band(m, poly, y0, y1, out, { top = true, bottom = true, inset = 0 } = {}) {
    const inner = offsetPoly(cw(poly), -inset), outer = offsetPoly(cw(poly), out);
    this.prism(m, outer, y0, y1, { top: false });
    if (top) this.flat(m, outer, y1, [inner], false);
    if (bottom) this.flat(m, outer, y0, [inner], true);
  }
  /** upright cylinder / cone frustum */
  cyl(m, x, z, y0, y1, r0, r1 = r0, seg = 12, caps = true) {
    this.lathe(m, x, z, [[r0, y0], [r1, y1]], seg);
    if (caps) {
      const ring = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; ring.push([x + Math.cos(a) * r1, z + Math.sin(a) * r1]); }
      this.flat(m, ring, y1);
    }
  }
  /** flush everything into meshes */
  flush(scene, mats, { noShadow = new Set() } = {}) {
    const stats = { meshes: 0, tris: 0 };
    for (const a of this.groups.values()) {
      if (!a.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2));
      g.computeBoundingSphere(); g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, mats[a.mat]);
      mesh.castShadow = !noShadow.has(a.mat); mesh.receiveShadow = true;
      mesh.name = 'campusNorth:' + a.chunk + ':' + a.mat;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      scene.add(mesh);
      stats.meshes++; stats.tris += a.p.length / 9;
      stats.byMat = stats.byMat || {}; stats.byMat[a.mat] = (stats.byMat[a.mat] || 0) + a.p.length / 9;
    }
    this.groups.clear();
    return stats;
  }
}

// ---------------------------------------------------------------- frames & polygon utils
function faceNormal(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const L = Math.hypot(nx, ny, nz);
  return L ? [nx / L, ny / L, nz / L] : [0, 0, 0];
}
const neg = (v) => [-v[0], -v[1], -v[2]];
/** clockwise-on-map winding (signedArea < 0) so that n = (-tz, tx) is outward */
export function cw(poly) { const p = poly.slice(); if (signedArea(p) > 0) p.reverse(); return p; }
export function edgeFrame(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1e-9;
  const tx = dx / L, tz = dz / L;
  return { ax: a[0], az: a[1], bx: b[0], bz: b[1], tx, tz, nx: -tz, nz: tx, L };
}
export function frameAt(x, z, rotY) {
  // local +x -> (cos, -sin), local +z -> (sin, cos)  (matches Object3D.rotation.y)
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return { ax: x, az: z, tx: c, tz: -s, nx: s, nz: c, L: 0 };
}
/** frame whose outward normal points along (nx,nz) */
export function frameN(x, z, nx, nz) {
  const L = Math.hypot(nx, nz); nx /= L; nz /= L;
  return { ax: x, az: z, tx: nz, tz: -nx, nx, nz, L: 0 };
}
export const P3 = (E, u, y, d = 0) => [E.ax + E.tx * u + E.nx * d, y, E.az + E.tz * u + E.nz * d];
export function offsetPoly(poly, d) {
  if (!d) return poly.slice();
  const n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = poly[(i - 1 + n) % n], p1 = poly[i], p2 = poly[(i + 1) % n];
    const e1 = edgeFrame(p0, p1), e2 = edgeFrame(p1, p2);
    let mx = e1.nx + e2.nx, mz = e1.nz + e2.nz;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) { out.push([p1[0] + e1.nx * d, p1[1] + e1.nz * d]); continue; }
    mx /= ml; mz /= ml;
    const cos = mx * e1.nx + mz * e1.nz;
    const k = Math.min(3, 1 / Math.max(0.2, cos));
    out.push([p1[0] + mx * d * k, p1[1] + mz * d * k]);
  }
  return out;
}
/** remove nearly-duplicate / collinear vertices */
export function simplify(poly, tol = 0.25) {
  let p = poly.slice();
  for (let pass = 0; pass < 3; pass++) {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const a = out.length ? out[out.length - 1] : p[(i - 1 + p.length) % p.length], b = p[i], c = p[(i + 1) % p.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < tol) continue;
      const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
      if (area / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1) < tol * 0.4) continue;
      out.push(b);
    }
    if (out.length < 3) return poly;
    p = out;
  }
  return p;
}
