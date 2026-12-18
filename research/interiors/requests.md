# Lane B → lane A requests

1. [DONE on main 74e3e09: .glb binary loader] (tools, optional) `tools/build.mjs`: add `'.glb': 'binary'` to the esbuild `loader` map so interiors can
   `import glb from '../../../assets/glb/interiors/<slug>.glb'` directly. Until then lane B embeds GLBs as
   generated base64 JS modules under `src/world/interiors/_glb/`.

2. [DONE on main 2026-12-18 by lane A] (ell-hall, lane A `src/world/b/core/ell-hall.js`) **Remove the placeholder entrance vestibule once the Ell Hall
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

2. [DONE on main 2026-12-18 by lane A] (curry-student-center, lane A exterior `src/world/b/core/curry-student-center.js`) **Internal collider edges block the
   interior.** `K.collide()` adds every mass polygon as a closed collider, including the shared internal edges
   (a) main block | West Addition along u = 0, v 10.6..41 (world (127.4,113.5)+... i.e. W(0,10.6)→W(0,41)), and
   (b) main block | canopy-entrance block E1 along u = 4.8, v 49..57.4. In reality both are open (the Addition is one
   hall with the Indoor Quad side; the canopy entrance is the main entrance into the building). Request: don't add
   colliders on those shared edges (e.g. `collide:false` on `pav` and `E1` plus `ctx.colliders.addPolyline` on their
   outer edges only, or split MAIN's polygon edge). Until then lane B gives each part its own [E] door. Curry lead, 2026-12-18.

2. [DONE on main 2026-12-18 by lane A] (snell-library, lane A: `src/world/b/core/snell-library.js`) **Internal party walls between the masses are rendered and are colliders.**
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

9. (curry-student-center, lane A exterior `src/world/b/core/curry-student-center.js`, FYI / optional) **Official plans vs the
   exterior.** The official event-venue packets (Indoor Quad 2026-02, West Addition 2026-04), fitted in
   `research/interiors/curry-student-center/brief.md` §2 (RMS 0.45 m / 0.26 m), show:
   (a) the "open NW court" u 0..7, v 41..46 is **enclosed** at the entrance level (West Addition middle tier continues north to
       v ≈ 47.5 at u ≈ -5; the Quad strip continues to the canopy entry; OSM's polygon and BPDA's 7 m roof also cover
       u -5.75..2.3, v 41..46);
   (b) the West Addition's doors are on the two **end faces** of the glass bump (u ≈ -8.4, at v 41 facing north and at v 16.6
       facing south; the Commons photo also shows a door at the south end), not a pair in the west face at v 27.6;
   (c) the ground-floor glass line on the south side is at v ≈ 4.6 (recessed arcade), with the building edge at v 0 only for
       u > ~26.
   Lane B models the interior inside the current exterior (exterior wins) and keeps the current door positions. If lane A
   revises these, tell the Curry lead: the interior's plan.json is regenerated from trace.py in minutes. Curry lead, 2026-12-18.


Note 2026-12-18: lane A kept the outer brick wall between Curry's main block and the West Addition (rendered, not a collider). Ask lane A to remove it if the interior needs the opening.
10. (curry-student-center, lane A `src/world/b/core/curry-student-center.js`) **Hide the rendered brick walls on the two shared
    edges, below the neighbouring roofs** (thanks for the collider fix in #2). Both are MAIN polygon edges that are still drawn
    full height (0..17.3) and now cut through walkable interior:
    (a) **MAIN edge u = 0, v 10.6..41** (world W(0,10.6) = (122.39,104.16) → W(0,41) = (108.03,77.36)), main | West Addition:
        hide it for **y 0..7.4** (WA terrace deck); keep it above 7.4 (it is the main block's west wall seen over the terrace,
        with the tall windows). Interior: the Quad strip (1.05) opens onto the WA middle tier (0.6) along this line.
    (b) **MAIN edges u = 4.8, v 49..57.45** (W(4.8,49) = (108.48,68.05) → W(4.8,57.45) = (104.49,60.60), MAIN's edge
        `m.edgeNear(...W(4.8, 53))`) **and v = 49, u 2.3..4.8** (`m.edgeNear(...W(3.5, 49))`), main | canopy block E1: hide both
        for **y 0..10.0** (E1's roof); keep above 10.0. Interior: the canopy entry hall (sill 0.15) spans u 2.6..9.6, v 46.3..56.9.
    The interior supplies its own faces on these lines. Curry lead, 2026-12-18.

4. (ell-hall, lane A `src/world/b/core/ell-hall.js` / baked `assets/glb/core/ell-hall.glb`, optional) **Sun reaches the interior.**
   With the exterior loaded, direct sun still lands on the interior floor and walls of the Ell lobby/corridors (diagonal bright bands
   at the top of the corridor walls, sun patches on the floor: `.agent/ell-hall-corridors/int_mw.png`). The shell/roof doesn't seem
   to cast shadows onto the interior. Please check that the exterior meshes (roof, walls) have `castShadow = true` in the GLB path. Ell lead, 2026-12-18.

11. (ell-hall, lane A `src/world/b/core/husky-statue.js` + any baked GLB copy) **Duplicate King Husky in the Ell lobby.**
    The lane-B Ell interior (`assets/blender/interiors/ell-hall/zone_lobby.py`) now models the statue on its plinth at the
    plan position (lobby v 4.82, in front of the Blackman steps), fitted to the NGN lobby photo. The exterior module
    `husky-statue.js` still places its own statue at T_IN = 7.5 m inside the north doors, so two dogs show inside the lobby.
    Request: retire `husky-statue.js` (or stop it from building geometry and keep only its label/teleport), and remove it
    from any baked GLB. Coordinator, 2026-12-18.

12. (FYI, lane A) A full build (no `--only`) of lane-b/interiors (main merged at 2026-12-18) prints page errors from lane-A
    modules: `[campusSouth] ISEC/EXP TypeError: Cannot read properties of undefined (reading 'p')` and `[module campusNorth]`
    (same message). Lane-B builds with `--only=ground,buildings,<slug>` are clean. Reported by the Snell, Ell and Curry leads.

4. (snell-library, lane A, optional verification, low priority) **F4 window size.** NEU photo `2023_10_4th-Floor-3` (library.northeastern.edu, reference only)
   shows 4th-floor punched windows of about 1.3 × 1.3 m with the sill ≈ 0.9 m above the floor. The exterior's F4 row is 1.05 × 1.3 m at 14.8–16.1 (sill 1.4 m
   above F4 at 13.4). The photo's facade is not identified, so please check against your facade references; no change is requested unless they agree.
   Wing heights (BPDA 14.9–16.0) are confirmed by the Commons NW-facade photo (3-storey wing), so the interior does NOT request taller wings. Snell lead, 2026-12-18.

13. (curry-student-center, lane A `src/world/b/core/curry-student-center.js`, FYI / low priority) **West Addition curtain
    glass is opaque.** From outside at the West Addition door (plan u -15, v 27.6, looking +u) the exterior glass renders
    as an opaque blue panel, so the lane-B West Addition interior (mullions on the exterior module, tables, red piers) is
    not visible through it. If the exterior uses an opaque "glass" material here, a semi-transparent or reflective-dim
    version would let the interior read through. No change is needed for gameplay. Curry lead, 2026-12-18.
