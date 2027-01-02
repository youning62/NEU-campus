// Pedestrians: students walking the footway graph with a simple limb-swing walk cycle, idle standers,
// and people sitting on campus lawns. Rendered as 7 InstancedMeshes (torso, head, hair, legs, arms, backpack, dog).
import * as THREE from 'three';
import { rng, pointInPoly, bbox } from '../../core/util.js';
import { splitWays, makePath, samplePath, writeYaw, writeYawPitch, writeHidden, polyLen, LEAKFIX, hypot2 } from './graph.js';
import { mergeGeometries } from '../../core/util.js';

const NEU_RED = 0xc8102e;
const SHIRTS = [[NEU_RED, 16], [0x222428, 14], [0x3b4a63, 9], [0x7f8a96, 8], [0xe9e6df, 9], [0x1f3a5f, 7], [0x5b6b4a, 5], [0x9c2f2f, 3],
  [0xd9c6a3, 5], [0x2e6f8e, 4], [0x6d4c7d, 3], [0xc77d2a, 2], [0x101010, 6], [0xb7b9bb, 5]];
const PANTS = [[0x2b3242, 22], [0x1a1b1e, 18], [0x4a5a75, 14], [0x6b6f74, 8], [0xc2b28f, 7], [0x3d3a36, 6], [0x7a8fae, 6], [0x8a2025, 2]];
const SKIN = [[0xf1c9a5, 5], [0xe0ac83, 6], [0xc68a5e, 5], [0x8d5a3b, 4], [0x5c3a26, 3], [0xf6dcc4, 3]];
const HAIR = [[0x1b1410, 10], [0x3a2618, 8], [0x6a4528, 5], [0xb08a50, 3], [0x8e8e8e, 1], [0x5a1f12, 1]];
const BAGS = [[0x1b1c1f, 10], [0x3d4450, 5], [0x1f2d4a, 4], [NEU_RED, 2], [0x6b6f45, 2], [0x7b6a58, 2]];

// Walk-graph cuts [a, b]: a footway passing within 0.3 m of both points loses its piece between them; the rest stays in
// the graph (a cut end no other footway shares is a dead end, where walkers turn back). Cut where a retaining wall of a
// raised site lies across the walkers' lane (up to 0.95 m either side of the centre line), so they would jump it
// (a step > 0.3 m). Ryder Hall surroundings (b/westvillage/site-ryder: SITE's walls on TERRAIN's creases,
// research/buildings/site-ryder/terrain.py; no stair or ramp at any of these):
//  - Ruggles St's south sidewalk at grade beside the raised roadway east of the scope line (the tie-in strip, back to
//    grade 35 m east), along the strip's south wall and across its corner with the scope line wall (its junction with
//    the footway to the south-west included). Cut ends ~1 m past the last step of the ground heights walkers sample;
//    the sidewalk beyond the strip stays;
//  - the busway footway across the Ruggles busway deck's NE end wall (deck +3.5 m, the station forecourt at grade),
//    1.5 m either side of the wall line.
// The busway exit / entrance crosswalks and Ruggles St's north sidewalk are on the deck now (it meets the stair top and
// the raised roadway without a step): not cut.
const WALK_CUT = [
  [[-100.59, 479.72], [-119.81, 459.14]],   // Ruggles St south sidewalk, 28.2 m along the strip's south wall
  [[-72.51, 392.8], [-70.67, 390.42]],   // busway footway, across the deck's NE end wall
];
// arc-length position on polyline p of the point nearest q, if q is within 0.3 m of p
function walkProj(p, q) {
  let best = null, acc = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az);
    if (L > 0) {
      const t = Math.max(0, Math.min(1, ((q[0] - ax) * (bx - ax) + (q[1] - az) * (bz - az)) / (L * L)));
      const d = Math.hypot(ax + (bx - ax) * t - q[0], az + (bz - az) * t - q[1]);
      if (d < 0.3 && (!best || d < best.d)) best = { d, s: acc + L * t };
    }
    acc += L;
  }
  return best;
}
// the part of polyline p between arc lengths s0 <= s1 (ends interpolated)
function walkSub(p, s0, s1) {
  const out = [];
  let acc = 0;
  for (let i = 1; i < p.length && acc <= s1; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], L = Math.hypot(bx - ax, bz - az);
    const at = (s) => { const t = L > 0 ? (s - acc) / L : 0; return [ax + (bx - ax) * t, az + (bz - az) * t]; };
    if (acc + L >= s0) {
      if (!out.length) out.push(s0 > acc ? at(s0) : p[i - 1]);
      out.push(s1 < acc + L ? at(s1) : p[i]);
    }
    acc += L;
  }
  return out;
}
function walkCut(ways) {
  const out = [];
  for (const r of ways) {
    let pieces = [r.p];
    for (const [a, b] of WALK_CUT) {
      pieces = pieces.flatMap((p) => {
        const pa = walkProj(p, a), pb = walkProj(p, b);
        if (!pa || !pb) return [p];
        const s0 = Math.min(pa.s, pb.s), s1 = Math.max(pa.s, pb.s);
        return [walkSub(p, 0, s0), walkSub(p, s1, polyLen(p))].filter((q) => q.length > 1 && polyLen(q) > 0.3);
      });
    }
    if (pieces.length === 1 && pieces[0] === r.p) out.push(r);
    else for (const p of pieces) out.push({ ...r, p });
  }
  return out;
}

function vc(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function partGeos() {
  // torso: tapered box, hips (pants colour handled via vertex colour darkening -> use separate pelvis in leg colour? keep simple)
  const torso = new THREE.CylinderGeometry(0.2, 0.16, 0.56, 6, 1).scale(1, 1, 0.62).rotateY(Math.PI / 6).translate(0, 1.15, 0);
  const neck = new THREE.CylinderGeometry(0.05, 0.05, 0.08, 5).translate(0, 1.46, 0);
  const torsoG = mergeGeometries([vc(torso, 0xffffff), vc(neck, 0xd8b090)]);
  const head = vc(new THREE.SphereGeometry(0.105, 7, 5).scale(0.92, 1.08, 1).translate(0, 1.58, 0.005), 0xffffff);
  const hair = vc(new THREE.SphereGeometry(0.112, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.98, 1.0, 1.06).translate(0, 1.615, -0.02), 0xffffff);
  // leg hangs down from the hip pivot (origin): pants + shoe
  const leg = new THREE.CylinderGeometry(0.075, 0.055, 0.8, 5).translate(0, -0.42, 0);
  const shoe = new THREE.BoxGeometry(0.1, 0.07, 0.24).translate(0, -0.84, 0.04);
  const legG = mergeGeometries([vc(leg, 0xffffff), vc(shoe, 0x222222)]);
  const arm = new THREE.CylinderGeometry(0.042, 0.036, 0.6, 5).translate(0, -0.28, 0);
  const hand = new THREE.IcosahedronGeometry(0.045, 0).translate(0, -0.6, 0);
  const armG = vc(arm, 0xffffff);
  const bag = vc(new THREE.BoxGeometry(0.3, 0.38, 0.16).translate(0, 1.18, -0.2), 0xffffff);
  // simple dog (for dog walkers): body + head + legs as one static mesh
  const dog = mergeGeometries([
    vc(new THREE.BoxGeometry(0.22, 0.22, 0.6).translate(0, 0.42, 0), 0xffffff),
    vc(new THREE.BoxGeometry(0.16, 0.16, 0.22).translate(0, 0.56, 0.36), 0xffffff),
    vc(new THREE.BoxGeometry(0.06, 0.3, 0.06).translate(0.07, 0.15, 0.22), 0xffffff),
    vc(new THREE.BoxGeometry(0.06, 0.3, 0.06).translate(-0.07, 0.15, 0.22), 0xffffff),
    vc(new THREE.BoxGeometry(0.06, 0.3, 0.06).translate(0.07, 0.15, -0.22), 0xffffff),
    vc(new THREE.BoxGeometry(0.06, 0.3, 0.06).translate(-0.07, 0.15, -0.22), 0xffffff),
    vc(new THREE.BoxGeometry(0.04, 0.04, 0.22).rotateX(-0.6).translate(0, 0.55, -0.38), 0xffffff),
  ]);
  const tube = (len, x0, y0, z0, x1, y1, z1, col, r = 0.022) => {
    const g = new THREE.CylinderGeometry(r, r, 1, 4).scale(1, len, 1);
    const dir = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return vc(g, col);
  };
  const wheel = (z) => vc(new THREE.TorusGeometry(0.33, 0.025, 3, 12).rotateY(Math.PI / 2).translate(0, 0.34, z), 0x1a1a1a);
  const L = (a, b, c = 0xffffff, r) => tube(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), a[0], a[1], a[2], b[0], b[1], b[2], c, r);
  const bike = mergeGeometries([
    wheel(0.52), wheel(-0.52),
    L([0, 0.34, -0.52], [0, 0.42, -0.08]), L([0, 0.42, -0.08], [0, 0.88, -0.2]), L([0, 0.86, -0.18], [0, 0.86, 0.4]),
    L([0, 0.42, -0.08], [0, 0.86, 0.4]), L([0, 0.34, 0.52], [0, 1.0, 0.4]), L([0, 0.34, -0.52], [0, 0.86, -0.18]),
    L([-0.24, 1.0, 0.38], [0.24, 1.0, 0.38], 0x222222), L([-0.06, 0.9, -0.24], [0.06, 0.9, -0.24], 0x111111, 0.05),
  ]);
  return { torsoG, head, hair, legG, armG, bag, dog, bike };
}

export function buildPeople(ctx, opts = {}) {
  const R = rng('life-people');
  const pick = (list) => { let t = 0; for (const [, w] of list) t += w; let r = R() * t; for (const [v, w] of list) { if ((r -= w) <= 0) return v; } return list[0][0]; };
  const ways = walkCut(ctx.data.roads.filter((r) => (r.t === 'footway' || r.t === 'path' || r.t === 'pedestrian' || r.t === 'living_street') &&
    r.fw !== 'indoor' && !r.tunnel && !r.bridge && !(r.layer && +r.layer !== 0)));
  const makeNet = (ws, bike) => {
    const net = splitWays(ws);
    for (const e of net.edges) {
      e.path = makePath(e.pts);
      const fw = e.way.fw;
      e.y = bike ? 0.1 : fw === 'crossing' ? 0.04 : fw === 'sidewalk' || fw === 'traffic_island' ? 0.15 : 0.12;
      e.mx = (e.pts[0][0] + e.pts[e.pts.length - 1][0]) / 2; e.mz = (e.pts[0][1] + e.pts[e.pts.length - 1][1]) / 2;
    }
    net.cand = []; net.candCenter = null; net.bike = bike;
    return net;
  };
  const walkNet = makeNet(ways, false);
  // cyclists: cycle tracks + the right edge of the outermost travel lane on streets (respecting one-ways)
  const layouts = opts.layouts || new Map();
  const BIKE_ROADS = /^(primary|secondary|tertiary|residential|unclassified)$/;
  const bikeNet = makeNet(ctx.data.roads.filter((r) => (r.t === 'cycleway' || (BIKE_ROADS.test(r.t) && layouts.has(r))) && !r.tunnel && !r.bridge && !(r.layer && +r.layer !== 0)), true);
  for (const e of bikeNet.edges) {
    const w = e.way, L = layouts.get(w);
    if (w.t === 'cycleway' || !L) { e.offF = e.offB = 0.5; e.y = 0.1; continue; }
    e.y = 0.03;
    e.offF = L.fwd.length ? Math.max(...L.fwd) + 0.95 : null;
    e.offB = L.bwd.length ? -Math.min(...L.bwd) + 0.95 : null;
  }
  const { nodes, edges } = walkNet;

  // ---------- ground height: follow ctx.walkable (pits, raised decks, stairs) like the player does ----------
  // Lazily sampled on a 0.5 m grid and cached, so a walker costs one Map lookup per frame; a cell is sampled the first
  // time anybody steps on it (after all modules have registered their walkables/pits, so new pits are picked up with
  // no change here). Surfaces higher than GROUND_MAX above grade (bridges, rooftops) are ignored.
  const W = ctx.walkable, HCELL = 0.5, GROUND_MAX = 2.0, hcache = new Map();
  function groundAt(x, z) {
    if (!W || !W.heightAt) return 0;
    const ix = Math.floor(x / HCELL), iz = Math.floor(z / HCELL);
    // leak fix: a key below 2^30 is a small integer; the old one (above 2^31) was a heap number, allocated per lookup.
    // Both are one-to-one (old keys stored negated beyond +-8 km, where the new range ends)
    const k = !LEAKFIX ? (ix + 32768) * 65536 + (iz + 32768) : ix >= -16384 && ix < 16384 && iz >= -16384 && iz < 16384 ? (ix + 16384) * 32768 + (iz + 16384) : -1 - ((ix + 32768) * 65536 + (iz + 32768));
    let h = hcache.get(k);
    if (h === undefined) {
      if (hcache.size > 400000) hcache.clear();
      h = W.heightAt((ix + 0.5) * HCELL, (iz + 0.5) * HCELL, GROUND_MAX);
      hcache.set(k, h);
    }
    return h;
  }
  // layer height (sidewalk 0.15, crossing 0.04, ...) unless a pit floor (below grade) or a raised deck is there
  const HOLD_MAX = 20;
  const surfaceY = (x, z, base) => { const h = +groundAt(x, z); return h < -0.01 ? h : Math.max(base, h); }; // (leak fix, +: the same number, kept unboxed)

  const N = opts.count || 300;
  const NSIT = opts.sitting || 26;
  const NDOG = 4;
  const NBIKE = opts.bikes || 14;
  const total = N + NBIKE + NSIT;
  const g = partGeos();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const group = new THREE.Group(); group.name = 'life-people';
  ctx.scene.add(group);
  const mk = (geo, n, name, shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = false; m.name = name;
    for (let i = 0; i < n; i++) { writeHidden(m.instanceMatrix.array, i); m.setColorAt(i, new THREE.Color(1, 1, 1)); }
    group.add(m); return m;
  };
  const M = {
    torso: mk(g.torsoG, total, 'ped-torso'), head: mk(g.head, total, 'ped-head', false), hair: mk(g.hair, total, 'ped-hair', false),
    legs: mk(g.legG, total * 2, 'ped-legs'), arms: mk(g.armG, total * 2, 'ped-arms', false), bag: mk(g.bag, total, 'ped-bag', false),
    dog: mk(g.dog, NDOG, 'ped-dog', false),
    bike: mk(g.bike, NBIKE, 'ped-bike', false),
  };
  const col = new THREE.Color();
  const people = [];
  for (let i = 0; i < total; i++) {
    const hoodie = R() < 0.18;
    const shirt = hoodie ? NEU_RED : pick(SHIRTS);
    const p = {
      i, sit: i >= N + NBIKE, bike: i >= N && i < N + NBIKE, active: false, e: null, dir: 1, s: 0, seg: 0, speed: 1.1 + R() * 0.5, off: 0.25 + R() * 0.7,
      phase: R() * 10, x: 0, z: 0, y: 0.15, ty: 0.15, holdD: 0, held: false, hx: 1, hz: 0, tx: 0, tz: 0, stand: 0, scale: 0.92 + R() * 0.14, bag: R() < 0.55, dog: -1,
    };
    M.torso.setColorAt(i, col.setHex(shirt));
    M.arms.setColorAt(i * 2, col); M.arms.setColorAt(i * 2 + 1, col);
    col.setHex(pick(PANTS)); M.legs.setColorAt(i * 2, col); M.legs.setColorAt(i * 2 + 1, col);
    M.head.setColorAt(i, col.setHex(pick(SKIN)));
    M.hair.setColorAt(i, col.setHex(pick(HAIR)));
    M.bag.setColorAt(i, col.setHex(pick(BAGS)));
    people.push(p);
  }
  for (let i = N; i < N + NBIKE; i++) {
    const p = people[i]; p.net = bikeNet; p.speed = 4 + R() * 2.5; p.off = 0.6; p.bag = R() < 0.6;
    M.bike.setColorAt(i - N, col.setHex([0x1b1c1f, 0xc8102e, 0x2c5f8a, 0xd0d2d4, 0x3b6b3a, 0xe0a020][Math.floor(R() * 6)]));
  }
  for (let i = 0; i < N; i++) people[i].net = walkNet;
  for (let k = 0; k < NDOG; k++) { people[k * 7 + 3].dog = k; people[k * 7 + 3].bag = false; people[k * 7 + 3].speed = 1.0; M.dog.setColorAt(k, col.setHex([0xc9a26b, 0x2a2420, 0xe8e2d6, 0x8a5a33][k])); }
  // leak fix: the fields added later, up front, so all people share one hidden class (unboxed per-frame stores)
  if (LEAKFIX) for (const p of people) { if (!p.net) p.net = null; p.dx = 0; p.dz = 0; p.hidden = false; p.drawn = false; }

  // ---------- sitting people on campus lawns ----------
  const lawns = ctx.data.areas.filter((a) => a.name && /Centennial Common|Krentzman|Science Quad|West Village Quad/.test(a.name));
  {
    let placed = N + NBIKE;
    const polys = lawns.map((a) => ({ p: a.p, b: bbox(a.p), area: Math.abs(a.p.reduce((s, q, i) => { const r = a.p[(i + 1) % a.p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2) }))
      .filter((q) => q.area > 80);
    let guard = 0;
    while (placed < total && polys.length && guard++ < 2000) {
      const q = polys[Math.floor(R() * polys.length)];
      const x = q.b.minX + R() * (q.b.maxX - q.b.minX), z = q.b.minZ + R() * (q.b.maxZ - q.b.minZ);
      if (!pointInPoly(x, z, q.p)) continue;
      if (ctx.footprints && ctx.footprints.at(x, z)) continue;
      // small group of 1-3 facing a common centre
      const n = Math.min(total - placed, 1 + Math.floor(R() * 3));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + R() * 0.5;
        const p = people[placed++];
        p.x = x + Math.cos(a) * (n > 1 ? 1.1 : 0); p.z = z + Math.sin(a) * (n > 1 ? 1.1 : 0);
        const fx = x - p.x, fz = z - p.z, fl = Math.hypot(fx, fz);
        const ang = fl > 0.01 ? Math.atan2(fx, fz) : R() * 6.28;
        p.hx = Math.sin(ang); p.hz = Math.cos(ang); p.active = true; p.y = p.ty = surfaceY(p.x, p.z, 0.02);
      }
    }
    for (let i = placed; i < total; i++) people[i].active = false;
  }

  // ---------- spawning walkers ----------
  const RAD = opts.radius || 220;
  function buildCand(net, px, pz) {
    const cand = net.cand = []; let tot = 0;
    const rad = net.bike ? RAD * 1.6 : RAD;
    for (const e of net.edges) {
      const d = Math.hypot(e.mx - px, e.mz - pz);
      if (d > rad) continue;
      tot += e.len * (e.way.fw === 'crossing' ? 0.3 : 1) * (d < rad / 2 ? 1 : 1 - 0.75 * (d - rad / 2) / (rad / 2)); cand.push([e, tot, d]);
    }
    net.candCenter = [px, pz];
  }
  function spawn(p, minDist) {
    const cand = p.net.cand;
    if (!cand.length) return false;
    const tot = cand[cand.length - 1][1];
    for (let tries = 0; tries < 10; tries++) {
      const r = R() * tot; let lo = 0, hi = cand.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cand[m][1] < r) lo = m + 1; else hi = m; }
      const [e, , d] = cand[lo];
      if (d < minDist) continue;
      p.e = e; p.dir = R() < 0.5 ? 1 : -1; p.s = R() * e.len; p.seg = 0; p.active = true;
      if (e.offF !== undefined) { if (p.dir > 0 && e.offF === null) p.dir = -1; else if (p.dir < 0 && e.offB === null) p.dir = 1; }
      p.stand = !p.bike && R() < 0.1 ? 6 + R() * 24 : 0; // ~10% idle standers: pause 6-30 s, then walk on (no permanent 'statues')
      place(p, true);
      return true;
    }
    return false;
  }
  const tmp = { x: 0, z: 0, dx: 0, dz: 0, seg: 0 };
  function place(p, snap) {
    const e = p.e;
    const s = p.dir > 0 ? p.s : e.len - p.s;
    samplePath(e.path, s, p.seg, tmp); p.seg = tmp.seg;
    const dx = tmp.dx * p.dir, dz = tmp.dz * p.dir;
    const off = e.offF !== undefined ? +((p.dir > 0 ? e.offF : e.offB) || 0) : Math.min(p.off, Math.max(0, (e.way.w || 2) / 2 - 0.3)); // (leak fix, +: the same number, kept unboxed)
    p.tx = tmp.x - dz * off; p.tz = tmp.z + dx * off;
    // a drop of more than 1 m is an opening beside the walk (OSM footways clip the law courtyard / stairwell pits):
    // keep the current level for up to HOLD_MAX m instead of diving in; rises (deck edges, pit exits) are taken at once
    const ty = surfaceY(p.tx, p.tz, e.y);
    p.held = !snap && ty < p.ty - 1.0 && p.holdD < HOLD_MAX;
    if (!p.held) { p.ty = ty; p.holdD = 0; }
    if (snap) { p.x = p.tx; p.z = p.tz; p.hx = dx; p.hz = dz; p.y = p.ty; }
    p.dx = dx; p.dz = dz;
  }
  function nextEdge(p) {
    const e = p.e;
    const nid = p.dir > 0 ? e.b : e.a;
    const n = p.net.nodes[nid];
    const allowed = (o, od) => o.offF === undefined || (od > 0 ? o.offF !== null : o.offB !== null);
    let opts = n.edges.filter((o) => o !== e && allowed(o, o.a === nid ? 1 : -1));
    if (!opts.length) { if (allowed(e, -p.dir)) { p.dir = -p.dir; p.s = 0; } else p.active = false; return; }
    // prefer going roughly straight
    let best = null, bw = -1;
    for (const o of opts) {
      const od = o.a === nid ? 1 : -1;
      const pts = o.pts, q0 = od > 0 ? pts[0] : pts[pts.length - 1], q1 = od > 0 ? pts[1] : pts[pts.length - 2];
      const L = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
      const dot = (p.dx * (q1[0] - q0[0]) + p.dz * (q1[1] - q0[1])) / L;
      const w = (0.3 + Math.max(0, dot + 0.3)) * R() * (o.way.fw === 'crossing' ? 0.5 : 1);
      if (w > bw) { bw = w; best = [o, od]; }
    }
    p.e = best[0]; p.dir = best[1]; p.s = 0; p.seg = best[1] > 0 ? 0 : 1e9;
  }

  const arrs = () => [M.torso, M.head, M.hair, M.legs, M.arms, M.bag, M.dog, M.bike];
  const ARRS = arrs(), NETS = [walkNet, bikeNet]; // (leak fix: no per-frame arrays)
  function hide(i) {
    writeHidden(M.torso.instanceMatrix.array, i); writeHidden(M.head.instanceMatrix.array, i); writeHidden(M.hair.instanceMatrix.array, i);
    writeHidden(M.bag.instanceMatrix.array, i);
    writeHidden(M.legs.instanceMatrix.array, i * 2); writeHidden(M.legs.instanceMatrix.array, i * 2 + 1);
    writeHidden(M.arms.instanceMatrix.array, i * 2); writeHidden(M.arms.instanceMatrix.array, i * 2 + 1);
  }

  function step(dt, px, pz, near) {
    for (const net of (LEAKFIX ? NETS : [walkNet, bikeNet])) if (!net.candCenter || hypot2(net.candCenter[0] - px, net.candCenter[1] - pz) > 30) buildCand(net, px, pz);
    let spawned = 0;
    for (let i = 0; i < N + NBIKE; i++) {
      const p = people[i];
      const rad = p.bike ? RAD * 1.6 : RAD;
      if (p.active && (p.x - px) ** 2 + (p.z - pz) ** 2 > (rad + 30) ** 2) p.active = false;
      if (!p.active) { if (spawned++ < 30) spawn(p, near ? 0 : rad * 0.65); continue; }
      if (p.stand > 0) { p.phase += dt * 0.5; p.stand -= dt; continue; }
      p.s += p.speed * dt;
      let guard = 0;
      while (p.active && p.s > p.e.len && guard++ < 4) { const over = p.s - p.e.len; nextEdge(p); p.s = Math.min(over, p.e.len); }
      if (!p.active) continue;
      place(p, false);
      if (p.held) p.holdD += p.speed * dt;
      const k = Math.min(1, dt * 6);
      p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k;
      p.y += (p.ty - p.y) * Math.min(1, dt * 8); // glide over stair treads / pit edges
      p.hx += (p.dx - p.hx) * k; p.hz += (p.dz - p.hz) * k;
      const hl = hypot2(p.hx, p.hz) || 1; p.hx /= hl; p.hz /= hl;
      p.phase += dt * (p.bike ? p.speed * 1.4 : p.speed * 2.6);
    }
  }

  let frame = 0;
  function render(px = 0, pz = 0, full = true) {
    frame++;
    const T = M.torso.instanceMatrix.array, H = M.head.instanceMatrix.array, HA = M.hair.instanceMatrix.array;
    const LG = M.legs.instanceMatrix.array, AR = M.arms.instanceMatrix.array, B = M.bag.instanceMatrix.array, D = M.dog.instanceMatrix.array;
    for (const p of people) {
      const i = p.i;
      if (!p.active) {
        if (!p.hidden) { hide(i); if (p.dog >= 0) writeHidden(D, p.dog); if (p.bike) writeHidden(M.bike.instanceMatrix.array, i - N); p.hidden = true; }
        continue;
      }
      p.hidden = false;
      // LOD: static sitters are written once; distant people animate every 3rd frame
      if (!full) {
        if (p.sit && p.drawn) continue;
        if (!p.bike && (i + frame) % 3 && (p.x - px) ** 2 + (p.z - pz) ** 2 > 90 * 90) continue;
      }
      p.drawn = true;
      const s = p.hx, c = p.hz, sc = p.scale;
      const X = p.bike ? p.x - s * 0.2 : p.x, Z = p.bike ? p.z - c * 0.2 : p.z;
      let y = p.y, legA = 0, armA = 0, armOut = 0.08, legSit = false;
      let pedal = false;
      if (p.sit) {
        y = p.y + (0.12 - 0.88 * sc); legSit = true; armA = 0.35;
      } else if (p.bike) {
        y = p.y + 0.98 - 0.88 * sc; pedal = true; armA = -0.95;
      } else if (p.stand > 0) {
        armA = Math.sin(p.phase) * 0.03;
      } else {
        const ph = Math.sin(p.phase);
        legA = ph * 0.42; armA = -ph * 0.38;
        y += Math.abs(Math.cos(p.phase)) * 0.035 - 0.02;
      }
      if (LEAKFIX) {
        // leak fix: torso, head, hair and bag share one matrix: written here once (writeYaw's values) and copied, not
        // four calls (a call that is not inlined boxes its number arguments: ~100 bytes per person per frame)
        const o = i * 16, bag = p.bag, m0 = c * sc, m2 = -s * sc, m8 = s * sc;
        T[o] = m0; T[o + 1] = 0; T[o + 2] = m2; T[o + 3] = 0; T[o + 4] = 0; T[o + 5] = sc; T[o + 6] = 0; T[o + 7] = 0;
        T[o + 8] = m8; T[o + 9] = 0; T[o + 10] = m0; T[o + 11] = 0; T[o + 12] = X; T[o + 13] = y; T[o + 14] = Z; T[o + 15] = 1;
        for (let k = o; k < o + 16; k++) { const v = T[k]; H[k] = v; HA[k] = v; if (bag) B[k] = v; }
        if (!bag) writeHidden(B, i);
      } else {
      writeYaw(T, i, X, y, Z, c, s, sc, sc, sc);
      writeYaw(H, i, X, y, Z, c, s, sc, sc, sc);
      writeYaw(HA, i, X, y, Z, c, s, sc, sc, sc);
      if (p.bag) writeYaw(B, i, X, y, Z, c, s, sc, sc, sc); else writeHidden(B, i);
      }
      const hipY = y + 0.88 * sc, shY = y + 1.38 * sc;
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1;
        const la = legSit ? -1.45 - (k ? 0.08 : -0.05) : pedal ? -0.75 + Math.sin(p.phase + k * Math.PI) * 0.45 : legA * side;
        const ox = side * 0.09 * sc;
        writeYawPitch(LG, i * 2 + k, X + c * ox, hipY, Z - s * ox, c, s, Math.cos(la), Math.sin(la), sc, sc, sc);
        const aa = legSit || pedal ? armA : armA * side;
        const ax = side * 0.205 * sc;
        writeYawPitch(AR, i * 2 + k, X + c * ax, shY, Z - s * ax, c, s, Math.cos(aa), Math.sin(aa), sc, sc, sc);
      }
      if (p.bike) writeYaw(M.bike.instanceMatrix.array, i - N, p.x, p.y, p.z, c, s);
      if (p.dog >= 0) {
        // dog trots ahead-right on a short leash
        const ox = -0.6, oz = 1.1;
        writeYaw(D, p.dog, X + c * ox + s * oz, p.y + Math.abs(Math.sin(p.phase * 2)) * 0.03, Z - s * ox + c * oz, c, s);
      }
    }
    for (const m of (LEAKFIX ? ARRS : arrs())) m.instanceMatrix.needsUpdate = true;
  }

  // standers should face something: give them a random heading once
  return {
    info: { nodes: nodes.length, edges: edges.length, lawns: lawns.length, bikeEdges: bikeNet.edges.length },
    list: people,
    update(dt, px, pz) { step(dt, px, pz, false); render(px, pz, false); },
    warm(px, pz) {
      for (let i = 0; i < N + NBIKE; i++) people[i].active = false;
      walkNet.candCenter = bikeNet.candCenter = null;
      for (let k = 0; k < 4; k++) step(0.01, px, pz, true);
      for (let t = 0; t < 3; t += 0.1) step(0.1, px, pz, true);
      render();
    },
  };
}
