// BPDA (Boston 3D Smart Model) vs game massing comparison. Docs: tools/bpda-diff.md
//   node tools/bpda-diff.mjs --x0=0 --z0=-60 --x1=220 --z1=140 [--res=0.5] --dir=.agent/<build> --out=.agent/<me>/bpda-core [--neu-only]
//   node tools/bpda-diff.mjs --osm=w123 --dir=... --out=...          (one OSM building: bbox + 10 m, plus elevations)
//   node tools/bpda-diff.mjs --bpda-id=BOS-XXXXX-XXXXX-XXXXX --dir=... --out=...
// Options: --margin=15 (extra metres rendered around the rect so edge buildings are complete), --tile=250 (m per render tile),
//          --mass=2 (m: min height counted as building mass), --neu-only (report only NEU buildings, tools/neu-buildings.json),
//          --keep-raw (keep _raw/*.bin), --post-only (re-run the python analysis on an existing --out with raw data)
// Loads the built game (dev.html, ?far=0 so nothing is swapped for far proxies), hides everything that is not a building /
// structure, renders an orthographic top-down height + owner-id pass, then tools/bpda_diff_post.py rasterises
// src/data/bpda_campus.js over the same grid and writes game_h.png, bpda_h.png, diff.png, report.json, report.md.
// Uses the shared headless-browser semaphore (SHOT_SLOTS, /tmp/neu-shot-slots) like tools/shot.mjs.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const POST = path.join(HERE, 'bpda_diff_post.py');

const opt = (k, d) => { const a = process.argv.find((s) => s === `--${k}` || s.startsWith(`--${k}=`)); if (!a) return d; const i = a.indexOf('='); return i < 0 ? true : a.slice(i + 1); };
const dirArg = opt('dir', 'dist'), out = path.resolve(opt('out', '.agent/bpda-diff'));
const postArgs = opt('neu-only', false) ? ['--neu-only'] : [];
if (opt('post-only', false)) { execFileSync('python3', [POST, 'analyse', out, ...postArgs], { stdio: 'inherit' }); process.exit(0); }
const res = +opt('res', 0.5), margin = +opt('margin', 15), tileM = +opt('tile', 250);
const osmId = opt('osm', null), bpdaId = opt('bpda-id', null);
fs.mkdirSync(path.join(out, '_raw'), { recursive: true });
const t0 = Date.now();

// ---- region ----
let x0, z0, x1, z1, focus = null, slab = null;
if (osmId || bpdaId) {
  const r = JSON.parse(execFileSync('python3', [POST, 'bbox', ...(osmId ? ['--osm', osmId] : ['--bpda-id', bpdaId])], { encoding: 'utf8' }));
  if (!r.models.length) { console.error(`no BPDA model for ${osmId || bpdaId}`); process.exit(2); }
  [x0, z0, x1, z1] = [r.x0 - 10, r.z0 - 10, r.x1 + 10, r.z1 + 10];
  slab = { x0: r.x0 - 2, z0: r.z0 - 2, x1: r.x1 + 2, z1: r.z1 + 2, hmax: r.hmax + 10 };
  focus = { osm: osmId, bpda: bpdaId, models: r.models };
  console.log(`[bpda-diff] focus ${osmId || bpdaId}: ${r.models.map((m) => m.id + ' ' + m.name).join(', ')}`);
} else {
  [x0, z0, x1, z1] = ['x0', 'z0', 'x1', 'z1'].map((k) => +opt(k, NaN));
  if ([x0, z0, x1, z1].some((v) => !Number.isFinite(v))) { console.error('need --x0 --z0 --x1 --z1, or --osm / --bpda-id'); process.exit(2); }
  if (x1 < x0) [x0, x1] = [x1, x0]; if (z1 < z0) [z0, z1] = [z1, z0];
}
// rendered grid (rect + margin), snapped to res. Row 0 = north edge (z0), column 0 = west edge (x0).
const R = { x0: Math.floor((x0 - margin) / res) * res, z0: Math.floor((z0 - margin) / res) * res };
R.W = Math.ceil((x1 + margin - R.x0) / res); R.H = Math.ceil((z1 + margin - R.z0) / res);
R.x1 = R.x0 + R.W * res; R.z1 = R.z0 + R.H * res;
const tiles = [];
const tpx = Math.max(64, Math.min(2048, Math.round(tileM / res)));
for (let ty = 0; ty < R.H; ty += tpx) for (let tx = 0; tx < R.W; tx += tpx) tiles.push({ px: tx, py: ty, w: Math.min(tpx, R.W - tx), h: Math.min(tpx, R.H - ty) });
console.log(`[bpda-diff] grid ${R.W}x${R.H} px @ ${res} m, ${tiles.length} tile(s)`);

// ---- browser slot (same semaphore as tools/shot.mjs) ----
const SLOTS = +(process.env.SHOT_SLOTS || 2), LOCKDIR = '/tmp/neu-shot-slots';
fs.mkdirSync(LOCKDIR, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
let slot = null;
while (slot === null) {
  for (let i = 0; i < SLOTS && slot === null; i++) {
    const f = `${LOCKDIR}/slot${i}`;
    try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; }
    catch { try { const pid = +fs.readFileSync(f, 'utf8'); const age = Date.now() - fs.statSync(f).mtimeMs;
      if (!alive(pid) || age > 15 * 60e3) fs.rmSync(f, { force: true }); } catch {} }
  }
  if (slot === null) { if (Date.now() - t0 > 60e3 && (Date.now() - t0) % 60e3 < 3000) console.log(`[bpda-diff] waiting for a browser slot (${Math.round((Date.now() - t0) / 1000)}s)`); await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000)); }
}
const release = () => { try { if (+fs.readFileSync(slot, 'utf8') === process.pid) fs.rmSync(slot, { force: true }); } catch {} };
process.on('exit', release); for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { release(); process.exit(1); });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 320, height: 240 } });
const errors = [];
page.on('console', (m) => { if (/GL Driver|GPU stall/.test(m.text())) return; if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
const url = 'file://' + path.resolve(dirArg, 'dev.html') + `?cam=${cx.toFixed(1)},1.7,${cz.toFixed(1)},0,0&t=12&nohud=1&far=0`;
const tl = Date.now();
await page.goto(url, { timeout: 400000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
console.log(`[bpda-diff] game loaded in ${((Date.now() - tl) / 1000).toFixed(0)} s`);

// ---- in-page renderer: hide non-structures, swap materials for an encode shader, render ortho tiles ----
await page.evaluate(() => {
  const ctx = window.__ctx, THREE = ctx.THREE, scene = ctx.scene, renderer = ctx.renderer;
  // whole modules that never hold buildings: terrain/paving, distant skyline, traffic + people, street furniture/trees
  const HIDE_MODS = new Set(['ground', 'skyline', 'life', 'streetscape']);
  // props / vegetation / ground layers inside building modules (meshes are merged per material, so names are material-ish)
  const PROP = /tree|foliage|leaf|leaves|hedge|shrub|bush|grass|lawn|mulch|planting|flower|ivy|lamp(?!shade)|bench|bollard|bike|car-|vehicle|person|people|trash|umbrella|chair|table|ground|paving|pavement|sidewalk|road|asphalt|curb|kerb|crosswalk|marking/i;
  const keys = ['(none)'], keyIdx = new Map([['(none)', 0]]);
  const idOf = (k) => { if (!keyIdx.has(k)) { keyIdx.set(k, keys.length); keys.push(k); } return keyIdx.get(k); };
  const vs = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const fs = `precision highp float; varying vec3 vW; uniform float uId; uniform int uMode;
    vec4 enc(float v){ v = clamp(floor(v + 0.5), 0.0, 16777215.0); return vec4(floor(v / 65536.0), mod(floor(v / 256.0), 256.0), mod(v, 256.0), 255.0) / 255.0; }
    void main(){ gl_FragColor = uMode == 0 ? enc((vW.y + 20.0) * 100.0) : enc(uId); }`;
  const mode = { value: 0 };
  const mats = new Map();
  const matFor = (id) => { if (!mats.has(id)) mats.set(id, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide, uniforms: { uId: { value: id }, uMode: mode } })); return mats.get(id); };
  const box = new THREE.Box3();
  let stats = null;
  window.__bd = {
    keys, get stats() { return stats; },
    apply() {
      const saved = []; stats = { shown: 0, hidden: {}, propNames: [] };
      const why = (k) => { stats.hidden[k] = (stats.hidden[k] || 0) + 1; };
      scene.updateMatrixWorld(true);
      for (const root of scene.children) {
        const mod = root.userData.module;
        root.traverse((o) => {
          if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
          saved.push([o, o.visible, o.material]);
          let vis = o.visible; for (let p = o.parent; p && vis; p = p.parent) vis = p.visible;
          if (!vis) { o.visible = false; return; } // respect the game's own LOD / hidden state
          let hide = null;
          if (!o.isMesh || o.isSprite) hide = 'non-mesh';
          else if (o.isInstancedMesh) hide = 'instanced';
          else if (o.isSkinnedMesh) hide = 'skinned';
          else if (!mod) hide = 'no-module(sky/pits/signs)';
          else if (HIDE_MODS.has(mod)) hide = 'module:' + mod;
          else {
            // own mesh + material names only, with the module slug removed (slugs like 'heating-plant' / 'site-...' must not match)
            const slug = mod.split('/').pop();
            let nm = ' ' + (o.name || '');
            for (const m of [].concat(o.material)) nm += ' ' + ((m && m.name) || '');
            nm = nm.split(slug).join(' ');
            if (PROP.test(nm)) { hide = 'prop-name'; if (stats.propNames.length < 400 && !stats.propNames.includes(mod + ':' + nm.trim())) stats.propNames.push(mod + ':' + nm.trim()); }
            else {
              const mt = [].concat(o.material)[0];
              if (mt && mt.alphaTest > 0.2) hide = 'alphaTest';
              else {
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
                if (!Number.isFinite(box.max.y) || box.max.y - box.min.y > 3000 || box.max.x - box.min.x > 4000) hide = 'huge';
                else if (box.max.y < 1.5) hide = 'low(<1.5m)';
              }
            }
          }
          if (hide) { o.visible = false; why(hide); return; }
          stats.shown++;
          o.material = matFor(idOf(mod));
        });
      }
      return saved;
    },
    restore(saved) { for (const [o, v, m] of saved) { o.visible = v; o.material = m; } },
    // ortho render: cam {pos, look, up, hw, hh, near, far}, W x H px -> {h: base64 RGBA (24-bit (y+20)*100), id: base64 RGBA (24-bit key index)}
    render(cam, W, H) {
      const c = new THREE.OrthographicCamera(-cam.hw, cam.hw, cam.hh, -cam.hh, cam.near, cam.far);
      c.position.set(...cam.pos); c.up.set(...cam.up); c.lookAt(...cam.look); c.updateMatrixWorld(true); c.updateProjectionMatrix();
      const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false });
      const bg = scene.background, fog = scene.fog, sm = renderer.shadowMap.enabled, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
      scene.background = null; scene.fog = null; renderer.shadowMap.enabled = false; renderer.setClearColor(0x000000, 0);
      const outp = {};
      try {
        for (const [k, m] of [['h', 0], ['id', 1]]) {
          mode.value = m;
          renderer.setRenderTarget(rt); renderer.clear(true, true, true); renderer.render(scene, c);
          const buf = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
          let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          outp[k] = btoa(s);
        }
      } finally {
        renderer.setRenderTarget(null); rt.dispose();
        scene.background = bg; scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.setClearColor(cc, ca);
      }
      return outp;
    },
  };
});

const frames = (n) => page.evaluate((n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const renderOnce = (cam, w, h) => page.evaluate(([cam, w, h]) => { const s = window.__bd.apply(); try { return window.__bd.render(cam, w, h); } finally { window.__bd.restore(s); } }, [cam, w, h]);
const H = Buffer.alloc(R.W * R.H * 4), ID = Buffer.alloc(R.W * R.H * 4);
const blit = (dst, b64, t) => { // GL rows are bottom-up
  const src = Buffer.from(b64, 'base64');
  for (let r = 0; r < t.h; r++) src.copy(dst, ((t.py + r) * R.W + t.px) * 4, (t.h - 1 - r) * t.w * 4, (t.h - r) * t.w * 4);
};
for (const [i, t] of tiles.entries()) {
  const tx0 = R.x0 + t.px * res, tz0 = R.z0 + t.py * res, tw = t.w * res, th = t.h * res;
  const tcx = tx0 + tw / 2, tcz = tz0 + th / 2;
  if (tiles.length > 1) { // move the player into the tile so per-module distance LODs pick their near versions
    await page.evaluate(([x, z]) => window.__ctx.player.teleport(x, z, 1.7, 0), [tcx, tcz]);
    await frames(4);
  }
  const o = await renderOnce({ pos: [tcx, 1000, tcz], look: [tcx, 0, tcz], up: [0, 0, -1], hw: tw / 2, hh: th / 2, near: 1, far: 1100 }, t.w, t.h);
  blit(H, o.h, t); blit(ID, o.id, t);
  process.stdout.write(`\r[bpda-diff] tile ${i + 1}/${tiles.length}`);
}
process.stdout.write('\n');
const dec = (b, i) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
const gh = new Float32Array(R.W * R.H), gid = new Int32Array(R.W * R.H);
for (let p = 0; p < R.W * R.H; p++) if (H[p * 4 + 3]) { gh[p] = dec(H, p * 4) / 100 - 20; gid[p] = dec(ID, p * 4); }
fs.writeFileSync(path.join(out, '_raw/game_h.f32'), Buffer.from(gh.buffer));
fs.writeFileSync(path.join(out, '_raw/game_id.i32'), Buffer.from(gid.buffer));

// ---- elevation silhouettes (focus mode): only geometry inside the building's bbox slab (+2 m) is drawn ----
const elev = [];
if (slab) {
  await page.evaluate(([x, z]) => window.__ctx.player.teleport(x, z, 1.7, 0), [cx, cz]); await frames(4);
  const hmax = Math.ceil(slab.hmax / res) * res, ey = hmax / 2, Hh = Math.round(hmax / res);
  const views = [
    // looking north: x (east) to the right
    { name: 'north', W: R.W, cam: { pos: [cx, ey, slab.z1], look: [cx, ey, slab.z1 - 1], up: [0, 1, 0], hw: (R.x1 - R.x0) / 2, hh: hmax / 2, near: 0, far: slab.z1 - slab.z0 } },
    // looking east: z (south) to the right
    { name: 'east', W: R.H, cam: { pos: [slab.x0, ey, cz], look: [slab.x0 + 1, ey, cz], up: [0, 1, 0], hw: (R.z1 - R.z0) / 2, hh: hmax / 2, near: 0, far: slab.x1 - slab.x0 } },
  ];
  for (const v of views) {
    const o = await renderOnce(v.cam, v.W, Hh);
    const src = Buffer.from(o.h, 'base64'), m = new Uint8Array(v.W * Hh);
    for (let r = 0; r < Hh; r++) for (let c = 0; c < v.W; c++) m[r * v.W + c] = src[((Hh - 1 - r) * v.W + c) * 4 + 3] ? 1 : 0;
    fs.writeFileSync(path.join(out, `_raw/elev_${v.name}.u8`), Buffer.from(m.buffer));
    elev.push({ name: v.name, W: v.W, H: Hh, hmax });
  }
}
const st = await page.evaluate(() => ({ keys: window.__bd.keys, stats: window.__bd.stats }));
await browser.close();
release();

const meta = { ...R, res, rect: { x0, z0, x1, z1 }, keys: st.keys, filter: st.stats, focus, slab, elev, mass: +opt('mass', 2), build: path.resolve(dirArg), pageErrors: errors.slice(0, 20) };
fs.writeFileSync(path.join(out, '_raw/meta.json'), JSON.stringify(meta, null, 1));
console.log(`[bpda-diff] rendered; ${st.stats.shown} meshes kept, hidden: ${JSON.stringify(st.stats.hidden)}`);
execFileSync('python3', [POST, 'analyse', out, ...postArgs], { stdio: 'inherit' });
if (!opt('keep-raw', false)) for (const f of ['game_h.f32', 'game_id.i32', 'elev_north.u8', 'elev_east.u8']) fs.rmSync(path.join(out, '_raw', f), { force: true });
console.log(`[bpda-diff] done in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
