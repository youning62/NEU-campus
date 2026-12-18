# Brief: fences-railings (streetscape)

Read `research/dispatch/streetscape/_common.md` first.

## Owned files
`src/world/streetscape/fences-railings/**`: entry `index.js`, 3rd in the SUBS loop.

## Scope
All fences and railings on the public street surface: OSM `barriers` (86 fence, 54 wall, 19 retaining_wall, 2 hedge;
hedges go to greenery), black steel picket fences along front yards and campus edges (very common: Forsyth St, Huntington
north side, St Stephen, Gainsborough), chain-link (construction sites, the Orange Line corridor edge, pitches),
granite posts with chains, low granite/concrete walls, and pipe railings at ramps and steps on sidewalks.
**Currently nothing draws OSM barriers** (only columbus-garage uses them).

## Not yours
- Green Line reservation guard rails and platform pickets: greenline-track.
- Fences inside building/site modules: the building agents. Check `src/world/b/**` visually.
- Pitch fences owned by site modules.

## References
- `forsyth_1148047130948716`: black picket fence ~1.2 m along Forsyth.
- `station-ne_1529475639240601`: black picket on Huntington inbound.
- `ststephen_1765509124536320`: low iron fences at front yards.
- `columbus_1497062898994845`: construction chain-link with jersey barriers at Columbus/Ruggles.
- Ortho for fence lines (shadows).
- OSM `ctx.data.barriers` (`{p, t}`): check each one near campus against the ortho/Mapillary. Some are stale.

## Budget
≤ 4 draw calls (picket = alpha-tested texture on quads or instanced posts plus a rail sweep; chain-link = alpha quads;
walls merged) and ≤ 40k triangles in a view. Colliders via `ctx.colliders.addPolyline(pts, 0, h)`.

## Acceptance
- Compares on Forsyth, Huntington inbound and St Stephen show the right fence type, height and colour.
- No fence crosses a road, crosswalk, building entrance or `ctx.siteKeepOut` polygon (`S.inKeepOut` on samples every
  1 m; break the run there).

## Coordination
Fences go on property lines (back of sidewalk). Use `S.geo.inBuilding` to stay outside footprints, and leave gaps at
building entrances and paths (`S.geo.footClear`).
