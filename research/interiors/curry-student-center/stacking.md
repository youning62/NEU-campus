# Curry Student Center: vertical stacking study (r3.1, 2026-12-19; r3 2026-12-18)

> **r3.1 correction (2026-12-19), supersedes r3 where they differ.** Asked directly, the user said the climb from their
> 1st floor to their 2nd floor is **"一整层，两段楼梯，转180度的": one full storey, two flights with a 180° turn**. So the
> user's 2nd floor is **NEU Floor 2 at 5.2**, not the Indoor Quad upper deck at 1.75. The Quad's pit (0.15) and upper
> deck (1.75) are both part of the user's **1st floor** (NEU "first floor" = a split level, the packet's "2 levels").
> Walkable: L1 0.15 + deck L2 1.75 (user 1st) and **f2 5.2** (user 2nd: seating, gallery around the atrium, Ell link).
> The Ell link now leaves the f2 north strip and drops 16 risers to Ell's foyer level just inside Curry's north wall (§6). The new main
> U-turn stair is `u_stair_a/b` (§5). §2, §3, §5, §6 and §7 below are updated.

Why this file exists: r1/r2 modelled Curry as one "entrance level" (a pit at 0.0 and one upper level at 1.05), with the
food court, Starbucks/afterHOURS, Crossroads and the Market all on that upper level. The user, who knows the building,
says this is wrong:
- from the street you enter the **1st floor**, which has afterHOURS and the food and dining areas;
- stairs and elevators go up to the **2nd floor**, which has tables and chairs and the **indoor route to Ell Hall**;
- there are several floors above that.

This study re-reads every source. **Result: the sources agree with the user.** The r1 mistake was in the levels, not in
the plan outlines: the plan traces (QP/WP fits, rooms, furniture) remain valid.

Frames used below:
- Plan (u, v): `assets/blender/interiors/curry-student-center/georef.py`. u runs ENE along the south facade; v runs NNW.
- World y: metres above the game ground. Every exterior door sill is at 0.15.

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

## 2. Reconciliation (user vs sources)

1. **NEU's room names count floors from the Huntington Ave / Ell Hall side.** afterHOURS and Crossroads are on the
   "Ground Floor" (E1, E2). The Indoor Quad and the West Addition are on the "first floor" (E3, E4). The Ballroom and the
   2nd Floor Suites are on "Floor 2" (E5), then Floors 3 and 4 (E6, E7). That gives the stack
   **Ground < First (a split level) < 2 < 3 < 4**.
2. **The user's "1st floor"** is NEU's Ground floor at street level. It holds afterHOURS + Starbucks, the food court,
   dining, the Indoor Quad **pit** (the pit is dining/event seating at food-court level, E8), Crossroads + the bookstore
   (with the tunnel entrance), the canopy entry hall and the West Addition's ground floor.
3. **(r3.1) The user's 1st floor also includes the Indoor Quad's upper deck** (NEU "first floor", 1.75). The packet
   puts the whole Quad (pit + upper floor) on one named floor (E3), and QP joins them by 8-10 treads + bleachers (E8):
   a split level, not a storey. The deck has the 140 table seats on the west/south/north strips, the lounge and kiosk.
4. **(r3.1) The user's 2nd floor is NEU Floor 2 at 5.2**: one full storey (5.05 m) above the street level, climbed by
   a two-flight 180° stair (user). Evidence that fits: the exterior's "2nd-floor" windows 5.0-7.4 (E12); photo E9 shows
   people at an upper balcony rail roughly a full storey above the pit; Floor 2 holds the Ballroom and the 2nd Floor
   Suites "directly across from the CSC Ballroom" (E5), so it has corridors/seating between them; NEU numbers Ell's
   entrance floor "Floor 2" too (E10), which matches the user's "2nd floor has the route to Ell Hall".
5. **The user's "several floors above"** are NEU Floors 3 and 4 (and the WA roof terrace), seen through the atrium.

**Conflicts (stated, not overridden):**
- r3 put the user's 2nd floor at the Quad deck (1.75). That was a lead inference, not a source statement; the user's
  "full storey" rules it out. No source contradicts the user.
- **Ell level:** in the game, Ell's Floor 2 (entrance) is at 1.75 / foyer 2.575 (terrace 1.6 above a flat ground), while
  Curry's Floor 2 is at 5.2. Same NEU floor name, ~2.6 m apart in the game. In reality the ground very likely rises from
  Curry's street doors toward the Krentzman Quad side (Ell's level 1 is a semi-basement, E10; QP draws no inside stairs
  at the S/SW doors, §7-1). The game's exterior is flat, so the link absorbs the difference with 16 risers (§6).
- **No source shows the 180° stair.** None of the packets (Ballroom-CSC_Layouts, 2nd Floor Suites, Ballroom, Indoor
  Quad, West Addition, General Cost) draws a stair between the Quad and Floor 2. Its position is a lead decision (§5)
  and should be confirmed by the user.

**r1 errors (now corrected):**
- The food court, Starbucks/afterHOURS, Crossroads, the Market and the back of house were put on the upper floor. They
  belong at pit/street level (E1, E2, E8).
- The upper floor was only 1.05 above the pit (7 risers of 0.15). The QP tread counts (E8) and the bleachers (E9) give
  about 1.4-2.4 m. **1.75 is chosen**: it is inside that range and level with Ell (E10).
- Nothing linked Curry to Ell.

## 3. Floor table (r3.1)

| Floor (user / NEU) | World y | Floor-to-floor | What is on it | Walkable? |
|---|---|---|---|---|
| **user 1st** / NEU Ground, "L1" | **0.15** (= every exterior door sill) | 5.05 to f2 | Canopy entry hall; S vestibule; SW and NW court landings (court 0.6); **Indoor Quad pit** (dining tables, TVs, foot of the bleachers); **food court** (6 stalls, the Market) + seating; **Starbucks + afterHOURS** (SE); **corridor_e → Crossroads + bookstore**; back of house (closed); WA bottom tier; foot of the **main U-turn stair** | yes |
| WA middle tier | 0.60 | — | West Addition middle tier | yes |
| **user 1st (upper deck)** / NEU "First floor", "L2" | **1.75** | 3.45 to f2 | Indoor Quad upper deck: west strip (2-/4-tops), south strip (counter rail over the pit), north lounge (red sofas), kiosk top with the elevator door, bleacher tops. A split level of the user's 1st floor (8-10 treads), **not** the user's 2nd floor | yes |
| WA mezzanine | 4.30 | — | West Addition mezzanine (long tables, screen), via the glass stair | yes |
| Ceilings | 4.80 | — | Flat ceilings over L1 and L2 outside the atrium (Floor 2 slab 4.8-5.2) | — |
| **user 2nd** / NEU **Floor 2**, "f2" | **5.20** | 3.80 | **Walkable plate**: gallery with glass rail round the atrium void, tables/chairs and lounge seating (north strip u 5-26, south strip), corridor between the void and the Ballroom; **Ell link** leaves from the north strip (u 7.4-9.8, v 57.4); f2 bridge to the glass elevator. **Closed/visible:** CSC Ballroom (east block, ~33 × 20 m, double doors + glazing to the gallery), 2nd Floor Suites 228A/B (west side, across the atrium). Ceiling 8.6 | **yes** |
| Roof terrace | 7.4 | — | On the WA deck (Floor 2 by name; §7-3) | no |
| user 3rd / NEU **Floor 3** | **9.00** | 3.80 | McLeod Suites 318-322, CSC 333, CSC 348 (dance), Ops desk | no (visible) |
| user 4th / NEU **Floor 4** | **12.80** | 3.90 | CSI / 434 Scheduling, 4th Floor Suites | no (visible) |
| Roof / skylight | 16.6 / 16.7 | — | Skylight over the atrium void; central high box 21.0 | — |

Fit to the exterior:
- L1 at 0.15 sits behind the ground-floor windows (sill 1.0).
- The ceilings at 4.8 sit behind the blank band.
- F2 at 5.2 sits at the sill of the "2nd-floor" windows (5.0-7.4).
- F3 at 9.0 is the bottom of the strips (9.0-15.6). F4 at 12.8 sits behind the strip's mid spandrel (~12.0-12.6).

The previous f2/f3/f4 values (4.6/8.6/12.5) moved by +0.6/+0.4/+0.3. That gives the 3.05 m clear ceiling the photos
show over the upper floor.

No floor is below grade, so the engine's y ≥ 0 limit (and Snell's `belowGrade()` workaround) is not needed.

## 4. Street entrances (all at sill 0.15, the exterior is authoritative)

| Door | In-point (unchanged) | Lands on | Then |
|---|---|---|---|
| Canopy NW (main) | u 6.0, v 52.0 | L1 entry hall | `entry_stair` (10 risers, rising -v) up to the north lounge L2; under the curved balustrade the hall continues at L1 |
| NW court | u 8.2, v 42.9 at 0.6 | court landing 0.6 | `court_steps` (7 risers, 0.6 → 1.75, rising +u) up to the west strip / lounge L2 |
| South (Snell Quad) | u 25.4, v 1.2 | L1 S vestibule | East through the partition door (v 1.8-3.6) into **Starbucks / afterHOURS** at L1; `s_steps` (10 risers, rising +v) up to the south strip L2 |
| Southwest | u 1.2, v 6.0 | L1 SW landing | `sw_steps` (10 risers, rising +u) up to the south / west strip L2 |
| West Addition (west face) | u -10.3, v 27.6 | WA bottom tier L1 0.15 | `wa_tier_steps` (3 risers) to the middle tier 0.6; `wa_quad_s/_n` (7 risers each) up to the west strip L2; `wa_stair` up to the mezzanine 4.3 |

QP draws no stairs inside the S and SW doors; the real site probably rises toward the south. Because the exterior is flat
at 0.15, the stairs are placed inside. See §7-1.

## 5. Vertical circulation (every link between floors)

| id | From → to | Risers × rise, going | Rect [u0, u1, v0, v1], rises toward | Source |
|---|---|---|---|---|
| `pit_stair` | L1 pit → L2 | 10 × 0.16, 0.36 | [12.58, 16.22, 27.54, 29.83], -u | QP |
| `curved_stair` | L1 pit → L2 north lounge | 10 × 0.16 on the arc | [18.35, 21.52, 35.11, 40.29], +v | QP |
| bleachers | L1 → L2 | 4 tiers × 0.40 (seats; aisle via `pit_stair`) | u 12.5-16.3 | QP + photo E9 |
| `entry_stair` | L1 hall → L2 lounge | 10 × 0.16, 0.28 | [7.3, 9.6, 45.8, 48.6], -v | QP (6.2 m wide in QP; 2.3 m kept) |
| `court_steps` | court 0.6 → L2 | 7 × 0.164, 0.28 | [8.6, 10.6, 41.4, 44.4], +u | exterior + inferred |
| `sw_steps` | L1 → L2 | 10 × 0.16, 0.28 | [1.6, 4.4, 4.5, 7.5], +u | inferred |
| `s_steps` | L1 → L2 | 10 × 0.16, 0.30 | [23.9, 26.9, 1.6, 4.6], +v | inferred |
| **`lounge_stair`** (new) | L2 north lounge → L1 corridor_e (food court, Crossroads) | 10 × 0.16, 0.28 | [26.7, 29.5, 41.0, 43.4], -u | inferred (corridor_e drops to L1) |
| `wa_tier_steps` | WA 0.15 → 0.6 | 3 × 0.15 | [-3.9, -3.3, 16.9, 40.7], +u | WP |
| `wa_quad_s` / `wa_quad_n` | WA 0.6 → L2 | 7 × 0.164, 0.28 | [-1.7, 0.3, 11.2, 13.2] / [-1.7, 0.3, 38.6, 40.5], +u | WP (5 treads drawn) |
| `wa_stair` | WA 0.6 → mezzanine 4.3 | 23 × 0.161 | [-2.6, -1.0, 29.0, 38.4], +v | photo |
| **`u_stair_a` + `u_stair_b`** (r3.1, main stair) | L1 0.15 → landing 2.675 → **f2 5.2** (user 1st → 2nd) | 2 flights × 15 × 0.168, 0.28; 180° turn | a [26.8, 28.5, 47.0, 51.2] +v; landing [26.8, 30.4, 51.2, 53.0]; b [28.7, 30.4, 47.0, 51.2] −v (arrives at v 47.0 on f2). Open stair, no enclosure; f2 slab void [26.8, 30.4, 47.0, 53.4] with glass rail | **user** (2 flights, 180°); position **inferred**: foot off corridor_e (food court / Crossroads end), next to `lounge_stair` |
| **`link_steps`** (r3.1) | Ell link f2 5.2 → Ell foyer level 2.575 (descends northward, inside Curry) | 16 × 0.164, 0.281 | [7.4, 9.8, 52.6, 57.1], rises −v; f2 slab void over [7.4, 9.8, 52.6, 57.4] | inferred (game ground is flat; Blackman wing roof 7.2) |
| `elev_atrium` | glass elevator: L1 (pit door, +u face), L2 (kiosk top, -u face), **f2 (-u face, bridge [11.64, 13.98, 13.6, 15.6])**, F3, F4 | — | QP box [13.98, 17.0, 12.17, 16.95] | QP + photo + BPDA penthouse |

No escalators. (r3.1) The user's two-flight 180° stair is `u_stair_a/b`; no public plan shows it, so its position is a
lead decision to confirm with the user. Stairs from Floor 2 to Floors 3-4 are not modelled (not walkable); only the
elevator serves those floors.

## 6. Curry ↔ Ell indoor connection (exact, r3.1)

- **Route:** Curry **f2 (5.2)** north strip → `link_steps` **16 risers down** (inside Curry, along the north wall) →
  opening in Curry's north party wall at **2.575** → corridor north through **Blackman's west wing** (the "Gallery hallway /
  Ell Concourse", E10/E11) at 2.575 → through Ell's south face into a new south leg of Ell's `corridor_w` → Ell foyer.
- **Why the drop is inside Curry:** Blackman's west wing has its roof deck at **7.2** (walls 7.8, parapet), so a corridor
  at 5.2 inside it would have < 2 m headroom. The corridor therefore runs at Ell's foyer level 2.575 (ceiling 5.4).
- **Curry plan coordinates:** clear corridor u **7.4-9.8** (2.4 m), v **57.4** (Curry north wall) → **105.45** (Ell
  south face). In Blackman's frame: u 5.1-7.5, v 48 → 0 (east part of the west wing, against the auditorium block).
  `link_steps` [7.4, 9.8, 52.6, 57.1] (16 × 0.164, going 0.281): top at f2 5.2 (v 52.6), foot at 2.575 (v 57.1).
  The f2 slab is cut over [7.4, 9.8, 52.6, 57.4] with glass rails on both long sides at f2. The L1 canopy entry hall
  (0.15) passes underneath (stair underside ≥ 2.3 above L1; the canopy in-point u 6.0, v 52.0 stays clear).
  Corridor floor **2.575** from v 57.1 to v 105.45, ceiling **5.4** (= Ell corridor ceiling, under the wing roof 7.2).
- Gallery 360 walls with picture lights; 2 sets of fire doors parked open.
- **Why the link drops 2.6 m:** in the game Ell's Floor 2 entrance level is 1.75 / foyer 2.575 (flat ground), while
  Curry's Floor 2 is 5.2. In reality both are "Floor 2" and the ground rises toward Krentzman Quad; the flat game ground
  forces the drop into the link (§2 conflicts).
- **Exits:**
  - Curry wall opening at u 7.4-9.8, **y 2.575-5.4**. World W(7.4, 57.4) = (106.81, 59.42) → W(9.8, 57.4) = (108.92, 58.29).
  - Ell south-face opening at Curry u 7.4-9.8 = **Ell u 8.5-10.9**, Ell v 20.9, y 2.575-5.4 (unchanged from r3).
  - The Ell plan frame is Curry's shifted by about (+1.07 u): Ell T(6.0, 20.9) = Curry (4.93, 105.46).
- **Ell side (lane B Ell team), exact changes (unchanged from r3; the link still arrives at 2.575):**
  1. New zone piece "corridor_w south leg": Ell u **8.5-10.9** × v **15.6-20.9**, floor 2.575, ceiling 5.4, the same
     finish as `corridor_w`.
  2. Open `corridor_w`'s south wall over u 8.5-10.9.
  3. An opening (no door leaf, or a pair parked open) in Ell's inner south wall at v 20.9, u 8.5-10.9, 2.4 × 2.8 m.
  4. WALK_ at 2.575 over the leg out to v 21.2, so it overlaps the Curry link's landing by 0.3 m.
  5. No change to Ell's doors or registry.
- **Lane A (exterior), request #20 (r3.1 values):**
  1. Curry north party wall: hide the render and cut the collider for u 7.4-9.8 at v 57.4, **y 2.575-5.4**.
  2. Blackman: collider gaps where the link crosses its south edge (Blackman u 5.1-7.5 at v 48) and its north edge
     (Blackman u 5.1-7.5 at v 0), y 0-7.8. The corridor brings its own walls (ceiling 5.4, under the wing roof 7.2).
  3. Ell exterior: a collider gap in the south face at Ell u 8.5-10.9, y 2.575-5.4 (unchanged).
- Engine: interiors' colliders and walkables are global, so the player walks from the Curry interior into the Ell
  interior with no teleport. Curry's `cullRadius` 110 already covers the link (north end ≈ 79 m from the centre).

## 7. Open points (stated, not silently resolved)

1. **S and SW doors.** QP draws no stairs inside them, which suggests the real ground rises toward the south (the doors
   land on the upper floor). The game's exterior is flat (all sills at 0.15), so short stairs go inside. Optional for
   lane A: raise the grade at the S and SW doors to 1.75 with outside steps. The interior would then drop `s_steps` and
   `sw_steps`.
2. **Pit / Quad deck split.** QP alone gives 1.0-1.4 m and the photo gives 1.8-2.4 m; L2 1.75 is kept (1.6 m split). Not measured. (r3.1: it is no longer tied to Ell's level.)
3. **Roof Terrace "Floor 2" on the WA deck (7.4)** vs Floor 2 at 5.2: probably a stair or door from Floor 2. Out of
   scope (not walkable).
4. **Floor 2-4 heights** come from the exterior's window bands, which have no reference on the S and E facades. They are
   provisional and only affect visuals (balconies).
6. **(r3.1) Position of the main U-turn stair** (`u_stair_a/b`): user-confirmed shape, inferred position (no source).
   Ask the user which side of the atrium it is on (by the food court / Crossroads, by the canopy entry, or elsewhere).
7. **(r3.1) Ballroom and 2nd Floor Suites positions** on f2 are inferred (Ballroom size from Ballroom-CSC_Layouts,
   ~33 × 20 m; suites "directly across from the Ballroom").
5. **Exterior brick on u = 0 and u = 4.8** (requests.md #10) and the opaque WA glass (#13) are unchanged.
