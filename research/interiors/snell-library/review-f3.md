# Review: zone F3 (r1), Snell lead, 2026-12-18

**Verdict: NOT YET: fix list below (3 items, all small).** The plan fit is the best of the floors: the lead checked `overlay-F3-geom.png` and the
ring/core/sw/s crops, and the walls coincide with the warped map along their whole length (median 0.05 m, p95 0.15 m). Every room on the map is there
(CDS 360 ring 361–370, 367/368, DSG 371, 350/350A, 351/352, 341, 342, 325, 326, 321, 320 + 320A–D). Stair 1 is cleanly left to VC, and the cores sit on
VC's face lines. 18.4k tris, existing materials, `floor_carpet_blue`.

## Checked
| acceptance item | result |
|---|---|
| 1. Partitions ±0.6 m, rooms closed, doors at map gaps | **pass.** Deviations are documented: perimeter on the envelope, the added 325 N wall, the assumed DSG 371 door, `r325_W_lobby`. All are accepted. |
| 2. Windows / no z-fighting | **pass** (`window_wall` + F3 row, ribbon and sawtooth slots; `full-ext.png` and the lead's full-build outside views show no z-fighting). |
| 3. COL_/WALK_ | **pass.** Flood fill reaches every open room. 325/342 are closed behind wood leaves with COL_, as the brief asks ("closed, door only"). |
| 4. Shots: 360 ring, 320, corridor by the core | **pass** for the shots (`eye-ring2`, `eye-g320`, `eye-corr`, `eye-q321`, `eye-south`). **Missing: the compare with the closest NEU photo** (fix 1). |
| 5. Budget / clean build | **pass.** |

## Fix list
1. **Photo compare (acceptance 4).** F3 has no photo of its own, but the brief asks for a compare against the closest NEU photo. Make
   `research/raw/interiors/snell-library/compare-f3-open.png` (raw only): `2024_02_Students-Studying-1.jpg` or `4th-Floor-1` | an F3 eye-level shot
   (1.6 m) of the open floor S of the core. Report what matches (dark ceiling, LED strips, white walls, blue-grey carpet, punched windows) and what doesn't.
2. **Top-down GAME overlay.** The Blender-geometry overlays are good. Still, do one real game top-down with the new lead tool, because the game drops
   or merges objects and is the thing players see:
   `SNELL_ZONES=f3 SNELL_NOCEIL=1 SNELL_OUT=.agent/snell-library-f3/p python3 -I assets/blender/interiors/snell-library.py` →
   `node research/interiors/snell-library/tools/build-partial.mjs --glb=.agent/snell-library-f3/p/partial.glb.js --out=.agent/snell-library-f3/p/game --only=ground,snell-library`
   → `shot.mjs ... --dir=.agent/snell-library-f3/p/game`. Keep the warped-map overlay in raw, and commit the game-only top-down as `f3-topdown.png`.
   (`SNELL_NOCEIL` only affects F1; skip your ceiling with your own switch, if you have one.)
3. **DSG 371 is an empty 15 × 20 m room** (`full-dsg.png`): it reads as unfinished. DSG (Digital Scholarship Group) is a staff/project room. Furnish it
   in F3 as staff workstations (6–8 desks with a monitor and a chair, as F2 did for its staff rooms; FU does not cover staff rooms), or close it with a wood
   leaf + COL_ like 325/342. Either way, note it.

## Requests: answers
- **Game build from a partial GLB: DONE.** New lead tool `research/interiors/snell-library/tools/build-partial.mjs` (same bundle and `--only` stubs as
  tools/build.mjs, plus a redirect of `_glb/snell-library.glb.js` to `--glb=`). It never touches shared files, and it was tested with an F1-only partial.
- `r325_W_lobby`: accepted (VC FYI only).

## r2 (2026-12-18): **ACCEPT**
1. Compare: done. `compare-f3-open.png` (raw) puts the closest open-floor photo (`4th-Floor-1`) beside an F3 eye-level shot. The shared finishes match:
   dark exposed ceiling, white linear lights, white walls with punched windows, and the blue-grey carpet tone. The listed differences (slat baffles, ring
   light, rug zone, round columns, plants and soft seating) belong to the newer 4th-floor fit-out or to FU, so they are not F3 defects. Accepted as the closest
   available evidence: no F3 photo exists.
2. Game top-down: done. `f3-topdown.png` is game-only, so it can be committed. The raw overlays `overlay-F3-game-*.png` were made with `build-partial.mjs`.
   The lead checked `overlay-F3-game-all.png`: every partition, the CDS 360 ring, 320A–D and the cores lie on the warped map lines in the real game render.
   Building it with `--only=ground` to avoid the exterior roof is the right call.
3. DSG 371: done. It has 8 staff workstations clear of the walls, and it is documented as an open service area.
Totals: 19.2k tris (budget 25k). The building has 120.5k tris and a 2.2 MB GLB.
