# Zone Z1: shell (`zone_shell.py`, prefix `SH_`)

Read `zone-common.md` first. Owner files: `assets/blender/interiors/ruggles-station/zone_shell.py`,
`research/interiors/ruggles-station/shell-*`. Budget **45k tris**.

## Scope
The upper level C (y = `G.Y('C')` = 4.6) as a walkable building, plus the street-level Forsyth lobby room.
- C decks, edges, railings and columns.
- The ceilings under lane A's roof and vault.
- The SE extension floor and the top landing of the Columbus Ave stair. The flights themselves are Z2.
- The Forsyth lobby room: walls, floor, ceiling. Its stair, escalator and elevator are Z2.
- The concourse doors onto the upper busway.

Not in scope: stairs, escalators and elevators (Z2); everything below the deck soffit (Z3); fixtures and signs (Z4).

## Extents (world bboxes; build from the (U, V) polygons, not from these boxes)
| area | (U, V) | world bbox | floor y |
|---|---|---|---|
| main deck | `G.area('main_deck')` = U 1.5..68.1, V 13..48 | x −46.0..24.7, z 318.6..391.4 | C |
| busway landing | `G.area('busway_landing')` = U 12..50, V 48..56 | x −13.1..18.4, z 355.6..389.1 | C |
| vault passage + bridge over the busway | `G.area('bridge_over_busway')`: vault band V 48..89.8 (Uc(V) ± 7.0) | (in the vault bbox below) | C |
| SE extension | `G.area('se_extension')`: vault band V 89.8..110.3 | vault overall x −17.3..31.1, z 314.4..439.1 | C |
| Forsyth lobby | U 52..71.5, V 4.5..13. Use this, NOT `G.area('forsyth_lobby')`, whose V −5 is outside the facade | x −18.2..1.2, z 310.4..330.5 | F (0) |
| upper-busway kerb strip | U 20..68, V 11.5..13, at C. The road beyond is lane A | | C |

## Elements (source → position)
1. **Deck slabs** at C, top 4.6, depth `G.Y('deck')`, over the main deck, the busway landing, the bridge and the SE extension (`K.slab` + `K.walk_fill`). Floor material:
   - main deck and landing: `M['paver']`;
   - vault passage: `M['paver_warm']`.

   Leave these holes (positions from `G.vert(id)`; the hole sizes come from Z2; agree them via notes; default = flight footprint + 0.15 m):
   - OL wells: S_OLN + ESC137 (U≈24.5..36, V≈19.5..23.5) and S_OLS + ESC136 (U≈1.5..12, V≈20..24.5);
   - CR well S_CR (U≈−1.5..13, V≈36..38.6);
   - ESC135 (U≈13.5..24.8, V≈50.5..52.5);
   - S_BUSA (U≈44..50, V≈49.5..52);
   - S_BUSB (U≈29.5..43, V≈70.5..72.5);
   - elevator shafts E850, E849, E848, E728 (2.4 × 2.4 m, centred on `G.node('node-8xx-lobby')`);
   - E851 is in the Forsyth lobby.
2. **Edges**: 1.07 m railings (`K.rail` with `M['stainless']` top and `M['glass']` or mesh infill) on every deck edge and well edge that is not a wall. Specifically:
   - the bridge sides over the busway (mesh railings in Wind Tunnel Feb 2015);
   - the main-deck SE edge outside the landing;
   - the SW edge U 1.5 (glass or mesh is unknown, Q3 to the user): build glass to 2.4 m and note it.
3. **NW face of the main deck (V 13)** toward the upper busway: a glazed wall with a pair of doors at U 42.6 (door anchor `G.DOORS['upper_busway']`). Kerb strip outside at C, with a COL_ at its outer edge (V 11.5) so players don't walk into lane A's road collider.
4. **Columns**: round stainless columns (`M['stainless']`, Ø 0.6, 12 sides) on the main deck grid, C..soffit. Grid is NOT FOUND in any plan. Read it from Ruggles main level.JPG and interior March 2025 2.jpg; about 11–12 m along U and two rows near V 20 and V 32 (verify, note your reading). Vault: twin columns at the vault ribs' feet along both sides (arches looking north July 2025), ~7.4 m apart.
5. **Ceilings.**
   - Main deck: a dark steel-green truss ceiling, `M['steel_green']` bottom chords + skylight bands. Real soffit about 3.8 m above C; build it at 7.7, just under lane A's 7.8 soffit, so it does not z-fight.
   - Vault band: white ribs `M['steel_white']` plus dark panels `M['vault_panel']`, following lane A's vault (springing 9.0, crest 15.6) 0.1 m inside it.
   - Shop-row fascia beam `M['fascia']` (main level photo) at 2.9..3.4 above C along the shop rows.
6. **SE extension**:
   - the end at V 110.3 with its top landing for S_COLUMBUS (WALK_ at C, Uc(110.3) ± 6);
   - the side glazing is lane A's;
   - add the fan-window frame only if lane A's is missing (check a shot first).
7. **Forsyth lobby** (F = 0):
   - concrete walls `M['concrete']`, paver floor, ceiling at 3.6 = underside of the upper-busway deck;
   - doors at the lane-A bay U 68.3 (V 4.45): the opening is 6 m wide, so leave a 4.8 m clear gap in your inner wall;
   - the NW inner wall face 0.15 m inside lane A's facade (V 4.6);
   - wall off U < 52: the NU studio is closed, so build a blank wall with one closed door.
8. **Under-deck soffit** of the C slab is visible from the busway. It is part of the slab's bottom face; Z3 adds beams.

## Walkables and colliders
- WALK_ for every C floor (minus wells and shafts) and the Forsyth lobby floor (y 0.0; lane A's ground is 0 too, so make it 0.02 to win).
- COL_ for: railings; glazed faces; the lobby walls; the kerb edge; the outer face of each elevator shaft above the floor; the columns.

## Lane-A clashes to expect (note them, do not work around them)
- Lane A's concourse glazing from y 0 on the SE / NE faces of the main deck (#30): visible under and through the deck.
- Lane A's SE extension paver floor at 0.16 and glazing 0..9 (#31).
- The vault springing is only 4.4 m above C (#33); your vault ceiling follows lane A's.

## Acceptance
1. Plan overlay: a top-down shot at y 40 over W(35, 50) matches `plan.png`. Decks, wells and the vault band must fall within 0.3 m of the plan.json polygons. The lead checks the .blend against plan.json.
2. Photo compares (camera "x,y,z,yaw,pitch", feet y):
   - Ruggles main level.JPG (CC BY-SA 3.0, Pi.1415926535): about "-13.4,4.60,345.5,287,0". Refine the pose and note it. Check the column rhythm, the fascia and the truss ceiling.
   - Ruggles station interior March 2025.jpg (CC BY 4.0, 4300streetcar): "-0.1,4.60,357.6,19,0" looking along the vault to the Forsyth fan window. Check the vault ribs, the twin columns and the floor tone.
   - Wind Tunnel (Main passage at Ruggles station), February 2015.jpg (CC BY 2.0): "7.9,4.60,378.5,199,0". Check the bridge railings.
   - Forsyth lobby: no interior photo from the doors exists, so take a free shot from the doors "-8.4,0,313.5,40,0" and judge it for plausibility.
3. Walk test, on the lead's no-lane-A-collider build:
   - Forsyth door → lobby; then via the Z2 stair to C;
   - walk the whole C level, the vault to the SE end and the bridge;
   - no fall-through, no trapped spots; every edge is guarded.
4. Within 45k tris; palette keys only.
