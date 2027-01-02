// Walk the curb ramps in the real build: samples ctx.walkable.heightAt along every region ramp (road -> kerb -> top),
// then walks the player up every ramp with the game's own controller (W key, player.update at 60 Hz) and records the
// feet height, and reads renderer counts at the reference aerial pose for the perf budget.
// usage: node walkramp.mjs <build> <surfaces.json> <out.json> [--q=...]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const { chromium } = createRequire(new URL('../../../package.json', import.meta.url))('playwright');
const [build, surf, outF] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const q = (process.argv.find((a) => a.startsWith('--q=')) || '--q=').slice(4);
const S = JSON.parse(fs.readFileSync(surf, 'utf8'));
const ramps = S.items.filter((i) => i.kind === 'ramp');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const url = 'file://' + path.resolve(build, 'dev.html') + '?cam=-89.08,218.52,171.17,288.16,-87.41,70&t=12&nohud=1&season=summer&weather=0' + (q ? '&' + q : '');
await page.goto(url, { timeout: 400000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
await page.waitForTimeout(1500);
const perf = await page.evaluate(() => { const r = window.__ctx.renderer.info; return { calls: r.render.calls, tris: r.render.triangles }; });
const res = await page.evaluate((ramps) => {
  const ctx = window.__ctx, W = ctx.walkable, pl = ctx.player, out = [];
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW' }));
  for (const r of ramps) {
    const [kx, kz] = r.k, [nx, nz] = r.n, prof = [];
    for (let d = -0.3; d <= r.run + 0.61; d += 0.1) prof.push([+d.toFixed(2), +W.heightAt(kx + nx * d, kz + nz * d, 5).toFixed(3)]);
    const y0 = W.heightAt(kx + nx * 0.05, kz + nz * 0.05, 5), y1 = W.heightAt(kx + nx * (r.run - 0.05), kz + nz * (r.run - 0.05), 5);
    // controller walk: start 1.5 m out on the road, face the sidewalk, hold W for 1.2 s of game time
    let walk = null;
    try {
      pl.fly = false; pl.noclip = false;
      pl.teleport(kx - nx * 1.5, kz - nz * 1.5, null, Math.atan2(-nx, -nz));
      const pos = pl.pos, tr = [];
      key('keydown');
      for (let i = 0; i < 72; i++) {
        pl.update(1 / 60);
        const d = (pos.x - kx) * nx + (pos.z - kz) * nz;
        tr.push([+d.toFixed(3), +pos.y.toFixed(3)]);
      }
      key('keyup');
      let maxStep = 0;
      for (let i = 1; i < tr.length; i++) maxStep = Math.max(maxStep, Math.abs(tr[i][1] - tr[i - 1][1]));
      const onRamp = tr.filter(([d]) => d > 0.1 && d < r.run - 0.1);
      walk = { maxStep: +maxStep.toFixed(3), end: tr[tr.length - 1], n: onRamp.length, tr: tr.filter((_, i) => i % 3 === 0) };
    } catch (e) { walk = { error: String(e) }; key('keyup'); }
    out.push({ id: r.id, street: r.street, k: r.k, run: r.run, y_foot: +y0.toFixed(3), y_top: +y1.toFixed(3), slope: +((y1 - y0) / (r.run - 0.1)).toFixed(4), road: +W.heightAt(kx - nx * 0.3, kz - nz * 0.3, 5).toFixed(3), prof, walk });
  }
  return out;
}, ramps);
fs.writeFileSync(outF, JSON.stringify({ perf, ramps: res, errors }, null, 1));
console.log('perf', perf, 'errors', errors.length);
for (const r of res) console.log(`${r.street.padEnd(18)} k ${r.k} run ${r.run} foot ${r.y_foot} top ${r.y_top} slope 1:${(1 / Math.max(1e-6, r.slope)).toFixed(1)} road ${r.road} walk maxStep ${r.walk && r.walk.maxStep} end ${r.walk && JSON.stringify(r.walk.end)}`);
await browser.close();
