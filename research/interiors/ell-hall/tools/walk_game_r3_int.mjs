// Ell r3 integration: in-game walk check (the game's own walkable.heightAt + colliders.resolve, r 0.35, step-up 0.55),
// adapted from .agent/ell-r3/walk.mjs. Build first (scratch GLB, never the shared one), e.g.
//   node .agent/ell-r3/sbuild.mjs --out=<dist> --only=ground,buildings,ell-hall,blackman-auditorium,curry-student-center --glb=<scratch>/ell-hall.glb
//   node research/interiors/ell-hall/tools/walk_game_r3_int.mjs <dist>
// A route passes when it reaches its last point (< 0.15 m) at the wanted height with no fall > 0.30 m and no block.
// r6.2 seam probe (r6.2-brief E4): walkable.heightAt + colliders.resolve (player radius 0.35, h 1.8) at Curry u 3.4 / 4.35 / 5.2
// (r6.6, review-r6.5 Ell 4; r6.4-r6.5: 3.4 / 4.35 / 5.6; was 2.9 / 4.35 / 5.5), v VP - 1.5 .. VP + 3.5 every 0.1 (routes_r3_int.py --probe; r6.7: VP 63.05 -> 61.55 .. 66.55; r6.2-r6.6: 67.0 .. 72.0 at VP 68.5). Floor must be 0.15 +- 0.02; the push is reported as its +u / +v
// components (a side wall 0.2 m away pushes along u; a collider across the opening would push along v). Pass rule below.
// r6.8 (r6.8-brief §4 E2 / E7): the floor is plan.json levels.ground (-2.14), read from the probe JSON ('floor'); the routes
// start / end at it; the game's heightAt is wrapped by src/world/interiors/sunken.js (Curry + Ell).
// r7.0 (r7.0-brief §4 E6 / E7): floor = levels.ground = -0.85 (from the probe JSON); routes follow the 8 + 8 Stair 1 and the
// straight 16-riser STAIR 2 (routes_r3_int.py).
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
const dir = process.argv[2];
const routes = JSON.parse(execFileSync('python3', ['-I', 'research/interiors/ell-hall/tools/routes_r3_int.py', '.']).toString());
const probe = JSON.parse(execFileSync('python3', ['-I', 'research/interiors/ell-hall/tools/routes_r3_int.py', '.', '--probe']).toString());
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
const FLOOR = probe.floor ?? 0.15;   // r7.0: plan.json levels.ground (-0.85; r6.8 -2.14), from routes_r3_int.py --probe
const pr = await page.evaluate(({ samples, eu, ev, floor }) => {
  const { walkable, colliders } = window.__ctx;
  const rows = [];
  for (const [u, v, x, z] of samples) {
    const y = walkable.heightAt(x, z, floor + 0.55);
    const rr = {};
    for (const R of [0.35, 0.05]) {
      const p = { x, y, z }; colliders.resolve(p, R, 1.8);
      const dx = p.x - x, dz = p.z - z; rr[R] = [dx * eu[0] + dz * eu[1], dx * ev[0] + dz * ev[1]];
    }
    rows.push({ u, v, y, pu: rr[0.35][0], pv: rr[0.35][1], pu5: rr[0.05][0], pv5: rr[0.05][1] });
  }
  return rows;
}, probe);
const PU = [...new Set(pr.map((r) => r.u))];
let probeOk = true;
for (const u of PU) {
  const rs = pr.filter((r) => r.u === u); const ys = rs.map((r) => r.y);
  const mx = (k) => Math.max(...rs.map((r) => Math.abs(r[k])));
  // pass: floor 0.15 +- 0.02 and no collider at the sample point (R 0.05 push 0); on the centre line also no push at the
  // player radius. At u 3.4 / 5.2 the side faces (r6.6: west nib / Curry west jamb u 3.10, west leaf collider 3.255-3.295;
  // east nib / Curry east jamb u 5.57, east leaf collider 5.365-5.415; review-r6.5 H6 / H9) are <= 0.35 away, so a
  // player-radius push there is wall clearance (reported, not a failure).
  const ok = ys.every((y) => Math.abs(y - FLOOR) <= 0.02) && mx('pu5') < 1e-6 && mx('pv5') < 1e-6 && (u !== 4.35 || (mx('pu') < 1e-6 && mx('pv') < 1e-6));
  probeOk = probeOk && ok;
  console.log(`SEAM PROBE u ${u}: v ${rs[0].v}..${rs[rs.length - 1].v} n ${rs.length} floor min ${Math.min(...ys).toFixed(3)} max ${Math.max(...ys).toFixed(3)}` +
    ` | push R0.35 max |u| ${mx('pu').toFixed(3)} |v| ${mx('pv').toFixed(3)} | push R0.05 max |u| ${mx('pu5').toFixed(3)} |v| ${mx('pv5').toFixed(3)} ${ok ? 'OK' : 'FAIL'}`);
  const pushed = rs.filter((r) => Math.abs(r.pu) > 1e-6).map((r) => r.v);
  if (pushed.length) console.log(`   R0.35 u-push at v ${pushed[0]}..${pushed[pushed.length - 1]} (${pushed.length} samples)`);
}
console.log(`SEAM PROBE ${probeOk ? 'CLEAN' : 'FAIL'}`);
let n = 0; for (const [k, v] of Object.entries(res)) { if (v.ok) n++; console.log(`${v.ok ? 'OK  ' : 'FAIL'} ${k}  ${JSON.stringify(v)}`); }
console.log(`GAME WALK SUMMARY ${n} / ${Object.keys(res).length}`); console.log('pageerrors', errs);
await browser.close();
