// Distance-banded InstancedMesh: items are (re)assigned when the player has moved far enough.
import * as THREE from 'three';
import { FAST_BOUNDS, instSphere, uploadRange } from '../lib/instBounds.js'; // perf pass (?perfband=0 = old path)

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

export class Banded {
  /**
   * items: [{x,y,z,ry,s(scale or [sx,sy,sz]),col?(THREE.Color)}]
   * rMin/rMax: show only items with rMin <= dist < rMax (from player)
   */
  constructor(scene, geo, mat, items, { rMin = 0, rMax = Infinity, castShadow = false, receiveShadow = true, name = '' } = {}) {
    this.items = items; this.rMin = rMin; this.rMax = rMax;
    const cap = Math.max(1, items.length);
    this.mesh = new THREE.InstancedMesh(geo, mat, cap);
    this.mesh.name = name;
    this.mesh.castShadow = castShadow; this.mesh.receiveShadow = receiveShadow;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.hasCol = items.some((i) => i.col);
    if (this.hasCol) this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    for (const it of items) {
      _e.set(0, it.ry || 0, 0); _q.setFromEuler(_e);
      const s = it.s ?? 1;
      if (Array.isArray(s)) _s.set(s[0], s[1], s[2]); else _s.set(s, s, s);
      _p.set(it.x, it.y || 0, it.z);
      it.m = new THREE.Matrix4().compose(_p, _q, _s);
    }
    this.mesh.count = 0;
    scene.add(this.mesh);
    if (rMin === 0 && rMax === Infinity) this.update(0, 0, true);
  }
  update(px, pz, force = false) {
    if (!force && this.rMin === 0 && this.rMax === Infinity) return;
    const r0 = this.rMin * this.rMin, r1 = this.rMax * this.rMax;
    let n = 0;
    if (FAST_BOUNDS) { // perf pass: the same test on cached item positions (items never move), same order
      const items = this.items, N = items.length;
      if (!this._X || this._X.length !== N) { this._X = new Float64Array(N); this._Z = new Float64Array(N); for (let i = 0; i < N; i++) { this._X[i] = items[i].x; this._Z[i] = items[i].z; } }
      const X = this._X, Z = this._Z;
      for (let i = 0; i < N; i++) {
        const dx = X[i] - px, dz = Z[i] - pz, d2 = dx * dx + dz * dz;
        if (d2 < r0 || d2 >= r1) continue;
        const it = items[i];
        this.mesh.setMatrixAt(n, it.m);
        if (this.hasCol) this.mesh.setColorAt(n, it.col || _c.set(1, 1, 1));
        n++;
      }
    } else for (const it of this.items) {
      const dx = it.x - px, dz = it.z - pz, d2 = dx * dx + dz * dz;
      if (d2 < r0 || d2 >= r1) continue;
      this.mesh.setMatrixAt(n, it.m);
      if (this.hasCol) this.mesh.setColorAt(n, it.col || _c.set(1, 1, 1));
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.hasCol) this.mesh.instanceColor.needsUpdate = true;
    uploadRange(this.mesh.instanceMatrix, n * 16); if (this.hasCol) uploadRange(this.mesh.instanceColor, n * 3);
    if (n) instSphere(this.mesh); else this.mesh.boundingSphere = null;
  }
}
