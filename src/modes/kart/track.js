// Campus Kart: track from data (a closed centreline spline + width), sampled every metre, with projection (where is a
// kart along the lap and how far off the centre line), the campus ground under it (height cache + surface classes from
// the OSM areas the ground module is built from) and the painted / raised track furniture drawn on top of the campus.
//
// Track data (see track-test.js): { points: [[x,z]...] closed loop in racing order, width, runoff, laps, start (0..1
// along the spline), checkpoints (count), boostPads [{at, offset, length, width}], itemRows [{at, count}],
// ramps [{at, length, width, height}], coinLines [{at, offset, count, spacing}], cards [{at, offset, height}] } — every
// `at` is a fraction of the lap measured from the start line (coins and cards are placed by coins.js).
import * as THREE from 'three';
import { pointInPoly } from '../../core/util.js';

export const SURF = { PAVED: 0, GRASS: 1, TURF: 2, MULCH: 3 };
export const SURF_NAMES = ['paved', 'grass', 'turf', 'mulch'];
// top speed / grip factor per surface when OFF the track ribbon (the ribbon itself is always full grip)
export const SURF_GRIP = [0.86, 0.5, 0.6, 0.45];

const Y_RIBBON = 0.05, Y_LINE = 0.062, Y_DECAL = 0.068; // above turf (0.015) and pitch lines (0.027): no z-fighting

export function buildTrack(ctx, data) {
  const T = { data, width: data.width, half: data.width / 2, runoff: data.runoff ?? 2.5, laps: data.laps ?? 3 };
  // ---- centreline: centripetal Catmull-Rom through the control points, resampled at ~1 m
  const curve = new THREE.CatmullRomCurve3(data.points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const L0 = curve.getLength();
  const N = Math.max(64, Math.round(L0));
  const raw = curve.getSpacedPoints(N); raw.pop(); // closed: last == first
  let shift = Math.round((data.start ?? 0) * N) % N;
  if (data.startAt) { let bd = Infinity; raw.forEach((p, i) => { const d = (p.x - data.startAt[0]) ** 2 + (p.z - data.startAt[1]) ** 2; if (d < bd) { bd = d; shift = i; } }); }
  const px = new Float32Array(N), pz = new Float32Array(N);
  for (let i = 0; i < N; i++) { const p = raw[(i + shift) % N]; px[i] = p.x; pz[i] = p.z; }
  const tx = new Float32Array(N), tz = new Float32Array(N), sArr = new Float32Array(N + 1), k = new Float32Array(N);
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    const dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz) || 1;
    tx[i] = dx / l; tz[i] = dz / l;
    sArr[i] = acc; acc += Math.hypot(px[b] - px[i], pz[b] - pz[i]);
  }
  sArr[N] = acc;
  const L = acc, ds = L / N;
  for (let i = 0; i < N; i++) { // signed curvature (1/m), > 0 = right-hand turn
    const a = (i - 2 + N) % N, b = (i + 2) % N;
    let d = Math.atan2(tx[a] * tz[b] - tz[a] * tx[b], tx[a] * tx[b] + tz[a] * tz[b]);
    k[i] = d / (4 * ds);
  }
  // smoothed curvature (for placement / AI look-ahead)
  const ks = new Float32Array(N);
  for (let i = 0; i < N; i++) { let s = 0; for (let j = -4; j <= 4; j++) s += k[(i + j + N) % N]; ks[i] = s / 9; }
  Object.assign(T, { N, L, ds, px, pz, tx, tz, s: sArr, k, ks, curve });

  T.idx = (s) => { const i = Math.floor((((s % L) + L) % L) / ds); return Math.min(N - 1, i); };
  /** centreline point + frame at arc length s (wraps), lateral offset `off` (+ = right of the racing direction) */
  T.at = (s, off = 0, out = {}) => {
    s = ((s % L) + L) % L;
    const f = s / ds, i = Math.min(N - 1, Math.floor(f)), j = (i + 1) % N, u = f - i;
    const cx = px[i] + (px[j] - px[i]) * u, cz = pz[i] + (pz[j] - pz[i]) * u;
    let ux = tx[i] + (tx[j] - tx[i]) * u, uz = tz[i] + (tz[j] - tz[i]) * u; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
    out.x = cx - uz * off; out.z = cz + ux * off; out.tx = ux; out.tz = uz; out.rx = -uz; out.rz = ux; out.i = i; out.s = s;
    out.yaw = Math.atan2(-ux, -uz); // kart yaw facing along the track (yaw 0 = -z)
    return out;
  };
  /** nearest point on the centreline: {i, s, off} ; hint = previous index (local search), -1 = full search */
  T.project = (x, z, hint = -1, out = {}) => {
    let best = -1, bd = Infinity;
    const scan = (a, b) => { for (let n = a; n <= b; n++) { const i = (n + N) % N, dx = x - px[i], dz = z - pz[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } } };
    // continuity: a small window around the previous index that follows the minimum, so the projection never jumps to
    // a neighbouring part of the loop (hairpins put the next lane ~14 m away; the soft barrier relies on this)
    if (hint >= 0) {
      let lo = hint - 8, hi = hint + 8; scan(lo, hi);
      for (let g = 0; g < 8; g++) {
        if (best === ((hi % N) + N) % N) { scan(hi + 1, hi + 8); hi += 8; } else if (best === ((lo % N) + N) % N) { scan(lo - 8, lo - 1); lo -= 8; } else break;
      }
      if (bd > 30 * 30) { bd = Infinity; scan(0, N - 1); } // teleported / respawned
    } else scan(0, N - 1);
    // refine on the two neighbouring segments
    let i = best, bs = sArr[i], bo = 0, bdd = Infinity;
    for (const a of [(i - 1 + N) % N, i]) {
      const b = (a + 1) % N, ex = px[b] - px[a], ez = pz[b] - pz[a], l2 = ex * ex + ez * ez || 1e-9;
      const u = Math.max(0, Math.min(1, ((x - px[a]) * ex + (z - pz[a]) * ez) / l2));
      const qx = px[a] + ex * u, qz = pz[a] + ez * u, d = (x - qx) ** 2 + (z - qz) ** 2;
      if (d < bdd) { bdd = d; const sl = Math.sqrt(l2); bs = sArr[a] + u * (a === N - 1 ? L - sArr[a] : sl); bo = ((x - qx) * -ez + (z - qz) * ex) / sl; i = a; }
    }
    out.i = best; out.s = bs % L; out.off = bo; out.d = Math.sqrt(bdd);
    return out;
  };

  // ---- bounding box + ground caches (1 m grid): height (walkable surfaces at grade) and OSM surface class
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, px[i]); maxX = Math.max(maxX, px[i]); minZ = Math.min(minZ, pz[i]); maxZ = Math.max(maxZ, pz[i]); }
  const M = T.half + T.runoff + 25;
  const G = { x0: Math.floor(minX - M), z0: Math.floor(minZ - M), cell: 1 };
  G.nx = Math.ceil(maxX + M - G.x0) + 1; G.nz = Math.ceil(maxZ + M - G.z0) + 1;
  G.h = new Float32Array(G.nx * G.nz); G.c = new Uint8Array(G.nx * G.nz);
  T.bbox = { minX, maxX, minZ, maxZ };
  const wk = ctx.walkable;
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) G.h[j * G.nx + i] = wk.heightAt(G.x0 + i, G.z0 + j, 2.0);
  rasterSurfaces(ctx.data, G);
  T.grid = G;
  T.heightAt = (x, z) => {
    const fx = x - G.x0, fz = z - G.z0, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= G.nx - 1 || j >= G.nz - 1) return wk.heightAt(x, z, 2.0);
    const u = fx - i, v = fz - j, a = G.h[j * G.nx + i], b = G.h[j * G.nx + i + 1], c = G.h[(j + 1) * G.nx + i], d = G.h[(j + 1) * G.nx + i + 1];
    // step-preserving: if the 4 corners disagree by > 0.3 m (curb, plinth) use the nearest corner, else bilinear
    if (Math.max(a, b, c, d) - Math.min(a, b, c, d) > 0.3) return G.h[(j + (v > 0.5)) * G.nx + i + (u > 0.5)];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  T.surfaceAt = (x, z) => {
    const i = Math.round(x - G.x0), j = Math.round(z - G.z0);
    if (i < 0 || j < 0 || i >= G.nx || j >= G.nz) return SURF.PAVED;
    return G.c[j * G.nx + i];
  };
  // logical features (visuals below read the same lists)
  T.boostPads = (data.boostPads || []).map((b) => { const s0 = b.at * L, len = b.length ?? 7, w = b.width ?? 3.6, o = b.offset ?? 0; return { s0, s1: s0 + len, o0: o - w / 2, o1: o + w / 2, len, w, o }; });
  T.ramps = (data.ramps || []).map((r) => { const s0 = r.at * L, len = r.length ?? 4; return { s0, s1: s0 + len, half: (r.width ?? 5) / 2, h: r.height ?? 0.55, off: r.offset ?? 0, len }; });
  T.gridSlot = (n) => { const row = Math.floor(n / 2), col = n % 2; return { s: -(4 + row * 6 + col * 3) - 1.3, off: (col ? 1 : -1) * T.half * 0.45 }; };
  T.checkpoints = [];
  const nCp = data.checkpoints ?? 8;
  for (let c = 0; c < nCp; c++) T.checkpoints.push((c / nCp) * L);
  return T;
}

// OSM areas / footways -> surface classes (smaller areas drawn last, so nested courts / paths win)
function rasterSurfaces(data, G) {
  const cls = (a) => {
    const k = a.k || '', s = a.surf || '';
    if (/asphalt|concrete|paving|paved|sett|brick|tartan|stone/.test(s)) return SURF.PAVED;
    if (/artificial_turf/.test(s)) return SURF.TURF;
    if (/dirt|sand|gravel|wood|mulch|earth|ground/.test(s)) return SURF.MULCH;
    if (/pitch/.test(k)) return SURF.TURF;
    if (/park|grass|garden|meadow|village_green|recreation|common|cemetery|allotments|playground/.test(k)) return SURF.GRASS;
    if (/wood|scrub|heath|flowerbed|planter/.test(k)) return SURF.MULCH;
    if (/parking|pedestrian|square|track/.test(k)) return SURF.PAVED;
    return null;
  };
  const gx1 = G.x0 + G.nx, gz1 = G.z0 + G.nz;
  const areas = [];
  for (const a of data.areas || []) {
    const c = cls(a); if (c === null) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of a.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 < G.x0 || x0 > gx1 || z1 < G.z0 || z0 > gz1) continue;
    areas.push({ a, c, x0, x1, z0, z1, area: (x1 - x0) * (z1 - z0) });
  }
  areas.sort((p, q) => q.area - p.area);
  for (const { a, c, x0, x1, z0, z1 } of areas) {
    const i0 = Math.max(0, Math.floor(x0 - G.x0)), i1 = Math.min(G.nx - 1, Math.ceil(x1 - G.x0));
    const j0 = Math.max(0, Math.floor(z0 - G.z0)), j1 = Math.min(G.nz - 1, Math.ceil(z1 - G.z0));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = G.x0 + i, z = G.z0 + j;
      if (pointInPoly(x, z, a.p) && !(a.holes || []).some((h) => pointInPoly(x, z, h))) G.c[j * G.nx + i] = c;
    }
  }
  for (const r of data.roads || []) { // paths and roads are paved (stamped along the polyline)
    if (r.tunnel || r.bridge) continue;
    if (!r.p.some(([x, z]) => x > G.x0 - 20 && x < gx1 + 20 && z > G.z0 - 20 && z < gz1 + 20)) continue;
    const hw = Math.max(0.8, (r.w || 2) / 2), unpaved = /dirt|grass|gravel|ground|earth|sand|wood/.test(r.surf || '');
    for (let n = 1; n < r.p.length; n++) {
      const [ax, az] = r.p[n - 1], [bx, bz] = r.p[n], l = Math.hypot(bx - ax, bz - az), steps = Math.ceil(l / 0.5);
      for (let t = 0; t <= steps; t++) {
        const x = ax + ((bx - ax) * t) / steps, z = az + ((bz - az) * t) / steps;
        for (let dj = -Math.ceil(hw); dj <= Math.ceil(hw); dj++) for (let di = -Math.ceil(hw); di <= Math.ceil(hw); di++) {
          if (di * di + dj * dj > hw * hw) continue;
          const i = Math.round(x - G.x0) + di, j = Math.round(z - G.z0) + dj;
          if (i >= 0 && j >= 0 && i < G.nx && j < G.nz) G.c[j * G.nx + i] = unpaved ? SURF.MULCH : SURF.PAVED;
        }
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------------------------
// visuals: everything goes into `group` (disposed by exit())
function canvasTex(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildTrackVisuals(ctx, T, group) {
  const { N, px, pz, tx, tz, s: S, half, L } = T;
  const H = (x, z) => T.heightAt(x, z);
  const out = { boostTex: null, barrierDummy: null };

  // ---- 1) track surface ribbon (indexed strip, closed), u across, v along (metres / 4)
  {
    const pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = [];
    for (let n = 0; n <= N; n++) {
      const i = n % N, rx = -tz[i], rz = tx[i];
      for (let e = 0; e < 2; e++) {
        const o = e ? half + 0.35 : -half - 0.35, x = px[i] + rx * o, z = pz[i] + rz * o, v = (n * 2 + e);
        pos[v * 3] = x; pos[v * 3 + 1] = H(x, z) + Y_RIBBON; pos[v * 3 + 2] = z;
        uv[v * 2] = e * 3; uv[v * 2 + 1] = (n === N ? L : S[i]) / 4;
      }
      if (n < N) { const a = n * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } // counter-clockwise seen from above
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const tex = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#4a4b4f'; c.fillRect(0, 0, w, h);
      for (let n = 0; n < 2600; n++) { const v = 55 + Math.random() * 40 | 0; c.fillStyle = `rgba(${v},${v},${v + 3},0.55)`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    });
    const m = new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'kart-track-surface'; mesh.receiveShadow = true;
    group.add(mesh);
  }

  // ---- 2) edge lines; red/white kerbs on corners (|k| > 1/38 m), white elsewhere — flat-coloured 1 m segments
  {
    const pos = [], col = [], cR = new THREE.Color('#d0202e'), cW = new THREE.Color('#f4f4f0');
    const LW = 0.42;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, kerb = Math.abs(T.ks[i]) > 1 / 38;
      for (const side of [-1, 1]) {
        const isOuterKerb = kerb && Math.sign(T.ks[i]) === -side; // kerb paint on both sides of a corner
        const c = (kerb || isOuterKerb) ? (Math.floor(S[i] / 1.6) % 2 ? cR : cW) : cW;
        const o0 = side * (half - 0.05), o1 = side * (half - 0.05 - LW * (kerb ? 1.6 : 1));
        const q = [];
        for (const [ii, o] of [[i, o0], [i, o1], [j, o0], [j, o1]]) { const x = px[ii] - tz[ii] * o, z = pz[ii] + tx[ii] * o; q.push([x, H(x, z) + Y_LINE, z]); }
        const tri = side > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
        for (const t of tri) { pos.push(...q[t]); col.push(c.r, c.g, c.b); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'kart-track-lines'; mesh.receiveShadow = true; group.add(mesh);
  }

  // ---- 3) decals on the ribbon: start/finish checker band, grid slots, checkpoint dashes (one textured atlas mesh)
  {
    const atlas = canvasTex(256, 256, (c) => {
      // [0,0..128,128] checker; [128,0..256,128] white; [0,128..128,256] cyan dash; [128,128..] boost (unused)
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? '#111' : '#f5f5f5'; c.fillRect(x * 16, y * 16, 16, 16); }
      c.fillStyle = '#ffffff'; c.fillRect(128, 0, 128, 128);
      c.fillStyle = 'rgba(80,220,255,0.9)'; for (let x = 0; x < 128; x += 32) c.fillRect(x + 4, 128 + 40, 20, 48);
    }, { repeat: false });
    const pos = [], uv = [];
    const quad = (s0, s1, o0, o1, u0, v0, u1, v1, dy = 0) => { // quad on the track between arc lengths and offsets
      const a = T.at(s0, o0, {}), b = T.at(s0, o1, {}), c = T.at(s1, o0, {}), d = T.at(s1, o1, {});
      const P = [a, b, c, d].map((p) => [p.x, H(p.x, p.z) + Y_DECAL + dy, p.z]);
      const U = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]];
      for (const t of [0, 1, 2, 1, 3, 2]) { pos.push(...P[t]); uv.push(...U[t]); }
    };
    // checker band across the start line: 2 rows of 8 squares, 1.4 m deep
    quad(-0.7, 0.7, -half, half, 0, 1, 0.5, 0.75);
    // grid slots: 8 brackets in two staggered columns behind the line
    for (let n = 0; n < 8; n++) {
      const row = Math.floor(n / 2), col = n % 2, s0 = -(4 + row * 6 + col * 3), o = (col ? 1 : -1) * half * 0.45;
      const w = 1.9, U = [0.5, 0.0, 1, 0.5];
      quad(s0 - 0.15, s0 + 0.15, o - w / 2, o + w / 2, ...U);          // front bar
      quad(s0 - 2.4, s0, o - w / 2, o - w / 2 + 0.15, ...U);          // side bars
      quad(s0 - 2.4, s0, o + w / 2 - 0.15, o + w / 2, ...U);
    }
    // checkpoint dashes (not at the start line)
    for (let c = 1; c < T.checkpoints.length; c++) { const s = T.checkpoints[c]; quad(s - 0.25, s + 0.25, -half + 0.6, half - 0.6, 0, 0.5, 0.5 * (T.width / 6), 1); }
    atlas.wrapS = THREE.RepeatWrapping;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshLambertMaterial({ map: atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const mesh = new THREE.Mesh(g, m); mesh.name = 'kart-track-decals'; mesh.receiveShadow = true; mesh.renderOrder = 2; group.add(mesh);
    // gantry over the start line: two posts and a banner (original look: campus red with white stripes)
    const st = T.at(0, 0, {}), gy = H(st.x, st.z);
    const gm = new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: 0.5 });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(T.width + 2.4, 1.1, 0.3), gm);
    const bannerTex = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#c8102e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 40px Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('校园卡丁车 · CAMPUS KART', w / 2, h / 2 + 2); }, { repeat: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(T.width + 2.2, 1.0), new THREE.MeshBasicMaterial({ map: bannerTex }));
    const back = face.clone(); back.material = face.material; back.rotation.y = Math.PI; back.position.z = -0.16; face.position.z = 0.16;
    banner.add(face, back);
    const gantry = new THREE.Group(); gantry.name = 'kart-gantry';
    banner.position.y = 4.6; gantry.add(banner);
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.2, 0.35), gm); p.position.set(sd * (half + 1.0), 2.6, 0); p.castShadow = true; gantry.add(p); }
    gantry.position.set(st.x, gy, st.z); gantry.rotation.y = st.yaw; banner.castShadow = true;
    group.add(gantry);
  }

  // ---- 4) boost pads (scrolling chevrons; texture offset animated by update)
  {
    const tex = canvasTex(64, 128, (c, w, h) => {
      c.fillStyle = 'rgba(255,140,0,0.85)'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#fff36b'; c.lineWidth = 10; c.lineJoin = 'miter';
      for (const y of [30, 94]) { c.beginPath(); c.moveTo(6, y + 22); c.lineTo(w / 2, y - 10); c.lineTo(w - 6, y + 22); c.stroke(); }
    });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    const pos = [], uv = [];
    for (const { s0, len, w, o } of T.boostPads) {
      const steps = Math.max(2, Math.ceil(len));
      for (let n = 0; n < steps; n++) {
        const sa = s0 + (len * n) / steps, sb = s0 + (len * (n + 1)) / steps;
        const P = [T.at(sa, o - w / 2, {}), T.at(sa, o + w / 2, {}), T.at(sb, o - w / 2, {}), T.at(sb, o + w / 2, {})].map((p) => [p.x, H(p.x, p.z) + Y_DECAL + 0.004, p.z]);
        // v runs backwards along s so a positive offset.y scroll moves the chevrons in the racing direction
        const va = -(sa - s0) / 3.5, vb = -(sb - s0) / 3.5;
        const U = [[0, va], [1, va], [0, vb], [1, vb]];
        for (const t of [0, 1, 2, 1, 3, 2]) { pos.push(...P[t]); uv.push(...U[t]); }
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, toneMapped: false });
      const mesh = new THREE.Mesh(g, m); mesh.name = 'kart-boost-pads'; mesh.renderOrder = 3; group.add(mesh);
      out.boostTex = tex;
    }
  }

  // ---- 5) jump ramps (wedges; physics in kart.js reads T.ramps)
  for (const r of T.ramps) {
    const { s0, len } = r, w = r.half * 2, hgt = r.h;
    const p = T.at(s0 + len / 2, r.off, {});
    const shape = new THREE.Shape([new THREE.Vector2(-len / 2, 0), new THREE.Vector2(len / 2, 0), new THREE.Vector2(len / 2, hgt), new THREE.Vector2(len / 2 - 0.3, hgt)]);
    const g = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); // length along -z after the yaw below
    const rt = canvasTex(64, 64, (c, w2, h2) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#ffd23f' : '#222'; c.fillRect(x * 16, y * 16, 16, 16); } });
    rt.repeat.set(0.5, 0.5);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.6 }));
    m.position.set(p.x, H(p.x, p.z) + Y_RIBBON, p.z); m.rotation.y = p.yaw + Math.PI;
    m.castShadow = m.receiveShadow = true; m.name = 'kart-ramp';
    group.add(m);
  }

  // ---- 6) soft barriers: foam blocks along both edges of the run-off where the ground beside the track is not paved
  //      (the wall itself is everywhere: kart.js clamps the lateral offset; on paved ground it is invisible)
  {
    const wallO = half + T.runoff, step = 2.1, list = [];
    for (let s = 0; s < L; s += step) for (const side of [-1, 1]) {
      const p = T.at(s, side * (wallO + 0.35), {});
      if (T.surfaceAt(p.x, p.z) === SURF.PAVED) continue;
      list.push([p.x, H(p.x, p.z), p.z, p.yaw, (Math.floor(s / step) % 2)]);
    }
    if (list.length) {
      const g = new THREE.BoxGeometry(0.7, 0.55, step - 0.12); g.translate(0, 0.275, 0);
      const m = new THREE.MeshLambertMaterial();
      const im = new THREE.InstancedMesh(g, m, list.length); im.name = 'kart-barriers';
      const o = new THREE.Object3D(), cA = new THREE.Color('#e8e8e8'), cB = new THREE.Color('#1f5fbf');
      list.forEach(([x, y, z, yaw, alt], n) => { o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, alt ? cA : cB); });
      im.castShadow = true; im.receiveShadow = true;
      im.computeBoundingSphere();
      group.add(im);
    }
  }
  return out;
}
