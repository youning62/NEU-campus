// Dump street-prop instances near the rebuilt streets (walks the player along them so pooled props are populated).
// Instanced meshes: one row per instance (origin). Plain meshes: one row per mesh whose world bbox is small (< 8 m)
// and starts near the ground (bus shelters, signal poles, benches, ...), at the bbox centre with the bbox bottom as y.
// usage: node props_dump.mjs <build> <out.json>
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const { chromium } = createRequire(new URL('../../../package.json', import.meta.url))('playwright');
const [build, outF] = process.argv.slice(2);
const SPOTS = [[-150, 165], [-150, 200], [-152, 240], [-153, 280], [-160, 330], [-170, 380], [-60, 130], [-58, 170], [-55, 210], [-45, 255], [-40, 300],
  [-100, 40], [-80, 95], [-100, 150], [-200, 235], [-320, 335], [-270, 365], [-220, 390], [-300, 180], [-330, 240], [-280, 120], [-350, 320], [-115, 145]];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto('file://' + path.resolve(build, 'dev.html') + '?cam=-150,0,165,0,0,70&t=12&nohud=1&season=summer&weather=0', { timeout: 400000 });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
await page.waitForTimeout(800);
const all = new Map();
for (const [x, z] of SPOTS) {
  const got = await page.evaluate(async ([x, z]) => {
    const ctx = window.__ctx, pl = ctx.player;
    pl.teleport(x, z, 0, 0);
    await new Promise((res) => { let n = 0; const f = () => { if (++n >= 8) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const out = [], m4 = new ctx.camera.matrix.constructor(), v = new ctx.camera.position.constructor();
    const nameOf = (o) => { let nm = o.name || ''; for (let p = o.parent; p && !nm; p = p.parent) nm = p.name || ''; return nm; };
    ctx.scene.updateMatrixWorld(true);
    ctx.scene.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const nm = nameOf(o);
      if (/^(life-|ped-|car|traffic|ground|pits|sky)/.test(nm)) return;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld); v.setFromMatrixPosition(m4);
          if (Math.hypot(v.x - x, v.z - z) < 45 && v.y > -1 && v.y < 3) out.push([nm, +v.x.toFixed(2), +v.y.toFixed(3), +v.z.toFixed(2), 'i']);
        }
        return;
      }
      const g = o.geometry; if (!g) return;
      if (!g.boundingBox) g.computeBoundingBox();
      const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
      const dx = b.max.x - b.min.x, dz = b.max.z - b.min.z;
      if (Math.hypot(dx, dz) > 8 || b.min.y < -1 || b.min.y > 1) return;
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      if (Math.hypot(cx - x, cz - z) < 45) out.push([nm, +cx.toFixed(2), +b.min.y.toFixed(3), +cz.toFixed(2), 'm', +dx.toFixed(2), +dz.toFixed(2), +(b.max.y - b.min.y).toFixed(2)]);
    });
    return out;
  }, [x, z]);
  for (const r of got) all.set(r.slice(0, 4).join('|'), r);
}
fs.writeFileSync(outF, JSON.stringify([...all.values()]));
console.log('rows', all.size);
await browser.close();
