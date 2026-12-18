// West Village A–H, Willis, Behrakis, Ryder, Shillman, Leon St halls (Nightingale, Lake, Holmes, Meserve).
import { std, entrance, label, cleanPoly, offsetPoly, orient, nearestEdge } from './common.js';
import { clipHalf } from './kit.js';
import { rng } from '../../core/util.js';

/** West Village recipe: cast-stone base, orange-red brick body, light precast top floors, cornice, glazed corner bays */
export function wvBuilding(K, ctx, poly, h, seed, o = {}) {
  const R = rng(seed);
  const brick = o.brick || (R() < 0.5 ? 'wvBrick' : 'wvBrick2');
  const topH = o.topH ?? (h > 30 ? 9.15 : 6.1);
  const r = std(K, ctx, poly, {
    h, facade: brick, base: { h: 4.2, facade: 'wvPrecast', floor: 4.2, belt: 'trimLight', beltOut: 0.2 },
    top: { h: topH, facade: 'wvPrecast', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.55, h: 0.8 },
    parapet: { h: 0.9, key: 'trimLight', cap: 'concreteLight' }, mech: { seed, count: o.mech ?? 4 }, holes: o.holes,
  });
  // glazed corner bays (vertical glass "lanterns" at convex corners on long faces)
  const P = orient(r.poly);
  const n = P.length;
  let made = 0;
  for (let i = 0; i < n && made < (o.bays ?? 3); i++) {
    const c = P[i], a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    const l1 = Math.hypot(a[0] - c[0], a[1] - c[1]), l2 = Math.hypot(b[0] - c[0], b[1] - c[1]);
    if (l1 < 14 || l2 < 14) continue;
    const u1 = [(a[0] - c[0]) / l1, (a[1] - c[1]) / l1], u2 = [(b[0] - c[0]) / l2, (b[1] - c[1]) / l2];
    const cr = u1[0] * u2[1] - u1[1] * u2[0];
    const dot = u1[0] * u2[0] + u1[1] * u2[1];
    if (Math.abs(dot) > 0.35) continue;
    // convex for signedArea<0 orientation: interior lies between u1 and u2 -> check midpoint inside polygon
    const mx = c[0] + (u1[0] + u2[0]) * 2, mz = c[1] + (u1[1] + u2[1]) * 2;
    if (!pip(mx, mz, P)) continue;
    if (R() < 0.35) continue;
    const s = 4.2, o2 = 0.45;
    const sq = [
      [c[0] - o2 * (u1[0] + u2[0]), c[1] - o2 * (u1[1] + u2[1])],
      [c[0] + s * u1[0] - o2 * u2[0], c[1] + s * u1[1] - o2 * u2[1]],
      [c[0] + s * (u1[0] + u2[0]), c[1] + s * (u1[1] + u2[1])],
      [c[0] - o2 * u1[0] + s * u2[0], c[1] - o2 * u1[1] + s * u2[1]],
    ];
    K.mass(sq, 4.7, h - 0.6, 'glassBlue', 'roof', { bay: 2.1, floor: 3.05 });
    K.band(sq, h - 0.7, h + 0.4, 'trimLight', 0.2);
    void cr;
    made++;
  }
  return r;
}
function pip(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function buildWestVillage(K, ctx, byId, S) {
  const P = (id) => byId.get(id).p;
  const wv = [
    ['r11777452', 48.3, 'West Village A North', 'A', '西村宿舍 A 北楼', { mech: 6 }],
    ['r11777451', 23.1, 'West Village A South', 'A', '西村宿舍 A 南楼', {}],
    ['w29842451', 26.7, 'West Village B', 'B', '西村宿舍 B 楼', {}],
    ['w29621703', 26.7, 'West Village C', 'C', '西村宿舍 C 楼', {}],
    ['w29611936', 30.3, 'West Village E', 'E', '西村宿舍 E 楼', {}],
    ['w240326472', 23.1, 'West Village F', 'F', '西村宿舍 F 楼', {}],
    ['w87905237', 23.1, 'West Village G', 'G', '西村宿舍 G 楼', {}],
  ];
  wv.forEach(([id, h, name, letter, zh, o], k) => {
    const b = byId.get(id);
    if (!b) return;
    const r = wvBuilding(K, ctx, b.p, h, 100 + k * 17, o);
    // entrance + building letter sign
    const c = centroidOf(b.p);
    const e = nearestEdge(r.poly, c[0] + 60, c[1] + 10);
    entrance(K, r.poly, e.px + e.nx * 2, e.pz + e.nz * 2, { w: 5, d: 2.4, y: 3.6, key: 'trimDark' });
    S.onWall(name, { ...e, px: e.px + e.nx * 2.4, pz: e.pz + e.nz * 2.4 }, 4.15, 0.42, 'letters', { off: 0.02 });
    label(ctx, { name, osmName: b.name, zh, poly: b.p, priority: 2, teleport: { x: e.px + e.nx * 12, z: e.pz + e.nz * 12, yaw: Math.atan2(e.nx, e.nz) } });
  });
  // West Village H: 17-story tower on Huntington + low wing
  try {
    const tower1 = P('w1008206602'), tower2 = P('w1008206603'), wing = P('w1008206604'), mainP = P('w87905235');
    wvBuilding(K, ctx, tower1, 66.3, 401, { topH: 9.15, bays: 2, mech: 3 });
    wvBuilding(K, ctx, tower2, 59.1, 402, { topH: 9.15, bays: 2, mech: 3 });
    std(K, ctx, wing, { h: 12.3, facade: 'wvBrick', base: { h: 4.2, facade: 'storefront', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.4 }, parapet: { h: 0.9, key: 'trimLight', cap: 'concreteLight' }, mech: { count: 3 } });
    // fill the rest of the main outline as a 12 m podium (inset to avoid coplanar walls)
    std(K, ctx, offsetPoly(cleanPoly(mainP), -0.08), { h: 12.0, facade: 'wvBrick', base: { h: 4.2, facade: 'storefront', belt: 'trimLight' }, parapet: { h: 0.6, key: 'trimLight', cap: null }, mech: false, collider: false });
    ctx.colliders.addPolygon(mainP, 0, 13);
    const e = nearestEdge(cleanPoly(tower1), -250, 95);
    S.onWall('WEST VILLAGE H', e, 5.2, 0.6, 'letters', { off: 0.5 });
    S.onWall('Northeastern University', e, 62, 1.4, 'letters', { off: 0.6 });
    label(ctx, { name: 'West Village H', zh: '西村宿舍 H 楼', poly: mainP, priority: 2, teleport: { x: -232, z: 92, yaw: (210 * Math.PI) / 180 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // West Village garage (low, under E)
  try {
    const b = byId.get('w181031026');
    std(K, ctx, offsetPoly(cleanPoly(b.p), -0.1), { h: 8.4, facade: 'garageBrick', floor: 2.9, bay: 5.4, parapet: { h: 1.0, key: 'brickPlain', cap: 'concreteLight' }, mech: false, roof: 'concrete', collider: false });
    ctx.colliders.addPolygon(b.p, 0, 9.4);
    const e = nearestEdge(cleanPoly(b.p), -170, 345);
    S.onWall('P  West Village Garage', e, 2.8, 0.7, 'parking', { off: 0.15 });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  label(ctx, { name: 'West Village', zh: '西村宿舍', x: -268, z: 262, kind: 'area', priority: 2, teleport: { x: -250, z: 292, yaw: (20 * Math.PI) / 180 } });

  // Willis Hall: 1960s high-rise dorm
  try {
    const b = byId.get('w29860318');
    std(K, ctx, b.p, { h: 36.5, facade: 'brickBrown', base: { h: 4.0, facade: 'storefront', belt: 'concreteLight' }, cornice: { key: 'concreteLight', out: 0.3, h: 0.9 }, parapet: { h: 1.0, key: 'brickPlain', cap: 'concreteLight' }, mech: { penthouse: [14, 8, 3.5], count: 3 } });
    const e = nearestEdge(cleanPoly(b.p), -150, 200);
    entrance(K, b.p, e.px, e.pz, { w: 6, d: 3, y: 3.4 });
    S.onWall('WILLIS HALL', e, 4.5, 0.55, 'letters', { off: 0.1 });
    label(ctx, { name: 'Willis Hall', zh: '威利斯楼', poly: b.p, teleport: { x: e.px + e.nx * 14, z: e.pz + e.nz * 14, yaw: Math.atan2(e.nx, e.nz) } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Behrakis Health Sciences Center: brick + precast with curved glass end toward Leon St
  try {
    const b = byId.get('w240326471');
    const poly = cleanPoly(b.p);
    std(K, ctx, poly, { h: 29.3, facade: 'officeBrick', floor: 3.75, base: { h: 4.8, facade: 'storefront', belt: 'limestone' }, top: { h: 3.8, facade: 'precastBeige' }, cornice: { key: 'limestone', out: 0.5, h: 0.9 }, parapet: { h: 1.0, key: 'limestone', cap: 'concreteLight' }, mech: { penthouse: [16, 10, 4], count: 3 } });
    const glass = clipHalf(offsetPoly(poly, 0.18), -1, 0, 181); // keep x >= -181 (rounded east end)
    if (glass.length > 2) {
      K.mass(glass, 4.8, 28.6, 'glassBlue', 'roofWhite', { vBase: 4.8, floor: 3.75 });
      K.band(glass, 28.5, 29.6, 'finWhite', 0.35);
    }
    const e = nearestEdge(poly, -150, 345);
    entrance(K, poly, e.px, e.pz, { w: 8, d: 3.5, y: 4.2, key: 'finWhite' });
    S.onWall('BEHRAKIS HEALTH SCIENCES CENTER', e, 4.7, 0.5, 'letters', { off: 3.6 });
    label(ctx, { name: 'Behrakis Health Sciences Center', zh: '贝拉基斯健康科学中心', poly: b.p, teleport: { x: -138, z: 312, yaw: (75 * Math.PI) / 180 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Ryder Hall
  try {
    const b = byId.get('w240326474');
    std(K, ctx, b.p, { h: 15.9, facade: 'brickStrip', base: { h: 4.0, facade: 'storefront', belt: 'concreteLight' }, cornice: { key: 'concreteLight', out: 0.25, h: 0.7 }, parapet: { h: 0.8, key: 'brickPlain', cap: 'concreteLight' }, mech: { count: 4 } });
    const e = nearestEdge(cleanPoly(b.p), -120, 330);
    entrance(K, b.p, e.px, e.pz, { w: 6, d: 3, y: 3.5 });
    S.onWall('RYDER HALL', e, 5.5, 0.6, 'letters', { off: 0.1, along: 8 });
    label(ctx, { name: 'Ryder Hall', zh: '莱德楼', poly: b.p, teleport: { x: -118, z: 322, yaw: Math.PI } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Shillman Hall (rounded corner on Forsyth St)
  try {
    const b = byId.get('w29574944');
    std(K, ctx, b.p, { h: 17.5, facade: 'brickShillman', base: { h: 4.4, facade: 'storefront', belt: 'trimLight' }, cornice: { key: 'trimLight', out: 0.35, h: 0.8 }, parapet: { h: 0.9, key: 'brickPlain', cap: 'trimLight' }, mech: { count: 4 } });
    const e = nearestEdge(cleanPoly(b.p), -72, 270);
    entrance(K, b.p, e.px, e.pz, { w: 6, d: 2.8, y: 3.8 });
    S.onWall('SHILLMAN HALL', e, 5.3, 0.6, 'letters', { off: 0.1 });
    const e2 = nearestEdge(cleanPoly(b.p), -55, 240);
    S.onWall("DUNKIN'", e2, 3.5, 0.6, 'red', { off: 0.12, along: -6 });
    label(ctx, { name: 'Shillman Hall', zh: '希尔曼楼', poly: b.p, teleport: { x: -52, z: 262, yaw: (110 * Math.PI) / 180 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
  // Leon St / Forsyth halls
  const halls = [
    ['w88149479', 'Nightingale Hall', '南丁格尔楼', 19.5, 'brickStrip', [-55, 190]],
    ['w88149480', 'Lake Hall', '莱克楼', 18.2, 'neuBrick', [-150, 170]],
    ['w88149478', 'Holmes Hall', '霍姆斯楼', 15.5, 'brickStrip', [-152, 212]],
    ['w29650860', 'Meserve Hall', '梅瑟夫楼', 18.2, 'neuBrick', [-155, 240]],
  ];
  for (const [id, name, zh, h, fac, [ex, ez]] of halls) {
    const b = byId.get(id);
    if (!b) continue;
    const tall = fac === 'neuBrick';
    std(K, ctx, b.p, { h, facade: fac, base: tall ? { h: 4.0, facade: 'neuBrickTall', floor: 4.0, belt: 'limestone' } : undefined, cornice: { key: tall ? 'limestone' : 'concreteLight', out: 0.35, h: 0.8 }, parapet: { h: 0.8, key: 'brickPlain', cap: tall ? 'limestone' : 'concreteLight' }, mech: { count: 3 } });
    const e = nearestEdge(cleanPoly(b.p), ex, ez);
    entrance(K, b.p, e.px, e.pz, { w: 4.5, d: 2.2, y: 3.3, key: tall ? 'limestone' : 'trimDark' });
    S.onWall(name.toUpperCase(), e, tall ? 13.6 : 4.0, 0.5, tall ? 'serifCarved' : 'letters', { off: tall ? 0.05 : 2.3 });
    label(ctx, { name, zh, poly: b.p, teleport: { x: e.px + e.nx * 10, z: e.pz + e.nz * 10, yaw: Math.atan2(e.nx, e.nz) } });
  }
  try {
    const b = byId.get('w29650865');
    std(K, ctx, b.p, { h: 11.0, facade: 'brickPunch', cornice: { key: 'concreteLight', out: 0.2, h: 0.5 }, parapet: { h: 0.7, key: 'brickPlain', cap: 'concreteLight' }, mech: { count: 2 } });
  } catch (e) { if (!(e instanceof TypeError)) throw e; console.debug('[campusSouth] skipped (overridden):', e.message); }
}

function centroidOf(p) { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; }
