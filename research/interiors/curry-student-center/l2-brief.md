# Curry Student Center: 2nd floor (L2) brief

Lead brief for the user's **2nd floor** (L2), written on 2026-12-22. It covers LEAD_GUIDE steps 1–4 and 6 (up to the zone brief). No modelling has been done yet; only a skeleton exists.

Files:

- this brief;
- `zone-l2.md` (specialist brief);
- skeleton `assets/blender/interiors/curry-student-center/zone_l2.py` (fits, room table, stair arrivals, a minimal floor + guard build).

The L1 files (`zone_l1.py`, `review-r6-photos.md`) and the generator's `ZONES` list were not touched. Section 7 has the L1 changes needed and the generator change.

Frames are as in `georef.py`:

- plan (u, v): u runs ENE along the south facade from the SW corner, v runs NNW;
- world: W(u, v) = (127.4, 113.5) + u·(0.8814, −0.4724) + v·(−0.4724, −0.8814); x = east, z = south.

## 1. Which floor this is

The user's 1st floor is the r5 L1 at 0.15 (food court, dining, market, corridor, Starbucks; NEU calls it "Ground Floor"). Every r5 stair that goes up ends at **4.30**.

One storey up is NEU's **"First Floor"**. The directory, the packets and the 2016 news all put these on it:

- the Indoor Quad (main floor + "Pit");
- the West Addition Mezzanine;
- LGBTQA 101, CIE 144, WRBB.

This is the user's 2nd floor = **L2**.

NEU's "Floor 2" is one storey higher again (2nd Floor Suites 228A/B, Ballroom 260, roof terrace). That is the user's **3rd** floor and is **not** in this brief. Its packets were downloaded but have no building context: they show the rooms only. → Q8 asks the user to confirm.

Gallery 360 (Ell Hall 120) is out of scope. L2 has no Ell link.

## 2. Sources

All files are © Northeastern unless noted. They are stored git-ignored under `research/raw/interiors/curry-student-center/l2/` and are never committed or embedded.

| id | source | used for | local |
|---|---|---|---|
| QP | Indoor Quad packet 2026, https://eventvenues.sites.northeastern.edu/files/2026/02/Indoor_Quad_Packet.pdf, p8 "existing set-up" (image 1227×827), p9 (2 alternative set-ups) | **L2 plan of the Quad**: gallery edge, pit, wide stair, north lounge, furniture, doors, elevator box. Text: "first floor", "2 levels: Pit ~40'×78', upper floor ~70'×145'", upper-level seating 140 | `src/Indoor_Quad_Packet.pdf`, `src/img/IQ-00{0,1,2}.png` |
| WM | West Addition packet, https://eventvenues.sites.northeastern.edu/files/2026/04/West_Addition_Packet.pdf, p11 "Mezzanine – existing setup" (1074×621); text "ground level and first floor level", "loft-style mezzanine … 65'×40'", "sound bleed between levels" | **WA mezzanine** outline, its stairs and door | `src/West_Addition_Packet.pdf`, `src/img/WA-003.png` |
| WP / WE | same packet p10 / p9 (ground floor) | cross-check only: the hall, dining band and WA tiers match the r5 PCA plan; the glass-elevator box sits at u 11.4–14.4, v 11.7–14.9 | `src/img/WA-00{0,1,2}.png` |
| PCA | r5 trace of the PCA ground plan, `plan_l1_r5.json` (the image itself is not on disk in this container) | column grid = control for QP; dashed "mezz" rectangles; stair rooms | repo |
| r6 | `review-r6-photos.md` (L1 lead, user photos 2026-12-22) | WA ceiling ≈ 4.2 (5.2); kiosk = glass elevator (2.6) | repo + `../user-2026-12-22/` |
| S-pkt | Ballroom packet (files/2026/12/), 2nd Floor Suites packet (files/2026/06/), Ballroom-CSC_Layouts (files/2025/01/), Afterhours, Blackman, General Cost packets | NEU Floor 2, **not used** (room-only diagrams) | `src/*.pdf` |
| N1 | NGN 2016-09-08, https://news.northeastern.edu/2016/09/08/spend-the-night-at-the-curry-student-center/, photo `curry1400.jpg` | atrium: bleacher island, dark stair with frameless glass rails, carpet, white columns, gallery | `photos/curry1400.jpg` |
| N2 | NGN 2016-07-13 construction update, render `CSC_CIIE_1400x933.jpg` | CIE room (NEU First, closed here) | `photos/` |
| N3 | NGN 2017-09-07 "A night of fun", `CurryGameRoom2.jpg`; NGN 2016 `CSC_GameRoomConstruction` | game room (4th floor per the directory) → not used | `photos/` |
| YV | YouVisit 360° previews 512 px (user's private repo youning62/NEU-campus-reference-360; © YouVisit/NEU) | Curry-Atrium (from the bleachers) and Curry-West-Addition (yaw 180: a mezzanine soffit with downlights beyond the red column row) | `yv/`, views `yv/wa_views.png` |
| GSV | Google Street View metadata API (key from the environment, never written down) | dense scan of the footprint (u −12.5..52.5, v 0..57.5, 2.5 m, r 3 m): **no indoor pano in Curry**. One Threshold 360 pano at u 20.3, v 49.8 is mislocated (an outdoor street scene). | `gmaps/panos_in.json`, `gmaps/t360_*.jpg` |
| FL | Flickr public feed (tag currystudentcenter / curry+northeastern) | 2006–2014 photos only, before the 2014–15 Quad renovation → **not used** | `flickr/feed_*.json` |

Blocked / not usable (named exactly):

- `places.googleapis.com` (Places API New): `403 PERMISSION_DENIED` for this key.
- `maps.googleapis.com/maps/api/place/*` (legacy): `REQUEST_DENIED`, the legacy API is not enabled.
- So **no Google Maps user photos**. Street View works but has no Curry interior.
- `commons.wikimedia.org` API: returns the Wikimedia error page (rate limit).
- `www.yelp.com`: 403.
- NGN media-library search returns nothing.

## 3. Registration and levels

### 3.1 QP → plan (u, v)

The fit is a similarity transform onto the r5 PCA column grid. Column centres in QP were found by pixel detection of the hollow squares.

| QP px | PCA column (u, v) | residual (m) |
|---|---|---|
| 238.5, 737 / 394, 737 / 547, 737 / 700, 737 / 854, 737 | row_m v 41.0 / 35.0 / 29.0 / 23.0 / 16.9 | 0.04 / 0.06 / 0.06 / 0.02 / 0.02 |
| 238.5, 536 / 1008, 536 | row_e v 41.0 / 10.9 | 0.02 / 0.09 |
| 83.5, 535 / 84.5, 336.5 | market (16.5, 47.0) / (24.2, 47.0) | 0.04 / 0.07 |

Result: **25.61 px/m, rotation −90.09°, RMS 0.05 m** against the PCA trace. Code: `zone_l2.QP(x, y)`.

The PCA trace sits on lane A's exterior with RMS 0.61 m (r5). So the QP → world error is about **±0.6 m**, the same as L1. L2 and L1 stay consistent with each other to about 0.1 m.

Checks (not fitted):

| check | result |
|---|---|
| QP box 897–972 × 590–662 vs the PCA kiosk (glass elevator, r6 2.6) | **0.05 m** |
| QP double door (156, 742) → (8.43, 44.21) vs the WM door | 0.15 m |
| QP SW door → u 7.08, v 6.96–8.92, on the east wall of the PCA SW stair room (u 7.66, v 5.65–10.41) | match, ~0.6 m in u |

Alternative assignments of the column rows were rejected. Shifting QP by one row (bottom row = row_H, or = row_e) puts:

- the elevator box 7.8 m off;
- the double door outside the building or inside the hall.

Overlay (raw, not committed): `research/raw/interiors/curry-student-center/l2/l2_overlay.png`. It shows:

- QP and WM warped into (u, v);
- r5 walls and columns in red;
- the L2 rooms;
- the void in blue.

The QP columns sit on the r5 columns. The QP elevator box sits on the kiosk. The QP pit sits on the r5 shop counters (Q1).

### 3.2 WM → plan

WM is a schematic packet drawing. Control points:

- the rectangle's west corners → the WA bump glass corners (PCA): residuals 1.04 / 0.52 m;
- the straight flight → the green stair's flight 2: 0.66 m;
- the double door → QP's door: 0.15 m.

Result: **28.62 px/m, rotation −94.07° (4° skew), RMS 0.67 m. Confidence LOW–MEDIUM.**

The WM rectangle is **19.8 × 10.2 m**, matching the packet's "65'×40'" (incl. the strip) and the WA bump's 20 m length. It sits over the WA bump: u −11.9..−1.1, v 15.7–36.0.

The strip along the dining-band void runs u −1.1..0.8, v 11.2–39.8. Its east edge (u 0.8) is the PCA dashed outer line (u 0.88).

### 3.3 Levels (L2 relative to L1)

| name | y (m) | relative to L1 (0.15) | source |
|---|---|---|---|
| L1 | 0.15 | 0 | r5 |
| WA ceiling under the mezzanine | ≈ 4.2 | +4.05 | r6 5.2: user photo 6 door scale, ±0.4 (wood slat, flush round lights) |
| SLAB (top of the 2nd-floor slab built by zone_l1, 3.9–4.3) | 4.30 | +4.15 | r5: all stairs end here; lane A's WA slab-edge band starts at 4.3; green stair 13 + 12 risers |
| **L2 finish = walkable** | **4.31** | **+4.16** | 1 cm over the L1 slab top (no z-fighting) |
| L2 ceiling | 7.0 | — | **provisional**: equals the void / WA top zone_l1 already builds; nothing measures the L2 ceiling |
| Pit floor | **?** | — | **Q1** |

## 4. Where the L1 stairs land on L2

| stair (r5 L1) | top at L2 (plan) | world (x, z) | what QP / WM show there | verdict |
|---|---|---|---|---|
| Green glass stair, flight 2 (u 3.3–4.6, rises +v to v 39.0) | (3.95, 39.0) | (112.46, 77.26) | PCA flight 2 top v 39.42. WM straight flight top v 39.1 (u 2.5–4.2, 0.7 m off). Lands on the north bridge u 2.6–7.0, v 39–41 (r5 slab), which opens east into the Quad (QP) and west into the west strip / WA mezzanine (WM) | **matches** (≤ 0.7 m) |
| NW 180° stair (canopy side), top landing u 6.3–7.2, v 48.2–50.0, closed door at u 7.1–7.18, v 48.4–49.75 | door (7.3, 49.07) | (110.61, 66.83) | QP vestibule u 7.84–8.71 runs north from the double door (v 43.4–45.0) to the venue's dotted edge at v 48.35 and on. The stair door opens into its north end (L2 room `nw_lobby` u 7.3–8.71, v 44.45–50.0) | **matches** (door plane 7.3 vs vestibule wall 7.84 → the lobby starts at 7.3) |
| SW enclosed stair, PCA room u 0.3–7.66 × v 5.65–10.41 (r5: 9 visual treads, gated) | door (7.66, 7.95) | (130.42, 102.92) | QP door in its corner at u 7.08, v 6.96–8.92, swinging toward −u = into the stair room. The WM "south piece" (v 8.6–10.6, u −2.3..6.7) may be the stair's top landing / corridor (LOW) | position **matches**. The flight layout inside the room is NOT FOUND (Q4) |
| NE stair room (u 29.7–35.4, v 48.6–52.3), closed door from the exit vestibule | — | (130.62, 56.63) | north of QP's edge (v 48.5–49.1): NOT FOUND | **stays closed** |
| Glass elevator (r5 "kiosk" u 11.6–14.35, v 12.1–15.5) | box (12.9, 13.8) | (132.25, 95.24) | QP box u 11.5–14.3, v 12.35–15.27 (0.05 m): the shaft continues to L2 | matches. Door side and stops NOT FOUND (Q5) |
| Starbucks stair / ramp, WA steps / ramp | — | — | to RIM only | not L2 |

The plan's switchback "UP" room in lane A's open NW court is also an L2 arrival in WM (left flight u 0.9–4.6, v 43.2–45.5). It cannot be built: lane A's court is open air (requests #24).

## 5. L2 room list

The table is `ROOMS` in `zone_l2.py`. Rects are plan [u0, u1, v0, v1]. Status: build / ask (waits for a user answer) / closed (NOT FOUND → closing wall).

| room | rect | status | contents (source) |
|---|---|---|---|
| `quad_w` | 7.0–17.08 × 10.6–41.5 | build | **Indoor Quad upper floor, west strip.** Gallery edge over the dining-band void: QP wall at u 7.84; r5 void edge at 7.0. 2-tops along the edge, 21 four-tops in 3 rows (u 10.4–15.5, v 15.5–33). Glass elevator shaft. Columns row_m / row_e continue up (QP) (QP p8) |
| `quad_sw` | 7.7–17.08 × 6.96–10.6 | build | SW corner: red sofa groups (QP 980–1110 × 600–690), door to the SW stair (QP), dash-dot line at v 6.96 = glazing / venue edge |
| `quad_c` | 17.08–24.5 × 34.28–41.5 | build | north end of the pit: top of the curved stair (u 21.96–24.5, v 31.15–35.05); column rows u 16.4 / 24.2 |
| `quad_pit` | 17.08–24.5 × 10.84–34.28 | **ask (Q1)** | QP pit: straight stair 8 treads (u 18.24–20.39, v 24.9–26.9) and bleacher tiers (dotted) down from the west strip; curved stair at the NW corner; "TV wall" on the south side (u 18.6–24.5, v 10.85–11.2). Default: fenced, not walkable |
| `quad_e` | 24.5–30.44 × 10.84–41.5 | build | upper tables: 24 four-tops (QP y 175–330); red sofa pods at the column pairs (376, 200 / 303) → u 25.6 / 29.6, v 35.6 and at (1025, 303); east wall u 30.44; protrusion u 30.4–36.0, v 35.8–40.5 with double doors at u 36.0 (beyond: closed) |
| `quad_n` | 16.3–30.0 × 41.5–48.5 | build | north lounge: red + dark sofa blocks, low tables (QP 45–240 × 300–540) |
| `quad_nw` | 8.71–16.3 × 41.5–48.35 | build | curved bench / low wall (QP 78–228 × 575–632 → u 12.7–14.9, v 41.4–47.2, convex toward −u), **wide stair** u 9.36–14.17, v 41.52–43.46, 7 treads, 3 lanes, direction unknown (**Q3**), red / dark sofas |
| `nw_lobby` | 7.3–8.71 × 44.45–50.0 | build | vestibule: NW stair door (north end) → QP double door (u 8.71, v 43.43–44.99) into the Quad; closing wall at v 50.0 (beyond: NOT FOUND) |
| `bridge_n` | 2.6–7.0 × 39.0–41.0 | build | r5 slab; green stair arrival |
| `bridge_s` | 2.6–7.0 × 10.6–12.4 | build | r5 slab (WM south piece v 8.6–10.6 is 1.5 m off, LOW) |
| `strip_w` | 0.0–2.6 × 10.6–41.0 | build | r5 west strip; joins the WA mezzanine |
| `wa_mezz` | −11.9–0.0 × 15.7–36.0 | **ask (Q2) + L1 F5** | **WA mezzanine** (WM): 8 green round high tables along the strip, 2 table pairs at 2 columns, 4 round 4-tops at the corners, long tables (3 green + 5 white) in rows across. Projector screen ("one projector", packet). Glass front = lane A's WA upper glass 4.3–6.8 |
| `wa_sw` | −4.3–0.0 × 10.7–15.7 | ask | south return (LOW) |
| `court_stair` | 0.9–7.84 × 41.5–47.6 | closed | WM / PCA switchback room in lane A's open court |
| `north` | v > 48.5 (u 8.71–50.4) | closed | LGBTQA 101 / offices / NE stair top: NOT FOUND |
| `east` | u > 30.44 | closed | CIE 144 (render N2), WRBB, … : NOT FOUND |
| `south` | v < 6.96 (u 7–30) | closed | beyond QP's glass line: NOT FOUND |

The dining-band void stays as zone_l1 builds it: u 2.6–7.0, v 12.4–39.0. zone_l1 owns its fascia, glass and rail at SLAB. L2 adds colliders only, with a gap at the green stair (v 39.0, u 3.25–4.65).

Disagreement: the PCA outer dashed line (0.88–7.53 × 10.67–41.45), WM (west edge 0.8) and QP (east edge 7.84) say the void is wider, by up to 1.8 m on the west. → Q7. It is low priority: the r5 outline is kept until the user answers.

## 6. Photos per room, materials, budget

### Photos

| room | photo (licence) | viewpoint guess | what to take from it |
|---|---|---|---|
| quad_pit / quad_c / quad_w | N1 `curry1400.jpg` (© NEU News; reference only) | high balcony (L3) over the pit, looking along −v toward the north lounge | maple bleacher island with red seat boxes and a TV cabinet; dark-tread stair with frameless glass + stainless rails along the island; grey carpet with red and black bars; white square columns; gallery glass rail; CIE glass room above right |
| quad_* | YV Curry-Atrium (© YouVisit) | on the bleachers | white coffered ceiling with red coffers (east part, one storey above the gallery), red sofa groups, glass-rail gallery rings |
| bridges / wa_mezz edge | user photo 5 (2026-12-22, private) | WA dining looking north-east | mezzanine edge: white fascia, frosted / white glass balustrade with a stainless top rail, wood soffit; green stair flight 2 underside |
| wa_mezz (from below) | user photo 6, YV Curry-West-Addition yaw 180 | WA dining | single-storey wood-slat ceiling under the mezzanine; mezzanine soffit with downlights over the WA |
| wa_mezz (top) | **none** | — | no photo of the mezzanine floor itself (**Q2** asks for one) |
| north lounge, nw_lobby, quad_e | **none** | — | plan only; furniture from QP symbols |

### Materials

Reuse only; the L1 r6 plan already takes the count to 22.

| use | key |
|---|---|
| carpet | `carpet` (#6c6b69), with sparse `neu_red` and `floor_dark` bars (N1) |
| columns | `trim_white` (QP columns at L2 are white in N1 / YV); the red cladding of row_H stops at the void (photo 5) |
| bleachers | `wood_light` |
| rails | `glass` + `steel` |
| sofas | `neu_red` / `floor_dark` |
| tables | `trim_white` |
| WA mezzanine tables | `accent_green` (lime, WM green symbols) — if r6 drops `accent_green`, use `trim_white` |
| walls | `wall_paint` |
| ceiling | `ceiling` |
| elevator | `glass` + `steel` |

### Budget

Curry GLB today is 1.85 MB at about 31 B per visible triangle; the whole building must stay under 3 MB.

| item | L2 limit |
|---|---|
| visible triangles | **≤ 28k** |
| GLB added | **≤ 0.95 MB** (re-check against r6's growth before export) |
| materials | **0 new** |
| helpers | COL ≤ 150, WALK ≤ 30, STAIR ≤ 10 |
| furniture | instanced via linked duplicates (as zone_l1 `inst()`) |

## 7. Changes needed on L1 (for the L1 lead's next round; recommendations only)

**F1 – Green stair opens to L2:**

- delete `GS_gate`, `GS_gate_frame` and `COL_gs_gate`;
- add `STAIR_gs_f2` from (3.95, 36.2) at y 2.30 to (3.95, 39.0) at SLAB, width 1.3 m;
- add colliders `COL_gs_f2_side` at u 3.25 and 4.65, from v 36.2 to 39.0, y from the tread up to tread + 1.8;
- cut the `MZ_glass` / `MZ_rail` run along v 39.0 at u 3.25–4.65. That run is visual only now, but it blocks the arrival.

**F2 – NW 180° stair opens to L2:**

- replace `NS_door` (u 7.1–7.18, v 48.4–49.75, y 4.3–6.4) with an opening;
- split `NS_front` (`wall_gaps` on u 7.3, y up to 6.6) so that it has a second gap at v 48.4–49.75, y 4.3–6.4, with no collider in the gap;
- keep `GR_ns_top` and `COL_ns_div2`.

**F3 – SW stair to L2 (needs Q4):**

- cut the 2nd-floor slab over the stair room (u 0.3–7.66, v 5.65–10.41) as is done for `STAIR_NW`;
- build two flights to SLAB inside the room;
- the L2 door is at u 7.66, v 6.96–8.92.

The flight layout beyond the PCA's first flight (u 1.77–4.26, rising −u) is NOT FOUND, so this waits for the user.

**F4 – NE stair:** no change (stays closed).

**F5 – West Addition mezzanine (needs Q2):** r6 5.2 already lowers the WA ceiling to ≈ 4.2. In addition:

- delete `MZ_fascia` / `MZ_glass` / `MZ_rail` along u 0 (v 10.7–40.9);
- clip `CE_high` to the void only (2.6–7.0 × 12.4–39.0);
- zone_l2 then builds the mezzanine slab body 4.2–4.31 + finish over the WM footprint (`WA_MEZZ = True`).

Ownership: zone_l1 owns everything below 4.2 in the WA; zone_l2 owns 4.2 and above.

**F6 – Glass elevator (r6 2.6):** make the kiosk glass up to L2 as well.

- The shaft continues to 7.0; zone_l2 builds the L2 part above SLAB.
- Optional, later: an L1 ↔ L2 elevator teleport. The door side is NOT FOUND (Q5).

**F7 – Void outline (Q7):** keep r5's outline unless the user says otherwise.

**Generator (coordinator):**

- `ZONES = ['l1', 'l2']` in `assets/blender/interiors/curry-student-center.py` once zone_l2's specialist work is accepted;
- the docstring ("1st floor only") changes to "L1 + L2";
- nothing changes in `src/world/interiors/curry-student-center.js`: no new doors, and the stairs are walked.
- `cullRadius` must cover L2. It does: same footprint, y ≤ 7.

**Lane A (FYI, no new request yet):**

- From the WA mezzanine you look out through lane A's WA upper glass (4.3–6.8). That glass is opaque: request #13.
- The court switchback room is request #24.

## 8. Questions for the user (待问用户)

1. **Q1 (pit level, blocking `quad_pit`).** The Indoor Quad "Pit" (with the wooden bleachers) sits on the plan **directly over the food-court shops** (u 17–24.5), and the shops are on the 1st floor. How many steps down is the Pit from the 2nd floor?
   - (a) a few steps (QP draws an 8-tread stair);
   - (b) a full storey;
   - (c) the Pit is on the 1st floor somewhere else.
   - Photo 1400 shows a long stair beside the bleachers. A photo of the Pit from the 2nd-floor tables would settle it.
2. **Q2 (confirm).** Is there a 2nd-floor mezzanine over the West Addition glass box (the WA dining with the wood ceiling)? The WA packet's mezzanine plan, the 4.3 slab band on the glass, user photo 6 (low wood ceiling) and the YouVisit panorama all say yes. Where do you get onto it: from the green glass stair?
3. **Q3.** At the north end of the 2nd-floor tables (near the curved bench, u 9.4–14.2, v 41.5–43.5) the plan draws a wide 3-lane stair of about 7 steps. Does it go up or down, and to what?
4. **Q4.** Does the closed stair at the south-west door (next to Starbucks / the SW entrance) go up to the 2nd floor? The plan shows a door from it into the Quad's SW corner. If yes, does it have two flights with a landing?
5. **Q5.** Does the glass elevator stop on the 2nd floor? Which side does its door face on each floor?
6. **Q6.** North of the Quad (above the corridor / bookstore) and east of the upper tables (CIE, WRBB, LGBTQA): keep them closed (walls), or is there something you want walkable?
7. **Q7 (low).** Is the opening over the dining area (where the red columns go up two storeys) about 4.4 m wide (r5 model) or about 6.6 m (plans)?
8. **Q8.** By "2nd floor" do you mean this Indoor Quad / tables floor one storey above the food court? Not the Ballroom / 2nd Floor Suites floor, which NEU calls "Floor 2" and which is one storey higher again.

## 9. Next step

The coordinator spawns the L2 specialist(s) per `zone-l2.md`:

- part A (shell + circulation) and part B (Quad, without the pit) can start now;
- part C (WA mezzanine) waits for Q2 + F5;
- the pit waits for Q1.

The L1 lead takes F1/F2 (and F5 after Q2) into its next round, so the stairs open onto L2.
