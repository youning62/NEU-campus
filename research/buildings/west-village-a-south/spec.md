# West Village A South — spec (r11777451, 510 Parker St)

Module: `src/world/b/westvillage/west-village-a-south.js`. Massing: BPDA BOS-XQKI8-9O37T-90SKZ (shared with A North, split on the OSM party wall).

## Massing (BPDA + photos)
- Main roof 21.5 m (coping ring 23.0) = 7 storeys: ground 4.46 m (aligned with A North) + 6 x 2.85 m -> slab 21.56, salmon parapet band to 22.45, dark brown coping to 23.0.
- 8 m deep strip along Ruggles St + rounded SW corner: 19.0 m = 6 storeys (slab 18.71, coping 19.45); 7th storey set back 8 m (hidden from the sidewalk, matches f8_0 / f4_0).
- East block at Tavern Way (last ~7.4 m of the Ruggles face): full 7 storeys.
- Round open screen drum r 7.6 m centred (-322.8, 268.2), 21.56 -> 27.4 (BPDA ring 27.0–27.5, Esri: open ring, mech units inside), right above the gateway.
- Gateway passage through the building, centred on the Parker St facade kink (-329.3, 266.2), 8.6 m wide, storeys 1–4 open (13.0 m), rounded upper corners R 2.2, runs ~19 m through to the quad.

## Materials (sampled; shared keys with A North)
- Wall: alternating salmon `#d2a68e` / tan `#dab49b` cast-stone courses 0.68 m each with a fine joint (private `wvasBand`, lead review fix 4).
- Window frames light grey `#c3c6c4` / white `#e6e6e2` (paired ground windows), pale glass `#9cadb8` (= A North after review); storefront frames `#e1e3e2`, glass `#b0bfc6`.
- Gateway walls: grey horizontal metal siding `#909294` with lines every 0.15 m (`wvasSiding`); dark soffit (`wvaCap`) with downlights.
- Coping dark brown `#5b3b2f`; roof `#4b4a47`; white bands of glazed bays `#e8e6e0`.

## Facades
| facade | refs | content |
|---|---|---|
| Parker St (f1–f3) | f1_1, f1_2, f2_0, f2_1, f3_0, f3_1, f6_2, f0_0 | 7 storeys; storefront ground glazing (1.2 m modules, transom) from A North to 8 m before the gateway; punched paired ground windows (two 2x3-light windows in white frames, 2.3 x 2.0, sill 0.9, some AC sleeves) on 2 of 3 bays, single 1.25 x 2.0 windows between; upper storeys single (1.25 x 1.55) / double (2.45 x 1.55) punched windows on ~3.1 m bays; gateway with white-framed 2-storey bay window (storeys 6–7) above; "NORTHEASTERN" (north of gateway) / "UNIVERSITY" (south) serif letters in the parapet band |
| SW corner | f4_1, f3_2 | rounded, 6 storeys, punched |
| Ruggles St (f4) | f4_0, f8_0, f5_0 | 6 storeys; glazed column (3 m, storeys 4–6) 14.5 m from the SW corner; SE glazed corner bay (storeys 3–7, white floor bands) on the 7-storey east block |
| Tavern Way (f5) | f5_1 (1538273094803064), f8_0 | 7 storeys, glazed corner bays at both corners, punched centre |
| Quad side (f6–f10) | f7_0, f5_1 (oblique, far) | convex arc + leg north face: punched windows, gateway exit; NOT verified at close range |
| Gateway | f2_0, f2_1, f6_0, f6_2 | siding walls with punched windows (storeys 2–4), glazed entrance vestibule with dark canopy near the quad end of the south wall |
| Party wall with A North | – | not drawn (A North draws its side wall) |

## Open / unverified
- Quad-facing facades only seen from 45–100 m: windows assumed like Parker St.
- Gateway height (13.0 m) and width (8.6 m) estimated from perspective photos; arch shape approximated as rounded rectangle.
- Wall uses a private banded texture (A North still uses plain `wvaStone`); the wall still reads a little darker in shade than the photos.

## Facade campaign rebuild (2026-12-23): Blender geometry
Source of truth is now `assets/blender/westvillage/west-village-a-south.blend`, built from scratch by
`facades.py` (headless, re-runnable; toolkit `../west-village-a-north/wvkit.py`), exported to
`assets/glb/westvillage/west-village-a-south.glb`. The JS module is unchanged: it supplies the colliders (the gateway
passage stays walkable), the label and the teleport.
Everything is modelled: recessed punched windows (0.20 m reveals; 0.22 m on the ground floor) with frames,
mullions and sills; paired ground-floor windows (two 2 × 3-light white-framed sashes with a white pier); a recessed
storefront (kick, transoms, head); glazed corner and column bays with white floor slabs; the gateway, with rounded
upper corners (R 2.2 wall fillets plus a 0.5 m dark soffit return), siding walls with punched windows, a glazed
vestibule, a canopy, a dark soffit and downlights; a projecting white-framed 2-storey bay window over the gateway; the
parapet and dark brown coping (thinned to 0.2 m proud after the f2 compare); the rooftop open screen drum; roof units;
and NORTHEASTERN / UNIVERSITY as extruded serif letters (DejaVu Serif Bold stands in for the real face) in the
parapet band.

### Measurements used / changed this round
| item | value | source |
|---|---|---|
| Parker St / quad / east block | 7 storeys: ground 4.46 + 6 × 2.85 → 21.56; parapet 22.45; coping 23.0 | BPDA + count (f3_1) |
| **Ruggles St strip + rounded SW corner** | **5 storeys** (not 6): ground 4.46 + 4 × 3.56 → 18.70; coping 19.45. 5 window rows are counted in 1900064231183516, 4074988496129514 and 1339451644582604 | changed |
| 7th storey over the strip | set back 8 m (one storey, 18.70 → 21.56, with punched windows) | as before |
| **east block (Tavern Way end of Ruggles St)** | full height only for the last **4.4 m** (CUT 29.0 m from the SW corner along the south face; was 7.4 m) | 1900064231183516 (changed) |
| **Ruggles glazed column** | 3.0 m wide, storeys 3-5, centred **19.0 m** (was 14.5) from the SW corner along the outline; thin 0.45 m ledge at the storey-3 floor ±7 m around it | 1900064231183516 / 4074988496129514 (changed) |
| gateway | 8.6 m wide, 13.0 m high (storeys 1-4), centred on the Parker St kink (-329.3, 266.2) | as before |
| windows | single 1.25 × 1.55, double 2.45 × 1.55 (4 lights), sill 0.8. Pattern SDSSDSDSSD per 3.1 m bay | f2_0 / f3_1 |

### Budget (shot `--only=ground,<slug>`)
Before (JS meshes): 10 draw calls, ~16.5k tris. After (GLB): 12 draw calls (12 materials), 28.4k tris (34.7k before
the detail-by-height pass; large-building budget 80k).

### Compares (photo | game, `shot.mjs --exact`; the label carries the pose, including the GPS/levelling nudge)
- `compare/compare-f1-2949916325388792.png`: Parker St north end, storefront and NORTHEASTERN letters (3 m back,
  −12° pitch)
- `compare/compare-f2-1475555867882168.png`: gateway and its surroundings (3 m back, −12° pitch)
- `compare/compare-f3-2652626788521995.png`: Parker St south part, paired ground windows, UNIVERSITY letters
  (3 m back, −12° pitch)
- `compare/compare-f4-1900064231183516.png`: Ruggles St (stored pose, no nudge)

### Facades WITHOUT a usable reference (not invented: carried over; please ask the owner for photos)
- **Quad side** (facades 6-10: the convex arc toward the WV quad, the leg's north face, the gateway's quad end):
  only far obliques (72-89 m, 8_x / 9_0) and the aerial. Punched windows like Parker St are assumed. Need photos
  from the quad at about (-300, 280) facing W, and at (-315, 296) facing SW.
- **Tavern Way** (facade 5, faces ESE): Mapillary 3168858186658119 (stored pose (-304.7, 346.1)) could not be matched to
  the game at any pose: the facade in it is ~10 m from the camera, not 35 m. The glazed corner bays at both corners come from the far views. Need a photo
  from Tavern Way at about (-300, 312) facing WNW.
- **Gateway interior (north wall ground floor) and vestibule detail**: seen only in deep shadow.
- **Rooftop drum and units**: BPDA + Esri only.

### Detail by height (lead update, brief section "Detail by height")
`wvkit.py` decides the window detail by sill height:
- **Zone A** (sill below 8.0 m: ground storey, storey 2, the storefronts, the entrance / gateway and everything
  walkable): full detail. Reveals, frame ring with inner faces, mullion and transom boxes, full sill.
- **Zone B** (sill 8.0-10.9 m, storey 3): recessed opening, frame and main mullion. No transoms.
- **Zone C** (sill from 10.9 m, storey 4 and up): one inset panel per window. Reveal at the real depth, glass, a
  flat frame and a simple sill; no mullions. Curtain and bay-window units up there keep their main grid only as
  flat strips, because the bay and light counts read from the ground.

Bay and window counts, positions and colours are unchanged.

## Round 2 (lead review 2026-12-23): white frames, solved compare poses, geometry corrected from the fits
- **Window frames:** all frames white (`paint_frame_white`), 0.10 m wide, 0.12 m back, with mullion(s) and a sash
  rail. The separate light-grey frame material is gone, so there is one draw call fewer.
- **Corrections read off the solved poses:**
  - **gateway:** jambs at s = sV − 3.3 (south, f3_1) and sV + 3.0 (north, f2_0), so 6.3 m wide (was an 8.6 m
    estimate). Square corners on the Parker St face, rounded only at the quad end;
  - **passage axis** turned **≈25° south** of the facade normal: back-projection of the quad-side opening's top
    corners through the f2_0 pose. The JS colliders use the same axis and jambs;
  - **Parker St north of the gateway:** a 1.3 m blank pier, a single-window column, a pair column, then the
    storefront from sB + 6.9;
  - **Parker St south of the gateway:** a 1 m blank pier, then the upper columns S-D-S on 3.12 m bays. The ground
    floor follows its own rhythm: one single window under the first column, then paired windows every ≈4.7 m (f3_1
    + f3_0);
  - **Ruggles St:** the glazed column is **3.9 m** wide at s 12.2-16.1 (sSW − 18.8). The storey-3 ledge runs
    **s 2.0-25.3** (f4_1 pose projection).
- **Poses** (`match/`, eye 2.3 m and hfov 102.4° fixed):
  - f2_0 (1475555867882168): 7 landmarks, **0.64 %**;
  - f3_1 (2652626788521995): 6 landmarks, **0.63 %**;
  - f4_1 (1900064231183516): 5 landmarks, **1.06 %**.

  f1_2 was dropped: its landmarks bunch at the frame edge, and the fit came out at 2.07 % (CHECK) with a camera
  facing away from the building.
- **Open question for the owner's photo:** in f2_0 / f2_1 the dark soffit area reaches well above the 13 m head
  line on the south side. Either the passage ceiling rises (vault) or the south passage wall leans or curves. The
  model keeps a flat 13 m ceiling. This is photo request 2.
- **Budget:** 11 draw calls, 29.7k tris.
- **Photo requests:** `photo-requests.json` (4: quad-side arc, passage interior, leg north face, Tavern Way), with
  game checks in `photo-requests/<n>.png`.
