# West-campus streets: kerbs, curb ramps, driveway aprons, island (street pass S2)

The street pass for the west-campus region (survey region polygon, Snell Library exclusion X untouched). The ground is
still built by `src/world/ground.js` from `plan.js`; inside a change mask CM, `src/world/ground/region.js` cuts the
baseline ground triangles exactly at CM and splices in the pieces from `src/world/ground/surfaces.json`. Outside CM
every baseline triangle, kerb wall and marking is kept bit-identical (`test_region.mjs` checks this per layer).
The cut runs at 0.1 mm, and the pieces are fitted to it at load (each takes the thin uncovered ground within 1.5 cm
of it and loses what pokes past CM), so no hairline of the base ground shows along CM or between pieces (the data
file rounds CM and each layer to 1 cm separately). `?noregion=1` switches the pass off in a build (used for the
before/after shots).

## Files here

| file | what |
|---|---|
| `gen_region.py` (+ `rg_geom.py`) | generator: baseline plan dump + BPDA groundplan + OSM + region / X polygons + 2023 ortho -> `src/world/ground/surfaces.json` |
| `dump_plan.mjs` | bundles `plan.js` + `markings/plan2d.js` with esbuild and dumps the baseline plan near the region (generator input) |
| `test_region.mjs` | node check: splices every layer at CM as ground.js does; untouched triangles must survive bit-identical, areas must add up |
| `walkramp.mjs` | real build, headless: samples `ctx.walkable.heightAt` along every ramp, walks the player up each ramp with the game controller, reads renderer counts at the reference aerial pose |
| `props_dump.mjs` / `props_check.py` | dumps street props (instances + small meshes) near the rebuilt streets and flags any that now stand in the roadway, on a ramp / apron, on the kerb line, or float / sink against the new surface |

The generator also reads the West Village south site's `plan.json` masks (`src/world/b/westvillage/_site-west-village-south/`):
CM ground that no street piece covers and that lies inside those masks is left to the site (its stencil cuts the ground
there and draws its own), so a change of those masks changes the generated CM.

Run (from the repo root; the survey workspace with `data/polygons.json` and `tools/p2m/aerial.py` is `AREA_DIR`,
default `../area`):

```
node research/streets/kerbs/dump_plan.mjs . <scratch>/base.json
python3 -I -B research/streets/kerbs/gen_region.py . <scratch>/base.json <scratch>/surfaces.json --check --ramps
node research/streets/kerbs/test_region.mjs .
```

The copy here reproduces the shipped `surfaces.json` byte for byte.

## Change mask

`W = region - X(+4 m) - Ryder hand polygons RYD_*(+1.5 m) - Law plaza deck(+0.3 m) - frozen polygons touching X(+0.3 m)
- WV garage forecourt apron(+0.05 m) - Ryder terrain zone(+1.5 m)`. CM = W intersected with the street zones: each
street side from 1.5 m inside the kerb to kerb + max sidewalk width, the drive corridors (Tavern Way, Centennial drive,
WV garage drive, Leon St drop-off loop), the roundabout (r 14 m) and 4.8 m / 6 m discs round every ramp / apron.
Site interiors are outside CM.

## Kerb types (per segment, evidence)

All kerbs are wall quads from the gutter (y -0.05) to the paving top, textured with the campus granite kerb material;
the game's layer heights (sidewalk 0.15, asphalt 0.02) give a 13 cm visible reveal everywhere on campus, kept here so
the region joins the untouched streets without a step (the traffic cars also ride at y 0.02).

| segment | kerb | evidence |
|---|---|---|
| Forsyth St both sides, Forsyth N corners | vertical granite | mly 2207500543978511, 1165449519558135, 1150916877872832; gp road_poly |
| Leon St both sides (incl. south of the garage) | vertical granite | mly 1173626988975531, 2540190233139770 |
| Greenleaf St, Parker St E, Ruggles St N, Huntington Ave S (ramps) | vertical granite (unchanged line) | ortho 2023, gp Sidewalk |
| Field St both sides | vertical granite, new (the game had bare ground beside a 5 m ribbon); asphalt widened to the groundplan road, the bare triangle at the west end asphalt as the ortho shows | mly 1165991885884490, 4682041575364111; gp road_poly |
| Tavern Way | granite edging, 10 cm reveal, lawn behind; brick drive at road level | mly 1159485316686609, 1637570061242309 |
| Centennial drive (Leon end) | vertical granite on the Common side (28 m), at the lawn edge: the asphalt runs to it over the strip the baseline left bare (105 m2, gp Parking#599) | mly 1133068806280233, 1150916877872832; gp Parking#592 / #556 / #599 |
| WV garage drive off Leon St | none: red brick flush with the asphalt | mly 4693180977567359 |
| World Series Way | none: flush shared drive between planters (kept) | mly 2207500543978511; gp Parking#615 / #649 / #650 |
| Leon St drop-off loop (z 186-216) | vertical granite along Leon St; loop at road level round a planted island | gp Driveway#30 / #31 / #32, Sidewalk#3819 |
| Roundabout island | vertical granite, no mountable truck apron | gp road_poly#136 / #360 (hole r 7.73 m); mly 1073443562413748, 277303387453218 |

## Curb ramps (20)

One ramp at every crosswalk end inside CM where at least 1.2 m of paving lies behind the kerb (dual-carriageway
reservations get none). Crosswalks: every OSM `footway=crossing` way plus two painted crosswalks the 2023 ortho shows and
OSM lacks, placed on the ortho: Forsyth St z 177 ladder (both rails fitted, centre line z = -0.404 x + 154.44, 3.5 m
wide, skewed 8.5 degrees off the street normal) and Leon St z 254 continental (bars z 254.4-257.1, red pads z
254.7-256.3, Mapillary 1173626988975531). They go into `xwalks`; `markings/plan2d.js` paints them along their own line
(bars parallel to the street, staggered with the skew) and without stop bars (the ortho shows none there). The OSM
ladder at Forsyth St z 128 lies 0.2-0.65 m south of its ortho band: `plan2d.js` slides its paint 0.3 m north
(`CROSS_FIX`), which keeps both ramps inside the paint.

Ramps the photos place off the crossing line's kerb hit (`RAMP_FIX` in the generator):

| ramp | moved to | width | evidence |
|---|---|---|---|
| Forsyth St z 128, east end | (-69.64, 126.52), 1.2 m north along the kerb: the warning pad lies north of the street tree's pit, whose surveyed trunk (-67.97, 128.77) stays; the south flare ends clear of the pit | 1.6 m | mly 1682221990236289, 755327085125075; ortho 2023 |
| Forsyth St z 177, east end | (-53.36, 175.36), the north part of the crossing | 1.6 m | ortho 2023 |

- Kerb wall cut over the ramp width (3.0 m; 2.4 m on Leon St where the crosswalks are 3 m).
- Ramp plane from the lip (y 0.04 = 2 cm over the asphalt) to the sidewalk top: run 1.5 m (1:13.6) where the sidewalk
  leaves a landing, else 1.35 m (1:12.3). All 20 are <= 1:12.
- Side flares 1:10, cut to the paving they sit in; concrete ramp and flares also in brick sidewalks (as on Leon St W,
  Mapillary 1173626988975531).
- Detectable-warning pad 0.61 m deep at the bottom of the ramp, 6 mm over the ramp plane (the markings material's
  polygon offset, as the baseline pads): yellow on Forsyth St (mly 2207500543978511), terra-cotta red on Leon St (ortho
  2023: salmon pads at the z 168 / 254 / 296 crossings) and Huntington Ave (as the untouched Huntington pads); Parker St
  and Ruggles St yellow (baseline default, unverified).
- The baseline pads of those crosswalk ends are dropped (they lay flat on the old kerb top).
- Walkable: `region.heightAt` returns the plane height; the player walks up every ramp in the build with steps
  <= 4 cm (walkramp).

## Driveway aprons (8)

Sidewalk material carried across the drive mouth at lip height (2 cm over the gutter), kerb laid flush as a lip, both
sidewalk ends sloping down to it over 1.2 m (1:11). Where the ortho / photos show the asphalt running through to the
drive (Forsyth lot, the two Leon drop-off mouths) the mouth stays asphalt and only the sidewalk ends slope.
The two Forsyth St aprons (wsw, lot) have a 4 cm lip: their mouths lie over the core-campus brick fill of another
module (`b/site-core-paths`, y 0.045, meant to stay hidden under the 0.15 sidewalks), which showed through a 2 cm lip
(vertical ray probe on the build); at 4 cm the apron stays 1.5 cm above it.
Each apron covers the street sidewalk band (its depth in the table). Paving that goes on behind it (building
frontage) stays at the sidewalk height behind a riser: 9-11 cm behind the lip pieces at the mouth edges, like a kerb
return, and a wedge along the back of each sloped end (36.7 m in all). Sloping that paving with the ends would move
the step to its far edge instead.

| apron | street | width x depth | surface | evidence |
|---|---|---|---|---|
| wsw@forsyth | Forsyth St | 7.9 x 3.2 m, lip 4 cm | concrete | mly 2207500543978511, gp Parking#615 |
| lot@forsyth | Forsyth St | 7.8 x 2.3 m, lip 4 cm | asphalt mouth | mly 1165449519558135 |
| centennial@forsyth | Forsyth St | 7.5 x 3.2 m | concrete | mly 1150916877872832, gp Parking#592 |
| centennial@leon | Leon St | 7.5 x 3.2 m | concrete | mly 1133068806280233, gp Parking#556 |
| udrive-n@leon | Leon St | 8.2 x 3.0 m | asphalt mouth, brick ends | gp Driveway#32 |
| udrive-s@leon | Leon St | 8.0 x 3.0 m | asphalt mouth, brick ends | gp Driveway#30 |
| garage@leon | Leon St | 7.7 x 3.2 m | red brick | mly 4693180977567359 |
| tavern@ruggles | Ruggles St | 7.7 x 2.35 m | concrete | mly 1159485316686609, 1637570061242309 |

## Tree pits, beds and the planting spots of the greenery module

Trunks that the greenery module found standing on the rebuilt paving get ground under them (generator `TREE_PITS`,
`FIELD_BED`; items `kind: 'pit'` / `'bed'`). The inventory street trees are not in the list: they bring their own pit
(greenery: a soil / mulch pit quad with brick edging, or a steel grate on the grate streets), drawn on the paving round
the trunk.

- Flush soil pit, 1.2 m square, kerb-aligned, at the sidewalk height (`yard`): trunks based at 0.15 - the Forsyth St
  east trees between Huntington Ave and World Series Way (8), Leon St west (-155.8, 231.7) and (-162.6, 315.4), and two
  older-pass trunks found on the paving in the build's tree dump: Forsyth St west (-61, 224), 3.4 m behind the kerb,
  and Ruggles St north (-331.9, 327.4), 0.6 m behind the kerb.
- Recessed mulch pit at lawn height (`dirt`) inside a granite edge (the kerb outline pass puts the wall round it):
  trunks based at y 0 - Leon St west (-151.9, 161.6), and the LiDAR crown 19725 planting spot (1.4 m pit in the
  Leon St drop-off plaza, whose red brick at the sidewalk height was missing in the baseline: 60 m2 drawn now, ortho 2023).
- Notch joining the lawn strip (`grass`, recessed): trunks on the back edge of a sidewalk with a lawn behind - Ruggles St
  north (-345.4, 318.5), (-339.5, 322.2), (-323.4, 330.5), (-294.8, 344.8), the LiDAR crown 20122 spot at the Leon St
  west bed edge (-152.13, 149.96), and the older-pass trunk on the Common's plaza edge (-116.4, 270.2), from which the
  Centennial drive's new asphalt keeps 0.6 m.
- Field St north planting bed (ortho 2023: a mulch bed with a round east end along the building's south facade; LiDAR
  crowns 19588, 19612, 19619, 19634; Mapillary 4682041575364111): 138 m2 of `dirt` from the facade to 1.5 m behind the
  Field St kerb (x -198.5..-166.5), granite-edged. The Field St kerb line is unchanged (the traffic ribbon follows it).

Every recessed pit or bed keeps its walls and the raised paving at least 0.56 m from its trunk (the greenery module
plants a crown only where no paving lies within 0.4 m of the trunk); flush pits have no wall.

## Layer query (`ctx.ground.region.layerAt(x, z)`)

For the modules that place trees, poles, signs or parked cars: `null` outside CM (ask the baseline as before) or where
the region draws nothing; else `{kind, layer, tag, y, wall}` with kind `roadway` (road, parking, Tavern Way drive),
`apron` (driveway aprons, their side slopes, the garage apron), `ramp` (curb ramp runs and flares), `paving` (brick /
concrete sidewalks, plazas, paths), `planting` (lawn, mulch beds and pits, flush soil `yard`, the roundabout island) or
`kerb` (the 22 cm granite top strip of a kerb wall, the Tavern Way edging, the Centennial drive kerb); `layer` the
surfaces.json layer or solid material, `tag` the solid tag (or `kerb-top`), `y` the surface height and `wall` the
distance to the nearest region wall face when under 2 m. 200k random queries take about 0.1 s in node.

## Roundabout (-38.4, 303.2)

Planted island r 7.73 m (the groundplan road hole) behind a vertical granite kerb, lawn domed from the kerb top to
+0.32 m at the centre (separate mesh `ground-grass-island`, walkable). The photos show asphalt right up to the kerb: no
mountable truck apron.

## Relief (camber, gutters, humps): not built

The traffic cars ride at a fixed y 0.02 and parked cars use the kerb lines from `roadLayout`, not `walkable.heightAt`;
a crowned road would bury wheels at the crown or float them at the gutter, and a gutter pan would need a second kerb
line for the parked cars. The two Leon St humps are painted as the yellow bars the ortho shows.

## Known limits

- Forsyth St west kerb at Nightingale Hall (z 166-216): the OSM-calibrated kerb lies 0.9-1.1 m inside the groundplan
  sidewalk (gp Sidewalk#4048 and tree pits #3872 / #3838 / #3795 fall in the carriageway). Moving the kerb here would
  move the parked cars' kerb line too; left for the road layout owner.
- Parked cars only keep clear of OSM crossings: they stand on the new Forsyth St z 177 crosswalk until `life/traffic.js`
  reads `ctx.ground.region.xwalks`.
- The groundplan's kerbside tree pits are paved over: the greenery module draws a pit under each street tree, centred on
  its trunk, and the inventory trunks stand 0.5-2 m from the surveyed pits, so drawing both showed two pits per tree.
  The 39 pit centres are kept in the street-side items (`pit_xz`) for snapping trees to them.
