# campus_layout.json / campus_vegetation.json — formats

Both files are written by `dist/campus-veg-editor.html` (校园 2D 地形、道路与绿化编辑器):

* **导出完整配置（campus_layout.json）**: zones (ground surfaces) + vegetation + presets. This is the main file.
* **导出植被 JSON（campus_vegetation.json）**: vegetation only, in the older format (`instances[]`).

**导入 JSON** reads either file. In an old file, `instances[]` is loaded as the vegetation and the current zones stay as they are.
Fields may be added in later versions, but none will be removed or change meaning. Readers should ignore keys they don't know.

## campus_layout.json

```json
{
  "metadata":   { "coordinateSystem": "right-handed-y-up", "unit": "meters", "origin": "...", "mapSize": {...},
                  "counts": { "zones": 3990, "vegetation": 36, "presets": 2, "zonesByType": {...}, "vegetationByType": {...} },
                  "generator": "campus-layout-editor 1.1 (campus-veg-editor)", "createdAt": "ISO", ... },
  "presets":    [ ... same as below ... ],
  "zones":      [ { "id": "zone_001", "type": "red_brick", "label": "图书馆前步道", "layerOrder": 12, "shape": "road",
                    "areaSqMeters": 150.0, "bbox": { "w": 31.5, "h": 21.5, "minX": ..., "minZ": ..., "maxX": ..., "maxZ": ... },
                    "polygon": [ { "x": -215.0, "z": 526.5 }, ... ],
                    "centerline": [ { "x": -215, "z": 525 }, { "x": -185, "z": 525 }, { "x": -185, "z": 545 } ],
                    "width": 3, "join": "miter", "cap": "butt", "lengthMeters": 50, "source": "user" } ],
  "vegetation": [ ... same objects as instances[] below ... ]
}
```
`metadata` has the same keys as in campus_vegetation.json (below), except that `countsByType` is replaced by `counts`. It also adds `zoneWinding` and `zoneOverlap` as text.

### zones[]
| key | meaning |
|---|---|
| `id` | `zone_001` … (zones from the game data are numbered in the same sequence) |
| `type` | `asphalt_road` (沥青道路) · `red_brick` (红砖铺装: brick, concrete or stone paving) · `green_zone` (绿化带: lawn or planting bed) · `building` (建筑: footprint, used to keep plants out) |
| `label` | free text (building names from the game data are copied in) |
| `layerOrder` | number. **Higher is on top.** Where zones overlap, the highest `layerOrder` wins. The list is sorted by `layerOrder` ascending, so drawing it in order is correct. Game-data prefill orders: lawns 100+, plazas 1000+, parking 1500+, paths 2000+, roads 3000+, buildings 5000+. Zones drawn by hand get max+1 |
| `shape` | `polygon` · `rect` · `circle` · `road`. This tells how the zone was built; `polygon` is always the geometry to use |
| `areaSqMeters` | shoelace area of `polygon`, m², 0.01 |
| `bbox` | `{ w, h, minX, minZ, maxX, maxZ }` in metres (w = x extent, h = z extent) |
| `polygon` | `[{x, z}, …]`: an open ring (the first vertex is not repeated), game-world metres rounded to 0.01, **counter-clockwise seen from above**. That means Σ(xᵢ·zᵢ₊₁ − xᵢ₊₁·zᵢ) < 0 in (x, z), and the right-hand normal is +Y. Polygons have no holes. The holes of the few OSM lawns that had them are dropped, because the paths and buildings drawn on top cover them |
| `rect` | (shape rect) `{ minX, minZ, maxX, maxZ }`, axis-aligned |
| `center`, `radius` | (shape circle) the polygon is a regular 48-gon: vertex i = center + radius·(cos 2πi/48, sin 2πi/48), then rounded. Its area is 0.3 % below πr² |
| `centerline`, `width`, `join`, `cap`, `lengthMeters` | (shape road) `polygon` is the offset outline of `centerline` at ±width/2. `join`: `miter` (bevelled past 4× half-width) or `round` (15° steps). `cap`: `butt`, or `square` (extended by width/2; used for prefilled roads so that ways meet without gaps) |
| `surface` | optional surface class (`asphalt`, `brick`, `concrete`, `granite`, `gravel`, `lawn`, `mulch`), the same class names as the game's ground-surface pass (`src/world/lib/surfMap.js`). Set for prefilled zones from the OSM `surface` tag. `red_brick` zones with `surface: "concrete"` are concrete walks |
| `source` | `user` (drawn by hand) or `game` (prefilled from the game data) |

### Building 3D ground from zones
1. Sort by `layerOrder` ascending (the file is already sorted).
2. Triangulate each `polygon` with **earcut**: `earcut(flat)` where `flat = [x0, z0, x1, z1, …]`. earcut does not care about winding. For an up-facing mesh (normal +Y, three.js front face counter-clockwise when viewed from +Y), emit each triangle (a, b, c) as vertices `(x, y, z)` in the order that matches your engine. With three.js `ShapeUtils.triangulateShape` on `Vector2(x, z)` the triangles come out clockwise in (x, z); flip them to (a, c, b) for an up-facing triangle.
3. Overlaps: either draw every zone as a flat mesh at `y = baseY + layerOrderRank × 0.002` with `polygonOffset`, or resolve them in 2D. For the 2D route, go from the top down and subtract the union of the zones above from each zone (Clipper / polygon-clipping: `diff(zone, union(above))`), which leaves non-overlapping pieces. The game's own ground planner already works with Clipper (`src/world/ground/geom2d.js`).
4. Suggested heights (ARCHITECTURE.md): lawn 0.00–0.01, asphalt 0.02, brick/sidewalk 0.15 with a curb. Building zones are footprints only. Use them to keep plants and props out, not as ground.

### Plantable check used by the editor
The topmost zone under the point decides: `green_zone` is plantable; `asphalt_road` or `red_brick` gets a yellow-ring hint (street trees are allowed); `building` gets a warning. Where no zone was drawn, the editor falls back to the baked game landcover. Planting is never blocked.

## campus_vegetation.json (vegetation-only, format 1.0)

## Coordinate frame (identical to the game)

| | |
|---|---|
| Origin (0, 0, 0) | WGS84 **42.3398 N, 71.0892 W** (near Cabot Center / Ell Hall), same as `src/data/osm.json` `origin` and `ARCHITECTURE.md` |
| Unit | metres |
| +x | east |
| +z | **south** (−z = north) |
| +y | up. The game world is flat and the ground (road surface) is y = 0 |
| Handedness | right-handed, y-up (three.js convention) |
| Rotation | `rotationY` = radians about +Y, exactly `Object3D.rotation.y` in three.js. Positive = counter-clockwise seen from above |
| Plant forward | local **−Z**, so `rotationY = 0` faces north. A hedge's **length runs along local X** and its width along local Z |

A game position from `osm.json` (`p: [[x, z], …]`), from `ctx.data` or from the in-game coordinates is used as is. No conversion is needed.
In the editor, the cursor read-out (bottom bar) shows the same x / z.

The baked base map covers x ∈ [−950, 750], z ∈ [−750, 750] (`metadata.mapBounds`, 1700 m × 1500 m = `metadata.mapSize`).

## Top level

```json
{
  "metadata":  { ... },
  "presets":   [ { "name": "校门大橡树", "type": "oak", "params": { ... } } ],
  "instances": [ { "id": "veg_001", "type": "oak", "presetName": "校门大橡树",
                   "position": { "x": 12.5, "y": 0, "z": -34.2 }, "rotationY": 1.5708,
                   "params": { ... } } ]
}
```

### metadata
| key | meaning |
|---|---|
| `coordinateSystem` | `"right-handed-y-up"` |
| `unit` | `"meters"` |
| `origin` | text description of the game-world origin (above) |
| `originLatLon` | `{ lat: 42.3398, lon: -71.0892 }` |
| `axes` | `{ x: "east", y: "up", z: "south" }` |
| `rotationConvention` | text version of the rotation rule above |
| `mapSize` | `{ width, height }` of the baked base map in metres (x extent, z extent) |
| `mapBounds` | `{ minX, maxX, minZ, maxZ }` of the baked base map |
| `totalCount` | number of instances |
| `countsByType` | e.g. `{ "oak": 4, "grass": 16 }` |
| `generator` | `"campus-veg-editor 1.0"` |
| `generatorVersion` | version of the procedural generators (`src/veg.js` `GEN_VERSION`). The same version + type + params gives an identical plant |
| `createdAt` | ISO 8601 timestamp |
| `baseImage` | `null`, or the alignment of a user-imported base image: `{ name, width, height, centerX, centerZ, rotationDeg, opacity }`. Width and height are in metres, the centre is in game x / z, and the rotation is clockwise on the north-up map in degrees. The image itself is **not** stored |

### presets[]
`{ name, type, params }`. `params` has the same schema as an instance's params. Presets are also kept in the browser's `localStorage` (`campusVegEditor.presets.v1`). On import, a preset replaces any existing preset with the same name.

### instances[]  (= `vegetation[]` in campus_layout.json)
| key | meaning |
|---|---|
| `id` | unique string, `veg_001`, `veg_002`, … |
| `type` | `oak` · `maple` · `pine` · `shrub` · `hedge` · `grass` · `flowers` |
| `presetName` | name of the preset the instance was planted from, or `null`. The parameters are copied into `params` either way, so the instance doesn't depend on the preset |
| `position` | `{ x, y, z }`: game world, metres, rounded to 0.01. `y` is always 0 (the ground). The point is the trunk base, the clump centre or the hedge centre |
| `rotationY` | radians, see above (rounded to 1e-4) |
| `params` | the complete generator input, below |

## params

Common (every type):

| key | unit / range | meaning |
|---|---|---|
| `height` | m | overall height (tree top, shrub / hedge top, grass blade length, flower stem height) |
| `canopyRadius` | m | crown radius. Hedge: **half width**. Grass: clump radius. Flowers: bed radius. Also the footprint radius on the map |
| `foliageDensity` | 0.2 – 1.6 | multiplies the number of leaf cards, blades and flowers |
| `leafSize` | 0.5 – 2.0 | multiplies the leaf-card, flower and blade-width size (fewer, larger cards when > 1) |
| `hue` | 0 – 360 ° | foliage hue (sRGB HSL) |
| `saturation` | 0 – 100 % | foliage saturation |
| `lightness` | 8 – 70 % | foliage lightness |
| `color` | `#rrggbb` | the sRGB colour of hue / saturation / lightness (derived, for convenience). Readers should treat **hue / saturation / lightness** as authoritative |
| `seasonTint` | 0 – 1 | late-summer yellowing (shifts hue toward 50°, raises saturation and lightness). Maple in autumn: how far the autumn colouring has gone, from 0 (yellow/orange) to 1 (deep red). Grass: share of dry straw blades |
| `seed` | uint32 | random seed for the branching, card placement and colour jitter |

Type-specific:

| type | key | meaning |
|---|---|---|
| oak, maple, pine | `trunkThickness` | trunk diameter at breast height, m (the root flare adds about 40 % at the ground) |
| shrub | `trunkThickness` | stem diameter, m |
| shrub | `form` | `"round"` (clipped ball) or `"natural"` (lumpy, irregular) |
| hedge | `hedgeLength` | m, along local X |
| maple | `season` | `"summer"` or `"autumn"` (red / orange / yellow palette) |
| flowers | `flowerColor` | `#rrggbb` flower colour (per-flower jitter of about ±5° hue and ±10 % lightness) |

## Determinism / rebuilding a plant

`generatePlant(type, params)` in `src/veg.js` is pure. It uses only `params` and a mulberry32 PRNG seeded with `params.seed` and a fixed salt per type (`src/rng.js`). The same `generatorVersion`, type and params give bit-identical geometry, instance transforms and colours. Another tool can:

* **reuse the reference implementation**: `src/veg.js`, `src/geom.js`, `src/rng.js` need only `three`, and `generatePlant()` returns plain arrays and BufferGeometries (wood meshes, plus leaf-card / blade / flower instance matrices, linear-RGB colours and crown normals, all plant-local with y-up and the base at the origin); or
* **port the algorithm**. The call order of the PRNG is the contract, so a port must draw random numbers in the same order.

The textures (leaf clusters, needles, petals, bark) are drawn on canvases at startup with fixed seeds (`src/textures.js`), so they are reproducible too.

## Mapping to the game (three.js)

```js
const m = new THREE.Matrix4().makeRotationY(inst.rotationY).setPosition(inst.position.x, inst.position.y, inst.position.z);
// plant-local (from generatePlant / your own model, base at origin, y up, forward -Z) -> world: apply m
obj.position.set(inst.position.x, inst.position.y, inst.position.z);
obj.rotation.y = inst.rotationY;
```
The game's world modules add meshes to `ctx.scene` in this same frame, so no conversion is needed. Sidewalk tops are at y ≈ 0.15 and lawns at y ≈ 0.00–0.01 (see ARCHITECTURE.md *Layer heights*). Raise `y` by 0.15 for plants placed on paving.

## Mapping to Blender (Z-up)

```
blender_location = ( x, -z, y )        # game (x, y, z) -> Blender (X, Y, Z)
blender_rotation_euler.z = rotationY   # same angle, about Blender +Z (the axis change is a proper rotation)
```
Blender +X = east, +Y = north, +Z = up. The plant's forward (game local −Z) becomes Blender local **+Y**. A hedge's length stays along local +X.
Example: `position {x: 12.5, y: 0, z: -34.2}` → Blender `(12.5, 34.2, 0.0)`.

## Base-map data used by the editor (read-only extract)

`src/campus_data.json` is baked by `extract-campus.mjs` from the game's own data, so that coordinates match 1:1:
* buildings, roads, paths, rails and landcover areas from `src/data/osm.json` (© OpenStreetMap contributors, ODbL), with the same stale-area patch the game ground applies (`src/world/ground/greenery.js` `patchData`). The extract simplifies polygons (Douglas-Peucker 0.35–0.5 m) and stores coordinates as integer decimetres;
* existing game trees (faint map markers) from `src/world/streetscape/greenery/data.js` (BPRD inventory + 2024 LiDAR crowns ≥ 5 m, City of Boston, PDDL).

These count as plantable zones (green on the map): `landuse=grass`, `leisure=park|garden|common`, `landuse=recreation_ground|village_green|meadow`, `natural=grass|grassland`, `leisure=dog_park` (lawn); `landuse=flowerbed|allotments`, `natural=scrub` (beds); `landuse=forest`, `natural=wood|wetland` (wood). A point inside a building footprint is never plantable. Outside a zone the editor only shows a warning; planting is still allowed.
