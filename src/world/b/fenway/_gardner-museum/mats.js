// Private materials for the Isabella Stewart Gardner Museum (fenway/gardner-museum).
// Colours sampled from references (see research/buildings/gardner-museum/spec.md):
//   palace brick: overcast Mapillary #877a6c / Commons 08 #b48e70, sunlit Commons 07 #d6cac0 -> albedo ~#b3a08c
//   roof tile: terracotta, shaded #845954 -> #a35a44
//   Piano wing pre-patinated copper panels: overcast #739a98 / #7b9e98 (Commons 02)
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const rgb = (c, f = 1) => `rgb(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;

/** tan wire-cut brick, running bond, 2.4 m tile (12 bricks x 36 courses) */
function brickTex(base, mortar, seed) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgb(mortar); g.fillRect(0, 0, w, h);
    const bw = w / 12, bh = h / 36;
    for (let row = 0; row < 36; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let i = -1; i < 13; i++) {
        const f = 1 + (r() - 0.5) * 0.12, hue = (r() - 0.5) * 8;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.4) | 0})`;
        g.fillRect(i * bw + off + 1, row * bh + 1, bw - 2, bh - 1.8);
      }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

/** barrel/pan terracotta tiles: courses along the eave (u) with v up-slope; tile 2.4 m */
function tileTex(seed) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#6e3527'; g.fillRect(0, 0, w, h);
    const cols = 12, rows = 8, cw = w / cols, ch = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const f = 0.86 + r() * 0.26;
      const gr = g.createLinearGradient(i * cw, 0, (i + 1) * cw, 0);
      gr.addColorStop(0, rgb([120, 58, 42], f)); gr.addColorStop(0.5, rgb([172, 92, 68], f)); gr.addColorStop(1, rgb([112, 54, 40], f));
      g.fillStyle = gr; g.fillRect(i * cw + 0.5, j * ch, cw - 1, ch - 2);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(i * cw, j * ch + ch - 3, cw, 2);
    }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

/** pre-patinated copper panels ~1.3 x 1.45 m, patchwork of slightly different greens, thin joints */
function copperTex(seed) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#6d8a84'; g.fillRect(0, 0, w, h);
    const cols = 8, rows = 8, cw = w / cols, ch = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const f = 0.9 + r() * 0.2, gsh = (r() - 0.5) * 14;
      g.fillStyle = `rgb(${(132 * f) | 0},${(170 * f + gsh) | 0},${(160 * f + gsh * 0.5) | 0})`;
      g.fillRect(i * cw + 1.5, j * ch + 1.5, cw - 3, ch - 3);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,70,66' : '190,220,210'},0.07)`; g.fillRect(i * cw + r() * cw, j * ch + r() * ch, 2 + r() * 10, 1 + r() * 3); }
    }
  }, { repeat: [1 / 10.4, 1 / 11.6] });
}

/** 4x4 atlas of the palace's tall multi-pane windows (dark green frames, 3 x 4 panes), with night emissive */
function winAtlas(seed) {
  const r = rng(seed);
  const cells = []; for (let i = 0; i < 16; i++) cells.push({ lit: r() < 0.45, shade: r() < 0.35, k: 0.75 + r() * 0.25, refl: r() });
  const draw = (night) => (g, w) => {
    const c = w / 4;
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * c, y = Math.floor(i / 4) * c, s = cells[i];
      if (night) {
        g.fillStyle = s.lit ? `rgb(${(250 * s.k) | 0},${(196 * s.k) | 0},${(122 * s.k) | 0})` : '#040506';
        g.fillRect(x, y, c, c);
        if (s.lit && s.shade) { g.fillStyle = 'rgba(90,50,20,0.5)'; g.fillRect(x, y, c, c * 0.3); }
      } else {
        const gr = g.createLinearGradient(x, y, x + c * 0.4, y + c);
        gr.addColorStop(0, '#9fb3bf'); gr.addColorStop(0.35 + s.refl * 0.2, '#5f727d'); gr.addColorStop(1, '#2f3a40');
        g.fillStyle = gr; g.fillRect(x, y, c, c);
        if (s.shade) { g.fillStyle = 'rgba(214,206,190,0.85)'; g.fillRect(x, y, c, c * (0.15 + s.refl * 0.3)); }
      }
      g.fillStyle = night ? '#000' : '#26302b';
      const fw = c * 0.07, mw = c * 0.03;
      g.fillRect(x, y, c, fw); g.fillRect(x, y + c - fw, c, fw); g.fillRect(x, y, fw, c); g.fillRect(x + c - fw, y, fw, c);
      for (let k = 1; k < 3; k++) g.fillRect(x + (c * k) / 3 - mw / 2, y, mw, c);
      for (let k = 1; k < 4; k++) g.fillRect(x, y + (c * k) / 4 - mw / 2, c, mw * (k === 2 ? 1.6 : 1));
    }
  };
  return { map: canvasTexture(512, 512, draw(false)), emissive: canvasTexture(256, 256, draw(true)) };
}

/** Piano-wing glazing: low-iron green-grey glass, 1.5 m modules x 2 lights per 4.2 m floor, silver mullions */
function glassTex(seed) {
  const r = rng(seed);
  const cells = []; for (let i = 0; i < 8; i++) cells.push({ f: 0.9 + r() * 0.2, lit: r() < 0.8, k: 0.8 + r() * 0.2 });
  const draw = (night) => (g, w, h) => {
    const cw = w / 4, ch = h / 2;
    g.fillStyle = night ? '#000' : '#a9b2b0'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const c = cells[j * 4 + i];
      if (night) g.fillStyle = c.lit ? `rgb(${(246 * c.k) | 0},${(222 * c.k) | 0},${(176 * c.k) | 0})` : '#06080a';
      else { const gr = g.createLinearGradient(i * cw, j * ch, i * cw + cw * 0.6, (j + 1) * ch); gr.addColorStop(0, `rgb(${(178 * c.f) | 0},${(200 * c.f) | 0},${(198 * c.f) | 0})`); gr.addColorStop(1, `rgb(${(104 * c.f) | 0},${(128 * c.f) | 0},${(128 * c.f) | 0})`); g.fillStyle = gr; }
      g.fillRect(i * cw + 3, j * ch + (j ? 2 : 6), cw - 6, ch - (j ? 4 : 8));
    }
  };
  const o = { repeat: [1 / 6, 1 / 4.2] };
  return { map: canvasTexture(256, 256, draw(false), o), emissive: canvasTexture(128, 128, draw(true), o) };
}

export function gardnerMaterials(K) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  K.addMaterial('gBrick', std({ map: brickTex([178, 154, 132], [192, 180, 164], 3101) }));
  K.addMaterial('gBrickY', std({ map: brickTex([146, 124, 104], [170, 156, 140], 3105) }));   // raised 'Y' strip (rougher, darker)
  K.addMaterial('gTile', std({ map: tileTex(3102), roughness: 0.8 }));
  K.addMaterial('gTrim', std({ color: 0xd8cfbf, roughness: 0.7 }));
  K.addMaterial('gCopper', std({ map: copperTex(3103), roughness: 0.6, metalness: 0 }));
  const wa = winAtlas(3104);
  K.addMaterial('gWin', std({ map: wa.map, emissive: 0xffffff, emissiveMap: wa.emissive, emissiveIntensity: 0, roughness: 0.15, metalness: 0.3 }), { night: 0.9, shadow: false });
  const gg = glassTex(3106);
  K.addMaterial('gGlass', std({ map: gg.map, emissive: 0xffffff, emissiveMap: gg.emissive, emissiveIntensity: 0, roughness: 0.15, metalness: 0 }), { night: 0.75, shadow: false });
  K.addMaterial('gFin', new THREE.MeshStandardMaterial({ color: 0xd6ebe6, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }), { shadow: false });
}
