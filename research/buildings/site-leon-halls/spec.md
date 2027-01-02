# Leon St halls site (sub-area E): spec

Module `src/world/b/westvillage/site-leon-halls.js` (logic `_site-leon-halls/site.js`, data `_site-leon-halls/plan.json`),
surfaces `assets/glb/westvillage/site-leon-halls.glb` from `assets/blender/westvillage/site-leon-halls.blend`
(`build_blend.py`, fed by `geo.json`; both written by `plan.py`). Round 1.

## 1. Spatial briefing

The Leon St halls form a closed block: Lake Hall (north, on Greenleaf St) and Nightingale Hall (north-east, on Forsyth
St) wrap the north side, Holmes and Meserve halls (west, on Leon St) the west side, Shillman Hall the south-east. The
heating plant (rounded brick box, chimney at its north-west corner) stands free in the middle. The ground between
them is not a lawn: it is a service back yard on three levels.

* **South yard, at street grade.** Asphalt, entered from Forsyth St by the drive between Nightingale's south face and
  Shillman's north face (the drive mouth and the Forsyth sidewalk are the ground module's). From east to west along
  the plant's south face: the yellow hatch on the drive along Nightingale, the vehicle ramp down to the plant yard
  between the plant and Nightingale, the dumpster enclosure (two bays, two dark green containers), the van bay, five
  yellow pipe bollards with a top rail, the white-roofed shed and the dark grey equipment box. South of them the
  fuel-oil tank pad (two round covers) and three accessible stalls along the edge of Shillman's raised north terrace.
  The yard narrows south between the alley wall and Shillman's west bed and ends at the south service drive.
* **The alley, 1.25 - 1.76 m below grade.** Along the Holmes and Meserve east faces, 4 - 8 m wide, closed at its north
  end by Lake's short south face, separated from the yard by a concrete retaining wall (yellow-painted coping, black
  picket fence). Its floor falls from both ends to a low point at z 219 - 224 (drain). Its south mouth, 2.4 - 3.3 m
  wide between the Meserve areaway parapet and a wall holding the raised birch bed, rises gently to a landing and a
  stair of 7 risers up to the walk at the south drive (double stainless handrail on posts, white end post; the
  parapet's galvanised railing continues down the stair's west cheek wall).
* **The plant yard, 1.42 m below grade.** North of the plant, between the plant's north face and the Lake /
  Nightingale courtyard faces. It is reached by the vehicle ramp between the plant's east face and Nightingale's west
  face (from the drive at z 219 down to z 204, 8 %, then easing to the yard) and by a narrow ramp between the plant's
  west face and the alley wall (z 212.5 down to 197). The plant's chimney drum stands half in it.

Game coordinates: metres, x east, z south, y up. Street grade = game 0 (the DEM reads -0.30 on all four streets).

## 2. Plan polygon and seams

One mask ring, 2 918 m2, x -130.9 .. -62.5, z 179.5 .. 269.7 (`plan.json` masks; the same ring is the tree claim and
the scatter keep-out). It is the block interior minus:

| neighbour | rule |
|---|---|
| streets, sidewalks, kerbs, drive mouths (ground module `surfaces.json` change mask) | stays 2 cm clear; the walk and yard surfaces meet the ground module's road flush (0.02 yard, walk kerb face 0.12 down to it) |
| Centennial Common site (sub-area F) plan polygon at the south drive's east end | stays 2 cm clear (`F_NEAR` in plan.py, as that site drew it on 2027-01-01) |
| Shillman north terrace (DEM +0.35 over the yard, not Parking in the groundplan) | left to the generic ground (open item) |
| Meserve areaway inside its parapet (Meserve module: parapet, railing and walkway slab at 0.02) | the Meserve module's; the site meets its parapet and cross wall faces |
| Meserve south frontage west of x -130.9 | generic ground (open item, round 2) |
| Greenleaf St building side / Kariotis passage (law plaza block) | not touched this round (open item, round 2) |
| buildings | the ring runs 0.3 m into the footprints (buildings stand above the stencil's reach) |

## 3. Levels (game y)

| surface | y | source |
|---|---|---|
| yard asphalt | 0.02 | DEM +0.1 .. +0.2 over the streets; flush with the ground module's road layer at both drives |
| walk at the stair head | 0.12 | kerb to the drive (photo 1294989616135745) |
| alley floor | -1.25 (z 204 .. 208) -> -1.76 (z 219) -> -1.74 (z 224) -> -1.58 (z 236) -> -1.45 (z 247.5) | DEM centre line (x -124 .. -125), -0.30 street offset |
| alley mouth | -1.45 (z 247.5) -> -1.07 (z 259.5), landing -1.07 to z 260.5 | slope between DEM floor and stair landing |
| alley stair | 7 risers x 0.17, treads 0.30, risers z 262.30 .. 260.50 | photo (stair handrails); the DEM's linear ramp in the 2.4 m slot is interpolation (sparse ground returns under the bed's birches) |
| raised bed B1 | soil 0.35, walls 0.45 | ortho, photo |
| beds at grade (strip, Shillman west bed) | 0.12 | kerbs 0.17 |
| plant yard | -1.42 | DEM -1.35 .. -1.52 (z 186 .. 196) |
| vehicle ramp | -1.42 (z 196) -> -1.20 (z 204) -> 0.02 (z 219.2); east side warps up to 0.02 at x -72 | DEM profile x -91 .. -85; DEM across x -87 .. -65 at z 214 .. 216 |
| narrow ramp west of the plant | -1.42 (z 197.2) -> 0.02 (z 212.5) | DEM x -119 (z 200 -1.04, 204 -0.80, 212 +0.04) |
| pads | tank 0.08, enclosure 0.06, equipment 0.17 | ortho |

## 4. Evidence table

Sources: BPDA 2023 ortho (OR), DEM 2021 bare earth (DEM), BPDA groundplan (GP), Mapillary (MLY, ids), Commons Meserve
photo 2008 (CM08), LiDAR 2024 crowns (LI), building GLBs probed in node (GLB). "Measured" = position and size from a
source; "inferred" = present in a source but size / detail assumed; "assumed" = no direct evidence.

| element | evidence | status |
|---|---|---|
| **areaway verdict** | Leon St faces: basement windows sit directly on the concrete sidewalk, granite kerb and tree pits, no areaways or railings (MLY 1886375322711447, 1476829884590894, 1059635883819172, 1139963055483779, 1158205019918636, 1853582892452066, 1173626988975531, 3010315709316000, 1629599392298434, 2114180516651492). The survey's DEM strip x -140 .. -130 is interpolation under the buildings of the real sunken alley on the **east** faces; the strip x -108 .. -100, z 230 .. 250 is flat (-0.25 .. +0.17) | no areaways on Leon St; alley built on the east side |
| sunken alley, floor, wall edge x -120.6 .. -121.8 | DEM (floor -1.8 .. -2.1, sharp edge), OR (yellow-painted wall coping z 228 .. 244.5) | measured |
| alley retaining wall W1, jog wall, wall W2 | OR (edges), DEM | measured position, thickness assumed 0.30 |
| picket fence on W1 | CM08 (tall black picket fence by the birch bed) | inferred (height 1.5) |
| picket fence on W2 | none (guard needed over a 1.6 m drop) | assumed |
| alley stair, 7 risers, handrails, white post | MLY 1294989616135745 / 2449767532097054 (2026-11): stainless double rail descending north, white end post at the wall | inferred (riser count from the handrail drop) |
| cheek wall + galvanised railing z 258.9 .. 262.3 | MLY (railing continues to the stair head), OR (pale parapet to z 262) | measured (continues the Meserve parapet) |
| raised bed B1, birches, arborvitae, shrubs, grey cabinet, yellow post | MLY 1294989616135745, CM08, OR, LI 19487 / 19488 | measured / inferred |
| walk at the stair head, kerb | MLY 1294989616135745 (kerb, concrete), GP Sidewalk ring | measured |
| plant yard -1.42 | DEM | measured; no photo |
| vehicle ramp, warped east side | DEM, MLY 2056222921599488 (drive falls west into the yard) | measured |
| narrow ramp west of the plant | DEM | measured; no photo |
| plant north door landing + stair | plant facade spec (north door inferred there) | assumed (Request) |
| equipment cabinets in the plant yard | OR (pale boxes along Lake's south face) | inferred (heights assumed) |
| dumpster enclosure, 2 containers | OR (CLAHE: pale walls, two boxes) | measured plan, heights assumed |
| van bay, parked van | OR (dark vehicle x -104.5 .. -102, z 216.5 .. 222) | measured |
| 5 yellow bollards + rail | MLY 2056222921599488 (yellow rail structure at the plant's south face), OR | inferred positions |
| equipment box, dark grey metal | MLY 2056222921599488 (tall dark grey clad box), OR roof x -116.7 .. -113.5, z 221.5 .. 229.5 | measured plan; height 4.0 assumed (photo suggests taller: open item) |
| white-roof shed | OR roof x -117.2 .. -111.2, z 214.2 .. 220.4 | measured plan; walls / height assumed |
| tank pad, 2 covers | OR | measured |
| 3 accessible stalls, symbols, hatched aisle | OR (white symbols at (-103.6, 232.3), (-100.2, 230.0), (-98.2, 228.1); yellow lines running SE to 1 m short of the terrace edge) | measured |
| hatch along Nightingale's south face, manhole | MLY 2056222921599488 | inferred (stripe count) |
| yellow barrier on the alley edge | OR (z 238.5 .. 243) | measured plan |
| planting strip on the alley edge, honey locust | OR, LI 19594 | measured |
| Shillman west bed, hedge, two honey locusts | OR, LI 19460 / 19461 | measured |
| skirts: Holmes / Meserve / Lake faces on the alley floor, Lake / Nightingale / plant faces and the chimney drum on the plant yard | GLB faces probed: halls at their OSM lines, plant base 3 cm outside; buildings start at y 0. The skirt faces meet end to end: mitred where two offset footprint edges meet (the plant's rounded corners are 0.5 m edges), so no slit shows the void under a building | geometry closure (Requests for basement openings) |

## 5. Materials and budget

Seven materials, one merged mesh each (objects `pit_eln_*`): asphalt_yard (swapped at runtime for the ground's road
material: same asphalt as the drives), concrete_cast, brick_foundation (generated brick bond), steel_fixtures (colour
atlas: galvanised, stainless, black, dark grey), marking_paint (colour atlas + accessible-stall symbol), mulch_bed
(ground's bed material at runtime when present), shrub_evergreen. Plus one stencil mask mesh: 8 draw calls.
Triangles: 12 909 in the GLB (asphalt 1 809, concrete 1 333, mulch 7, markings and painted boxes 436, steel fixtures
5 602, brick 282, shrubs 3 440) plus the mask ring. GLB 0.53 MB (meshopt; the 512 px brick texture is most of it).
The flat floors (asphalt, mulch) cast no shadows.

Runtime order (Snell guard): the walkable pits and colliders are registered on the first frame, after every module has
built. Greenery's private / campus tree passes test `ctx.walkable` (raised > 0.25 m) and `ctx.colliders` (1.5 m probe)
at each LiDAR crown, and a crown they drop takes no draws from greenery's shared colour / yaw stream, which would move
every later tree on the map. Registered late, the site leaves those passes exactly as they were; the claim (the plan
ring) hides the crowns greenery still plants inside it. The keep-out pushed for the street-furniture passes is flagged
`trees = 'greenery'` for the same reason.

Far cull: `lib/farCull.js` hides every b/* module root farther than ~350 m (plus the sphere radius and 30 m of
hysteresis: about 440 m from the yard's centre) and draws no stand-in for a site module. The stencil mask from
`ctx.pits.add` lives in the engine's shared pit group, so left there it kept cutting the generic ground with nothing
drawn under it (a background-coloured hole in far and top-down views). The same first-frame step moves the mask under
the GLB root (`Object3D.attach`: world transform, material, render order and `userData.pit` unchanged), so it is
hidden with the site and the generic ground shows there instead. If the GLB root is missing (a failed load), the mask is
hidden and no floors or colliders are registered.

## 6. Open items

* Shillman north terrace (+0.35 over the yard, x -109 .. -83, z 221 .. 246): what surface, edge and steps (no photo).
* Equipment box height (4.0 assumed; the drive photo suggests a taller enclosure) and the shed's walls.
* Alley: basement doors / windows of Holmes and Meserve at alley level (building modules), what closes the alley's
  north end at Lake, drain position.
* Plant yard and the ramp west of the plant have no photos: fences on the ramp edges, lighting, the plant's north door.
* Meserve south frontage (x -146.3 .. -130.9, z 258.8 .. 268.4, 129 m2 that no site and no ground mask holds): brick
  walk and two beds on the ortho, a DEM depression down to -1.7 at x -136 .. -128, z 257 .. 264 (a sunken entry at
  the south face), a stair handrail at the face's base in MLY 1629599392298434 (too far and soft to measure): round 2
  with a closer photo. The Greenleaf St building side / Kariotis passage: round 2.
* Species: the greenery set has no birch and no arborvitae. The bed's three birches are drawn as `cherry` (small
  deciduous, similar crown) and the two arborvitae as `spruce` (the only evergreen).
