// Curry Student Center (柯里学生活动中心) — Ground Floor Interior (y = 0.15 m).
// Features: West double-height glass pavilion lounge, NW canopy entrance & Info Desk,
// Food Court (Starbucks, Curry Market, Dining Counters), Dining Hall tables,
// NEU Bookstore front, AfterHOURS student lounge, and central stair to 2F mezzanine.
import * as THREE from 'three';
import { registerInterior } from './registry.js';
import { InteriorKit, makeInteriorMaterials } from './kit.js';

const OX = 127.4, OY = 0.15, OZ = 113.5;
const TU = [0.8813619, -0.47244174];
const ROT_Y = Math.atan2(-TU[1], TU[0]);

// Convert Curry's local (u, v) where v is north (-lz) to world [x, z]
function W(u, v) {
  const c = Math.cos(ROT_Y), s = Math.sin(ROT_Y);
  const lz = -v;
  return [OX + u * c + lz * s, OZ - u * s + lz * c];
}

const [wOutX, wOutZ] = W(-13.3, 27.6);
const [wInX, wInZ] = W(-8.5, 27.6);
const [nwOutX, nwOutZ] = W(0.0, 52.0);
const [nwInX, nwInZ] = W(8.5, 48.0);

registerInterior({
  id: 'curry-student-center',
  name: 'Curry Student Center',
  zh: '柯里学生活动中心',
  center: W(20, 28),
  cullRadius: 115,
  floorY: OY,
  doors: [
    {
      label: 'West Glass Pavilion Entrance',
      zh: '西侧玻璃大厅入口',
      out: { x: wOutX, y: OY, z: wOutZ, yaw: ROT_Y - Math.PI / 2 },
      in: { x: wInX, y: OY, z: wInZ, yaw: ROT_Y - Math.PI / 2 },
      radius: 3.8,
    },
    {
      label: 'NW Canopy Entrance',
      zh: '西北主入口',
      out: { x: nwOutX, y: OY, z: nwOutZ, yaw: ROT_Y - Math.PI / 2 },
      in: { x: nwInX, y: OY, z: nwInZ, yaw: ROT_Y - Math.PI * 0.75 },
      radius: 3.8,
    },
  ],
  build(ctx, group) {
    const M = makeInteriorMaterials();
    const K = new InteriorKit(ctx, group, OX, OY, OZ, ROT_Y);
    // Helper mapping Curry (u, v) -> InteriorKit (lx = u, lz = -v)
    const boxUV = (mat, u0, u1, y0, y1, v0, v1) => K.box(mat, u0, u1, y0, y1, -v1, -v0);
    const colUV = (u0, u1, v0, v1, y0 = 0, y1 = 3.5) => K.collider(u0, u1, -v1, -v0, y0, y1);
    const walkUV = (u0, u1, v0, v1, y = 0) => K.walkableFlat(u0, u1, -v1, -v0, y);

    // ---- 1. Floors & Walkable ----
    // West glass pavilion: u in [-11.2, 0], v in [16.8, 40.8]
    walkUV(-11.2, 0, 16.8, 40.8, 0);
    boxUV(M.terrazzo, -11.2, 0, -0.08, 0, 16.8, 40.8);
    // Main concourse: u in [0, 48], v in [2, 53]
    walkUV(0, 48, 2, 53, 0);
    boxUV(M.terrazzo, 0, 48, -0.08, 0, 2, 53);
    // Carpeted lounge zones (AfterHOURS & Bookstore)
    boxUV(M.carpet, 28, 47.5, -0.06, 0.01, 32, 52.5);
    boxUV(M.carpet, 1, 18, -0.06, 0.01, 2.5, 14);

    // ---- 2. Ceilings & Lighting ----
    // West Pavilion double-height ceiling (y = 7.1)
    boxUV(M.ceiling, -11.2, 0, 7.1, 7.3, 16.8, 40.8);
    for (let v = 19; v <= 39; v += 4.5) {
      boxUV(M.led, -10, -1, 7.02, 7.1, v - 0.12, v + 0.12);
    }
    // Main 1F ceiling (y = 3.6)
    boxUV(M.ceiling, 0, 48, 3.6, 3.8, 2, 53);
    for (let u = 4; u <= 44; u += 7.5) {
      for (let v = 6; v <= 48; v += 7.5) {
        boxUV(M.led, u - 0.6, u + 0.6, 3.55, 3.6, v - 0.3, v + 0.3);
      }
    }

    // ---- 3. Inner Perimeter Walls & Glazed Backing ----
    // West glass pavilion glazing
    boxUV(M.windowGlow, -11.4, -11.2, 0, 7.1, 16.8, 40.8);
    boxUV(M.windowGlow, -11.2, 0, 0, 7.1, 16.6, 16.8);
    boxUV(M.windowGlow, -11.2, 0, 0, 7.1, 40.8, 41.0);
    colUV(-11.5, -11.2, 16.8, 40.8, 0, 4);
    colUV(-11.2, 0, 16.5, 16.8, 0, 4);
    colUV(-11.2, 0, 40.8, 41.1, 0, 4);

    // Main perimeter walls (u=0 outside pavilion, u=48, v=2, v=53)
    boxUV(M.wall, -0.2, 0, 0, 3.6, 2, 16.8);
    boxUV(M.wall, -0.2, 0, 0, 3.6, 40.8, 53);
    boxUV(M.wall, 48, 48.3, 0, 3.6, 2, 53);
    boxUV(M.wall, 0, 48, 0, 3.6, 1.8, 2.0);
    boxUV(M.wall, 0, 48, 0, 3.6, 53.0, 53.3);
    colUV(-0.3, 0, 2, 16.8, 0, 4);
    colUV(-0.3, 0, 40.8, 53, 0, 4);
    colUV(48, 48.4, 2, 53, 0, 4);
    colUV(0, 48, 1.7, 2.0, 0, 4);
    colUV(0, 48, 53.0, 53.4, 0, 4);

    // ---- 4. Structural Columns ----
    for (let u = 8; u <= 40; u += 8) {
      for (let v = 10; v <= 44; v += 8.5) {
        if (u >= 15 && u <= 26 && v >= 16 && v <= 28) continue; // clear central stair/atrium
        boxUV(M.wall, u - 0.3, u + 0.3, 0, 3.6, v - 0.3, v + 0.3);
        boxUV(M.neuRed, u - 0.31, u + 0.31, 2.2, 2.35, v - 0.31, v + 0.31);
        colUV(u - 0.32, u + 0.32, v - 0.32, v + 0.32, 0, 3.6);
      }
    }

    // ---- 5. Signage ----
    K.sign(10, 2.7, -48.5, 'CURRY STUDENT CENTER', { w: 4.6, h: 0.75, sub: 'STUDENT UNION · FLOOR 1', ry: 0 });
    K.sign(38, 2.7, -2.5, 'CURRY FOOD COURT', { w: 4.2, h: 0.7, sub: 'DINING · CAFÉ · MARKET', ry: 0 });
    K.sign(10, 2.7, -3.0, 'NEU BOOKSTORE', { w: 3.6, h: 0.65, sub: 'TEXTBOOKS & HUSKY GEAR', ry: 0 });
    K.sign(38, 2.7, -52.2, 'AFTERHOURS LOUNGE', { w: 4.0, h: 0.7, sub: 'STUDENT LOUNGE & STAGE', ry: 0 });

    // ---- 6. West Pavilion Lounge Furniture ----
    for (const [lu, lv] of [[-7.5, 22], [-3.5, 22], [-7.5, 33], [-3.5, 33]]) {
      boxUV(M.wood, lu - 0.7, lu + 0.7, 0.38, 0.44, lv - 0.45, lv + 0.45); // coffee table
      boxUV(M.upholstery, lu - 1.5, lu - 0.9, 0, 0.75, lv - 0.5, lv + 0.5);
      boxUV(M.upholstery, lu + 0.9, lu + 1.5, 0, 0.75, lv - 0.5, lv + 0.5);
      colUV(lu - 1.5, lu + 1.5, lv - 0.55, lv + 0.55, 0, 1.5);
    }

    // ---- 7. Info Desk (near NW entrance: u in [6, 13], v in [43, 45]) ----
    boxUV(M.wood, 6, 13, 0, 0.98, 43.2, 44.4);
    boxUV(M.neuRed, 6, 13, 0.1, 0.25, 44.4, 44.45);
    colUV(6, 13, 43.1, 44.5, 0, 2);

    // ---- 8. Food Court Counters & Dining Tables (East/South side: u in [26, 47], v in [3, 28]) ----
    // Vendor counters along u = 45..47
    for (const [v0, v1, label, bg] of [
      [5, 12, 'STARBUCKS', '#1e3932'],
      [14, 21, 'CURRY MARKET', '#2b2d30'],
      [23, 30, 'KITCHEN & GRILL', '#3a2323'],
    ]) {
      boxUV(M.wood, 44.5, 47.5, 0, 1.0, v0, v1);
      boxUV(M.wallAccent, 47.5, 47.9, 0, 3.6, v0, v1);
      K.sign(47.4, 2.5, -(v0 + v1) / 2, label, { w: 3.6, h: 0.65, bg, ry: -Math.PI / 2 });
      colUV(44.4, 48.0, v0, v1, 0, 2.5);
    }
    // Dining tables in central food court
    for (let tu = 29; tu <= 40; tu += 4.5) {
      for (let tv = 7; tv <= 25; tv += 4.5) {
        K.cyl(M.darkMetal, tu, 0, 0.74, -tv, 0.06, 0.06, 8);
        K.cyl(M.wood, tu, 0.74, 0.78, -tv, 0.65, 0.65, 14);
        colUV(tu - 0.7, tu + 0.7, tv - 0.7, tv + 0.7, 0, 1.5);
      }
    }

    // ---- 9. NEU Bookstore Front (u in [2, 16], v in [3, 12]) ----
    for (let bu = 4; bu <= 14; bu += 5) {
      boxUV(M.darkMetal, bu - 1.4, bu + 1.4, 0, 1.4, 4.5, 5.4);
      boxUV(M.neuRed, bu - 1.4, bu + 1.4, 1.4, 1.48, 4.5, 5.4);
      colUV(bu - 1.45, bu + 1.45, 4.45, 5.45, 0, 2);
    }

    // ---- 10. AfterHOURS Lounge & Stage (u in [29, 46], v in [34, 51]) ----
    boxUV(M.wood, 35, 45, 0, 0.45, 46, 51.5); // raised stage
    boxUV(M.neuRed, 35, 45, 0.45, 3.4, 51.5, 51.8); // red stage backdrop
    colUV(34.8, 45.2, 46, 52, 0, 3);
    for (const [lu, lv] of [[32, 38], [38, 38], [32, 43]]) {
      boxUV(M.upholstery, lu - 1.2, lu + 1.2, 0, 0.8, lv - 0.6, lv + 0.6);
      colUV(lu - 1.25, lu + 1.25, lv - 0.65, lv + 0.65, 0, 1.5);
    }

    // ---- 11. Central Staircase to 2F Mezzanine (u in [18, 23], v in [16, 26]) ----
    const nSteps = 18, vStart = 16, vEnd = 25, yTop = 3.6;
    const dv = (vEnd - vStart) / nSteps, dy = yTop / nSteps;
    for (let k = 0; k < nSteps; k++) {
      boxUV(M.wood, 18, 23, k * dy, (k + 1) * dy, vStart + k * dv, vStart + (k + 1) * dv + 0.05);
    }
    boxUV(M.terrazzo, 17, 24, yTop - 0.25, yTop, 25, 29);
    K.walkableRamp(18, 23, -vEnd, -vStart, yTop, 0, 'z');
    walkUV(17, 24, 25, 29, yTop);
    colUV(17.7, 18, 16, 29, 0, 5);
    colUV(23, 23.3, 16, 29, 0, 5);
    colUV(17, 24, 29, 29.3, yTop, yTop + 1.5);

    // ---- 12. Interior Lighting ----
    const addLight = (u, y, v, intensity = 24, dist = 38) => {
      const [wx, wz] = W(u, v);
      const l = new THREE.PointLight('#fff4e4', intensity, dist, 1.4);
      l.position.set(wx, OY + y, wz);
      ctx.scene.add(l);
      return l;
    };
    group.userData.lights = [
      addLight(-5, 5.5, 28, 26, 38),
      addLight(12, 3.1, 42, 22, 34),
      addLight(35, 3.1, 16, 24, 38),
      addLight(36, 3.1, 42, 22, 34),
    ];

    K.finish();
  },
});
