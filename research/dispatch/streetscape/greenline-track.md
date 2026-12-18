# Brief: greenline-track (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
`src/world/greenline.js` and `src/world/greenline/**` (track, corridor, stations, headhouses, trains, common). This is
the legacy module `greenline` in index.js; edit in place. It runs **before** the building modules, so `ctx.siteKeepOut`
does not exist yet. Stay inside the reservation and the corridor.

## Scope
Green Line E-branch surface section (portal ≈ (60,−76) to beyond Longwood): rails, ties/embedded track, ballast, the
**reservation edge** (low concrete curb wall plus black steel guard rail on round posts facing the road), centre
**catenary poles** with cantilever arms and wires, **platforms** (Northeastern and MFA: low side platforms with yellow
tactile edges, black picket fence on the back, small shelters, signs), track crossings at intersections, LRT signals on the
reservation, and the Orange Line / SW Corridor cut items already noted:
- the trench is too wide near the ISEC bridge on the Snell side (~30 m);
- the SW open cut is uncovered at Ruggles (`corridor.js`; see `research/dispatch/_tracker.md`).

## Audit (lead, 2026-12-17)
`.agent/streetscape-lead/audit/hunt-station.png` and `hunt-station-top.png` vs the reference `station-sw_1733165185487518`
(pano at (−1.8,−63.2), yaw 128) and `station-ne_1529475639240601`:
- **Reservation:** the game shows gravel plus a green grass verge strip and no edge wall. The reference shows a ~0.6 m
  grey concrete curb wall with a black steel rail (two rails on round posts, ~1.0 m high, posts ~2.4 m apart) all along,
  and no grass.
- **Platforms:** the game has one yellow-edged strip. The ortho (`--rect -60,-90,60,0`) shows two narrow side
  platforms with yellow tactile strips and shelters, staggered around the Forsyth/Opera Pl crossing.
- **Catenary:** the game has a single black centre pole with wires. Check the pole type: steel tubular centre poles with
  twin cantilever arms, spacing ~ 30–40 m, contact wire ~5.5 m.
- **MFA** (`hunt-mfa_1123071553670904`; ortho `-520,150,-400,260`): a higher concrete wall (~1 m) on the outbound side,
  trees inside the reservation, yellow platform edges, Type 7/8 trains.
- **Trains:** white bodies with a green stripe, 2-car. Keep the animation.

## References
Ortho crops as above. Mapillary panos along Huntington: use the lead's `mly.py` at points every ~150 m from (40,−80) to
(−480,210). Commons: "Category:Northeastern station (MBTA)" and "Category:Museum of Fine Arts station".

## Budget
The whole greenline module ≤ 30 draw calls (currently Batch-merged per material; keep that) and ≤ 150k triangles in any
view. Guard rails and posts: sweep/instanced. Wires stay one LineSegments.

## Acceptance
- Compares at the two station poses above, the MFA pose and one mid-block pose. Top-down vs ortho at Northeastern and MFA:
  platform positions and lengths within ~1 m, wall/rail continuous, no grass verge.
- Trench width at the ISEC bridge matches the ortho.
- No module errors. Trains still run.

## Coordination
- Road surface, bus lanes and crossings paint: roads-markings. Agree who draws the track crossing surface.
- Ruggles station building and busway: the ruggles-station module (corridor.js already skips the legacy hall when it is
  overridden; keep that).
- Headhouses (Symphony/Prudential): polish only if time allows.
