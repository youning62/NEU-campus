// ISEC (Interdisciplinary Science & Engineering Complex) — Atrium Interior (y = 0.15 m).
// Features: 6-story soaring atrium (26.5 m) with 3 oval skylights, warm wood-slat upper balconies
// along the lab-block wall, monumental switchback stair to 2F overlook, Caffé Strega espresso bar,
// curved glass drum enclosure, and ISEC Auditorium wood-clad wall.
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const OX = 176.0, OY = 0.15, OZ = 241.0;
const ROT_Y = Math.atan2(-0.651, 0.759); // +x along lab-block SE, +z into SW atrium drum

registerInterior({
  id: 'isec',
  name: 'Interdisciplinary Science & Engineering Complex (ISEC)',
  zh: '跨学科科学与工程综合楼',
  center: [OX, OZ],
  cullRadius: 110,
  floorY: OY,
  doors: [
    {
      label: 'West Bridge / Ruggles Entrance',
      zh: '西侧天桥入口',
      out: { x: 145.5, y: OY, z: 232.0, yaw: -Math.PI / 2 },
      in: { x: 153.5, y: OY, z: 233.5, yaw: -Math.PI / 2 },
      radius: 4.0,
    },
    {
      label: 'Caffé Strega / Columbus Plaza',
      zh: '南侧咖啡厅入口',
      out: { x: 181.8, y: OY, z: 267.8, yaw: 0.1 },
      in: { x: 180.5, y: OY, z: 258.5, yaw: 0.1 },
      radius: 4.0,
    },
    {
      label: 'Columbus Ave Main Atrium Entry',
      zh: '哥伦布大道主入口',
      out: { x: 204.5, y: OY, z: 256.5, yaw: 0.7 },
      in: { x: 196.5, y: OY, z: 250.5, yaw: 0.7 },
      radius: 4.0,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);

    // ---- 1. Atrium Floor & Walkable ----
    // Main atrium floor: lx in [-24, 24], lz in [-10, 21]
    K.walkableFlat(-24, 24, -10, 21, 0);
    K.box(M.terrazzo, -24, 24, -0.08, 0, -10, 21);

    // ---- 2. Soaring 6-Story Atrium Roof & 3 Oval Skylights (y = 26.5 m) ----
    K.box(M.ceiling, -25, 25, 26.5, 26.8, -11, 22);
    for (const sx of [-13, 0, 13]) {
      K.box(M.led, sx - 4.0, sx + 4.0, 26.35, 26.5, 1.5, 7.5);
      K.box(M.darkMetal, sx - 4.2, sx + 4.2, 26.25, 26.4, 1.3, 7.7);
    }

    // ---- 3. Curved SW Drum Glazed Curtain Wall & Steel Columns ----
    const nSeg = 18;
    for (let i = 0; i < nSeg; i++) {
      const a0 = -Math.PI * 0.08 + (i / nSeg) * Math.PI * 1.16;
      const a1 = -Math.PI * 0.08 + ((i + 1) / nSeg) * Math.PI * 1.16;
      const rx = 24.5, rz = 21.5;
      const x0 = Math.cos(a0) * rx, z0 = 2.0 + Math.sin(a0) * rz;
      const x1 = Math.cos(a1) * rx, z1 = 2.0 + Math.sin(a1) * rz;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const len = Math.hypot(x1 - x0, z1 - z0) + 0.15;
      const ang = Math.atan2(-(z1 - z0), x1 - x0);
      K.rbox(M.windowGlow, mx, 13.2, mz, len, 26.4, 0.18, ang);
      K.rbox(M.darkMetal, x0, 13.2, z0, 0.35, 26.4, 0.35, ang);
      K.collider(mx - len / 2, mx + len / 2, mz - 0.3, mz + 0.3, 0, 4);
    }

    // ---- 4. Lab-Block Wall (lz = -9.5) + 5 Levels of Warm Wood-Slat Balconies ----
    K.box(M.wallAccent, -25, 25, 0, 26.5, -10.2, -9.8);
    K.collider(-25, 25, -10.3, -9.6, 0, 4);
    // Warm wood-clad Auditorium wall on Ground Floor
    K.box(M.wood, -14, 12, 0, 4.8, -9.8, -9.1);
    K.sign(-1, 3.3, -9.05, 'ISEC AUDITORIUM · 102', { w: 4.4, h: 0.7, sub: 'INTERDISCIPLINARY SCIENCE & ENGINEERING', ry: 0 });
    K.sign(17, 3.3, -9.05, 'ISEC ATRIUM', { w: 3.4, h: 0.7, sub: 'NORTHEASTERN UNIVERSITY', ry: 0 });

    // Upper floor cantilevered balconies (Floors 2..5)
    for (const fy of [5.8, 10.4, 14.8, 19.2]) {
      K.box(M.wood, -23, 23, fy - 0.9, fy, -9.8, -5.8);
      K.box(M.glass, -23, 23, fy, fy + 1.05, -5.85, -5.78);
      K.box(M.led, -22, 22, fy - 0.95, fy - 0.9, -7.2, -6.9);
    }

    // ---- 5. Monumental Switchback Staircase to 2F Overlook (y = 5.8 m) ----
    // Flight 1: lx from -14 to -2, lz = -3.5..-1.0, y = 0..2.9
    const n1 = 14;
    for (let k = 0; k < n1; k++) {
      const x0 = -14 + (k / n1) * 12, x1 = -14 + ((k + 1) / n1) * 12 + 0.05;
      K.box(M.wood, x0, x1, (k / n1) * 2.9, ((k + 1) / n1) * 2.9, -3.5, -1.0);
    }
    K.walkableRamp(-14, -2, -3.5, -1.0, 0, 2.9, 'x');
    // Mid-landing: lx in [-2, 1.5], lz in [-4.5, 1.5], y = 2.9
    K.box(M.terrazzo, -2, 1.5, 2.65, 2.9, -4.5, 1.5);
    K.walkableFlat(-2, 1.5, -4.5, 1.5, 2.9);
    // Flight 2: lx from 1.5 to -10.5, lz = -5.8..-3.5 (actually wait: let's go +x to +12 at lz=-5.8..-3.5 -> 2F balcony at y=5.8)
    for (let k = 0; k < n1; k++) {
      const x0 = 1.5 + (k / n1) * 11, x1 = 1.5 + ((k + 1) / n1) * 11 + 0.05;
      K.box(M.wood, x0, x1, 2.9 + (k / n1) * 2.9, 2.9 + ((k + 1) / n1) * 2.9, -5.8, -3.6);
    }
    K.walkableRamp(1.5, 12.5, -5.8, -3.6, 2.9, 5.8, 'x');
    K.walkableFlat(-23, 23, -9.8, -5.8, 5.8); // 2F balcony walkable!
    K.collider(-23, 23, -5.9, -5.6, 5.8, 7.2);  // 2F balcony glass railing collider

    // ---- 6. Caffé Strega Espresso Bar & Lounge (South Apex: lx in [8, 18], lz in [8, 16]) ----
    K.box(M.wood, 9, 17, 0, 1.05, 11.5, 13.0);
    K.box(M.wall, 9, 17, 1.05, 1.12, 11.4, 13.1);
    K.box(M.darkMetal, 10, 13, 1.12, 1.7, 12.0, 12.8);
    K.sign(13, 2.5, 11.4, 'CAFFÉ STREGA', { w: 3.4, h: 0.6, bg: '#221c18', accent: '#d4a359', ry: Math.PI });
    K.collider(9, 17, 11.4, 13.1, 0, 2);

    // Atrium lounge seating & collaboration tables
    for (const [tx, tz] of [[-12, 7], [-5, 11], [3, 10], [-14, 1], [12, 4]]) {
      K.cyl(M.darkMetal, tx, 0, 0.72, tz, 0.05, 0.05, 8);
      K.cyl(M.wood, tx, 0.72, 0.76, tz, 0.62, 0.62, 14);
      K.collider(tx - 0.65, tx + 0.65, tz - 0.65, tz + 0.65, 0, 1.5);
    }

    // ---- 7. Security / Welcome Desk (West Entrance) ----
    K.box(M.wood, -20, -16, 0, 1.0, -4, -2.5);
    K.collider(-20, -16, -4.1, -2.4, 0, 2);

    // ---- 8. Interior Lighting ----
    const addLight = (lx, ly, lz, intensity = 30, dist = 48) => {
      const [wx, wz] = K.toWorld(lx, lz);
      const l = new THREE.PointLight('#fff6e8', intensity, dist, 1.3);
      l.position.set(wx, OY + ly, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(-8, 12, 3, 34, 52),
      addLight(8, 12, 3, 34, 52),
      addLight(12, 3.5, 12, 22, 32),
      addLight(-14, 3.5, 0, 22, 32),
    ];

    K.finish();
  },
});
