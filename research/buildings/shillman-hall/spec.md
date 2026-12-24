# Shillman Hall (115 Forsyth St, 1995): facade spec

OSM `w29574944` (L-plan with a 66° arc at the SE corner). BPDA `BOS-LLS4J-CR9R8-IYHO5`: roof 18.5 m over the arc and core,
wings about 17.5 m with sunken mech wells at 14 m, two towers at 20.5 m. Geometry source: `assets/blender/westvillage/shillman-hall.blend` (rebuilt from scratch by
`research/buildings/shillman-hall/facades.py`, round 3) → `assets/glb/westvillage/shillman-hall.glb`. The JS module (`src/world/b/westvillage/shillman-hall.js`) keeps the colliders and label, plus the `?noglb` fallback.

## References
- Commons: `refs/03_Shillman_Hall_2007` (best frontal view of the arc), `refs/01_…03` (SW tower and arc), `refs/04_…2008` (SW tower and flue),
  `refs/05_…` (close-up of the curtain wall), `refs/00`, `refs/02`.
- Mapillary: f1_0 (east face, 2026-11), f2_0 x2 and f4_0 (north face), arc_* (2026-11 panoramas from Forsyth St aimed at the arc, made with `.agent/shillman-hall/arcrefs.py`),
  f5_0_1148 (west face, seen from far away), f0_0 (arc behind trees).
- Aerial: `aerial.jpg` (BPDA ortho with OSM and BPDA overlays), `aerial_esri.jpg` (roof equipment; reference only), `bpda.png`.

## Colours (sampled from sunlit frames)
brick #7d3a2c target as rendered (lead review; r01 #74453f, 03 #886965) · precast #d2d3cf (attic #d1d4d3) · glass #34506a base, roughness 0.1, metallic 0.25 (lead review; renders ~#3f5f7c) ·
white frames #e6e9e8 · bronze seal #8a6f5c · letters #3b3530 (serif caps).

## Facades
| Facade | Length | Description |
|---|---|---|
| Arc, SE (main; faces Centennial Common and Forsyth) | 43.7 m run: 5.5 m straight + 34.9 m arc (r 30.21) + 3.3 m straight | Ground: recessed red-brick wall 2.5 m behind the fascia, one white-framed window per bay (2.4 × 2.6 m, 3 lights + transom). Entrance glazing fills the middle 2 bays. 10 profiled round precast columns (Ø 0.8 m) on the bay lines, none on the entrance centre line. Fascia 4.0–5.4 m with "SHILLMAN HALL". Curtain wall 5.4–16.3 m: **12 bays × 3 panes** (3.64 m bays, heavy 0.32 m fins at bay lines, slim mullions), **3 storeys × 3 pane rows** (heavy bars at storey lines, thin transoms). Attic band 16.3–18.5 m with "NORTHEASTERN   UNIVERSITY" (about 1 m caps, 1.02 m letter spacing) and a coping. |
| Piers (at both ends of the curtain) | 2.6 m | Precast, 0–18.5 m, with a 0.95 m window strip: ground, 3 storeys, and a small top light. |
| E tower (z 229–239) and SW tower (x −105…−98) | 10 m / 7 m faces, 0.6 m proud | Brick to 20.5 m. Precast base 0–0.9 m, thick band 4.70–5.15 m, thin bands 9.40–9.65 m and 13.60–13.85 m, coping. Bronze seal Ø 2.6 m centred at 17.0 m. "ROBERT J. SHILLMAN HALL" at 11.4 m. No windows on the main faces. |
| East face, north of the tower (f1_0) | 6.9 m | Brick to 17.5 m, same bands, one column of 1.3 × 1.9 m white-framed windows (4 levels). |
| North face (f2_0, f4_0) | 19.5 m | Brick, bands, one window column 4 m from the NE corner, precast pier with a window strip at the NW end. |
| Yard faces (north-wing west face, west-wing north face, inner corner) | – | **No photos.** Inferred: brick, bands, one window column each, service doors. |
| West face (f5_0, far) | 19.9 m | Brick, bands, one window column 4 m from the SW end. |
| South face, west of the SW tower (r04) | 6.0 m | Brick to 17.5 m, one ground window. |

Storey bands on the brick parts: base 0–0.9 m, 4.70–5.15 m, 9.40–9.65 m, 13.60–13.85 m. Window levels 1.4–3.3, 6.1–8.0, 10.5–12.4 and 14.6–16.3 m.

## Roof
Core and arc at 18.5 m, wings at 17.5 m (brick step walls between them). Mech wells at 14 m: north wing (x −82…−66, z 222.6–229.4) with an AHU and units;
west wing (x −110…−102, z 247.5–262.4) with an L-shaped unit. Three round vents on the main roof, a few small units, and a concrete flue (Ø 1.3 m, top 21.7 m) on the west wing (r04).

## Blender work (2026-12-18)
The building was imported from the JS build. The box/cylinder colonnade was replaced by profiled precast columns (a lathe profile with
plinth, torus base, echinus capital and a Bevel modifier), modelled once and placed as linked duplicates, then joined into one object, `shillman_colonnade`, to keep it to one draw call. Objects were renamed `shillman_*`. GLB: 11 mesh objects / 10 materials, 18.7k tris, 434 KB.

## Open / unverified
The yard faces have no photos (inferred). The pane rows are an estimate from Commons 03/05. Column count per bay was not verified (trees). Dunkin' signage is left to `westvillage-campus-shops`.

## Round 3: facade campaign (2026-12-23)
```
blender -b --factory-startup --python research/buildings/shillman-hall/facades.py
blender -b assets/blender/westvillage/shillman-hall.blend --python tools/blender/blend2glb.py -- assets/glb/westvillage/shillman-hall.glb
```
The round-2 .blend had been imported from the JS build and hand-edited, with no script. `facades.py` (helper `bkit.py`
next to it) now builds the whole building in headless bpy from the measurements above. Everything is geometry, with no
photo textures:
- **Arc curtain wall:** resampled so that each of the 36 panes is one flat facet, as on the real faceted curtain wall.
  Glass sits 0.12 m behind the frame face; 0.32 m precast-white fins stand at the bay lines, slim mullions between them;
  heavy bars at the storey lines and thin transoms at 1/3 and 2/3.
- **Fascia and attic:** a fascia ledge and an attic soffit; the coping. "NORTHEASTERN   UNIVERSITY" (1.0 m caps, set to
  the 1.02 m spacing measured on Commons 03) and "SHILLMAN HALL" are raised serif letters following the curve.
- **Recessed ground storey:** brick, 2.5 m back, built on its own mitred inner run. One 3-light window per bay with a
  transom, sill and reveals; the two-bay entrance storefront; end returns.
- **Columns:** 10 lathe-profiled round precast columns (plinth, torus, shaft, echinus, capital) on square plinths,
  plus soffit downlights.
- **Precast piers:** window strips (5 levels) in real reveals.
- **Brick towers:** 0.6 m proud with base, three bands, coping, the bronze seal as three stepped discs, and
  "ROBERT J. SHILLMAN HALL" as raised letters.
- **Wing walls:** precast base, bands, coping; white-framed windows with reveals and sills; recessed service doors with
  lintels and lamps.
- **Roof:** the core and wing roofs, the step walls, the two sunken mech wells (inner walls, floors, AHUs), vents,
  units and the concrete flue.

| | before (round 2 GLB) | after (round 3) |
|---|---|---|
| triangles | 18,702 | 14,529 (round 3b: arc re-measured + detail by height + yard infill) |
| draw calls (primitives) | 11 | 10 |
| materials | 10 | 10 (shillmanBrick, shillmanPrecast, shillmanFrameWhite, glassShillman, glassLitShillman, shillmanBronze, shillmanLetters, shillmanRoof, shillmanMech, lampShillman) |

All lettering is real geometry in the GLB. The JS module's atlas signs only appear in the `?noglb` fallback.

Budget: large (5 storeys), 80k. Well inside.

### References per facade (round 3)
| facade | references | compare |
|---|---|---|
| Arc (SE, main) | Mapillary 1876768356678756, 1438893677916920 (2026-11 panoramas from Forsyth St / the Common); Commons 2007 / 03 (used in round 2) | `compare/arc-1876768356678756.png`, `compare/arc-1438893677916920.png` (+ `compare/arc-commons-2007.png` if the Commons download succeeded) |
| E pier, E tower, east face north of the tower | Mapillary 29372103415746208 | `compare/e-tower-29372103415746208.png` |
| North face + NE corner | Mapillary 1425762522635642 | `compare/n-1425762522635642.png` |
| West face | Mapillary 1148531837581180 (45 m, partly hidden) | none (too far for an element check) |
| SW tower and the south face west of it | Commons 2008 / 04 (round 2). No Mapillary coverage from the Common interior | none this round: the Commons files were rate-limited (HTTP 429) from this sandbox. The SW tower is the same design as the E tower (see `compare/e-tower-*`) |
| **Yard faces** (north wing west face, west wing north face, inner corner of the L) | **none**: it is a closed service yard with no public view. Brick, bands, one window column each and service doors are inferred | none |

Pano poses carry 3 to 8 m of GPS error. Each compare caption gives the nudged game pose (feet height 0.62 m = eye 2.3 m, `--exact`).

**Owner photo requests:** the service yard inside the L (from the yard entrance off the west side, face east and then
north), and the west face from closer up (face east from the path west of the building).

## Round 3b (lead follow-up, 2026-12-24)

### Detail by height (owner standard, 2026-12-23)
`bkit.opening()` picks the detail from the sill height:
- **zone A** (sill below 7.8 m): full detail. Reveals, perimeter frames, every mullion and transom, sills and lintels.
- **zone B** (7.8 to 10.8 m, floor 3): reveals, a frame and the main (vertical) mullions; no transoms.
- **zone C** (from 10.8 m, floor 4 and up): one inset dark-glass panel at the real reveal depth with a flat frame;
  lintels and sills reduced to their visible faces.

Bands, cornices and parapets stay simple extrusions. Bay and window counts are unchanged.

### Round 3b: arc re-measured on Commons "Shillman Hall 03" (sunlit, sharp)
- The heavy fins (9–10 px wide; the slim mullions are 3–4 px) come every **2** panes, about 4.8 m apart. That gives
  **9 bays × 2 wide panes** (about 2.4 × 1.1 m), not the earlier 12 × 3. There are 3 pane rows per storey.
- **Ground floor:** one 1.8 m 2-light window per bay with a transom, a glazed door in bay 0 (next to the SW pier) and
  the entrance storefront in the middle bay 4.
- **Columns** stand on the bay lines except line 2, where none is visible: 7 columns. East of the centre this is
  assumed.
- "NORTHEASTERN   UNIVERSITY": about 1.5 m per letter, spread over most of the arc.
- The JS module (column colliders, `?noglb` fallback) follows the same layout.

### Pose fits (`pose/*.json`, pose_fit.py)
| compare | status |
|---|---|
| `compare/sw-arc-commons-03.png` | **CHECK**, rms 1.76 % (10 landmarks: tower coping, seal, fins, column bases, fascia). The two worst residuals are the tower's E coping corner and the arc's start, in opposite directions. The precast pier is about 1.8 m wide in the photo (model 2.6 m), and the tower coping seems to run over it. This is an open item; see photo request 2. |
| `compare/arc-*.png`, `compare/e-tower-*.png`, `compare/n-*.png` | not solved (hand-nudged Mapillary poses, in the captions) |

### Photo requests
`photo-requests.json` (4 entries; shots in `photo-requests/<n>.png`):
1. the service yard (high);
2. the SW tower and pier square-on (med);
3. the arc east half colonnade (med);
4. the west face (low).

### One-storey yard infill (lead follow-up, 2026-12-24)
The BPDA mesh `bpda.obj` (BOS-LLS4J-CR9R8-IYHO5) confirms a part with roof vertices at 4.9–5.0 m filling the inner corner
of the L: (-101.4, 241.1), (-87.7, 229.6), (-84.0, 229.8), ..., (-101.8, 245.1). It is modelled on
[(-101.55,241.1), (-87.7,229.6), (-83.3,229.6), (-83.6,240.9), (-89.2,240.7), (-89.5,246.3), (-101.75,245.6)], 0–5.0 m:
- a diagonal NW face (18.0 m), a north end (4.4 m) and a west end (4.5 m);
- brick with a precast base (0.9 m) and coping, and a membrane roof;
- two recessed service doors with precast lintels and lamps on the diagonal face, at u 6 and 12 m from the north end.

The door positions are inferred. **No photo of the yard exists**, so materials and doors follow the rest of the yard faces
and photo request 1 covers it. Because the infill hides them, the yard faces behind it lose their ground-storey windows
and the old inferred door on the west wing's yard face. The JS module adds a 0–5.0 m polygon collider for it.
