// lamps-furniture: one draw call for many prop types. Every item picks a geometry by distance band
// (LOD) and all items of one material live in a single THREE.BatchedMesh (WEBGL_multi_draw, per-object frustum culling).
// Fallback when the GPU lacks WEBGL_multi_draw (e.g. Firefox): one distance-banded InstancedMesh per (geometry, band),
// i.e. the same thing streetscape/inst.js Banded does.
import * as THREE from 'three';
import { Banded } from '../inst.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();

export class Pool {
  /** @param bands {near: [key, rMax], ...} is given per item; keys registered with geom() */
  constructor(scene, mat, { name = 'pool', castShadow = false, multiDraw = true } = {}) {
    this.scene = scene; this.mat = mat; this.name = name; this.castShadow = castShadow; this.multiDraw = multiDraw;
    this.geoms = new Map(); // key -> BufferGeometry
    this.items = [];        // {x,y,z,ry,s, bands:[[key, rMax]...], cur:-1, id}
    this.lx = 1e9; this.lz = 1e9;
  }
  geom(key, g) { if (!this.geoms.has(key)) this.geoms.set(key, g); return key; }
  /** bands: [[key, rMax], ...] ascending rMax; the item is hidden beyond the last rMax */
  add(x, y, z, ry, bands, s = 1) { const it = { x, y, z, ry, s, bands, cur: -2 }; this.items.push(it); return it; }

  build() {
    if (!this.items.length) return this;
    if (this.multiDraw) {
      try { this._buildBatched(); return this; } catch (e) { console.warn(`[lamps-furniture] BatchedMesh failed (${e.message}), using instanced fallback`); this.batch = null; }
    }
    this._buildBanded();
    return this;
  }
  _matrix(it) {
    _e.set(0, it.ry || 0, 0); _q.setFromEuler(_e); _s.set(it.s, it.s, it.s); _p.set(it.x, it.y, it.z);
    return _m.compose(_p, _q, _s);
  }
  _buildBatched() {
    const used = new Set(); for (const it of this.items) for (const b of it.bands) used.add(b[0]);
    let nv = 0; for (const k of used) nv += this.geoms.get(k).attributes.position.count;
    const bm = new THREE.BatchedMesh(this.items.length, nv, 0, this.mat);
    bm.name = this.name; bm.sortObjects = false; bm.perObjectFrustumCulled = true; bm.frustumCulled = false;
    bm.castShadow = this.castShadow; bm.receiveShadow = true;
    this.gid = new Map();
    for (const k of used) this.gid.set(k, bm.addGeometry(this.geoms.get(k)));
    for (const it of this.items) {
      it.id = bm.addInstance(this.gid.get(it.bands[0][0]));
      bm.setMatrixAt(it.id, this._matrix(it));
      bm.setVisibleAt(it.id, false); it.cur = -1;
    }
    this.batch = bm;
    this.scene.add(bm);
  }
  _buildBanded() {
    const lists = new Map(); // key|rMin|rMax -> items
    for (const it of this.items) {
      let r0 = 0;
      for (const [k, r1] of it.bands) { const kk = `${k}|${r0}|${r1}`; if (!lists.has(kk)) lists.set(kk, []); lists.get(kk).push(it); r0 = r1; }
    }
    this.banded = [];
    for (const [kk, list] of lists) {
      const [k, r0, r1] = kk.split('|');
      this.banded.push(new Banded(this.scene, this.geoms.get(k), this.mat, list, { rMin: +r0, rMax: +r1, castShadow: this.castShadow, name: `${this.name}-${k}` }));
    }
  }
  update(px, pz) {
    if (this.banded) { for (const b of this.banded) b.update(px, pz); return; }
    const bm = this.batch; if (!bm) return;
    for (const it of this.items) {
      const d = Math.hypot(it.x - px, it.z - pz);
      let band = -1;
      for (let i = 0; i < it.bands.length; i++) if (d < it.bands[i][1]) { band = i; break; }
      if (band === it.cur) continue;
      if (band < 0) bm.setVisibleAt(it.id, false);
      else { bm.setGeometryIdAt(it.id, this.gid.get(it.bands[band][0])); bm.setVisibleAt(it.id, true); bm._visibilityChanged = true; }
      it.cur = band;
    }
  }
  get count() { return this.items.length; }
}
