// Christian Science Plaza: The Mother Church (1894 Romanesque church + 1906 Renaissance Extension with its
// great dome) and the 210 m reflecting pool. The OSM building parts give the massing; dome & pool by hand.
import * as THREE from 'three';
import { rng, pointInPoly } from '../../core/util.js';
import { GeoBuf, polyCentroidArea, circlePoly } from './geo.js';
import { extrudeOne } from './generic.js';
import { addHaze, drawTexture, registerNight, registerGlass, roofMaterial } from './materials.js';
import { landmarkLabel } from './towers.js';

const MAIN = 'w240255388';
// all building parts of the Mother Church complex (centroids inside the outline)
export const CS_REPLACES = [MAIN, 'w240255392', 'w240255394', 'w240255396', 'w240255419', 'w240255423', 'w240255425',
  'w240255428', 'w240255429', 'w240255436', 'w240255441', 'w240255445', 'w240255455', 'w240255461', 'w240255467',
  'w240255469', 'w240255483', 'w240255489', 'w240255493', 'w240386644', 'w240535488'];

const C = (h) => new THREE.Color(h);

function churchMaterial() {
  // Indiana limestone / New Hampshire granite with tall round-arched windows, ~4 m bays
  const ppm = 16, tw = 8, th = 16;
  const draw = (night) => (g, W, H) => {
    g.fillStyle = night ? '#000' : '#e8e1d2'; g.fillRect(0, 0, W, H);
    if (!night) {
      const r = rng(5);
      for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(120,110,95,${r() * 0.08})`; g.fillRect(r() * W, r() * H, 6 + r() * 10, 3); }
      g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 0; y < H; y += 10) g.fillRect(0, y, W, 1);
    }
    for (let b = 0; b < 2; b++) {
      const cx = (b + 0.5) * W / 2, ww = W * 0.17;
      for (const [y0, hh] of [[H * 0.12, H * 0.32], [H * 0.6, H * 0.22]]) {
        g.fillStyle = night ? 'rgba(255,214,150,0.8)' : '#3c3a3a';
        g.beginPath(); g.moveTo(cx - ww, H - y0); g.lineTo(cx - ww, H - y0 - hh); g.arc(cx, H - y0 - hh, ww, Math.PI, 0); g.lineTo(cx + ww, H - y0); g.fill();
      }
      if (!night) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(b * W / 2 + W * 0.02, 0, W * 0.04, H); }
    }
  };
  const map = drawTexture(tw * ppm, th * ppm, draw(false), { repeat: [1 / tw, 1 / th] });
  const em = drawTexture(tw * ppm, th * ppm, draw(true), { repeat: [1 / tw, 1 / th] });
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.85 });
  addHaze(m, 0.6); registerNight(m, 0.6);
  return m;
}

export function buildCSPlaza(ctx, root) {
  const byId = Object.fromEntries(ctx.data.buildings.filter((b) => CS_REPLACES.includes(b.id)).map((b) => [b.id, b]));
  const main = byId[MAIN];
  if (!main) return;
  const walls = new GeoBuf(), roofs = new GeoBuf(), dome = new GeoBuf(), metal = new GeoBuf();
  const lime = C(0xffffff), granite = C(0xd9cfc6);
  // outline as a low plinth / connecting wings
  extrudeOne({ ...main, h: 10, roof: 'flat' }, walls, roofs, { tint: lime, mech: false });
  for (const id of CS_REPLACES) {
    const b = byId[id];
    if (!b || id === MAIN || id === 'w240255419' || id === 'w240255493') continue;
    const tint = (b.col || '').toUpperCase() === '#BBBBCC' ? granite : lime;
    const opts = { tint, mech: false };
    if (id === 'w240255483') opts.rhDefault = 8;         // Romanesque bell tower, pyramidal cap
    extrudeOne(b.roof === 'hipped' || b.roof === 'gabled' ? { ...b, rcol: '#6d6a66' } : b, walls, roofs, opts);
  }
  // ---- the great dome of the Extension
  const db = byId.w240255419;
  const dc = db ? polyCentroidArea(db.p) : { x: 349, z: -515 };
  const R = 12.6, y0 = 22, yDrum = 29.5, yTop = 41.5;
  // drum with engaged columns
  walls.wall(circlePoly(dc.x, dc.z, R + 0.6, 32), y0, yDrum, lime, { u0: 0 });
  roofs.flat(circlePoly(dc.x, dc.z, R + 1.3, 32), yDrum, C(0xd8d2c4));
  roofs.wall(circlePoly(dc.x, dc.z, R + 1.3, 32), yDrum - 0.8, yDrum, C(0xe6e0d2));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const g = new THREE.CylinderGeometry(0.45, 0.5, yDrum - y0 - 0.8, 8);
    g.translate(dc.x + Math.cos(a) * (R + 0.9), (y0 + yDrum - 0.8) / 2, dc.z + Math.sin(a) * (R + 0.9));
    roofs.geom(g, C(0xf0eadc));
  }
  const prof = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.01, Math.cos(a) * R), yDrum + Math.sin(a) * (yTop - yDrum))); }
  const dg = new THREE.LatheGeometry(prof, 32);
  const uv = dg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 32, uv.getY(i));
  dg.translate(dc.x, 0, dc.z);
  dome.geom(dg, C(0xffffff));
  // lantern
  walls.wall(circlePoly(dc.x, dc.z, 2.3, 12), yTop - 0.5, yTop + 3.2, lime);
  const lp = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; lp.push(new THREE.Vector2(Math.max(0.01, Math.cos(a) * 2.7), yTop + 3.2 + Math.sin(a) * 2.2)); }
  const lg = new THREE.LatheGeometry(lp, 12); lg.translate(dc.x, 0, dc.z); dome.geom(lg, C(0xffffff));
  const fin = new THREE.CylinderGeometry(0.08, 0.25, 2.4, 6); fin.translate(dc.x, yTop + 6.6, dc.z); metal.geom(fin, C(0xd4b45a));
  // portico on the plaza (east) side of the Extension: 6 columns + pediment
  {
    const ax = Math.cos(0.75), az = -Math.sin(0.75);           // outward direction toward the plaza (NE)
    const tx = -az, tz = ax;
    const px = dc.x + ax * 21, pz = dc.z + az * 21;
    for (let i = 0; i < 6; i++) {
      const o = (i - 2.5) * 3.2;
      const g = new THREE.CylinderGeometry(0.6, 0.7, 14, 10);
      g.translate(px + tx * o + ax * 2, 7 + 0.3, pz + tz * o + az * 2);
      roofs.geom(g, C(0xf2ecdf));
    }
    const rot = Math.atan2(-az, ax);
    const ent = new THREE.BoxGeometry(5, 2, 19); ent.rotateY(rot); ent.translate(px + ax * 1.5, 15.2, pz + az * 1.5); roofs.geom(ent, C(0xece6d8));
    const ped = new THREE.BufferGeometry();
    const hw = 9.8, top = 19.5, base = 16.2;
    const P = (o, y, d) => [px + tx * o + ax * d, y, pz + tz * o + az * d];
    const v = [...P(-hw, base, 4), ...P(hw, base, 4), ...P(0, top, 4), ...P(-hw, base, -1), ...P(0, top, -1), ...P(0, top, 4), ...P(-hw, base, -1), ...P(0, top, 4), ...P(-hw, base, 4),
      ...P(hw, base, -1), ...P(hw, base, 4), ...P(0, top, 4), ...P(hw, base, -1), ...P(0, top, 4), ...P(0, top, -1)];
    ped.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    ped.computeVertexNormals();
    roofs.geom(ped, C(0xe8e2d4));
    const step = new THREE.BoxGeometry(8, 0.6, 22); step.rotateY(rot); step.translate(px + ax * 2.5, 0.3, pz + az * 2.5); roofs.geom(step, C(0xcfc8bc));
  }
  const domeMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xe9e4da, roughness: 0.7, metalness: 0.05 });
  const domeTex = drawTexture(256, 64, (g, W, H) => {
    g.fillStyle = '#ebe6dc'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 8; i++) g.fillRect(i * W / 8, 0, 3, H); // ribs
  }, { repeat: [1 / 4, 1] });
  domeMat.map = domeTex;
  addHaze(domeMat, 0.5);
  const cm = churchMaterial();
  walls.toMesh(root, cm, { castShadow: true, receiveShadow: true, name: 'cs-church-walls' });
  roofs.toMesh(root, roofMaterial(), { castShadow: true, receiveShadow: true, name: 'cs-church-roofs' });
  dome.toMesh(root, domeMat, { castShadow: true, receiveShadow: true, name: 'cs-dome' });
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.9 });
  metal.toMesh(root, gm, { name: 'cs-finial' });
  ctx.colliders.addPolygon(main.p, 0, 22);
  landmarkLabel(ctx, { name: 'First Church of Christ Scientist', zh: '基督教科学派母堂', kind: 'landmark', priority: 2, teleport: { x: 452, z: -548, yaw: 1.88 } });

  // ---- reflecting pool
  const pool = ctx.data.areas.find((a) => a.k === 'natural=water' && a.name === 'Reflecting Pool');
  if (pool) {
    const p = pool.p.slice(0, pool.p[0][0] === pool.p[pool.p.length - 1][0] && pool.p[0][1] === pool.p[pool.p.length - 1][1] ? -1 : undefined);
    const c = polyCentroidArea(p);
    // granite coping: outer ring (slightly larger) minus water
    const grow = (poly, d) => poly.map(([x, z]) => { const dx = x - c.x, dz = z - c.z, L = Math.hypot(dx, dz); return [x + (dx / L) * d, z + (dz / L) * d]; });
    const outer = grow(p, 1.0);
    const rim = new GeoBuf();
    rim.wall(outer, 0, 0.42, C(0xb9b4ac));
    rim.flat(outer, 0.42, C(0xc4bfb6), [p]);
    rim.wall(p.slice().reverse(), 0.12, 0.42, C(0x8d8a85));
    rim.toMesh(root, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), { receiveShadow: true, name: 'cs-pool-rim' });
    const water = new GeoBuf();
    water.flat(p, 0.3, C(0xffffff));
    const wm = new THREE.MeshStandardMaterial({ color: 0x1a262e, roughness: 0.1, metalness: 0.7 });
    registerGlass(wm, 0.55);
    water.toMesh(root, wm, { receiveShadow: true, name: 'cs-pool-water' });
    ctx.colliders.addPolygon(p, 0, 1.0);
    landmarkLabel(ctx, { name: 'Christian Science Plaza', zh: '基督教科学中心广场', x: c.x, z: c.z, kind: 'landmark', teleport: { x: 520, z: -640, yaw: 2.47 }, radius: 60 });
  }
}
