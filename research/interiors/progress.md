# Lane B progress

Coordinator: lane-B Claude Code session (branch `lane-b/interiors`).

| slug | lead | status | next step |
|---|---|---|---|
| snell-library | Snell lead | **ACCEPTED**: F1 (lobby, Hub, Event Space 160, wings), F2, F3, F4, stair 1 F1-F4 + elevators, furniture F2-F4; 121k tris, GLB 2.2 MB; coordinator integration check OK (`integration-*.png`) | ready for lane A merge; next round: Lower Level |
| curry-student-center | Curry lead | **REOPENED 2026-12-19** (user: stacking wrong; r1 = single entrance level 0.15/1.05 + pit) | stacking study from venue packets → 1st floor (afterHOURS, food, dining) + 2nd floor (seating, indoor link to Ell Hall) + upper floors → zone briefs → specialists |
| snell-library (Lower Level + F1 fixes) | Snell LL lead (round 2) | LL georef rms 0.67 m (schematic map limit); 3 specialists running (ll_shell, ll_stacks, ll_vc); F1 user fixes (café, side corridor, open stair) assigned | reviews → full export → F1-F4 regression; lane A #14 |
| isec | ISEC lead (round 2) | plan fitted (official ISEC-Atrium_Layouts.pdf, column RMS 0.10 m; west hall/aud. 102 inferred); 4 specialists running (shell, atrium, circulation, furniture) | reviews → full export → door integration; lane A #16-#18 |
| exp | EXP lead (round 2) | no official plan reachable → documented inference; 4 specialists running (shell, robotics, stairs, commons); bostonplans/eventspaces now allowed for a re-fit | reviews → full export; lane A #15 |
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
