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

14. (snell-library, lane A `src/core/engine.js`) **Walkable surfaces below y = 0 are ignored.** `walkable.heightAt()` starts with
    `let best = 0` and only accepts `y > best`, so a WALK_/STAIR_ surface below 0 is never returned and a player on the Snell
    Lower Level (floor −3.0, below grade) is snapped up to y = 0. Request: start from "no surface" instead, e.g.
    `let best = null; … if (y <= maxY && (best === null || y > best)) best = y; … return best ?? 0;`. For all current content
    (every surface ≥ 0) the result is identical. Until then the Snell runtime module (`src/world/interiors/snell-library.js`,
    `belowGrade()`) wraps `ctx.walkable.heightAt` and answers only for its own below-grade surfaces where the engine returns 0;
    it can be removed once this lands. No terrain/ground change is needed: from inside the LL the ground is not visible
    (checked with a test LL box, `.agent/snell-library-lead/lltest/b.png`). Snell lead, 2026-12-19.

15. (exp, lane A `src/world/b/columbus/exp.js`, low priority / FYI) **Ground-floor glass is opaque from outside; robotics bay.**
    (a) The `expLobby` material (ground glazing 0..4.94 on offset(F, -1.8)) is an opaque painted texture, so the lane-B
        interior (front lobby, front stair, 2-storey robotics high bay with the yellow 12-ton crane) cannot be seen from
        Columbus Ave. NEU News 2023-06-07: "The street-facing wall is all glass — permitting curious pedestrians another
        view of the space". Request: a semi-transparent / reflective-dim glass for the ground ring at least along the
        Columbus Ave face and the E corner (plan u 11.5..45 of the interior frame = world from (147.8, 322.9) round the
        E corner to (161.4, 287.8)); the interior supplies its own inner glazing + mullions 0.15 m inside, so no
        texture is needed behind it. From inside the exterior glass is invisible (single-sided), which is fine.
    (b) FYI: in photo 053123_AS_EXP_003 (NEU, reference only) the robotics bay at the E corner has continuous glazing from
        the floor to ~9 m (no 1.8 m recess / soffit at 4.94 there). The interior follows the exterior (glass at Gi to 4.94,
        thin dark transom, then a skin on the curtain line 5..9.3). If you revise the E corner, tell the EXP lead.
    (c) No blocking geometry: the exterior's ground collider (offset -1.6) and door groups (0.7 m behind the glazing)
        are compatible with the interior (inner face at offset -1.95, vestibules start at the door line). EXP lead, 2026-12-19.

16. (isec, lane A `src/world/b/columbus/isec.js`) **East plaza entrance missing.** The official "ISEC Atrium" layout
    (eventvenues.sites.northeastern.edu/files/2025/01/ISEC-Atrium_Layouts.pdf, traced + georeferenced in
    research/interiors/isec/trace.py, fit RMS 0.10 m) shows a 4-leaf entrance (two double doors) in the drum's EAST glass
    facing the Columbus Ave plaza, between world (196.13, 261.03) and (191.43, 264.15), plus a glass door pair just S of
    the recess door at (199.96, 255.35)-(198.35, 256.65). The exterior has only the recess door, the west door and the
    Caffè Strega door. Request: add a door frame (like `doorAt`) on the drum ground glass over that span; the interior
    builds the matching inner frame on its glass line and will register the door (out-point outside FULL). ISEC lead, 2026-12-19.

17. (isec, lane A, FYI / low priority) **Drum ground-floor recess.** The exterior recesses the ground glass 3.2 m behind
    the OSM line (GL0 = -3.2; spec.md first said -1.5). The official layout puts the ground glass 0.9-2.3 m further out:
    e.g. the classroom box SW corner at world (160.66, 243.47), the glass W of the cafe ending at (169.85, 251.61), the SE
    glass at (189.41, 261.01)-(190.89, 264.23). The interior follows the exterior's GL0 (exterior wins); change only if
    your photos agree. ISEC lead, 2026-12-19.

18. (isec, lane A `src/world/b/columbus/isec.js` ~line 568) **Recess-door canopy points into the building.**
    `K.segBox([203.0, 253.2], [200.6, 254.7], 4.2, 4.4, 2.4, 'aluminum', 1.0)`: segBox offsets along (-dz, dx), which for
    this a->b points INTO the atrium, so the 2.4 m canopy box sits 0..2.2 m inside the glass connector at y 4.2-4.4
    (visible from the lane-B atrium as a floating slab over the main door), and nothing covers the door outside. Request:
    offset -1.0 (outward). Same check for the door head just above it (`..., 0.2, 'aluminum', 0.12)` = 0.02..0.22 m inside).
    The interior hides it in a vestibule soffit meanwhile. ISEC lead, 2026-12-19.

20. (curry-student-center + blackman-auditorium + ell-hall exteriors, lane A) **Openings for the Curry → Ell Hall indoor link (Gallery 360).**
    **r4 (2026-12-19) values, supersede r3/r3.1.** Sources: the route to Ell leaves "the north side of the first floor" of Curry
    "through Gallery 360" (COE handbook, search extract); Gallery 360 is "on the first floor of the Curry Student Center" (CAMD);
    the Blackman packet puts the "Gallery hallway" on the auditorium's west side = Blackman's west wing. Lane B r4 models it as a
    corridor through that wing, **flat at Curry's First floor y 4.3** (the user's 2nd floor), ceiling 7.0 under the wing roof deck
    (7.2), then 11 risers down at the Ell end to Ell's foyer level 2.575 (game-only drop: the game ground is flat). Curry plan frame:
    clear u 7.4-9.8 from Curry's north party wall (v 57.4) to Ell's south face (v 105.45); a glass display zone fills the rest of the
    wing west of it (Curry u 2.6-7.4). Blackman frame = Curry frame shifted: Blackman u = Curry u - 2.3, Blackman v = 105.45 - Curry v.
    research/interiors/curry-student-center/stacking.md §6. Please:
    (a) `curry-student-center.js`: hide the render and cut the collider of the north party wall for u 7.4-9.8 (world
        (106.80, 59.41) -> (108.92, 58.28)), **y 4.3-7.0** (r3.1 value y 2.575-5.4 is withdrawn);
    (b) `blackman-auditorium.js`: collider gap where the corridor crosses the south edge (Blackman u 5.1-7.5 at v 48), **y 4.3-7.0**,
        and the north edge (Blackman u 5.1-7.5 at v 0), **y 2.575-5.4**; inside the west wing (Blackman u 0.3-7.5, v 0-48, y 4.3-7.0)
        please hide any render faces/colliders that would show or block inside the corridor (the interior brings its own walls; the wing's
        outer walls and roof stay);
    (c) `ell-hall.js` exterior: a collider gap in the south face at Ell plan u 8.5-10.9 (world (84.10, 17.06) -> (86.22, 15.93), = the
        Blackman north-edge gap), y 2.575-5.4 (unchanged).
    (d) **r4.1, low priority, `curry-student-center.js`**: the red-canopy main entrance (Curry plan u 2.3, v 52.0; world door
        (104.9, 66.6)) sits in a **sunken forecourt**: the user (on site) and the event-venue photo CSC_Entrance_1 show a short flight of
        steps with handrails down from the surrounding paving to the doors, and a railed ramp along the wall on the left (south) side.
        In the game the forecourt and the doors are both at grade, so nothing is wrong for walking; this is a visual fidelity item for
        the exterior (step count NOT FOUND: the photo shows one nosing and rails for a short flight of about 3-5 risers). The interior
        hall is at L1 0.15 = door sill. Separately, the user says another entrance has a slope (probably the south/Snell Quad door;
        NGN 2016 "ramp and stairs within Starbucks"); no exterior change asked for that.
    (e) **r4.1, `curry-student-center.js`, blocks the interior's main stair**: the internal edges of the main mass / canopy block are
        still RENDERED (the colliders are already gone, request 2 of the earlier list): u 4.8 for v 49-57.45 (world (108.48, 68.05) -> (104.49, 60.6)),
        v 49 for u 2.3-4.8 (world (106.28, 69.23) -> (108.48, 68.05)), and the tall wall on u 2.3 for v 46-49 (world (107.69, 71.87) -> (106.28, 69.23)).
        They now stand inside the interior's two-flight stair well (Curry u 2.6-7.3, v 46.3-50.91, y 0-8.1). Please hide their render
        y 0..10 (the exterior outer walls stay).
    (f) **r4.1, `curry-student-center.js`**: the steel service door drawn on u 2.3 at v 47.3 (world (107.08, 70.72), y 0.15-2.45) opens
        under the interior stair's mid landing (y 2.225). Please remove or move it; the interior has no leaf there.
    (g) **r4.1, `curry-student-center.js`, low priority**: the West Addition pavilion's slab-edge band and granite fascia
        (`pav.band(...)`, depth 0.45/0.55, y about 7.2-8.4) are also drawn on its hidden east edge u = 0, where they stick 0.55 m into
        the main block and show from the interior's First floor above its closed west wall (u 0.3). Please skip the band on u = 0.
    (h) **r4.1, `blackman-auditorium.js`, low priority**: the 4 west-facade windows (Blackman v 8.5-20.5 = Curry v ~85-97) have
        their sills at y 3.9, below the interior Gallery 360 floor (4.3). The interior windows sit at y 5.05-6.85 behind the
        same 4 openings (coordinator decision 2026-12-19). Please raise the exterior openings to match, about y 5.05-6.85
        (both are inferred and unmeasured; if a photo shows otherwise, tell the Curry lead and both sides change together).
    Curry lead, 2026-12-18; r3.1 2026-12-19; **r4 2026-12-19; r4.1 (d)-(h) 2026-12-19**.

19. (exp, lane A `src/world/b/columbus/exp.js`) **EXP doors are at the wrong places vs the official plan.** The BPDA PNF
    (May 2019, Appendix A Level 1, bostonplans.org getattachment 1463f4bf-…) puts the entrances at: main = in the blue-glass
    notch on Columbus (glass centre ≈ world (133.6, 330.4), door faces SSE); east = in the EN notch (glass ≈ (159.2, 287.4),
    faces ESE toward ISEC); west = on the W face (glass ≈ (105.5, 329.3), faces WSW). The exterior's door groups sit at
    [155.5, 318.5] (this is inside the continuous robotics high-bay glazing; the real feature there is the robotics bifold
    door, world (150.9, 321.0)-(155.1, 317.7)), [141.5, 271.5] (≈ the F2 bridge door, not a ground entrance) and
    [108.5, 280.5]. Request: move the door frames/canopies to the three positions above and remove the door group from the
    robotics glazing. The interior already uses the official positions (`src/world/interiors/exp.js` doors). EXP lead, 2026-12-19.

15. (snell-library, lane A `src/world/ground.js`, low priority) **Terrain inside the Snell stair-1 shaft.** Stair 1 now runs down to the Lower Level (−3.0),
    and the ground layers (`ground-*`, y ≈ 0) cross the open shaft between the LL and F1. From the F1 landing you would see grass at y 0. Workaround in
    the Snell runtime module: `clipGroundOverShaft()` discards ground fragments inside the shaft rectangle
    [[78.851,156.041],[83.452,153.41],[86.48,158.705],[81.879,161.336]] (it chains `onBeforeCompile` and extends `customProgramCacheKey`).
    Cleaner fix: leave the terrain out under building footprints, or at least under that rectangle. Snell lead, 2026-12-19.

21. (marino-center, lane A `src/world/b/westvillage/marino-center.js`, low priority / FYI) **Entrance reveal + gym clerestory.**
    (a) Entrance bay (u 4.6-8.3, glass doors recessed 1.4 m): the east reveal is missing between the stone pier (depth 0.45) and
        the door line, so from Huntington Ave you see into the footprint through a slot at u 8.3, w 0.45-1.4 (shot
        `.agent/marino-center-lead/ext_door.png`). The lane-B shell closes it from inside with a short return wall
        (u 8.15-8.3, v 0.45-1.45); a matching `kit.quad(F, bRock, 'l', ...)` reveal on the exterior would be cleaner.
    (b) FYI: the user-confirmed Marino track panorama (YouVisit, px1) shows a continuous clerestory glazing band along both LONG
        gym walls just below the vault springing (above the track), not only on the arch ends. If lane A has other evidence
        for facade 1 / the gym west upper wall, ignore. The interior follows the exterior.
    (c) **Second entrance on the side street.** The official University Recreation Emergency Action Plan (2024,
        recreation.northeastern.edu/files/2024/10/Marino-EAP.pdf p.10/28: "ENTRANCE" + "Atrium Exit ... Forsyth Exit") shows an
        atrium entrance in the full-height glass slot E6-E7 (world (-117.3,-45.8)-(-120.3,-44.1)). The exterior draws that slot as
        plain curtain glass. Request: a door group (frame + leaves, ~2.4 m) there; lane B registers the door (out world
        (-119.75, -46.92)). Also FYI: OSM puts **Forsyth Street** along this side (the street west of the curve/sign wall);
        spec.md/marino-center.js call it "Gainsborough St" (facades 3/4) — Gainsborough is ~350 m east. Marino lead, 2026-12-19.

22. (curry-student-center, lane A `src/world/b/core/curry-student-center.js` line ~62/79, **high priority**) **Main block west
    wall hides the West Addition dining from inside.** The MAIN mass draws its west edge (u = 0, v 0..41) as full-height brick.
    The colliders already skip v 10.6..41 (open), but the brick faces are still drawn there, so from the West Addition you see a
    brick wall instead of the hall, the red H-row columns and the mezzanine (PCA plan + render 13 + photos 02/05 show it open;
    game shots `.agent/curry-r5/s05.png`, `s13.png`). Request: do not draw the MAIN west face for v 10.6..41 below the pavilion
    roof (PAV), the same way `pav.hideEdges(u = 0)` already does on the other side; keep it above PAV. Also FYI: the PCA plan
    draws the West Addition as a T (a "bump" whose glass front is ~u −12.3 around v 20..33; the north and south wings are
    shallower, ~u −7.4), not lane A's L; the interior is clipped to lane A's L for now. Curry r5, 2026-12-21.
23. (curry-student-center, lane A, medium) **Canopy entrance position.** The PCA plan puts the red-canopy entrance (the
    "diamond" vestibule at the NW corner) at about u −0.4..0.9, v 54.0..55.4, i.e. 3.5 m north-west of lane A's canopy door
    (E1 face u 2.3, v 52). The interior's 180° stair room (u 2.35..7.3, v 48.1..51.9) sits partly behind lane A's door, so the
    teleport lands in the diamond zone (in = world (105.14, 63.71)). Request: move the canopy door to the E1 face north of v 52.5
    (centre ≈ v 54), or confirm the current position and lane B will move the stair. Curry r5.
24. (curry-student-center, lane A, low / FYI) **NW court.** The PCA plan has an enclosed switchback "UP" stair room + porch
    (plan px 205..345 × 917..1215, ≈ u −2..7, v 41..47) where lane A has the open court notch; the plan's hall → stair-room double
    door is 2.3 m from lane A's court door (u 7.0, v 42.9). Lane B did not build the stair room; the court door stays. No action
    needed unless lane A wants to follow the plan. Curry r5.
25. (curry-student-center, lane A, medium) **South (Starbucks) entrance.** The PCA plan's glazed south entrance is at
    u ≈ 15.3..21 (centre ≈ 18.5), lane A's south door is at u 25.4 (6.9 m east). The interior glazes both (liner gaps at the plan
    entrance and at lane A's door u 24.4..26.4) and the teleport uses lane A's door. Request: either add a glazed entrance group
    at u ≈ 16..21 on the south facade (lane B would move the door), or confirm u 25.4. Curry r5.
26. (curry-student-center, lane A, low) **West Addition street door.** The plan has the WA doors on the side faces of the bump
    (plan px x 462 / 905, y ≈ 1290, ≈ v 16 and v 36), lane A has one door on the west face at v 27.6. Also the WA interior floor
    is raised (rims at y 0.75, 4 risers above the hall): the teleport lands on the rim (in y 0.75); the outside sill is 0.15.
    FYI only unless lane A wants to follow the plan. Curry r5.
27. (curry-student-center, lane A `src/world/b/core/curry-student-center.js` MAIN polygon edge W(4.8, vN) -> W(4.8, 49),
    **high priority**, same kind as 22) **Brick face inside the canopy entrance.** The MAIN mass draws its u = 4.8 face (v 49..57.4)
    as brick facing west, i.e. into the E1 canopy block. The E1 side is already hidden and the colliders skip it, but the brick
    face stays: entering through the canopy door, the player stands on the vestibule landing (lane B r5.1, u 2.5..4.8) and
    looks straight at a brick wall where the corridor should be (walkable, but blind). Shot `.agent/curry-r5/r51_c_corridor`
    (old pose from the landing). Request: hide the MAIN u = 4.8 edge below the E1 top (10.0), as `E1.hideEdges` does on the
    other side. Curry r5.1, 2026-12-21.
28. (curry-student-center, lane A, medium) **East exit toward Mugar Life Sciences.** The user: the corridor along the north wall
    ends at another exit that faces Mugar Life Sciences, with Dodge Hall's ramp going down on its left. The PCA plan has it as
    a glazed exit vestibule (plan px 25..100 x 232..405 = u 31.0..38.8, v 52.3..55.7) whose exterior glass is at u ≈ 38.8,
    facing east; north of it a small service room, south of it an enclosed stair. Lane A's main block continues to u 48.9
    there, with only a 1.0 m steel service door on the u = 48.9 face (v 52.25). Lane B's teleport uses that service door
    (out world (146.87, 43.78)). Request: either cut the exterior back to the plan (exterior glazing + a glazed double door at
    u ≈ 38.8, v 53.1..54.7; the strip u 38.8..48.9, v 52.3..55.7 becomes outdoors) or replace the service door with a glazed
    entrance door; lane B then moves the door's out point. Curry r5.1.
29. (curry-student-center, lane A + user, low / FYI) **North side of the corridor.** The plan is cut at the corridor's north
    edge, which georeferences onto lane A's Curry/Blackman party wall (v 57.4..57.8). The user's walk-through puts the NU
    tunnel to Ell Hall and the Northeastern University Campus Store on the corridor's north side, i.e. inside Blackman's
    footprint. Lane B built both as fronts on the party wall (tunnel: red portal + closed doors; store: glass front + closed
    door + shallow display). If the real boundary is further north, the party wall would move; no action unless the user
    confirms. Curry r5.1.

30. (ruggles-station, lane A `src/world/b/columbus/ruggles-station.js` + owner of `src/world/greenline/corridor.js`; **not yet: only after the
    user confirms the structure** in `research/interiors/ruggles-station/structure.md`) **Ruggles concourse is a solid box.**
    The concourse enclosure (U 1.5..68.1, V 13..48) has glazing from y 0 to 7.8 on the SW / SE / NE faces and a closed collider
    `[P(1.5,13), P(1.5,48), P(68.1,48), P(68.1,13)]` 0..7.8. In reality the concourse is an upper level (≈ +3 m real; lane B proposes
    y = +4.0 in the game) bridging the tracks and the lower busway, open at the NE face to the upper busway. Requested, once lane B
    has the interior: drop that collider; on the SE (V 48) and NE (U 68.1) faces drop the 0..7.8 glazing (lane B builds the
    concourse edge and the NE opening at y ≈ 4); keep the SW face glazing from y 4.0 up. greenline: the covered-track soffit at
    -0.9 under U 0..68 needs holes for the Orange Line stair/escalator (≈ U 28..35, V 18..23) and the CR stair (≈ U 22..35,
    V 36.5..40), or lane B hides it inside its OL hall (to be decided with the zone-3 specialist). Ruggles lead, 2026-12-21.
31. (ruggles-station, lane A, same condition as 30) **Vault SE extension and NW wing colliders.** (a) SE extension (vault band
    V 89.8..110.7): glazed walls 0..9, paver floor at 0.16, closed collider 0..9. Real: concourse floor at the upper level with
    the SE entrance steps up to it; open/parking under the deck. Request: collider and floor removed, glazing from y ≈ 4 up, end
    wall with a door opening at the top of the steps (lane B builds floor, steps and under-deck). (b) NW wing (wingPoly) collider
    0..8.5: open it for the Forsyth lobby (U 58..71.5, V −4.3..13) and the Forsyth doors (bay at U 68.3, V 4.45). Ruggles lead.
32. (ruggles-station, lane A, FYI / verify with the user first) **NE "bridge block" may be the upper busway.** U 71.5..97.7,
    V 0..13.2 is built as a closed 7 m building (white wall 0..4, glazing 4..6.6, collider 0..7, roof, tubes on posts).
    Commons photos ("MBTA buses at Ruggles station upper busway, December 2016", "Opening to upper busway at Ruggles station,
    December 2025", "Busway bridge and side platform…, September 2025") suggest a bus road at concourse level with frosted
    noise walls and white tube frames, i.e. the upper busway that crosses the tracks on the busway bridge. Question Q3 in
    structure.md; no change until the user answers. Ruggles lead, 2026-12-21.
33. (ruggles-station, lane A `src/world/b/columbus/ruggles-station.js`; supersedes the y = +4.0 in #30, same "after user confirmation"
    condition) **Ruggles heights from BPDA absolute NAVD88 + MBTA GTFS riser counts** (research/interiors/ruggles-station/structure.md §1).
    Grade (Forsyth St / lower busway) = NAVD88 3.0 = game 0. Concourse AND upper busway floor = 7.6 → **y +4.6** (27 risers from
    Forsyth, 29 from the lower busway). BPDA tops: main roof 12.53 (+9.5; lane A 9.0), vault springing 14.05 (+11.05; lane A 9.0),
    vault crest 20.5–21.25 (+17.5..18.25; lane A 15.6), NW wing roof 14.37 (+11.4; lane A 8.5), NE block roof 14.21 (+11.2; lane A 7.0).
    Lane A's BPDA heights were taken over terrain that under the station is the deck / the cut. Requested: raise the vault ~2.05 m,
    the NW wing and NE block roofs to ~11.4 / 11.2, optionally the main roof soffit 7.8 → ~8.4 (headroom over a +4.6 floor).
    The NW wing (V 0..13) is the **upper busway** (bus road at +4.6, GTFS stop 17861 at U 48, V 5; Wikipedia: "north (upper)
    part of the busway is level with the concourse"); the glass block is its screen wall, the white tubes its canopy. Under it
    at y 0: Forsyth lobby (U 52..71.5) and the NU architecture studio (closed). The upper-busway road surface at +4.6 and its
    ramp from Ruggles St (+3.3 at the OL exit) are exterior (lane A). Ruggles lead, phase 2, 2026-12-21.
34. (ruggles-station, owner of `src/world/greenline/corridor.js`, FYI / low) **Ruggles cut is ~3 m too deep.** Real (BPDA terrain
    + GTFS: 36 risers from the concourse at NAVD88 7.6 to the OL and CR platforms): platform tops NAVD88 ≈1.6 → game −1.4 ± 0.4
    (greenline −4.45); top of rail ≈0.5 → −2.5 (greenline −5.6). The Track 2 ramp from the lower busway (y 0) to its platform is
    only ~1.1 m. Not blocking: lane B can build against the current −4.45 and re-target later. Ruggles lead, phase 2, 2026-12-21.
35. (ruggles-station, owner of `src/world/greenline/corridor.js`, FYI / low; follows #30 and #34) **Ruggles covered section vs the
    station deck.** Found by the Z3 (below-deck) specialist, shots in `.agent/ruggles-below/`:
    (a) greenline's flat soffit at −0.9 hides lane B's OL / CR hall ceilings (P + 4.0 = −0.45), the two light wells and the stair
    wells (#30);
    (b) the covered section runs U −30.6..76.3 (lane-A frame), wider than the real deck U 1.5..68.1, so its soffit and the NE
    headwall at U ≈ 76 show past the deck ends;
    (c) the OL platform polygon stops at U 68.2, but the real island (and its glazed shelter at U ≈ 75–80) continues NE into
    the open cut;
    (d) there is one open cut with no wall between the OL and CR tracks; lane B builds that wall under the deck;
    (e) greenline's platforms at −4.45 are not walkable in the engine (request #14). Lane B covers its own part of the station with
    WALK_ helpers plus a contained belowGrade() wrapper in src/world/interiors/ruggles-station.js (as Snell does).
    Ruggles lead, 2026-12-21.
36. (ruggles-station, lane A `src/world/b/columbus/ruggles-station.js`; together with #30/#31/#33, after user confirmation)
    **The Ruggles upper level has no glass walls (user, 2026-12-21, with 5 reference photos).** Lane A puts `rgGlazing` walls from
    0 to ROOF_B on the concourse faces (U 1.5 SW, V 48 SE, U 68.1 NE), on the NW wing strip (4.0–6.6), and from 0 to VSPR on the
    SE extension sides and SE end (l0-l1, r0-r1, l1-r1). From inside, every one of these reads as glass. In the user's photos the
    sides are open steel frames with blue trusses and sloped clerestory skylights, and the SE end is an open portal under the
    fan lunette with a relief or mural band. Please replace the glazing ABOVE C (4.6) with open frames (posts and beams only).
    Keep the fan lunette and the skylights. The glazed vault over the SE extension stays (photo upper-02). Lane B builds the guard
    rails at the C edges. The matching colliders are the ones #30/#31/#33 already ask to open. Ruggles lead, r2, 2026-12-21.
    #36 addendum (r2): shell-r2 measured the clerestory skylight band beside the vault as 4.3 ± 1 m wide (Commons "Ruggles Station
    seen from International Village", CC BY-SA 4.0). Please cut that strip out of the main roof slab (7.8..9.0) along both vault
    sides, V 13..89.8, so the sloped skylights can be built (the same roof also appears in #33).

37. (ell-hall r3 + curry-student-center, lane A `src/world/b/core/curry-student-center.js`, **high priority once the user confirms
    Q2**) **Open Curry's north party wall at the NU tunnel portal.** The tunnel to Ell Hall leaves Curry through the red CSC portal
    straight north of the red-canopy entrance (user photos 27/33, research/interiors/curry-student-center/bookstore-research.md
    §4.2). The portal straddles E1's north edge (u 2.3-4.8, y 0-10) and MAIN's north edge (u 4.8-..., y 0-17.3), both drawn as
    brick and both carrying edge colliders. Request: on both edges, cut the collider and hide the render for **Curry u 2.6-6.1,
    y 0-3.0** (world W(2.6, vN) = (102.57, 61.68) -> W(6.1, vN) = (105.63, 59.98)); keep everything above 3.0. Exact jambs follow
    the user's answer (r3-brief Q2); lane B will update this entry if they move. The interior brings the portal frame (Curry) and
    the tunnel walls (Ell). Ell lead, r3, 2026-12-22 (research/interiors/ell-hall/r3-brief.md §6 A1).
38. (ell-hall r3, lane A `src/world/b/core/blackman-auditorium.js`) **NU tunnel along Blackman's west face.** The public tunnel Curry ->
    Ell runs inside Blackman's ground floor along its west face (Curry u 2.7-6.0 = Blackman u 0.4-3.7, the whole length v 0-48,
    floor 0.15, ceiling 2.7), with the bookstore east of it (OSM footway tunnel=yes layer -1; user photos 22-27). (a) The base
    mass `K.collide()` polygon fills the footprint y 0-7.8: please exclude **Blackman u 0-3.8, v 0-48, y 0-3.0** from the
    collider (keep the west-face edge collider as a polyline, with gaps only where lane B registers doors). (b) Later, after the
    user's pace counts (r3-brief Q2): ground-level openings in the west facade (windows with radiators, the EXIT glazed double door
    to a sunken stairwell, the "Ell Hall" glazed double door with transom lettering; Street View puts the latter at about Curry
    v 95-99 = Blackman v 6.5-10.5, ±5 m); lane B will send exact s-positions. (c) FYI: lane A's glazed west vestibule (BPDA box
    Blackman v 25.6-30.1, 2.3 m deep) has no counterpart in the user photos yet (EXIT stairwell? steel-stair door?); please keep
    it until (b) and then reconcile. Ell lead, r3, 2026-12-22.
39. (ell-hall r3, lane A `src/world/b/core/ell-hall.js` `vestibule()` ring collider) **Tunnel gap in Ell's south face.** The tunnel
    enters Ell's ground floor through the south face at Ell plan u 3.4-7.2 (world (79.62, 19.47) -> (82.99, 17.64)). The ring
    polyline collider (y 0-TOP) closes it. Request: a gap there for **y 0-3.0** (the same mechanism as the 3 front-door gaps).
    Ell lead, r3, 2026-12-22.
40. (ell-hall, lane A `src/world/b/core/husky-statue.js` + `assets/glb/core/husky-statue.glb`) **Re-ping of #11: duplicate King
    Husky** is still in the game (2026-12-22 build, `research/raw/interiors/ell-tunnel/game/ell_lobby_e.png` shows two statues).
    The lobby is being reworked from new user photos in r3; please retire the exterior statue's geometry (keep the label/teleport
    if wanted) before that review. Ell lead, r3, 2026-12-22.
41. (cabot-center, lane A `src/world/b/westvillage/cabot-center.js` + baked `assets/glb/westvillage/cabot-center.glb`) **Cabot
    interior: open the colliders and fix the quad entrance.** (a) `ctx.colliders.addPolygon(HALL, 0, RIDGE)` and
    `ctx.colliders.addPolygon(ANNEXP, 0, ANNEX_H)` fill the whole Cage and annex: please replace them with edge colliders
    along the facades, with a gap at the quad entrance (annex north face, plan u ≈ −10..−3.5 of the interior frame, i.e. around
    the existing door at world (-15.9, 24.5); exact jambs follow from the shell specialist). (b) The annex north face is
    granite-panel cladding with the lettering "GODFREY LOWELL CABOT / PHYSICAL EDUCATION CENTER" over a buff brick base,
    a recessed glazed door group (~4 door pairs + side lights, wider than the modelled 1.9 m door), **4 granite steps + a
    landing at ≈ +0.64 m** and a ramp with black rails running along the hall's NE face (huntnewsnu.com 2024/03 Cabot.jpeg,
    Google Street View trekker 2024-09 panos TEbbDYQiPogTZtGCntoiKQ / NJYEkn2G8U9MfLHE_JYf6g). The interior lobby floor is at
    0.79 to match. (c) FYI: the hall's NE brick base has 3 grey steel door pairs at grade (Street View X1JbOKGpWNkw56Em_2NP8w).
    (d) FYI for later (Solomon Court, not yet scheduled): the EAP maps put Solomon Court on floor 2 SE of the Cage, which by
    topology is the 15.3 m block that `barletta-natatorium.js` models as the pool hall; to be confirmed with the user first.
    Cabot lead, 2026-12-22.

42. (ell-hall r3 + curry-student-center, lane A `curry-student-center.js` / `blackman-auditorium.js`; **updates #23, #37, #38**)
    **The red-canopy entrance and the tunnel portal are further north than modelled.** Measured on Google Street View trekker
    panoramas 2024-09 (AaDcbz…, yLthAM…, XWrDsU…, NnL6ti…, jqewVN…, sKdpKY…; reference only; bearings intersected with
    Blackman's west face, calibrated on Ell's SW corner: +0.36 m) and OSM (Blackman w88153153 has an entrance vertex at Curry
    (2.3, 58.7); OSM steps (-7.4, 54.7) -> (2.3, 58.7)). In the Curry frame (W(u, v) of curry-student-center.js):
    - red-canopy entrance doors: **v 57.9–61.0** on the west face (lane A: v 52, #23 asked for ~54). It sits at the Curry/Blackman
      joint, mostly in Blackman's footprint;
    - tunnel portal (user photo 33: 5–7 m north of the vestibule's inner doors): **v ≈ 66 ± 2** (Curry's entry lobby therefore
      spans about v 57.4–66 inside Blackman's footprint);
    - Blackman west face at tunnel level (floor 0.15): window at the steel-stair foot v 71.8–72.9; EXIT glazed double door in a
      sunken areaway v 77.4–78.9 (rail from 75.3) = lane A's glazed west vestibule box (v 75.35–79.85, keep it, make it the
      sunken EXIT); window v 88.4–92.5 (others hidden by planting); **"Ell Hall" sunken glazed door group v 94.0–97.4**.
    Requests: (a) #23: move the canopy door to v ≈ 59.5 (centre), u 2.3 face; (b) #37 becomes: open Curry's north party wall
    collider/render only where Curry's entry lobby crosses v 57.4 (u 2.3–≈9.5, y 0–3.0; exact width from the Curry lead); the
    portal itself is in Blackman; (c) #38(a): exclude Blackman u 0–3.8 (Curry u 2.3–6.1) for v 0–48 AND Blackman u 0–≈7.2
    (Curry u 2.3–≈9.5) for Blackman v 39.5–48 (= Curry v 57.4–66, the entry lobby) from the base collider, y 0–3.0; (d) #38(b):
    ground-level openings at the v ranges above (sill/ heads: windows 0.9–2.2, doors 0.15–2.3 above the tunnel floor; the walk
    outside stays at grade, the real areaways are sunken). FYI: the Blackman upper-storey windows measure at about v 83.3 / 90.5 /
    95.8 / 101.0 (lane A 85 / 89 / 93 / 97). Data: research/interiors/ell-hall/plan.json `tunnel_r3`. Ell lead, r3.1, 2026-12-22.
43. (curry-student-center, lane A `curry-student-center.js` / `blackman-auditorium.js`; **with #42(a)**) **Red-canopy door
    level.** The TEST exterior (b78737a) sinks the canopy door group by `PIT = 2.29` (threshold y −2.14). Inside, the vestibule
    is flat at the Curry ground floor **y 0.15**. The user says there are no steps inside, and the user's photo 4 shows a level
    mat from the outer doors to the inner sliding doors. Request: put the door threshold at **y 0.15** and take up the grade
    difference **outside** (steps/ramp in the forecourt), when you move the door to v 57.9–61.0 (centre ≈ 59.5) on the u 2.3
    face (#42(a)). Curry r6.1 will put the canopy door's `in` at W(3.4, 59.0); `out` stays at your current door until this
    is done. Also confirms #42(b): the party-wall opening is u 2.3–9.5, y 0–3.0, v 57.4 → 66.0 (Curry lead confirms the seam
    **v_P = 66.0 ± 1.5**). Curry lead, r6.1, 2026-12-22.
    #41 addendum (Cabot lead r1 review, 2026-12-22): (a) **correction**: engine polygon colliders are edge segments, so the
    hall/annex colliders do NOT block the interior (walk test + integration shots OK); no collider change is needed for lane B.
    (b) measured by the shell specialist (Street View ray-casts, ±0.6 m): the real quad door group spans u −10.8..−3.4 of the
    interior frame on the annex face (world ≈ (-9.0, 20.5)..(-15.5, 24.2)), head ≈ 3.0 m above the landing; the exterior's
    ribbon (u −9.04..−0.6) and door (u −3.79..−1.89) are narrower and shifted right. Lane B keeps its glass aligned with the
    exterior openings until you move them. (c) **new**: the hall's NE brick base has **2 groups of 3 grey steel leaves**,
    v 12.0–15.0 and 16.85–19.85 from corner N along the NE face (brick pier between), h 2.2 m; the exterior shows plain brick
    there and its terrazzo/EXPERIENCE panel reaches v ≈ 13 (Street View shows it ending at the first door group, so it is
    ~1 m too long). Lane B registers the second group as the "Cage door (Cabot Quad)" teleport (out world (-27.43, 5.88)).
44. (ell-hall r3, lane A `blackman-auditorium.js` / `ell-hall.js` / `husky-statue.js`; **re-ping of #38(a), #39 and
    #11/#40 with measured segments**, lead, 2026-12-22)
    - **Problem.** Ell r3 tunnel is complete on the lane B side. A full lane-b/interiors game build passes 15/15 interior
      routes once the 5 segments below are switched off. With them on, it passes only 12/15:
      - the two end-to-end tunnel routes stop at world (81.58, 18.80) = Curry (4.36, 105.09), the Blackman/Ell seam;
      - one lobby route stops at the duplicate husky.
    - **Blocking segments** (traced to their `addSeg` call stacks):
      - (a) `blackman-auditorium.js:155` `K.collide()`: the north edge (114.92, 0.36)–(79.39, 19.59), y 0–7.8. Ask: open
        it at Curry u 2.7–6.0 (world (79.96, 19.28)–(82.87, 17.73)), y 0–3.0. This is #38(a) at the seam.
      - (b) `ell-hall.js:254` `vestibule()` ring polyline: the south edge (76.6, 21.1)–(117.8, −1.2), y 0–19.5. Ask: a gap
        over the same Curry u 2.7–6.0 at v 105.45, y 0–3.0. This is #39 (Ell u 3.4–7.2).
      - (c) `husky-statue.js:62` `addBox` at about (91.3, −2.1), y 1.75–3.35, inside the Ell lobby. This is the duplicate of
        lane B's King Husky (#11/#40). Ask: remove the statue and its collider. Lane B already models the statue, at
        Ell (23.22, 4.82).
    - **Workaround.** Until (a) and (b) are done, `src/world/interiors/ell-hall.js` has a temporary teleport "Tunnel → Ell
      Hall Ground Floor" across the seam (Curry v 104.4 ↔ 106.5). It will be removed when the gap is cut.
45. (curry-student-center + ell-hall, lane A `curry-student-center.js` / `blackman-auditorium.js`; **updates #42(a)–(c) and
    #43; #44 is unchanged**; Curry↔Ell seam lead, r6.2, 2026-12-22)
    - **Re-measured.** Source: `research/interiors/curry-student-center/entrance-r6.2-research.md`, with the lead's rulings in
      `r6.2-brief.md` §0. Evidence: Street View trekker 2024-09, OSM, and the user's photos 4 and 8. In the Curry frame,
      W(u, v) of `curry-student-center.js`:
      - The canopy vestibule's south wall is the Curry/Blackman joint, **v 57.40** (OSM shared vertex (2.31, 57.38)).
      - The canopy box piers are S v 57.4–58.4 and N v 61.7–62.5.
      - The **door group is v 58.4–61.7** on the u 2.3 face (centre 60.05). This replaces #42(a)'s 59.5 and #43's 57.9–61.0.
      - The red CSC portal frame is at **v 67.4–68.5**; the seam to Ell's tunnel is v 68.5, replacing ≈ 66.
      - Curry's entry lobby is open to the east to at least u 10.3. Lane B models it to u 13.0.
    - **(a) Canopy door.** Please move the door to v 58.4–61.7, centre **v 60.05**, on the u 2.3 face, i.e. world
      (101.06, 59.49). Put the threshold at **y 0.15**, as #43 asked, and take the grade outside. Lane B's `in` becomes
      W(3.4, 60.05) = (102.03, 0.15, 58.97), yaw −1.079. Your `out` can be W(1.0, 60.05) = (99.91, 60.10).
    - **(b) Opening for the entry lobby.** This replaces the box in #42(b)/(c) and #43, which was u 2.3–9.5, v 57.4–66. Please
      remove the collider and hide the render, for **y 0–3.0**, wherever lane A geometry lies inside:
      - **Curry u 2.3–13.2, v 57.4–68.5.** The corners are world (102.31, 61.82), (111.92, 56.67), (106.67, 46.89) and
        (97.06, 52.04). In Blackman's frame (#42(c) mapping) this is about Blackman u 0–10.9, v 37.0–48.0.
      - This covers Curry's north party wall (v 57.41–57.83) and Blackman's base `K.collide()` edges inside that box.
      - **Keep** the Blackman/Curry west face (u 2.3) closed, except the canopy door group of (a).
      - The opening between the lobby and Curry's corridor is at Curry **u 9.2–12.8** on v 57.33–57.83, world
        (108.39, 58.56)–(111.56, 56.86). The vestibule's south wall u 2.3–9.2 stays closed.
    - **(c) FYI.** #38(a) (the tunnel band, Blackman u 0–3.8) and #44(a)/(b) (the Blackman/Ell seam, Curry u 2.7–6.0 at
      v 105.45) are unchanged. The tunnel now starts at Curry v 68.5 instead of 66.
    - Lane B is not blocked: the interior is built to these values now. In-game, lane A's edges will block the liner opening
      and the canopy door until this is done.
46. (curry-student-center + ell-hall seam, lane A `curry-student-center.js` / `blackman-auditorium.js`; **supersedes #45(a)/(b)
    and the door position in #42(a)/#43**; #44 unchanged. Curry↔Ell seam lead, r6.7, 2026-12-23)
    - **Why.** The user played `test/merge-a-b` and said that the red-canopy entrance doors belong on the west wall at
      the Curry corridor's west end, not north of the Curry/Blackman joint. They also said that inside there is no wall
      between the corridor and the entry lobby, the bookstore and the tunnel portal. Lane B is shifting the whole entry group
      by −5.45 m in v. Source: `research/interiors/curry-student-center/r6.7-brief.md` §1–§2. The new values, in the Curry
      frame W(u, v) of `curry-student-center.js`, are `V_ENT` 51.95 (the vestibule's south wall = the stair room's north
      wall) and seam `V_P` **63.05**.
    - **(a) Canopy door.** Your door is at `DOORS.canopy` (2.3, 52.0), 3.4 m wide. It overlaps the stair room (v ≤ 51.9).
      - Please move it to **v 52.92–56.22** on the u 2.3 face, centre **v 54.57** = world (103.65, 64.32). Ends: world
        (104.43, 65.77) and (102.87, 62.86).
      - #43 still applies: the inside is flat at y 0.15, so please take the grade up outside.
      - Lane B `in` = W(3.4, 54.57) = (104.62, 0.15, 63.80), yaw −1.079. Your `out` can be W(1.0, 54.57) = (102.50, 64.93).
      - The #45(a) position (v 58.4–61.7) is **withdrawn**: keep the u 2.3 face closed there.
    - **(b) Blackman opening, replacing #45(b).** For y 0–3.0, please remove the colliders and hide the render of any lane A
      geometry inside Curry **u 2.3–11.7, v 57.4–63.05**. World corners: (102.31, 61.82), (110.59, 57.38), (107.92, 52.40)
      and (99.64, 56.84).
      - This box includes Curry's north party wall (v 57.41–57.83) for u 2.3–11.7. The lobby and corridor are now one open
        space there.
      - **This party wall is the "grey wall" the user asked to remove** (playtest g1 "we face a grey wall — remove it";
        g2 "the right wall must not exist"). Lane B has already deleted its own liner (r6.7). What remains in game is
        **lane A's**:
        - the **render**: the grey brick Curry/Blackman party wall in your Curry/Blackman GLB, v 57.41–57.83;
        - the **colliders** in `src/world/b/core/curry-student-center.js`:
          - **line 48**, the main-block polyline's last segment `[143.1, 39.2] → W(4.8, vN(4.8))`, i.e. u 4.8 → 48.9 along
            v ≈ 57.42. y YB −3.0 … TOP 17.3.
          - **line 61**, `wall([W(2.3, 49), [102.3, 61.8], W(4.8, vN(4.8))], YB, 10.0)`. Its second segment is the party
            edge, u 2.3 → 4.8 at v 57.42. Its first segment is the E1 west face u 2.3, v 49 → 57.42, which is where the
            door of (a) goes.
      - Please cut both colliders for **u 2.3–11.7**: open the line-48 segment from u 4.8 to 11.7, and the line-61 party
        segment whole. In lane B's in-game test (r6.7, 2026-12-23), the two CROSS-SEAM routes stop exactly on them, at
        Curry (4.67, 57.08) and (6.51, 57.84).
      - Their y range reaches down to YB −3.0, so this still applies after lane B lowers its floors (r6.8).
      - The #45(b) area north of v 63.05 (up to 68.5) is no longer Curry lobby. Leave your Blackman geometry there,
        **except** the tunnel band in (c).
    - **(c) Tunnel band.** The tunnel now starts at Curry **v 63.05**, not 68.5. #38(a) and #44(a)/(b) are unchanged at the Ell
      end. Please also open the band **u 2.7–6.0 for v 63.05–68.5**, y 0–3.0. World corners: (99.99, 56.65), (102.90, 55.10),
      (100.33, 50.29) and (97.42, 51.85).
    - Lane B is not blocked. Until this is done, your edges block the canopy door and the lobby/tunnel in game. The
      in-game walk test treats that as a known failure.
47. (curry-student-center + ell-hall + Ell ring, lane A `curry-student-center.js`, `site-curry-east.js`, `site-ell-ring.js`,
    `_site-ell-ring/plan.json`; **withdraws #43; widens the y ranges of #38(a), #44(a)/(b), #46(b)/(c); adds (d), (e)**;
    Curry↔Ell seam lead, r6.8, 2026-12-23)
    - **Why.** The user (ground truth, 2026-12-23): the tunnel floor is 4–5 steps below the open-air walk on its west side,
      and you walk down steps to enter the Student Center. Lane B lowers Curry L1, the NU tunnel and Ell Ground to
      **y −2.14** (ΔY −2.29 = your `PIT`). Evidence and the spike: `research/interiors/curry-student-center/r6.8-brief.md`
      §2, §9 and `r6.8-trial-notes.md`.
    - **(a) #43 is withdrawn.** Keep the canopy door threshold at **−2.14** and the forecourt as built (5 risers down from the
      ring is what the user describes). #46(a) moves the door along v only (v 52.92–56.22); y stays −2.14. Lane B's `in` for
      that door is now (106.29, −2.14, 62.90) (coordinator fix in r6.7: the #46(a) point W(3.4, …) was inside your E1 block).
    - **(b) y ranges.** Every opening asked for in #38(a), #44(a)/(b), #46(b) and #46(c) must be open for **y −2.3 … +1.0**,
      not "y 0–3.0". In the spike these are the only colliders still blocking canopy ↔ lobby ↔ tunnel, both in
      `src/world/b/core/curry-student-center.js`, both with YB −3:
      - l.48, the main outer-face polyline's last segment `[143.1, 39.2] → W(4.8, vN(4.8))` (party edge across the lobby);
      - l.61, `wall([W(2.3, 49), [102.3, 61.8], W(4.8, vN(4.8))], YB, 10.0)` (its party segment).
      Open them over Curry u 2.3–11.7 as #46(b) asks, or start them at y +1.0 there.
    - **(c) Colliders that only matter now that the floor is lower.** Spike S found no lane A floor, slab or pit that shows
      or is walkable inside the interior footprints, and the terrain is not visible from inside. Two collider sets became
      active at −2.14:
      - `site-curry-east.js` l.81 (y −3 … −0.3): (143.1, 39.2)–(148.5, 49.4)–(149.9, 48.7), Curry's NE corner / east exit;
      - `site-ell-ring.js` l.69, ring retaining edges (y −1.64 … 0.25), along Curry's west / court faces, e.g.
        (111.8, 69.7)–(114.2, 74.1)–(108.0, 77.4); and l.56, the court-door stoop rails (112.1, 75.2)–(109.5, 76.7).
      Please keep them on or outside Curry's outer face line. Lane B keeps its own helpers inside it.
      FYI: the #44 colliders (`blackman-auditorium.js` l.158, `ell-hall.js` l.241) start at y 0 and no longer block a player
      at −2.14. Lane B removes its seam teleport in r6.8. #44(a)/(b) stay open as hygiene only.
    - **(d) Tunnel west face (Blackman west wall, Curry v 70–100).** The user: "the steps are outside; you come down from the
      open-air walk and go straight in; the door is level with the tunnel floor."
      - EXIT door, Curry v 77.4–78.9: replace ring stoop 1 (`_site-ell-ring/plan.json`, o (90.663, 45.177), 10 risers **up**
        to 0.15) with a **4-riser areaway down**: −1.44 → −2.14 (0.175), with rails.
      - "Ell Hall" glazed double door, Curry v 94.0–97.4: the same 4-riser areaway down. It has no stoop today.
      - Cut the shell plinth for the openings: doors with the sill at −2.14 at v 77.4–78.9 and 94.0–97.4; windows with the
        sill at −1.04 at v 71.8–72.9 (steel-stair window) and 88.4–92.5. Lane B's glass is behind them. Today they look
        onto your solid plinth. The v positions are lane B's current Street View values; lane B will tell you if its R-SV
        survey moves them.
      - Your doors' `out` points then stand at the foot of the areaways. Their `in` (lane B) is at −2.14.
    - **(e) Curry south (Starbucks) door: confirmed by the user, please act (2026-12-23).**
      - The user said:
        - Q1: "from outside you first go up about 5 steps, then inside down about 10 steps";
        - Q1b: "the walk outside the Starbucks door is the same height as the walk west of the tunnel" (the sunken ring).
      - So: ring **−1.44** at the stoop foot → **5 risers × 0.16 up** → door sill **−0.64** → (lane B, r6.9) 10 risers × 0.15
        down inside → L1 −2.14.
      - What is there today, in the `test/merge-a-b` tree:
        - `src/world/b/core/site-ell-ring.js` l.35–38 `field()`: the ring floor along Curry's south face is −D only for
          u ≤ `uFlat` = 12. It then climbs linearly to 0 at `uZero` = 44 (`_site-ell-ring/plan.json`, generated by
          `research/buildings/site-ell-ring/plan.py`). At the door (u 25.4) it reads **−0.837**.
        - `_site-ell-ring/plan.json` `stoops[3]` (o (149.787, 101.5), w 3.4, land 1.2, run 0.3, **rise 0.1645, nr 6,
          top 0.15, floor −0.837**), built by `site-ell-ring.js` l.47–56.
        - `src/world/b/core/curry-student-center.js`:
          - l.36 `DOORS.south` [25.4, 3.0], the door at grade 0.15 in the arcade back wall;
          - l.32 the arcade (`ARC_D` 3.0, floor `G` 0.15, `ARC_TOP` 4.0);
          - l.53–58 the arcade-edge railing, with its gap at u 25.4 ± 1.75;
          - the door group render is in `research/buildings/curry-student-center/build_blend.py`.
      - **Please:**
        1. **Ring at −1.44 up to the stoop.** Keep the ring flat at −1.44 along Curry's south face to at least u 27.5
           (the stoop's east edge + 0.4), i.e. `uFlat` ≥ 27.5, then climb to 0 by `uZero` as now. Lane B does not mind how
           the climb east of the stoop is shaped.
        2. **Stoop 3 = 5 risers up**: floor −1.44, rise 0.16, nr 5, top **−0.64**, with the same rails.
        3. **Door at sill −0.64.** Lower the S door group (glazing u 24.3–26.5, frame, threshold) to sill −0.64, and the
           arcade bay in front of it (u 25.4 ± 1.75, v 0–3.0, between the railing ends) to a landing at −0.64.
           - Whether the rest of the arcade stays at 0.15 (the bay then needs side steps or rails) or drops with it is
             your call. The user only described the door chain.
           - Headroom: ARC_TOP 4.0 is unaffected.
        4. The door `out` point becomes the bay landing at y −0.64. Lane B's `in` becomes its inside landing at −0.64,
           W(25.4, 3.9) = (147.94, −0.64, 98.06), yaw 0.492 (r6.9).
      - Until this lands, lane B keeps the south door as a teleport door (r6.9 builds the inside stair behind it).
    - **FYI.** The Curry SW, WA, NW court and E doors stay teleport doors at their current thresholds in r6.8. Lane B's `in`
      points follow its floor.
