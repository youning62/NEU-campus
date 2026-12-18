// Export what each world module builds to GLB, for the Blender pipeline.
//   node tools/export-glb.mjs --dir=.agent/export [--only=slug1,slug2] [--buildings] [--out=assets/glb/_from_js]
// Always loads with ?noglb, so it exports the JS-built meshes (not an existing GLB).
// Builds nothing itself: point --dir at a build made with tools/build.mjs (full build recommended).
// Output: <out>/<module path>.glb, e.g. assets/glb/_from_js/b/core/ell-hall.glb, plus index.json.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
import path from 'path';
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d ?? ''}`).split('=')[1];
const dir = arg('dir', 'dist');
const out = arg('out', 'assets/glb/_from_js');
const only = arg('only') ? arg('only').split(',') : null;
const bldOnly = process.argv.includes('--buildings'); // only building + shop-block modules (skip ground/roads/skyline context)
const regionOf = {};
for (const m of fs.readFileSync('src/world/b/_registry.js', 'utf8').matchAll(/from '\.\/([^/]+)\/([^/']+)\.js'/g)) regionOf[m[2]] = m[1];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => console.error('[pageerror]', e.message));
await page.goto('file://' + path.resolve(dir, 'dev.html') + '?nohud&noglb&cam=0,200,0,0,-89');
await page.waitForFunction(() => window.__ready === true, null, { timeout: 600000 });
const names = await page.evaluate(() => window.__moduleNames());
const index = [];
for (const name of names) {
  const slug = name.split('/').pop();
  if (only && !only.includes(slug) && !only.includes(name)) continue;
  if (bldOnly && !/^(b|shopblocks?)\//.test(name)) continue;
  const b64 = await page.evaluate((n) => window.__exportGLB(n), name);
  if (!b64) continue;
  // flush each file as it is written so a crash keeps earlier results
  let rel = name.startsWith('b/') ? `b/${regionOf[slug] || 'misc'}/${slug}.glb` : `${name}.glb`;
  const file = path.join(out, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  const mb = fs.statSync(file).size / 1e6;
  index.push({ module: name, file: path.relative(out, file), mb: +mb.toFixed(2) });
  console.log(`${name.padEnd(48)} ${mb.toFixed(2)} MB`);
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1));
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1));
await browser.close();
