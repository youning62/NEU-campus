// Krentzman Quad, Husky circle, Centennial Common: statue, gateway, seat walls, benches, lamp posts with NEU banners.
import * as THREE from 'three';
import { pointInPoly, rng, canvasTexture, samplePolyline, polyLength } from '../../core/util.js';
import { edgeFrame, frameBox, place, boxGeom } from './geo.js';
import { signOnFrame } from './signs.js';

const HUSKY_AT = [74.5, -33.8];      // centre of the Krentzman Quad lawn circle
const PLAZA_AT = [81.7, 97.7];       // paved circle between Hayden, Curry, Snell & Churchill
const KRENTZ_EDGE = [[85.7, -74.5], [32.5, -46.0]]; // Huntington Ave edge of the quad

function findArea(ctx, name) { return ctx.data.areas.find((a) => a.name === name && a.k.startsWith('leisure')) || ctx.data.areas.find((a) => a.name === name); }

// ---------------- husky statue ----------------
function huskyGeoms(x, y, z, rot, s = 1.7) {
  const out = [];
  const add = (g, px, py, pz, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
    out.push(g.index ? g.toNonIndexed() : g);
  };
  // local frame: +x = forward (head), y up. Standing, alert Siberian husky.
  add(new THREE.SphereGeometry(0.5, 18, 12), -0.02, 0.64, 0, 0, 1.1, 0.56, 0.5);      // torso
  add(new THREE.SphereGeometry(0.27, 16, 12), 0.3, 0.68, 0, 0, 1, 1.1, 0.95);       // chest
  add(new THREE.SphereGeometry(0.25, 14, 10), -0.4, 0.66, 0, 0, 1, 1, 0.95);        // haunch
  add(new THREE.SphereGeometry(0.2, 14, 10), 0.42, 0.86, 0, 0, 1, 1.15, 1.05);      // neck ruff
  add(new THREE.CylinderGeometry(0.12, 0.17, 0.34, 12), 0.5, 0.95, 0, 0, 1, 1, 1, 0, -0.6); // neck
  add(new THREE.SphereGeometry(0.16, 16, 12), 0.62, 1.08, 0, 0, 1.15, 0.95, 0.95);  // skull
  add(new THREE.CylinderGeometry(0.045, 0.085, 0.24, 10), 0.8, 1.03, 0, 0, 1, 1, 1, 0, Math.PI / 2 + 0.12); // muzzle
  add(new THREE.SphereGeometry(0.04, 8, 6), 0.92, 1.02, 0);                          // nose
  for (const sz of [-1, 1]) {
    add(new THREE.ConeGeometry(0.06, 0.17, 4), 0.58, 1.25, sz * 0.085, 0, 1, 1, 0.55, sz * 0.18, -0.12); // ears
    add(new THREE.SphereGeometry(0.03, 6, 4), 0.74, 1.13, sz * 0.07);                // eyes
    // front legs
    add(new THREE.CylinderGeometry(0.06, 0.05, 0.52, 8), 0.3, 0.27, sz * 0.12);
    add(new THREE.SphereGeometry(0.06, 8, 6), 0.33, 0.03, sz * 0.12, 0, 1.4, 0.6, 1);
    // hind legs: thigh + angled shank
    add(new THREE.SphereGeometry(0.15, 10, 8), -0.4, 0.55, sz * 0.13, 0, 1, 1.4, 0.8);
    add(new THREE.CylinderGeometry(0.06, 0.05, 0.3, 8), -0.5, 0.33, sz * 0.13, 0, 1, 1, 1, 0, -0.5);
    add(new THREE.CylinderGeometry(0.05, 0.045, 0.22, 8), -0.52, 0.12, sz * 0.13, 0, 1, 1, 1, 0, 0.3);
    add(new THREE.SphereGeometry(0.06, 8, 6), -0.5, 0.03, sz * 0.13, 0, 1.4, 0.6, 1);
  }
  // bushy tail curled up over the back
  add(new THREE.TorusGeometry(0.15, 0.07, 8, 14, Math.PI * 1.25), -0.56, 0.86, 0, 0, 1, 1, 1, 0, -0.9);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot, 0)), new THREE.Vector3(s, s, s));
  for (const g of out) g.applyMatrix4(m);
  return out;
}

function boulder(seed, r) {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const R = rng(seed), pos = g.attributes.position;
  const map = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    if (!map.has(k)) map.set(k, 0.8 + R() * 0.35);
    const f = map.get(k);
    pos.setXYZ(i, pos.getX(i) * f * 1.3, Math.max(pos.getY(i) * f * 0.7, -r * 0.2), pos.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------- props ----------------
function benchGeoms(bk, x, z, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; // u along bench, v back(+)/front(-)
  for (let k = 0; k < 4; k++) { const p = P(0, -0.2 + k * 0.11); bk.get('wood').add(boxGeom(1.8, 0.045, 0.085, p[0], 0.58, p[1], rot)); }
  for (let k = 0; k < 3; k++) {
    const g = new THREE.BoxGeometry(1.8, 0.085, 0.04);
    bk.get('wood').add(place(g, ...[P(0, 0.26 + k * 0.012)].map((p) => [p[0], 0.75 + k * 0.12, p[1]])[0], rot, 1, 1, 1, -0.2));
  }
  for (const u of [-0.75, 0.75]) {
    const p = P(u, 0);
    bk.get('darkMetal').add(boxGeom(0.06, 0.58, 0.5, p[0], 0.15, p[1], rot));
    const q = P(u, 0.27);
    bk.get('darkMetal').add(boxGeom(0.05, 0.5, 0.05, q[0], 0.62, q[1], rot));
  }
}

function lampGeoms(bk, x, z, banner, rot) {
  const y = 0.15;
  bk.get('darkMetal').add(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 10).translate(x, y + 0.25, z).toNonIndexed());
  bk.get('darkMetal').add(new THREE.CylinderGeometry(0.06, 0.085, 4.2, 8).translate(x, y + 2.6, z).toNonIndexed());
  bk.get('darkMetal').add(new THREE.CylinderGeometry(0.13, 0.08, 0.2, 8).translate(x, y + 4.75, z).toNonIndexed());
  // acorn-style lantern
  bk.get('lampGlow').add(new THREE.SphereGeometry(0.26, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1, 1.45, 1).translate(x, y + 5.02, z).toNonIndexed());
  bk.get('lampGlow').add(new THREE.CylinderGeometry(0.21, 0.13, 0.3, 12).translate(x, y + 4.98, z).toNonIndexed());
  bk.get('darkMetal').add(new THREE.ConeGeometry(0.12, 0.28, 8).translate(x, y + 5.5, z).toNonIndexed());
  if (banner) {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const sgn of [-1, 1]) {
      // arm
      bk.get('darkMetal').add(boxGeom(0.75, 0.04, 0.04, x + sgn * 0.4 * c, y + 4.2, z - sgn * 0.4 * s, rot));
      bk.get('darkMetal').add(boxGeom(0.75, 0.04, 0.04, x + sgn * 0.4 * c, y + 2.6, z - sgn * 0.4 * s, rot));
      for (const flip of [0, Math.PI]) {
        const g = new THREE.PlaneGeometry(0.62, 1.55);
        g.translate(0, 0, 0.004);
        bk.get('banner').add(place(g, x + sgn * 0.43 * c, y + 3.4, z - sgn * 0.43 * s, rot + Math.PI / 2 + flip));
      }
    }
  }
}

function seatWallArc(bk, ctx, cx, cz, r, a0, a1, h = 0.45, w = 0.5, mat = 'granite') {
  const n = Math.max(2, Math.ceil(((a1 - a0) * r) / 1.2));
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  for (let i = 0; i < n; i++) {
    const F = edgeFrame(pts[i], pts[i + 1]);
    frameBox(bk.get(mat), F, -0.02, F.L + 0.02, 0, h, -w / 2, w / 2, { bottom: false, back: true });
  }
  ctx.colliders.addPolyline(pts, 0, h);
}

/** angles (rad) at which footways cross a circle */
function pathAngles(ctx, cx, cz, r) {
  const res = [];
  for (const rd of ctx.data.roads) {
    if (!['footway', 'path', 'pedestrian', 'steps', 'cycleway'].includes(rd.t)) continue;
    const p = rd.p;
    for (let i = 1; i < p.length; i++) {
      const d0 = Math.hypot(p[i - 1][0] - cx, p[i - 1][1] - cz), d1 = Math.hypot(p[i][0] - cx, p[i][1] - cz);
      if ((d0 - r) * (d1 - r) <= 0 && d0 !== d1) {
        const t = (r - d0) / (d1 - d0);
        const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
        res.push(Math.atan2(z - cz, x - cx));
      }
    }
  }
  return res;
}
function arcsAvoiding(angles, gap) {
  // returns [a0,a1] arcs covering the circle minus +-gap around each angle
  if (!angles.length) return [[0, Math.PI * 2]];
  const a = angles.map((x) => (x + Math.PI * 2) % (Math.PI * 2)).sort((p, q) => p - q);
  const arcs = [];
  for (let i = 0; i < a.length; i++) {
    const s = a[i] + gap, e = (i + 1 < a.length ? a[i + 1] : a[0] + Math.PI * 2) - gap;
    if (e - s > 0.15) arcs.push([s, e]);
  }
  return arcs;
}

function medallionTex() {
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = '#7d7a73'; g.fillRect(0, 0, 512, 512);
    const c = 256;
    g.fillStyle = '#5d5a54'; g.beginPath(); g.arc(c, c, 252, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c9c3b5'; g.beginPath(); g.arc(c, c, 236, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#a3262e'; g.beginPath(); g.arc(c, c, 168, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8e2d6'; g.beginPath(); g.arc(c, c, 150, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#a3262e';
    g.font = 'bold 190px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', c, c + 10);
    // ring text
    g.fillStyle = '#3c3a36'; g.font = 'bold 34px Georgia, serif';
    const txt = 'NORTHEASTERN UNIVERSITY • BOSTON • 1898 • ';
    for (let i = 0; i < txt.length; i++) {
      const a = (i / txt.length) * Math.PI * 2 - Math.PI / 2;
      g.save(); g.translate(c + Math.cos(a) * 202, c + Math.sin(a) * 202); g.rotate(a + Math.PI / 2); g.fillText(txt[i], 0, 0); g.restore();
    }
    // compass points
    g.fillStyle = '#5d5a54';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.save(); g.translate(c, c); g.rotate(a); g.beginPath(); g.moveTo(0, -236); g.lineTo(-10, -170); g.lineTo(10, -170); g.fill(); g.restore();
    }
  }, { anisotropy: 8 });
}

function disc(cx, cz, r, y, seg = 48) {
  const g = new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2);
  g.translate(cx, y, cz);
  return g.toNonIndexed();
}

export function buildSite(env) {
  const { ctx, bk, signs, mats } = env;
  const R = rng('site');

  // ---------- Husky statue in the Krentzman Quad circle ----------
  {
    const [x, z] = HUSKY_AT;
    const g = bk.get('granite');
    g.add(new THREE.CylinderGeometry(2.0, 2.1, 0.35, 32).translate(x, 0.175, z).toNonIndexed());
    g.add(new THREE.CylinderGeometry(1.45, 1.55, 0.55, 8).translate(x, 0.35 + 0.275, z).toNonIndexed());
    const b = boulder(7, 0.9); b.translate(x, 0.9 + 0.35, z);
    g.add(b);
    // statue faces the Huntington Ave gateway (north-west)
    const rot = Math.atan2(-(-73 - z), (81.6 - x)) ;
    for (const h of huskyGeoms(x - 0.1, 1.72, z, rot)) bk.get('bronze').add(h);
    ctx.colliders.addCircle(x, z, 2.05, 0, 3.5, 12);
    // plaque on the pedestal facing the gateway
    const dir = [Math.cos(-rot), Math.sin(-rot)];
    const p0 = [x + dir[0] * 1.5 - dir[1] * 0.6, z + dir[1] * 1.5 + dir[0] * 0.6], p1 = [x + dir[0] * 1.5 + dir[1] * 0.6, z + dir[1] * 1.5 - dir[0] * 0.6];
    const F = edgeFrame(p1, p0);
    frameBox(bk.get('bronze'), F, 0.05, F.L - 0.05, 0.45, 0.8, -0.02, 0.03);
    signOnFrame(bk.get('signs'), signs, F, 'GO HUSKIES', F.L / 2, 0.625, 0.035, 0.18, 'bronze', 1.0);
    // granite curb ring around the lawn circle
    seatWallArc(bk, ctx, x, z, 10.4, 0, Math.PI * 2, 0.3, 0.3);
    ctx.labels.add({ name: 'Husky Statue', zh: '哈士奇雕像', x, z, kind: 'landmark', priority: 2, radius: 3, teleport: { x: x - 9, z: z - 9, yaw: Math.atan2(-9, -9) } });
  }

  // ---------- Huntington Ave gateway: piers + lettered wall ----------
  {
    const [A, B] = KRENTZ_EDGE;
    const F0 = edgeFrame(A, B); // A -> B along Huntington edge; normal side?
    // inward offset: choose the side pointing into the quad
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const qa = findArea(ctx, 'Krentzman Quadrangle');
    const inward = qa && pointInPoly(mid[0] - F0.n[0] * 2, mid[1] - F0.n[1] * 2, qa.p) ? -1 : 1;
    // build frame so that +n points to Huntington (outward from quad)
    const F = inward === -1 ? F0 : edgeFrame(B, A);
    const L = F.L;
    const sOf = (t) => (inward === -1 ? t : L - t); // t measured from A (east end, by Dodge)
    const dIn = -0.9; // wall line inside the lawn edge
    const brick = bk.get('brickRed'), st = bk.get('stone'), gr = bk.get('granite');
    const pier = (t) => {
      const s = sOf(t);
      frameBox(brick, F, s - 0.55, s + 0.55, 0, 2.7, dIn - 0.55, dIn + 0.55, { bottom: false, back: true });
      frameBox(st, F, s - 0.68, s + 0.68, 2.7, 2.95, dIn - 0.68, dIn + 0.68, { back: true });
      frameBox(st, F, s - 0.6, s + 0.6, 0, 0.45, dIn - 0.6, dIn + 0.6, { bottom: false, back: true });
      const p = F.P(s, 0, dIn);
      bk.get('darkMetal').add(new THREE.CylinderGeometry(0.12, 0.2, 0.3, 8).translate(p[0], 3.1, p[2]).toNonIndexed());
      bk.get('lampGlow').add(new THREE.SphereGeometry(0.3, 12, 8).scale(1, 1.3, 1).translate(p[0], 3.55, p[2]).toNonIndexed());
      bk.get('darkMetal').add(new THREE.ConeGeometry(0.14, 0.25, 8).translate(p[0], 4.0, p[2]).toNonIndexed());
      ctx.colliders.addCircle(p[0], p[2], 0.75, 0, 3);
    };
    const wall = (t0, t1, h = 0.95) => {
      const s0 = Math.min(sOf(t0), sOf(t1)), s1 = Math.max(sOf(t0), sOf(t1));
      frameBox(brick, F, s0, s1, 0, h, dIn - 0.25, dIn + 0.25, { bottom: false, back: true });
      frameBox(gr, F, s0 - 0.03, s1 + 0.03, h, h + 0.12, dIn - 0.32, dIn + 0.32, { back: true });
      ctx.colliders.addPolyline([[F.P(s0, 0, dIn)[0], F.P(s0, 0, dIn)[2]], [F.P(s1, 0, dIn)[0], F.P(s1, 0, dIn)[2]]], 0, h + 0.1);
    };
    pier(1.6); pier(7.0);
    wall(7.6, 13.5); wall(26.5, 37);
    // central sign panel: limestone slab with bronze letters, framed by brick
    {
      const s0 = Math.min(sOf(13.5), sOf(26.5)), s1 = Math.max(sOf(13.5), sOf(26.5)), sc = (s0 + s1) / 2;
      frameBox(brick, F, s0, s1, 0, 1.55, dIn - 0.35, dIn + 0.35, { bottom: false, back: true });
      frameBox(st, F, s0 - 0.05, s1 + 0.05, 1.55, 1.72, dIn - 0.42, dIn + 0.42, { back: true });
      frameBox(st, F, s0 + 0.5, s1 - 0.5, 0.35, 1.4, dIn + 0.35, dIn + 0.4, {});
      signOnFrame(bk.get('signs'), signs, F, 'NORTHEASTERN UNIVERSITY', sc, 0.9, dIn + 0.405, 0.55, 'bronze', s1 - s0 - 1.4);
      for (const s of [s0 + 0.35, s1 - 0.35]) frameBox(brick, F, s - 0.35, s + 0.35, 0, 1.95, dIn - 0.45, dIn + 0.45, { bottom: false, back: true });
      for (const s of [s0 + 0.35, s1 - 0.35]) frameBox(st, F, s - 0.42, s + 0.42, 1.95, 2.1, dIn - 0.52, dIn + 0.52, { back: true });
      ctx.colliders.addPolyline([[F.P(s0, 0, dIn)[0], F.P(s0, 0, dIn)[2]], [F.P(s1, 0, dIn)[0], F.P(s1, 0, dIn)[2]]], 0, 1.8);
      // ground lights for the sign
      for (const k of [0.25, 0.5, 0.75]) {
        const p = F.P(s0 + (s1 - s0) * k, 0, dIn + 1.6);
        bk.get('darkMetal').add(boxGeom(0.3, 0.25, 0.3, p[0], 0.0, p[2], F.angle));
      }
    }
    // planting bed behind the sign wall
    {
      const s0 = Math.min(sOf(8), sOf(36)), s1 = Math.max(sOf(8), sOf(36));
      frameBox(bk.get('hedge'), F, s0, s1, 0, 0.85, dIn - 1.6, dIn - 0.35, { bottom: false, back: true });
    }
  }

  // ---------- paved circle with NEU medallion (between Hayden, Curry, Snell, Churchill) ----------
  {
    const [x, z] = PLAZA_AT;
    const med = new THREE.MeshStandardMaterial({ map: medallionTex(), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    mats.medallion = med;
    const pv = disc(x, z, 10.6, 0.16, 64);
    { const u = pv.attributes.uv, p = pv.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), -p.getZ(i)); }
    bk.get('brickPave').add(pv);
    const md = disc(x, z, 2.6, 0.165, 48);
    // remap UVs of medallion disc to 0..1
    const uv = md.attributes.uv, pos = md.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) - x) / 5.2 + 0.5, -(pos.getZ(i) - z) / 5.2 + 0.5);
    bk.get('medallion').add(md);
    const ang = pathAngles(ctx, x, z, 10.2);
    for (const [a0, a1] of arcsAvoiding(ang, 0.32)) seatWallArc(bk, ctx, x, z, 10.2, a0, a1, 0.48, 0.55);
    ctx.labels.add({ name: 'Husky Plaza', zh: '哈士奇广场', x, z, kind: 'area', priority: 1, radius: 10 });
  }

  // ---------- lamps (with banners) and benches along campus paths ----------
  const zones = [];
  const kq = findArea(ctx, 'Krentzman Quadrangle');
  const cc = findArea(ctx, 'Centennial Common');
  const coreRect = [[-60, -60], [235, -60], [235, 225], [-60, 235]];
  if (kq) zones.push({ poly: kq.p, benches: 13, lampStep: 17 });
  if (cc) zones.push({ poly: cc.p, benches: 12, lampStep: 20 });
  zones.push({ poly: coreRect, benches: 0, lampStep: 24 });
  const lamps = [];
  const nearLamp = (x, z, d) => lamps.some((l) => Math.hypot(l[0] - x, l[1] - z) < d);
  const inBuilding = (x, z, m = 1.5) => {
    for (const b of ctx.footprints.near(x, z, m + 1)) {
      if (b.far || (b.minh || 0) > 2) continue;
      if (pointInPoly(x, z, b.p)) return true;
      const w = ctx.footprints.nearestWall(x, z, m, (q) => q === b);
      if (w) return true;
    }
    return false;
  };
  const roadsNear = ctx.data.roads.filter((r) => !['footway', 'path', 'pedestrian', 'steps', 'cycleway', 'service', 'track'].includes(r.t));
  const nearRoad = (x, z) => roadsNear.some((r) => {
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i];
      const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
      if (Math.hypot(x - ax - ex * t, z - az - ez * t) < (r.w || 8) / 2 + 2.5) return true;
    }
    return false;
  });
  let benchCount = 0;
  for (const zone of zones) {
    let benchesLeft = zone.benches;
    for (const rd of ctx.data.roads) {
      if (!['footway', 'path', 'pedestrian'].includes(rd.t) || rd.fw || rd.tunnel || rd.bridge) continue;
      const L = polyLength(rd.p);
      if (L < 8) continue;
      let side = 1;
      for (let d = 4; d < L - 3; d += zone.lampStep) {
        const sp = samplePolyline(rd.p, d);
        if (!pointInPoly(sp.x, sp.z, zone.poly)) continue;
        side = -side;
        const off = (rd.w || 2.5) / 2 + 0.7;
        const x = sp.x - sp.dir[1] * off * side, z = sp.z + sp.dir[0] * off * side;
        if (nearLamp(x, z, 12) || inBuilding(x, z, 1.8) || nearRoad(x, z)) continue;
        if (Math.hypot(x - HUSKY_AT[0], z - HUSKY_AT[1]) < 9.8 || Math.hypot(x - PLAZA_AT[0], z - PLAZA_AT[1]) < 11.3) continue;
        lamps.push([x, z]);
        lampGeoms(bk, x, z, lamps.length % 2 === 0 || zone.benches > 0, Math.atan2(-sp.dir[1], sp.dir[0]));
        ctx.colliders.addCircle(x, z, 0.25, 0, 5);
        // a bench a few metres further along on the same side
        if (benchesLeft > 0 && d + 6 < L) {
          const bp = samplePolyline(rd.p, d + 6);
          const bx = bp.x - bp.dir[1] * (off + 0.3) * side, bz = bp.z + bp.dir[0] * (off + 0.3) * side;
          if (pointInPoly(bx, bz, zone.poly) && !inBuilding(bx, bz, 2) && Math.hypot(bx - HUSKY_AT[0], bz - HUSKY_AT[1]) > 11.5) {
            // bench back away from the path: local v(+) = back direction = away from path
            const rot = Math.atan2(-bp.dir[1], bp.dir[0]) + (side > 0 ? Math.PI : 0);
            benchGeoms(bk, bx, bz, rot);
            ctx.colliders.addBox(bx, bz, 1.9, 0.7, rot, 0, 0.9);
            benchesLeft--; benchCount++;
          }
        }
        if (lamps.length > 140) break;
      }
    }
  }
  // benches around the Husky plaza (inside the seat-wall ring, facing the medallion)
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.5;
    const ang = pathAngles(ctx, PLAZA_AT[0], PLAZA_AT[1], 10.2);
    if (ang.some((q) => Math.abs(Math.atan2(Math.sin(q - a), Math.cos(q - a))) < 0.45)) continue;
    const x = PLAZA_AT[0] + Math.cos(a) * 7.6, z = PLAZA_AT[1] + Math.sin(a) * 7.6;
    // back faces outward: local v(+) = (sin rot, cos rot) must equal radial dir (cos a, sin a)
    const rot = Math.atan2(Math.cos(a), Math.sin(a));
    benchGeoms(bk, x, z, rot);
    ctx.colliders.addBox(x, z, 1.9, 0.7, rot, 0, 0.9);
  }

  // ---------- Centennial Common marker + Krentzman marker ----------
  const marker = (x, z, rot, text, zhName, en) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const a = [x - c * 1.4, z + s * 1.4], b = [x + c * 1.4, z - s * 1.4];
    const F = edgeFrame(a, b);
    frameBox(bk.get('granite'), F, 0, F.L, 0, 0.75, -0.35, 0.35, { bottom: false, back: true });
    signOnFrame(bk.get('signs'), signs, F, text, F.L / 2, 0.45, 0.355, 0.2, 'carve', F.L - 0.2);
    ctx.colliders.addBox(x, z, 2.8, 0.7, rot, 0, 0.8);
    if (en) ctx.labels.add({ name: en, zh: zhName, x, z, kind: 'area', priority: 1, radius: 25 });
  };
  {
    // Krentzman marker near the gateway, facing the street
    const [A, B] = KRENTZ_EDGE;
    const t = 0.62, x = A[0] + (B[0] - A[0]) * t + 4.5 * 0.47, z = A[1] + (B[1] - A[1]) * t + 4.5 * 0.88;
    const dx = B[0] - A[0], dz = B[1] - A[1];
    marker(x, z, Math.atan2(-dz, dx), 'KRENTZMAN QUADRANGLE', null, null);
  }
  if (cc) {
    marker(-62.5, 248.5, -1.05, 'CENTENNIAL COMMON', null, null);
  }
  void R; void benchCount;
  return { lamps };
}
