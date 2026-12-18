// Shared geometry & procedural material kit for Lane B interiors.
// Merges all static geometry per material to stay well within the <=12 draw calls per interior budget.
import * as THREE from 'three';
import { mergeGeometries, canvasTexture, rng } from '../../core/util.js';

export class InteriorKit {
  constructor(ctx, group, ox, oy, oz, rotY = 0) {
    this.ctx = ctx;
    this.group = group;
    this.ox = ox;
    this.oy = oy;
    this.oz = oz;
    this.rotY = rotY;
    this.cos = Math.cos(rotY);
    this.sin = Math.sin(rotY);
    this.buckets = new Map(); // mat -> { mat, geoms: [], shadow: bool }
    this.group.position.set(ox, oy, oz);
    this.group.rotation.y = rotY;
  }

  /** Transform local (lx, lz) to world [wx, wz]. */
  toWorld(lx, lz) {
    return [
      this.ox + lx * this.cos + lz * this.sin,
      this.oz - lx * this.sin + lz * this.cos,
    ];
  }

  /** Convert local (lx, lz, lyaw) to world spawn {x, y, z, yaw}. */
  localSpawn(lx, ly, lz, localYaw = 0) {
    const [x, z] = this.toWorld(lx, lz);
    return { x, y: this.oy + ly, z, yaw: localYaw + this.rotY };
  }

  /** Add a BufferGeometry to a material bucket. */
  add(mat, geom, { shadow = false } = {}) {
    let b = this.buckets.get(mat);
    if (!b) {
      b = { mat, geoms: [], shadow };
      this.buckets.set(mat, b);
    }
    b.geoms.push(geom);
  }

  /** Add an axis-aligned box in local interior coordinates. */
  box(mat, x0, x1, y0, y1, z0, z1, opts = {}) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.add(mat, g, opts);
  }

  /** Add a rotated box in local interior coordinates. */
  rbox(mat, cx, cy, cz, w, h, d, ry = 0, opts = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(cx, cy, cz);
    this.add(mat, g, opts);
  }

  /** Add a cylinder in local interior coordinates. */
  cyl(mat, cx, y0, y1, cz, rTop, rBot = rTop, segs = 12, opts = {}) {
    const h = Math.abs(y1 - y0);
    if (h < 1e-4) return;
    const g = new THREE.CylinderGeometry(rTop, rBot, h, segs);
    g.translate(cx, (y0 + y1) / 2, cz);
    this.add(mat, g, opts);
  }

  /** Add a local box collider (converted to world space). */
  collider(x0, x1, z0, z1, ly0 = 0, ly1 = 3.5) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
    const [wx, wz] = this.toWorld(cx, cz);
    this.ctx.colliders.addBox(wx, wz, w, d, this.rotY, this.oy + ly0, this.oy + ly1);
  }

  /** Add a local walkable flat rectangle (converted to world space). */
  walkableFlat(x0, x1, z0, z1, ly = 0) {
    const poly = [
      this.toWorld(x0, z0),
      this.toWorld(x1, z0),
      this.toWorld(x1, z1),
      this.toWorld(x0, z1),
    ];
    this.ctx.walkable.addFlat(poly, this.oy + ly);
  }

  /** Add a local walkable ramp/stair rectangle along local +z or +x. */
  walkableRamp(x0, x1, z0, z1, ly0, ly1, axis = 'z') {
    const poly = [
      this.toWorld(x0, z0),
      this.toWorld(x1, z0),
      this.toWorld(x1, z1),
      this.toWorld(x0, z1),
    ];
    this.ctx.walkable.addFn(poly, (wx, wz) => {
      const dx = wx - this.ox, dz = wz - this.oz;
      const lx = dx * this.cos - dz * this.sin;
      const lz = dx * this.sin + dz * this.cos;
      const t = axis === 'z'
        ? Math.max(0, Math.min(1, (lz - z0) / (z1 - z0 || 1)))
        : Math.max(0, Math.min(1, (lx - x0) / (x1 - x0 || 1)));
      return this.oy + ly0 + t * (ly1 - ly0);
    });
  }

  /** Add a crisp text sign/plaque plane in local coordinates. */
  sign(x, y, z, text, { w = 2.4, h = 0.55, bg = '#1e2024', fg = '#ffffff', sub = '', accent = '#c8102e', ry = 0, emissive = 0.35 } = {}) {
    const tex = canvasTexture(512, 128, (g, cw, ch) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, cw, ch);
      if (accent) {
        g.fillStyle = accent;
        g.fillRect(0, 0, 12, ch);
      }
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (sub) {
        g.font = 'bold 42px Helvetica, Arial, sans-serif';
        g.fillText(text, cw / 2, ch * 0.38);
        g.fillStyle = 'rgba(255,255,255,0.75)';
        g.font = '24px Helvetica, Arial, sans-serif';
        g.fillText(sub, cw / 2, ch * 0.74);
      } else {
        g.font = 'bold 48px Helvetica, Arial, sans-serif';
        g.fillText(text, cw / 2, ch / 2);
      }
    });
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: tex,
      emissiveIntensity: emissive,
      roughness: 0.4,
    });
    const g = new THREE.PlaneGeometry(w, h);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    this.add(mat, g);
  }

  /** Merge all buckets into meshes on this.group. */
  finish() {
    for (const { mat, geoms, shadow } of this.buckets.values()) {
      if (!geoms.length) continue;
      for (const g of geoms) {
        for (const k of Object.keys(g.attributes)) {
          if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
        }
      }
      const merged = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms, false);
      if (!merged) continue;
      const m = new THREE.Mesh(merged, mat);
      m.castShadow = shadow;
      m.receiveShadow = true;
      this.group.add(m);
    }
    this.buckets.clear();
  }
}

// ---------- Shared procedural materials for interiors ----------
export function makeInteriorMaterials() {
  const terrazzoTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ddd8ce';
    g.fillRect(0, 0, w, h);
    const r = rng('terrazzo');
    const cols = ['#b8b2a6', '#9e978b', '#ebe7de', '#7c766c'];
    for (let i = 0; i < 400; i++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
    g.strokeStyle = 'rgba(0,0,0,0.06)';
    g.lineWidth = 2;
    g.strokeRect(0, 0, w, h);
  }, { repeat: [20, 20] });

  const carpetTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#535b64';
    g.fillRect(0, 0, w, h);
    const r = rng('carpet');
    for (let i = 0; i < 600; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.strokeRect(0, 0, w / 2, h / 2);
    g.strokeRect(w / 2, h / 2, w / 2, h / 2);
  }, { repeat: [18, 18] });

  const woodTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#b98956';
    g.fillRect(0, 0, w, h);
    const r = rng('wood');
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = r() > 0.5 ? 'rgba(90,50,20,0.08)' : 'rgba(255,230,190,0.06)';
      g.fillRect(0, y, w, 6);
    }
  }, { repeat: [2, 2] });

  const booksTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#262422';
    g.fillRect(0, 0, w, h);
    const r = rng('books');
    const cols = ['#8c2f39', '#2b5876', '#4e6e58', '#b58338', '#4a4e69', '#9a8c98', '#c8102e', '#d6ccc2'];
    for (let row = 0; row < 4; row++) {
      const y0 = row * 64 + 4;
      let x = 2;
      while (x < w - 6) {
        const bw = 6 + Math.floor(r() * 10);
        const bh = 42 + Math.floor(r() * 16);
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.fillRect(x, y0 + (58 - bh), bw - 1, bh);
        x += bw;
      }
      g.fillStyle = '#9c7853';
      g.fillRect(0, row * 64 + 60, w, 4);
    }
  }, { repeat: [2, 1] });

  return {
    terrazzo: new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.38, metalness: 0.05 }),
    carpet: new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92 }),
    wall: new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.85 }),
    wallAccent: new THREE.MeshStandardMaterial({ color: '#3b4046', roughness: 0.8 }),
    neuRed: new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: 0.55 }),
    ceiling: new THREE.MeshStandardMaterial({ color: '#e5e2dc', roughness: 0.9 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: '#26282b', roughness: 0.4, metalness: 0.65 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b4b9be', roughness: 0.3, metalness: 0.75 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cce4f0', transparent: true, opacity: 0.32, roughness: 0.1, metalness: 0.1 }),
    windowGlow: new THREE.MeshStandardMaterial({ color: '#dbe9f2', emissive: new THREE.Color('#c8dff0'), emissiveIntensity: 0.45, roughness: 0.2 }),
    led: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff5e0'), emissiveIntensity: 1.6, roughness: 0.2 }),
    screen: new THREE.MeshStandardMaterial({ color: '#1b2838', emissive: new THREE.Color('#3b6e9c'), emissiveIntensity: 0.75, roughness: 0.25 }),
    books: new THREE.MeshStandardMaterial({ map: booksTex, roughness: 0.75 }),
    upholstery: new THREE.MeshStandardMaterial({ color: '#363b42', roughness: 0.88 }),
  };
}
