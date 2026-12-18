// Private SMFA materials + one sign atlas (each = one draw call; module total <= 12):
//   smfaBrick   1927 building (Museum Rd / Fenway): soft brown-red brick, light mortar (sampled from the sunlit
//               Commons photo DSC00014: wall median #936859-#947168 incl. mortar)
//   smfaBrick2  1980s-90s Louis Prang wing: slightly redder / darker modular brick
//   smfaStone   limestone / cast-stone trim (belt courses, cornice, base, bands, accent squares, steps)
//   smfaCream   painted cream window frames, fanlights' frames, entrance frames
//   smfaGlass   dark window glass (private: the kit glass role adds a sky emissive that washes out dark glass)
//   smfaCopper  pale verdigris standing-seam copper (roofs) - also the patinated bronze of "Bessie"
//   smfaRoof    light grey membrane flat roofs (BPDA 2023 ortho: near white)
//   smfaSign    atlas: fanlight sunbursts, inscriptions, S-M-F-a tiles, 150 banner, painted SMFA door, art panels
import * as THREE from 'three';
import { canvasTexture, rng } from '../../../../core/util.js';

const rgb = (c, f = 1) => `rgb(${Math.max(0, Math.min(255, c[0] * f)) | 0},${Math.max(0, Math.min(255, c[1] * f)) | 0},${Math.max(0, Math.min(255, c[2] * f)) | 0})`;

/** running-bond brick, tile = 2.4 m x 2.4 m (36 courses of 6.7 cm, 12 bricks of 20 cm per row) */
function brick(base, mortar, seed, vari = 0.11) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, w, h) => {
    g.fillStyle = rgb(mortar); g.fillRect(0, 0, w, h);
    const rows = 36, cols = 12, bw = w / cols, bh = h / rows;
    for (let j = 0; j < rows; j++) {
      const off = j % 2 ? bw / 2 : 0;
      for (let i = -1; i <= cols; i++) {
        const f = 1 + (r() - 0.5) * vari * 2, hue = (r() - 0.5) * 10;
        g.fillStyle = `rgb(${Math.min(255, base[0] * f + hue) | 0},${Math.min(255, base[1] * f) | 0},${Math.min(255, base[2] * f - hue * 0.4) | 0})`;
        g.fillRect(i * bw + off + 1.3, j * bh + 1.3, bw - 2.6, bh - 2.4);
      }
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1 / 2.4, 1 / 2.4] });
}
function plain(base, seed, size = 3, amt = 0.06) {
  const r = rng(seed);
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = rgb(base); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${amt})` : `rgba(255,255,255,${amt * 0.8})`; g.fillRect(r() * w, r() * h, 2, 2); }
  }, { repeat: [1 / size, 1 / size] });
}

export const C = {
  brick: [134, 92, 80], mortar: [176, 169, 158],
  brick2: [122, 78, 66], mortar2: [166, 157, 146],
  stone: [206, 199, 186], cream: [228, 217, 186], copper: [126, 160, 139], roof: [204, 204, 199],
};

export function makeSmfaMaterials(K) {
  if (K.M.smfaBrick) return;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
  K.addMaterial('smfaBrick', std({ map: brick(C.brick, C.mortar, 501) }));
  K.addMaterial('smfaBrick2', std({ map: brick(C.brick2, C.mortar2, 502, 0.09) }));
  K.addMaterial('smfaStone', std({ map: plain(C.stone, 503, 3), roughness: 0.75 }));
  K.addMaterial('smfaCream', std({ color: new THREE.Color().setRGB(...C.cream.map((v) => v / 255)).convertSRGBToLinear(), roughness: 0.6 }));
  // glass: per-opening UV 0..1 (holedWall cell -1): sky reflection at the top, dark interior below
  const gmap = canvasTexture(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#8c9aa2'); gr.addColorStop(0.4, '#55626b'); gr.addColorStop(1, '#353d44');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  K.addMaterial('smfaGlass', std({ map: gmap, roughness: 0.12, metalness: 0.25, emissive: 0xffd9a0, emissiveIntensity: 0 }), { night: 0.55, shadow: false });
  const cmap = canvasTexture(128, 128, (g, w, h) => {
    const r = rng(504);
    g.fillStyle = rgb(C.copper); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,70,55,0.08)' : 'rgba(230,245,235,0.08)'; g.fillRect(r() * w, r() * h, 3, 3); }
    g.fillStyle = 'rgba(70,100,85,0.45)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);   // seams every 0.5 m
  }, { repeat: [1 / 2, 1 / 2] });
  K.addMaterial('smfaCopper', std({ map: cmap, roughness: 0.6, metalness: 0.15 }));
  K.addMaterial('smfaRed', std({ color: 0xb3262f, roughness: 0.5, metalness: 0.3 }));   // painted railings (Louis Prang door)
  K.addMaterial('smfaRoof', std({ map: plain(C.roof, 505, 6, 0.05), roughness: 0.95 }));
  K.addMaterial('smfaSign', std({ map: makeAtlas(), transparent: false, alphaTest: 0.5, roughness: 0.7, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0, side: THREE.DoubleSide }), { shadow: false });
  K.M.smfaSign.emissiveMap = K.M.smfaSign.map;
  K.NIGHT.smfaSign = 0.12;
}

// ---------------------------------------------------------------- atlas (1024 x 1024)
export const AT = {};
function makeAtlas() {
  const S = 1024;
  return canvasTexture(S, S, (g) => {
    g.clearRect(0, 0, S, S);
    const R = (name, x, y, w, h) => { AT[name] = { u0: (x + 0.5) / S, u1: (x + w - 0.5) / S, v0: 1 - (y + h - 0.5) / S, v1: 1 - (y + 0.5) / S, aspect: w / h }; };
    // 1. sunburst fanlight: semicircle (256 x 128), cream with radiating flutes
    {
      const x0 = 0, y0 = 0, cx = x0 + 128, cy = y0 + 128;
      g.fillStyle = rgb(C.cream); g.beginPath(); g.arc(cx, cy, 127, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(120,108,80,0.75)'; g.lineWidth = 3;
      for (let k = 1; k < 13; k++) { const a = Math.PI + (k / 13) * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); g.lineTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118); g.stroke(); }
      g.lineWidth = 6; g.strokeStyle = 'rgba(150,136,100,0.9)';
      g.beginPath(); g.arc(cx, cy, 24, Math.PI, 0); g.stroke();
      g.beginPath(); g.arc(cx, cy, 121, Math.PI, 0); g.stroke();
      R('fan', x0, y0, 256, 128);
    }
    // 2. glazed fanlight (radial muntins over transparent = glass shows through; only bars drawn)
    {
      const x0 = 256, cx = x0 + 128, cy = 128;
      g.strokeStyle = rgb(C.cream); g.lineWidth = 7;
      for (let k = 1; k < 6; k++) { const a = Math.PI + (k / 6) * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.lineTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124); g.stroke(); }
      g.beginPath(); g.arc(cx, cy, 40, Math.PI, 0); g.stroke();
      g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, 122, Math.PI, 0); g.stroke();
      R('fanGlass', x0, 0, 256, 128);
    }
    // 3. bronze-cream letters "SCHOOL OF THE / MUSEUM OF FINE ARTS" (transparent ground), 512 x 128
    {
      const x0 = 512, y0 = 0;
      g.fillStyle = '#efe8d6'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 50px Helvetica, Arial, sans-serif';
      if ('letterSpacing' in g) g.letterSpacing = '3px';
      g.fillText('SCHOOL OF THE', x0 + 256, y0 + 36, 500);
      g.fillText('MUSEUM OF FINE ARTS', x0 + 256, y0 + 94, 500);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      R('letters', x0, y0, 512, 128);
    }
    // 4. frieze inscription, incised in stone (stone ground), 1024 x 64
    {
      const y0 = 136;
      g.fillStyle = rgb(C.stone); g.fillRect(0, y0, 1024, 64);
      g.font = '500 40px "Times New Roman", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if ('letterSpacing' in g) g.letterSpacing = '10px';
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillText('SCHOOL OF THE MUSEUM OF FINE ARTS', 513, y0 + 35, 1000);
      g.fillStyle = 'rgb(120,112,100)'; g.fillText('SCHOOL OF THE MUSEUM OF FINE ARTS', 512, y0 + 33, 1000);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      R('frieze', 0, y0, 1024, 64);
    }
    // 5. S M F a tiles (Louis Prang facade): coloured letters on framed squares, 96 x 96 each
    {
      const y0 = 208, L = [['S', '#e23a3a', '#1b1b1d'], ['M', '#2f7fd8', '#1b1b1d'], ['F', '#f2c230', '#1b1b1d'], ['a', '#e0457e', '#f4f2ee']];
      L.forEach(([ch, fg, bg], i) => {
        const x = i * 100;
        g.fillStyle = '#f0eee8'; g.fillRect(x, y0, 96, 96);
        g.fillStyle = bg; g.fillRect(x + 8, y0 + 8, 80, 80);
        g.fillStyle = fg; g.font = 'bold 66px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(ch, x + 48, y0 + 52);
        R('tile' + i, x, y0, 96, 96);
      });
    }
    // 6. "150 150 150" vertical banner (red-orange to pink, dark numerals), 96 x 420
    {
      const x0 = 420, y0 = 208, w = 96, h = 420;
      const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, '#f2b9c8'); gr.addColorStop(1, '#f0604a');
      g.fillStyle = gr; g.fillRect(x0, y0, w, h);
      g.save(); g.translate(x0 + w / 2, y0 + h / 2); g.rotate(Math.PI / 2);
      g.fillStyle = '#3a1a1c'; g.font = '600 70px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('150 150 150', 0, 4, h - 20); g.restore();
      R('banner150', x0, y0, w, h);
      // small square art sign on top of the banner arm
      g.fillStyle = '#2b3d8f'; g.fillRect(x0, y0 + h + 8, 96, 96); g.fillStyle = '#d8414e'; g.fillRect(x0 + 18, y0 + h + 26, 60, 60);
      g.fillStyle = '#f2c230'; g.fillRect(x0 + 40, y0 + h + 40, 30, 30);
      R('bannerTop', x0, y0 + h + 8, 96, 96);
    }
    // 7. painted door "SMFA" x4 (red ground, blue letters), 160 x 220
    {
      const x0 = 524, y0 = 208;
      g.fillStyle = '#d8323f'; g.fillRect(x0, y0, 160, 220);
      g.fillStyle = '#5b8ee6'; g.font = 'bold 48px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k < 4; k++) g.fillText('SMFa', x0 + 80, y0 + 32 + k * 52, 150);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0 + 79, y0, 2, 220);
      R('smfaDoor', x0, y0, 160, 220);
    }
    // 8. framed art panels (white frame, line drawings), 120 x 200 each
    {
      const r = rng(77);
      for (let i = 0; i < 3; i++) {
        const x0 = 692 + i * 110, y0 = 208, w = 104, h = 180;
        g.fillStyle = '#efece4'; g.fillRect(x0, y0, w, h);
        g.fillStyle = '#d9d3c6'; g.fillRect(x0 + 8, y0 + 8, w - 16, h - 16);
        g.strokeStyle = '#3d3a3a'; g.lineWidth = 2.5;
        for (let k = 0; k < 26; k++) { g.beginPath(); const x = x0 + 12 + r() * (w - 24), y = y0 + 12 + r() * (h - 24); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40, x + (r() - 0.5) * 30, y + (r() - 0.5) * 30); g.stroke(); }
        g.fillStyle = ['#c84a52', '#4e78b8', '#e0a43a'][i]; g.beginPath(); g.arc(x0 + w / 2, y0 + h * 0.45, 14, 0, Math.PI * 2); g.fill();
        R('art' + i, x0, y0, w, h);
      }
    }
    // 9. poster windows (black & white sculpture photos), 64 x 160 each
    {
      const r = rng(91);
      for (let i = 0; i < 4; i++) {
        const x0 = i * 70, y0 = 640;
        g.fillStyle = '#20252c'; g.fillRect(x0, y0, 64, 160);
        g.fillStyle = '#b8bcc2';
        for (let k = 0; k < 7; k++) g.fillRect(x0 + 10 + r() * 30, y0 + 30 + r() * 100, 8 + r() * 16, 10 + r() * 30);
        g.fillStyle = '#e6e8ea'; g.fillRect(x0 + 18 + r() * 12, y0 + 40, 16, 90);
        g.strokeStyle = '#eeeeee'; g.lineWidth = 4; g.strokeRect(x0 + 2, y0 + 2, 60, 156);
        R('poster' + i, x0, y0, 64, 160);
      }
    }
    // 10. Tufts sign on the service gate (white panel), 128 x 96
    {
      const x0 = 300, y0 = 640;
      g.fillStyle = '#f4f4f2'; g.fillRect(x0, y0, 128, 96);
      g.fillStyle = '#3e5e9c'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Tufts', x0 + 64, y0 + 28);
      g.fillStyle = '#3e5e9c'; g.fillRect(x0 + 16, y0 + 56, 96, 4); g.fillRect(x0 + 16, y0 + 68, 70, 4);
      R('tufts', x0, y0, 128, 96);
    }
    // 11. glass-block panel (light grey-green grid), 128 x 64
    {
      const x0 = 440, y0 = 640;
      g.fillStyle = '#9fb0aa'; g.fillRect(x0, y0, 128, 64);
      g.fillStyle = '#c9d6d2';
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) g.fillRect(x0 + i * 16 + 2, y0 + j * 16 + 2, 12, 12);
      R('glassBlock', x0, y0, 128, 64);
    }
    // 12. blank stone name tablet (courtyard wall; the lettering is unreadable in the references)
    {
      const x0 = 580, y0 = 640;
      g.fillStyle = rgb(C.stone); g.fillRect(x0, y0, 256, 48);
      g.strokeStyle = 'rgba(120,112,100,0.6)'; g.lineWidth = 3; g.strokeRect(x0 + 4, y0 + 4, 248, 40);
      R('tablet', x0, y0, 256, 48);
    }
    // 13. red painted panel (red doors), 32 x 32 solid
    g.fillStyle = '#b8282f'; g.fillRect(860, 640, 32, 32); R('red', 862, 642, 28, 28);
    g.fillStyle = '#e9e0c8'; g.fillRect(900, 640, 32, 32); R('creamPanel', 902, 642, 28, 28);
  }, { mipmaps: true });
}
