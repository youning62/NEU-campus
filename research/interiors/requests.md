# Lane B → lane A requests

1. [DONE on main 74e3e09: .glb binary loader] (tools, optional) `tools/build.mjs`: add `'.glb': 'binary'` to the esbuild `loader` map so interiors can
   `import glb from '../../../assets/glb/interiors/<slug>.glb'` directly. Until then lane B embeds GLBs as
   generated base64 JS modules under `src/world/interiors/_glb/`.

2. (ell-hall, lane A `src/world/b/core/ell-hall.js`) **Remove the placeholder entrance vestibule once the Ell Hall
   interior lands.** `vestibule()` builds a 12 × 10 m lobby (floor, ceiling, side/back walls, panelling, steps, 3 doors,
   downlights) and cuts a notch into the building collider (`ring.push(...)` + the edge colliders at s = MID ± 6 and
   d = -10). The lane-B interior (`src/world/interiors/ell-hall.js`) now models the same lobby in place, plus the corridors
   that open off its sides and the Blackman foyer behind the doors. Until the vestibule is gone, its walls z-fight with or
   hide the interior, and its notch edges stop the player walking from the lobby into the corridors.
   Requested change: keep the 3 entrance doors (glass leaves, frames, '346', plaque) and the front-wall pier colliders
   between them. Drop the vestibule floor, ceiling, side and back walls, panelling, back steps and doors, their walkables
   and downlights. Change the building collider to the plain footprint with only the 3 door gaps open, or the footprint
   minus the lobby rectangle u 17.37..29.07, v 0.3..10 in the front frame (s = 17.37..29.07 from the NE end, d = 0..-10).
   The interior provides its own floor (y 1.76), walkables and colliders.

2. (curry-student-center, lane A exterior `src/world/b/core/curry-student-center.js`) **Internal collider edges block the
   interior.** `K.collide()` adds every mass polygon as a closed collider, including the shared internal edges
   (a) main block | West Addition along u = 0, v 10.6..41 (world (127.4,113.5)+... i.e. W(0,10.6)→W(0,41)), and
   (b) main block | canopy-entrance block E1 along u = 4.8, v 49..57.4. In reality both are open (the Addition is one
   hall with the Indoor Quad side; the canopy entrance is the main entrance into the building). Request: don't add
   colliders on those shared edges (e.g. `collide:false` on `pav` and `E1` plus `ctx.colliders.addPolyline` on their
   outer edges only, or split MAIN's polygon edge). Until then lane B gives each part its own [E] door. Curry lead, 2026-12-18.

2. (snell-library, lane A: `src/world/b/core/snell-library.js`) **Internal party walls between the masses are rendered and are colliders.**
   MAIN, NW_WING, ENTRY, NE_WING, SW_WING, CORNER and TOWER are separate masses. Their shared edges are drawn as precast walls, and every edge is added
   as a full-height collider (`ctx.colliders.addPolygon(m.poly, …)` / per-edge polylines). From inside, this splits the ground floor along the
   mass boundaries:
   - the ENTRY back edge (72.2,143.2)–(87.5,134.2) blocks the NW vestibule from the lobby, and the precast wall is visible from the lobby side;
   - MAIN↔NW_WING (87.5,134.2)–(115.1,119.6) cuts through Event Space 160;
   - MAIN↔NE_WING (125.9,140.1)–(133.3,136.0)–(143.0,154.9), MAIN↔SW_WING (80.3,190.8)–(89.5,208.8), and MAIN↔CORNER/TOWER.
   Request: hide the shared edges (`m.hideEdges(...)`) and register colliders only for the OUTER outline (e.g. `ctx.colliders.addPolygon(OSM, 0, h)`
   with the existing recess carve-outs), so interior space crosses the mass boundaries. The interior supplies its own walls and colliders.
3. (snell-library, optional) The official floor map shows the west arcade/vestibule about 6.5–7 m deep behind the west facade line (exterior
   recesses: e1 3.0 m, e3 4.6 m), and the NW entrance's inner "Library Entrance" doors about 8.8 m behind the NW facade (exterior glass at 5.2 m).
   The interior models vestibules in between, so no change is strictly needed. If lane A revisits these facades, the plan is in
   `research/interiors/snell-library/plan.json`, F1 trace `public_grey`.
