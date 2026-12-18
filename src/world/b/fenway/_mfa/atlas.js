// One private canvas atlas (one material = one draw call) for the MFA lettering and banners:
// the incised "MVSEVM OF FINE ARTS" frieze inscription (real text, Roman V for U), the three exhibition
// banners hung between the portico columns (Nov 2026 Mapillary: "Maverick" | painting | "Kings"), the two
// Fenway entrance banners, and the bronze plaque of the statue pedestal. Banners get a faint emissive at night
// (they are floodlit).
import * as THREE from 'three';

export function makeSignAtlas(K) {
  const S = 1024;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const e = document.createElement('canvas'); e.width = e.height = S;
  const ge = e.getContext('2d');
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  const rect = (x, y, w, h) => ({ u0: (x + 1) / S, u1: (x + w - 1) / S, v0: 1 - (y + h - 1) / S, v1: 1 - (y + 1) / S, aspect: w / h });

  // inscription strip: granite-coloured background, incised (dark, with light lower lip) capitals
  const ins = { x: 0, y: 0, w: 1024, h: 64 };
  g.fillStyle = 'rgb(208,204,195)'; g.fillRect(ins.x, ins.y, ins.w, ins.h);
  g.font = '500 46px "Times New Roman", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '9px';
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillText('MVSEVM OF FINE ARTS', 512 + 1, 35);
  g.fillStyle = 'rgb(118,112,102)'; g.fillText('MVSEVM OF FINE ARTS', 512, 33);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  const inscription = { ...rect(ins.x + 112, ins.y, 800, ins.h), aspect: (800 / 64) };

  // banners 160 x 560 px each (aspect 0.286 -> 2.2 m x 7.7 m)
  const banners = [];
  const bw = 160, bh = 560;
  const drawBanner = (i, fn) => {
    const x = i * (bw + 8), y = 72;
    g.save(); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); fn(x, y); g.restore();
    ge.fillStyle = '#3a3a3a'; ge.fillRect(x, y, bw, bh);
    banners.push(rect(x, y, bw, bh));
  };
  const vtext = (x, y, txt, font, col, off = 0) => {
    g.save(); g.translate(x + bw / 2 + off, y + bh / 2); g.rotate(-Math.PI / 2);
    g.font = font; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 0); g.restore();
  };
  // 0: "Maverick" (white ground, navy script)
  drawBanner(0, (x, y) => {
    g.fillStyle = '#eef1f4'; g.fillRect(x, y, bw, bh);
    g.fillStyle = '#c9d6e6'; g.fillRect(x + 8, y + 8, bw - 16, 40);
    vtext(x, y, 'Maverick', 'italic 700 84px Georgia, serif', '#22346b', 6);
    g.fillStyle = '#22346b'; g.font = '700 18px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MFA', x + bw / 2, y + bh - 22);
  });
  // 1: painting (warm figure on ochre ground)
  drawBanner(1, (x, y) => {
    const gr = g.createLinearGradient(x, y, x + bw, y + bh); gr.addColorStop(0, '#d9b26b'); gr.addColorStop(0.5, '#b07a3c'); gr.addColorStop(1, '#6e3f22');
    g.fillStyle = gr; g.fillRect(x, y, bw, bh);
    g.fillStyle = '#4a2a1a'; g.beginPath(); g.ellipse(x + 80, y + 170, 34, 44, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8cfa0'; g.beginPath(); g.ellipse(x + 80, y + 175, 25, 33, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7a2e1e'; g.beginPath(); g.moveTo(x + 30, y + 470); g.quadraticCurveTo(x + 80, y + 200, x + 130, y + 470); g.fill();
    g.fillStyle = '#f3ead8'; g.fillRect(x + 10, y + bh - 64, bw - 20, 48);
    g.fillStyle = '#3a2416'; g.font = '700 22px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MFA BOSTON', x + bw / 2, y + bh - 40);
  });
  // 2: "Kings" (white ground, black serif + red bar)
  drawBanner(2, (x, y) => {
    g.fillStyle = '#f4f2ee'; g.fillRect(x, y, bw, bh);
    g.fillStyle = '#9b1b1b'; g.fillRect(x + 10, y + 10, bw - 20, 26);
    vtext(x, y, 'Kings', '700 104px Georgia, serif', '#1d1b1a', 4);
    g.fillStyle = '#1d1b1a'; g.font = '700 18px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('MFA', x + bw / 2, y + bh - 22);
  });
  // 3, 4: Fenway entrance banners (red + teal, from the 2017 Mapillary view)
  drawBanner(3, (x, y) => {
    g.fillStyle = '#c4262e'; g.fillRect(x, y, bw, bh);
    vtext(x, y, 'MFA BOSTON', '700 58px Helvetica, Arial, sans-serif', '#ffffff');
  });
  drawBanner(4, (x, y) => {
    const gr = g.createLinearGradient(x, y, x, y + bh); gr.addColorStop(0, '#2c7f86'); gr.addColorStop(1, '#173f63');
    g.fillStyle = gr; g.fillRect(x, y, bw, bh);
    vtext(x, y, 'Art of the Americas', '700 34px Helvetica, Arial, sans-serif', '#f0f0f0');
  });
  // bronze plaque
  const pl = { x: 848, y: 72, w: 160, h: 80 };
  g.fillStyle = '#4b3c28'; g.fillRect(pl.x, pl.y, pl.w, pl.h);
  g.strokeStyle = '#8a7350'; g.lineWidth = 4; g.strokeRect(pl.x + 4, pl.y + 4, pl.w - 8, pl.h - 8);
  g.fillStyle = '#c8b27e'; g.font = '700 14px Georgia, serif'; g.textAlign = 'center';
  g.fillText('APPEAL TO THE', pl.x + 80, pl.y + 30); g.fillText('GREAT SPIRIT', pl.x + 80, pl.y + 48); g.fillText('CYRUS E. DALLIN 1909', pl.x + 80, pl.y + 66);
  const plaque = rect(pl.x, pl.y, pl.w, pl.h);
  // milk-glass lamp globe patch (white by day, glowing at night) for the Fenway lamp posts
  const gl = { x: 848, y: 168, w: 48, h: 48 };
  g.fillStyle = '#f2efe6'; g.fillRect(gl.x, gl.y, gl.w, gl.h);
  ge.fillStyle = '#fff4d8'; ge.fillRect(gl.x, gl.y, gl.w, gl.h);
  const globe = [(gl.x + gl.w / 2) / S, 1 - (gl.y + gl.h / 2) / S];
  // verdigris bronze patina ramp for the Dallin statue: u 0 = deep recess .. 1 = exposed top (mid ~#5f7d6c)
  const pa = { x: 904, y: 168, w: 112, h: 16 };
  const pg = g.createLinearGradient(pa.x, 0, pa.x + pa.w, 0);
  pg.addColorStop(0, '#26332b'); pg.addColorStop(0.35, '#465e51'); pg.addColorStop(0.65, '#5f7d6c'); pg.addColorStop(1, '#86a896');
  g.fillStyle = pg; g.fillRect(pa.x, pa.y, pa.w, pa.h);
  const patina = { u0: (pa.x + 2) / S, u1: (pa.x + pa.w - 2) / S, v: 1 - (pa.y + pa.h / 2) / S };

  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const em = new THREE.CanvasTexture(e); em.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0, roughness: 0.75, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  K.addMaterial('mfaSign', mat, { night: 1.0, shadow: false });
  return { inscription, banners, plaque, globe, patina };
}
