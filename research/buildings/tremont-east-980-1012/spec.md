# tremont-east-980-1012: Tremont St east side 980–1012 (shop block + fronts)

Region `columbus`. Blender source `assets/blender/shopblocks/tremont-east-980-1012.blend`, generated headless by
`.agent/tremont-east-980-1012/build_blend.py`. Export: `assets/glb/shopblocks/tremont-east-980-1012.glb`.
Logic (colliders, labels): `src/world/shopblocks/tremont-east-980-1012.js`.

## Site
The row 980–998 faces NW onto a cobbled parking strip off Tremont St (Cabot St service road). The open lot NE of 980
is fenced (FOR SALE). 1002 + 1008–1012 sit on the corner of Tremont St and Roxse Drive and face Tremont directly.
OSM outlines are offset about 2 m SE of the BPDA ortho roofs. The model keeps the OSM outlines so the colliders and
the other modules stay consistent.

## Massing (BPDA, m above grade)
| bldg | OSM | BPDA model | roof used | notes |
|---|---|---|---|---|
| 980 | w29738083 | BOS-T4TLU-2E4Q1-VADQO | 11.07 | 3 storeys |
| 988 | w830470853 | (none: strip between the models, max 14.8) | 13.8 | 4 storeys; front 3 m ahead of 980 |
| 990 | w407834029 | BOS-MNCV0-HDNS1-C0CWL | brick 10.9, mansard top 14.5 | 3 storeys + mansard |
| 994–996 | w29611472 | BOS-MNCV0 | 14.5 | 4 storeys (BPDA 6 m rear ell: not modelled separately) |
| 998 | w407833902 | BOS-MNCV0 | 15.5 | 4 storeys |
| 1002 | w29716534 | BOS-0DHGS-1ERHT-4YSL7 | 10.0 (+12 m chimney) | 3 storeys |
| 1008–1012 | w813966377 | BOS-KMZUJ-AW970-6PZBN | 13.5 (brick to 10.4) | 4 storeys; 4th storey grey panel |

## Facades (spec JSONs in `facades/`; u from the left end seen from outside)
- **980 NW** (9.16 m): dark-red brick, 3 bays × 3 floors of 1.0 m double-hung sashes with stone sills and lintels. Door
  at u 7.0–8.2 with a flat black canopy. The NE side (12.2 m, to the lot) has 3 bays × 3 floors; the SE rear has 2.
- **988 NW** (5.94 m): 4 narrow bays (0.8 m) on floors 2–4. Brownstone ground storey with 2 windows and a door with a
  hood and a stoop. Dark metal cornice at 13.3–13.8.
- **990 NW** (6.8 m): JayCutz Barbershop. The sign is photo-backed: Mapillary 3331556707037098 (crop around x 600–760,
  y 350–420) shows "Jay Cu?s | Barber…". The Booksy listing confirms the name and the address, 990 Tremont St. Black fascia at 2.95–3.65 with the lettering, a barber pole, a storefront with a
  recessed door, and a residential door on the right. 3 bays × 2 brick floors, a bracketed cornice at 10.4, and a slate
  mansard to 14.5 with 2 white dormers.
- **994–996 NW** (5.72 m): 3 bays × 3 upper floors with segmental (tall) lintels. The dark storefront runs between a
  glazed door on the left and a red door on the right. Cornice at 13.95–14.5.
- **998 NW** (7.52 m): brighter brick #9a4a36, 3 bays × 3 upper floors. Arched-doorway entrance on the left with a
  stone head and step, plus 2 ground windows. Cornice at 14.9–15.5. Chimneys.
- **1002 NW (Tremont, 8.06 m) + NE (lot, 9.5 m)**: Ba Kala'O Kitchenette. A black shed awning with white script
  lettering wraps the NE corner. A roll shutter sits at the corner, and the poster windows (food photos) sit on both
  faces. A white residential door is at u 5.6–6.7 with a stone head. 3 bays × 2 upper floors on each face; dark metal
  cornice at 9.55–10.
- **1008–1012 NW (Tremont, 21.82 m)**: brick wings with 3 bays (left) and 2 bays (right) on floors 2–3, and a grey
  fibre-cement panel centre bay from 3.9 m with 2 groups of 3 casements per floor (floors 2–4). Grey-panel 4th storey
  all round above the stone coping at 10.4. Ground floor has 3 black awnings: "JF BARBERSHOP" (left), "JF BARBERSHOP |
  WH WHITTIER HEALTH PHARMACY" (centre, 6 gooseneck lamps above), and an unlettered one (right). White storefront
  frames.
- **1008 E (parking, 14.6 m + curved end) / SW (Roxse Dr, 23.6 m)**: 5 and 7 bays of punched black-frame windows on
  every floor, a grey 4th storey, and a side door. The curve is approximated by the 3 OSM chords.
- Rooftops: membrane roofs. There are small mechanical units on 1008 (from the aerial), bulkheads and hatches on
  994/998, and chimneys on 990/998/1002.

## Colours (sampled; the row faces NW and is in shadow, so its values are lifted to match the sunlit 1008 brick)
brick #a9573f (one plain material for the whole row and 1002/1008; no texture, per the 2026-12-19 scope change) · stone #b9a58a · panel #bdbbb6 · slate/metal #3b3a3d · awnings #161515 ·
trim #e6e3db · roof #6f6e6b

## Not verified / deviations
- The rear (SE) faces of the row are only partly visible from public paths, so their windows are generic.
- The shop name on the right-hand 1008 awning is unreadable, so that awning has no lettering.
- 988's 4 bays fit OSM's 5.94 m front. In the photos it reads slightly wider, which suggests the OSM split between
  980 and 988 is about 1 m off.

## Sources
Mapillary (CC-BY-SA 4.0), all from 2026-11 except as noted: 1134824262767075, 4135182490109521, 3331556707037098,
1173020458627654, 2195460685181952, 1008171859029596, 1820394755851266, 1438586071283278, 1651290859703658,
1113157368195611, 1655996292591081, 1623090203195365, 1869742300816141, 974568813357115, 1814661806509593,
1861418928186180, 1008784495621837, 2652320628519264, 1910779783304253. BPDA 3D massing + 2023 ortho (PDDL).
Esri aerial: reference only (not committed). Booksy listing (shop name only).

![bpda](bpda.png)
![aerial](aerial_block.jpg)
