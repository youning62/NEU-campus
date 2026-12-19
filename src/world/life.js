// Life: traffic (moving + parked vehicles, MBTA route 39 buses) and pedestrians, animated via ctx.onUpdate.
// Helpers live in src/world/life/.
import { buildTraffic } from './life/traffic.js';
import { buildPeople } from './life/people.js';
import { computeRoadLayouts } from './life/roadLayout.js';
import { createCompactor } from './life/compact.js';

export const replaces = [];
const DEBUG_ROADS = false; // draws drivable road centerlines (magenta) for debugging lanes

export async function build(ctx) {
  const layouts = computeRoadLayouts(ctx.data);
  const traffic = buildTraffic(ctx, { layouts });
  const people = buildPeople(ctx, { layouts });

  // initial position: the URL camera if any (so screenshots / deep links start with a busy street), else the player
  let px = ctx.player?.pos?.x || 0, pz = ctx.player?.pos?.z || 0;
  try {
    const cam = new URLSearchParams(location.search).get('cam');
    if (cam) { const v = cam.split(',').map(Number); if (isFinite(v[0]) && isFinite(v[2])) { px = v[0]; pz = v[2]; } }
  } catch (e) { /* no location */ }
  traffic.warm(px, pz, 40);
  people.warm(px, pz);
  // perf: pack visible instances to the front and draw only those (mesh.count). ?nopack or ?pipe=0 disables it.
  const inst = [];
  for (const n of ['life-traffic', 'life-people']) ctx.scene.getObjectByName(n)?.traverse((o) => { if (o.isInstancedMesh) inst.push(o); });
  let noPack = false; try { const sp = new URLSearchParams(location.search); noPack = sp.has('nopack') || sp.get('pipe') === '0'; } catch (e) { /* no location */ }
  const pack = noPack ? { begin() {}, end() {} } : createCompactor(ctx.THREE, inst);
  pack.end();

  let night = 0;
  ctx.time.onChange((t) => { night = t.night; traffic.uniforms.uNight.value = t.night; });

  let lastX = px, lastZ = pz;
  let perfAcc = 0, perfN = 0;
  ctx.onUpdate((dt) => {
    const t0 = performance.now();
    pack.begin();
    const p = ctx.player.pos;
    // teleport / fast jump: re-seed around the new position
    if (Math.hypot(p.x - lastX, p.z - lastZ) > 150) { traffic.warm(p.x, p.z, 8); people.warm(p.x, p.z); }
    lastX = p.x; lastZ = p.z;
    const d = Math.min(dt, 0.1);
    traffic.update(d, p.x, p.z, night);
    people.update(d, p.x, p.z);
    pack.end();
    perfAcc += performance.now() - t0; perfN++;
    if (perfN === 120) { ctx.lifePerf = perfAcc / perfN; perfAcc = 0; perfN = 0; }
  });
  ctx.life = { traffic, people, pack };
  if (DEBUG_ROADS) {
    const THREE = ctx.THREE; const pos = [];
    for (const r of ctx.data.roads) {
      if (!/^(primary|secondary|tertiary|residential|unclassified|primary_link|secondary_link)$/.test(r.t)) continue;
      for (let i = 1; i < r.p.length; i++) pos.push(r.p[i-1][0], 0.3, r.p[i-1][1], r.p[i][0], 0.3, r.p[i][1]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ctx.scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xff00ff })));
  }
  const tri = {}; let tt = 0;
  ctx.scene.traverse((o) => { if (o.isInstancedMesh && /^(car|ped)-/.test(o.name)) { const g = o.geometry; const n = (g.index ? g.index.count : g.attributes.position.count) / 3 * o.count; tri[o.name] = Math.round(n); tt += n; } });
  console.log('[life]', JSON.stringify({ traffic: traffic.info, active: traffic.activeCount(), people: people.info, tris: Math.round(tt), tri }));
}
