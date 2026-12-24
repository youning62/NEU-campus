// Lake Hall (43 Leon St) — 1:1 rebuild from Mapillary references (see research/buildings/lake-hall/spec.md).
// The game geometry is the GLB rebuilt headless by research/buildings/lake-hall/facades.py; the meshes below are the ?noglb fallback.
// Red-brick mill block: raised basement + 5 storeys of segmental-arched windows (granite sills, dark bronze sashes,
// window AC units), stone-coped brick parapet. Greenleaf St (north) face = 6-bay plain section at the re-entrant
// corner with Nightingale + a quoined section (stone quoin strips, keystones on storeys 1-2, stone water table,
// square basement windows) running to the rounded NW corner. Leon St (west) face = 14 plain bays with the "41A"
// aluminium door and the stone-framed main entrance (steps) at the south end. Courtyard faces (east/south, toward
// the heating plant) use the plain bay system. Roof from BPDA: membrane 19.3 m, parapet 20.9 m, monitor + penthouses.
import * as THREE from 'three';
import { getKit } from './_kit/index.js';
import { addMerged, wallGeometry } from '../../../core/util.js';

export const meta = {
  name: 'Lake Hall', zh: '莱克楼', region: 'westvillage',
  sources: [
    'mapillary:1160843679855812', 'mapillary:2976212772607683', 'mapillary:480505379719801', 'mapillary:1082388092239363',
    'mapillary:2690974118008077', 'mapillary:1476829884590894', 'mapillary:2894638490749570', 'mapillary:816109335996427',
    'mapillary:165051288881238', 'mapillary:1880466562952573', 'mapillary:1165991885884490',
    'commons:Northeastern_University_Lake_Hall.jpg (E. Orde, CC BY-SA 4.0)', 'commons:Lake_Hall,_Northeastern_University.jpg (Piotrus, CC BY-SA 2.5)',
    'mapillary:1145057165970533', 'bpda:BOS-ZXZ8N-35VYJ-S0ZB8', 'bpda:BOS-Y4TEM-ARX42-108SE', 'bpda:ortho2023', 'esri:world-imagery (reference only)',
  ],
};
export const replaces = ['w88149480'];

// ---------------------------------------------------------------- measured constants (metres)
const BRICK = '#76503f', MORTAR = '#9c8c80', STONE = '#c3bba9', FRAME = '#3a3431';
const BASE_FL = 1.4, FL = 3.55, NFL = 5;           // ground-floor level, storey height, storeys above basement
const SILL = 0.55, WIN_H = 2.75, RISE = 0.2;       // window sill above floor, opening height (to arch crown), arch rise
const ROOF = 19.3, PARAPET = 20.9, DEPTH = 0.22;
const floorY = (k) => BASE_FL + FL * k;

// window atlas cells (4x4 grid, 256 px)
const C = { win: [0, 1, 2], winLit: [3, 4], bsm: 5, bsmLit: 6, arch: 7, d41: 8, d41Lit: 9, door: 10, doorLit: 11, rect: 12, rectLit: 13 };

function paintAtlas() {
  const N = 1024, S = 256;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const ce = document.createElement('canvas'); ce.width = ce.height = N;
  const g = c.getContext('2d'), ge = ce.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, N, N);
  const cell = (i) => [(i % 4) * S, Math.floor(i / 4) * S];
  let seed = 7; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const glass = (x, y, w, h) => {
    const gr = g.createLinearGradient(x, y, x + w * 0.6, y + h);
    gr.addColorStop(0, '#4b5b68'); gr.addColorStop(0.45, '#2c3842'); gr.addColorStop(1, '#1d252c');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(190,210,225,0.10)'; g.beginPath(); g.moveTo(x + w * 0.15, y); g.lineTo(x + w * 0.45, y); g.lineTo(x + w * 0.1, y + h); g.lineTo(x - w * 0.2, y + h); g.fill();
  };
  // arched sash window (opening ~1.75 x 2.75 m mapped to the cell)
  const sash = (i, lit, v) => {
    const [x, y] = cell(i), fx = 0.07 / 1.75 * S, fy = 0.07 / 2.75 * S;
    glass(x, y, S, S);
    const rail = y + S * (1 - 0.44);
    if (v === 1) { g.fillStyle = 'rgba(214,205,186,0.92)'; g.fillRect(x, y, S, (rail - y) * 0.55); }
    if (v === 2) { g.fillStyle = 'rgba(232,228,218,0.85)'; g.fillRect(x, y, S, (rail - y) * 0.9); g.fillStyle = 'rgba(200,192,176,0.8)'; g.fillRect(x, rail, S, S * 0.12); }
    if (lit) {
      ge.fillStyle = R() < 0.6 ? '#ffd8a0' : '#f2ead8'; ge.fillRect(x, y, S, S);
      ge.fillStyle = 'rgba(0,0,0,0.45)'; ge.fillRect(x, y, S, (rail - y) * (v === 1 ? 0.55 : 0.2));
    }
    g.fillStyle = FRAME;
    g.fillRect(x, y, S, fy * 1.4); g.fillRect(x, y + S - fy * 1.6, S, fy * 1.6); g.fillRect(x, y, fx, S); g.fillRect(x + S - fx, y, fx, S);
    g.fillRect(x, rail - fy * 1.2, S, fy * 2.4);                       // meeting rail
    g.fillRect(x + fx * 1.6, rail + fy, fx * 0.6, S - (rail - y) - fy * 2.5); g.fillRect(x + S - fx * 2.2, rail + fy, fx * 0.6, S - (rail - y) - fy * 2.5);
    ge.fillStyle = '#000'; ge.fillRect(x, rail - fy * 1.2, S, fy * 2.4);
  };
  sash(C.win[0], false, 0); sash(C.win[1], false, 1); sash(C.win[2], false, 2); sash(C.winLit[0], true, 0); sash(C.winLit[1], true, 1);
  // basement arched window (1.8 x 0.85): two lights
  const bsm = (i, lit) => {
    const [x, y] = cell(i); glass(x, y, S, S);
    if (lit) { ge.fillStyle = '#e8d2a6'; ge.fillRect(x, y, S, S); }
    g.fillStyle = FRAME; const fx = 0.07 / 1.8 * S, fy = 0.07 / 0.85 * S;
    g.fillRect(x, y, S, fy); g.fillRect(x, y + S - fy, S, fy); g.fillRect(x, y, fx, S); g.fillRect(x + S - fx, y, fx, S); g.fillRect(x + S / 2 - fx / 2, y, fx, S);
    ge.fillStyle = '#000'; ge.fillRect(x + S / 2 - fx / 2, y, fx, S);
  };
  bsm(C.bsm, false); bsm(C.bsmLit, true);
  const rect = (i, lit) => {
    const [x, y] = cell(i); glass(x, y, S, S);
    if (lit) { ge.fillStyle = '#e8d2a6'; ge.fillRect(x, y, S, S); }
    g.fillStyle = FRAME; const fx = 0.06 / 1.0 * S, fy = 0.06 / 0.6 * S;
    g.fillRect(x, y, S, fy); g.fillRect(x, y + S - fy, S, fy); g.fillRect(x, y, fx, S); g.fillRect(x + S - fx, y, fx, S); g.fillRect(x + S / 2 - fx / 2, y, fx, S);
  };
  rect(C.rect, false); rect(C.rectLit, true);
  // "41A" aluminium storefront door (opening 1.7 x 2.85): door + sidelight + transom with white numerals
  const d41 = (i, lit) => {
    const [x, y] = cell(i); glass(x, y, S, S);
    const tr = y + S * 0.22, mid = x + S * 0.58;
    if (lit) { ge.fillStyle = '#ffe2b0'; ge.fillRect(x, y, S, S); }
    g.fillStyle = '#b4b7b8'; const f = 7;
    g.fillRect(x, y, S, f); g.fillRect(x, y + S - f, S, f); g.fillRect(x, y, f, S); g.fillRect(x + S - f, y, f, S);
    g.fillRect(x, tr - 4, S, 9); g.fillRect(mid - 4, tr, 9, S); g.fillRect(x + 14, y + S * 0.62, mid - x - 24, 6);
    g.fillRect(x + f, y + S - 30, mid - x - f, 24);                    // door kick plate
    g.fillStyle = '#ffffff'; g.font = 'bold 40px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('41A', x + S * 0.32, y + S * 0.115);
    ge.fillStyle = lit ? '#ffffff' : '#000'; ge.font = g.font; ge.textAlign = 'center'; ge.textBaseline = 'middle'; ge.fillText('41A', x + S * 0.32, y + S * 0.115);
  };
  d41(C.d41, false); d41(C.d41Lit, true);
  // main entrance: dark painted double door with glazed upper panels + transom
  const door = (i, lit) => {
    const [x, y] = cell(i); glass(x, y, S, S);
    if (lit) { ge.fillStyle = '#ffd59a'; ge.fillRect(x, y, S, S * 0.25); ge.fillRect(x + 30, y + S * 0.33, S / 2 - 50, S * 0.25); ge.fillRect(x + S / 2 + 20, y + S * 0.33, S / 2 - 50, S * 0.25); }
    g.fillStyle = '#3b2f28';
    g.fillRect(x, y + S * 0.25, S, S * 0.75); g.fillRect(x, y, S, 8); g.fillRect(x, y, 8, S); g.fillRect(x + S - 8, y, 8, S); g.fillRect(x, y + S * 0.24, S, 10);
    glass(x + 30, y + S * 0.33, S / 2 - 50, S * 0.25); glass(x + S / 2 + 20, y + S * 0.33, S / 2 - 50, S * 0.25);
    g.fillStyle = '#2a211c'; g.fillRect(x + S / 2 - 3, y + S * 0.25, 6, S * 0.75);
    g.fillStyle = '#9b8a62'; g.fillRect(x + S / 2 - 18, y + S * 0.64, 8, 26); g.fillRect(x + S / 2 + 10, y + S * 0.64, 8, 26);
  };
  door(C.door, false); door(C.doorLit, true);
  // segmental soldier-course arch decal (alpha): covers the opening's top corners above the intrados.
  {
    const [x0, y0] = cell(C.arch), w = 1.8, ext = 0.12, W = w + 2 * ext, H = RISE + 0.25, ring = 0.22;
    const Rr = (w * w / 4 + RISE * RISE) / (2 * RISE), cx = ext + w / 2, cy = RISE - Rr;
    const img = g.getImageData(x0, y0, S, S), d = img.data;
    const base = new THREE.Color(BRICK), mort = new THREE.Color(MORTAR);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
      const mx = (px + 0.5) / S * W, my = (1 - (py + 0.5) / S) * H;
      const dx = mx - cx, dy = my - cy, r = Math.hypot(dx, dy);
      const k = (py * S + px) * 4;
      if (r >= Rr && r <= Rr + ring && my >= -0.01) {
        const ang = Math.atan2(dx, dy), t = ang * Rr / 0.075;           // soldier bricks ~7.5 cm wide on the intrados
        const joint = Math.abs(t - Math.round(t)) < 0.09 || r > Rr + ring - 0.012;
        const h = Math.sin(Math.round(t) * 12.9898) * 43758.5453, f = 0.8 + 0.18 * (h - Math.floor(h));
        const cc = joint ? mort.clone().multiplyScalar(0.8) : base.clone().multiplyScalar(f * 0.92);
        d[k] = cc.r * 255; d[k + 1] = cc.g * 255; d[k + 2] = cc.b * 255; d[k + 3] = 255;
      } else { d[k + 3] = 0; }
    }
    g.putImageData(img, x0, y0);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const emap = new THREE.CanvasTexture(ce); emap.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: emap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0, roughness: 0.3, metalness: 0.05, alphaTest: 0.5 });
  mat.name = 'lake:windows';
  return { mat, uv: (i) => { const [x, y] = cell(i), a = 2; return [(x + a) / N, 1 - (y + S - a) / N, (x + S - a) / N, 1 - (y + a) / N]; } };
}

// ---------------------------------------------------------------- geometry accumulator for the atlas material
class Acc {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  quad(e, u0, u1, y0, y1, off, [uA, vA, uB, vB], flip = false) {
    const P = (u) => [e.a[0] + e.tx * u + e.nx * off, e.a[1] + e.tz * u + e.nz * off];
    const [x0, z0] = P(u0), [x1, z1] = P(u1), nx = flip ? -e.nx : e.nx, nz = flip ? -e.nz : e.nz;
    this.p.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
    for (let i = 0; i < 6; i++) this.n.push(nx, 0, nz);
    this.uv.push(uA, vA, uB, vA, uB, vB, uA, vA, uB, vB, uA, vB);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

function runEdge(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), tx = dx / len, tz = dz / len, nx = -tz, nz = tx;
  return { a, b, len, tx, tz, nx, nz, angle: Math.atan2(nx, nz) };
}
const at = (e, u, off = 0) => [e.a[0] + e.tx * u + e.nx * off, e.a[1] + e.tz * u + e.nz * off];

export async function build(ctx) {
  const K = getKit(ctx), B = K.builder('lake-hall');
  const fp = K.footprint('w88149480');
  if (!fp) { console.warn('[b/westvillage/lake-hall] footprint missing'); return; }
  K.mat('lakeBrick', { tex: 'brick', color: BRICK, mortar: MORTAR, T: 2, rough: 0.92 });
  K.mat('lakeStone', { color: STONE, rough: 0.85 });
  K.mat('lakeRoof', { color: '#58595a', rough: 0.95 });
  K.mat('lakeAC', { color: '#d8dad7', rough: 0.6 });
  const atlas = paintAtlas();
  const W = new Acc();
  const R = (() => { let s = 4242; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

  // footprint corners (nearest OSM vertices)
  const V = (x, z) => fp.p.reduce((best, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(best[0] - x, best[1] - z) ? q : best), fp.p[0]);
  const pSW = V(-142.4, 202.0), pNWs = V(-139.7, 155.8), pNWe = V(-134.2, 152.4), pNE = V(-98.7, 168.1);
  const pE1 = V(-99.6, 180.6), pE2 = V(-118.9, 179.5), pE3 = V(-120.3, 204.0), pS = V(-124.5, 203.7);
  const iA = fp.p.indexOf(pNWs), iB = fp.p.indexOf(pNWe);
  const arc = []; // NW rounded corner, ordered from the north face to the west face
  for (let i = iB; ; i = (i - 1 + fp.p.length) % fp.p.length) { arc.push(fp.p[i]); if (i === iA) break; if (arc.length > 40) break; }

  /** Facade run with real openings. ops: [{u0,u1,y0,y1, cell|cells, arch, sill, key, ac, door}] */
  function facade(e, ops, { y1 = PARAPET, coping = true } = {}) {
    // wall around openings: split into vertical strips at opening edges
    const xs = [0, e.len];
    for (const o of ops) xs.push(Math.max(0, o.u0), Math.min(e.len, o.u1));
    const us = [...new Set(xs.map((v) => +v.toFixed(4)))].sort((p, q) => p - q);
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1]; if (b - a < 1e-3) continue;
      const m = (a + b) / 2, holes = ops.filter((o) => o.u0 < m && o.u1 > m).sort((p, q) => p.y0 - q.y0);
      let y = 0;
      for (const h of holes) { if (h.y0 > y + 1e-3) B.wall(e, a, b, y, h.y0, 'lakeBrick'); y = Math.max(y, h.y1); }
      if (y1 > y + 1e-3) B.wall(e, a, b, y, y1, 'lakeBrick');
    }
    for (const o of ops) {
      const d = o.depth ?? DEPTH, P = (u, off) => at(e, u, off);
      // reveals (brick, metre UVs)
      const rq = (pa, pb, ya, yb, nx, nz) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([pa[0], ya, pa[1], pb[0], ya, pb[1], pb[0], yb, pb[1], pa[0], ya, pa[1], pb[0], yb, pb[1], pa[0], yb, pa[1]], 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, ya, d, ya, d, yb, 0, ya, d, yb, 0, yb], 2));
        B.add('lakeBrick', g);
      };
      rq(P(o.u0, 0), P(o.u0, -d), o.y0, o.y1, e.tx, e.tz);
      rq(P(o.u1, -d), P(o.u1, 0), o.y0, o.y1, -e.tx, -e.tz);
      { // head soffit (faces down) + sill floor (faces up)
        const a0 = P(o.u0, 0), a1 = P(o.u1, 0), b1 = P(o.u1, -d), b0 = P(o.u0, -d);
        const hq = (y, up) => {
          const pts = up ? [a0, a1, b1, a0, b1, b0] : [a0, b1, a1, a0, b0, b1], pos = [], nrm = [], uv = [];
          for (const p of pts) { pos.push(p[0], y, p[1]); nrm.push(0, up ? 1 : -1, 0); uv.push(p[0], p[1]); }
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          B.add(o.door ? 'lakeStone' : 'lakeBrick', g);
        };
        hq(o.y1, false); hq(o.y0, true);
      }
      W.quad(e, o.u0, o.u1, o.y0, o.y1, -d, atlas.uv(o.cell));
      if (o.arch) { // soldier arch decal on the wall plane (ring sized for a 1.8 m opening, stretched to fit)
        const ext = 0.12 * (o.u1 - o.u0) / 1.8;
        W.quad(e, o.u0 - ext, o.u1 + ext, o.y1 - RISE, o.y1 + 0.25, 0.012, atlas.uv(C.arch));
      }
      if (o.sill) B.ledge(e, o.u0 - 0.1, o.u1 + 0.1, o.y0 - 0.13, o.y0, 0.1, 'lakeStone');
      if (o.key) { const [kx, kz] = at(e, (o.u0 + o.u1) / 2, 0.035); B.box(0.34, 0.5, 0.07, kx, o.y1 - 0.1, kz, e.angle, 'lakeStone'); }
      if (o.ac) { const [ax, az] = at(e, (o.u0 + o.u1) / 2 + o.ac, 0.04); B.box(0.66, 0.42, 0.52, ax, o.y0 + 0.03, az, e.angle, 'lakeAC'); }
    }
    if (coping) {
      const [cx, cz] = at(e, e.len / 2, (0.08 - 0.35) / 2);
      B.box(e.len + 0.02, 0.16, 0.43, cx, y1 - 0.12, cz, e.angle, 'lakeStone');
    }
    // inner parapet face (toward the roof)
    const ia = at(e, 0, -0.3), ib = at(e, e.len, -0.3);
    B.add('lakeBrick', wallGeometry([ib, ia], ROOF, y1 - 0.12, { closed: false }));
  }

  /** bay system -> openings. bays: [{u, w, kind:'arch'|'key', bsm:'arch'|'rect'|null}] ; skip: {k: Set(floor idx)} */
  function bayOps(bays, { acP = 0.4, noBsm = false } = {}) {
    const ops = [];
    for (const b of bays) {
      const u0 = b.u - b.w / 2, u1 = b.u + b.w / 2;
      for (let k = 0; k < NFL; k++) {
        if (b.skip && b.skip.includes(k)) continue;
        const y0 = floorY(k) + SILL, lit = R() < 0.33;
        const cell = lit ? C.winLit[Math.floor(R() * 2)] : C.win[Math.floor(R() * 3)];
        ops.push({ u0, u1, y0, y1: y0 + WIN_H, cell, arch: true, sill: true, key: b.kind === 'key' && k < 2, ac: R() < acP ? (R() - 0.5) * 0.3 : 0 });
      }
      if (noBsm || b.bsm === null || (b.skip && b.skip.includes(-1))) continue;
      if (b.bsm === 'rect') { const w = 1.0; ops.push({ u0: b.u - w / 2, u1: b.u + w / 2, y0: 0.45, y1: 1.1, cell: R() < 0.2 ? C.rectLit : C.rect, depth: 0.15 }); }
      else ops.push({ u0, u1, y0: 0.35, y1: 1.22, cell: R() < 0.2 ? C.bsmLit : C.bsm, arch: true, sill: true, depth: 0.15 });
    }
    return ops;
  }
  const seq = (u0, pitch, n, w, kind, bsm) => Array.from({ length: n }, (_, i) => ({ u: u0 + pitch * i, w, kind, bsm }));

  // ---------------------------------------------------------------- NORTH (Greenleaf St), from the re-entrant corner
  {
    const e = runEdge(pNE, pNWe), L = e.len;            // 38.8 m
    const plain = seq(16 / 12, 16 / 6, 6, 1.7, 'arch', 'arch');
    const strip = [{ u: 17.75, w: 1.45, kind: 'key', bsm: 'rect' }];
    const keyb = seq(19.5 + 1.3, 2.6, 7, 1.65, 'key', 'rect');
    facade(e, bayOps([...plain, ...strip, ...keyb], { acP: 0.45 }));
    // plain section: stone sill band under the top storey
    B.ledge(e, 0, 16.0, floorY(4) + SILL - 0.2, floorY(4) + SILL - 0.02, 0.05, 'lakeStone');
    // quoined section: water table at the ground-floor sill line, quoin strips, cornice band
    B.ledge(e, 16.0, L, floorY(0) + SILL - 0.25, floorY(0) + SILL - 0.02, 0.09, 'lakeStone');
    B.ledge(e, 16.0, L, 19.55, 19.85, 0.14, 'lakeStone');
    for (const [q0, q1] of [[16.0, 16.55], [18.95, 19.5]]) {
      for (let y = floorY(0) + SILL - 0.02, j = 0; y < 19.5; y += 0.42, j++) {
        const long = j % 2 === 0, a = long ? q0 - 0.12 : q0, b = long ? q1 + 0.12 : q1;
        B.ledge(e, a, b, y + 0.02, Math.min(19.5, y + 0.4), 0.06, 'lakeStone');
      }
    }
  }
  // ---------------------------------------------------------------- rounded NW corner: plain brick, coping
  {
    B.ribbonWall(arc, 0, PARAPET, 'lakeBrick');
    for (let i = 0; i < arc.length - 1; i++) {
      const e = runEdge(arc[i], arc[i + 1]); if (e.len < 0.05) continue;
      const [cx, cz] = at(e, e.len / 2, (0.08 - 0.35) / 2);
      B.box(e.len + 0.08, 0.16, 0.43, cx, PARAPET - 0.12, cz, e.angle, 'lakeStone');
      B.add('lakeBrick', wallGeometry([at(e, e.len, -0.3), at(e, 0, -0.3)], ROOF, PARAPET - 0.12, { closed: false }));
    }
  }
  // ---------------------------------------------------------------- WEST (Leon St), north -> south
  let entr = null;
  {
    const e = runEdge(pNWs, pSW);                        // 46.3 m
    const bays = seq(2.9, 3.05, 14, 1.85, 'arch', 'arch');
    bays[5].skip = [-1, 0];                              // "41A" door bay (u 18.15)
    bays[12].skip = [-1, 0];                             // main entrance bay (u 39.5)
    bays[13].kind = 'key'; bays[13].bsm = 'rect';
    const ops = bayOps(bays, { acP: 0.35 });
    const u41 = bays[5].u;
    ops.push({ u0: u41 - 0.85, u1: u41 + 0.85, y0: 0.15, y1: 3.15, cell: C.d41Lit, arch: true, door: true, depth: 0.25 });
    const ue = bays[12].u;
    ops.push({ u0: ue - 0.8, u1: ue + 0.8, y0: 0.95, y1: 3.55, cell: C.doorLit, door: true, depth: 0.6 });
    facade(e, ops);
    // stone water table from the entrance south (Holmes-style trim begins here), quoin strip at the south end
    B.ledge(e, ue + 1.5, e.len, floorY(0) + SILL - 0.25, floorY(0) + SILL - 0.02, 0.09, 'lakeStone');
    for (let y = floorY(0) + SILL - 0.02, j = 0; y < 19.5; y += 0.42, j++) {
      const long = j % 2 === 0; B.ledge(e, long ? 44.45 : 44.6, long ? 45.4 : 45.25, y + 0.02, Math.min(19.5, y + 0.4), 0.06, 'lakeStone');
    }
    // main entrance surround: stone pilasters, frieze (sign), cornice cap; steps with stone cheek blocks
    const S = (w, h, d, u, y0, off) => { const [x, z] = at(e, u, off); B.box(w, h, d, x, y0, z, e.angle, 'lakeStone'); };
    S(0.5, 3.9, 0.16, ue - 1.05, 0, 0.08); S(0.5, 3.9, 0.16, ue + 1.05, 0, 0.08);
    S(2.9, 0.75, 0.24, ue, 3.9, 0.12); S(3.15, 0.14, 0.34, ue, 4.65, 0.17);
    for (let s = 0; s < 4; s++) S(1.6, 0.15 + 0.2 * (s + 1) - 0.15, 1.2 - 0.3 * s, ue, 0.15, (1.2 - 0.3 * s) / 2);
    S(1.6, 0.8, 0.6, ue, 0.15, -0.3);                    // landing inside the recess
    S(0.45, 1.05, 1.3, ue - 1.05, 0.15, 0.65); S(0.45, 1.05, 1.3, ue + 1.05, 0.15, 0.65);
    B.sign('LAKE HALL', { x: at(e, ue, 0.245)[0], y: 4.05, z: at(e, ue, 0.245)[1], rotY: e.angle, h: 0.42, style: 'serif', off: 0.005 });
    // lights: soffit light in the entrance recess, wall pack over 41A
    { const [x, z] = at(e, ue, -0.3); B.box(0.3, 0.06, 0.3, x, 3.48, z, e.angle, 'lamp'); }
    { const [x, z] = at(e, u41 - 1.15, 0.08); B.box(0.22, 0.14, 0.16, x, 3.45, z, e.angle, 'lamp'); }
    entr = { e, ue };
    for (const du of [-1.05, 1.05]) ctx.colliders.addBox(...at(e, ue + du, 0.65), 0.45, 1.3, e.angle, 0, 1.2);
    const st = [at(e, ue - 0.8, 0), at(e, ue + 0.8, 0), at(e, ue + 0.8, 1.2), at(e, ue - 0.8, 1.2)];
    ctx.walkable.addFn(st, (x, z) => { const off = (x - e.a[0]) * e.nx + (z - e.a[1]) * e.nz; return 0.15 + 0.2 * Math.min(4, Math.max(0, Math.ceil((1.2 - off) / 0.3))); });
  }
  // ---------------------------------------------------------------- courtyard faces (toward the heating-plant yard)
  {
    const e1 = runEdge(pE3, pE2);                        // east, 24.5 m
    facade(e1, bayOps(seq(24.54 / 18, 24.54 / 9, 9, 1.6, 'arch', 'arch'), { acP: 0.25 }));
    const e2 = runEdge(pE2, pE1);                        // south, 19.3 m
    facade(e2, bayOps(seq(19.33 / 14, 19.33 / 7, 7, 1.6, 'arch', 'arch'), { acP: 0.25 }));
    const e3 = runEdge(pS, pE3);                         // short south return next to Holmes, 4.2 m
    facade(e3, bayOps([{ u: e3.len / 2, w: 1.5, kind: 'arch', bsm: 'arch' }], { acP: 0.2 }));
  }
  // ---------------------------------------------------------------- party walls (Nightingale east, Holmes south): plain brick
  for (const [a, b] of [[pE1, pNE], [pSW, pS]]) {
    const e = runEdge(a, b);
    B.wall(e, 0, e.len, 0, PARAPET, 'lakeBrick');
    B.add('lakeBrick', wallGeometry([at(e, e.len, -0.3), at(e, 0, -0.3)], ROOF, PARAPET, { closed: false }));
  }
  // ---------------------------------------------------------------- roof (BPDA: membrane 19.3, monitor, penthouses)
  B.flat(fp.p, ROOF, 'lakeRoof');
  {
    const ax = [-128.4, 177.05], bx = [-129.75, 196.7], L = Math.hypot(bx[0] - ax[0], bx[1] - ax[1]);
    const r = Math.atan2(bx[0] - ax[0], bx[1] - ax[1]);
    B.box(2.8, 2.8, L, (ax[0] + bx[0]) / 2, ROOF, (ax[1] + bx[1]) / 2, r, 'mech');                 // roof monitor 22.1 m
    B.box(3.0, 0.15, L + 0.2, (ax[0] + bx[0]) / 2, ROOF + 2.8, (ax[1] + bx[1]) / 2, r, 'lakeRoof');
    const e = runEdge([-119.6, 175.4], [-114.3, 175.7]);
    const [px, pz] = at(e, e.len / 2, 1.75); B.box(e.len, 3.9, 3.5, px, ROOF, pz, e.angle, 'lakeBrick');   // stair/elevator penthouse 23.2 m
    B.box(e.len + 0.2, 0.15, 3.7, px, ROOF + 3.9, pz, e.angle, 'lakeRoof');
    B.box(2.6, 4.2, 2.9, -136.1, ROOF, 180.0, -0.06, 'lakeBrick');                                  // stair head 23.5 m
    B.box(2.8, 0.15, 3.1, -136.1, ROOF + 4.2, 180.0, -0.06, 'lakeRoof');
    B.box(3.6, 2.4, 3.6, -130.6, ROOF, 163.6, 0.5, 'mech');                                          // NW roof structure
    B.box(3.6, 0.7, 9.5, -137.0, ROOF, 192.0, -0.06, 'lakeAC');                                      // pale skylight / roof hatch strip
    B.roofUnits([[-124.0, 170.5, 1.6, 1.2, 1.0, 0.4], [-110.0, 172.0, 1.2, 1.2, 0.8, 0.4], [-133.0, 198.0, 1.4, 1.0, 0.9, 0], [-123.0, 188.0, 1.0, 1.0, 0.7, 0]], ROOF, 'mech');
  }
  ctx.colliders.addPolygon(fp.p, 0, PARAPET);
  // Blender model (assets/blender/westvillage/lake-hall.blend): the NW corner is a 4.6 m chamfered entrance bay that
  // stands slightly outside the OSM arc -> wedge collider + walkable entrance steps (3 x 0.2 m) in front of the "43" door.
  {
    const FN = [-135.68, 151.75], FW = [-139.60, 154.14];
    ctx.colliders.addPolygon([[-134.2, 152.4], FN, FW, [-139.7, 155.8], [-137.6, 154.6]], 0, PARAPET);
    const tx = (FW[0] - FN[0]) / 4.6, tz = (FW[1] - FN[1]) / 4.6, nx = -tz, nz = tx, um = 2.3;
    const P = (u, o) => [FN[0] + tx * u + nx * o, FN[1] + tz * u + nz * o];
    ctx.walkable.addFn([P(um - 1, 0), P(um + 1, 0), P(um + 1, 0.9), P(um - 1, 0.9)], (x, z) => {
      const o = (x - FN[0]) * nx + (z - FN[1]) * nz; return 0.15 + 0.2 * Math.min(3, Math.max(1, Math.ceil((0.9 - o) / 0.3)));
    });
  }

  // ---------------------------------------------------------------- flush
  const wm = addMerged(ctx.scene, [W.geo()], atlas.mat, { name: 'lake:windows', castShadow: false, receiveShadow: true });
  ctx.time.onChange((t) => { atlas.mat.emissiveIntensity = 0.0 + 1.1 * t.night; });
  const r = B.flush();
  const tris = r.tris + (wm ? wm.geometry.attributes.position.count / 3 : 0);
  K.label({ name: 'Lake Hall', zh: '莱克楼', poly: fp.p, teleport: { x: -147.0, z: 141.0, yaw: 218 } });
  console.log('[b/westvillage/lake-hall]', 'draw calls', r.drawCalls + (wm ? 1 : 0), '(B', r.drawCalls, '+ windows 1)', 'tris', Math.round(tris), entr ? '' : '');
}
