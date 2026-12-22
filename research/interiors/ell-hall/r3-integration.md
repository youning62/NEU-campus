# Ell Hall r3 integration pass: one specialist, after stairs, tunnel and ground are ACCEPTED

Lead list, 2026-12-22. One specialist does all items in one pass, so that only one person edits `zone_lobby.py` and
`zone_fixtures.py`.

**Owned files during the pass:**
- `zone_lobby.py`;
- the `FIXTURES_lobby_light_*` block of `zone_fixtures.py`;
- the `bronze` value in `materials.py`;
- `integration-notes.md`;
- scratch `.agent/ell-hall-integration/`;
- added by the tunnel / ground / stairs reviews (2026-12-22): `materials.py` (whole file, for I-11), the `LOCAL_MATS` blocks
  and the material references in `zone_tunnel.py`, `zone_ground.py` and `zone_stairs.py`, the position constants in
  `zone_ground.py` (I-9), the collider calls in `zone_corridors.py` and `zone_foyer.py` (I-10), and the `tunnel_r3` and `levels` blocks
  of `plan.json` (I-13).

`src/world/interiors/ell-hall.js` (I-12) and the shared export (I-14) stay with the lead.

Before starting, read: `review-lobby-r3.md`, `lobby-r3-notes.md` ("Not done"), and `stairs-notes.md` (the handover lines at
the top), `review-tunnel-r3.md`, `review-ground-r3.md`, `review-stairs-r3.md`. Items I-8 to I-14 come from those reviews.
**This file is the single task list for the pass.**

**Rules.**
- Blender: `flock /tmp/neu-blender.lock python3 -I assets/blender/interiors/ell-hall.py --out=.agent/ell-hall-integration <zones>`.
  The lead runs the shared export.
- Shots: `SHOT_SLOTS=1`.
- No git write commands.

## Lobby items (from the r3 lobby review)

### I-1. E–W passage openings in both lobby side walls, at L2 1.75
- Sides are user-confirmed: east (left when facing the Blackman steps) leads to the elevator lobby and Stair 1; west leads to
  the poppy passage and the print-gallery stair (Richards side).
- **East opening:**
  - extent on u 29.07: from the slat wall's south end v ≈ 6.15 (±0.7) to the door-wall line v 10.0;
  - remove the r2 east wall, its panelling and `COL_LOBBY_sideE` over that span;
  - wrap the slats round the corner to form a "column" end (U10);
  - turn the dark floor border east;
  - the east screen stays on the door-wall line.
- **West opening:**
  - its north end cannot be measured from the photos. Start from the mirror of the east opening (v 6.15–10.0, tag L), then
    check it against a U17 solve (looking east along the west passage: poppy painting on the north wall, a tall mahogany
    pier at the west wall's south end).
- **Passage floor, walls and ceiling outside the lobby box** run from the openings to the stairs zone's handover lines (top of
  `stairs-notes.md`):
  - east: to the elevator lobby (U9: patterned elevator wrap, directory, wood door, black door into the Stair 1 hall);
  - west: to the print gallery.
  - Width: from U10 / U17 solves; tag M or L.
  - Stay at v < 10.3. The foyer (2.575) starts there.
- Colliders on the new walls. Walkables are continuous at 1.75 (5 cm overlaps).

### I-2. Narrow the Blackman steps to the end rails
- Steps at u 18.73–27.71 (rails 23.22 ± 4.49), at the same time as I-1.
- Give each step end a finished face: dark marble first riser, light marble.
- The floor continues past the ends.
- The STAIR helper is narrowed to match. Add a collider at each step end only where a wall stands; the passage side stays open.

### I-3. West screen and directory panels
- West screen: on the door-wall line continued west, u ≈ 13 (U15 back-projection), in the west passage. Same kit as the
  east screen.
- Directory panels:
  - one in the elevator lobby (U9);
  - one on the west passage's south wall (U15 / U17).
  - Use `r3_directory()` with `DIRECTORY_POS` set for each.

### I-4. Delete the `FIXTURES_lobby_light_*` block in `zone_fixtures.py`
- These 13 downlights sit above the 5.40 tile ceiling.
- Keep the EXIT signs (their top is 5.36, below the tiles).
- Keep the 15 lobby-owned `LOBBY_downlight_*`.

### I-5. Ceiling heights
- Use `levels.lobby_tile_ceiling` (plan.json, 5.40) instead of the zone constant `TILE_Y`.
- In the passages, use a suspended tile ceiling at the same 5.40 unless U10 / U17 show it lower (U10 reads lower: measure it).

### I-6. King Husky tone
- U13 shows a dark brown bronze with gold highlights and a polished nose. The game renders a light, flat orange-tan.
- Darken the `bronze` base so the rendered body median at h14 lands near U13's body mid (#574012 ± 15 %). Keep metal at about
  0.35 and the nose in brass.
- Check the result in the husky compare and in a night shot.

### I-7. Depth verification (test only; no geometry change unless the lead decides)
- Re-solve U15 with the focal length fixed to the iPhone 0.5× lens (hfov ≈ 108° on the 16:9 frame) and the camera
  constrained to the mat (v 0.4–1.9). Use more points off the door-wall plane:
  - the east step-end rail (u 27.71);
  - the slat wedge foot (v 1.50);
  - the office glass edge (v 2.5);
  - the coffer corners.
- Run it twice: once with the door wall at v 10.0, once at v 12.0.
- Report both residuals. The lead moves the door wall only if v 12 is clearly better (< ½ of the residual at v 10). Moving
  it would also move the foyer's north edge.

## Tunnel / ground / stairs items (from the 2026-12-22 reviews)

### I-1 addendum: exact handover lines for the passages (binding, from `stairs-r3-notes.md` §1)
- **East passage → Stair 1 hall.**
  - The passage runs east from the lobby's east side opening at L2 1.75 to the elevator lobby, which lies north of v 9.75
    with its east end at u ≤ 46.04.
  - It meets the Stair 1 hall's "1" door opening at u 42.64–43.64 on the wall line v 9.75.
  - The walkable floor must reach v ≥ 9.80 at that opening, with no lip or gap against the stairs zone's top landing.
  - Do not edit `zone_stairs.py` geometry.
- **West passage → print gallery.**
  - The passage runs west from the lobby's west side opening at 1.75 to the gallery doors at v 6.80–8.40 on u 4.60–4.80.
  - The passage floor reaches u ≤ 4.80, band about v 6.2–9.4, and is flush with the gallery top.
- **Walls and colliders.**
  - The passage walls stop exactly at these lines.
  - The colliders follow the I-10 rule (base = 1.75 − 0.2).
  - The ceilings stay ≤ the foyer level 2.575 + 2.4 and must not intrude into the stair headroom envelopes in
    `stairs-r3-notes.md`.
- **U8 / U31 compare.** Beyond the "1" door you must now see the passage or elevator lobby, not the open ground.

### I-8. `tunnel_carpet` → `#615a52`
- The near-black floor in compares U22–U30 is the main visual defect.
- Re-check that the lobby entrance mats and stair treads using this key still read right (U15, U31).

### I-9. Elevator: south wall, opposite the Stair 1 foot
- In `zone_ground.py`, set `ELEVATOR = (43.10, 44.70)` so it faces the B opening of the east lower ramp (u 43.10–44.78).
- Move the other **south-wall** U30 items (MEN_DOOR, the fire-door pair FIRE_U, locker unit C) by the same delta so their
  measured offsets to the elevator are kept.
  - Replace `U30_SHIFT` with `ELEV_SHIFT = 43.10 − 39.90 = 3.20` for these items.
  - Check that the fire-door stubs do not overlap the locker runs.
- FedEx stays on the north wall, west of the Stair 1 hall wall (u < 42.24), as now.
- Tags stay L; update the comment sources (U30 + U31).

### I-10. Collider bases of the upper-level zones (blocker: the full build fails the walk test 18/24)
- **Rule:** no collider of an upper-level zone may start at y 0 where it overlaps the Ground corridor, the tunnel band or a
  stair well. The base becomes (that zone's floor − 0.2).
- **Known cases:**

  | zone | collider | file:line | new base |
  |---|---|---|---|
  | corridors | `COL_CORRIDORS_{cid}_wall{side}` | `zone_corridors.py:147` | 2.375 |
  | corridors | end collider | `zone_corridors.py:173` | 2.375 |
  | foyer | `COL_FOYER_side*` | `zone_foyer.py:100` | 2.375 |
  | foyer | `COL_FOYER_south` | `zone_foyer.py:113` | 2.375 |
  | foyer | collider at line 79 | `zone_foyer.py:79` | 2.375 if it reaches south of v 10 |
  | lobby | new I-1 passage colliders | `zone_lobby.py` | 1.55 |

- The lobby's existing colliders at y 0 lie north of v 10 and can stay.
- **Check:** list every `COL_` box that intersects v > 9.75 with y < 2.4 and is not from the tunnel, ground or stairs zones.
  The list must be empty. Paste the list in `integration-notes.md`.
- **Pass condition:** the full 7-zone scratch build passes `walktest_tg.py` **24/24** (it fails 18/24 now; without corridors
  it passes 24/24), plus the `.agent/ell-r3/walk.mjs` routes.

### I-11. Material merge: 24 → 20 (`materials.py` is the only home; remove all `LOCAL_MATS`)

| new / kept key | replaces | value | note |
|---|---|---|---|
| `grey` | `tn_grey`, `st_grey` | `#b2b2ae`, r 0.6, m 0.05 | fire doors, lockers, gallery walls; compare U18 / U30 |
| `teal_steel` | `gr_teal_steel`, `st_teal` | `#3aa0a4`, r 0.45, m 0.2 | elevator, lattice, newels; U30 / U32 |
| `blue_paint` | `gr_blue_paint` | `#2f78c4` | rename only |
| `store_glass` | `tn_glass` | `#cfdde2`, alpha 0.18 | rename only; keep separate from `glass` (alpha 0.40) |
| `step_marble` | `corridor_floor` | `#bdb4aa` | Δ < 3 %; r2 corridor floors use step_marble |
| `mahogany` | `cherry_slat` | `#aa5a32` | midpoint; U10 slat column checked in compare |

- Result: 18 shared − 2 (corridor_floor, cherry_slat) + 4 (grey, teal_steel, blue_paint, store_glass) = **20**.
- Keep a source comment on every merged key, listing both old sources.

### I-12. Runtime doors R3-D1 / R3-D2: lead, after the pass, in `src/world/interiors/ell-hall.js`
- The poses are from r3-brief §7, using `georef.door_pose_c` (yaw in radians, 0 = north).
- R3-D0 (CSC portal) has no door; it is a walk-through.

| door | out | in |
|---|---|---|
| R3-D1 "Ell Hall" | `door_pose_c(0.8, 95.7, 0.15, '-u')` | `door_pose_c(4.35, 95.7, 0.15, '+v')` |
| R3-D2 EXIT | `door_pose_c(0.8, 78.15, 0.15, '-u')` | `door_pose_c(4.35, 78.15, 0.15, '+v')` |

- The specialist only prints the numeric poses into `integration-notes.md`.

### I-13. plan.json (`tunnel_r3` / levels)
- Record:
  - `tunnel_r3.store_glass_end_v` 110.67 (U23, M);
  - `ground_corridor` u 3.40–46.04, width 3.40 (M), ceiling 2.40;
  - the elevator u 43.10–44.70 (L);
  - the stairs' handover lines (E 42.64–43.64 @ v 9.75; W v 6.80–8.40 @ u 4.60–4.80).
- Keep the trailing newline.

### I-14. Final export (lead)
- After the specialist's scratch build passes the acceptance below, the lead runs the shared export of all 7 zones (compact
  on) and re-runs both walk tests on the shared GLB in the game build.

## Acceptance for the whole pass
1. **Walk test** (`.agent/ell-r3/walk.mjs` routes plus new ones):
   - every entrance → lobby → both passages → both stair heads → down to the Ground corridor → tunnel → Curry's portal;
   - the r2 foyer routes still pass;
   - no drops or trapped spots.
2. **Compares** at the U15, U16, U10, U17 and U13 poses show the passage openings, the narrowed steps and the husky tone.
3. **Budget:** Ell GLB < 3 MB (the full scratch build is 1,310 KiB, 24.5k tris); **≤ 20 materials** after I-11 (count them
   in the compacted GLB).
4. **Full 7-zone `walktest_tg.py`: 24/24** (I-10).
5. **Compares** U22–U30 (carpet tone), U30 / U31 (elevator next to the Stair 1 foot) and U8 (passage beyond the "1" door).
