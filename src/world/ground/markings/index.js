// ground sub-module 'roads-markings' (owner: roads-markings agent; brief research/dispatch/streetscape/roads-markings.md).
// Called from ground.js after all flat layers + curbs are built. Replaces the legacy plan.js paint ('white', 'yellow'):
// lane lines, double yellow, crosswalks (continental / ladder / Huntington red stamped), stop bars, Huntington bus/bike
// lanes (red blocks, BUS ONLY / BIKE ONLY lettering, bike symbols, MFA dashed red blocks), Forsyth bike lanes, Columbus
// green cycle track, curb-ramp aprons with tactile pads, Speare Place hatch. Parking stalls + pitch lines re-emitted here.
// One mesh set / one material (r3 perf): all paint colours are vertex colours on the paint texture; ramps + tactile pads
// carry a per-vertex flag (mkRamp) that makes the shader sample the tactile/broom atlas instead. Tiled at TILE_M.
import * as THREE from 'three';
import { planMarkings } from './plan2d.js';
import { splitTris } from '../geom2d.js';

export const disablesLegacy = ['white', 'yellow'];

class Buf {
  constructor(vc = false) { this.pos = []; this.uv = []; this.col = vc ? [] : null; this.k = []; this.K = 0; }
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
      this.k.push(this.K);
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
      this.k.push(this.K);
    }
  }
  /** quad with its own heights (q: 4 corners [x, y, z]; a sloped curb-ramp pad), explicit uvs per corner */
  quad3(q, uvq, c) {
    let Q = q, U = uvq;
    const cr = (Q[1][0] - Q[0][0]) * (Q[2][2] - Q[0][2]) - (Q[1][2] - Q[0][2]) * (Q[2][0] - Q[0][0]);
    if (cr > 0) { Q = [Q[0], Q[3], Q[2], Q[1]]; U = [U[0], U[3], U[2], U[1]]; } // counter-clockwise seen from +y
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(Q[i][0], Q[i][1], Q[i][2]); this.uv.push(U[i][0], U[i][1]);
      if (this.col) this.col.push(c[0], c[1], c[2]);
      this.k.push(this.K);
    }
  }
  /** one mesh per ~250 m tile (frustum culling; research/perf/audit.md item C) */
  meshes(mat, name) {
    if (!this.pos.length) return [];
    const arrs = { position: this.pos, uv: this.uv, k: this.k }, sz = { position: 3, uv: 2, k: 1 };
    if (this.col) { arrs.color = this.col; sz.color = 3; }
    return splitTris(arrs, sz).map((t) => {
      const b = new Buf(!!this.col); b.pos = t.position; b.uv = t.uv; b.k = t.k; if (this.col) b.col = t.color;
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
    g.setAttribute('mkRamp', new THREE.Float32BufferAttribute(this.k, 1));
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

/** single marking material: the ground's white paint material (paint texture + macro variation) with vertex colours,
 * plus a branch that samples the ramp atlas (raw uv) where the mkRamp attribute is 1 */
function markMaterial(M, rampMap) {
  const mat = M.white.clone();
  mat.color.set(0xffffff); mat.vertexColors = true; mat.roughness = 0.72;
  mat.polygonOffset = true; mat.polygonOffsetFactor = -5; mat.polygonOffsetUnits = -10;
  const prev = M.white.onBeforeCompile, prevKey = M.white.customProgramCacheKey ? M.white.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.rampMap = { value: rampMap };
    sh.vertexShader = 'attribute float mkRamp;\nvarying float vMkRamp;\nvarying vec2 vRawUv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMkRamp = mkRamp; vRawUv = uv;');
    sh.fragmentShader = 'uniform sampler2D rampMap;\nvarying float vMkRamp;\nvarying vec2 vRawUv;\n' + sh.fragmentShader
      .replace('diffuseColor *= tA;', 'tA = mix( tA, texture2D( rampMap, vRawUv ), step( 0.5, vMkRamp ) );\n  diffuseColor *= tA;');
  };
  mat.customProgramCacheKey = () => prevKey + 'mk1';
  return mat;
}

/** @param ctx ctx  @param plan planGround() result  @param M ground materials  @param Y layer heights */
export async function build(ctx, plan, M, Y) {
  const t0 = performance.now();
  const mk = planMarkings(ctx.data, plan);
  const scene = ctx.scene;
  // one buffer, one material: white / yellow / red / green paint as vertex colours, ramps flagged into the atlas
  const all = new Buf(true);
  const WHITE = srgb('#f2f0e8'), YELLOW = srgb('#e0a82a');
  const yW = Y.mark + 0.003;
  for (const ex of mk.white) all.flat(ex, yW, WHITE);
  for (const ex of plan.white || []) all.flat(ex, yW, WHITE);          // parking stalls
  for (const ex of plan.pitchLines || []) all.flat(ex, Y.pitch + 0.012, WHITE);
  for (const ex of mk.yellow) all.flat(ex, yW, YELLOW);
  // rail crossings: paint on top of greenline's concrete panels (y 0.05)
  for (const ex of mk.whiteLift || []) all.flat(ex, 0.058, WHITE);
  for (const ex of mk.yellowLift || []) all.flat(ex, 0.058, YELLOW);
  const RED = srgb('#933a31'), RED_W = srgb('#7e443c'), GREEN = srgb('#3f8a4a');
  // colour blocks sit 4 mm under the white lettering on them (single polygon offset now, so keep a real height gap)
  for (const ex of mk.red) all.flat(ex, Y.mark - 0.001, RED);
  for (const ex of mk.redLane) all.flat(ex, Y.mark - 0.001, RED_W);
  for (const ex of mk.green) all.flat(ex, Y.sidewalk + 0.004, GREEN);
  for (const ex of mk.greenRoad || []) all.flat(ex, Y.mark - 0.001, GREEN);
  for (const ex of mk.greenPath || []) all.flat(ex, Y.path + 0.004, GREEN);
  const PAD_Y = srgb('#d9a21f'), PAD_R = srgb('#8c3a2c'), APRON = srgb('#ffffff');
  all.K = 1;
  for (const p of mk.pads) {
    if (p.kind === 'apron') all.quad(p.q, Y.sidewalk + 0.003, [[0.52, 0], [0.98, 0], [0.98, 1], [0.52, 1]], APRON);
    else all.quad(p.q, Y.sidewalk + 0.006, [[0, 0], [0, 1], [0.48, 1], [0.48, 0]], p.red ? PAD_R : PAD_Y);
  }
  // west-campus street pass (ground/region.js): pads lie on the sloped ramps, colour per street from the photos
  const PAD_C = { yellow: PAD_Y, red: PAD_R, bluegrey: srgb('#a9b4bd') };
  for (const p of (plan.region && plan.region.pads) || []) all.quad3(p.q, [[0, 0], [0, 1], [0.48, 1], [0.48, 0]], PAD_C[p.c] || PAD_Y);
  all.K = 0;
  const mat = markMaterial(M, rampTexture());
  const meshes = all.meshes(mat, 'ground-mk').filter(Boolean);
  let tris = 0;
  for (const m of meshes) { scene.add(m); tris += m.geometry.attributes.position.count / 3; if (ctx.groundFar) ctx.groundFar.push({ m, r: 450 }); }
  console.log(`[module ground/markings] ${mk.stats.crossings} crosswalks, ${mk.pads.length / 2 | 0} ramps, ${meshes.length} meshes, ${Math.round(tris / 1000)}k tris, ${(performance.now() - t0).toFixed(0)} ms`);
}
