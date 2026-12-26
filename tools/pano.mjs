// 360° equirectangular screenshot, for comparing against 360° reference panoramas.
// node tools/pano.mjs out.png "x,y,z,headingDeg" [hours] [--dir=.agent/me] [--q=...] [--face=768]
// headingDeg = the game yaw (0 = north, 90 = west, 180 = south, 270 = east) placed at the CENTRE of the panorama.
// Shoots 6 cube faces at fov 90 from one page load, then stitches them with tools/pano_stitch.py (numpy + Pillow).
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { execFileSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const [out = 'pano.png', cam = '72,1.7,-40,0', t = '15.5'] = pos;
const [x, y, z, head = 0] = cam.split(',').map(Number);
const F = +opt('face', 768), dir = opt('dir', 'dist');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: F, height: F } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const url = 'file://' + path.resolve(dir, 'dev.html') + `?cam=${x},${y},${z},${head},0,90&t=${t}&nohud=1` + (opt('q', '') ? '&' + opt('q', '') : '');
await page.goto(url, { timeout: 400000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
await page.waitForTimeout(800);
const tmp = fs.mkdtempSync('/tmp/pano-');
// faces: front, right, back, left (yaw decreases to the right), up, down
const faces = [['f', 0, 0], ['r', -90, 0], ['b', 180, 0], ['l', 90, 0], ['u', 0, 90], ['d', 0, -90]];
for (const [n, dyaw, p] of faces) {
  await page.evaluate(([yw, pt]) => {
    const c = window.__ctx, pl = c.player;
    pl.yaw = yw; pl.pitch = pt;
    c.camera.fov = 90; c.camera.aspect = 1; c.camera.updateProjectionMatrix();
  }, [((head + dyaw) * Math.PI) / 180, (p * Math.PI) / 180 * 0.9999]);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${tmp}/${n}.png` });
}
await browser.close();
execFileSync('python3', [path.resolve('tools/pano_stitch.py'), tmp, out], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
if (errors.length) console.log(errors.slice(0, 5).join('\n'));
console.log('pano ->', out);
