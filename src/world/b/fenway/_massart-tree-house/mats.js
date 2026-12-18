// Private materials for MassArt Tree House (578 Huntington Ave, 2012).
// Colours sampled from Commons "2018 MassArt Treehouse Residence from west/below" (overcast) and Mapillary
// 153186173358012 / 1139201482340856 (see research/buildings/massart-tree-house/spec.md).
//
// thCopper: 1024x1024 facade atlas. 4 two-storey "band" variants (rows of 224 px = 6.5 m tall x 20 m wide,
// horizontally periodic) with copper/orange vertical metal panels, irregular punched windows and lime-green
// strips, + a 128 px solid strip (5 m x 20 m, panels + green strips, no windows) for skirts / top band / fascias.
// Emissive map (512^2, same layout) lights a random subset of the windows at night.
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });

export const ATLAS = {
  W: 20, BAND_H: 6.5, SOLID_H: 5,
  rowPx: 224, solidPx: 128, size: 1024,
  /** v range [v0, v1] (three.js uv, flipY) for band variant k (0..3) or 'solid' */
  v(k) {
    const S = this.size;
    if (k === 'solid') return [1 - (4 * this.rowPx + this.solidPx - 1) / S, 1 - (4 * this.rowPx + 1) / S];
    return [1 - ((k + 1) * this.rowPx - 1) / S, 1 - (k * this.rowPx + 1) / S];
  },
};

// panel palette (weights) — copper / orange / dark copper / ochre / brown-red
// one continuous copper skin: narrow brightness spread (+-5 %) around a warm copper, fine striation only
const PAL = [['#f09665', 0.34], ['#f59d6c', 0.26], ['#e98f5f', 0.20], ['#f8a574', 0.12], ['#e38959', 0.08]];
const GREEN = '#86c540';
function pick(r) { let k = r(), a = 0; for (const [c, w] of PAL) { a += w; if (k < a) return c; } return PAL[0][0]; }

/** deterministic layout of one band: panels, windows, green strips (metres; y from band bottom, up) */
function bandLayout(seed, withWindows) {
  const r = rng(seed), W = ATLAS.W;
  const panels = [];
  for (let x = 0; x < W;) {
    const w = [0.3, 0.45, 0.6, 0.6, 0.9, 1.2][(r() * 6) | 0];
    const split = r() < 0.25 ? 1.2 + r() * 4 : null; // some panels change colour part-way up
    panels.push({ x, w: Math.min(w, W - x), c: pick(r), c2: split ? pick(r) : null, split });
    x += w;
  }
  const wins = [];
  if (withWindows) for (let f = 0; f < 2; f++) {
    const y0 = f * 3.25 + 0.95, h = 1.75;
    let x = 0.4 + r() * 1.2;
    while (x < W - 1.0) {
      const k = r(), w = k < 0.35 ? 0.5 : k < 0.88 ? 0.85 : 1.35;
      if (x + w > W - 0.3) break;
      wins.push({ x, y: y0, w, h, lit: r() < 0.42, warm: r() });
      x += w + 0.8 + r() * 2.4;
    }
  }
  const greens = [];
  const nG = withWindows ? 2 + ((r() * 2) | 0) : 3;
  for (let i = 0, tries = 0; i < nG && tries < 60; tries++) {
    const w = 0.12, h = 2.2 + r() * 3.8, x = 0.3 + r() * (W - 0.8), y = r() * (ATLAS.BAND_H - h);
    const hit = wins.some((o) => x < o.x + o.w + 0.25 && x + w > o.x - 0.25 && y < o.y + o.h + 0.2 && y + h > o.y - 0.2)
      || greens.some((o) => Math.abs(o.x - x) < 2.5);
    if (hit) continue;
    greens.push({ x, y, w, h }); i++;
  }
  return { panels, wins, greens };
}

function drawBand(g, L, x0, y0, wPx, hPx, Hm, lit) {
  const sx = wPx / ATLAS.W, sy = hPx / Hm;
  const X = (m) => x0 + m * sx, Y = (m) => y0 + hPx - m * sy; // y up
  if (lit) {
    g.fillStyle = '#000'; g.fillRect(x0, y0, wPx, hPx);
    for (const o of L.wins) if (o.lit) {
      const c = o.warm < 0.7 ? `rgb(255,${(205 + o.warm * 30) | 0},${(140 + o.warm * 40) | 0})` : 'rgb(215,225,255)';
      g.fillStyle = c; g.fillRect(X(o.x + 0.06), Y(o.y + o.h - 0.06), (o.w - 0.12) * sx, (o.h - 0.12) * sy);
    }
    return;
  }
  const r = rng(Math.round(x0 * 7 + y0 * 13 + 5));
  for (const p of L.panels) {
    const draw = (c, ya, yb) => {
      const gr = g.createLinearGradient(0, Y(yb), 0, Y(ya));
      const f = 0.98 + r() * 0.04;
      gr.addColorStop(0, shade(c, f * 1.015)); gr.addColorStop(1, shade(c, f * 0.985));
      g.fillStyle = gr; g.fillRect(X(p.x), Y(yb), p.w * sx + 0.5, (yb - ya) * sy + 0.5);
    };
    if (p.split) { draw(p.c, 0, p.split); draw(p.c2, p.split, Hm); } else draw(p.c, 0, Hm);
    g.fillStyle = 'rgba(90,45,22,0.28)'; g.fillRect(X(p.x), y0, 1, hPx); // vertical joint (fine striation)
    if (p.split) { g.fillStyle = 'rgba(90,45,22,0.22)'; g.fillRect(X(p.x), Y(p.split), p.w * sx, 1); }
  }
  // speckle / weathering
  for (let i = 0; i < 1800; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.03)'; g.fillRect(x0 + r() * wPx, y0 + r() * hPx, 1.5, 1.5); }
  g.fillStyle = 'rgba(80,38,20,0.35)'; g.fillRect(x0, y0, wPx, 1); // horizontal joint at band top
  for (const o of L.greens) {
    g.fillStyle = GREEN; g.fillRect(X(o.x), Y(o.y + o.h), o.w * sx, o.h * sy);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(o.x + o.w) - 2, Y(o.y + o.h), 2, o.h * sy);
  }
  for (const o of L.wins) {
    // dark bronze frame, glass with soft sky reflection, mullion for wide windows, sill shadow
    g.fillStyle = '#4a3c35'; g.fillRect(X(o.x), Y(o.y + o.h), o.w * sx, o.h * sy);
    const gx = X(o.x + 0.06), gy = Y(o.y + o.h - 0.06), gw = (o.w - 0.12) * sx, gh = (o.h - 0.12) * sy;
    const gr = g.createLinearGradient(0, gy, 0, gy + gh);
    const t = r();
    gr.addColorStop(0, t < 0.3 ? '#8c96a0' : '#6c7176'); gr.addColorStop(0.45, '#55575b'); gr.addColorStop(1, '#3a3837');
    g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
    g.fillStyle = '#2e2622';
    if (o.w > 0.9) g.fillRect(X(o.x + o.w / 2) - 1, gy, 2, gh);
    g.fillRect(gx, Y(o.y + 0.62), gw, 2); // transom (operable lower sash)
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(X(o.x) - 1, Y(o.y), o.w * sx + 2, 2);
  }
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, v * f)) | 0);
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function copperAtlas() {
  const layouts = [0, 1, 2, 3].map((k) => bandLayout(5781 + k * 17, true));
  const solid = bandLayout(5799, false);
  const make = (lit) => canvasTexture(lit ? 512 : 1024, lit ? 512 : 1024, (g, W, H) => {
    const s = W / ATLAS.size, rp = ATLAS.rowPx * s;
    for (let k = 0; k < 4; k++) drawBand(g, layouts[k], 0, k * rp, W, rp, ATLAS.BAND_H, lit);
    drawBand(g, solid, 0, 4 * rp, W, ATLAS.solidPx * s, ATLAS.SOLID_H, lit);
  }, { srgb: !lit });
  const map = make(false), em = make(true);
  for (const t of [map, em]) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; }
  return { map, em };
}

/** dark chocolate-brown base panels with staggered heights (east base, south shaft, spandrels); 1 tile = 8 m */
function brownTex() {
  const r = rng(5782);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = '#4f3d37'; g.fillRect(0, 0, w, h);
    const s = w / 8;
    for (let x = 0; x < 8;) {
      const pw = [0.45, 0.6, 0.9, 1.2][(r() * 4) | 0], cut = r() * 8;
      for (const [a, b] of [[0, cut], [cut, 8]]) {
        const f = 0.9 + r() * 0.2;
        g.fillStyle = shade(['#5d4842', '#56433d', '#634f48', '#4c3a35'][(r() * 4) | 0], f);
        g.fillRect(x * s, a * s, pw * s, (b - a) * s);
        g.fillStyle = 'rgba(25,15,12,0.6)'; g.fillRect(x * s, a * s, pw * s, 1.5);
      }
      g.fillStyle = 'rgba(25,15,12,0.7)'; g.fillRect(x * s, 0, 1.5, h);
      x += pw;
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.04)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 8, 1 / 8] });
}

/** dark grey flamed granite plinth, vertical panels 0.6 x 2.4 m; 1 tile = 2.4 m */
function graniteTex() {
  const r = rng(5783);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#3c4143'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = shade('#4b5254', 0.92 + r() * 0.16); g.fillRect(i * 64 + 1, 1, 62, h - 2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = ['rgba(20,20,20,0.25)', 'rgba(200,200,200,0.18)', 'rgba(90,90,95,0.3)'][(r() * 3) | 0]; g.fillRect(r() * w, r() * h, 1.4, 1.4); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}

/** canopy fascia sign: "MASSACHUSETTS COLLEGE OF ART AND DESIGN" (light letters, slight pastel tints) */
function signTex() {
  return canvasTexture(1024, 48, (g, W, H) => {
    g.fillStyle = '#3b2e29'; g.fillRect(0, 0, W, H);
    const txt = 'MASSACHUSETTS COLLEGE OF ART AND DESIGN';
    g.font = 'bold 34px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle';
    const tw = g.measureText(txt).width, sp = (W - 30 - tw) / (txt.length - 1);
    let x = 15;
    const tints = ['#f4eee8', '#f6d9e2', '#e6f0f6', '#f7ecd2'];
    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(ch, x + 1.5, H / 2 + 2.5);
      g.fillStyle = tints[i % 4]; g.fillText(ch, x, H / 2 + 1);
      x += g.measureText(ch).width + sp;
    }
  }, { srgb: true });
}

export function treeHouseMaterials(K) {
  if (K.M.thCopper) return;
  const a = copperAtlas();
  K.addMaterial('thCopper', std({ map: a.map, emissive: 0xffffff, emissiveMap: a.em, emissiveIntensity: 0, roughness: 0.7, metalness: 0 }), { night: 0.85 });
  K.addMaterial('thBrown', std({ map: brownTex(), roughness: 0.6, metalness: 0.2 }));
  K.addMaterial('thGreen', std({ color: 0x86c540, roughness: 0.5, metalness: 0.15 }));
  K.addMaterial('thGranite', std({ map: graniteTex(), roughness: 0.8 }));
  K.addMaterial('thSign', std({ map: signTex(), roughness: 0.6 }));
}
