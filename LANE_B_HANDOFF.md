# Lane B (interiors): handoff to the next agent

Written by lane A (main session) on 2026-12-19 from the state of `origin/lane-b/interiors`
(last commit e05ac3c, "laneB: marino-center final export + accept; Snell marked ready", 73 commits ahead of main).
The branch's own `research/interiors/progress.md`, `STATUS.md` (## Lane B) and `research/interiors/requests.md`
are the detailed sources. This file is a summary plus the rules.

## Progress per building

| Building | Interior status | Notes |
|---|---|---|
| Snell Library (`snell-library`) | **ACCEPTED, ready to merge** | F1 (lobby, Hub, Event Space 160, wings, Equator café, wider side passage, open stair 1 with glass sides), F2–F4, Lower Level, stair 1 F1–F4 + elevators, furniture. |
| Ell Hall (`ell-hall`) | **ACCEPTED (r2), ready to merge** | Lobby, Blackman foyer, corridors, 2 stair cores, 3 entrance doors. |
| ISEC (`isec`) | **ACCEPTED, ready to merge** | Ground-floor atrium + level 2. |
| EXP (`exp`) | **ACCEPTED, ready to merge** | Ground floor + F2 commons. |
| Marino Center (`marino-center`) | **ACCEPTED, ready to merge** | Atrium, stairs, track, strength room only (user's scope). Open, needs site photos: F1→F2 stair shape, track door, gym wall openings, turnstiles/desk. |
| Curry Student Center (`curry-student-center`) | **REOPENED, round 4 in progress, do NOT merge** | The user's feedback is that the floor stacking was wrong. Ground floor = afterHOURS, food court, dining. One storey up (NEU "First Floor") = Indoor Quad upper floor with seating, glass-railed gallery, West Addition mezzanine, Gallery 360 = the indoor route to Ell Hall. Then the upper floors. r4 zone state: shell, foodcourt, addition, circulation ACCEPTED; quad r4 has a FIX LIST (4); elllink (Gallery 360) r4 has a FIX LIST (3); atrium r4 is ready for review. Main stair: the 180° two-flight stair is still NOT FOUND in sources (see `stair-research.md`). |
| Next in the queue (not started) | — | Ruggles concourse, Cabot Center. Matthews Arena is deferred: there is no exterior module yet. |

### Lane-A requests open (`research/interiors/requests.md`)
#4 the exterior shell casts no shadow into interiors; #10 Curry brick seams; #11 duplicate King Husky in the Ell lobby;
#12 full-build errors in campusSouth/campusNorth; #13 Curry WA glass opaque (FYI); #15 terrain inside the Snell stair-1 shaft;
#18 Curry/Blackman/Ell party-wall openings for the Gallery 360 route, plus r4.1 (d)–(g); #19 EXP door positions;
#21 Marino entrance reveal, clerestory and Forsyth St door.
Lane A handles these on main. Do not fix them yourself in lane-A files.

## Rules (must follow)

1. **Branch:** work only on `lane-b/interiors`. Never push to `main`. Rebase on `origin/main` regularly. Lane A merges accepted buildings into main.
2. **Do not touch lane-A files.** That means everything outside your interior paths, in particular:
   `src/world/**` except `src/world/interiors/**`, `src/main.js`, `src/core/**`, `tools/**`,
   `assets/blender/<region>/**` and `assets/glb/<region>/**` (exteriors), `research/dispatch/**`,
   `research/buildings/**`, `research/regions/**`, `research/streets/**`, `research/perf/**`, `research/render/**`, and this file.
   If you need something changed there, append a numbered request to `research/interiors/requests.md`.
3. **Your files:** `src/world/interiors/**`, `src/ui/doors.js` / `src/ui/laneB.js`, `assets/blender/interiors/**`,
   `assets/glb/interiors/**`, `research/interiors/**`, and the `## Lane B` section of `STATUS.md`.
4. **No Google imagery or APIs** of any kind (Street View, Maps, Earth, Geocoding).
5. **Never write secrets or tokens** into files, commits or messages. Mapillary auth is injected by the network proxy; do not add auth headers.
6. **Reference images are not committed.** Floor plans, NEU photos, Northeastern Global News photos, YouVisit panoramas and Esri imagery
   stay under git-ignored paths (`research/raw/`, `.agent/`). Only openly licensed images may be committed, with a line in `research/ATTRIBUTION.md`.
7. **No invented signage text**: signage text must be readable in a photo. Murals and artwork may only be a stylised impression.
8. **Private info:** do not put the user's name or email in commits, files or requests to outside services.
9. **No model identifiers** in commit messages, code or docs.
10. `node tools/build.mjs` must succeed with no runtime errors before every push. Push often, and push immediately when quota or context runs low.
11. Before you stop, update `research/interiors/progress.md` with a "next step" per building.
