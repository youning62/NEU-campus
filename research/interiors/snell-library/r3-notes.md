# Snell r3 (user feedback 2026-12-20): open main stair, entrance lobby, help desk

Owner: Snell interior specialist, round r3 (lane B). Inputs: the user's on-site feedback and 4 images in
`research/raw/interiors/snell-library/user-2026-12-20/` (git-ignored, reference only):
`1.png` (old r1 preview "open stair, glass balustrade on the LL opening"), `2.webp` (game view through the gates), `3.webp` (game view of the
corner left of the gates), `4.webp` (the user's photo of today's entrance).

## 1. Main Stairwell 1: open stair on every floor (zone_vc.py `stair1()`, zone_ll_vc.py, plan_vc.json)
User: every floor still showed a stairwell at the stair front with an empty door frame; the stair should look like image 1 (open stair in a
floor opening, waist-high glass balustrade); flights, the well and the distance to the elevators were too small.

What changed:
- **No enclosure anywhere (LL, F1, F2, F3, F4).** Removed: the full-height glass sides, the glass front with the door, the door frame and leaf,
  the "STAIR 1" plaques and floor-number signs, the light strip over the floor landing and the F1 slab-edge "portal" over the open front (that
  fascia between the two glass sides read as the empty door frame).
- **Open stair in one slab opening**, the same world rectangle on every floor (flights stack). `plan_vc.json stair1_shaft_frame` is now the
  slab opening itself (`G.holes(f)` for F1–F4; the LL zones use `G.holes('F1')`). The floor landing is now ordinary floor of each floor zone,
  so the stair foot is directly on the elevator lobby.
- On each floor F1–F4, on the opening's two long edges: white curb (0.12 × 0.10 m), frameless clear glass to 1.02 m and a stainless top rail to
  1.07 m (image 1). Across the front edge a glass guard over the well only (on F4 over flight A + well, where no flight continues). On each open
  edge, a slab-edge fascia from the ceiling of the floor below to the floor, so no ceiling plenum or slab edge shows.
- Flights: white stringer, frameless glass guard and stainless rail on both sides of every flight; glass guards on the open sides of every mid
  landing and across the well at the mid landing. The "falling light" tube pendants in the well are kept.
- **Orange wall at the back (n0) end only**, where a real wall exists: the café block on F1 and the rooms behind the stair on LL, F2, F3 and F4
  (checked in the GLB sections `.agent/snell-r3/final/r3_sections.png`). No wall on the front or the long sides.
- LL storey: the stair stands open in the LL lobby. Kept the under-stair closures (where the soffit is < 2.2 m), stone floor + WALK in the
  opening; no glass box, no door.

Dimensions (building frame: u along G.U, n along G.N; u0 = passage side, u1 = lobby side, n0 = back/café end, n1 = front toward the elevators):

| | r2 (before) | r3 (after) |
|---|---|---|
| stair rectangle | enclosure outer faces u −9.0…−3.7 (5.3 m), n 174.6…180.7 (6.1 m), 0.2 m walls | slab opening u −9.6…−3.7 (5.9 m), n 173.85…178.4 (4.55 m), no walls |
| flight width | 2.05 m (between 0.2 m walls) | **2.2 m** |
| well (gap between flights) | 0.8 m | **1.4 m** |
| floor landing | 1.4 m deep, inside the enclosure (n 179.1–180.5) | none: the stair foot is the front edge of the opening, on the open floor |
| mid landing | 1.33 m | 1.58 m (n 173.85–175.43) |
| stair front → main elevator doors | 1.4 m (stair door at n 180.7 → doors at n 182.1) on every floor; F1 r2: 3.0 m to the stair foot but the glass sides ran to n 180.7 | **F1 3.7–3.85 m**, LL 3.7 m, F2 4.4–4.55 m, F3 5.6–5.75 m, F4 8.2–8.3 m (elevator fronts per floor map, `plan_vc.json elevators_main`) |
| risers / treads | 12 × 0.171 m, 11 × 0.27 m (run 2.97 m) | unchanged |

How the rectangle moved: 0.6 m wider toward the passage (u0 −9.0 → −9.6; the lobby side u1 stays aligned with the café block and the gate end),
0.75 m further into the back (n0 174.6 → 173.85), the front edge 2.3 m back from the elevators (n 180.7 → 178.4).

Neighbours checked (GLB plan sections at floor + 0.6 m, `.agent/snell-r3/section.py`; before `sec_pre.png`, after `final/r3_sections.png`):
- F1: the café block solid (`plan.json` F1 `solids.stair1`) is clipped by the opening + 0.14 m in `zone_f1.py` (now n 170.8–173.7, the
  café counter, canopy, menu boards and cabinet are unchanged); a 0.44 m pier stays between the last gate pedestal and the balustrade, so the
  gate line stays closed. The passage keeps ~7 m to the window bar. Elevator lobby clear (walk test).
- F2/F3/F4: the rooms behind the back end lose 0.75 m (their solids and walls are clipped by `G.holes`, as before); the orange wall closes them.
  The old shaft strip n 178.4–180.7 is now floor/ceiling/WALK of each floor zone (no furniture landed there: FU dropped/nudged 0).
- LL: the LL wall at n ≈ 174.5 inside the new opening is clipped by ll_shell (`G.holes('F1')`); the orange back wall at n 173.7–173.85 closes it.
- Slab openings: floor slab, WALK tiles and ceilings of every zone subtract the same `G.holes`; the fascia overlaps the slab edge by 0.06 m and
  stops 5 mm under the floor top (no z-fighting, no gap toward the LL ceiling, which is cut 0.05 m wider).
- Runtime: `src/world/interiors/snell-library.js` `SHAFT1` (ground clip over the opening) = the new opening.

## 2. Entrance lobby (zone_f1.py), matched to photo 4
From the photo (positions from the plan, the existing gate line and the photo):
- **Speed gates**: slim stainless pedestals (0.16 × 1.3 × 1.0 m), black glass top, a black strip with a green arrow light on each end, clear
  glass flaps meeting in the middle of each 0.84 m lane; 15 pedestals at 1.0 m pitch along the plan gate line (`plan.json` F1
  `furniture.gates.line`), the plan's access gap (2.3 m) stays open. Flaps have no collider (they "open" for the player), pedestals do.
  Replaces the boxy grey posts. New material `led_green` (22nd).
- **Dark charcoal round columns** (Ø 0.66 m): three, at the F2 zone's structural grid (`plan_f2.json columns`, F2 px (415,482), (415,412),
  (345,482)); they are the columns photo 4 shows right of the ring, deeper right, and behind the help desk. The grid itself is an assumption of
  the F2 zone (not on the map); positions agree with the photo within ~1–2 m.
- **Ceiling**: over the plan "lobby" polygon from the entrance doors to 2.5 m past the gates (photo: the baffles end at a dark beam there) a dark
  ceiling (`ceiling`) with long grey acoustic baffles (0.3 m deep, 0.5 m pitch, parallel to the gate line) and small downlights; the light
  ceiling and its LED strips continue beyond.
- **Circular ceiling feature**: white ring Ø 5.3 m (0.32 m deep band, underside 2.6 m above the floor), a glowing LED ring on its underside,
  a dark recessed centre 0.55 m higher; centred 1.2 m in front of the gate line over the first lanes next to the help desk (photo).
- **Floor**: the lobby polygon is now a large grey tile (`core`) with a 1.2 m joint grid; the rest of the public stone is unchanged.
- **Right side**: the café block's lobby face is orange (the orange wall right of the gates in the photo); the Equator café stays right of the
  gates; The Hub (light-wood shelving) beyond the gates is unchanged.
- Budget trims: F1 downlights are boxes, the open-study table grid along U 3.6 → 3.9 m.

## 3. Help desk (zone_f1.py)
One curved glossy-yellow desk (`fab_yellow` front, white top ledge, black kick, staff worktop, 4 monitors facing the staff) that wraps the whole
corner left of the gates: a circular arc R 8 m (frame centre u 19.92, n 179.44) from the left end of the gate line (u 12.9, n 175.6) around the
NE corner of the Staff Area 150 block to its north side (u 18.4, n 187.3), 15 m long, ≥ 2 m staff space behind the corner; the F2-grid column
stands inside it (worktop skipped there). It replaces the r2 straight white counter (`F1_desk_*`, plan `help_desk`) and the "white cube", which
was the research desk box (`F1_rdesk_*`, plan `research_desk`, 1.6 × 0.8 × 0.76 m at frame u 16.0, n 186.7); both are removed.

## Sources
- User on site 2026-12-20 + images 1–4 (above). Photo 4 is the user's own photo, reference only (not committed, not in the game).
- Official F1 map trace `plan.json` (lobby polygon, gate line + access gap, help/research desk positions, Staff 150 walls, café block),
  `plan_vc.json` (elevator fronts per floor), `plan_f2.json` columns (assumed grid of the F2 zone).
- Earlier stair evidence: `stair-fix-notes.md` (r0–r2), NEU News 2022-09-14 (orange stair, falling lights).

## NOT FOUND / assumptions
- The real column grid of F1 (not on any map): the F2 zone's assumed 9 m grid is reused.
- The real number of gate lanes: the photo shows ~6 lanes next to the desk; the plan line (16 m) is kept with 1.0 m lanes.
- Photo 4, far right, beyond the gates: an orange wall with a **full-height glass panel/door with a curvy white line graphic**, which looks like the
  2022 stair glass. Not built (the user asked for no stairwell); open question below.
- Ring size and height: estimated from the photo perspective (±0.5 m).

## Walk test (`.agent/snell-r3/stairwalk.py`, runtime replica `.agent/snell-ll-vc/walksim.py`, on the exported GLB): ALL PASS (30 checks)
Entrance → gate lane and → accessible gap → lobby; lobby → elevator lobby → stair foot; F1→F2→F3→F4 and F4→F3→F2→F1 on the stair; F1→LL
→ LL elevator lobby; LL→F1; elevator lobby clear on F1–F4 (walk the whole lobby width in front of the opening); negatives on F1–F4: from the
lobby side, the passage side and the front into the well are stopped (`COL_VC_e_`, `COL_VC_g_`); F4 front over flight A stopped; LL side under
the stair stopped. Max step 0.048 m/frame, never airborne on the stair.

## Budget
Full export: **159,483 visible tris** (r2 157,675), **22 materials** (+`led_green`), GLB **3237 KiB** (r2 3215). Limits ≤ ~160k / 22 / 3.4 MB.

## Shots (`.agent/snell-r3/final/`, full game build `.agent/snell-r3/full`; no new page errors, only the known campusNorth "reading 'p'")
| shot | matches |
|---|---|
| `r3_entrance.png` | image 2 camera (through the gates) |
| `r3_photo4.png` | photo 4 (estimated camera, FOV 90) |
| `r3_helpdesk.png` | image 3 camera (corner left of the gates) |
| `r3_stair_f1_lobby.png` | image 1 (stair from the F1 lobby) |
| `r3_stair_f1_elev.png`, `r3_elev_dist.png` | stair from the elevators / elevators-to-stair distance |
| `r3_stair_f2.png`, `r3_stair_f3.png`, `r3_stair_f4.png`, `r3_stair_ll.png` | stair on F2, F3, F4, LL |
| `r3_sections.png` | top-down: plan sections of the GLB at floor + 0.6 m, LL–F4, around the stair (u right, n up) |
Before views: `.agent/snell-r3/pre_ent.png`, `pre_hd.png`, `sec_pre.png`.
Game-only copies committed next to this file: `r3-entrance.png`, `r3-helpdesk.png`, `r3-stair-f1-elevators.png`, `r3-stair-f2.png`.

# r3.1 (2026-12-20): fixes after the user's answers
User answers: the orange wall in photo 4 is the elevator wall and the white curves are the pattern on the stair's side glass (stair orientation
is correct); 6 gates, with a wall continuing the stair's side-glass line to their right; the "column" before the gates is a ROUND help desk
with the exit to its left (no gates there); LL under the stair is a closed white wall. Later request: remove the wall in front of the café.

| item | r3.1 |
|---|---|
| stair side glass (every storey, LL–F4) | both long sides are full-height glass (`VC_sg_`, from the floor to the next floor's fascia, or to the cap on F4) with a stylised white loop graphic (`VC_loop_`: two trochoid lines, at about 1.0 m and 2.2 m above the floor; stylised, not traced). Colliders unchanged (`COL_VC_e_`, full storey). The waist balustrades on the sides were removed. |
| stair front | open: no glass, door, frame or header. Only the waist-high glass guard across the well remains (`COL_VC_g_`); the thin front fascia (slab edge) now uses the ceiling colour so it does not read as a door header. Opening, flight width, well and elevator distance are the same as r3. |
| orange | the elevator core faces toward the lobby and gates are orange (`F1_elor_`, plan px path (520,440)…(450,370)). The café block's orange face was reverted (the block is gone, see below). The stair's back wall stays orange. Upper-floor elevator walls are unchanged. |
| help desk | round, Ø 3.6 m, 1.0 m high, centre frame (u 9.3, n 174.55), at the right (+u) end of the gate line. Yellow front, white top, black kick, 3 monitors, 320° ring with a staff opening toward the library. The white LED ring is centred over it. The r2 white counter and white cube stay removed. |
| exit passage | between the desk (u 11.1) and the side wall of the lobby (u ~15), no gates |
| gates | 7 pedestals = **6 lanes** at 1.0 m pitch, starting 0.12 m from the desk edge (lane centres u 6.88 … 1.88). After the last pedestal, a full-height white wall (`F1_gw_` + COL) runs along the gate line to the stair's lobby-side glass (u −3.64), so the gate line is closed. No other gates. |
| lobby columns | none in front of the gates; the 3 charcoal columns all stand past the gate line (unchanged) |
| café (Equator) | the block in front of it (plan solid `stair1`, px 468–518 × 500–530) was removed, so the café is open to the lobby. The counter, canopy, pendants and menu boards stay; the menu boards, back counter, espresso machine and cabinet now sit on the stair's orange back wall (n 173.7). The floor, walk tiles and ceiling were already continuous under the block (they don't subtract plan solids), so there are no gaps. Removing it does not open the lobby into the stair: the orange back wall and `COL_VC_e_` close it, and the gate wall reaches the stair glass. |
| LL | unchanged (closed white wall under the stair) |

Note: the round desk sits at the gate line under the ring (photo 4). The image-3 corner (right of the entrance) is therefore no longer a desk; it is the open area in front of the exit passage.

## r3.1 walk test (ALL PASS, 42 checks)
Added: entrance → each of the 6 gate lanes → lobby; entrance → exit passage (u 12, no gates) → lobby; entrance → café counter front and → behind
the counter (former block area). Added negatives: through the gate wall (u −1, u 0.5) and through the help desk. All r3 stair tests (F1↔F4, F1↔LL,
elevator lobbies, side/front negatives on every floor) still pass with the full-height glass.

## r3.1 budget
**160,059 visible tris** (the loop graphic adds ~1.3k after it was simplified to 15 segments per loop), **22 materials**, GLB **3249 KiB**.

## r3.1 shots (`.agent/snell-r3/final31/`, full build `.agent/snell-r3/full`; no new page errors)
`r31_entrance`, `r31_photo4`, `r31_helpdesk` (from the image-3 corner, now open), `r31_stair_f1_lobby` (gate wall + stair glass edge),
`r31_cafe`, `r31_stair_f2` (side glass with loops, open front). Committed game-only copies: `r31-entrance-desk-gates.png`, `r31-cafe.png`,
`r31-stair-f2-glass.png`.
