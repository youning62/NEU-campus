// Materials agent multi-shot: load the game ONCE, render many cameras at one hour (and optionally time frames).
//   node .agent/mat/mshot.mjs --dir=<build> --cams=<cams.json> --out=<dir> --t=15.5 [--q=season=summer&weather=0]
//        [--w=1280 --h=720] [--only=name1,name2] [--perf] [--suffix=_1530]
// cams.json: [{ "name": "x", "cam": "x,y,z,yaw,pitch,vfov" }]; y = "g" -> stand on the ground (walkable height),
// a number -> exact feet height (fly). The camera eye is feet + 1.68 m (player EYE).
// Shares tools/shot.mjs' browser semaphore (/tmp/neu-shot-slots). Run it under flock game.lock.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { chromium } = createRequire(path.join(ROOT, 'tools/shot.mjs'))('playwright');
const opt = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const dir = path.resolve(opt('dir')), out = path.resolve(opt('out', '.')), T = +opt('t', 15.5), suffix = opt('suffix', '');
let cams = JSON.parse(fs.readFileSync(opt('cams', path.join(ROOT, '.agent/mat/cams.json')), 'utf8'));
if (cams.cams) cams = cams.cams;
const only = opt('only', ''); if (only) cams = cams.filter((c) => only.split(',').includes(c.name));
const W = +opt('w', 1280), H = +opt('h', 720), perf = process.argv.includes('--perf');
fs.mkdirSync(out, { recursive: true });
// browser semaphore (same as tools/shot.mjs)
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
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('console', (m) => { const t = m.text(); if (/GL Driver|GPU stall|useProgram|sign atlas full|campusCore: missing w/.test(t)) return; if (m.type() === 'error') errors.push(t); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const c0 = cams[0].cam.replace(/,g,/, ',0,');
const url = 'file://' + path.join(dir, 'dev.html') + `?cam=${c0}&t=${T}&nohud=1` + (opt('q', '') ? '&' + opt('q', '') : '');
const t0 = Date.now();
await page.goto(url, { timeout: 600000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000 });
console.log(`[mshot] loaded in ${((Date.now() - t0) / 1000).toFixed(0)} s  t=${T} ${opt('q', '')}`);
// the shared material library binds asynchronously (KTX2 transcode in a worker): wait until nothing is pending
{ const tw = Date.now();
  await page.waitForFunction(() => { const e = window.__ctx.enhancer; return !e || !e.libraryStats || e.libraryStats().pending === 0; }, null, { timeout: 300000, polling: 1000 }).catch(() => console.log('[mshot] library still pending after 300 s'));
  const st = await page.evaluate(() => { const e = window.__ctx.enhancer; return e && e.libraryStats ? e.libraryStats() : null; });
  if (st) console.log(`[mshot] material library: ${st.bound} bound / ${st.ruled} matched / ${st.seen} seen, waited ${((Date.now() - tw) / 1000).toFixed(0)} s${st.errors.length ? ' errors: ' + st.errors.slice(0, 3).join(' | ') : ''}`);
}
const res = [];
if (opt('eval', '')) { const r = await page.evaluate(opt('eval')); console.log('[eval]', JSON.stringify(r).slice(0, 4000)); fs.writeFileSync(path.join(out, 'eval.json'), JSON.stringify(r, null, 1)); }
if (opt('dump', '')) { // material inventory: name -> {n meshes, modules, maps, colour, rough, metal, uv1, bbox}
  const inv = await page.evaluate(() => {
    const ctx = window.__ctx, out = {};
    const modOf = (o) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.module) return p.userData.module; return '(none)'; };
    ctx.scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material || [])) {
        if (!m) continue;
        const k = (m.name || '(unnamed)') + ' |' + m.type;
        const e = out[k] || (out[k] = { n: 0, verts: 0, mods: {}, map: !!m.map, nm: !!m.normalMap, bump: !!m.bumpMap, ao: !!m.aoMap, col: m.color ? m.color.getHexString() : null, r: m.roughness, mt: m.metalness, glb: false, uv1: false, inst: false, vc: !!m.vertexColors, transp: !!m.transparent });
        e.n++; e.verts += o.geometry.attributes.position.count; e.mods[modOf(o)] = 1;
        if (o.geometry.attributes.uv1) e.uv1 = true; if (o.isInstancedMesh) e.inst = true;
        for (let p = o; p; p = p.parent) if (p.userData && p.userData.glb) e.glb = true;
        if (m.map && m.map.image) e.mapSize = (m.map.image.width || 0) + 'x' + (m.map.image.height || 0);
      }
    });
    for (const e of Object.values(out)) { e.mods = Object.keys(e.mods); if (e.mods.length > 6) e.mods = e.mods.slice(0, 6).concat(['…' + e.mods.length]); }
    return out;
  });
  fs.writeFileSync(opt('dump'), JSON.stringify(inv, null, 1));
  console.log('[mshot] material inventory:', Object.keys(inv).length, 'materials ->', opt('dump'));
}
for (const c of cams) {
  await page.evaluate(({ cam, t }) => {
    const ctx = window.__ctx, p = ctx.player;
    const a = cam.split(','), ground = a[1] === 'g';
    const [x, y, z, yw = 0, pt = 0, fov = 0] = a.map((v) => (v === 'g' ? 0 : Number(v)));
    ctx.camera.fov = fov > 0 ? fov : 70; ctx.camera.updateProjectionMatrix();
    if (ground) { p.fly = false; p.noclip = false; p.teleport(x, z, null, (yw * Math.PI) / 180); }
    else { p.fly = true; p.noclip = true; p.teleport(x, z, y, (yw * Math.PI) / 180); }
    p.pitch = (pt * Math.PI) / 180;
    if (Math.abs(ctx.time.hours - t) > 1e-4) ctx.time.set(t);
    ctx.renderer.shadowMap.needsUpdate = true;
  }, { cam: c.cam, t: T });
  await page.evaluate(() => new Promise((r) => { let n = 0; const f = () => (++n >= 6 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
  await page.screenshot({ path: path.join(out, c.name + suffix + '.png') });
  if (perf) {
    const r = await page.evaluate(() => {
      const ctx = window.__ctx, R = ctx.renderer, gl = R.getContext(), px = new Uint8Array(4);
      const run = (n) => { const a = performance.now(); for (let i = 0; i < n; i++) { R.render(ctx.scene, ctx.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - a) / n; };
      const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; run(2);
      const ms = run(6); R.shadowMap.autoUpdate = au;
      const i = R.info; return { ms: +ms.toFixed(1), calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures, geo: i.memory.geometries };
    });
    res.push({ name: c.name, ...r });
    console.log(`[perf] ${c.name} ${JSON.stringify(r)}`);
  } else console.log(`[mshot] ${c.name}`);
}
if (perf) {
  const mem = await page.evaluate(() => {
    // texture memory estimate: every texture the renderer knows of (scene traversal), uncompressed RGBA8 + mips unless compressed
    const ctx = window.__ctx, seen = new Set(); let bytes = 0, n = 0;
    const add = (t) => { if (!t || seen.has(t.source || t)) return; seen.add(t.source || t); n++;
      if (t.isCompressedTexture && t.mipmaps) bytes += t.mipmaps.reduce((s, m) => s + (m.data ? m.data.byteLength : 0), 0);
      else { const im = t.image; const w = (im && (im.width || im.videoWidth)) || 0, h = (im && (im.height || im.videoHeight)) || 0; bytes += w * h * 4 * (t.generateMipmaps === false ? 1 : 4 / 3); } };
    ctx.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'emissiveMap', 'alphaMap', 'lightMap', 'envMap']) add(m[k]); });
    const pb = window.__pbr ? window.__pbr.stats() : null;
    return { sceneTextures: n, sceneTexMB: +(bytes / 1048576).toFixed(1), pbrGpuMB: pb ? +(pb.gpu / 1048576).toFixed(1) : null, rendererTextures: ctx.renderer.info.memory.textures };
  });
  console.log('[mem]', JSON.stringify(mem));
  fs.writeFileSync(path.join(out, `perf${suffix}.json`), JSON.stringify({ shots: res, mem }, null, 1));
}
for (const e of [...new Set(errors)].slice(0, 15)) console.log('ERR', e.slice(0, 200));
await browser.close();
release();
