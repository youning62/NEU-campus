# Lane B progress

Coordinator: lane-B Claude Code session (branch `lane-b/interiors`).

| slug | lead | status | next step |
|---|---|---|---|
| snell-library | Snell lead | **ACCEPTED**: F1 (lobby, Hub, Event Space 160, wings), F2, F3, F4, stair 1 F1-F4 + elevators, furniture F2-F4; 121k tris, GLB 2.2 MB; coordinator integration check OK (`integration-*.png`) | ready for lane A merge; next round: Lower Level |
| curry-student-center | Curry lead r4 | REOPENED: stair-research.md (user 2nd floor = NEU First floor, Gallery 360 route to Ell; 180° stair NOT FOUND yet); r4 lead re-planning with the user's 360° panoramas | stacking r4 → briefs → specialists |
| snell-library (Lower Level + F1 fixes) | Snell lead | LL ACCEPTED (ll_shell, ll_stacks, ll_vc); F1 café (Equator Coffees) + wider side passage DONE; stair: user says open, 2022 photos show glass → stair-fix agent checking with the user's 360° panoramas | stair fix → regression → ready |
| isec | ISEC lead (round 2) | **ACCEPTED** (shell, atrium r2, circulation r2, furniture; official ISEC-Atrium layout + BCDC L1/L2, RMS 0.10 m; GLB 2.1 MB; coordinator door check OK at 3 doors) | lane A #16-#18 |
| exp | EXP lead (round 2) | **ACCEPTED** (shell, robotics, stairs, commons; official BPDA PNF L1/L2, rms 0.53/0.44 m; GLB 2.7 MB; coordinator door check OK; exterior glass opaque from outside = #15) | lane A #15, #19 |
| marino-center | Marino lead (round 2, wave 2) | **ACCEPTED 2026-12-19**: zones shell, stairs, gym (track), fitness (strength) all ACCEPT; 43.9k tris, 20 materials, GLB 1.00 MB; doors main (Huntington side) + Forsyth St; plan from Marino EAP diagrams, ±1–2 m. Only track/atrium stair/strength room are modelled, per user. Open, needs site photos: F1→F2 stair shape, track door, gym wall openings, turnstiles/desk | done (lane-A request #21) |
| ell-hall | Ell lead | **ACCEPTED (r2)**: lobby, Blackman foyer, corridors + 2 stair cores, materials/fixtures; 3 entrance doors; coordinator integration check OK (`research/interiors/ell-hall/integration-*.png`) | ready for lane A merge; open lane-A requests #4 (exterior shadows) and #11 (duplicate husky) |

## Run log
- 2026-12-18 run 1: restored the lane-B mechanics on the branch (`src/ui/*`, `src/world/interiors/{registry,kit}.js`,
  hook in `src/main.js`) and kept only the three assigned interiors (ISEC/EXP/Ruggles/Cabot/Marino stay in history at
  56a6039 until the three are accepted). Build OK, no runtime errors. Blender available headless via `pip install bpy` (5.3).
  **Blocked:** this cloud session's network did not allow library.northeastern.edu, www.northeastern.edu,
  commons.wikimedia.org, upload.wikimedia.org, graph.mapillary.com, so no official plans or photos yet.
- 2026-12-18 run 1 (cont.): per the user, the old procedural interiors (snell-library, curry-student-center, ell-hall, kit.js)
  were deleted — their placement was wrong. Kept: door mechanic (`src/ui/doors.js`), registry, UI. New pipeline:
  Blender via `research/interiors/tools/bkit.py` (world coords) → `assets/glb/interiors/<slug>.glb` →
  `research/interiors/tools/glb2js.py` → `src/world/interiors/_glb/<slug>.glb.js` → `src/world/interiors/glb.js`
  (`loadInteriorGLB`, merges per material, COL_/WALK_/STAIR_ helpers). Verified with a test cube at a known world position.
  Network: personal environment "NEU-campus" now allows NEU, Wikimedia, Mapillary hosts.
- 2026-12-18 run 1 (cont.): team restructured per the user. Each building lead = research (plans, photos, georef,
  brief) + review; specialist modelling sub-agents per floor/zone (shell per floor, vertical circulation, furniture/
  food court, materials/lighting/signage). Layout: `assets/blender/interiors/<slug>/{georef,materials,zone_*}.py`,
  composed by `assets/blender/interiors/<slug>.py`. Snell scope widened to all public floors.
- 2026-12-18 run 2: container restart interrupted the first leads; their work (plans, georef, F1/shell/lobby, zone briefs)
  was committed (r1). Leads cannot spawn agents, so the coordinator spawns specialists from the zone briefs. Branch merged
  with origin/main (main now has a .glb binary loader). Host bpb-us-e1.wpmucdn.com allowed (NEU venue packets).
- 2026-12-18: **Ell Hall ACCEPTED** (all 4 zones). Snell F2/F3/VC/FU r1 delivered, awaiting lead review. Curry 6 specialists running.
- 2026-12-18: **Snell Library ACCEPTED** (6 zones). Curry: atrium, circulation, shell accepted; quad/addition fixes, foodcourt in progress.
- 2026-12-18: **Curry Student Center ACCEPTED** (6 zones). Integration: 5 doors, main + south entrances checked against the exterior; main-door arrival yaw turned to face the entry stair. All three lane-B buildings ready for lane A.
- 2026-12-19: **Round 2 started** (user go-ahead). Wave 1: Snell Lower Level, ISEC atrium, EXP lobby. Wave 2 after that: Ruggles concourse, Cabot Center, Marino Center. Matthews Arena: no exterior module yet (lane A queue, matthews-arena-site), so deferred. Lead method: research/interiors/LEAD_GUIDE.md.
- 2026-12-19: **Curry reopened** on user feedback: street entrance → 1st floor (afterHOURS, food, dining); stairs to 2nd floor (tables/chairs, indoor route to Ell Hall); several floors above. Previous ACCEPT withdrawn.
- 2026-12-19: **Snell F1 reopened** on user feedback: café on the right of the entry gates (blank area in r3), the passage outside the gates on the right to the side door is wider in reality, and the main stair is open (no stairwell enclosure). Assigned to the Snell LL lead (zone-f1-fix.md).
- 2026-12-19: ISEC and EXP ACCEPTED. User supplied 12 YouVisit 360° panoramas (private repo youning62/NEU-campus-reference-360; copies in research/raw/interiors/*/yv360, never committed). Container restart ended all agents; new Curry r4 lead and Snell stair-fix agent started.

- 2026-12-20: **Curry r4.2 ACCEPTED** (7 zones; lead walk test 25/25 on the exported .blend; coordinator door shots OK). Open: lane-A #20 (party-wall openings, brick inside the U-stair well, window sills), Ell-side Gallery 360 leg (Ell corridor_w south leg + opening at Ell v 20.9), NOT FOUND items in stacking.md §7. **Snell reopened (r3)** on user feedback: open stair with waist-high glass on every floor, wider flights/well/elevator lobby, entrance lobby per photo, curved yellow help desk.
