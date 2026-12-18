# Brief: greenery (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
- `src/world/streetscape/greenery/**`: entry `index.js` (`name`, `disables`, `build(ctx, S)`), called last in the
  streetscape SUBS loop.
- `src/world/ground/greenery.js`: `patchData(data)` runs before `planGround`; `build(ctx, plan, M, Y)` runs after the
  ground layers. Both are already wired in ground.js.
- You may import `streetscape/trees.js` (species and textures) read-only, or copy it into your folder.

## Scope
Street trees with real species, positions and sizes; tree grates and tree pits; raised planters and planting beds along
streets (Forsyth St, ISEC/EXP edge); verge lawn strips; hedges along streets; and the park/campus fill-in trees outside
designed sites. **Plus the stale ground area below.**

### Fix 1: bare dirt SW of Renaissance Garage (from the Columbus lead)
OSM `landuse=construction` "Ruggles Station Improvements" (bbox x −62…68, z 356…475) renders as a huge dirt field. The
2023 ortho (`.agent/streetscape-lead/dirt-ruggles.jpg`, rect −70,350,80,490) shows:
- an asphalt drive along the NW edge, by the Orange Line;
- a large square lawn in the centre (≈ x −40…10, z 420…470);
- a lawn strip by the Ruggles headhouse/garage;
- a red-brick plaza SE toward Ruggles St (≈ x 20…60, z 440…480);
- a curved concrete path along the south;
- a few trees.

In `patchData`, return a copy of `data` with that area replaced by grass/paved/parking polygons traced from the ortho. Use
existing kinds: `landuse=grass`, `amenity=parking` or a plaza kind, so `planGround` draws them. The game top-down is
`.agent/streetscape-lead/audit/dirt-top.png`. Also check the sand patch at the Columbus/Ruggles corner (≈ (130,395);
`audit/columbus-ruggles.png`) and any other `landuse=construction` or `natural=sand` in the campus that the ortho shows as
finished.

## Replaces / disables
Candidates: `streetTrees`, `osmTrees`, `grates`, `parkTrees`, `campusTrees`, `pathTrees`. Disable each one you replace
with real placements. The legacy output is 6,339 trees, generic, too dense and 44 % locust. Real campus streets have
fewer, smaller, more varied trees.

## RULE: respect ctx.siteKeepOut (mandatory)
Every tree, planter or hedge you scatter must pass `S.inKeepOut(x,z) === false`. `S.geo.free` and `S.okProp` already
refuse keep-out points; use them for every placement. Designed sites (Krentzman Quad, the Centennial Common oval, the
compass-rose plaza, the Speare–Stetson quad) are owned by their site modules. Put **nothing** there, not even "fill-in"
trees. Verify with a top-down shot of Krentzman Quad (`"72,90,-35,0,-89"`) and Centennial Common (`"-95,120,300,0,-89"`).

## References
- Ortho at 0.15 m shows every street tree crown and grate. Count trees per block face from crops such as station
  `-60,-90,60,0`, Forsyth `-180,-130,-60,-10` and Columbus `80,320,220,440`. Use the BPDA ortho, or Esri for reference only.
- `research/streets.md`: honey locust and London plane in square steel grates on Huntington (Krentzman side); young
  street trees in raised beds with ornamental grasses on Forsyth.
- Mapillary `research/streets/mapillary/`:
  - `forsyth_1148047130948716`
  - `forsyth-s_1160118379791959`
  - `ststephen_1765509124536320` (mature trees, St Stephen)
  - `fenway-mfa_1151856823920531` (Fenway cherry/oak, lawn)
  - `hunt-mass_1188662553839558` (tree in grate on brick)
  - `leon_1478939990838726` (lawn verges, Leon)
- Commons, for the species look in winter/summer: honey locust, London plane, little-leaf linden, red oak, Japanese
  zelkova, Kwanzan cherry.

## Budget
Trees are the biggest triangle cost on the map. Instanced, banded and LODed, the result must be **≤ the legacy tree
cost**: currently ~16 draw calls (core/cards/far per species) and about half the frame's triangles in leafy views.
Target ≤ 16 draw calls and ≤ 350k triangles in any street view. Grates and planters: ≤ 3 draw calls.

## Acceptance
- Top-down vs ortho at the station, Forsyth and Columbus/Ruggles: tree positions within ~2 m, counts match.
- Three street-level compares; species silhouettes are plausible.
- The Ruggles dirt field is gone (lawns, drive and plaza as in the ortho).
- Nothing in any siteKeepOut polygon, and no trees in roads, on the reservation or inside building footprints.

## Coordination
- West Village courtyards: westvillage-landscape. Krentzman/Centennial: core site-*. Speare quad: speare-stetson-quad.
- Round-1 `src/world/campusSouth/landscape.js` also adds trees in West Village. Report any doubling to the lead.
- Leave road surfaces and sidewalk material to roads-markings.

## Addendum 2026-12-18
- Keep BPRD trees clear of the **shop strips**: shop-block storefront zones along Huntington, Mass Ave, Gainsborough and
  Columbus. No trunk within ~1.5 m of a shopfront facade or entrance (`ctx.footprints.nearestWall` distance) and no
  canopy through awnings. If a BPRD tree really stands there, keep it and shrink the canopy. Report conflicts to the lead.
- Trees are modelled in Blender per species (`tree-<species>.blend`, near + `LOD1` far models), then placed from
  `bprd_trees.json` with size from DBH. See _common addendum (2).
