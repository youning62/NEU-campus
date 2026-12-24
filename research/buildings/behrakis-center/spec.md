# Behrakis Health Sciences Center (30 Leon St, 2002) — spec

OSM `w240326471` (h 30.3). BPDA `BOS-JWFTR-AK7S5-G3WD6` (one CyberCity LOD 1.5 model over WV E + WV Garage + Behrakis;
split by the OSM footprint). BPDA roof levels inside the footprint: glass rim 30.0–30.5 m (~3 m wide ring), inner roof /
mech screen top 36.0–36.5 m, sloped faces between them (inclined louvre screen), max 38.5 m (sloped screen peaks).

## Massing (game metres)
- **Upper volume (8.5 → 30.5 m)**: quarter-fan plan. North face straight from the NW corner (-219.3, 299.3) (BPDA +
  2023 ortho; OSM corner is 4 m further east) to a tangent point on a circular arc, centre (-194.83, 332.33),
  r 29.34 m (least-squares fit of the BPDA rim vertices, residual ≤ 0.18 m). Arc runs to the SW face (OSM line
  (-222, 314.3) → (-168.2, 343.5), shared with the WV Garage w181031026, garage roof deck 8.7 m). West face NW corner → (-222, 314.3).
- **Ground storey (0 → 7.2 m)** on north + arc faces: recessed 2.6 m behind round columns under the overhang.
- **Fascia** 7.2 → 8.5 m: light silver metal panels (#c4ccd2), soffit underneath with downlights.
- **Crown**: light-grey louvre screen 30.5 → 35.0 m (0.45 m inset); mechanical penthouse 36.0 m set back 6 m (BPDA 36 m flat, 435 m²); roof items on the penthouse.
- Roof items (BPDA ortho / Esri): triangular skylight (-197, 320), dark mech box (-186, 321), round vent (-186.5, 326), small unit (-182.5, 326).

## Facades (counts from refs)
| facade | refs | notes |
|---|---|---|
| Arc (Leon St / Centennial Common, f1–f4) | f2_0, f3_0, f4_0, f4_1, f5_0, f5_1, Commons 00 + 01 | curtain wall, 5 floors × 4.4 m above the fascia, 2 glass rows per floor (transom at 2.2 m; floor transoms heavier), modules ≈ 1.35 m, thin silver mullions (#b8c0c6), light blue-teal reflective glass (#6a90a2; sky reflections #5e8492–#8db4c2). Ground: columns Ø0.75 m about every 8.5 m, 0.9 m inside the upper face; recessed green-grey storefront glazing (#5d726c) with transoms at 3.4 and 5.3 m. |
| Main entrance (arc chord f4, az 38°) | f4_1, f5_0, Commons 00 | brushed-metal portal 5.6 × 3.4 m with sign band "The Behrakis Health Sciences Center" + "30", two pairs of glass double doors, granite apron. |
| SE end at Leon St (f1) | f1_0, f2_0, f3_0 | orange-brown brick (#a26b4c sunlit, #6c4e3c shade) stair parapet wall with the T-rex graffiti mural, top steps from 6.3 m (south) down to 1.1 m (north); exterior stair behind it up to the garage-roof courtyard. Tall teal-glass shaft (#466b76) on the SW face near the SE end, top 24 m (BPDA 23.5–24 m). |
| North (f5) | f5_0, f5_1 (oblique) | same curtain wall + colonnade, straight. |
| SW (courtyard over garage, f0) + West (f6) | none usable (Mapillary f0/f6 are blocked by WV E / Willis); Esri oblique shows glass | same curtain wall above the 8.7 m garage roof, plain wall below (hidden by the garage). **Unverified.** |

## Night
Commons 01 (evening): warm interior light in many bays, lit soffit downlights, lit entrance.

## Result / open issues
- Perf: 12 draw calls (kit 5 + B 6 + atlas 1), ~9.6k tris, no page errors.
- Compares: compare-f4-entrance-*, compare-f2-leonst-mural-*, compare-f3-arc-*, compare-f5-north-*, compare-aerial, compare-night-commons; night.png.
- **Height check (lead FIX 1):** I filtered the BPDA triangles to the Behrakis OSM footprint inset by 1 m, keeping faces with slope ≥ 0.2 and grouping them by level. That gives 2 m: 29 m², 27 m: 468, 29: 49, 30: 801, 33: 382, 35: 68, **36: 435 m²**. Sloped faces reach 38.0–38.5 m at (-207, 308), (-197, 310), (-191, 321), (-175, 324) and (-173, 331), so the 36–38.5 m mass lies inside Behrakis, not WV E. The street photos (f5_1 from 80 m: band about 4.2 m above the 30.5 m rim) show only the louvre screen. So I model the screen at 30.5 → 35.0 m (inset 0.45 m) and add a louvred mechanical penthouse at 36.0 m, set back 6 m behind it. From the street the screen hides the penthouse, which matches the photos. Roof units and the skylight sit on the penthouse roof. The 38.5 m peaks look like a CyberCity sloped-roof artefact and are not modelled.
- **Fascia (lead FIX 2):** the fascia band and soffit over the colonnade are now dark grey metal (`#4b5157`). The ground-floor glass (`#2f4442`) is darker than the upper curtain wall (`#527d94`).
- SW (courtyard) and west faces have no usable street imagery: same curtain wall assumed.
- Mural is a stylised procedural stand-in (T-rex + splash + colour streaks), not a copy of the artwork.
- Stair geometry behind the parapet is inferred from f2_0/f3_0 and Commons 01; it isn't walkable (no ramps).

## Facade campaign, Blender geometry (2026-12-23)
Source of truth is now `assets/blender/westvillage/behrakis-center.blend`, rebuilt by the re-runnable
`research/buildings/behrakis-center/facades.py` (helpers in `bkit.py`), exported to `assets/glb/westvillage/behrakis-center.glb`.
The JS module keeps colliders, label and teleport unchanged (same plan math). Only the procedural mural strip and the
portal sign decals were kept from the JS import; everything else is new modelled geometry, no photo textures.

### Measurements used (plan as above; counts re-checked on f4_0 / f5_0 / f2_0 / f3_0, 2026-11-23)
| element | value |
|---|---|
| curtain wall | 8.5–30.5 m, 10 glass rows (2 per 4.4 m floor), modules ≤1.35 m (40 facets on the arc, 1.35 m on the straights); glass recessed 0.12 m behind 0.07 m silver mullion caps projecting 0.06 m; light transoms 0.06 m, floor transoms 0.16 m (+0.03 proud) |
| rim | silver coping 30.15–30.62 m, projects 0.14 m |
| crown | light grille screen 30.6–34.8 m, tilted in by 0.45 m: pickets 0.05 m every ~0.22 m + mid / bottom rails + top cap; dark backer 1.6 m in; penthouse 36.0 m, 6 m in (BPDA) |
| fascia | 7.2–8.5 m: silver panels per 2 modules (~2.7 m) with 24 mm open joints over a dark backer, drip nose at 8.44–8.54 |
| soffit | dark grey at 7.2 m between the upper face and the recessed glass; downlights every 4.2 m, 1.3 m in |
| ground storey | glass 2.6 m behind the upper face, mullions every ≤1.5 m, transoms 3.4 / 5.3 m, granite base 0–0.4 m (0.05 proud) |
| columns | 8 round, Ø 0.75 m, 0.9 m inside the upper face (5 on the arc at −52 ± 7.4 / 24 / 40.6 deg, 3 on the north face every 8.5 m), base ring Ø 0.86 × 0.12 m |
| entrance portal | arc chord at −52°, 5.6 m: jambs + 3.45–3.6 m head / sign band, two pairs of glass doors (stiles, kick plates, push bars), granite apron |
| SE stair parapet | brick wall 0.3 m thick on R+0.3…+0.6, top a continuous slope 1.1 → 6.5 m following the 32-riser stair (f2_0: not stepped), thin dark metal coping; procedural orange running-bond brick `brick_orange.jpg` (own work, numpy) |
| teal shaft | 1.5 × 2.0 m on the SW face, 8.7 → 24.0 m, silver bands every 3 m, corner posts, cap |
| materials | glass_blueteal / glassLit_blueteal, glassLit_storefront, glass_teal_shaft, metal_silver_anodised, metal_panel_silver, metal_dark_grey, metal_louvre_light, concrete_grey, granite_grey, brick_orange, lamp_downlight (+ mural_painted_brick, signs) |

### Result
- Tris: 9,629 (JS) → 22,158 (GLB, detail-by-height pass; 30,934 before it) — large building, budget 80k. Draw calls: 12 → 14 (12 materials + mural + signs).
- **Detail by height (brief, 2026-12-23):** zone A (0–8.5 m: storefront, columns, portal, stair, fascia, soffit) and
  the first upper floor (8.5–12.9 m, zone B) keep boxed mullion caps and transoms. From 12.9 m up (zone C) every cap and transom is a
  single front face at its real projection, so the 0.12 m glass recess and the full module/row grid still read.
  Crown pickets are single faces every 0.3 m with face-only rails. Counts and colours are unchanged.
  Frame at the f4_0 pose: 203 calls / 963k tris before, 205 / 985k after.
- Compares (committed, captioned): `compare/compare-f4-entrance-arc-*`, `compare-f2-leonst-mural-*`, `compare-f3-arc-colonnade-*`, `compare-f5-north-*`.
  Mapillary GPS is 3–8 m off on f4_0 and f2_0; those two poses were moved (values in the captions).
- Fascia colour: the f4_0 / f2_0 photos show the fascia panels as light/medium silver, so they are `#9aa5ad`
  rather than the earlier dark `#4b5157`; the soffit stays dark.

### Facades with references
Arc / Centennial Common (f2, f3, f4: Mapillary 2026 panos + 2017 perspective), main entrance (f4), SE Leon St end with mural (f1, f2), north (f5, oblique).
### Facades WITHOUT a usable reference (not invented, same curtain-wall system assumed — please ask the owner)
- **SW face over the West Village Garage roof courtyard (f0)**: Mapillary views blocked by WV E; needs a photo from the garage-roof courtyard.
- **West face (f6)**, between the NW corner and WV E: blocked by Willis Hall / WV E; needs a photo from the WV E passage.
- **Roof / penthouse**: only BPDA + 2023 ortho; louvre/penthouse detail unverified.

## Round 2 (lead review, 2026-12-23)
- **Solved compare poses** (pose_fit.py, landmarks + fits in `match/`). The Mapillary `shot` strings had used y = 2.3 as feet height (eye 4 m). That is fixed now: shot y = eye − 1.68.
  - `compare-f4-entrance-arc-*`: 7 landmarks (column bases and soffit tops, rim), rms 1.35 % OK → `-157.58,0.62,296.09,133.3,20.8,69.6`.
  - `compare-f5-north-*`: 7 landmarks, rms 1.03 % OK → `-157.82,0.62,284.43,121.1,13.2,69.6`.
  - Rendered from the `--only` build without traffic or people, so cars don't hide the facade.
- **Dropped compares f2 (mural) and f3 (arc close-up):** neither could be solved, so they are no longer committed as compares. At 8–18 m the column, fascia and mural-wall landmarks fit no single pose (rms 5–12 %).
  The f2 photo shows the mural wall as a flat plane facing Leon St with a step in its top, while the model runs it along the glass arc. This is a likely model error at the SE end. It is photo request #1 (high), and I won't redesign the wall until that photo arrives.
- **Photo requests:** `photo-requests.json` + `photo-requests/<n>.png` (game shots from each stand point).
