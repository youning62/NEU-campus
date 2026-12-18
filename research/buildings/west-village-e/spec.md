# West Village E (西村E楼), 10 Leon St: spec

OSM `w29611936` (h 30.3). BPDA `BOS-JWFTR-AK7S5-G3WD6` covers WV E + WV garage + Behrakis. Clipped to the footprint, the roof
levels are: west end eave ~19-22 m, bar mansard slope 19.8 → 28.7 m, east end 28.5-29 m, and a NW rooftop mech enclosure at
31-35.9 m around (-234, 348). See `bpda.png`.
Module: `src/world/b/westvillage/west-village-e.js`.

## References
- Mapillary (CC-BY-SA 4.0, see `mapillary/mapillary.json`; the first-pass json is kept as `mapillary_r1.json`). The best ones:
  - f1_0 / f1_1 / f1_3: south face, 2026-11 panoramas (heavy trees).
  - f2_4 / f2_1 / f2_5: SE corner from Ruggles x Leon.
  - f3_0: NE block north face, with the cantilever and garage.
  - f2_2 / f3_1 / f3_3: Leon St face, 2017 perspective photos.
  - The f0_* images mostly show WV C. The WV E west end is only seen obliquely in f0_0.
- Aerial: `aerial.jpg` (BPDA 2023 ortho + outlines) and `aerial_esri.jpg` (reference only).

## Massing (as modelled)
- 8 storeys: ground 4.6 m + 7 × 3.15 m (counted on f3_0: 8 window rows on the NE block).
- Bar + SE corner: 6 salmon storeys to 20.35 m, with a cast-stone cornice to 21.0 m. Above it, a thin set-back (0.6 m) grey metal
  mansard holds storeys 7-8 (vertical face to 26.6 m, then a light slope to 28.3 m inset 2.1 m, flat roof). The mansard wraps
  the SE corner and the Leon St face (f2_4 / f2_1 crops).
- NE block, a thin slab along the north face (3.8 m deep): salmon to the top (26.65 m) with a parapet to 27.9 m (f3_0: the top
  rows are salmon, not grey).
- Leon St face: storeys 3+ cantilever 2.8 m over a recessed 2-storey base, with a white soffit (f2_0 / f2_2 / f3_3).
- North side: the WV garage (separate module) is attached up to ~8.7 m.

## Facades
| facade | len | content |
|---|---|---|
| S (Ruggles St) | 95.3 m | 21 bays of 4.28 m alternating: white-spandrel glazed column (3.2 m, 3 lights, storeys 2-6, projecting 0.25 m) and punched 2-pane window (2.3 × 1.85, white frames, lower awning pane). Ground storey: 2.5-2.8 m windows. Storey-2 ribbon over u 8-31 m (f1_0). SE corner: 4 stacked loggias (storeys 3-6, recess 1.5 m, projecting slab, guard). Mansard: 2 rows of 1.5 m windows per 4.3 m bay. |
| E (Leon St) | 22.6 m | recessed 2-storey base with 5 × 2 windows; 6 window columns above (wider end windows); mansard on the south 5/6, salmon NE block on the last column. |
| N, NE block | 17.75 m | 3 columns (wide, wide, narrow) down to the ground; glazed lounge strip with white floor bands just west of the garage line; narrow windows beyond. |
| N, bar (over garage) | 48.8 + 9.6 + 11.7 m | plain to 7.75 m, punched storeys 3-6, mansard. NOT VERIFIED (no imagery). |
| W end | 18.2 m | 2 punched bays + central white glazed column + 2 punched bays; ground: door with a small canopy, wall lamps and a white "E" + "10 Leon Street" (position NOT VERIFIED). |

## Colours (sampled, normalised to the region palette)
- Salmon cast stone `#cc9378`: f2_0 sunlit reads `#aa7b60` and shade `#5f3c33`. The region guide is `#c48d72` (shade) /
  `#d49c7c` (sun). The texture has fine joints every 0.68 m.
- Mansard grey metal `#a7abab`: f2_4 reads `#76797d` (overcast) and f1_1 reads `#c0baa7` (sun). The slope is `#b3b9bc`.
- Glass: pale `#92a5b1`, with white frames `#e3e5e3` and white spandrels `#e7e7e2`.

## Roof
- Dark membrane.
- NW louvred mech screen, 10 × 9 m, 28.3 → 31.3 m, with a core box to 35.7 m (BPDA 35.9) and two units.
- A few small units on the mansard roof.

## Open issues
- The main entrance position is not visible in any reference (trees, no courtyard imagery). It is placed on the west end.
- Bowed glass bays visible at storeys 4-6 in f1_1 are simplified to flat projecting columns. The S face also has slight plane
  steps that are not modelled.
- Lead fix r1 (done): NE corner faceted projecting bay (trapezoid plan, 3.0 m on the wall / 1.5 m front / 0.8 m out, windows on
  front + both facets, storeys 3-8 above the cantilever), corner windows on the N face corner strip, dark grey metal cantilever
  soffit (#5a5d5f) with a 0.45 m fascia, cantilever depth 2.8 m. SE corner windows still not modelled.
- North face above the garage: unverified.
