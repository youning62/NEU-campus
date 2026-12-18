// Snell Library (斯内尔图书馆) — Ground Floor Interior (1:1 inside MAIN/ENTRY footprint, y = 1.1 m).
// Features: NW & West vestibules, Husky Card turnstiles, Security Desk, Argo Tea café,
// Info/Help Desk, 3D Printing & Digital Media Commons, Grand Staircase to 2F landing,
// study tables, acoustic booths, and bookshelves.
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const OX = 105.5, OY = 1.1, OZ = 168.0;
const ROT_Y = Math.atan2(0.496, 0.868);

function toWorld(lx, lz) {
  const c = Math.cos(ROT_Y), s = Math.sin(ROT_Y);
  return [OX + lx * c + lz * s, OZ - lx * s + lz * c];
}

// Compute exact world door coordinates from Snell Library's local frame
const [nwOutX, nwOutZ] = toWorld(-7.7, -46.2); // on NW entry stair/terrace outside doors
const [nwInX, nwInZ] = toWorld(-7.7, -36.8);   // inside NW lobby past turnstiles
const [wOutX, wOutZ] = toWorld(-29.5, -9.5);   // on West entry terrace outside doors
const [wInX, wInZ] = toWorld(-20.5, -9.5);     // inside West lobby

registerInterior({
  id: 'snell-library',
  name: 'Snell Library',
  zh: '斯内尔图书馆',
  center: [OX, OZ],
  cullRadius: 115,
  floorY: OY,
  doors: [
    {
      label: 'NW Plaza Entrance',
      zh: '西北广场主入口',
      out: { x: nwOutX, y: OY, z: nwOutZ, yaw: ROT_Y + Math.PI },
      in: { x: nwInX, y: OY, z: nwInZ, yaw: ROT_Y + Math.PI },
      radius: 3.8,
    },
    {
      label: 'West Entrance',
      zh: '西侧入口',
      out: { x: wOutX, y: OY, z: wOutZ, yaw: ROT_Y - Math.PI / 2 },
      in: { x: wInX, y: OY, z: wInZ, yaw: ROT_Y - Math.PI / 2 },
      radius: 3.8,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);

    // ---- 1. Floor & Walkable ----
    // Main hall: lx in [-24.5, 29], lz in [-40.5, 21]
    K.walkableFlat(-24.5, 29, -40.5, 21, 0);
    // Terrazzo lobby & circulation
    K.box(M.terrazzo, -24.5, 11, -0.08, 0, -40.5, 2.0);
    // Acoustic carpet in study hall & east DMC wing
    K.box(M.carpet, 11, 29, -0.08, 0, -40.5, 21);
    K.box(M.carpet, -24.5, 11, -0.08, 0, 2.0, 21);

    // ---- 2. Ceiling & Double-Height Atrium ----
    // Double-height atrium over NW lobby + grand stair: lx in [-15, 11], lz in [-40.5, -6]
    K.box(M.ceiling, -15, 11, 6.5, 6.7, -40.5, -6);
    // Acoustic wood slats in atrium ceiling
    for (let x = -14; x <= 10; x += 2.0) {
      K.box(M.wood, x - 0.12, x + 0.12, 6.25, 6.5, -39.5, -7);
    }
    // Recessed linear LEDs in atrium
    for (let z = -37; z <= -11; z += 6.5) {
      K.box(M.led, -12, 8, 6.18, 6.25, z - 0.15, z + 0.15);
    }
    // Lower 1F ceiling elsewhere (y = 3.45)
    K.box(M.ceiling, -24.5, -15, 3.45, 3.65, -40.5, -6);
    K.box(M.ceiling, 11, 29, 3.45, 3.65, -40.5, -6);
    K.box(M.ceiling, -24.5, 29, 3.45, 3.65, -6, 21);
    // Ceiling LED panels on 1F
    for (let x = -21; x <= 26; x += 6.2) {
      for (let z = -3; z <= 18; z += 6.5) {
        K.box(M.led, x - 0.6, x + 0.6, 3.41, 3.45, z - 0.3, z + 0.3);
      }
    }
    for (let x = 14; x <= 26; x += 6.0) {
      for (let z = -36; z <= -10; z += 6.5) {
        K.box(M.led, x - 0.6, x + 0.6, 3.41, 3.45, z - 0.3, z + 0.3);
      }
    }

    // ---- 3. Inner Perimeter Walls & Glazed Facade Backing ----
    const wallH = 3.55;
    // North wall (with NW entrance vestibule opening lx in [-13.5, -2.0])
    K.box(M.wall, -24.5, -13.5, 0, wallH, -40.8, -40.5);
    K.box(M.wall, -2.0, 29, 0, wallH, -40.8, -40.5);
    K.box(M.windowGlow, -13.5, -2.0, 0, 3.1, -40.75, -40.6); // NW glass doors
    K.box(M.neuRed, -13.5, -2.0, 3.1, 6.5, -40.8, -40.5);   // Red transom accent above NW doors
    K.collider(-24.5, 29, -40.9, -40.5, 0, 4.0);

    // West wall (with West entrance opening lz in [-14.0, -5.0])
    K.box(M.wall, -24.8, -24.5, 0, wallH, -40.5, -14.0);
    K.box(M.wall, -24.8, -24.5, 0, wallH, -5.0, 21);
    K.box(M.windowGlow, -24.75, -24.6, 0, 3.1, -14.0, -5.0);
    K.collider(-24.9, -24.5, -40.5, 21, 0, 4.0);

    // East & South perimeter walls (with daylit window bands)
    K.box(M.wall, 29, 29.3, 0, wallH, -40.5, 21);
    K.box(M.windowGlow, 28.9, 29.0, 1.0, 2.9, -36, 18);
    K.collider(29, 29.4, -40.5, 21, 0, 4.0);

    K.box(M.wall, -24.5, 29, 0, wallH, 21, 21.3);
    K.box(M.windowGlow, -20, 26, 1.0, 2.9, 20.9, 21.0);
    K.collider(-24.5, 29, 21, 21.4, 0, 4.0);

    // Atrium upper side walls (between y=3.45 and y=6.5)
    K.box(M.wall, -15.2, -15.0, 3.45, 6.5, -40.5, -6);
    K.box(M.wall, 11.0, 11.2, 3.45, 6.5, -40.5, -6);
    K.box(M.wall, -15, 11, 3.45, 6.5, -6.2, -6.0);

    // ---- 4. Structural Columns (6.25 m x 6.5 m grid) ----
    const colXs = [-18.5, -12.2, -6.0, 0.2, 6.5, 12.8, 19.0, 25.2];
    const colZs = [-33.5, -27.0, -20.5, -14.0, -7.5, -1.0, 5.5, 12.0, 18.5];
    for (const cx of colXs) {
      for (const cz of colZs) {
        // Keep central atrium stair & main aisle clear
        if (cx > -10 && cx < 8 && cz < -15 && cz > -36) continue;
        if (cx > 3 && cx < 11 && cz >= -23 && cz <= -5) continue;
        const h = (cx >= -15 && cx <= 11 && cz >= -40 && cz <= -6) ? 6.5 : 3.45;
        K.box(M.wall, cx - 0.32, cx + 0.32, 0, h, cz - 0.32, cz + 0.32);
        K.box(M.neuRed, cx - 0.33, cx + 0.33, 2.2, 2.35, cz - 0.33, cz + 0.33);
        K.collider(cx - 0.32, cx + 0.32, cz - 0.32, cz + 0.32, 0, 3.5);
      }
    }

    // ---- 5. Husky Card Turnstiles & Security Desk (NW & West Entrances) ----
    // NW Turnstiles at lz = -38.3
    for (let i = 0; i < 5; i++) {
      const tx = -11.5 + i * 1.9;
      K.box(M.steel, tx - 0.12, tx + 0.12, 0, 0.98, -38.9, -37.7);
      K.box(M.neuRed, tx - 0.13, tx + 0.13, 0.85, 0.96, -38.8, -37.8);
      if (i < 4) {
        K.box(M.glass, tx + 0.12, tx + 1.78, 0.25, 0.9, -38.35, -38.3);
      }
    }
    // Security / Husky Card Desk
    K.box(M.wood, -15.5, -12.0, 0, 1.02, -37.5, -36.5);
    K.box(M.wall, -15.6, -11.9, 1.02, 1.08, -37.6, -36.4);
    K.collider(-15.6, -11.9, -37.6, -36.4, 0, 2);

    // West Entrance Turnstiles at lx = -22.5
    for (let i = 0; i < 4; i++) {
      const tz = -12.5 + i * 2.0;
      K.box(M.steel, -23.1, -21.9, 0, 0.98, tz - 0.12, tz + 0.12);
      K.box(M.neuRed, -23.0, -22.0, 0.85, 0.96, tz - 0.13, tz + 0.13);
    }

    // ---- 6. Main Signage ----
    K.sign(-7.7, 4.6, -40.42, 'SNELL LIBRARY', { w: 5.5, h: 1.0, sub: 'NORTHEASTERN UNIVERSITY · FLOOR 1', ry: 0 });
    K.sign(2.0, 2.7, -27.2, 'HELP & INFO DESK', { w: 3.4, h: 0.65, sub: 'IT SUPPORT · RESEARCH HELP', ry: 0 });
    K.sign(-18.5, 2.7, -34.0, 'ARGO TEA · CAFÉ', { w: 3.2, h: 0.6, bg: '#203628', accent: '#6abf69', ry: 0 });
    K.sign(18.5, 2.7, -34.0, '3D PRINTING & DMC', { w: 3.8, h: 0.65, sub: 'DIGITAL MEDIA COMMONS', ry: 0 });

    // ---- 7. Argo Tea / Café Area (NW-West side: lx in [-23.5, -15.5], lz in [-34, -22]) ----
    K.box(M.wood, -23.5, -17.0, 0, 1.05, -34.0, -32.8);
    K.box(M.wall, -23.5, -17.0, 1.05, 1.12, -34.1, -32.7);
    K.box(M.darkMetal, -22.5, -20.5, 1.12, 1.75, -33.8, -33.0); // espresso machine
    K.box(M.glass, -19.5, -17.3, 1.12, 1.75, -33.9, -32.8);     // pastry case
    K.collider(-23.5, -17.0, -34.1, -32.7, 0, 2);
    // Café bistro tables
    for (const [tx, tz] of [[-21.5, -28.0], [-17.5, -28.0], [-21.5, -24.0], [-17.5, -24.0]]) {
      K.cyl(M.darkMetal, tx, 0, 0.74, tz, 0.05, 0.05, 8);
      K.cyl(M.wood, tx, 0.74, 0.78, tz, 0.52, 0.52, 14);
      K.collider(tx - 0.55, tx + 0.55, tz - 0.55, tz + 0.55, 0, 1.5);
    }

    // ---- 8. Central Help & Info Desk (lx in [-2.5, 5.5], lz in [-28, -25.5]) ----
    K.box(M.wood, -2.5, 5.5, 0, 0.95, -27.5, -26.3);
    K.box(M.wall, -2.6, 5.6, 0.95, 1.02, -27.6, -26.2);
    K.box(M.neuRed, -2.5, 5.5, 0.1, 0.25, -27.55, -27.5);
    // Monitors on desk
    for (const mx of [-1.2, 1.5, 4.0]) {
      K.box(M.darkMetal, mx - 0.35, mx + 0.35, 1.1, 1.55, -27.0, -26.94);
      K.box(M.screen, mx - 0.32, mx + 0.32, 1.13, 1.52, -27.02, -26.99);
    }
    K.collider(-2.6, 5.6, -27.6, -26.2, 0, 2);

    // ---- 9. Grand Staircase (lx in [4.5, 9.5], lz in [-22, -10], up to 2F mezzanine at ly=3.4) ----
    const nSteps = 18, zStart = -22, zEnd = -11, yTop = 3.4;
    const dzStep = (zEnd - zStart) / nSteps, dyStep = yTop / nSteps;
    for (let k = 0; k < nSteps; k++) {
      K.box(M.wood, 4.5, 9.5, k * dyStep, (k + 1) * dyStep, zStart + k * dzStep, zStart + (k + 1) * dzStep + 0.05);
    }
    // 2F Mezzanine landing
    K.box(M.terrazzo, 3.5, 10.5, yTop - 0.25, yTop, -11, -6.2);
    K.box(M.glass, 4.42, 4.5, 0.1, yTop + 1.05, -22, -11); // left glass balustrade
    K.box(M.glass, 9.5, 9.58, 0.1, yTop + 1.05, -22, -11); // right glass balustrade
    K.box(M.glass, 3.5, 10.5, yTop, yTop + 1.05, -6.3, -6.22); // landing railing
    K.walkableRamp(4.5, 9.5, zStart, zEnd, 0, yTop, 'z');
    K.walkableFlat(3.5, 10.5, -11, -6.2, yTop);
    // Side colliders so you don't fall off the stair sides
    K.collider(4.2, 4.5, -22, -6.2, 0, 5.0);
    K.collider(9.5, 9.8, -22, -6.2, 0, 5.0);
    K.collider(3.5, 10.5, -6.4, -6.1, yTop, yTop + 1.5);

    // ---- 10. 3D Printing & Digital Media Commons (lx in [12, 28], lz in [-35, -16]) ----
    K.box(M.glass, 12.0, 12.08, 0, 3.4, -35, -18); // glass partition
    K.collider(11.9, 12.15, -35, -24, 0, 3.5);     // doorway open at lz in [-24, -18]
    // Workbenches & 3D printers / iMacs
    for (const wz of [-31, -25, -19]) {
      K.box(M.wood, 15.5, 25.5, 0.72, 0.78, wz - 0.55, wz + 0.55);
      K.box(M.darkMetal, 15.7, 15.85, 0, 0.72, wz - 0.5, wz + 0.5);
      K.box(M.darkMetal, 25.15, 25.3, 0, 0.72, wz - 0.5, wz + 0.5);
      for (let mx = 16.8; mx <= 24.5; mx += 2.4) {
        K.box(M.darkMetal, mx - 0.3, mx + 0.3, 0.78, 1.25, wz - 0.04, wz + 0.04);
        K.box(M.screen, mx - 0.27, mx + 0.27, 0.82, 1.22, wz - 0.06, wz + 0.06);
      }
      K.collider(15.5, 25.5, wz - 0.6, wz + 0.6, 0, 2);
    }

    // ---- 11. Study Tables & Chairs (Main Study Hall: lx in [-20, 24], lz in [-3, 17]) ----
    for (let tx = -17; tx <= 21; tx += 7.5) {
      for (let tz = -1; tz <= 14; tz += 5.5) {
        // Long oak study table
        K.box(M.wood, tx - 1.8, tx + 1.8, 0.72, 0.77, tz - 0.6, tz + 0.6);
        K.box(M.darkMetal, tx - 1.7, tx - 1.62, 0, 0.72, tz - 0.5, tz + 0.5);
        K.box(M.darkMetal, tx + 1.62, tx + 1.7, 0, 0.72, tz - 0.5, tz + 0.5);
        // Desk lamp bar
        K.box(M.darkMetal, tx - 1.2, tx + 1.2, 1.15, 1.2, tz - 0.05, tz + 0.05);
        K.box(M.led, tx - 1.1, tx + 1.1, 1.12, 1.15, tz - 0.04, tz + 0.04);
        // Chairs (3 per side)
        for (const cx of [tx - 1.1, tx, tx + 1.1]) {
          for (const cz of [tz - 0.95, tz + 0.95]) {
            K.box(M.upholstery, cx - 0.22, cx + 0.22, 0.44, 0.49, cz - 0.22, cz + 0.22);
            K.box(M.darkMetal, cx - 0.04, cx + 0.04, 0, 0.44, cz - 0.04, cz + 0.04);
            const backZ = cz < tz ? cz - 0.2 : cz + 0.2;
            K.box(M.upholstery, cx - 0.2, cx + 0.2, 0.49, 0.88, backZ - 0.03, backZ + 0.03);
          }
        }
        K.collider(tx - 1.85, tx + 1.85, tz - 1.15, tz + 1.15, 0, 1.5);
      }
    }

    // ---- 12. Bookshelves (South & East Study Perimeter) ----
    for (let bx = -18; bx <= 18; bx += 4.5) {
      K.box(M.darkMetal, bx - 1.5, bx + 1.5, 0, 1.85, 18.2, 18.9);
      K.box(M.books, bx - 1.45, bx + 1.45, 0.15, 1.78, 18.17, 18.93);
      K.collider(bx - 1.5, bx + 1.5, 18.15, 18.95, 0, 2);
    }

    // ---- 13. Interior Warm Lighting (no shadows for zero shadow-pass cost) ----
    const addLight = (lx, ly, lz, intensity = 22, dist = 36) => {
      const [wx, wz] = toWorld(lx, lz);
      const l = new THREE.PointLight('#fff4e2', intensity, dist, 1.4);
      l.position.set(wx, OY + ly, wz);
      ctx.scene.add(l);
      return l;
    };
    const lights = [
      addLight(-5, 5.5, -26, 28, 42),
      addLight(18, 3.0, -25, 18, 32),
      addLight(0, 3.0, 6, 24, 42),
      addLight(16, 3.0, 8, 18, 32),
    ];
    group.userData.lights = lights;

    K.finish();
  },
});
