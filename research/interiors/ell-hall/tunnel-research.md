# NU tunnel Curry → Ell, Ell Ground Floor and Ell lobby: research (2026-12-22)

Researcher pass for lane B. Nothing here has been modelled. The companion file for the bookstore beside the tunnel is
`research/interiors/curry-student-center/bookstore-research.md`; its source ids U*, GM-*, SV, OSM and LA are reused here.

User (verbatim): "这里是从 Student Center 入口走 Tunnel 走到 ELL Hall。这里我拍了双层的。以及 ELL Hall 的那个狗的雕像。它的设计是这样的，从
ELL Hall 进去以后，左右两边都有楼梯可以下到 Tunnel。…先去把这部分的 Tunnel 给做好，包括 ELL 号的大厅。"

Rule kept: **no guessed positions**. Anything without a source is marked NOT FOUND and listed in §8.

Frames:
- World: x east, z south.
- Curry (u, v): see bookstore-research.md. The tunnel runs +v, NNW.
- Ell (u, v): `assets/blender/interiors/ell-hall/georef.py`. u runs along the north front from the NW corner, v runs south
  from the front face. Ell's south face is v 20.9, which is Curry v 105.45.
- Approximate conversion: Ell u ≈ Curry u + 1.1, Ell v ≈ 126.35 − Curry v (the two frames differ by 0.1° in rotation).

## 1. Sources (besides those in bookstore-research.md)

| id | source | date | rights | gives |
|---|---|---|---|---|
| TMAP | NGN tunnel map `https://news.northeastern.edu/wp-content/uploads/2018/01/tunnels/map.svg` (in the 2018-01-16 / 2021-12-14 tunnel articles). Local: `research/raw/interiors/ell-tunnel/web/tunnels_map.svg`, `tunnels_map_full.png`, crop `tunnels_map_core.png` | 2018 | © Northeastern, reference only | **Schematic, not to scale, rotated with Huntington Ave horizontal.** Red routes with icons for stairs, elevators, restrooms, lockers, FedEx, copier, ATM and accessibility. See §2 |
| NGN16b | news.northeastern.edu/?p=67152 "A photo tour of Northeastern's renovated tunnel system" | 2016-09-05 | © Northeastern | "recently finished redesigning the tunnel system", "large, colorful signage", "new flooring"; "a key painted on the wall to the left of the tunnel's entryway lists the 11 buildings"; locker code "RI 200" = Richards |
| NGN21 | news.northeastern.edu/2021/12/14/avoid-the-snow-slush-and-cold-… | 2021-12-14 | © Northeastern | "One of the primary entrances to the tunnel system can be found next to the entrance to Northeastern's Bookstore"; the 11-building key; "Dunkin Donuts (by Hayden/Richards exit)" |
| NGN26 | news.northeastern.edu/2026/02/09/how-to-use-northeastern-tunnels | 2026-02-09 | © Northeastern | 16,705 ft network, begun with Richards Hall in 1938, finished 1988 (Snell Library). "took the tunnel from Curry Student Center to Richards Hall"; "walked past the bookstore inside Curry … entered a subterranean corridor"; "a short stroll in the tunnel from the Reprographics Center to a Hayden Hall stairway"; "the circuitous walk from the Reprographics Center to Ell Hall and then past Blackman Auditorium"; "The entrance to Ell Hall is red … Hayden's is chartreuse" |
| U8–U33 | User photos `research/raw/interiors/ell-tunnel/user-2026-12-22/photo8…33.jpg` | 2026-12-22 | user | §6 |
| G-ELL | Game shots of the current Ell lobby: `research/raw/interiors/ell-tunnel/game/ell_lobby_s.png` (pose 88.5, 1.75, −7.4, yaw 208), `ell_lobby_e.png` (87.2, 1.75, 0.1, yaw 298), from `dist` built 2026-12-22 00:07 | 2026-12-22 | repo | §7 |

**The tunnel network: 11 buildings.** These come from the key painted beside the CSC portal (U33) and NGN16b/NGN21:
- CB Cabot Gym
- CH Churchill Hall
- CSC Curry Student Center
- DG Dodge Hall
- EL Ell Hall
- FR Forsyth Hall
- HA Hayden Hall
- MU Mugar Hall
- RI Richards Hall
- SL Snell Library
- SN Snell Engineering

Each building has a two-letter roundel code and an entrance colour (Ell red, Hayden chartreuse).

## 2. Route Curry → Ell, and its branches (TMAP + OSM + photos)

TMAP, read against OSM (`src/data/osm.json`, footway tunnel=yes layer −1):

1. **Curry north band** (TMAP: a wide red bar along Curry's north edge).
   - It has a stair icon at each end, a restroom icon, an ATM-like icon on the south side, and exit arrows east (→ Mugar
     side) and west (accessible ←).
   - It matches the r5 Curry corridor along the north party wall: the enclosed two-flight stair by the canopy at the west,
     the enclosed stair and exit vestibule at the east, and the ATM recess.
   - The CSC portal leaves this band at its **west end**, just inside the red-canopy entrance (U33, U27).
2. **Tunnel corridor north along Blackman's west face** (TMAP: the long vertical bar on the west edge of the EL block).
   - OSM centre line: Curry u 3.46 → 3.28, v 58.7 → 112.4, i.e. (102.7, 60.1) → (77.2, 12.9).
   - Length from Curry's party wall (v 57.4) to the junction (v ≈ 112): **≈ 55 m** (OSM). TMAP gives the same: 395 px
     against 540 px for the 69 m Ell + Blackman depth ≈ 50 m.
   - The **bookstore** is on its east side behind glass (TMAP has a store icon there); windows and exterior doors are on its
     west side (bookstore-research.md §4.1).
   - Width: **≈ 3.3 m ± 0.5** (photo proportions only).
3. **Junction at Ell's west end** (OSM (77.2, 12.9) = Curry (3.3, 112.4) ≈ Ell (4.4, 13.9)).
   - TMAP draws a **stair icon** at the corner (west side), and arrows/a stair toward Hayden (HA) just west.
   - U23: the corridor ends at the red **"BLACKMAN AUDITORIUM ← →"** map wall with an oak door, and the carpet stripes turn
     across.
4. **West branch → Hayden / Richards** (OSM (77.2, 12.9) → (55.9, 24.1) → Richards (26.9, 16.6) / Hayden).
   - TMAP: a red bar west with lockers, Hayden stair, then up into Richards (2 stairs and an elevator in Richards).
   - U21 is probably this "old tunnel": grey fire-door pair, sealed-concrete floor, exposed pipes, EXIT signs, a red wall
     with a window in the vestibule before it.
   - NGN26: Reprographics → Hayden stairway is "a short stroll"; the Dunkin' / Hayden–Richards exit.
5. **Ell Ground Floor corridor east** (OSM (77.2, 12.9) → (114.3, −6.4) = Ell v ≈ 14, u 4 → 46). TMAP, west → east along
   the corridor:
   - **North side:** restrooms (2 groups), a **locker bank**, **FedEx**.
   - **South side:** a **copier icon** (NU Reprographics 011), **elevator + stair** at the east end. A door/arrow just west
     of the copier icon (Enabling Engineering / ITS?).
   - The corridor continues east out of Ell to **Dodge** (DG) and **Mugar** (MU, ramp/accessible + stair).

## 3. Ell Ground Floor corridor: room order (photos 28–30 + directory U9 + TMAP)

The photos look **west** (from the east stair/elevator back toward the tunnel). This follows from TMAP: the FedEx box is on
the north side and the elevator on the south side; in U30 the elevator is on the left and FedEx on the right.

Running **west → east**, from the tunnel junction to Stair 1:

| # | north side (left when walking east) | south side (right when walking east) | source | position |
|---|---|---|---|---|
| 1 | (junction: red "BLACKMAN AUDITORIUM" map wall, oak door) | — | U23 | end of the tunnel corridor |
| 2 | restrooms: blue Women/All-gender wall graphic; red accessible Men's wall graphic with "←" | — | U28, U29; TMAP restroom icons on the north | order only |
| 3 | **grey smart-locker wall** ≈ 8–10 m long, white flush doors (= "CURRY BOOKSTORE LOCKER BANK"; the U27 sign points this way) | **"← NU REPROGRAPHICS COPY CENTER"** red wall panel + black door with a glazed upper half (service window, "Please go to the window for assistance") | U28; U27 sign; TMAP lockers on the north, copier on the south; NGN20 "long red counter … near the copy center" | order only |
| 4 | — | **Enabling Engineering** (wood door with a vision panel, black name plate, card reader), room 002 | U29; U9 | order only |
| 5 | **pair of grey fire doors** (held open, wired glass) across the corridor | | U30 | ≈ 5–8 m west of the elevator (estimate from U30, ±3) |
| 6 | **FedEx drop box**; wood door (men's room sign above?) | **Elevator "EL ↑ Ell Hall"** (teal doors and frame) | U30, U31; TMAP | east end |
| 7 | — | **Stair 1** (silver sign "STAIR 1 · B · 4TH FL TO B · NO ROOF ACCESS · UP TO EXIT DISCHARGE"), straight flight up beside the elevator. Next to it, a door to a service room with blue recycling bins | U31; TMAP stair icon by the elevator | east end |

Finishes (U28–U32):
- Carpet: the same dark linear plank with red and light-grey plank inserts as the Curry tunnel; red strips run along the
  centre.
- Ceiling: white 2×4 tile with linear LEDs.
- Walls: white, with big flat red or blue graphic panels.

Metric positions along the corridor are **NOT FOUND** (there is no scale in the photos; TMAP is schematic).

## 4. The two stairs from the Ell lobby down to the tunnel (the user: "左右两边都有楼梯")

| stair | Ground (B) end | lobby (First Floor) end | form | evidence | plan position |
|---|---|---|---|---|---|
| **East: Stair 1** | east end of the Ground corridor, beside the elevator (U31) | the elevator lobby off the **east end of the E–W passage that runs in front of the Blackman steps** (U10 looking east: elevator with green-purple patterned doors and "Men's Restroom Lower Level ↘" sign; U9: Ell directory panel beside the elevator; black door with teal frame into the stair hall) | **2 flights with a half landing, U-turn.** The B→landing flight has ≈ 12 risers (U31, person at the landing for scale). At "1" (U8) the down flight to "TU Northeastern Tunnels" and the up flight (≈ 13 risers) to floor 2 sit side by side. Dark carpet treads; turquoise steel balustrade with an oak rail | U8, U9, U10, U31, U32, TMAP | **NOT FOUND** (east end of the lobby's south band; TMAP puts it near Ell's east end) |
| **West stair** | at the junction where the tunnel meets the Ground corridor (TMAP stair icon at Ell's NW); U20: black "B" sign, straight flight up, red wall with an "EL" stair graphic, an exterior window at the top right | a small **print gallery** (framed fish/snake natural-history prints, track lights, black double doors held open) at the top of the flight (U18, U19), leading into the lobby's **west passage** (U17: a large poppy painting, marble floor with a dark border, looking east along the steps to the far elevator) | straight flights; landings NOT FOUND | U17–U20, TMAP | **NOT FOUND** (west end; TMAP NW corner) |

- **"Richards 号下来的楼梯" (bookstore research Q2):** this is most likely the **west stair at the junction**. It is the
  stair nearest Richards/Hayden, and the old tunnel west to Richards starts there (U21). Not confirmed: question Q2.
- **Ell Ground vs Ell First:** one storey. Two flights of ≈ 12 risers ≈ 24 × 0.17 ≈ **4.1 m** (riser height assumed from
  code-typical 0.165–0.178; the count is from U31). This matches Curry Ground → Curry First (4.15 in the game), and Gallery
  360 is on "First Floor" in both directories (U9; Curry S1). So in reality **Ell lobby ≈ Curry First ≈ tunnel + 4 m**.

## 5. Levels: reality vs game (decision needed)

| level | real (relative) | game now | note |
|---|---|---|---|
| Curry Ground / tunnel / bookstore / Ell Ground | 0 | Curry L1 **0.15** | flat (U22, U27, U33: no steps or ramps seen) |
| Ell lobby = Ell "First Floor" (directory) | ≈ +4.1 | **1.75** (from lane A's exterior terrace) | the game's Ell model calls it "level 2"; the directory calls it "First Floor", with "Ground Floor" below |
| Ell foyer | lobby + 5 risers | 2.575 | |
| Curry First (Gallery 360 link) | ≈ +4.15 | 4.3 | existing `link_drop` 11 risers at the Ell end (stacking.md §6) |

Options for the game, with the flat ground plane:
- **(A) recommended:** keep the tunnel and Ell Ground at 0.15, flush with Curry and the bookstore.
  - Both Ell stairs then rise only 1.6 m (0.15 → 1.75): ≈ 9 risers × 0.178 instead of 24. Make it a straight flight plus a
    short landing, keeping the real look (turquoise rail, carpet, red TU/EL wall graphics).
  - Flag it as a game compromise, like `link_drop`.
- **(B)** put Ell Ground at about −2.35 (1.75 − 4.1) with a `belowGrade()` wrapper as at Snell. The tunnel would then need a
  ~2.5 m ramp somewhere between Curry and Ell. **No source shows one** (the photos show a flat corridor), so B adds a
  fiction to the tunnel and also needs the ground clipped over a 55 m strip. Not recommended.

## 6. Per-photo camera estimates (U8–U33)

Directions are compass. The tunnel corridor runs NNW (+Curry v); the Ell front faces NNW toward Krentzman Quad; the lobby
axis runs NNW–SSE (the existing model's v = south).

| photo | camera (estimate) | looking | content |
|---|---|---|---|
| 8 | Ell First Floor, Stair 1 hall, just inside the black/teal door from the elevator lobby | ≈ east/into the stair | Landing "1" sign; flight up (≈ 13 risers, turquoise balustrade, oak rail); flight down to the red wall "TU Northeastern Tunnels" + EXIT; marble corridor through the door on the left |
| 9 | elevator lobby at the east end of the lobby's south passage | ≈ south-east | Elevator (green/purple geometric wrap) with "Welcome" header; wood door left; black door with glazing right into the Stair 1 hall (carpet); **Ell Hall Directory** (Ground: Bookstore, Enabling Engineering 002, ITS Research Computing 002D, NU Reprographics 011, Restrooms; First: Blackman Auditorium 100, Frost Lounge 102, Gallery Three Sixty 120, Student Affairs 104, Student Orientation 101; Second: Sacred Space 201, OSCCR; Third; Fourth) |
| 10 | lobby, west of the slat column, at the foot of the Blackman steps | **east** along the south passage | Horizontal-slat wood (cherry) column with fire-alarm panel, FDC box and lattice grille; Blackman steps (5 risers, brass rail) and mahogany doors on the right; "Daily Guided Meditation" screen; glass office door; elevator at the end; "Men's Restroom Lower Level ↘" sign |
| 11–14 | around King Husky | various | Bronze husky on a black-marble block (≈ 0.8 m square plinth); faces **north** toward the entrance; behind it the steps and the 3 mahogany door bays; dark entrance mats; laundry carts |
| 15 | lobby north, on the entrance mat | **south** | Full lobby: Blackman steps across the middle (3 double doors, "BLACKMAN AUDITORIUM" letters on the soffit), husky on the axis, **angled horizontal-slat wood walls** both sides, a glass-walled office with red chairs at the **east** side (left), mahogany wall panels, a coffered ceiling band with 3 bowl pendants, beige limestone floor with a dark border |
| 16 | lobby south-west, near the steps | **north** | The 3 entrance bays (glazed double doors with transoms, brass rails) and dark mats; the husky from behind; the slat wall and glass office at the right (east); a corridor going off east at the far right |
| 17 | west passage (west of the lobby) | **east** | Poppy painting; marble with dark border; the Blackman steps' west end on the right; the slat wall and the patterned elevator at the far end |
| 18 | print gallery at the top of the west stair | ≈ north/west | Framed natural-history prints (eel, fish), track lights, black double doors open to a corridor |
| 19 | west stair, lower flight | up | Straight dark-carpet flight, red wall right with the big "EL ↖ Ell Hall" stair graphic, prints visible at the top |
| 20 | west stair, Ground "B" (black sign) | up | Flight up, red wall right with the TU/EL graphic, exterior window at the top right |
| 21 | Ground, west end (vestibule toward the old tunnel) | ≈ west | Red wall with a window; grey fire doors open onto a long old tunnel (sealed concrete, pipes, EXIT signs) = probably the branch to Hayden/Richards |
| 22 | tunnel corridor north end, by the "← CSC" panel | **south** (−v) toward Curry | Bookstore glass on the left ("STEP IN TO SEE WHAT'S NEW", Windsor chairs), windows on the right, the Curry doors at the far end |
| 23 | same spot | **north** (+v) | Painted CMU wall, white keypad door, stanchion, "← CSC Curry Student Center" panel on the left; end wall red "BLACKMAN AUDITORIUM ← →" with campus map; oak door; store glass on the right |
| 24 | tunnel corridor, north third | north | Left: the **"Ell Hall" exterior glazed doors** (transom letters, floor grate mat) and windows; recycling bin; store glass (hockey jerseys on a wood slat wall) on the right; red beams at the soffit steps |
| 25 | tunnel corridor, south third | north | Left: **EXIT** glazed double door to an outside sunken stairwell (steps up, bench, lit trees); radiators; store glass with mannequins on the right |
| 26 | tunnel corridor, just north of the portal | north | Left: window (exterior steel stair outside) and red **"EL → Ell Hall"** panel; the store's **glass door** (open) and Snoopy display on the right |
| 27 | Curry entry lobby (between the canopy vestibule and the portal) | **north** (+v) | Left: the red **CSC "You are in Curry Student Center"** wall; ahead: the red-framed **tunnel portal** with grey double doors held open and the corridor beyond; right: the **BOOKSTORE** entrance (blue lit letters, glass doors, cash wrap) and the "CURRY BOOKSTORE LOCKER BANK ‹" sign |
| 28 | Ell Ground corridor, middle | **west** | Left: copy center door and service window, "← NU REPROGRAPHICS COPY CENTER" red panel, blue restroom panel, red panel; right: grey smart lockers |
| 29 | Ell Ground corridor, a little east of 28 | west | Left: red accessible Men's panel "←"; right: lockers and the Enabling Engineering door |
| 30 | Ell Ground corridor, east end, by the elevator | west | Elevator "EL" on the left; FedEx box and wood door on the right; grey fire-door pair ahead |
| 31 | Stair 1 foot, "B" | up / south | "STAIR 1 B" sign; ≈ 12-riser flight to the landing (red wall, EL stair graphic); service-room door (blue bins); the elevator at the right; a temporary blue floor protection film |
| 32 | Stair 1, upper flight | down | Looking down: red wall "Northeastern Tunnels TU ↙" stair graphic, EXIT, turquoise X-lattice balustrade |
| 33 | in the CSC portal | **south** (−v) | Curry red-canopy entrance vestibule (inner automatic sliding doors, beige brick, bronze plaque, outer door on the west); large painting; the **Tunnels Key** with 11 buildings; red LED strip on the portal header |

## 7. Current Ell lobby model vs the photos

(Shots G-ELL; the model is the accepted r2.)

1. **Closed side walls vs open passages.**
   - The model's lobby is a closed mahogany box between the entrance and the steps (u 17.37–29.07).
   - In reality, an **E–W passage runs across in front of the Blackman steps** (U10, U17). It runs east past the east slat
     wall to the elevator lobby + Stair 1 (U9, U10), and west to a west passage (poppy painting) and the west stair / print
     gallery (U17–U19).
2. **Angled horizontal-slat wood walls.** Both sides of the lobby, beside the entrance, have walls clad in horizontal
   cherry slats, angled in plan, with fire-alarm, FDC and lattice-grille inserts (U10, U15, U16). The model has flat
   vertical mahogany panels.
3. **Glass-walled office** (red chairs) at the north-east of the lobby, east side (U15, U16): missing.
4. **Floor.** Real: beige limestone/marble tiles, a dark green-black marble border, and dark entrance mats at the 3 doors.
   The model is flat olive/khaki.
5. **Ceiling.** Real: suspended tile with downlights, plus a raised **coffer band on the axis** with 3 brass bowl pendants
   and "BLACKMAN AUDITORIUM" letters on the soffit over the steps (U15). The model is flat with dots.
6. **King Husky.**
   - The model's bronze is too dark brown; the real one is warm golden bronze with a polished nose (U11–U14).
   - The plinth is a black-marble block with white veins: OK.
   - **Lane A's duplicate husky is still in the game** (`ell_lobby_e.png` shows two statues; request #11 / lobby note 6
     still open).
7. **Steps and doors:** consistent (5 risers, 3 double doors, brass rails). Real: mahogany frames with frosted/clear
   glazing; lit digital screens on the piers (U10, U15).
8. **Levels and naming.**
   - The model calls the lobby "level 2" and the semi-basement "level 1 (Frost Lounge 101)".
   - The directory (U9) says: lobby = **First Floor** (Frost Lounge **102**, Student Orientation 101, Gallery 360 **120**);
     tunnel level = **Ground Floor** ("B" on the stair signs). Text-only fix in brief.md.
9. **Inferred corridors and stairs.**
   - Corridors W/E (Ell u 4.2–11.1 / 35.34–42.24, v 13.0–15.6) are at foyer level 2.575 in the model. That band
     (Ell v ≈ 12–15) is where the real **Ground-floor** tunnel corridor runs, one storey down.
   - The model's enclosed stair cores W/E (Ell u 0.4–4.2 / 42.24–46.04, v 10–18.5) roughly match the two real stairs'
     ends (NW junction / east by the elevator), but **their exact positions are NOT FOUND**.

## 8. Questions for the user

- **T1** From the Ell lobby, which side is each stair on: is the elevator + Stair 1 on the **east** (toward Dodge/Mugar)
  and the print-gallery stair on the **west** (toward Richards)? About how far from the Blackman steps is each stair door
  (paces)?
- **T2** Is the west stair (print gallery at the top) the one at the tunnel corner, where the bookstore corridor ends?
  Is that the "Richards" stair?
- **T3** The Ground corridor from the tunnel corner to Stair 1: roughly how long (paces)? Is the grey fire-door pair
  nearer the elevator or nearer the copy center?
- **T4** Is the glass office with red chairs in the lobby Student Affairs (104)?
- **T5** Game levels: OK to keep the tunnel and Ell Ground flush with Curry (0.15) and shorten the Ell stairs to about
  9 risers (option A, §5)?
