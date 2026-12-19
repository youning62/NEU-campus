// ground sub-module 'roads-markings' (owner: roads-markings agent; brief research/dispatch/streetscape/roads-markings.md).
// Called from ground.js after all flat layers + curbs are built. Replaces the legacy plan.js paint ('white', 'yellow'):
// lane lines, double yellow, crosswalks (continental / ladder / Huntington red stamped), stop bars, Huntington bus/bike
// lanes (red blocks, BUS ONLY / BIKE ONLY lettering, bike symbols, MFA dashed red blocks), Forsyth bike lanes, Columbus
// green cycle track, curb-ramp aprons with tactile pads, Speare Place hatch. Parking stalls + pitch lines re-emitted here.
// Meshes (one per material): white, yellow, colour paint (red/green, vertex colours), ramps+tactile (vertex colours).
import * as THREE from 'three';
import { planMarkings } from './plan2d.js';
import { splitTris } from '../geom2d.js';

export const disablesLegacy = ['white', 'yellow'];

class Buf {
  constructor(vc = false) { this.pos = []; this.uv = []; this.col = vc ? [] : null; }
  flat(ex, y, c = null, uvs = 1) {
    const outer = ex.outer.map(([x, z]) => new THREE.Vector2(x, z));
    if (outer.length < 3) return;
    if (THREE.ShapeUtils.isClockWise(outer)) outer.reverse();
    const holes = (ex.holes || []).filter((h) => h.length >= 3).map((h) => {
      const v = h.map(([x, z]) => new THREE.Vector2(x, z));
      if (!THREE.ShapeUtils.isClockWise(v)) v.reverse();
      return v;
    });
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(outer, holes); } catch (e) { return; }
    const all = outer.concat(...holes);
    for (const t of tris) for (const i of [t[0], t[2], t[1]]) {
      const p = all[i];
      this.pos.push(p.x, y, p.y); this.uv.push(p.x * uvs, -p.y * uvs);
      if (this.col) this.col.push(c[0], c[1], c[2]);
    }
  }
  /** quad q (4 corners, any winding) with explicit uvs per corner */
  quad(q, y, uvq, c) {
    let Q = q, U = uvq;
    const cr = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[0][0]);
    if (cr > 0) { Q = [Q[0], Q[3], Q[2], Q[1]]; U = [U[0], U[3], U[2], U[1]]; } // counter-clockwise seen from +y
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(Q[i][0], y, Q[i][1]); this.uv.push(U[i][0], U[i][1]);
      if (this.col) this.col.push(c[0], c[1], c[2]);
    }
  }
  /** one mesh per ~250 m tile (frustum culling; research/perf/audit.md item C) */
  meshes(mat, name) {
    if (!this.pos.length) return [];
    const arrs = { position: this.pos, uv: this.uv }, sz = { position: 3, uv: 2 };
    if (this.col) { arrs.color = this.col; sz.color = 3; }
    return splitTris(arrs, sz).map((t) => {
      const b = new Buf(!!this.col); b.pos = t.position; b.uv = t.uv; if (this.col) b.col = t.color;
      return b.mesh(mat, name);
    });
  }
  mesh(mat, name) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    const n = new Float32Array(this.pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.name = name; m.matrixAutoUpdate = false; m.updateMatrix();
    return m;
  }
}

const srgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

/** tactile atlas: left half = truncated-dome pad (1 tile = 0.6 x 0.6 m... stretched per pad), right half = broom concrete */
function rampTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S / 2, S);
  const n = 4, step = (S / 2) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 20; j++) {
    const x = step * (i + 0.5), y = (S / 20) * (j + 0.5);
    const gr = g.createRadialGradient(x - 2, y - 2, 1, x, y, step * 0.3);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#8a8a8a');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.min(step, S / 20) * 0.36, 0, Math.PI * 2); g.fill();
  }
  // broom-finish concrete
  g.fillStyle = '#d6d3cc'; g.fillRect(S / 2, 0, S / 2, S);
  for (let k = 0; k < 900; k++) { const v = 190 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.35)`; g.fillRect(S / 2 + Math.random() * S / 2, Math.random() * S, 1 + Math.random() * 6, 1); }
  g.strokeStyle = 'rgba(90,90,90,0.5)'; g.lineWidth = 2; g.strokeRect(S / 2 + 1, 1, S / 2 - 2, S - 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** @param ctx ctx  @param plan planGround() result  @param M ground materials  @param Y layer heights */
export async function build(ctx, plan, M, Y) {
  const t0 = performance.now();
  const mk = planMarkings(ctx.data, plan);
  const scene = ctx.scene;
  const off = (m, f) => { m.polygonOffset = true; m.polygonOffsetFactor = f; m.polygonOffsetUnits = f * 2; return m; };
  // white / yellow reuse the ground materials (paint texture, macro variation)
  const white = new Buf(), yellow = new Buf(), paint = new Buf(true), ramps = new Buf(true);
  const yW = Y.mark + 0.003;
  for (const ex of mk.white) white.flat(ex, yW);
  for (const ex of plan.white || []) white.flat(ex, yW);          // parking stalls
  for (const ex of plan.pitchLines || []) white.flat(ex, Y.pitch + 0.012);
  for (const ex of mk.yellow) yellow.flat(ex, yW);
  // rail crossings: paint on top of greenline's concrete panels (y 0.05)
  for (const ex of mk.whiteLift || []) white.flat(ex, 0.058);
  for (const ex of mk.yellowLift || []) yellow.flat(ex, 0.058);
  const RED = srgb('#933a31'), RED_X = srgb('#8e3a30'), GREEN = srgb('#3f8a4a');
  for (const ex of mk.red) paint.flat(ex, Y.mark - 0.002, RED);
  const RED_W = srgb('#7e443c');
  for (const ex of mk.redLane) paint.flat(ex, Y.mark - 0.002, RED_W);
  for (const ex of mk.green) paint.flat(ex, Y.sidewalk + 0.004, GREEN);
  for (const ex of mk.greenRoad || []) paint.flat(ex, Y.mark - 0.002, GREEN);
  for (const ex of mk.greenPath || []) paint.flat(ex, Y.path + 0.004, GREEN);
  const PAD_Y = srgb('#d9a21f'), PAD_R = srgb('#8c3a2c'), APRON = srgb('#ffffff');
  for (const p of mk.pads) {
    if (p.kind === 'apron') ramps.quad(p.q, Y.sidewalk + 0.003, [[0.52, 0], [0.98, 0], [0.98, 1], [0.52, 1]], APRON);
    else ramps.quad(p.q, Y.sidewalk + 0.006, [[0, 0], [0, 1], [0.48, 1], [0.48, 0]], p.red ? PAD_R : PAD_Y);
  }
  void RED_X;
  const paintMat = off(new THREE.MeshStandardMaterial({ map: M.white.map, vertexColors: true, roughness: 0.75 }), -3);
  const rampMat = off(new THREE.MeshStandardMaterial({ map: rampTexture(), vertexColors: true, roughness: 0.85 }), -3);
  const meshes = [...white.meshes(M.white, 'ground-mk-white'), ...yellow.meshes(M.yellow, 'ground-mk-yellow'),
    ...paint.meshes(paintMat, 'ground-mk-paint'), ...ramps.meshes(rampMat, 'ground-mk-ramps')].filter(Boolean);
  let tris = 0;
  for (const m of meshes) { scene.add(m); tris += m.geometry.attributes.position.count / 3; if (ctx.groundFar) ctx.groundFar.push({ m, r: 450 }); }
  M.white.polygonOffsetFactor = -5; M.white.polygonOffsetUnits = -10;
  M.yellow.polygonOffsetFactor = -5; M.yellow.polygonOffsetUnits = -10;
  console.log(`[module ground/markings] ${mk.stats.crossings} crosswalks, ${mk.pads.length / 2 | 0} ramps, ${meshes.length} meshes, ${Math.round(tris / 1000)}k tris, ${(performance.now() - t0).toFixed(0)} ms`);
}
