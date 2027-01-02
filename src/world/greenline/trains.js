// Animated trains: MBTA Type 8/9 LRVs (two-car consists) on the Green Line E, Orange Line cars in the SW Corridor.
// Every car of a fleet is one instance of a few InstancedMeshes (body / glass / lights / sign) -> very few draw calls.
import * as THREE from 'three';
import { colored, mergeKeep, destSignTexture, beam } from './common.js';
import { LEAKFIX, hypot2 } from '../../core/util.js';
import { perfOn } from '../lib/perfZones.js';
// perf pass (?perftrain=0 = off): the car meshes are frustum culled with bounds refreshed in commit() (they had none)
const CULL_CARS = perfOn('perftrain');

const bx = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

/**
 * Build car geometries in local frame (x forward, y up from rail top, z right).
 * opt: {L, W, H, body, upper, stripe, stripe2, roof, doorsX:[], pantograph, floor, nose}
 */
function carGeometry(o) {
  const { L, W, H } = o;
  const hl = L / 2;
  const body = [], glass = [], lights = [], signs = [];
  const C = (g, c) => body.push(colored(g, c));
  const art = o.articulated ? 0.45 : 0;
  const halves = o.articulated ? [[-hl, -art], [art, hl]] : [[-hl, hl]];
  for (const [a, b] of halves) {
    const len = b - a, cx = (a + b) / 2;
    C(bx(len, 0.75, W, cx, o.floor + 0.375, 0), o.body);                // lower body
    C(bx(len, o.stripeH, W + 0.012, cx, o.floor + 0.75 + o.stripeH / 2, 0), o.stripe);
    C(bx(len, 1.1, W - 0.02, cx, o.floor + 0.75 + o.stripeH + 0.55, 0), o.pillar);   // window band backing (pillars)
    const yTop0 = o.floor + 0.75 + o.stripeH + 1.1;
    C(bx(len, H - yTop0 - 0.12, W, cx, (yTop0 + H - 0.12) / 2, 0), o.upper);
    if (o.stripe2) C(bx(len, 0.1, W + 0.012, cx, yTop0 + 0.12, 0), o.stripe2);
    C(bx(len - 0.2, 0.18, W - 0.35, cx, H - 0.03, 0), o.roof);            // roof
    C(bx(len, 0.22, W - 0.1, cx, o.floor - 0.11, 0), '#1c1c1c');           // skirt
  }
  if (o.articulated) {
    C(bx(art * 2 + 0.02, H - o.floor - 0.4, W - 0.18, 0, o.floor + (H - o.floor - 0.4) / 2 + 0.1, 0), '#151515'); // bellows
    for (let i = -2; i <= 2; i++) C(bx(0.05, H - o.floor - 0.35, W - 0.12, i * 0.18, o.floor + (H - o.floor - 0.35) / 2 + 0.1, 0), '#2a2a2a');
  }
  // roof equipment
  for (const x of o.roofBoxes || []) C(bx(2.4, 0.35, W * 0.62, x, H + 0.2, 0), '#8d9296');
  // bogies & wheels
  for (const x of o.bogies) {
    C(bx(2.4, 0.5, W - 0.5, x, 0.33, 0), '#202224');
    for (const dx of [-0.9, 0.9]) for (const z of [-0.72, 0.72]) { const w = new THREE.CylinderGeometry(0.33, 0.33, 0.1, 10); w.rotateX(Math.PI / 2); w.translate(x + dx, 0.33, z); C(w, '#3a3a3a'); }
  }
  // windows (side)
  const yW0 = o.floor + 0.75 + o.stripeH + 0.08, yW1 = yW0 + 0.94;
  const doorSet = o.doorsX;
  for (const sgn of [-1, 1]) {
    // doors
    for (const dx of doorSet) {
      body.push(colored(bx(o.doorW, o.doorTop - o.floor + 0.05, 0.03, dx, (o.doorTop + o.floor) / 2, sgn * (W / 2 + 0.008)), o.door));
      glass.push(bx(o.doorW * 0.36, 1.05, 0.03, dx - o.doorW * 0.24, o.floor + 1.55, sgn * (W / 2 + 0.02)));
      glass.push(bx(o.doorW * 0.36, 1.05, 0.03, dx + o.doorW * 0.24, o.floor + 1.55, sgn * (W / 2 + 0.02)));
      body.push(colored(bx(0.03, o.doorTop - o.floor, 0.035, dx, (o.doorTop + o.floor) / 2, sgn * (W / 2 + 0.02)), '#202020'));
    }
    // window panes between doors
    const xs = [];
    for (let x = -hl + 1.6; x < hl - 1.6; x += 0.1) xs.push(x);
    let run = null;
    const free = (x) => !doorSet.some((d) => Math.abs(x - d) < o.doorW / 2 + 0.25) && Math.abs(x) > art + 0.2;
    const runs = [];
    for (const x of xs) { if (free(x)) { if (!run) run = [x, x]; run[1] = x; } else if (run) { runs.push(run); run = null; } }
    if (run) runs.push(run);
    for (const [a, b] of runs) {
      const n = Math.max(1, Math.round((b - a) / 1.5));
      const step = (b - a) / n;
      for (let i = 0; i < n; i++) glass.push(bx(step - 0.16, yW1 - yW0, 0.03, a + step * (i + 0.5), (yW0 + yW1) / 2, sgn * (W / 2 + 0.01)));
    }
    // cab side windows
    for (const e of [-1, 1]) glass.push(bx(0.9, yW1 - yW0 + 0.15, 0.03, e * (hl - 0.75), (yW0 + yW1) / 2 + 0.07, sgn * (W / 2 + 0.01)));
  }
  // ends: windshield, destination sign, lights, coupler, number
  for (const e of [-1, 1]) {
    const ex = e * (hl + 0.005);
    glass.push(bx(0.03, 1.35, W - 0.5, ex, o.floor + 1.55, 0));
    const sg = new THREE.PlaneGeometry(W * 0.62, 0.28);
    sg.rotateY(e > 0 ? Math.PI / 2 : -Math.PI / 2);
    sg.translate(e * (hl + 0.03), H - 0.42, 0);
    signs.push(sg);
    body.push(colored(bx(0.03, 0.4, W * 0.7, ex, H - 0.42, 0), '#0a0a0a'));
    for (const z of [-0.85, 0.85]) {
      lights.push(colored(bx(0.04, 0.16, 0.3, e * (hl + 0.02), o.floor + 0.42, z), '#fff6dc'));
      lights.push(colored(bx(0.04, 0.12, 0.14, e * (hl + 0.02), o.floor + 0.42, z * 1.33), '#ff1a10'));
    }
    C(bx(0.5, 0.18, 0.25, e * (hl + 0.15), 0.62, 0), '#222');             // coupler
    C(bx(0.04, 0.6, W - 0.2, ex - e * 0.01, o.floor + 0.35, 0), o.body);
    if (o.endStripe) C(bx(0.035, o.stripeH, W - 0.05, ex + e * 0.002, o.floor + 0.75 + o.stripeH / 2, 0), o.stripe);
  }
  // pantograph
  if (o.pantograph) {
    const px = o.pantograph;
    const pc = '#3d3d3d';
    C(bx(1.6, 0.12, 1.4, px, H + 0.12, 0), '#555');
    for (const z of [-0.35, 0.35]) {
      C(beam([px - 0.7, H + 0.2, z], [px + 0.25, H + 0.95, z], 0.05), pc);
      C(beam([px + 0.25, H + 0.95, z], [px - 0.1, H + 1.92, z], 0.04), pc);
    }
    C(bx(0.22, 0.06, 1.9, px - 0.1, H + 1.95, 0), '#222');
    for (const z of [-0.2, 0.2]) C(bx(0.12, 0.25, 0.12, px - 0.65, H + 0.12, z * 4), '#a56'); // insulators
  }
  // nose taper / raked windshield applied to all part geometries
  const taper = (g) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ax = Math.abs(x), sx = Math.sign(x);
      const k = o.nose;
      if (ax > hl - k) {
        const t = (ax - (hl - k)) / k;
        z *= 1 - 0.12 * t * t;
      }
      if (ax > hl - 0.05 && y > o.floor + 0.9) {
        const rake = Math.min(1, (y - (o.floor + 0.9)) / (H - o.floor - 0.9)) * o.rake;
        x = sx * (ax - rake);
      }
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  };
  const merge = (list) => taper(mergeKeep(list));
  return { body: merge(body), glass: merge(glass.map((g) => g)), lights: merge(lights), signs: merge(signs) };
}

export const TYPE8 = {
  L: 22.4, W: 2.65, H: 3.55, floor: 0.38, articulated: true, nose: 1.1, rake: 0.32,
  body: '#d6dadc', upper: '#e7e9ea', pillar: '#16191b', stripe: '#00843d', stripeH: 0.22, stripe2: null, roof: '#9a9fa3', door: '#c3c8cb',
  doorW: 1.3, doorTop: 2.45, doorsX: [-8.0, -3.6, 3.6, 8.0], bogies: [-7.2, 0, 7.2], roofBoxes: [-6.5, 6.5], pantograph: 1.6, endStripe: true,
};
export const ORANGE = {
  L: 19.8, W: 3.05, H: 3.65, floor: 1.05, articulated: false, nose: 0.5, rake: 0.12,
  body: '#c4c8cb', upper: '#d2d5d7', pillar: '#121416', stripe: '#ed8b00', stripeH: 0.2, stripe2: '#ed8b00', roof: '#8e9396', door: '#b9bdc0',
  doorW: 1.35, doorTop: 3.05, doorsX: [-6.6, -2.2, 2.2, 6.6], bogies: [-6.6, 6.6], roofBoxes: [-4.5, 4.5], pantograph: 0, endStripe: true,
};

// ---------------------------------------------------------------- fleet (instanced)
/** car parts from a Blender prop (loadProp result): glass* / lamp* / sign* materials -> parts, the rest -> body
 *  (material base colours baked to vertex colours so the whole body stays one instanced draw) */
function carFromProp(P) {
  const body = [], glass = [], lights = [], signs = [];
  for (const { geo, mat } of P.near) {
    const n = mat.name || '', g = geo.clone(), hex = '#' + mat.color.getHexString();
    if (/^glass/i.test(n)) glass.push(g);
    else if (/^lamp/i.test(n)) lights.push(colored(g, hex));
    else if (/^sign/i.test(n)) signs.push(g);
    else body.push(colored(g, hex));
  }
  return { body: mergeKeep(body), glass: mergeKeep(glass), lights: mergeKeep(lights), signs: mergeKeep(signs) };
}

class Fleet {
  constructor(parent, spec, destRows, perRow, prop = null) {
    const geo = prop ? carFromProp(prop) : carGeometry(spec);
    this.spec = spec;
    const n = perRow * destRows.length;
    this.n = n;
    this.bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.35 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x1c252b, roughness: 0.08, metalness: 0.7, emissive: 0xfff0cc, emissiveIntensity: 0 });
    this.lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const signTex = destSignTexture(destRows);
    this.signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const mk = (g, m, count, cast) => {
      const im = new THREE.InstancedMesh(g, m, count);
      im.castShadow = cast; im.receiveShadow = cast; im.renderOrder = -2;
      im.frustumCulled = CULL_CARS;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      parent.add(im);
      return im;
    };
    this.meshes = [mk(geo.body, this.bodyMat, n, true), mk(geo.glass, this.glassMat, n, false), mk(geo.lights, this.lightMat, n, false)];
    // one sign mesh per destination row (UVs remapped)
    this.signMeshes = destRows.map((_, r) => {
      const g = geo.signs.clone();
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (r + 1 - uv.getY(i)) / destRows.length);
      return mk(g, this.signMat, perRow, false);
    });
    this.perRow = perRow;
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this.begin();
    this.commit();
  }
  // live cars are packed into the first instances each frame (instance count = live cars), so parked / far cars
  // cost neither triangles nor a draw
  begin() { this.k = 0; if (LEAKFIX && this.rk && this.rk.length === this.signMeshes.length) this.rk.fill(0); else this.rk = this.signMeshes.map(() => 0); } // (perf pass: the counters reused)
  setMatrix(i, m) {
    if (m === this.zero) return;
    for (const im of this.meshes) im.setMatrixAt(this.k, m);
    this.k++;
    const r = Math.floor(i / this.perRow);
    this.signMeshes[r].setMatrixAt(this.rk[r]++, m);
  }
  commit() {
    for (const im of this.meshes) { im.count = this.k; im.instanceMatrix.needsUpdate = true; im.visible = this.k > 0; if (CULL_CARS && im.visible) im.computeBoundingSphere(); }
    this.signMeshes.forEach((im, r) => { im.count = this.rk[r]; im.instanceMatrix.needsUpdate = true; im.visible = this.rk[r] > 0; if (CULL_CARS && im.visible) im.computeBoundingSphere(); });
  }
  setNight(n) {
    this.glassMat.emissiveIntensity = 0.55 * n;
    this.lightMat.color.setScalar(0.7 + 2.3 * n);
  }
}

// ---------------------------------------------------------------- schedule / kinematics
/** Build a trip timeline along a path: from sStart (at rest) through stops (dwell) to sEnd. */
function makeTrip(points, { vmax = 12, acc = 1.1, dwell = 15 }) {
  // points: [{s, dwell?}], first = start, last = end
  const phases = [];
  let t = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i].s, b = points[i + 1].s;
    const D = Math.abs(b - a), dir = Math.sign(b - a) || 1;
    let T, vm = vmax;
    if (D >= (vmax * vmax) / acc) T = D / vmax + vmax / acc;
    else { vm = Math.sqrt(D * acc); T = 2 * vm / acc; }
    phases.push({ t0: t, t1: t + T, a, b, D, dir, vm, acc, move: true });
    t += T;
    const dw = points[i + 1].dwell ?? 0;
    if (dw) { phases.push({ t0: t, t1: t + dw, a: b, b, move: false }); t += dw; }
  }
  return { phases, T: t };
}
function tripPos(trip, t) {
  for (const p of trip.phases) {
    if (t > p.t1) continue;
    if (!p.move) return { s: p.a, v: 0, dwell: true };
    const u = t - p.t0, T = p.t1 - p.t0, ta = p.vm / p.acc;
    let d;
    if (u < ta) d = 0.5 * p.acc * u * u;
    else if (u > T - ta) { const r = T - u; d = p.D - 0.5 * p.acc * r * r; }
    else d = 0.5 * p.acc * ta * ta + p.vm * (u - ta);
    return { s: p.a + p.dir * d, v: 1 };
  }
  return null;
}

/** Find time in trip when the dwell at stop index k (1-based in points) is half over */
function dwellMid(trip, s) {
  for (const p of trip.phases) if (!p.move && Math.abs(p.a - s) < 0.5) return (p.t0 + p.t1) / 2;
  return 0;
}

function timeAt(trip, s) {
  for (let t = 0; t < trip.T; t += 0.5) { const p = tripPos(trip, t); if (p && Math.abs(p.s - s) < 4) return t; }
  return 0;
}

// ---------------------------------------------------------------- main
export function buildTrains(G, net, stops, corridor) {
  const parent = G.group;
  const green = new Fleet(parent, TYPE8, ['E  Medford/Tufts', 'E  Heath Street'], 4, G.glb && G.props ? G.props.lrv : null);
  const fleets = [green];
  const routes = [];
  const CAR = TYPE8.L + 0.7;
  const consistLen = 2 * CAR;
  // height profiles along paths (1 m)
  const profile = (path, yFn, from = 0, to = path.length) => {
    const n = Math.ceil(path.length) + 2;
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = path.at(i); a[i] = yFn(p.x, p.z); }
    return (s) => { const i = Math.max(0, Math.min(n - 2, Math.floor(s))); const f = s - i; return a[i] * (1 - f) + a[i + 1] * f; };
  };
  const railIn = profile(net.inPath, net.railY), railOut = profile(net.outPath, net.railY);
  // inbound: far west -> Longwood -> MFA -> Northeastern -> tunnel
  {
    const P = net.inPath;
    const st = stops.in.slice().sort((a, b) => a - b);
    const pts = [{ s: consistLen + 1 }, ...st.map((s) => ({ s: s + consistLen / 2, dwell: 15 })), { s: net.sPortalIn + 260 }];
    const trip = makeTrip(pts, {});
    const nu = st[st.length - 1] + consistLen / 2;
    routes.push({ fleet: green, row: 0, path: P, rail: railIn, trip, period: Math.max(240, trip.T + 12), hideAfter: net.sPortalIn + 75, hideBefore: -1, phase0: dwellMid(trip, nu) - 3, n: 2, slot: 0 });
  }
  // outbound: tunnel -> Northeastern -> MFA -> Longwood -> end
  {
    const P = net.outPath;
    const st = stops.out.slice().sort((a, b) => a - b);
    const pts = [{ s: net.sPortalOut - 230 }, ...st.map((s) => ({ s: s + consistLen / 2, dwell: 15 })), { s: P.length - 2, dwell: 1 }];
    const trip = makeTrip(pts, {});
    const nu = st[0] + consistLen / 2;
    routes.push({ fleet: green, row: 1, path: P, rail: railOut, trip, period: Math.max(240, trip.T + 12), hideAfter: P.length - 3, hideBefore: net.sPortalOut - 75 + consistLen, phase0: dwellMid(trip, nu) + 6, n: 2, slot: 0 });
  }
  // orange line (from corridor module)
  if (corridor && corridor.orange) {
    const orange = new Fleet(parent, ORANGE, ['Oak Grove', 'Forest Hills'], 6);
    fleets.push(orange);
    const OC = ORANGE.L + 0.9;
    for (const [row, r] of corridor.orange.entries()) {
      const pts = [{ s: r.sStart }, ...r.stops.map((s) => ({ s: s + (OC * 6) / 2, dwell: 18 })), { s: r.sEnd }];
      const trip = makeTrip(pts, { vmax: 14, acc: 1.0 });
      routes.push({ fleet: orange, row, path: r.path, rail: profile(r.path, r.yFn), trip, period: Math.max(300, trip.T + 30), hideAfter: r.hideAfter, hideBefore: r.hideBefore, phase0: timeAt(trip, r.path.project(...(row ? [150, 175] : [260, 50])).s), n: 1, cars: 6, carLen: OC, slot: 0 });
    }
  }
  const m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // assign instance slots
  for (const r of routes) {
    r.slot = r.fleet._next || 0;
    const cars = r.cars || 2;
    r.fleet._next = r.slot + r.n * cars;
  }
  // instance index helper: fleets lay out instances by sign row: row-major (perRow per row)
  // perf pass (leak fix): the two path points of a car go into scratch objects (?leakfix=0 / ?perfpass=0: new objects)
  const _pa = { x: 0, z: 0, dx: 0, dz: 0, nx: 0, nz: 0 }, _pb = { x: 0, z: 0, dx: 0, dz: 0, nx: 0, nz: 0 };
  function place(fleet, idx, path, rail, sc, half) {
    const sf = sc + half * 0.65, sr = sc - half * 0.65;
    const a = LEAKFIX ? path.atTo(sf, _pa) : path.at(sf), b = LEAKFIX ? path.atTo(sr, _pb) : path.at(sr);
    const ya = rail(sf), yb = rail(sr);
    X.set(a.x - b.x, ya - yb, a.z - b.z).normalize();
    Z.crossVectors(X, UP).normalize();
    Y.crossVectors(Z, X);
    m.makeBasis(X, Y, Z);
    m.setPosition((a.x + b.x) / 2, (ya + yb) / 2, (a.z + b.z) / 2);
    // cars more than 450 m from the player are dropped (instanced meshes are not frustum culled)
    const pp = G.ctx.player?.pos;
    if (pp && hypot2(pp.x - (a.x + b.x) / 2, pp.z - (a.z + b.z) / 2) > 450) return;
    fleet.setMatrix(idx, m);
  }
  function update(dt, el) {
    for (const f of fleets) f.begin();
    for (const r of routes) {
      const cars = r.cars || 2;
      const carLen = r.carLen || CAR;
      for (let k = 0; k < r.n; k++) {
        const t = ((el + r.phase0 + (k * r.period) / r.n) % r.period + r.period) % r.period;
        const pos = t <= r.trip.T ? tripPos(r.trip, t) : null;
        for (let c = 0; c < cars; c++) {
          const idx = r.row * r.fleet.perRow + (r.slot % r.fleet.perRow) + k * cars + c;
          if (!pos) { r.fleet.setMatrix(idx, r.fleet.zero); continue; }
          const sc = pos.s - carLen / 2 - c * carLen;
          if (sc > r.hideAfter || sc < r.hideBefore || sc < carLen / 2) { r.fleet.setMatrix(idx, r.fleet.zero); continue; }
          place(r.fleet, idx, r.path, r.rail, sc, r.fleet.spec.L / 2);
        }
      }
    }
    for (const f of fleets) f.commit();
  }
  update(0, 0);
  return { update, setNight: (n) => fleets.forEach((f) => f.setNight(n)) };
}
