// Headless check of the 地形/区域画笔 (zones & roads) mode of dist/campus-veg-editor.html.
//   flock <lock> node tools/veg-editor/test/e2e-zones.mjs [tmpDir]
// Draws one zone per tool, edits vertices / type, checks areas against analytic values, reorders layers, undoes,
// prefills from the game data, plants trees into zones, exports campus_layout.json and re-imports it (identical),
// and re-imports an old campus_vegetation.json. Exit code 1 on any failure or console error.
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
const TMP = process.argv[2] || SHOTS;
const errors = [];
const log = (...a) => console.log('[zones]', ...a);
const fail = (m) => { console.error('[zones] FAIL', m); process.exitCode = 1; };
const near = (a, b, tol, what) => { if (Math.abs(a - b) > tol) fail(`${what}: ${a} != ${b} (±${tol})`); else log(`${what}: ${a} ≈ ${b} ✓`); };
const shoelace = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.z - b.x * a.z; } return s / 2; };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, acceptDownloads: true });
const pg = await ctx.newPage();
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
pg.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
pg.on('dialog', (d) => d.accept());
await pg.goto(FILE);
await pg.waitForFunction(() => window.__veg);
await pg.waitForTimeout(500);

const W = (x, z) => pg.evaluate(([x, z]) => window.__veg.worldToClient(x, z), [x, z]);
const click = async (x, z, opts) => { const c = await W(x, z); await pg.mouse.click(c.x, c.y, opts); };
const drag = async (a, b) => { const p = await W(...a), q = await W(...b); await pg.mouse.move(p.x, p.y); await pg.mouse.down(); for (let i = 1; i <= 6; i++) await pg.mouse.move(p.x + ((q.x - p.x) * i) / 6, p.y + ((q.y - p.y) * i) / 6); await pg.mouse.up(); };
const zones = () => pg.evaluate(() => window.__veg.buildLayout().zones);
const last = async () => (await zones()).sort((a, b) => a.id.localeCompare(b.id)).pop();
const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur());

// ---------------------------------------------------------------- setup
await pg.click('#modeSeg button[data-m="zones"]');
await pg.evaluate(() => window.__veg.map.centerOn(-195, 515, 12));
await pg.uncheck('#zSnapV'); await pg.check('#zSnapG');
await pg.waitForTimeout(200);

// polygon (green L, analytic 300 m²): 5 clicks + double-click on the 6th vertex
await pg.click('#zoneTypes button[data-zt="green_zone"]');
await pg.click('#zoneTools button[data-zt="polygon"]');
const L = [[-215, 495], [-195, 495], [-195, 505], [-205, 505], [-205, 515], [-215, 515]];
for (const p of L.slice(0, 5)) { await click(...p); await pg.waitForTimeout(400); }
{ const c = await W(...L[5]); await pg.mouse.dblclick(c.x, c.y); }
let zPoly = await last();
if (!zPoly || zPoly.shape !== 'polygon' || zPoly.polygon.length !== 6) fail('polygon tool: ' + JSON.stringify(zPoly)); else log('polygon drawn', zPoly.id, zPoly.polygon.length, 'vertices');
near(zPoly.areaSqMeters, 300, 0.01, 'polygon area (L-shape 300 m²)');
if (!(shoelace(zPoly.polygon) < 0)) fail('polygon not CCW seen from above'); else log('winding CCW from above ✓');

// rect 10 x 8 (red brick), overlapping the L at x[-200,-195] z[500,505]
await pg.click('#zoneTypes button[data-zt="red_brick"]');
await pg.click('#zoneTools button[data-zt="rect"]');
await drag([-200, 500], [-190, 508]);
const zRect = await last();
if (zRect.shape !== 'rect') fail('rect shape');
near(zRect.areaSqMeters, 80, 0.01, 'rect area (10×8 = 80 m²)');
if (zRect.bbox.w !== 10 || zRect.bbox.h !== 8) fail('rect bbox ' + JSON.stringify(zRect.bbox)); else log('rect bbox 10m × 8m ✓');

// circle r = 5 (green): 48-gon area = 0.5·48·25·sin(2π/48) = 78.32 m² (true circle 78.54)
await pg.click('#zoneTypes button[data-zt="green_zone"]');
await pg.click('#zoneTools button[data-zt="circle"]');
await drag([-175, 500], [-170, 500]);
const zCirc = await last();
const ngon = 0.5 * 48 * 25 * Math.sin((2 * Math.PI) / 48);
if (zCirc.shape !== 'circle' || zCirc.radius !== 5 || zCirc.polygon.length !== 48) fail('circle ' + JSON.stringify({ s: zCirc.shape, r: zCirc.radius, n: zCirc.polygon.length }));
near(zCirc.areaSqMeters, ngon, 0.05, 'circle area (48-gon of r=5, vertices rounded to 0.01; πr² = 78.54)');
near(zCirc.areaSqMeters, Math.PI * 25, 0.3, 'circle area vs πr² (≤0.3 % polygon error)');

// road (asphalt), width 3 m, miter join, centreline 30 + 20 = 50 m -> area = 150 m²
await pg.click('#zoneTypes button[data-zt="asphalt_road"]');
await pg.click('#zoneTools button[data-zt="road"]');
await pg.fill('#zWidth', '3'); await pg.dispatchEvent('#zWidth', 'change'); await pg.selectOption('#zJoin', 'miter');
await click(-215, 525); await pg.waitForTimeout(400); await click(-185, 525); await pg.waitForTimeout(400); await click(-185, 545); await pg.waitForTimeout(400);
await click(-185, 545, { button: 'right' });
const zRoad = await last();
if (zRoad.shape !== 'road' || zRoad.centerline.length !== 3 || zRoad.width !== 3) fail('road ' + JSON.stringify({ s: zRoad.shape, n: zRoad.centerline?.length, w: zRoad.width }));
near(zRoad.lengthMeters, 50, 0.01, 'road centreline length');
near(zRoad.areaSqMeters, 150, 0.01, 'road area (miter: length × width = 150 m²)');

// screenshot: tools with a polygon draft in progress
await pg.click('#zoneTypes button[data-zt="red_brick"]');
await pg.click('#zoneTools button[data-zt="polygon"]');
for (const p of [[-180, 512], [-168, 510], [-166, 522]]) { await click(...p); await pg.waitForTimeout(400); }
{ const c = await W(-178, 524); await pg.mouse.move(c.x, c.y); }
await pg.waitForTimeout(200);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'zones-tools.png') });
await pg.keyboard.press('Escape');

// ---------------------------------------------------------------- edit: vertex drag, insert, delete, width, type
await pg.click('#zoneTools button[data-zt="select"]');
await click(-210, 510); // select the L polygon
let sel = await pg.evaluate(() => window.__veg.zones.selId);
if (sel !== zPoly.id) fail('select polygon got ' + sel);
await drag([-195, 495], [-193, 493]);
zPoly = (await zones()).find((z) => z.id === zPoly.id);
const expArea = Math.abs(shoelace(zPoly.polygon));
if (!zPoly.polygon.some((q) => q.x === -193 && q.z === 493)) fail('vertex drag: ' + JSON.stringify(zPoly.polygon)); else log('vertex dragged to (-193, 493) ✓');
near(zPoly.areaSqMeters, expArea, 0.01, 'area after vertex drag (shoelace)');
near(zPoly.areaSqMeters, 300 + 0.5 * 20 * 2 + 0.5 * 10 * 2, 0.01, 'area after vertex drag (analytic 330 m²)');
await click(-215, 505); // click on the west edge: insert vertex
zPoly = (await zones()).find((z) => z.id === zPoly.id);
if (zPoly.polygon.length !== 7) fail('insert vertex -> ' + zPoly.polygon.length); else log('vertex inserted on edge ✓ (7 vertices)');
await click(-215, 505, { button: 'right' }); // right-click the handle: delete it
zPoly = (await zones()).find((z) => z.id === zPoly.id);
if (zPoly.polygon.length !== 6) fail('delete vertex -> ' + zPoly.polygon.length); else log('vertex deleted ✓ (6 vertices)');
// road width edit + centreline point drag
await click(-200, 525);
await pg.fill('#zpWidth', '4'); await pg.dispatchEvent('#zpWidth', 'change');
let road = (await zones()).find((z) => z.id === zRoad.id);
near(road.areaSqMeters, 200, 0.01, 'road area after width 4 m');
await drag([-185, 545], [-185, 555]);
road = (await zones()).find((z) => z.id === zRoad.id);
near(road.lengthMeters, 60, 0.01, 'road length after dragging the end point');
// type change (rect brick -> asphalt) then undo
await click(-192, 506);
sel = await pg.evaluate(() => window.__veg.zones.selId);
if (sel !== zRect.id) fail('select rect got ' + sel);
await pg.selectOption('#zpType', 'asphalt_road');
if ((await zones()).find((z) => z.id === zRect.id).type !== 'asphalt_road') fail('type change'); else log('type changed live: red_brick -> asphalt_road ✓');
await blur(); await pg.keyboard.press('Control+z');
if ((await zones()).find((z) => z.id === zRect.id).type !== 'red_brick') fail('undo type change'); else log('Ctrl+Z restored red_brick ✓');

// ---------------------------------------------------------------- layer order: rect over / under the L lawn
const chk = () => pg.evaluate(() => { const r = window.__veg.plantCheck(-197, 502); return { ok: r.ok, ring: !!r.ring, zone: r.zone?.id }; });
let c1 = await chk();
if (c1.zone !== zRect.id || !c1.ring) fail('topmost should be brick rect ' + JSON.stringify(c1)); else log('overlap: brick rect on top -> yellow ring ✓');
await pg.evaluate(() => window.__veg.zones.select(window.__veg.zones.selId));
await click(-192, 506);
await pg.click('#zpDown');
c1 = await chk();
if (c1.zone !== zPoly.id || !c1.ok) fail('after 下移一层 lawn should win ' + JSON.stringify(c1)); else log('下移一层: lawn now on top -> plantable ✓');
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'zones-edit.png') });
await pg.screenshot({ path: path.join(SHOTS, 'zones-ui.png') });
await pg.locator('aside.right').screenshot({ path: path.join(SHOTS, 'zones-props.png') });
await blur(); await pg.keyboard.press('Control+z');
c1 = await chk();
if (c1.zone !== zRect.id) fail('undo reorder'); else log('Ctrl+Z restored layer order ✓');
const handDrawn = (await zones()).length;

// ---------------------------------------------------------------- prefill from game data
await pg.selectOption('#zPrefillRange', 'all');
await pg.click('#bPrefill');
const pre = await pg.evaluate(() => { const z = window.__veg.state.zones; const c = {}; for (const q of z) c[q.type] = (c[q.type] || 0) + 1; return { n: z.length, c, game: z.filter((q) => q.source === 'game').length }; });
log('prefill:', pre.n, 'zones', JSON.stringify(pre.c));
if (pre.game < 1000 || !pre.c.asphalt_road || !pre.c.red_brick || !pre.c.green_zone || !pre.c.building) fail('prefill too small');
if (pre.n !== pre.game + handDrawn) fail('hand-drawn zones lost by prefill');
await pg.evaluate(() => window.__veg.map.centerOn(-60, 230, 1.5));
await pg.waitForTimeout(300);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'zones-prefilled.png') });
await pg.evaluate(() => window.__veg.map.centerOn(-95, 300, 4));
await pg.waitForTimeout(200);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'zones-prefilled-close.png') });

// ---------------------------------------------------------------- plant trees into zones
await pg.click('#modeSeg button[data-m="plant"]');
await pg.evaluate(() => window.__veg.map.centerOn(-88, 292, 3));
await pg.waitForTimeout(200);
const pts = await pg.evaluate(() => window.__veg.plantablePoints(10, 3).map((p) => ({ ...p, zone: window.__veg.plantCheck(p.x, p.z).zone?.id || null })));
if (pts.filter((p) => p.zone).length < 8) fail('points not inside drawn zones');
const kinds = ['oak', 'maple', 'pine', 'shrub', 'oak', 'maple', 'shrub', 'pine', 'flowers', 'grass'];
for (let i = 0; i < pts.length; i++) { await pg.click(`#types button[data-type="${kinds[i % kinds.length]}"]`); await pg.mouse.click(pts[i].cx, pts[i].cy); }
const nVeg = await pg.evaluate(() => window.__veg.state.instances.length);
log('planted into green zones:', nVeg, '(zone-checked points', pts.filter((p) => p.zone).length + ')');
// hover over an asphalt road -> yellow ring + hint
const road2 = await pg.evaluate(() => { const v = window.__veg, m = v.map; for (let k = 0; k < 4000; k++) { const sx = 100 + Math.random() * (m.w - 200), sy = 100 + Math.random() * (m.h - 200); const w = m.toWorld(sx, sy); const r = v.plantCheck(w.x, w.z); if (r.ring && r.zone.type === 'asphalt_road') return v.worldToClient(w.x, w.z); } return null; });
if (!road2) fail('no asphalt zone in view'); else { await pg.click('#types button[data-type="oak"]'); await pg.mouse.move(road2.x, road2.y); await pg.waitForTimeout(250); }
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'zones-planting.png') });

// ---------------------------------------------------------------- export campus_layout.json, clear, re-import
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#bExportAll')]);
const lp = path.join(TMP, 'campus_layout.json');
await dl.saveAs(lp);
if (dl.suggestedFilename() !== 'campus_layout.json') fail('filename ' + dl.suggestedFilename());
const exp = JSON.parse(fs.readFileSync(lp, 'utf8'));
log('exported', exp.zones.length, 'zones,', exp.vegetation.length, 'vegetation,', (fs.statSync(lp).size / 1e6).toFixed(2), 'MB; metadata.counts', JSON.stringify(exp.metadata.counts));
if (exp.metadata.coordinateSystem !== 'right-handed-y-up' || exp.metadata.unit !== 'meters' || !exp.metadata.origin) fail('metadata');
if (exp.zones.some((z) => shoelace(z.polygon) >= 0)) fail('some zones not CCW');
if (exp.zones.some((z) => z.polygon.some((q) => Math.round(q.x * 100) / 100 !== q.x))) fail('zone coords not rounded to 0.01');
for (const s of ['polygon', 'rect', 'circle', 'road']) if (!exp.zones.some((z) => z.shape === s)) fail('missing shape ' + s);
await pg.click('#bClear');
await pg.click('#modeSeg button[data-m="zones"]'); await pg.click('#bZonesClear');
const empty = await pg.evaluate(() => [window.__veg.state.zones.length, window.__veg.state.instances.length]);
if (empty[0] || empty[1]) fail('clear failed ' + empty);
await pg.setInputFiles('#fJson', lp);
await pg.waitForFunction((n) => window.__veg.state.zones.length === n, exp.zones.length, { timeout: 10000 }).catch(() => {});
const re = await pg.evaluate(() => window.__veg.buildLayout());
const strip = (d) => JSON.stringify({ ...d, metadata: { ...d.metadata, createdAt: 0 } });
if (strip(re) !== strip(exp)) {
  fail(`re-import differs: zones ${re.zones.length}/${exp.zones.length}, vegetation ${re.vegetation.length}/${exp.vegetation.length}`);
  const i = re.zones.findIndex((z, k) => JSON.stringify(z) !== JSON.stringify(exp.zones[k])); if (i >= 0) console.log(JSON.stringify(re.zones[i]).slice(0, 400), '\n', JSON.stringify(exp.zones[i]).slice(0, 400));
  for (const k of Object.keys(exp)) if (JSON.stringify(re[k]) !== JSON.stringify(exp[k])) console.log('differs:', k, JSON.stringify(re[k]).slice(0, 600), '\n vs', JSON.stringify(exp[k]).slice(0, 600));
} else log('re-import identical: zones', re.zones.length, '· vegetation', re.vegetation.length, '· coordinates/params byte-identical ✓');

// old format: campus_vegetation.json -> vegetation (zones untouched)
const oldF = path.join(TMP, 'campus_vegetation.json');
if (fs.existsSync(oldF)) {
  const old = JSON.parse(fs.readFileSync(oldF, 'utf8'));
  await pg.setInputFiles('#fJson', oldF);
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => [window.__veg.state.instances.length, window.__veg.state.zones.length]);
  if (r[0] !== old.instances.length || r[1] !== exp.zones.length) fail('old-format import ' + r); else log('old campus_vegetation.json imported:', r[0], 'vegetation, zones kept', r[1], '✓');
} else log('(skip old-format import: run e2e.mjs first)');

// 3D with zones painted on the ground
await pg.click('#viewSeg button[data-v="3d"]');
await pg.waitForTimeout(1500);
await pg.evaluate(() => { const v = window.__veg.view3d; v.focus({ x: -88, z: 300, dist: 110 }); v.renderNow(); });
await pg.waitForTimeout(800);
await pg.locator('#main').screenshot({ path: path.join(SHOTS, 'zones-3d.png') });

if (errors.length) fail('console errors:\n' + errors.join('\n')); else log('no console errors');
await browser.close();
log(process.exitCode ? 'FAILED' : 'ALL OK');
