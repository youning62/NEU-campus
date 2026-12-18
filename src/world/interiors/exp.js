// Northeastern EXP (东北大学 EXP 科研大楼) — Atrium Interior (y = 0.15 m).
// Features: Multi-story central atrium (14 m) with warm oak slat ceiling & skylights,
// walkable timber forum/social stairs to 2F mezzanine (y = 5.0 m), Robotics & Makerspace
// glass showcase bay, EXP Café & Lounge, and 3 entrances (Columbus Ave, ISEC Plaza, Busway).
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const OX = 132.0, OY = 0.15, OZ = 303.0;
const ROT_Y = Math.atan2(-35, 30); // +x along SE-NE axis toward Columbus/ISEC

registerInterior({
  id: 'exp',
  name: 'Northeastern EXP',
  zh: '东北大学 EXP 科研大楼',
  center: [OX, OZ],
  cullRadius: 115,
  floorY: OY,
  doors: [
    {
      label: 'Columbus Ave Entrance',
      zh: '哥伦布大道主入口',
      out: { x: 158.5, y: OY, z: 321.0, yaw: 0.75 },
      in: { x: 150.0, y: OY, z: 314.0, yaw: 0.75 },
      radius: 4.0,
    },
    {
      label: 'ISEC Plaza Entrance',
      zh: 'ISEC 广场北入口',
      out: { x: 144.5, y: OY, z: 268.5, yaw: 2.35 },
      in: { x: 137.0, y: OY, z: 276.0, yaw: 2.35 },
      radius: 4.0,
    },
    {
      label: 'Ruggles Busway Entrance',
      zh: 'Ruggles 公交站入口',
      out: { x: 105.5, y: OY, z: 278.0, yaw: -2.2 },
      in: { x: 113.0, y: OY, z: 284.5, yaw: -2.2 },
      radius: 4.0,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);

    // ---- 1. Atrium Floor & Walkable ----
    K.walkableFlat(-24, 24, -24, 24, 0);
    K.box(M.terrazzo, -24, 24, -0.08, 0, -24, 24);
    K.box(M.carpet, -22, -8, -0.06, 0.01, -18, 18);

    // ---- 2. Multi-Story Atrium Ceiling (y = 14.0 m) & Skylights ----
    K.box(M.ceiling, -24, 24, 14.0, 14.3, -24, 24);
    for (let x = -16; x <= 16; x += 4) {
      K.box(M.wood, x - 0.15, x + 0.15, 13.7, 14.0, -20, 20);
    }
    for (const [sx, sz] of [[-6, -6], [6, 6]]) {
      K.box(M.led, sx - 4.5, sx + 4.5, 13.6, 13.7, sz - 3.5, sz + 3.5);
    }

    // ---- 3. Perimeter Glazed Curtain Walls & Round Steel Columns ----
    K.box(M.windowGlow, -24.2, -24.0, 0, 5.0, -24, 24);
    K.box(M.windowGlow, 24.0, 24.2, 0, 5.0, -24, 24);
    K.box(M.windowGlow, -24, 24, 0, 5.0, -24.2, -24.0);
    K.box(M.windowGlow, -24, 24, 0, 5.0, 24.0, 24.2);
    K.collider(-24.4, -24.0, -24, 24, 0, 5);
    K.collider(24.0, 24.4, -24, 24, 0, 5);
    K.collider(-24, 24, -24.4, -24.0, 0, 5);
    K.collider(-24, 24, 24.0, 24.4, 0, 5);

    for (let x = -18; x <= 18; x += 9) {
      for (let z = -18; z <= 18; z += 9) {
        if (Math.abs(x) < 10 && Math.abs(z) < 10) continue; // keep central atrium open
        K.cyl(M.darkMetal, x, 0, 14.0, z, 0.3, 0.3, 12);
        K.collider(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 0, 5);
      }
    }

    // ---- 4. Signage ----
    K.sign(0, 3.6, -23.6, 'NORTHEASTERN EXP', { w: 4.8, h: 0.8, sub: 'RESEARCH · ROBOTICS · MAKERSPACE', ry: 0 });
    K.sign(-20, 3.2, 0, 'ROBOTICS & MAKERSPACE', { w: 4.2, h: 0.7, sub: 'AUTONOMOUS SYSTEMS LAB', ry: Math.PI / 2 });
    K.sign(16, 3.2, 18, 'EXP CAFÉ & FORUM', { w: 3.6, h: 0.65, bg: '#1e2832', accent: '#3a86ff', ry: Math.PI });

    // ---- 5. Timber Forum / Social Stairs to 2F Mezzanine (y = 5.0 m) ----
    const nSteps = 20, z0 = -8, z1 = 6, yTop = 5.0;
    const dz = (z1 - z0) / nSteps, dy = yTop / nSteps;
    for (let k = 0; k < nSteps; k++) {
      K.box(M.wood, -4, 4, k * dy, (k + 1) * dy, z0 + k * dz, z0 + (k + 1) * dz + 0.05);
    }
    // 2F Mezzanine balcony
    K.box(M.terrazzo, -22, 22, yTop - 0.25, yTop, 6, 14);
    K.box(M.glass, -22, 22, yTop, yTop + 1.05, 6.0, 6.08);
    K.walkableRamp(-4, 4, z0, z1, 0, yTop, 'z');
    K.walkableFlat(-22, 22, 6, 14, yTop);
    K.collider(-4.3, -4.0, z0, z1, 0, 6);
    K.collider(4.0, 4.3, z0, z1, 0, 6);
    K.collider(-22, 22, 5.9, 6.2, yTop, yTop + 1.5);

    // ---- 6. Robotics & Makerspace Glass Showcase (lx in [-22, -10], lz in [-14, 4]) ----
    K.box(M.glass, -10.0, -9.92, 0, 4.5, -14, 4);
    K.collider(-10.1, -9.85, -14, -4, 0, 4.5); // doorway at lz in [-4, 4]
    for (const wz of [-10, -3, 2]) {
      K.box(M.wood, -20, -12, 0.75, 0.82, wz - 0.6, wz + 0.6);
      K.box(M.darkMetal, -19.5, -12.5, 0, 0.75, wz - 0.5, wz + 0.5);
      // Robotic arm / prototype pedestals
      K.cyl(M.neuRed, -16, 0.82, 1.35, wz, 0.22, 0.26, 12);
      K.box(M.steel, -16.1, -15.9, 1.35, 1.9, wz - 0.08, wz + 0.08);
      K.collider(-20.1, -11.9, wz - 0.65, wz + 0.65, 0, 2);
    }

    // ---- 7. EXP Café & Collaboration Lounge (lx in [10, 21], lz in [10, 21]) ----
    K.box(M.wood, 12, 20, 0, 1.0, 17, 18.4);
    K.collider(11.9, 20.1, 16.9, 18.5, 0, 2);
    for (const [tx, tz] of [[12, -12], [18, -6], [12, 0], [16, 12]]) {
      K.cyl(M.darkMetal, tx, 0, 0.74, tz, 0.05, 0.05, 8);
      K.cyl(M.wood, tx, 0.74, 0.78, tz, 0.65, 0.65, 14);
      K.collider(tx - 0.7, tx + 0.7, tz - 0.7, tz + 0.7, 0, 1.5);
    }

    // ---- 8. Interior Lighting ----
    const addLight = (lx, ly, lz, intensity = 28, dist = 46) => {
      const [wx, wz] = K.toWorld(lx, lz);
      const l = new THREE.PointLight('#f4f7ff', intensity, dist, 1.3);
      l.position.set(wx, OY + ly, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(-6, 10, -6, 32, 48),
      addLight(6, 10, 6, 32, 48),
      addLight(-16, 3.5, -5, 22, 30),
      addLight(14, 3.5, 14, 22, 30),
    ];

    K.finish();
  },
});
