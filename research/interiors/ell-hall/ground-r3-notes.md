# READY FOR REVIEW: Ell Hall r3 zone GROUND (specialist notes)

Specialist: tunnel + ground (lane B), 2026-12-22. Code: `assets/blender/interiors/ell-hall/zone_ground.py`. It imports the
kit and corridor frame from `zone_tunnel.py`. Tunnel notes, the material list and the budget: `tunnel-r3-notes.md`.

## Requests / items for the lead (top)
1. **plan.json values to accept.**

   | key | value | tag |
   |---|---|---|
   | Ground corridor axis | OSM v 13.97 (u 4.1) → 14.63 (u 45.7) | S |
   | Ground corridor width | **3.40** | M ±0.3 |
   | ceiling | 2.40 | |
   | element positions | §2 | |

   The stairs zone already reads `GW = 3.40` (zone_stairs.py).
2. **Interface with the stairs zone.** zone_stairs.py, as it is now, puts **both stairs NORTH of the corridor**, and ground
   follows it:
   - north wall ends at Ell u 42.24 (the Stair 1 hall's west wall, `E_WU0`); u 42.24–46.04 is the stairs zone's hall,
     half wall and bulkhead;
   - west-vestibule north wall is open at u 0.6–2.2 (west flight + its red wall);
   - the ground ceiling is cut back to the corridor face (n = −1.70) over both openings, so it does not run under the
     stairs' B landing / bulkhead;
   - the south wall is closed everywhere except the tunnel mouth.

   Combined build + walk test pass (§4).
3. **Photo conflict to rule on: elevator side.** U30 (looking west) shows the elevator on the **south** side, opposite FedEx,
   and TMAP agrees. So the elevator front stays on the south wall.
   - U31 shows Stair 1 with the elevator beside it. With Stair 1 now north (a game constraint: a 1.6 m stair cannot rise
     south under the foyer), that adjacency cannot hold exactly.
   - I anchored the whole U30 group (fire doors, elevator, wood "MEN" door, FedEx, locker unit) **+2.0 m east** of my first
     solve, so it sits just west of the Stair 1 hall (`U30_SHIFT`, tag L). The elevator is then diagonally across from the
     stair foot.
   - If you prefer the elevator on the north wall next to the stair (U31 over U30), it is one constant pair. FedEx and the
     MEN door would swap sides.
4. **The r2 `zone_corridors.py` stair cores** (COL from y 0 at u 0.4–4.2 / 42.24–46.04) cross the junction and the Stair 1
   hall. They are already deleted in the working tree (stairs specialist). Do not export ground with an old corridors file.

## 1. Frame and levels
- Frame: Ell plan, `a` = Ell u, `b` = offset n from the OSM axis (+ = south). `zone_tunnel.ground_frame(G)` = T(u, vax(u) + n).
- Visible parts are prisms on 4 frame corners, so they are exact under the bilinear georef. Helpers are rotated boxes:
  glb.js reads their oriented bbox.
- Floor 0.15 (`LV['ground']`). Ceiling 2.40 (`ground_ceiling_max` 2.45 − 0.05). Nothing is above 2.45 (walls stop at 2.41).
- Faces: north n = −1.70, south n = +1.70, walls 0.20.
  - North-side doors are fronts only (no rooms behind; the lobby / foyer are above).
  - Every door is closed except the held-open fire-door pair. The west-vestibule leaf is held open against the wall.

## 2. Positions (Ell u) and how they were obtained

Photos U28–U31 look **west** (left = south): FedEx (north) and elevator (south) as in TMAP. Order on each side is from
U28 → U29 → U30 overlaps:
- U28's near black door with the "Please go to the window" sign is the same door that U29 sees ≈ 17 m ahead.
- U30 sees the coloured panels beyond its fire doors.

**Corrections to tunnel-research §3 (from the photos):**
- restroom graphics are on the **south** side (U28/U29 left);
- Enabling Engineering is on the **north** side (U29 right).

| item | u | side | conf. | method |
|---|---|---|---|---|
| U29 camera | 31.0 | — | L ±2.5 | anchors the U29 depths. Chosen so the chain fits between the junction (u 7.1) and the fire doors |
| blue Women / All-gender panel | 7.6–9.6 | S | L | U28 order (first panel east of the junction); width by the pictogram |
| copy-center workroom door (closed) | 10.0–10.9 | S | L | U28 (open door, yellow cart) |
| red "← NU REPROGRAPHICS / COPY CENTER" | 11.2–13.8 | S | L | U28: 2.6 m, about 1.3× the image width of the adjacent door at equal depth |
| black glazed copy-center door | 14.0–15.0 | S | L | U29: base row 300/563 → Z ≈ 17 m (±2) |
| service window (sill 0.92, head 2.08) | 18.0–20.8 | S | L | U29: between the Men panel's far edge (Z 9.7) and Z ≈ 13 |
| red accessible Men panel "←" | 21.3–25.6 | S | L–M | U29: bottom edge Z 5.4 → 9.7 m |
| locker run A | 9.0–18.5 | N | L | U28 near-right run (≈ 8–10 m, tunnel-research §3) |
| locker run B | 19.7–24.5 | N | M (relative) | U29: Z 6.5 → 11.3 m |
| Enabling Engineering 002 (wood, vision panel, plate, reader) | 25.3–26.2 | N | M (relative) | U29: bottom corners Z 4.8 / 5.7 m (also gives f·h) |
| cross bulkheads | 15.6, 30.4 | — | R | U28 (over the camera), U29 |
| locker unit C | 36.6–37.8 | N | L | U30: just west of the fire doors |
| fire-door pair, held open (stubs 0.42, leaves 1.0) | 38.0 | across | L–M | U30 (ultrawide f ≈ 375 thumb px, h 1.45): leaves' foot row 340 → Z 4.3 m; elevator jambs Z 1.9 / 2.8 m (a 0.9 m door: checks f) → 1.6 m west of the elevator's west jamb; then `U30_SHIFT` |
| wood door "MEN" | 39.3–40.2 | N | L–M | U30: far jamb Z 3.3 → 0.5 m west of the elevator's west jamb |
| elevator "EL" (teal frame + doors, ring / EL / ↑) | 39.9–41.5 | S | L | U30 (relative M) + `U30_SHIFT` |
| FedEx box | 40.6–41.35 | N | L | U30 (nearest on the right) |
| Stair 1 hall (stairs zone) | 42.24–46.04 | N | — | zone_stairs.py |
| east end: closed grey double door + EXIT box | 46.04, n ±0.9 | — | S (line) | OSM: corridor leaves Ell toward Dodge / Mugar |
| junction frame (grey, one leaf open) | 3.4 | across | M | U21 (camera in the frame looking west) = U23's white door left of the end wall |
| west vestibule | 0.4–3.4, sealed-concrete floor | — | M | U21 |
| closed grey fire-door pair (Hayden / Richards) | west face 0.4, n −1.5..+0.3 | W | M | U21 + OSM branch line (Ell v 13.93) |
| red wall | west face, n +0.35..+1.70 | W | M | U21 |

**Width 3.40 (M).**
- U29: walls at −1.30 h and +1.38 h (+1.61 h in the EE door recess); h 1.45 from the 2.13 m door → 3.9 m including
  the recess.
- U28: locker face to the south wall 2.04 h ≈ 2.96 m, + lockers 0.45 → 3.4.
- Ceiling: about 6 × 2 ft tiles across (U29) ≈ 3.66 m.
- Taken as 3.40 ± 0.3. The red centre plank measures 0.193 h = 0.28 m, consistent with 25 cm planks.

**Ceiling.** U29 ceiling–wall lines give (Hc − h) 0.8–1.0 → Hc ≈ 2.25–2.45. 2.40 is used.

## 3. Shots (scratch, git-ignored)
- `research/raw/interiors/ell-hall/compare-ground-U29.png`, `compare-ground-U30.png`: photo left, game right.
- `research/raw/interiors/ell-hall/r3tg-top_ground.png`: top-down with the stairs zone.
- `research/raw/interiors/ell-hall/r3tg-stair1.png`: Stair 1 seam from the corridor.

U29 and U30 match in layout:
- U29: Men panel left, EE door + lockers right, axis LEDs, red centre planks;
- U30: teal EL elevator left, fire doors ahead, MEN door + FedEx right.

**Not matched:** flat colours, the carpet tone (tunnel notes item 2), and simplified pictograms.

## 4. Walk test (`.agent/ell-r3-tg/walktest_tg.py`, 24/24 with stairs)
**Routes:**
- junction → east → elevator → Stair 1 foot;
- junction → west vestibule;
- east end → portal;
- with the stairs zone: Ground → Stair 1 → lobby 1.75, and Ground → west stair → gallery 1.75.

**Guards (all blocked):**
- lockers, end wall, elevator / south wall;
- south wall closed at the east end, vestibule south side closed;
- EE door and copy door (closed);
- east end doors, west fire doors;
- fire-door leaf, FedEx box.

## 5. Budget
- ground ≈ 2.9k visible tris; tunnel + ground 7,808 (limit 25k). Lockers are one joined mesh (`GND_lockers`).
- GLB: in the 465 KiB tunnel + ground scratch GLB.
- Materials: palette + `tn_grey`, `tn_glass`, `gr_blue_paint`, `gr_teal_steel` (tunnel notes item 1).
