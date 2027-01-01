// 狙击对局 Sniper Duel — 皮肤 Skins: procedural finish textures (canvas, generated once, cached, ref-counted).
//
// acquire(key, size, painter, { srgb }) paints the S x S canvas the first time a key is asked for (painter: see
// paint.js), uploads it as a repeating, mip-mapped CanvasTexture and counts users; release(key) drops one user and
// disposes the GPU texture (and frees the canvas) when the last one lets go. Sizes are capped at 512.
// Texture memory (stats().bytes) counts RGBA8 plus mips (x 4/3) for every live texture.
import * as THREE from 'three';
import { rng, hash } from './paint.js';

export const MAX_SIZE = 512;

export function createTextureCache(renderer = null) {
  const live = new Map(); // key@size -> { tex, users, bytes, canvas }
  const st = { painted: 0, paintMs: 0, disposed: 0 };
  const mk1 = (rgb, srgb) => {
    const t = new THREE.DataTexture(new Uint8Array([rgb[0], rgb[1], rgb[2], 255]), 1, 1);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  /** shared 1 x 1 textures: white albedo (flat layers: the tint is the colour) and "no data" (no wear, no glow) */
  const white = mk1([255, 255, 255], true), none = mk1([0, 0, 0], false);

  function acquire(key, size, painter, { srgb = true } = {}) {
    const S = Math.min(MAX_SIZE, Math.max(16, size | 0)), id = `${key}@${S}`;
    let e = live.get(id);
    if (!e) {
      const t0 = performance.now();
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
      const g = canvas.getContext('2d', { willReadFrequently: true });
      try { painter(g, S, rng(hash(key))); } catch (err) { console.error('[skins] painter', key, err); g.fillStyle = '#ff00ff'; g.fillRect(0, 0, S, S); }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.name = `skin:${id}`;
      e = { tex, users: 0, bytes: Math.round(S * S * 4 * 4 / 3), canvas };
      live.set(id, e);
      st.painted++; st.paintMs += performance.now() - t0;
      if (renderer?.initTexture) { try { renderer.initTexture(tex); } catch { /* uploads on first draw instead */ } }
    }
    e.users++;
    return e.tex;
  }
  function release(tex) {
    if (!tex || tex === white || tex === none) return;
    for (const [id, e] of live) {
      if (e.tex !== tex) continue;
      if (--e.users <= 0) { e.tex.dispose(); e.canvas.width = e.canvas.height = 0; live.delete(id); st.disposed++; }
      return;
    }
  }
  /** a small data URL of a live texture's canvas (picker swatches) */
  function swatch(tex, px = 64) {
    for (const e of live.values()) {
      if (e.tex !== tex) continue;
      const c = document.createElement('canvas'); c.width = c.height = px;
      c.getContext('2d').drawImage(e.canvas, 0, 0, px, px);
      return c.toDataURL('image/png');
    }
    return null;
  }
  return {
    white, none, acquire, release, swatch,
    stats: () => ({ textures: live.size, bytes: [...live.values()].reduce((a, e) => a + e.bytes, 0), painted: st.painted, paintMs: +st.paintMs.toFixed(1), disposed: st.disposed }),
    dispose() { for (const e of live.values()) e.tex.dispose(); live.clear(); white.dispose(); none.dispose(); },
  };
}
