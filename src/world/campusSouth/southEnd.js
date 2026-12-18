// South of the tracks: International Village, Davenport Commons, Lightview, 780 Columbus, Renaissance Park, 716 Columbus.
import { std, entrance, label, cleanPoly, offsetPoly, orient, nearestEdge } from './common.js';

/** vertical glass strip (protruding bay) centered on the longest edge(s) */
function glassStrips(K, poly, y0, y1, key, { width = 6, out = 0.5, count = 1, floor = 3 } = {}) {
  const P = orient(cleanPoly(poly));
  const edges = P.map((a, i) => { const b = P[(i + 1) % P.length]; return { a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }).sort((x, y) => y.L - x.L);
  for (const e of edges.slice(0, count)) {
    if (e.L < width + 4) continue;
    const tx = (e.b[0] - e.a[0]) / e.L, tz = (e.b[1] - e.a[1]) / e.L, nx = -tz, nz = tx;
    const mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2, hw = width / 2;
    const q = [[mx - tx * hw - nx * 0.5, mz - tz * hw - nz * 0.5], [mx + tx * hw - nx * 0.5, mz + tz * hw - nz * 0.5], [mx + tx * hw + nx * out, mz + tz * hw + nz * out], [mx - tx * hw + nx * out, mz - tz * hw + nz * out]];
    K.mass(q, y0, y1, key, 'roof', { bay: 1.5, floor });
    K.band(q, y1 - 0.1, y1 + 0.5, 'finWhite', 0.15);
  }
}

export function buildSouthEnd(K, ctx, byId, S) {
  const P = (id) => byId.get(id).p;
  // International Village (2009): podium + 22-story tower, buff precast with green-glass bands and glazed corners
  try {
    const podium = P('w694277894');
    std(K, ctx, podium, { h: 8.7, facade: 'storefront', floor: 4.35, parapet: { h: 1.0, key: 'trimLight', cap: 'concreteLight' }, mech: false, roof: 'roofGreen' });
    std(K, ctx, offsetPoly(cleanPoly(P('w181005838')), -0.1), { h: 8.4, facade: 'storefront', floor: 4.2, parapet: false, mech: false, collider: false });
    const parts = [
      ['w485216232', 80.7, 'ivPrecast'], ['w485216234', 69.9, 'ivPrecast'], ['w694277702', 33.9, 'ivBrick'], ['w694277703', 23.1, 'ivBrick'],
    ];
    for (const [id, h, fac] of parts) {
      const p = P(id);
      std(K, ctx, p, { h, facade: fac, base: { h: 8.7, facade: 'glassGreen', floor: 4.35, belt: 'concreteLight' }, top: { h: h > 40 ? 5.9 : 2.95, facade: 'glassGreen', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.5, h: 0.8 }, parapet: { h: 1.2, key: 'trimLight', cap: 'concreteLight' }, mech: h > 40 ? { penthouse: [10, 8, 4.5], count: 2 } : { count: 3 } });
      if (h > 40) glassStrips(K, p, 9.0, h - 0.2, 'glassGreen', { width: 7, count: 2, floor: 2.95 });
    }
    ctx.colliders.addPolygon(P('w181005838'), 0, 9);
    const e = nearestEdge(cleanPoly(P('w181005838')), 45, 520);
    S.onWall('INTERNATIONAL VILLAGE', e, 6.8, 0.8, 'letters', { off: 0.15 });
    S.onWall('Northeastern University', nearestEdge(cleanPoly(P('w485216232')), 40, 500), 76, 1.6, 'letters', { off: 0.2 });
    label(ctx, { name: 'International Village', zh: '国际村宿舍', poly: P('w181005838'), teleport: { x: 62, z: 540, yaw: (60 * Math.PI) / 180 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Davenport Commons A (courtyard block) & B
  try {
    const a = byId.get('r63926');
    std(K, ctx, a.p, { h: 23.1, facade: 'davenport', base: { h: 3.6, facade: 'davenportTan', floor: 3.6, belt: 'trimLight' }, top: { h: 3.0, facade: 'davenportTan', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.45, h: 0.7 }, parapet: { h: 0.8, key: 'brickPlain', cap: 'trimLight' }, holes: a.holes, mech: { count: 3 } });
    const e = nearestEdge(cleanPoly(a.p), 340, 210);
    entrance(K, a.p, e.px, e.pz, { w: 5, d: 2.4, y: 3.3, key: 'trimLight' });
    S.onWall('DAVENPORT COMMONS', e, 4.4, 0.5, 'lettersDark', { off: 2.5 });
    label(ctx, { name: 'Davenport Commons A', zh: '达文波特公寓 A', poly: a.p, teleport: { x: e.px + e.nx * 12, z: e.pz + e.nz * 12, yaw: Math.atan2(e.nx, e.nz) } });
    const b = byId.get('w29714352');
    std(K, ctx, b.p, { h: 19.5, facade: 'davenport', base: { h: 3.6, facade: 'davenportTan', floor: 3.6, belt: 'trimLight' }, top: { h: 3.0, facade: 'davenportTan', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.45, h: 0.7 }, parapet: { h: 0.8, key: 'brickPlain', cap: 'trimLight' }, mech: { count: 2 } });
    label(ctx, { name: 'Davenport Commons B', zh: '达文波特公寓 B', poly: b.p });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Lightview (2018): charcoal/terracotta panel towers stepping 59 → 77 m
  try {
    std(K, ctx, offsetPoly(cleanPoly(P('w665636671')), -0.1), { h: 8.7, facade: 'storefront', floor: 4.35, parapet: { h: 0.8, key: 'trimDark', cap: null }, mech: false, collider: false });
    std(K, ctx, P('w830162726'), { h: 8.7, facade: 'storefront', floor: 4.35, parapet: { h: 0.8, key: 'trimDark', cap: null }, mech: false });
    for (const [id, h] of [['w694282103', 77.1], ['w694282102', 59.1]]) {
      std(K, ctx, P(id), { h, facade: 'lightview', base: { h: 8.7, facade: 'glassDark', floor: 4.35, belt: 'trimDark' }, cornice: { key: 'trimDark', out: 0.3, h: 1.2 }, parapet: { h: 1.6, key: 'trimDark', cap: null }, mech: { penthouse: [9, 7, 4], count: 2 } });
    }
    ctx.colliders.addPolygon(P('w665636671'), 0, 9);
    const e = nearestEdge(cleanPoly(P('w665636671')), 275, 265);
    S.onWall('LIGHTVIEW', e, 6.5, 1.0, 'letters', { off: 0.15 });
    label(ctx, { name: 'Lightview', zh: '光景公寓宿舍', poly: P('w665636671'), teleport: { x: 262, z: 262, yaw: (-60 * Math.PI) / 180 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // 780 Columbus Ave
  try {
    const b = byId.get('r15644103');
    std(K, ctx, b.p, { h: 20.5, facade: 'wvBrick2', base: { h: 4.2, facade: 'storefront', belt: 'trimLight' }, top: { h: 3.05, facade: 'wvPrecast', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.45 }, parapet: { h: 0.9, key: 'trimLight', cap: 'concreteLight' }, mech: { count: 2 } });
    const e = nearestEdge(cleanPoly(b.p), 185, 325);
    S.onWall('780 COLUMBUS', e, 4.7, 0.5, 'letters', { off: 0.1 });
    label(ctx, { name: '780 Columbus Avenue', zh: '哥伦布大道780号', poly: b.p, teleport: { x: e.px + e.nx * 12, z: e.pz + e.nz * 12, yaw: Math.atan2(e.nx, e.nz) } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Renaissance Park (1135 Tremont St) & 716 Columbus Ave
  try {
    const b = byId.get('w29554005');
    std(K, ctx, b.p, { h: 33.9, facade: 'officeBrick', base: { h: 4.6, facade: 'storefront', belt: 'limestone' }, top: { h: 3.8, facade: 'glassDark', belt: 'limestone' }, cornice: { key: 'limestone', out: 0.4 }, parapet: { h: 1.0, key: 'brickPlain', cap: 'limestone' }, mech: { penthouse: [12, 8, 4], count: 2 } });
    const e = nearestEdge(cleanPoly(b.p), 100, 470);
    S.onWall('RENAISSANCE PARK', e, 5.4, 0.6, 'letters', { off: 0.1 });
    label(ctx, { name: 'Renaissance Park', osmName: 'Rennaissance Park', zh: '文艺复兴园办公楼', poly: b.p, teleport: { x: e.px + e.nx * 12, z: e.pz + e.nz * 12, yaw: Math.atan2(e.nx, e.nz) } });
    const c = byId.get('w29650867');
    std(K, ctx, c.p, { h: 23.1, facade: 'officeBrick', base: { h: 4.4, facade: 'storefront', belt: 'concreteLight' }, cornice: { key: 'concreteLight', out: 0.35 }, parapet: { h: 0.9, key: 'brickPlain', cap: 'concreteLight' }, mech: { count: 3 } });
    label(ctx, { name: '716 Columbus Avenue', zh: '哥伦布大道716号', poly: c.p });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
}
