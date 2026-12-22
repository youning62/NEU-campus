# Ruggles Station: rules common to every zone (read this first)

Lead: ruggles-station lead (lane B). Target: the **pre-2025 normal layout** (Phase I finished Dec 2021, no Phase II works, no
2026 commuter-rail gates). Background: `structure.md` (levels, sources, photos), `plan.json` / `plan.png` (`trace.py`),
`gtfs_nodes.json` (MBTA survey points of every stair/escalator/elevator end, ±3 m).

## Shared files: specialists must NOT edit them (ask the lead at the top of your `<zone>-notes.md`)
- `assets/blender/interiors/ruggles-station/georef.py`: frame, levels (`G.Y`), GTFS nodes (`G.node`), plan records (`G.vert`, `G.area`), box helpers, low-res text `G.utext(..., res=2)`, door anchors.
- `research/interiors/ruggles-station/walktest.py`: the walk-test tool.
- `assets/blender/interiors/ruggles-station/materials.py`: the palette (20 materials, the whole budget).
- `assets/blender/interiors/ruggles-station/kit.py`: slabs, walls, rails, WALK_ fill (copied from ISEC's kit; `K.selftest()`).
- `assets/blender/interiors/ruggles-station.py`: the main generator / export script.
- `src/world/interiors/ruggles-station.js`: the runtime module (doors, LIVE flag).
- `src/world/interiors/_glb/ruggles-station.glb.js`, `assets/glb/interiors/ruggles-station.glb`, `assets/blender/interiors/ruggles-station.blend`.
- `research/interiors/ruggles-station/{structure.md,plan.json,trace.py,gtfs_*,uv.py,zone-*.md,review-*.md}`.

**Only the lead runs the shared export** (no `--out`). Specialists test with:
`python3 -I assets/blender/interiors/ruggles-station.py <zone> [other zones] --out=.agent/ruggles-<zone>`.
To see a scratch GLB in the game, use your own copy of the build in `.agent/ruggles-<zone>/` (see "Shots" below). Never
overwrite the shared GLB.

## Ownership
| zone | file | prefix | notes / outputs |
|---|---|---|---|
| Z1 shell | `zone_shell.py` | `SH_` | `research/interiors/ruggles-station/shell-*` |
| Z2 vertical circulation | `zone_circulation.py` | `VC_` | `circulation-*` |
| Z3 below the deck / platforms | `zone_below.py` | `BD_` | `below-*` |
| Z4 fit-out | `zone_fitout.py` | `FX_` | `fitout-*` |

Every object name starts with the zone prefix; helpers are `COL_<PFX>_*`, `WALK_<PFX>_*`, `STAIR_<PFX>_*`. Zone modules expose
`build(bk, G, M, K)` and run in the order shell → circulation → below → fitout. A zone may read (not modify) objects of
earlier zones by name but must not depend on them existing.

## Frame and levels
- Plan coordinates are lane A's (U, V): U along the tracks toward the NE, V across toward the SE (V = 0 = NW facade line).
  `G.W(U, V)` → world (x, z); x = east, z = south. Origin of the world 42.3398N 71.0892W.
- Yaw (shots and doors): 0 = N, 90 = W, 180 = S, 270 = E. Directions: +U (NE) = 318°, −U (SW) = 138°, +V (SE) = 228°,
  −V (NW) = 48°; along the vault toward Forsyth = 19°.
- Vault axis `G.Uc(V)` = 59.6 − 0.5533 (V − 5.7); half width `G.VH` = 7.35.

| key | game y | what |
|---|---|---|
| `C` | **4.6** | upper level floor top: main deck, busway landing, vault passage, bridge, SE extension, upper-busway kerb |
| `deck` | 0.8 | deck depth; soffit = 3.8 over the lower busway and the OL / CR cut |
| `F` | 0.0 | Forsyth lobby |
| `B` | 0.25 | lower busway berths (lane A's bus platforms); bus lanes 0.0 |
| `grade` | 0.0 | Forsyth St, Ruggles St, SE plaza (flat in the game) |
| `P` | **−4.45** | track platforms: at greenline's platform height (real −1.4, request #34). The engine ignores surfaces below 0 (#14): our own WALK_ over the platforms (Z3) + the runtime `belowGrade()` wrapper make them walkable. Use `G.Y('P')`, never a literal |
| `T` | −5.6 | top of rail (greenline) |
| `soffit_gl` | −0.9 | greenline's flat soffit over the covered tracks (in the way; #30) |
| `roof_soffit` / `vault_spring` / `vault_crest` | 7.8 / 9.0 / 15.6 | lane A today (real ~8.4 / 11.05 / 17.5; #33) |

Use `G.Y(...)` and `G.node(...)` for every height and position; never re-type numbers from these briefs. If a value
changes (for example P after #34), the lead changes georef and every zone follows.

## Collision / walk rules (runtime `src/world/interiors/glb.js`)
- `WALK_*`: invisible slab; its **top face** becomes a walkable at its top y. Use `K.walk_fill` for polygons (strips with
  0.03 m overlap). Every walkable floor needs one: the C decks, the Forsyth lobby, landings, the OL hall floor where it is not
  greenline's.
- `STAIR_*`: invisible ramp rising along local +X from bbox min y to max y. Use `G.useg_dir(name, None, bottom_uv, top_uv,
  width, y_bottom, y_top)`. One per straight flight; landings are `WALK_`. Ramp ends must meet the walkables within 0.05 m.
- `COL_*`: invisible oriented-box obstacle. Use `G.useg` / `K.col_along` / `K.wall_along(col=True)`, never prisms. Every
  edge a player could fall from (deck edges, well edges, stair sides) gets a rail or COL_ 1.1 m high. Collider boxes must not
  cover a stair or doorway path.
- Helpers carry no material.
- Visible geometry: flat colours from `M` only, no textures, no UVs needed. Visible and helper geometry must be separate objects.

## Lane-A geometry in the way (requests #30–#34) and what to do until it is fixed
Build to the correct heights anyway. Record every visual clash in your notes with a shot. Do not edit lane-A or greenline files.
- **#30 / #31: solid station boxes.** Lane A's concourse enclosure (U 1.5..68.1, V 13..48), SE extension and NW wing are
  closed colliders from y 0 to 7.8 / 9 / 8.5, with glazing from y 0. Today the player cannot enter them in the game, and
  `--only=...,ruggles-station` does NOT drop lane A (its module `b/columbus/ruggles-station.js` has the same name).
  For in-game shots without lane A, use `--only=ground,greenline`: interiors are never stubbed, so ours still loads (shell Q5). So **walk
  tests use `walktest.py` on your exported .blend** (see below), not the game, until lane A opens them.
- **#30 greenline soffit −0.9** covers the OL / CR stair wells and hides the OL hall ceiling. Build through it. Note the clash.
- **#33 roofs / vault too low.** The vault springs 4.4 m above C instead of 6.45. Keep every interior object under lane A's
  current soffit (7.8 on the main deck; vault band: below 9.0). Objects that are really higher (the hanging sculpture)
  are scaled into the available height and noted.
- **#34 cut too deep.** C→P is 9.05 m in the game (6.1 real). Z2 owns the consequence (longer runs, same 0.17 m risers).
- **#32 NE block / upper busway.** Not ours. The upper-busway road surface is lane A's (exterior); we only build the
  concourse doors and kerb strip at the main-deck NW face.

## Shots, compares and the walk test
- Build: `node tools/build.mjs --out=.agent/ruggles-<zone>/dist --only=ground,buildings,greenline,region:columbus,ruggles-station`.
- Shot: `node tools/shot.mjs .agent/ruggles-<zone>/x.png "x,y,z,yawDeg,pitchDeg" 14 960 540 --dir=.agent/ruggles-<zone>/dist`.
  Camera y is FEET height (eye +1.7); above 3 m it switches to fly mode, which is fine for C-level shots (y 4.6).
  Interior-only shots may add `--q=noglb`.
- Photo compares: side-by-side PNGs under `research/raw/interiors/ruggles-station/compare/` (not committed). Commit
  only compares whose reference is openly licensed: all the Commons photos in `structure.md` §6 are, so name each with
  its licence and author in your notes.
- **Walk test** (lead-owned tool, no game build needed):
  `python3 -I research/interiors/ruggles-station/walktest.py .agent/ruggles-<zone>/ruggles-station.blend research/interiors/ruggles-station/<zone>-routes.json`
  It replays the game's walk physics (radius 0.35, step-up 0.55, snap 0.25) over the WALK_/STAIR_/COL_ helpers in the .blend,
  plus synthetic surroundings: ground 0, the track cut at T, greenline platforms at P, lane A bus platforms at B.
  Write your routes and guards in `<zone>-routes.json` (format in the script docstring; waypoints in (U, V)). Build the
  scratch .blend with the zones your routes need, for example `shell circulation`. Paste the SUMMARY in your notes.
  The lead repeats every zone's routes on the shared export, and then tests the LIVE doors in the game once lane A has opened the colliders.
- **Shots of a scratch GLB in the game**: copy the pattern of `.agent/ruggles-fitout/build-fx.mjs` (Z4), which points the stub
  module at your scratch GLB in your own dist. Never edit the shared runtime module for this.
- No NEW page errors. Known: "[campusSouth] ISEC/EXP ... reading 'p'" and "[module campusNorth]" (request #12).

## Budgets (whole interior: ≤150k visible tris, ≤20 materials (the palette), GLB < 3 MB)
| zone | tris | notes |
|---|---|---|
| Z1 shell | 45k | big flat slabs; columns 8–12 sided |
| Z2 circulation | 40k | stairs as stepped prisms (one object per flight); escalator balustrades simplified |
| Z3 below | 30k | grille ceiling as a flat dark slab with light strips, no mesh holes |
| Z4 fit-out | 35k | instanced repeats (gates, benches, FVMs) as linked duplicates |

## Workflow
1. Read `structure.md` §1–§3 and §6, your zone brief and this file.
2. Write questions to the lead at the TOP of `research/interiors/ruggles-station/<zone>-notes.md` (the lead polls it).
3. Build in scratch; shots and compares.
4. When done, put **READY FOR REVIEW** on the first line of your notes file, with:
   - tris and materials (from `[stats]`);
   - your shot list;
   - the known clashes.
5. The lead answers in `review-<zone>.md`: ACCEPT, or a numbered fix list.
