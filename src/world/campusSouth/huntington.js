// Huntington Ave / Forsyth St: Marino, Cabot, Barletta, School of Law (Knowles, Dockser), Kariotis, Stearns,
// Cargill, 407 Huntington, Burstein & Rubenstein.
import { std, entrance, label, cleanPoly, offsetPoly, nearestEdge } from './common.js';
import { clipHalf } from './kit.js';

export function buildHuntington(K, ctx, byId, S) {
  // Marino Recreation Center: brick w/ big glass curved corner at Huntington & Forsyth
  try {
    const b = byId.get('w29871354');
    const poly = cleanPoly(b.p, 0.3);
    std(K, ctx, poly, { h: 20.5, facade: 'officeBrick', floor: 5.0, base: { h: 5.0, facade: 'gymGlass', floor: 5.0, belt: 'limestone' }, cornice: { key: 'limestone', out: 0.45, h: 0.9 }, parapet: { h: 1.0, key: 'brickPlain', cap: 'limestone' }, mech: { count: 5, maxSize: 10 } });
    let g = clipHalf(offsetPoly(poly, 0.2), 1, 0, -101);   // x <= -101
    g = clipHalf(g, 0, -1, 44);                           // z >= -44
    if (g.length > 2) {
      K.mass(g, 0.0, 20.0, 'gymGlass', 'roofWhite', { bay: 2.5 });
      K.band(g, 19.9, 21.2, 'finWhite', 0.6);
    }
    const e = nearestEdge(poly, -105, -15);
    entrance(K, poly, -100, -18, { w: 9, d: 3.5, y: 4.4, key: 'finWhite' });
    S.onWall('MARINO CENTER', e, 15.5, 1.3, 'letters', { off: 0.9, along: 10 });
    S.onWall('Northeastern University', e, 6.6, 0.7, 'letters', { off: 0.9, along: 10 });
    label(ctx, { name: 'Marino Recreation Center', osmName: b.name, zh: '马里诺健身中心', poly: b.p, teleport: { x: -95, z: 2, yaw: (10 * Math.PI) / 180 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Cabot Physical Education Center (1954): brick w/ limestone, tall gym windows
  try {
    const b = byId.get('w29572600');
    std(K, ctx, b.p, { h: 17.5, facade: 'neuBrickTall', floor: 4.3, base: { h: 4.4, facade: 'neuBrick', floor: 4.4, belt: 'limestone' }, cornice: { key: 'limestone', out: 0.4, h: 0.9 }, parapet: { h: 1.2, key: 'brickPlain', cap: 'limestone' }, mech: { count: 3 } });
    const e = nearestEdge(cleanPoly(b.p), -60, 0);
    entrance(K, b.p, e.px, e.pz, { w: 7, d: 3, y: 3.8, key: 'limestone' });
    S.onWall('CABOT PHYSICAL EDUCATION CENTER', e, 15.3, 0.75, 'serifCarved', { off: 0.06 });
    label(ctx, { name: 'Cabot Physical Education Center', zh: '卡伯特体育中心', poly: b.p, teleport: { x: -55, z: -18, yaw: Math.PI * 1.0 + 0.5 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Barletta Natatorium
  try {
    const b = byId.get('w181029628');
    std(K, ctx, offsetPoly(cleanPoly(b.p), -0.08), { h: 14.0, facade: 'neuBrickTall', floor: 6.8, cornice: { key: 'limestone', out: 0.3, h: 0.7 }, parapet: { h: 0.9, key: 'brickPlain', cap: 'limestone' }, mech: { count: 4 }, roof: 'roofWhite', collider: false });
    ctx.colliders.addPolygon(b.p, 0, 15);
    // shallow vaulted skylight ridge over pool
    K.box(40, 1.6, 6, -25, 14, 70, Math.atan2(-(63 - 110), 30 + 61), 'canopyGlass');
    label(ctx, { name: 'Barletta Natatorium', zh: '巴莱塔游泳馆', poly: b.p, teleport: { x: -10, z: 105, yaw: 0.5 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // School of Law: Knowles Center (416 Huntington) + Dockser Hall (65 Forsyth)
  const simple = [
    ['w29738909', 'Knowles Center (School of Law)', '诺尔斯中心（法学院）', 17.0, 'neuBrick', 'limestone', [-150, 50], 'SCHOOL OF LAW', 'serifCarved'],
    ['w181027879', 'Dockser Hall (School of Law)', '多克瑟楼（法学院）', 14.5, 'brickStrip', 'concreteLight', [-110, 150], 'DOCKSER HALL', 'letters'],
    ['w181027881', 'Kariotis Hall', '卡里奥蒂斯楼', 16.5, 'brickShillman', 'trimLight', [-140, 140], 'KARIOTIS HALL', 'letters'],
    ['w181027880', 'Stearns Center', '斯特恩斯中心', 18.5, 'neuBrick', 'limestone', [-185, 70], 'STEARNS', 'serifCarved'],
    ['w181027878', 'Cargill Hall', '嘉吉楼', 20.0, 'neuBrick', 'limestone', [-210, 82], 'CARGILL HALL', 'serifCarved'],
  ];
  for (const [id, name, zh, h, fac, trim, [ex, ez], sign, sst] of simple) {
    const b = byId.get(id);
    if (!b) continue;
    const classic = trim === 'limestone';
    std(K, ctx, b.p, { h, facade: fac, base: { h: 4.0, facade: classic ? 'neuBrickTall' : 'storefront', floor: 4.0, belt: trim }, cornice: { key: trim, out: classic ? 0.5 : 0.3, h: classic ? 1.0 : 0.6 }, parapet: { h: 0.9, key: 'brickPlain', cap: trim }, mech: { count: 3 } });
    const e = nearestEdge(cleanPoly(b.p), ex, ez);
    entrance(K, b.p, e.px, e.pz, { w: 5, d: 2.5, y: 3.5, key: classic ? 'limestone' : 'trimDark' });
    S.onWall(sign, e, classic ? h - 2.2 : 4.4, classic ? 0.6 : 0.5, sst, { off: classic ? 0.06 : 2.6 });
    label(ctx, { name, osmName: b.name, zh, poly: b.p, teleport: { x: e.px + e.nx * 10, z: e.pz + e.nz * 10, yaw: Math.atan2(e.nx, e.nz) } });
  }
  // 407 Huntington Ave (residence, early-1900s brick + limestone, shops at grade)
  try {
    const b = byId.get('w29615859');
    std(K, ctx, b.p, { h: 19.5, facade: 'neuBrick', floor: 3.4, base: { h: 4.2, facade: 'storefront', belt: 'limestone' }, belts: [16.2], cornice: { key: 'limestone', out: 0.7, h: 1.1 }, parapet: { h: 0.8, key: 'brickPlain', cap: 'limestone' }, mech: { count: 2 } });
    const e = nearestEdge(cleanPoly(b.p), -200, 0);
    S.onWall('407 HUNTINGTON', e, 5.0, 0.55, 'lettersBronze', { off: 0.1 });
    label(ctx, { name: '407 Huntington Avenue', zh: '亨廷顿大道407号', poly: b.p, teleport: { x: e.px + e.nx * 12, z: e.pz + e.nz * 12, yaw: Math.atan2(e.nx, e.nz) } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Burstein & Rubenstein Halls (Huntington Ave at Parker St)
  try {
    const b = byId.get('w29742597');
    std(K, ctx, b.p, { h: 18.0, facade: 'neuBrick', floor: 3.3, base: { h: 4.2, facade: 'storefront', belt: 'limestone' }, cornice: { key: 'limestone', out: 0.5, h: 0.9 }, parapet: { h: 0.8, key: 'brickPlain', cap: 'limestone' }, mech: { count: 2 } });
    const e = nearestEdge(cleanPoly(b.p), -300, 115);
    S.onWall('UNIVERSITY PIZZA', e, 3.6, 0.55, 'red', { off: 0.12 });
    label(ctx, { name: 'Burstein Hall', zh: '伯斯坦楼', poly: b.p, teleport: { x: e.px + e.nx * 10, z: e.pz + e.nz * 10, yaw: Math.atan2(e.nx, e.nz) } });
    const r = byId.get('r64073');
    std(K, ctx, r.p, { h: 19.5, facade: 'neuBrick', floor: 3.3, base: { h: 4.0, facade: 'neuBrickTall', floor: 4.0, belt: 'limestone' }, cornice: { key: 'limestone', out: 0.5, h: 0.9 }, parapet: { h: 0.8, key: 'brickPlain', cap: 'limestone' }, mech: { count: 2 }, holes: r.holes });
    const e2 = nearestEdge(cleanPoly(r.p), -335, 140);
    entrance(K, r.p, e2.px, e2.pz, { w: 4, d: 2, y: 3.3, key: 'limestone' });
    S.onWall('RUBENSTEIN HALL', e2, 4.6, 0.45, 'serifCarved', { off: 2.1 });
    label(ctx, { name: 'Rubenstein Hall', zh: '鲁宾斯坦楼', poly: r.p, teleport: { x: e2.px + e2.nx * 10, z: e2.pz + e2.nz * 10, yaw: Math.atan2(e2.nx, e2.nz) } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
}
