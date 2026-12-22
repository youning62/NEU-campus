# READY FOR REVIEW: Ell Hall r3, zone STAIRS (stairs specialist, 2026-12-22)

Files: `assets/blender/interiors/ell-hall/zone_stairs.py` (new geometry), `zone_corridors.py` (r2 stair cores removed,
minimal), this file. Brief: `zone-stairs.md`, `r3-brief.md` §3.3/§4/§6. Scratch build: `.agent/ell-r3-st/`.
Photos used (reference only, never committed): U8, U9, U10, U17–U21, U30–U32.

## 1. Handover lines (exact, Ell plan u, v; y = floor). Walkables overlap the neighbour by 5 cm.

| interface | where | for | what the neighbour does |
|---|---|---|---|
| **E top: "1" door** (Stair 1 hall ↔ elevator lobby) | opening u **42.64–43.64** in the hall's north wall **v 9.75–9.95**, floor **y 1.75**, head 1.75 + 2.20; centre world (109.86, −9.41). `WALK_STR_E_1` reaches v 9.70 | **lobby** | build the elevator lobby at 1.75 north of v 9.75 (its south wall face = 9.75, east end u ≤ 46.04) with a walkable up to v ≥ 9.80 over u 42.64–43.64; the stairs zone owns the wall v 9.75–9.95 (u 42.24–46.04) incl. the teal frame + black leaf. U9: elevator ahead at the passage's east end, this door in the right-hand (south) wall just before it |
| **E bottom: "B" opening** (Stair 1 hall ↔ Ground corridor) | B landing u **42.44–43.38** (open over u 42.44–43.52), corridor face **v 12.90** (= OSM axis − GW/2 at u 44.14), **y 0.15**, world (111.11, −6.62). `WALK_STR_E_B` reaches v 12.95; dark threshold lip v 12.70–12.95 (+6 mm) | **ground** | no north wall and no ceiling edge over u 42.24–46.04: the stairs zone owns the west wall (u 42.24–42.44), the white half wall + newel (u 43.52–45.84, v 12.70–12.90, top 1.14→1.99) and the bulkhead (v 12.70–12.90, y 2.45→4.45). Ground ceiling stops at v 12.90 there (done in the current zone_ground.py: `STAIR1_HALL`) |
| **W top: gallery doors** (print gallery ↔ west passage) | opening v **6.80–8.40** in the gallery east wall **u 4.60–4.80**, floor **y 1.75**, head 1.75 + 2.20; centre world (74.90, 6.90). `WALK_STR_W_door` reaches u 4.85 | **lobby** | the west passage (poppy painting, U17) at 1.75 must reach u ≤ 4.80 with floor over at least v 6.80–8.40 (passage band ~6.2–9.4 assumed). Black double doors are held open into the gallery (stairs zone) |
| **W bottom: "B"** (west flight ↔ west vestibule) | B landing u **0.60–2.00**, v 11.39–12.23; vestibule north face **v 12.23** (axis at u 1.3 − 1.70), **y 0.15**, world (73.93, 12.68). `WALK_STR_W_B` reaches v 12.28; lip v 12.18–12.28 | **ground** | north wall of the vestibule open over u 0.60–2.00 (stairs' red east wall is u 2.00–2.20, white west wall u 0.40–0.60); vestibule ceiling 2.40 meets the stairs' bulkhead (v 12.18–12.38, y 2.40–2.70). Done in the current zone_ground.py (`STAIRW_OPEN`) |

No change to `zone_lobby.py` is needed from the stairs zone; the lobby specialist only has to bring the passages / elevator
lobby to the two top lines above.

## 2. Positions: method and confidence

### 2.1 Why both stairs are NORTH of the Ground corridor (S, by construction)
The game lobby is only 1.60 m above Ground (r3-brief §4). So no floor at 1.75 can cross the Ground corridor band
(v ≈ 12.2–16.3, axis from OSM, width 3.4 from the U29 solve). Every 1.75 space (the lobby, the E–W passage, the elevator lobby,
the gallery) is north of that band, so each stair must rise **north** off the corridor's north wall. For the U-turn this also
means the flights run E–W, parallel to the corridor: a U-turn rising north would bring its top back to the corridor wall.
In reality both stairs are full storeys (≈ 24 risers) and their 1st-floor ends sit over the Ground corridor. The game
can't do that (the same compromise as `link_drop`).

### 2.2 East = Stair 1 (position L, layout M)
- **Hall u 42.24–46.04 × v 9.75–12.90** (interior 42.44–45.84 × 9.95–12.70):
  - east end = Ell's east inner face (S);
  - west wall = the end plane of the r2 foyer-level corridor E (u 42.24), whose closed Eend door stays (L);
  - north wall = the south wall of the elevator lobby (L).
  - The site is the east end of the lobby's E–W passage (U10: the passage runs east to the elevator; U9: the stair door is
    in the elevator lobby's right-hand wall next to the elevator). It is also the TMAP / r2 east-core site.
- **Layout from the photos (M):**
  - U8 (just inside the door, looking east): door wall on the left, the down flight ahead-left → "1" landing at the west end
    of the north strip, upper flight descending east;
  - U32 (on the upper flight, looking down): red end wall with "TU ↙" + EXIT ahead, X-lattice on the right → half landing
    at the east end, lower flight on the south side;
  - U31 (at "B", looking up): flight rising away to a red landing wall with "EL"; open on the right toward the corridor,
    with a white newel / half wall → lower flight in the south strip rising east, its south side a half wall open to
    the corridor.
- **Flights:**
  - lower: 5 risers at u 43.52 → 44.64;
  - half landing: u 44.64–45.84, y 1.039;
  - upper: 4 risers at u 44.64 → 43.80;
  - "1" landing: u 42.44–43.80;
  - strips: north v 9.95–11.25, spine 11.25–11.37, south 11.37–12.70.
- **Known deviations (documented, not fixable at 1.6 m):**
  - The up-flight from "1" to floor 2 (U8, right side) would stand over the B landing with < 1.6 m headroom, so it is
    **omitted**.
  - U31's elevator is to the right of the foot. The ground zone placed the elevator at u 39.9–41.5 on the south wall (its
    U30 solve), so it is behind-right of the foot. A ground decision; for U31 it would be better at u ≥ 43 on the south wall.

### 2.3 West stair + print gallery (position L–M, layout M)
- **Flight u 0.60–2.00** against Ell's west inner face:
  - 9 risers from v 11.25 (first) to 9.01 (top), rising north (−v);
  - B landing v 11.25–12.23 off the west vestibule (ground, U21);
  - the junction square u 2.7–7.1 (tunnel zone) is untouched.
- **Gallery u 0.60–4.60 × v 4.95–9.01** at 1.75. U18 is reproduced with the camera in the NW corner looking SE: far wall
  with prints, black double doors held open on the left wall near the far corner, the passage beyond running east (= left),
  track lights and a flush dome light.
  - U19: from the flight, prints straight ahead (gallery north wall), red wall with the big EL graphic on the right.
  - U20: from B, white wall with the black "B" sign on the left, red wall right, window top-right, low tile ceiling with a
    lit panel, then a bulkhead up.
- **Known deviations:**
  - (a) U20 shows the flight turning left at a red end wall (the real stair is 2 flights, "STAIR 2"). Here it is straight
    9 as the brief asks, so from B the top shows the gallery prints, not a red end wall.
  - (b) In reality the U20 window is very likely the sunken-areaway window on Ell's west face (SV sKdpKY, v 15.0–16.3). That
    means the real lower flight rises SOUTH along the west face. A south-rising flight cannot reach a 1.75 gallery without
    crossing the corridor band (2.1), so the flight is mirrored to rise north. The window is kept on the right (east, red)
    wall as in the photo. There it backs onto unmodelled space, so it is drawn as a lit pane, not glass (conf L).

## 3. Geometry / walkability
- **Steps:**
  - rise 1.60 / 9 = 0.1778, going 0.28 → pitch **32.4°**;
  - ramps (`STAIR_STR_*`) run half a going past the first and last riser, so they meet both landings at exactly their
    heights (no bump);
  - tread centres sit on the ramp.
- **Headroom (≥ 2.1 everywhere):**

  | place | headroom (m) |
  |---|---|
  | E "1" landing | 2.70 |
  | E half landing | 3.41 |
  | E B threshold under the bulkhead | 2.30 |
  | W B landing (low ceiling) | 2.45 |
  | W tread 1 under the bulkhead edge | 2.23 |
  | W gallery | 2.90 |
- **Colliders:**
  - walls;
  - spine (up to 1.75 + 0.95, so it blocks both levels);
  - corridor-side half wall (to 2.45);
  - the 3 open door leaves;
  - the wall under each top opening, with its top below the passage's feet + 0.3 so it does not block there.
- **Walk test** (a Python replica of glb.js + engine.js + player.js: radius 0.35, step 0.55, snap 0.25, gravity), on
  the full scratch build with the current ground/tunnel working copies, plus stand-in 1.75 passages (the lobby has none yet):

  | route | result |
  |---|---|
  | E down: passage → "1" → half → B → corridor | PASS, 1.75 → 1.04 → 0.15, 2.5 s |
  | E up | PASS |
  | W down: passage → gallery → flight → vestibule | PASS, 1.75 → 0.15, 2.4 s |
  | W up | PASS |
  | blocked as intended (8 cases) | spine from B and from "1"; half landing → corridor; corridor → lower flight; "1" → west wall; gallery south wall; flight east wall; vestibule north wall east of B (ground) |

  Script: `/tmp/claude-0/s/203145362774/scratchpad/tools/runwalk.py` (scratch).

## 4. zone_corridors.py (minimal change)
- **Removed:** the r2 inferred stair cores W/E: floor, ceiling + cap, light, walls N/S/O and `COL_CORRIDORS_core{W,E}_wall{N,S,O}`.
- **Kept:** the corridor's closed **Wend / Eend double doors** and `COL_CORRIDORS_{W,E}_end`. Their wall is now trimmed to the
  corridor end (v 12.80–15.80 instead of 10.2–18.3), so it does not reach into the Stair 1 hall or the gallery. No door
  opens onto nothing: both stay closed, foyer-level dead ends.

## 5. Materials (local, prefix st_; the lead merges them or maps them to r3 keys)

| key | hex | source |
|---|---|---|
| `st_teal` | #5f9ea3 (rough 0.45, metal 0.2) | U32 lattice raw #57868b/#4f7979, U8 newel #60969c, door frame U8 #576a71: a greyish turquoise. Clearly duller than the ground zone's elevator teal `gr_teal_steel` #1aa3a6, so not merged with it |
| `st_grey` | #bdbab2 | U18 gallery walls raw #968d7d/#7a7262 under warm track light → light neutral grey |

- **Reused:** `tunnel_carpet` (treads, landings, gallery), `red_paint` (red walls, "1" plaque, EXIT letters),
  `plaster`, `ceiling` (graphics, signs), `door_wood` (oak rails, print figures), `dark_marble` (black doors, frames, B
  sign, skirting), `step_marble` (nosing bands, silver STAIR 1 sign), `floor_marble` (print mats), `glass`, `downlight`,
  `corridor_floor` (west B landing).
- **Count:** lobby + foyer + corridors + fixtures + stairs = 20 materials. With the tunnel/ground locals the full build
  reads **24 > 20**: the lead's merge decision (LEAD_GUIDE limit).

## 6. Budget (zone stairs)
- **Visible tris: 3,419** (≤ 12k; brief ≤ 8k). Graphics and text are single-sided flat faces on the double-sided materials.
- **GLB increment: +205 KiB** (lobby+foyer+corridors+fixtures 665,288 B → + stairs 875,168 B; compacted) ≤ 0.3 MB / 250 KB.
- 101 visible objects before `compact()` (joined into ELL_visual); 23 helpers.

## 7. Compares (not committed, `research/raw/interiors/ell-hall/compare-stairs-<n>.png`; photo left, game right)

| n | photo | game pose (plan u, v, feet y, look) | reading |
|---|---|---|---|
| 1 | U20 | (1.30, 12.15, 0.15) north | B sign left, red wall + window right, low ceiling + lit panel, flight to the gallery (deviation 2.3a) |
| 2 | U19 | (1.30, 10.40, 1.0) north | prints ahead, track lights, red EL wall right |
| 3 | U18 | (1.20, 5.50, 1.75) SE | prints on 3 walls, open black double doors on the left, track + dome light: close match |
| 4 | U31 | (42.75, 12.75, 0.15) east | flight to the red landing wall with "EL", white half wall right, lattice left |
| 5 | U32 | (43.95, 10.60, 1.75) east, down | red end wall: "Northeastern Tunnels", TU ↙, zigzag, EXIT; lattice right |
| 6 | U8 | (42.95, 10.05, 1.75) east | teal door frame left, down flight beyond; no up-flight (2.2) |

Shots were taken with `SHOT_SLOTS=1` in the scratch copy `/tmp/claude-0/s/203145362774/scratchpad/ell-st`
(`--only=ground,ell-hall --q=noglb`). The passage / elevator-lobby side is still open (lobby zone not built there yet).

## 8. Open items for the lead
1. Lobby: bring the E–W passage / elevator lobby to the two top lines in §1. Without them, the black doors open onto
   nothing at 1.75.
2. Ground (FYI, its call): the elevator sits west of the Stair 1 foot. U31 wants it to the right of the foot (u ≥ 43, south
   wall).
3. Materials: merge or map `st_teal` / `st_grey` (§5).
4. The 1→2 up-flight at "1" and the west stair's left turn are omitted / straightened by the 1.6 m compression (§2.2, §2.3).
   Both could come back only if the lobby were raised, which r3-brief §4 rejects.
