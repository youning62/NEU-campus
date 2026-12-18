# West Village G — spec (slug `west-village-g`, OSM w87905237 "West Villlage G", 450 Parker St)

Module: `src/world/b/westvillage/west-village-g.js`. Specs: `facade-ne-end.json`, `facade-se.json`, `facade-west-knee.json`, `facade-typical.json`.

## Massing
- Footprint: OSM w87905237 (27 vertices, 2108 m²). It is a curved slab: a saw-toothed outer arc (7 segments of about 14.5 m, with 1.5–3.9 m jogs, facing NW toward WV H) wraps a concave inner face on the SE courtyard (pitch). There is a short NE end on the plaza and a SW wing toward the WV A side.
- BPDA: BOS-UXBLK-5UXPR-OPEIY (photogrammetric, roof 21.3–21.9, max 22.4) and BOS-VSTO1-6G61Y-ARONN (CyberCity LOD1.5, roof 23.6–24.1, small box 26.2 at (-231.5, 200.4)). The two models disagree by about 2.3 m.
- Storey count from the refs (NE corner, f13_1/f13_2; west knee, f5_0/f7_0): **6 storeys**. The ground storey is tall (about 1.55× an upper floor), then 5 upper floors. With ground 4.8 + 5 × 3.1 = 20.3, plus a parapet to 21.45 and a dark cap to 21.7, this fits the photogrammetric 21.5–21.8 m, the same scheme as WV B.
- I used 21.7 m and **no mansard**. The Esri and BPDA ortho show a flat dark membrane roof with a light rim, and the NE-corner photos show only a thin dark metal cap. The CyberCity 24 m is not supported by the photos.
- Roof:
  - Penthouse box at (-231.5, 200.4): a 4.6 m mech base to 23.9, with a 2.8 m core to 26.2 (BPDA).
  - Three white L-shaped duct runs (Esri).
  - Small vents.

## Materials (sampled; house style)
- Wall: uniform salmon cast stone `#cf987c`, in 0.6 m courses with fine joints and a faint two-tone half-course.
  - Overcast ref f13_1 samples #a98879 (under-exposed).
  - House style: #c48d72 in shade, #d49c7c in sun.
- Coping `#d9cfc2`, thin dark metal cap `#4e4a47`, roof `#3f3f3e`.
- Windows: white frames `#eceae4`, pale grey glass `#7f939e`. The glass reads light and reflective in every ref. Windows are atlas cells, so the facadeKit glass day-emissive does not apply.
- Bay-group panel: light grey `#c9c8c2`.

## Facades
| face | OSM a → b | len | what | refs |
|---|---|---|---|---|
| NE end (f14) | (-170.4,139.2)→(-188.8,130.5) | 20.4 | 7 columns of single tall windows (1.2 × 2.0); tall ground windows | 368772954575007, 291248599329170, 1832181398092160 |
| SE (f13) | (-205.3,157.0)→(-170.4,139.2) | 39.2 | See the list below the table. | 368772954575007, 291248599329170, 1886375322711447 |
| courtyard f9–f12, notch | — | 10–24 | Typical rhythm; seen only through trees. | 1886375322711447 |
| west knee f5/f6 | (-243.8,175.5)→(-247.5,190.1)→(-248.6,203.9) | 15 + 14 | See the list below the table. | 1225231756695550, 822609627614183, 2347289006055911 |
| SW end f7, f8 | | 35 / 18 | Typical rhythm. Only oblique, distant views. | 2347289006055911 |
| outer NW arc f0–f4 | | 7 × 14.5 | Typical rhythm. **No public view** (behind WV H from Huntington). Esri only. | — |

SE face (f13) details:
- Bays alternate wide 1.5 m (2-light) and narrow 0.8 m on a 2.9 m rhythm.
- A wide window column sits at the NE corner.
- A light-grey 2-window bay group spans 6–9.8 m from the corner, on floors 2–5.
- Entrance bay: double-door storefront with a dark canopy and downlights.
- Ground-floor storefront glazing runs along the east half.

West knee (f5/f6) details:
- A ribbon-glazed lounge stack about 10 m wide, centred on the knee. I located it by triangulating bearings from 3 Parker St panoramas.
- It has salmon spandrels with a light sill band per floor.
- The ground storey is glazed, with a canopy band at 4.25–4.7 m.
- The flanks use the typical punched rhythm.

## Open / unverified
- The outer NW arc window pattern is inferred.
- The courtyard faces are mostly hidden by trees.
- Entrance position on the SE face: I used the visible ground glazing and door. The sign text "WEST VILLAGE G" and its font are not legible in any ref.
- Ref f13_1 is a 2017 dash-cam phone photo whose GPS and pitch are off. The compare pose was hand-matched: game camera (-141, 1.5, 142), yaw 75, pitch 0, vfov 51, centre-cropped to 4:3.
