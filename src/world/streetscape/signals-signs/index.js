// streetscape sub-module 'signals-signs' (owner: signals-signs agent; brief research/dispatch/streetscape/signals-signs.md).
// Traffic signals at the 55 City of Boston signal locations (open data, PDDL) and street signs from Mapillary
// detections (stop, do-not-enter, one-way, turn bans, parking, ped crossing ...), Boston green name blades and
// overhead mast-arm street-name signs. Everything is merged into 2 meshes (1 atlas material + 1 emissive lens
// material) that are rebuilt from 80 m cells around the player (≤ 2 draw calls + shadow, bounded triangles).
import * as THREE from 'three';
import { SIGNALS, SIGNS } from './data.js';
import { buildAtlas } from './atlas.js';
import { Buf, PARTS, mat } from './buf.js';

export const name = 'signals-signs';
export const disables = ['signals', 'nameSigns', 'stopSigns'];

const POLE = 0x2b2d2f, SIGC = 0x1a1b1c, GALV = 0x8d9296, YEL = 0xd9b21c, CAB = 0x9ea395, BACK = 0x9a9ea2;
const ON = { r: 0xff2a1a, y: 0xffb020, g: 0x22ff99 }, OFF = { r: 0x3a0c08, y: 0x3a2a08, g: 0x07301a };
const BOUNDS = [-640, -450, 500, 580]; // signs / blades area (campus + margin)
const FLASHING = /Gainsborough St\. & St\. Stephens/;
const POLE_KINDS = new Set(['noleft', 'noright', 'nturnred', 'yieldped', 'donotblock', 'nouturn']);
const CELL = 80, RANGE = 330;

/** @param ctx world ctx (legacy-filtered data) @param S shared streetscape services (see streetscape.js "S = {")*/
export async function build(ctx, S) {
  const t0 = performance.now();
  const { geo } = S;
  const Y = S.SW_Y;
  const inB = (x, z) => x > BOUNDS[0] && x < BOUNDS[2] && z > BOUNDS[1] && z < BOUNDS[3];
  // ------------------------------------------------------------------ names for the atlas
  const nameSet = new Set();
  for (const r of geo.vehRoads) if (r.name && r.t !== 'service' && r.p.some(([x, z]) => inB(x, z) || Math.hypot(x, z) < 950)) nameSet.add(r.name);
  const names = [...nameSet].sort((a, b) => campusD(a) - campusD(b));
  function campusD(n) { let m = 1e9; for (const r of geo.vehRoads) if (r.name === n) for (const [x, z] of r.p) m = Math.min(m, Math.hypot(x, z - 60)); return m; }
  const atlas = buildAtlas(names);
  const cells = new Map();
  const cellOf = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, (c = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, main: new Buf(atlas), lens: new Buf(atlas) })); return c; };

  const valid = (x, z, r = 0.35) => geo.roadClear(x, z, { service: false }) > 0.45 && geo.roadClear(x, z, { onlyService: true }) > 0.2 && !geo.inBuilding(x, z, 0.4)
    && geo.railClear(x, z) > 2.6 && !S.inKeepOut(x, z) && geo.free(x, z, r);
  const stats = { junctions: 0, poles: 0, mast: 0, heads: 0, ped: 0, signs: 0, blades: 0, overhead: 0, skipped: [] };

  // ================================================================== traffic signals
  const sigPoles = []; // all signal poles (for mounting signs): {x,z,c}
  const seenSig = new Map();
  for (const [sx, sz, label] of SIGNALS) {
    const k = sx + ',' + sz; if (seenSig.has(k)) continue; seenSig.set(k, 1);
    try { junction(sx, sz, label); } catch (e) { console.warn('[signals-signs] junction failed', label, e); stats.skipped.push(label); }
  }

  function junction(sx, sz, label) {
    // signalised crosswalks around the controller location
    const cross = geo.crossings.filter((c) => c.p.length >= 2 && polyDist(c.p, sx, sz) < 26 && plen(c.p) < 55 && plen(c.p) > 3);
    let cx = sx, cz = sz;
    if (cross.length) {
      const mids = cross.map((c) => mid(c.p));
      const mx = mids.reduce((s, m) => s + m[0], 0) / mids.length, mz = mids.reduce((s, m) => s + m[1], 0) / mids.length;
      if (Math.hypot(mx - sx, mz - sz) < 15) { cx = mx; cz = mz; }
    }
    let Rc = 0;
    for (const c of cross) for (const e of [c.p[0], c.p[c.p.length - 1]]) Rc = Math.max(Rc, Math.hypot(e[0] - cx, e[1] - cz) - 1);
    if (!cross.length) { let hw = 0; for (const r of geo.vehRoads) if (r.t !== 'service' && polyDist(r.p, cx, cz) < 20) hw = Math.max(hw, r._hw); Rc = hw + 4; }
    Rc = Math.min(30, Math.max(9, Rc));
    const cell = cellOf(cx, cz);
    const flashing = FLASHING.test(label);
    stats.junctions++;
    S.addSignalSpot(cx, cz, Rc + 6);

    // ---------------- corner poles from crosswalk ends
    const poles = [];
    const addPole = (x, z) => { for (const p of poles) if (Math.hypot(p.x - x, p.z - z) < 6.5) return p; const p = { x, z, mast: false, arms: [], peds: [], heads: [], btn: [], top: null }; poles.push(p); return p; };
    for (const c of cross) {
      const ends = [[c.p[0], c.p[c.p.length - 1]], [c.p[c.p.length - 1], c.p[0]]];
      for (const [e, o] of ends) {
        let wx = e[0] - o[0], wz = e[1] - o[1]; const L = Math.hypot(wx, wz) || 1; wx /= L; wz /= L;
        const pos = poleSpot(e, wx, wz); if (!pos) continue;
        const p = addPole(pos[0], pos[1]);
        p.peds.push({ fx: -wx, fz: -wz, wx, wz });
      }
    }
    // ---------------- vehicle approaches (roads entering the junction circle)
    const appr = [];
    for (const r of geo.vehRoads) {
      if (r.t === 'service' || r.bridge) continue;
      const fwdOK = r.oneway !== '-1', revOK = !r._ow || r.oneway === '-1';
      for (let i = 1; i < r.p.length; i++) {
        const a = r.p[i - 1], b = r.p[i];
        for (const t of circleHits(a, b, cx, cz, Rc)) {
          const ux0 = b[0] - a[0], uz0 = b[1] - a[1], L = Math.hypot(ux0, uz0); const ux = ux0 / L, uz = uz0 / L;
          const ex = a[0] + ux0 * t, ez = a[1] + uz0 * t;
          const inward = ux * (cx - ex) + uz * (cz - ez) > 0;
          let fwd;
          if (inward && fwdOK) fwd = true; else if (!inward && revOK) fwd = false; else continue;
          const dx = fwd ? ux : -ux, dz = fwd ? uz : -uz;
          if (appr.some((q) => q.r === r && q.dx * dx + q.dz * dz > 0.9 && Math.hypot(q.ex - ex, q.ez - ez) < 6)) continue;
          // lateral lane span (right of travel direction positive)
          const right = fwd ? r._right : r._left, left = r._ow ? -(fwd ? r._left : r._right) : 0;
          appr.push({ r, ex, ez, dx, dz, right, left });
        }
      }
    }
    // major axis = widest approach
    let maj = appr[0];
    for (const q of appr) if (q.r._hw > maj.r._hw + 0.5 || (MAJ(q.r.t) > MAJ(maj.r.t))) maj = q;
    const isGreen = (dx, dz) => (maj ? Math.abs(dx * maj.dx + dz * maj.dz) > 0.7 : true);

    if (flashing) { beacon(); finishPoles(); return; }

    for (const q of appr) {
      const rx = -q.dz, rz = q.dx; // right of travel
      const loc = (p) => ({ a: (p.x - q.ex) * q.dx + (p.z - q.ez) * q.dz, l: (p.x - q.ex) * rx + (p.z - q.ez) * rz });
      const aMax = 2 * Rc + 12;
      let best = null, side = -1;
      for (const p of poles) { const { a, l } = loc(p); if (a > 1 && a < aMax && l > q.right - 0.8 && l < q.right + 9 && (!best || a > best.a)) best = { p, a, l }; }
      if (!best) { // synthetic far-right pole
        for (const k of [0.9, 1.3, 1.8, 2.6, 3.6]) for (const fa of [1.6, 1.3, 1.0]) {
          const x = q.ex + q.dx * Rc * fa + rx * (q.right + k), z = q.ez + q.dz * Rc * fa + rz * (q.right + k);
          if (!best && valid(x, z, 0.5)) { const p = addPole(x, z); best = { p, ...loc(p) }; }
        }
      }
      if (!best) { for (const p of poles) { const { a, l } = loc(p); if (a > 1 && a < aMax && l < q.left + 0.8 && l > q.left - 9 && (!best || a > best.a)) { best = { p, a, l }; side = 1; } } }
      if (!best) { stats.skipped.push(label + ' / ' + (q.r.name || q.r.t)); continue; }
      // heads over each lane of this approach
      const span = q.right - Math.max(q.left, q.right - 4 * 3.4);
      const nL = Math.max(1, Math.min(4, Math.round(span / 3.3)));
      const lanes = []; for (let k = 0; k < nL; k++) lanes.push(q.right - span / nL * (k + 0.5));
      const arm = { dx: side * rx, dz: side * rz, len: 0, heads: [], ry: Math.atan2(-q.dx, -q.dz), green: isGreen(q.dx, q.dz), name: null };
      for (const lc of lanes) {
        const s = side < 0 ? best.l - lc : lc - best.l;
        if (s < 1.0 || s > 14.5) continue;
        const hx = best.p.x + arm.dx * s, hz = best.p.z + arm.dz * s;
        if (geo.railClear(hx, hz) < 1.2) continue;
        arm.heads.push(s);
      }
      if (!arm.heads.length) { // short approach: at least one head on a short arm
        arm.heads.push(Math.min(3.2, Math.max(1.4, Math.abs(best.l - q.right) + 1.6)));
      }
      // overhead street-name sign naming the cross street
      const cn = crossName(q, cx, cz, Rc);
      arm.len = Math.max(...arm.heads) + 0.6;
      if (cn && atlas.has(cn)) {
        const w = Math.min(3.0, Math.max(1.5, 0.8 + 0.1 * cn.length));
        const hs = arm.heads.slice().sort((a, b) => a - b);
        let at = null, prev = 0.5;
        for (const h of hs) { if (h - 0.35 - prev >= w + 0.15) { at = prev + 0.05 + w / 2; break; } prev = h + 0.35; }
        if (at == null && prev + w + 0.3 < 15) at = prev + 0.1 + w / 2;
        if (at != null) { arm.name = { n: cn, s: at, w }; arm.len = Math.max(arm.len, at + w / 2 + 0.25); }
      }
      best.p.mast = true; best.p.arms.push(arm);
      // supplemental pole-mounted head on the mast pole + far-left post head
      best.p.heads.push({ ry: arm.ry, green: arm.green, fx: -q.dx, fz: -q.dz });
      let fl = null;
      for (const p of poles) { if (p === best.p) continue; const { a, l } = loc(p); if (a > 1 && a < aMax && l < q.left - 0.3 && l > q.left - 10 && (!fl || a > fl.a)) fl = { p, a }; }
      if (fl && !fl.p.top && !fl.p.mast) fl.p.top = { ry: arm.ry, green: arm.green };
      else if (fl) fl.p.heads.push({ ry: arm.ry, green: arm.green, fx: -q.dx, fz: -q.dz });
    }
    finishPoles();

    function beacon() { // flashing red 4-way beacon on one mast arm over the junction centre
      let bp = null, bd = 1e9;
      for (const p of poles) { const d = Math.hypot(p.x - cx, p.z - cz); if (d < bd) { bd = d; bp = p; } }
      if (!bp) return;
      bp.mast = true; bp.beacon = { dx: (cx - bp.x) / bd, dz: (cz - bp.z) / bd, len: Math.min(bd, 12) };
    }
    function finishPoles() {
      let cabDone = false;
      for (const p of poles) {
        const y0 = Y, b = cell.main, l = cell.lens;
        const ped = p.peds.length > 0;
        stats.poles++; sigPoles.push({ x: p.x, z: p.z, c: cell, mast: p.mast });
        geo.occupy(p.x, p.z, p.mast ? 1.0 : 0.6); S.circ(p.x, p.z, p.mast ? 0.2 : 0.1, p.mast ? 7 : 3.5);
        if (p.mast) {
          stats.mast++;
          b.cyl(PARTS.cyl8, p.x, y0 - 0.1, p.z, 0.24, 0.55, POLE);
          b.cyl(PARTS.cylT, p.x, y0 + 0.45, p.z, 0.16, 6.8, POLE);
          b.cyl(PARTS.cyl8, p.x, y0 + 7.25, p.z, 0.13, 0.08, POLE);
          for (const a of p.arms) {
            const ay = y0 + 6.25, rise = 0.045;
            b.seg(PARTS.cylT, [p.x, ay, p.z], [p.x + a.dx * a.len, ay + a.len * rise, p.z + a.dz * a.len], 0.1, POLE);
            b.seg(PARTS.cyl8, [p.x, ay + 0.75, p.z], [p.x + a.dx * a.len * 0.45, ay + a.len * 0.45 * rise + 0.02, p.z + a.dz * a.len * 0.45], 0.022, POLE);
            for (const s of a.heads) {
              const hx = p.x + a.dx * s, hz = p.z + a.dz * s, hy = ay + s * rise;
              b.box(hx, hy - 0.12, hz, 0.06, 0.24, 0.06, 0, POLE);
              head3(b, l, hx, hy - 0.83, hz, a.ry, a.green ? 'g' : 'r', true);
              stats.heads++;
            }
            if (a.name) {
              const nx = p.x + a.dx * a.name.s, nz = p.z + a.dz * a.name.s, ny = ay + a.name.s * rise - 0.4;
              b.signPlate(nx, ny, nz, a.ry, a.name.w, 0.42, atlas.blade(a.name.n), 0.05);
              stats.overhead++;
            }
          }
          if (p.beacon) {
            const { dx, dz, len } = p.beacon, ay = y0 + 6.25;
            b.seg(PARTS.cylT, [p.x, ay, p.z], [p.x + dx * len, ay + 0.3, p.z + dz * len], 0.1, POLE);
            const hx = p.x + dx * len, hz = p.z + dz * len;
            b.box(hx, ay + 0.1, hz, 0.06, 0.3, 0.06, 0, POLE);
            for (let k = 0; k < 4; k++) head1(b, l, hx, ay - 0.35, hz, k * Math.PI / 2 + Math.atan2(dx, dz));
            stats.heads += 4;
          }
        } else {
          b.cyl(PARTS.cyl8, p.x, y0 - 0.1, p.z, 0.15, 0.4, POLE);
          b.cyl(PARTS.cyl8, p.x, y0 + 0.3, p.z, 0.07, p.top ? 3.1 : 2.9, POLE);
          b.cyl(PARTS.cyl8, p.x, y0 + (p.top ? 3.4 : 3.2), p.z, 0.085, 0.05, POLE);
          if (p.top) { head3(b, l, p.x, y0 + 3.45 + 0.58, p.z, p.top.ry, p.top.green ? 'g' : 'r', false); b.box(p.x, y0 + 3.43, p.z, 0.12, 0.06, 0.12, 0, POLE); stats.heads++; }
        }
        const rP = p.mast ? 0.15 : 0.08;
        for (const h of p.heads) { // side-mounted head at ~3.3 m
          const hx = p.x + h.fx * (rP + 0.16), hz = p.z + h.fz * (rP + 0.16);
          head3(b, l, hx, y0 + 3.35, hz, h.ry, h.green ? 'g' : 'r', false); stats.heads++;
        }
        // ped heads (one per crosswalk end, de-duplicated by direction)
        const done = [];
        for (const pd of p.peds) {
          if (done.some((d) => d.fx * pd.fx + d.fz * pd.fz > 0.9)) continue; done.push(pd);
          const ry = Math.atan2(pd.fx, pd.fz);
          const hx = p.x + pd.fx * (rP + 0.2), hz = p.z + pd.fz * (rP + 0.2);
          const walk = !flashing && isGreen(pd.fx, pd.fz);
          b.box(p.x + pd.fx * (rP + 0.05), y0 + 2.75, p.z + pd.fz * (rP + 0.05), 0.08, 0.08, 0.12, ry, POLE);
          pedHead(b, l, hx, y0 + 2.75, hz, ry, flashing ? 'pedDW' : walk ? 'pedW' : 'pedDWb'); stats.ped++;
          // APS push button + R10-3 plate on the pole, facing the waiting pedestrian (outward)
          const bry = Math.atan2(pd.wx, pd.wz);
          const bx = p.x + pd.wx * (rP + 0.04), bz = p.z + pd.wz * (rP + 0.04);
          b.box(bx, y0 + 1.05, bz, 0.12, 0.2, 0.07, bry, 0x34373a);
          b.disc(bx + pd.wx * 0.037, y0 + 1.02, bz + pd.wz * 0.037, bry, 0.03, 0xc8c8c0);
          b.signPlate(bx + pd.wx * 0.01, y0 + 1.42, bz + pd.wz * 0.01, bry, 0.23, 0.3, atlas.rect('pushbtn'), 0.01, true);
        }
        if (!cabDone && p.mast) { // controller cabinet behind one mast pole
          const ox = p.x - cx, oz = p.z - cz, L = Math.hypot(ox, oz) || 1;
          for (const k of [2.0, 2.8, 3.6]) {
            const x = p.x + ox / L * k, z = p.z + oz / L * k;
            if (valid(x, z, 0.8)) {
              const ry = Math.atan2(cx - x, cz - z);
              b.box(x, y0 + 0.05, z, 1.15, 0.1, 0.75, ry, 0xa9a69e);
              b.box(x, y0 + 0.85, z, 0.95, 1.5, 0.6, ry, CAB);
              b.box(x, y0 + 1.63, z, 1.0, 0.06, 0.66, ry, CAB);
              geo.occupy(x, z, 1.0); S.boxC(x, z, 1.0, 0.65, ry, 1.6); cabDone = true; break;
            }
          }
        }
      }
    }
  }

  function poleSpot(e, wx, wz) {
    const px = -wz, pz = wx;
    for (const k of [0.7, 1.3, 2.0, 2.8]) for (const s of [1.2, -1.2, 0, 2.0, -2.0]) {
      const x = e[0] + wx * k + px * s, z = e[1] + wz * k + pz * s;
      if (valid(x, z, 0.3) && geo.footClear(x, z, ['crossing'], 4) > 0.2) return [x, z];
    }
    return null;
  }
  function crossName(q, cx, cz, Rc) {
    let best = null, bs = 0.45;
    for (const r of geo.vehRoads) {
      if (!r.name || r.t === 'service' || r.name === q.r.name || polyDist(r.p, cx, cz) > Rc + 4) continue;
      for (let i = 1; i < r.p.length; i++) {
        const a = r.p[i - 1], b = r.p[i]; if (segD(cx, cz, a, b) > Rc + 6) continue;
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = Math.abs(((b[0] - a[0]) * q.dz - (b[1] - a[1]) * q.dx) / L);
        if (s > bs) { bs = s; best = r.name; }
      }
    }
    return best;
  }
  function head3(b, l, x, y, z, ry, state, border) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const L = (dx, dy, dz) => [x + c * dx + s * dz, y + dy, z - s * dx + c * dz];
    b.box(x, y, z, 0.36, 1.06, 0.24, ry, SIGC);
    const bp = L(0, 0, -0.125);
    if (border) b.box(bp[0], bp[1], bp[2], 0.62, 1.3, 0.02, ry, YEL);
    const bq = L(0, 0, -0.118); b.box(bq[0], bq[1], bq[2], border ? 0.55 : 0.58, border ? 1.23 : 1.26, 0.022, ry, 0x111111);
    ['r', 'y', 'g'].forEach((k, i) => {
      const dy = 0.34 - i * 0.34;
      const v = L(0, dy, 0.12); b.visor(v[0], v[1], v[2], ry, 0.165, 0.24, SIGC);
      const d = L(0, dy, 0.122); l.disc(d[0], d[1], d[2], ry, 0.145, state === k ? ON[k] : OFF[k]);
    });
  }
  function head1(b, l, x, y, z, ry) {
    const c = Math.cos(ry), s = Math.sin(ry);
    b.box(x + s * 0.12, y, z + c * 0.12, 0.36, 0.38, 0.24, ry, YEL);
    const v = [x + s * 0.24, y, z + c * 0.24]; b.visor(v[0], v[1], v[2], ry, 0.165, 0.22, SIGC);
    l.disc(x + s * 0.242, y, z + c * 0.242, ry, 0.145, ON.r);
  }
  function pedHead(b, l, x, y, z, ry, kind) {
    const c = Math.cos(ry), s = Math.sin(ry);
    b.box(x, y, z, 0.47, 0.43, 0.2, ry, SIGC);
    b.box(x + s * 0.11, y + 0.215, z + c * 0.11, 0.48, 0.02, 0.22, ry, SIGC);
    l.plate(x + s * 0.102, y, z + c * 0.102, ry, 0.42, 0.37, atlas.rect(kind));
  }

  // ================================================================== street signs from Mapillary detections
  const placed = []; // {x,z,c,face:[ry...], plates:[{kind,ry,w,h}], pole}
  const nearSigPole = (x, z, r) => { let b = null, bd = r; for (const p of sigPoles) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; };
  for (const [kind, x, z] of SIGNS) {
    try { sign(kind, x, z); } catch (e) { console.warn('[signals-signs] sign failed', kind, x, z, e); }
  }
  function sign(kind, x, z) {
    const nr = geo.nearestRoad(x, z, 22, (r) => r.t !== 'service');
    if (!nr) return;
    const s = nr.s, r = nr.r;
    const L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L;
    const nX = -uz, nZ = ux; // right normal of road direction
    const sd = (x - nr.px) * nX + (z - nr.pz) * nZ >= 0 ? 1 : -1;
    const edge = sd > 0 ? r._right : r._left;
    const along = (x - s.ax) * ux + (z - s.az) * uz;
    let spot = null;
    for (const k of [0.55, 0.9, 1.4, 2.0]) for (const da of [0, 1.5, -1.5, 3, -3]) {
      if (spot) break;
      const bx = s.ax + ux * (along + da), bz = s.az + uz * (along + da);
      const px = bx + nX * sd * (edge + k), pz = bz + nZ * sd * (edge + k);
      if (geo.roadClear(px, pz, { service: false }) > 0.3 && !geo.inBuilding(px, pz, 0.3) && geo.railClear(px, pz) > 2.6 && !S.inKeepOut(px, pz) && geo.footClear(px, pz, ['crossing'], 4) > 0.2) spot = [px, pz];
    }
    if (!spot) return;
    // travel direction of the traffic the sign is meant for
    let dx, dz;
    if (r._ow) { const f = r.oneway === '-1' ? -1 : 1; dx = ux * f; dz = uz * f; } else { dx = ux * sd; dz = uz * sd; }
    const plates = [];
    if (kind === 'oneway') {
      // parallel to the nearest one-way street, readable from both sides, arrow = traffic direction
      const ow = geo.nearestRoad(spot[0], spot[1], 16, (q) => q._ow && q.t !== 'service') || (r._ow ? nr : null);
      if (!ow) return;
      const l2 = Math.hypot(ow.s.bx - ow.s.ax, ow.s.bz - ow.s.az) || 1, f = ow.r.oneway === '-1' ? -1 : 1;
      const ox = (ow.s.bx - ow.s.ax) / l2 * f, oz = (ow.s.bz - ow.s.az) / l2 * f;
      for (const sg of [1, -1]) {
        const fx = -oz * sg, fz = ox * sg; // plate normal
        const vx = -fx, vz = -fz; // viewer looks along v; viewer's right = (-vz, vx)
        const rightward = ox * -vz + oz * vx > 0;
        plates.push({ kind: rightward ? 'oneR' : 'oneL', ry: Math.atan2(fx, fz), y: 2.55, single: true });
      }
    } else {
      let fx = -dx, fz = -dz;
      if (kind === 'noentry' && r._ow) { fx = dx; fz = dz; }
      const ry = Math.atan2(fx, fz);
      plates.push({ kind, ry, y: 2.3 });
      if (kind === 'pedx' || kind === 'bikex') plates.push({ kind: 'arrowdn', ry, y: 2.3 - 0.58 });
    }
    // mount turn-ban plates on a nearby signal pole
    const sp = POLE_KINDS.has(kind) ? nearSigPole(spot[0], spot[1], 7) : null;
    let post = sp ? null : placed.find((p) => Math.hypot(p.x - spot[0], p.z - spot[1]) < 1.6 && p.plates.length < 3);
    if (sp) post = placed.find((p) => p.sig === sp) || (placed.push({ x: sp.x, z: sp.z, c: sp.c, plates: [], sig: sp }), placed[placed.length - 1]);
    if (!post) {
      if (!geo.free(spot[0], spot[1], 0.35)) return;
      post = { x: spot[0], z: spot[1], c: cellOf(spot[0], spot[1]), plates: [] };
      placed.push(post); geo.occupy(spot[0], spot[1], 0.45); S.circ(spot[0], spot[1], 0.05, 2.8);
    }
    if (post.plates.some((p) => p.kind === plates[0].kind)) return;
    post.plates.push(...plates);
  }
  // ================================================================== name blades at unsignalised junctions
  {
    const seen = [];
    for (const j of geo.junctions) {
      if (!j.major || !inB(j.x, j.z)) continue;
      if (S.signalSpots.some((s) => Math.hypot(s.x - j.x, s.z - j.z) < s.r)) continue;
      const named = [];
      for (const o of j.roads) {
        if (!o.r.name || o.r.t === 'service' || o.r.t.endsWith('_link') || named.find((n) => n.name === o.r.name)) continue;
        const p = o.r.p, i = o.i, q = p[i === p.length - 1 ? i - 1 : i + 1];
        const dx = q[0] - p[i][0], dz = q[1] - p[i][1], L = Math.hypot(dx, dz) || 1;
        named.push({ name: o.r.name, ux: dx / L, uz: dz / L, hw: o.r._hw });
      }
      if (named.length < 2) continue;
      const key = named.map((n) => n.name).sort().join('|');
      if (seen.some((s) => s.key === key && Math.hypot(s.x - j.x, s.z - j.z) < 60)) continue;
      seen.push({ key, x: j.x, z: j.z });
      const A = named[0], B = named[1];
      const sin = Math.max(0.35, Math.abs(A.ux * B.uz - A.uz * B.ux));
      let best = null;
      for (const k of [1.0, 1.6, 2.4]) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        if (best) break;
        const px = j.x + A.ux * a * (B.hw + k) / sin + B.ux * b * (A.hw + k) / sin, pz = j.z + A.uz * a * (B.hw + k) / sin + B.uz * b * (A.hw + k) / sin;
        if (valid(px, pz, 0.4) && geo.footClear(px, pz, ['crossing'], 4) > 0.2) best = [px, pz];
      }
      if (!best) continue;
      const c = cellOf(best[0], best[1]);
      c.main.cyl(PARTS.cyl8, best[0], Y - 0.1, best[1], 0.035, 3.45, GALV);
      [[A, 3.12], [B, 2.9]].forEach(([n, y]) => {
        if (!atlas.has(n.name)) return;
        const ry = Math.atan2(-n.uz, n.ux) ; // plate long axis along the street: plate normal ⟂ street
        c.main.signPlate(best[0] + n.ux * 0.5, Y + y, best[1] + n.uz * 0.5, ry, 0.95, 0.18, atlas.blade(n.name), 0.0, false, true);
        c.main.box(best[0], Y + y, best[1], 0.06, 0.05, 0.06, 0, GALV);
        stats.blades++;
      });
      geo.occupy(best[0], best[1], 0.5); S.circ(best[0], best[1], 0.05, 3.4);
    }
  }
  // ================================================================== emit sign posts
  for (const p of placed) {
    const b = p.c.main;
    const groups = []; // plates sharing one height (a one-way pair is back to back)
    for (const pl of p.plates) {
      const one = pl.kind === 'oneR' || pl.kind === 'oneL';
      if (one && groups.length && groups[groups.length - 1].one) groups[groups.length - 1].list.push(pl); else groups.push({ one, list: [pl] });
    }
    const gh = (g) => atlas.size(g.list[0].kind)[1];
    const total = groups.reduce((s, g) => s + gh(g) + 0.06, 0);
    let yTop = p.sig ? 2.4 + total : Math.max(2.1 + total, 2.45);
    const top = yTop;
    for (const g of groups) {
      const h = gh(g), yc = yTop - h / 2; yTop -= h + 0.06;
      for (const pl of g.list) {
        const [w] = atlas.size(pl.kind);
        const off = g.one ? 0.012 : p.sig ? (p.sig.mast ? 0.19 : 0.11) : 0.04;
        const fx = Math.sin(pl.ry), fz = Math.cos(pl.ry);
        b.signPlate(p.x + fx * off, Y + yc, p.z + fz * off, pl.ry, w, h, atlas.rect(pl.kind), 0, g.one, false);
        stats.signs++;
      }
    }
    if (!p.sig) b.cyl(PARTS.cyl8, p.x, Y - 0.1, p.z, 0.03, top + 0.15, GALV);
  }

  // ================================================================== meshes (rebuilt from cells around the player)
  const { mainMat, lensMat } = mat(atlas.texture);
  const mainMesh = new THREE.Mesh(new THREE.BufferGeometry(), mainMat); mainMesh.castShadow = true; mainMesh.receiveShadow = true; mainMesh.name = 'signals-signs';
  const lensMesh = new THREE.Mesh(new THREE.BufferGeometry(), lensMat); lensMesh.name = 'signals-lens';
  ctx.scene.add(mainMesh, lensMesh);
  for (const c of cells.values()) { c.main.finish(); c.lens.finish(); }
  let lx = 1e9, lz = 1e9;
  const rebuild = (px, pz) => {
    const sel = [...cells.values()].filter((c) => Math.hypot(c.x - px, c.z - pz) < RANGE + CELL * 0.71);
    mainMesh.geometry.dispose(); lensMesh.geometry.dispose();
    mainMesh.geometry = Buf.merge(sel.map((c) => c.main)); lensMesh.geometry = Buf.merge(sel.map((c) => c.lens));
    mainMesh.visible = mainMesh.geometry.attributes.position.count > 0; lensMesh.visible = lensMesh.geometry.attributes.position.count > 0;
    lx = px; lz = pz;
  };
  S.updaters.push({ update(px, pz) { if ((px - lx) ** 2 + (pz - lz) ** 2 > 40 * 40) rebuild(px, pz); } });
  const p0 = ctx.player?.pos; rebuild(p0 ? p0.x : 0, p0 ? p0.z : 0);
  let tris = 0; for (const c of cells.values()) tris += (c.main.count + c.lens.count) / 3;
  console.log(`[module streetscape/signals-signs-stats] junctions ${stats.junctions} poles ${stats.poles} (mast ${stats.mast}) heads ${stats.heads} ped ${stats.ped} signs ${stats.signs} blades ${stats.blades} overhead ${stats.overhead}, total ${Math.round(tris / 1000)}k tris, near ${Math.round((mainMesh.geometry.attributes.position.count + lensMesh.geometry.attributes.position.count) / 3000)}k, skipped ${stats.skipped.length}${stats.skipped.length ? ' [' + stats.skipped.slice(0, 8).join('; ') + ']' : ''}, ${(performance.now() - t0).toFixed(0)} ms`);
}

// ---------------------------------------------------------------- geometry helpers
const MAJ = (t) => ({ trunk: 5, primary: 5, secondary: 4, tertiary: 3, primary_link: 3 }[t] || 1);
function plen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function mid(p) { const L = plen(p) / 2; let s = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (s + d >= L) { const t = (L - s) / (d || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } s += d; } return p[0]; }
function segD(x, z, a, b) { const ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9; let t = ((x - a[0]) * ex + (z - a[1]) * ez) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); }
function polyDist(p, x, z) { let m = 1e9; for (let i = 1; i < p.length; i++) m = Math.min(m, segD(x, z, p[i - 1], p[i])); return m; }
function circleHits(a, b, cx, cz, R) {
  const dx = b[0] - a[0], dz = b[1] - a[1], fx = a[0] - cx, fz = a[1] - cz;
  const A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - R * R, D = B * B - 4 * A * C;
  if (A < 1e-9 || D < 0) return [];
  const s = Math.sqrt(D), out = [];
  for (const t of [(-B - s) / (2 * A), (-B + s) / (2 * A)]) if (t >= 0 && t <= 1) out.push(t);
  return out;
}
