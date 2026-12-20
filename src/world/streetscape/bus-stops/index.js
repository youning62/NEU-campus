// streetscape sub-module 'bus-stops' (owner: bus-stops agent; brief research/dispatch/streetscape/bus-stops.md).
// Called from streetscape.js via streetscape/_sub.js BEFORE the legacy scatter, so props placed here claim space
// (S.geo.occupy) and legacy random props avoid them.
//
// MBTA bus stops: every stop gets the 2023-style MBTA pole sign (yellow cap with black "T", dark route plates, stop
// name, white body, red accessibility band) on a black pole at the curb; stops whose references show one also get a
// Boston street-furniture shelter (light-grey steel posts, dark flat roof, glass back + downstream end, lit ad panel at
// the upstream end, steel bench, name strip on the roof fascia), open to the curb.
// Geometry comes from the Blender props (GLB); the procedural JS kit below is only the ?noglb fallback.
// Draw calls: shelter frame (instanced, S.furnMat) + glass (instanced) + one merged atlas mesh (poles, sign faces,
// ad/map panels, name strips) = 3.
import * as THREE from 'three';
import { Mesher } from '../mesher.js';
import { Banded } from '../inst.js';
import { mergeGeometries } from '../../../core/util.js';
import { STOPS } from './stops.js';
import { loadProp, placeProp } from '../propGLB.js';
// Blender sources: assets/blender/props/busshelter-mbta.blend, busstop-mbta-sign.blend (BLENDER_SWITCH.md)
import shelterGlb from '../../../../assets/glb/props/busshelter-mbta.glb';
import signGlb from '../../../../assets/glb/props/busstop-mbta-sign.glb';
import adGlb from '../../../../assets/glb/props/busshelter-mbta-ad.glb';

export const name = 'bus-stops';
export const disables = [];

// shelter dimensions (m): Opera Pl / 360 Huntington panos, ortho roof prints ~4.3 x 1.7
// r2 (lead review): 4.7 x 1.6 m roof, 2.7 m high; must match assets/blender/props/busshelter-mbta.blend
const L = 4.7, D = 1.6, H = 2.7;
const FRONT = 0.6, BACK = -0.75;      // post lines (local z, +z = curb side)
const ROOF_FRONT = 0.95;              // roof/fascia front edge (local z)
const AD_X = L / 2 - 0.04, AD_Z = 0.47; // ad panel prop origin inside an end wall (prop spans z AD_Z-0.02 .. AD_Z-1.22)
const CURB_GAP = 0.6;                 // curb edge -> roof front edge

// ------------------------------------------------------------------ atlas layout (1024²)
const AW = 1024, AH = 1024;
const TW = 56, TH = 140, TCOLS = 18, TROWS = 4;           // sign tiles, y 0..560
const STRIP = { x: 0, y: 568, w: 512, h: 20, n: 22 };      // name strips, y 568..1008
const ADS = { x: 520, y: 568, w: 160, h: 300 };            // 3 ad posters, then a route map
const SW = { x: 520, y: 900, s: 32 };                      // solid swatches: 0 black, 1 white, 2 grey, 3 dark frame

function shortName(n) {
  return n.replace(/Massachusetts Ave/g, 'Mass Ave').replace(/ Station/g, ' Sta').replace(/Huntington Ave/g, 'Huntington');
}

function makeAtlas(signs, strips) {
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const e = document.createElement('canvas'); e.width = AW; e.height = AH;
  const g = c.getContext('2d'), ge = e.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, AW, AH);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, AW, AH);
  // --- sign tiles
  signs.forEach((s, i) => {
    const x0 = (i % TCOLS) * TW, y0 = Math.floor(i / TCOLS) * TH, w = TW, h = TH;
    g.fillStyle = '#f4f4f0'; g.fillRect(x0, y0, w, h);
    // yellow rounded cap with black T roundel
    g.fillStyle = '#ffc72c'; g.fillRect(x0, y0, w, 26);
    g.fillStyle = '#111'; g.beginPath(); g.arc(x0 + w / 2, y0 + 13, 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffc72c'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('T', x0 + w / 2, y0 + 14);
    // route plates (navy, white numbers), two per row
    const rs = s.routes.slice(0, 10);
    let y = y0 + 30;
    for (let k = 0; k < rs.length; k += 2) {
      const pair = rs.slice(k, k + 2);
      pair.forEach((r, j) => {
        const pw = pair.length === 1 ? w - 8 : (w - 10) / 2, px = x0 + 4 + j * (pw + 2);
        g.fillStyle = r.startsWith('SL') ? '#7c878e' : '#1c2a44'; g.fillRect(px, y, pw, 12);
        g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.fillText(r, px + pw / 2, y + 6.5);
      });
      y += 14;
    }
    // stop name (wrapped, small)
    g.fillStyle = '#222'; g.font = 'bold 8px Arial';
    const words = s.name.split(' '); let line = '', ly = y + 8;
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (g.measureText(t).width > w - 6 && line) { g.fillText(line, x0 + w / 2, ly); ly += 9; line = wd; } else line = t;
      if (ly > y0 + h - 30) break;
    }
    if (line && ly <= y0 + h - 30) g.fillText(line, x0 + w / 2, ly);
    // "BUS" pictogram line + red accessibility band at the bottom
    g.fillStyle = '#444'; g.font = 'bold 9px Arial'; g.fillText('BUS STOP', x0 + w / 2, y0 + h - 22);
    g.fillStyle = '#da291c'; g.fillRect(x0, y0 + h - 14, w, 14);
    g.fillStyle = '#fff'; g.font = '7px Arial'; g.fillText('#' + s.id, x0 + w / 2, y0 + h - 7);
    g.strokeStyle = '#9a9a96'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    ge.fillStyle = '#202020'; ge.fillRect(x0, y0, w, h); // faint retro-reflective glow at night
  });
  // --- name strips (dark fascia, white MBTA T + stop name)
  strips.forEach((n, i) => {
    const x0 = STRIP.x, y0 = STRIP.y + i * STRIP.h, w = STRIP.w, h = STRIP.h;
    g.fillStyle = '#2f3533'; g.fillRect(x0, y0, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x0 + 12, y0 + h / 2, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2f3533'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', x0 + 12, y0 + h / 2 + 1);
    g.fillStyle = '#f0f0f0'; g.font = 'bold 12px Arial'; g.textAlign = 'left'; g.fillText(n.toUpperCase(), x0 + 26, y0 + h / 2 + 1);
    ge.fillStyle = '#3a3a3a'; ge.fillRect(x0, y0, w, h);
  });
  // --- ad posters (generic, no brands) + route map
  const ad = (k, top, bot, title) => {
    const x0 = ADS.x + k * ADS.w, y0 = ADS.y, w = ADS.w, h = ADS.h;
    const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, top); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    g.fillStyle = 'rgba(230,225,215,0.45)'; g.beginPath(); g.arc(x0 + w * 0.5, y0 + h * 0.4, w * 0.28, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 20px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, x0 + w / 2, y0 + h * 0.78);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x0 + 20, y0 + h * 0.86, w - 40, 6);
    ge.fillStyle = '#d8d8d0'; ge.fillRect(x0, y0, w, h);
    ge.globalAlpha = 0.6; ge.drawImage(c, x0, y0, w, h, x0, y0, w, h); ge.globalAlpha = 1;
  };
  ad(0, '#2a4658', '#0b141c', 'BOSTON');
  ad(1, '#3c4a50', '#121719', 'MBTA');
  { // route map panel
    const x0 = ADS.x + 2 * ADS.w, y0 = ADS.y, w = ADS.w, h = ADS.h;
    g.fillStyle = '#eef0ec'; g.fillRect(x0, y0, w, h);
    g.strokeStyle = '#1c2a44'; g.lineWidth = 3;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x0 + 10, y0 + 40 + k * 45); g.bezierCurveTo(x0 + 60, y0 + 20 + k * 50, x0 + 100, y0 + 90 + k * 30, x0 + w - 10, y0 + 60 + k * 40); g.stroke(); }
    g.strokeStyle = '#00843d'; g.lineWidth = 5; g.beginPath(); g.moveTo(x0 + 10, y0 + h - 40); g.lineTo(x0 + w - 10, y0 + 30); g.stroke();
    g.fillStyle = '#111'; g.font = 'bold 14px Arial'; g.textAlign = 'center'; g.fillText('MBTA', x0 + w / 2, y0 + 16);
  }
  // --- swatches
  ['#16181a', '#f4f4f0', '#9da2a5', '#2b2f31'].forEach((col, k) => { g.fillStyle = col; g.fillRect(SW.x + k * SW.s, SW.y, SW.s, SW.s); });
  const mk = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t; };
  return { map: mk(c), emissiveMap: mk(e) };
}

/** uv rect helpers (v flipped for three's canvas textures) */
const rectUV = (x, y, w, h) => [x / AW, 1 - (y + h) / AH, (x + w) / AW, 1 - y / AH];
const swUV = (k) => { const x = SW.x + k * SW.s + SW.s / 2, y = SW.y + SW.s / 2; return [x / AW, 1 - y / AH, x / AW, 1 - y / AH]; };

/** textured quad: centre (x,y,z), width w along unit (ax,az), height h, normal (nx,nz); uv = [u0,v0,u1,v1] */
function quad(cx, cy, cz, w, h, ax, az, uv) {
  const g = new THREE.PlaneGeometry(w, h);
  // local X -> (ax,0,az), Y -> up, normal = X × Y = (-az,0,ax)
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(ax, 0, az), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-az, 0, ax));
  m.setPosition(cx, cy, cz); g.applyMatrix4(m);
  const a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) ? uv[2] : uv[0], a.getY(i) ? uv[3] : uv[1]);
  return g;
}
function solid(geo, k) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  const uv = swUV(k), n = geo.attributes.position.count, arr = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { arr[i * 2] = uv[0]; arr[i * 2 + 1] = uv[1]; }
  geo.setAttribute('uv', new THREE.BufferAttribute(arr, 2));
  return geo;
}

function shelterFrame() {
  const m = new Mesher();
  const post = '#a9aeb1', roof = '#3b4441', rail = '#9ea3a6', dark = '#2b2f31', bench = '#6f7477';
  for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) for (const z of [BACK, FRONT]) m.boxB(0.08, H - 0.06, 0.08, post, { x, z });
  for (const x of [-0.67, 0.67]) m.boxB(0.06, H - 0.3, 0.06, post, { x, z: BACK });
  m.boxB(0.06, H - 0.3, 0.06, post, { x: -L / 2 + 0.05, z: -0.08 });
  // roof slab with slight front fascia
  m.boxB(L + 0.3, 0.1, D + 0.25, roof, { y: H - 0.1, z: (BACK + FRONT) / 2 + 0.05 });
  m.boxB(L + 0.32, 0.16, 0.05, roof, { y: H - 0.14, z: (BACK + FRONT) / 2 + 0.05 + (D + 0.25) / 2 });
  // glass rails: back wall and downstream end (-x)
  for (const y of [0.12, H - 0.28]) {
    m.box(L - 0.1, 0.05, 0.05, rail, { y, z: BACK });
    m.box(0.05, 0.05, FRONT - BACK - 0.6, rail, { x: -L / 2 + 0.05, y, z: (BACK - 0.08) / 2 + 0.0 });
  }
  // ad panel box at the upstream end (+x), half depth, dark frame
  m.boxB(0.16, 1.95, 1.25, dark, { x: L / 2 - 0.05, y: 0.18, z: -0.07 });
  m.boxB(0.12, 0.18, 1.1, dark, { x: L / 2 - 0.05, y: 0, z: -0.07 });
  // bench: perforated steel seat on two cantilever brackets from the back posts
  m.boxB(1.9, 0.04, 0.4, bench, { x: -0.35, y: 0.44, z: BACK + 0.26 });
  m.boxB(1.9, 0.3, 0.03, bench, { x: -0.35, y: 0.5, z: BACK + 0.07 });
  for (const x of [-1.15, 0.45]) { m.boxB(0.05, 0.44, 0.05, bench, { x, z: BACK + 0.35 }); m.box(0.05, 0.04, 0.35, bench, { x, y: 0.42, z: BACK + 0.2 }); }
  return m.geometry();
}
function shelterGlass() {
  const gs = [];
  const back = new THREE.PlaneGeometry(L - 0.12, H - 0.45); back.translate(0, 0.15 + (H - 0.45) / 2, BACK); gs.push(back);
  const endW = FRONT - BACK - 0.6;
  const end = new THREE.PlaneGeometry(endW, H - 0.45); end.rotateY(Math.PI / 2); end.translate(-L / 2 + 0.05, 0.15 + (H - 0.45) / 2, BACK + endW / 2); gs.push(end);
  return mergeGeometries(gs.map((g) => g.toNonIndexed()));
}

// ------------------------------------------------------------------ prop kit (local frame: +x upstream, +z toward road)
const FACE_MATS = ['adFace', 'mapFace', 'nameStrip', 'signFace'];
const SOLID_SW = { poleBlack: 0, signEdge: 2 };
/** planar quads -> uv 0..1 per quad (u left->right seen from the normal side, v up); gltfpack drops untextured uvs */
function uv01(g) {
  g = g.index ? g.toNonIndexed() : g.clone();
  const p = g.attributes.position, n = g.attributes.normal, arr = new Float32Array(p.count * 2);
  for (let q = 0; q < p.count; q += 6) {
    const e = Math.min(p.count, q + 6), nx = n.getX(q), nz = n.getZ(q), rx = nz, rz = -nx;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = q; i < e; i++) { const u = p.getX(i) * rx + p.getZ(i) * rz, v = p.getY(i); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    for (let i = q; i < e; i++) { arr[i * 2] = (p.getX(i) * rx + p.getZ(i) * rz - u0) / (u1 - u0 || 1); arr[i * 2 + 1] = (p.getY(i) - v0) / (v1 - v0 || 1); }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(arr, 2));
  return g;
}
/** shared loader (streetscape/propGLB.js): frame + glass stay instanced props; textured faces and the sign pole
 *  feed the per-stop atlas mesh. */
async function glbKit(ctx) {
  const Ps = await loadProp(ctx, shelterGlb), Pp = await loadProp(ctx, signGlb);
  const faces = { adFace: [], mapFace: [], nameStrip: [], signFace: [] };
  const inst = [];
  for (const e of Ps.near) { const m = e.mat.name || ''; if (FACE_MATS.includes(m)) faces[m].push(uv01(e.geo)); else inst.push(e); }
  for (const e of inst) if (/^glass/i.test(e.mat.name)) { e.mat.side = THREE.FrontSide; /* panes are solidified: no double-sided transparent pass (saves 1 call) */ e.mat.transparent = true; e.mat.depthWrite = false; }
  const signSolid = [], signPole = [];
  for (const e of Pp.near) { const m = e.mat.name || ''; if (m === 'signFace') faces.signFace.push(uv01(e.geo)); else (m === 'poleBlack' ? signPole : signSolid).push(solid(e.geo.clone(), SOLID_SW[m] ?? 0)); }
  const Pa = await loadProp(ctx, adGlb), ad = { solid: [], faces: [] };
  for (const e of Pa.near) { if ((e.mat.name || '') === 'adFace') ad.faces.push(uv01(e.geo)); else ad.solid.push(solid(e.geo.clone(), 3)); }
  return { prop: { near: inst, far: Ps.far }, faces, signSolid, signPole, ad };
}
/** ?noglb fallback: the original procedural kit (frozen; edit the .blend files instead) */
function jsKit() {
  const u01 = [0, 0, 1, 1], zf = (BACK + FRONT) / 2 + 0.05 + (D + 0.25) / 2 + 0.03;
  const pw = 0.32, ph = 0.8, cy = 2.05 + ph / 2, cz = pw / 2 + 0.045;
  const gm = new THREE.MeshStandardMaterial({ color: 0xb8c8cc, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  return {
    prop: { near: [{ geo: shelterFrame(), mat: null }, { geo: shelterGlass(), mat: gm }], far: [] },
    faces: {
      mapFace: [quad(0.9, 1.45, BACK + 0.03, 0.8, 1.0, 1, 0, u01)],
      nameStrip: [quad(0, H - 0.06, zf, L + 0.3, 0.13, 1, 0, u01)],
      signFace: [quad(0.012, cy, cz, pw, ph, 0, -1, u01), quad(-0.012, cy, cz, pw, ph, 0, 1, u01)],
    },
    signPole: [solid(new THREE.CylinderGeometry(0.035, 0.04, 3.05, 6).translate(0, 1.525, 0), 0)],
    signSolid: [solid(new THREE.BoxGeometry(0.02, ph + 0.01, pw + 0.01).translate(0, cy, cz), 2)],
    ad: { solid: [solid(new THREE.BoxGeometry(0.12, 2.0, 1.2).translate(0, 1.15, -0.62), 3)],
      faces: [quad(0.062, 1.15, -0.62, 1.06, 1.8, 0, -1, u01), quad(-0.062, 1.15, -0.62, 1.06, 1.8, 0, 1, u01)] },
  };
}
/** clone a kit geometry into world space; uv remapped from 0..1 into an atlas rect [u0,v0,u1,v1] */
function toWorld(g, M, rect, shift) {
  const c = g.clone().applyMatrix4(M);
  if (shift) c.translate(shift[0], 0, shift[1]);
  if (rect) { const a = c.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, rect[0] + a.getX(i) * (rect[2] - rect[0]), rect[1] + a.getY(i) * (rect[3] - rect[1])); }
  return c;
}

/** @param ctx world ctx (legacy-filtered data) @param S shared streetscape services (see streetscape.js "S = {")*/
export async function build(ctx, S) {
  const { geo, sideSamples, SW_Y } = S;
  const stats = { stops: 0, shelters: 0, sl: 0, poles: 0, skipped: [] };
  let kit, src = 'glb';
  try { if (typeof location !== 'undefined' && /[?&]noglb/.test(location.search)) throw new Error('noglb'); kit = await glbKit(ctx); }
  catch (e) { if (e.message !== 'noglb') console.warn('[bus-stops] GLB kit failed, JS fallback', e); kit = jsKit(); src = 'js'; }
  const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);
  const mtx = (x, z, a, sc = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, SW_Y, z), _q.setFromAxisAngle(_y, a), new THREE.Vector3(sc, sc, sc));

  // ---------------- curb snapping
  const near = (x, z, on) => {
    let best = null, bestAny = null;
    for (const s of sideSamples) {
      const dx = s.x - x, dz = s.z - z; if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
      const d = Math.hypot(dx, dz);
      if (s.r.t === 'service') continue;
      if (!bestAny || d < bestAny.d) bestAny = { s, d };
      if (on && s.r.name === on && (!best || d < best.d)) best = { s, d };
    }
    // the stop's own street must exist in the game data (else e.g. Washington St SL stops would snap to side streets)
    if (on) return best && best.d < 22 ? best.s : null;
    return bestAny && bestAny.d < 22 ? bestAny.s : null;
  };
  const okPt = (x, z, { cross = 1.0, wall = 0.25, road = 0.15, r = 0.3 } = {}) => {
    if (S.inKeepOut(x, z)) return false;
    if (geo.roadClear(x, z, { service: true }) < road) return false;
    if (geo.railClear(x, z) < 2.0) return false;
    if (geo.inBuilding(x, z, wall)) return false;
    if (cross > 0 && S.crossClear(x, z) < cross) return false;
    return geo.free(x, z, r);
  };

  const frames = [], parts = [];
  const signs = [], strips = [];
  const signIdx = new Map();
  const signTile = (st) => {
    const key = st.r.join(',') + '|' + st.n;
    if (!signIdx.has(key)) { if (signs.length >= TCOLS * TROWS) return 0; signIdx.set(key, signs.length); signs.push({ id: st.id, name: shortName(st.n), routes: st.r }); }
    return signIdx.get(key);
  };
  const placed = [], dbg = [], out = [], lampMounts = [];

  for (const st of STOPS) {
    const ref = st.hint || [st.x, st.z];
    const s0 = near(ref[0], ref[1], st.on);
    if (!s0) { stats.skipped.push(st.id + ':nostreet'); continue; }
    const { nx, nz } = s0; let { ux, uz } = s0;
    // project the stop onto the curb line of that sample
    const t0 = (ref[0] - s0.ex) * ux + (ref[1] - s0.ez) * uz;
    const tc = Math.max(-2, Math.min(2, t0));
    if (Math.abs(t0) > 10) { stats.skipped.push(st.id + ':farcurb'); continue; }
    const ex = s0.ex + ux * tc, ez = s0.ez + uz * tc;
    // upstream direction (traffic arrives from here): local +x of the shelter = (nz, -nx)
    const upx = nz, upz = -nx;
    const at = (t, off) => [ex + upx * t - nx * off, ez + upz * t - nz * off];

    let shelterT = null, kind = st.sh || 0;
    const sc = kind === 2 ? 1.5 : 1;
    if (kind) {
      let off = CURB_GAP + ROOF_FRONT * sc;   // curb edge -> shelter origin
      const cands = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8, 10, -10].map((dt) => [dt, off]);
      // st.pos = roof centre measured on the 2023 ortho: try it first (keeps real set-back from the curb)
      if (st.pos) { const px = st.pos[0] - ex, pz = st.pos[1] - ez; cands.unshift([px * upx + pz * upz, Math.max(off, -(px * nx + pz * nz) + 0.0)]); }
      for (const [dt, of] of cands) {
        const pts = [];
        for (const lx of [-L / 2 * sc, 0, L / 2 * sc]) for (const lz of [BACK * sc - 0.1, ROOF_FRONT * sc - 0.1]) pts.push(at(dt + lx, of - lz));
        if (pts.every(([x, z], i) => okPt(x, z, { cross: 1.2, wall: i % 2 === 0 ? 0.1 : 0.3, r: 0.2 }))) { shelterT = dt; off = of; break; }
      }
      if (shelterT === null) { stats.skipped.push(st.id + ':shelter'); kind = 0; }
      else {
        const [cx, cz] = at(shelterT, off);
        // three: rotation.y = a maps local (0,0,1) -> (sin a, 0, cos a); open side (+z) faces the road (nx, nz)
        const a = Math.atan2(nx, nz);
        const item = { x: cx, y: SW_Y, z: cz, ry: a, s: sc };
        frames.push(item);
        // occupy footprint, colliders (back wall, downstream glass end, ad panel)
        for (const lx of [-1.8, -0.6, 0.6, 1.8]) { const [ox, oz] = at(shelterT + lx * sc, off + 0.1); geo.occupy(ox, oz, 1.0 * sc); }
        const toW = (lx, lz) => [cx + (Math.cos(a) * lx + Math.sin(a) * lz) * sc, cz + (-Math.sin(a) * lx + Math.cos(a) * lz) * sc];
        { const [bx, bz] = toW(0, BACK); S.boxC(bx, bz, L * sc, 0.12, a, H * sc); }
        for (const ex2 of [-AD_X, AD_X]) { const [bx, bz] = toW(ex2, (BACK - 0.08) / 2); S.boxC(bx, bz, 0.1, (-0.08 - BACK) * sc, a, H * sc); }
        // ad panel inside one end wall (st.ad: 'up' (default) | 'down' | 'none', read from the panos)
        const adEnd = st.ad || 'up';
        if (adEnd !== 'none') {
          const axl = adEnd === 'down' ? -AD_X : AD_X;
          { const [bx, bz] = toW(axl, AD_Z - 0.62); S.boxC(bx, bz, 0.14 * sc, 1.2 * sc, a, H * sc); }
        }
        // textured faces from the kit: ad posters (both faces of the end box), route map, name strip
        const M = mtx(cx, cz, a, sc);
        const adK = (Number(st.id) || 0) % 2;
        const adUV = rectUV(ADS.x + adK * ADS.w + 2, ADS.y + 2, ADS.w - 4, ADS.h - 4);
        if (adEnd !== 'none') {
          const Ma = M.clone().multiply(new THREE.Matrix4().makeTranslation(adEnd === 'down' ? -AD_X : AD_X, 0, AD_Z));
          for (const g of kit.ad.solid) parts.push(toWorld(g, Ma));
          for (const g of kit.ad.faces) parts.push(toWorld(g, Ma, adUV));
        }
        for (const g of kit.faces.mapFace) parts.push(toWorld(g, M, rectUV(ADS.x + 2 * ADS.w, ADS.y, ADS.w, ADS.h)));
        if (strips.length < STRIP.n) {
          const k = strips.length; strips.push(shortName(st.n));
          for (const g of kit.faces.nameStrip) parts.push(toWorld(g, M, rectUV(STRIP.x, STRIP.y + k * STRIP.h, STRIP.w, STRIP.h)));
        }
        shelterT = { t: shelterT };
        if (kind === 2) stats.sl++; else stats.shelters++;
      }
    }

    // ---------------- pole sign: upstream of a shelter, else at the stop point; 0.5 m from the curb
    const base = shelterT ? shelterT.t - (L / 2) * sc - 1.0 : 0; // sign marks the head of the stop (downstream)
    let pt = null, onLamp = false;
    // the reference shows the plate on a city street light: mount it there (st.lamp = nearest streetlights.json point)
    if (st.lamp) {
      // same curb move lamps-furniture applies to city survey points (copied from its tryLamp, read-only there),
      // so the plate lands on the post it draws
      let [lx, lz] = st.lamp;
      const median = geo.railClear(lx, lz) < 8 && geo.roadClear(lx, lz) > -0.2;
      let nr = geo.nearestRoad(lx, lz, 30);
      if (nr && nr.r.t === 'service' && nr.r.name == null) { const n2 = geo.nearestRoad(lx, lz, 25, (r) => r.t !== 'service'); if (n2 && n2.excess < 6) nr = n2; }
      if (nr && nr.d > 0.05 && !median && nr.excess < 0.35) { const dx = (nr.px - lx) / nr.d, dz = (nr.pz - lz) / nr.d, dd = nr.hw + 0.5; lx = nr.px - dx * dd; lz = nr.pz - dz * dd; }
      pt = [lx + nx * 0.06, lz + nz * 0.06]; onLamp = true;
    }
    if (!pt) for (const dt of shelterT ? [0, -0.7, -1.4, -2.1, -3, -4, -5, 0.4, -6.5, -8] : [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, 3, -3, 4, -4, 5, -5, 6.5, -6.5, 8, -8]) {
      const [x, z] = at(base + dt, 0.5);
      if (okPt(x, z, { cross: 0.4, wall: 0.3, road: 0.2, r: 0.25 }) && placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > 1.2)) { pt = [x, z]; dbg.push(`${st.id}:${(base + dt - t0 + tc).toFixed(1)}/${s0.r.name || s0.r.t}`); break; }
    }
    if (!pt) { stats.skipped.push(st.id + ':pole'); if (!shelterT) continue; }
    stats.stops++;
    if (pt) {
      const [x, z] = pt; placed.push(pt);
      if (!onLamp) { geo.occupy(x, z, 0.5); S.circ(x, z, 0.08, 3); } // lamps-furniture places the lamp post itself
      // pole + blade from the kit; blade sticks out toward the road, faces toward traffic
      const M = mtx(x, z, Math.atan2(nx, nz));
      const k = signTile(st), tx = (k % TCOLS) * TW, ty = Math.floor(k / TCOLS) * TH;
      const uv = rectUV(tx + 0.5, ty + 0.5, TW - 1, TH - 1);
      const rec = { id: st.id, name: st.n, routes: st.r, sign: [+x.toFixed(2), +z.toFixed(2)], mount: onLamp ? 'streetlight' : 'pole',
        curb: [+ex.toFixed(2), +ez.toFixed(2)], toRoad: [+nx.toFixed(3), +nz.toFixed(3)], upstream: [+upx.toFixed(3), +upz.toFixed(3)],
        shelter: shelterT ? { c: frames[frames.length - 1] && [+frames[frames.length - 1].x.toFixed(2), +frames[frames.length - 1].z.toFixed(2)], ad: st.ad || 'up' } : null };
      out.push(rec);
      if (onLamp) lampMounts.push({ st, x, z, nx, nz, a: Math.atan2(nx, nz), uv, rec });
      else {
        for (const g of kit.signPole) parts.push(toWorld(g, M));
        for (const g of kit.signSolid) parts.push(toWorld(g, M, null));
        for (const g of kit.faces.signFace) parts.push(toWorld(g, M, uv));
      }
      stats.poles++;
    }
  }

  // ---------------- meshes
  if (frames.length) {
    for (const e of kit.prop.near) if (!e.mat) e.mat = S.furnMat;
    placeProp(ctx, S, kit.prop, frames, { name: 'busShelter', rMax: 250, farMax: 900 });
  }
  // plates on street lights: lamps-furniture runs after this module, so resolve the actual lamp post from S.lampGrid
  // on the first frame (nearest lamp within 5 m of the streetlights.json point), then build the atlas mesh
  const finish = () => {
    for (const L0 of lampMounts) {
      let best = null, bd = 25;
      for (const arr of S.lampGrid.m.values()) for (const [lx, lz] of arr) { if (geo.roadClear(lx, lz) < 0.1) continue; /* mast-arm luminaire heads hang over the road */ const d = (lx - L0.st.lamp[0]) ** 2 + (lz - L0.st.lamp[1]) ** 2; if (d < bd) { bd = d; best = [lx, lz]; } }
      const [x, z] = best ? [best[0] + L0.nx * 0.06, best[1] + L0.nz * 0.06] : [L0.x, L0.z];
      if (!best) for (const g of kit.signPole) parts.push(toWorld(g, mtx(x, z, L0.a)));
      for (const g of kit.signSolid) parts.push(toWorld(g, mtx(x, z, L0.a)));
      for (const g of kit.faces.signFace) parts.push(toWorld(g, mtx(x, z, L0.a), L0.uv));
      L0.rec.sign = [+x.toFixed(2), +z.toFixed(2)]; if (!best) L0.rec.mount = 'pole';
    }
    buildAtlasMesh();
    // handoff for roads-markings (BUS STOP kerb paint): research/streets/bus-stops/placed.json is extracted from this line
    console.log('[bus-stops-placed] ' + JSON.stringify(out));
  };
  const buildAtlasMesh = () => { if (!parts.length) return;
    const { map, emissiveMap } = makeAtlas(signs, strips);
    const mat = new THREE.MeshStandardMaterial({ name: 'busStopAtlas', map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
    const g = mergeGeometries(parts.map((p) => { p = p.index ? p.toNonIndexed() : p; for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv'].includes(k)) p.deleteAttribute(k); return p; }));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.name = 'busStopSigns'; mesh.castShadow = false; mesh.receiveShadow = true;
    ctx.scene.add(mesh);
    ctx.time?.onChange?.((t) => { mat.emissiveIntensity = (t.night || 0) * 1.3; });
  };
  if (lampMounts.length) { let done = false; ctx.onUpdate(() => { if (done) return; done = true; try { finish(); } catch (e) { console.error('[streetscape/bus-stops] finish', e); } }); }
  else finish();
  console.log(`[bus-stops] kit ${src}; stops ${stats.stops}/${STOPS.length}, shelters ${stats.shelters}, SL canopies ${stats.sl}, poles ${stats.poles}, skipped ${stats.skipped.join(' ') || '-'}`);
}
