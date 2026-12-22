// Ell r3 integration: in-game walk check (the game's own walkable.heightAt + colliders.resolve, r 0.35, step-up 0.55),
// adapted from .agent/ell-r3/walk.mjs. Build first (scratch GLB, never the shared one), e.g.
//   node .agent/ell-r3/sbuild.mjs --out=<dist> --only=ground,buildings,ell-hall,blackman-auditorium,curry-student-center --glb=<scratch>/ell-hall.glb
//   node research/interiors/ell-hall/tools/walk_game_r3_int.mjs <dist>
// A route passes when it reaches its last point (< 0.15 m) at the wanted height with no fall > 0.30 m and no block.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
const dir = process.argv[2];
const routes = JSON.parse(execFileSync('python3', ['-I', 'research/interiors/ell-hall/tools/routes_r3_int.py', '.']).toString());
const LOCKDIR = '/tmp/neu-shot-slots'; fs.mkdirSync(LOCKDIR, { recursive: true }); let slot = null;
while (slot === null) { const f = `${LOCKDIR}/slot0`; try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch {} if (slot === null) await new Promise((r) => setTimeout(r, 3000)); }
process.on('exit', () => { try { fs.rmSync(slot, { force: true }); } catch {} });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto('file://' + path.resolve(dir, 'dev.html') + '?cam=88,1.76,-6,206,0&t=14&nohud=1', { timeout: 400000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
await page.waitForTimeout(1500);
const res = await page.evaluate((routes) => {
  const { walkable, colliders } = window.__ctx; const out = {};
  for (const [name, r] of Object.entries(routes)) {
    const pts = r.pts; const p = { x: pts[0][0], y: r.y0, z: pts[0][1] }; let blocked = null, fall = 0, ymin = 1e9;
    p.y = walkable.heightAt(p.x, p.z, p.y + 0.55);
    for (let i = 1; i < pts.length && !blocked; i++) {
      const [tx, tz] = pts[i];
      for (let k = 0; k < 4000; k++) {
        const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < 0.05) break;
        const st = Math.min(0.05, d); const ox = p.x, oz = p.z;
        p.x += dx / d * st; p.z += dz / d * st;
        const f = walkable.heightAt(p.x, p.z, p.y + 0.55);
        if (f < p.y - 0.25) fall = Math.max(fall, p.y - f);
        p.y = f; ymin = Math.min(ymin, p.y);
        colliders.resolve(p, 0.35, 1.8);
        if (Math.hypot(p.x - ox, p.z - oz) < 0.005) { blocked = [i, +p.x.toFixed(2), +p.y.toFixed(3), +p.z.toFixed(2)]; break; }
      }
    }
    const last = pts[pts.length - 1]; const miss = Math.hypot(p.x - last[0], p.z - last[1]);
    out[name] = { ok: !blocked && miss < 0.15 && Math.abs(p.y - r.want) < 0.02 && fall <= 0.30, blocked, miss: +miss.toFixed(2), y: +p.y.toFixed(3), ymin: +ymin.toFixed(3), fall: +fall.toFixed(2) };
  }
  return out;
}, routes);
let n = 0; for (const [k, v] of Object.entries(res)) { if (v.ok) n++; console.log(`${v.ok ? 'OK  ' : 'FAIL'} ${k}  ${JSON.stringify(v)}`); }
console.log(`GAME WALK SUMMARY ${n} / ${Object.keys(res).length}`); console.log('pageerrors', errs);
await browser.close();
