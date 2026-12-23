# Review r6.8 (Curry C0–C3 + Ell E1–E7), Curry↔Ell seam lead, 2026-12-23

**Verdict: ACCEPT, both halves.**
- One lead fix applied: the `sunken.js` seam guard (§2).
- No rework requested.

Inputs:
- `curry-student-center/r6.8-notes.md`, `ell-hall/r6.8-notes.md`, `r6.8-brief.md` §4.
- My own re-runs, all with `SHOT_SLOTS=1` (slot0):
  - lane-b working tree, dist `.agent/lead-r68/dist`;
  - merged tree, dist `.agent/lead-r68/dist_tt` = `git archive test/merge-a-b` + the lane B r6.8 `src/world/interiors/**` and `assets/glb/interiors/**`. This is what the user will play.
- GLB md5s checked against the notes: Curry `48291a74…`, Ell `ccf2a738…`.

## 1. Against the brief

| item | result |
|---|---|
| C0 `sunken.js` | As specified: own-first inside own surfaces, engine outside, chained per key. Ell's gap finding is handled in §2. |
| C1 DY −2.29 at export; runtime L1 / WA_RIM / door `in` | OK. Canopy `in` (106.29, −2.14, 62.90) is kept. All 6 door `in` heights match `heightAt` in both trees. |
| C2 bookstore main entrance + L foyer | OK. +816 tris; nothing at u < 6.15 north of V_P. The east leaf opening into the foyer is an L choice (photo 27, right edge). Accepted. |
| C3 | `walktest_r5` 102/102; 50,861 tris; 21 materials. Probes under `WALK_ns_mid` / `WALK_gs_landing` with feet on L1 read −2.14 (re-run by me in both trees). |
| E1 levels (translate tunnel + Ground once; stairs built on YB) | OK. The assert on nothing spanning above 2.80 is a good guard. |
| E3 stairs | Stair 1 12+12 and STAIR 2 10+14 built as in brief §4 E3a/E3b. Gate passed: analytic and ray-cast both give min 2.144. The deviations listed in the notes (north wall at v 9.75 instead of 9.80, U31 elevator now ahead-right, `ELEV_DOOR_N` ~2 m off, lit pane) are accepted. |
| E4 STORE_OPEN absolute 71.90–73.90 | OK. The old r6.7 opening is wall, guarded. |
| E5 | OK. Thresholds are flush; nothing inside. |
| E6 | The #44 teleport is removed. Tunnel ↔ Ell Ground passes on foot in both trees. |
| E7 | `walktest_r3_int` 82/82, `walktest_tg` 40/40, 27,941 tris, 20 materials. |

## 2. Lead fix: `sunken.js` seam guard (Ell's robustness finding)

**Problem**
- `player.js` asks `heightAt(x, z, y + 0.55)`.
- The engine starts from `best = 0` and never applies `maxY` to that 0. In the merged tree its lane A pits also ignore `maxY`.
- So at any point outside all of our own helpers (a sliver between two helpers, or a spot covered only by a landing above `maxY`), the engine returns 0, which lies above `maxY`, and the player is thrown up 2.14 m.
- Ell avoided this with 0.06 m overlaps. Curry relied on luck.

**Fix (lead, `src/world/interiors/sunken.js`)**
- If we have no own answer and the engine value is above `maxY`, return the highest own surface ≤ `maxY` found on rings of 0.1–0.4 m (12 directions; the nearest ring with a floor decides). Otherwise behave as before.
- A real engine surface can never exceed `maxY`, so this triggers only on the implicit 0 or a pit pop.
- It is limited to the bounding box of our own surfaces + 0.4 m.
- It adds `sunk.nearOwn()` for probes.
- Nothing changes away from our floors, and chaining still works: an inner wrapper that resolves the pop hands back a value ≤ `maxY`.

**Gap scan of both GLBs** (new scratch tool `.../scratchpad/r68rev/gapscan.py`: 0.05 m grid, convex hulls of `WALK_` / `STAIR_`, slivers ≤ 0.5 m between sunken helpers, not inside a `COL_` box):
- Curry: 83 cells in 9 clusters.
- Ell: 30 cells in 14 clusters.
- Most clusters are at Curry's outer re-entrant corners (lane A owns those walls) or along Ell half walls.
- In-game probe at every cluster, with feet on the floor, the maximum `heightAt` within ±0.3 m (`.agent/lead-r68/gapprobe.mjs`):
  - **no pop at any reachable cluster** in either tree;
  - 2 points read 0 or −1.44: outside Curry's WA face and outside Ell's east face. Both are beyond our walls, more than 0.4 m from any floor.
- No helper-level fix is needed in Curry. Optional (not required): mirror the guard in the offline replicas of `walktest_r5` / `walktest_r3_int` / `walktest_tg`. They remain stricter without it, which is fine.

**Re-runs after the fix (same numbers as the specialists')**

| test | lane-b tree | merged tree (user) |
|---|---|---|
| `walk_game_r3_int.mjs` | **21/22**; SEAM PROBE CLEAN −2.14 | **19/22**; SEAM PROBE CLEAN −2.14 |
| Curry `probe68.mjs` | 7/7 routes, all probes, 6/6 doors | 5/7 routes (2 × lobby north), probes OK, 6/6 doors |

- The 1 failure in both trees is `r2 N2 → foyer C` at (90.79, 1.76, −1.83): lane A #44(c), the duplicate husky. It has failed since r6.2.
- The merged-only failures are the 2 CROSS-SEAM routes and the 2 Curry "canopy → lobby north / bookstore" routes. All four are blocked at (104.53, 60.98), (105.83, 59.47) and (105.73, 60.32), which is lane A's party edge.

## 3. Why CROSS-SEAM passes in the lane-b tree (coordinator's question)

The two trees contain different **lane A** code, not different lane B code:
- In the lane-b branch, `src/world/b/core/curry-student-center.js` is the old lane A module (last touched by 62174e4): `K.mass(MAIN, { y0: 0 … })`, with no YB −3 party-edge colliders.
- `test/merge-a-b` has lane A's newer module (b78737a, the Blender rebuild with `PIT`), with l.48 and l.61 `wall(…, YB −3)` across the lobby.

So the brief's expectation is right for what the user plays. In the merged tree the canopy door → lobby north half / bookstore / portal is blocked by lane A's party wall, which also still renders as the grey wall the user asked to remove (g1). This needs lane A's #46(b) / #47(b). Nothing in lane B can fix it.

## 4. What the user will see after merging r6.8 into the test build (merged tree)

Works (my in-game runs):
- Enter at the canopy at −2.14, level with lane A's sunken forecourt (steps outside).
- Inside: info desk → ATM corridor → food court, Starbucks platform stairs, WA rims, the green stair landing.
- From the tunnel side: tunnel ↔ Ell Ground **on foot** (no teleport any more), Ell Stair 1 and STAIR 2 up to the lobby and gallery, and back down.
- Through the CSC portal: the tunnel and Curry floors are level. The bookstore main entrance is open, and the side door faces the west window.

Still lane A's (known, requested):
- The grey party wall in the entry lobby still stands and blocks the lobby's north half (bookstore, portal) from the canopy side: #46(b), #47(b).
- The tunnel's west windows and doors look onto lane A's solid plinth: #47(d).
- The Starbucks door chain: #47(e), on hold for Q1b.
- The duplicate husky in the Ell lobby: #44(c).

Lane A's l.48 line runs along the whole Curry north party wall (v ≈ 57.42). That cuts the lobby's north half (bookstore, CSC portal) off from all of Curry south of it. Until #46(b) lands, the user reaches the bookstore and the tunnel only from the Ell side: enter Ell Hall, take Stair 1 down to Ground, then walk through the tunnel to the portal. Recommendation: tell the user this, and push lane A on #46(b) first.

## 5. Commit list (coordinator)

One commit, lane B r6.8. Add exactly these:
- `src/world/interiors/sunken.js` (new; includes the lead's seam guard), `src/world/interiors/curry-student-center.js`, `src/world/interiors/ell-hall.js`
- `src/world/interiors/_glb/curry-student-center.glb.js`, `src/world/interiors/_glb/ell-hall.glb.js`
- `assets/glb/interiors/curry-student-center.glb`, `assets/glb/interiors/ell-hall.glb`
- `assets/blender/interiors/curry-student-center.py`, `assets/blender/interiors/curry-student-center.blend`, `assets/blender/interiors/curry-student-center/zone_l1.py`
- `assets/blender/interiors/ell-hall.py`, `assets/blender/interiors/ell-hall.blend`, `assets/blender/interiors/ell-hall/{zone_ground,zone_lobby,zone_stairs,zone_tunnel}.py`
- `research/interiors/curry-student-center/tools/walktest_r5.py`
- `research/interiors/ell-hall/plan.json`, `research/interiors/ell-hall/tools/{walktest_r3_int.py, walktest_tg.py, routes_r3_int.py, walk_game_r3_int.mjs, stairs_r68_gate.py}`
- `research/interiors/curry-student-center/r6.8-notes.md`, `research/interiors/ell-hall/r6.8-notes.md`, this file

Do not add: `.agent/**`, `*.blend1`, `research/raw/**`, the untracked Curry `l2_*` / `zone_l2.py` / `l2-notes.md`.

Suggested message: `laneB: r6.8 sunken lower ground (-2.14) for Curry L1, NU tunnel, Ell Ground; sunken.js floor lookup with seam guard; Ell stairs 24 risers; bookstore main entrance open; #44 teleport removed`

Then merge into `test/merge-a-b`. Expected result there: `walk_game` 19/22, with the 3 failures all lane A's (#46(b) ×2, #44(c)).
