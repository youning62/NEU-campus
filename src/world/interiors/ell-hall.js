// Ell Hall (埃尔楼) — Main Lobby Interior (y = 1.75 m).
// Classic 1947 limestone & mahogany lobby: Krentzman Quad entrance, Blackman Auditorium
// grand doors on the south wall, Registrar/Info counter, bronze directory, and E/W stairs.
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const OX = 87.85, OY = 1.75, OZ = -8.7; // midpoint of north front at terrace level
const ROT_Y = Math.atan2(22.0, 40.9);   // +x along north front (W->E), +z inward into building

registerInterior({
  id: 'ell-hall',
  name: 'Ell Hall',
  zh: '埃尔楼',
  center: [92.5, 0.7],
  cullRadius: 95,
  floorY: OY,
  doors: [
    {
      label: 'Krentzman Quad Main Entrance',
      zh: '主广场北入口',
      out: { x: 87.14, y: OY, z: -10.02, yaw: ROT_Y + Math.PI },
      in: { x: 89.98, y: OY, z: -4.74, yaw: ROT_Y + Math.PI },
      radius: 3.8,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);

    // ---- 1. Floor & Walkable ----
    // Lobby: lx in [-21, 21], lz in [0.4, 19.5]
    K.walkableFlat(-21, 21, 0.4, 19.5, 0);
    K.box(M.terrazzo, -21, 21, -0.08, 0, 0.4, 19.5);
    // Red runner carpet toward Blackman Auditorium
    K.box(M.neuRed, -3.2, 3.2, 0.0, 0.015, 1.5, 18.5);

    // ---- 2. Ceiling & Chandeliers ----
    K.box(M.ceiling, -21, 21, 4.3, 4.5, 0.4, 19.5);
    for (const lx of [-12, -4, 4, 12]) {
      for (const lz of [5.5, 13.5]) {
        K.box(M.led, lx - 0.45, lx + 0.45, 4.22, 4.3, lz - 0.45, lz + 0.45);
      }
    }

    // ---- 3. Limestone & Mahogany Paneled Walls ----
    // North wall (with central glazed bronze entrance doors lx in [-5.5, 5.5])
    K.box(M.wall, -21, -5.5, 0, 4.3, 0.3, 0.6);
    K.box(M.wall, 5.5, 21, 0, 4.3, 0.3, 0.6);
    K.box(M.windowGlow, -5.5, 5.5, 0, 3.2, 0.35, 0.5);
    K.collider(-21, 21, 0.2, 0.6, 0, 4.3);

    // South wall (Blackman Auditorium grand doors at center)
    K.box(M.wall, -21, 21, 0, 4.3, 19.3, 19.7);
    K.box(M.wood, -20.8, 20.8, 0, 2.4, 19.15, 19.3); // mahogany wainscoting
    K.box(M.neuRed, -4.5, 4.5, 0, 3.0, 19.05, 19.25); // Blackman auditorium doors
    K.collider(-21, 21, 19.1, 19.7, 0, 4.3);

    // East & West walls
    K.box(M.wall, -21.2, -20.9, 0, 4.3, 0.4, 19.5);
    K.box(M.wall, 20.9, 21.2, 0, 4.3, 0.4, 19.5);
    K.collider(-21.3, -20.8, 0.4, 19.5, 0, 4.3);
    K.collider(20.8, 21.3, 0.4, 19.5, 0, 4.3);

    // ---- 4. Signage ----
    K.sign(0, 3.4, 19.0, 'BLACKMAN AUDITORIUM', { w: 4.8, h: 0.75, bg: '#2b1b14', accent: '#d4af37', sub: 'ELL HALL · 346 HUNTINGTON AVE', ry: Math.PI });
    K.sign(-10, 2.7, 19.0, 'ELL HALL DIRECTORY', { w: 3.2, h: 0.6, bg: '#222428', accent: '#c8102e', sub: 'REGISTRAR · STUDENT AFFAIRS', ry: Math.PI });

    // ---- 5. Classic Columns & Registrar / Info Counter ----
    for (const cx of [-6.5, 6.5]) {
      for (const cz of [6.5, 13.5]) {
        K.box(M.wall, cx - 0.35, cx + 0.35, 0, 4.3, cz - 0.35, cz + 0.35);
        K.collider(cx - 0.36, cx + 0.36, cz - 0.36, cz + 0.36, 0, 4.3);
      }
    }
    // Info / Ticket Counter on East side
    K.box(M.wood, 10, 16, 0, 1.0, 7.5, 9.0);
    K.collider(9.9, 16.1, 7.4, 9.1, 0, 2);

    // Lobby benches
    for (const bx of [-13, 13]) {
      K.box(M.wood, bx - 1.5, bx + 1.5, 0, 0.48, 12.5, 13.3);
      K.collider(bx - 1.55, bx + 1.55, 12.45, 13.35, 0, 1.2);
    }

    // ---- 6. Interior Lighting ----
    const addLight = (lx, ly, lz, intensity = 22, dist = 32) => {
      const [wx, wz] = K.toWorld(lx, lz);
      const l = new THREE.PointLight('#fff2d6', intensity, dist, 1.4);
      l.position.set(wx, OY + ly, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(0, 3.6, 7, 26, 36),
      addLight(0, 3.6, 15, 22, 32),
      addLight(-13, 3.4, 10, 16, 26),
      addLight(13, 3.4, 10, 16, 26),
    ];

    K.finish();
  },
});
