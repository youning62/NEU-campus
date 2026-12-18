# tremont-west-1013-1055 — Tremont St 1013–1055, west side (shop block + building fronts)

Module: `src/world/shopblocks/tremont-west-1013-1055.js` (+ `_tremont-west-1013-1055/data.js` facade data,
`atlas.js` sign/storefront atlas). Per-front facade JSONs: `facades/*.json` (dumped from data.js).

## Sources
- Mapillary panoramas 2026-11-23 (frontal, about 15 m from each front) and 2026-11-04 (sidewalk obliques, 8–10 m, used for
  sign close-ups). The ids are in `meta.sources`, `mapillary/mapillary.json` (merged) and `mapillary/mapillary_<osm>.json`. 2017 perspective
  photos were used only as a cross-check. CC-BY-SA 4.0, Mapillary contributors.
- BPDA massing (bpda_info.py per OSM id): see the table. Aerial: `aerial_block.jpg` (BPDA 2023 ortho) shows dark flat roofs with
  hatches and chimneys.
- Colours: the 360 rigs clip sunlit walls (samples read #fefeb6 for the yellow brick and #f3a273 for the red brick). Values were
  exposure-corrected by eye against shaded areas.

## Block order (SW to NE). Fronts face SE onto Tremont St (az ≈ 126°)
| # | OSM | len m | BPDA roof | storeys | front | ground storey (Nov 2026) |
|---|---|---|---|---|---|---|
| 1053–55 | w405512753 | 7.5 | 16.0 (rear 14.5) | 5 | yellow brick #e4d391, tan oriel (u 1.1–3.9) on the corner side, 2 window cols | blue/white projecting kiosk, **PEÑA'S MARKET** board (red/blue on white; text not legible, follows OSM), green arched door. Side on Cunard St (24 m) has punched windows |
| 1049–51 | w405512915 | 6.7 | 16.5 | 5 | yellow, 2 cols + tan oriel (u 3.4–6.5) | green arched door, **fafa HOOKAH SERVICES** (blue band, white oval "fafa", red outlined letters), white frames, red base |
| 1045–47 | w405513126 | 7.2 | 16.5 | 5 | mirror of 1049: oriel u 0.2–3.3 + 2 cols | **T&J NAIL DESIGN OF CALIFORNIA** (white serif on dark green), black frames, "T&J NAILS" window vinyl, green arched door |
| 1041–43 | w405513075 | 7.7 | 15.0 | 4 | red brick #a85b45, 1 col + white oriel (u 3.2–7.55), white cornice | green door, **Bangkok Pinto / Thai Food** brown awning, light-green frames, "THAI FOOD" vinyl. The shutter was down on 11-23 and open on 11-04, so it is modelled open |
| 1035–39 | w29616760 | 14.5 | 17.0 (bays 18.5–19.7) | 5 | red brick, 3 cols with limestone quoined surrounds, green oriels at both ends, dark green cornice | SW unit: no sign, black steel pergola frame, white blank band. Green residential door with transom. NE corner: **Tandoori Tales** (black box awning wrapping 3.2 m onto Coventry St, cyan panels, OPEN neon), where OSM has Ali's Roti |
| Coventry St | | | | | | |
| 1031–33 | w405512643 | 4.9 | 13.5 | 4 | red, narrow col + cream oriel | grey graffiti roll-down shutter (closed, unsigned; OSM Sun rise Chinese Food), wooden door |
| 1029 | w405512787 | 5.5 | 11.0 | 3 | blue-grey oriel #7894a6 | recessed dark entrance, **INK SOURCE** (black on white board), white blinds |
| 1027 | w405512818 | 5.0 | 11.0 | 3 | grey-green oriel #73806b | **BLOOM THEORY** (gold on black), boutique window, wood door |
| 1023–25 | w405512802 | 6.3 | 14.0 | 4 | 2 cols with black fire escape + grey-green oriel | dark green painted front with iron grilles, door |
| 1021 | w29619170 | 6.4 | 14.0 | 4 | pale yellow brick, decorative panels, grey oriel | black front, white-framed windows, 2 doors |
| 1017 / 1013–15 / 4 Burke | w405513101, w405512908, w405512702 | 15.4 | 9.5–10.0 | 3 | one uniform red-brick front, 6 cols with dark green shutters, white lintels, brown cornice, 2 small iron balconies | white-painted section with 2 windows, red door, 2 small windows, red grille gate, black door, 2 large dark windows |

Floor heights: ground storey 3.3–4.1 m. Upper storeys = (roof − cornice − ground) / n, which gives 2.9–3.2 m.
Upper windows: sill 0.75 m, height ≤ 1.75 m, 2-over-2 sashes, recess 0.14 m. Oriels: 3-sided, depth 0.75–0.8 m, floors 2–top,
corbel block below, cornice-coloured cap.

## POIs
Claimed: all 8 brief POIs. Drawn with labels: Peña's Market, fafa Hookah Services (new), T&J Nail Design of California,
Bangkok Pinto, Tandoori Tales (new, in Ali's Roti's place), Ink Source (new), Bloom Theory (new).
No longer present in the 2026 imagery, so claimed but not drawn: Elegance Salon, iWorld Accessories, Streets Boutique,
Sun rise Chinese Food (its unit at 1031 is shuttered).

## Not expressible in the spec schema / simplifications
- Oriel pressed-metal ornament (garlands, panels) is reduced to floor bands and recessed panels.
- Rear courtyard walls use a regular punched-window grid. They are not visible in any street-level photo.
- Rear roof steps (BPDA 10.5 m rear wings of 1023/1027, 14.5 m rear of 1053) are not modelled: each footprint uses its front height.
- Back ells, rear fire escapes and rooftop clutter are approximate: one hatch and one chimney per footprint, from the aerial.
