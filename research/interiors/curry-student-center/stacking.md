# Curry Student Center: vertical stacking (r4.1, 2026-12-19; supersedes r3 / r3.1)

> **r4 (authoritative).** Built on `stair-research.md` (sources S1-S10, QP/WP/WM, photos P1-P6) and the four YouVisit
> 360° panoramas (`research/raw/interiors/curry-student-center/yv360/`, © YouVisit/NEU, reference only; views extracted with
> `tools/pano_view.py`). User facts (on site, authoritative): every street door leads into the **1st floor**, which is
> **sunken four steps**; 1st floor = afterHOURS, food stalls, dining; the **2nd floor is one full storey up** by **two flights
> with a 180° turn**, has tables/chairs and the indoor route to Ell Hall; several floors above. **Rule: no guessed
> positions.** Anything without a source is marked **NOT FOUND** and is not built (list in plan.json `not_found`).
>
> Result: user 1st floor = NEU **Ground** (L1 0.15); user 2nd floor = NEU **First** (F1 4.3); NEU Floor 2 (Ballroom, 228A/B)
> is the user's 3rd floor (visible only). The r3 "L2 deck at 1.75" and the r3.1 "f2 = 5.2 walkable + U-stair" are withdrawn.

> **r4.1 (2026-12-19, user answers relayed by the coordinator; overrides r4 below where they differ).**
> - **Q1 → the two-flight 180° stair is right inside the red-canopy main entrance** = the QP wide stair. Built as
>   `u_stair_1` + landing + `u_stair_2` in the well `u_stair_well` [2.6, 7.3, 46.3, 50.91] (§5.1).
> - **Q2 → at the red canopy the steps are OUTSIDE** (sunken forecourt, photo P5, which also shows a ramp beside them);
>   **"the other one is a slope"**: most likely the south (Snell Quad) door, since S3 says "ramp and stairs within Starbucks"
>   (not settled: the user named no door). Consequence: the r4 inside landings at 0.75 + 4 steps are **withdrawn**. The canopy,
>   south, SW and WA doors land directly on **L1 0.15** (the game ground is flat, so the outside sunken forecourt and the ramp
>   are lane A's exterior: requests.md #20 (d)). The NW court door keeps its exterior 0.6 landing: an inside landing at 0.6
>   [7.0, 8.8, 41.8, 44.0], then 3 × 0.15 down (`step_nw_court`). With no sunken L1, the below-grade question in §3 is moot.
> - **Q3** (Gallery 360 levels): the user doesn't remember → r4 kept (flat at F1, game-only drop at the Ell end, flagged).
> - The canopy entry hall is now **under** the F1 slab (L1 ceiling 3.9); F1 continues over it as the **arrival gallery**
>   `f1_arrival` [2.6, 7.3, 50.91, 57.1]. The QP "curved balustrade" is a curved **bench/low wall** between that gallery and the
>   lounge (same level), open at both ends. `entry_void` is withdrawn.

Frames: plan (u, v) = `assets/blender/interiors/curry-student-center/georef.py` (u ENE along the south facade, v NNW);
world y = metres above the game ground.

## 1. Evidence

| # | Source | What it says about levels |
|---|---|---|
| E1 | Event Venues, Afterhours (performance-spaces + multi-use pages) | "Curry Student Center - **Ground Floor**"; Afterhours packet: "located … on the **ground floor**" |
| E2 | Event Venues, Campus Crossroads | "Curry Student Center **Ground Floor by Bookstore**"; NGN 2026-02-09 (tunnels): students "walked past the bookstore inside Curry and entered a subterranean corridor" |
| E3 | Indoor Quad packet (2023 and 2026) | "located on the **first floor**"; "**2 levels**: the Indoor Quad Pit (~40'×78') and the **upper floor** (~70'×145')"; seating: pit 90, **Upper Level existing seating 140** |
| E4 | West Addition packet / multi-use page | "located on the **ground level and the first floor level**" / "First floor and Mezzanine"; WP p10 draws the WA joined to the Quad's upper floor by a **5-tread** stair (and a dash-dot accessible route) |
| E5 | Ballroom, 2nd Floor Suites (CSC 228A/B), Roof Terrace | all "**Floor 2**" (360 Huntington Ave.) |
| E6 | McLeod Suites 318/320/322, CSC 333, CSC 348, "3rd Floor Ops Desk" | "**Floor 3**" |
| E7 | General Cost packet | CSI Scheduling Desk "**434 CSC**"; "**4th Floor Suites**" |
| E8 | QP p8 (fitted, RMS 0.45 m) | The pit is sunk below the upper floor: pit stair 7-8 treads at ~0.42 m going; curved stair ~10 treads; bleachers. A **door in the pit's east wall** (`pit_wall_e.door_v` 11.44) opens straight into the food-court block, so **the food court is at pit level**. The canopy entry has a 6-tread, ~6.2 m wide stair from the door sill UP to the north lounge, so the canopy door is at pit level. |
| E9 | Photo neu_m041v018x (pit + bleachers) | The bleachers have 5-6 rows of about 0.35-0.4 m, so the pit is about 1.8-2.4 m below the upper rail level (quad specialist's r1 measurement). |
| E10 | Ell Hall interior (accepted, `src/world/interiors/ell-hall.js`, ell-hall plan.json) | Ell's entrance level is **"level 2" at y 1.75**; the foyer and corridors are at **2.575**. `corridor_w` (Ell u 4.2-11.1, v 13.0-15.6) turns south toward Blackman's west wing, where the Blackman packet puts the **Gallery hallway / Ell Concourse**. Packet: the stage is at the Curry end, with a "freight elevator from Curry's ground floor to backstage". |
| E11 | Blackman exterior (`src/world/b/core/blackman-auditorium.js`, READ ONLY) | The footprint runs from Ell's south face to Curry's north party wall (SW corner (102.3, 61.8) = Curry's NW corner). **Blackman's frame is Curry's frame shifted**: Blackman u = Curry u − 2.3, Blackman v = 105.45 − Curry v (checked at 15 points, within 0.1 m). West wing = Blackman u 0-7.5 (Curry u 2.3-9.9), y 0-7.8; the auditorium block starts at Blackman u 7.5. |
| E12 | Curry exterior (`src/world/b/core/curry-student-center.js`, READ ONLY) | Every door is at grade (G 0.15): canopy NW, SW, S and the West Addition west face. The NW court door is on a 3-step landing at 0.6. South/east ground-floor windows are 1.0-3.3. "2nd-floor" punched windows are 5.0-7.4. Two-storey strips cover 9.0-15.6 (floors 3-4, spandrel ≈ 12.3). Main roof 16.7; WA glass is two storeys (slab band 4.3, top 6.8); WA terrace deck is at 7.4. Note: the south and east facades have no reference ("no reference: same vocabulary"). |

## 2. Reconciliation (r4)

1. **NEU floor names** (S1 directory extracts, packets): Ground (bookstore, Crossroads, WA dining, Market, stalls, Starbucks,
   afterHOURS) < **First** (Indoor Quad & the Pit, WA mezzanine, LGBTQA 101, CIE 144, Gallery 360) < Floor 2 (Ballroom 260,
   228A/B, dance 242, roof terrace) < Floors 3, 4.
2. **User 1st floor = NEU Ground.** Same contents (food, afterHOURS, dining). It also holds the Indoor Quad pit: the QP
   pit-wall door opens into the food court (same level), and the Curry-Atrium panorama, taken from the wooden bleachers,
   shows ONE floor all round the bleacher island (tables ahead, red sofa groups behind and to the south, carpet with red
   and dark stripes), with the gallery ring one storey above it.
3. **User 2nd floor = NEU First.** "One full storey" (user) matches: P1/P2 pit → gallery ≈ 3.3-3.6 m by people scale
   (±0.5); P3 WA glass stair ≈ 2 × 13 risers ≈ 4.3-4.4 m; S1 puts the WA mezzanine on First and the mezzanine slab is the
   exterior slab band at 4.3; the exterior's "2nd-floor" punched windows (5.0-7.4) sit 0.7 m above a 4.3 floor; S7: First
   "feels like the second floor because you usually have to go upstairs"; S7: the route to Ell leaves "the north side of
   the first floor" through Gallery 360; S2: "the main space on the first floor with couches, tables, and seating" (=
   the user's "tables and chairs"). **F1 = 4.3** (the exterior slab band is the only metric anchor; the photo methods agree
   within their error).
4. **The QP "upper floor"** (west strip, south strip, north lounge: the 140 table seats, red sofas) is on F1. Its plan
   (QP fit RMS 0.45 m) stays valid; only its level changes (r3: 1.75 → r4: 4.3).
5. **"Sunken four steps".** No source measures it; the count is the user's. Evidence of a level change exists at two
   doors: P5 (canopy: the step-down is **outside**, into a sunken forecourt) and S3 (south door: "ramp and stairs within
   Starbucks"). See §4.

**Conflicts kept visible (not silently resolved):**
- P5 puts the canopy door's steps **outside**; the game exterior (lane A, read only) is flat at grade there, so the
  interior places the 4 steps just inside (§4).
- QP draws the SW and canopy doors on the same sheet as the upper floor and draws no stairs inside the S/SW doors. With
  the user's facts this means the drawing is a composite (pit + upper floor + door positions), not a single level. The
  door POSITIONS are the exterior's anyway.
- Panorama vs QP: the panorama shows red sofa groups on **L1** under the south/south-west gallery; QP draws red sofa
  groups on the south strip and north lounge (now F1). Both are kept: QP groups on F1, and L1 sofas only where a source
  gives a position (none yet: the panorama gives a direction, not a distance) → NOT FOUND, not built.
- The **WA tier order** next to the main block: WP's top tier (23'×65') was the Quad west strip in r1-r3. On L1 that
  area is now the floor under the F1 west strip at 0.15, lower than the WA middle tier (0.6). WP's dash-dot route at the
  N end (wa_quad_n) is kept as a 3-riser link 0.6 → 0.15; the rest of the edge is a step face + rail. Exact tier levels
  were never measured.

## 3. Floor table (r4) and the below-grade decision

| Floor (user / NEU) | World y | Rise vs street (door landing 0.75) | What is on it | Walkable? |
|---|---|---|---|---|
| outside sill | 0.15 (court 0.6) | −0.60 (game ground) | exterior thresholds (lane A) | (outside) |
| **street level** = door landings | **0.75** | 0 | a landing inside each of the 5 street doors (in-points stand here) | yes |
| **user 1st / NEU Ground "L1"** | **0.15** | **−0.60** (4 × 0.15) | canopy entry hall (double height under the curved balustrade), S/SW/NW-court/WA landings' feet, **atrium floor** (pit tables, bleacher island, TV kiosk + glass elevator), floor under the F1 strips (open, contents NOT FOUND), **food court** (6 stalls), the Market, **Starbucks + afterHOURS**, corridor_e, Crossroads, back of house (closed), WA bottom tier 0.15 + middle tier 0.6 | yes |
| bleacher top | 1.75 | +1.00 | top tier of the bleacher island (photo 5-6 tiers; panorama: island with a guarded back edge) | yes (seat tiers) |
| L1 ceiling | 3.9 | — | underside of the F1 slab (3.9-4.3) outside the atrium and the entry void | — |
| **user 2nd / NEU First "F1"** | **4.30** | **+3.55** (4.15 above L1) | **QP upper floor**: west strip (4-tops, window 2-tops), south strip (red couches, booth), north lounge (red sofas, dark seats); **gallery edge** round the atrium (glass balustrade, counter rail); **curved balustrade** over the entry hall; **WA mezzanine** (own area, reached by the WA glass stair; link to the Quad side NOT FOUND); elevator bridge; **Gallery 360 → Ell** leaves the lounge's NW corner. East of u 29.3: closed (CIE 144 / LGBTQA 101 positions NOT FOUND) | **yes** |
| WA ceiling | 7.0 | — | WA upper glass top 6.8 | — |
| F1 ceiling | 8.1 | — | under the NEU Floor 2 slab | — |
| user 3rd / NEU **Floor 2** | 8.5 | — | Ballroom, 228A/B, dance 242 (positions NOT FOUND): atrium balcony ring only | no (visible) |
| user 4th / NEU **Floor 3** | 12.5 | — | McLeod Suites, 333, 348: atrium balcony ring only | no (visible) |
| NEU Floor 4 | — | — | not in the atrium (photos/panorama: gallery + 2 rings) | not built |
| skylight | 16.6 | — | over the atrium void (main roof 16.7, high box 21.0) | — |

**Below-grade decision: lift the door landings, keep L1 at 0.15 (no `belowGrade()` wrapper).**
- The engine's `walkable.heightAt()` starts from 0, so a floor at −0.45 needs a wrapper like Snell's `belowGrade()`.
  That only fixes walking. The game ground plane at y 0 would still be drawn **through the whole Curry footprint**,
  0.45 m above the sunken floor (Snell needed `clipGroundOverShaft()` for one small shaft; clipping a 50 × 58 m footprint +
  the WA is lane-A ground work). Lane-A request #14 is the proper engine fix and is not done.
- Raising the outside door landings (lane A) is not needed for gameplay: doors are teleports (`out` 0.15 outside →
  `in` 0.75 inside), and `doors.js` accepts |dy| < 3.
- So the interior builds a **landing at 0.75 inside each door** and **4 risers × 0.15 down** to L1. Cost: from inside,
  the bottom 0.6 m of the exterior's door leaves sit below the landing (seen only when looking back at the doors).
  Optional lane-A polish (not requested in #20): a 4-riser stoop outside each door so the outside sill matches 0.75.
- Everything else keeps its r3 L1 height (0.15), so the accepted L1 geometry (food court, Starbucks, WA tiers) survives.

## 4. Street entrances (r4.1; exterior door positions are authoritative)

| Door | In-point (plan / world, y) | Lands on | The "sunken" part | Evidence |
|---|---|---|---|---|
| Canopy NW (main) | u 6.0, v 52.0 / (108.12, 64.83), **0.15**, yaw −2.65 (faces the U-stair foot, −v) | L1 entry hall; `u_stair_1` foot at v 50.91 | steps + ramp **outside** in a sunken forecourt → lane A (#20 d) | **user** + P5 |
| NW court | u 8.2, v 42.9 / (114.36, 71.82), **0.6** | inside landing [7.0, 8.8, 41.8, 44.0] at 0.6 → `step_nw_court` [8.8, 9.64, 41.8, 44.0] 3 × 0.15 → L1 | exterior court landing (lane A, 0.6) | exterior; layout NOT FOUND (minimal) |
| South (Snell Quad) | u 25.4, v 1.2 / (149.22, 100.44), **0.15** | L1 south strip | "a slope" (user, door not named) + S3 "ramp and stairs within Starbucks" → probably here; **ramp position NOT FOUND**, not built (flat game ground) | user + S3 |
| Southwest | u 1.2, v 6.0 / (125.62, 107.64), **0.15** | L1 | NOT FOUND | — |
| West Addition | u −10.3, v 27.6 / (105.28, 94.04), **0.15** | WA bottom tier (L1) | NOT FOUND | — |

## 5. Vertical circulation (every link between floors)

| id | From → to | Risers × rise, going | Rect [u0, u1, v0, v1], rises toward | Source | Status |
|---|---|---|---|---|---|
| `step_*` (r4: 5 doors) | — | — | — | — | **withdrawn in r4.1** except `step_nw_court` (0.6 → L1, 3 × 0.15) |
| **`u_stair_1` + landing + `u_stair_2`** (r4.1) | **L1 → u_land 2.225 → F1** | 2 × 12 × 0.1729, going 0.28 | 1: [5.05, 7.3, 47.55, 50.91] −v; landing [2.6, 7.3, 46.3, 47.55]; 2: [2.6, 4.85, 47.55, 50.91] +v | **user** (canopy entrance; 2 flights, 180°) + **QP** footprint | **build (main stair)**, layout INFERENCE §5.1 |
| **`curved_stair`** | **L1 → F1** | 23 × 0.180, 0.28 (single flight) | [18.35, 21.52, 33.85, 40.29], +v; world foot (128.9, 74.3) → top (125.9, 68.6) | **QP** (pit NW corner, top end ±0.6 m) + **P1/P2** (one flight ~18-22 risers, dark carpet, frameless glass, stainless rail, open) + **panorama Curry-Atrium** (yaw −110: the same flight beside the bleachers, rising to the gallery) | **build (main sourced stair to the 2nd floor)** |
| `pit_stair` | L1 → bleacher top 1.75 | 10 × 0.16, 0.36 | QP [12.58, 16.22, 27.54, 29.83], −u | QP + P1/P2 (aisle steps with rails) | build |
| bleachers | L1 → 1.75 | 4 tiers × 0.40 (seats) | QP u 12.5-16.3 | QP + photos + panorama | build (quad) |
| **`wa_stair`** | WA mid 0.6 → **F1** (mezzanine) | 23 × 0.161 (r2 single flight) | [−2.6, −1.0, 29.0, 38.4], +v | **P3** (open glass stair, green-lit glass treads, WA dining → mezzanine); r2 compare accepted. **P3 shows 2 flights + landing; WM/WP draw a ~90-100° turn at the N end; plan position LOW (±3-4 m)** | keep r2 geometry; shape/position = question Q1 |
| `wa_tier_steps` | WA 0.15 → 0.6 | 3 × 0.15 | [−3.9, −3.3, 16.9, 40.7], +u | WP | keep |
| `wa_quad_n` | L1 0.15 → WA mid 0.6 | 3 × 0.15, 0.28 | [0.3, 1.14, 38.6, 40.5], −u | WP dash-dot route at the N end | rebuild (was 0.6 → 1.75) |
| `elev_atrium` | L1 ↔ F1 | — | QP box [13.98, 17.0, 12.17, 16.95]; F1 bridge [11.64, 13.98, 13.6, 15.6] | QP + P2 + S2 (glass elevator); **stops and bridge NOT FOUND** (L1 + F1 assumed, needed) | build, flagged |
| `link_drop` | Ell foyer 2.575 → F1 (game artifact) | 11 × 0.157, 0.28 | [7.4, 9.8, 101.42, 104.5], −v | none: forced by the flat game ground (§6) | build, flagged |
| user's 180° two-flight stair | | | | r4: NOT FOUND → **r4.1: the user says A (canopy entrance)** = `u_stair_1/2` above | built |
| `entry_stair` (r1-r3 reading of the QP wide stair) | | | | replaced by `u_stair_1/2` | removed |
| withdrawn | `sw_steps`, `s_steps`, `court_steps`, `lounge_stair`, `entry_stair` (as built), `wa_quad_s`, `u_stair_a/b`, `link_steps` | | | inferred in r3/r3.1, no source | **removed** |

No escalators (none in any source). The F1 → Floor 2/3 stairs are not walkable (not modelled). The panorama shows a
glass-railed stair from the gallery up to the first balcony ring on the north-west side (yaw −150, pitch 20): visual
only, position not measurable at 512 px → not built.

**(r4, superseded by r4.1: the U-stair is built)** 2nd floor reachability without the 180° stair: `curved_stair` (open, sourced), the WA glass stair (to the
mezzanine part of F1 only; mezzanine ↔ Quad F1 link NOT FOUND) and the glass elevator. The Ell link starts on the
Quad side of F1 (north lounge), reached by `curved_stair` or the elevator.

### 5.1 The canopy U-stair (r4.1): evidence and inference
- **Position (user):** "A: right inside the red-canopy main entrance", the candidate shown on the plan sketch = the QP wide stair.
- **QP p8** (crop `research/raw/interiors/curry-student-center/stair/crops/qp_canopy_stair_x3.png`): treads are drawn as lines of
  constant v spanning **u 2.0-7.3 (5.3 m)**, split into 3 lanes by 2 handrails (u ≈ 3.7 and 5.5); **6 treads at ≈ 0.31 m**
  between **v 48.5 and v 50.86**, dotted lines at both ends; the canopy double door is just north (v 51-53) on the west wall;
  the curved bench starts at the stair's east end (8.91, 48.32). QP fit ±0.45 m.
- **Form (user):** two flights, 180° turn, one full storey (L1 0.15 → F1 4.3 = 4.15 m → 24 risers × 0.1729).
- **Reconciliation (INFERENCE, flagged):** QP is a plan cut at the upper floor, so it shows the treads of BOTH side-by-side
  flights in the same v band. The well is the QP footprint clipped to the interior: u 2.6-7.3 (inset 0.3 from the canopy
  block's west wall) × v 46.3 (court wall, inset) → 50.91 (QP north dotted edge 50.86). Two flights of 12 × 0.28 = 3.36 m
  (v 47.55-50.91) + a 1.25 m mid landing (v 46.3-47.55) fill it exactly. Flight 1 on the east half (u 5.05-7.3) rises −v
  from the entry hall (QP's drawn direction, toward the court side); flight 2 on the west half (u 2.6-4.85) rises +v back to
  F1 at v 50.91; 0.2 m well. QP's 3 lanes (1.75 m) become 2 × 2.25 m flights: conflict noted, the user's form wins.
- **Arrival:** `f1_arrival` [2.6, 7.3, 50.91, 57.1] over the entry hall (the canopy door, 3.2 high, sits under the 3.9
  slab), leading to the lounge round the north end of the curved bench (gap v 55.67-57.1) and straight to the Gallery 360
  opening (u 7.4-9.8, v 57.4).
- **Open (G1):** which flight comes first, the landing depth and the number of lanes are not shown in any source; one photo
  from inside the canopy doors would settle it.

## 6. Curry ↔ Ell indoor connection: Gallery 360 (r4)

- **Start (Curry):** F1 north lounge, NW corner: the opening in Curry's north party wall at **u 7.4-9.8, v 57.4, y 4.3-7.0**
  (world (106.80, 59.41) → (108.92, 58.28)). Sources: S7 "north side of the first floor … Gallery 360"; S6 "Gallery 360
  is on the first floor of the Curry Student Center (enter through Curry or Ell)"; the Ell/Blackman packet puts the
  "Gallery hallway" on the auditorium's **west** side, i.e. Blackman's west wing (Curry u 2.3-9.9; the auditorium block
  starts at Curry u 9.8, E11). The exact door detail is NOT FOUND; the opening keeps the r3.1 u-range (corridor against
  the auditorium wall).
- **Path:** north through Blackman's west wing, **flat at F1 4.3** (panorama ell-gallery360: one level, no steps in view),
  ceiling 7.0 (wing roof deck 7.2 → 2.7 m clear; r3.1 rejected 5.2 for headroom, 4.3 fits). Walk zone u 7.4-9.8.
  West of it, behind floor-to-ceiling glass (S5, panorama), the **display zone** u 2.6-7.4 with art on the old wall and
  daylight windows (= the wing's west facade). East side (u 9.8, auditorium wall): white art walls with picture lights.
  Dark speckled tile floor, white/grey coffered (waffle) concrete ceiling, track lights, one upholstered bench (panorama).
  A "larger room at the end of the hall near Blackman Auditorium" (S6): position NOT FOUND, not built.
- **Arrival (Ell):** Ell's only level there is the foyer / `corridor_w` level **2.575** (ell-hall plan.json). In the game
  the ground is flat, so Curry F1 (4.3) is 1.725 m above Ell's foyer, while in reality Ell's foyer is above the concourse
  (Ell packet) and both buildings sit on sloping ground. The game-only difference is taken by **`link_drop`, 11 × 0.157,
  at the Ell end** [7.4, 9.8, 101.42, 104.5] (keeps the gallery flat as the panorama shows), foot landing
  [7.4, 9.8, 104.5, 105.45] at 2.575, then through Ell's south face into a new `corridor_w` south leg.
  Real steps on this route: S5 "walked down toward the corridor", Ell packet "concourse below the foyer, wheelchair access
  at the stage end" → they exist, position NOT FOUND.
- **Ell side (lane B Ell team; Ell is ACCEPTED, changes assigned by the coordinator):**
  1. New piece "corridor_w south leg": Ell u **8.5-10.9** × v **15.6-20.9**, floor 2.575, ceiling 5.4, `corridor_w` finish.
  2. Open `corridor_w`'s south wall over u 8.5-10.9.
  3. Opening in Ell's inner south wall at v 20.9, u 8.5-10.9, 2.4 × 2.8 m (no leaf, or a pair parked open).
  4. WALK_ at 2.575 over the leg out to v 21.2 (0.3 m overlap with Curry's `link_foot`).
  5. No change to Ell's doors or registry. (Identical to r3.1: the arrival level did not change.)
- **Lane A: requests.md #20 (r4 values).** Curry north party wall: hide + cut collider u 7.4-9.8 at v 57.4, **y 4.3-7.0**.
  Blackman: collider gaps at its south edge (Blackman u 5.1-7.5, v 48), **y 4.3-7.0**, and its north edge (Blackman u 5.1-7.5,
  v 0), **y 2.575-5.4**; hide any render faces inside the wing over Curry u 2.6-9.8 (the corridor brings its own walls).
  Ell exterior: collider gap in the south face at Ell u 8.5-10.9, y 2.575-5.4 (unchanged).
- Engine: interiors' colliders/walkables are global, so Curry → Ell is walked with no teleport; `cullRadius` 110 covers it.

## 7. Open points / questions for the user
1. ~~Q1~~ answered (r4.1): canopy entrance. Old text: **Q1 (blocking the 180° stair):** which stair is the two-flight 180° stair? A = right inside the red-canopy main
   entrance (QP draws a 6.2 m wide stair there), B = the West Addition glass stair (green-lit glass treads), C = elsewhere
   (nearest landmark). Not built until answered.
2. ~~Q2~~ answered (r4.1): canopy steps outside; "the other one is a slope" (door not named, probably south). Old text: **Q2:** the 4 steps: inside the door at all 5 street doors? P5 shows the main canopy door's steps **outside**, in front
   of the doors. Is there a ramp next to them (S3 says Starbucks has "ramp and stairs")?
3. Q3: user does not remember (r4 kept). Old text: **Q3:** Gallery 360: is it on the same level as the 2nd-floor tables (no steps between them), and where do the steps
   toward Ell's lobby come (at the Ell end, at the Curry end, or none)?
4. (atrium r4) The Curry-Atrium panorama shows the void's east part capped low by a white coffered ceiling with red panels
   (one storey above the gallery) and the west part rising past 2 rings to the skylight. Modelled with the split at the middle
   `columns_sq` row (u ≈ 21.1) and the low ceiling at F1_ceiling 8.1: visual only, pano-derived (±1.2 m). Camera position
   conflict: the bleachers (QP u 12.5-16.3) vs a distance reading of u ≈ 20-21.
5. Heights are not measured (G2 in stair-research.md): F1 4.3 rests on the exterior slab band + photo ranges.
6. (quad r4, resection) Six columns fit a camera only up to the column-grid lattice, and on every candidate the curved stair's
   rise comes out mirrored (observed rising to the right; the plan predicts left). The residual is ≥ 1.6 m, so the camera
   is NOT settled. The L1 furniture under the F1 strips stays NOT FOUND. The plan keeps the stair rising +v, because its top
   must meet the F1 north gallery (curved_stair_top v 38.98-40.29). The same handedness conflict appeared in r1 (photos
   neu_m041v018x, curry-sabo). Open; it needs a full-resolution panorama or an on-site look.
8. (addition r4) The Curry-West-Addition panorama shows ~6 red piers at an even pitch (≈ 4.6 m if D 7.5 m) under the mezz
   edge, with tops at the mezz fascia. The WP text says "three columns mid-house", so the plan keeps 3 at 7.5 m on u -3.0;
   the panorama count/pitch is NOT FOUND (no known distance, the camera yaw is unresolved). The same panorama shows red
   food-counter signage down the yaw-0 aisle at ~15-20 m; the stalls stay at the OSM/QP east-wing positions.
7. Exterior brick on u = 0 / u = 4.8 (requests #10) and the opaque WA glass (#13): unchanged.
