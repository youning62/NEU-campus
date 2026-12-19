# Cargill Hall (NU School of Law), spec

OSM `w181027878`, 532 m², on the south side of Huntington Ave at the head of the West Village path.
The BPDA CyberCity model BOS-SNBRF-1BVY7-DTAJY (LOD 1.5) has a max height of 9.45 m, so the OSM estimate of 12 m is wrong.
Geometry is in Blender: `assets/blender/westvillage/cargill-hall.blend`, made by `.agent/cargill-hall/build.py`. The textures are procedural, from `.agent/cargill-hall/textures.py`, and contain no photo pixels.

## References (looked at by eye)
| file (gitignored) | pose | shows |
|---|---|---|
| extra/m2/mapillary/f2_0_1220990140617654 (2026-11 pano) | -228.0,2.3,88.4 yaw 255 | west portal, frontal from the plaza |
| extra/m2/mapillary/f2_2_134981168652048 (2017 persp) | -228.2,1.7,90.4 yaw 295 | portal + NNW slate face along Huntington |
| mapillary/f0_1_1857200421968295 (2026-11 pano) | -210.2,2.3,79.5 yaw 216 | NNW slate face with the painted figure, close |
| mapillary/f0_0_2188710598393675 (2026-11 pano) | -220.0,2.3,61.7 yaw 211 | from the E-line median: whole north side, best alignment |
| extra/m2/mapillary/f0_0_1020732904398264 (2026-11 pano) | -186.9,2.3,67.2 yaw 152 | colourful mural wall on Huntington |
| aerial.jpg (BPDA 2023 ortho), Esri (reference only, .agent) | | octagon with a slate roof, paved terrace to the east |

There are no usable street views of the S/SE faces (from Leon St they are hidden by trees and Kariotis). Those faces get the same plain slate treatment.

## Massing
- **Slate volume:** an octagon on the west part of the footprint, with game-coord vertices (-211.5,89.6) (-204.4,86.0) (-198.5,88.0) (-195.4,95.2) (-197.1,101.4) (-203.3,104.4) (-209.7,101.8) (-213.1,95.7). The east vertices come from BPDA, the west ones from OSM.
  - The walls are vertical, with a 0.5 m granite base course.
  - The roof follows BPDA as a piecewise-planar function of x: 9.4 m at x=-214, 6.4 m at x=-206.5, 6.8 m at x=-200.5 and 4.0 m at x=-195.
  - So the NNW wall top rises from about 6.5 m to 9.0 m toward the portal, which matches f0_1 and f0_0.
  - The roof edge has a thin dark metal coping.
- **Portal block:** on the west face (OCT[7] to OCT[0], 6.3 m), 3.2 m deep and 9.6 m tall, in light grey stone panels 1.5 × 0.75 m.
  - Oculus: diameter 4.0 m, centre at 6.6 m, glazing recessed 0.5 m, with a raised stone ring, a transom bar and two mullions in the lower half.
  - Recessed entrance: 4.0 m wide, 3.6 m high, 1.0 m deep. Glazed doors (4 bays) up to 2.85 m, with a stone transom panel above and a downlight.
- **Terrace podium:** the east part of the OSM footprint. Deck at +1.0 m with light paving and a 1.0 m parapet on the S/E edges.
  - Along Huntington, a mural wall (0.35 m thick) whose top runs from 3.4 m at the Stearns end down to 2.2 m at the west end, with a black picket railing over the lower part.
  - SE head house: 5 × 2.6 m, 4.3 m tall (the BPDA box at the east tip).

## Materials (hex, from photos)
| material | hex |
|---|---|
| slate panels (1.0 × 1.2 m, staggered, strong tone variation) | #625860 |
| granite base | #4a484b |
| portal stone | #8f8983 |
| terrace paving | #b4aea4 |
| dark metal | #2e3033 |
| oculus/door glass | #28323c (`glassLitCargill`, warm at night) |

## Signage and art
- Engraved text on the portal: **SCHOOL OF LAW** above the opening, and **CARGILL HALL** on the transom.
- f2_0 shows "…MAS E CARGILL HAL…". The first letters are hidden by a pole, so only the readable "CARGILL HALL" is modelled.
- The text around the oculus ring is illegible, so the ring is left plain.
- The murals get a stylised impression only: abstract teal/orange/blue swashes with a yellow base on the Huntington wall, and a light-grey silhouette of the jumping figure (alpha decal) on the NNW slate face.

## Open points
- The terrace level is inferred. BPDA does not model it, and the Esri view shows a paved deck with lamps, so +1.0 m is a guess.
- f0_1 shows an arch-like opening on the portal's north return. It is probably the deep oculus seen at a grazing angle, so it is not modelled separately.
- In f0_1 there is a small dark doorway with a teal cap at the east end of the mural wall. It is not modelled because it is unclear whether it is part of the building.
- The OSM footprint leaves a gap of about 2 m to Stearns Center (w181027880). No shared wall is modelled.
