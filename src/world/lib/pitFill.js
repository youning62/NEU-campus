// Pit fill (thin-layer fix, 2026-12-27; owner shots 133/134 "穿模 / thin white layers"): appearance-only closers for the
// lowered Curry block (terrain r3/r7 stencil pits). Two kinds of see-through gaps let the sky dome (white under snow)
// show at the foot of walls:
//  - curtains: a pit-mask edge with a step up to grade but no retaining-wall face (e.g. the tent-terrace edge east of
//    the Curry east entrance, x 171-173 z 44-48): a vertical concrete face 4 cm outside the mask edge, from below the
//    pit floor up to the outside surface; only where a horizontal ray from just inside the pit met nothing within 3 m
//    and no existing face stands just behind the line (so it never covers a real wall);
//  - skirts: wall bottoms of the pit modules' GLB walls that stop 0.5-60 cm above the lowered floor: the wall face is
//    continued straight down (same material, uv continued) to 8 cm below the floor under it.
// No colliders, no walkables, nothing moved: the data is baked once (pit-fill.json, bake: .agent/thin/bake in the
// worktree notes) from the finished scene and only drawn here. ?nopitfill turns it off (A/B, and for re-baking).
import * as THREE from 'three';
import DATA from './pit-fill.json';

export function installPitFill(ctx) {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('nopitfill')) return null;
  let done = false, frames = 0;
  const out = { meshes: [] };
  ctx.onUpdate(() => {
    if (done || ++frames < 3) return;   // after the GLB swaps and ez-drape's first-frame pass
    done = true;
    const { scene } = ctx;
    const group = new THREE.Group(); group.name = 'pit_fill'; group.userData.pit = true; group.userData.module = 'pit-fill';
    // curtains
    if (DATA.curtain && DATA.curtain.length) {
      const P = DATA.curtain, n = P.length / 3, nor = new Float32Array(P.length), uv = new Float32Array(n * 2);
      for (let t = 0; t < n; t += 3) {
        const a = new THREE.Vector3(P[t * 3], P[t * 3 + 1], P[t * 3 + 2]), b = new THREE.Vector3(P[t * 3 + 3], P[t * 3 + 4], P[t * 3 + 5]), c = new THREE.Vector3(P[t * 3 + 6], P[t * 3 + 7], P[t * 3 + 8]);
        const nn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
        for (let k = 0; k < 3; k++) { nor.set([nn.x, nn.y, nn.z], (t + k) * 3); const i = (t + k) * 3; uv.set([(P[i] + P[i + 2]) * 0.5, P[i + 1] * 0.5], (t + k) * 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ name: 'pit-curtain precast concrete', color: '#a7a198', roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
      m.name = 'pit_fill:curtain'; m.userData.pit = true; m.receiveShadow = true; m.castShadow = false; m.renderOrder = -2;
      group.add(m); out.meshes.push(m);
    }
    // skirts: the wall's own material (found by module root + mesh name + material name)
    for (const s of DATA.skirts || []) {
      const root = scene.children.find((o) => o.userData.module === s.mod && o.userData.glb);
      let mat = null, src = null;
      if (root) root.traverse((o) => { if (!mat && o.isMesh && o.name === s.mesh) { const mm = [].concat(o.material)[0]; if (mm && mm.name === s.mat) { mat = mm; src = o; } } });
      if (!mat) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
      if (s.uv && s.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
      g.computeVertexNormals();
      // vertex-coloured wall materials: each skirt quad is [p0,q0,q1,p0,q1,p1] (p on the wall's bottom edge, q straight below):
      // copy the wall's colour at p0 / p1 down to the quad (without it the attribute reads black)
      const C = src.geometry.attributes.color;
      if (mat.vertexColors && C) {
        src.updateMatrixWorld();
        const P = src.geometry.attributes.position, v = new THREE.Vector3(), hash = new Map(), K = (x, y, z) => `${Math.round(x * 50)},${Math.round(y * 50)},${Math.round(z * 50)}`;
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(src.matrixWorld); hash.set(K(v.x, v.y, v.z), i); }
        const n = s.pos.length / 3, col = new Float32Array(n * C.itemSize);
        const look = (k) => { const x = s.pos[k * 3], y = s.pos[k * 3 + 1], z = s.pos[k * 3 + 2];
          for (const dy of [0, 0.02, -0.02]) for (const dx of [0, 0.02, -0.02]) for (const dz of [0, 0.02, -0.02]) { const i = hash.get(K(x + dx, y + dy, z + dz)); if (i !== undefined) return i; }
          return -1; };
        for (let q = 0; q + 5 < n; q += 6) {
          const i0 = look(q), i1 = look(q + 5);
          for (const [k, i] of [[q, i0], [q + 1, i0], [q + 2, i1], [q + 3, i0], [q + 4, i1], [q + 5, i1]]) for (let c = 0; c < C.itemSize; c++) col[k * C.itemSize + c] = i >= 0 ? C.getComponent(i, c) : 0.6;
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, C.itemSize));
      }
      const m = new THREE.Mesh(g, mat);
      m.name = 'pit_fill:skirt:' + s.mod.replace(/^b\//, '') + ':' + s.mat; m.userData.pit = true; m.receiveShadow = true; m.castShadow = false; m.renderOrder = src.renderOrder;
      group.add(m); out.meshes.push(m);
    }
    scene.add(group);
    out.group = group;
  });
  return out;
}
