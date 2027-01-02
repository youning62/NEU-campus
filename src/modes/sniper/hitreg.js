// 狙击对局 Sniper Duel — hit registration and line of sight.
//
// World: the campus colliders around the arena (ctx.colliders.query: vertical wall segments with a y range, the
// same data the walking player collides with) + the mode's own cover boxes + the ground. A ray test is a 2D
// segment intersection plus a height check per wall: a few hundred tests per shot, microseconds.
// Characters: a sphere for the head (separate hitbox, x2.5) and capsules for torso and limbs, rebuilt from the
// character's joints at the time of the shot.
import * as THREE from 'three';
import { DIM } from './characters.js';
import { pointInPoly as pipUtil, LEAKFIX } from '../../core/util.js';

export const PART_MUL = { head: 2.5, torso: 1, upperArm: 0.65, foreArm: 0.55, thigh: 0.75, shin: 0.6 };
export const PART_ZH = { head: '头 head', torso: '躯干 body', upperArm: '手臂 arm', foreArm: '手臂 arm', thigh: '腿 leg', shin: '腿 leg' };

function pointInPoly(x, z, poly) {
  if (LEAKFIX) return pipUtil(x, z, poly); // perf pass: the same test without the per-edge destructuring allocations (?leakfix=0 / ?perfpass=0: this loop)
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Arena world: occlusion rays, movement collision (campus + cover), bounds, ground. */
export function createWorld(ctx, arena, coverBoxes) {
  const bx = arena.bounds.map((p) => p[0]), bz = arena.bounds.map((p) => p[1]);
  const M = 90;
  const box = { minX: Math.min(...bx) - M, maxX: Math.max(...bx) + M, minZ: Math.min(...bz) - M, maxZ: Math.max(...bz) + M };
  const campus = ctx.colliders.query ? ctx.colliders.query(box.minX, box.minZ, box.maxX, box.maxZ) : [];
  // cover: 4 vertical walls per box (+ the box top as walkable)
  const local = [];
  const tops = [];
  for (const c of coverBoxes) {
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), hw = c.w / 2 + 0.02, hd = c.d / 2 + 0.02;
    const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [c.x + u * cs + v * sn, c.z - u * sn + v * cs]);
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; local.push({ x1: a[0], z1: a[1], x2: b[0], z2: b[1], y0: c.y0 - 0.5, y1: c.y0 + c.h }); }
    tops.push({ poly: pts, y: c.y0 + c.h });
  }
  const segs = campus.concat(local);
  const _o = new THREE.Vector3();
  const dyn = { boxes: new Map(), id: 1, segs: [], tops: [] }; // [airdrop] runtime boxes (cover boards), see addBox()

  function groundAt(x, z, maxY = Infinity) {
    let g = ctx.walkable.heightAt(x, z, maxY);
    for (let i = 0; i < tops.length; i++) { const t = tops[i]; if (t.y <= maxY && t.y > g && pointInPoly(x, z, t.poly)) g = t.y; } // (perf pass: indexed; ragdolls call this thousands of times a second)
    for (const t of dyn.tops) if (t.y <= maxY && t.y > g && pointInPoly(x, z, t.poly)) g = t.y; // [airdrop]
    return g;
  }
  // uniform grid over the arena box (4 m cells) walked with a 2D DDA: a ray only tests the segments in cells it crosses
  const CELL = 4, GX = Math.ceil((box.maxX - box.minX) / CELL), GZ = Math.ceil((box.maxZ - box.minZ) / CELL);
  const cells = new Array(GX * GZ);
  const cellOf = (v, min, n) => Math.min(n - 1, Math.max(0, Math.floor((v - min) / CELL)));
  segs.forEach((s, i) => {
    // conservative: every cell of the segment's bbox (segments are short; cheap)
    const x0 = cellOf(Math.min(s.x1, s.x2), box.minX, GX), x1 = cellOf(Math.max(s.x1, s.x2), box.minX, GX);
    const z0 = cellOf(Math.min(s.z1, s.z2), box.minZ, GZ), z1 = cellOf(Math.max(s.z1, s.z2), box.minZ, GZ);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) (cells[z * GX + x] ||= []).push(i);
  });
  const stamp = new Uint32Array(segs.length);
  let ray = 0;
  const stats = { rays: 0, tests: 0 };

  function testSeg(s, o, dx, dz, dy, best) {
    const ex = s.x2 - s.x1, ez = s.z2 - s.z1;
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) return best;
    const fx = s.x1 - o.x, fz = s.z1 - o.z;
    const t = (fx * ez - fz * ex) / den;
    if (t <= 1e-4 || t >= best) return best;
    const u = (fx * dz - fz * dx) / den;
    if (u < 0 || u > 1) return best;
    const y = o.y + dy * t;
    if (y < s.y0 || y > s.y1) return best;
    return t;
  }
  /** nearest world hit along o + d t (d normalised), t in (0, maxT]. Returns t or Infinity. */
  function rayWorld(o, d, maxT = 400) {
    let best = maxT + 1e-3;
    const dx = d.x, dz = d.z, h = Math.hypot(dx, dz);
    stats.rays++;
    if (++ray === 0xffffffff) { stamp.fill(0); ray = 1; }
    if (h > 1e-6) {
      // clip the ray's 2D extent to the grid box; outside it there are no segments
      let t0 = 0, t1 = best;
      for (const [p, v, lo, hi] of [[o.x, dx, box.minX, box.maxX], [o.z, dz, box.minZ, box.maxZ]]) {
        if (Math.abs(v) < 1e-12) { if (p < lo || p > hi) t1 = -1; continue; }
        let a = (lo - p) / v, b = (hi - p) / v; if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      }
      if (t0 <= t1) {
        const sx = o.x + dx * t0, sz = o.z + dz * t0;
        let cx = cellOf(sx, box.minX, GX), cz = cellOf(sz, box.minZ, GZ);
        const stepX = dx > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
        const tdx = Math.abs(dx) > 1e-12 ? CELL / Math.abs(dx) : Infinity, tdz = Math.abs(dz) > 1e-12 ? CELL / Math.abs(dz) : Infinity;
        let tmx = Math.abs(dx) > 1e-12 ? t0 + ((box.minX + (cx + (dx > 0 ? 1 : 0)) * CELL) - sx) / dx : Infinity;
        let tmz = Math.abs(dz) > 1e-12 ? t0 + ((box.minZ + (cz + (dz > 0 ? 1 : 0)) * CELL) - sz) / dz : Infinity;
        let tc = t0;
        while (cx >= 0 && cx < GX && cz >= 0 && cz < GZ && tc <= best && tc <= t1) {
          const list = cells[cz * GX + cx];
          if (list) for (let k = 0; k < list.length; k++) {
            const i = list[k]; if (stamp[i] === ray) continue; stamp[i] = ray; stats.tests++;
            best = testSeg(segs[i], o, dx, dz, d.y, best);
          }
          if (tmx < tmz) { tc = tmx; tmx += tdx; cx += stepX; } else { tc = tmz; tmz += tdz; cz += stepZ; }
        }
      }
      for (const s of dyn.segs) { stats.tests++; best = testSeg(s, o, dx, dz, d.y, best); } // [airdrop] runtime boxes: a handful, brute force
    }
    // ground: the local ground height near the end point (flat quad: one plane is exact enough)
    if (d.y < -1e-4) {
      const g = groundAt(o.x, o.z, o.y + 0.3);
      const t = (g - o.y) / d.y;
      if (t > 0 && t < best) {
        // refine once at the hit point (handles low cover tops / kerbs)
        const g2 = groundAt(o.x + dx * t, o.z + dz * t, o.y);
        const t2 = (g2 - o.y) / d.y;
        if (t2 > 0 && t2 < best) best = t2;
      }
    }
    return best > maxT ? Infinity : best;
  }
  const _d = new THREE.Vector3();
  function los(a, b) {
    _d.subVectors(b, a); const L = _d.length(); if (L < 1e-4) return true;
    _d.multiplyScalar(1 / L);
    return rayWorld(a, _d, L - 0.05) === Infinity;
  }
  const LOCAL = [local, dyn.segs]; // [airdrop] cover + runtime boxes
  function resolveLocal(pos, radius, h) {
    for (let it = 0; it < 2; it++) for (const list of LOCAL) for (const s of list) { // [airdrop] was: for (const s of local)
      if (pos.y + h < s.y0 || pos.y + 0.3 > s.y1) continue;
      const ex = s.x2 - s.x1, ez = s.z2 - s.z1, L2 = ex * ex + ez * ez || 1e-9;
      let t = ((pos.x - s.x1) * ex + (pos.z - s.z1) * ez) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = s.x1 + ex * t, qz = s.z1 + ez * t, ddx = pos.x - qx, ddz = pos.z - qz, d2 = ddx * ddx + ddz * ddz;
      if (d2 < radius * radius) { const d = Math.sqrt(d2) || 1e-6; pos.x += (ddx / d) * (radius - d); pos.z += (ddz / d) * (radius - d); }
    }
  }
  /** keep inside the arena polygon: returns true when it had to push */
  function bound(pos, margin = 0.4) {
    const B = arena.bounds;
    if (pointInPoly(pos.x, pos.z, B)) {
      // soft margin from the edges
      let pushed = false;
      for (let i = 0; i < B.length; i++) {
        const a = B[i], b = B[(i + 1) % B.length];
        const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
        const nx = -ez / L, nz = ex / L; // inward normal if polygon is CCW in x/z (checked below)
        const dist = (pos.x - a[0]) * nx * winding + (pos.z - a[1]) * nz * winding;
        if (dist < margin) { pos.x += nx * winding * (margin - dist); pos.z += nz * winding * (margin - dist); pushed = true; }
      }
      return pushed;
    }
    // outside: back to the nearest point on the boundary (+ margin)
    let best = Infinity, bxp = 0, bzp = 0;
    for (let i = 0; i < B.length; i++) {
      const a = B[i], b = B[(i + 1) % B.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez;
      let t = ((pos.x - a[0]) * ex + (pos.z - a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t));
      const qx = a[0] + ex * t, qz = a[1] + ez * t, d = Math.hypot(pos.x - qx, pos.z - qz);
      if (d < best) { best = d; bxp = qx; bzp = qz; }
    }
    const cx = arena.center.x - bxp, cz = arena.center.z - bzp, cl = Math.hypot(cx, cz) || 1;
    pos.x = bxp + (cx / cl) * margin; pos.z = bzp + (cz / cl) * margin;
    return true;
  }
  // polygon winding (signed area) so the inward normal is right whichever order the data file uses
  let area = 0; for (let i = 0; i < arena.bounds.length; i++) { const a = arena.bounds[i], b = arena.bounds[(i + 1) % arena.bounds.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const winding = area > 0 ? 1 : -1;
  function resolve(pos, radius = 0.35, h = 1.8) {
    ctx.colliders.resolve(pos, radius, h);
    resolveLocal(pos, radius, h);
    return bound(pos);
  }
  // [airdrop] runtime boxes { x, z, y0, w, d, h, yaw } (same layout as the cover boxes): they block movement, shots,
  // line of sight and ragdolls like the cover, and their tops are walkable. addBox -> id, removeBox(id).
  function rebuildDyn() { // [airdrop]
    dyn.segs.length = 0; dyn.tops.length = 0;
    for (const b of dyn.boxes.values()) { dyn.segs.push(...b.segs); dyn.tops.push(b.top); }
  }
  function addBox(c) { // [airdrop]
    const cs = Math.cos(c.yaw || 0), sn = Math.sin(c.yaw || 0), hw = c.w / 2 + 0.02, hd = c.d / 2 + 0.02;
    const pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [c.x + u * cs + v * sn, c.z - u * sn + v * cs]);
    const bs = [];
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; bs.push({ x1: a[0], z1: a[1], x2: b[0], z2: b[1], y0: c.y0 - 0.5, y1: c.y0 + c.h, dyn: true }); }
    const id = dyn.id++;
    dyn.boxes.set(id, { segs: bs, top: { poly: pts, y: c.y0 + c.h } });
    rebuildDyn();
    return id;
  }
  function removeBox(id) { const ok = dyn.boxes.delete(id); if (ok) rebuildDyn(); return ok; } // [airdrop]
  return {
    segs, rayStats: stats, campusCount: campus.length, coverCount: local.length, box,
    groundAt, rayWorld, los, resolve, resolveLocal, bound, inside: (x, z) => pointInPoly(x, z, arena.bounds),
    collideParticle(p, r) { _o.copy(p); ctx.colliders.resolve(p, r, 0.2); resolveLocal(p, r, 0.2); },
    addBox, removeBox, dynCount: () => dyn.boxes.size, dynSegs: dyn.segs, // [airdrop]
  };
}

// ---------------------------------------------------------------------------------------------------------------
// character hitboxes
const _ba = new THREE.Vector3(), _oa = new THREE.Vector3(), _oc = new THREE.Vector3();
/** ray (o, unit d) vs capsule a-b radius r: entry t or -1 (iq's analytic capsule intersection) */
export function rayCapsule(o, d, a, b, r) {
  _ba.subVectors(b, a); _oa.subVectors(o, a);
  const baba = _ba.dot(_ba), bard = _ba.dot(d), baoa = _ba.dot(_oa), rdoa = d.dot(_oa), oaoa = _oa.dot(_oa);
  const A = baba - bard * bard;
  let B = baba * rdoa - baoa * bard, C = baba * oaoa - baoa * baoa - r * r * baba;
  let h = B * B - A * C;
  if (h >= 0 && A > 1e-9) {
    const t = (-B - Math.sqrt(h)) / A, y = baoa + t * bard;
    if (y > 0 && y < baba) return t;
    _oc.copy(y <= 0 ? _oa : _oc.subVectors(o, b));
    B = d.dot(_oc); C = _oc.dot(_oc) - r * r; h = B * B - C;
    if (h > 0) return -B - Math.sqrt(h);
  } else if (A <= 1e-9) { // parallel: test the end spheres
    const ta = raySphere(o, d, a, r), tb = raySphere(o, d, b, r);
    return ta < 0 ? tb : tb < 0 ? ta : Math.min(ta, tb);
  }
  return -1;
}
export function raySphere(o, d, c, r) {
  _oc.subVectors(o, c);
  const b = _oc.dot(d), cc = _oc.dot(_oc) - r * r, h = b * b - cc;
  if (h < 0) return -1;
  const s = Math.sqrt(h), t = -b - s;
  return t >= 0 ? t : -b + s >= 0 ? 0 : -1;
}

/** head hitbox: the visible ball (DIM.headR) + 2 cm (was 0.29 for the old 0.27 m head) */
export const HEAD_HIT_R = DIM.headR + 0.02;
const HB = [
  ['head', 'sphere', 'headC', null, HEAD_HIT_R],
  ['torso', 'capsule', 'hips', 'neck', 0.25],
  ['upperArm', 'capsule', 'shoulderL', 'elbowL', 0.085], ['upperArm', 'capsule', 'shoulderR', 'elbowR', 0.085],
  ['foreArm', 'capsule', 'elbowL', 'handL', 0.08], ['foreArm', 'capsule', 'elbowR', 'handR', 0.08],
  ['thigh', 'capsule', 'hipL', 'kneeL', 0.105], ['thigh', 'capsule', 'hipR', 'kneeR', 0.105],
  ['shin', 'capsule', 'kneeL', 'footL', 0.095], ['shin', 'capsule', 'kneeR', 'footR', 0.095],
];
export const HITBOX_DEF = HB;

/** world-space hitboxes of a character (alive pose). Reuses `cache` arrays. */
export function hitboxes(char, cache = null) {
  char.root.updateMatrixWorld(true);
  const out = cache || HB.map(([part, type]) => ({ part, type, a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 }));
  for (let i = 0; i < HB.length; i++) {
    const [, type, ja, jb, r] = HB[i], h = out[i];
    char.joints[ja].getWorldPosition(h.a);
    if (type === 'capsule') char.joints[jb].getWorldPosition(h.b);
    h.r = r;
  }
  // the torso capsule ends a bit below the neck so it does not swallow the jaw
  const t = out[1]; t.b.lerp(t.a, 0.08);
  return out;
}

/** nearest character hit: actors = [{ id, alive, char, hb? }] -> { actor, part, t, point } | null */
export function rayActors(o, d, maxT, actors, excludeId) {
  let best = null;
  for (const ac of actors) {
    if (!ac.alive || ac.id === excludeId || !ac.char) continue;
    // cheap reject: distance from the ray to the actor's centre
    const c = ac.pos; _oa.set(c.x - o.x, c.y + 1.0 - o.y, c.z - o.z);
    const tc = _oa.dot(d); if (tc < -1.5 || tc > maxT + 1.5) continue;
    if (_oa.lengthSq() - tc * tc > 2.4 * 2.4) continue;
    ac.hb = hitboxes(ac.char, ac.hb);
    for (const h of ac.hb) {
      const t = h.type === 'sphere' ? raySphere(o, d, h.a, h.r) : rayCapsule(o, d, h.a, h.b, h.r);
      if (t >= 0 && t <= maxT && (!best || t < best.t || (Math.abs(t - best.t) < 0.02 && h.part === 'head'))) best = { actor: ac, part: h.part, t };
    }
  }
  if (best) best.point = new THREE.Vector3().copy(o).addScaledVector(d, best.t);
  return best;
}

/** full shot: nearest of characters and world. -> { hit: {actor, part, t, point} | null, worldT, end: Vector3 } */
export function traceShot(world, o, d, maxT, actors, excludeId) {
  const wt = world.rayWorld(o, d, maxT);
  const hit = rayActors(o, d, Math.min(maxT, wt), actors, excludeId);
  const endT = hit ? hit.t : Math.min(wt, maxT);
  return { hit, worldT: wt, end: new THREE.Vector3().copy(o).addScaledVector(d, endT) };
}

/** melee: targets within range in a cone in front of the attacker, not behind a wall.
 *  -> { actor, part, backstab, point } | null */
export function meleeTrace(world, attacker, range, coneCos, actors) {
  const fx = -Math.sin(attacker.yaw), fz = -Math.cos(attacker.yaw);
  const eye = new THREE.Vector3(attacker.pos.x, attacker.pos.y + attacker.eye * 0.85, attacker.pos.z);
  let best = null, bestD = Infinity;
  for (const ac of actors) {
    if (!ac.alive || ac.id === attacker.id || !ac.char) continue;
    const dx = ac.pos.x - attacker.pos.x, dz = ac.pos.z - attacker.pos.z, dy = ac.pos.y - attacker.pos.y;
    const dist = Math.hypot(dx, dz);
    if (dist > range + 0.35 || Math.abs(dy) > 1.6) continue;
    const c = dist > 1e-3 ? (dx * fx + dz * fz) / dist : 1;
    if (c < coneCos && dist > 0.6) continue;
    const tgt = new THREE.Vector3(ac.pos.x, ac.pos.y + 1.1, ac.pos.z);
    if (!world.los(eye, tgt)) continue;
    if (dist < bestD) {
      bestD = dist;
      // backstab: attacker behind the victim (victim faces away from the attacker)
      const vfx = -Math.sin(ac.yaw), vfz = -Math.cos(ac.yaw);
      const back = dist > 1e-3 ? (dx * vfx + dz * vfz) / dist : 0;
      best = { actor: ac, part: 'torso', backstab: back > 0.45, point: tgt, dist };
    }
  }
  return best;
}
