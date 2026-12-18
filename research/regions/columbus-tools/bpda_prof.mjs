// usage: node research/regions/columbus-tools/bpda_prof.mjs <osmId|BPDA id> ...  -> bbox + area-weighted roof levels (m above grade)
// usage: node bpda_prof.mjs <osmId|bpdaId>... -> roof levels (area-weighted horizontal faces by height)
import pack from '/home/user/neu-campus/src/data/bpda_campus.js';
import zlib from 'zlib';
const buf = zlib.gunzipSync(Buffer.from(pack.bin, 'base64'));
let nvTot = 0; for (const m of pack.models) nvTot += m[6];
const P = new Int16Array(buf.buffer, buf.byteOffset, nvTot * 3);
const I = new Uint16Array(buf.buffer, buf.byteOffset + nvTot * 6);
let vo = 0, io = 0; const want = process.argv.slice(2);
for (const [id, name, osm, cx, cz, h, nv, ni] of pack.models) {
  if (want.some(w => w === id || osm.includes(w))) {
    const v = (k) => [P[(vo + k) * 3] * pack.q + cx, P[(vo + k) * 3 + 1] * pack.q, P[(vo + k) * 3 + 2] * pack.q + cz];
    const lv = new Map(); let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;
    for (let t = 0; t < ni; t += 3) {
      const a = v(I[io + t]), b = v(I[io + t + 1]), c = v(I[io + t + 2]);
      for (const q of [a,b,c]) { minx=Math.min(minx,q[0]);maxx=Math.max(maxx,q[0]);minz=Math.min(minz,q[2]);maxz=Math.max(maxz,q[2]); }
      const e1 = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], e2 = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
      const n = [e1[1]*e2[2]-e1[2]*e2[1], e1[2]*e2[0]-e1[0]*e2[2], e1[0]*e2[1]-e1[1]*e2[0]];
      const L = Math.hypot(...n); if (L < 1e-6) continue;
      if (Math.abs(n[1]) / L > 0.9) { const y = Math.round((a[1]+b[1]+c[1])/3*2)/2; if (y>0.5) lv.set(y, (lv.get(y)||0) + L/2); }
    }
    console.log(id, name, osm.join(','), 'bbox', minx.toFixed(1), minz.toFixed(1), maxx.toFixed(1), maxz.toFixed(1));
    console.log('  roof levels (y: m2):', [...lv].filter(([y,a])=>a>4).sort((a,b)=>a[0]-b[0]).map(([y,a])=>`${y}:${a.toFixed(0)}`).join('  '));
  }
  vo += nv; io += ni;
}
