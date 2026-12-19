// ISEC, ISEC pedestrian bridge, Northeastern EXP, Columbus & Renaissance garages, SquashBusters.
import * as THREE from 'three';
import { std, entrance, label, cleanPoly, offsetPoly, orient, nearestEdge } from './common.js';
import { clipHalf } from './kit.js';
import { signedArea, centroid } from '../../core/util.js';

const near = (P, x, z) => { let bi = 0, bd = Infinity; P.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bi = i; } }); return bi; };

export function buildISEC(K, ctx, byId, S) {
  if (!byId.has('w604056696') || !byId.has('w694280336')) return; // claimed by b/columbus/isec
  const main = byId.get('w604056696').p, part = byId.get('w694280336').p;
  // ---- atrium polygon = main minus lab block part
  const iA = near(main, 204, 253), iB = near(main, 160, 216);
  const outer = [];
  for (let i = iA; ; i = (i + 1) % main.length) { outer.push(main[i]); if (i === iB) break; }
  const jA = near(part, 160, 216), jB = near(part, 204, 253);
  const inner = [];
  for (let j = (jA + 1) % part.length; j !== jB; j = (j + 1) % part.length) inner.push(part[j]);
  const atrium = outer.concat(inner);
  let path = outer.slice();
  // path must run in the orientation of orient(): signedArea < 0
  if (signedArea(atrium) > 0) path.reverse();
  const AH = 26.4;
  K.facadeWalls(path, 0, AH, 'glassAtrium', { closed: false, bay: 2.6 });
  K.flat(atrium, AH, 'roofWhite');
  // slender white structural mullion fins tracing the curve
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) continue;
    K.fins(a, b, 0.4, AH - 0.2, { spacing: 2.6, depth: 0.35, thick: 0.12, key: 'finWhite', inset: 0.02 });
  }
  K.band(atrium, AH - 0.2, AH + 1.1, 'finWhite', 1.6);       // deep white roof fascia / overhang
  K.band(atrium, 0, 0.4, 'granite', 0.2);
  // interior hints visible through glass: a few slabs edges (white) inside the curve
  for (const y of [9.2, 13.8, 18.4]) {
    const slab = offsetPoly(cleanPoly(atrium), -7);
    K.walls(slab, y - 0.35, y, 'finWhite');
  }
  // ---- lab block with angled aluminum sun-shade fins
  const LH = 27.6;
  K.mass(part, 0, 4.6, 'glassDark', null, { bay: 2.4, floor: 4.6 });
  K.mass(part, 4.6, LH, 'isecLab', 'roof', { vBase: 4.6 });
  K.band(part, LH - 0.1, LH + 0.9, 'finWhite', 0.25);
  K.band(part, 4.4, 4.9, 'finWhite', 0.6);
  // fins on the outer lab faces (part indices jB .. jA)
  const po = part.slice();
  const ccw = signedArea(po) > 0;
  let finIdx = 0;
  for (let j = jB; j !== jA; j = (j + 1) % po.length) {
    let a = po[j], b = po[(j + 1) % po.length];
    if (ccw) [a, b] = [b, a];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 4) continue;
    const seed = finIdx++;
    K.fins(a, b, 4.9, LH - 0.2, { spacing: 1.25, depth: 0.85, thick: 0.07, key: 'finAlu', inset: 0.05, twistFn: (i) => 0.55 * Math.sin(i * 0.42 + seed) + 0.25 * Math.sin(i * 1.3) });
  }
  // rooftop: big louvered mechanical penthouse + stacks
  const pent = offsetPoly(cleanPoly(part), -5.5);
  K.walls(pent, LH, LH + 4.2, 'louver', { uvScale: 1 });
  K.flat(pent, LH + 4.2, 'roof');
  const pc = centroid(pent);
  for (let k = 0; k < 4; k++) K.cyl(0.45, 0.45, 3.5, pc[0] - 6 + k * 4, LH + 4.2, pc[1] + 2, 10, 'mechLight');
  ctx.colliders.addPolygon(main, 0, LH + 4);
  // ---- entrances & signage
  entrance(K, atrium, 160, 236, { w: 8, d: 3.5, y: 4.2, key: 'finWhite' });
  entrance(K, part, 226, 262, { w: 7, d: 3, y: 4.2, key: 'finWhite' });
  const eN = nearestEdge(cleanPoly(part), 182, 199);
  S.onWall('INTERDISCIPLINARY SCIENCE', eN, 22.6, 0.85, 'letters', { off: 1.0 });
  S.onWall('AND ENGINEERING COMPLEX', eN, 21.5, 0.85, 'letters', { off: 1.0 });
  const eS = nearestEdge(cleanPoly(part), 226, 260);
  S.onWall('Northeastern University', eS, 6.0, 0.9, 'letters', { off: 1.0 });
  // monument sign by the bridge landing
  K.box(4.6, 1.2, 0.6, 166, 0, 230, -0.7, 'granite');
  S.add('ISEC', { x: 166 + Math.sin(-0.7 + Math.PI / 2) * 0, y: 0.75, z: 230, rotY: -0.7 + Math.PI, h: 0.55, style: 'lettersDark' });
  label(ctx, { name: 'Interdisciplinary Science & Engineering Complex (ISEC)', osmName: 'Interdisciplinary Science & Engineering Complex', zh: '跨学科科学与工程大楼', poly: main, teleport: { x: 150, z: 255, yaw: (150 * Math.PI) / 180 } });
}

/** ISEC pedestrian bridge (2023) over the Orange Line & commuter rail, from Egan/Snell to ISEC/EXP. */
export function buildBridge(K, ctx, S) {
  const road = ctx.data.roads.find((r) => r.name === 'ISEC Pedestrian Bridge');
  if (!road) return;
  const P = road.p.map((p) => [p[0], p[1]]);
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = cum[cum.length - 1];
  const iTurn = near(P, 122, 250);
  const sTurn = cum[iTurn];
  const DECK = 7.6;
  const H = (s) => (s <= sTurn + 2 ? DECK : Math.max(0.15, DECK - ((s - sTurn - 2) / (total - sTurn - 2.5)) * (DECK - 0.15)));
  const W = 4.4;
  // swept deck: top surface, sides, underside girder
  const pos = [], nrm = [], uv = [];
  const pushQuad = (a, b, c, d, n) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) nrm.push(...n); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); };
  const L = [], Rt = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l;
    L.push([P[i][0] + nx * W / 2, P[i][1] + nz * W / 2]); Rt.push([P[i][0] - nx * W / 2, P[i][1] - nz * W / 2]);
  }
  const girder = [], railL = [], railR = [];
  for (let i = 1; i < P.length; i++) {
    const y0 = H(cum[i - 1]), y1 = H(cum[i]);
    const l0 = L[i - 1], l1 = L[i], r0 = Rt[i - 1], r1 = Rt[i];
    // top (two winding options, render double by also adding reverse)
    pos.push(l0[0], y0, l0[1], r0[0], y0, r0[1], r1[0], y1, r1[1], l0[0], y0, l0[1], r1[0], y1, r1[1], l1[0], y1, l1[1]);
    for (let k = 0; k < 6; k++) nrm.push(0, 1, 0);
    uv.push(0, cum[i - 1], W, cum[i - 1], W, cum[i], 0, cum[i - 1], W, cum[i], 0, cum[i]);
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  top.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // fix winding so it faces up
  {
    const p = top.attributes.position;
    for (let t = 0; t < p.count; t += 3) {
      const ax = p.getX(t), az = p.getZ(t), bx = p.getX(t + 1), bz = p.getZ(t + 1), cx = p.getX(t + 2), cz = p.getZ(t + 2);
      const cr = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      if (cr > 0) { // swap b,c
        const tmp = [p.getX(t + 1), p.getY(t + 1), p.getZ(t + 1)];
        p.setXYZ(t + 1, p.getX(t + 2), p.getY(t + 2), p.getZ(t + 2)); p.setXYZ(t + 2, ...tmp);
      }
    }
  }
  K.add('bridgeDeck', top);
  // sides & underside: vertical skins along both edges (girder fascia) + bottom
  const side = (E, y0f, y1f, key) => {
    const ps = [], ns = [], us = [];
    for (let i = 1; i < P.length; i++) {
      const a = E[i - 1], b = E[i];
      const ya = H(cum[i - 1]), yb = H(cum[i]);
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      ps.push(a[0], ya + y0f, a[1], b[0], yb + y0f, b[1], b[0], yb + y1f, b[1], a[0], ya + y0f, a[1], b[0], yb + y1f, b[1], a[0], ya + y1f, a[1]);
      for (let k = 0; k < 6; k++) ns.push(dz / l, 0, -dx / l);
      us.push(cum[i - 1], y0f, cum[i], y0f, cum[i], y1f, cum[i - 1], y0f, cum[i], y1f, cum[i - 1], y1f);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2));
    K.add(key, g);
    return g;
  };
  // girder fascia: from deck - 1.1 to deck + 0.15 on both edges (material double sided)
  side(L, -1.1, 0.15, 'bridgeSteel'); side(Rt, -1.1, 0.15, 'bridgeSteel');
  // glass guard (lower ramp) and tall perforated screens over the tracks
  side(L, 0.15, 1.15, 'glassRail'); side(Rt, 0.15, 1.15, 'glassRail');
  // underside
  {
    const ps = [], ns = [], us = [];
    for (let i = 1; i < P.length; i++) {
      const ya = H(cum[i - 1]) - 1.1, yb = H(cum[i]) - 1.1;
      const l0 = L[i - 1], l1 = L[i], r0 = Rt[i - 1], r1 = Rt[i];
      ps.push(l0[0], ya, l0[1], r1[0], yb, r1[1], r0[0], ya, r0[1], l0[0], ya, l0[1], l1[0], yb, l1[1], r1[0], yb, r1[1]);
      for (let k = 0; k < 6; k++) ns.push(0, -1, 0);
      us.push(0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2));
    K.add('bridgeSteel', g);
  }
  // handrails, posts, track screens
  const sampleAt = (s) => {
    let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
    return { i, t, x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, dx: P[i][0] - P[i - 1][0], dz: P[i][1] - P[i - 1][1] };
  };
  for (let s = 0; s <= total; s += 2.0) {
    const q = sampleAt(s); const l = Math.hypot(q.dx, q.dz) || 1; const nx = -q.dz / l, nz = q.dx / l;
    const y = H(s);
    const overTracks = s > 36 && s < 75;
    for (const sd of [-1, 1]) {
      const px = q.x + nx * sd * (W / 2 - 0.05), pz = q.z + nz * sd * (W / 2 - 0.05);
      K.box(0.08, overTracks ? 2.6 : 1.15, 0.08, px, y, pz, 0, 'bridgeSteel');
    }
  }
  // top handrail tubes as swept thin boxes
  const handrail = (E, yoff) => {
    for (let i = 1; i < P.length; i++) {
      const a = E[i - 1], b = E[i], ya = H(cum[i - 1]) + yoff, yb = H(cum[i]) + yoff;
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      if (l < 0.01) continue;
      const g = new THREE.BoxGeometry(l + 0.05, 0.07, 0.1);
      g.rotateZ(Math.atan2(yb - ya, l));
      g.rotateY(Math.atan2(-dz, dx));
      g.translate((a[0] + b[0]) / 2, (ya + yb) / 2, (a[1] + b[1]) / 2);
      K.add('bridgeSteel', g);
    }
  };
  handrail(L, 1.15); handrail(Rt, 1.15);
  // perforated screens over the tracks (electrified catenary protection)
  {
    const s0 = 34, s1 = 77;
    const scr = (E) => {
      const ps = [], ns = [], us = [];
      for (let i = 1; i < P.length; i++) {
        if (cum[i] < s0 || cum[i - 1] > s1) continue;
        const a = E[i - 1], b = E[i], ya = H(cum[i - 1]), yb = H(cum[i]);
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        ps.push(a[0], ya + 1.15, a[1], b[0], yb + 1.15, b[1], b[0], yb + 2.6, b[1], a[0], ya + 1.15, a[1], b[0], yb + 2.6, b[1], a[0], ya + 2.6, a[1]);
        for (let k = 0; k < 6; k++) ns.push(dz / l, 0, -dx / l);
        us.push(cum[i - 1] / 2, 0, cum[i] / 2, 0, cum[i] / 2, 0.75, cum[i - 1] / 2, 0, cum[i] / 2, 0.75, cum[i - 1] / 2, 0.75);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2));
      K.add('meshScreen', g);
    };
    scr(L); scr(Rt);
    // light canopy arches over the span
    for (let s = s0; s <= s1; s += 4.3) {
      const q = sampleAt(s); const l = Math.hypot(q.dx, q.dz) || 1; const nx = -q.dz / l, nz = q.dx / l;
      const y = H(s);
      const g = new THREE.BoxGeometry(W + 0.1, 0.12, 0.12);
      g.rotateY(Math.atan2(-nz, nx));
      g.translate(q.x, y + 2.62, q.z);
      K.add('bridgeSteel', g);
    }
  }
  // piers (avoid the tracks at s ≈ 40–70)
  for (const s of [10, 26, 80, 92, 104, 116, 126]) {
    if (s > total - 4) continue;
    const q = sampleAt(s); const y = H(s) - 1.1;
    if (y < 0.5) continue;
    K.cyl(0.38, 0.45, y, q.x, 0, q.z, 12, 'bridgeSteel');
    K.box(W * 0.8, 0.5, 1.0, q.x, y - 0.5, q.z, Math.atan2(-q.dz, q.dx), 'bridgeSteel');
    ctx.colliders.addCircle(q.x, q.z, 0.5, 0, y);
  }
  // north stair from Egan side + elevator tower
  const st = ctx.data.roads.find((r) => r.t === 'steps' && r.p.length && Math.hypot(r.p[r.p.length - 1][0] - P[0][0], r.p[r.p.length - 1][1] - P[0][1]) < 2);
  const stairPts = st ? st.p : [[65, 176], [67, 185], [69, 193]];
  const sa = stairPts[0], sb = stairPts[stairPts.length - 1];
  const sdx = sb[0] - sa[0], sdz = sb[1] - sa[1], sl = Math.hypot(sdx, sdz);
  const N = 24, ang = Math.atan2(-sdz, sdx);
  for (let k = 0; k < N; k++) {
    const t0 = k / N, t1 = (k + 1) / N, y = ((k + 1) / N) * DECK;
    const cx = sa[0] + sdx * (t0 + t1) / 2, cz = sa[1] + sdz * (t0 + t1) / 2;
    const g = new THREE.BoxGeometry(sl / N + 0.02, 0.22, 3.2);
    g.rotateY(ang); g.translate(cx, y - 0.11, cz);
    K.add('bridgeDeck', g);
  }
  // stair stringers
  for (const sd of [-1, 1]) {
    const nx = -sdz / sl, nz = sdx / sl;
    const g = new THREE.BoxGeometry(sl, 0.5, 0.15);
    g.rotateZ(Math.atan2(DECK, sl)); g.rotateY(ang);
    g.translate((sa[0] + sb[0]) / 2 + nx * sd * 1.68, DECK / 2, (sa[1] + sb[1]) / 2 + nz * sd * 1.68);
    K.add('bridgeSteel', g);
    const r = new THREE.BoxGeometry(sl, 1.0, 0.04);
    r.rotateZ(Math.atan2(DECK, sl)); r.rotateY(ang);
    r.translate((sa[0] + sb[0]) / 2 + nx * sd * 1.68, DECK / 2 + 0.75, (sa[1] + sb[1]) / 2 + nz * sd * 1.68);
    K.add('glassRail', r);
    ctx.colliders.addPolyline([[sa[0] + nx * sd * 1.68, sa[1] + nz * sd * 1.68], [sb[0] + nx * sd * 1.68, sb[1] + nz * sd * 1.68]], 0, DECK + 1.2);
  }
  const stairPoly = (() => { const nx = -sdz / sl, nz = sdx / sl; return [[sa[0] + nx * 1.6, sa[1] + nz * 1.6], [sb[0] + nx * 1.6, sb[1] + nz * 1.6], [sb[0] - nx * 1.6, sb[1] - nz * 1.6], [sa[0] - nx * 1.6, sa[1] - nz * 1.6]]; })();
  ctx.walkable.addFn(stairPoly, (x, z) => { const t = Math.max(0, Math.min(1, ((x - sa[0]) * sdx + (z - sa[1]) * sdz) / (sl * sl))); return Math.ceil(t * N) / N * DECK; });
  // elevator tower beside the stair top
  {
    const nx = -sdz / sl, nz = sdx / sl;
    const ex = sb[0] + nx * 4.6 - sdx / sl * 2, ez = sb[1] + nz * 4.6 - sdz / sl * 2;
    const sq = [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]].map(([u, v]) => [ex + u * Math.cos(ang) + v * Math.sin(ang), ez - u * Math.sin(ang) + v * Math.cos(ang)]);
    K.mass(sq, 0, DECK + 3.4, 'glassDark', 'roof', { bay: 1.9, floor: 3.4 });
    K.band(sq, DECK + 3.3, DECK + 3.8, 'bridgeSteel', 0.4);
    ctx.colliders.addPolygon(sq, 0, DECK + 3.8);
    S.add('ISEC Bridge', { x: ex + Math.sin(ang + Math.PI) * 0, y: DECK + 2.2, z: ez, rotY: ang - Math.PI / 2, h: 0.45, style: 'red' });
  }
  // walkable deck + railing colliders per segment
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], s0 = cum[i - 1], s1 = cum[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const nx = -dz / l, nz = dx / l, w = W / 2, ex = dx / l * 0.3, ez = dz / l * 0.3;
    const quad = [[a[0] + nx * w - ex, a[1] + nz * w - ez], [b[0] + nx * w + ex, b[1] + nz * w + ez], [b[0] - nx * w + ex, b[1] - nz * w + ez], [a[0] - nx * w - ex, a[1] - nz * w - ez]];
    ctx.walkable.addFn(quad, (x, z) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))); return H(s0 + (s1 - s0) * t); });
    const ylo = Math.min(H(s0), H(s1)), yhi = Math.max(H(s0), H(s1));
    if (yhi > 0.6) {
      ctx.colliders.addPolyline([L[i - 1], L[i]], ylo + 0.3, yhi + 1.15);
      ctx.colliders.addPolyline([Rt[i - 1], Rt[i]], ylo + 0.3, yhi + 1.15);
    }
  }
  label(ctx, { name: 'ISEC Pedestrian Bridge', zh: 'ISEC 人行天桥', x: 100, z: 232, kind: 'landmark', priority: 2, teleport: { x: P[3][0], z: P[3][1], y: DECK, yaw: (150 * Math.PI) / 180 } });
}

export function buildEXP(K, ctx, byId, S) {
  const b = byId.get('w997766227');
  if (!b) return; // claimed by b/columbus/exp
  const fp = cleanPoly(b.p, 0.6);
  const G = 5.6, PODIUM = 14.2, TOP = 52.9, ROOF2 = 44.3;
  K.mass(fp, 0, G, 'lobbyWhite', null, { floor: G, bay: 3 });
  K.band(fp, G - 0.1, G + 0.5, 'finWhite', 0.9);   // porch soffit / canopy line
  K.mass(fp, G + 0.5, PODIUM, 'glassEXP', 'roofWhite', { vBase: G + 0.5 });
  K.band(fp, PODIUM - 0.2, PODIUM + 1.0, 'finWhite', 0.15);
  const tower = cleanPoly(offsetPoly(fp, -2.2), 0.6);
  // terrace railing on podium roof
  K.walls(offsetPoly(fp, -0.3), PODIUM + 1.0, PODIUM + 2.1, 'glassRail');
  // upper floors step back from the NW (track side) corner
  const cut = (p) => clipHalf(p, -1, -1, -398); // keep x + z >= 398
  const upper = cleanPoly(cut(tower), 0.4);
  K.mass(tower, PODIUM, ROOF2, 'glassEXP', 'roofGreen', { vBase: G + 0.5 });
  K.mass(upper, ROOF2, TOP, 'glassEXP', 'roof', { vBase: G + 0.5 });
  K.band(tower, ROOF2 - 0.2, ROOF2 + 0.9, 'finWhite', 0.15);
  K.band(upper, TOP - 0.2, TOP + 1.2, 'finWhite', 0.2);
  const terr = clipHalf(tower, 1, 1, 398);
  if (terr.length > 2) K.walls(offsetPoly(cleanPoly(terr, 0.4), -0.3), ROOF2 + 0.9, ROOF2 + 2.0, 'glassRail');
  // white vertical fins on long tower faces (EXP's vertical rhythm)
  const tp = orient(upper);
  for (let i = 0; i < tp.length; i++) {
    const a = tp[i], c = tp[(i + 1) % tp.length];
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 12) continue;
    K.fins(a, c, PODIUM + 1.0, TOP - 0.2, { spacing: 3.0, depth: 0.55, thick: 0.12, key: 'finWhite', inset: 0.02 });
  }
  // mechanical penthouse with louver screen
  const pent = offsetPoly(cleanPoly(upper, 1), -6);
  K.walls(pent, TOP + 1.2, TOP + 5.2, 'louver');
  K.flat(pent, TOP + 5.2, 'roof');
  ctx.colliders.addPolygon(b.p, 0, TOP + 1);
  // entrance porches
  entrance(K, fp, 160, 318, { w: 10, d: 4, y: 5.0, key: 'finWhite', glass: false });
  entrance(K, fp, 120, 270, { w: 10, d: 4, y: 5.0, key: 'finWhite', glass: false });
  const eS = nearestEdge(fp, 150, 330);
  S.onWall('EXP', eS, TOP - 3.5, 3.6, 'letters', { off: 0.7 });
  S.onWall('Northeastern University', eS, 7.0, 0.8, 'letters', { off: 1.0 });
  const eN = nearestEdge(tower, 118, 266);
  S.onWall('EXP', eN, TOP - 3.5, 3.6, 'letters', { off: 0.7 });
  label(ctx, { name: 'Northeastern EXP', zh: '东北大学 EXP 科研大楼', poly: b.p, teleport: { x: 172, z: 352, yaw: (35 * Math.PI) / 180 } });
}

export function buildGarages(K, ctx, byId, S) {
  // Columbus Parking Garage (precast + brick piers, open decks), stair towers
  try {
    const b = byId.get('w29554852');
    std(K, ctx, b.p, { h: 25.9, facade: 'garageTan', floor: 3.1, bay: 5.4, parapet: { h: 1.1, key: 'concrete', cap: 'concreteLight' }, mech: false, roof: 'concrete' });
    for (const [x, z] of [[246, 238], [243, 123], [186, 185]]) {
      const e = nearestEdge(cleanPoly(b.p), x, z);
      const ang = Math.atan2(-e.tz, e.tx);
      const cx = e.px - e.nx * 2.6, cz = e.pz - e.nz * 2.6;
      const sq = [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]].map(([u, v]) => [cx + u * Math.cos(ang) + v * Math.sin(ang), cz - u * Math.sin(ang) + v * Math.cos(ang)]);
      const sqo = offsetPoly(sq, 0.35);
      K.mass(sqo, 0, 30.2, 'glassDark', 'roof', { bay: 2.8, floor: 3.1 });
      K.band(sqo, 29.9, 30.6, 'concrete', 0.2);
    }
    const eW = nearestEdge(cleanPoly(b.p), 200, 205);
    S.onWall('COLUMBUS PARKING GARAGE', eW, 3.3, 0.9, 'parking', { off: 0.12 });
    const eE = nearestEdge(cleanPoly(b.p), 268, 222);
    S.onWall('P', eE, 22, 2.2, 'parking', { off: 0.12 });
    S.onWall('Northeastern University Parking', eE, 3.3, 0.8, 'white', { off: 0.12 });
    label(ctx, { name: 'Columbus Parking Garage', zh: '哥伦布停车场', poly: b.p, teleport: { x: 280, z: 240, yaw: (60 * Math.PI) / 180 }, priority: 1 });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Renaissance Parking Garage: retail base on Columbus Ave
  try {
    const b = byId.get('w301680529');
    std(K, ctx, b.p, { h: 36.4, facade: 'garageBrick', floor: 3.13, bay: 5.4, base: { h: 5.0, facade: 'storefront', belt: 'concreteLight' }, parapet: { h: 1.1, key: 'brickPlain', cap: 'concreteLight' }, mech: false, roof: 'concrete', cornice: { key: 'concreteLight', out: 0.3, h: 0.6 } });
    const eS = nearestEdge(cleanPoly(b.p), 90, 395);
    S.onWall('RENAISSANCE PARKING GARAGE', eS, 6.4, 0.9, 'parking', { off: 0.1 });
    S.onWall('P', eS, 30, 2.4, 'parking', { off: 0.1, along: 12 });
    label(ctx, { name: 'Renaissance Parking Garage', osmName: 'Rennaissance Parking Garage', zh: '文艺复兴停车场', poly: b.p, teleport: { x: 112, z: 410, yaw: (45 * Math.PI) / 180 }, priority: 1 });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Badger & Rosen SquashBusters Center
  try {
    const b = byId.get('w181014014');
    const r = std(K, ctx, b.p, { h: 15.6, facade: 'metalPanel', floor: 3.8, bay: 3, base: { h: 4.2, facade: 'storefront', belt: 'neuRed', beltOut: 0.25 }, parapet: { h: 0.9, key: 'mech', cap: 'trimDark' }, mech: { count: 3 } });
    const e = nearestEdge(r.poly, 290, 205);
    S.onWall('SquashBusters', e, 10.5, 1.4, 'red', { off: 0.1 });
    S.onWall('Badger & Rosen SquashBusters Center', e, 4.9, 0.55, 'letters', { off: 0.3 });
    label(ctx, { name: 'Badger & Rosen SquashBusters Center', zh: '壁球中心', poly: b.p, teleport: { x: 296, z: 200, yaw: (80 * Math.PI) / 180 }, priority: 1 });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
}
