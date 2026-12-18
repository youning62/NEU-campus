// campusSouth kit: shared materials, procedural facade textures, geometry builders that batch per material.
import * as THREE from 'three';
import { signedArea, flatGeometry, mergeGeometries, addMerged, canvasTexture, rng, pointInPoly, centroid } from '../../core/util.js';

// ---------------------------------------------------------------- polygon helpers
export function cleanPoly(poly, minD = 0.35) {
  let pts = [];
  for (const p of poly) {
    const q = pts[pts.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > minD) pts.push([p[0], p[1]]);
  }
  if (pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < minD) pts.pop();
  // drop nearly collinear vertices
  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      if (Math.abs(cr) / L < 0.05) { pts.splice(i, 1); changed = true; break; }
    }
  }
  return pts;
}
/** orient so signedArea < 0 (then outward normal of edge (dx,dz) is (dz,-dx)/L) */
export function orient(poly) { return signedArea(poly) > 0 ? poly.slice().reverse() : poly.slice(); }

/** offset polygon outward by d (negative = inset). Miter with limit. */
export function offsetPoly(poly, d) {
  const p = orient(poly), n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    let e1x = b[0] - a[0], e1z = b[1] - a[1]; const l1 = Math.hypot(e1x, e1z) || 1; e1x /= l1; e1z /= l1;
    let e2x = c[0] - b[0], e2z = c[1] - b[1]; const l2 = Math.hypot(e2x, e2z) || 1; e2x /= l2; e2z /= l2;
    const n1x = -e1z, n1z = e1x, n2x = -e2z, n2z = e2x;
    let mx = n1x + n2x, mz = n1z + n2z;
    const dot = 1 + n1x * n2x + n1z * n2z;
    const k = d / Math.max(dot, 0.25);
    out.push([b[0] + mx * k, b[1] + mz * k]);
  }
  return out;
}
/** clip polygon by half-plane a*x + b*z <= c (Sutherland–Hodgman) */
export function clipHalf(poly, a, b, c) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const P = poly[i], Q = poly[(i + 1) % poly.length];
    const fp = a * P[0] + b * P[1] - c, fq = a * Q[0] + b * Q[1] - c;
    if (fp <= 0) out.push(P);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const t = fp / (fp - fq);
      out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]);
    }
  }
  return out;
}
/** keep the part of poly on the left side of the directed line p->q (left = (−dz,dx) in x/z) — or right if side<0 */
export function clipLine(poly, p, q, side = 1) {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  // normal pointing to the side we remove
  let a = dz, b = -dx;
  if (side < 0) { a = -a; b = -b; }
  return clipHalf(poly, a, b, a * p[0] + b * p[1]);
}
export function nearestEdge(poly, x, z) {
  const p = orient(poly);
  let best = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], c = p[(i + 1) % p.length];
    const ex = c[0] - a[0], ez = c[1] - a[1], L = Math.hypot(ex, ez);
    if (L < 0.2) continue;
    let t = ((x - a[0]) * ex + (z - a[1]) * ez) / (L * L); t = Math.max(0, Math.min(1, t));
    const px = a[0] + ex * t, pz = a[1] + ez * t, dd = Math.hypot(x - px, z - pz);
    if (!best || dd < best.dist) best = { a, c, L, t, px, pz, nx: -ez / L, nz: ex / L, tx: ex / L, tz: ez / L, dist: dd, angle: Math.atan2(-ez / L, ex / L) };
  }
  return best;
}

// ---------------------------------------------------------------- facade textures
const TILE = 512; // 4 bays x 4 floors per texture tile

function brickFill(g, x, y, w, h, base, R, { course = 3, var: vv = 0.1, mortar = null } = {}) {
  const c = new THREE.Color(base);
  g.fillStyle = mortar || '#' + c.clone().multiplyScalar(0.72).lerp(new THREE.Color('#b8ab98'), 0.35).getHexString();
  g.fillRect(x, y, w, h);
  const bw = course * 2.6;
  for (let yy = y, row = 0; yy < y + h; yy += course, row++) {
    for (let xx = x - (row % 2) * bw * 0.5; xx < x + w; xx += bw) {
      const f = 1 + (R() - 0.5) * 2 * vv;
      const cc = c.clone().multiplyScalar(f);
      if (R() < 0.06) cc.lerp(new THREE.Color('#3a2018'), 0.25);
      g.fillStyle = '#' + cc.getHexString();
      g.fillRect(Math.max(x, xx), yy, Math.min(bw - 0.7, x + w - xx), course - 0.7);
    }
  }
}
function noiseFill(g, x, y, w, h, base, R, amt = 0.05, n = 400) {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  const c = new THREE.Color(base);
  for (let i = 0; i < n; i++) {
    const f = 1 + (R() - 0.5) * 2 * amt;
    g.fillStyle = '#' + c.clone().multiplyScalar(f).getHexString();
    g.fillRect(x + R() * w, y + R() * h, 2 + R() * 10, 1 + R() * 4);
  }
}
function glassGrad(g, x, y, w, h, R, cols = ['#2b3a47', '#6d8698'], shade = 0) {
  const gr = g.createLinearGradient(x, y + h, x + w * 0.4, y);
  const c0 = new THREE.Color(cols[0]).multiplyScalar(0.85 + R() * 0.3), c1 = new THREE.Color(cols[1]).multiplyScalar(0.85 + R() * 0.3);
  gr.addColorStop(0, '#' + c0.getHexString()); gr.addColorStop(1, '#' + c1.getHexString());
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  // interior hints: blinds / curtains
  if (shade > 0 && R() < shade) {
    const bh = h * (0.2 + R() * 0.6);
    g.fillStyle = R() < 0.5 ? 'rgba(225,215,190,0.75)' : 'rgba(170,165,150,0.7)';
    g.fillRect(x, y, w, bh);
  }
}

/**
 * Generic punched-window facade generator. Returns {map, emissiveMap, roughnessMap}.
 * s: {wall, wallType: brick|smooth|panel, win:[x0,x1,y0,y1] (fractions of bay/floor, y from floor bottom), cols, rows,
 *     frame, frameW, glass:[c0,c1], sill:{c,h}, lintel:{c,h}, band:{y,h,c} (fraction/px), shade, lit, pairs (window groups), spandrel}
 */
export function facadeTextures(s, seed = 1) {
  const R = rng(seed);
  const B = TILE / 4; // px per bay & per floor
  const lit = [];
  const map = canvasTexture(TILE, TILE, (g) => {
    if (s.draw) { s.draw(g, TILE, R, lit); return; }
    // wall
    if (s.wallType === 'brick') brickFill(g, 0, 0, TILE, TILE, s.wall, R, { course: s.course || 3, var: s.brickVar ?? 0.1, mortar: s.mortar });
    else noiseFill(g, 0, 0, TILE, TILE, s.wall, R, s.wallNoise ?? 0.04, 600);
    if (s.panelLines) {
      g.strokeStyle = s.panelLines; g.lineWidth = 1;
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * B / 2 + 0.5); g.lineTo(TILE, i * B / 2 + 0.5); g.stroke(); }
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * B / 2 + 0.5, 0); g.lineTo(i * B / 2 + 0.5, TILE); g.stroke(); }
    }
    for (let fl = 0; fl < 4; fl++) {
      const fy = TILE - (fl + 1) * B; // top of floor in canvas coords
      if (s.band) { g.fillStyle = s.band.c; g.fillRect(0, fy + B - s.band.y * B - s.band.h, TILE, s.band.h); }
      for (let bay = 0; bay < 4; bay++) {
        const bx = bay * B;
        const [x0, x1, y0, y1] = s.win;
        const wx = bx + x0 * B, ww = (x1 - x0) * B, wy = fy + (1 - y1) * B, wh = (y1 - y0) * B;
        if (s.lintel) { g.fillStyle = s.lintel.c; g.fillRect(wx - (s.lintel.ext ?? 3), wy - s.lintel.h, ww + 2 * (s.lintel.ext ?? 3), s.lintel.h); }
        if (s.sill) { g.fillStyle = s.sill.c; g.fillRect(wx - (s.sill.ext ?? 2), wy + wh, ww + 2 * (s.sill.ext ?? 2), s.sill.h); }
        // reveal shadow
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
        glassGrad(g, wx, wy, ww, wh, R, s.glass, s.shade ?? 0.35);
        lit.push([wx, wy, ww, wh]);
        // frames / mullions
        g.fillStyle = s.frame || '#e8e4dc';
        const fw = s.frameW ?? 2;
        g.fillRect(wx, wy, ww, fw); g.fillRect(wx, wy + wh - fw, ww, fw); g.fillRect(wx, wy, fw, wh); g.fillRect(wx + ww - fw, wy, fw, wh);
        const cols = s.cols || 1, rows = s.rows || 1;
        for (let k = 1; k < cols; k++) g.fillRect(wx + (ww * k) / cols - fw / 2, wy, fw, wh);
        for (let k = 1; k < rows; k++) g.fillRect(wx, wy + (wh * (s.transom ?? (k / rows))) - fw / 2, ww, fw);
      }
    }
    if (s.post) s.post(g, TILE, R);
  });
  const emissiveMap = canvasTexture(TILE, TILE, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, TILE, TILE);
    const R2 = rng(seed * 7 + 3);
    for (const [x, y, w, h] of lit) {
      const r = R2();
      if (r > (s.lit ?? 0.42)) continue;
      const k = 0.45 + R2() * 0.55;
      const warm = R2() < 0.75;
      g.fillStyle = warm ? `rgb(${255 * k | 0},${200 * k | 0},${130 * k | 0})` : `rgb(${200 * k | 0},${220 * k | 0},${255 * k | 0})`;
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  });
  const roughnessMap = canvasTexture(TILE, TILE, (g) => {
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, TILE, TILE);
    g.fillStyle = s.glassRough || '#303030';
    for (const [x, y, w, h] of lit) g.fillRect(x, y, w, h);
  }, { srgb: false });
  for (const t of [map, emissiveMap, roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { map, emissiveMap, roughnessMap };
}

// ---------------------------------------------------------------- the kit
export function createKit(ctx) {
  const buckets = new Map(); // matKey -> geoms[]
  const mats = {};
  const facadeMats = [];
  const opts = {};

  function defMat(key, m, o = {}) { mats[key] = m; opts[key] = o; return m; }
  function defFacade(key, style, seed, matOpts = {}) {
    const t = facadeTextures(style, seed);
    const m = new THREE.MeshStandardMaterial({
      map: t.map, emissiveMap: t.emissiveMap, roughnessMap: t.roughnessMap, emissive: new THREE.Color(1, 0.86, 0.66),
      emissiveIntensity: 0, roughness: 1, metalness: matOpts.metalness ?? 0.05, envMapIntensity: matOpts.env ?? 1,
    });
    m.userData.nightGain = (matOpts.nightGain ?? 1.1) * 0.8;
    facadeMats.push(m);
    return defMat(key, m, { facade: true, bay: style.bay || 3, floor: style.floor || 3.2 });
  }
  ctx.time.onChange((t) => {
    for (const m of facadeMats) m.emissiveIntensity = t.night * m.userData.nightGain;
  });

  function add(key, g) {
    if (!g) return;
    if (!mats[key]) throw new Error('campusSouth: unknown material ' + key);
    let arr = buckets.get(key); if (!arr) buckets.set(key, (arr = []));
    arr.push(g);
  }

  /**
   * Facade walls with integer bays per straight run. 1 texture tile = 4 bays x 4 floors.
   * o: {bay, floor, vBase, closed}
   */
  function facadeWalls(poly, y0, y1, key, o = {}) {
    if (y1 - y0 < 0.01) return;
    const bay = o.bay || opts[key]?.bay || 3, floor = o.floor || opts[key]?.floor || 3.2, vBase = o.vBase ?? y0;
    const closed = o.closed !== false;
    let pts = o.raw ? poly.slice() : cleanPoly(poly, 0.2);
    if (closed && !o.noOrient) pts = orient(pts);
    const n = closed ? pts.length : pts.length - 1;
    // group edges into runs of small turning angle
    const edges = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-3) continue;
      edges.push({ a, b, L, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    }
    const runs = []; let cur = null;
    for (const e of edges) {
      if (cur) {
        let d = Math.abs(e.ang - cur.lastAng); if (d > Math.PI) d = 2 * Math.PI - d;
        if (d < (o.runAngle ?? 0.45) && (e.L < bay * 1.5 || cur.lastL < bay * 1.5)) { cur.edges.push(e); cur.L += e.L; cur.lastAng = e.ang; cur.lastL = e.L; continue; }
      }
      cur = { edges: [e], L: e.L, lastAng: e.ang, lastL: e.L }; runs.push(cur);
    }
    const pos = [], uv = [], nrm = [];
    const v0 = (y0 - vBase) / floor / 4, v1 = (y1 - vBase) / floor / 4;
    for (const r of runs) {
      const nb = Math.max(1, Math.round(r.L / bay));
      const scale = nb / r.L / 4; // uv per meter
      let u = o.u0 || 0;
      for (const e of r.edges) {
        const [x1, z1] = e.a, [x2, z2] = e.b;
        const nx = -(z2 - z1) / e.L, nz = (x2 - x1) / e.L;
        const ua = u, ub = u + e.L * scale;
        pos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y0, z1, x2, y1, z2, x1, y1, z1);
        uv.push(ua, v0, ub, v0, ub, v1, ua, v0, ub, v1, ua, v1);
        for (let k = 0; k < 6; k++) nrm.push(nx, 0, nz);
        u = ub;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    add(key, g);
    return g;
  }
  /** plain walls, uv in meters (u along, v up) scaled by uvScale */
  function walls(poly, y0, y1, key, { uvScale = 1, closed = true } = {}) {
    const p = closed ? orient(poly) : poly;
    const pos = [], uv = [], nrm = [];
    let u = 0;
    const n = closed ? p.length : p.length - 1;
    for (let i = 0; i < n; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
      const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1e-4) continue;
      const nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
      pos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y0, z1, x2, y1, z2, x1, y1, z1);
      const s = uvScale;
      uv.push(u * s, y0 * s, (u + L) * s, y0 * s, (u + L) * s, y1 * s, u * s, y0 * s, (u + L) * s, y1 * s, u * s, y1 * s);
      for (let k = 0; k < 6; k++) nrm.push(nx, 0, nz);
      u += L;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    add(key, g);
    return g;
  }
  function flat(poly, y, key, holes = [], down = false) { const g = flatGeometry(poly, y, holes, down); add(key, g); return g; }
  /** horizontal ring band around polygon: from inset d0 (negative=inside) to outset d1, between y0..y1 (a cornice/belt course) */
  function band(poly, y0, y1, key, out = 0.25, inn = 0) {
    const P = cleanPoly(poly, 0.2);
    const o = offsetPoly(P, out);
    walls(o, y0, y1, key);
    const inner = inn ? offsetPoly(P, -inn) : P;
    flat(o, y1, key, [inner]);
    if (y0 > 0.3) flat(o, y0, key, [inner], true);
  }
  /** parapet wall: thin ring on top of a roof edge (outer = building face, inner = inset t) */
  function parapet(poly, y0, h, key, t = 0.3, capKey = null, capOut = 0.06) {
    const P = cleanPoly(poly, 0.2);
    const inner = offsetPoly(P, -t);
    walls(P, y0, y0 + h, key);
    wallsRaw(orient(inner).reverse(), y0, y0 + h, key);
    if (capKey) band(P, y0 + h, y0 + h + 0.12, capKey, capOut, t + capOut);
    else flat(P, y0 + h, key, [inner]);
  }
  function box(w, h, d, x, y, z, rotY, key) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y + h / 2, z);
    add(key, g);
    return g;
  }
  /** box oriented along a segment a->b (length), with given thickness (outward normal dir) and height */
  function segBox(a, b, y0, y1, thick, key, off = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const nx = -dz / L, nz = dx / L;
    const cx = (a[0] + b[0]) / 2 + nx * off, cz = (a[1] + b[1]) / 2 + nz * off;
    return box(L, y1 - y0, thick, cx, y0, cz, Math.atan2(-dz, dx), key);
  }
  function cyl(rt, rb, h, x, y, z, seg, key, open = false) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    g.translate(x, y + h / 2, z);
    add(key, g);
    return g;
  }
  /** prism mass: facade walls + roof */
  function mass(poly, y0, y1, facadeKey, roofKey = 'roof', o = {}) {
    if (opts[facadeKey]?.facade) facadeWalls(poly, y0, y1, facadeKey, o);
    else walls(poly, y0, y1, facadeKey, { uvScale: o.uvScale || 1 });
    if (roofKey) flat(poly, y1, roofKey, o.holes || []);
    if (o.holes) for (const h of o.holes) holeWalls(h, y0, y1, facadeKey, o);
  }
  /** facade walls for inner courtyard rings (normals facing into the hole) */
  function holeWalls(hole, y0, y1, key, o = {}) {
    const h = cleanPoly(hole, 0.2);
    const r = orient(h).reverse();
    // facadeWalls re-orients closed polys; emulate by passing raw + closed with orientation preserved
    if (opts[key]?.facade) facadeWallsRaw(r, y0, y1, key, o); else wallsRaw(r, y0, y1, key);
  }
  function facadeWallsRaw(pts, y0, y1, key, o) { return facadeWalls(pts, y0, y1, key, { ...o, raw: true, closed: true, noOrient: true }); }
  function wallsRaw(pts, y0, y1, key) {
    const pos = [], uv = [], nrm = [];
    let u = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
      const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1e-4) continue;
      const nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
      pos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y0, z1, x2, y1, z2, x1, y1, z1);
      uv.push(u, y0, u + L, y0, u + L, y1, u, y0, u + L, y1, u, y1);
      for (let k = 0; k < 6; k++) nrm.push(nx, 0, nz);
      u += L;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    add(key, g);
  }

  /** rooftop mechanical cluster inside polygon: deterministic boxes */
  function rooftop(poly, y, seed, { count = 4, maxSize = 8, minSize = 2.5, hMin = 1.5, hMax = 3.5, penthouse = null } = {}) {
    const R = rng(seed);
    const P = cleanPoly(poly);
    const inner = offsetPoly(P, -2.5);
    const xs = inner.map((p) => p[0]), zs = inner.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    // main axis from longest edge
    let best = 0, ang = 0;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); } }
    if (penthouse) {
      const c = centroid(P);
      const [pw, pd, ph] = penthouse;
      box(pw, ph, pd, c[0], y, c[1], ang, 'mech');
      box(pw + 0.3, 0.25, pd + 0.3, c[0], y + ph, c[1], ang, 'trimDark');
    }
    let placed = 0;
    for (let tries = 0; tries < count * 12 && placed < count; tries++) {
      const x = minX + R() * (maxX - minX), z = minZ + R() * (maxZ - minZ);
      const w = minSize + R() * (maxSize - minSize), d = minSize + R() * (maxSize - minSize) * 0.6;
      const c = Math.cos(ang), s = Math.sin(ang);
      const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
      if (!corners.every((q) => pointInPoly(q[0], q[1], inner))) continue;
      const h = hMin + R() * (hMax - hMin);
      const kind = R();
      if (kind < 0.55) { box(w, h, d, x, y, z, ang, 'mech'); box(w * 0.9, 0.12, d * 0.9, x, y + h, z, ang, 'trimDark'); }
      else if (kind < 0.8) { // cooling tower with fans
        box(w, h, d, x, y, z, ang, 'louver');
        const nf = Math.max(1, Math.floor(w / 2.6));
        for (let k = 0; k < nf; k++) { const off = (k - (nf - 1) / 2) * (w / nf); cyl(0.9, 0.9, 0.5, x + off * c, y + h, z - off * s, 10, 'trimDark'); }
      } else { // ducts
        box(w, 0.8, 0.8, x, y, z, ang, 'mechLight');
        cyl(0.35, 0.35, 1.6, x, y, z, 8, 'mechLight');
      }
      placed++;
    }
  }

  /** vertical fins along a polygon edge run (from point a to b), outward depth, spacing, angle twist */
  function fins(a, b, y0, y1, { spacing = 1.5, depth = 0.6, thick = 0.08, key = 'finWhite', twist = 0, twistFn = null, inset = 0 } = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const tx = dx / L, tz = dz / L, nx = -tz, nz = tx;
    const n = Math.max(1, Math.round(L / spacing));
    const geos = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const tw = twistFn ? twistFn(i, n) : twist;
      const g = new THREE.BoxGeometry(thick, y1 - y0, depth);
      g.translate(0, (y1 - y0) / 2, depth / 2);
      g.rotateY(Math.atan2(nx, nz) + tw);
      g.translate(a[0] + dx * t + nx * inset, y0, a[1] + dz * t + nz * inset);
      add(key, g);
    }
  }

  function flush(parent) {
    const out = [];
    for (const [key, geoms] of buckets) {
      const o = opts[key] || {};
      const mesh = addMerged(parent, geoms, mats[key], { castShadow: o.cast !== false, receiveShadow: true, name: 'campusSouth:' + key });
      if (mesh) out.push(mesh);
    }
    buckets.clear();
    return out;
  }

  return { mats, defMat, defFacade, add, facadeWalls, walls, wallsRaw, flat, band, parapet, box, segBox, cyl, mass, holeWalls, rooftop, fins, flush, opts };
}
