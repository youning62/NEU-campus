# streetscape/fences-railings: notes

## What is built
- Code: `src/world/streetscape/fences-railings/` (runs.js = verified run list, index.js = placement, tex.js = `?noglb` fallback atlas).
- Blender segment types (one per prop, `fence-` / `railing-` / `wall-` prefixes) in `assets/blender/props/*.blend`,
  exported to `assets/glb/props/*.glb` and placed through the lead's `propGLB.js` (`loadProp` / `placeProp`):
  - fence-picket and fence-picket-post: 2.4 m bay, 1.2 m, spear pickets every 0.12 m. Near model about 300 tris, LOD1 alpha card.
  - fence-iron and fence-iron-post: 1.8 m bay, 0.95 m, loop-top front-yard fence. LOD1 card.
  - fence-chainlink, fence-chainlink-post, and fence-screen (scrim tinted per instance).
  - fence-mural: 14.4 m plywood hoarding bay (3 panels), with an off-white top cap, dark joint battens every 2.4 m and 4x4 posts behind.
    The paint is a stylised colour-block impression of the real panel order and proportions: a dark-blue panel with a generic crane glyph in a ring, an orange/red leaf panel, and a blue/teal triangle panel with diagonal stripes.
    It is not a copy of the artwork, which is the artist's copyrighted work (`.agent/fences-railings/mural.py`).
  - railing-parapet, railing-parapet-pier and railing-parapet-box (underpass):
    - Weathered granite wall (#8b8478 with darker run-off staining, 512 px texture), with a separate coping slab overhanging 3 cm.
    - Cast-iron railing: heavy post per bay with cap, three rails, bars, and a ring motif in the lower band.
    - Taller granite piers (1.55 m plus a cap slab and weathered top) every 10 m.
    - A dark utility box on every 4th pier.
  - wall-jersey-screen: F-shape jersey barrier with a green screen panel on top.
  - railing-pipe and railing-pipe-post (placed as black stoop handrails on St Stephen, tinted per instance). Modelled but not placed yet: wall-jersey, wall-granite-postchain and wall-low.
  - Generator script (re-runnable): `.agent/fences-railings/fences.py` and `atlas.py`.
- Placement: runs follow the back-of-sidewalk line of the game's own road model (`S.sideSamples`), or OSM barrier lines.
  - Each bay is stretched to fit the polyline segment, and the street face (Blender −Y) is turned toward the road.
  - Runs are sampled every 1 m and broken wherever a sample falls in `S.inKeepOut`, a building (0.25 m), a road or
    driveway, a crossing or steps, a footpath, or within 2.5 m of rail.
  - Collider: `addPolyline`. The line is also claimed with `geo.occupy`.

## Runs (r2: 19 runs, 35 pieces, ~1.7 km, 835 instances, 16 stoop handrails)
| run | type, height | source |
|---|---|---|
| Forsyth St W side (z 44–86) | picket 1.2 m | Mapillary 1148047130948716 |
| Huntington/Forsyth NW corner, demolished site (Forsyth W and Huntington N) | mural hoarding 2.45 m + black scrim | 1474168741310588, 1162201366499222, 964405886524202 |
| Saint Stephen St, N side (x −4…236, Fenway Center frontage x 84–144 excluded) and S side (x 96–222) | iron 0.95 m on the front-yard line (1.9 m N / 1.7 m S in front of the facades, by ray-cast to the facade from each curb sample). N side: 8 openings + black stoop handrails at the stoops verified in the panos (`.agent/fences-railings/stoops.py`). S side: closed (no stoop verified) | 1765509124536320, 29708205758816669, 1829640494908544, 29979935178278803, 1698354301887811, 1831306168207904, 1131334793013930, 1923704122338712 |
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
r2 (same pose, same build, `?nofences` A/B): 254 → 258 calls, 1,073,989 → 1,075,151 tris (**+4 calls, +1.2k tris**).

r1:
Huntington station pose (30,1.7,−72, yaw 128), A/B in the same build (`?nofences`):
- Without fences: 197 calls / 995,832 tris.
- With fences: 201 calls / 996,614 tris.
- Delta: **+4 draw calls, +0.8k tris**.

Worst case on St Stephen: picket/iron near and LOD1 bands, ≤ 4 calls. Iron near range is 55 m, picket 70 m.

## Open issues
- St Stephen: the fence is now on the yard line. The game's sidewalk paving still runs up to the facades (ground's).
  The yards should be planted, with hedges along the fence; that belongs to greenery.
- The stoop steps themselves are not modelled (no St Stephen building modules). Openings that could not be verified in a pano are left closed.
- Columbus construction fence: the Mapillary GPS is about 10 m off. The run is along the SE back of sidewalk near the camera, so in the compare it shows further ahead than in the photo.
- **Open:** granite posts with chains. The type is modelled and wired, but no verified site has been found yet.
- Pipe handrails are placed only at verified St Stephen stoops. The Forsyth steps (Knowles Center) belong to that building module, which already draws its own railings.
- A WebGL shader error (vColor vec3/vec4) also appears with `?nofences`, so it is not from this module. bus-stops also throws `placed is not a function`.
