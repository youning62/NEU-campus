# Zone FU: furniture, stacks and fittings for floors 2-4
Read `zone-common.md` first. Reviewer: the Snell lead. Start after F2/F3/F4 have walls in place: read their plan_f*.json and their output so
nothing collides with partitions. (F1 furniture is done by the lead.)

## Your files
`assets/blender/interiors/snell-library/zone_fu.py`, `research/interiors/snell-library/plan_fu.json` (furniture layout in plan px per floor),
`research/interiors/snell-library/fu-*`, scratch `.agent/snell-library-fu/`. Prefix `FU_`.

## Scope
- Book stacks: per the maps page (https://library.northeastern.edu/ideas/snell-library-maps/), print collections are ONLY on the Lower Level (out of scope) and the F1 Hub; F2-F4 have NO stack ranges. F2: Buzzi booths (noise-cancelling), open study; F3: Buzzi booths, open study; F4: open study, booths.
- Study tables, carrels and the grey high-back pods (NEU photos `2024_02_Students-Studying-3/5.jpg`, `2024_08_Student-Studying-3.jpg`), soft seating
  (yellow/orange/teal banquettes on F4, `2023_10_4th-Floor-*`), printers, and the info/service points shown on the maps.
- Use instancing-friendly simple boxes, so the tri budget stays ≤ 35k for all of FU. No colliders on chairs; add colliders on tables ≥ 1.5 m, stacks and banquettes.

## Acceptance
1. Furniture layout per floor matches the map icons and the photos (the F4 compares share viewpoints with the F4 zone).
2. Nothing intersects walls or doors. There are no floating objects (every item stands on `G.Y[floor]`).
3. ≤35k tris, existing materials only (or ones the lead approved), a clean export.
