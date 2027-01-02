#!/usr/bin/env node
// Snell guard: proves that a build changed nothing inside the Snell Library exclusion zone X and nothing outside the
// west-campus rebuild region (OUT), against a baseline recorded from commit 62e97bb. Zones, tolerances and the
// never-touch file list live in tools/gate/snell-zones.json; the baseline in tools/gate/snell-baseline.json.
//
//   flock <game.lock> node tools/gate/snellguard.mjs --record --build=<dir>     # write the baseline (2 captures)
//   flock <game.lock> node tools/gate/snellguard.mjs --check  --build=<dir> [--report=<file.json>]
//
// Exit codes (--check): 0 pass; 1 any difference inside X (or a never-touch file / Snell module changed);
//                       2 X identical but something outside the region (OUT) differs; 3 tool error (no verdict).
// Options: --report=<f.json> also write the full result as JSON (render diff images are written next to it)
//          --imgdir=<dir> where diff images go (default: next to the report, else $TMPDIR/snellguard)
//          --commit=<rev> commit the never-touch file hashes are read from (--record; default from snell-zones.json)
//          --baseline=<f> another baseline file; --runs=<n> (--record) captures with different seeds (default 2)
//          --no-render skip the render views (debug only: the baseline check then skips them too)
//          --capture-only --save-capture=<f> [--seed=<n>] only capture (browser) and save the raw data (%s = seed);
//          --from-capture=<f> (--record / --check) use saved captures instead of the browser (%s = seed)
//          --inject=<file.js> (tests of the guard itself) run a script in the page before the capture
//          --q=<a=1&b=2> extra page URL parameters appended to the guard's own (e.g. --q=perfpass=0)
//
// What is signed (in the real build, headless chromium, the game's own scene after load; details in README.md):
//  1. Surfaces: a vertical line through every sample point (X: 0.25 m grid; OUT: 1 m within 60 m of the region, 4 m
//     elsewhere; IN: 2 m, summary only) collects every triangle it passes, instances included: height (mm), material
//     (type, name, colours, texture pixels, hidden or not) and module. The surface is compared, not its triangles, so
//     a re-triangulated tile that is geometrically the same passes; a hit within 0.5 mm of a triangle edge (where
//     float rounding decides inside or outside) may appear or vanish, every other hit must have its partner.
//  2. Walkable: the game's own ctx.walkable.heightAt on the same grids (X: up to 3 levels).
//  3. Colliders: every segment registered with ctx.colliders, clipped to the zones and merged into maximal collinear
//     runs (a split wall is the same wall), compared with a 1 cm tolerance.
//  4. Instances (trees, lamps, furniture, fences, grates ...): every InstancedMesh / BatchedMesh instance, read with
//     the player standing within 28 m of it (nearest LOD): shape + material, position (mm), yaw, scale, colour.
//  5. Modules: an order-free hash of each module's world-space triangles (+ materials), per zone. Snell's own modules
//     (strictModules) must be identical; so must the X / OUT part of every module that does not reach into the region
//     (except derivedModules, whose triangles are re-made from shared ground data: their surfaces are what counts).
//  6. Render: three orthographic views of X (top-down 0.25 m/px, two 45 deg obliques), noon, summer, no weather, no
//     traffic / pedestrians, frame loop frozen, shadows / fog off; only pixels whose visible surface lies in X count;
//     a pixel whose old and new colours both appear within one pixel of it (an edge moved by one pixel) is counted
//     apart, with its own, larger limit.
//  7. Files: sha1 of every never-touch file (X) and of the accepted Ryder / rail-service-road site files (OUT).
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const argv = process.argv.slice(2);
const flag = (k) => argv.includes(`--${k}`);
const opt = (k, d) => { const a = argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const MODE = flag('record') ? 'record' : flag('check') ? 'check' : flag('capture-only') ? 'capture' : null;
if (!MODE) { console.log('usage: node tools/gate/snellguard.mjs --record|--check --build=<dir> [--report=<file.json>]'); process.exit(3); }
const CFG_FILE = path.join(HERE, 'snell-zones.json');
const BASE_FILE = path.resolve(opt('baseline', path.join(HERE, 'snell-baseline.json')));
const BUILD = opt('build') ? path.resolve(opt('build')) : null;
const REPORT = opt('report') ? path.resolve(opt('report')) : null;
const sha1 = (b) => crypto.createHash('sha1').update(b).digest('hex');
const T_START = Date.now();
const log = (...a) => console.log(...a);
const die = (msg) => { console.log('ERROR: ' + msg); process.exit(3); };
process.on('uncaughtException', (e) => { console.log('ERROR: ' + (e && e.stack || e)); process.exit(3); });
process.on('unhandledRejection', (e) => { console.log('ERROR: ' + (e && e.stack || e)); process.exit(3); });

const CFG = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
const CFG_HASH = sha1(fs.readFileSync(CFG_FILE)).slice(0, 12);
const TOL = CFG.tol, K_HITS = CFG.hitsKeep;
const FORMAT = 3; // capture / baseline layout (2: module ids carry the edge-hit bit 0x8000; 3: renders drawn in a
//                    content-keyed order, baseline keeps the colours one pixel around X)
const PX_SHIFT_MAX = TOL.pxShiftMax ?? 400; // one-pixel edge shifts allowed per view

// =====================================================================================================================
// zones
function polyIndex(ring) { // even-odd point-in-polygon with 1 m z-bands of edges
  const n = ring.length; let z0 = Infinity, z1 = -Infinity, x0 = Infinity, x1 = -Infinity;
  for (const [x, z] of ring) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const B = 1, nb = Math.ceil((z1 - z0) / B) + 1, bands = Array.from({ length: nb }, () => []);
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const a = ring[i], b = ring[j];
    const lo = Math.max(0, Math.floor((Math.min(a[1], b[1]) - z0) / B)), hi = Math.min(nb - 1, Math.floor((Math.max(a[1], b[1]) - z0) / B));
    for (let k = lo; k <= hi; k++) bands[k].push(i);
  }
  const inside = (x, z) => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return false;
    const band = bands[Math.floor((z - z0) / B)]; let c = false;
    for (const i of band) {
      const a = ring[i], b = ring[(i + n - 1) % n];
      if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const crossings = (z) => { // sorted x of edge crossings of the line z (same rule as inside())
    const out = []; if (z < z0 || z > z1) return out;
    for (const i of bands[Math.floor((z - z0) / B)]) {
      const a = ring[i], b = ring[(i + n - 1) % n];
      if ((a[1] > z) !== (b[1] > z)) out.push(((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]);
    }
    return out.sort((p, q) => p - q);
  };
  return { inside, crossings, bb: [x0, z0, x1, z1], ring };
}
const ZX = polyIndex(CFG.zones.X), ZR = polyIndex(CFG.zones.region);
const zoneOf = (x, z) => (ZX.inside(x, z) ? 'X' : ZR.inside(x, z) ? 'IN' : 'OUT');

// lattice: samples at (x0 + i*step, z0 + j*step) (x0/z0 include a small offset so samples avoid round coordinates);
// mask[j*nx+i] = 1 for the samples of this lattice
function makeLattice(name, step, bb, test) {
  const [ox, oz] = CFG.lattice.offset;
  const x0 = Math.floor(bb[0] / step) * step, z0 = Math.floor(bb[1] / step) * step;
  const nx = Math.floor((bb[2] - x0) / step) + 1, nz = Math.floor((bb[3] - z0) / step) + 1;
  const mask = new Uint8Array(nx * nz);
  test(mask, nx, nz, (i) => x0 + i * step + ox, (j) => z0 + j * step + oz);
  let n = 0; for (let k = 0; k < mask.length; k++) n += mask[k];
  return { name, step, x0: x0 + ox, z0: z0 + oz, nx, nz, mask, n };
}
function fillPoly(Z, mask, nx, nz, X, Zc, val = 1) { // scanline: mask[j*nx+i] = val inside polygon Z
  const x00 = X(0), step = X(1) - X(0);
  for (let j = 0; j < nz; j++) {
    const c = Z.crossings(Zc(j)); if (!c.length) continue;
    for (let k = 0; k + 1 < c.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((c[k] - x00) / step)), i1 = Math.min(nx - 1, Math.ceil((c[k + 1] - x00) / step) - 1);
      for (let i = i0; i <= i1; i++) mask[j * nx + i] = val;
    }
  }
}
let LAT_CACHE = null;
function buildLattices() {
  if (LAT_CACHE) return LAT_CACHE;
  const L = CFG.lattice, lat = {};
  const xb = ZX.bb, rb = ZR.bb;
  lat.X = makeLattice('X', L.X.step, [xb[0] - 0.5, xb[1] - 0.5, xb[2] + 0.5, xb[3] + 0.5], (m, nx, nz, X, Zc) => fillPoly(ZX, m, nx, nz, X, Zc));
  // OUT within `band` m of the region (chamfer distance over the 1 m lattice)
  const band = L.outNear.band, s = L.outNear.step;
  let nearDist = null, nearGeom = null;
  lat.outNear = makeLattice('outNear', s, [rb[0] - band - 2, rb[1] - band - 2, rb[2] + band + 2, rb[3] + band + 2], (m, nx, nz, X, Zc) => {
    const inR = new Uint8Array(nx * nz), inX = new Uint8Array(nx * nz);
    fillPoly(ZR, inR, nx, nz, X, Zc); fillPoly(ZX, inX, nx, nz, X, Zc);
    const D = new Float32Array(nx * nz).fill(1e9);
    for (let k = 0; k < D.length; k++) if (inR[k] && !inX[k]) D[k] = 0;
    const d1 = s, d2 = s * Math.SQRT2;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; let v = D[k];
      if (i > 0) v = Math.min(v, D[k - 1] + d1); if (j > 0) { v = Math.min(v, D[k - nx] + d1); if (i > 0) v = Math.min(v, D[k - nx - 1] + d2); if (i < nx - 1) v = Math.min(v, D[k - nx + 1] + d2); } D[k] = v; }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; let v = D[k];
      if (i < nx - 1) v = Math.min(v, D[k + 1] + d1); if (j < nz - 1) { v = Math.min(v, D[k + nx] + d1); if (i < nx - 1) v = Math.min(v, D[k + nx + 1] + d2); if (i > 0) v = Math.min(v, D[k + nx - 1] + d2); } D[k] = v; }
    for (let k = 0; k < m.length; k++) m[k] = !inR[k] && !inX[k] && D[k] <= band ? 1 : 0;
    nearDist = D; nearGeom = { x0: X(0), z0: Zc(0), nx, nz };
  });
  const nearCovers = (x, z) => { const g = nearGeom, i = Math.round((x - g.x0) / s), j = Math.round((z - g.z0) / s); return i >= 0 && j >= 0 && i < g.nx && j < g.nz && nearDist[j * g.nx + i] <= band; };
  lat.outFar = makeLattice('outFar', L.outFar.step, L.outFar.box, (m, nx, nz, X, Zc) => {
    const inR = new Uint8Array(nx * nz), inX = new Uint8Array(nx * nz);
    fillPoly(ZR, inR, nx, nz, X, Zc); fillPoly(ZX, inX, nx, nz, X, Zc);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; m[k] = !inR[k] && !inX[k] && !nearCovers(X(i), Zc(j)) ? 1 : 0; }
  });
  lat.IN = makeLattice('IN', 2, rb, (m, nx, nz, X, Zc) => { const inX = new Uint8Array(nx * nz); fillPoly(ZR, m, nx, nz, X, Zc); fillPoly(ZX, inX, nx, nz, X, Zc); for (let k = 0; k < m.length; k++) if (inX[k]) m[k] = 0; });
  return (LAT_CACHE = lat);
}
function zoneRaster() { // 0.5 m cells: 0 OUT, 1 IN, 2 X (zone of a triangle / instance in the page)
  const xb = ZX.bb, rb = ZR.bb, step = 0.5;
  const bb = [Math.min(xb[0], rb[0]) - 2, Math.min(xb[1], rb[1]) - 2, Math.max(xb[2], rb[2]) + 2, Math.max(xb[3], rb[3]) + 2];
  const x0 = Math.floor(bb[0]), z0 = Math.floor(bb[1]), nx = Math.ceil((bb[2] - x0) / step), nz = Math.ceil((bb[3] - z0) / step);
  const m = new Uint8Array(nx * nz);
  const X = (i) => x0 + (i + 0.5) * step, Zc = (j) => z0 + (j + 0.5) * step;
  fillPoly(ZR, m, nx, nz, X, Zc, 1); fillPoly(ZX, m, nx, nz, X, Zc, 2);
  return { x0, z0, step, nx, nz, data: Buffer.from(m).toString('base64') };
}

// =====================================================================================================================
// page side (serialised into the browser: no references outside the function bodies)
function initHook(args) {
  // 1. Math.random: one seeded stream per module (reset whenever the loading status names another module), so a
  //    change in one module cannot shift the random draws of another
  let el = null, key = null, st = 0;
  const h32 = (s) => { let h = 0x811c9dc5 ^ args.seed; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
  Math.random = function () {
    if (!el || !el.isConnected) el = document.getElementById('loading-status');
    const k = el && el.isConnected ? el.textContent : '(after load)';
    if (k !== key) { key = k; st = h32(k); }
    st = (st + 0x6d2b79f5) | 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // 2. registrations (colliders / walkable / pits) with the module that made them; streetscape sub-modules are named
  //    from their "[module streetscape/<name>]" log lines (scene children they added are tagged the same way)
  const SG = window.__sg = { regs: { C: [], L: [], F: [], N: [], P: [], O: [] }, sub: new WeakMap(), pending: [] };
  const cur = () => {
    const s = document.getElementById('loading-status'); const t = s ? s.textContent : '';
    const m = /^Building (.*?)…$/.exec(t);
    return m ? m[1] : (window.__ready ? '(late)' : '(pre)');
  };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const flat = (p) => { const o = []; for (const q of p || []) { if (Array.isArray(q)) o.push(r3(q[0]), r3(q[1])); else if (q && q.x !== undefined) o.push(r3(q.x), r3(q.y)); } return o; };
  const push = (kind, rec) => { const m = cur(); rec.unshift(m); SG.regs[kind].push(rec); if (m === 'streetscape') SG.pending.push(rec); };
  const wrap = (obj, name, fmt) => { const f = obj[name]; obj[name] = function (...a) { try { push(...fmt(...a)); } catch (e) { /* ignore */ } return f.apply(this, a); }; };
  const origLog = console.log.bind(console);
  console.log = function (...a) {
    try {
      const m = typeof a[0] === 'string' && /^\[module streetscape\/([^\]]+)\]/.exec(a[0]);
      if (m && SG.ctx) {
        const nm = 'streetscape/' + m[1];
        for (const c of SG.ctx.scene.children) if (!c.userData.module && !SG.sub.has(c) && !(SG.before && SG.before.has(c))) SG.sub.set(c, nm);
        for (const r of SG.pending) r[0] = nm;
        SG.pending.length = 0;
      }
    } catch (e) { /* ignore */ }
    return origLog(...a);
  };
  let ctx0;
  Object.defineProperty(window, '__ctx', { configurable: true, get: () => ctx0, set: (ctx) => {
    ctx0 = ctx; SG.ctx = ctx;
    // scene children present when a module starts are not that module's (engine objects stay untagged)
    const st = document.getElementById('loading-status');
    if (st) new MutationObserver(() => { SG.before = new Set(ctx.scene.children); }).observe(st, { childList: true, characterData: true, subtree: true });
    wrap(ctx.colliders, 'addPolygon', (p, y0 = 0, y1 = 100) => ['C', [r3(y0), r3(y1), flat(p)]]);
    wrap(ctx.colliders, 'addPolyline', (p, y0 = 0, y1 = 2) => ['L', [r3(y0), r3(y1), flat(p)]]);
    wrap(ctx.walkable, 'addFlat', (p, y) => ['F', [r3(y), flat(p)]]);
    wrap(ctx.walkable, 'addFn', (p) => ['N', [0, flat(p)]]);
    wrap(ctx.walkable, 'addPit', (p, y) => ['P', [typeof y === 'function' ? 'fn' : r3(y), flat(p)]]);
    wrap(ctx.pits, 'add', (p, o) => ['O', [r3((o && o.y) ?? 0.005), flat(p)]]);
  } });
}

async function pageCapture(P) {
  const t0 = performance.now(), T = {}, lap = (k) => { T[k] = Math.round(performance.now() - t0); };
  const warn = [];
  const ctx = window.__ctx, THREE = ctx.THREE, scene = ctx.scene, SG = window.__sg;
  const b64dec = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const b64enc = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const fmix = (h) => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
  const strH = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return fmix(h); };
  const bytesH = (u8) => { let h = 0x811c9dc5 ^ u8.length, g = 0x2545f491; for (let i = 0; i < u8.length; i++) { h = Math.imul(h ^ u8[i], 0x01000193); g = (g + u8[i] * (i + 1)) | 0; } return fmix(h).toString(16).padStart(8, '0') + fmix(g).toString(16).padStart(8, '0'); };

  // ---- settle: the game reports ready while asynchronous material work is still running (library texture sets are
  //      decoded in workers and bound by the material enhancer: about 300 materials over the first ~6 s here). Let the
  //      frames run until nothing is pending and no material has changed for 2 s (at most 120 s). A frame loop that
  //      has stopped (an uncaught error in a frame) leaves a half-updated world: no verdict.
  let frames = 0;
  { const raf0 = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf0((t) => { frames++; f(t); }); }
  const SKEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'lightMap', 'displacementMap', 'specularMap'];
  const matState = () => { // which materials exist, their shader patch keys, colours and bound textures (not versions:
    //                           some textures are redrawn every frame; not traffic / pedestrians / weather)
    const seen = new Set(); let h = 0;
    for (const top of scene.children) {
      const tm = top.userData && top.userData.module;
      if (tm === 'life' || tm === 'weather' || top === ctx.sky) continue;
      top.traverse((o) => {
        for (const m of [].concat(o.material || [])) {
          if (!m || seen.has(m)) continue; seen.add(m);
          let key = ''; try { if (m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) key = String(m.customProgramCacheKey()); } catch (e) { key = 'err'; }
          let s = m.uuid + '|' + key + '|' + (m.color && m.color.getHexString ? m.color.getHexString() : '');
          for (const k of SKEYS) { const t = m[k]; s += '|' + (t ? t.uuid : '-'); }
          h = (h + strH(s)) >>> 0;
        }
      });
    }
    return h + ':' + seen.size;
  };
  const libStats = () => { try { return ctx.enhancer && ctx.enhancer.libraryStats ? ctx.enhancer.libraryStats() : null; } catch (e) { return null; } };
  const settle = { ms: 0, frames: 0, polls: 0, lib0: null, lib: null };
  { const l = libStats(); settle.lib0 = l && { ruled: l.ruled, pending: l.pending, bound: l.bound }; }
  {
    const tS = performance.now(); let lastSig = '', same = 0, f0 = frames, lastFrameAt = tS;
    for (;;) {
      await new Promise((r) => setTimeout(r, 500));
      settle.polls++;
      if (frames !== f0) { f0 = frames; lastFrameAt = performance.now(); }
      else if (performance.now() - lastFrameAt > 30000) throw new Error('the game\'s frame loop has stopped (an uncaught error in a frame?): no verdict');
      const l = libStats(), sig = matState();
      same = sig === lastSig && !(l && l.pending) ? same + 1 : 0; lastSig = sig;
      if (same >= 4 && frames >= 2) break;
      if (performance.now() - tS > 120000) { warn.push(`materials still changing after 120 s (library sets pending: ${l ? l.pending : '?'})`); break; }
    }
    const l = libStats();
    settle.ms = Math.round(performance.now() - tS); settle.frames = frames; settle.lib = l && { seen: l.seen, ruled: l.ruled, pending: l.pending, bound: l.bound, errors: (l.errors || []).length };
  }
  lap('settle');

  // ---- freeze: stop the frame loop (its next frame asks for a callback that never comes), no traffic / pedestrians,
  //      no distance culling of ground detail tiles; updaters are then ticked by hand with dt 0 and a fixed clock
  let frozen = false;
  window.requestAnimationFrame = () => { frozen = true; return 0; };
  for (let k = 0; k < 300 && !frozen; k++) await new Promise((r) => setTimeout(r, 100));
  if (!frozen) warn.push('frame loop did not stop within 30 s');
  if (ctx.life) for (const k of ['traffic', 'people']) { const o = ctx.life[k]; if (o) { o.update = () => {}; o.warm = () => {}; } }
  for (const c of scene.children) if (c.userData.module === 'life' || c.userData.module === 'weather') c.visible = false;
  for (const f of ctx.groundFar || []) f.r = 1e12;
  // textures still loading: wait (their pixels are part of the material identity)
  const TEXKEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'lightMap', 'displacementMap', 'specularMap'];
  const pend = new Set();
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of TEXKEYS) { const t = m && m[k]; if (t && t.image instanceof HTMLImageElement && !t.image.complete) pend.add(t.image); } });
  if (pend.size) await Promise.race([Promise.all([...pend].map((im) => new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); }))), new Promise((r) => setTimeout(r, 30000))]);
  const EL0 = 1000;
  const setPos = (x, z) => { ctx.player.pos.set(x, 0, z); ctx.camera.position.set(x, 1.7, z); };
  const tickAll = (n) => { for (let k = 0; k < n; k++) for (const fn of ctx.updaters) { try { fn(0, EL0); } catch (e) { if (warn.length < 20) warn.push('updater: ' + e.message); } } };
  setPos(P.p0[0], P.p0[1]); tickAll(20); scene.updateMatrixWorld(true);
  lap('freeze');

  // ---- tables
  const topOf = (o) => { while (o.parent && o.parent !== scene) o = o.parent; return o; };
  const modCache = new Map(), mods = [], modIdx = new Map(), modHs = [];
  const modOf = (o) => { const t = topOf(o); let m = modCache.get(t); if (m === undefined) { m = (SG && SG.sub.get(t)) || t.userData.module || (t.name ? '#' + t.name : '(none)'); modCache.set(t, m); } return m; };
  const modId = (name) => { let i = modIdx.get(name); if (i === undefined) { i = mods.length; mods.push(name); modIdx.set(name, i); modHs.push(strH(name)); } return i; };
  const skipMod = (m) => m === 'life' || m === 'weather';
  const skipObj = new Set(); if (ctx.sky && ctx.sky.isObject3D) ctx.sky.traverse((o) => skipObj.add(o));
  const visChain = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  // texture identity: pixels (box-filtered to at most 512 px, or the raw data) + transform
  const cv = document.createElement('canvas'); const c2d = cv.getContext('2d', { willReadFrequently: true });
  const texCache = new Map();
  const texSig = (t) => {
    if (!t) return '-';
    let s = texCache.get(t); if (s) return s;
    let h = '?';
    try {
      const img = t.image;
      if (t.isCompressedTexture || (t.mipmaps && t.mipmaps.length && t.mipmaps[0].data)) { const d = t.mipmaps[0].data; h = 'c' + (t.mipmaps[0].width || 0) + 'x' + (t.mipmaps[0].height || 0) + ':' + bytesH(new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); }
      else if (img && img.data && ArrayBuffer.isView(img.data)) h = 'd' + img.width + 'x' + img.height + ':' + bytesH(new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength));
      else if (Array.isArray(img)) h = 'cube' + img.length;
      else if (img && (img.width || img.videoWidth)) {
        const w = Math.max(1, Math.min(512, img.width)), hh = Math.max(1, Math.min(512, img.height));
        cv.width = w; cv.height = hh; c2d.imageSmoothingEnabled = true; c2d.imageSmoothingQuality = 'high';
        c2d.clearRect(0, 0, w, hh); c2d.drawImage(img, 0, 0, w, hh);
        h = 'i' + img.width + 'x' + img.height + ':' + bytesH(c2d.getImageData(0, 0, w, hh).data);
      } else h = 'none';
    } catch (e) { h = 'err'; }
    const r = (v) => Math.round(v * 1000) / 1000;
    s = h + '@' + [r(t.offset.x), r(t.offset.y), r(t.repeat.x), r(t.repeat.y), r(t.rotation), t.wrapS, t.wrapT, t.flipY ? 1 : 0, t.colorSpace || ''].join(',');
    texCache.set(t, s); return s;
  };
  const matCache = [new Map(), new Map()], mats = [], matStable = [], matIdx = new Map(), matHs = [];
  const matId = (m, hidden) => { // material identity (+ ':H' when the mesh is hidden) -> table index
    if (!m) return 0xffff;
    const cache = matCache[hidden ? 1 : 0];
    let id = cache.get(m); if (id !== undefined) return id;
    const r = (v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v === undefined ? '' : String(v));
    const hex = (c) => (c && c.getHexString ? c.getHexString() : '');
    let shader = '';
    if (m.isShaderMaterial) shader = strH((m.vertexShader || '') + '|' + (m.fragmentShader || '')).toString(16) + ':' + Object.keys(m.uniforms || {}).sort().join(',');
    let patch = '';
    try { if (m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) patch = String(m.customProgramCacheKey()).slice(0, 80); } catch (e) { patch = 'err'; }
    const stable = [m.type, m.name || '', hex(m.color), hex(m.emissive), r(m.emissiveIntensity), r(m.roughness), r(m.metalness), r(m.opacity), m.transparent ? 1 : 0, r(m.alphaTest), m.side,
      m.vertexColors ? 1 : 0, m.colorWrite === false ? 0 : 1, m.depthWrite === false ? 0 : 1, m.depthTest === false ? 0 : 1, m.visible === false ? 0 : 1, m.stencilWrite ? 1 : 0, shader, patch,
      TEXKEYS.map((k) => (m[k] ? k[0] : '')).join('')].join('|') + (hidden ? '|:H' : '');
    const full = stable + '|' + TEXKEYS.map((k) => texSig(m[k])).join('|');
    id = matIdx.get(full);
    if (id === undefined) { id = mats.length; mats.push(full); matStable.push(stable); matIdx.set(full, id); matHs.push(strH(full)); }
    cache.set(m, id); return id;
  };

  // ---- lattices + hit store (linked lists per sample: y, material, module)
  const LAT = P.lattices.map((L) => ({ ...L, mask: b64dec(L.mask), inv: 1 / L.step }));
  for (const L of LAT) { L.head = new Int32Array(L.nx * L.nz).fill(-1); L.wx1 = L.x0 + (L.nx - 1) * L.step; L.wz1 = L.z0 + (L.nz - 1) * L.step; }
  let HN = 0, HCAP = 1 << 22, HY = new Float32Array(HCAP), HM = new Uint16Array(HCAP), HD = new Uint16Array(HCAP), HX = new Int32Array(HCAP);
  const grow = () => { HCAP *= 2; const y = new Float32Array(HCAP); y.set(HY); HY = y; const m = new Uint16Array(HCAP); m.set(HM); HM = m; const d = new Uint16Array(HCAP); d.set(HD); HD = d; const x = new Int32Array(HCAP); x.set(HX); HX = x; };
  // a sample within EDGE (plan distance) of a triangle's edge, inside or outside, is an edge hit (module id | 0x8000):
  // a re-cut tile's edges move by float rounding (float32 at 1.4 km: 0.1 mm), so an edge hit may appear or vanish
  // without being a change; every other hit must match. The pack step below keeps the mark only where one triangle
  // alone gives the surface at the point, i.e. at the surface's outline
  const EDGE = 0.0005, WEAK = 0x8000, MODM = 0x7fff;
  let rasterTris = 0;
  function rasterTri(ax, ay, az, bx, by, bz, cx, cy, cz, mat, mod) {
    const d = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    const mnx = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx), mxx = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
    const mnz = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz), mxz = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    const s2 = (mxx - mnx) * (mxx - mnx) + (mxz - mnz) * (mxz - mnz);
    if (Math.abs(d) <= 1e-7 * s2 + 1e-12) return; // vertical (wall) or degenerate in plan
    rasterTris++;
    // plan distance to the edge opposite a vertex = its barycentric weight * |d| / that edge's length
    const ad = Math.abs(d), k0 = ad / Math.hypot(cx - bx, cz - bz), k1 = ad / Math.hypot(ax - cx, az - cz), k2 = ad / Math.hypot(bx - ax, bz - az);
    for (let li = 0; li < LAT.length; li++) {
      const L = LAT[li];
      if (mxx + EDGE < L.x0 || mnx - EDGE > L.wx1 || mxz + EDGE < L.z0 || mnz - EDGE > L.wz1) continue;
      let i0 = Math.ceil((mnx - EDGE - L.x0) * L.inv - 1e-9), i1 = Math.floor((mxx + EDGE - L.x0) * L.inv + 1e-9);
      let j0 = Math.ceil((mnz - EDGE - L.z0) * L.inv - 1e-9), j1 = Math.floor((mxz + EDGE - L.z0) * L.inv + 1e-9);
      if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 >= L.nx) i1 = L.nx - 1; if (j1 >= L.nz) j1 = L.nz - 1;
      if (i0 > i1 || j0 > j1) continue;
      const mask = L.mask, head = L.head, nx = L.nx, step = L.step;
      for (let j = j0; j <= j1; j++) {
        const z = L.z0 + j * step, row = j * nx;
        for (let i = i0; i <= i1; i++) {
          if (!mask[row + i]) continue;
          const x = L.x0 + i * step;
          const w0 = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / d, e0 = w0 * k0;
          if (e0 < -EDGE) continue;
          const w1 = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / d, e1 = w1 * k1;
          if (e1 < -EDGE) continue;
          const w2 = 1 - w0 - w1, e2 = w2 * k2;
          if (e2 < -EDGE) continue;
          if (HN === HCAP) grow();
          HY[HN] = w0 * ay + w1 * by + w2 * cy; HM[HN] = mat; HD[HN] = e0 < EDGE || e1 < EDGE || e2 < EDGE ? mod | WEAK : mod;
          HX[HN] = head[row + i]; head[row + i] = HN++;
        }
      }
    }
  }

  // ---- module / zone hashes (order-free sums of triangle keys) + the static rasteriser, in one pass
  const ZR = { ...P.zoneRaster, data: b64dec(P.zoneRaster.data) };
  const zoneAt = (x, z) => { const i = Math.floor((x - ZR.x0) / ZR.step), j = Math.floor((z - ZR.z0) / ZR.step); if (i < 0 || j < 0 || i >= ZR.nx || j >= ZR.nz) return 3; const v = ZR.data[j * ZR.nx + i]; return v === 2 ? 1 : v === 1 ? 2 : 3; }; // 1 X, 2 IN, 3 OUT
  const ACC = new Map(); // module -> Uint32Array(4 zones [all, X, IN, OUT] * 5 [geoA, geoB, matA, matB, n])
  const accOf = (m) => { let a = ACC.get(m); if (!a) ACC.set(m, (a = new Uint32Array(20))); return a; };
  let K1 = 0, K2 = 0, T1 = 0, T2 = 0;
  const vk = (x, y, z) => { // vertex key (1 mm)
    const a = Math.round(x * 1000) | 0, b = Math.round(y * 1000) | 0, c = Math.round(z * 1000) | 0;
    let h1 = 0x811c9dc5 ^ a; h1 = Math.imul(h1, 0x01000193) ^ b; h1 = Math.imul(h1, 0x01000193) ^ c; K1 = fmix(h1);
    let h2 = 0x9747b28c ^ c; h2 = Math.imul(h2, 0x5bd1e995) ^ a; h2 = Math.imul(h2, 0x5bd1e995) ^ b; K2 = fmix(h2 ^ 0x27d4eb2f);
  };
  const tri3 = (a1, a2, b1, b2, c1, c2) => { // order-free triangle key from 3 vertex keys
    let t;
    if (a1 > b1 || (a1 === b1 && a2 > b2)) { t = a1; a1 = b1; b1 = t; t = a2; a2 = b2; b2 = t; }
    if (b1 > c1 || (b1 === c1 && b2 > c2)) { t = b1; b1 = c1; c1 = t; t = b2; b2 = c2; c2 = t; }
    if (a1 > b1 || (a1 === b1 && a2 > b2)) { t = a1; a1 = b1; b1 = t; t = a2; a2 = b2; b2 = t; }
    let h = 0x2f0e1d5a; h = fmix(h ^ a1); h = fmix(h ^ a2); h = fmix(h ^ b1); h = fmix(h ^ b2); h = fmix(h ^ c1); h = fmix(h ^ c2);
    let g = 0x7b3c91e4; g = fmix(g + c2); g = fmix(g + b1); g = fmix(g + a2); g = fmix(g + c1); g = fmix(g + a1); g = fmix(g + b2);
    T1 = h; T2 = g;
  };
  const addAcc = (A, zone, k1, k2, mh) => {
    const m1 = fmix(k1 ^ mh), m2 = fmix(k2 + mh + 0x632be5ab);
    let o = 0; A[o] = (A[o] + k1) >>> 0; A[o + 1] = (A[o + 1] + k2) >>> 0; A[o + 2] = (A[o + 2] + m1) >>> 0; A[o + 3] = (A[o + 3] + m2) >>> 0; A[o + 4]++;
    o = zone * 5; A[o] = (A[o] + k1) >>> 0; A[o + 1] = (A[o + 1] + k2) >>> 0; A[o + 2] = (A[o + 2] + m1) >>> 0; A[o + 3] = (A[o + 3] + m2) >>> 0; A[o + 4]++;
  };
  let WB = new Float64Array(1 << 20);
  const worldPos = (g, mw) => { // world positions of a geometry's vertices -> WB
    const pa = g.attributes.position, n = pa.count; if (WB.length < n * 3) WB = new Float64Array(n * 3 * 2);
    const e = mw.elements;
    for (let i = 0; i < n; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); WB[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; WB[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; WB[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    return WB;
  };
  const ranges = (o) => { // [start, end, material] index ranges actually drawn
    const g = o.geometry, cnt = g.index ? g.index.count : g.attributes.position.count;
    const ds = g.drawRange.start, de = Math.min(cnt, ds + (isFinite(g.drawRange.count) ? g.drawRange.count : cnt));
    if (!Array.isArray(o.material)) return [[ds, de, o.material]];
    const out = []; for (const gr of g.groups) { const s = Math.max(ds, gr.start), e = Math.min(de, gr.start + gr.count); if (e > s) out.push([s, e, o.material[gr.materialIndex]]); }
    return out;
  };
  const stats = { meshes: 0, hiddenMeshes: 0, tris: 0, inst: 0, instTypes: 0, lines: 0, skipped: 0 };
  const objs = [];
  scene.traverse((o) => { if ((o.isMesh || o.isLine || o.isPoints) && o.geometry && o.geometry.attributes.position) objs.push(o); });
  const INST = [], BATCH = [];
  for (const o of objs) {
    const mod = modOf(o);
    if (skipMod(mod) || skipObj.has(o) || o.isSkinnedMesh) { stats.skipped++; continue; }
    if (o.isInstancedMesh) { INST.push(o); continue; }
    if (o.isBatchedMesh) { BATCH.push(o); continue; }
    const A = accOf(mod), g = o.geometry, W = worldPos(g, o.matrixWorld), I = g.index ? g.index.array : null;
    if (o.isLine || o.isPoints) { // positions only
      stats.lines++;
      for (let i = 0; i < g.attributes.position.count; i++) { vk(W[i * 3], W[i * 3 + 1], W[i * 3 + 2]); addAcc(A, zoneAt(W[i * 3], W[i * 3 + 2]), K1, K2, o.isLine ? 0x11 : 0x22); }
      continue;
    }
    stats.meshes++;
    const visible = visChain(o), mid = modId(mod);
    if (!visible) stats.hiddenMeshes++;
    for (const [s, e, mat] of ranges(o)) {
      const mi = matId(mat, !visible), mh = mi === 0xffff ? 0 : matHs[mi];
      for (let t = s; t + 2 < e; t += 3) {
        const ia = I ? I[t] : t, ib = I ? I[t + 1] : t + 1, ic = I ? I[t + 2] : t + 2;
        const ax = W[ia * 3], ay = W[ia * 3 + 1], az = W[ia * 3 + 2], bx = W[ib * 3], by = W[ib * 3 + 1], bz = W[ib * 3 + 2], cx = W[ic * 3], cy = W[ic * 3 + 1], cz = W[ic * 3 + 2];
        vk(ax, ay, az); const a1 = K1, a2 = K2; vk(bx, by, bz); const b1 = K1, b2 = K2; vk(cx, cy, cz);
        tri3(a1, a2, b1, b2, K1, K2);
        addAcc(A, zoneAt((ax + bx + cx) / 3, (az + bz + cz) / 3), T1, T2, mh);
        stats.tris++;
        if (mi !== 0xffff) rasterTri(ax, ay, az, bx, by, bz, cx, cy, cz, mi, mid);
      }
    }
  }
  lap('static');
  // instanced / batched geometry: local triangle corners + key, cached per geometry (batched: per geometry id)
  const geoCache = new Map();
  const localGeo = (g, start, count, key) => {
    let r = geoCache.get(key); if (r) return r;
    const pa = g.attributes.position, I = g.index ? g.index.array : null;
    const tris = [];
    const cnt = I ? I.length : pa.count, s0 = start ?? g.drawRange.start, e0 = count !== undefined ? s0 + count : Math.min(cnt, s0 + (isFinite(g.drawRange.count) ? g.drawRange.count : cnt));
    let h1 = 0, h2 = 0, n = 0;
    for (let t = s0; t + 2 < e0; t += 3) {
      for (let c = 0; c < 3; c++) { const v = I ? I[t + c] : t + c; tris.push(pa.getX(v), pa.getY(v), pa.getZ(v)); }
      const q = tris.length - 9;
      vk(tris[q], tris[q + 1], tris[q + 2]); const a1 = K1, a2 = K2; vk(tris[q + 3], tris[q + 4], tris[q + 5]); const b1 = K1, b2 = K2; vk(tris[q + 6], tris[q + 7], tris[q + 8]);
      tri3(a1, a2, b1, b2, K1, K2); h1 = (h1 + T1) >>> 0; h2 = (h2 + T2) >>> 0; n++;
    }
    r = { P: new Float32Array(tris), n, h1, h2, sig: n + ':' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') };
    geoCache.set(key, r); return r;
  };
  const M4 = new THREE.Matrix4();
  const matKey = (e) => { // quantised world matrix -> (K1, K2)
    let h = 0x3c6ef372, g = 0xa54ff53a;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) { const q = Math.round(e[i] * 1000) | 0; h = fmix(h ^ q); g = fmix(g + q); }
    for (const i of [12, 13, 14]) { const q = Math.round(e[i] * 1000) | 0; h = fmix(h ^ q); g = fmix(g + q); }
    K1 = h; K2 = g;
  };
  const instMatH = (o, hidden) => { let h = 0; for (const m of [].concat(o.material)) { const id = matId(m, hidden); h = fmix(h ^ (id === 0xffff ? 0 : matHs[id])); } return h; };
  // instances at p0 into the module hashes
  for (const o of INST) {
    const A = accOf(modOf(o)), gi = localGeo(o.geometry, undefined, undefined, o.geometry), mh = instMatH(o, !visChain(o)), arr = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) {
      M4.fromArray(arr, i * 16).premultiply(o.matrixWorld); const e = M4.elements;
      matKey(e); addAcc(A, zoneAt(e[12], e[14]), fmix(K1 ^ gi.h1), fmix(K2 + gi.h2), mh);
    }
  }
  const batchInfo = (o, id) => { const gid = o._instanceInfo[id].geometryIndex; const r = o._geometryInfo[gid]; return { gid, start: r.start, count: r.count }; };
  for (const o of BATCH) {
    const A = accOf(modOf(o)), mh = instMatH(o, !visChain(o)), md = o._matricesTexture.image.data;
    for (let id = 0; id < o._instanceInfo.length; id++) {
      const inf = o._instanceInfo[id]; if (!inf.active || !inf.visible) continue;
      const b = batchInfo(o, id), gi = localGeo(o.geometry, b.start, b.count, o.uuid + ':' + b.gid);
      M4.fromArray(md, id * 16).premultiply(o.matrixWorld); const e = M4.elements;
      matKey(e); addAcc(A, zoneAt(e[12], e[14]), fmix(K1 ^ gi.h1), fmix(K2 + gi.h2), mh);
    }
  }
  const hx = (v) => v.toString(16).padStart(8, '0');
  const modHash = {};
  for (const [m, A] of ACC) { const z = []; for (let k = 0; k < 4; k++) { const o = k * 5; z.push(A[o + 4] ? [A[o + 4], hx(A[o]) + hx(A[o + 1]), hx(A[o + 2]) + hx(A[o + 3])] : null); } modHash[m] = z; }
  lap('modhash');

  // ---- render views (before the LOD walk: what a player standing at p0 sees). Rendered into a half-float target
  //      (the same shader variants as the game's own scene pass, so nothing recompiles); the X mask is the stencil
  //      parity of an X prism against the depth buffer: 1 where the visible surface lies inside X
  const renders = [];
  if (P.renders && P.renders.length) {
    const R = ctx.renderer, gl = R.getContext();
    const save = { ac: R.autoClear, si: ctx.sun.shadow.intensity, fog: scene.fog ? scene.fog.density : 0, cc: R.getClearColor(new THREE.Color()).getHex(), ca: R.getClearAlpha(), au: R.shadowMap.autoUpdate };
    ctx.sun.shadow.intensity = 0; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; if (scene.fog) scene.fog.density = 0;
    const X = P.xRing, yb = -20, yt = 80;
    const shape = new THREE.Shape(X.map(([x, z]) => new THREE.Vector2(x, -z)));
    const prismG = new THREE.ExtrudeGeometry(shape, { depth: yt - yb, bevelEnabled: false, steps: 1, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, yb, 0);
    const mkStencil = (side, op) => new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: true, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilRef: 0, stencilFuncMask: 0xff, stencilWriteMask: 0xff, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: op });
    const sFront = new THREE.Scene(), sBack = new THREE.Scene();
    sFront.add(new THREE.Mesh(prismG, mkStencil(THREE.FrontSide, THREE.IncrementWrapStencilOp)));
    sBack.add(new THREE.Mesh(prismG, mkStencil(THREE.BackSide, THREE.DecrementWrapStencilOp)));
    for (const s of [sFront, sBack]) s.children[0].frustumCulled = false;
    const quadS = new THREE.Scene(), quadC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, depthTest: false, depthWrite: false, stencilWrite: true, stencilWriteMask: 0, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc, stencilFuncMask: 0xff, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp }));
    quad.frustumCulled = false; quadS.add(quad);
    // draw order keyed by content (material identity, depth, module + position + size), not by creation order:
    // coincident surfaces (z-fighting) then resolve the same way in every run, whatever order asynchronous loading
    // happened to create their materials and objects in
    const okc = new Map();
    const mkey = (m) => { const id = matId(m, false); return id === 0xffff ? 0 : matHs[id]; };
    const okey = (it) => {
      const o = it.object; let k = okc.get(o);
      if (k === undefined) {
        const e = o.matrixWorld.elements, pa = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
        k = fmix(strH(modOf(o)) ^ Math.round(e[12] * 1000)); k = fmix(k ^ Math.round(e[13] * 1000)); k = fmix(k ^ Math.round(e[14] * 1000)); k = fmix(k ^ (pa ? pa.count : 0));
        okc.set(o, k);
      }
      return it.group ? fmix(k ^ (it.group.start + 1)) : k;
    };
    R.setOpaqueSort((a, b) => (a.groupOrder - b.groupOrder) || (a.renderOrder - b.renderOrder) || (mkey(a.material) - mkey(b.material)) || (a.z - b.z) || (okey(a) - okey(b)));
    R.setTransparentSort((a, b) => (a.groupOrder - b.groupOrder) || (a.renderOrder - b.renderOrder) || (b.z - a.z) || (mkey(a.material) - mkey(b.material)) || (okey(a) - okey(b)));
    let cx = 0, cz = 0; for (const [x, z] of X) { cx += x; cz += z; } cx /= X.length; cz /= X.length;
    const enc = (v) => { v = v > 0 ? v / (1 + v) : 0; v = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    for (const V of P.renders) {
      const el = V.el * Math.PI / 180, az = V.az * Math.PI / 180;
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 50, 2000);
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
      cam.position.set(cx, 0, cz).addScaledVector(dir, 900);
      if (V.el >= 89.9) cam.up.set(0, 0, -1); else cam.up.set(0, 1, 0);
      cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(true);
      const inv = cam.matrixWorldInverse, v = new THREE.Vector3();
      let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
      for (const [x, z] of X) for (const y of [yb / 4, 35]) { v.set(x, y, z).applyMatrix4(inv); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); }
      l -= 2; b -= 2; const W = Math.ceil((r + 2 - l) / V.mpp), H = Math.ceil((t + 2 - b) / V.mpp);
      Object.assign(cam, { left: l, right: l + W * V.mpp, bottom: b, top: b + H * V.mpp }); cam.updateProjectionMatrix();
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: true, samples: 0, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const f32 = new Float32Array(W * H * 4);
      R.setRenderTarget(rt); R.autoClear = true; R.setClearColor(0x000000, 1);
      R.render(scene, cam);
      R.setRenderTarget(rt); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, f32);
      const e1 = gl.getError(); if (e1) warn.push(`render ${V.name}: readPixels error ${e1}`);
      const rgb = new Uint8Array(W * H * 3); for (let i = 0; i < W * H; i++) { rgb[i * 3] = enc(f32[i * 4]); rgb[i * 3 + 1] = enc(f32[i * 4 + 1]); rgb[i * 3 + 2] = enc(f32[i * 4 + 2]); }
      R.autoClear = false; R.clear(false, false, true);
      R.render(sFront, cam); R.render(sBack, cam);
      R.clear(true, false, false);
      R.render(quadS, quadC);
      R.setRenderTarget(rt); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, f32);
      const mask = new Uint8Array(W * H); let nm = 0; for (let i = 0; i < W * H; i++) { mask[i] = f32[i * 4] > 0.5 ? 1 : 0; nm += mask[i]; }
      R.setRenderTarget(null); rt.dispose();
      renders.push({ name: V.name, w: W, h: H, mpp: V.mpp, masked: nm, rgb: b64enc(rgb), mask: b64enc(mask), cam: [l, b, cam.position.x, cam.position.y, cam.position.z] });
    }
    R.autoClear = save.ac; R.setClearColor(save.cc, save.ca); ctx.sun.shadow.intensity = save.si; R.shadowMap.autoUpdate = save.au; if (scene.fog) scene.fog.density = save.fog;
    R.setOpaqueSort(null); R.setTransparentSort(null);
    prismG.dispose();
  }
  lap('render');

  // ---- LOD walk: the player stands at each cell centre; the instances whose origin lies in that cell are read there
  //      (nearest LOD) into the instance list and rasterised
  const C = P.cells, types = [], labels = [], typeIdx = new Map();
  const typeId = (key, label) => { let i = typeIdx.get(key); if (i === undefined) { i = types.length; types.push(key); labels.push(label); typeIdx.set(key, i); } return i; };
  let IR = new Int32Array(1 << 18), IRN = 0; const REC = 12;
  const pushInst = (tid, e, col, hid) => {
    if (IRN + REC > IR.length) { const n = new Int32Array(IR.length * 2); n.set(IR); IR = n; }
    const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
    const yaw = Math.atan2(e[8], e[10]) * 180 / Math.PI;
    IR[IRN++] = tid; IR[IRN++] = Math.round(e[12] * 1000); IR[IRN++] = Math.round(e[13] * 1000); IR[IRN++] = Math.round(e[14] * 1000);
    IR[IRN++] = Math.round(yaw * 100); IR[IRN++] = Math.round(sx * 1000); IR[IRN++] = Math.round(sy * 1000); IR[IRN++] = Math.round(sz * 1000);
    IR[IRN++] = col; IR[IRN++] = hid ? 1 : 0; IR[IRN++] = Math.abs(e[1]) > 1e-3 || Math.abs(e[9]) > 1e-3 ? 1 : 0; IR[IRN++] = 0;
  };
  const rasterInst = (gi, e, mi, mid) => {
    const Pp = gi.P;
    for (let q = 0; q < Pp.length; q += 9) {
      const x0 = Pp[q], y0 = Pp[q + 1], z0 = Pp[q + 2], x1 = Pp[q + 3], y1 = Pp[q + 4], z1 = Pp[q + 5], x2 = Pp[q + 6], y2 = Pp[q + 7], z2 = Pp[q + 8];
      rasterTri(e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12], e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13], e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14],
        e[0] * x1 + e[4] * y1 + e[8] * z1 + e[12], e[1] * x1 + e[5] * y1 + e[9] * z1 + e[13], e[2] * x1 + e[6] * y1 + e[10] * z1 + e[14],
        e[0] * x2 + e[4] * y2 + e[8] * z2 + e[12], e[1] * x2 + e[5] * y2 + e[9] * z2 + e[13], e[2] * x2 + e[6] * y2 + e[10] * z2 + e[14], mi, mid);
    }
  };
  const firstMat = (o) => (Array.isArray(o.material) ? o.material[0] : o.material);
  const colHex = (c) => ((Math.round(c.r * 255) & 255) << 16) | ((Math.round(c.g * 255) & 255) << 8) | (Math.round(c.b * 255) & 255);
  const tmpC = new THREE.Color();
  const tickRec = [];
  for (let cj = 0; cj < C.nz; cj++) for (let ci = 0; ci < C.nx; ci++) {
    const x0 = C.x0 + ci * C.size, z0 = C.z0 + cj * C.size, x1 = x0 + C.size, z1 = z0 + C.size;
    const tt = performance.now();
    setPos(x0 + C.size / 2, z0 + C.size / 2); tickAll(1);
    if (tickRec.length < 40) tickRec.push(Math.round((performance.now() - tt) * 10) / 10);
    for (const o of INST) {
      if (!o.count) continue;
      const arr = o.instanceMatrix.array, me = o.matrixWorld.elements;
      let gi = null, tid = -1, mi = 0, mid = 0, hid = false;
      for (let i = 0; i < o.count; i++) {
        const tx = arr[i * 16 + 12], ty = arr[i * 16 + 13], tz = arr[i * 16 + 14];
        const wx = me[0] * tx + me[4] * ty + me[8] * tz + me[12], wz = me[2] * tx + me[6] * ty + me[10] * tz + me[14];
        if (wx < x0 || wx >= x1 || wz < z0 || wz >= z1) continue;
        if (!gi) {
          hid = !visChain(o); gi = localGeo(o.geometry, undefined, undefined, o.geometry); mi = matId(firstMat(o), hid); mid = modId(modOf(o));
          tid = typeId(gi.sig + '|' + (mi === 0xffff ? '-' : matHs[mi].toString(16)), mods[mid] + '|' + (o.name || ''));
        }
        M4.fromArray(arr, i * 16).premultiply(o.matrixWorld); const e = M4.elements;
        let col = -1; if (o.instanceColor) { o.getColorAt(i, tmpC); col = colHex(tmpC); }
        pushInst(tid, e, col, hid);
        if (mi !== 0xffff) rasterInst(gi, e, mi, mid);
        stats.inst++;
      }
    }
    for (const o of BATCH) {
      const md = o._matricesTexture.image.data, me = o.matrixWorld.elements;
      let mi = -1, mid = 0, hid = false;
      for (let id = 0; id < o._instanceInfo.length; id++) {
        const inf = o._instanceInfo[id]; if (!inf.active || !inf.visible) continue;
        const tx = md[id * 16 + 12], ty = md[id * 16 + 13], tz = md[id * 16 + 14];
        const wx = me[0] * tx + me[4] * ty + me[8] * tz + me[12], wz = me[2] * tx + me[6] * ty + me[10] * tz + me[14];
        if (wx < x0 || wx >= x1 || wz < z0 || wz >= z1) continue;
        if (mi === -1) { hid = !visChain(o); mi = matId(firstMat(o), hid); mid = modId(modOf(o)); }
        const b = batchInfo(o, id), gi = localGeo(o.geometry, b.start, b.count, o.uuid + ':' + b.gid);
        const tid = typeId(gi.sig + '|' + (mi === 0xffff ? '-' : matHs[mi].toString(16)), mods[mid] + '|' + (o.name || ''));
        M4.fromArray(md, id * 16).premultiply(o.matrixWorld); const e = M4.elements;
        let col = -1; if (o._colorsTexture) { const cd = o._colorsTexture.image.data; col = ((Math.round(cd[id * 4] * 255) & 255) << 16) | ((Math.round(cd[id * 4 + 1] * 255) & 255) << 8) | (Math.round(cd[id * 4 + 2] * 255) & 255); }
        pushInst(tid, e, col, hid);
        if (mi !== 0xffff) rasterInst(gi, e, mi, mid);
        stats.inst++;
      }
    }
  }
  setPos(P.p0[0], P.p0[1]); tickAll(1);
  stats.instTypes = types.length;
  lap('cells');

  // ---- walkable heights (the game's own heightAt), up to n levels per sample
  const WK = ctx.walkable, walk = [];
  for (const L of LAT) {
    const lev = P.walkLevels[L.name] || 1;
    const out = new Int32Array(L.n * lev).fill(-2147483648);
    let k = 0;
    for (let j = 0; j < L.nz; j++) for (let i = 0; i < L.nx; i++) {
      if (!L.mask[j * L.nx + i]) continue;
      const x = L.x0 + i * L.step, z = L.z0 + j * L.step;
      let y = WK.heightAt(x, z); out[k * lev] = Math.round(y * 1000);
      for (let q = 1; q < lev; q++) { const y2 = WK.heightAt(x, z, y - 0.05); if (!(y2 < y - 0.05 + 1e-9)) break; out[k * lev + q] = Math.round(y2 * 1000); y = y2; }
      k++;
    }
    walk.push({ name: L.name, levels: lev, data: b64enc(new Uint8Array(out.buffer)) });
  }
  lap('walk');

  // ---- pack the hit stacks: per sample n, then all hits (n <= K) or the top K/2 + bottom K/2 + a hash of the rest.
  //      Same material + module within the height tolerance counts once (shared edges, T-junction overlaps); a hit of
  //      a copy module (terrain drape) within tolCopy of a hit of the same material from another module is that surface
  //      (the source keeps the label), so a drape copy that appears or vanishes on top of its source is no change.
  const K = P.hitsKeep, Hh = K >> 1, tolY = P.tolY, tolC = Math.max(P.tolY, P.tolCopy || 0), tolMax = Math.max(tolY, tolC);
  const copyRe = (P.copyRe || []).map((s) => new RegExp(s)), isCopy = mods.map((nm) => copyRe.some((re) => re.test(nm)));
  const lattices = [];
  let totalHits = 0, deepSamples = 0, edgeHits = 0;
  const tmpI = [];
  for (const L of LAT) {
    let buf = new Uint8Array(L.n * 12 + 1024), dv = new DataView(buf.buffer), p = 0;
    const ensure = (n) => { if (p + n > buf.length) { const nb = new Uint8Array(buf.length * 2 + n); nb.set(buf); buf = nb; dv = new DataView(buf.buffer); } };
    for (let j = 0; j < L.nz; j++) for (let i = 0; i < L.nx; i++) {
      const idx = j * L.nx + i; if (!L.mask[idx]) continue;
      tmpI.length = 0;
      for (let h = L.head[idx]; h !== -1; h = HX[h]) tmpI.push(h);
      tmpI.sort((a, b) => (HY[b] - HY[a]) || (matHs[HM[a]] || 0) - (matHs[HM[b]] || 0) || modHs[HD[a] & MODM] - modHs[HD[b] & MODM] || (HD[a] & WEAK) - (HD[b] & WEAK));
      let n = 0;
      // two triangles of one surface at a point (an inner edge or vertex, overlapping tiles) make a plain hit even if
      // both are edge hits: the surface surely covers the point, however it is cut; a drape copy adds no triangle
      for (let q = 0; q < tmpI.length; q++) {
        const h = tmpI[q], mh = HD[h] & MODM, sh = !(HD[h] & WEAK); let dup = false;
        for (let r = n - 1; r >= 0 && HY[tmpI[r]] - HY[h] <= tolMax; r--) {
          const g = tmpI[r], mg = HD[g] & MODM; if (HM[g] !== HM[h]) continue;
          const dy = HY[g] - HY[h];
          if (mg === mh) { if (dy <= tolY) { HD[g] = mg; dup = true; break; } continue; }
          if (dy > tolC) continue;
          if (isCopy[mh] && !isCopy[mg]) { if (sh) HD[g] = mg; dup = true; break; }                                   // a drape copy on its source surface
          if (isCopy[mg] && !isCopy[mh]) { if (!(HD[g] & WEAK)) HD[h] = mh; tmpI[r] = h; dup = true; break; } // the source keeps the label
        }
        if (!dup) tmpI[n++] = h;
      }
      // a deep stack keeps only its non-edge hits, so an edge hit cannot shift which hits are stored
      if (n > K) { let m = 0; for (let q = 0; q < n; q++) if (!(HD[tmpI[q]] & WEAK)) tmpI[m++] = tmpI[q]; n = m; }
      totalHits += n;
      ensure(1 + K * 8 + 4);
      buf[p++] = Math.min(n, 255);
      const put = (h) => { dv.setInt32(p, Math.round(HY[h] * 1000), true); dv.setUint16(p + 4, HM[h], true); dv.setUint16(p + 6, HD[h], true); p += 8; if (HD[h] & WEAK) edgeHits++; };
      if (n <= K) for (let q = 0; q < n; q++) put(tmpI[q]);
      else {
        deepSamples++;
        for (let q = 0; q < Hh; q++) put(tmpI[q]);
        for (let q = n - Hh; q < n; q++) put(tmpI[q]);
        let hh = 0x12345678;
        for (let q = Hh; q < n - Hh; q++) { const h = tmpI[q]; hh = fmix(hh ^ (Math.round(HY[h] / 0.05) | 0)); hh = fmix(hh ^ (HM[h] === 0xffff ? 0 : matHs[HM[h]])); hh = fmix(hh ^ modHs[HD[h] & MODM]); }
        dv.setUint32(p, hh >>> 0, true); p += 4;
      }
    }
    lattices.push({ name: L.name, n: L.n, data: b64enc(buf.subarray(0, p)) });
  }
  lap('pack');
  const regs = SG ? { C: SG.regs.C, L: SG.regs.L, counts: Object.fromEntries(Object.entries(SG.regs).map(([k, v]) => [k, v.length])) } : null;
  return {
    T, warn, stats: { ...stats, hits: totalHits, edgeHits, deepSamples, rasterTris, hitCap: HCAP, tickMs: tickRec, settle }, mats, matStable, mods, lattices, walk, modHash, renders,
    inst: { types, labels, data: b64enc(new Uint8Array(IR.buffer, 0, IRN * 4)), rec: REC }, regs,
  };
}

// =====================================================================================================================
// browser capture
async function capture(buildDir, seed, renders = true) {
  if (!fs.existsSync(path.join(buildDir, 'dev.html'))) die(`no build at ${buildDir} (dev.html missing)`);
  const { chromium } = createRequire(path.join(ROOT, 'tools/shot.mjs'))('playwright');
  // share tools/shot.mjs' browser slots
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
  const lat = buildLattices();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--max-old-space-size=6144'] });
  const t0 = Date.now();
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && errs.length < 50) errs.push(m.text().slice(0, 300)); });
    await page.addInitScript(initHook, { seed });
    const url = 'file://' + path.join(buildDir, 'dev.html') + `?cam=${CFG.p0[0]},1.7,${CFG.p0[1]},0,-30&` + CFG.url + (opt('q', '') ? '&' + opt('q') : ''); // --q=a=1&b=2: extra page parameters (e.g. perfpass=0)
    await page.goto(url, { timeout: 600000 });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000, polling: 1000 });
    const tLoad = Date.now() - t0;
    if (opt('inject')) { // test hook: run a script in the page before the capture (ctx = window.__ctx)
      const src = fs.readFileSync(path.resolve(opt('inject')), 'utf8');
      log('inject: ' + JSON.stringify(await page.evaluate(`(async () => { const ctx = window.__ctx; ${src}\n})()`)));
    }
    const C = CFG.cells, box = CFG.lattice.outFar.box;
    const cells = { size: C.size, x0: Math.floor(box[0] / C.size) * C.size, z0: Math.floor(box[1] / C.size) * C.size };
    cells.nx = Math.ceil((box[2] - cells.x0) / C.size); cells.nz = Math.ceil((box[3] - cells.z0) / C.size);
    const P = {
      p0: CFG.p0, cells, hitsKeep: K_HITS, tolY: TOL.y_mm / 1000, tolCopy: (TOL.copy_y_mm || TOL.y_mm) / 1000, copyRe: (CFG.copyModules || []).map((p) => globRe(p).source),
      walkLevels: CFG.walkLevels, xRing: CFG.zones.X, zoneRaster: zoneRaster(),
      renders: renders ? CFG.renders : [],
      lattices: Object.values(lat).map((L) => ({ name: L.name, step: L.step, x0: L.x0, z0: L.z0, nx: L.nx, nz: L.nz, n: L.n, mask: Buffer.from(L.mask).toString('base64') })),
    };
    const res = await page.evaluate(pageCapture, P);
    res.tLoad = tLoad; res.tCapture = Date.now() - t0 - tLoad; res.errors = errs; res.seed = seed; res.build = buildDir; res.url = url;
    res.buildSha = sha1(fs.readFileSync(path.join(buildDir, 'game.js'))).slice(0, 12);
    return res;
  } finally { await browser.close(); release(); }
}

// =====================================================================================================================
// decode a capture into comparable structures
function decodeCapture(cap) {
  const lat = buildLattices();
  const out = { mats: cap.mats, matStable: cap.matStable, mods: cap.mods, lat: {}, walk: {}, modHash: cap.modHash, renders: {} };
  for (const L of cap.lattices) {
    const def = lat[L.name]; const buf = Buffer.from(L.data, 'base64');
    if (!def || def.n !== L.n) throw new Error(`lattice ${L.name}: ${L.n} samples, expected ${def && def.n}`);
    const off = new Uint32Array(L.n + 1); let p = 0;
    for (let k = 0; k < L.n; k++) { off[k] = p; const n = buf[p]; p += 1 + (n <= K_HITS ? n * 8 : K_HITS * 8 + 4); }
    off[L.n] = p;
    if (p !== buf.length) throw new Error(`lattice ${L.name}: ${buf.length} bytes, parsed ${p}`);
    out.lat[L.name] = { def, buf, off };
  }
  for (const W of cap.walk) { const b = Buffer.from(W.data, 'base64'); out.walk[W.name] = { levels: W.levels, v: new Int32Array(b.buffer, b.byteOffset, b.length / 4) }; }
  for (const R of cap.renders || []) out.renders[R.name] = { ...R, rgb: Buffer.from(R.rgb, 'base64'), mask: Buffer.from(R.mask, 'base64') };
  const ib = Buffer.from(cap.inst.data, 'base64'), iv = new Int32Array(ib.buffer, ib.byteOffset, ib.length / 4), RC = cap.inst.rec;
  const inst = [];
  for (let k = 0; k + RC <= iv.length; k += RC) {
    inst.push({ t: cap.inst.types[iv[k]], label: cap.inst.labels[iv[k]], x: iv[k + 1], y: iv[k + 2], z: iv[k + 3], yaw: iv[k + 4], sx: iv[k + 5], sy: iv[k + 6], sz: iv[k + 7], col: iv[k + 8], hid: iv[k + 9], tilt: iv[k + 10], zone: zoneOf(iv[k + 1] / 1000, iv[k + 3] / 1000) });
  }
  out.inst = inst;
  out.regs = cap.regs;
  return out;
}
function readSample(D, L, k) { // -> {n, hits: [[y mm, material sig, module, material id, edge hit], ...], deep}
  const l = D.lat[L], b = l.buf, p0 = l.off[k], n = b[p0];
  const hits = []; let p = p0 + 1;
  const m = n <= K_HITS ? n : K_HITS;
  for (let q = 0; q < m; q++) { const y = b.readInt32LE(p), mi = b.readUInt16LE(p + 4), di = b.readUInt16LE(p + 6); hits.push([y, mi === 0xffff ? '-' : D.mats[mi], D.mods[di & 0x7fff], mi, di >> 15]); p += 8; }
  const deep = n > K_HITS ? b.readUInt32LE(p) : 0;
  return { n, hits, deep };
}
function rawSampleEqual(A, B, L, k) { // byte-identical records (with identical tables) are equal
  const a = A.lat[L], b = B.lat[L];
  if (a.off[k + 1] - a.off[k] !== b.off[k + 1] - b.off[k]) return false;
  return a.buf.compare(b.buf, b.off[k], b.off[k + 1], a.off[k], a.off[k + 1]) === 0;
}

// =====================================================================================================================
// comparisons
function makeMatEq(randomTex) {
  const rt = new Set(randomTex || []);
  return (A, ma, B, mb) => {
    if (ma === 0xffff || mb === 0xffff) return ma === mb;
    if (A.mats[ma] === B.mats[mb]) return true;
    return rt.has(A.matStable[ma]) && A.matStable[ma] === B.matStable[mb];
  };
}
function compareSamples(A, B, L, opts) { // -> [[k, kind]] kind: count | deep | height | material | module
  const n = A.lat[L].def.n, tolY = TOL.y_mm, tolC = Math.max(TOL.y_mm, TOL.copy_y_mm || 0), matEq = opts.matEq, sameTables = opts.sameTables;
  const diffs = [];
  // every hit of either capture that is not optional (an edge hit, a drape copy on its source) needs a partner of the
  // same material and module within the height tolerance in the other (an optional hit may be that partner)
  const strong = (hs) => hs.reduce((s, h) => s + (optionalHit(hs, h) ? 0 : 1), 0);
  const partners = (P, Q, rev) => {
    const used = new Array(Q.length).fill(false);
    for (const hp of P) {
      if (optionalHit(P, hp)) continue;
      let best = -1, why = null;
      for (let q = 0; q < Q.length; q++) {
        if (used[q]) continue; const hq = Q[q];
        const me = rev ? matEq(A, hq[3], B, hp[3]) : matEq(A, hp[3], B, hq[3]), mo = hp[2] === hq[2], dy = Math.abs(hp[0] - hq[0]) <= (isCopyMod(hp[2]) ? tolC : tolY);
        if (me && mo && dy) { best = q; break; }
        if (dy && !why) why = !mo ? 'module' : 'material';
      }
      if (best < 0) return why || (strong(P) !== strong(Q) && P.length !== Q.length ? 'count' : 'height');
      used[best] = true;
    }
    return null;
  };
  for (let k = 0; k < n; k++) {
    if (sameTables && rawSampleEqual(A, B, L, k)) continue;
    const a = readSample(A, L, k), b = readSample(B, L, k);
    let kind = null;
    if (a.n <= K_HITS && b.n <= K_HITS) kind = partners(a.hits, b.hits, false) || partners(b.hits, a.hits, true);
    else if (a.n !== b.n) kind = 'count';
    else {
      const used = new Array(b.hits.length).fill(false);
      for (const ha of a.hits) {
        let best = -1, why = 'height';
        for (let q = 0; q < b.hits.length; q++) {
          if (used[q]) continue; const hb = b.hits[q];
          const me = matEq(A, ha[3], B, hb[3]), mo = ha[2] === hb[2], dy = Math.abs(ha[0] - hb[0]) <= (isCopyMod(ha[2]) ? tolC : tolY);
          if (me && mo && dy) { best = q; break; }
          if (dy) why = !mo ? 'module' : 'material';
        }
        if (best < 0) { kind = why; break; }
        used[best] = true;
      }
      if (!kind && a.deep !== b.deep) kind = 'deep';
    }
    if (kind) diffs.push([k, kind]);
  }
  return diffs;
}
function sampleXZ(def, k) { // k-th sample of a lattice -> [x, z]
  if (!def._idx) { def._idx = new Uint32Array(def.n); let q = 0; for (let i = 0; i < def.mask.length; i++) if (def.mask[i]) def._idx[q++] = i; }
  const idx = def._idx[k]; return [def.x0 + (idx % def.nx) * def.step, def.z0 + Math.floor(idx / def.nx) * def.step];
}
function compareWalk(A, B, L) {
  const a = A.walk[L], b = B.walk[L], diffs = [];
  if (!a || !b) return diffs;
  const lev = a.levels;
  for (let k = 0; k < a.v.length / lev; k++) {
    for (let q = 0; q < lev; q++) {
      const va = a.v[k * lev + q], vb = b.v[k * lev + q];
      if (va === vb) continue;
      if (va === -2147483648 || vb === -2147483648 || Math.abs(va - vb) > TOL.walk_mm) { diffs.push([k, q, va, vb]); break; }
    }
  }
  return diffs;
}
// colliders: registrations -> segments split at the zone borders -> maximal collinear runs with the same height range
function segZonePieces(x1, z1, x2, z2) { // -> [[zone, t0, t1]]
  const ts = [0, 1];
  for (const Z of [ZX, ZR]) {
    const [bx0, bz0, bx1, bz1] = Z.bb;
    if (Math.max(x1, x2) < bx0 || Math.min(x1, x2) > bx1 || Math.max(z1, z2) < bz0 || Math.min(z1, z2) > bz1) continue;
    const r = Z.ring, n = r.length, dx = x2 - x1, dz = z2 - z1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = r[j][0], az = r[j][1], ex = r[i][0] - ax, ez = r[i][1] - az;
      const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-12) continue;
      const t = ((ax - x1) * ez - (az - z1) * ex) / den, u = ((ax - x1) * dz - (az - z1) * dx) / den;
      if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
    }
  }
  ts.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i + 1 < ts.length; i++) {
    if (ts[i + 1] - ts[i] < 1e-9) continue;
    const tm = (ts[i] + ts[i + 1]) / 2, zone = zoneOf(x1 + (x2 - x1) * tm, z1 + (z2 - z1) * tm);
    if (out.length && out[out.length - 1][0] === zone) out[out.length - 1][2] = ts[i + 1]; else out.push([zone, ts[i], ts[i + 1]]);
  }
  return out;
}
function canonColliders(regs) { // -> {X: [seg], IN: count, OUT: [seg]}; seg = [x1, z1, x2, z2, y0, y1, modules]
  const segs = { X: [], IN: [], OUT: [] };
  const add = (mod, y0, y1, ax, az, bx, bz) => {
    if (Math.hypot(bx - ax, bz - az) < 1e-6) return;
    for (const [zone, t0, t1] of segZonePieces(ax, az, bx, bz)) segs[zone].push([ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1, y0, y1, mod]);
  };
  for (const [mod, y0, y1, p] of regs.C) { const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; add(mod, y0, y1, p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]); } }
  for (const [mod, y0, y1, p] of regs.L) { const n = p.length / 2; for (let i = 1; i < n; i++) add(mod, y0, y1, p[(i - 1) * 2], p[(i - 1) * 2 + 1], p[i * 2], p[i * 2 + 1]); }
  const merge = (list) => {
    const groups = new Map();
    for (const s of list) {
      const [x1, z1, x2, z2] = s; let th = Math.atan2(z2 - z1, x2 - x1);
      if (th < 0) th += Math.PI; if (th >= Math.PI - 1e-9) th -= Math.PI;
      const ux = Math.cos(th), uz = Math.sin(th), c = -uz * x1 + ux * z1;
      let t1 = ux * x1 + uz * z1, t2 = ux * x2 + uz * z2; if (t1 > t2) [t1, t2] = [t2, t1];
      const key = `${s[4]}|${s[5]}|${Math.round(th * 2000)}|${Math.round(c * 200)}`;
      (groups.get(key) || groups.set(key, []).get(key)).push([t1, t2, th, c, s[6]]);
    }
    const out = [];
    for (const [key, arr] of groups) {
      const [y0, y1] = key.split('|').map(Number);
      arr.sort((a, b) => a[0] - b[0]);
      let cur = null;
      const flush = () => { if (cur) { const ux = Math.cos(cur[2]), uz = Math.sin(cur[2]), px = -uz * cur[3], pz = ux * cur[3]; out.push([px + ux * cur[0], pz + uz * cur[0], px + ux * cur[1], pz + uz * cur[1], y0, y1, [...cur[4]].sort().join('+')]); } };
      for (const g of arr) {
        if (cur && g[0] <= cur[1] + 0.002) { cur[1] = Math.max(cur[1], g[1]); cur[4].add(g[4]); }
        else { flush(); cur = [g[0], g[1], g[2], g[3], new Set([g[4]])]; }
      }
      flush();
    }
    return out;
  };
  return { X: merge(segs.X), IN: segs.IN.length, OUT: merge(segs.OUT) };
}
function compareSegs(a, b) { // -> {add: [...], rem: [...]} (endpoints within coll_mm, same height range, either direction)
  const tol = TOL.coll_mm / 1000;
  const idx = new Map(), used = new Uint8Array(b.length);
  const key = (x, z) => `${Math.floor(x)},${Math.floor(z)}`;
  b.forEach((s, i) => { for (const [x, z] of [[s[0], s[1]], [s[2], s[3]]]) { const k = key(x, z); (idx.get(k) || idx.set(k, []).get(k)).push(i); } });
  const near = (x, z) => { const out = new Set(); const cx = Math.floor(x), cz = Math.floor(z); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const i of idx.get(`${cx + dx},${cz + dz}`) || []) out.add(i); return out; };
  const rem = [];
  for (const s of a) {
    let hit = -1;
    for (const i of near(s[0], s[1])) {
      if (used[i]) continue; const t = b[i];
      if (t[4] !== s[4] || t[5] !== s[5]) continue;
      if ((Math.hypot(t[0] - s[0], t[1] - s[1]) <= tol && Math.hypot(t[2] - s[2], t[3] - s[3]) <= tol) || (Math.hypot(t[0] - s[2], t[1] - s[3]) <= tol && Math.hypot(t[2] - s[0], t[3] - s[1]) <= tol)) { hit = i; break; }
    }
    if (hit >= 0) used[hit] = 1; else rem.push(s);
  }
  return { add: b.filter((_, i) => !used[i]), rem };
}
function compareInst(a, b) { // instance lists of one zone -> {add, rem, changed}
  const tol = TOL.inst_mm;
  const cell = (r) => `${r.t}|${Math.floor(r.x / 1000)}|${Math.floor(r.z / 1000)}`;
  const m = new Map();
  b.forEach((r, i) => { const k = cell(r); (m.get(k) || m.set(k, []).get(k)).push(i); });
  const used = new Uint8Array(b.length), rem = [], changed = [];
  const same = (p, q) => Math.abs(p.x - q.x) <= tol && Math.abs(p.z - q.z) <= tol && Math.abs(p.y - q.y) <= tol;
  const props = (p, q) => Math.abs(p.yaw - q.yaw) <= 5 && Math.abs(p.sx - q.sx) <= 2 && Math.abs(p.sy - q.sy) <= 2 && Math.abs(p.sz - q.sz) <= 2 && p.col === q.col && p.tilt === q.tilt && p.hid === q.hid;
  for (const r of a) {
    let found = -1;
    const cx = Math.floor(r.x / 1000), cz = Math.floor(r.z / 1000);
    for (let dx = -1; dx <= 1 && found < 0; dx++) for (let dz = -1; dz <= 1 && found < 0; dz++) {
      for (const i of m.get(`${r.t}|${cx + dx}|${cz + dz}`) || []) if (!used[i] && same(r, b[i])) { found = i; break; }
    }
    if (found < 0) { rem.push(r); continue; }
    used[found] = 1; if (!props(r, b[found])) changed.push([r, b[found]]);
  }
  return { add: b.filter((_, i) => !used[i]), rem, changed };
}
function compareRender(A, B, unstable) {
  if (!A || !B) return null;
  if (A.w !== B.w || A.h !== B.h) return { error: `size ${A.w}x${A.h} -> ${B.w}x${B.h}`, diff: Infinity };
  const W = A.w, H = A.h, n = W * H, tol = TOL.px; let both = 0, diff = 0, shift = 0, maskLost = 0, maskGained = 0, unst = 0, maxd = 0;
  const diffMap = new Uint8Array(n); // 1 differs, 2 X no longer visible, 3 X newly visible, 4 differs but random-dependent, 5 edge moved one pixel
  const dist = (P, i, Q, j) => Math.max(Math.abs(P.rgb[i * 3] - Q.rgb[j * 3]), Math.abs(P.rgb[i * 3 + 1] - Q.rgb[j * 3 + 1]), Math.abs(P.rgb[i * 3 + 2] - Q.rgb[j * 3 + 2]));
  const nearby = (P, i, Q) => { // P's colour at pixel i appears in Q at one of the 8 pixels around i
    const x = i % W, y = (i - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      const yy = y + dy; if (yy < 0 || yy >= H) continue;
      for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if ((dx || dy) && xx >= 0 && xx < W && dist(P, i, Q, yy * W + xx) <= tol) return true; }
    }
    return false;
  };
  for (let i = 0; i < n; i++) {
    const ma = A.mask[i], mb = B.mask[i];
    if (ma && mb) {
      both++;
      const d = dist(A, i, B, i);
      if (d <= tol) continue;
      if (unstable && unstable[i]) { unst++; diffMap[i] = 4; }
      else if (nearby(B, i, A) && nearby(A, i, B)) { shift++; diffMap[i] = 5; } // a rasterised edge one pixel over
      else { diff++; diffMap[i] = 1; if (d > maxd) maxd = d; }
    } else if (ma) { maskLost++; diffMap[i] = 2; } else if (mb) { maskGained++; diffMap[i] = 3; }
  }
  return { both, diff, shift, maskLost, maskGained, unstable: unst, maxd, diffMap };
}

// PNG writer (diff images)
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, (h - 1 - y) * w * 3, (h - y) * w * 3); } // GL rows are bottom-up
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
function diffImage(B, cmp) { // current render, dimmed outside X; red differs, yellow X hidden now, cyan X newly visible, grey-blue random-dependent, violet edge moved one pixel
  const n = B.w * B.h, out = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) {
    const r = B.rgb[i * 3], g = B.rgb[i * 3 + 1], b = B.rgb[i * 3 + 2], d = cmp.diffMap[i];
    let o;
    if (d === 1) o = [255, 0, 0]; else if (d === 2) o = [255, 220, 0]; else if (d === 3) o = [0, 230, 230]; else if (d === 4) o = [90, 110, 160]; else if (d === 5) o = [190, 90, 255];
    else if (B.mask[i]) o = [r, g, b]; else o = [r * 0.3, g * 0.3, b * 0.3];
    out[i * 3] = o[0]; out[i * 3 + 1] = o[1]; out[i * 3 + 2] = o[2];
  }
  return png(B.w, B.h, out);
}

// =====================================================================================================================
// files
function globRe(p) { return new RegExp('^' + p.split('/').map((s) => s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')).join('/') + '$'); }
function matchesAny(f, pats) { return pats.some((p) => (p.endsWith('/') ? f.startsWith(p) : globRe(p).test(f))); }
const IGN = (CFG.ignore || []).map((p) => (p.startsWith('*/') ? { any: true, re: globRe(p.slice(2)) } : { any: false, re: globRe(p) }));
const ignored = (f) => IGN.some(({ any, re }) => { if (!any) return re.test(f); const parts = f.split('/'); for (let i = 1; i < parts.length; i++) if (re.test(parts.slice(i).join('/'))) return true; return false; });
function gitFiles(commit, pats) {
  const roots = [...new Set(pats.map((p) => (p.includes('*') ? p.slice(0, p.lastIndexOf('/') + 1) : p)))];
  const out = execFileSync('git', ['-C', ROOT, 'ls-tree', '-r', '-z', '--name-only', commit, '--', ...roots], { maxBuffer: 1 << 28 }).toString('utf8').split('\0').filter(Boolean);
  return out.filter((f) => matchesAny(f, pats) && !ignored(f)).sort();
}
function gitBlobs(commit, files) { // sha1 of each file's content at the commit (git show: reads, never writes)
  const out = {};
  for (const f of files) out[f] = sha1(execFileSync('git', ['-C', ROOT, 'show', `${commit}:${f}`], { maxBuffer: 1 << 30 }));
  return out;
}
function walkFiles(rel) { const abs = path.join(ROOT, rel), out = []; if (!fs.existsSync(abs)) return out; if (fs.statSync(abs).isFile()) return [rel];
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) { const r = rel.replace(/\/$/, '') + '/' + e.name; if (e.isDirectory()) out.push(...walkFiles(r + '/')); else out.push(r); } return out; }
function worktreeFiles(pats) {
  const set = new Set();
  for (const p of pats) {
    if (p.includes('*')) { const dir = p.slice(0, p.lastIndexOf('/') + 1); for (const f of walkFiles(dir)) if (globRe(p).test(f)) set.add(f); }
    else for (const f of walkFiles(p)) set.add(f);
  }
  return [...set].filter((f) => !ignored(f)).sort();
}
function checkFiles(base, pats) { // -> {changed, missing, added}
  const changed = [], missing = [];
  for (const [f, h] of Object.entries(base)) {
    const abs = path.join(ROOT, f);
    if (!fs.existsSync(abs)) { missing.push(f); continue; }
    if (sha1(fs.readFileSync(abs)) !== h) changed.push(f);
  }
  const added = worktreeFiles(pats).filter((f) => !(f in base));
  return { changed, missing, added };
}

// =====================================================================================================================
// baseline (de)serialisation: binary parts deflated + base64; images row-delta filtered first
const pack = (buf) => zlib.deflateSync(Buffer.isBuffer(buf) ? buf : Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength), { level: 9 }).toString('base64');
const unpack = (s) => zlib.inflateSync(Buffer.from(s, 'base64'));
function bitsetPack(bits) { const n = bits.length, b = Buffer.alloc(Math.ceil(n / 8)); for (let i = 0; i < n; i++) if (bits[i]) b[i >> 3] |= 1 << (i & 7); return pack(b); }
function bitsetUnpack(s, n) { const b = unpack(s), o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = (b[i >> 3] >> (i & 7)) & 1; return o; }
function packImg(rgb, w) { const o = Buffer.alloc(rgb.length); for (let i = 0; i < rgb.length; i++) o[i] = (i % (w * 3)) < 3 ? rgb[i] : (rgb[i] - rgb[i - 3]) & 255; return pack(o); }
function unpackImg(s, w) { const o = unpack(s); for (let i = 0; i < o.length; i++) if ((i % (w * 3)) >= 3) o[i] = (o[i] + o[i - 3]) & 255; return o; }
function maskedRGB(R) { // the colours of X and of the pixels right around it (the one-pixel shift test reads neighbours)
  const rgb = Buffer.from(R.rgb, 'base64'), m = Buffer.from(R.mask, 'base64'), W = R.w, H = R.h;
  const near = (i) => { const x = i % W, y = (i - x) / W; for (let yy = Math.max(0, y - 1); yy <= Math.min(H - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(W - 1, x + 1); xx++) if (m[yy * W + xx]) return true; return false; };
  for (let i = 0; i < m.length; i++) if (!m[i] && !near(i)) rgb[i * 3] = rgb[i * 3 + 1] = rgb[i * 3 + 2] = 0;
  return rgb;
}
function toBaselineData(cap) { // capture -> what the check needs
  return {
    mats: cap.mats, matStable: cap.matStable, mods: cap.mods, modHash: cap.modHash,
    lattices: cap.lattices.map((L) => ({ name: L.name, n: L.n, data: pack(Buffer.from(L.data, 'base64')) })),
    walk: cap.walk.map((W) => ({ name: W.name, levels: W.levels, data: pack(Buffer.from(W.data, 'base64')) })),
    inst: { types: cap.inst.types, labels: cap.inst.labels, rec: cap.inst.rec, data: pack(Buffer.from(cap.inst.data, 'base64')) },
    renders: (cap.renders || []).map((R) => ({ name: R.name, w: R.w, h: R.h, mpp: R.mpp, masked: R.masked, cam: R.cam, rgb: packImg(maskedRGB(R), R.w), mask: pack(Buffer.from(R.mask, 'base64')) })),
    regs: pack(Buffer.from(JSON.stringify(cap.regs))),
  };
}
function fromBaselineData(d) { // -> capture-like object for decodeCapture
  return {
    mats: d.mats, matStable: d.matStable, mods: d.mods, modHash: d.modHash, regs: JSON.parse(unpack(d.regs).toString('utf8')),
    lattices: d.lattices.map((L) => ({ name: L.name, n: L.n, data: unpack(L.data).toString('base64') })),
    walk: d.walk.map((W) => ({ name: W.name, levels: W.levels, data: unpack(W.data).toString('base64') })),
    inst: { types: d.inst.types, labels: d.inst.labels, rec: d.inst.rec, data: unpack(d.inst.data).toString('base64') },
    renders: d.renders.map((R) => ({ ...R, rgb: unpackImg(R.rgb, R.w).toString('base64'), mask: unpack(R.mask).toString('base64') })),
  };
}

// =====================================================================================================================
// full comparison of two decoded captures (A = baseline, B = current)
const DERIVED = (CFG.derivedModules || []).map(globRe);
const isDerived = (m) => DERIVED.some((re) => re.test(m));
const COPY = (CFG.copyModules || []).map(globRe), copyCache = new Map();
const isCopyMod = (m) => { let c = copyCache.get(m); if (c === undefined) { c = COPY.some((re) => re.test(m)); copyCache.set(m, c); } return c; };
const TOL_COPY = Math.max(TOL.y_mm, TOL.copy_y_mm || 0);
// a hit that may appear or vanish: an edge hit, or a drape copy lying within the copy tolerance (inclusive, exact mm)
// on a hit of the same material from another module in its own stack, i.e. on its source (the page merges those,
// but its float test can miss a copy that lies exactly at the tolerance)
const optionalHit = (hs, h) => !!h[4] || (isCopyMod(h[2]) && hs.some((g) => g !== h && g[3] === h[3] && !isCopyMod(g[2]) && Math.abs(g[0] - h[0]) <= TOL_COPY));
function compareAll(A, B, base) {
  const unst = base.unstable || {};
  const matEq = makeMatEq(unst.randomTex);
  const sameTables = A.mats.length === B.mats.length && A.mats.every((m, i) => m === B.mats[i]) && A.mods.length === B.mods.length && A.mods.every((m, i) => m === B.mods[i]);
  const R = { X: {}, OUT: {}, IN: {} };
  const surf = (L) => {
    const d = compareSamples(A, B, L, { matEq, sameTables });
    const us = unst.lat && unst.lat[L] ? bitsetUnpack(unst.lat[L], A.lat[L].def.n) : null;
    const gated = [], noted = [];
    for (const x of d) (us && us[x[0]] ? noted : gated).push(x);
    return { n: A.lat[L].def.n, diff: gated, unstable: noted };
  };
  R.X.surf = surf('X'); R.OUT.surfNear = surf('outNear'); R.OUT.surfFar = surf('outFar'); R.IN.surf = surf('IN');
  const walk = (L) => {
    const d = compareWalk(A, B, L), us = unst.walk && unst.walk[L] ? bitsetUnpack(unst.walk[L], A.lat[L].def.n) : null;
    return { n: A.lat[L].def.n, diff: d.filter((x) => !(us && us[x[0]])), unstable: d.filter((x) => us && us[x[0]]) };
  };
  R.X.walk = walk('X'); R.OUT.walkNear = walk('outNear'); R.OUT.walkFar = walk('outFar'); R.IN.walk = walk('IN');
  const ca = canonColliders(A.regs), cb = canonColliders(B.regs);
  const segKey = (s) => s.slice(0, 6).map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)).join(',');
  const unstSeg = new Set(unst.coll || []);
  for (const z of ['X', 'OUT']) {
    const d = compareSegs(ca[z], cb[z]);
    R[z].coll = { n: ca[z].length, nNow: cb[z].length, add: d.add.filter((s) => !unstSeg.has(segKey(s))), rem: d.rem.filter((s) => !unstSeg.has(segKey(s))) };
  }
  R.IN.coll = { n: ca.IN, nNow: cb.IN };
  R._segKey = segKey;
  const instKey = (r) => `${r.t}|${Math.round(r.x / 100)}|${Math.round(r.z / 100)}`;
  const unstInst = new Set(unst.inst || []);
  for (const z of ['X', 'OUT']) {
    const a = A.inst.filter((r) => r.zone === z), b = B.inst.filter((r) => r.zone === z);
    const d = compareInst(a, b);
    const isU = (r) => unstInst.has(instKey(r));
    R[z].inst = { n: a.length, nNow: b.length, add: d.add.filter((r) => !isU(r)), rem: d.rem.filter((r) => !isU(r)), changed: d.changed.filter(([r]) => !isU(r)) };
  }
  R._instKey = instKey;
  const cnt = (list) => { const m = {}; for (const r of list) if (r.zone === 'IN') m[r.label] = (m[r.label] || 0) + 1; return m; };
  R.IN.inst = { base: cnt(A.inst), now: cnt(B.inst) };
  // modules
  const za = {}, zb = {};
  for (const [m, z] of Object.entries(A.modHash)) za[m] = { X: !!z[1], IN: !!z[2], OUT: !!z[3] };
  for (const [m, z] of Object.entries(B.modHash)) zb[m] = { X: !!z[1], IN: !!z[2], OUT: !!z[3] };
  const strict = new Set(CFG.strictModules), unstMod = unst.mod || {};
  const mods = { strict: [], xOnly: [], outOnly: [], notes: [], added: [], removed: [] };
  const ZN = ['all', 'X', 'IN', 'OUT'];
  for (const m of new Set([...Object.keys(A.modHash), ...Object.keys(B.modHash)])) {
    const a = A.modHash[m], b = B.modHash[m];
    if (!a || !b) {
      const e = { m, zones: Object.entries((a ? za : zb)[m]).filter(([, v]) => v).map(([k]) => k), tris: (a || b)[0] && (a || b)[0][0] };
      if (strict.has(m)) mods.strict.push({ ...e, what: a ? 'removed' : 'added' }); else (a ? mods.removed : mods.added).push(e);
      continue;
    }
    const u = unstMod[m] || { geo: [], mat: [] };
    const cmpZ = (zi) => { const p = a[zi], q = b[zi]; if (!p && !q) return null; let r = null; if (!p || !q || p[0] !== q[0] || p[1] !== q[1]) r = 'geo'; else if (p[2] !== q[2]) r = 'mat'; if (r && (u.geo.includes(zi) || (r === 'mat' && u.mat.includes(zi)))) r = null; return r; };
    const ch = [0, 1, 2, 3].map(cmpZ);
    if (!ch[0] && !ch[1] && !ch[2] && !ch[3]) continue;
    const e = { m, what: ch[0] || ch[1] || ch[2] || ch[3], zones: [1, 2, 3].filter((zi) => ch[zi]).map((zi) => ZN[zi]), tris: [a[0] && a[0][0], b[0] && b[0][0]] };
    if (strict.has(m)) { if (ch[0]) mods.strict.push(e); continue; }
    if (!za[m].IN && !zb[m].IN && !isDerived(m)) { if (ch[1]) mods.xOnly.push({ ...e, what: ch[1] }); if (ch[3]) mods.outOnly.push({ ...e, what: ch[3] }); }
    else mods.notes.push({ ...e, why: isDerived(m) ? 'derived' : 'reaches into the region' });
  }
  gateModuleSet(mods, A.modHash, B.modHash);
  R.mods = mods;
  R.render = {};
  for (const name of Object.keys(A.renders)) {
    if (!B.renders[name]) { R.render[name] = Object.keys(B.renders).length ? { error: 'missing', diff: Infinity } : null; continue; }
    const us = unst.render && unst.render[name] ? bitsetUnpack(unst.render[name], A.renders[name].w * A.renders[name].h) : null;
    R.render[name] = compareRender(A.renders[name], B.renders[name], us);
  }
  return R;
}
// a module that is new or gone and does not reach into the region changes X / OUT by its triangles there (same rule
// as for a changed module); one that only changed its name (same triangles and materials) is a note
function gateModuleSet(mods, HA, HB) {
  const sig = (h) => (h && h[0] ? h[0].join(':') : '');
  const goneSig = new Set(mods.removed.map((e) => sig(HA[e.m]))), newSig = new Set(mods.added.map((e) => sig(HB[e.m])));
  for (const [list, H, other, what] of [[mods.added, HB, goneSig, 'added'], [mods.removed, HA, newSig, 'removed']]) {
    for (const e of list) {
      if (e.zones.includes('IN') || isDerived(e.m)) e.why = isDerived(e.m) ? 'derived' : 'reaches into the region';
      else if (sig(H[e.m]) && other.has(sig(H[e.m]))) e.why = 'renamed (same triangles)';
      else { if (e.zones.includes('X')) mods.xOnly.push({ ...e, what }); if (e.zones.includes('OUT')) mods.outOnly.push({ ...e, what }); }
    }
  }
  return mods;
}
function verdict(R, files) {
  const xf = [], of = [], s = (l) => l.length;
  if (s(R.X.surf.diff)) xf.push(`surfaces: ${s(R.X.surf.diff)} of ${R.X.surf.n} samples differ`);
  if (s(R.X.walk.diff)) xf.push(`walkable: ${s(R.X.walk.diff)} samples differ`);
  if (s(R.X.coll.add) + s(R.X.coll.rem)) xf.push(`colliders: +${s(R.X.coll.add)} / -${s(R.X.coll.rem)} segments`);
  if (s(R.X.inst.add) + s(R.X.inst.rem) + s(R.X.inst.changed)) xf.push(`instances: +${s(R.X.inst.add)} / -${s(R.X.inst.rem)} / ~${s(R.X.inst.changed)}`);
  if (s(R.mods.strict)) xf.push(`Snell modules changed: ${R.mods.strict.map((x) => `${x.m} (${x.what})`).join(', ')}`);
  if (s(R.mods.xOnly)) xf.push(`module triangles inside X changed: ${R.mods.xOnly.map((x) => `${x.m} (${x.what})`).join(', ')}`);
  for (const [name, r] of Object.entries(R.render)) {
    if (r && (r.error || r.diff > TOL.pxFailCount)) xf.push(`render ${name}: ${r.error || r.diff + ' px differ'}`);
    else if (r && r.shift > PX_SHIFT_MAX) xf.push(`render ${name}: ${r.shift} px moved by one pixel (more than ${PX_SHIFT_MAX})`);
  }
  if (files) { const f = files.never; if (f.changed.length + f.missing.length) xf.push(`never-touch files: ${f.changed.length} changed, ${f.missing.length} missing`); }
  const so = s(R.OUT.surfNear.diff) + s(R.OUT.surfFar.diff);
  if (so) of.push(`surfaces: ${so} samples differ (near ${s(R.OUT.surfNear.diff)}, far ${s(R.OUT.surfFar.diff)})`);
  const wo = s(R.OUT.walkNear.diff) + s(R.OUT.walkFar.diff);
  if (wo) of.push(`walkable: ${wo} samples differ`);
  if (s(R.OUT.coll.add) + s(R.OUT.coll.rem)) of.push(`colliders: +${s(R.OUT.coll.add)} / -${s(R.OUT.coll.rem)} segments`);
  if (s(R.OUT.inst.add) + s(R.OUT.inst.rem) + s(R.OUT.inst.changed)) of.push(`instances: +${s(R.OUT.inst.add)} / -${s(R.OUT.inst.rem)} / ~${s(R.OUT.inst.changed)}`);
  if (s(R.mods.outOnly)) of.push(`module triangles outside the region changed: ${R.mods.outOnly.map((x) => `${x.m} (${x.what})`).join(', ')}`);
  if (files) { const f = files.out; if (f.changed.length + f.missing.length) of.push(`accepted OUT site files: ${f.changed.length} changed, ${f.missing.length} missing`); }
  return { xf, of };
}

// =====================================================================================================================
// report helpers
function clusters(def, diffs, cell = 8) { // differing samples grouped into cell x cell m blocks
  const m = new Map();
  for (const [k, kind] of diffs) {
    const [x, z] = sampleXZ(def, k); const key = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
    const e = m.get(key) || { x0: Math.floor(x / cell) * cell, z0: Math.floor(z / cell) * cell, n: 0, kinds: {}, k };
    e.n++; e.kinds[kind] = (e.kinds[kind] || 0) + 1; m.set(key, e);
  }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
const shortMat = (s) => { const p = String(s).split('|'); return p[0] === '-' ? '-' : `${p[0].replace('Material', '')}${p[1] ? ' "' + p[1] + '"' : ''} #${p[2] || ''}${/\|:H(\||$)/.test(s) ? ' hidden' : ''}`; };
const fmtHit = (h) => `${(h[0] / 1000).toFixed(3)} ${h[2]} ${shortMat(h[1])}${h[4] ? ' ~edge' : ''}`;
function sampleStory(A, B, L, k) { const a = readSample(A, L, k), b = readSample(B, L, k); return { before: a.hits.map(fmtHit), after: b.hits.map(fmtHit), nBefore: a.n, nAfter: b.n }; }
function modsInDiff(A, B, L, diffs, max = 5000) { // modules of the hits that differ, baseline (gone) / current (new)
  const gone = {}, now = {};
  for (const [k] of diffs.slice(0, max)) {
    const a = readSample(A, L, k), b = readSample(B, L, k);
    const ka = a.hits.map((h) => h[2] + '@' + h[0] + shortMat(h[1])), kb = b.hits.map((h) => h[2] + '@' + h[0] + shortMat(h[1]));
    for (const h of a.hits) if (!optionalHit(a.hits, h) && !kb.includes(h[2] + '@' + h[0] + shortMat(h[1]))) gone[h[2]] = (gone[h[2]] || 0) + 1;
    for (const h of b.hits) if (!optionalHit(b.hits, h) && !ka.includes(h[2] + '@' + h[0] + shortMat(h[1]))) now[h[2]] = (now[h[2]] || 0) + 1;
  }
  return { gone, new: now };
}

// =====================================================================================================================
// main
async function getCapture(seed) {
  if (opt('from-capture')) {
    const f = opt('from-capture').replace('%s', String(seed)); log(`using saved capture ${f}`);
    const c = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (c.format !== FORMAT) die(`saved capture ${f} has layout ${c.format || 1}, this guard reads ${FORMAT}: capture again`);
    return c;
  }
  if (!BUILD) die('--build=<dir> is required');
  const cap = await capture(BUILD, seed, !flag('no-render'));
  cap.format = FORMAT;
  const st = cap.stats.settle;
  if (st) log(`settle: ${(st.ms / 1000).toFixed(1)} s, ${st.frames} frames; material library sets pending ${st.lib0 ? st.lib0.pending : '-'} at ready -> ${st.lib ? st.lib.pending : '-'} (bound ${st.lib ? st.lib.bound : '-'}, errors ${st.lib ? st.lib.errors : '-'})`);
  log(`capture (seed ${seed}): page load ${(cap.tLoad / 1000).toFixed(0)} s, sampling ${(cap.tCapture / 1000).toFixed(0)} s [${Object.entries(cap.T).map(([k, v]) => k + ' ' + (v / 1000).toFixed(1)).join(', ')}]; ${cap.stats.meshes} meshes (${cap.stats.hiddenMeshes} hidden), ${cap.stats.tris} tris, ${cap.stats.inst} instances, ${cap.stats.hits} hits (${cap.stats.edgeHits || 0} at triangle edges, ${cap.stats.deepSamples} deep stacks), ${cap.errors.length} page errors`);
  if (cap.warn.length) log('  page warnings: ' + cap.warn.slice(0, 5).join(' | '));
  if (opt('save-capture')) fs.writeFileSync(opt('save-capture').replace('%s', String(seed)), JSON.stringify(cap));
  return cap;
}

if (MODE === 'capture') {
  if (!opt('save-capture')) die('--capture-only needs --save-capture=<file>');
  await getCapture(+opt('seed', CFG.seeds[0]));
  log(`done in ${((Date.now() - T_START) / 1000).toFixed(0)} s`);
  process.exit(0);
}

if (MODE === 'record') {
  const commit = opt('commit', CFG.baselineCommit);
  const runs = Math.max(1, +opt('runs', 2));
  const seeds = CFG.seeds.slice(0, runs);
  while (seeds.length < runs) seeds.push(seeds.length * 7919 + 17);
  const neverFiles = gitFiles(commit, CFG.neverTouch), outFiles = gitFiles(commit, CFG.acceptedOut);
  const files = { never: gitBlobs(commit, neverFiles), out: gitBlobs(commit, outFiles) };
  log(`files at ${commit}: ${neverFiles.length} never-touch, ${outFiles.length} accepted-OUT`);
  const caps = [];
  for (const s of seeds) caps.push(await getCapture(s));
  const A = decodeCapture(caps[0]);
  // random-dependent parts: what differs between captures with different Math.random seeds (reported, not gated)
  const unst = { lat: {}, walk: {}, render: {}, randomTex: [], coll: [], inst: [], mod: {} };
  for (let r = 1; r < caps.length; r++) {
    const B = decodeCapture(caps[r]);
    const sa = new Map(), sb = new Map();
    A.mats.forEach((m, i) => (sa.get(A.matStable[i]) || sa.set(A.matStable[i], new Set()).get(A.matStable[i])).add(m));
    B.mats.forEach((m, i) => (sb.get(B.matStable[i]) || sb.set(B.matStable[i], new Set()).get(B.matStable[i])).add(m));
    for (const [k, v] of sa) { const w = sb.get(k); if (w && [...v].sort().join() !== [...w].sort().join() && !unst.randomTex.includes(k)) unst.randomTex.push(k); }
    const R = compareAll(A, B, { unstable: { randomTex: unst.randomTex } });
    const setBits = (obj, L, res) => { if (!res.diff.length) return; const bits = obj[L] ? bitsetUnpack(obj[L], res.n) : new Uint8Array(res.n); for (const [k] of res.diff) bits[k] = 1; obj[L] = bitsetPack(bits); };
    for (const [L, res] of [['X', R.X.surf], ['outNear', R.OUT.surfNear], ['outFar', R.OUT.surfFar], ['IN', R.IN.surf]]) setBits(unst.lat, L, res);
    for (const [L, res] of [['X', R.X.walk], ['outNear', R.OUT.walkNear], ['outFar', R.OUT.walkFar], ['IN', R.IN.walk]]) setBits(unst.walk, L, res);
    for (const z of ['X', 'OUT']) {
      for (const sg of [...R[z].coll.add, ...R[z].coll.rem]) unst.coll.push(R._segKey(sg));
      for (const it of [...R[z].inst.add, ...R[z].inst.rem, ...R[z].inst.changed.map((p) => p[0])]) unst.inst.push(R._instKey(it));
    }
    for (const e of [...R.mods.strict, ...R.mods.xOnly, ...R.mods.outOnly, ...R.mods.notes]) {
      const a = A.modHash[e.m], b = B.modHash[e.m]; if (!a || !b) continue;
      const u = unst.mod[e.m] || (unst.mod[e.m] = { geo: [], mat: [] });
      for (let zi = 0; zi < 4; zi++) { const p = a[zi], q = b[zi]; if (!p && !q) continue; if (!p || !q || p[1] !== q[1] || p[0] !== q[0]) { if (!u.geo.includes(zi)) u.geo.push(zi); } else if (p[2] !== q[2] && !u.mat.includes(zi)) u.mat.push(zi); }
    }
    for (const [name, rr] of Object.entries(R.render)) {
      if (!rr || rr.error) continue; const n = A.renders[name].w * A.renders[name].h;
      const bits = unst.render[name] ? bitsetUnpack(unst.render[name], n) : new Uint8Array(n);
      let c = 0; for (let i = 0; i < n; i++) if (rr.diffMap[i] === 1 || rr.diffMap[i] === 2 || rr.diffMap[i] === 3) { bits[i] = 1; c++; }
      if (c) unst.render[name] = bitsetPack(bits);
    }
    const V = verdict(R, null);
    log(`seed ${seeds[0]} vs ${seeds[r]} (random-dependent, reported as notes later): ${V.xf.length + V.of.length ? [...V.xf.map((x) => 'X ' + x), ...V.of.map((x) => 'OUT ' + x)].join('; ') : 'none'}; IN surfaces ${R.IN.surf.diff.length}; textures ${unst.randomTex.length}; module notes ${R.mods.notes.map((x) => x.m).join(', ') || 'none'}`);
  }
  const c0 = caps[0];
  const lat = buildLattices();
  const out = {
    about: 'Snell guard baseline (tools/gate/snellguard.mjs). Recorded with --record; do not edit by hand.',
    format: FORMAT, created: new Date().toISOString(), commit, build: BUILD ? path.basename(BUILD) : '(saved capture)', buildSha: c0.buildSha, cfgHash: CFG_HASH, url: c0.url, seed: seeds[0], seedsTried: seeds,
    samples: Object.fromEntries(Object.entries(lat).map(([k, L]) => [k, L.n])), stats: c0.stats, pageErrors: c0.errors.slice(0, 20),
    files, unstable: unst, data: toBaselineData(c0),
  };
  fs.writeFileSync(BASE_FILE, JSON.stringify(out));
  log(`baseline -> ${path.relative(ROOT, BASE_FILE)} (${(fs.statSync(BASE_FILE).size / 1e6).toFixed(2)} MB), ${((Date.now() - T_START) / 1000).toFixed(0)} s`);
  process.exit(0);
}

// ---- check
if (!fs.existsSync(BASE_FILE)) die(`no baseline ${BASE_FILE} (run --record first)`);
const base = JSON.parse(fs.readFileSync(BASE_FILE, 'utf8'));
if ((base.format || 1) !== FORMAT) die(`baseline ${BASE_FILE} has layout ${base.format || 1}, this guard reads ${FORMAT}: re-record it`);
if (base.cfgHash !== CFG_HASH) die(`baseline was recorded with another snell-zones.json (${base.cfgHash} vs ${CFG_HASH}): re-record`);
const cap = await getCapture(base.seed);
const A = decodeCapture(fromBaselineData(base.data)), B = decodeCapture(cap);
const R = compareAll(A, B, base);
const files = { never: checkFiles(base.files.never, CFG.neverTouch), out: checkFiles(base.files.out, CFG.acceptedOut) };
const V = verdict(R, files);
const exit = V.xf.length ? 1 : V.of.length ? 2 : 0;

// ---- report
const imgDir = opt('imgdir') ? path.resolve(opt('imgdir')) : REPORT ? path.dirname(REPORT) : path.join(os.tmpdir(), 'snellguard');
fs.mkdirSync(imgDir, { recursive: true });
const stem = REPORT ? path.basename(REPORT).replace(/\.json$/, '') : 'snellguard';
const imgs = {};
for (const [name, r] of Object.entries(R.render)) if (r && !r.error) { const f = path.join(imgDir, `${stem}-${name}-diff.png`); fs.writeFileSync(f, diffImage(B.renders[name], r)); imgs[name] = f; }
const lines = [], P = (s) => lines.push(s);
const pct = (a, b) => (b ? (100 * a / b).toFixed(2) + ' %' : '-');
const SX = R.X;
P(`snellguard --check  build ${BUILD || opt('from-capture')} (game.js ${cap.buildSha})  vs baseline ${base.commit} (${base.build}, recorded ${base.created.slice(0, 16)})`);
P(`capture: page load ${(cap.tLoad / 1000).toFixed(0)} s + sampling ${(cap.tCapture / 1000).toFixed(0)} s; ${cap.stats.meshes} meshes, ${(cap.stats.tris / 1e6).toFixed(2)}M triangles, ${cap.stats.inst} instances; page errors: ${cap.errors.length}${cap.errors.length ? ' (first: ' + cap.errors[0].slice(0, 140) + ')' : ''}`);
P(`X   Snell exclusion zone ................................................ ${V.xf.length ? 'FAIL' : 'PASS'}`);
P(`    surfaces   ${SX.surf.diff.length} of ${SX.surf.n} samples (0.25 m) differ${SX.surf.unstable.length ? `; ${SX.surf.unstable.length} random-dependent samples differ (not gated)` : ''}`);
P(`    walkable   ${SX.walk.diff.length} samples differ (up to ${CFG.walkLevels.X} levels)`);
P(`    colliders  ${SX.coll.n} merged segments: +${SX.coll.add.length} / -${SX.coll.rem.length}`);
P(`    instances  ${SX.inst.n} -> ${SX.inst.nNow}: +${SX.inst.add.length} / -${SX.inst.rem.length} / changed ${SX.inst.changed.length}`);
P(`    modules    Snell modules (${CFG.strictModules.length}, exact): ${R.mods.strict.length ? R.mods.strict.map((x) => `${x.m} ${x.what}`).join(', ') : 'identical'}; X part of modules outside the region: ${R.mods.xOnly.length ? R.mods.xOnly.map((x) => `${x.m} (${x.what})`).join(', ') : 'identical'}`);
P(`    render     ${Object.entries(R.render).map(([k, r]) => `${k} ${r ? (r.error || `${r.diff} of ${r.both} px differ${r.shift ? ` (+${r.shift} one-pixel edge shifts)` : ''}${r.unstable ? ` (+${r.unstable} random-dependent, not gated)` : ''}`) : 'skipped'}`).join(', ')} (> ${TOL.px}/255; fail above ${TOL.pxFailCount} px or ${PX_SHIFT_MAX} one-pixel shifts)`);
P(`    files      ${Object.keys(base.files.never).length} never-touch files: ${files.never.changed.length} changed, ${files.never.missing.length} missing${files.never.added.length ? `; ${files.never.added.length} new (note)` : ''}`);
P(`OUT outside the region ................................................. ${V.of.length ? 'FAIL' : 'PASS'}`);
P(`    surfaces   near (1 m, ${R.OUT.surfNear.n}) ${R.OUT.surfNear.diff.length} differ, far (4 m, ${R.OUT.surfFar.n}) ${R.OUT.surfFar.diff.length} differ${R.OUT.surfNear.unstable.length + R.OUT.surfFar.unstable.length ? `; ${R.OUT.surfNear.unstable.length + R.OUT.surfFar.unstable.length} random-dependent (not gated)` : ''}`);
P(`    walkable   near ${R.OUT.walkNear.diff.length}, far ${R.OUT.walkFar.diff.length} differ`);
P(`    colliders  ${R.OUT.coll.n} merged segments: +${R.OUT.coll.add.length} / -${R.OUT.coll.rem.length}`);
P(`    instances  ${R.OUT.inst.n} -> ${R.OUT.inst.nNow}: +${R.OUT.inst.add.length} / -${R.OUT.inst.rem.length} / changed ${R.OUT.inst.changed.length}`);
P(`    modules    outside-the-region parts: ${R.mods.outOnly.length ? R.mods.outOnly.map((x) => `${x.m} (${x.what})`).join(', ') : 'identical'}`);
P(`    files      ${Object.keys(base.files.out).length} accepted-site files: ${files.out.changed.length} changed, ${files.out.missing.length} missing`);
P(`IN  rebuild region (changes allowed; summary)`);
P(`    surfaces   ${R.IN.surf.diff.length} of ${R.IN.surf.n} samples (2 m) changed (${pct(R.IN.surf.diff.length, R.IN.surf.n)}); walkable ${R.IN.walk.diff.length} changed; collider segments ${R.IN.coll.n} -> ${R.IN.coll.nNow}`);
const instIN = Object.keys({ ...R.IN.inst.base, ...R.IN.inst.now }).filter((k) => (R.IN.inst.base[k] || 0) !== (R.IN.inst.now[k] || 0));
P(`    instances  ${instIN.length ? instIN.slice(0, 12).map((k) => `${k} ${R.IN.inst.base[k] || 0} -> ${R.IN.inst.now[k] || 0}`).join(', ') + (instIN.length > 12 ? ` (+${instIN.length - 12} more)` : '') : 'same counts per type'}`);
P(`    modules    changed: ${R.mods.notes.length ? R.mods.notes.map((x) => `${x.m} [${x.zones.join('/')}]`).join(', ') : 'none'}; new: ${R.mods.added.some((x) => x.why) ? R.mods.added.filter((x) => x.why).map((x) => `${x.m} [${x.zones.join('/')}]${x.why.startsWith('renamed') ? ' renamed' : ''}`).join(', ') : 'none'}; gone: ${R.mods.removed.some((x) => x.why) ? R.mods.removed.filter((x) => x.why).map((x) => x.m).join(', ') : 'none'}`);
const detail = {};
const addDetail = (zone, L, res, label) => {
  if (!res.diff.length) return;
  const def = A.lat[L].def, cl = clusters(def, res.diff), md = modsInDiff(A, B, L, res.diff);
  const ex = cl.slice(0, 8).map((c) => { const [x, z] = sampleXZ(def, c.k); return { at: [+x.toFixed(2), +z.toFixed(2)], block: [c.x0, c.z0], n: c.n, kinds: c.kinds, ...sampleStory(A, B, L, c.k) }; });
  (detail[zone] || (detail[zone] = {}))[label] = { n: res.diff.length, blocks: cl.length, examples: ex, modules: md, blockList: cl.slice(0, 200).map((c) => [c.x0, c.z0, c.n]) };
  P(`  ${zone} ${label}: ${res.diff.length} samples in ${cl.length} blocks of 8 m; hits gone by module ${JSON.stringify(md.gone)}; new ${JSON.stringify(md.new)}`);
  for (const e of ex.slice(0, 4)) P(`      (${e.at[0]}, ${e.at[1]}): ${e.n} in its block ${JSON.stringify(e.kinds)}\n        before ${e.before.slice(0, 4).join(' / ')}${e.nBefore > 4 ? ' ...' : ''}\n        now    ${e.after.slice(0, 4).join(' / ')}${e.nAfter > 4 ? ' ...' : ''}`);
};
if (V.xf.length || V.of.length) P('details:');
addDetail('X', 'X', R.X.surf, 'surfaces');
addDetail('OUT', 'outNear', R.OUT.surfNear, 'surfaces near');
addDetail('OUT', 'outFar', R.OUT.surfFar, 'surfaces far');
for (const [z, L, res] of [['X', 'X', R.X.walk], ['OUT', 'outNear', R.OUT.walkNear], ['OUT', 'outFar', R.OUT.walkFar]]) if (res.diff.length) {
  const ex = res.diff.slice(0, 4).map(([k, q, va, vb]) => { const [x, zz] = sampleXZ(A.lat[L].def, k); return `(${x.toFixed(2)}, ${zz.toFixed(2)}) level ${q}: ${va === -2147483648 ? '-' : va / 1000} -> ${vb === -2147483648 ? '-' : vb / 1000}`; });
  P(`  ${z} walkable (${L}): ${res.diff.length} samples, e.g. ${ex.join('; ')}`);
}
const fs2 = (sg) => `[${sg.slice(0, 4).map((v) => v.toFixed(2)).join(',')} y ${sg[4]}..${sg[5]} ${sg[6]}]`;
const fi = (r) => `${r.label}@(${(r.x / 1000).toFixed(2)}, ${(r.y / 1000).toFixed(2)}, ${(r.z / 1000).toFixed(2)})`;
for (const z of ['X', 'OUT']) {
  const c = R[z].coll; if (c.add.length + c.rem.length) P(`  ${z} colliders: gone ${c.rem.slice(0, 3).map(fs2).join(' ')}${c.rem.length > 3 ? ' ...' : ''}; new ${c.add.slice(0, 3).map(fs2).join(' ')}${c.add.length > 3 ? ' ...' : ''}`);
  const i = R[z].inst; if (i.add.length + i.rem.length + i.changed.length) P(`  ${z} instances: gone ${i.rem.slice(0, 3).map(fi).join(' ')}${i.rem.length > 3 ? ' ...' : ''}; new ${i.add.slice(0, 3).map(fi).join(' ')}${i.add.length > 3 ? ' ...' : ''}; changed ${i.changed.slice(0, 2).map(([p]) => fi(p)).join(' ')}`);
}
if (files.never.changed.length + files.never.missing.length) P(`  never-touch files: changed ${files.never.changed.join(', ') || '-'}; missing ${files.never.missing.join(', ') || '-'}`);
if (files.never.added.length) P(`  note: new files in never-touch folders: ${files.never.added.slice(0, 8).join(', ')}`);
if (files.out.changed.length + files.out.missing.length) P(`  accepted OUT files: changed ${files.out.changed.join(', ') || '-'}; missing ${files.out.missing.join(', ') || '-'}`);
for (const [name, r] of Object.entries(R.render)) if (r && !r.error && (r.maskLost + r.maskGained > 50)) P(`  note: render ${name}: ${r.maskLost} X pixels now hidden by something in front, ${r.maskGained} newly visible (occlusion from outside X; not gated)`);
if (Object.keys(imgs).length) P(`render diff images: ${Object.values(imgs).join(', ')}`);
P(V.xf.length ? `RESULT: FAIL X (exit 1): ${V.xf.join('; ')}${V.of.length ? ' | also OUT: ' + V.of.join('; ') : ''}` : V.of.length ? `RESULT: FAIL OUT (exit 2): ${V.of.join('; ')}` : 'RESULT: PASS (exit 0)');
P(`runtime ${((Date.now() - T_START) / 1000).toFixed(0)} s`);
log(lines.join('\n'));
if (REPORT) {
  const strip = (r) => r && { ...r, diffMap: undefined };
  const J = {
    result: exit === 0 ? 'PASS' : exit === 1 ? 'FAIL_X' : 'FAIL_OUT', exit, failX: V.xf, failOUT: V.of, build: BUILD, buildSha: cap.buildSha, baseline: { commit: base.commit, created: base.created, build: base.build, buildSha: base.buildSha },
    runtimeSec: Math.round((Date.now() - T_START) / 1000), capture: { loadSec: Math.round(cap.tLoad / 1000), samplingSec: Math.round(cap.tCapture / 1000), T: cap.T, stats: cap.stats, pageErrors: cap.errors, warnings: cap.warn },
    X: { surfDiff: SX.surf.diff.length, surfUnstable: SX.surf.unstable.length, walkDiff: SX.walk.diff.length, coll: { n: SX.coll.n, add: SX.coll.add, rem: SX.coll.rem }, inst: { n: SX.inst.n, add: SX.inst.add, rem: SX.inst.rem, changed: SX.inst.changed } },
    OUT: { surfDiffNear: R.OUT.surfNear.diff.length, surfDiffFar: R.OUT.surfFar.diff.length, walkDiff: R.OUT.walkNear.diff.length + R.OUT.walkFar.diff.length, coll: { n: R.OUT.coll.n, add: R.OUT.coll.add.slice(0, 300), rem: R.OUT.coll.rem.slice(0, 300) }, inst: { n: R.OUT.inst.n, add: R.OUT.inst.add.slice(0, 500), rem: R.OUT.inst.rem.slice(0, 500), changed: R.OUT.inst.changed.slice(0, 300) } },
    IN: { surfChanged: R.IN.surf.diff.length, surfN: R.IN.surf.n, walkChanged: R.IN.walk.diff.length, coll: R.IN.coll, inst: R.IN.inst },
    modules: R.mods, render: Object.fromEntries(Object.entries(R.render).map(([k, v]) => [k, strip(v)])), renderImages: imgs, files, detail, summary: lines,
  };
  fs.writeFileSync(REPORT, JSON.stringify(J, null, 1));
}
process.exit(exit);
