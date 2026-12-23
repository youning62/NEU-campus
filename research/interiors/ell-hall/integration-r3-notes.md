# Ell Hall r3 integration pass: specialist notes (I-1 to I-11, I-13)

Task list: `r3-integration.md`. Files changed: only `assets/blender/interiors/ell-hall/**` and
`research/interiors/ell-hall/**` (plan.json, these notes, `tools/`). `src/world/interiors/ell-hall.js` (I-12) and the
shared export (I-14) are left to the lead. The shared `ell-hall.glb`, `_glb/ell-hall.glb.js` and `ell-hall.blend` were
**not** overwritten. All builds went to `/tmp/claude-0/s/203145362774/scratchpad/ell-int/r1/`.

## Build stats (scratch full 7-zone build, compacted GLB)

| | before (base) | after (r1) |
|---|---|---|
| visible tris | 24.5k | **26,465** |
| GLB | 1,310 KiB | **1,419 KiB** (< 3 MB) |
| materials in the GLB | 24 | **20** |
| `walktest_tg.py` (lead, 7 zones) | 18/24 | **24/24** |

Objects per zone: lobby 673, foyer 156, corridors 170, fixtures 25, tunnel 342, ground 183, stairs 127.

## Walk tests

- `tools/walktest_r3_int.py <blend> <repo>` (Blender, `flock /tmp/neu-blender.lock python3 -I ...`). On r1:
  **SUMMARY 55/55**.
  - Part A: the lead's 24 `walktest_tg` checks: **24/24**. Two guards were updated for I-9: the elevator is now at E(43.9)
    and the fire-door leaf at E(39.8).
  - Part B: 29 integration routes and guards: **29/29**, all with free fall ≤ 0.30. They include:
    - every entrance → lobby → both passages → both stair heads → Ground corridor → tunnel → Curry portal;
    - the full loop in both directions: Curry door frame (tunnel start v≈65.95) → tunnel → Ground → Stair 1 E → lobby →
      west passage → west stair → Ground. Both directions have fall 0.
    - the r2 foyer routes.
  - Part C (I-10): the full list of the 43 upper-level colliders whose box reaches over the Ground, tunnel or stair-well
    footprint, with their bases: foyer and corridors at 2.375, lobby passages, door wall, pier base and step ends at 1.55.
    None starts below 1.5, and 0 block a Ground, tunnel or stair-well walker.
- `tools/walk_game_r3_int.mjs` (Playwright; uses the game's real `walkable` and `colliders`, routes from
  `tools/routes_r3_int.py`):
  - interior-only game build (Ell/Blackman/Curry exteriors stubbed, their `replaces` kept): **15/15**.
  - with lane A's exteriors: 13/15. Both end-to-end lines stop at world (81.59, 18.82) = Curry frame (4.36, 105.09),
    which is the Blackman/Ell seam at v 105.45. This is caused by lane A's exterior colliders (the Blackman `K.collide`
    footprint and Ell's south-face ring), which are the open lane A requests #38/#39 (r3-brief A2/A3). Lane B files
    cannot fix it. The routes inside Ell all pass.
  - base GLB (before this pass): 5/15.

## Items

### I-1. Passage openings at L2 1.75 (`zone_lobby.py` `r3_passages`)
- Both side walls end at v 6.15. North = slat wall south end SLAT_V1 (U15); south = the door wall v 10.0. Headers run from
  the passage ceiling up to the tiles.
- **East passage:**
  - runs u 29.07 → end wall at 45.84 (`PASS_E_END`);
  - south wall: a halltop strip over u 42.24–46.04 on wall line v 9.75–10.0;
  - opening u 42.64–43.64 for the stairs' "1" door (`E_DOOR1`);
  - floor `WALK_LOBBY_elev` reaches v 9.80; threshold `LOBBY_thresh_E1` at u 42.64–43.64, v 9.75–9.95. This matches the
    stairs handover exactly (wall v 9.75, floor ≥ 9.80, east end ≤ 46.04).
- **West passage:**
  - end at u 4.80 (`PASS_W_END`);
  - doors v 6.80–8.40 on wall u 4.60–4.80 (`W_DOOR1`), threshold `LOBBY_thresh_Wgal`;
  - south wall closed west of the gallery outer face v 9.21;
  - the floor reaches u 4.80.
- Ceilings, walls with skirts, mahogany facings, downlights and colliders (`COL_LOBBY_pass*`, split ≤ 2.5 m) are added;
  walkables are `WALK_LOBBY_passW/passE/elev`. The slats wrap round the wall end (`LOBBY_slatwrap_*`), and the west end
  gets a mahogany pier (`LOBBY_pierW`).
- Floor: lobby at FL 1.76, passages at L2 1.75 (the stairs' top landings). The border bands turn into the passages.

### I-2. Steps narrowed to the rails
- Steps at u 18.73–27.71 (`STEP_U`). Each end has a finished face: dark 3 cm first riser plus light marble.
- `STAIR_LOBBY_steps` and `WALK_LOBBY_landing` are narrowed to match. `WALK_LOBBY_floor` reaches the door wall beside
  the steps.
- `COL_LOBBY_stepend_0/1` cover only the landing end (0.84 m high). The passage side stays open, and low door-wall pieces
  and skirts were added beside the steps.

### I-3. West screen and directories
- The west screen is the same kit as the east screen (shared `r3_screen`), at u 12.64–13.36 on the door-wall line
  (U15 back-projection). Its top sits 0.20 below the passage ceiling.
- Directories: `r3_directory(tag)` with `DIRECTORY_POS`: E at u 41.50 in the elevator lobby (U9), W at u 11.40 on the
  west passage's south wall (U15/U17). Both positions are tag L.

### I-4. Fixture lights
- The `FIXTURES_lobby_light_*` block is deleted (with DL_R, DL_PROUD, WASH_V, GRID_V, `_oct`, `import math`).
- The EXIT signs (9) and plaques (8) are kept, as are the 15 `LOBBY_downlight_*`.

### I-5. Ceilings
- `TILE_Y` now comes from `G.level('lobby_tile_ceiling')` (5.40).
- Passages: `PASS_CEIL` 4.95. U10 reads lower than the lobby tiles, and the binding bound from the I-1 addendum is
  ≤ foyer 2.575 + 2.4 = 4.975. 4.95 is the highest tile plane under that bound (tag L), which leaves a 0.45 bulkhead at
  each lobby side opening. Recorded as `levels.passage_ceiling` in plan.json.

### I-6. King Husky tone
- `bronze` changed to `#775c1c` (roughness .42, metal .35), computed from the render ratios. The nose stays brass.
- Check at h14 (`dist` build, lobby pose looking south): the body median is **#533a1b** against U13's #574012. R and G
  are within 5 % and 9 %; B is +9 levels (27 vs 18), because the warm-white light adds some blue.
- In the night shot (h22) the dog reads dark brown with brass highlights.

### I-7. Depth verification (test only; no geometry change)
Tool: `tools/solve_u15_r3_int.py` (uses `.agent/ell-r3/solve.py`). The focal length is fixed at f = 726.5 px (hfov 108°).
There are 14 points: the 9 r3 points plus 5 new ones read from photo15:
- the east step end at the bottom riser foot (27.71, FL, v_wall − 1.92) → px (806, 643);
- the slat wedge foot (29.07, FL, 1.50) → (186, 796);
- the office glass edge top (29.07, FL + 2.67, 2.50) → (309, 419);
- the north coffer far corners (24.94 / 21.50, 5.40, 3.30) → (700, 262) / (1250, 218).

| door wall | camera v free | camera on the mat (v 0.4–1.9) |
|---|---|---|
| v 10.0 | rms **23.8 px** (max 65), camera v −1.80, eye 1.75 | rms **90.6 px** (max 122), pinned at v 0.40 |
| v 12.0 | rms **31.1 px** (max 73), camera v −2.06, eye 1.61 | rms **111.9 px** (max 125), pinned at v 0.40 |

Cross-check: I solved with only the 9 old points, then predicted the 5 new ones.
- Door wall at v 10: rms 4.1 px. The new east-wall and step points land within 26 px. Only the coffer corners miss
  (by 50–100 px), which means the coffer edge or tile plane is a little off.
- Door wall at v 12: rms 6.0 px. The slat foot misses by 403 px and the office edge by 255 px.

**Conclusion:**
- v 12.0 is worse in every run, not "< ½ of v 10", so the door wall should stay at v 10.0.
- With f fixed at 108°, no camera on the mat fits. The best camera is about 2 m north of the lobby's north line. Either
  the photo is cropped or zoomed, or it was not taken on the 0.5× lens.
- The lead decides whether to look at the coffer depth again. I did not change any geometry.

### I-8. Tunnel carpet
- `tunnel_carpet` changed to `#615a52`.

### I-9. Elevator on the south wall (`zone_ground.py`)
- `ELEVATOR = (43.10, 44.70)`, opposite the Stair 1 foot.
- U30 items moved together with `ELEV_SHIFT = 3.20`:
  - fire doors at FIRE_U 39.20 (stubs 39.10–39.30);
  - locker unit C at 37.80–39.00 (0.10 clear of the stub).
- **Deviation:** `MEN_DOOR` stays at (39.30, 40.20) and FEDEX at (40.60, 41.35).
  - The review calls the MEN door and locker C "south-wall items", but the code and the photos (U30/U31) put them on the
    north wall.
  - Shifting MEN by +3.20 would put it at 42.50–43.40, inside the Stair 1 B opening. The U30 order (locker C, fire doors,
    MEN, FedEx) is kept, and the MEN frame tucks 6 cm into the fire stub, where it is hidden.

### I-10. Collider bases
- `zone_corridors.py`: `YCB = foyer − 0.2` (2.375) for `COL_CORRIDORS_*_wall*` / `_end`.
- `zone_foyer.py`: the same for `COL_FOYER_north_*`, `side*` and `south`.
- `zone_lobby.py`: every lobby collider starts at `CB = L2 − 0.2` (1.55). The office and slats start at FL − 0.21.
- Result: `walktest_tg` 24/24. The Part C lists are above.

### I-11. Materials (20)
- `materials.py` is the only home. Every `LOCAL_MATS` / `mats()` block is removed (tunnel, stairs, ground).
- Merges:
  - `corridor_floor` → `step_marble`;
  - `cherry_slat` → `mahogany` (#aa5a32);
  - tn_grey / st_grey → `grey`;
  - tn_glass → `store_glass`;
  - gr_blue_paint → `blue_paint`;
  - gr_teal_steel / st_teal → `teal_steel`.
- PALETTE (20): floor_marble, step_marble, dark_marble, mahogany, mahogany_dark, brass, glass, bronze, plaster, ceiling,
  downlight, door_wood, carpet, sign_exit, red_paint, tunnel_carpet, grey, teal_steel, blue_paint, store_glass.
  The compacted GLB uses 20.

### I-13. plan.json
- Added:
  - `levels.ground_corridor_ceiling` 2.40 and `levels.passage_ceiling` 4.95, each with a src;
  - `tunnel_r3.store_glass_end_v` 110.67;
  - `tunnel_r3.ground_corridor` (u 3.40–46.04, axis, width 3.40, ceiling 2.40);
  - `tunnel_r3.elevator` (43.10–44.70, S, L);
  - `tunnel_r3.stair_handover` (E/W top and bottom).
- The diff only adds lines; the trailing newline is kept.
- Not edited: `zones.lobby.side_openings` is still `[]` and is now out of date. That block is the lead's.

## I-12 door poses (for the lead; measured in the r1 build)
- R3-D1: out {x 82.89, y 0.15, z 28.78, yaw 2.063}; in {x 86.02, y 0.15, z 27.1, yaw 0.492}.
- R3-D2: out {x 91.18, y 0.15, z 44.24, yaw 2.063}; in {x 94.31, y 0.15, z 42.57, yaw 0.492}.

## Other points for review
- Lobby FL 1.76 vs passage 1.75: a 1 cm step at each side opening (a snap, not a fall).
- The thresholds sit inside the stairs zone's door openings (u 42.64–43.64 / v 6.80–8.40).
- The west opening was not re-solved from U17 (the photo is mirrored). Its geometry follows the handover lines.
- Tag L positions: the poppy painting (u 9.20–11.60), both directories, the elevator front on the east end wall, and
  `PASS_CEIL`.
- Compare shots so far are only quick looks at the lobby (U15-like), both passages, the husky at h14 and h22, and the
  Ground corridor by the elevator. They are in `/tmp/claude-0/s/203145362774/scratchpad/ell-int/shots/`. The full
  U10/U16/U17/U8/U29–U31 compares are left for the lead's export (I-14).
