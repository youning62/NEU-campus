// Green Line E surface: track network, reservation (median), rails/ties, catenary, tunnel portal ramp.
import * as THREE from 'three';
import { Path, resample, simplify, offsetPts, sweep, strip, worldUVs, beam, box, cyl, yawOf } from './common.js';

export const RT = 0.2;        // reservation top
export const RAIL = 0.40;     // nominal top of rail
export const DIP = 0.35;      // rails drop to road level at crossings
const RAMP_LEN = 80;          // portal ramp length (m). Was 118, which put the ramp top at x 50 by Krentzman Quad;
                              // owner photo 5 (Huntington at the quad gateway) shows ballast at grade there and on past
                              // the quad, so the cut now starts by Dodge Hall's west end (x ~84)
const PORTAL_DEPTH = 6.2;     // rail drop at the portal

const near = (a, b, e = 0.6) => Math.hypot(a[0] - b[0], a[1] - b[1]) < e;

/** chain OSM rail ways into a continuous route starting at `start` (prefers named, non-service ways) */
export function chain(rails, start, maxLen = 3000) {
  const pts = [], tun = [];
  let cur = start, len = 0;
  const used = new Set();
  for (let guard = 0; guard < 60 && len < maxLen; guard++) {
    const cands = rails.filter((r) => !used.has(r) && near(r.p[0], cur));
    if (!cands.length) break;
    cands.sort((a, b) => (a.service ? 1 : 0) - (b.service ? 1 : 0) || (b.name ? 1 : 0) - (a.name ? 1 : 0));
    const r = cands[0]; used.add(r);
    for (let i = pts.length ? 1 : 0; i < r.p.length; i++) {
      if (pts.length) len += Math.hypot(r.p[i][0] - pts[pts.length - 1][0], r.p[i][1] - pts[pts.length - 1][1]);
      pts.push(r.p[i]); tun.push(!!r.tunnel);
    }
    cur = r.p[r.p.length - 1];
  }
  return { pts, tun };
}

/** distance from point to polyline */
export function distPoly(x, z, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const ex = b[0] - a[0], ez = b[1] - a[1];
    const L2 = ex * ex + ez * ez || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2));
    const d = Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
    if (d < best) best = d;
  }
  return best;
}
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export function analyseNetwork(ctx) {
  const all = ctx.data.rails.filter((r) => r.t === 'light_rail');
  const eRails = all.filter((r) => (r.name || '').startsWith('Green Line') || r.service);
  const inb = chain(eRails, [-1109.5, 536.6]);
  const outb = chain(eRails, [827.9, -993.1]);
  const inPath = new Path(inb.pts), outPath = new Path(outb.pts);
  // portal s: first tunnel vertex on inbound, last tunnel vertex on outbound
  const inPortalIdx = inb.tun.indexOf(true);
  const sPortalIn = inPath.cum[Math.max(0, inPortalIdx - 1)];
  const outPortalIdx = outb.tun.lastIndexOf(true);
  const sPortalOut = outPath.cum[outPortalIdx + 1] ?? outPath.cum[outPortalIdx];
  const sRampIn = sPortalIn - RAMP_LEN;

  // surface track ways (incl. crossovers & storage siding), south of the Back Bay
  const surface = all.filter((r) => !r.tunnel && r.p.every((p) => p[1] > -200 && p[0] < 400));

  // crossing roads (cross streets + crosswalks) that interrupt the curbed reservation
  const crossings = [];
  const segInter = (p1, p2, p3, p4) => {
    const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
    if (Math.abs(d) < 1e-9) return false;
    const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
    const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  };
  const mainSurf = surface.filter((r) => r.name === 'Green Line (E)');
  for (const r of ctx.data.roads) {
    if (r.name === 'Huntington Avenue' || r.bridge || r.tunnel) continue;
    const isRoad = /^(primary|secondary|tertiary|residential|unclassified|service|living_street)/.test(r.t);
    const isCross = r.t === 'footway' && r.fw === 'crossing';
    if (!isRoad && !isCross) continue;
    let hit = false;
    for (const t of mainSurf) {
      for (let i = 1; i < t.p.length && !hit; i++) for (let j = 1; j < r.p.length && !hit; j++) if (segInter(t.p[i - 1], t.p[i], r.p[j - 1], r.p[j])) hit = true;
      if (hit) break;
    }
    if (!hit) continue;
    // keep only the part of the road near the tracks
    const hw = isCross ? 2.0 : Math.min(r.w, 11) / 2 + 0.5;
    crossings.push({ pts: r.p, hw, foot: isCross });
  }

  const net = { inPath, outPath, sPortalIn, sPortalOut, sRampIn, surface, crossings, inTun: inb.tun };
  // rail-top height everywhere on the surface network
  net.dipAt = (x, z) => {
    let d = 0;
    for (const c of crossings) {
      const dist = distPoly(x, z, c.pts);
      if (dist > c.hw + 9) continue;
      d = Math.max(d, 1 - smooth((dist - c.hw) / 9));
    }
    return d * DIP;
  };
  net.inCrossing = (x, z) => crossings.some((c) => distPoly(x, z, c.pts) < c.hw);
  net.rampDrop = (x, z) => {
    if (x < 20) return 0;
    const p = inPath.project(x, z);
    if (p.dist > 15) return 0;
    const t = (p.s - sRampIn) / RAMP_LEN;
    if (t <= 0) return 0;
    if (t >= 1) return PORTAL_DEPTH;
    return PORTAL_DEPTH * smooth(t) ** 0.85;
  };
  net.railY = (x, z) => RAIL - net.dipAt(x, z) - net.rampDrop(x, z);
  // a midline path (between the two main tracks) over the surface part
  const mid = [];
  for (let s = 0; s <= sPortalIn + 90; s += 4) {
    const a = inPath.at(s);
    const q = outPath.project(a.x, a.z);
    if (q.dist < 6.5 && s < sPortalIn + 5) {
      const b = outPath.at(q.s);
      mid.push([(a.x + b.x) / 2, (a.z + b.z) / 2]);
    } else mid.push([a.x + a.nx * 1.85, a.z + a.nz * 1.85]);
  }
  net.mid = new Path(mid);
  net.sPortalMid = net.mid.project(...inPath.off(sPortalIn, 1.85).slice()).s;
  net.sRampMid = net.mid.project(...inPath.off(sRampIn, 1.85).slice()).s;
  return net;
}

/** sleeper bed: sweep with ballast shoulders, UV u = along (m), v = across (m); texture T.trackbed. y = tie top. */
export function trackbed(pts, y, yFn = null, lift = 0) {
  const t = y + lift, b = y - 0.08 + lift;
  return sweep(pts, [[1.65, b], [1.3, t], [-1.3, t], [-1.65, b]], { yFn });
}

/** split polyline into runs where pred(x,z) is false (returns arrays of points) */
function runsOutside(pts, pred, step = 0.75) {
  const P = new Path(pts), runs = [];
  let cur = null;
  for (let s = 0; s <= P.length + 1e-6; s += step) {
    const a = P.at(Math.min(s, P.length));
    const inside = pred(a.x, a.z);
    if (!inside) { if (!cur) cur = [s, s]; cur[1] = Math.min(s, P.length); }
    else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  return runs.filter((r) => r[1] - r[0] > 0.5).map((r) => resample(P.sub(r[0], r[1]), 2));
}

export function buildTracks(G, net) {
  const { B, ctx } = G;
  const { inPath, sRampIn, sPortalIn } = net;
  const rampStartPt = inPath.at(sRampIn);
  // ramp region test (beyond ramp start, near the portal)
  const inRamp = (x, z) => {
    if (x < rampStartPt.x - 20) return false;
    const p = inPath.project(x, z);
    return p.s > sRampIn && p.dist < 14;
  };
  const tunnelPts = [];

  for (const r of net.surface) {
    const isMain = r.name === 'Green Line (E)' || r.service === 'siding';
    const pts = resample(r.p, 2);
    // ------------- reservation slab (ballast top + plain curb faces), interrupted at crossings and the ramp.
    // The road-side edge treatment (concrete wall + guard rail / low curb / grass verge + picket fence) is added by
    // buildEdges() once the platforms are known (greenline/edges.js).
    if (isMain) {
      const runs = runsOutside(pts, (x, z) => net.inCrossing(x, z) || inRamp(x, z));
      for (const run of runs) {
        B.add('curb', sweep(run, [[2.65, 0], [2.65, RT]]));
        B.add('curb', sweep(run, [[-2.65, RT], [-2.65, 0]]));
        B.add('ballast', strip(run, 2.65, -2.65, RT));
        G.resRuns.push(run);
      }
      // concrete crossing panels
      const P = new Path(pts);
      for (let s = 0; s < P.length; s += 0.75) {
        const a = P.at(s);
        if (!net.inCrossing(a.x, a.z) || inRamp(a.x, a.z)) continue;
        let e = s; while (e < P.length) { const b = P.at(e); if (!net.inCrossing(b.x, b.z)) break; e += 0.75; }
        const sub = P.sub(Math.max(0, s - 0.4), Math.min(P.length, e + 0.4));
        B.add('panel', strip(sub, 1.4, -1.4, 0.05));
        s = e;
      }
    }
    // ------------- rails + textured sleeper bed following dips / ramp (sleepers are painted: was 120k tris of boxes)
    const p4 = simplify(resample(r.p, 2), net.railY);
    const yFn = (s, i) => net.railY(p4[i][0], p4[i][1]) - RAIL;
    for (const side of [-0.7175, 0.7175]) {
      B.add('rail', sweep(p4, [[side + 0.04, RAIL - 0.13], [side + 0.04, RAIL], [side - 0.035, RAIL], [side - 0.035, RAIL - 0.13]], { yFn }));
    }
    B.add('trackbed', trackbed(p4, RAIL - 0.12, yFn, isMain ? 0 : 0.006));
    if (inRamp(pts[pts.length - 1][0], pts[pts.length - 1][1])) tunnelPts.push(pts);
  }

  buildPortal(G, net, inRamp);
  buildCatenary(G, net);
}

// ---------------------------------------------------------------- portal + ramp (trench) + tunnel mouth
function buildPortal(G, net, inRamp) {
  const { B, BT, ctx } = G;
  const { mid, sRampMid, sPortalMid } = net;
  const W = 4.6;                         // half width inside walls
  const sA = sRampMid - 2, sP = sPortalMid;
  const rampPts = resample(mid.sub(sA, sP), 2);
  const bedY = (x, z) => net.railY(x, z) - 0.17;
  const yFnBed = (s, i, pts) => bedY(pts[i][0], pts[i][1]);
  // trench floor (ballast) & walls
  const floorPts = rampPts;
  BT.add('ballast', worldUVs(sweep(floorPts, [[W, 0], [-W, 0]], { yFn: (s, i) => yFnBed(s, i, floorPts) })));
  // inner wall faces (from floor to parapet top), outer faces & tops
  const top = 1.15;
  const wallTop = (s) => RT + Math.min(top - RT, (s / 6) * (top - RT));
  const P0 = new Path(floorPts);
  const yIn = (s, i) => yFnBed(s, i, floorPts);
  // left wall (north) inner face: from parapet top down to floor -> profile ordered so faces point inward (to the right)
  BT.add('wall', wallSweep(floorPts, W, yIn, wallTop, true));
  BT.add('wall', wallSweep(floorPts, -W, yIn, wallTop, false));
  // parapet caps & outer faces (above ground)
  for (const sgn of [1, -1]) {
    const o0 = sgn * W, o1 = sgn * (W + 0.45);
    const capPts = floorPts;
    const ytop = (s) => wallTop(s);
    B.add('wall', sweepVar(capPts, [[o0, 'top'], [o1, 'top']], ytop, sgn < 0));
    B.add('wall', sweepVar(capPts, [[o1, 'top'], [o1, 0]], ytop, sgn < 0));
    // chain-link fence on parapet
    B.add('chain', sweepVar(capPts, [[sgn * (W + 0.22), 'top'], [sgn * (W + 0.22), 'top+1.6']], ytop, false));
    for (let s = 3; s < P0.length; s += 3) {
      const a = P0.at(s);
      const x = a.x + a.nx * sgn * (W + 0.22), z = a.z + a.nz * sgn * (W + 0.22);
      B.add('pole', cyl(0.035, 1.65, x, ytop(s), z, 6));
    }
    // collider along parapet
    const cp = offsetPts(floorPts, sgn * (W + 0.25));
    ctx.colliders.addPolyline(cp, -1, 3);
  }
  // end wall at the start of the ramp (low curb) handled by reservation; at the far end -> portal headwall
  const pe = mid.at(sP);
  const yaw = yawOf(pe.dx, pe.dz);
  const floorAtPortal = bedY(pe.x, pe.z);
  const openTop = floorAtPortal + 5.4;
  // headwall above the opening (from opening top to parapet), across full width
  const hw = new THREE.BoxGeometry(1.2, top + 0.9 - openTop, 2 * W + 1.4);
  hw.translate(0.6, (openTop + top + 0.9) / 2, 0); hw.rotateY(yaw); hw.translate(pe.x, 0, pe.z);
  BT.add('wall', hw);
  // coping/cornice on headwall
  const cop = new THREE.BoxGeometry(1.5, 0.25, 2 * W + 1.8);
  cop.translate(0.6, top + 0.9 + 0.12, 0); cop.rotateY(yaw); cop.translate(pe.x, 0, pe.z);
  B.add('curb', cop);
  // pilasters
  for (const sgn of [1, -1]) {
    const g = new THREE.BoxGeometry(1.6, top + 0.9 - floorAtPortal, 0.9);
    g.translate(0.4, (top + 0.9 + floorAtPortal) / 2, sgn * (W + 0.1)); g.rotateY(yaw); g.translate(pe.x, 0, pe.z);
    BT.add('wall', g);
  }
  // centre pier between the two track openings (MBTA portal style)
  {
    const g = new THREE.BoxGeometry(1.6, openTop - floorAtPortal, 0.5);
    g.translate(0.8, (openTop + floorAtPortal) / 2, 0); g.rotateY(yaw); g.translate(pe.x, 0, pe.z);
    BT.add('wall', g);
  }
  // tunnel interior: continue along the inbound/outbound tunnel tracks ~80 m
  const tun = [];
  for (let s = sP; s <= sP + 90; s += 3) tun.push(mid.sub(s, s + 0.01)[0]);
  const tunPts = resample(mid.sub(sP, Math.min(mid.length, sP + 85)), 3);
  const tf = floorAtPortal;
  BT.add('tunnel', sweep(tunPts, [[W, tf], [W, openTop], [-W, openTop], [-W, tf]].reverse().map(([o, y]) => [o, y])));
  BT.add('tunnel', worldUVs(sweep(tunPts, [[W, tf], [-W, tf]])));
  // end cap (black)
  const pend = mid.at(Math.min(mid.length, sP + 85));
  const endCap = new THREE.PlaneGeometry(2 * W, openTop - tf);
  endCap.rotateY(yawOf(pend.dx, pend.dz) - Math.PI / 2);
  endCap.translate(pend.x, (openTop + tf) / 2, pend.z);
  BT.add('black', endCap);
  // tunnel lights (small emissive)
  for (let s = sP + 10; s < sP + 80; s += 12) {
    for (const sgn of [1, -1]) {
      const a = mid.at(s);
      BT.add('lamp', box(0.6, 0.12, 0.12, a.x + a.nx * sgn * (W - 0.1), openTop - 0.8, a.z + a.nz * sgn * (W - 0.1), yawOf(a.dx, a.dz)));
    }
  }
  // ---- depth cap: hides the road/land surface over the open ramp (see ARCHITECTURE notes in greenline.js)
  const s0 = sA + 4;
  const capL = offsetPts(resample(mid.sub(s0, sP + 0.3), 2), W + 0.05);
  const capR = offsetPts(resample(mid.sub(s0, sP + 0.3), 2), -(W + 0.05));
  G.caps.push(capL.concat(capR.reverse()));
  // walkable: parapet tops are not walkable; floor not walkable (fenced)
}

// inner wall face sweep with variable floor/top heights; `left` => face points right (into trench)
function wallSweep(pts, o, yBot, yTop, left) {
  const N = new Path(pts);
  const pos = [], uv = [];
  let cum = 0;
  const off = offsetPts(pts, o);
  for (let i = 0; i < pts.length - 1; i++) {
    const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const a = off[i], b = off[i + 1];
    const ya0 = yBot(cum, i) - 0.05, yb0 = yBot(cum + L, i + 1) - 0.05;
    const ya1 = yTop(cum), yb1 = yTop(cum + L);
    const A = [a[0], ya0, a[1]], Bv = [b[0], yb0, b[1]], C = [b[0], yb1, b[1]], D = [a[0], ya1, a[1]];
    if (left) pos.push(...A, ...Bv, ...C, ...A, ...C, ...D); else pos.push(...A, ...C, ...Bv, ...A, ...D, ...C);
    uv.push(cum, ya0, cum + L, yb0, cum + L, yb1, cum, ya0, cum + L, yb1, cum, ya1);
    if (!left) { const u = uv.splice(uv.length - 12, 12); uv.push(u[0], u[1], u[4], u[5], u[2], u[3], u[6], u[7], u[10], u[11], u[8], u[9]); }
    cum += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// sweep where profile y can be 'top' / 'top+X' (relative to yTop(s)) or a number
function sweepVar(pts, profile, yTop, flip) {
  const off = profile.map(([o]) => offsetPts(pts, o));
  const Y = (k, s) => {
    const v = profile[k][1];
    if (typeof v === 'number') return v;
    if (v === 'top') return yTop(s);
    return yTop(s) + parseFloat(v.slice(4));
  };
  const pos = [], uv = [];
  let cum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const L = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    for (let k = 0; k < profile.length - 1; k++) {
      const A = [off[k][i][0], Y(k, cum), off[k][i][1]], Bv = [off[k][i + 1][0], Y(k, cum + L), off[k][i + 1][1]];
      const C = [off[k + 1][i + 1][0], Y(k + 1, cum + L), off[k + 1][i + 1][1]], D = [off[k + 1][i][0], Y(k + 1, cum), off[k + 1][i][1]];
      if (!flip) pos.push(...A, ...D, ...Bv, ...Bv, ...D, ...C); else pos.push(...A, ...Bv, ...D, ...Bv, ...C, ...D);
      const va = A[1], vb = D[1];
      if (!flip) uv.push(cum, va, cum, vb, cum + L, va, cum + L, va, cum, vb, cum + L, vb);
      else uv.push(cum, va, cum + L, va, cum, vb, cum + L, va, cum + L, vb, cum, vb);
    }
    cum += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- overhead catenary
function buildCatenary(G, net) {
  const { B, ctx } = G;
  const { mid, inPath, outPath } = net;
  const wire = [];
  const CW = 5.6;   // contact wire above rail top
  const MW = 6.5;   // messenger
  const poles = [];
  const sEnd = net.sPortalMid + 30;
  for (let s = 6; s < sEnd; s += 34) {
    const a = mid.at(s);
    if (net.inCrossing(a.x, a.z)) { s -= 26; continue; }
    poles.push(s);
  }
  const wirePts = { in: [], out: [] };
  for (const s of poles) {
    const a = mid.at(s);
    const yaw = yawOf(a.dx, a.dz);
    const drop = net.rampDrop(a.x, a.z);
    const ground = drop > 0 ? net.railY(a.x, a.z) - 0.17 : RT;
    const tracks = [];
    for (const [key, path] of [['in', inPath], ['out', outPath]]) {
      const q = path.project(a.x, a.z);
      if (q.dist > 6) continue;
      const p = path.at(q.s);
      tracks.push({ key, x: p.x, z: p.z, d: q.dist });
    }
    if (!tracks.length) continue;
    const ry = net.railY(a.x, a.z);
    const topY = ry + MW + 0.5;
    if (drop > 0.3) {
      // in the ramp: portal-style gantry spanning the trench (posts on parapets)
      for (const sgn of [1, -1]) {
        const x = a.x + a.nx * sgn * 4.85, z = a.z + a.nz * sgn * 4.85;
        B.add('pole', box(0.22, topY - 1.15, 0.22, x, 1.15 + (topY - 1.15) / 2, z, yaw));
      }
      B.add('pole', beam([a.x + a.nx * 4.85, topY, a.z + a.nz * 4.85], [a.x - a.nx * 4.85, topY, a.z - a.nz * 4.85], 0.18, 0.25));
    } else if (G.glb) {
      // Blender gl-catenary-pole (twin cantilevers modelled for tracks at +-1.85 m; scaled to the real half spacing)
      const half = tracks.reduce((a, t) => a + t.d, 0) / tracks.length;
      G.items.pole.push({ x: a.x, y: ground, z: a.z, ry: yaw, s: [1, 1, Math.max(0.8, Math.min(1.4, half / 1.85))] });
    } else {
      // centre pole with two cantilever arms (MBTA reservation style)
      B.add('pole', cyl(0.13, topY - ground + 0.3, a.x, ground, a.z, 10, 0.1));
      B.add('pole', cyl(0.24, 0.35, a.x, ground, a.z, 10, 0.22)); // base
      for (const t of tracks) {
        const dx = t.x - a.x, dz = t.z - a.z;
        const L = Math.hypot(dx, dz) || 1;
        const ex = a.x + (dx / L) * (L + 0.6), ez = a.z + (dz / L) * (L + 0.6);
        B.add('pole', beam([a.x, ry + MW + 0.15, a.z], [ex, ry + MW + 0.15, ez], 0.07, 0.07));
        B.add('pole', beam([a.x, ry + CW + 0.1, a.z], [t.x, ry + CW + 0.1, t.z], 0.05, 0.05));
        B.add('pole', beam([a.x, ry + CW + 0.1, a.z], [ex, ry + MW + 0.15, ez], 0.04, 0.04));
        // insulators
        B.add('insul', box(0.08, 0.25, 0.08, t.x, ry + CW + 0.25, t.z));
      }
    }
  }
  // wires follow each track from far west to portal (+into tunnel a bit)
  for (const path of [inPath, outPath]) {
    const isIn = path === inPath;
    const sp = isIn ? net.sPortalIn : net.sPortalOut;
    const s0 = isIn ? 0 : sp - 40, s1 = isIn ? sp + 40 : path.length;
    let prev = null;
    for (let s = s0; s <= s1; s += 8) {
      const a = path.at(s);
      const ry = net.railY(a.x, a.z);
      const cur = [a.x, ry + CW, a.z, ry + MW];
      if (prev) {
        wire.push(prev[0], prev[1], prev[2], cur[0], cur[1], cur[2]);
        wire.push(prev[0], prev[3], prev[2], cur[0], cur[3], cur[2]);
        wire.push(cur[0], cur[1], cur[2], cur[0], cur[3] - 0.25 * Math.sin((s / 34) * Math.PI) ** 2, cur[2]);
      }
      prev = cur;
    }
  }
  G.wires.push(...wire);
}
