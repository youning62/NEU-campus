// Cabot Physical Education Center (卡伯特体育中心) — Fieldhouse & Lobby Interior (y = 0.15 m).
// Features: North quad annex lobby, Cabot Cage indoor track & hardwood basketball court,
// Husky red bleachers, hoops, and high-bay steel truss ceiling (10.5 m).
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const OX = -50.58, OY = 0.15, OZ = 27.67;
const ROT_Y = Math.atan2(28.6, 50.2);

registerInterior({
  id: 'cabot-center',
  name: 'Cabot Physical Education Center',
  zh: '卡伯特体育中心',
  center: [OX, OZ],
  cullRadius: 110,
  floorY: OY,
  doors: [
    {
      label: 'Quad Annex Entrance',
      zh: '北侧入口',
      out: { x: -16.0, y: OY, z: 21.8, yaw: ROT_Y + Math.PI },
      in: { x: -13.5, y: OY, z: 27.2, yaw: ROT_Y + Math.PI },
      radius: 4.0,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);

    // ---- 1. Fieldhouse Floor & Hardwood Court ----
    K.walkableFlat(-26, 36, -16, 18, 0);
    K.box(M.carpet, -26, 36, -0.08, 0, -16, 18); // track/fieldhouse turf surround
    // Hardwood basketball court
    K.box(M.wood, -15, 15, 0.0, 0.02, -8, 8);
    K.box(M.neuRed, -15, 15, 0.02, 0.025, -8.2, -8.0);
    K.box(M.neuRed, -15, 15, 0.02, 0.025, 8.0, 8.2);
    K.box(M.neuRed, -0.1, 0.1, 0.02, 0.025, -8, 8);

    // ---- 2. High-Bay Steel Truss Ceiling (y = 10.5 m) ----
    K.box(M.ceiling, -26, 36, 10.5, 10.8, -16, 18);
    for (let x = -22; x <= 32; x += 6.0) {
      K.box(M.darkMetal, x - 0.18, x + 0.18, 9.8, 10.5, -16, 18);
      K.box(M.led, x - 0.4, x + 0.4, 9.75, 9.8, -10, 10);
    }

    // ---- 3. Perimeter Walls & Glazing ----
    K.box(M.wall, -26.3, -26.0, 0, 10.5, -16, 18);
    K.box(M.wall, 36.0, 36.3, 0, 10.5, -16, 18);
    K.box(M.wall, -26, 36, 0, 10.5, -16.3, -16.0);
    K.box(M.windowGlow, -20, 20, 4.5, 9.0, -16.05, -15.9);
    K.box(M.wall, -26, 36, 0, 10.5, 18.0, 18.3);
    K.collider(-26.4, -26.0, -16, 18, 0, 5);
    K.collider(36.0, 36.4, -16, 18, 0, 5);
    K.collider(-26, 36, -16.4, -16.0, 0, 5);
    K.collider(-26, 36, 18.0, 18.4, 0, 5);

    // ---- 4. Basketball Hoops & Bleachers ----
    for (const hx of [-14.2, 14.2]) {
      const dir = hx < 0 ? 1 : -1;
      K.box(M.darkMetal, hx - 0.15, hx + 0.15, 0, 3.3, -0.15, 0.15);
      K.box(M.glass, hx + dir * 0.6 - 0.05, hx + dir * 0.6 + 0.05, 2.9, 3.9, -0.9, 0.9);
      K.box(M.neuRed, hx + dir * 0.85 - 0.22, hx + dir * 0.85 + 0.22, 3.02, 3.07, -0.22, 0.22);
      K.collider(hx - 0.3, hx + 0.3, -0.3, 0.3, 0, 3.5);
    }
    // Bleachers along south side
    for (let r = 0; r < 5; r++) {
      K.box(M.neuRed, -16, 16, r * 0.45, (r + 1) * 0.45, 11.5 + r * 0.8, 12.3 + r * 0.8);
    }
    K.collider(-16, 16, 11.4, 16.0, 0, 3);

    // ---- 5. Signage & Lobby Desk ----
    K.sign(0, 6.5, 17.8, 'CABOT PHYSICAL EDUCATION CENTER', { w: 6.4, h: 1.0, sub: 'NORTHEASTERN HUSKIES · CABOT CAGE', ry: Math.PI });
    K.box(M.wood, 26, 32, 0, 1.0, -10, -8.5);
    K.collider(25.9, 32.1, -10.1, -8.4, 0, 2);

    // ---- 6. Lighting ----
    const addLight = (lx, ly, lz, intensity = 28, dist = 48) => {
      const [wx, wz] = K.toWorld(lx, lz);
      const l = new THREE.PointLight('#fff8ed', intensity, dist, 1.3);
      l.position.set(wx, OY + ly, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(-8, 8.5, 0, 30, 48),
      addLight(8, 8.5, 0, 30, 48),
      addLight(28, 3.5, -6, 20, 30),
    ];

    K.finish();
  },
});
