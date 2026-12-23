# r6.7 lead review (2026-12-23)

**Inputs:**
- `r6.7-notes.md` (Curry);
- `../ell-hall/r6.7-tunnel-notes.md` (Ell);
- task list `r6.7-brief.md` (Option B: `V_ENT` 51.95, `V_P` 63.05; accepted by the coordinator).

**Verdict:** Curry and Ell are both **ACCEPTED**, with no model fixes.
- The in-game result is **12/17**. Three failures are the #44 set, as before. The other two are the CROSS-SEAM routes, which now stop on **lane A's party wall**, the "grey wall" the user wants removed (#46(b)).
- Lane B cannot fix those two; lane A must. `requests.md` #46(b) now cites the exact lane A lines.

## 1. Checks (re-run by the lead on the shared files)

| check | result |
|---|---|
| GLB md5 | Curry `51c5c796…`, Ell `73cab026…` (both as reported) |
| `walktest_r5.py` (Curry, shared `.blend`) | **95 / 95** |
| `walktest_r3_int.py` / `walktest_tg.py` (Ell, shared) | **68 / 68** / **37 / 37** |
| `build.mjs --out=.agent/lead-r67/dist67` + `walk_game_r3_int.mjs` (both r6.7 GLBs) | **12 / 17**. SEAM PROBE **CLEAN** (u 3.4 / 4.35 / 5.2, v 61.55–66.55, floor 0.150). Failures:<br>• #44 ×3, unchanged;<br>• CROSS-SEAM forward, blocked at world (104.55, 60.98) = Curry **(4.67, 57.08)**;<br>• CROSS-SEAM reverse, blocked at (105.81, 59.45) = Curry **(6.51, 57.84)**. |
| Curry tris / materials | 50,045 / 21 |
| Ell tris / materials | 26,561 / 20 |
| Max v (Curry) | 63.05 (= V_P) |
| Colliders | none in the portal opening, the lobby↔corridor band or the M1 area |

**The two CROSS-SEAM blocks.**
- I traced both to lane A `src/world/b/core/curry-student-center.js`, read-only in the `test/merge-a-b` tree:
  - **line 48**: the main-block polyline's last segment `[143.1, 39.2] → W(4.8, vN(4.8))`, along v ≈ 57.42, y YB −3.0 … 17.3;
  - **line 61**: the E1 / party edge `wall([W(2.3, 49), [102.3, 61.8], W(4.8, vN(4.8))], YB, 10.0)`.
- Both lie inside the #46(b) box. In r6.6 no route crossed v 57.42 (the vestibule was north of it), so these blocks are new but expected.
- Lane A's render of the same wall (grey brick, v 57.41–57.83) is what the user saw in g1, and as the right wall in g2.
- Because the colliders go down to y −3.0, they also block after the r6.8 datum change. That is noted in #46(b).

## 2. Review

**Curry.** Every r6.7-brief §3 item is done.
- **C1 audit.** No absolute v is left in `build_entry` apart from `VLIN`, which is intentional.
- **C2: liner, backdrop, filler wall, floors, ceilings.** Two fascias, one more than the brief asked; the extra one closes the plenum (accepted, L).
- **C3.** `WL_e1` now has the door gap 52.92–56.22.
- **C4: M1 / M2 as specified, M3 not built.**
  - The top-down `r67cmp_topdown_entry_market.jpg` shows the intended layout: doors on the corridor west wall, no grey wall, no Pickup cube, the M counter inside the market's north-west corner, and the market +1.8 m south over u 11.8–16.35.
  - **Deviation accepted:** the east gondola row stays put, because its wall stays at 43.36.
- **C5.** `walktest_r5` now imports `V_ENT` / `V_P`.
- **Compares.** The "+ #46 preview" (scratch clipping tool `.agent/curry-r67/shot_eye46.mjs`) is a good way to show the user the intended result before lane A acts.
  - g3 after + preview at (8.0, 54.6) reads as the user described: ATM corridor ahead, info desk on the left, no cube.

**Ell.** E1–E2 done.
- The tunnel is complete over the new 5.45 m. Walls, floor, ceiling and walkable start at the same VP offsets as before. There are new guards and a zigzag route through the segment.
- `STORE_OPEN` followed VP, as the r6.7 brief said (to 66.45–68.45). The user has since confirmed it is the bookstore **side door** opposite the steel-stair window. **r6.8 E4 returns it to the absolute 71.90–73.90.** That is not a fix to r6.7.
- Ell ran its in-game test with the r6.6 Curry GLB. My re-run above uses both final GLBs, so nothing is outstanding.

## 3. Requests

`requests.md` #46(b) is amended:
- it states that lane A's party wall is the user's "grey wall";
- it cites `curry-student-center.js` line 48 and line 61 (render v 57.41–57.83; colliders y −3.0 … 17.3 / 10.0);
- it asks to cut both colliders for u 2.3–11.7;
- it records the two blocked CROSS-SEAM points.

#46(a), the door move, also needs line 61's first segment (the E1 west face) opened at v 52.92–56.22.

## 4. Commit list (r6.7)

- **Curry:**
  - `assets/blender/interiors/curry-student-center/zone_l1.py`
  - `assets/blender/interiors/curry-student-center.blend`
  - `assets/glb/interiors/curry-student-center.glb`
  - `src/world/interiors/_glb/curry-student-center.glb.js`
  - `src/world/interiors/curry-student-center.js`
  - `research/interiors/curry-student-center/tools/walktest_r5.py`
  - `research/interiors/curry-student-center/r6.7-notes.md`
- **Ell:**
  - `assets/blender/interiors/ell-hall/zone_tunnel.py`
  - `assets/blender/interiors/ell-hall.blend`
  - `assets/glb/interiors/ell-hall.glb`
  - `src/world/interiors/_glb/ell-hall.glb.js`
  - `src/world/interiors/ell-hall.js`
  - `research/interiors/ell-hall/plan.json`
  - `research/interiors/ell-hall/tools/{walktest_r3_int.py, walktest_tg.py, routes_r3_int.py, walk_game_r3_int.mjs}`
  - `research/interiors/ell-hall/r6.7-tunnel-notes.md`
- **Lead:**
  - `research/interiors/curry-student-center/r6.7-brief.md`
  - `research/interiors/curry-student-center/review-r6.7.md`
  - `research/interiors/curry-student-center/r6.8-brief.md`, which now has §9 with the user's Q1/Q3 answers
  - `research/interiors/requests.md` (#46 + its §(b) amendment)
- **Never commit:**
  - `l2_quad.py`, `l2_shell.py`, `l2-notes.md`;
  - `*.blend1`;
  - `.agent/**` (including the r6.8 trial scratch);
  - `research/raw/**`.

The **in-game expectation from now on is 12/17** until lane A does #44 and #46(b). The 5 failures must remain exactly these.
