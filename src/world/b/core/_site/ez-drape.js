// Repair r7 (owner 2026-12-26): the east zone EZ round the sculpture court (the drive east of the court, the footbridge
// feet, the parking row / oval planter, lawns, guard booth, the rail-side strip) is lowered by the court-sc-delta.json
// field D: ONE long gentle incline from the red box at L -1.44 up to existing grade (research/buildings/site-terrain/
// ez_field_r7.py). Other modules' geometry there was authored at grade, so on the first frame (every module and GLB is
// in the scene by then) this file
//  (a) cuts EZ out of every flat ground-layer mesh (engine stencil pit) and redraws those layers as pit_ez meshes clipped
//      to EZ, split to <= 1.5 m triangles and displaced by D (same materials, attributes interpolated);
//  (b) moves every other mesh's vertices inside EZ (+ the sculpture court outline) by D, InstancedMesh: instance positions
//      (trees, lamps, street furniture, the lane's curbs / posts / stall paint all follow the slope);
//  (c) extends wall bottoms down to the lowered ground in their own material (wall_extend approach, no skirt): Robinson
//      Hall's faces on EZ and the campus face of the Orange Line cut parapet;
//  (d) walkable: EZ is a pit with floor D + 0.03; surfaces that go below the pit's ground-layer cut-off (the footbridge's
//      lowered ramp end / stair foot, ctx.ezLow) are re-added by a heightAt wrapper.
// Buildings and modules that follow D themselves are excluded (EXCL). ?noezdrape turns (a)-(c) off for A/B.
const EXCL = /^(b\/)?(site-sculpture-court|site-curry-east|curry-student-center|site-snell-curry-court|site-ell-ring|blackman-auditorium|snell-library|columbus-garage|columbus-garage-bridge|robinson-hall)$/;
const EXCL_TOP = new Set(['pits', 'greenline', 'life', 'weather', 'farProxy', 'pit_ez']);
const EXTEND = /^(b\/)?robinson-hall$/;      // (c) building walls extended down (buildings stay rigid)
const GET = ['getX', 'getY', 'getZ', 'getW'];

function pip(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}

export function installEzDrape(ctx, { DSC, dsc, court, dockPit }) {
  const EZ = DSC.ez;
  if (!EZ || !EZ.length) return;
  const W = ctx.walkable;
  // ---------------------------------------------------------------- walkable (d)
  W.addPit(EZ, (x, z) => (pip(x, z, dockPit) ? -99 : dsc(x, z) + 0.03));
  ctx.ezLow = ctx.ezLow || [];
  if (!W.__ezLow) {
    const base = W.heightAt.bind(W);
    W.heightAt = (x, z, maxY = Infinity) => {
      let h = base(x, z, maxY);
      for (const s of ctx.ezLow) {
        const b = s.bb || (s.bb = s.poly.reduce((a, [px, pz]) => [Math.min(a[0], px), Math.min(a[1], pz), Math.max(a[2], px), Math.max(a[3], pz)], [1e9, 1e9, -1e9, -1e9]));
        if (x < b[0] || x > b[2] || z < b[1] || z > b[3] || !pip(x, z, s.poly)) continue;
        const y = s.fn(x, z);
        if (y <= maxY && y > h) h = y;
      }
      return h;
    };
    W.__ezLow = true;
  }
  /** ground offset for things placed at grade by other systems (parked cars: life/traffic.js) */
  const inEZ = mask(EZ, 0), inTall = mask(EZ, 0, court);
  ctx.groundOffset = (x, z) => (inTall(x, z) ? dsc(x, z) : 0);
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('noezdrape')) return;

  // raster masks (1 m) for fast point tests; a summed-area table prunes the triangle splitter
  function mask(poly, pad, extra) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const p of [poly, extra || []]) for (const [x, z] of p) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    x0 = Math.floor(x0) - 2; z0 = Math.floor(z0) - 2; x1 = Math.ceil(x1) + 2; z1 = Math.ceil(z1) + 2;
    const nx = x1 - x0, nz = z1 - z0, m = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i + 0.5, z = z0 + j + 0.5;
      m[j * nx + i] = (pip(x, z, poly) || (extra && pip(x, z, extra))) && !(court && !extra && pip(x, z, court)) ? 1 : 0;
    }
    const f = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i >= 0 && j >= 0 && i < nx && j < nz && m[j * nx + i] === 1; };
    f.bb = [x0, z0, x1, z1];
    const sat = new Int32Array((nx + 1) * (nz + 1));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) sat[(j + 1) * (nx + 1) + i + 1] = m[j * nx + i] + sat[j * (nx + 1) + i + 1] + sat[(j + 1) * (nx + 1) + i] - sat[j * (nx + 1) + i];
    f.any = (ax, az, bx, bz) => {   // any mask cell in the box (expanded 1 cell)?
      const i0 = Math.max(0, Math.floor(ax - x0) - 1), j0 = Math.max(0, Math.floor(az - z0) - 1), i1 = Math.min(nx, Math.floor(bx - x0) + 2), j1 = Math.min(nz, Math.floor(bz - z0) + 2);
      if (i0 >= i1 || j0 >= j1) return false;
      return sat[j1 * (nx + 1) + i1] - sat[j0 * (nx + 1) + i1] - sat[j1 * (nx + 1) + i0] + sat[j0 * (nx + 1) + i0] > 0;
    };
    return f;
  }

  let done = false;
  ctx.onUpdate(() => {
    if (done) return;
    done = true;
    try { run(); } catch (e) { console.error('[ez-drape]', e); }
  });

  function run() {
    const { THREE, scene } = ctx;
    const t0 = performance.now();
    scene.updateMatrixWorld(true);
    const out = new THREE.Group(); out.name = 'pit_ez'; out.userData.pit = true; out.userData.module = 'pit_ez';
    const bb = new THREE.Box3(), v = new THREE.Vector3(), inv = new THREE.Matrix4(), n3 = new THREE.Matrix3();
    const stats = { flat: 0, tris: 0, moved: 0, inst: 0, ext: 0 };
    const [zx0, zz0, zx1, zz1] = inTall.bb;
    const flats = [], talls = [], walls = [];
    for (const top of scene.children) {
      const mod = top.userData.module || top.name || '';
      if (EXCL_TOP.has(mod) || EXCL_TOP.has(top.name)) continue;
      const extend = EXTEND.test(mod);
      if (EXCL.test(mod) && !extend) continue;
      top.traverse((o) => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.isSkinnedMesh) return;
        for (let p = o; p; p = p.parent) if (p.userData.pit || /^pit_/i.test(p.name || '')) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.isInstancedMesh) { o.computeBoundingBox(); bb.copy(o.boundingBox); } else bb.copy(o.geometry.boundingBox);
        bb.applyMatrix4(o.matrixWorld);
        if (bb.isEmpty() || bb.max.x < zx0 || bb.min.x > zx1 || bb.max.z < zz0 || bb.min.z > zz1) return;
        if (extend) { walls.push(o); return; }
        if (bb.max.y < 0.3 && !o.isInstancedMesh) { if (inEZ.any(bb.min.x, bb.min.z, bb.max.x, bb.max.z)) flats.push(o); return; }
        if (o.isInstancedMesh) { talls.push(o); return; }
        if (bb.max.x - bb.min.x > 800 || bb.max.z - bb.min.z > 800) return;
        if (inTall.any(bb.min.x, bb.min.z, bb.max.x, bb.max.z)) talls.push(o);
      });
    }
    // the cut parapet's campus face: extended down, not moved. greenline batches its 'wall' material into the 'cvc'
    // mesh (greenline.js REMAP), so both names count; only vertical faces with a bottom at grade whose ground in front
    // is lowered are extended (test below), so the trench face (bottom -6) and the trackbed are never touched
    const gl = scene.children.find((o) => o.name === 'greenline' || o.userData.module === 'greenline');
    if (gl) gl.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && /wall|cvc/i.test(((o.material && o.material.name) || '') + ' ' + (o.name || ''))) walls.push(o); });

    // (a) flat layers: clip to EZ, split, displace
    const MAXE = 1.5, MAXE2 = MAXE * MAXE;
    for (const o of flats) {
      const g0 = o.geometry, g = g0.index ? g0.toNonIndexed() : g0;
      const names = Object.keys(g.attributes).filter((k) => k !== 'position');
      const P = g.attributes.position, mw = o.matrixWorld;
      const outA = { position: [] }; for (const k of names) outA[k] = [];
      const groups = g0.groups && g0.groups.length && Array.isArray(o.material) ? g0.groups : [{ start: 0, count: P.count, materialIndex: 0 }];
      const outGroups = [];
      const vert = (i) => { v.fromBufferAttribute(P, i).applyMatrix4(mw); const a = { p: [v.x, v.y, v.z] }; for (const k of names) { const A = g.attributes[k], r = []; for (let c = 0; c < A.itemSize; c++) r.push(A[GET[c]](i)); a[k] = r; } return a; };
      const mid = (a, b) => { const m = { p: [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2] }; for (const k of names) m[k] = a[k].map((x, c) => (x + b[k][c]) / 2); return m; };
      const emit = (a, b, c) => {
        for (const q of [a, b, c]) { outA.position.push(q.p[0], q.p[1] + dsc(q.p[0], q.p[2]), q.p[2]); for (const k of names) outA[k].push(...q[k]); }
      };
      const split = (a, b, c, depth) => {
        const x0 = Math.min(a.p[0], b.p[0], c.p[0]), x1 = Math.max(a.p[0], b.p[0], c.p[0]), z0 = Math.min(a.p[2], b.p[2], c.p[2]), z1 = Math.max(a.p[2], b.p[2], c.p[2]);
        if (!inEZ.any(x0, z0, x1, z1)) return;
        const e = (p, q) => (p.p[0] - q.p[0]) ** 2 + (p.p[2] - q.p[2]) ** 2;
        const ab = e(a, b), bc = e(b, c), ca = e(c, a), mx = Math.max(ab, bc, ca);
        if (mx <= MAXE2 || depth > 40) {
          const cx = (a.p[0] + b.p[0] + c.p[0]) / 3, cz = (a.p[2] + b.p[2] + c.p[2]) / 3;
          if (inEZ(cx, cz) || inEZ(a.p[0], a.p[2]) || inEZ(b.p[0], b.p[2]) || inEZ(c.p[0], c.p[2])) emit(a, b, c);
          return;
        }
        if (mx === ab) { const m = mid(a, b); split(a, m, c, depth + 1); split(m, b, c, depth + 1); }
        else if (mx === bc) { const m = mid(b, c); split(a, b, m, depth + 1); split(a, m, c, depth + 1); }
        else { const m = mid(c, a); split(a, b, m, depth + 1); split(m, b, c, depth + 1); }
      };
      for (const gr of groups) {
        const s0 = outA.position.length / 3;
        const end = Math.min(P.count, gr.start + gr.count);
        for (let i = gr.start; i + 2 < end + 0; i += 3) {
          v.fromBufferAttribute(P, i).applyMatrix4(mw); const ax = v.x, az = v.z;
          v.fromBufferAttribute(P, i + 1).applyMatrix4(mw); const bx = v.x, bz = v.z;
          v.fromBufferAttribute(P, i + 2).applyMatrix4(mw); const cx = v.x, cz = v.z;
          if (!inEZ.any(Math.min(ax, bx, cx), Math.min(az, bz, cz), Math.max(ax, bx, cx), Math.max(az, bz, cz))) continue;
          split(vert(i), vert(i + 1), vert(i + 2), 0);
        }
        const s1 = outA.position.length / 3;
        if (s1 > s0) outGroups.push({ start: s0, count: s1 - s0, materialIndex: gr.materialIndex });
      }
      if (g !== g0) g.dispose();
      if (!outA.position.length) continue;
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', new THREE.Float32BufferAttribute(outA.position, 3));
      for (const k of names) { const A = g0.attributes[k]; ng.setAttribute(k, new THREE.Float32BufferAttribute(outA[k], A.itemSize, A.normalized)); }
      if (Array.isArray(o.material)) for (const gr of outGroups) ng.addGroup(gr.start, gr.count, gr.materialIndex);
      ng.computeBoundingBox(); ng.computeBoundingSphere();
      const m = new THREE.Mesh(ng, o.material);
      m.name = 'pit_ez:' + (o.name || 'flat');
      m.receiveShadow = o.receiveShadow; m.castShadow = false; m.renderOrder = o.renderOrder;
      m.userData.pit = true; m.userData.ezFrom = o.name;
      out.add(m);
      stats.flat++; stats.tris += outA.position.length / 9;
    }

    // (b) everything else inside EZ / the court outline follows D
    for (const o of talls) {
      if (o.isInstancedMesh) {
        const A = o.instanceMatrix.array, M = new THREE.Matrix4(); let k = 0;
        for (let i = 0; i < o.count; i++) {
          M.fromArray(A, i * 16).premultiply(o.matrixWorld);
          const x = M.elements[12], z = M.elements[14];
          if (!inTall(x, z)) continue;
          const d = dsc(x, z); if (Math.abs(d) < 1e-3) continue;
          // world-space y shift -> instance space (parent transform is a translation / uniform scale in practice)
          A[i * 16 + 13] += d / (o.matrixWorld.elements[5] || 1); k++;
        }
        if (k) { o.instanceMatrix.needsUpdate = true; o.computeBoundingBox && o.computeBoundingBox(); o.computeBoundingSphere && o.computeBoundingSphere(); stats.inst += k; }
        continue;
      }
      const P = o.geometry.attributes.position, mw = o.matrixWorld;
      inv.copy(mw).invert(); n3.setFromMatrix4(inv);
      const dl = new THREE.Vector3();
      let G = null, k = 0;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(mw);
        if (!inTall(v.x, v.z)) continue;
        const d = dsc(v.x, v.z); if (Math.abs(d) < 1e-3) continue;
        if (!G) {
          G = o.geometry.clone();
          // quantized GLB positions (KHR_mesh_quantization: uint16, often interleaved): edit them as float. Writing a
          // lowered vertex back into the integer array wraps anything below the mesh's own minimum (0 - 2 -> 65534),
          // which shot the rail-side props' corridor-floor vertices 855 m into the sky (owner shot 146/147).
          const QP = G.attributes.position;
          if (!(QP.array instanceof Float32Array)) {
            const f = new Float32Array(QP.count * 3);
            for (let j = 0; j < QP.count; j++) { f[j * 3] = QP.getX(j); f[j * 3 + 1] = QP.getY(j); f[j * 3 + 2] = QP.getZ(j); }
            G.setAttribute('position', new THREE.Float32BufferAttribute(f, 3));
          }
          o.geometry = G;
        }
        dl.set(0, d, 0).applyMatrix3(n3);
        const Q = G.attributes.position; Q.setXYZ(i, Q.getX(i) + dl.x, Q.getY(i) + dl.y, Q.getZ(i) + dl.z); k++;
      }
      if (G) { G.attributes.position.needsUpdate = true; G.computeBoundingBox(); G.computeBoundingSphere(); stats.moved += k; }
    }

    // (c) wall bottoms at grade on EZ: extruded down to the lowered ground (same material, UVs continued)
    for (const o of walls) {
      const g = o.geometry, P = g.attributes.position, UV = g.attributes.uv, idx = g.index, mw = o.matrixWorld;
      const nTri = (idx ? idx.count : P.count) / 3, vi = (t, c) => (idx ? idx.getX(t * 3 + c) : t * 3 + c);
      const pos = [], uvs = [], nrm = [], grp = [];
      const mats = Array.isArray(o.material) ? o.material : null;
      const matOf = (t) => { if (!mats) return 0; for (const gr of g.groups) if (t * 3 >= gr.start && t * 3 < gr.start + gr.count) return gr.materialIndex; return 0; };
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
      for (let t = 0; t < nTri; t++) {
        const i0 = vi(t, 0), i1 = vi(t, 1), i2 = vi(t, 2);
        a.fromBufferAttribute(P, i0).applyMatrix4(mw); b.fromBufferAttribute(P, i1).applyMatrix4(mw); c.fromBufferAttribute(P, i2).applyMatrix4(mw);
        const mx = (a.x + b.x + c.x) / 3, mz = (a.z + b.z + c.z) / 3;
        if (mx < zx0 - 2 || mx > zx1 + 2 || mz < zz0 - 2 || mz > zz1 + 2) continue;
        nn.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
        const L = nn.length(); if (L < 1e-6) continue; nn.divideScalar(L);
        if (Math.abs(nn.y) > 0.2) continue;                                   // vertical faces only
        const ymin = Math.min(a.y, b.y, c.y);
        if (ymin < -0.12 || ymin > 0.12) continue;                            // bottom at grade
        const hn = Math.hypot(nn.x, nn.z), ox = nn.x / hn, oz = nn.z / hn;
        const V = [[a, i0], [b, i1], [c, i2]];
        for (let s = 0; s < 3; s++) {
          const [p, ip] = V[s], [q, iq] = V[(s + 1) % 3];
          if (Math.abs(p.y - ymin) > 0.02 || Math.abs(q.y - ymin) > 0.02) continue;      // the face's bottom edge
          const gx = (p.x + q.x) / 2 + ox * 0.6, gz = (p.z + q.z) / 2 + oz * 0.6;          // ground in front of the face
          if (!inEZ(gx, gz)) continue;
          const dp = dsc(p.x + ox * 0.6, p.z + oz * 0.6), dq = dsc(q.x + ox * 0.6, q.z + oz * 0.6);
          if (Math.min(dp, dq) > -0.03) continue;
          const yp = ymin + Math.min(dp, 0) - 0.12, yq = ymin + Math.min(dq, 0) - 0.12;
          // UV continuation: planar fit u,v = f(along, y) from the triangle's three vertices
          let up = [0, 0], uq = [0, 0], dudy = [0, 0];
          if (UV) {
            const r = V[(s + 2) % 3], ir = r[1];
            const Up = [UV.getX(ip), UV.getY(ip)], Uq = [UV.getX(iq), UV.getY(iq)], Ur = [UV.getX(ir), UV.getY(ir)];
            const ex = q.x - p.x, ez = q.z - p.z, el = Math.hypot(ex, ez) || 1;
            const sr = ((r[0].x - p.x) * ex + (r[0].z - p.z) * ez) / el, yr = r[0].y - p.y;
            // U(along, y) = Up + (Uq - Up) * along / el + dU/dy * y  ->  dU/dy from r
            if (Math.abs(yr) > 1e-4) for (let cc = 0; cc < 2; cc++) dudy[cc] = (Ur[cc] - Up[cc] - (Uq[cc] - Up[cc]) * sr / el) / yr;
            up = Up; uq = Uq;
          }
          const pb = [p.x, yp, p.z], qb = [q.x, yq, q.z];
          const ub = [up[0] + dudy[0] * (yp - p.y), up[1] + dudy[1] * (yp - p.y)], vb = [uq[0] + dudy[0] * (yq - q.y), uq[1] + dudy[1] * (yq - q.y)];
          // quad p, q, qb, pb with the wall's facing (winding checked against the face normal)
          const quad = [[p.x, p.y, p.z, up], [q.x, q.y, q.z, uq], [qb[0], qb[1], qb[2], vb], [pb[0], pb[1], pb[2], ub]];
          const tri = (A, B, C) => {
            const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
            const nx = uy * wz - uz * wy, nz = ux * wy - uy * wx;
            const T = nx * ox + nz * oz >= 0 ? [A, B, C] : [A, C, B];
            for (const X of T) { pos.push(X[0], X[1], X[2]); uvs.push(X[3][0], X[3][1]); nrm.push(ox, 0, oz); }
            grp.push(matOf(t));
          };
          tri(quad[0], quad[1], quad[2]); tri(quad[0], quad[2], quad[3]);
          stats.ext++;
        }
      }
      if (!pos.length) continue;
      // sort by material for groups
      const ng = new THREE.BufferGeometry();
      if (mats) {
        const order = grp.map((m, i) => [m, i]).sort((x, y) => x[0] - y[0]);
        const P2 = [], U2 = [], N2 = []; let cur = -1, st = 0;
        order.forEach(([m, i], k) => {
          if (m !== cur) { if (cur >= 0) ng.addGroup(st * 3, (k - st) * 3, cur); cur = m; st = k; }
          P2.push(...pos.slice(i * 9, i * 9 + 9)); U2.push(...uvs.slice(i * 6, i * 6 + 6)); N2.push(...nrm.slice(i * 9, i * 9 + 9));
        });
        ng.addGroup(st * 3, (order.length - st) * 3, cur);
        ng.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); ng.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3));
      } else {
        ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ng.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); ng.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      }
      ng.computeBoundingSphere();
      const m = new THREE.Mesh(ng, o.material);
      m.name = 'pit_ezwall:' + (o.name || 'wall'); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.userData.pit = true;
      out.add(m);
    }

    scene.add(out);
    if (ctx.pits) ctx.pits.add(EZ);
    if (ctx.skyVis && ctx.skyVis.rebake) try { ctx.skyVis.rebake(); } catch (e) { /* ignore */ }
    console.log(`[ez-drape] flat ${stats.flat} (${stats.tris | 0} tris), moved ${stats.moved} verts / ${stats.inst} instances, wall ext ${stats.ext} quads, ${(performance.now() - t0).toFixed(0)} ms`);
  }
}
