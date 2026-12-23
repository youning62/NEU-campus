# Northeastern University Bookstore (Campus Store): location and extent research (2026-12-22)

Researcher pass for lane B. Not a brief: nothing here has been modelled. The companion file for the tunnel north of the
store, the Ell Hall Ground Floor and the Ell lobby is `research/interiors/ell-hall/tunnel-research.md`.

Rule kept: **no guessed positions**. Each position below has a source, or it is marked **NOT FOUND** and listed under
"Questions for the user" (§9).

Frames:
- World: x = east, z = south, metres.
- Curry plan (u, v) = `assets/blender/interiors/curry-student-center/georef.py`: u ENE along Curry's south facade, v NNW.
  W(u, v) = (127.4, 113.5) + u·(0.88136, −0.47244) + v·(−0.47244, −0.88136).
- Curry's +v axis is parallel to Blackman's west facade to within 0.3° (Blackman's frame = Curry's shifted, stacking.md
  E11). So the whole tunnel and the store can be written in Curry (u, v).

## 1. Sources

All images are reference only. They are stored under `research/raw/**` (git-ignored) and must never be committed or used
in the game.

| id | source | date | rights | what it gives |
|---|---|---|---|---|
| V2–V5 | User videos IMG_9962_2…5.MOV (`research/raw/interiors/curry-student-center/bookstore-video-2026-12-22/`) | 2026-12 | user, reference only | Store interior: entrances, cash wrap, apparel zone, textbook zone, columns, ceiling (§3) |
| U22–U32 | User photos `research/raw/interiors/ell-tunnel/user-2026-12-22/photo22…27, 28…32` | 2026-12-22 | user, reference only | Tunnel corridor beside the store: glass storefront, exterior windows and doors, wayfinding, north end (§3, tunnel-research.md) |
| U33 | User photo 33 (from the CSC portal looking back at Curry's red-canopy entrance vestibule) | 2026-12-22 | user | The portal sits just inside the canopy entrance; the "TU Northeastern Tunnels Key" lists the 11 buildings (§4.2) |
| U9 | User photo 9: Ell Hall Directory panel | 2026-12-22 | user | "**Ground Floor**: Bookstore; Enabling Engineering 002; ITS Research Computing 002D; NU Reprographics 011; Restrooms – Men, Women/Lactation Room". "**First Floor**: Blackman Auditorium 100; Frost Lounge 102; Gallery Three Sixty 120; Student Affairs 104; Student Orientation and Parent/Family Programs 101" |
| GM-P | Google Maps place "Northeastern University Campus Store" (place id 0x89e3798ade794239:0x4e43ab8dfe71e0e4) | captured 2026-12-22 | Google map data | Pin at 42.3394216, −71.0878359 = world (112.3, 42.1) = Curry (u 20.4, v 70.1), i.e. **inside Blackman's footprint**. "Located in: Curry Student Center", 360 Huntington Ave, bkstr.com. Screenshots `bookstore-web/screens/gm_search.png`, `gm_z20_map.png` (no indoor floor plan in Google for this building) |
| GM-H | Google Maps place hero photo by Tae Hyun "Frank" Kim, "Photo – Mar 2022" | 2022-03 | © contributor | Tunnel corridor with the store's full-height glass front on the right, a "BOOKSTORE ENTRANCE →" stand, the glass door, the red "EL →" panel on the left wall, exterior windows on the left far down, red end walls. Same view as U26. `bookstore-web/gm_photos_view.png` |
| SV | Google Street View Static API, Google trekker panoramas on the path between Hayden and Blackman, 2024-09 (pano ids sKdpKY…, jqewVN…, NnL6ti…, XWrDsU…, yLthAM…, AaDcbz…) | 2024-09 | © Google | Blackman's west facade (white-painted brick): semi-basement windows at walk level, a sunken glazed double door with "Ell Hall" lettering and handrails, an exterior steel stair with a door at its foot, the Curry red-canopy entrance at the south end. Images `bookstore-web/streetview/walk_*_h62.jpg` (heading 62° = facing the facade) |
| SV-T | Threshold 360 pano (2026-07) at world (121.8, 60.0) | 2026-07 | © Threshold 360 | Outdoor only (Forsyth Way / Robinson Quad side): no use for the interior |
| OSM | `src/data/osm.json` roads: footway tunnel=yes layer −1 | OSM | ODbL | Tunnel centre line (102.7, 60.1) → (77.2, 12.9) = Curry **u 3.46 → 3.28, v 58.7 → 112.4**: runs along Blackman's west face, about 1.1 m inside it, into Ell, then turns east (to (114.3, −6.4) = Curry u 45.1, v 111.9) and west (to (55.9, 24.1) = the Hayden / Richards junction). Its south end (105.9, 66.1) = Curry (3.44, 51.93) lies in Curry's canopy entry area |
| TMAP | NGN tunnel map (2018) `news.northeastern.edu/wp-content/uploads/2018/01/tunnels/map.svg` (details in `research/interiors/ell-hall/tunnel-research.md` §2) | 2018 | © Northeastern | Schematic. Shows a vertical tunnel along the west edge of Ell/Blackman from Curry's north band to the E–W Ell Ground corridor, a store icon beside it, a stair icon at the junction (Ell NW), and the west branch to Hayden/Richards. Length ≈ 50 m by proportion |
| NGN16 | news.northeastern.edu/2016/07/13/campus-construction-update-curry-student-center/ | 2016-07-13 | © Northeastern | "The bookstore is currently on the fourth and final phase of its renovation… scheduled to be completed by the end of July"; "temporary entrance located in the **Ell Hall hallway**"; "new floors and product displays… a brand new layout and cashier station" |
| NGN20 | news.northeastern.edu/?p=102973 ("Here's a new place to pick up your textbooks") | 2020-08-31 | © Northeastern | "the Curry Student Center's bookstore"; pick-up window "in Ell Hall … on the lower level, near the copy center … a long red counter" |
| S1 | Curry directory (stair-research.md S1) | — | © Northeastern | Curry **Ground Floor**: "University Bookstore" |
| E2 | Event Venues, Campus Crossroads (stacking.md E2) | — | © Northeastern | "Curry Student Center Ground Floor by Bookstore"; NGN 2026-02-09 tunnels: students "walked past the bookstore inside Curry and entered a subterranean corridor" |
| S9 | NGN 2018-01-16 tunnels article (stair-research.md S9) | 2018 | © Northeastern | "One of the primary entrances to the tunnel system can be found next to the entrance to Northeastern's Bookstore" |
| LA | Lane A exteriors (read only): `src/world/b/core/blackman-auditorium.js`, `curry-student-center.js` | — | repo | Blackman footprint (snapped to Ell's south face): west face from Curry (2.30, 57.43) to (2.05, 105.45), 48 m; wing height 7.8; auditorium block from Blackman u 7.5 (= Curry u 9.8) |
| r5 | `research/interiors/curry-student-center/r5-l1-notes.md` (Curry L1 r5.1) | 2026-12-21 | repo | The Curry corridor along the north party wall: tunnel portal (u 6.6–10.0) and Campus Store front (u 11.0–16.2) on the party wall, from photos 08/09 and the user walk-through (no plan: the PCA plan is cut there) |

Not reachable or not useful: Places API (legacy and New) are not enabled for the key (REQUEST_DENIED / PERMISSION_DENIED);
Google Maps has no indoor plan for this building; the Google photo viewer would not page past the hero photo in headless
mode (the 40 identical `bookstore-web/gmaps/gmp_*.jpg` are failed captures and can be deleted).

## 2. Which building and floor

- **Floor:** Ground Floor. This is the same level as Curry's Ground Floor (= the user's Curry "1st floor", game L1 0.15) and
  as Ell's Ground Floor. Sources: U9 (Ell directory: Ground Floor = Bookstore), S1, E2, S9, NGN20 (Ell "lower level"). The
  photos show no step or ramp from Curry's CSC wall through the portal and along the tunnel: U27 shows continuous carpet,
  and U22 looks back along a flat corridor to the Curry doors.
- **Building:** the store is a Curry tenant by address ("Located in: Curry Student Center", the "CURRY BOOKSTORE LOCKER BANK"
  sign in U27). Physically it runs **north from Curry's north party wall into Blackman's ground floor**, beside the tunnel:
  - GM-P's pin is inside Blackman.
  - U22–U26 show the store's glass front along the whole tunnel corridor between Curry and Ell.
  - The Ell directory lists it on Ell's Ground Floor (Blackman belongs to Ell Hall, 346 Huntington).
  - NGN16's 2016 "temporary entrance in the Ell Hall hallway" fits a store that reaches the Ell end of the tunnel.
- **Last renovation:** summer 2016, a 4-phase renovation (new floors, displays, layout, cashier station; NGN16). There was
  another closure in 2020 (NGN20, lighting upgrade). Store hours on Google: open, closes 4 PM (2026-12-22).

## 3. Videos (user, 4 clips) and the store-side photos

The camera directions below are relative to the store's long axis, which runs +v (NNW) from the Curry end toward Ell.

- **V2 (Curry entrance → cash wrap → tunnel door).**
  - 01: the "BOOKSTORE" glowing blue letters over a glass double door in a white wall. A red column/panel is on the left,
    with a "TEE" poster. This is the **Curry-side main entrance** (= U27 right).
  - 02–03: inside, looking along the store: a T-shirt rack on a stand, a white column. The **cash wrap** (light-wood
    counter, dark top, POS screens) is on the right, directly inside the door. The floor is light wood-look plank tile with
    dark-grey bands. The ceiling is open, painted white, with ducts and long linear LED pendants.
  - 04: more of the counter; snack racks, drinks fridge.
  - 05–07: turning left (west): the **second door, a glass door in the store's west glass front onto the tunnel corridor**.
    Across the corridor is the red "EL →" wall panel (= GM-H, U26). Through the glass: dark carpet with red strips. Snoopy
    seasonal cut-out, tables of folded sweatshirts.
  - Conclusion: the cash wrap is between the Curry door and the tunnel door, at the store's south end.
- **V3 (apparel, looking north along the store).**
  - The main aisle is light tile with dark-carpet merchandising islands on either side; mannequins on wood plinths.
  - Square columns clad in red panels with mirrors; the column line is parallel to the aisle.
  - On the left (west), all the way along: the store's glass front, then the tunnel's exterior windows with daylight and
    greenery beyond (U24–U26 from the other side).
  - Ceiling: concrete one-way joists/waffle, painted white, with exposed ducts and sprinklers.
  - The far end shows more red columns and a lit wall.
- **V4 (apparel, wide).**
  - At least **3 lines of red-clad columns**, so the store is several bays wide, not a strip.
  - Hello Kitty / NU tees, wood-plinth mannequins, dark carpet islands; red perimeter wall displays at the far side.
- **V5 (textbooks, then back to gifts).**
  - 01–02: the **textbook zone**: rows of grey metal textbook shelving with shelf tags; white square columns, not red;
    "SAVE UP TO 80% WHEN YOU RENT YOUR TEXTBOOKS" stand.
  - 03: passing a light-wood wall panel and an "ONLINE ORDER PICKUP"-style sign.
  - 04–05: back into apparel.
  - 06–08: a red feature wall with "50%" signs, an arched-window graphic, light-wood cubby shelving (plush toys), "Bring
    Home The Cheer" and "Gift School Spirit" signs.
  - The order the zones sit in along the store is **NOT FOUND** (the clips are not continuous).

## 4. Position and extent

| item | Curry (u, v) | world (x, z) | source | confidence |
|---|---|---|---|---|
| Blackman west face (exterior), south end | (2.30, 57.43) | (102.29, 61.80) | LA (= Curry NW corner, OSM) | high |
| Blackman west face, north end (Ell south face) | (2.05, 105.45) | (79.39, 19.59) | LA (snapped to Ell) | high |
| **Tunnel corridor** (west strip) | u ≈ 2.7 → ≈ 6.0 (width ≈ 3.3 ± 0.5), v 57.4 → north end (§4.1) | (102.7, 61.6) / (105.6, 60.1) at the south end | OSM centre line u 3.3–3.5; U24–U26 + SV (exterior windows and doors in its west wall = Blackman's west face); width from photo proportions (U22, U27: portal ≈ corridor, ≈ 3 m) | position medium; width **low** |
| **Store glass front** (the corridor's east side) | u ≈ 6.0, v 57.4 → north end | — | U22–U26, GM-H (full-height frameless glass with aluminium posts, whole length) | medium (follows the corridor width) |
| **Store south wall** (Curry party wall) | v 57.4 | — | U27 (the BOOKSTORE door is in Curry's CSC lobby wall, next to the tunnel portal); r5 | high |
| **Store north end** | v ≈ 100–105 | about (81–84, 19–28) | U23: the glass front ends where the corridor reaches the red "BLACKMAN AUDITORIUM" map wall; U24: the "Ell Hall" exterior doors are about 8–10 m before that end; SV jqew/NnL6 put those doors at about v 95–99 (±5, trekker GPS); Ell's south face is v 105.45 | **low-medium** |
| **Store length** | ≈ 43–48 m | — | from the two rows above | low-medium |
| **Store east wall / width** | **NOT FOUND** | — | V4 shows ≥ 3 column lines, so ≥ 12 m wide. GM-P pin at u 20.4 (a centroid hint only). Blackman's west wing ends at u 9.8, so the store must reach under the auditorium block (whose stage is at the Curry end and raised: packet "freight elevator from Curry's ground floor to backstage") | — |
| Column grid | **NOT FOUND** (pitch not measurable from 960 px frames without a known span) | — | V3/V4: red-clad square columns, white columns in the textbook zone | — |
| Curry-side main entrance (BOOKSTORE sign) | on v 57.4, immediately **east** of the tunnel portal | — | U27, V2-01 | position along u: see §4.2 |
| Tunnel-side door (glass, opposite "EL →") | west glass front (u ≈ 6.0), a few metres north of the portal | — | U26, GM-H ("BOOKSTORE ENTRANCE →"), V2-05..07 | v within ±3 m: **low** |
| Cash wrap | just inside the Curry door, right-hand side | — | V2-02..04 | relative only |

### 4.1 The tunnel corridor beside the store

The store sits behind glass along the whole corridor, as the user said ("边上有一个 tunnel，你要隔开一点距离"). The gap
between the store and the outside wall is the **public tunnel corridor itself, ≈ 3.3 m wide**.

The corridor's west wall (Blackman's west face, painted CMU/brick inside, radiators under the sills) has, from south to
north:
1. The red-framed portal from Curry, with a pair of grey double doors held open (U27).
2. The red **"EL → Ell Hall"** panel; recycling bins (U26, GM-H).
3. Exterior windows; an **EXIT** glazed double door to an outside sunken stairwell (U25). Outside: concrete steps up, a black
   rail, a bench, trees with string lights. SV yLth (around v 69) shows an exterior steel stair with a door at its foot;
   the same steel stair shows through the window in U26.
4. The **"Ell Hall"** exterior entrance: a glazed double door with "Ell Hall" on the transom glass and a floor grate mat
   (U24). Outside it is sunken with handrails (SV jqew, NnL6: about v 95–99).
5. A white CMU wall, a white service door with a keypad, a stanchion and the red **"← CSC Curry Student Center"** panel
   (U22, U23).
6. The end: the red **"BLACKMAN AUDITORIUM ← →"** wall with a campus map, an oak door with a glass panel on its right
   (U23), and the carpet stripes turning across.

Corridor finish:
- Carpet: dark-grey linear carpet plank with scattered red and light-grey plank inserts.
- Ceiling: white 2×4 acoustic tile with long linear LED strips. Drops/soffits step down at intervals, and each step has a
  **red-painted beam** (U24–U26).

### 4.2 Conflict with the Curry r5.1 model (must be resolved before modelling)

- r5.1 puts the tunnel portal at **u 6.6–10.0** and the store front at **u 11.0–16.2** on Curry's north party wall. Those
  positions were placed from photos and the walk-through; there is no plan north of the corridor.
- The tunnel corridor seen in U24–U27, with exterior windows and doors in its west wall, must hug Blackman's **west face
  (u ≈ 2.3)**. OSM's tunnel centre line is at **u 3.3–3.5**.
- In U27 the portal frames the corridor straight on. So either:
  - **(a)** the portal moves west to about u 2.7–6.0, with the store's Curry door east of it (about u 6.5–9); or
  - **(b)** the corridor jogs west just north of the portal. No photo shows a jog: U22 looks straight down the corridor to
    the Curry doors.
- **Recommendation: (a).** This touches Curry r5.1 (the Curry lead's files) and lane-A request #29 (the north party wall).
  → Question Q1.
- **Photo 33 supports (a)** (user: "这个还是 Student Center 的那个门"). Taken from inside the red CSC portal frame (red LED
  strip on the header) looking back **south (−v)**:
  - Straight ahead, slightly left, about 5–7 m away across flat grey carpet with red/dark strips, are the **inner automatic
    sliding doors** of Curry's entrance vestibule. The vestibule has beige brick walls and the bronze "John A. and Marcia E.
    Curry Student Center" plaque. Its outer glazed door and windows are on the **right (west)** side, with daylight.
  - The right wall of the frame (= the CSC wall on the left in photo 27) has the big CSC roundel and the **"TU Northeastern
    Tunnels Key"**.
  - A large painting hangs on the white wall between the frame and the vestibule.
  - No step anywhere between the vestibule and the portal, which agrees with r5.3 (user: no stairs inside the canopy door).
- **Reading:** this is the **red-canopy main entrance**. Lane A's canopy door is on the west face at u ≈ 2.3, v ≈ 52
  (r5 fit table: plan diamond vs lane A door 3.49 m); Street View AaDcbz shows the canopy door at the south end of the
  Blackman-side walk, facing WSW.
  - You come in through the west outer door and turn north through the inner sliding doors into a small carpeted lobby.
  - Its **west wall** is the CSC wall (photo 27 left / photo 33 right). The **tunnel portal** is in its **north wall**
    (v 57.4), directly north of the vestibule. The **BOOKSTORE door** is to the portal's right (east), in the same north
    wall or a wall receding east (photo 27).
  - So the portal lies at about **u 2.7–6** (not r5.1's 6.6–10), the store's Curry door at about **u 6.5–9 (NOT measured)**,
    and r5's corridor to the east exit continues east from this lobby.
  - **Tunnel key (photo 33), 11 buildings:** CB Cabot Gym, CH Churchill Hall, CSC Curry Student Center, DG Dodge Hall,
    EL Ell Hall, FR Forsyth Hall, HA Hayden Hall, MU Mugar Hall, RI Richards Hall, SL Snell Library, SN Snell Engineering.
    This matches NGN 2016/2021: "a key painted on the wall to the left of the tunnel's entryway lists the 11 buildings".

### 4.3 Floor level

- The store and the tunnel are at Curry Ground = **L1, game y 0.15**. They are flush with the Curry corridor (U27; V2-01:
  no threshold step). Real-world sources (U27 and the user's own walk) show no ramp between Curry and Ell along this
  corridor.
- Ell's Ground Floor is the same level in reality, but it is one storey (≈ 4 m) under Ell's lobby, and the game has the
  lobby at 1.75. See tunnel-research.md §5.

## 5. Suggested modelling scope and zones (for the lead; not decided)

1. **tunnel_bookstore_corridor**: u 2.7–6.0 × v 57.4 → north end, floor 0.15, ceiling about 2.7 with stepped soffits and
   red beams, plus the west-wall openings in §4.1. It needs lane A to open Blackman's west face (exterior windows and doors
   become see-through, colliders cut) and the Curry/Blackman party wall at the portal → new request.
2. **bookstore**: u 6.0 → east wall (NOT FOUND), v 57.4 → north end.
   - Zones from the videos: south = cash wrap + seasonal/gifts by the doors; the long middle = apparel on carpet islands
     with the red-clad column line; textbook shelving zone (white columns); a perimeter red feature wall with cubbies.
   - The order of the zones along v is NOT FOUND.
   - Light wood-look tile floor with dark bands; open white structure ceiling with joists, ducts and linear pendants.
3. **Budget:** the store is mostly racks. Use instanced simple rack/table/mannequin blocks; no clothing detail.

## 6. Confidence summary

- **High:** the floor (Ground); a store running north from Curry's party wall beside the tunnel; the tunnel corridor on the
  west with the glass front facing it; the finishes.
- **Medium:** the corridor's u band (OSM + the facade).
- **Low-medium:** the north end and length (≈ 45 m).
- **NOT FOUND:** the store's width/east wall, the column grid, the zone order.

## 9. Questions for the user

- **Q1** (photo 33 now supports it; please confirm): the tunnel portal is directly north of the red-canopy entrance's
  inner sliding doors, and the BOOKSTORE door is just to its right. (This moves r5.1's portal from u 6.6–10 to about
  u 2.7–6.) How many steps (paces) is it from the BOOKSTORE door to the portal frame?
- **Q2** "Richards 号下来的楼梯": is this the stair at the **north end of the tunnel**, where the corridor meets the red
  "BLACKMAN AUDITORIUM" map wall and the old tunnel toward Richards/Hayden branches west (user photo 21)? Or is it one of
  the two Ell stairs (photos 18–20 west, 8/31/32 east)? Does the store's glass end there?
- **Q3** Store width: roughly how far east does the store reach from the tunnel glass? For example, a pace count across
  the widest part, or how many red column rows there are across.
- **Q4** Along the store from the Curry door going north, what order are the zones in: cash wrap → apparel → textbooks →
  …? Where is the red "50%" feature wall?
- **Q5** Besides the BOOKSTORE door in Curry and the glass door opposite "EL →", is there a third store door, e.g. at the
  Ell end?
