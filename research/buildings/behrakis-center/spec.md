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
