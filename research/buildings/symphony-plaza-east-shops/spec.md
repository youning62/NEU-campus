# symphony-plaza-east-shops — storefront overlays on Symphony Plaza East + 234–238 Huntington

Host: `symphony-plaza-east` (accepted, not edited). Geometry: `assets/blender/shopblocks/symphony-plaza-east-shops.blend`
(rebuilt headless by `.agent/symphony-plaza-east-shops/build_blend.py`, atlas from `gen_atlas.py`) →
`assets/glb/shopblocks/symphony-plaza-east-shops.glb`. JS module `src/world/shopblocks/symphony-plaza-east-shops.js`
owns claimsPois, labels and colliders only.

## Frames (host's; u along facade, w outward from the wall face, y above grade)
- Wing front (234–238 Huntington): (410.7,-366.2) → (398.0,-352.0), L 19.05, 5 bays × 3.81. Host glass plane w −0.35,
  shells y 0.15–3.6; transom face w 0; ground cornice band 4.75–5.2; centre door entablature frieze y 3.25–3.6, front w 0.42.
- Tower Mass Ave NW slab: (391.0,-325.8) → (406.9,-311.0); terrace y 0.75; shells 2.0–7.6, 8.2–12.8, 13.5–20.1;
  glass w −0.3, fascia 3.6–3.8.
- All overlay parts lie within w −0.35 … +0.63, except the two awnings (1.00 m, east-lead polish).

## Storefronts (refs 2020-01-22, 2023-03-24 pano close-ups; 2026-11 far-side panos)
| Shop | Where | What is modelled |
|---|---|---|
| Virtuosity (musical instruments) | wing NE shell u 0.55–7.32 | teal (#0e8c96, sampled #0b8993/#0d8591, sunlit #059ca9) traditional awning u 0.45–7.42: slope top y 4.60 → front y 3.58 at w 1.00, 0.28 valance, side flaps, tube frame + 6 rafters (Array). Slope lettering: white "V" logo, "VIRTUOSITY" serif caps, "MUSICAL INSTRUMENTS" small caps. Tan frames (#a88a6e), bulkhead panels, double glass door u 2.75–4.5, poster + paper notices. |
| Rayburn Music | wing SW shell u 11.73–18.5 | same awning profile, lettering "Rayburn Music" white bold serif with pale worn band and small red emblem at the left end. Pilasters with plinths flanking a recessed-look door u 14.32–15.58, two display windows on 0.82 m bulkheads, round sticker, white notice on the end pier. |
| TECHCTR@BOSTON | centre door (u 9.53) | the building's office name, incised letters "TECHCTR @ BOSTON" in the frieze over the pedimented door (2020 ref 2020666108073270). Labelled as the upper-floor office entrance. |
| (unidentified) | tower Mass Ave NW slab, shell 2 | white sign board over the door (lettering illegible in every ref, drawn as soft dark bars, no invented name), dark-framed glass door, lit OPEN sign (2026-11-04). Not labelled. |
| (for-lease board) | wing bay-4 floor-2 window | "FOR LEASE / SUITES AVAILABLE / 617-450-3401" board inside the window (2020 + 2023 refs). |
| street furniture | wing sidewalk | blue USPS collection box at Rayburn's left window, grey box at the NE door-bay pier (both in 2020 + 2023 refs). |

## OSM POIs that are closed / not on the street
- **Lucy Ethiopian Cafe, Campus Tan, Galleria Cleaners, Red Mango**: OSM positions lie in the low corner building at
  Mass Ave/Huntington (legacy OSM w181035479, between the tower's NW end and Huntington). That building is demolished:
  2026-11 panos (4553139808268522, 1714276183678594, 2041776246539105) show a Suffolk / J. Derenzo excavation site with
  hoarding. Its red brick wall is still visible next to the tower in 2023-03-24. → no storefronts, no labels (host already
  removes w181035479). The tower's NW-end shells are hidden behind hoarding in 2026 → left as host glass.
- **UndergroundHipHop.com**: no sign or storefront in any ref (2020/2023/2026) → no label.

## Deviations / uncertain
- 2026-11-22/23 panos (2436948693377602, 1489164146431618, 1427819426003926; ~32 m away across Huntington) show the
  wing ground floor behind scaffolding, with **no teal awnings**, a white banner over the NE shell and a dark navy sign with a
  white emblem over the SW shell. Per the east lead the 2023 state (teal Virtuosity + Rayburn awnings) is modelled;
  the scaffolding is temporary. Tenant change not verifiable at that resolution.
- Awning projection 1.00 m (east-lead polish, matches the real awnings; was 0.60 m).
- Tower shell-2 tenant name illegible (white board, dark letters). 2023 night ref shows a red-lit interior.
- Lettering typefaces approximated with Liberation Serif.

## Budget
GLB 2 materials (`spes_atlas`, `lampSpesOpen`) = 2 draw calls; ~1.8k tris (GLB 130 kB); one 2048×1024 sign/paint atlas packed in the .blend.

## Sources
Mapillary (CC-BY-SA 4.0): 657893686529594, 3713516372217494, 371798168537000, 370533988646371, 802204701674997,
229426118956415, 2020666108073270 (2020), 2436948693377602, 1489164146431618, 1427819426003926, 4553139808268522,
4138135499823184, 1714276183678594, 2041776246539105, 701738935352134, 1866204231220899, 851949423085691,
2368594570580014, 722593592534515. No Google, Esri or Northeastern Global News imagery used.
