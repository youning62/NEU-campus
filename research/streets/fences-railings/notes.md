# streetscape/fences-railings: notes

## What is built
- Code: `src/world/streetscape/fences-railings/` (runs.js = verified run list, index.js = placement, tex.js = `?noglb` fallback atlas).
- Blender segment types (one per prop, `fence-` / `railing-` / `wall-` prefixes) in `assets/blender/props/*.blend`,
  exported to `assets/glb/props/*.glb` and placed through the lead's `propGLB.js` (`loadProp` / `placeProp`):
  - fence-picket and fence-picket-post: 2.4 m bay, 1.2 m, spear pickets every 0.12 m. Near model about 300 tris, LOD1 alpha card.
  - fence-iron and fence-iron-post: 1.8 m bay, 0.95 m, loop-top front-yard fence. LOD1 card.
  - fence-chainlink, fence-chainlink-post, and fence-screen (scrim tinted per instance).
  - fence-mural: 4.8 m plywood hoarding bay with a painted geometric mural.
  - railing-parapet and railing-parapet-pier: 0.62 m concrete curb wall plus a black bar railing, 1.35 m total, piers every 10 m.
  - wall-jersey-screen: F-shape jersey barrier with a green screen panel on top.
  - Modelled but not placed yet: wall-jersey, wall-granite-postchain, railing-pipe, railing-pipe-post and wall-low.
  - Generator script (re-runnable): `.agent/fences-railings/fences.py` and `atlas.py`.
- Placement: runs follow the back-of-sidewalk line of the game's own road model (`S.sideSamples`), or OSM barrier lines.
  - Each bay is stretched to fit the polyline segment, and the street face (Blender −Y) is turned toward the road.
  - Runs are sampled every 1 m and broken wherever a sample falls in `S.inKeepOut`, a building (0.25 m), a road or
    driveway, a crossing or steps, a footpath, or within 2.5 m of rail.
  - Collider: `addPolyline`. The line is also claimed with `geo.occupy`.

## Runs (19 runs, 66 pieces, ~1.6 km, 809 instances)
| run | type, height | source |
|---|---|---|
| Forsyth St W side (z 44–86) | picket 1.2 m | Mapillary 1148047130948716 |
| Huntington/Forsyth NW corner, demolished site (Forsyth W and Huntington N) | mural hoarding 2.45 m + black scrim | 1474168741310588, 1162201366499222, 964405886524202 |
| Saint Stephen St, N side (full length) and S side (x 96–222) | iron 0.95 m, openings at building midpoints | 1765509124536320 and others |
| St Stephen/Gainsborough parking lots | OSM fences, picket 1.5 m | 1153156297574006 |
| Huntington underpass beneath Mass Ave (both ramps) | OSM retaining walls → parapet 1.35 m | 1175716224988540, 1459557158943061, 3713516372217494 |
| Columbus Ave NW side, Carter Playground | picket 1.5 m, 7.5 m behind the sidewalk | 1661990822088407 |
| Columbus Ave SE side at Ruggles St, construction site | jersey + green screen, black scrim | 1497062898994845 |
| OSM: Fenway lot divider, Fens fences, 3 small walls | chain 1.8 / picket 1.2 / wall 0.6 | OSM + ortho |

OSM barriers deliberately not drawn:
- The Green Line portal ramp walls: greenline-track.
- The Orange Line / SW Corridor trench walls and the Ruggles portal fences: greenline `corridor.js`.

Barriers more than ~700 m out are not drawn because they are unverified.

Building-owned fences are not duplicated: Speare Hall's Huntington fence, the Stetson/Speare quad, Dodge areaway, Krentzman Quad, Annunciation Cathedral, NEC, WIT and others.

## Performance
Huntington station pose (30,1.7,−72, yaw 128), A/B in the same build (`?nofences`):
- Without fences: 197 calls / 995,832 tris.
- With fences: 201 calls / 996,614 tris.
- Delta: **+4 draw calls, +0.8k tris**.

Worst case on St Stephen: picket/iron near and LOD1 bands, ≤ 4 calls. Iron near range is 55 m, picket 70 m.

## Open issues
- St Stephen: OSM/game buildings sit right at the back of the sidewalk, so the fence is pulled to ≥ 0.6 m off the facade.
  Real front yards are 1.5–3 m deep.
- Stoop openings are placed by heuristic (one per building frontage), not surveyed.
- Columbus construction fence: the Mapillary GPS is about 10 m off. The run is along the SE back of sidewalk near the camera, so in the compare it shows further ahead than in the photo.
- No verified sites yet for granite posts with chains or for sidewalk pipe handrails. Both are modelled and the types are wired.
- A WebGL shader error (vColor vec3/vec4) also appears with `?nofences`, so it is not from this module. bus-stops also throws `placed is not a function`.
