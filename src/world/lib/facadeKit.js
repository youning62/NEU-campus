// Cross-region facade kit (owned by the model lead; read-only for building agents).
// Turns a facade-spec JSON (written with the photo-to-model skill, see .claude/skills/photo-to-model/SKILL.md)
// into real geometry: recessed windows with reveals, glass, mullions, sills, lintels, string courses, cornice,
// parapet/coping, pilasters, rustication base, entrances with doors/canopies/steps/signs.
//
// Usage (inside src/world/b/<region>/<slug>.js):
//   import { Kit } from '../../lib/facadeKit.js';
//   const kit = new Kit(ctx, { seed: 'snell-library' });
//   kit.facade([x0, z0], [x1, z1], spec, { y0: 0, y1: 19.5 });   // a = LEFT end as seen from OUTSIDE (outward normal = right-hand side when walking a->b... see below)
//   kit.building(poly, { height: 19.5, specs: { default: specA, 2: specB }, roof: { color: '#8a8a88' } });
//   kit.box(...), kit.prism(...)  // extra massing with kit materials
//   kit.flush();                  // ONE mesh per material (typically 5-9 draw calls); also wires night lighting
//
// Orientation: a facade goes from a to b; looking at it from OUTSIDE, a is on the left and b on the right.
// Outward normal n = (-t.z, t.x) with t = (b - a)/|b - a|.  For a footprint ring this is the case when the ring is
// counter-clockwise in screen terms with z pointing down (i.e. signedArea(poly) < 0 using util.signedArea);
// Kit.building() handles orientation for you. This matches facade indices/a/b written by fetch_mapillary.py.
//
// Spec (all metres, colours hex; every field optional):
// {
//   wall:   { color: '#b9b2a4', material: 'brick'|'limestone'|'precast'|'concrete'|'stucco'|'metal'|'glass', brick?: { course: 0.0762, bond: 'running'|'flemish' } },
//   trim:   { color: '#d8d2c4' },                       // default colour for sills, bands, cornice, coping
//   base:   { h: 1.2, color: '#8d8a84', depth: 0.06, rusticated: false },
//   ground_h: 4.5, floor_h: 3.6, floors: 5,             // or floor_heights: [4.5, 3.6, 3.6, 3.6, 3.6]
//   bays:   { count: 12, width: 3.75, first_edge_x: 1.4, skip: [5] },   // skip = bay indices without windows
//   window: { w: 1.6, sill: 0.9, head: 2.7, type: 'punched'|'ribbon'|'curtain'|'arched'|'none', recess: 0.15,
//             frame: '#2c2c2c', glass: '#3b4652', mullions: { v: 1, h: 1 }, sill_depth: 0.06, lintel: true, pair: 0 },
//   floor_overrides: { "0": { window: { ... }, bays: { ... } }, "5": { ... } },
//   bands:  [{ y: 4.5, h: 0.3, depth: 0.06, color: '#d8d2c4' }],
//   cornice:{ h: 0.6, depth: 0.45, color: '#d8d2c4' },   // at top of wall (y1)
//   parapet:{ h: 1.0, color?: wall, coping: true },
//   pilasters: { w: 0.6, depth: 0.12, color?: '#...', from: 0, to?: y1 },   // a pier at every bay edge
//   curtain: { mullion_w: 0.08, module_w: 1.5, transom_h: [1.2], spandrel: '#4a5560', frame: '#9aa0a6' }, // type 'curtain'
//   entrances: [{ x: 23.2, w: 3.6, h: 3.2, type: 'door'|'double'|'revolving'|'arch'|'opening', recess: 0.6,
//                 door: '#3a2e25', glass: true, steps: 3, canopy: { depth: 2.0, h: 0.35, color: '#2b2b2b' },
//                 sign: { text: 'ELL HALL', y: 3.6, h: 0.45, color: '#2b2b2b', bg: null, font: 'bold 64px serif' } }],
//   signs: [{ text: 'Snell Library', x: 10, y: 6, h: 0.8, color: '#fff', bg: '#c8102e', depth: 0.05 }],
//   lit: 0.35,                                            // share of windows lit at night
// }
import { canvasTexture, signedArea, rng, textTexture } from '../../core/util.js';

const MAT_CACHE = new Map();
const TEX_CACHE = new Map();

function texFor(THREE, kind) {
  if (TEX_CACHE.has(kind)) return TEX_CACHE.get(kind);
  let t = null;
  // greyscale detail maps (tinted by material colour); 1 texture repeat = 2 m (uv are metres -> repeat 0.5)
  if (kind === 'brick' || kind === 'flemish') {
    t = canvasTexture(512, 512, (g, w, h) => {
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);  // mortar
      const R = rng(7);
      const cr = 26.25; // 2 m / 0.0762 m courses -> 26.25 courses per 512 px
      const ch = h / cr, bw = (0.2032 / 2) * w; // brick 8in long
      for (let r = 0; r < Math.ceil(cr); r++) {
        const off = kind === 'flemish' ? (r % 2) * bw * 0.75 : (r % 2) * bw * 0.5;
        for (let x = -bw + off; x < w; x += kind === 'flemish' ? bw * 0.75 : bw) {
          const v = 150 + R() * 70;
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.fillRect(x + 1.5, r * ch + 1.5, (kind === 'flemish' ? bw * 0.75 : bw) - 3, ch - 3);
        }
      }
    }, { srgb: false });
  } else if (kind === 'limestone' || kind === 'precast' || kind === 'concrete' || kind === 'stucco') {
    const joints = kind === 'limestone' ? [0.6, 1.2] : kind === 'precast' ? [1.5, 2.0] : null;
    t = canvasTexture(512, 512, (g, w, h) => {
      const R = rng(kind.length * 13);
      g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) { const v = 200 + R() * 55; g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.fillRect(R() * w, R() * h, 2 + R() * 6, 2 + R() * 6); }
      if (joints) {
        g.strokeStyle = 'rgba(120,120,120,0.55)'; g.lineWidth = 2;
        const jh = (joints[0] / 2) * h, jw = (joints[1] / 2) * w;
        for (let y = 0, r = 0; y <= h; y += jh, r++) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
          for (let x = (r % 2) * jw * 0.5; x <= w; x += jw) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + jh); g.stroke(); }
        }
      }
    }, { srgb: false });
  }
  if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); }
  TEX_CACHE.set(kind, t);
  return t;
}

/** Shared material cache: kitMaterial(THREE, 'wall', '#b9b2a4', 'brick') etc. */
export function kitMaterial(THREE, role, color, kind = '') {
  const key = `${role}|${color}|${kind}`;
  if (MAT_CACHE.has(key)) return MAT_CACHE.get(key);
  let m;
  if (role === 'glass' || role === 'glassLit') {
    // no env map in this game -> metallic glass renders black; fake sky reflection with a cool day-time emissive
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.05 });
    m.emissive = new THREE.Color(color).lerp(new THREE.Color('#9fb4c8'), 0.45);
    m.emissiveIntensity = 0.32;
    m.userData.dayEmissive = m.emissive.clone(); m.userData.dayIntensity = 0.32;
    if (role === 'glassLit') m.userData.nightEmissive = 1.1;
  } else if (role === 'frame') {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.4 });
  } else if (role === 'sign') {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  } else {
    const map = kind ? texFor(THREE, kind) : null;
    m = new THREE.MeshStandardMaterial({ color, roughness: kind === 'metal' ? 0.45 : 0.88, metalness: kind === 'metal' ? 0.5 : 0, map });
  }
  m.name = key;
  MAT_CACHE.set(key, m);
  return m;
}

// ---- geometry accumulator --------------------------------------------------------------------------------
class Bucket {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c, n, ua, ub, uc) {
    // auto-fix winding so the face's front side agrees with the given normal
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.uv.push(...ua, ...ub, ...uc);
  }
}

export class Kit {
  constructor(ctx, { seed = 'kit', parent = null, castShadow = true } = {}) {
    this.ctx = ctx; this.THREE = ctx.THREE; this.parent = parent || ctx.scene;
    this.buckets = new Map(); this.R = rng(seed); this.castShadow = castShadow; this.signs = [];
  }
  bucket(role, color, kind = '') {
    const key = `${role}|${color}|${kind}`;
    if (!this.buckets.has(key)) this.buckets.set(key, { mat: kitMaterial(this.THREE, role, color, kind), b: new Bucket(), role });
    return this.buckets.get(key).b;
  }

  // Local facade frame: origin a, t along facade, n outward, y up. L(u, y, w) -> world [x, y, z]
  frame(a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const t = [dx / len, dz / len], n = [-t[1], t[0]];
    return { len, t, n, L: (u, y, w) => [a[0] + t[0] * u + n[0] * w, y, a[1] + t[1] * u + n[1] * w] };
  }

  // axis-aligned (in facade frame) quad. face: 'n' (faces outward), 's' (inward), 'l','r' (facing -t/+t), 'u','d'
  quad(F, bk, face, u0, u1, y0, y1, w0, w1) {
    const { L, t, n } = F;
    let P, N, UV;
    if (face === 'n' || face === 's') {
      const w = face === 'n' ? w1 : w0;
      P = [L(u0, y0, w), L(u1, y0, w), L(u1, y1, w), L(u0, y1, w)];
      N = face === 'n' ? [n[0], 0, n[1]] : [-n[0], 0, -n[1]];
      UV = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
      if (face === 's') { P.reverse(); UV.reverse(); }
    } else if (face === 'l' || face === 'r') {
      const u = face === 'l' ? u0 : u1;
      P = [L(u, y0, w1), L(u, y0, w0), L(u, y1, w0), L(u, y1, w1)];
      N = face === 'l' ? [-t[0], 0, -t[1]] : [t[0], 0, t[1]];
      UV = [[w1, y0], [w0, y0], [w0, y1], [w1, y1]];
      if (face === 'r') { P.reverse(); UV.reverse(); }
    } else {
      const y = face === 'u' ? y1 : y0;
      P = [L(u0, y, w1), L(u1, y, w1), L(u1, y, w0), L(u0, y, w0)];
      N = face === 'u' ? [0, 1, 0] : [0, -1, 0];
      UV = [[u0, w1], [u1, w1], [u1, w0], [u0, w0]];
      if (face === 'd') { P.reverse(); UV.reverse(); }
    }
    bk.tri(P[0], P[1], P[2], N, UV[0], UV[1], UV[2]);
    bk.tri(P[0], P[2], P[3], N, UV[0], UV[2], UV[3]);
  }
  // box in facade frame; faces: string of which faces to emit (default all but back 's')
  fbox(F, bk, u0, u1, y0, y1, w0, w1, faces = 'nlrud') {
    for (const f of faces) this.quad(F, bk, f, u0, u1, y0, y1, w0, w1);
  }

  // ---- a facade --------------------------------------------------------------------------------------
  facade(a, b, spec = {}, { y0 = 0, y1 = null } = {}) {
    const F = this.frame(a, b), W = F.len;
    const S = spec;
    const wallC = S.wall?.color || '#b9b2a4', wallK = S.wall?.material === 'brick' ? (S.wall?.brick?.bond === 'flemish' ? 'flemish' : 'brick') : (S.wall?.material || '');
    const trimC = S.trim?.color || '#d8d2c4';
    const floors = floorList(S, y1 != null ? y1 - y0 : null);
    const top = y1 != null ? y1 : y0 + floors.reduce((s, f) => s + f, 0);
    const wallB = this.bucket('wall', wallC, wallK === 'glass' ? '' : wallK);
    const trimB = this.bucket('trim', trimC, 'limestone');
    const lit = S.lit ?? 0.35;

    if (S.wall?.material === 'glass' || S.window?.type === 'curtain') {
      this.curtainWall(F, S, y0, top);
    } else {
      // openings per floor -> wall strips with holes, reveals, glass, frames, sills
      let y = y0;
      floors.forEach((fh, fi) => {
        const ov = S.floor_overrides?.[fi] || S.floor_overrides?.[String(fi)] || {};
        const win = { ...DEF_WIN, ...(S.window || {}), ...(ov.window || {}) };
        const bays = { ...(S.bays || {}), ...(ov.bays || {}) };
        const holes = [];
        if (win.type !== 'none') {
          const bw = bays.width || (bays.count ? W / bays.count : 3.0);
          const n = bays.count || Math.max(1, Math.floor(W / bw));
          const x0 = bays.first_edge_x ?? (W - n * bw) / 2;
          for (let k = 0; k < n; k++) {
            if (bays.skip?.includes(k)) continue;
            const cx = x0 + (k + 0.5) * bw;
            const ww = win.type === 'ribbon' ? bw - (S.pilasters?.w || 0.25) : Math.min(win.w, bw - 0.2);
            const h0 = y + win.sill, h1 = y + Math.min(win.head, fh - 0.15);
            if (h1 - h0 < 0.3) continue;
            const ents = (S.entrances || []).filter((e) => fi === 0 && Math.abs(e.x - cx) < (e.w + ww) / 2 + 0.2);
            if (ents.length) continue;
            holes.push([cx - ww / 2, cx + ww / 2, h0, h1, win]);
          }
        }
        // entrances on ground floor become holes too
        if (fi === 0) for (const e of S.entrances || []) holes.push([e.x - e.w / 2, e.x + e.w / 2, y0, y0 + e.h, { entrance: e }]);
        this.wallWithHoles(F, wallB, 0, W, y, y + fh, holes);
        for (const h of holes) {
          if (h[4].entrance) this.entrance(F, h[4].entrance, y0, wallB, trimB);
          else this.window(F, h, trimB, wallB, this.R() < lit);
        }
        y += fh;
      });
      if (top > y + 0.01) this.quad(F, wallB, 'n', 0, W, y, top, 0, 0);
    }
    // base / plinth
    if (S.base?.h) {
      const bb = this.bucket('trim', S.base.color || '#8d8a84', 'limestone');
      const d = S.base.depth ?? 0.06;
      // split the plinth around entrances
      const cuts = (S.entrances || []).map((e) => [e.x - e.w / 2, e.x + e.w / 2]).sort((p, q) => p[0] - q[0]);
      let u = -d;
      for (const [ca, cb] of cuts) { if (ca > u) this.fbox(F, bb, u, ca, y0 - 0.3, y0 + S.base.h, 0, d, 'nudlr'); u = Math.max(u, cb); }
      if (u < W + d) this.fbox(F, bb, u, W + d, y0 - 0.3, y0 + S.base.h, 0, d, 'nudlr');
    }
    // pilasters
    if (S.pilasters && S.bays) {
      const pb = S.pilasters.color ? this.bucket('trim', S.pilasters.color, 'limestone') : wallB;
      const bw = S.bays.width || W / (S.bays.count || 1);
      const n = S.bays.count || Math.floor(W / bw);
      const x0 = S.bays.first_edge_x ?? (W - n * bw) / 2;
      const pw = S.pilasters.w || 0.5, pd = S.pilasters.depth || 0.12;
      for (let k = 0; k <= n; k++) {
        const x = x0 + k * bw;
        if (x - pw / 2 < -0.01 || x + pw / 2 > W + 0.01) continue;
        // a pilaster never covers an entrance: start it above the entrance head instead
        const ent = (S.entrances || []).find((e) => Math.abs(e.x - x) < e.w / 2 + pw / 2);
        const pf = ent ? Math.max(S.pilasters.from || 0, ent.h + 0.3) : (S.pilasters.from || 0);
        this.fbox(F, pb, x - pw / 2, x + pw / 2, y0 + pf, S.pilasters.to ?? top, 0, pd, ent ? 'nlrud' : 'nlru');
      }
    }
    for (const bd of S.bands || []) {
      const bb = this.bucket('trim', bd.color || trimC, 'limestone');
      this.fbox(F, bb, -(bd.depth || 0.06), W + (bd.depth || 0.06), y0 + bd.y, y0 + bd.y + (bd.h || 0.3), 0, bd.depth || 0.06, 'nud');
    }
    let crest = top;
    if (S.parapet?.h) {
      const pc = S.parapet.color || wallC;
      this.fbox(F, this.bucket('wall', pc, pc === wallC ? wallK : ''), 0, W, top, top + S.parapet.h, -0.3, 0, 'nus');
      crest = top + S.parapet.h;
      if (S.parapet.coping !== false) this.fbox(F, trimB, -0.05, W + 0.05, crest, crest + 0.12, -0.35, 0.05, 'nud');
    }
    if (S.cornice?.h) {
      const cb = this.bucket('trim', S.cornice.color || trimC, 'limestone');
      const d = S.cornice.depth || 0.4, h = S.cornice.h;
      // stepped profile: 3 tiers
      this.fbox(F, cb, -d * 0.3, W + d * 0.3, top - h, top - h * 0.6, 0, d * 0.3, 'nud');
      this.fbox(F, cb, -d * 0.6, W + d * 0.6, top - h * 0.6, top - h * 0.25, 0, d * 0.6, 'nud');
      this.fbox(F, cb, -d, W + d, top - h * 0.25, top, 0, d, 'nud');
    }
    for (const s of S.signs || []) this.sign(F, s, y0);
    return { frame: F, top: crest };
  }

  wallWithHoles(F, bk, u0, u1, y0, y1, holes) {
    // horizontal slicing at all hole y-boundaries; in each slice emit the wall spans between holes
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((y) => y >= y0 && y <= y1).sort((p, q) => p - q);
    for (let i = 0; i < ys.length - 1; i++) {
      const ya = ys[i], yb = ys[i + 1];
      const cut = holes.filter((h) => h[2] <= ya + 1e-6 && h[3] >= yb - 1e-6).map((h) => [h[0], h[1]]).sort((p, q) => p[0] - q[0]);
      let u = u0;
      for (const [ha, hb] of cut) { if (ha > u) this.quad(F, bk, 'n', u, ha, ya, yb, 0, 0); u = Math.max(u, hb); }
      if (u < u1) this.quad(F, bk, 'n', u, u1, ya, yb, 0, 0);
    }
  }

  window(F, [ua, ub, ya, yb, win], trimB, wallB, isLit) {
    const r = win.recess ?? 0.15;
    // reveals
    this.quad(F, wallB, 'r', ua - 0.001, ua, ya, yb, -r, 0); // left jamb faces +t
    this.quad(F, wallB, 'l', ub, ub + 0.001, ya, yb, -r, 0);
    this.quad(F, wallB, 'u', ua, ub, ya - 0.001, ya, -r, 0);
    this.quad(F, wallB, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    const gb = this.bucket(isLit ? 'glassLit' : 'glass', win.glass || '#3b4652');
    if (win.type === 'arched') {
      const rad = (ub - ua) / 2, yc = yb - rad;
      this.quad(F, gb, 'n', ua, ub, ya, yc, -r, -r);
      const segs = 8;
      for (let k = 0; k < segs; k++) {
        const a0 = Math.PI * (k / segs), a1 = Math.PI * ((k + 1) / segs);
        const p = (a) => F.L((ua + ub) / 2 - Math.cos(a) * rad, yc + Math.sin(a) * rad, -r);
        const c = F.L((ua + ub) / 2, yc, -r), N = [F.n[0], 0, F.n[1]];
        gb.tri(c, p(a0), p(a1), N, [0, 0], [0, 0], [0, 0]);
      }
      // fill the corners above the arch with wall
      for (let k = 0; k < segs; k++) {
        const a0 = Math.PI * (k / segs), a1 = Math.PI * ((k + 1) / segs);
        const p = (a) => F.L((ua + ub) / 2 - Math.cos(a) * rad, yc + Math.sin(a) * rad, 0);
        const corner = k < segs / 2 ? F.L(ua, yb, 0) : F.L(ub, yb, 0), N = [F.n[0], 0, F.n[1]];
        wallB.tri(corner, p(a1), p(a0), N, [0, 0], [0, 0], [0, 0]);
      }
    } else {
      this.quad(F, gb, 'n', ua, ub, ya, yb, -r, -r);
    }
    const fb = this.bucket('frame', win.frame || '#2c2c2c');
    const fw = 0.06, fd = 0.05;
    // perimeter frame
    this.fbox(F, fb, ua, ub, ya, ya + fw, -r, -r + fd, 'nu');
    this.fbox(F, fb, ua, ub, yb - fw, yb, -r, -r + fd, 'nd');
    this.fbox(F, fb, ua, ua + fw, ya, yb, -r, -r + fd, 'nr');
    this.fbox(F, fb, ub - fw, ub, ya, yb, -r, -r + fd, 'nl');
    const mv = win.mullions?.v ?? (ub - ua > 1.4 ? 1 : 0), mh = win.mullions?.h ?? ((yb - ya) > 1.6 ? 1 : 0);
    for (let k = 1; k <= mv; k++) { const u = ua + ((ub - ua) * k) / (mv + 1); this.fbox(F, fb, u - fw / 2, u + fw / 2, ya, yb, -r, -r + fd, 'nlr'); }
    for (let k = 1; k <= mh; k++) { const y = ya + ((yb - ya) * k) / (mh + 1) + (win.type === 'punched' ? (yb - ya) * 0.1 : 0); this.fbox(F, fb, ua, ub, y - fw / 2, y + fw / 2, -r, -r + fd, 'nud'); }
    if ((win.sill_depth ?? 0.06) > 0 && win.type !== 'ribbon') {
      const sd = win.sill_depth ?? 0.06;
      this.fbox(F, trimB, ua - 0.08, ub + 0.08, ya - 0.08, ya, -r, sd, 'nlrud');
    }
    if (win.lintel) this.fbox(F, trimB, ua - 0.1, ub + 0.1, yb, yb + 0.25, 0, 0.03, 'nlrd');
  }

  entrance(F, e, y0, wallB, trimB) {
    const r = e.recess ?? 0.5, ua = e.x - e.w / 2, ub = e.x + e.w / 2, yb = y0 + e.h;
    this.quad(F, wallB, 'r', ua - 0.001, ua, y0, yb, -r, 0);
    this.quad(F, wallB, 'l', ub, ub + 0.001, y0, yb, -r, 0);
    this.quad(F, wallB, 'd', ua, ub, yb, yb + 0.001, -r, 0);
    if (e.type !== 'opening') {
      const glass = e.glass !== false;
      const db = glass ? this.bucket('glassLit', '#4a5560') : this.bucket('frame', e.door || '#3a2e25');
      this.quad(F, db, 'n', ua, ub, y0, yb, -r, -r);
      const fb = this.bucket('frame', e.door || '#2c2c2c');
      const leaves = e.type === 'double' ? 2 : e.type === 'revolving' ? 3 : Math.max(1, Math.round(e.w / 1.2));
      for (let k = 0; k <= leaves; k++) { const u = ua + (e.w * k) / leaves; this.fbox(F, fb, u - 0.05, u + 0.05, y0, yb, -r, -r + 0.06, 'nlr'); }
      this.fbox(F, fb, ua, ub, y0 + 2.2, y0 + 2.3, -r, -r + 0.06, 'nud');
    }
    if (e.steps) {
      const sb = this.bucket('trim', e.step_color || '#9a958c', 'limestone');
      for (let s = 0; s < e.steps; s++) {
        const d = (e.steps - s) * 0.32;
        this.fbox(F, sb, ua - 0.6, ub + 0.6, y0 - 0.15 + s * 0.16 - 0.16, y0 - 0.15 + (s + 1) * 0.16, 0, d, 'nlru');
      }
    }
    if (e.canopy) {
      const c = e.canopy, cb = this.bucket('frame', c.color || '#2b2b2b');
      this.fbox(F, cb, ua - 0.4, ub + 0.4, yb + 0.2, yb + 0.2 + (c.h || 0.3), 0, c.depth || 1.8, 'nlrud');
    }
    if (e.sign) this.sign(F, { ...e.sign, x: e.sign.x ?? e.x }, y0);
  }

  curtainWall(F, S, y0, y1) {
    const c = S.curtain || {}, W = F.len;
    const gb = this.bucket('glass', S.window?.glass || S.wall?.color || '#56656f');
    const gl = this.bucket('glassLit', S.window?.glass || S.wall?.color || '#56656f');
    const fb = this.bucket('frame', c.frame || '#9aa0a6');
    const mw = c.module_w || 1.5, n = Math.max(1, Math.round(W / mw)), du = W / n;
    const floors = floorList(S, y1 - y0);
    let y = y0;
    for (const fh of floors) {
      for (let k = 0; k < n; k++) this.quad(F, this.R() < (S.lit ?? 0.35) ? gl : gb, 'n', k * du, (k + 1) * du, y, y + fh, 0, 0);
      if (c.spandrel) this.quad(F, this.bucket('frame', c.spandrel), 'n', 0, W, y + fh - (c.spandrel_h || 0.9), y + fh, 0.005, 0.005);
      this.fbox(F, fb, 0, W, y - 0.05, y + 0.05, 0, 0.08, 'nud');
      for (const th of c.transom_h || []) this.fbox(F, fb, 0, W, y + th - 0.03, y + th + 0.03, 0, 0.06, 'nud');
      y += fh;
    }
    for (let k = 0; k <= n; k++) this.fbox(F, fb, k * du - (c.mullion_w || 0.08) / 2, k * du + (c.mullion_w || 0.08) / 2, y0, y1, 0, 0.1, 'nlr');
  }

  sign(F, s, y0) {
    const { texture, aspect } = textTexture(s.text, { font: s.font || 'bold 64px Helvetica, Arial, sans-serif', color: s.color || '#222', bg: s.bg || null, height: 96 });
    const THREE = this.THREE;
    const w = s.h * aspect;
    const g = new THREE.PlaneGeometry(w, s.h);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texture, transparent: !s.bg, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
    const p = F.L(s.x, y0 + s.y, (s.depth ?? 0.03) + 0.01);
    m.position.set(p[0], p[1], p[2]);
    m.rotation.y = Math.atan2(F.n[0], F.n[1]);
    this.parent.add(m);
    this.signs.push(m);
  }

  // ---- whole building from footprint -----------------------------------------------------------------
  /** poly: footprint ring [[x,z],...]; opts: { height, y0, specs: {default, <edgeIndex>: spec}, minLen, roof: {color, parapetH}, collider: true }
   *  Edge indices follow footprintEdges(poly) order (a->b with outward normal). Short edges (< minLen) get plain wall
   *  of the default spec's wall colour (no windows). Returns the edge list so callers can add signage. */
  building(poly, { height, y0 = 0, specs = {}, minLen = 0, roof = {}, collider = true } = {}) {
    const edges = footprintEdges(poly);
    edges.forEach((e, i) => {
      const spec = specs[i] || specs.default || {};
      const use = e.len >= minLen ? spec : { wall: spec.wall, window: { type: 'none' }, parapet: spec.parapet, cornice: spec.cornice, base: spec.base };
      this.facade(e.a, e.b, use, { y0, y1: y0 + height });
    });
    const THREE = this.THREE;
    const ring = signedArea(poly) < 0 ? poly : poly.slice().reverse();
    const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    const rg = new THREE.ShapeGeometry(shape);
    rg.rotateX(-Math.PI / 2); rg.translate(0, y0 + height + 0.02, 0);
    const rb = this.bucket('roof', roof.color || '#8c8c8a');
    const pos = rg.attributes.position, idx = rg.index.array;
    for (let k = 0; k < idx.length; k += 3) {
      const v = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]);
      rb.tri(v[0], v[2], v[1], [0, 1, 0], [v[0][0], v[0][2]], [v[2][0], v[2][2]], [v[1][0], v[1][2]]);
    }
    if (collider) this.ctx.colliders.addPolygon(poly, y0, y0 + height);
    return edges;
  }

  /** Emit everything accumulated: one Mesh per material. Night lighting for lit glass via ctx.time. */
  flush() {
    const THREE = this.THREE, meshes = [];
    for (const [, { mat, b, role }] of this.buckets) {
      if (!b.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.castShadow = this.castShadow && role !== 'glass' && role !== 'glassLit' && role !== 'frame';
      m.receiveShadow = true;
      m.matrixAutoUpdate = false; m.updateMatrix();
      this.parent.add(m); meshes.push(m);
    }
    const glassMats = [...new Set(meshes.map((m) => m.material).filter((m) => m.userData.dayEmissive))];
    const warm = new THREE.Color('#ffd49a');
    if (glassMats.length && this.ctx.time) this.ctx.time.onChange((t) => {
      for (const m of glassMats) {
        if (m.userData.nightEmissive) { m.emissive.copy(m.userData.dayEmissive).lerp(warm, t.night); m.emissiveIntensity = m.userData.dayIntensity * (1 - t.night) + m.userData.nightEmissive * t.night; }
        else m.emissiveIntensity = m.userData.dayIntensity * (1 - t.night * 0.85);
      }
    });
    this.buckets.clear();
    return meshes;
  }
}

const DEF_WIN = { w: 1.4, sill: 0.9, head: 2.6, type: 'punched', recess: 0.15, frame: '#2c2c2c', glass: '#3b4652' };

function floorList(S, total) {
  if (S.floor_heights) return S.floor_heights.slice();
  const fh = S.floor_h || S.floor_h_typ || 3.6, g = S.ground_h || fh;
  let n = S.floors || (total ? Math.max(1, Math.round((total - g) / fh) + 1) : 4);
  const out = [g];
  for (let i = 1; i < n; i++) out.push(fh);
  return out;
}

/** Footprint edges with consistent orientation (a = left end seen from outside). Collinear runs (< 3 deg) are merged.
 *  Returns [{i, a, b, len, nx, nz, az}] — az = compass azimuth of the outward normal. */
export function footprintEdges(poly) {
  let ring = poly.slice();
  if (ring.length > 2 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
  // outward normal n = (-t.z, t.x) requires signedArea < 0 (util.signedArea, x east / z south)
  if (signedArea(ring) > 0) ring = ring.reverse();
  // merge collinear vertices
  const keep = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[(i - 1 + ring.length) % ring.length], c = ring[i], q = ring[(i + 1) % ring.length];
    const a1 = Math.atan2(c[1] - p[1], c[0] - p[0]), a2 = Math.atan2(q[1] - c[1], q[0] - c[0]);
    let d = Math.abs(a2 - a1); if (d > Math.PI) d = 2 * Math.PI - d;
    if (d > (3 * Math.PI) / 180) keep.push(c);
  }
  const out = [];
  for (let i = 0; i < keep.length; i++) {
    const a = keep[i], b = keep[(i + 1) % keep.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], n = [-t[1], t[0]];
    out.push({ i, a, b, len, nx: n[0], nz: n[1], az: ((Math.atan2(n[0], -n[1]) * 180) / Math.PI + 360) % 360 });
  }
  return out;
}
