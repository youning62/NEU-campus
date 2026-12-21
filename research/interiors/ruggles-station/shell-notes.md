READY FOR REVIEW (r2) (Z1 shell, 2026-12-21). r2 applies review-shell.md fixes 1-3: ribs on every 3 m section
(`RIB_STEP = 3`, twin columns stay on the 6 m stations, `COL_STEP = 6`); solid 1.1 m `grille` parapets with stainless caps
around the Forsyth well (COL_ unchanged); vault and Forsyth-head compares re-shot with the new `vault_panel`.
Stats (shell-only scratch run, r2): **25,568 visible tris** (r1 19,240; the ribs add +6.3k; budget 45k), 12 materials,
helpers COL_ 123 / WALK_ 235 / STAIR_ 0; scratch GLB 1.43 MB. Walk test (walktest.py, shell + circulation, shell-routes.json):
**21/21 pass** after r2.

(r1 header follows)
READY FOR REVIEW (Z1 shell, 2026-12-21). Stats from `[stats]` of the shell-only scratch run: **19,240 visible tris**
(budget 45k), **12 materials**, all palette keys, helpers COL_ 123 / WALK_ 235 / STAIR_ 0. Shell-only scratch GLB: 1.08 MB.

# Z1 shell: notes

## Requests / questions to the lead (please answer here or in review-shell.md)
1. **Forsyth head (C floor at V 5.5..13): needs your OK.** No brief row covers the C floor between the main-deck NW face
   (V 13) and the fan window. Several sources need it:
   - GTFS `node-851-top` (58.9, 10.3) is at C;
   - the Forsyth July 2021 photo shows a paver floor at C in front of E851, with the escalator well left, E851 against
     the fan window and the stair well right;
   - arches July 2025 shows the same floor running to the fan window.

   I built it as the vault band Uc(V) ± 7.0 from V 5.5 (lane A's `VA`, the fan end) to V 13, minus the S_FORSYTH +
   ESC138 well and the E851 shaft. Material is `paver_warm`. Its sides are glazed C..7.7.

   The photo shows the floor running wider on the NE side, past the twin columns to a glazed wall with doors onto the
   upper busway. That width is NOT FOUND, so I did not build it. Please confirm the head floor, or give me a polygon.
2. **Main-deck column grid (brief element 4): my reading is that there is no field grid.**
   - Main level 2012 (camera refined to ≈ (37, 15), looking ≈ (0.64, 0.77), i.e. "-20.6,4.60,342.96,267,0"),
     March 2025 2 and March 2025 all show the visible columns standing on the **vault edge lines**. These columns carry
     the fascia beams. The shops are behind the NE line, under the hanging sculpture (which is in the vault).
   - The Orange Line platform photo (1) Aug 2018 shows **no columns on the OL island** (V 15.6..26), so a "V 20 row"
     would have nothing under it.

   I therefore built only the vault-edge columns (twin columns at each rib foot) and **no V 20 / V 32 rows**. If you have
   a source for a field grid, send it and I will add it.
3. **Rib / column pitch.** I put ribs and twin columns on lane A's rib stations: every 6 m in V, which is 6.86 m along
   the axis (brief: "~7.4 m"). My compare with March 2025 suggests the real ribs may be closer together, about every
   3 m section. Lane A draws a white rib only on every other 3 m section. Should the vault use every 3 m section?
   Changing it is one constant (`RIB_STEP`).
4. **Palette (lead-owned):**
   - `vault_panel` #3a332e renders almost black under the vault. In March 2025 and July 2025 the lit panels look mid
     grey, around #8a8a86. A lighter tone, or a separate `vault_panel_lit`, would match better.
   - The ribs look dark grey in the 2025 photos and white in the brief. I kept `steel_white` as the brief says.
5. **Walk-test build command in zone-common.md.** `--only=ground,greenline,ruggles-station` does **not** remove lane A's
   station: tools/build.mjs keeps any entry whose basename is in `--only`, and lane A's module is
   `b/columbus/ruggles-station.js`. Use `--only=ground,greenline` instead. The interior module is never stubbed.
6. **Lobby compare pose:** the brief's "-8.4,0,313.5,40,0" looks out of the station onto Forsyth St. I used the door
   anchor's `in` point, "-7.64,0,316.88,124,0", on a build without lane A.
7. **Forsyth flight order (Z2 / FYI).** GTFS puts ESC138 NE of S_FORSYTH, i.e. on the right when looking NW. The
   Forsyth July 2021 photo shows the escalator on the left and the stair on the right. My well covers both flights, so it
   follows whatever Z2 builds.

## What is built (assets/blender/interiors/ruggles-station/zone_shell.py)
All positions come from G (plan.json areas, GTFS nodes, DOORS, levels). Z2's published
`circulation-geometry.json` is used **when present**, so the well rects match Z2's flights; otherwise the
G.vert records are used.

**Decks (top C, depth `deck`):**
- `main_deck`, `busway_landing`, `bridge_over_busway` and `se_extension` (plan.json), plus the Forsyth head (Q1) and a
  0.5 m stub from the E728 door face to the bridge edge (E728 is just W of the band; GTFS).
- `paver` outside the vault band; `paver_warm` inside it (vault passage, head, bridge, SE extension).
- Holes:
  - wells OLN / OLS / CR: Z2's `well_*` rect_uv;
  - wells ESC135, BUSA, BUSB, FOR (S_FORSYTH + ESC138): an oriented rect from Z2's top/foot, width + 0.15;
  - shafts E850 / E849 / E848 / E851: 2.4 × 2.4 on Z2's centres (= GTFS);
  - E728 lies outside the deck.
- WALK_: strips parallel to U outside the band and parallel to the vault axis inside it, overlapping 0.4 m at the band
  edge so there are no sawtooth gaps (`walk_strips`).

**Edges (every edge and well guard COL_ is 0.35 m thick, outward from the edge line; the kerb and lobby walls are 0.15):**
- I first used thin 0.1 m boxes, and the walk test showed a player pushed between a column and a thin box could pass
  through it.
- Edge guards stop 0.3 m short of every flight top.

| edge | guard |
|---|---|
| SW face U 1.5 and NE face U 68.1 | glass to C + 2.4 with stainless frame (Q3 open; the NE face is my addition, same treatment) |
| main-deck SE edge outside the landing; landing ends U 12 / U 50 and its V 56 edge outside the bridge | 1.07 m glass rails |
| bridge sides V 56..89.8 | framed see-through panels 2.6 m high (grille frames, glass infill, rails at 1.07) as in Wind Tunnel 2015, which shows full-height framed mesh panels, not 1.07 m rails; gap at E728 (SW side) |
| SE extension sides (lane A glazes them at ± 7.35) | COL_ only, 2 m |
| SE end V 110.3 | COL_ only outside Uc ± 6 (S_COLUMBUS top landing = deck floor) |
| wells | 1.07 m glass rails on 3 sides; the top edge stays open for Z2 |
| shafts | COL_ ring C..C + 2.5 |

**NW face V 13:** glazing C..7.7, with a 2.0 m door-pair opening at `G.DOORS['upper_busway']` U 42.6 (stainless frame,
glass transom). Kerb strip U 20..68 × V 11.5..13 at C (concrete, WALK_), minus the head. COL_ at V 11.5 and at both ends.

**Columns:** Ø 0.6, 12 sides, `stainless`, C..springing 9.0, on the vault-edge lines Uc(V) ± 6.6. They are twins
(± 0.45 m in V) at each rib station V = 5.5 + 6k (51 columns). Columns are skipped where:
- they would overhang the deck or a hole;
- they would block a flight top (≤ 0.9 m from a well);
- they would block the E728 door;
- they are in the SE extension, where lane A already draws posts.

**Vault:**
- dark panels 0.1 m inside lane A's barrel (constant-V sections every 3 m like lane A), double-sided;
- white arched truss ribs (outer and inner chord + zigzag web) at the rib stations;
- a longitudinal Warren truss (`steel_green`, 8.1..9.0) along both column lines, V 5.5..89.8 (Wind Tunnel 2015).

**Main-deck ceiling (outside the vault band):**
- a dark plane at 7.72..7.76 with `light` skylights at lane A's two roof pyramids (17.3, 20.2) and (17.1, 40.7);
- 3 m skylight bands between Warren girders running along V every 6 m in U (girders 6.95..7.65), with purlins every
  2.5 m;
- the girder / band spacing is **illustrative** (no plan source), matched by eye to Main level 2012 and March 2025 2.

**Fascia:** `fascia` box beam 0.6 wide, C + 2.9..C + 3.4, along both vault column lines from V 13 to V 56. It sits
under the vault (springing 9.0), so it needs no scaling under lane A's 7.8 soffit.

**Forsyth lobby (F):**
- box U 52..71.5 × V 4.45..13;
- concrete walls 0.15, NW inner face at V 4.6, with a 4.8 m opening centred on lane A's bay U 68.3;
- closed `shutter` door to the NU studio on the SW wall;
- concrete ceiling slab 3.6..3.8 with holes for the Forsyth well and E851;
- floor visible top 0.05 (lane A's plaza paving would show through at 0.02), WALK_ at 0.02 as the brief says.

## Shots (`.agent/ruggles-shell/`, 960×540)
No new page errors. The builds use my scratch bundler `.agent/ruggles-shell/tools/build.mjs`, which swaps the
ruggles runtime module for one that loads the scratch GLB with LIVE doors; the shared files are untouched.
- Full build (`dist`):
  - `s_main2.png`: Main level, refined pose;
  - `s_vault.png`: March 2025, "-0.1,4.60,357.6,19,0";
  - `s_wind.png`: Wind Tunnel 2015, "7.9,4.60,378.5,199,0";
  - `s_head.png`: Forsyth head, "-9.1,4.60,331.8,356,0";
  - `s_main.png`: the brief's main-level pose. It is too close to a column pair, hence the refined `s_main2`.
- No-lane-A build (`distw`, `--only=ground,greenline`):
  - `s_lobby_in.png`: lobby from the door anchor;
  - `s_top.png`: top-down at y 40 over W(35, 50). It shows my ceiling + skylights + vault matching the main deck / band
    outlines.
- Plan checks (from the .blend):
  - `top_C.png`: WALK_ (green), COL_ (red) and columns over the plan.json polygons (blue). The decks follow the
    polygons exactly; the head and stub are the only additions.
  - `walk_C.png`, `walk_F.png`: walkable union, colliders and unguarded edges.

**Photo compares** (`research/raw/interiors/ruggles-station/compare/`, raw only):

| compare | reference | licence / author | what it shows |
|---|---|---|---|
| `shell-main_level.png` | Ruggles main level.JPG | CC BY-SA 3.0, Pi.1415926535 | Column rhythm along the vault line with the fascia at ~3 m and the girder + skylight ceiling read right. The ceiling skylights are less bright than the real glass roof. |
| `shell-vault_march2025.png` | Ruggles station interior March 2025.jpg | CC BY 4.0, 4300streetcar | Vault, ribs, twin columns, warm floor and the fan window at the end line up. The real ribs are denser (Q3) and the panels lighter (Q4). |
| `shell-wind_tunnel_2015.png` | Wind Tunnel (Main passage at Ruggles station), February 2015.jpg | CC BY 2.0, Chloé François | Framed side panels, twin columns, arches, longitudinal truss: good match. |
| `shell-forsyth_head.png` | Forsyth Street exit from Ruggles station, July 2021.jpg | CC BY-SA 4.0, Pi.1415926535 | Head floor at C, wells, fan window. |

## Walk test
Run with the lead's `research/interiors/ruggles-station/walktest.py` on a scratch build of shell + circulation
(`.agent/ruggles-shell/glb2/ruggles-station.blend`) and my routes `research/interiors/ruggles-station/shell-routes.json`.
**21/21 pass.**

Routes:
- Forsyth door → lobby → S_FORSYTH (Z2) → head → main deck;
- the lobby;
- head → main deck → landing → bridge → SE end;
- a main-deck tour around all wells;
- the landing ends;
- through the upper-busway doors to the kerb and back;
- the bridge to the E728 stub;
- S_BUSB / S_BUSA / ESC135 down to the bus platforms and S_COLUMBUS down to the plaza (Z2 flights against my holes).

Guards: bridge SW / NE, main-deck SE / SW / NE, landing SE, kerb, SE extension, OL N well, lobby SW wall.

My own check of the shell-only build (`walk_C.png`):
- one connected C area, plus a 2 m² unreachable kerb piece NE of the head;
- the only unguarded edges are the flight tops left open for Z2 (S_COLUMBUS 15 m, OLS, FOR, OLN, CR, BUSB, BUSA);
- the lobby's only open edge is the door gap.

## Known clashes (lane A / greenline), not worked around
- #30 lane A's concourse enclosure is a solid collider 0..7.8 with glazing from y 0 on the SW / SE / NE faces. It is
  visible below and through the deck in `s_main2` / `s_vault`, and the player cannot enter.
- #31 the NW wing collider (0..8.5) covers the lobby, the kerb and the head; the SE extension has lane A's paver floor
  at 0.16 and a closed collider 0..9.
- #33 the vault springs 4.4 m above C. My ribs and panels follow lane A (9.0 / 15.6) and the columns stop at 9.0.
- The S_COLUMBUS flights run through lane A's glazed SE end wall at V 110.7 (#31).
- The upper-busway door's `out` anchor (42.6, 10.5) is on lane A's road, beyond my kerb (V ≥ 11.5).
