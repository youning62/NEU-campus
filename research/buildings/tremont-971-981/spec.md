# Tremont St 971–981 (shop block + fronts) — spec

OSM: r15643915 (971), r15643914 (973), r15643913 (975), r15643912 (977), r15643911 (979), r15643910 (981), all `est` 12 m.
One continuous late-19th-c. commercial row on the NW side of Tremont St between Davenport St (NE) and Benton St (SW),
opposite Hammond St / Frederick Douglass Square. Front 43.62 m (az 140.5°), depth 18.5–19 m at the ends, two rear light wells.

## Massing (BPDA BOS-N7CFN-TFZZF-J5TNC, LOD 1.5, one model over all six ids)
- main roof 14.0 m (514 m²), front strip 14.5 m (68 m² ≈ cornice zone), some rear parts 13.5 m, headhouse 16.1 m
  at block-frame s 18.8–23.6, d −7.0…−4.3 (on 977/975).
- Modelled: roof 14.0, cornice top 14.5, side/rear parapet 14.3 (+0.08 coping), headhouse 16.1. Within ±0.5 m.

## Block frame (Blender script and JS share it)
Origin (398.7, 284.2) = 981 front corner at Benton St; s = (0.7725, −0.6350) along Tremont toward Davenport;
d = (0.6350, 0.7725) outward to Tremont. Footprint = union of the 6 OSM outlines (see `POLY` in the module).

## Front (Tremont St) — `facades/front-tremont.json`
- 4 storeys: storefront zone 0–4.4 m, 3 upper floors × 3.05 m (4.4 / 7.45 / 10.5), brick field to 13.55, cornice 13.55–14.5.
- 24 window bays: 4 per party section (sections at s = 0, 8.17, 14.78, 21.38, 28.21, 35.6, 43.62), counted on
  Mapillary 4676428982615861 (2026-11-23) and 1475627984531800. Windows 0.95 × 1.75 m, 1/1 sash, white frames,
  sill +0.75, recess 0.14; cream stone sills and "eyebrow" lintels with raised centre; cream alternating quoins at both corners.
- Brick: orange-red common brick, sampled #b8735a (shade) … #dd996e (sunlit, overexposed pano) → #b4684b texture base.
  Cream trim #e0d8c0. Cornice: dark brown metal #4c3627, modillions every 0.55 m, scroll brackets on each party line.
- Storefront zone: continuous dark-green (#2f4a40, sampled #334641 shade) wood fascia 3.3–4.3 m with cap moulding,
  green pilasters, white-framed glazing on 0.55 m bulkheads, transom grid above 2.6 m, white gooseneck lamps (12).
  Cream belt course just above the fascia cap.

### Shops (SW → NE), as photographed 2026-11
| s (m) | unit | what | OSM |
|---|---|---|---|
| 0.5–7.55 | 981 | **Subway**: corner glass door, 3-pane glazing with menu posters, SUBWAY fascia letters (also on Benton St) | Subway ✔ |
| 8.3–10.85 | 979 | two white residential doors (upper-floor entries) | – |
| 11.3–14.45 | 979/977 | small shopfront + glass door, no sign | – |
| 15.3–20.95 | 977 | vacant, papered windows, small red oval plaque on the fascia | – |
| 21.75–28.0 | 975 | shopfront (glazing / door / glazing), no sign | – |
| 28.55–32.7 | 973 | shop with red/white window posters, white fascia board (lettering not legible) | – |
| 33.25–36.45 | 973/971 | two white residential doors | – |
| 37.0–43.05 + 3.9 m on Davenport | 971 | **liquor & convenience store**: "LIQUORS / CONVENIENCE" boards on both streets, poster windows, corner door | Quick Pick (name kept) |

- Papa John's (OSM, at the 971 corner): present in 2017-10 Mapillary (1646943258826754, 4420644941298658), gone by
  2026-11 (liquor store) → **closed**, claimed so the legacy POI disappears.
- Quick Pick (OSM convenience, point on the 971/973 line): the corner store's upper sign line is not legible; it is a
  liquors & convenience store, so the Quick Pick label is placed on it ("Quick Pick Liquors & Convenience").

## Benton St side (981) — `facades/side-benton.json`
19.02 m. 7 windows per upper floor, quoins at the front corner, cornice wraps. Ground: Subway glazing wraps 4.9 m
from the corner (SUBWAY letters on the fascia), then a red-painted ground-floor wall (#c23a2e), rear brick with a service door.

## Davenport St side (971) — `facades/side-davenport.json`
18.5 m. 7 windows per upper floor, quoins at the front corner, cornice wraps. Ground: liquor glazing 3.9 m with a
LIQUORS board, red-painted wall 4–13.6 m, dark-green panels and a service door at the rear.

## Rear / light wells — `facades/rear.json`
Not visible from public ways (Davenport Commons parking/courtyard). Plain brick, punched windows ~2.6 m pitch,
rear service door + small ground windows, 0.3 m parapet with cream coping.

## Roof
Flat membrane at 14.0, brick headhouse 16.1 (BPDA), 4 HVAC condensers, 4 party-wall chimneys, vent stacks, 2 hatches
(aerial too coarse to place exactly; positions approximate).

## Not modelled / unverified
- Exact sign text of the 973 shop and the corner store's top line (illegible at Mapillary resolution).
- Fire escapes / rear details (no imagery). Window AC units (seasonal).
- Frederick Douglass memorial: OSM artwork at ≈(451, 290) is across Tremont St (Frederick Douglass Square, SE side),
  not on this block face → left to the streetscape/plaza owner.

## Sources
Mapillary (CC-BY-SA 4.0): 4676428982615861, 1968256837465269, 880253375864870, 1948373422810822, 3331556707037098,
181088273872473 (mapillary/), 1475627984531800, 1476653031267157, 4420644941298658, 958742946967560, 1646943258826754,
2612588629245285 (m971/), 1123518586991007, 3761757227308127, 217563749738047, 2222067578741054, 794626344507228,
272461497954788 (m975/), 1444760137288643, 547334102926082, 302621528132612 (m977/).
BPDA 3D model BOS-N7CFN-TFZZF-J5TNC and 2023 ortho (PDDL). Esri aerial viewed for reference only (not used/embedded).
