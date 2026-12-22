# Review Z4 fit-out, round 1 (lead, 2026-12-21): FIX LIST (5 items), then re-mark READY FOR REVIEW

Overall the work is good:
- the stats are well inside budget (9.4k tris, 14 palette keys, 0.54 MB);
- positions come from G;
- no post-2025 items;
- collider gaps are sized for the 0.35 m player;
- the notes are clear.

Answers to the notes questions (Q1–Q10) first, then the fixes.

## Answers
- **Q1 gate line**: accepted as built (along U, paid side NW, wide gates at the SW end). It stays a user question (structure.md Q1).
- **Q2 paid-area boundary**: no source draws it, so it must not be invented → **fix 1**.
- **Q3 FVM wall**: placement accepted (6 FVMs at V 19.7, ATM 1 set into the same face, customer-service window at the NW end). It becomes a freestanding wall unit (fix 1).
- **Q4 ATM 2 pylon**: accepted.
- **Q5 Dunkin'** front at V 42.9 and **Q6 shop row**: accepted (no better source exists). Keep the shutters.
- **Q7 police booth / monolith**: decided from the arches photo → **fix 2**.
- **Q8 sculpture**: the vault placement V 30..64 is accepted; the photos beat the brief. **No `teal` key**: the palette is at the 20-material cap. Use `mbta_orange`, `shop_orange`, `cr_purple` and `steel_white`, and note the colour compromise.
- **Q9 text**: adopted for everyone. `G.utext(..., res=2)` (default) is now in georef.py → **fix 3**.
- **Q10 walk-test build**: right, `--only` cannot drop lane A's same-named module. The new recipe is `research/interiors/ruggles-station/walktest.py` (replays the walk physics on the .blend helpers, with synthetic ground, cut, platforms and bus platforms). It is documented in zone-common.md → **fix 4**.

## Fixes
1. **Paid fence → minimal, gate-closing only.** Remove the V 28.6 runs beyond the gate array and the U = 37 leg.
   - Keep one 1.5 m glass + stainless end panel (with COL_) at each end of the 8-cabinet array, in line with it.
   - The FVM wall stays where it is, as a **freestanding** stainless wall unit with the same face direction (+U), the same FVMs, the customer-service window and ATM 1. Give it COL_ on its own outline.
   - Note in your notes that the paid-area extent is NOT FOUND (user Q1).
2. **Police booth and monolith from the arches photo** (Ruggles station arches looking north July 2025.jpg, CC BY 4.0, 4300streetcar). Method:
   - The anchor in the frame is the right vault column row, axis + 7.35, standing next to the booth.
   - Pixel bearings put the camera on the axis looking along it toward Forsyth (yaw 19).
   - The booth is ≈ 5.2 m right of the line of sight, just inside the column row; the monolith ≈ 2.8 m right, ≈ 5 m ahead.
   - Distances come from the base rows against the horizon at eye 1.6 m (f ≈ 600 px on the 800 px thumbnail).

   New positions (U, V), world (x, z):
   - **booth centre (55.4, 24.7) → (−1.0, 335.9)**, long side parallel to the vault axis;
   - **monolith (42.7, 42.5) → (3.6, 357.3)**, axis + 3.0, broad face toward the Forsyth end.

   Check both stay ≥ 1.5 m from every flight end and door anchor. The S_BUSA head at (44.2, 50.8) is 8.4 m from the monolith.
3. **Text**: delete the local `_text` copy and call `G.utext(...)`, which now defaults to `res=2`. The tri count should be unchanged at ≈ 5.4k.
4. **Walk test**: write `research/interiors/ruggles-station/fitout-routes.json`. Run it with
   `python3 -I research/interiors/ruggles-station/walktest.py .agent/ruggles-fitout/ruggles-station.blend research/interiors/ruggles-station/fitout-routes.json`.

   Routes now:
   - through both OL exit-cage gaps (grade 0) in both directions;
   - along the OL island past your platform signs (y −4.45).

   Also write, but expect them to fail until Z1's floor exists:
   - through every gate aisle both ways at C;
   - guards: the end panels; a straight run into the FVM wall, which must stay blocked.

   Paste the SUMMARY. The lead re-runs the C routes on the shared export once Z1 is in.
5. **Compare poses** (re-shoot s1–s3 with these; eye height = the default feet + 1.7):
   - **s2 arches**: "2.6,4.60,363.5,19,0", i.e. camera (37.5, 46.0) on the vault axis. With fix 2 the booth should sit right of centre in front of the right column row, and the monolith right-foreground, as in the photo.
   - **s1 main level** (Ruggles main level.JPG): the FVM / phone wall on the left and the canvas-covered booth on the right mean a camera SE of both looking NW. Use "-0.5,4.60,349.1,48,0", i.e. (46, 34) looking −V, and refine it until the FVM wall and the booth bracket the frame as in the photo. Note the final pose.
   - **s3 shop row**: the monolith no longer sits at (45, 30). Keep the brief pose and check the shop row and Dunkin'.

   Put the photo/shot pairs side by side in `research/raw/interiors/ruggles-station/compare/` (all three photos are CC licensed; name the licences in your notes).

When done, put READY FOR REVIEW back on line 1 and add a short "round 2" section listing what changed.

---
# Review Z4 fit-out, round 2 (lead, 2026-12-21): 2 small fixes, then ACCEPT

All 5 round-1 fixes are verified in the notes and compares:
- minimal end panels;
- the freestanding FVM wall;
- `G.utext`;
- walk test 23/23 on shell + fitout;
- s1 brackets correctly.

9.1k tris and 14 materials. **No further review round is needed**: apply the two items below, re-shoot s2 and s3, update the notes, and mark the zone **DONE (r3)**. The lead accepts on that basis.

1. **Re-calibrate the arches photo (your s2 observation is right).** The photo is a much wider lens than I assumed: f ≈ 400 px on the 800 px thumbnail, not 600. The photo also shows only ~3 rib bays to the end window, against ~6 from my pose. Redoing the bearings with f 400 and the same column-row anchor (right vault column row = axis + 7.35):
   - E851 sits ≈ 26 m ahead, so the camera is ≈ **(45.9, 31.0)** on the axis, yaw 19 → **"-2.8,4.60,347.2,19,0"**.
   - Booth ≈ 16 m ahead, axis + 5.5 → **centre (57.0, 21.7) = world (−2.2, 332.7)**, long side along the axis.
   - Monolith ≈ 3–4 m ahead, axis + 3.0 → **(49.9, 29.5) = world (−1.2, 343.2)**, broad face toward Forsyth.

   These agree with your own first bearings ((55, 24), (51, 28.6)). Move both and keep the ≥ 1.5 m clearances.
   - ATM 2 (55.8, 18.8) is 3.1 m centre-to-centre from the booth. If the booth's footprint comes within 1.5 m of the pylon, shift the booth along the axis toward the camera (SE) until it clears, and note the shift.
2. **s3 pose** (Ruggles station interior March 2025 2.jpg, CC BY 4.0): you are right. Dunkin's sign is far down the hall, the stainless FVM wall with the "NO ROLLER BLADING" column is on the left, and the vault edge with its yellow strip lights is on the right. So the camera stands in the NE part of the main deck looking **SW** along the column rows.
   - Start from **(62, 40) = "14.7,4.60,341.3,138,0"** and refine until Dunkin' sits far centre-right and the column row runs down the left.
   - Note the final pose.

User Q1 (gate-line orientation and paid-area extent) stays open in structure.md §7. Nothing more to do on it for now.

---
# Review Z4 fit-out, round 3 (lead, 2026-12-21): **ACCEPT**

- Re-ran on a lead scratch build of shell + below + fitout (`.agent/ruggles-lead/r_sbf`): `fitout-routes.json` **23 / 23**.
  The build prints the booth shift (0.8 m SE, gap 1.5 m).
  Combined so far: 30.6k tris, 18 materials, GLB 1.79 MB.
- The s2 arches compare matches. The s3 pose "12.82,4.60,346.39,138,0" is accepted.
- **Residual (noted, no change):** in the shop-row photo the stainless wall / NO ROLLER BLADING column is on the left; in the model the FVM wall falls on the right. There is no source to move anything, so it stays an open item together with user Q1 (gate line / paid area).

Zone Z4 is ACCEPTED. `zone_fitout.py` is **frozen**; any later change goes through the lead.

## Round r2 (2026-12-21, lead): ACCEPT

The zone is frozen again. Check build: lead two-pass 4-zone scratch `.agent/ruggles-lead/r2`, then the shared export.
- 48,033 tris, 20 materials, GLB 2.77 MB.
- Walk test on the exported .blend: shell 25/25, below 13/13, fitout 28/28, circulation 46/46 (112/112).

Rulings:
- **Q1 (photo 04 FVM bank and CS booth) and Q2 (photo 05 long sign):** accepted as LOW-confidence placements.
  - The lead tried once more. Photo 05's sign arrows (← NORTHEASTERN = NW, BUSWAY → = SE) imply the camera faces roughly NE (+U).
  - The paver seam (warm vault brick left, grey deck right) puts the camera just SW of the vault band.
  - Trial poses at (15, 35) and (18, 36), yaw 326–334, did not reproduce the shutter arcade. Still unsolved; listed as a user question.
- **Q3:** applied to shell-routes.json.
- **Q4** (visual-only belts), **Q5** (totem 2 at axis − 3.5), **Q6** (Dunkin' depth and length NOT FOUND), **Q7** (photo era conflicts, kept): accepted.
- **Photo 01 compare:** matches. Dunkin' now sits off the walkway, facing NE.

## Round r2.1 (2026-12-21, lead): ACCEPT, with two small lead polish edits after the freeze

Checked against the user's rulings:
- **(b) Totem 2** is turned 90° against the SW rail. The SE-extension walkway is clear (shot `ruggles-r21-se-totem`).
- **(c) Photo-01 boards** are on the vault axis, with about 6 m clear on each side. The corrected P01 compare matches (`ruggles-r21-compare-p01`).
- **(d) "Does it make sense" pass:**
  - FVM bank and CS booth now sit SW of the SW column row (photo 04 plus Commons March 2025 2). Accepted at low confidence; the web researcher may refine it.
  - Dunkin' front at U 33.9: OK.

Lead edits in `zone_fitout.py`, from my own "does it make sense" pass on the shots:
1. `_sign()` is double-sided by default. The blank white back of the NORTHEASTERN / FORSYTH ST sign read as a missing sign in the photo-03 view.
2. Bus countdown screens: the blank emissive white face is replaced by a dark screen with three amber departure rows.

These add 2.3k tris (now 50,369). The GLB is 2.94 MB, close to the 3 MB cap: any further text must stay at `res=2`, or something else must be cut.

Walk test on the exported model: shell 25/25, below 13/13, fitout 30/30, circulation 46/46.

Open, cosmetic: the OL totem map panels are plain white.

## Round r2.2 (2026-12-21, lead): ACCEPT (web photo survey), with lead rulings applied
Rulings on the specialist's questions:
1. **Barrier: runs to V 36.0 (survey).** `BARRIER_V1` = 36.0. A paid area must be closed.
   - The shell route "C: main deck tour" is re-pathed to cross the gate line through the swing aisle (V 33.25).
   - The fit-out route "around the SE end of the gate barrier" now turns at V 37.
2. **NW strip route:** renamed "C: NW strip ... paid/unpaid not asserted". No closing barrier was built there, because there is no source for one.
3. **ATM 1 dropped.** Photo 04 (Hunt News, Sep 2023) shows no ATM beside the machines, and "keep it like the photos" wins over OSM. The call is commented out in `zone_fitout.py`.
4. **ATM 2 stays at OSM (55.8, 18.8).** Confirmed: the survey's (60, 12) clashes with E851 and the S_FORSYTH head.
5. **FVM bank and CS booth placement:** accepted. The photo-04 compare matches (booth at the far end, escalator right).

Export (two-pass, glb2js):
- 49,958 tris, 20 materials, GLB 2.95 MB (2,948,612 bytes; under the 3 MB cap).
- Walk test on the exported model: shell 25/25, below 13/13, fitout 33/33, circulation 46/46.
- The CLEARANCE prints for bench 11 and bin 3 are the known auto-skips.
