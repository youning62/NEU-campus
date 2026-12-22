# Zone Z3: below the deck / platforms (`zone_below.py`, prefix `BD_`)

Read `zone-common.md` first. Owner files: `assets/blender/interiors/ruggles-station/zone_below.py`,
`research/interiors/ruggles-station/below-*`. Budget **30k tris**.

## Scope
What a rider sees under the C deck:
1. **The OL hall**: the Orange Line island platform under the main deck, U 1.5..68.1, V 15.6..26, platform at `G.Y('P')` (greenline's, walkable already: do NOT add a WALK_ over it).
   World bbox x −44.1..8.5, z 320.4..376.6.
2. **The CR island under the deck**: U 1.5..68.1, V 35..41.5 (world bbox x −29.8..19.9, z 333.5..387.0). It holds the foot of S_CR (Z2) and E849, and gets a ceiling and walls in the same style.
3. **The deck underside over the lower busway**: busway landing and bridge, U −6..90, V 48..80, bus lanes at 0 and platforms at 0.25 (world bbox x −25.2..63.1, z 326.1..418.5). It is seen from the busway: soffit, beams, column piers between the bus platforms, lighting.

Not in scope:
- the platforms and tracks themselves (greenline);
- the canopies and the Track 2 ramp (lane A);
- stairs and shafts (Z2);
- signs (Z4).

## Elements (OL platform photos Aug 2018 (1)(2)(3) and July 2025; lower busway March 2025; View under concourse Sep 2025)
1. **OL hall ceiling**: a black metal grille `M['grille']` with fluorescent strips `M['light']` along both edges. It has circular **light wells** under the C-level openings. Build each as an `M['stainless']` drum with a green-yellow tinted `M['light']` disc, about 4 m in diameter; positions are under the OL fare area, read them from the photos and note them.
   - Real height ≈ 4.0 m above the platform, so build it at `G.Y('P') + 4.0` = −0.45.
   - That is above greenline's soffit at −0.9 (#30), which will hide it until that is fixed. Build it anyway and note it.
2. **OL hall walls**: NW wall (V≈14.8) and SE (track-side) wall.
   - Board-formed concrete `M['concrete']` with curved white wall brackets / arches.
   - The low black fence along the trackbed edge is `M['grille']`; check whether greenline has one before adding.
   - Height: P to the ceiling.
3. **Plenum** between the ceiling (−0.45) and the C deck soffit (3.8): only visible through the wells. Close it with concrete liners where needed; Z2 builds the well liners, agree the split in notes.
4. **Glass waiting shelter** on the OL island (photo (1): black frame, orange panel "RUGGLES"): one, near U≈45, V≈21 (verify). The structure is `M['grille']` + `M['glass']`; the orange panel is Z4's sign, build only the frame.
5. **CR island under the deck**: the same ceiling style at `G.Y('P') + 4.0`, concrete walls on the NW side if the photos show them (Track 1 and 3 July 2025).
6. **Busway underside**: the C slab bottom is Z1's.
   - Z3 adds downstand beams every ~7.4 m across the bridge, `M['concrete']`, 0.6 deep below 3.8.
   - Round piers `M['concrete']` Ø 0.9 between bus lanes where the photos show them (lower busway March 2025; View under concourse Sep 2025).
   - Strip lights.
   - Piers need COL_ (bus-lane players).
7. **Ruggles St OL exit**: nothing beyond Z2's stair and Z4's turnstiles.

## Helpers
- COL_ for walls, piers and shelter.
- **No WALK_ on greenline's platform.** Add WALK_ only if you build a floor that greenline lacks, which is not expected.
- Do not put COL_ on the platform edge; greenline handles the tracks.

## Lane-A / greenline clashes
- greenline's flat soffit at −0.9 and its plain tunnel walls cover the hall (#30).
- The cut is 3 m deeper than reality (#34), so the hall is 8.25 m from the platform to the deck soffit instead of 5.2. Hence the ceiling at P + 4.0.
- Lane A's OL canopy strip (5.6–6.3) begins at U 1.5. Stop the hall ceiling there.

## Acceptance
1. Photo compares:
   - Orange Line platform at Ruggles station (1), August 2018.jpg (CC BY-SA 3.0, Pi.1415926535) at "-8.8,-4.45,338.9,138,0": grille ceiling, light-well drum, side walls, shelter. Refine the pose.
   - MBTA Ruggles station lower busway March 2025.jpg (CC BY 4.0, 4300streetcar) at "2.7,0.25,387.2,318,0": deck underside and piers.
   - View under concourse at Ruggles station, September 2025.jpg (CC BY-SA 4.0) at "27.4,0.00,416.5,318,0".
2. Walk test: the full OL island under the deck, no new obstacles in the platform walking path (≥ 2.5 m clear beside the stair wells); the busway lanes are walkable around the piers.
3. Within 30k tris.

## Lead update 2026-12-21 (round 1, see review-below.md)
The engine ignores surfaces below 0 (#14), so **Z3 now adds WALK_ over greenline's OL and CR islands at G.Y('P')**, with COL_ on
their edges. This replaces "no WALK_ over greenline's platform" above. The runtime wrapper `belowGrade()` in ruggles-station.js
makes these WALK_ (and Z2's below-0 STAIR_) count. walktest.py uses the same semantics.
