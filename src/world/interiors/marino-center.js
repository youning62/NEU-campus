// Marino Recreation Center (马里诺健身中心) — Lobby & Fitness/Gym Interior (y = 0.15 m).
// Features: Glazed Huntington Ave lobby, Husky Card turnstiles, Smoothie King counter,
// weight/cardio fitness zone, 3-court hardwood gymnasium, and high-bay vault ceiling.
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const A0 = [-95.0, -24.4], T = [0.89489646, -0.44627382], N = [0.44627382, 0.89489646];
const P = (u, w) => [A0[0] + T[0] * u - N[0] * w, A0[1] + T[1] * u - N[1] * w];
const ROT_Y = Math.atan2(-T[1], T[0]); // +x = u (east along Huntington), +z = -w (south); so w = -lz

const [OX, OZ] = P(22, 30);
const OY = 0.15;

const [outX, outZ] = P(6.5, -2.6);
const [inX, inZ] = P(6.5, 5.2);

registerInterior({
  id: 'marino-center',
  name: 'Marino Recreation Center',
  zh: '马里诺健身中心',
  center: [OX, OZ],
  cullRadius: 110,
  floorY: OY,
  doors: [
    {
      label: 'Huntington Ave Main Entrance',
      zh: '亨廷顿大道主入口',
      out: { x: outX, y: OY, z: outZ, yaw: ROT_Y },
      in: { x: inX, y: OY, z: inZ, yaw: ROT_Y },
      radius: 4.0,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);
    // Helper: Marino (u, w) -> local (u - 22, 30 - w)
    const boxUW = (mat, u0, u1, y0, y1, w0, w1) => K.box(mat, u0 - 22, u1 - 22, y0, y1, 30 - w1, 30 - w0);
    const colUW = (u0, u1, w0, w1, y0 = 0, y1 = 4) => K.collider(u0 - 22, u1 - 22, 30 - w1, 30 - w0, y0, y1);

    // ---- 1. Floors & Walkable ----
    K.walkableFlat(-18, 22, -28, 28, 0);
    boxUW(M.terrazzo, 4, 44, -0.08, 0, 2, 14);   // front lobby
    boxUW(M.carpet, 4, 44, -0.08, 0, 14, 30);    // fitness & weights floor
    boxUW(M.wood, 6, 42, -0.06, 0.02, 32, 56);   // 3-court hardwood gymnasium

    // ---- 2. Ceiling & Vault ----
    boxUW(M.ceiling, 4, 44, 4.4, 4.6, 2, 30);
    boxUW(M.ceiling, 4, 44, 14.0, 14.4, 30, 58); // high gym vault
    for (let u = 8; u <= 40; u += 6.4) {
      boxUW(M.led, u - 0.5, u + 0.5, 4.35, 4.4, 6, 26);
      boxUW(M.darkMetal, u - 0.18, u + 0.18, 13.3, 14.0, 30, 58);
      boxUW(M.led, u - 0.4, u + 0.4, 13.25, 13.3, 34, 54);
    }

    // ---- 3. Perimeter Walls & Huntington Glazing ----
    boxUW(M.windowGlow, 4, 44, 0, 4.4, 1.8, 2.0);
    boxUW(M.wall, 3.7, 4.0, 0, 14.0, 2, 58);
    boxUW(M.wall, 44.0, 44.3, 0, 14.0, 2, 58);
    boxUW(M.wall, 4, 44, 0, 14.0, 58.0, 58.3);
    colUW(4, 44, 1.6, 2.0, 0, 4.5);
    colUW(3.6, 4.0, 2, 58, 0, 4.5);
    colUW(44.0, 44.4, 2, 58, 0, 4.5);
    colUW(4, 44, 58.0, 58.4, 0, 4.5);

    // ---- 4. Signage ----
    K.sign(-10, 3.0, 20, 'MARINO RECREATION CENTER', { w: 4.6, h: 0.75, sub: 'CAMPUS RECREATION · FITNESS', ry: Math.PI });
    K.sign(12, 3.0, 20, 'SMOOTHIE KING', { w: 3.4, h: 0.65, bg: '#301014', accent: '#e63946', ry: Math.PI });
    K.sign(2, 6.5, -27.5, 'MARINO GYMNASIUM · 3 COURTS', { w: 5.4, h: 0.85, ry: 0 });

    // ---- 5. Turnstiles, Check-in & Smoothie King ----
    for (let i = 0; i < 4; i++) {
      const u = 6 + i * 1.9;
      boxUW(M.steel, u - 0.12, u + 0.12, 0, 0.98, 7.5, 9.0);
      boxUW(M.neuRed, u - 0.13, u + 0.13, 0.85, 0.96, 7.6, 8.9);
    }
    boxUW(M.wood, 14, 21, 0, 1.0, 7.5, 9.0);
    colUW(13.9, 21.1, 7.4, 9.1, 0, 2);
    // Smoothie King counter
    boxUW(M.wood, 30, 38, 0, 1.02, 7.0, 8.5);
    colUW(29.9, 38.1, 6.9, 8.6, 0, 2);

    // ---- 6. Cardio & Weight Equipment (w in [16, 27]) ----
    for (let u = 10; u <= 38; u += 4.5) {
      for (const w of [18, 24]) {
        boxUW(M.darkMetal, u - 0.8, u + 0.8, 0, 1.25, w - 0.6, w + 0.6);
        boxUW(M.screen, u - 0.3, u + 0.3, 1.1, 1.45, w - 0.5, w - 0.42);
        colUW(u - 0.85, u + 0.85, w - 0.65, w + 0.65, 0, 1.6);
      }
    }

    // ---- 7. Basketball Hoops in Gymnasium (w in [32, 56]) ----
    for (const u of [11, 24, 37]) {
      boxUW(M.neuRed, u - 0.15, u + 0.15, 0.02, 0.025, 34, 54);
      boxUW(M.darkMetal, u - 0.12, u + 0.12, 0, 3.3, 33.0, 33.24);
      boxUW(M.glass, u - 0.9, u + 0.9, 2.9, 3.9, 33.6, 33.68);
      colUW(u - 0.3, u + 0.3, 32.9, 33.3, 0, 3.5);
    }

    // ---- 8. Lighting ----
    const addLight = (u, y, w, intensity = 26, dist = 42) => {
      const [wx, wz] = P(u, w);
      const l = new THREE.PointLight('#f8faff', intensity, dist, 1.3);
      l.position.set(wx, OY + y, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(14, 3.8, 8, 22, 32),
      addLight(24, 3.8, 22, 24, 36),
      addLight(24, 10.5, 44, 32, 52),
    ];

    K.finish();
  },
});
