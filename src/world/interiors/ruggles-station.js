// Ruggles Station (拉格斯站) — Concourse Interior (y = 0.15 m).
// Features: Barrel-vaulted steel-truss concourse (14.5 m), MBTA CharlieCard fare gates,
// Ticket Vending Machines, Orange Line (#ed8b00) & Commuter Rail (#80276c) wayfinding,
// Dunkin' / Station Kiosk, Customer Service booth, and platform stair overlook.
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const E1 = [0.6740604, -0.7386762], E2 = [0.7386762, 0.6740604], U0 = -304.2227, V0 = 200.9572;
const P = (U, V) => [E1[0] * (U + U0) + E2[0] * (V + V0), E1[1] * (U + U0) + E2[1] * (V + V0)];
const RU = Math.atan2(-E1[1], E1[0]);

const [OX, OZ] = P(36, 48);
const OY = 0.15;

const [nwOutX, nwOutZ] = P(56, 2);
const [nwInX, nwInZ] = P(50, 14);
const [busOutX, busOutZ] = P(12, 48);
const [busInX, busInZ] = P(24, 48);

registerInterior({
  id: 'ruggles-station',
  name: 'Ruggles Station',
  zh: '拉格斯站',
  center: [OX, OZ],
  cullRadius: 120,
  floorY: OY,
  doors: [
    {
      label: 'NW Plaza / Northeastern Entrance',
      zh: '西北广场主入口',
      out: { x: nwOutX, y: OY, z: nwOutZ, yaw: RU + Math.PI },
      in: { x: nwInX, y: OY, z: nwInZ, yaw: RU + Math.PI },
      radius: 4.5,
    },
    {
      label: 'Busway Concourse Entrance',
      zh: '公交走廊入口',
      out: { x: busOutX, y: OY, z: busOutZ, yaw: RU - Math.PI / 2 },
      in: { x: busInX, y: OY, z: busInZ, yaw: RU - Math.PI / 2 },
      radius: 4.5,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, RU);

    // ---- 1. Concourse Floor & Walkable ----
    // Local frame: lx = U - 36 in [-16, 22], lz = V - 48 in [-38, 38]
    K.walkableFlat(-16, 22, -38, 38, 0);
    K.box(M.terrazzo, -16, 22, -0.08, 0, -38, 38);

    // ---- 2. Barrel-Vaulted Steel-Truss Ceiling (y = 14.2 m) ----
    K.box(M.ceiling, -16, 22, 14.2, 14.5, -38, 38);
    for (let z = -34; z <= 34; z += 6.8) {
      K.box(M.darkMetal, -15.5, 21.5, 13.4, 14.2, z - 0.25, z + 0.25);
      K.box(M.led, -12, 18, 13.3, 13.4, z - 0.15, z + 0.15);
    }

    // ---- 3. Perimeter Walls & Glass Block / Curtain Glazing ----
    K.box(M.wall, -16.3, -16.0, 0, 14.2, -38, 38);
    K.box(M.windowGlow, -16.05, -15.9, 1.0, 6.0, -30, 30);
    K.box(M.wall, 22.0, 22.3, 0, 14.2, -38, 38);
    K.box(M.windowGlow, 21.9, 22.05, 1.0, 6.0, -30, 30);
    K.box(M.wall, -16, 22, 0, 14.2, -38.3, -38.0);
    K.box(M.windowGlow, -10, 18, 0, 6.0, -38.05, -37.9);
    K.box(M.wall, -16, 22, 0, 14.2, 38.0, 38.3);
    K.collider(-16.4, -16.0, -38, 38, 0, 5);
    K.collider(22.0, 22.4, -38, 38, 0, 5);
    K.collider(-16, 22, -38.4, -38.0, 0, 5);
    K.collider(-16, 22, 38.0, 38.4, 0, 5);

    // ---- 4. MBTA Wayfinding Signage ----
    K.sign(2, 4.2, -37.5, 'MBTA RUGGLES STATION', { w: 5.2, h: 0.85, bg: '#1a1c20', accent: '#ed8b00', sub: 'ORANGE LINE · COMMUTER RAIL · BUS', ry: 0 });
    K.sign(-4, 3.6, 5.0, 'ORANGE LINE', { w: 3.6, h: 0.7, bg: '#222428', accent: '#ed8b00', sub: 'OAK GROVE · FOREST HILLS', ry: Math.PI });
    K.sign(8, 3.6, 5.0, 'COMMUTER RAIL', { w: 3.8, h: 0.7, bg: '#222428', accent: '#80276c', sub: 'PROVIDENCE · STOUGHTON · NEEDHAM', ry: Math.PI });

    // ---- 5. MBTA CharlieCard Fare Gates (across concourse at lz = -12) ----
    for (let i = 0; i < 8; i++) {
      const gx = -8 + i * 2.1;
      K.box(M.steel, gx - 0.14, gx + 0.14, 0, 1.02, -13.0, -11.2);
      K.box(M.neuRed, gx - 0.15, gx + 0.15, 0.88, 1.0, -12.9, -11.3);
      if (i < 7) K.box(M.glass, gx + 0.14, gx + 1.96, 0.2, 0.9, -12.15, -12.1);
    }

    // ---- 6. Ticket Vending Machines (along West wall lx = -15.2) ----
    for (let tz = -26; tz <= -16; tz += 2.2) {
      K.box(M.darkMetal, -15.8, -14.9, 0, 2.0, tz - 0.6, tz + 0.6);
      K.box(M.screen, -14.9, -14.86, 0.95, 1.65, tz - 0.4, tz + 0.4);
      K.collider(-15.9, -14.8, tz - 0.65, tz + 0.65, 0, 2.2);
    }

    // ---- 7. Dunkin' / Station Kiosk & Customer Service Booth ----
    K.box(M.wood, 14, 21, 0, 1.05, -24, -18);
    K.sign(17.5, 2.8, -21, "DUNKIN' · RUGGLES", { w: 3.4, h: 0.65, bg: '#2c1b18', accent: '#ff671f', ry: -Math.PI / 2 });
    K.collider(13.8, 21.2, -24.2, -17.8, 0, 2.5);

    // ---- 8. Platform Stairwell Overlook Railings (lz in [10, 28]) ----
    K.box(M.darkMetal, -6, 12, 0, 1.1, 10, 10.15);
    K.box(M.glass, -6, 12, 0.1, 1.05, 10.02, 10.12);
    K.box(M.darkMetal, -6, -5.85, 0, 1.1, 10, 28);
    K.box(M.darkMetal, 11.85, 12, 0, 1.1, 10, 28);
    K.collider(-6.1, 12.1, 9.9, 10.3, 0, 1.5);
    K.collider(-6.1, -5.7, 10, 28, 0, 1.5);
    K.collider(11.7, 12.1, 10, 28, 0, 1.5);

    // ---- 9. Interior Lighting ----
    const addLight = (lx, ly, lz, intensity = 28, dist = 48) => {
      const [wx, wz] = K.toWorld(lx, lz);
      const l = new THREE.PointLight('#eef4ff', intensity, dist, 1.3);
      l.position.set(wx, OY + ly, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(2, 10, -22, 30, 50),
      addLight(2, 10, 0, 30, 50),
      addLight(2, 10, 22, 26, 44),
    ];

    K.finish();
  },
});
