# E agent report: Leon St halls site (`site-leon-halls`), round 1 of 2

Status: PENDING_STATUS

## 1. What was done

- **Research pack and spec** (`research/buildings/site-leon-halls/spec.md`). The ground between the halls and the
  heating plant is not a lawn. It is a service back yard on three levels:
  - the **south yard** at street grade (asphalt), entered from Forsyth St;
  - the **sunken alley**, 1.25 to 1.76 m below grade, along the Holmes and Meserve east faces, with a retaining wall,
    fences and a stair up to the south drive;
  - the **sunken plant yard**, 1.42 m below grade, north of the plant, reached by two ramps.
- **Areaway verdict:** there are no areaways on the Leon St faces. Ten Mapillary photos show the basement windows
  sitting directly on the sidewalk. The survey's DEM strip there is interpolation of the real sunken alley on the
  **east** faces, which is what the site builds (evidence in section 4).
- **Plan** (`plan.py`) writes the runtime data (`plan.json`) and the Blender geometry list (`geo.json`):
  - one plan polygon (section 3) that stays 2 cm clear of the ground module's streets, sidewalks and drive mouths and
    of F's plan polygon;
  - 16 walkable pits: yard, walk, alley floor and stair, plant yard and both ramps, beds, kerbs, pads, the plant's
    north door stair;
  - 74 collider polylines and 7 circles: walls, fences, railings, the enclosure, boxes, bollards, and the building
    faces below grade;
  - the tree claim (8 trees) and the parked van.
- **Geometry**, in one Blender GLB, one merged mesh per material (7 materials):
  - yard: yellow hatch, vehicle ramp, dumpster enclosure with two containers, van bay, five yellow bollards with a
    rail, white-roofed shed, equipment box, tank pad with two covers, three accessible stalls with symbols and
    hatched aisles, manhole;
  - alley: retaining walls (yellow coping, black picket fences), yellow barrier, drain, the mouth's slope and landing,
    a 7-riser stair with a double stainless handrail and a white end post, the cheek wall with its galvanised
    railing;
  - plant yard: the vehicle ramp (warped east side), the narrow ramp west of the plant, the north door landing and
    stair, equipment cabinets;
  - beds:
    - the raised birch bed: soil 0.35 m, walls 0.45 m, shrubs, a grey cabinet and a yellow post;
    - the planting strip on the alley edge;
    - Shillman's west bed with its hedge;
    - bed kerbs 0.17 m, walkable;
  - brick or concrete skirts where building faces stand on the sunken floors.
- **Runtime** (`_site-leon-halls/site.js`):
  - one stencil mask (one draw call) cuts the old lawn and road under the polygon; on the first frame it moves under
    the GLB root, so it is hidden whenever the site is;
  - walkable pits and colliders, registered on the first frame;
  - the tree claim: greenery draws the site's trees and hides its own inside the polygon;
  - the street-furniture keep-out (flagged for greenery);
  - the parked van and the label;
  - the yard asphalt and the bed mulch take the ground module's road and bed materials when present (world UVs);
  - the flat floors cast no shadows.
- **Snell guard fix (after the coordinator's note).** My first, unflagged keep-out push made greenery drop 4
  campus-pass LiDAR crowns and 1 private-pass tree, which shifted its shared random stream (11 trees changed in X,
  987 outside). Two changes, both in `site.js`:
  - The keep-out copies pushed to `ctx.siteKeepOut` are flagged `trees = 'greenery'`. Greenery's `blockKO` / `inKO`
    ignore flagged keep-outs; lamps-furniture and the streetscape scatter still honour them. This alone restores the
    private-pass tree (LiDAR crown 1274 at (-116.4, 270.2), 0.62 m outside the mask), which `rimHit` had dropped
    through `blockKO` (greenery/index.js lines 283-286).
  - The walkable pits and colliders are registered on the first frame, not during the build. Greenery's campus-pass
    `test()` (greenery/index.js lines 441-448) rejects a crown as 'raised' (`walkable.heightAt` minus the ground offset
    above 0.25) or 'coll' (a 1.5 m collider probe at y 0). With the site's floors and walls registered during the
    build, it dropped crown (-121.2, 247.5) (the raised bed at 0.35 with its east wall 1.0 m away) and crown
    (-119.6, 233.7) (the yard-side wall collider 1.25 m away). Registered on the first frame, every scatter pass
    decides exactly as at baseline, and the claim hides greenery's trees inside the plan polygon.
  - Result: the guard passes on a build of HEAD with only my files on top (section 6).
- **Far-cull fix:** the same first-frame step moves the stencil mask under the site GLB's root, so the far cull hides
  it with the site (section 7).
- **Checks:**
  - offline axonometric previews of `geo.json`;
  - a grid comparison of the GLB top surfaces against the walkable pits;
  - the in-game walk probe;
  - before/after shots in four views, summer noon and winter 15:30;
  - the Snell guard.

## 2. Files changed

All files are new and all are in my owned paths. Nothing was committed.

| file | purpose |
|---|---|
| `src/world/b/westvillage/site-leon-halls.js` | module entry: guards (no GLB or `?noglb`: returns at once), calls `buildSite`, logs one line, never throws |
| `src/world/b/westvillage/_site-leon-halls/site.js` | runtime logic: stencil mask (one draw call; moved under the GLB root on the first frame), walkable pits and colliders (registered on the first frame), tree claim, street-furniture keep-out flagged for greenery, parked van, label, ground-material look on the asphalt and mulch |
| `src/world/b/westvillage/_site-leon-halls/plan.json` | runtime data written by plan.py (masks, pits, colliders, trees, van, label); do not hand-edit |
| `research/buildings/site-leon-halls/plan.py` | the plan: footprints, levels, areas, masks, pits, colliders and all geometry (writes plan.json and geo.json) |
| `research/buildings/site-leon-halls/geo.json` | geometry list for Blender (not shipped) |
| `research/buildings/site-leon-halls/build_blend.py` | headless Blender build: one merged mesh per material (`pit_eln_*`), procedural textures, saves the .blend |
| `research/buildings/site-leon-halls/tex/*.png` | procedural textures written by build_blend.py (brick bond, two colour atlases); no photo pixels |
| `research/buildings/site-leon-halls/spec.md` | spec: spatial briefing, plan polygon and seams, levels, evidence table with the areaway verdict, materials, open items |
| `assets/blender/westvillage/site-leon-halls.blend` | Blender source |
| `assets/glb/westvillage/site-leon-halls.glb` | runtime GLB (meshopt, via tools/blender/blend2glb.py) |

`src/world/b/_registry.js` and `src/world/b/_glb.js` are regenerated by `tools/build.mjs` (gen-registry); I did not
edit them.

## 3. Plan polygon

One ring, 2 918 m2, x -130.9 .. -62.5, z 179.5 .. 269.7, 52 points (`plan.json` `masks[0]`; the same ring is the tree
claim and the keep-out):

```
(-128.10,222.60) (-129.41,245.72) (-125.81,245.93) (-126.56,258.91) (-130.16,258.92) (-130.20,259.70) (-130.90,259.66)
(-130.90,268.19) (-130.41,268.08) (-129.81,267.83) (-129.26,267.53) (-128.76,267.23) (-128.21,266.79) (-127.97,266.55)
(-125.48,266.64) (-125.00,265.66) (-116.86,269.66) (-116.24,269.54) (-116.24,267.06) (-115.50,265.56) (-111.32,265.56)
(-111.32,264.68) (-111.30,264.68) (-110.20,244.80) (-109.19,244.86) (-82.94,221.68) (-82.90,221.00) (-63.45,222.10)
(-63.41,222.03) (-63.36,222.03) (-63.57,221.45) (-63.71,220.87) (-63.80,220.29) (-63.83,219.70) (-63.80,219.11)
(-63.71,218.53) (-63.57,217.95) (-63.37,217.39) (-63.12,216.86) (-62.82,216.36) (-62.46,215.87) (-62.94,212.80)
(-84.10,211.60) (-82.30,181.60) (-118.90,179.50) (-120.30,204.00) (-120.85,203.96) (-120.85,203.90) (-121.15,203.90)
(-121.15,203.94) (-124.50,203.70) (-125.60,222.70)
```

It is the block interior minus these (spec section 2):

- the ground module's streets, sidewalks, kerbs and drive mouths (its `surfaces.json` change mask): 2 cm clear;
- F's plan polygon at the south drive's east end: 2 cm clear;
- the Shillman north terrace: left to the generic ground;
- the Meserve areaway inside its parapet;
- the Meserve south frontage and the Greenleaf St side: round 2.

The ring runs 0.3 m into the building footprints.

## 4. Evidence (ids)

Sources:

- **OR:** BPDA 2023 ortho.
- **DEM:** DEM 2021 bare earth, 1 m; game y = NAVD88 - 3.60.
- **GP:** BPDA groundplan.
- **MLY:** Mapillary (ids below).
- **CM08:** Commons photo of Meserve Hall, 2008.
- **LI:** LiDAR 2024 crowns (ids).
- **OSM:** building footprints w88149480 Lake, w88149479 Nightingale, w88149478 Holmes, w29650860 Meserve,
  w29650865 heating plant, w29574944 Shillman.
- **GLB:** the building GLBs, probed in node.

All photos and orthos are reference only. They are kept under my scratch directory; no pixels were used in any
texture.

Status key:

- **measured:** position and size come from a source;
- **inferred:** present in a source, but the size or detail is assumed;
- **assumed:** no direct evidence.

| element | evidence | status |
|---|---|---|
| **areaway verdict** | Leon St faces: the basement windows sit directly on the concrete sidewalk, with the granite kerb and tree pits; no areaways or railings (MLY 1886375322711447, 1476829884590894, 1059635883819172, 1139963055483779, 1158205019918636, 1853582892452066, 1173626988975531, 3010315709316000, 1629599392298434, 2114180516651492; before shots e07 / e08). The survey's DEM strip x -140 .. -130 is interpolation, under the buildings, of the real sunken alley on the **east** faces. The strip x -108 .. -100, z 230 .. 250 is flat (-0.25 .. +0.17). | no areaways on Leon St; the sunken alley is built on the east side |
| sunken alley: floor, wall edge x -120.6 .. -121.8 | DEM (floor -1.8 .. -2.1, sharp edge); OR (yellow-painted wall coping, z 228 .. 244.5) | measured |
| alley retaining wall W1, jog wall, wall W2 | OR (edges), DEM | position measured; thickness assumed 0.30 |
| picket fence on W1 | CM08 (tall black picket fence by the birch bed) | inferred (height 1.5) |
| picket fence on W2 | none (a guard is needed over the 1.6 m drop) | assumed |
| alley stair (7 risers), handrails, white post | MLY 1294989616135745 / 2449767532097054 (2026-11): double stainless rail descending north, white end post at the wall | inferred (riser count from the handrail drop) |
| cheek wall and galvanised railing, z 258.9 .. 262.3 | MLY (railing continues to the stair head), OR (pale parapet to z 262) | measured (continues the Meserve parapet) |
| raised bed B1: birches, arborvitae, shrubs, grey cabinet, yellow post | MLY 1294989616135745, CM08, OR, LI 19487 / 19488 | measured / inferred |
| walk at the stair head, kerb | MLY 1294989616135745 (kerb, concrete), GP Sidewalk ring | measured |
| plant yard at -1.42 | DEM | measured; no photo |
| vehicle ramp, warped east side | DEM; MLY 2056222921599488 (drive falls west into the yard) | measured |
| narrow ramp west of the plant | DEM | measured; no photo |
| plant north door landing and stair | the plant module's facade spec (north door inferred there) | assumed (request 3) |
| equipment cabinets in the plant yard | OR (pale boxes along Lake's south face) | inferred (heights assumed) |
| dumpster enclosure, 2 containers | OR (CLAHE: pale walls, two boxes) | plan measured; heights assumed |
| van bay, parked van | OR (dark vehicle, x -104.5 .. -102, z 216.5 .. 222) | measured |
| 5 yellow bollards and rail | MLY 2056222921599488 (yellow rail structure at the plant's south face), OR | positions inferred |
| equipment box, dark grey metal | MLY 2056222921599488 (tall dark grey clad box); OR roof x -116.7 .. -113.5, z 221.5 .. 229.5 | plan measured; height 4.0 assumed |
| white-roofed shed | OR roof x -117.2 .. -111.2, z 214.2 .. 220.4 | plan measured; walls and height assumed |
| tank pad, 2 covers | OR | measured |
| 3 accessible stalls, symbols, hatched aisle | OR: white symbols at (-103.6, 232.3), (-100.2, 230.0), (-98.2, 228.1); yellow lines running SE to 1 m short of the terrace edge | measured |
| hatch along Nightingale's south face, manhole | MLY 2056222921599488 | inferred (stripe count) |
| yellow barrier on the alley edge | OR (z 238.5 .. 243) | plan measured |
| planting strip on the alley edge, honey locust | OR, LI 19594 | measured |
| Shillman west bed, hedge, two honey locusts | OR, LI 19460 / 19461 | measured |
| skirts on the faces that stand on the sunken floors (Holmes, Meserve and Lake on the alley; Lake, Nightingale, the plant and its chimney drum on the plant yard) | GLB faces probed: the halls at their OSM lines, the plant base 3 cm outside; the buildings start at y 0 | geometry closure (requests 1 to 4) |

Also used: MLY 1150916877872832 and 1111958331660328 (drive and yard context), the survey shots in `area/shots`, and
the S2 ground data (`src/world/ground/surfaces.json`, read-only) for the seams.

## 5. Acceptance numbers

**The module:**

| item | value | budget |
|---|---|---|
| draw calls, main pass | 8: 7 GLB meshes (one per material) + 1 stencil mask | ≤ 8 |
| draw calls, shadow pass | 5 (the asphalt and mulch floors cast no shadows) | - |
| triangles | 12 909 (asphalt 1 809, concrete 1 333, mulch 7, marking 436, steel 5 602, brick 282, shrub 3 440) + the mask | ≤ 150 000 near |
| GLB | 530 392 bytes, 7 nodes `pit_eln_*`, 7 materials, 3 images (md5 1dbcc004a218...) | - |
| trees | 8, drawn by greenery through the claim (not in the GLB) | - |
| walkable pits / colliders | 16 / 74 polylines + 7 circles, registered on the first frame | - |

**Whole program at the owner pose** (baseline 62e97bb build vs. the full working-tree build, which also carries S1's
commits and other agents' work in progress):

| shot | before calls / tris | after calls / tris | change |
|---|---|---|---|
TBD_PERF_ROWS

Budget at the owner pose: ≤ 737 calls and ≤ 2.45 M triangles (+10 % / +15 % over 670 / 2.13 M). TBD_PERF_VERDICT

**Walk probe** (in game, the player's own step logic; ups and drops are height changes between 5 cm steps):

TBD_WALK

## 6. Snell guard

TBD_GUARD

## 7. The coordinator's three checks, and the far-cull hole

1. **Trees outside the claim: pass, no conflicts.** The tree probe reads greenery's drawn trees (the far impostor
   band's instance matrices: trunk position and crown size) in the box x -150 .. -40, z 165 .. 290: 56 trees. Inside
   the claim stand only the site's 8 claim trees; no greenery tree stands inside. The three greenery trees nearest my
   edges:
   - (-61.0, 224.0), crown 11.2 m: trunk 3.07 m outside the plan, 11.08 m from the nearest structure;
   - (-109.5, 268.2), crown 9.9 m: 3.18 m outside, 12.0 m from a structure, 3.65 m from a bed;
   - (-116.4, 270.2) (LiDAR crown 1274), crown 11.65 m: 0.62 m outside, 8.16 m from a structure, 4.37 m from a bed.
   No trunk stands within 0.3 m of a wall, bed or collider of mine, and no crown reaches a structure (crown base taken
   at a quarter of the tree height). No claim was widened and no collider or raised walkable was added near other
   crowns. Greenery's own log: `claims 19 (171 trees, 45 own hidden)`; campus pass `176 in 30 flagged keep-outs [in
   383 used 116 ko 9 bld 10 path 2 raised 2 paved 0 tree 4 coll 16 site 60 nudged 44]` (the same decisions as
   baseline in X and outside, per the guard).
2. **Pedestrians: nobody walks through the site's walls or beds.** `life/people.js` builds its walk network at build
   time from OSM footway / path / pedestrian / living_street ways (plus its static cut list), spawns at run time and
   samples heights lazily (on a walker's first step, from `walkable.heightAt`). No walk or bike way of that network
   enters my plan polygon: every footway within 15 m stays outside it (0.0 m inside). The only OSM way crossing the
   polygon is the old `service` road through the yard (89 m of it inside), which people.js does not walk, the bike
   network does not use and traffic does not drive (its DRIVE types exclude `service`). The parked van stands in its
   bay at y 0.02 (traffic's parked slots).
3. **Robustness of the first-frame registration.** It is one updater (`ctx.onUpdate`) with a `registered` flag, so it
   runs exactly once, on the first call of the updaters, and never again. It does not depend on frame timing:
   main.js calls `frame()` itself right after the build (line 300; not from `requestAnimationFrame`, so a late or
   throttled first animation frame changes nothing), and enters a `?mode=` from the URL only after that call (line
   301). Between the end of the build and that call nothing reads the site's floors or colliders (pit fill, seasons,
   weather and the far cull don't; the `?cam` teleport takes y from the URL). Pedestrians sample heights lazily, from
   an updater registered after mine. The one earlier reader is the walker's own first step at the top of the first
   frame (`player.update` runs before the updaters): a walking (not `?fly`) `?cam` start inside the sunken alley stands
   at grade for that single step, then drops in. The whole step is wrapped in try / catch, so it can never stop the
   frame loop. Documented in the comment above the registration in `_site-leon-halls/site.js` and in spec.md ("Runtime
   order").

**The far-cull hole (found while reviewing the top-down shot, fixed):** `lib/farCull.js` hides every b/* module root
farther than ~350 m (plus the sphere radius and 30 m of hysteresis: ~440 m from the yard's centre; 250 m at the low
quality preset) and gives site modules no stand-in. The stencil mask from `ctx.pits.add` lives in the engine's shared
`pits` group, not under the module root, so it kept cutting the generic ground with nothing drawn under it: the whole
site read as a pale background-coloured hole in the top-down shot (`eleon/shots/evidence/td_E_hole_oldsite.jpg`).
The same first-frame step now moves the mask under the site GLB's root (`Object3D.attach`: world transform, material,
render order and `userData.pit` unchanged; the engine still never cuts pit objects), so the far cull hides it with
the site and the generic ground shows there instead. It runs before the far cull's own updater in the same frame, so
the first render already matches. If the GLB root is missing (a failed load), the mask is hidden and no floors or
colliders are registered. TBD_FAR
The same hole exists for other site modules (request 9).

## 8. Before / after shots

Before: the baseline build (62e97bb, `build19b`). After: the full working-tree build with my files. Same poses; people
and cars hidden; summer noon unless marked; 1280 x 720 (top-down 1040 x 1400).

TBD_SHOTS

Survey references for the same views: `area/shots/` (e07, e08, e10, e11, e21b, e22, axE).

## 9. Open issues

- **Round 2:** the Greenleaf St side and the Kariotis passage; the Meserve south frontage (x -146.3 .. -130.9, z 258.8 ..
  268.4, 129 m2): a DEM depression to -1.7, and MLY 1629599392298434 shows a handrail there.
- **Shillman north terrace:** left to the generic ground (request 5).
- **Heights assumed:** the equipment box (4.0 m) and the shed walls.
- **No photos:** the plant yard and the narrow ramp west of the plant (DEM only).
- **Unverified:** the alley-level openings in the hall faces and the drain position.
- **Species substitutions:** birch drawn as cherry, arborvitae as spruce (request 6).
- **Vehicle ramp edge south of the plant** (x -91.6, z 214): a 0.42 m edge with no rail or kerb in the model (walk
  probe drop); no photo shows whether there is one.
- **Walk probe "blocked" counts** on the two stair paths are 1 to 3 cm pushes from the walls beside the path, not real
  blocks; the centre path has none.

## 10. Requests for other owners

1. **Meserve (building module):** its JS colliders do not match its GLB. The parapet collider spans z 248 .. 261, but
   the GLB parapet spans z 245.91 .. 258.91; the cross-wall collider sits at z 248 .. 248.25, the GLB cross wall at
   z 245.72 .. 246.18. The areaway inside the parapet is drawn as a slab at grade but is really a ramp down to a
   basement door at about -1.45. The east face has no openings below y 0: please add the alley-level openings.
2. **Holmes (building module):** the same for the east face and the south return at z 222.7 (the alley floor is -1.25
   at the north end and -1.76 at z 219).
3. **Heating plant (building module):** its north face stands on the plant yard at -1.42 (the site draws a skirt
   3.5 cm outside the base and continues the chimney drum down). The north door at x -103.0 .. -101.2 is inferred; the
   site gives it a landing at 0.02 and an 8-riser stair down to the yard. If the door is really at yard level, please
   move it down and tell me (the stair goes).
4. **Lake / Nightingale (building modules):** move the courtyard-face basement windows down to the plant-yard level
   (-1.42).
5. **Shillman (building module):** draw the north terrace (+0.35) and its edge; its west edge is the site's TERRACE
   polygon (spec section 2).
6. **Greenery (S1):** there is no birch or arborvitae species; the claim draws them as cherry and spruce.
7. **F (Centennial Common):** the site stays 2 cm off F_NEAR. F's mask leaves the Meserve south frontage unclaimed;
   it is in my round 2 unless F takes it.
8. **Core paths:** the keep-out API has not landed; nothing is needed from it now (the site's stencil cuts the core
   walks under the polygon).
9. **Far cull / engine (lib/farCull.js, core/engine.js):** masks added with `ctx.pits.add` stay in the shared `pits`
   group, so when the far cull hides a site module's root its mask keeps cutting the generic ground: a hole beyond
   ~350 m plus the radius (250 m at the low preset). Visible at baseline at the law plaza (lower left of the before
   top-down `eleon/shots/before/td_E.jpg`) and now at Centennial Common (lower right of
   `eleon/shots/evidence/td_E_hole_oldsite.jpg`). My module fixes its own mask (section 7). A general fix: let
   `ctx.pits.add(poly, { parent })` put the mask under the module's root, or have the far cull hide the masks of the
   modules it hides.
