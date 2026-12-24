# West Village H — spec (440 Huntington Ave, Huntington x Parker)

**Important finding:** the references (Mapillary 2024-2026) show a **blue-green glass + white precast tower** with a
3-storey glass/fin low wing on Parker St — not the buff cast stone of WV A-G and no "Northeastern University"
lettering was found in any image (no building-name signage modelled).

## Massing (BPDA BOS-49V8I-Y1CI3-3U42Z, mis-named "West Campus Residence Halls B and C")
| part | OSM | height |
|---|---|---|
| glass blade along Huntington (32.4 x 4.7 m) | w1008206602 | 0-67.5 m (crown screen 62-67.5) |
| white precast body | w1008206603 | roof deck 62.0, mech screen wall to 67.4; glass connector strip (4.4 m) between blade and body |
| low wing on Parker + podium strip along body SE | w1008206604 | 14.3 m (BPDA 14.0-14.5), clerestory/skylight 16.5 m |
Rooftop mech blocks from BPDA (tops 63.2/64.6/65.6/65.7/66.0/67.4 m), placed in body axes.

## Floors (rectified Huntington facade, Mapillary 1442449674624979, nudge -3.3,1.7)
Floor lines 5.6 / 10.1 / 14.3 / 18.6 m, then 13 x 3.338 m to 62.0 -> 17 storeys.

## Facades
- **f1 Huntington (NW, 32.4 m)**: full glass curtain wall, 20 modules x 1.62 m; podium floors 1-4 lounge glazing with
  guard-rail bars; residential floors with light spandrel band 0.75 m (#8fa6ac); glass #6a8c8e, frames #aeb5b8.
- **blade ends (E/W 4.7 m) + returns**: same curtain wall; crown glass to 67.5 m.
- **f0 NE (20.3 m)**: white precast #d5d7d4, 5 regular window columns (bay 3.14) on u 0-15.7; glass connector u 15.7-20.3;
  main lobby entrance at its base: glass recessed 1.2 m under a white portal frame, double doors, soffit downlights.
- **body SE (25.9 m) / SW (17.6 m)** above 14.3 m: punched windows 1.35 x 1.8 m, 1 mullion, staggered per floor
  (offsets 0/+0.9/-0.7 m; SW 0.4/-0.5/0.8), 8 resp. 6 bays; plain screen wall 62-67.4.
- **f2 low wing N end (9.9 m)**: white precast, 3 floors (4.7/4.6/5.0) x 3 punched windows 1.6 m with v+h mullion.
- **f3 Parker (46.3 m) + W 8 m of S end**: storefront glass 0-5.0 m recessed 0.8 m (module 1.55, transom 3.4);
  soffit band 5.0-5.7; upper glass 5.7-13.9 (2 floors) with light fritted-glass fins every 0.775 m, 0.5 m deep, angled 20 deg;
  coping 13.9-14.45.
- **f4 S end E part (7.8 m) + returns**: grey metal panels #a9aeb0 with tall glass slot and service door.
- **f5/f6 courtyard faces**: no public imagery -> grey panels, glass ground floor, 3.1 m punched windows (UNVERIFIED).

## Facade campaign (2026-12-23): Blender geometry
Source: `facades.py` (headless, re-runnable, wipes and rebuilds `assets/blender/westvillage/west-village-h.blend`;
kit `../west-village-g/wvkit.py`). GLB `assets/glb/westvillage/west-village-h.glb` (0.32 MB). The JS module keeps
meta, replaces, colliders and the label; its meshes are only the `?noglb` fallback.

### What is modelled (all dimensions from the sections above)
- **Blade curtain walls:**
  - Real mullions every 1.62 m, 0.075 × 0.12 m, proud of the glass, with transoms.
  - Residential floors 18.6–62 have a light spandrel panel per floor (floor line −0.1 to +0.65) and a light floor
    band 0.24 m high, 0.1 m proud.
  - Huntington base: the ground storey is set back 0.3 m under a dark soffit. Lounges at 5.6–14.3 project 0.6 m, with
    a slab-edge band at 10.1, guard rails at 6.6 and 11.1, glass end returns, and a fascia 14.3–14.65 projecting
    0.95 m.
  - Crown screen 62–67.5 with a cap.
- **Body precast (#d5d7d4):** every window is a hole with 0.18 m reveals, a frame, a centre mullion, and a transom on
  the podium floors.
  - NE face: 5 columns × 17 floors; podium windows 1.5 m wide, typical 1.35 × 1.8.
  - SE face: 8 bays, staggered 0 / +0.9 / −0.7 m by floor. SW face: 6 bays, staggered 0.4 / −0.5 / 0.8.
  - Screen wall to 67.4 with a coping and inner faces. Inner north screen wall.
  - 6 BPDA mech blocks.
- **Glass connector + entrance:**
  - The lounge stack curtain wall has 1.55 m modules.
  - Lobby glass is recessed 1.2 m behind a white pier, corner column and portal lintel (4.9–5.6 m).
  - Three door stiles, a push bar, and two soffit downlights.
- **Low wing:**
  - North end: white precast, 3 × 3 recessed windows with v + h mullions.
  - Parker St and the west 8 m of the south end: storefront set back 0.8 m (transom 3.4); dark soffit band 5.0–5.7
    with a slatted underside; glazing 5.7–13.9 with transoms; 68 fritted-glass fins (0.5 m deep, every 0.775 m,
    angled 20°); metal coping.
  - South end east: grey metal panels with a tall glazed slot (5 transoms) and a recessed service door.
  - Courtyard faces: grey panels with a glazed ground floor and 2.4 m punched windows (UNVERIFIED).
  - Clerestory: 28 × 6.5 m, glazed sides, 16.5 m.
  - North roof yard: 9 condensers and a louvred screen, plus 3 further units.

Materials (11 = draw calls):
- glass_teal, glassLit_teal, glass_spandrel_light, glass_fin_frit_light;
- metal_frame_clear_anodised, precast_white, metal_panel_grey, metal_soffit_dark;
- roof_membrane, metal_mech_grey, lamp_downlight.

### Budget (pose (-262, 1.7, 75), yaw 200)
| | draw calls | tris |
|---|---|---|
| before (JS kit) | 10 | 20.5k |
| after r1 (GLB, full detail everywhere) | 11 | 23.3k |
| after r2 (GLB, detail by height) | 11 | 19.5k (limit 80k, large building) |

Detail by height (lead update, 2026-12-23), punched windows via `wvkit.Mesh.window`:
- **Zone A:** 57 windows. Full detail.
- **Zone B:** 28 windows. Frame and mullion.
- **Zone C:** 266 windows. Inset panel with a flat frame.

The curtain walls keep only their main mullions, transoms and floor bands (cheap extrusions). The walkable Huntington
base, lobby portal and Parker St storefront and soffit keep full detail.

### Compares (`compare/`, Mapillary CC-BY-SA 4.0, stored pano pose, vfov 70, 13:00)
- `compare-h-huntington-1442449674624979.png`: blade on Huntington; pose (-262.66, 2.3, 78.01), yaw 201.6, pitch 18.1.
- `compare-h-ne-1870880023922568.png`: NE body + glass connector + entrance; pose (-219.22, 2.3, 83.98), yaw 158.8,
  pitch 17.4.
- `compare-h-parker-1578864037334815.png`: Parker St low wing; pose (-283.09, 2.3, 147.86), yaw 258.8, pitch 20.3.
- `compare-h-wing-north-1473138194770294.png`: low-wing north end + blade west end; pose (-271.24, 2.3, 107.85),
  yaw 205.0, pitch 9.6.
The pano GPS is several metres off (the Huntington and NE poses most of all), so the framing shifts. Counts were checked
on the photos.

Element check:
| element | ref | game |
|---|---|---|
| storeys | 4 podium + 13 typical | same |
| blade lounge base projecting, guard rails | yes | yes |
| light floor band per residential floor | yes | yes |
| body NE window columns | 5 | 5 |
| entrance recessed under white portal at the connector base | yes | yes |
| wing north end windows | 3 × 3 | 3 × 3 |
| Parker: recessed storefront / dark soffit band / fins / coping | yes | yes |
| fins | dense, light, angled | 68 at 0.775 m, 20° |

Known difference: the Huntington ground storey shows a patterned frit or screen behind the glass, which is not
modelled. The fins read whiter than the fritted glass in the photos (phase-2 material).

### Facades with NO usable reference (please ask the owner for photos)
- **Courtyard faces f5/f6 and the podium strip SE face:** no public imagery. Grey panels with a glazed ground floor and
  punched windows are assumed.
- **Body SE/SW upper faces:** only distant oblique views; the stagger offsets are from those.
- **Blade E/W ends above the podium:** only oblique views.

## Round 3 (lead review, 2026-12-23): solved compare poses
The old compares were shot at the raw GPS poses (2–6 m off) and are replaced. Landmark files and fits are in `match/`.
| compare | landmarks | solved camera (feet y) | rms |
|---|---|---|---|
| `compare-h-huntington-1442449674624979.png` | blade E/W corners at grade, 5.6, 14.3; wing NW corner at grade and coping | (-268.44, 0.62, 80.22), yaw 204.1, pitch 16.9 | 0.66 % OK |
| `compare-h-ne-1870880023922568.png` | body NE face S corner; entrance pier and corner column at grade and 4.9 | (-224.39, 0.62, 88.99), yaw 162.8, pitch 16.4 | 0.85 % OK |
| `compare-h-wing-north-1473138194770294.png` | wing N end corners, Parker coping far end | (-275.01, 0.62, 108.19), yaw 205.0, pitch 7.1 | 1.9 % CHECK |
| `compare-h-parker-1578864037334815.png` | no corners in frame; see below | (-285.56, 0.62, 147.09), yaw 256, pitch 21.3 | n/a |

- **Wing north end (CHECK):** the white N end reads taller and wider in the photo than the OSM corners give. Its E
  edge is probably the glass connector, not the footprint corner, so the E coping landmark was dropped. This is an open
  question for the owner's photo (request 3).
- **Parker St:** a frontal close-up with no corners in frame. Distance comes from the 1.55 m storefront module (66 px →
  11.3 m) and pitch from the soffit (v 430) and coping (v 75) lines. The along-face position is from the GPS. The
  blend overlays the floor lines and the module.

### Photo requests
`photo-requests.json` with verified game shots in `photo-requests/1-5.png`:
1. low-wing east courtyard face, high
2. podium SE face and tower SE face, high
3. blade W end and wing N end from Parker St, med
4. blade E end, med
5. low-wing S end, med
