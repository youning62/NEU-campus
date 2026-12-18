// One shared canvas atlas for every sign / lettering in campusNorth (one material, one draw call).
import * as THREE from 'three';
import { P3 } from './kit.js';

export class SignAtlas {
  constructor(size = 2048) {
    this.size = size;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext('2d');
    this.x = 0; this.y = 0; this.rowH = 0;
    this.vx = size; this.vy = 0; this.vw = 0; this.hmax = size - 420; // right strip reserved for vertical signs
  }
  /** vertical blade sign: letters stacked top to bottom. returns rect with aspect = w/h (< 1) */
  addVertical(text, { font = 'bold 80px Helvetica, Arial, sans-serif', fg = '#fff', bg = '#7a1420', lh = 92, w = 110, border = null } = {}) {
    const h = lh * text.length + 30;
    if (this.vy + h > this.size) { this.vx -= this.vw + 4; this.vy = 0; this.vw = 0; }
    const x = this.vx - w, y = this.vy, g = this.g;
    this.vw = Math.max(this.vw, w);
    this.vy += h + 4;
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(x + 6, y + 6, w - 12, h - 12); }
    g.font = font; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) g.fillText(text[i], x + w / 2, y + 15 + lh * (i + 0.5));
    const S = this.size;
    return { u0: (x + 1) / S, u1: (x + w - 1) / S, v0: 1 - (y + h - 1) / S, v1: 1 - (y + 1) / S, aspect: w / h };
  }
  /** allocate + draw a sign; returns {u0,v0,u1,v1,aspect} */
  add(text, { font = 'bold 72px Georgia, "Times New Roman", serif', fg = '#e9e3d0', bg = null, h = 96, pad = 20, border = null, sub = null, subFont = null, letterSpacing = 0 } = {}) {
    const g = this.g;
    g.font = font;
    let tw = g.measureText(text).width + letterSpacing * text.length;
    if (sub) { g.font = subFont || font; tw = Math.max(tw, g.measureText(sub).width); }
    const w = Math.ceil(Math.min(this.hmax, tw + pad * 2));
    if (this.x + w > this.hmax) { this.x = 0; this.y += this.rowH + 4; this.rowH = 0; }
    if (this.y + h > this.size) { this.y = 0; } // overflow: overwrite (should not happen)
    const x = this.x, y = this.y;
    this.x += w + 4; this.rowH = Math.max(this.rowH, h);
    if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
    if (border) { g.strokeStyle = border; g.lineWidth = 4; g.strokeRect(x + 4, y + 4, w - 8, h - 8); }
    g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = font;
    if (letterSpacing && 'letterSpacing' in g) g.letterSpacing = letterSpacing + 'px';
    if (sub) {
      g.fillText(text, x + w / 2, y + h * 0.36, w - pad);
      g.font = subFont || font; g.fillText(sub, x + w / 2, y + h * 0.76, w - pad);
    } else g.fillText(text, x + w / 2, y + h / 2 + 2, w - pad);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    const S = this.size;
    return { u0: (x + 1) / S, u1: (x + w - 1) / S, v0: 1 - (y + h - 1) / S, v1: 1 - (y + 1) / S, aspect: w / h };
  }
  texture() {
    const t = new THREE.CanvasTexture(this.canvas);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
}

/** place a sign quad on edge frame E centered at u, bottom at y, height h, offset d out of the wall */
export function signQuad(B, mat, E, rect, u, y, h, d = 0.05) {
  const w = h * rect.aspect;
  B.quad(mat, P3(E, u - w / 2, y, d), P3(E, u + w / 2, y, d), P3(E, u + w / 2, y + h, d), P3(E, u - w / 2, y + h, d),
    [rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1], [E.nx, 0, E.nz]);
  return w;
}
