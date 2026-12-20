// lamps-furniture: Northeastern lamp-post banners. One 512x512 canvas atlas (4 designs x 2 rows = 128x256 cells)
// and one merged mesh for every banner in the world (1 draw call).
// Refs: Mapillary 1821012959350763 (2026-11: cyan text banner + photo banner pair on each Huntington pole),
// 1529475639240601; NEU red #c8102e, black/dark grey.
import * as THREE from 'three';
import { canvasTexture, mergeGeometries } from '../../../core/util.js';

const RED = '#c8102e';
// cells: 0 red monogram, 1 black/red, 2 cyan campaign text, 3 "photo" portrait on dark red
function draw(g, W, H) {
  const cw = 128, ch = 256;
  const N = (x, y, size, col) => { g.fillStyle = col; g.font = `bold ${size}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', x, y); };
  const lines = (x, y, arr, size, col, font = 'Helvetica, Arial, sans-serif', bold = 'bold') => {
    g.fillStyle = col; g.font = `${bold} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    arr.forEach((t, i) => g.fillText(t, x, y + i * size * 1.15));
  };
  // row 1 (bottom half of the atlas): Museum of Fine Arts frontage banners, white / yellow verticals (Mapillary 1123071553670904)
  {
    const y0 = ch;
    const mfa = (cx, bg, fg, words) => { g.fillStyle = bg; g.fillRect(cx, y0, cw, ch); lines(cx + 64, y0 + 40, words, 26, fg, 'Georgia, serif'); g.fillStyle = fg; g.fillRect(cx + 20, y0 + 214, 88, 3); lines(cx + 64, y0 + 232, ['mfa.org'], 13, fg, 'Helvetica, Arial, sans-serif', ''); };
    mfa(0, '#f4f1e8', '#111111', ['M', 'F', 'A']);
    mfa(cw, '#f2c230', '#111111', ['Art', 'for', 'all']);
    mfa(cw * 2, '#f4f1e8', '#111111', ['Museum', 'of Fine', 'Arts', 'Boston']);
    mfa(cw * 3, '#f2c230', '#1a1a1a', ['M', 'F', 'A']);
  }
  for (let row = 0; row < 1; row++) {
    const y0 = row * ch;
    // 0: red with white N + wordmark
    g.fillStyle = RED; g.fillRect(0, y0, cw, ch);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, y0, cw, 10); g.fillRect(0, y0 + ch - 10, cw, 10);
    N(64, y0 + 82, 92, '#ffffff');
    lines(64, y0 + 168, ['Northeastern', 'University'], 17, '#ffffff', 'Georgia, serif', 'bold');
    g.fillStyle = '#ffffff'; g.fillRect(28, y0 + 214, 72, 3);
    // 1: black with red band + white N
    g.fillStyle = '#232323'; g.fillRect(cw, y0, cw, ch);
    g.fillStyle = RED; g.fillRect(cw, y0 + 150, cw, 58);
    N(cw + 64, y0 + 76, 84, '#ffffff');
    lines(cw + 64, y0 + 170, ['NORTHEASTERN'], 14, '#ffffff');
    lines(cw + 64, y0 + 189, ['UNIVERSITY'], 12, '#ffffff', 'Helvetica, Arial, sans-serif', '');
    // 2: cyan campaign banner, white text (as in the 2026 references)
    g.fillStyle = '#3ea9cf'; g.fillRect(cw * 2, y0, cw, ch);
    lines(cw * 2 + 64, y0 + 60, ['Here,', 'curiosity', 'goes', 'further.'], 20, '#ffffff');
    g.fillStyle = '#ffffff'; g.fillRect(cw * 2 + 22, y0 + 200, 84, 2);
    lines(cw * 2 + 64, y0 + 222, ['Northeastern'], 15, '#ffffff', 'Georgia, serif');
    // 3: portrait photo banner on dark red-brown
    const gx = cw * 3;
    const gr = g.createLinearGradient(gx, y0, gx, y0 + ch); gr.addColorStop(0, '#5b1d22'); gr.addColorStop(1, '#2a1416');
    g.fillStyle = gr; g.fillRect(gx, y0, cw, ch);
    g.fillStyle = '#20232b'; g.beginPath(); g.ellipse(gx + 64, y0 + 210, 56, 60, 0, Math.PI, 0); g.fill();          // shoulders
    g.fillStyle = '#c99a7c'; g.beginPath(); g.ellipse(gx + 64, y0 + 120, 30, 38, 0, 0, Math.PI * 2); g.fill();      // face
    g.fillStyle = '#2b1a14'; g.beginPath(); g.ellipse(gx + 64, y0 + 96, 33, 24, 0, Math.PI, 0); g.fill();           // hair
    g.fillStyle = '#ffffff'; g.fillRect(gx + 50, y0 + 136, 28, 4);                                                    // smile
    g.fillStyle = RED; g.fillRect(gx, y0 + ch - 34, cw, 34);
    lines(gx + 64, y0 + ch - 17, ['Northeastern'], 15, '#ffffff', 'Georgia, serif');
  }
}

let _tex = null;
export function bannerTexture() {
  if (!_tex) _tex = canvasTexture(512, 512, draw, { anisotropy: 4 });
  return _tex;
}

/** a pair of banners on a goose pole: geometry in world space. design = [roadSideCell, backSideCell] */
const Y0 = 3.72, Y1 = 5.55, Z0 = 0.1, Z1 = 0.88;
function quad(cell, side, front) {
  // plane in the local z-y plane, normal +x (front) or -x (back). side = +1 road side, -1 building side
  const c4 = cell % 4, row = cell >> 2; // cells 0-3 NEU (canvas top => v 0.5..1), 4-7 MFA (v 0..0.5)
  const u0 = c4 * 0.25, u1 = u0 + 0.25, v0 = row ? 0 : 0.5, v1 = row ? 0.5 : 1.0;
  const za = side * Z0, zb = side * Z1;
  const xo = front ? 0.012 : -0.012;
  // corners: (z near pole, y low), (z far, y low), (z far, y high), (z near, y high)
  const P = [[xo, Y0, za], [xo, Y0, zb], [xo, Y1, zb], [xo, Y1, za]];
  // seen from +x looking -x: +z is to the left... map u so the text reads correctly from each face
  const flip = (front ? 1 : -1) * side < 0;
  const U = flip ? [u0, u1, u1, u0] : [u1, u0, u0, u1];
  const V = [v0, v0, v1, v1];
  const order = (front ? 1 : -1) * side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
  const pos = [], uv = [], nrm = [];
  for (const i of order) { pos.push(...P[i]); uv.push(U[i], V[i]); nrm.push(front ? 1 : -1, 0, 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
export function bannerMesh(list) {
  // list: [{x,y,z,ry, design:[a,b]}]
  const parts = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  for (const b of list) {
    e.set(0, b.ry, 0); q.setFromEuler(e); p.set(b.x, b.y, b.z); m.compose(p, q, s);
    const sides = [[1, b.design[0]], [-1, b.design[1]]];
    for (const [side, cell] of sides) for (const front of [true, false]) parts.push(quad(cell, side, front).applyMatrix4(m));
  }
  if (!parts.length) return null;
  const geo = mergeGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({ map: bannerTexture(), roughness: 0.85, metalness: 0, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lf-banners'; mesh.castShadow = false; mesh.receiveShadow = true;
  return mesh;
}
