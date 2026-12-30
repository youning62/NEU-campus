// Headless end-to-end check of dist/campus-veg-editor.html (Playwright / Chromium, file://).
//   flock <lock> node tools/veg-editor/test/e2e.mjs [outDir]
// Steps: load -> sliders -> save preset -> ~24 synthetic clicks on lawns (several types) -> paint stroke -> erase one
// (right click) -> undo -> export (download captured) -> clear -> re-import -> compare -> 3D overview (+ walk view).
// Screenshots (deviceScaleFactor 2) go to tools/veg-editor/shots/. Fails (exit 1) on any console error or mismatch.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/node_modules/')('playwright')); }

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const FILE = 'file://' + path.join(root, 'dist/campus-veg-editor.html');
const SHOTS = path.join(root, 'shots');
const TMP = process.argv[2] || path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const only = (process.env.STEPS || 'all').split(',');
const want = (s) => only.includes('all') || only.includes(s);

const errors = [];
const log = (...a) => console.log('[e2e]', ...a);
const fail = (m) => { console.error('[e2e] FAIL', m); process.exitCode = 1; };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, acceptDownloads: true });
const pg = await ctx.newPage();
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
pg.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
pg.on('dialog', (d) => d.accept());

await pg.goto(FILE);
await pg.waitForFunction(() => window.__veg);
await pg.waitForTimeout(800);
log('loaded', FILE);

const setSlider = (key, v) => pg.evaluate(([k, v]) => { const el = document.getElementById('sl_' + k); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, [key, v]);
const shotPreview = async (name) => { await pg.waitForTimeout(450); await pg.locator('#preview').screenshot({ path: path.join(SHOTS, name) }); };

// ---------------------------------------------------------------- preview shots per type
if (want('previews')) {
  const cases = [
    ['oak', {}, 'preview-oak.png'],
    ['maple', { season: 'autumn', seasonTint: 0.7 }, 'preview-maple-autumn.png'],
    ['maple', { season: 'summer' }, 'preview-maple-summer.png'],
    ['pine', {}, 'preview-pine.png'],
    ['shrub', { form: 'natural' }, 'preview-shrub.png'],
    ['hedge', {}, 'preview-hedge.png'],
    ['grass', {}, 'preview-grass.png'],
    ['flowers', {}, 'preview-flowers.png'],
  ];
  for (const [t, extra, name] of cases) {
    // selectType merges partial params over the type's defaults
    await pg.evaluate(([t, extra]) => window.__veg.selectType(t, { ...extra, seed: 4092 }), [t, extra]);
    await shotPreview(name);
    log('preview', name, await pg.locator('#pstats').textContent());
  }
}

// ---------------------------------------------------------------- sliders + preset
await pg.click('#types button[data-type="oak"]');
await setSlider('height', 16.5); await setSlider('canopyRadius', 7.4); await setSlider('trunkThickness', 1.05); await setSlider('foliageDensity', 1.0);
await setSlider('hue', 92); await setSlider('seasonTint', 0.15);
await pg.click('#bReroll');
const p1 = await pg.evaluate(() => ({ ...window.__veg.state.current.params }));
if (Math.abs(p1.height - 16.5) > 1e-6 || Math.abs(p1.canopyRadius - 7.4) > 1e-6) fail('slider values not applied ' + JSON.stringify(p1));
await pg.fill('#presetName', '校门大橡树');
await pg.click('#bSavePreset');
const nPre = await pg.evaluate(() => window.__veg.state.presets.length);
const lsPre = await pg.evaluate(() => JSON.parse(localStorage.getItem('campusVegEditor.presets.v1') || '[]').length);
if (nPre < 1 || lsPre < 1) fail('preset not saved'); else log('preset saved', nPre, 'localStorage', lsPre);
// second preset: low shrub
await pg.click('#types button[data-type="shrub"]');
await setSlider('height', 0.9); await setSlider('canopyRadius', 0.8);
await pg.fill('#presetName', '矮灌木-A'); await pg.click('#bSavePreset');

// ---------------------------------------------------------------- planting by synthetic clicks
await pg.evaluate(() => window.__veg.map.centerOn(-88, 292, 2.3)); // Centennial Common
await pg.waitForTimeout(300);
const pts = await pg.evaluate(() => window.__veg.plantablePoints(26, 7));
log('plantable points in view', pts.length);
if (pts.length < 20) fail('not enough lawn points in view');
const plan = [
  ['preset', '校门大橡树', 4], ['maple-autumn', null, 4], ['pine', null, 3], ['preset', '矮灌木-A', 3], ['shrub', null, 1],
  ['hedge', null, 2], ['grass', null, 3], ['flowers', null, 3],
];
let k = 0;
for (const [kind, arg, n] of plan) {
  if (kind === 'preset') await pg.locator('#presets li', { hasText: arg }).click();
  else if (kind === 'maple-autumn') { await pg.click('#types button[data-type="maple"]'); await pg.check('#exAutumn'); await setSlider('seasonTint', 0.75); }
  else {
    await pg.click(`#types button[data-type="${kind}"]`);
    if (kind === 'hedge') { await setSlider('hedgeLength', 9); }
    if (kind === 'flowers') { await pg.evaluate(() => { const f = document.getElementById('exFlower'); f.value = '#e0b83a'; f.dispatchEvent(new Event('input')); }); }
  }
  for (let i = 0; i < n && k < pts.length; i++, k++) {
    await pg.mouse.move(pts[k].cx, pts[k].cy);
    await pg.mouse.click(pts[k].cx, pts[k].cy);
  }
}
let count = await pg.evaluate(() => window.__veg.state.instances.length);
log('planted by click', count);
if (count < 20) fail('expected >= 20 planted, got ' + count);

// paint stroke (grass, spacing 1.5 m)
await pg.click('#types button[data-type="grass"]');
await pg.click('#tools button[data-t="paint"]');
await pg.evaluate(() => { const s = document.getElementById('spacing'); s.value = 1.5; s.dispatchEvent(new Event('input')); });
const lawn = pts[pts.length - 1];
await pg.mouse.move(lawn.cx - 30, lawn.cy); await pg.mouse.down();
for (let i = 0; i <= 12; i++) await pg.mouse.move(lawn.cx - 30 + i * 5, lawn.cy + Math.sin(i / 2) * 6);
await pg.mouse.up();
await pg.click('#tools button[data-t="plant"]');
const afterPaint = await pg.evaluate(() => window.__veg.state.instances.length);
log('after paint stroke', afterPaint, '(+' + (afterPaint - count) + ')');
count = afterPaint;

// ghost + warning screenshot: hover over a building
await pg.click('#types button[data-type="oak"]');
await pg.locator('#presets li', { hasText: '校门大橡树' }).click();
const map = await pg.evaluate(() => { const r = document.getElementById('map').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
await pg.mouse.move(pts[0].cx + 4, pts[0].cy + 60);
await pg.waitForTimeout(250);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'map-planted.png') });
await pg.screenshot({ path: path.join(SHOTS, 'ui-full.png') });

// ---------------------------------------------------------------- erase (right click) + undo
const victim = await pg.evaluate(() => { const v = window.__veg; const i = v.state.instances[2]; return { id: i.id, ...v.worldToClient(i.position.x, i.position.z) }; });
await pg.mouse.click(victim.x, victim.y, { button: 'right' });
const afterErase = await pg.evaluate(() => window.__veg.state.instances.length);
const gone = await pg.evaluate((id) => !window.__veg.state.instances.some((i) => i.id === id), victim.id);
if (afterErase !== count - 1 || !gone) fail(`erase failed (${count} -> ${afterErase}, gone=${gone})`); else log('erased', victim.id);
await pg.keyboard.press('Control+z');
const afterUndo = await pg.evaluate(() => window.__veg.state.instances.length);
if (afterUndo !== count) fail('undo failed ' + afterUndo); else log('undo ok', afterUndo);

// ---------------------------------------------------------------- export (download)
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#bExport')]);
const expPath = path.join(TMP, 'campus_vegetation.json');
await dl.saveAs(expPath);
log('download', dl.suggestedFilename(), '->', expPath);
if (dl.suggestedFilename() !== 'campus_vegetation.json') fail('bad filename ' + dl.suggestedFilename());
const exp = JSON.parse(fs.readFileSync(expPath, 'utf8'));
if (exp.metadata.totalCount !== count || exp.instances.length !== count) fail(`export count ${exp.metadata.totalCount}/${exp.instances.length} != ${count}`);
if (exp.metadata.coordinateSystem !== 'right-handed-y-up' || exp.metadata.unit !== 'meters') fail('metadata');
if (!exp.presets.some((p) => p.name === '校门大橡树')) fail('preset missing in export');
const i0 = exp.instances[0];
for (const key of ['height', 'canopyRadius', 'foliageDensity', 'leafSize', 'color', 'seed', 'hue', 'saturation', 'lightness', 'seasonTint']) if (!(key in i0.params)) fail('param missing ' + key);
if (!exp.instances.some((i) => i.type === 'hedge' && i.params.hedgeLength === 9)) fail('hedgeLength missing');
if (!exp.instances.some((i) => i.type === 'maple' && i.params.season === 'autumn')) fail('maple season missing');
if (!exp.instances.some((i) => i.type === 'flowers' && i.params.flowerColor === '#e0b83a')) fail('flowerColor missing');
if (!exp.instances.every((i) => Math.round(i.position.x * 100) / 100 === i.position.x)) fail('positions not rounded to 0.01');
log('export ok:', exp.metadata.totalCount, 'instances,', exp.presets.length, 'presets, types', JSON.stringify(exp.metadata.countsByType));

// ---------------------------------------------------------------- clear + re-import
await pg.click('#bClear');
const cleared = await pg.evaluate(() => window.__veg.state.instances.length);
if (cleared !== 0) fail('clear failed');
await pg.setInputFiles('#fJson', expPath);
await pg.waitForFunction((n) => window.__veg.state.instances.length === n, count, { timeout: 5000 }).catch(() => {});
const re = await pg.evaluate(() => window.__veg.buildExport());
const same = re.instances.length === exp.instances.length && re.instances.every((a, i) => {
  const b = exp.instances[i];
  return a.id === b.id && a.type === b.type && a.position.x === b.position.x && a.position.z === b.position.z && a.rotationY === b.rotationY && JSON.stringify(a.params) === JSON.stringify(b.params);
});
if (!same) fail(`re-import mismatch (${re.instances.length} vs ${exp.instances.length})`); else log('re-import ok: counts match', re.instances.length, '== exported', exp.instances.length, '(ids, positions, params identical)');

// ---------------------------------------------------------------- 3D overview
await pg.click('#viewSeg button[data-v="3d"]');
await pg.waitForTimeout(2500);
const st3 = await pg.evaluate(() => window.__veg.view3d.stats);
log('3D stats', JSON.stringify(st3));
await pg.locator('#main').screenshot({ path: path.join(SHOTS, '3d-overview.png') });
// closer oblique view (high enough to look over the roofs)
await pg.evaluate(() => { const v = window.__veg.view3d; const c = v.controls.target; v.camera.position.set(c.x + 6, 95, c.z + 14); v.controls.update(); v.renderNow(); });
await pg.waitForTimeout(1200);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, '3d-overview-close.png') });
// walk view: stand on a lawn 18-30 m from a planted tree with a clear line of sight, look at it
await pg.click('#bWalk');
const stand = await pg.evaluate(() => {
  const V = window.__veg, trees = V.state.instances.filter((i) => i.type === 'oak' || i.type === 'maple');
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const t of trees) for (let k = 0; k < 300; k++) {
    const a = rnd() * Math.PI * 2, d = 18 + rnd() * 12, x = t.position.x + Math.cos(a) * d, z = t.position.z + Math.sin(a) * d;
    if (!V.plantCheck(x, z).ok) continue;
    let clear = true; for (let i = 0; i <= 12; i++) { const q = V.plantCheck(x + (t.position.x - x) * i / 12, z + (t.position.z - z) * i / 12); if (/建筑/.test(q.why || '')) clear = false; }
    if (clear) return { x, z, tx: t.position.x, tz: t.position.z };
  }
  return null;
});
if (stand) await pg.evaluate((p) => { const v = window.__veg.view3d; v.camera.position.set(p.x, 1.7, p.z); v.walk.yaw = Math.atan2(-(p.tx - p.x), -(p.tz - p.z)); v.walk.pitch = 0.15; v.stepWalk(0); v.renderNow(); }, stand);
log('walk camera', JSON.stringify(stand));
await pg.waitForTimeout(1200);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, '3d-walk.png') });
await pg.click('#bWalk');
const frameMs = await pg.evaluate(() => { const v = window.__veg.view3d, gl = v.renderer.getContext(), px = new Uint8Array(4); v.renderNow(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < 3; i++) v.renderNow(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / 3; });
log('3D frame time incl. shadows (headless software GL, 2x DPR):', frameMs.toFixed(0), 'ms');
await pg.click('#viewSeg button[data-v="2d"]');
await pg.waitForTimeout(300);

if (errors.length) { fail('console errors:\n' + errors.join('\n')); } else log('no console errors');
await browser.close();
log(process.exitCode ? 'FAILED' : 'ALL OK');
