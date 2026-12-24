// Screenshot helper: node tools/shot.mjs out.png "x,y,z,yawDeg,pitchDeg" [hours] [width] [height]
// yawDeg: 0 = look north (-z), 90 = look west, 180 = south, 270 = east. pitchDeg: negative looks down.
// Options: --exact (fly mode: keep the exact feet y, e.g. a low-held phone on a deck; use with pose_fit cams), --wait=ms (extra wait before capture), --q=a=1&b=2 (extra URL params), --dir=.agent/me (the build output dir to load; default dist)
// Prints console errors from the page. Requires `node tools/build.mjs` first.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'path';
const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const dirArg = (process.argv.find((a) => a.startsWith('--dir=')) || '--dir=dist').split('=')[1];
const [out = 'shot.png', cam = '-5,1.7,40,200,0', t = '15.5', w = '1280', h = '720'] = pos;
// Global browser semaphore: at most SHOT_SLOTS (default 2) headless browsers at once across ALL agents.
// Too many concurrent browsers exhaust RAM ("Target crashed") and CPU (timeouts).
import fs from 'fs';
const SLOTS = +(process.env.SHOT_SLOTS || 2), LOCKDIR = '/tmp/neu-shot-slots';
fs.mkdirSync(LOCKDIR, { recursive: true });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
let slot = null; const t0 = Date.now();
while (slot === null) {
  for (let i = 0; i < SLOTS && slot === null; i++) {
    const f = `${LOCKDIR}/slot${i}`;
    try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; }
    catch { try { const pid = +fs.readFileSync(f, 'utf8'); const age = Date.now() - fs.statSync(f).mtimeMs;
      if (!alive(pid) || age > 15 * 60e3) fs.rmSync(f, { force: true }); } catch {} }
  }
  if (slot === null) { if (Date.now() - t0 > 60e3 && (Date.now() - t0) % 60e3 < 3000) console.log(`[shot] waiting for a browser slot (${Math.round((Date.now() - t0) / 1000)}s)`); await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000)); }
}
const release = () => { try { if (+fs.readFileSync(slot, 'utf8') === process.pid) fs.rmSync(slot, { force: true }); } catch {} };
process.on('exit', release); for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { release(); process.exit(1); });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const errors = [];
page.on('console', (m) => { if (/GL Driver|GPU stall/.test(m.text())) return; if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); else if (/^\[/.test(m.text())) console.log(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const url = 'file://' + path.resolve(dirArg, 'dev.html') + `?cam=${cam}&t=${t}&nohud=1` + (process.argv.includes('--exact') ? '&fly=1' : '') + (opt('q', '') ? '&' + opt('q', '') : '');
await page.goto(url, { timeout: 400000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
await page.waitForTimeout(500 + +opt('wait', 0));
await page.screenshot({ path: out });
const info = await page.evaluate(() => { const r = window.__ctx.renderer.info; return { calls: r.render.calls, tris: r.render.triangles, geoms: r.memory.geometries, tex: r.memory.textures }; });
console.log(JSON.stringify(info));
for (const e of errors.slice(0, 30)) console.log(e);
await browser.close();
release();
