// Lane B Entry Point — Interiors & Visitor Experience
// Single hook imported by src/main.js. All Lane B modules register here.
import * as THREE from 'three';
import { INTERIORS } from '../world/interiors/registry.js';
import { initDoors } from './doors.js';
import { initPlaques } from './plaques.js';
import { initTour } from './tour.js';
import { initMobileControls } from './mobile.js';
import { initPerfBudget } from './perf.js';

// Register building interiors (one import per accepted/in-progress interior module):
import '../world/interiors/snell-library.js';
import '../world/interiors/curry-student-center.js';
import '../world/interiors/ell-hall.js';
import '../world/interiors/isec.js';
import '../world/interiors/exp.js';
import '../world/interiors/marino-center.js';
import '../world/interiors/ruggles-station.js';
import '../world/interiors/cabot-center.js';

export async function initLaneB(ctx, player, hud) {
  ctx.laneB = { currentInterior: null, groups: new Map() };

  // Build all registered interiors inside dedicated groups with proximity culling
  for (const def of INTERIORS) {
    const group = new THREE.Group();
    group.name = `interior:${def.id}`;
    ctx.scene.add(group);
    ctx.laneB.groups.set(def.id, group);
    try {
      await def.build(ctx, group);
    } catch (e) {
      console.error(`[laneB interior ${def.id}]`, e);
    }
  }

  // Proximity visibility culling (0 draw calls when outside cullRadius)
  ctx.onUpdate(() => {
    const px = player.pos.x, pz = player.pos.z;
    for (const def of INTERIORS) {
      const g = ctx.laneB.groups.get(def.id);
      if (!g) continue;
      const d = Math.hypot(px - def.center[0], pz - def.center[1]);
      const vis = ctx.laneB.currentInterior === def.id || d < (def.cullRadius || 110);
      if (g.visible !== vis) {
        g.visible = vis;
        if (g.userData.lights) {
          for (const l of g.userData.lights) l.visible = vis;
        }
      }
    }
  });

  // Door / Enter mechanic & Visitor Experience UI
  const doors = initDoors(ctx, player, hud);
  ctx.laneB.doors = doors;
  initPlaques(ctx, player);
  ctx.laneB.tour = initTour(ctx, player, hud);
  initMobileControls(ctx, player);
  initPerfBudget(ctx);

  // Optional URL param ?interior=<id> for direct testing / screenshots
  const q = new URLSearchParams(location.search);
  if (q.has('interior')) {
    doors.enterInterior(q.get('interior'));
  }
}
