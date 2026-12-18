# ISEC Pedestrian Bridge — spec (round 2)

Module: `src/world/b/columbus/isec-bridge.js`. No OSM building / no BPDA model: plan from the OSM footway
`ISEC Pedestrian Bridge` (+ unnamed spur, steps, loop footway), checked against BPDA 2023 ortho (`aerial.jpg`) and
Esri (`aerial_esri.jpg`, reference only). Elevation/details from Commons photos in `refs/` (see `refs/refs.json`).

## Key finding vs. the brief
The brief said "white steel, glass/metal-mesh guard rails". All references (2019–2025) show **weathering steel
(Cor-Ten)** throughout: rust box-girder fascia and soffit, tall canted rust fins, perforated rust screens. Only the
handrails (stainless) and the loop-ramp railings (galvanised pipe) are grey. Opened May 2019 (not 2023).

## Plan (game coords, m)
| part | geometry |
|---|---|
| north grand stair | OSM steps foot (64.8,175.5) → head (66.9,184.8): 9.5 m run, 22 risers × 0.164, tread 0.43, width 6.2, granite grey |
| north landing | (66.9,184.8) → (69.1,193.3), flat at y = 3.6 (bike parking under it; photo "Bike Parking under ISEC Bridge") |
| span | OSM line (nudged ≤0.5 m west along Snell Library), deck 5.0 m out-to-out, ≈ 4.0 m clear between fins |
| south landing | OSM corner (122,250.1) filleted R 6.5 m (aerial shows a smooth inner curve), outer side open to an apron stair |
| walkway to ISEC | OSM line along the south cut wall around ISEC's drum, ends 3 m short of ISEC's west entrance notch (162.2,220.5) |
| spur + loop ramp | OSM spur (140.2,226.2)→(143.1,230.5) + loop footway down to (130.8,255.3); 3.0 m wide, galvanised railings (Mapillary 1513821307467006) |
| apron stair | from the outer edge of the south landing toward (130.8,255.3) (not visible in any reference — inferred, see open issues) |

## Heights
- deck 3.6 (north landing) → 2.85 at the game's south corridor wall (wall colliders reach y = 3.0; NEC catenary
  wires at −0.3/+0.9; girder bottom ≥ 1.9) → uniform ≈ 4.5 % ramp to 0.15 at ISEC (ISEC ground floor y = 0).
- girder depth 0.95 below deck top (photo "Viewed from Below": fascia ≈ 1 m); where the girder bottom would be
  < 0.9 m above grade the fascia runs down to the ground (solid retaining edge along the low walkway).
- piers: rust-steel blade piers 0.7 × 3.4 m outside the cut only (none in the cut — none visible in photo 06/10).

## Parapets (per side)
| run | element | dims | colour |
|---|---|---|---|
| north landing + span (s ≈ 8 → south cut wall + 1.5 m) | canted fins | 1.0 w × 2.75 h (±0.12 undulating) × 0.03, pitch 0.86 m, cant ±22°, lean 2° | Cor-Ten #7a3d1c (sampled #6d3617 shade / #733918 sun) |
| same | perforated "barcode" screen behind fins | deck+0.22 → +1.05 | rust, holes glow warm at night |
| same | clear polycarbonate behind fins | deck+1.05 → +2.6, rust top channel | `glassRail` |
| landing + walkway | low canted panels | 1.5 w × 1.25 h, pitch 1.47 m, cant 6–10° | Cor-Ten |
| all | rust curb channel | 0.5 w × 0.22 h, LED strip under lip | LED warm (night) |
| grand stair | west side perforated screen 1.1 m + rust cap; stainless handrails both sides + centre | | |
| loop ramp | galvanised posts every 1.6 m, top rail 1.07, mid rail 0.55 | | `aluminum` |

Deck: light concrete #b3b3ae with 1.5 m saw-cut joints (sampled #a2a39f sunlit, photo 01).

## Night
Fins up-lit from the curb (emissive gradient map, warm), perforations glow (photos "Viewed from Below",
"Bike Parking under ISEC Bridge"), LED strip at the parapet foot (photo "ISEC Pedestrian Bridge 04/05").

## Not expressible in the facade-spec schema
Everything (swept, sloped, curved parapets): modelled directly with swept strips/bands and instanced-style
merged panels in the module; `facades/parapets.json` records the parapet parameters.

## Round-2 review fixes (region lead)
- Deck: mid-grey concrete pavers #8e9193 (0.6 × 0.3 m running bond, subtle joints) + 0.4 m light/dark dotted
  decorative strip inside each curb (texture spans the full deck width).
- Cor-Ten: brown-rust base #7a3f22, 512² canvas with mottling, dark run-off streaks and speckle.
- Parapets (west wall, east north-part panels, low landing/walkway panels) are warped plates: ruled surfaces
  between a base line and a top line leaning 12° outward, top height sweeping sinusoidally along the span,
  alternate plates 4 cm proud with overlap (vertical seams). East fins over the NEC tracks stay canted one way
  (sawtooth reads one-directional in "ISEC Bridge 01/02"), leaning outward.
- Grand stair: 2 × 11 granite risers with a 1.6 m granite landing, solid granite cheek walls to grade, Cor-Ten
  perforated parapets both sides with rust cap, stainless side + centre handrails.
- Columbus side: the Mapillary 1513821307467006 railing ramp is the EXP–ISEC walk (OSM (130.8,255.3)→(175.3,317.5)),
  not the loop. Rebuilt: raised paved node at (130.8,255.3) y = 1.0 where loop ramp + apron stair arrive, then a
  3 m railed ramp ~34 m down to grade toward Columbus Ave. Legacy loop + EXP–ISEC footways hidden (last/near2).
- Walkway now runs into ISEC's west entrance at OSM node (162.2,220.5).
- Round-2b: dotted strip toned to #6f7275 on #a9abad; private granite (#9c9a95, 0.6 × 0.3 m joints) for stairs,
  cheek walls, ramp edges; granite seat-wall planting beds both sides of the stair foot; stainless edge railing
  around the raised node (open at loop ramp, apron stair, Columbus ramp). LED strips now drawn with the fin material
  (v = 0 of its up-glow map) to free a draw call for the planting (still 8 keys).
