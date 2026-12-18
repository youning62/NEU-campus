// Hand-modelled signature towers: Prudential Tower + Center, 111 / 101 Huntington, 200 Clarendon (Hancock),
// Four Seasons One Dalton, Custom House Tower.
import * as THREE from 'three';
import { rng } from '../../core/util.js';
import { GeoBuf, scalePoly, polyCentroidArea, rectPoly, circlePoly } from './geo.js';
import { facadeMaterial, roofMaterial, addHaze, drawTexture, registerNight, registerGlass } from './materials.js';

export const TOWER_REPLACES = [
  'w29623484', 'w405843558',        // 200 Clarendon (outline + part)
  'w818117637', 'r11207403',        // Four Seasons One Dalton
  'w29719177',                      // Custom House Tower
];

const D2R = Math.PI / 180;
// Back Bay street grid (Boylston St) and Huntington Ave orientations (rotation.y so local +x runs along the street)
export const ROT_BACKBAY = Math.atan2(36, 99);      // ~20°
export const ROT_HUNTINGTON = Math.atan2(73, 68);   // ~47°

const C = (hex) => new THREE.Color(hex);

/** set zh / teleport on an existing label (named OSM building) or add a new one */
export function landmarkLabel(ctx, l) {
  const ex = ctx.labels.list.find((o) => o.name === l.name);
  if (ex) { Object.assign(ex, l); return ex; }
  return ctx.labels.add({ kind: 'landmark', ...l });
}

// ---------------------------------------------------------------- materials
function pruMaterial() {
  // Prudential Tower: grey aluminium/stone grid with tall dark window strips (strong vertical banding)
  const ppm = 16, tw = 16, th = 32;
  const bay = 1.6, fl = 4.0;
  const draw = (night) => (g, W, H) => {
    const r = rng(night ? 77 : 78);
    g.fillStyle = night ? '#000' : '#c3c2bc'; g.fillRect(0, 0, W, H);
    const nb = Math.round(tw / bay), nf = Math.round(th / fl), bw = W / nb, fh = H / nf;
    for (let f = 0; f < nf; f++) {
      const litFloor = r() < 0.15;
      for (let b = 0; b < nb; b++) {
        const x = b * bw, y = f * fh;
        const wx = x + bw * 0.28, ww = bw * 0.44, wy = y + fh * 0.1, wh = fh * 0.7;
        if (!night) {
          g.fillStyle = `hsl(205,12%,${30 + r() * 10}%)`; g.fillRect(wx, wy, ww, wh);
          g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(wx, wy, ww, wh * 0.4);
          g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + bw * 0.18, y, bw * 0.04, fh);
        } else if (r() < (litFloor ? 0.9 : 0.35)) {
          g.fillStyle = r() < 0.6 ? '#ffe2b0' : '#e6eeff'; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(wx, wy, ww, wh); g.globalAlpha = 1;
        }
      }
      if (!night) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, f * fh + fh * 0.84, W, fh * 0.14); }
    }
  };
  const map = drawTexture(tw * ppm, th * ppm, draw(false), { repeat: [1 / tw, 1 / th] });
  const em = drawTexture(tw * ppm, th * ppm, draw(true), { repeat: [1 / tw, 1 / th] });
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.6, metalness: 0.15 });
  addHaze(m, 0.8); registerNight(m, 1); registerGlass(m, 0.5);
  return m;
}

function hancockMaterial() {
  // 200 Clarendon: flush reflective blue-grey glass, panels ~1.5 x 3.4 m with hairline mullions
  const ppm = 16, tw = 12, th = 27.2;
  const draw = (night) => (g, W, H) => {
    const r = rng(night ? 11 : 12);
    const nb = 8, nf = 8, bw = W / nb, fh = H / nf;
    g.fillStyle = night ? '#000' : '#8296aa'; g.fillRect(0, 0, W, H);
    for (let f = 0; f < nf; f++) {
      const litFloor = r() < 0.18;
      for (let b = 0; b < nb; b++) {
        if (!night) {
          // slight panel-to-panel distortion (the famous imperfect reflections)
          g.fillStyle = `hsla(${205 + r() * 10},${18 + r() * 10}%,${40 + r() * 14}%,0.55)`;
          g.fillRect(b * bw + 1, f * fh + 1, bw - 2, fh - 2);
        } else if (r() < (litFloor ? 0.85 : 0.22)) {
          g.fillStyle = r() < 0.5 ? '#fff0d0' : '#e0ecff'; g.globalAlpha = 0.35 + r() * 0.4; g.fillRect(b * bw + 1, f * fh + 2, bw - 2, fh * 0.75); g.globalAlpha = 1;
        }
      }
    }
    if (!night) {
      g.fillStyle = 'rgba(60,70,80,0.6)';
      for (let b = 0; b <= nb; b++) g.fillRect(b * bw - 1, 0, 1.5, H);
      for (let f = 0; f <= nf; f++) g.fillRect(0, f * fh - 1, W, 1.5);
    }
  };
  const map = drawTexture(Math.round(tw * ppm), Math.round(th * ppm), draw(false), { repeat: [1 / tw, 1 / th] });
  const em = drawTexture(Math.round(tw * ppm), Math.round(th * ppm), draw(true), { repeat: [1 / tw, 1 / th] });
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.16, metalness: 0.55 });
  addHaze(m, 0.9); registerNight(m, 0.9); registerGlass(m, 1.0);
  return m;
}

function cageMaterial() {
  // vertical steel fins with gaps (111 Huntington crown) — alpha tested
  const t = drawTexture(64, 16, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#d8dde2';
    for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 6, H);
    g.fillRect(0, 0, W, 3);
  }, { repeat: [1, 1] });
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.6, vertexColors: true });
  addHaze(m, 0.8);
  return m;
}

// ---------------------------------------------------------------- builders
export function buildTowers(ctx, root) {
  const lights = [];
  const B = (() => { const m = {}; return (k) => m[k] || (m[k] = new GeoBuf()); })();
  const mats = {};
  const byId = Object.fromEntries(ctx.data.buildings.filter((b) => TOWER_REPLACES.includes(b.id)).map((b) => [b.id, b]));

  // ======================= Prudential Center =======================
  {
    const px = 600, pz = -840, rot = ROT_BACKBAY;
    const W = 50, Dp = 36;
    const shaft = rectPoly(px, pz, W, Dp, rot);
    const pru = B('pru'), metal = B('metal'), dg = B('dglass'), pc = B('precast'), roof = B('roof'), em = B('crownlight');
    const grey = C(0xffffff);
    pru.wall(shaft, 0, 206, grey);
    // crown: light band, recessed glass top floors, solid parapet
    metal.wall(rectPoly(px, pz, W + 0.6, Dp + 0.6, rot), 206, 208.5, C(0xb9b9b4));
    em.wall(rectPoly(px, pz, W + 0.7, Dp + 0.7, rot), 208.5, 209.2, C(0xffffff));
    dg.wall(rectPoly(px, pz, W - 2.4, Dp - 2.4, rot), 208.5, 222, C(0x9aa4ae), { u0: 3 });
    roof.flat(rectPoly(px, pz, W + 0.6, Dp + 0.6, rot), 208.5, C(0x5d5f60), [], true);
    metal.wall(rectPoly(px, pz, W, Dp, rot), 222, 228.5, C(0xc2c2bc));
    em.wall(rectPoly(px, pz, W + 0.1, Dp + 0.1, rot), 222, 222.6, C(0xffffff));
    roof.flat(rectPoly(px, pz, W, Dp, rot), 228.5, C(0x6a6b6c));
    roof.flat(rectPoly(px, pz, W - 2.4, Dp - 2.4, rot), 222, C(0x555555), [], true);
    // rooftop penthouse (2 tiers) + antenna mast
    metal.wall(rectPoly(px, pz, 30, 20, rot), 228.5, 235, C(0xa8a8a4));
    roof.flat(rectPoly(px, pz, 30, 20, rot), 235, C(0x707070));
    metal.wall(rectPoly(px, pz, 14, 10, rot), 235, 239, C(0x9a9a98));
    roof.flat(rectPoly(px, pz, 14, 10, rot), 239, C(0x707070));
    const mast = (r0, r1, y0, y1, n = 8) => {
      const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true);
      g.translate(px, (y0 + y1) / 2, pz);
      metal.geom(g, C(0xc9c9c6));
    };
    mast(2.2, 1.8, 239, 252);
    mast(1.4, 1.4, 250, 254, 10);
    mast(0.9, 0.7, 254, 266);
    mast(0.45, 0.3, 266, 272);
    for (const y of [244, 249, 258]) mast(2.6, 2.6, y, y + 0.6, 12);
    lights.push([px, 272.8, pz, 272]);
    // the Pru's four roof corners also carry obstruction lights
    for (const p of rectPoly(px, pz, W - 2, Dp - 2, rot)) lights.push([p[0], 229.5, p[1], 229]);
    // podium: The Shops at Prudential Center + 800 Boylston base
    const pod = [[556, -731], [625, -716], [660, -728], [700, -766], [748, -812], [752, -832], [735, -888], [712, -945],
      [486, -948], [496, -915], [511, -845], [519, -825], [533, -786], [546, -753]];
    pc.wall(pod, 0, 17, C(0xe9e4da), { u0: 0 });
    roof.flat(pod, 17, C(0x8b8c8a));
    roof.wall(pod, 17, 18.2, C(0xc8c3b8));
    // glass arcade vaults on top of the mall spines
    const vault = (x0, z0, x1, z1, w) => {
      const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0);
      const g = new THREE.CylinderGeometry(w / 2, w / 2, L, 10, 1, true, 0, Math.PI);
      g.rotateZ(Math.PI / 2); g.rotateY(a); g.translate((x0 + x1) / 2, 18.2, (z0 + z1) / 2);
      dg.geom(g, C(0xb5c6d4), { uvScale: 6 });
    };
    vault(560, -760, 700, -800, 9);
    vault(650, -900, 700, -790, 8);
    ctx.colliders.addPolygon(pod, 0, 18);
    landmarkLabel(ctx, { name: 'Prudential Tower', zh: '保诚大厦', x: px, z: pz, poly: shaft, kind: 'landmark', priority: 2, teleport: { x: 560, z: -690, yaw: Math.atan2(-(px - 560), -(pz + 690)) * 1 } });
    landmarkLabel(ctx, { name: 'Prudential Center', zh: '保诚中心', poly: pod, kind: 'landmark', priority: 1 });
  }

  // ======================= 111 Huntington ("R2-D2") & 101 Huntington =======================
  {
    const hx = 667, hz = -752, rot = ROT_HUNTINGTON;
    const pc = B('precast'), dg = B('dglass'), roof = B('roof'), cage = B('cage'), metal = B('metal');
    const beige = C(0xf1e3cc);
    const body = rectPoly(hx, hz, 40, 40, rot, 7);
    pc.wall(body, 0, 124, beige, { u0: 2 });
    // glass corner reveals (dark verticals at chamfers)
    const inner = rectPoly(hx, hz, 34, 34, rot, 6);
    const ch = rectPoly(hx, hz, 40.3, 40.3, rot, 7);
    for (const [i, j] of [[1, 2], [3, 4], [5, 6], [7, 0]]) dg.wall([ch[j], ch[i]], 6, 124, C(0x8797a6), { closed: false });
    // vertical glass strips at the centre of each face
    const mid = rectPoly(hx, hz, 40.3, 40.3, rot);
    for (let k = 0; k < 4; k++) {
      const a = mid[k], b2 = mid[(k + 1) % 4];
      const t0 = 0.44, t1 = 0.56;
      const p0 = [a[0] + (b2[0] - a[0]) * t0, a[1] + (b2[1] - a[1]) * t0], p1 = [a[0] + (b2[0] - a[0]) * t1, a[1] + (b2[1] - a[1]) * t1];
      dg.wall([p1, p0], 6, 128, C(0x8797a6), { closed: false });
    }
    roof.flat(body, 124, C(0x7a7a78));
    pc.wall(inner, 124, 136, beige, { u0: 5 });
    roof.flat(inner, 136, C(0x7a7a78));
    // drum + dome crown with steel fins
    const drum = circlePoly(hx, hz, 13.5, 24);
    dg.wall(drum, 136, 145, C(0x9fb0bf));
    const prof = [];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.01, Math.cos(a) * 14.5), 145 + Math.sin(a) * 19)); }
    const domeG = new THREE.LatheGeometry(prof, 24);
    // uv: u around (24 fins), v along
    const uvs = domeG.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * 12, uvs.getY(i) * 6);
    domeG.translate(hx, 0, hz);
    cage.geom(domeG, C(0xffffff));
    const inG = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x * 0.72, 145 + (p.y - 145) * 0.8)), 16);
    inG.translate(hx, 0, hz);
    dg.geom(inG, C(0x7f8e9c));
    const sp = new THREE.CylinderGeometry(0.25, 0.6, 6, 6); sp.translate(hx, 167, hz); metal.geom(sp, C(0xd0d0d0));
    lights.push([hx, 170.5, hz, 170]);
    ctx.colliders.addPolygon(body, 0, 124);
    landmarkLabel(ctx, { name: '111 Huntington Avenue', zh: '亨廷顿大道111号（R2-D2大楼）', poly: body, kind: 'building' });

    const ox = 716, oz = -804;
    const b101 = rectPoly(ox, oz, 42, 27, rot, 3);
    const st = B('stone');
    st.wall(b101, 0, 103, C(0xd9c8b0), { u0: 7 });
    roof.flat(b101, 103, C(0x6f6d6a));
    roof.wall(b101, 103, 104.2, C(0xb3a48e));
    const mech = rectPoly(ox, oz, 22, 14, rot);
    roof.wall(mech, 103, 109, C(0x8e8a84)); roof.flat(mech, 109, C(0x6a6a6a));
    ctx.colliders.addPolygon(b101, 0, 103);
    landmarkLabel(ctx, { name: '101 Huntington Avenue', zh: '亨廷顿大道101号', poly: b101, kind: 'building' });
  }

  // ======================= 200 Clarendon (John Hancock Tower) =======================
  {
    const p = byId.w29623484 ? byId.w29623484.p : null;
    if (p) {
      const hk = B('hancock'), roof = B('roof');
      hk.wall(p, 0, 240.8, C(0xffffff));
      roof.flat(p, 240.8, C(0x4f5458));
      // thin roof parapet in the same glass
      const c = polyCentroidArea(p);
      hk.wall(scalePoly(p, 0.985, c.x, c.z), 240.8, 241.8, C(0xd0d8e0));
      // mechanical screens inset (dark)
      roof.wall(scalePoly(p, 0.8, c.x, c.z), 240.8, 241.6, C(0x3f4448));
      lights.push([c.x, 243, c.z, 243]);
      for (const k of [0, 8]) lights.push([p[k][0], 242.5, p[k][1], 242]);
      landmarkLabel(ctx, { name: '200 Clarendon', zh: '克拉伦登街200号（约翰·汉考克大厦）', x: c.x, z: c.z, kind: 'landmark', priority: 2, teleport: { x: 1050, z: -1000, yaw: -1.14 } });
    }
  }

  // ======================= Four Seasons One Dalton =======================
  {
    const b = byId.r11207403 || byId.w818117637;
    if (b) {
      const g = B('dalton'), roof = B('roof');
      const c = polyCentroidArea(b.p);
      const col = C(0xbfd0dc);
      g.wall(b.p, 0, 196, col);
      // gently stepped/tapered crown
      const s1 = scalePoly(b.p, 0.96, c.x, c.z), s2 = scalePoly(b.p, 0.9, c.x, c.z), s3 = scalePoly(b.p, 0.82, c.x, c.z);
      roof.flat(b.p, 196, C(0x6b7075));
      g.wall(s1, 196, 210, col);
      roof.flat(s1, 210, C(0x6b7075));
      g.wall(s2, 210, 219, col);
      roof.flat(s2, 219, C(0x6b7075));
      g.wall(s3, 219, 226, col.clone().multiplyScalar(1.05));
      roof.flat(scalePoly(b.p, 0.78, c.x, c.z), 224, C(0x565b60));
      roof.wall(scalePoly(b.p, 0.78, c.x, c.z), 219, 224, C(0x5d6266));
      lights.push([c.x, 227, c.z, 227]);
      ctx.colliders.addPolygon(b.p, 0, 226);
      landmarkLabel(ctx, { name: 'Four Seasons Hotel One Dalton', zh: '四季酒店 One Dalton', kind: 'landmark', teleport: { x: 470, z: -600, yaw: 0.7 } });
    }
  }

  // ======================= Custom House Tower =======================
  {
    const b = byId.w29719177;
    if (b) {
      const st = B('stone'), roof = B('roof'), metal = B('metal'), em = B('clock');
      const c = polyCentroidArea(b.p);
      const sc = C(0xf3ead8);
      st.wall(b.p, 0, 27, sc);
      roof.flat(b.p, 27, C(0x8a8a86));
      // tower aligned with the building's long edge
      const e0 = b.p[0], e1 = b.p[6];
      const rot = Math.atan2(-(e1[1] - e0[1]), e1[0] - e0[0]);
      const sq = (w) => rectPoly(c.x, c.z, w, w, rot);
      st.wall(sq(19), 27, 112, sc, { u0: 1 });
      roof.wall(sq(20.5), 112, 115, C(0xe8e0cc)); roof.flat(sq(20.5), 115, C(0x9a978f));
      st.wall(sq(18.5), 115, 126, sc);
      // clock faces on 4 sides
      for (let k = 0; k < 4; k++) {
        const a = rot + k * Math.PI / 2;
        const nx = Math.cos(a), nz = -Math.sin(a);
        const g = new THREE.CircleGeometry(3.6, 20);
        g.rotateY(a + Math.PI / 2);
        g.translate(c.x + nx * 9.3, 120.5, c.z + nz * 9.3);
        em.geom(g, C(0xf4f0e6));
      }
      roof.wall(sq(20), 126, 128, C(0xe8e0cc)); roof.flat(sq(20), 128, C(0x9a978f));
      st.wall(sq(16.5), 128, 136, sc, { u0: 4 });
      roof.wall(sq(17.5), 136, 137, C(0xe8e0cc));
      roof.pyramid(sq(17.5), 137, c.x, 149, c.z, C(0xb8b9b0));
      const fin = new THREE.CylinderGeometry(0.15, 0.5, 3, 6); fin.translate(c.x, 150.5, c.z); metal.geom(fin, C(0xc0c0c0));
      lights.push([c.x, 152, c.z, 152]);
      landmarkLabel(ctx, { name: 'Custom House Tower', zh: '海关大楼', x: c.x, z: c.z, kind: 'landmark' });
    }
  }

  // ---------------------------------------------------------------- emit meshes (one per material)
  const get = (k) => {
    if (mats[k]) return mats[k];
    let m;
    switch (k) {
      case 'pru': m = pruMaterial(); break;
      case 'hancock': m = hancockMaterial(); break;
      case 'cage': m = cageMaterial(); break;
      case 'metal': m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.5 }); addHaze(m, 0.8); registerGlass(m, 0.8); break;
      case 'crownlight': m = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xdddddd, emissive: 0x9fd0ff, emissiveIntensity: 0, roughness: 0.5 }); addHaze(m, 0.6); registerNight(m, 2.5); break;
      case 'clock': m = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xfff2c8, emissiveIntensity: 0, roughness: 0.6 }); addHaze(m, 0.8); registerNight(m, 1.6); break;
      case 'dalton': {
        m = facadeMaterial('glass').clone();
        m.onBeforeCompile = facadeMaterial('glass').onBeforeCompile;
        m.customProgramCacheKey = facadeMaterial('glass').customProgramCacheKey;
        m.metalness = 0.3; m.roughness = 0.2;
        registerNight(m, 0.9); registerGlass(m, 0.6);
        break;
      }
      case 'roof': m = roofMaterial(); break;
      default: m = facadeMaterial(k); registerNight(m, 1.0); if (m.userData.glassy) registerGlass(m, 0.55);
    }
    return (mats[k] = m);
  };
  for (const k of ['pru', 'hancock', 'cage', 'metal', 'crownlight', 'clock', 'dalton', 'roof', 'precast', 'stone', 'dglass', 'glass']) {
    const buf = B(k);
    if (buf.count) buf.toMesh(root, get(k), { castShadow: true, receiveShadow: false, name: 'skyline-tower-' + k });
  }
  return { lights };
}
