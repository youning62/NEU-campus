// streetscape sub-module 'signals-signs' (owner: signals-signs agent; brief research/dispatch/streetscape/signals-signs.md).
// Traffic signals at the 55 City of Boston signal locations (open data, PDDL) and street signs from Mapillary
// detections (stop, do-not-enter, one-way, turn bans, parking, ped crossing ...), Boston green name blades and
// overhead mast-arm street-name signs. Everything is merged into 2 meshes (1 atlas material + 1 emissive lens
// material) that are rebuilt from 80 m cells around the player (≤ 2 draw calls + shadow, bounded triangles).
import * as THREE from 'three';
import { SIGNALS, SIGNS, PEDSIG } from './data.js';
import { buildAtlas } from './atlas.js';
import { Buf, PARTS, mat, propParts } from './buf.js';
import { loadProp } from '../propGLB.js';
// Blender source: assets/blender/props/signals-signs.blend (one object per part) -> assets/glb/props/sig-<part>.glb
import g_aps from '../../../../assets/glb/props/sig-aps.glb';
import g_arm from '../../../../assets/glb/props/sig-arm.glb';
import g_bladeCap from '../../../../assets/glb/props/sig-bladeCap.glb';
import g_blank from '../../../../assets/glb/props/sig-blank.glb';
import g_blank2 from '../../../../assets/glb/props/sig-blank2.glb';
import g_bracket from '../../../../assets/glb/props/sig-bracket.glb';
import g_cabinet from '../../../../assets/glb/props/sig-cabinet.glb';
import g_face from '../../../../assets/glb/props/sig-face.glb';
import g_hanger from '../../../../assets/glb/props/sig-hanger.glb';
import g_head1 from '../../../../assets/glb/props/sig-head1.glb';
import g_head3 from '../../../../assets/glb/props/sig-head3.glb';
import g_head3b from '../../../../assets/glb/props/sig-head3b.glb';
import g_lens from '../../../../assets/glb/props/sig-lens.glb';
import g_mastPole from '../../../../assets/glb/props/sig-mastPole.glb';
import g_pedHead from '../../../../assets/glb/props/sig-pedHead.glb';
import g_pedPost from '../../../../assets/glb/props/sig-pedPost.glb';
import g_rod from '../../../../assets/glb/props/sig-rod.glb';
import g_signPost from '../../../../assets/glb/props/sig-signPost.glb';
const PROP_GLB = { aps: g_aps, arm: g_arm, bladeCap: g_bladeCap, blank: g_blank, blank2: g_blank2, bracket: g_bracket, cabinet: g_cabinet, face: g_face, hanger: g_hanger, head1: g_head1, head3: g_head3, head3b: g_head3b, lens: g_lens, mastPole: g_mastPole, pedHead: g_pedHead, pedPost: g_pedPost, rod: g_rod, signPost: g_signPost };

export const name = 'signals-signs';
export const disables = ['signals', 'nameSigns', 'stopSigns'];

const POLE = 0x2b2d2f, SIGC = 0x1a1b1c, GALV = 0x8d9296, YEL = 0xd9b21c, CAB = 0x9ea395, BACK = 0x9a9ea2;
const ON = { r: 0xff2a1a, y: 0xffb020, g: 0x22ff99 }, OFF = { r: 0x3a0c08, y: 0x3a2a08, g: 0x07301a };
const BOUNDS = [-640, -450, 500, 580]; // signs / blades area (campus + margin)
const FLASHING = /Gainsborough St\. & St\. Stephens/;
const POLE_KINDS = new Set(['noleft', 'noright', 'nturnred', 'yieldped', 'donotblock', 'nouturn']);
const CELL = 80, RANGE = 330;
// road-signal poles verified on the Green Line reservation curb wall (Mapillary 2253974261834011: Opera Pl, westbound median arm)
const VERIFIED_MEDIAN = [{ j: /Opera Place/, road: 'Huntington Avenue', comp: 230 }];
const TABLE = [], RECENTRED = [], POLELOG = [];
// corner / island poles read off the BPDA 2023 ortho (pole + shadow) where OSM crosswalk ways are missing
const VERIFIED_POLES = [
  { j: /^Columbus Ave\. & Melnea Cass/, p: [[119.5, 361.5], [111.5, 371.0], [135.5, 374.5], [136.0, 384.5], [119.5, 395.5], [113.5, 384.5], [125.5, 387.5]] },
];
// poles that are pedestal posts in reality (Mapillary 2026-11 panos), not mast arms: heads go post-top / pole-side.
// Forsyth NW: 1677748783799052; Parker/Ruggles all four corners: 1142850605281166, 1456565939300416, 2582316545598508;
// Opera SE ped/vehicle pedestal: 1167321779591711.
const PEDESTAL = [
  { j: /^Forsyth St\. & Huntington/, p: [[-129.6, 3.5]] },
  { j: /^Parker St\. & Ruggles/, p: [[-363.3, 327.3], [-357.9, 310.0], [-374.8, 304.8], [-378.4, 319.2]] },
  { j: /^Huntington Ave\. & Opera Place/, p: [[31.2, -49.6]] },
];

/** @param ctx world ctx (legacy-filtered data) @param S shared streetscape services (see streetscape.js "S = {")*/
export async function build(ctx, S) {
  const t0 = performance.now();
  TABLE.length = 0; RECENTRED.length = 0; POLELOG.length = 0;
  const signalSpotsPop = () => S.signalSpots.pop();
  const { geo } = S;
  const Y = S.SW_Y;
  const inB = (x, z) => x > BOUNDS[0] && x < BOUNDS[2] && z > BOUNDS[1] && z < BOUNDS[3];
  // ------------------------------------------------------------------ names for the atlas
  const nameSet = new Set();
  for (const r of geo.vehRoads) if (r.name && r.t !== 'service' && r.p.some(([x, z]) => inB(x, z) || Math.hypot(x, z) < 950)) nameSet.add(r.name);
  const names = [...nameSet].sort((a, b) => campusD(a) - campusD(b));
  function campusD(n) { let m = 1e9; for (const r of geo.vehRoads) if (r.name === n) for (const [x, z] of r.p) m = Math.min(m, Math.hypot(x, z - 60)); return m; }
  const atlas = buildAtlas(names);
  // hardware geometry: Blender props (assets/blender/props/signals-signs.blend -> GLB); ?noglb = JS primitive fallback
  let GP = null;
  const noglb = typeof location !== 'undefined' && /[?&]noglb/.test(location.search);
  if (!noglb) try { GP = {}; for (const [k, bytes] of Object.entries(PROP_GLB)) GP[k] = propParts(await loadProp(ctx, bytes)); } catch (e) { console.warn('[signals-signs] props GLB failed, using primitives', e); GP = null; }
  const K = kit(GP, atlas);
  const cells = new Map();
  const cellOf = (x, z) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, (c = { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, main: new Buf(atlas), lens: new Buf(atlas) })); return c; };

  const valid = (x, z, r = 0.35) => geo.roadClear(x, z, { service: false }) > 0.45 && geo.roadClear(x, z, { onlyService: true }) > 0.2 && !geo.inBuilding(x, z, 0.4)
    && geo.railClear(x, z) > 5 && !S.inKeepOut(x, z) && geo.free(x, z, r);
  const stats = { junctions: 0, poles: 0, mast: 0, heads: 0, ped: 0, signs: 0, blades: 0, overhead: 0, skipped: [] };

  // ================================================================== traffic signals
  const sigPoles = []; // all signal poles (for mounting signs): {x,z,c}
  const seenSig = new Map();
  for (const [sx, sz, label] of SIGNALS) {
    const k = sx + ',' + sz; if (seenSig.has(k)) continue; seenSig.set(k, 1);
    try { junction(sx, sz, label); } catch (e) { console.warn('[signals-signs] junction failed', label, e); stats.skipped.push(label); }
  }

  function junction(sx, sz, label, retry = 0) {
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
    const table = [];
    TABLE.push([label, table]);
    stats.junctions++;
    S.addSignalSpot(cx, cz, Rc + 6);

    // ---------------- corner poles from crosswalk ends
    const poles = [];
    const addPole = (x, z) => { for (const p of poles) if (Math.hypot(p.x - x, p.z - z) < 6.5) return p; const p = { x, z, mast: false, arms: [], peds: [], heads: [], btn: [], top: null }; poles.push(p); return p; };
    // real signal poles first: Mapillary pedestrian-signal detections near the junction, snapped onto the sidewalk
    for (const [px, pz, n] of PEDSIG) {
      if (Math.hypot(px - cx, pz - cz) > Rc + 8) continue;
      let spot = null;
      for (let r = 0; r <= 3 && !spot; r += 0.75) for (let k = 0; k < (r ? 8 : 1) && !spot; k++) {
        const x = px + Math.cos(k * Math.PI / 4) * r, z = pz + Math.sin(k * Math.PI / 4) * r;
        if (valid(x, z, 0.3) && geo.footClear(x, z, ['crossing'], 4) > 0.2) spot = [x, z];
      }
      if (spot) { addPole(spot[0], spot[1]).det = n; stats.det = (stats.det || 0) + 1; }
    }
    for (const c of cross) {
      const ends = [[c.p[0], c.p[c.p.length - 1]], [c.p[c.p.length - 1], c.p[0]]];
      for (const [e, o] of ends) {
        let wx = e[0] - o[0], wz = e[1] - o[1]; const L = Math.hypot(wx, wz) || 1; wx /= L; wz /= L;
        const pos = poleSpot(e, wx, wz); if (!pos) continue;
        const p = addPole(pos[0], pos[1]);
        p.peds.push({ fx: -wx, fz: -wz, wx, wz });
      }
    }
    for (const v of VERIFIED_POLES) if (v.j.test(label)) for (const [x, z] of v.p) if (!geo.inBuilding(x, z, 0.2) && geo.railClear(x, z) > 2.3) addPole(x, z);
    for (const v of PEDESTAL) if (v.j.test(label)) for (const [x, z] of v.p) for (const p of poles) if (Math.hypot(p.x - x, p.z - z) < 3) { p.pedestal = true; stats.pedestal = (stats.pedestal || 0) + 1; }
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
    if (!appr.length && !retry) { // record point off the carriageway (geocoding): re-centre on the nearest named road
      const words = label.toLowerCase();
      let bp = null, bd = 70;
      for (const r of geo.vehRoads) {
        if (r.t === 'service' || !r.name) continue;
        const named = words.includes(r.name.toLowerCase().split(' ')[0]);
        for (let i = 1; i < r.p.length; i++) {
          const a = r.p[i - 1], b = r.p[i], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
          const t = Math.max(0, Math.min(1, ((sx - a[0]) * ex + (sz - a[1]) * ez) / L2)), px = a[0] + ex * t, pz = a[1] + ez * t;
          const d = Math.hypot(px - sx, pz - sz) * (named ? 1 : 1.8);
          if (d < bd) { bd = d; bp = [px, pz]; }
        }
      }
      stats.junctions--; signalSpotsPop();
      TABLE.pop();
      if (bp) { RECENTRED.push(label + ' -> ' + bp.map((v) => v.toFixed(0)).join(',')); return junction(bp[0], bp[1], label, 1); }
      TABLE.push([label, [['-', 0, 'NONE (no road within 70 m)']]]); return;
    }
    let maj = appr[0];
    for (const q of appr) if (q.r._hw > maj.r._hw + 0.5 || (MAJ(q.r.t) > MAJ(maj.r.t))) maj = q;
    const isGreen = (dx, dz) => (maj ? Math.abs(dx * maj.dx + dz * maj.dz) > 0.7 : true);

    if (flashing) { beacon(); table.push(['all approaches', 0, 'flashing beacon (4-face, centre)']); finishPoles(); return; }

    for (const q of appr) {
      const rx = -q.dz, rz = q.dx; // right of travel
      const loc = (p) => ({ a: (p.x - q.ex) * q.dx + (p.z - q.ez) * q.dz, l: (p.x - q.ex) * rx + (p.z - q.ez) * rz });
      const W = (a, l) => [q.ex + q.dx * a + rx * l, q.ez + q.dz * a + rz * l];
      const aMax = 2 * Rc + 12;
      const comp = Math.round((Math.atan2(q.dx, -q.dz) * 180 / Math.PI + 360) % 360);
      // usable lane span: stop where the Green Line reservation starts (geo's inner edge of split carriageways is the median centre)
      let effLeft = q.left;
      for (let l = q.right - 1; l > q.left; l -= 0.5) { const [x, z] = W(Rc, l); if (geo.railClear(x, z) < 4.2) { effLeft = l + 0.5; break; } }
      const verified = VERIFIED_MEDIAN.some((v) => v.j.test(label) && v.road === q.r.name && Math.abs(((comp - v.comp + 540) % 360) - 180) < 30);
      let best = null, side = -1, src = 'far-right mast arm';
      const pick = (cond, sd, s2) => { let bb = null; for (const p of poles) { if (p.arms.length >= 2) continue; const { a, l } = loc(p); if (cond(a, l) && (!bb || Math.abs(a) > Math.abs(bb.a))) bb = { p, a, l }; } if (bb) { best = bb; side = sd; src = s2; } };
      let median = null;
      if (verified) { // verified road-signal pole on the reservation curb wall (never on the tracks)
        for (const fa of [1.0, 1.25, 0.8, 1.5]) for (let k = 0; k < 4 && !median; k += 0.4) {
          const [x, z] = W(Rc * fa, effLeft - 0.4 - k); const rc = geo.railClear(x, z);
          if (rc > 2.3 && rc < 4.6 && !geo.inBuilding(x, z, 0.4) && geo.free(x, z, 0.4) && !S.inKeepOut(x, z)) median = addPole(x, z);
        }
      }
      pick((a, l) => a > 1 && a < aMax && l > q.right - 0.8 && l < q.right + 9, -1, 'far-right mast arm');
      if (!best) { // synthetic far-right pole
        for (const k of [0.9, 1.3, 1.8, 2.6, 3.6]) for (const fa of [1.6, 1.3, 1.0]) {
          const [x, z] = W(Rc * fa, q.right + k);
          if (!best && valid(x, z, 0.5) && !poles.some((p) => Math.hypot(p.x - x, p.z - z) < 6.5 && p.arms.length >= 2)) { const p = addPole(x, z); best = { p, ...loc(p) }; src = 'far-right mast arm (corner from curb)'; }
        }
      }
      if (!best) pick((a, l) => a > 1 && a < aMax && l < effLeft + 0.8 && l > effLeft - 9, 1, 'far-left mast arm');
      if (!best) { // median / traffic-island pole on the far side
        for (const fa of [1.0, 1.3, 0.7, 1.6]) for (let k = 0.6; k < 3.2 && !best; k += 0.4) {
          const [x, z] = W(Rc * fa, effLeft - k);
          if (valid(x, z, 0.4) && !poles.some((p) => Math.hypot(p.x - x, p.z - z) < 6.5 && p.arms.length >= 2)) { const p = addPole(x, z); best = { p, ...loc(p) }; side = 1; src = 'median/island mast arm'; }
        }
      }
      if (!best) pick((a, l) => a <= 1 && a > -16 && l > q.right - 0.8 && l < q.right + 9, -1, 'near-corner mast arm');
      if (!best) { // last resort: nearest corner pole of this junction, arm reaching over the approach lanes
        let bb = null; for (const p of poles) { if (p.arms.length >= 2) continue; const { a, l } = loc(p); const d = Math.hypot(a - Rc, l - q.right); if (a > -16 && a < aMax && Math.abs(l - (q.right + effLeft) / 2) < 24 && (!bb || d < bb.d)) bb = { p, a, l, d }; }
        if (bb) { best = bb; side = bb.l >= q.right - 0.8 ? -1 : 1; src = 'corner mast arm (nearest corner)'; }
      }
      if (!best) { // near-side post-mounted head on a new pole at the stop line
        for (const k of [0.9, 1.4, 2.0, 2.8]) for (const a0 of [-1.5, -3, -5, -8]) {
          const [x, z] = W(a0, q.right + k);
          if (!best && valid(x, z, 0.25)) { const p = addPole(x, z); p.top = { ry: Math.atan2(-q.dx, -q.dz), green: isGreen(q.dx, q.dz) }; best = { p, ...loc(p) }; src = 'near-side post head'; }
        }
        if (best) { table.push([q.r.name || q.r.t, comp, src]); continue; }
      }
      if (!best) { stats.skipped.push(label + ' / ' + (q.r.name || q.r.t) + ' @' + q.ex.toFixed(0) + ',' + q.ez.toFixed(0) + ' ' + comp); table.push([q.r.name || q.r.t, comp, 'NONE']); continue; }
      if (median) src += ' + verified reservation mast arm';
      table.push([q.r.name || q.r.t, comp, src]);
      if (median) { // reservation arm carries the lane heads; the corner arm keeps one head over the curb lane
        const m = loc(median);
        const marm = { dx: rx, dz: rz, len: 0, heads: [], ry: Math.atan2(-q.dx, -q.dz), green: isGreen(q.dx, q.dz), name: null };
        const span2 = q.right - effLeft, n2 = Math.max(1, Math.min(4, Math.round(span2 / 3.3)));
        for (let k = 0; k < n2; k++) { const s2 = (effLeft + span2 / n2 * (k + 0.5)) - m.l; if (s2 > 1 && s2 < 14.5) marm.heads.push(s2); }
        if (marm.heads.length) { marm.len = Math.max(...marm.heads) + 0.6; median.mast = true; median.arms.push(marm); }
      }
      if (best.p.pedestal) { // verified pedestal post: 3-section head on the post top (or pole-side if the top is taken)
        const ry = Math.atan2(-q.dx, -q.dz), g = isGreen(q.dx, q.dz);
        if (!best.p.top) best.p.top = { ry, green: g }; else best.p.heads.push({ ry, green: g, fx: -q.dx, fz: -q.dz });
        table[table.length - 1][2] = src.replace(/mast arm( \([^)]*\))?/, 'pedestal post head (verified)');
        continue;
      }
      // heads over each lane of this approach
      const span = median ? 3.3 : q.right - Math.max(effLeft, q.right - 4 * 3.4);
      const nL = Math.max(1, Math.min(4, Math.round(span / 3.3)));
      const lanes = []; for (let k = 0; k < nL; k++) lanes.push(q.right - span / nL * (k + 0.5));
      const arm = { dx: side * rx, dz: side * rz, len: 0, heads: [], ry: Math.atan2(-q.dx, -q.dz), green: isGreen(q.dx, q.dz), name: null };
      for (const lc of lanes) {
        const s = side < 0 ? best.l - lc : lc - best.l;
        if (s < 1.0 || s > 14.5) continue;
        const hx = best.p.x + arm.dx * s, hz = best.p.z + arm.dz * s;
        if (geo.railClear(hx, hz) < 4) continue;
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
      POLELOG.push(label + ' | ' + poles.map((p) => [p.x.toFixed(1), p.z.toFixed(1), p.mast ? 'M' : p.top ? 'T' : 'P', ...p.arms.map((a) => (a.dx * a.len).toFixed(1) + '/' + (a.dz * a.len).toFixed(1)), ...(p.beacon ? ['B' + (p.beacon.dx * p.beacon.len).toFixed(1) + '/' + (p.beacon.dz * p.beacon.len).toFixed(1)] : [])].join(',')).join(' ; '));
      for (const p of poles) {
        const y0 = Y, b = cell.main, l = cell.lens;
        const ped = p.peds.length > 0;
        stats.poles++; sigPoles.push({ x: p.x, z: p.z, c: cell, mast: p.mast });
        { // shared S.signalPoles (addendum 3): armYaw = game yaw of the arm direction (0 north, +90 west), radians; armYawDeg too.
          const al = p.arms.map((a) => ({ yaw: Math.atan2(-a.dx, -a.dz), len: a.len })).concat(p.beacon ? [{ yaw: Math.atan2(-p.beacon.dx, -p.beacon.dz), len: p.beacon.len }] : []);
          const m = al.reduce((r, a) => (!r || a.len > r.len ? a : r), null);
          const yd = (r) => ((r * 180 / Math.PI) % 360 + 360) % 360;
          (S.signalPoles || (S.signalPoles = [])).push({ x: p.x, z: p.z, h: p.mast ? 7.4 : p.top ? 4.6 : 3.3, mast: !!p.mast, armYaw: m ? m.yaw : null, armYawDeg: m ? yd(m.yaw) : null, armLen: m ? m.len : 0, armY: 6.25,
            arms: al.map((a) => ({ armYaw: a.yaw, armYawDeg: yd(a.yaw), armLen: a.len })) });
        }
        geo.occupy(p.x, p.z, p.mast ? 1.0 : 0.6); S.circ(p.x, p.z, p.mast ? 0.2 : 0.1, p.mast ? 7 : 3.5);
        if (p.mast) {
          stats.mast++;
          K.mastPole(b, p.x, y0 - 0.1, p.z);
          for (const a of p.arms) {
            const ay = y0 + 6.25, rise = 0.045;
            K.arm(b, [p.x, ay, p.z], [p.x + a.dx * a.len, ay + a.len * rise, p.z + a.dz * a.len]);
            K.rod(b, [p.x, ay + 0.75, p.z], [p.x + a.dx * a.len * 0.45, ay + a.len * 0.45 * rise + 0.02, p.z + a.dz * a.len * 0.45]);
            for (const s of a.heads) {
              const hx = p.x + a.dx * s, hz = p.z + a.dz * s, hy = ay + s * rise;
              K.hanger(b, hx, hy - 0.12, hz);
              K.head3(b, l, hx, hy - 0.83, hz, a.ry, a.green ? 'g' : 'r', true);
              stats.heads++;
            }
            if (a.name) {
              const nx = p.x + a.dx * a.name.s, nz = p.z + a.dz * a.name.s, ny = ay + a.name.s * rise - 0.4;
              K.plate(b, nx, ny, nz, a.ry, a.name.w, 0.42, atlas.blade(a.name.n), 'single');
              stats.overhead++;
            }
          }
          if (p.beacon) {
            const { dx, dz, len } = p.beacon, ay = y0 + 6.25;
            K.arm(b, [p.x, ay, p.z], [p.x + dx * len, ay + 0.3, p.z + dz * len]);
            const hx = p.x + dx * len, hz = p.z + dz * len;
            K.hanger(b, hx, ay + 0.1, hz);
            for (let k = 0; k < 4; k++) K.head1(b, l, hx, ay - 0.35, hz, k * Math.PI / 2 + Math.atan2(dx, dz));
            stats.heads += 4;
          }
        } else {
          K.pedPost(b, p.x, y0 - 0.1, p.z, p.top ? 3.55 : 3.3);
          if (p.top) { K.head3(b, l, p.x, y0 + 3.45 + 0.58, p.z, p.top.ry, p.top.green ? 'g' : 'r', false); stats.heads++; }
        }
        const rP = p.mast ? 0.15 : 0.08;
        for (const h of p.heads) { // side-mounted head at ~3.3 m
          const hx = p.x + h.fx * (rP + 0.16), hz = p.z + h.fz * (rP + 0.16);
          K.head3(b, l, hx, y0 + 3.35, hz, h.ry, h.green ? 'g' : 'r', false); stats.heads++;
        }
        // ped heads (one per crosswalk end, de-duplicated by direction)
        const done = [];
        for (const pd of p.peds) {
          if (done.some((d) => d.fx * pd.fx + d.fz * pd.fz > 0.9)) continue; done.push(pd);
          const ry = Math.atan2(pd.fx, pd.fz);
          const hx = p.x + pd.fx * (rP + 0.2), hz = p.z + pd.fz * (rP + 0.2);
          const walk = !flashing && isGreen(pd.fx, pd.fz);
          K.bracket(b, p.x + pd.fx * (rP + 0.05), y0 + 2.75, p.z + pd.fz * (rP + 0.05), ry);
          K.pedHead(b, l, hx, y0 + 2.75, hz, ry, flashing ? 'pedDW' : walk ? 'pedW' : 'pedDWb'); stats.ped++;
          // APS push button + R10-3 plate on the pole, facing the waiting pedestrian (outward)
          const bry = Math.atan2(pd.wx, pd.wz);
          const bx = p.x + pd.wx * (rP + 0.04), bz = p.z + pd.wz * (rP + 0.04);
          K.aps(b, bx, y0 + 1.05, bz, bry);
          K.plate(b, bx + pd.wx * 0.01, y0 + 1.42, bz + pd.wz * 0.01, bry, 0.23, 0.3, atlas.rect('pushbtn'), 'face');
        }
        if (!cabDone && p.mast) { // controller cabinet behind one mast pole
          const ox = p.x - cx, oz = p.z - cz, L = Math.hypot(ox, oz) || 1;
          for (const k of [2.0, 2.8, 3.6]) {
            const x = p.x + ox / L * k, z = p.z + oz / L * k;
            if (valid(x, z, 0.8)) {
              const ry = Math.atan2(cx - x, cz - z);
              K.cabinet(b, x, y0, z, ry);
              geo.occupy(x, z, 1.0); S.boxC(x, z, 1.0, 0.65, ry, 1.6); cabDone = true; break;
            }
          }
        }
      }
    }
  }

  function poleSpot(e, wx, wz) {
    const px = -wz, pz = wx;
    for (const k of [0.7, 1.3, 2.0, 2.8, 3.6]) for (const s of [1.2, -1.2, 0, 2.0, -2.0, 3.0, -3.0]) {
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
      if (geo.roadClear(px, pz, { service: false }) > 0.3 && !geo.inBuilding(px, pz, 0.3) && geo.railClear(px, pz) > 5 && !S.inKeepOut(px, pz) && geo.footClear(px, pz, ['crossing'], 4) > 0.2) spot = [px, pz];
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
      K.signPost(c.main, best[0], Y - 0.1, best[1], 3.45);
      [[A, 3.12], [B, 2.9]].forEach(([n, y]) => {
        if (!atlas.has(n.name)) return;
        const ry = Math.atan2(-n.uz, n.ux) ; // plate long axis along the street: plate normal ⟂ street
        K.plate(c.main, best[0] + n.ux * 0.5, Y + y, best[1] + n.uz * 0.5, ry, 0.95, 0.18, atlas.blade(n.name), 'double');
        K.bladeCap(c.main, best[0], Y + y, best[1]);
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
        K.plate(b, p.x + fx * off, Y + yc, p.z + fz * off, pl.ry, w, h, atlas.rect(pl.kind), g.one ? 'face' : 'single');
        stats.signs++;
      }
    }
    if (!p.sig) K.signPost(b, p.x, Y - 0.1, p.z, top + 0.25);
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
  if (RECENTRED.length) console.log(`[signals-signs] re-centred: ${RECENTRED.join('; ')}`);
  for (const l of POLELOG) console.log('[signals-signs-poles] ' + l);
  for (const [j, t] of TABLE) console.log(`[signals-signs-table] ${j} | ${t.map((r) => r.join(' ')).join(' ; ')}`);
  console.log(`[module streetscape/signals-signs-stats] junctions ${stats.junctions} poles ${stats.poles} (mast ${stats.mast}) heads ${stats.heads} ped ${stats.ped} detPoles ${stats.det || 0} pedestals ${stats.pedestal || 0} signalPoles ${(S.signalPoles || []).length} (mast arms ${(S.signalPoles || []).filter((p) => p.mast && p.armLen > 0).length}) signs ${stats.signs} blades ${stats.blades} overhead ${stats.overhead}, total ${Math.round(tris / 1000)}k tris, near ${Math.round((mainMesh.geometry.attributes.position.count + lensMesh.geometry.attributes.position.count) / 3000)}k, skipped ${stats.skipped.length}${stats.skipped.length ? ' [' + stats.skipped.join('; ') + ']' : ''}, ${(performance.now() - t0).toFixed(0)} ms`);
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

// ---------------------------------------------------------------- hardware kit: Blender parts, or JS primitives (?noglb)
function kit(GP, atlas) {
  const LZ = (x, y, z, ry, dx, dy, dz) => { const c = Math.cos(ry), s = Math.sin(ry); return [x + c * dx + s * dz, y + dy, z - s * dx + c * dz]; };
  const lensState = (state, k) => (state === k ? ON[k] : OFF[k]);
  if (GP) {
    const P = GP;
    return {
      mastPole: (b, x, y, z) => b.part(P.mastPole, x, y, z, 0),
      arm: (b, p0, p1) => b.partSeg(P.arm, p0, p1),
      rod: (b, p0, p1) => b.partSeg(P.rod, p0, p1),
      hanger: (b, x, y, z) => b.part(P.hanger, x, y, z, 0),
      bracket: (b, x, y, z, ry) => b.part(P.bracket, x, y, z, ry),
      pedPost: (b, x, y, z, h) => b.part(P.pedPost, x, y, z, 0, [1, h / 3.3, 1]),
      signPost: (b, x, y, z, h) => b.partSeg(P.signPost, [x, y, z], [x, y + h, z]),
      bladeCap: (b, x, y, z) => b.part(P.bladeCap, x, y, z, 0),
      aps: (b, x, y, z, ry) => b.part(P.aps, x, y, z, ry),
      cabinet: (b, x, y, z, ry) => b.part(P.cabinet, x, y, z, ry),
      plate: (b, x, y, z, ry, w, h, uv, kind) => b.part(kind === 'double' ? P.blank2 : kind === 'face' ? P.face : P.blank, x, y, z, ry, [w, h, 1], { uv }),
      head3(b, l, x, y, z, ry, state, border) {
        b.part(border ? P.head3b : P.head3, x, y, z, ry);
        ['r', 'y', 'g'].forEach((k, i) => { const d = LZ(x, y, z, ry, 0, 0.34 - i * 0.34, 0.124); l.part(P.lens, d[0], d[1], d[2], ry, [0.145, 0.145, 1], { col: lensState(state, k) }); });
      },
      head1(b, l, x, y, z, ry) { const c = LZ(x, y, z, ry, 0, 0, 0.12); b.part(P.head1, c[0], c[1], c[2], ry); const d = LZ(x, y, z, ry, 0, 0, 0.245); l.part(P.lens, d[0], d[1], d[2], ry, [0.145, 0.145, 1], { col: ON.r }); },
      pedHead(b, l, x, y, z, ry, kind) { b.part(P.pedHead, x, y, z, ry); const d = LZ(x, y, z, ry, 0, 0, 0.102); l.part(P.face, d[0], d[1], d[2], ry, [0.42, 0.37, 1], { uv: atlas.rect(kind) }); },
    };
  }
  return {
    mastPole(b, x, y, z) { b.cyl(PARTS.cyl8, x, y, z, 0.24, 0.55, POLE); b.cyl(PARTS.cylT, x, y + 0.55, z, 0.16, 6.8, POLE); b.cyl(PARTS.cyl8, x, y + 7.35, z, 0.13, 0.08, POLE); },
    arm: (b, p0, p1) => b.seg(PARTS.cylT, p0, p1, 0.1, POLE),
    rod: (b, p0, p1) => b.seg(PARTS.cyl8, p0, p1, 0.022, POLE),
    hanger: (b, x, y, z) => b.box(x, y, z, 0.06, 0.24, 0.06, 0, POLE),
    bracket: (b, x, y, z, ry) => b.box(x, y, z, 0.08, 0.08, 0.12, ry, POLE),
    pedPost(b, x, y, z, h) { b.cyl(PARTS.cyl8, x, y, z, 0.15, 0.4, POLE); b.cyl(PARTS.cyl8, x, y + 0.4, z, 0.07, h - 0.45, POLE); b.cyl(PARTS.cyl8, x, y + h - 0.05, z, 0.085, 0.05, POLE); },
    signPost: (b, x, y, z, h) => b.cyl(PARTS.cyl8, x, y, z, 0.03, h, GALV),
    bladeCap: (b, x, y, z) => b.box(x, y, z, 0.06, 0.05, 0.06, 0, GALV),
    aps(b, x, y, z, ry) { b.box(x, y, z, 0.12, 0.2, 0.07, ry, 0x34373a); b.disc(x + Math.sin(ry) * 0.037, y - 0.03, z + Math.cos(ry) * 0.037, ry, 0.03, 0xc8c8c0); },
    cabinet(b, x, y, z, ry) { b.box(x, y + 0.05, z, 1.15, 0.1, 0.75, ry, 0xa9a69e); b.box(x, y + 0.85, z, 0.95, 1.5, 0.6, ry, CAB); b.box(x, y + 1.63, z, 1.0, 0.06, 0.66, ry, CAB); },
    plate: (b, x, y, z, ry, w, h, uv, kind) => b.signPlate(x, y, z, ry, w, h, uv, kind === 'single' ? 0.01 : 0, kind === 'face', kind === 'double'),
    head3(b, l, x, y, z, ry, state, border) {
      b.box(x, y, z, 0.36, 1.06, 0.24, ry, SIGC);
      const bp = LZ(x, y, z, ry, 0, 0, -0.125); if (border) b.box(bp[0], bp[1], bp[2], 0.62, 1.3, 0.02, ry, YEL);
      const bq = LZ(x, y, z, ry, 0, 0, -0.118); b.box(bq[0], bq[1], bq[2], border ? 0.55 : 0.58, border ? 1.23 : 1.26, 0.022, ry, 0x111111);
      ['r', 'y', 'g'].forEach((k, i) => { const dy = 0.34 - i * 0.34; const v = LZ(x, y, z, ry, 0, dy, 0.12); b.visor(v[0], v[1], v[2], ry, 0.165, 0.24, SIGC); const d = LZ(x, y, z, ry, 0, dy, 0.122); l.disc(d[0], d[1], d[2], ry, 0.145, lensState(state, k)); });
    },
    head1(b, l, x, y, z, ry) { const c = LZ(x, y, z, ry, 0, 0, 0.12); b.box(c[0], c[1], c[2], 0.36, 0.38, 0.24, ry, YEL); const v = LZ(x, y, z, ry, 0, 0, 0.24); b.visor(v[0], v[1], v[2], ry, 0.165, 0.22, SIGC); const d = LZ(x, y, z, ry, 0, 0, 0.242); l.disc(d[0], d[1], d[2], ry, 0.145, ON.r); },
    pedHead(b, l, x, y, z, ry, kind) { b.box(x, y, z, 0.47, 0.43, 0.2, ry, SIGC); const t = LZ(x, y, z, ry, 0, 0.215, 0.11); b.box(t[0], t[1], t[2], 0.48, 0.02, 0.22, ry, SIGC); const d = LZ(x, y, z, ry, 0, 0, 0.102); l.plate(d[0], d[1], d[2], ry, 0.42, 0.37, atlas.rect(kind)); },
  };
}
