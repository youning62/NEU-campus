#!/usr/bin/env node
// Geometry gate for the materials / lighting pass (see .agent/mat/BRIEF.md, "THE FREEZE").
//
//   flock <game.lock> node .agent/mat/geomgate.mjs --baseline   # record .agent/mat/geom-baseline.json from the worktree
//   flock <game.lock> node .agent/mat/geomgate.mjs --check      # compare the worktree against it; exit 1 on FAIL
//
// Options: --build=<dir>   build dir used for the runtime capture (default .agent/mat/b); it is REBUILT from the
//                          worktree first (node tools/build.mjs --out=<dir>) unless --nobuild
//          --noruntime     skip the headless runtime capture (static GLB + JSON checks only; weaker, says so)
//          --strict        a GLB whose positions moved by <= 1 mm (re-quantisation jitter) fails too
//          --baseline-file=<f>  other baseline path; --json=<f> also write the check result as JSON
//          --runs=<n>      baseline only: runtime captures to take (default 2) to find non-deterministic entries
//
// What is signed
//  1. Every GLB under assets/glb/**: per mesh primitive (node path + primitive index) the vertex count, triangle
//     count, world-space bbox, a hash of the SET of 1 mm-quantised world positions and a hash of the MULTISET of
//     triangles (each = its 3 quantised corners, order-free). Per file the same aggregated over all primitives.
//     Attribute hashes (NORMAL, TANGENT, TEXCOORD_n, COLOR_n) are kept for information only.
//     Allowed: attribute-only changes (uv/normal/tangent/colour), material changes, a different primitive split
//     with an identical file-level triangle multiset, extra vertices from new UV seams (vertex count is info only).
//  2. Every JSON under src/ (plans, _site*/ files, court-*.json, layouts, osm.json): sha1 of the bytes.
//  3. Runtime (headless chromium, the real game build): every ctx.colliders.addPolygon / addPolyline (addBox and
//     addCircle go through addPolygon), ctx.walkable.addFlat / addFn / addPit (functions sampled on a grid over
//     their bbox) and ctx.pits.add call, per module, rounded to 1 mm; and every mesh / line / points object in the
//     finished scene (except life NPCs, weather particles, sky): world-space signature like (1), per module.
//     This covers JS-built geometry (facadeKit, terrain, paving, props, trees) as well as GLBs as placed.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync, execSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
process.chdir(ROOT);
const argv = process.argv.slice(2);
const flag = (k) => argv.includes(`--${k}`);
const opt = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const MODE = flag('baseline') ? 'baseline' : flag('check') ? 'check' : null;
if (!MODE) { console.log('usage: node .agent/mat/geomgate.mjs --baseline | --check [--build=dir] [--nobuild] [--noruntime] [--strict]'); process.exit(2); }
const BASE_FILE = path.resolve(opt('baseline-file', path.join(HERE, 'geom-baseline.json')));
const BUILD = path.resolve(opt('build', path.join(HERE, 'b')));
const RUNTIME = !flag('noruntime');
const Q = 1000; // 1 mm

// ---------------------------------------------------------------------------------------------------------------
// hashing helpers (identical code is shipped into the page for the runtime capture)
const HASHLIB = String.raw`
function vkey(x, y, z) { // 1 mm quantised position -> 53-bit double
  const a = Math.round(x * 1000), b = Math.round(y * 1000), c = Math.round(z * 1000);
  let h1 = 0x811c9dc5 ^ a; h1 = Math.imul(h1, 0x01000193) ^ b; h1 = Math.imul(h1, 0x01000193) ^ c; h1 = Math.imul(h1 ^ (h1 >>> 15), 0x2c1b3c6d); h1 ^= h1 >>> 13;
  let h2 = 0x9747b28c ^ c; h2 = Math.imul(h2, 0x5bd1e995) ^ a; h2 = Math.imul(h2, 0x5bd1e995) ^ b; h2 = Math.imul(h2 ^ (h2 >>> 13), 0x297a2d39); h2 ^= h2 >>> 16;
  return (h1 >>> 0) * 2097152 + ((h2 >>> 0) & 0x1fffff);
}
function fold(arr) { // order-dependent 64-bit hash of a Float64Array (sort first for set semantics) -> hex
  const u = new Uint32Array(arr.buffer, arr.byteOffset, arr.length * 2);
  let h1 = 0x12345678 ^ arr.length, h2 = 0x9abcdef0;
  for (let i = 0; i < u.length; i++) { h1 = Math.imul(h1 ^ u[i], 0xcc9e2d51); h1 = (h1 << 13) | (h1 >>> 19); h2 = Math.imul(h2 + u[i], 0x1b873593) ^ h1; h2 = (h2 << 17) | (h2 >>> 15); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b); h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35);
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
function uniqSorted(f) { f.sort(); let n = 0; for (let i = 0; i < f.length; i++) if (i === 0 || f[i] !== f[i - 1]) f[n++] = f[i]; return f.subarray(0, n); }
function triKey(a, b, c) { // order-free triangle key from 3 vertex keys
  if (a > b) { const t = a; a = b; b = t; } if (b > c) { const t = b; b = c; c = t; } if (a > b) { const t = a; a = b; b = t; }
  const f = new Float64Array([a, b, c]); const u = new Uint32Array(f.buffer);
  let h1 = 0x2f0e1d5a, h2 = 0x7b3c91e4; for (let i = 0; i < 6; i++) { h1 = Math.imul(h1 ^ u[i], 0x85ebca6b); h1 ^= h1 >>> 13; h2 = Math.imul(h2 + u[i], 0xc2b2ae35); h2 ^= h2 >>> 16; }
  return (h1 >>> 0) * 2097152 + ((h2 >>> 0) & 0x1fffff);
}
// sign world positions P (Float32/64Array xyz) + index array I (or null): {v, t, bb, pos, tri, keys, tkeys}
function signGeom(P, I, keep) {
  const n = P.length / 3, K = new Float64Array(n);
  const bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    K[i] = vkey(x, y, z);
    if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z;
    if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z;
  }
  const nt = I ? Math.floor(I.length / 3) : Math.floor(n / 3), T = new Float64Array(nt);
  for (let t = 0; t < nt; t++) T[t] = I ? triKey(K[I[t * 3]], K[I[t * 3 + 1]], K[I[t * 3 + 2]]) : triKey(K[t * 3], K[t * 3 + 1], K[t * 3 + 2]);
  T.sort();
  const U = uniqSorted(K.slice());
  const r = { v: n, t: nt, bb: n ? bb.map((q) => Math.round(q * 1000) / 1000) : null, pos: fold(U), tri: fold(T) };
  if (keep) { r.keys = U; r.tkeys = T; }
  return r;
}
`;
const { vkey, fold, uniqSorted, triKey, signGeom } = new Function(HASHLIB + '; return { vkey, fold, uniqSorted, triKey, signGeom };')();
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');

// ---------------------------------------------------------------------------------------------------------------
// 1. GLB reader (own minimal glTF accessor reader: meshopt + quantisation, no textures needed)
const require = createRequire(import.meta.url);
const { MeshoptDecoder } = await import(path.join(ROOT, 'node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'));
const THREE = await import(path.join(ROOT, 'node_modules/three/build/three.module.js'));
await MeshoptDecoder.ready;
const CT = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 65535], 5125: [Uint32Array, 0], 5126: [Float32Array, 0] };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function parseGLB(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  let off = 12, json = null; const bins = [];
  while (off < buf.length) {
    const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
    const chunk = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString('utf8')); else if (type === 0x004e4942) bins.push(chunk);
    off += 8 + len;
  }
  return { json, bin: bins[0] };
}

function glbGeometry(buf, keep = false) {
  const { json: j, bin } = parseGLB(buf);
  const views = new Map();
  const viewBytes = (vi) => {
    if (views.has(vi)) return views.get(vi);
    const bv = j.bufferViews[vi], mo = bv.extensions && bv.extensions.EXT_meshopt_compression;
    let out;
    if (mo) {
      const src = bin.subarray(mo.byteOffset || 0, (mo.byteOffset || 0) + mo.byteLength);
      out = new Uint8Array(mo.count * mo.byteStride);
      MeshoptDecoder.decodeGltfBuffer(out, mo.count, mo.byteStride, new Uint8Array(src), mo.mode, mo.filter);
      out = { u8: out, stride: mo.byteStride };
    } else {
      if (bv.buffer !== 0) throw new Error('external buffer');
      out = { u8: new Uint8Array(bin.buffer, bin.byteOffset + (bv.byteOffset || 0), bv.byteLength), stride: bv.byteStride || 0 };
    }
    views.set(vi, out); return out;
  };
  const read = (ai) => { // -> Float64Array (dequantised) of count * nc
    const a = j.accessors[ai], nc = NC[a.type], [Arr, norm] = CT[a.componentType];
    const out = new Float64Array(a.count * nc);
    if (a.bufferView === undefined) return out;
    const v = viewBytes(a.bufferView), es = Arr.BYTES_PER_ELEMENT, stride = v.stride || es * nc;
    const dv = new DataView(v.u8.buffer, v.u8.byteOffset, v.u8.byteLength);
    const get = { 5120: (o) => dv.getInt8(o), 5121: (o) => dv.getUint8(o), 5122: (o) => dv.getInt16(o, true), 5123: (o) => dv.getUint16(o, true), 5125: (o) => dv.getUint32(o, true), 5126: (o) => dv.getFloat32(o, true) }[a.componentType];
    for (let i = 0; i < a.count; i++) for (let c = 0; c < nc; c++) {
      let x = get((a.byteOffset || 0) + i * stride + c * es);
      if (a.normalized && norm) x = Math.max(x / norm, -1);
      out[i * nc + c] = x;
    }
    if (a.sparse) throw new Error('sparse accessor unsupported');
    return out;
  };
  // world matrices of mesh nodes
  const prims = {}, M = THREE.Matrix4;
  const names = new Map();
  const visit = (ni, parent, pth) => {
    const n = j.nodes[ni], m = new M();
    if (n.matrix) m.fromArray(n.matrix);
    else m.compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1])));
    const w = parent.clone().multiply(m);
    let p = pth + '/' + (n.name || `node${ni}`);
    const c = (names.get(p) || 0) + 1; names.set(p, c); if (c > 1) p += `~${c}`;
    if (n.mesh !== undefined) {
      const mesh = j.meshes[n.mesh];
      mesh.primitives.forEach((pr, k) => {
        if (pr.mode !== undefined && pr.mode !== 4) throw new Error('non-triangle primitive');
        const P = read(pr.attributes.POSITION), e = w.elements, W = new Float64Array(P.length);
        for (let i = 0; i < P.length; i += 3) {
          const x = P[i], y = P[i + 1], z = P[i + 2];
          W[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; W[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; W[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        }
        const I = pr.indices !== undefined ? read(pr.indices) : null;
        const s = signGeom(W, I, keep);
        s.attr = {};
        for (const an of Object.keys(pr.attributes).sort()) if (an !== 'POSITION') s.attr[an] = fold(new Float64Array(read(pr.attributes[an])));
        s.mat = pr.material !== undefined ? (j.materials[pr.material].name || `#${pr.material}`) : null;
        if (keep) s.world = W;
        prims[`${p}#${k}`] = s;
      });
    }
    for (const ci of n.children || []) visit(ci, w, p);
  };
  const sc = j.scenes[j.scene || 0];
  for (const ni of sc.nodes) visit(ni, new M(), '');
  // file aggregate
  let tris = [], keys = [];
  const bb = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  let nt = 0, nv = 0;
  for (const s of Object.values(prims)) {
    nt += s.t; nv += s.v;
    if (s.bb) for (let i = 0; i < 3; i++) { bb[i] = Math.min(bb[i], s.bb[i]); bb[i + 3] = Math.max(bb[i + 3], s.bb[i + 3]); }
  }
  return { prims, nt, nv, bb: nt ? bb : null };
}

// file-level aggregate needs all triangle keys: recompute with keep=true (cheap enough)
function signGLB(file) {
  const buf = fs.readFileSync(file);
  const g = glbGeometry(buf, true);
  const T = [], K = [];
  for (const s of Object.values(g.prims)) { T.push(s.tkeys); K.push(s.keys); }
  const cat = (arrs) => { const n = arrs.reduce((a, b) => a + b.length, 0), o = new Float64Array(n); let i = 0; for (const a of arrs) { o.set(a, i); i += a.length; } return o; };
  const allT = cat(T).sort(), allK = uniqSorted(cat(K));
  const prims = {};
  for (const [k, s] of Object.entries(g.prims)) prims[k] = { v: s.v, t: s.t, bb: s.bb, pos: s.pos, tri: s.tri, attr: s.attr, mat: s.mat };
  return { sha1: sha1(buf), v: g.nv, t: g.nt, bb: g.bb && g.bb.map((q) => Math.round(q * 1000) / 1000), pos: fold(allK), tri: fold(allT), prims };
}

// world vertices of a whole GLB (for the tolerance comparison against the git baseline)
function glbPoints(buf) {
  const g = glbGeometry(buf, true); const out = [];
  for (const s of Object.values(g.prims)) out.push(s.world);
  const n = out.reduce((a, b) => a + b.length, 0), P = new Float64Array(n); let i = 0; for (const a of out) { P.set(a, i); i += a.length; }
  return { P, t: g.nt };
}
function maxNearest(A, B) { // max over A of distance to nearest point of B (grid hash, 5 cm cells)
  const C = 0.05, grid = new Map(), k = (x, y, z) => `${x},${y},${z}`;
  for (let i = 0; i < B.length; i += 3) { const kk = k(Math.floor(B[i] / C), Math.floor(B[i + 1] / C), Math.floor(B[i + 2] / C)); let a = grid.get(kk); if (!a) grid.set(kk, (a = [])); a.push(i); }
  let worst = 0;
  for (let i = 0; i < A.length; i += 3) {
    const cx = Math.floor(A[i] / C), cy = Math.floor(A[i + 1] / C), cz = Math.floor(A[i + 2] / C);
    let best = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const a = grid.get(k(cx + dx, cy + dy, cz + dz)); if (!a) continue;
      for (const j of a) { const d = Math.hypot(A[i] - B[j], A[i + 1] - B[j + 1], A[i + 2] - B[j + 2]); if (d < best) best = d; }
    }
    if (best > worst) worst = best;
    if (worst > C) return Infinity;
  }
  return worst;
}

function walk(dir, test, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, test, out); else if (test(p)) out.push(p);
  }
  return out.sort();
}

function staticSign() {
  const glbs = {}, jsons = {};
  const files = walk('assets/glb', (p) => p.endsWith('.glb'));
  for (const f of files) {
    try { glbs[f] = signGLB(f); } catch (e) { glbs[f] = { error: String(e.message || e), sha1: sha1(fs.readFileSync(f)) }; }
  }
  for (const f of walk('src', (p) => p.endsWith('.json'))) jsons[f] = sha1(fs.readFileSync(f));
  return { glbs, jsons };
}

// ---------------------------------------------------------------------------------------------------------------
// 3. runtime capture (the real build in headless chromium)
const PAGE_HOOK = String.raw`(() => {
  ${HASHLIB}
  const R = window.__geomgate = { rec: {}, n: 0 };
  const cur = () => { const s = document.getElementById('loading-status'); const t = s ? s.textContent : ''; const m = /^Building (.*?)…$/.exec(t); return m ? m[1] : (window.__ready ? 'late' : 'pre:' + t); };
  const r3 = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
  const pts = (p) => (p || []).map((q) => Array.isArray(q) ? q.map(r3).join(',') : (q && q.x !== undefined ? [q.x, q.y].map(r3).join(',') : String(q))).join(' ');
  const push = (s) => { const m = cur(); (R.rec[m] || (R.rec[m] = [])).push(s); R.n++; };
  const bbox = (poly) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of poly) { const x = Array.isArray(q) ? q[0] : q.x, z = Array.isArray(q) ? q[1] : q.y; a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
  const sample = (poly, fn) => { // fn(x,z) on a <= 12 x 12 grid over the bbox
    try { const [a, b, c, d] = bbox(poly), N = 12, o = [];
      for (let i = 0; i <= N; i++) for (let k = 0; k <= N; k++) { const x = a + (c - a) * i / N, z = b + (d - b) * k / N; let y; try { y = fn(x, z); } catch (e) { y = 'E'; } o.push(typeof y === 'number' && isFinite(y) ? r3(y) : String(y)); }
      return o.join(','); } catch (e) { return 'sampleErr'; }
  };
  const wrap = (obj, name, fmt) => { const f = obj[name]; obj[name] = function (...a) { try { push(fmt(...a)); } catch (e) { push(name + ':fmtErr'); } return f.apply(this, a); }; };
  let ctx0;
  Object.defineProperty(window, '__ctx', { configurable: true, get: () => ctx0, set: (ctx) => {
    ctx0 = ctx;
    wrap(ctx.colliders, 'addPolygon', (p, y0 = 0, y1 = 100) => 'C ' + r3(y0) + ' ' + r3(y1) + ' ' + pts(p));
    wrap(ctx.colliders, 'addPolyline', (p, y0 = 0, y1 = 2) => 'L ' + r3(y0) + ' ' + r3(y1) + ' ' + pts(p));
    wrap(ctx.walkable, 'addFlat', (p, y) => 'F ' + r3(y) + ' ' + pts(p));
    wrap(ctx.walkable, 'addFn', (p, fn) => 'N ' + pts(p) + ' | ' + sample(p, fn));
    wrap(ctx.walkable, 'addPit', (p, y) => 'P ' + (typeof y === 'function' ? sample(p, y) : r3(y)) + ' ' + pts(p));
    wrap(ctx.pits, 'add', (p, o) => 'O ' + r3((o && o.y) ?? 0.005) + ' ' + pts(p));
  } });
  window.__geomgateScene = () => {
    const ctx = ctx0, THREE = ctx.THREE; ctx.scene.updateMatrixWorld(true);
    const mods = {}, v = new THREE.Vector3(), m4 = new THREE.Matrix4();
    const modOf = (o) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.module) return p.userData.module; return '(none)'; };
    ctx.scene.traverse((o) => {
      if (!(o.isMesh || o.isLine || o.isPoints) || !o.geometry || !o.geometry.attributes.position) return;
      const mod = modOf(o);
      if (mod === 'life' || mod === 'weather' || o === ctx.sky || o.isSkinnedMesh || (o.parent && o.parent.name === 'pits' && o.userData.pit)) return;
      const g = o.geometry, pa = g.attributes.position, n = pa.count;
      let sig;
      if (o.isInstancedMesh) {
        const L = new Float64Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(pa, i); L[i * 3] = v.x; L[i * 3 + 1] = v.y; L[i * 3 + 2] = v.z; }
        const s = signGeom(L, g.index ? g.index.array : null);
        const M = new Float64Array(o.count); const e = new Float64Array(16);
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); const el = m4.elements;
          let h = vkey(el[12], el[13], el[14]); h = triKey(h, vkey(el[0] * 10, el[1] * 10, el[2] * 10), vkey(el[4] * 10 + el[8], el[5] * 10 + el[9], el[6] * 10 + el[10])); M[i] = h; }
        M.sort();
        sig = 'I ' + s.v + ' ' + s.t + ' ' + s.pos + ' ' + s.tri + ' x' + o.count + ' ' + fold(M);
      } else {
        const W = new Float64Array(n * 3); const e = o.matrixWorld.elements;
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(pa, i); W[i * 3] = e[0] * v.x + e[4] * v.y + e[8] * v.z + e[12]; W[i * 3 + 1] = e[1] * v.x + e[5] * v.y + e[9] * v.z + e[13]; W[i * 3 + 2] = e[2] * v.x + e[6] * v.y + e[10] * v.z + e[14]; }
        const idx = o.isMesh ? (g.index ? g.index.array : null) : new Uint32Array(0);
        const s = signGeom(W, idx);
        sig = (o.isMesh ? 'M ' : o.isLine ? 'L ' : 'P ') + s.v + ' ' + s.t + ' ' + s.pos + ' ' + s.tri + ' ' + (s.bb ? s.bb.join(',') : '-');
      }
      (mods[mod] || (mods[mod] = [])).push(sig);
    });
    return mods;
  };
})();`;

async function runtimeCapture() {
  if (!flag('nobuild')) execFileSync(process.execPath, ['tools/build.mjs', `--out=${BUILD}`], { stdio: ['ignore', 'ignore', 'inherit'] });
  const { chromium } = createRequire(path.join(ROOT, 'tools/shot.mjs'))('playwright');
  // share tools/shot.mjs' browser semaphore
  const SLOTS = +(process.env.SHOT_SLOTS || 2), LOCKDIR = '/tmp/neu-shot-slots'; fs.mkdirSync(LOCKDIR, { recursive: true });
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  let slot = null;
  while (slot === null) {
    for (let i = 0; i < SLOTS && slot === null; i++) {
      const f = `${LOCKDIR}/slot${i}`;
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; }
      catch { try { const pid = +fs.readFileSync(f, 'utf8'); if (!alive(pid) || Date.now() - fs.statSync(f).mtimeMs > 15 * 60e3) fs.rmSync(f, { force: true }); } catch {} }
    }
    if (slot === null) await new Promise((r) => setTimeout(r, 2500));
  }
  const release = () => { try { if (+fs.readFileSync(slot, 'utf8') === process.pid) fs.rmSync(slot, { force: true }); } catch {} };
  process.on('exit', release);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.addInitScript(PAGE_HOOK);
    const url = 'file://' + path.join(BUILD, 'dev.html') + '?cam=60,1.7,60,0,0&t=12&nohud=1&season=summer&weather=0&quality=high';
    await page.goto(url, { timeout: 400000 });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 400000 });
    const res = await page.evaluate(() => {
      const rec = window.__geomgate.rec, scene = window.__geomgateScene();
      return { rec, scene, n: window.__geomgate.n };
    });
    if (res.n === 0) throw new Error('runtime hook captured nothing (window.__ctx hook failed?)');
    res.errors = errs;
    return res;
  } finally { await browser.close(); release(); }
}

function summariseRuntime(res) {
  const reg = {}, scene = {};
  for (const [m, a] of Object.entries(res.rec)) { const s = a.slice().sort(); reg[m] = { n: s.length, h: sha1(s.join('\n')) }; }
  for (const [m, a] of Object.entries(res.scene)) { const s = a.slice().sort(); scene[m] = { n: s.length, h: sha1(s.join('\n')) }; }
  return { reg, scene };
}

// ---------------------------------------------------------------------------------------------------------------
const gitHead = () => { try { return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim(); } catch { return '?'; } };
const gitDirty = () => { try { return execSync('git status --porcelain --untracked-files=no', { encoding: 'utf8' }).trim(); } catch { return '?'; } };
const DETAIL_FILE = BASE_FILE.replace(/\.json$/, '.runtime-detail.json');

if (MODE === 'baseline') {
  const dirty = gitDirty();
  if (dirty) console.log('WARNING: tracked files differ from HEAD; the baseline is taken from the worktree as it is:\n' + dirty);
  const t0 = Date.now();
  const S = staticSign();
  console.log(`static: ${Object.keys(S.glbs).length} GLBs, ${Object.keys(S.jsons).length} JSONs (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  const base = { created: new Date().toISOString(), head: gitHead(), dirty: !!dirty, ...S, runtime: null };
  if (RUNTIME) {
    const runs = +opt('runs', 2), caps = [];
    for (let i = 0; i < runs; i++) { const t1 = Date.now(); caps.push(await runtimeCapture()); console.log(`runtime capture ${i + 1}/${runs}: ${caps[i].n} registrations (${((Date.now() - t1) / 1000).toFixed(0)} s)`); }
    const sums = caps.map(summariseRuntime), first = sums[0], unstable = { reg: [], scene: [] };
    for (const kind of ['reg', 'scene']) for (const m of new Set(sums.flatMap((s) => Object.keys(s[kind])))) {
      if (sums.some((s) => !s[kind][m] || s[kind][m].h !== (first[kind][m] || {}).h)) unstable[kind].push(m);
    }
    base.runtime = { ...first, unstable, url: 'season=summer&weather=0&quality=high&t=12' };
    fs.writeFileSync(DETAIL_FILE, JSON.stringify({ rec: caps[0].rec, scene: caps[0].scene }));
    console.log(`runtime: ${Object.keys(first.reg).length} modules with registrations, ${Object.keys(first.scene).length} modules with scene geometry; unstable: reg [${unstable.reg.join(', ')}] scene [${unstable.scene.join(', ')}]`);
  } else console.log('runtime capture SKIPPED (--noruntime): colliders / walkable / pits / JS geometry are NOT covered');
  fs.writeFileSync(BASE_FILE, JSON.stringify(base, null, 1));
  console.log('baseline ->', path.relative(ROOT, BASE_FILE));
  process.exit(0);
}

// ---- check
if (!fs.existsSync(BASE_FILE)) { console.log('no baseline:', BASE_FILE); process.exit(2); }
const base = JSON.parse(fs.readFileSync(BASE_FILE, 'utf8'));
const fails = [], allowed = [], notes = [];
const S = staticSign();
const ATTRNAME = (a) => a.replace(/_\d+$/, '').toLowerCase();

for (const f of new Set([...Object.keys(base.glbs), ...Object.keys(S.glbs)])) {
  const a = base.glbs[f], b = S.glbs[f];
  if (!a) { fails.push(`GLB added: ${f}`); continue; }
  if (!b) { fails.push(`GLB removed: ${f}`); continue; }
  if (a.sha1 === b.sha1) continue;
  if (a.error || b.error) { fails.push(`GLB unreadable: ${f} (${a.error || b.error})`); continue; }
  const geomSame = a.tri === b.tri && a.pos === b.pos && a.t === b.t;
  if (geomSame) {
    const what = new Set(); let split = false;
    const ka = Object.keys(a.prims), kb = Object.keys(b.prims);
    if (ka.join() !== kb.join() || ka.some((k) => a.prims[k].tri !== (b.prims[k] || {}).tri)) split = true;
    for (const k of ka) if (b.prims[k]) {
      const pa = a.prims[k], pb = b.prims[k];
      for (const an of new Set([...Object.keys(pa.attr), ...Object.keys(pb.attr)])) if (pa.attr[an] !== pb.attr[an]) what.add(ATTRNAME(an));
      if (pa.mat !== pb.mat) what.add('material');
      if (pa.v !== pb.v) what.add('vertex split (seams)');
    }
    if (split) what.add('primitive split / node names (file-level triangles identical)');
    allowed.push(`GLB ${f}: geometry identical; changed: ${[...what].join(', ') || 'non-geometry bytes (materials / textures / extras)'}`);
    continue;
  }
  // geometry differs: per-primitive diagnosis + tolerance test against the git baseline blob
  const diffs = [];
  for (const k of new Set([...Object.keys(a.prims), ...Object.keys(b.prims)])) {
    const pa = a.prims[k], pb = b.prims[k];
    if (!pa) diffs.push(`+${k} (${pb.t} tris)`); else if (!pb) diffs.push(`-${k} (${pa.t} tris)`);
    else if (pa.tri !== pb.tri || pa.pos !== pb.pos) diffs.push(`~${k} tris ${pa.t}->${pb.t} bb ${JSON.stringify(pa.bb)}->${JSON.stringify(pb.bb)}`);
  }
  let tol = null;
  if (a.t === b.t) {
    try {
      const old = execFileSync('git', ['show', `${base.head}:${f}`], { maxBuffer: 1 << 30 });
      if (sha1(old) === a.sha1) {
        const A = glbPoints(old), B = glbPoints(fs.readFileSync(f));
        tol = Math.max(maxNearest(A.P, B.P), maxNearest(B.P, A.P));
      }
    } catch { /* no git blob */ }
  }
  const msg = `GLB ${f}: GEOMETRY CHANGED (tris ${a.t}->${b.t}, bbox ${JSON.stringify(a.bb)}->${JSON.stringify(b.bb)}${tol !== null ? `, max vertex move ${isFinite(tol) ? (tol * 1000).toFixed(2) + ' mm' : '> 5 cm'}` : ''})\n      ` + diffs.slice(0, 12).join('\n      ') + (diffs.length > 12 ? `\n      … ${diffs.length - 12} more` : '');
  if (tol !== null && tol <= 0.001 && !flag('strict')) allowed.push(msg.replace('GEOMETRY CHANGED', 'TOLERANCE (<= 1 mm re-quantisation jitter, same triangle count)'));
  else fails.push(msg);
}
for (const f of new Set([...Object.keys(base.jsons), ...Object.keys(S.jsons)])) {
  if (base.jsons[f] !== S.jsons[f]) fails.push(`JSON ${!base.jsons[f] ? 'added' : !S.jsons[f] ? 'removed' : 'changed'}: ${f}`);
}

if (RUNTIME && base.runtime) {
  const cap = await runtimeCapture(), now = summariseRuntime(cap), B = base.runtime;
  let detail = null; try { detail = JSON.parse(fs.readFileSync(DETAIL_FILE, 'utf8')); } catch {}
  const diffList = (oldA, newA) => { const o = new Map(); for (const s of oldA || []) o.set(s, (o.get(s) || 0) + 1); const add = [];
    for (const s of newA || []) { const c = o.get(s) || 0; if (c) o.set(s, c - 1); else add.push(s); }
    const rem = []; for (const [s, c] of o) for (let i = 0; i < c; i++) rem.push(s); return { add, rem }; };
  for (const [kind, label, src] of [['reg', 'colliders/walkable/pits', 'rec'], ['scene', 'scene geometry', 'scene']]) {
    for (const m of new Set([...Object.keys(B[kind]), ...Object.keys(now[kind])])) {
      const x = B[kind][m], y = now[kind][m];
      if (x && y && x.h === y.h) continue;
      const unstable = B.unstable[kind].includes(m);
      let d = '';
      if (detail) { const { add, rem } = diffList(detail[src][m], cap[src][m]); d = ` (+${add.length} / -${rem.length})` + [...rem.slice(0, 3).map((s) => '\n      - ' + s.slice(0, 160)), ...add.slice(0, 3).map((s) => '\n      + ' + s.slice(0, 160))].join(''); }
      const msg = `runtime ${label} [${m}]: ${x ? x.n : 0} -> ${y ? y.n : 0} entries${d}`;
      if (unstable) notes.push(msg + '  (module marked non-deterministic in baseline; not gated)');
      else fails.push(msg);
    }
  }
  if (cap.errors.length) notes.push(`page errors during capture: ${cap.errors.slice(0, 5).join(' | ')}`);
} else if (!RUNTIME) notes.push('runtime capture SKIPPED (--noruntime): colliders / walkable / pits / JS-built geometry NOT checked');
else notes.push('baseline has no runtime section: colliders / walkable / pits / JS-built geometry NOT checked');

const out = [];
out.push(`geomgate --check  ${new Date().toISOString()}  worktree HEAD ${gitHead()}  baseline ${base.head} (${base.created})`);
out.push(`checked ${Object.keys(S.glbs).length} GLBs, ${Object.keys(S.jsons).length} JSONs${RUNTIME && base.runtime ? `, runtime: ${Object.keys(base.runtime.reg).length} registration modules, ${Object.keys(base.runtime.scene).length} scene modules` : ''}`);
for (const s of allowed) out.push('  ALLOWED  ' + s);
for (const s of notes) out.push('  NOTE     ' + s);
for (const s of fails) out.push('  FAIL     ' + s);
out.push(fails.length ? `RESULT: FAIL (${fails.length} geometry differences)` : `RESULT: PASS (${allowed.length} appearance-only changes)`);
console.log(out.join('\n'));
if (opt('json')) fs.writeFileSync(opt('json'), JSON.stringify({ fails, allowed, notes }, null, 1));
process.exit(fails.length ? 1 : 0);
