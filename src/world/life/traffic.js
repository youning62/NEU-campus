// Traffic simulation: directed lane graph from OSM roads, car-following, turning connectors, timed signals,
// recycling around the player, parked cars pool. Rendering via InstancedMesh per vehicle type.
import * as THREE from 'three';
import { rng, mergeGeometries } from '../../core/util.js';
import { splitWays, offsetPolyline, makePath, samplePath, makeGrid, distToSeg, writeYaw, writeYawPitch, writeHidden, LEAKFIX, hypot2 } from './graph.js';
import { vehicleTypes, wheelGeometry, vehicleMaterial } from './carModels.js';
import { computeRoadLayouts } from './roadLayout.js';

const DRIVE = { primary: 1, secondary: 1, tertiary: 1, residential: 1, unclassified: 1, primary_link: 1, secondary_link: 1, tertiary_link: 1, living_street: 1 };
const MAJOR = { primary: 1, secondary: 1, primary_link: 1, secondary_link: 1 };
const SPEED = { primary: 12, secondary: 11, tertiary: 10, primary_link: 9, secondary_link: 9, tertiary_link: 8, residential: 7.5, unclassified: 7, living_street: 4 };
const WEIGHT = { primary: 4, secondary: 3, tertiary: 2, primary_link: 1.5, secondary_link: 1.2, tertiary_link: 1, residential: 0.8, unclassified: 0.6, living_street: 0.2 };

const PAINTS = [
  [0xf2f2f0, 18], [0x111214, 16], [0xa9adb1, 14], [0x5d6166, 13], [0x1d2a44, 7], [0x8e1b1b, 6], [0x264d36, 3],
  [0xb8ad94, 3], [0x2f5d8a, 5], [0x6e7d8c, 4], [0x5a2a1c, 2], [0xc9c3b4, 3],
];

export function buildTraffic(ctx, opts = {}) {
  const R = rng('life-traffic');
  const pick = (list) => { let t = 0; for (const [, w] of list) t += w; let r = R() * t; for (const [v, w] of list) { if ((r -= w) <= 0) return v; } return list[0][0]; };
  const roads = ctx.data.roads.filter((r) => DRIVE[r.t] && !r.tunnel && !(r.layer && +r.layer < 0) && r.oneway !== 'alternating' && r.p.length >= 2);
  const { nodes, edges } = splitWays(roads);

  const layouts = opts.layouts || computeRoadLayouts(ctx.data);
  // surface Green Line track centerlines: lanes must keep clear of the median reservation
  const railGrid = makeGrid(40);
  for (const r of ctx.data.rails || []) if (r.t === 'light_rail' && !r.tunnel) for (let k = 1; k < r.p.length; k++) {
    const a = r.p[k - 1], b = r.p[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(L / 30));
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; railGrid.add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, { a, b }); }
  }
  const nearRail = (pts, minD) => {
    for (let k = 0; k < pts.length; k++) {
      const [x, z] = pts[k];
      let hit = false;
      railGrid.query(x, z, 40, (sg) => { if (!hit && distToSeg(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]) < minD) hit = true; });
      if (hit) return true;
      if (k < pts.length - 1) { // midpoint too
        const mx = (x + pts[k + 1][0]) / 2, mz = (z + pts[k + 1][1]) / 2;
        railGrid.query(mx, mz, 40, (sg) => { if (!hit && distToSeg(mx, mz, sg.a[0], sg.a[1], sg.b[0], sg.b[1]) < minD) hit = true; });
        if (hit) return true;
      }
    }
    return false;
  };
  // ---------- directed lane edges ----------
  const dedges = [];
  for (const n of nodes) { n.out = []; n.inc = []; n.deg = n.edges.length; n.maxW = 0; n.names = new Set(); n.major = 0; }
  for (const e of edges) {
    const w = e.way;
    for (const nid of [e.a, e.b]) {
      const n = nodes[nid];
      n.maxW = Math.max(n.maxW, w.w || 8);
      if (w.name) n.names.add(w.name);
      if (MAJOR[w.t]) n.major++;
    }
  }
  const lanesFor = (w, fwd) => {
    const L = layouts.get(w);
    let offs = L ? (fwd ? L.fwd : L.bwd.map((o) => -o)) : [fwd ? 1.8 : 1.8];
    if (!offs.length) offs = [0];
    return offs.slice().sort((a, b) => a - b);
  };
  for (const e of edges) {
    const w = e.way;
    const ow = w.oneway === 'yes' || w.oneway === '1' || w.oneway === true;
    const rev = w.oneway === '-1';
    const mk = (pts, a, b) => {
      let lanes = lanesFor(w, pts === e.pts).map((off) => offsetPolyline(pts, off));
      if (lanes.length > 1) {
        const ok = lanes.filter((lp) => !nearRail(lp, 4.4));
        lanes = ok.length ? ok : [lanes[lanes.length - 1]];
      }
      const d = {
        id: dedges.length, e, a, b, pts, len: e.len, t: w.t, name: w.name || '', speed: SPEED[w.t] || 8,
        lanes: lanes.map((lp) => makePath(lp)), rev: null,
      };
      // tangent at start/end
      const p0 = pts[0], p1 = pts[1], q1 = pts[pts.length - 2], q0 = pts[pts.length - 1];
      let L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1; d.d0 = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L];
      L = Math.hypot(q0[0] - q1[0], q0[1] - q1[1]) || 1; d.d1 = [(q0[0] - q1[0]) / L, (q0[1] - q1[1]) / L];
      d.mx = (p0[0] + q0[0]) / 2; d.mz = (p0[1] + q0[1]) / 2;
      dedges.push(d);
      nodes[a].out.push(d); nodes[b].inc.push(d);
      return d;
    };
    let f = null, b = null;
    if (!rev) f = mk(e.pts, e.a, e.b);
    if (!ow) b = mk(e.pts.slice().reverse(), e.b, e.a);
    if (f && b) { f.rev = b; b.rev = f; }
  }
  // trims (space reserved for turning connectors at each end)
  const trimAt = (n, len) => (n.deg >= 3 ? Math.min(Math.max(n.maxW * 0.32, 4), 9, len * 0.36) : Math.min(1.2, len * 0.25));
  for (const d of dedges) {
    d.t0 = trimAt(nodes[d.a], d.len);
    d.t1 = trimAt(nodes[d.b], d.len);
    if (d.t0 + d.t1 > d.len * 0.9) { const k = (d.len * 0.9) / (d.t0 + d.t1); d.t0 *= k; d.t1 *= k; }
  }

  // ---------- signals: clusters of major intersections ----------
  const sigNodes = nodes.filter((n) => n.deg >= 3 && n.major >= 1 && n.names.size >= 2 && n.out.length >= 1);
  const clusters = [];
  for (const n of sigNodes) {
    let c = clusters.find((c) => Math.hypot(c.x - n.x, c.z - n.z) < 40);
    if (!c) { c = { x: n.x, z: n.z, nodes: [], axis: null, best: 0, offset: R() * 60, cycle: 44 + R() * 16 }; clusters.push(c); }
    c.nodes.push(n); n.signal = c;
  }
  for (const c of clusters) {
    for (const n of c.nodes) for (const d of n.inc) {
      const s = (MAJOR[d.t] ? 2 : 1) * Math.min(d.len, 200);
      if (s > c.best) { c.best = s; c.axis = d.d1; }
    }
  }
  for (const d of dedges) {
    const c = nodes[d.b].signal;
    if (c && c.axis) d.sigGroup = Math.abs(d.d1[0] * c.axis[0] + d.d1[1] * c.axis[1]) > 0.7 ? 0 : 1;
  }
  let simTime = 0;
  // returns 0 green, 1 yellow, 2 red for directed edge d approaching its end node
  const signalState = (d) => {
    const c = nodes[d.b].signal;
    if (!c || d.sigGroup === undefined) return 0;
    const t = (simTime + c.offset) % c.cycle;
    const half = c.cycle / 2, main = d.sigGroup === 0;
    // group 0 green for 0..half-4 (yellow 3s, all-red 1s), group 1 green half..cycle-4
    const local = main ? t : (t + half) % c.cycle;
    if (local < half - 4) return 0;
    if (local < half - 1) return 1;
    return 2;
  };

  // ---------- spatial grid of drivable segments (for parked car checks) ----------
  const segGrid = makeGrid(40);
  for (const e of edges) for (let i = 1; i < e.pts.length; i++) {
    const a = e.pts[i - 1], b = e.pts[i];
    segGrid.add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { a, b, e, hw: (e.way.w || 8) / 2, L: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  }

  // ---------- vehicle types & instanced meshes ----------
  const types = vehicleTypes();
  const TI = Object.fromEntries(types.map((t, i) => [t.name, i]));
  const MOVING = opts.moving || { sedan: 52, suv: 44, hatch: 24, taxi: 14, van: 12, pickup: 10, bus: 5 };
  const PARKED = opts.parked || { sedan: 80, suv: 64, hatch: 44, taxi: 0, van: 8, pickup: 12, bus: 0 };
  const uniforms = { uNight: { value: 0 } };
  const mat = vehicleMaterial(uniforms);
  const group = new THREE.Group(); group.name = 'life-traffic';
  ctx.scene.add(group);
  let totalWheels = 0;
  for (const t of types) {
    t.nMove = MOVING[t.name] || 0; t.nPark = PARKED[t.name] || 0;
    // ctx.siteParked may ask for a type the curb pool has no parked slots for (e.g. bus): give it a few
    if (!t.nPark) t.nPark = Math.min(8, (ctx.siteParked || []).filter((sp) => sp.type === t.name).length);
    const n = t.nMove + t.nPark;
    t.brake = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    t.geo.setAttribute('iBrake', t.brake);
    t.mesh = new THREE.InstancedMesh(t.geo, mat, n);
    t.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    t.mesh.frustumCulled = false; t.mesh.castShadow = true; t.mesh.receiveShadow = true;
    t.mesh.name = 'car-' + t.name;
    for (let i = 0; i < n; i++) { writeHidden(t.mesh.instanceMatrix.array, i); t.mesh.setColorAt(i, new THREE.Color(1, 1, 1)); }
    group.add(t.mesh);
    t.wheelBase = totalWheels; totalWheels += n * 4;
  }
  const wgeo = wheelGeometry();
  wgeo.setAttribute('iBrake', new THREE.InstancedBufferAttribute(new Float32Array(totalWheels), 1));
  const wheels = new THREE.InstancedMesh(wgeo, mat, totalWheels);
  wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wheels.frustumCulled = false; wheels.castShadow = false; wheels.name = 'car-wheels';
  for (let i = 0; i < totalWheels; i++) { writeHidden(wheels.instanceMatrix.array, i); wheels.setColorAt(i, new THREE.Color(1, 1, 1)); }
  group.add(wheels);

  // headlight pools on the road at night
  const poolTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(64, 128);
    for (let row = 0; row < 128; row++) for (let col = 0; col < 64; col++) {
      const v = 1 - row / 127, u = (col - 31.5) / 32; // v: 0 at the car, 1 far ahead; u: -1..1 across
      const wdt = 0.3 + 0.7 * Math.min(1, v * 1.6);
      const across = Math.max(0, 1 - (u * u) / (wdt * wdt));
      const k = across * Math.pow(1 - v, 1.3) * Math.min(1, v * 8);
      const o = (row * 64 + col) * 4;
      img.data[o] = 255; img.data[o + 1] = 236; img.data[o + 2] = 200; img.data[o + 3] = Math.round(255 * k);
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const nMoveTotal = types.reduce((a, t) => a + t.nMove, 0);
  const poolGeo = new THREE.PlaneGeometry(4.2, 11).rotateX(-Math.PI / 2).rotateY(Math.PI);
  poolGeo.translate(0, 0, 0);
  const pools = new THREE.InstancedMesh(poolGeo, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: true }), nMoveTotal);
  pools.frustumCulled = false; pools.visible = false; pools.renderOrder = 2; pools.name = 'car-headlight-pools';
  pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < nMoveTotal; i++) writeHidden(pools.instanceMatrix.array, i);
  group.add(pools);

  // light glow quads: front (two warm-white blobs) facing forward, rear (two red blobs) facing back; unit car L=4.7, light y=0.7
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 32;
    const g = c.getContext('2d');
    for (const cx of [20, 108]) {
      const grd = g.createRadialGradient(cx, 16, 0, cx, 16, 16);
      grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.7)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(cx - 16, 0, 32, 32);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glowGeo = (() => {
    const f = new THREE.PlaneGeometry(2.9, 0.75).translate(0, 0.7, 2.38);
    const r = new THREE.PlaneGeometry(2.6, 0.6).rotateY(Math.PI).translate(0, 0.78, -2.38);
    const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    return mergeGeometries([paint(f, 0xfff1d6), paint(r, 0xff2a1a)]);
  })();
  const glows = new THREE.InstancedMesh(glowGeo, new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, toneMapped: false }), nMoveTotal);
  glows.frustumCulled = false; glows.visible = false; glows.renderOrder = 3; glows.name = 'car-light-glow';
  glows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < nMoveTotal; i++) writeHidden(glows.instanceMatrix.array, i);
  group.add(glows);

  // ---------- cars ----------
  const cars = [];
  for (const t of types) for (let i = 0; i < t.nMove; i++) {
    const color = new THREE.Color(t.name === 'taxi' ? (R() < 0.7 ? 0xf3f1ea : 0xe8c33a) : t.name === 'van' ? (R() < 0.75 ? 0xf4f4f2 : R() < 0.5 ? 0x5b3b22 : 0x2c4f86) : pick(PAINTS));
    t.mesh.setColorAt(i, color);
    cars.push({ type: t, ti: TI[t.name], slot: i, active: false, d: null, lane: 0, s: 0, v: 0, conn: null, cs: 0, next: null, nextLane: 0,
      x: 0, z: 0, hx: 0, hz: 1, spin: 0, stuck: 0, vmax: 1, brake: 0, pool: 0, bus: t.name === 'bus' });
  }
  { let k = 0; for (const c of cars) c.poolIdx = k++; }
  // leak fix: every field the simulation adds later, up front, so all cars share one hidden class (the per-frame
  // stores into _k / _leadS / ... stay unboxed instead of allocating a number each)
  if (LEAKFIX) for (const c of cars) { c.rnd = 0; c.seg = 0; c.connObj = null; c._b2 = -1; c._bs = 0; c._k = 0; c._lead = null; c._leadS = 0; c._s2 = 0; c._lead2 = null; c._lead2S = 0; c._gy = 0; c._sl = 0; }

  const tmp = { x: 0, z: 0, dx: 0, dz: 0, seg: 0 };
  const isHunt = (d) => /Huntington/.test(d.name);

  function chooseNext(car, d) {
    const n = nodes[d.b];
    let opts = n.out.filter((o) => o.rev !== d && o.e !== d.e);
    if (!opts.length) opts = n.out.filter((o) => o.e !== d.e || o.len > 30); // u-turn on dead ends
    if (!opts.length) return null;
    if (car.bus) {
      const h = opts.filter(isHunt);
      if (h.length) opts = h;
      else return null;
    }
    let tot = 0;
    const ws = opts.map((o) => {
      const dot = d.d1[0] * o.d0[0] + d.d1[1] * o.d0[1];
      let w = (WEIGHT[o.t] || 0.5) * (dot > 0.7 ? 3 : dot > -0.3 ? 1 : 0.25);
      if (o.name && o.name === d.name) w *= 2;
      if (nodes[o.b].out.length === 0) w *= 0.1;
      tot += w; return w;
    });
    let r = R() * tot;
    for (let i = 0; i < opts.length; i++) if ((r -= ws[i]) <= 0) return opts[i];
    return opts[opts.length - 1];
  }

  function makeConn(d, lane, nx, nlane) {
    const P = d.lanes[lane], Q = nx.lanes[nlane];
    const a = samplePath(P, d.len - d.t1, 1e9, { x: 0, z: 0, dx: 0, dz: 0 });
    const b = samplePath(Q, nx.t0, 0, { x: 0, z: 0, dx: 0, dz: 0 });
    // control point = intersection of the two tangent rays
    const den = a.dx * b.dz - a.dz * b.dx;
    let cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
    const chord = Math.hypot(b.x - a.x, b.z - a.z);
    if (Math.abs(den) > 0.05) {
      const t = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / den;
      if (t > 0 && t < chord * 1.5) { cx = a.x + a.dx * t; cz = a.z + a.dz * t; }
    }
    const len = Math.max(0.5, (Math.hypot(cx - a.x, cz - a.z) + Math.hypot(b.x - cx, b.z - cz) + chord) / 2);
    return { ax: a.x, az: a.z, cx, cz, bx: b.x, bz: b.z, len, turn: a.dx * b.dx + a.dz * b.dz };
  }

  function enterEdge(car, d, lane, s) {
    car.d = d; car.lane = Math.min(lane, d.lanes.length - 1); car.s = s; car.seg = 0; car.conn = null; car.cs = 0;
    car.next = chooseNext(car, d);
    if (car.next) {
      // lane choice for the next edge: keep lane index, pick right lane for right turns
      const nl = car.next.lanes.length;
      const cross = d.d1[0] * car.next.d0[1] - d.d1[1] * car.next.d0[0];
      car.nextLane = nl === 1 ? 0 : cross > 0.5 ? nl - 1 : cross < -0.5 ? 0 : Math.min(car.lane, nl - 1);
      car.connObj = makeConn(d, car.lane, car.next, car.nextLane);
    } else car.connObj = null;
    car.vmax = d.speed * (0.85 + car.rnd * 0.3) * (car.bus ? 0.85 : 1);
  }

  // ---------- spawning ----------
  let candCenter = null, cand = [], candBus = [];
  const R_ACTIVE = opts.radius || 460;
  function buildCandidates(px, pz) {
    cand = []; candBus = [];
    let tot = 0, totB = 0;
    for (const d of dedges) {
      const dist = Math.hypot(d.mx - px, d.mz - pz);
      if (dist > R_ACTIVE - 20 || d.len - d.t0 - d.t1 < 6) continue;
      const near = dist < 150 ? 1 : 1 - 0.85 * (dist - 150) / (R_ACTIVE - 150);
      const w = (WEIGHT[d.t] || 0.5) * (d.len - d.t0 - d.t1) * d.lanes.length * near;
      tot += w; cand.push([d, tot, dist]);
      if (isHunt(d)) { totB += d.len; candBus.push([d, totB, dist]); }
    }
    candCenter = [px, pz];
  }
  function sampleCand(list, minDist) {
    if (!list.length) return null;
    const tot = list[list.length - 1][1];
    for (let tries = 0; tries < 12; tries++) {
      const r = R() * tot;
      let lo = 0, hi = list.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][1] < r) lo = m + 1; else hi = m; }
      if (list[lo][2] >= minDist) return list[lo][0];
    }
    return null;
  }
  function spawn(car, minDist) {
    const list = car.bus ? candBus : cand;
    for (let tries = 0; tries < 10; tries++) {
      const d = sampleCand(list, minDist);
      if (!d) break;
      const lane = Math.floor(R() * d.lanes.length);
      const s = d.t0 + R() * (d.len - d.t0 - d.t1);
      samplePath(d.lanes[lane], s, 0, tmp);
      let ok = true;
      for (const o of cars) if (o.active && o !== car && Math.abs(o.x - tmp.x) < 12 && Math.abs(o.z - tmp.z) < 12 && Math.hypot(o.x - tmp.x, o.z - tmp.z) < 4 + (o.type.L + car.type.L) / 2) { ok = false; break; }
      if (ok && car.bus) for (const o of cars) if (o.bus && o.active && o !== car && Math.hypot(o.x - tmp.x, o.z - tmp.z) < 160) { ok = false; break; }
      if (!ok) continue;
      car.rnd = R();
      enterEdge(car, d, lane, s);
      car.v = car.vmax * (0.4 + 0.5 * R());
      car.active = true; car.stuck = 0;
      car.x = tmp.x; car.z = tmp.z; car.hx = tmp.dx; car.hz = tmp.dz;
      return true;
    }
    car.active = false;
    return false;
  }

  // ---------- simulation step ----------
  const buckets = new Map();
  const bkey = (d, lane) => d.id * 4 + lane;
  function bpush(k, car, s) { let b = buckets.get(k); if (!b) buckets.set(k, (b = [])); b.push(car); car._bs = s; }
  // leak fix: the bucket arrays are kept from frame to frame instead of rebuilt (b.n = entries this frame, b.used =
  // filled this frame; the buckets in use are bUsed[0..nUsed) in first-use order, the order the rebuilt Map had) and
  // sorted by a stable insertion sort (the order Array.prototype.sort gives with the same comparator)
  const bUsed = []; let nUsed = 0;
  function bget(k) { let b = buckets.get(k); if (!b) { buckets.set(k, (b = [])); b.key = k; b.n = 0; b.used = false; } if (!b.used) { b.used = true; b.n = 0; bUsed[nUsed++] = b; } return b; }
  function bput(k, car) { const b = bget(k); b[b.n++] = car; }
  function bsort(b, n) { for (let i = 1; i < n; i++) { const c = b[i], k = c._k; let j = i - 1; while (j >= 0 && b[j]._k - k > 0) { b[j + 1] = b[j]; j--; } b[j + 1] = c; } }

  function step(dt, px, pz, allowSpawnNear) {
    simTime += dt;
    if (!candCenter || hypot2(candCenter[0] - px, candCenter[1] - pz) > 40) buildCandidates(px, pz);
    // recycle
    let spawned = 0;
    for (const c of cars) {
      if (c.active && (c.x - px) ** 2 + (c.z - pz) ** 2 > (R_ACTIVE + 40) ** 2) c.active = false;
      if (!c.active && spawned < 25) { spawn(c, allowSpawnNear ? 0 : R_ACTIVE * 0.6); spawned++; }
    }
    // buckets: progress coordinate along a lane (cars in connectors appear in both lanes)
    if (LEAKFIX) {
      for (let i = 0; i < nUsed; i++) bUsed[i].used = false;
      nUsed = 0;
      if (buckets.size > 4096) buckets.clear();
      for (const c of cars) {
        if (!c.active) continue;
        c._b2 = -1;
        if (!c.conn) { bput(bkey(c.d, c.lane), c); c._bs = c.s; }
        else {
          bput(bkey(c.d, c.lane), c); c._bs = c.d.len - c.d.t1 + c.cs;
          bput(bkey(c.next, c.nextLane), c);
          c._s2 = c.next.t0 - (c.conn.len - c.cs);
        }
      }
      for (let bi = 0; bi < nUsed; bi++) {
        const b = bUsed[bi], id = b.key, n = b.n;
        for (let i = 0; i < n; i++) { const c = b[i]; c._k = (bkey(c.d, c.lane) === id) ? c._bs : c._s2; }
        bsort(b, n);
        for (let i = 0; i < n; i++) {
          const c = b[i];
          if (bkey(c.d, c.lane) === id) { c._lead = i + 1 < n ? b[i + 1] : null; c._leadS = c._lead ? c._lead._k : 0; }
          else { c._lead2 = i + 1 < n ? b[i + 1] : null; c._lead2S = c._lead2 ? c._lead2._k : 0; }
        }
      }
    } else { // previous code (?leakfix=0)
    buckets.clear();
    for (const c of cars) {
      if (!c.active) continue;
      c._b2 = -1;
      if (!c.conn) bpush(bkey(c.d, c.lane), c, c.s);
      else {
        bpush(bkey(c.d, c.lane), c, c.d.len - c.d.t1 + c.cs);
        const k2 = bkey(c.next, c.nextLane);
        let b = buckets.get(k2); if (!b) buckets.set(k2, (b = [])); b.push(c);
        c._s2 = c.next.t0 - (c.conn.len - c.cs);
      }
    }
    // sort each bucket by progress
    for (const [k, b] of buckets) {
      const id = k;
      for (const c of b) c._k = (bkey(c.d, c.lane) === id) ? c._bs : c._s2;
      b.sort((p, q) => p._k - q._k);
      for (let i = 0; i < b.length; i++) {
        const c = b[i];
        if (bkey(c.d, c.lane) === id) { c._lead = i + 1 < b.length ? b[i + 1] : null; c._leadS = c._lead ? c._lead._k : 0; }
        else { c._lead2 = i + 1 < b.length ? b[i + 1] : null; c._lead2S = c._lead2 ? c._lead2._k : 0; }
      }
    }
    }
    for (const c of cars) {
      if (!c.active) continue;
      const d = c.d;
      const endS = d.len - d.t1;
      let gap = 1e9;
      const half = c.type.L / 2;
      // leader on same lane
      if (!c.conn) {
        if (c._lead) gap = c._leadS - c.s - half - c._lead.type.L / 2;
        else if (c.next) {
          const k2 = bkey(c.next, c.nextLane);
          const b = buckets.get(k2);
          if (LEAKFIX ? b && b.used && b.n : b && b.length) {
            let first = null;
            if (LEAKFIX) { for (let i = 0; i < b.n; i++) if (b[i] !== c) { first = b[i]; break; } }
            else for (const o of b) if (o !== c) { first = o; break; }
            if (first) {
              const fs = bkey(first.d, first.lane) === k2 ? first._bs : first._s2;
              gap = (endS - c.s) + (c.connObj ? c.connObj.len : 0) + (fs - c.next.t0) - half - first.type.L / 2;
            }
          }
        }
      } else {
        const L2 = c._lead2;
        if (L2) gap = c._lead2S - c._s2 - half - L2.type.L / 2;
        if (c._lead) gap = Math.min(gap, c._leadS - (endS + c.cs) - half - c._lead.type.L / 2);
      }
      // desired speed
      let vt = c.vmax;
      if (!c.conn) {
        const distEnd = endS - c.s;
        if (c.connObj) {
          const turn = c.connObj.turn; // cos of turn angle
          const vTurn = turn > 0.9 ? c.vmax : turn > 0.3 ? 6 : 4;
          if (nodes[d.b].deg >= 3) vt = Math.min(vt, Math.sqrt(vTurn * vTurn + 2 * 2.5 * Math.max(0, distEnd)));
        } else vt = Math.min(vt, Math.sqrt(2 * 3 * Math.max(0, distEnd - 2)));
        // signal
        const sig = signalState(d);
        if (sig) {
          const stopDist = distEnd - half - 0.5;
          const canStop = stopDist > (c.v * c.v) / (2 * 5) - 1 || sig === 2;
          if (canStop && stopDist > -1) gap = Math.min(gap, stopDist);
        }
      } else {
        const turn = c.conn.turn;
        vt = Math.min(vt, turn > 0.9 ? c.vmax : turn > 0.3 ? 6.5 : 4.5);
      }
      const vGap = Math.sqrt(Math.max(0, 2 * 4 * (gap - 2.5)));
      vt = Math.min(vt, vGap);
      const prevV = c.v;
      if (c.v < vt) c.v = Math.min(vt, c.v + 2.4 * dt);
      else c.v = Math.max(vt, c.v - 7 * dt);
      if (gap < 0.8) c.v = 0;
      c.brake = (c.v < prevV - 0.5 * dt || c.v < 0.3) ? 1 : 0;
      if (c.v < 0.2) { c.stuck += dt; if (c.stuck > 35 && !signalState(d)) { c.active = false; continue; } } else c.stuck = 0;
      // advance
      let adv = c.v * dt;
      c.spin += adv / c.type.r;
      while (adv > 0) {
        if (!c.conn) {
          const rem = endS - c.s;
          if (adv < rem) { c.s += adv; adv = 0; }
          else {
            adv -= Math.max(0, rem); c.s = endS;
            if (!c.next) { c.active = false; break; }
            c.conn = c.connObj; c.cs = 0;
          }
        } else {
          const rem = c.conn.len - c.cs;
          if (adv < rem) { c.cs += adv; adv = 0; }
          else { adv -= rem; enterEdge(c, c.next, c.nextLane, c.next.t0); }
        }
      }
      if (!c.active) continue;
      // pose
      if (!c.conn) {
        samplePath(c.d.lanes[c.lane], c.s, c.seg, tmp); c.seg = tmp.seg;
        c.x = tmp.x; c.z = tmp.z;
        // smooth heading a bit
        const k = Math.min(1, dt * 10);
        c.hx += (tmp.dx - c.hx) * k; c.hz += (tmp.dz - c.hz) * k;
      } else {
        const q = c.conn, t = Math.min(1, c.cs / q.len), u = 1 - t;
        c.x = u * u * q.ax + 2 * u * t * q.cx + t * t * q.bx;
        c.z = u * u * q.az + 2 * u * t * q.cz + t * t * q.bz;
        const tx = 2 * u * (q.cx - q.ax) + 2 * t * (q.bx - q.cx), tz = 2 * u * (q.cz - q.az) + 2 * t * (q.bz - q.cz);
        const L = hypot2(tx, tz);
        if (L > 1e-4) { const k = Math.min(1, dt * 12); c.hx += (tx / L - c.hx) * k; c.hz += (tz / L - c.hz) * k; }
      }
      const hl = hypot2(c.hx, c.hz) || 1; c.hx /= hl; c.hz /= hl;
    }
  }

  const Y = 0.02;
  // leak fix: the moving cars' terrain height and pitch (the same samples render() took) are taken here, so render()'s
  // own calls to the matrix writers stay inlined (a call that is not inlined boxes its number arguments: 5 per car)
  function sampleGround() {
    const gOff = ctx.groundOffset;
    if (!gOff) return;
    for (const c of cars) {
      if (!c.active) continue;
      const s = c.hx, co = c.hz, hl = c.type.L * 0.35;
      c._gy = gOff(c.x, c.z);
      c._sl = (gOff(c.x + s * hl, c.z + co * hl) - gOff(c.x - s * hl, c.z - co * hl)) / (2 * hl);
    }
  }
  function render(night) {
    const warr = wheels.instanceMatrix.array;
    const parr = pools.instanceMatrix.array, garr = glows.instanceMatrix.array;
    const showPools = night > 0.05;
    // raised / lowered terrain zones (lib/terrainDrape.js, core/_site/ez-drape.js): height and pitch from
    // ctx.groundOffset, sampled at the car and +-0.35 L along it (0 and no pitch everywhere else)
    const gOff = ctx.groundOffset;
    for (const c of cars) {
      const t = c.type, arr = t.mesh.instanceMatrix.array;
      if (!c.active) {
        writeHidden(arr, c.slot);
        for (let w = 0; w < 4; w++) writeHidden(warr, t.wheelBase + c.slot * 4 + w);
        if (showPools) { writeHidden(parr, c.poolIdx); writeHidden(garr, c.poolIdx); }
        continue;
      }
      // yaw so that local +z maps to heading: rotation.y = atan2(hx, hz)
      const s = c.hx, co = c.hz;
      let gy = 0, slope = 0;
      if (gOff && LEAKFIX) { gy = c._gy; slope = c._sl; } // sampled by sampleGround() just before
      else if (gOff) {
        const hl = t.L * 0.35;
        gy = gOff(c.x, c.z);
        slope = (gOff(c.x + s * hl, c.z + co * hl) - gOff(c.x - s * hl, c.z - co * hl)) / (2 * hl);
      }
      const y = Y + gy;
      if (slope === 0) writeYaw(arr, c.slot, c.x, y, c.z, co, s);
      else { const k = 1 / hypot2(1, slope); writeYawPitch(arr, c.slot, c.x, y, c.z, co, s, k, -slope * k); }
      t.brake.array[c.slot] = c.brake;
      const sp = Math.sin(c.spin), cp = Math.cos(c.spin);
      for (let w = 0; w < 4; w++) {
        const wv = t.wheels[w], ox = wv[0], oz = wv[1]; // (leak fix: destructuring allocated ~20 KB per frame here)
        writeYawPitch(warr, t.wheelBase + c.slot * 4 + w, c.x + co * ox + s * oz, y + oz * slope + t.r, c.z - s * ox + co * oz, co, s, cp, sp, t.tw, t.r, t.r);
      }
      if (showPools) {
        const f = t.L / 2 + 5.2;
        writeYaw(parr, c.poolIdx, c.x + s * f, 0.045 + (gOff ? gOff(c.x + s * f, c.z + co * f) : 0), c.z + co * f, co, s);
        writeYaw(garr, c.poolIdx, c.x, y, c.z, co, s, t.W / 1.82, t.ly / 0.7, (t.L + 0.08) / 4.74);
      }
    }
    for (const t of types) { t.mesh.instanceMatrix.needsUpdate = true; t.brake.needsUpdate = true; }
    wheels.instanceMatrix.needsUpdate = true;
    pools.visible = glows.visible = showPools;
    if (showPools) {
      pools.instanceMatrix.needsUpdate = true; pools.material.opacity = 0.75 * Math.min(1, night * 1.5);
      glows.instanceMatrix.needsUpdate = true; glows.material.opacity = Math.min(1, night * 1.5);
    }
  }

  // ---------- parked cars (pool of nearest curb spots) ----------
  const spots = types.map(() => []);
  const crossGrid = makeGrid(30);
  for (const r of ctx.data.roads) if (r.fw === 'crossing' || (r.t === 'service' && r.p.length)) for (let k = 1; k < r.p.length; k++) {
    const a = r.p[k - 1], b = r.p[k]; crossGrid.add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { a, b });
  }
  const stops = (ctx.data.stops || []).map((st) => [st.x, st.z]).filter((q) => isFinite(q[0]));
  // Huntington campus side along Krentzman Quad / Dodge Hall (owner photo 5): travel lane + red bus lane, no parking.
  // Quad frame (origin Ell Hall doors, t toward Huntington): carriageway t 59..73, x ~10..125
  const noParkCampus = (x, z) => { const dx = x - 87.85, dz = z + 8.7, sq = dx * 0.88 - dz * 0.474, tq = -dx * 0.474 - dz * 0.88; return tq > 58 && tq < 74 && sq > -52 && sq < 78; };
  const parkTypes = [['sedan', 110], ['suv', 90], ['hatch', 60], ['van', 8], ['pickup', 14]];
  for (const e of edges) {
    const w = e.way;
    const lay = layouts.get(w);
    if (!lay || !lay.park.length || e.len < 14 || w.bridge) continue;
    const ow = w.oneway === 'yes' || w.oneway === '-1';
    const na = nodes[e.a], nb = nodes[e.b];
    const s0 = na.deg >= 3 ? 12 : 3, s1 = e.len - (nb.deg >= 3 ? 12 : 3);
    for (const off of lay.park) {
      const side = off > 0 ? 1 : -1;
      const path = makePath(offsetPolyline(e.pts, off));
      let s = s0 + R() * 3;
      while (s < s1) {
        const tname = pick(parkTypes);
        const t = types[TI[tname]];
        const sc = s + t.L / 2;
        if (sc + t.L / 2 > s1) break;
        if (R() < 0.72) {
          samplePath(path, sc * path.len / e.len, 0, tmp);
          let ok = Math.hypot(tmp.x, tmp.z) < 1200 && !(ctx.footprints && ctx.footprints.at && ctx.footprints.at(tmp.x, tmp.z));
          if (ok && w.name === 'Huntington Avenue' && noParkCampus(tmp.x, tmp.z)) ok = false;
          if (ok) crossGrid.query(tmp.x, tmp.z, 30, (sg) => { if (ok && distToSeg(tmp.x, tmp.z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]) < 4.5) ok = false; });
          if (ok) for (const st of stops) if (Math.abs(st[0] - tmp.x) < 14 && Math.abs(st[1] - tmp.z) < 14) { ok = false; break; }
          if (ok) segGrid.query(tmp.x, tmp.z, 40, (sg) => {
            if (!ok || sg.e.way === w) return;
            if (distToSeg(tmp.x, tmp.z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]) < sg.hw + 1.5) ok = false;
          });
          if (ok) {
            const flip = ow ? (w.oneway === '-1' ? -1 : 1) : side < 0 ? -1 : 1; // park facing traffic direction on that side
            const px = tmp.x + (R() - 0.5) * 0.3, hx = tmp.dx * flip, hz = tmp.dz * flip;
            // terrain zones (lib/terrainDrape.js): height and pitch from ctx.groundOffset, as for moving cars
            const g = ctx.groundOffset, hl = t.L * 0.35;
            const sl = g ? (g(px + hx * hl, tmp.z + hz * hl) - g(px - hx * hl, tmp.z - hz * hl)) / (2 * hl) : 0;
            spots[TI[tname]].push({ x: px, z: tmp.z, hx, hz, color: tname === 'van' ? (R() < 0.8 ? 0xf4f4f2 : 0x5b3b22) : pick(PAINTS), dist: 0,
              y: g ? g(px, tmp.z) : 0, sl });
          }
        }
        s += t.L + 1.2 + R() * 2.2;
      }
    }
  }
  // site modules can add parked cars in their own lots/stalls: ctx.siteParked = [{x, z, hx, hz, type?, color?}] (hx,hz = unit heading)
  for (const sp of ctx.siteParked || []) {
    const ti = TI[sp.type] ?? TI.sedan;
    if (ti == null) continue;
    // y: optional ground offset (sp.y, or ctx.groundOffset: the lowered east zone round Curry, site-sculpture-court ez-drape)
    const y = sp.y ?? (ctx.groundOffset ? ctx.groundOffset(sp.x, sp.z) : 0);
    spots[ti].push({ x: sp.x, z: sp.z, hx: sp.hx, hz: sp.hz, y, color: sp.color ?? (sp.type === 'van' ? 0xf4f4f2 : pick(PAINTS)), dist: 0 });
  }
  let parkCenter = null;
  const col = new THREE.Color();
  function refreshParked(px, pz) {
    if (parkCenter && hypot2(parkCenter[0] - px, parkCenter[1] - pz) < 30) return;
    parkCenter = [px, pz];
    types.forEach((t, ti) => {
      if (!t.nPark) return;
      const list = spots[ti];
      for (const sp of list) sp.dist = (sp.x - px) ** 2 + (sp.z - pz) ** 2;
      list.sort((a, b) => a.dist - b.dist);
      const arr = t.mesh.instanceMatrix.array, warr = wheels.instanceMatrix.array;
      for (let k = 0; k < t.nPark; k++) {
        const slot = t.nMove + k;
        const sp = list[k];
        if (!sp || sp.dist > 450 * 450) {
          writeHidden(arr, slot);
          for (let w = 0; w < 4; w++) writeHidden(warr, t.wheelBase + slot * 4 + w);
          continue;
        }
        const s = sp.hx, co = sp.hz;
        const py = Y + (sp.y || 0), sl = sp.sl || 0;
        if (sl === 0) writeYaw(arr, slot, sp.x, py, sp.z, co, s);
        else { const k = 1 / Math.hypot(1, sl); writeYawPitch(arr, slot, sp.x, py, sp.z, co, s, k, -sl * k); }
        t.brake.array[slot] = -1; t.brake.needsUpdate = true;
        t.mesh.setColorAt(slot, col.setHex(sp.color));
        for (let w = 0; w < 4; w++) {
          const [ox, oz] = t.wheels[w];
          writeYawPitch(warr, t.wheelBase + slot * 4 + w, sp.x + co * ox + s * oz, py + oz * sl + t.r, sp.z - s * ox + co * oz, co, s, 1, 0, t.tw, t.r, t.r);
        }
      }
      t.mesh.instanceColor.needsUpdate = true;
    });
  }

  const info = { nodes: nodes.length, edges: dedges.length, signals: clusters.length, spots: spots.reduce((a, s) => a + s.length, 0) };
  return {
    info, cars, uniforms,
    update(dt, px, pz, night) {
      step(dt, px, pz, false);
      refreshParked(px, pz);
      if (LEAKFIX) sampleGround();
      render(night);
    },
    warm(px, pz, seconds = 30, dt = 0.1) {
      for (const c of cars) c.active = false;
      candCenter = null;
      step(0.01, px, pz, true);
      for (let t = 0; t < seconds; t += dt) step(dt, px, pz, true);
      parkCenter = null;
      refreshParked(px, pz);
    },
    activeCount: () => cars.reduce((a, c) => a + (c.active ? 1 : 0), 0),
  };
}
