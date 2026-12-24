# Fenway Center (77 St. Stephen St), spec

Former church, now NEU's Fenway Center event venue. Gothic Revival, buff/yellow brick with brownstone trim and a grey slate roof.
It is a Latin cross: the long nave runs NW to SE, the transept crosses at s 22.0 to 33.4, and the SE gable front faces St. Stephen St.
The long NE side faces the lawn at the St. Stephen / Gainsborough corner (iron fence). The SW side faces the parking lot.

## Sources
- BPDA BOS-E3034-G31ML-BFHCR (LOD 1.5): roof levels 6.0 to 7.5 m (aisle pent roofs), 13.5 to 14.0 m (eaves), max 19.17 m (ridge).
- Mapillary (CC-BY-SA): 1607109350718071, 1622136152392912, 1142769168297951, 1718297856697655 (2026-11, overcast);
  781484252756431, 221461879372952, 380402936579281, 948532222352406, 162192895751995 (2019-12, sunlit, with scaffolding);
  2679279649034795, 228842205603632, 203372834707033, 916079232490201, 4003470273075333 (2017).
- BPDA 2023 ortho (aerial.jpg), Esri (aerial_esri.jpg, reference only).
- OSM w212126995 (main) and w212127008 (detached annex at the W corner).

## Local frame
Origin O = game (134.1, -239.0), which is the E corner of the SE front.
s runs along the nave toward NW, t = (-0.736, -0.677) game xz. n points outward on the NE side, (0.677, -0.736).
In Blender I use m = -n (toward SW), so (s, m, z) is right-handed: Blender X/Y = (134.1, 239.0) + s(-0.736, 0.677) + m(-0.677, -0.736).
OSM in (s, n): SE front s=0 (n 0 to -10). SW porch jog s=1.9 (n -10 to -14.4). SW aisle wall n=-14.4. SW transept end n=-16.7 (s 22 to 34.2).
NE wall n=0 (n=-0.24 on the NW arm). NE transept end n=+5.8 (s 22 to 33.4). NW gable s=43.6 (n -0.3 to -11.8).
W-corner wing: s 34.2 to 42.3, n -11.8 to -21.6. Chimney: s 34.2 to 35.9, n -16.8 to -18.0.

## Massing (heights from BPDA; the photos agree: belt / eave / ridge proportions in f5 give 6.3 / 13.8 / 19.2)
| part | extent (s, m=-n) | heights |
|---|---|---|
| nave (clerestory) | s 1.9 to 43.6, m 0.9 to 10.4 | eave 13.8, ridge 19.17 at m 5.65 (about 48 deg) |
| NE aisle (shallow) | s 1.9 to 22 and 33.4 to 43.6, m 0 to 0.9 | wall 6.4, pent roof 6.4 to 7.4 |
| SW aisle | s 1.9 to 22, m 10.4 to 14.4 | wall 6.4, pent roof 6.0 to 7.4 |
| transept | s 22 to 33.4, m -5.8 to 16.7 | eave 13.8, ridge 19.17 |
| narthex | s 0 to 1.9, m 0 to 10 | crenellated parapet 6.4; gabled porch m 5.5 to 10, apex 8.6 |
| NE porch (by transept) | s 18.6 to 22, m -0.4 to 0 | crenellated, 7.6 |
| NW arm SW lower | s 33.4 to 43.6, m 10.4 to 11.8 | 6.4 |
| W wing | s 34.2 to 42.3, m 11.8 to 21.5 | wall 5.0, low hipped roof to 6.5 |
| chimney | s 34.25 to 35.85, m 16.8 to 18.0 | 18.3 |
| annex (w212127008) | separate, about 5 x 5 m | wall 4.2, hipped roof to 6.0 |

## Facades
**SE front (St. Stephen St, public).** The gable wall is at s=1.9. A large pointed window, 4.8 m wide: sill 7.0, springing 10.6, apex 14.0.
It has 5 lights with white mullions, transoms about every 1.1 m, and a brownstone hood mould. Stepped brick corner piers (0.9 m).
A brownstone coping runs up the rakes, with a cross finial at the apex (about 20.2 m).
The one-storey narthex in front has a crenellated parapet (merlons about 0.5 m) and a brownstone belt.
Its gabled porch (SW part) has a crenellated raking parapet and a pointed doorway: 1.8 m wide, springing 2.6, apex 3.6, red doors (2017 photo; dark brown in 2026), lantern.
A small two-light window (n about -2.5, 3.0 to 4.2 m) is right of the porch. A red fire-alarm post stands in front (street furniture, not modelled).

**NE side (corner lawn, public).** 5 bays of 4.02 m from s=1.9.
- Clerestory: pointed 2-light windows 1.5 wide, sill 8.4, springing 11.6, apex 12.8, with brownstone hood moulds.
- Thin brick pilaster strips sit at the bay lines. A brownstone corbel table runs under the eave (13.2 to 13.8).
- Aisle: brownstone belt at 6.4 under a dark metal pent roof.
- Bay 1 is a pointed door: 1.7 wide, springing 2.9, apex 3.9, cream tympanum, lantern, dark brown double doors.
- Bays 2 to 5 have pointed windows 1.4 wide, sill 2.2, springing 3.6, apex 4.5, with hood moulds and sills.
- Plinth: brownstone 0.6.
- The crenellated porch (pointed door) is at the transept corner.

**NE transept gable (public, faces Gainsborough St).** A big pointed window 4.4 wide: sill 7.2, springing 12.6, apex 15.6, with a hood mould.
The aisle belt continues across. Corner piers.

**NW arm NE side.** 2 clerestory bays. A black fire escape (s 34 to 38). At ground: a small door and a pair of windows in brownstone frames.

**SW side (parking lot).** The same 5 clerestory bays and 5 aisle windows (no door).
The SW transept gable has a round rose window (3.2 m dia, centre 11.3 m) and a pointed window below (1.4 x 4.4).
The tall brick chimney is at its W corner. The W wing is a low brick block with a door.

**NW gable.** Rear, mostly hidden: a plain gable with a 2-light pointed window and the brownstone coping.

## Colours (k-means of the reference pixels)
- Brick: overcast 2026 #916f54 / #8c7059; sunlit 2019 #dabc88. Base colour #c39a6c, checked against the render.
- Brownstone trim (belts, hoods, corbels, coping): #5a3e2e. Pent roofs and flashing: #3d3a36.
- Slate roof: #7e7c80 to #837976 (overcast). Base colour #6e6d70.
- Window frames and mullions: off-white #e6e2d6. Glass: grey-blue, lit warm at night (event venue).
- Doors: dark brown #3a2618 (NE). Narthex porch door: red #8c2a22.
- Tympana: cream #e4d6a6.

## Notes
- Fire-alarm post, fence, lawn, lamps and trees are street/site furniture and not modelled here.
- The BPDA model is offset about 2 m NE of OSM. I used OSM/ortho for the footprint and BPDA only for heights.

## Build notes (Blender, 2026-12-18)
- Source: assets/blender/north/fenway-center.blend. The hidden collection `src` holds per-element objects with Array (bays, corbels, pilasters) and Boolean (EXACT, window/door openings from `cutters`) modifiers.
  `export` holds one baked object per material. After editing `src`, run the `rebake.py` text block, then blend2glb. Generator: .agent/fenway-center/model.py (scratch).
- In game: 11 meshes / 11 materials, 21.3k tris, GLB 267 KB.
- Compare poses for the 2019 photo 781484252756431 and the 2017 photo 203372834707033 were corrected by hand (Mapillary GPS/heading error of about 6 to 30 deg).

## r2 (north lead fix list)
- **Site edge (modelled in the .blend):**
  - Black iron picket fence (fc-metal-dark, darkened to #3a3430). Pickets are 22 mm square at 125 mm spacing with spear tips. Each segment is one picket plus an Array modifier.
  - The fence stands on a 0.3×0.32 m granite curb (fc-roof-membrane grey), with rails at 0.42/1.36 m and posts about every 2.5 m.
  - It runs at the back of the sidewalk from the narthex corner along the St Stephen corner piece and the NE (Hemenway-side) frontage, then returns to the NE transept face.
  - Gate (two open leaves, gate posts and a granite sill) opposite the NE porch door, with a granite path to the porch.
  - Fence in game xz: (132.92,-240.08) (133.4,-240.6) (138.4,-247.8) gate gap (≈125.6,-258.5)…(≈124.5,-259.7) (122.3,-261.3) (120.51,-259.38).
- **Planted beds:**
  - Dark mulch slab (fc-door-wood) inside the fence, with 9 shrubs, 22 ornamental-grass clumps and 2 small trees with autumn-yellow crowns.
  - These use the new vertex-coloured material `fc-planting` (COLOR_0 exported). That makes 12 materials, so 12 draw calls.
- **JS:**
  - Two collider polylines (1.5 m) with the gate gap.
  - `ctx.siteKeepOut` polygon covering the fence strip and beds, so streetscape's `ststephen-n` railing, street trees and lamps do not double it.
- **Not built: the fence along the SE (St Stephen) front of the narthex.** The game's St Stephen sidewalk runs up to the narthex wall (curb at s≈-1.4), so there is no room. This is a ground/streetscape conflict, not a model omission.
- **Narthex door check:** the "lantern over a pointed lit doorway + arched side window" in Mapillary 203372834707033 is the NE aisle bay-1 door (s 3.9, lantern lampLantern) plus the bay-2 aisle window. The red narthex porch door is further left. Both are modelled.

## r3 (SE narthex fence run)
- **Fence:** same pickets and curb as the NE run, built as one continuous line: narthex wall (127.4,-231.6) → (128.88,-230.26) → (135.58,-237.66) → 3.6 m step-out with a corner post → NE fence first point (132.92,-240.08) → NE run.
- **Bed:** SE bed with mulch, 2 shrubs and 4 grass clumps.
- **Gate:** none (left closed, per spec). The 2026 se-front photo (Mapillary 1622136152392912) shows no gate at the narthex door. The paving there reads as open up to the door.
- **JS:** the collider polyline is extended and a second siteKeepOut polygon covers the SE bed.
- **Budget:** 12 calls, 29,970 tris, GLB 455 KB.
- **r3b:** following the photo, the fence has an open gap in front of the red narthex door, about 2.8 m (n −9.15..−6.35), with posts at both ends.
  - The gap is paved with granite up to the door. The collider is split at the gap and the siteKeepOut excludes it.
  - The SE plants were mirrored onto the wrong side (m sign); this is fixed.
  - Budget: 12 calls, 29,658 tris, GLB 451 KB.

## Facade campaign pass (2026-12-23): `facades.py`
Re-runnable: `blender -b assets/blender/north/fenway-center.blend --python research/buildings/fenway-center/facades.py`.
It rewrites the window-unit meshes of the `src` objects from a parameter table (idempotent), adds new source objects,
re-bakes `export` with the blend's own `rebake.py` text block, saves and exports the GLB.
- **Photo findings that changed the model** (Mapillary 1142769168297951 SW side, 1607109350718071 / 1622136152392912
  NE + SE, 2026-11; 2679279649034795 NE, 2017):
  - clerestory (10 + 4 on the NW arm), SW aisle (5), NE aisle (3), SE aisle-end, NW gable and SE gable windows are
    **round-headed** (semicircular), not pointed. Same sills / crowns as before: clerestory 1.5 × (8.4 → 12.8),
    aisle 1.4 × (2.1/2.2 → 4.3/4.5), SE gable 4.8 × (7.0 → 14.0, 5 lights, transoms 8.1 / 9.2 / 10.3 + springing),
    NW gable 2.0 × (8.5 → 13.0). Each unit is a semicircular cutter (Boolean on the wall), frame ring + mullion(s) +
    transoms, glass, projecting arch hood with label stops, stone sill;
  - NE aisle windows sit under **drop-pointed hoods** (2017 pano);
  - the **NE transept window keeps a pointed head** (4.4 wide, sill 7.2, springing 12.6, apex 15.6, two-centred,
    3 mullions, transoms 8.4–12.0), as the 2017 pano 228842205603632 shows pointed lights;
  - the **SW transept gable has no tall window under the rose**; only a small round-headed slit, 0.5 × (3.4 → 4.6) at
    s 24.5, low on its SE half (hedges hide the bottom of the wall);
  - square brownstone **tablets** (0.48 m) on the clerestory pilaster strips at 12.25–12.73, both sides;
  - two **downpipes** on the SW side (clerestory pilasters 2 and 4, and the aisle wall below them).
  - Doors (narthex, NE bay 1, NE porch, NW arm) stay pointed, as photographed.
- **Budget:** 12 draw calls before and after; 29,658 → 26,760 tris (medium budget 40k). Same-pose scene shot (SE
  front pose): 182 → 182 calls, 1,144,946 → 1,142,048 tris.
- **Compares (`compare/`):** se-front (1622136152392912), ne-side (1607109350718071), sw-side (1142769168297951).
  The 2026 pano poses carry 5–10 m GPS error here; the poses were re-solved from 3–5 identified facade points
  (bearing fit, rms < 1° for se-front, ≈ 3° for ne-side) and are written in each caption. The 2017 NE pano
  2679279649034795 fits in bearing but not in scale (re-projection FOV unreliable), so it has no compare.
- **Facades with references:** SE front, NE side, NE porch, NE transept, SW side, SW transept (rose), chimney.
- **Facades with NO usable reference (owner photos needed):** the NW gable (rear, behind the rowhouses; only seen
  edge-on), the NW face of the W wing (2017 pano 916079232490201 is 40 m away and blocked), the annex w212127008
  (plain box with a hipped roof, no openings modelled), the lower SW transept wall behind the hedge, and the roof.
  Stand in the parking lot west of the church and face east / north-east for the W wing, annex and NW gable.
- **Detail by height (lead update 4318e11):** all openings in zone A (doors, aisle windows, narthex) keep full detail.
  The clerestory and gable windows (zone B/C, sills 7.0–8.5 m) are already single frame rings with main mullions and
  transoms only (no glazing bars); left as is. Budget 26.8k tris is mostly at ground level (fence, beds, doors).

## Round 2 (lead review, 2026-12-23): pointed arches, solved poses
- Every lancet, aisle window, gable window and the slit is now a two-centred **pointed** arch (`POINT = 0.6`: centre
  offset 0.6 × half-span; springings clerestory 11.69, aisle 3.46–3.66, SE gable 10.44, NW gable ~11.6, matching the r1
  survey), with pointed hoods; the NE transept window keeps its steeper head (spring 12.6, apex 15.6). The
  round-headed reading in the r1 facade pass above is superseded. 12 draw calls, 26,750 tris.
- **Solved compares (pose_fit, `match/*-lm.json` / `*-pose.json`, hfov fixed 102.6°, eye 2.3):** se-front
  (1622136152392912, rms 1.12 % of width; landmarks SE gable apex + shoulder, narthex porch apex, narthex merlon
  ends, NE transept apex), ne-side (1607109350718071, 0.85 %; SE apex, porch apex, merlons, pent-roof ends, eave at
  transept), sw-side (1142769168297951, 1.38 %; chimney top, SW transept apex, rose centre, SE apex, pent-roof feet).
- **Photo requests:** `photo-requests.json` + `photo-requests/<n>.png`: NW gable + west wing, annex, lower SW
  transept wall behind the hedge, NE transept end (all med).
