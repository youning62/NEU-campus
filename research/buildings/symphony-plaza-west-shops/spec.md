# symphony-plaza-west-shops — storefronts in the ground storey of Symphony Plaza West (333 Mass Ave)

Shop block (region east). Module: `src/world/shopblocks/symphony-plaza-west-shops.js`. Host building module
`src/world/b/east/symphony-plaza-west.js` (accepted; not edited). Everything here is an overlay on the host's
storefront shells. (The old auto-generated pack in this folder described w181035326 = 250 Huntington, built by
the-lyra. It has no shops on this block face, so it is not dressed.)

## Host geometry used (from the host module / spec.json)
- NW wing Mass Ave face `massNW`: a = (377.0,-276.8) at the lobby notch, b = (361.0,-291.5) at the NW corner, L 21.73,
  outward az 42.6. Terrace floor y 1.40. Storefront glass 0.3 m behind the face, u 0.45–21.28, y 1.40–4.55.
  Dark fascia (#3f362e) at the face line, y 4.55–5.30, d -0.02..0.06. Retaining wall + railing 3.0 m out; entrance stair
  u 2.6–4.8 at d 3.0–5.4 rising toward the lobby.
- NW end `nwEnd` (Huntington side): (361.0,-291.5) → (355.3,-285.3), L 8.4, az 309. Same shell (glass d -0.3, fascia
  4.55–5.30). The jog `nwEndMid` (353.6,-284.1) → (350.0,-280.1) keeps the dark fascia.
- SE wing colonnade `massSE`: glass 2.4 m behind the face, y 1.40–4.60. **No shop signage in any reference** (2023-03
  frontal panos 1087204962185299 / 357574043446952, 2026-11 2220318688867593 shows scaffolding). The bays read as
  building/community offices with blank glass. Nothing is added there. The small black sign with a white icon in bay 1 is a
  street sign on a pole, not a shop.

## Storefronts (u = metres from the lobby end of massNW; all y above street grade)
| # | shop | where | fascia | lettering | glass / extras | lit |
|---|---|---|---|---|---|---|
| 1 | **Ruby Nails** (OSM shop=beauty at 373.2,-276.3 = massNW u≈2.4) | massNW u 0.45–7.45 (one bay, 2 panes + door) | host dark brown kept (no fascia letters visible in 2023 or 2026) | window vinyl "RUBY NAILS" white sans in the transom (assumed: illegible in refs), "NAILS" neon script in the pane | door u≈1.6 with a through-wall AC unit in the transom above it (f8_3 2023, f7_0 2026); red LED border around the panes | 2023 night pano 2229929877216046 shows the bay glowing red with a bright neon sign in the window -> red paintGlow LED strip + red neon "NAILS" + "OPEN" |
| 2 | **Caffè Bene** (OSM amenity=cafe 361.8,-286.3) | massNW u 7.45–21.73 (two bays split by a dark pier at u 14.3–14.6) and wraps the NW corner onto the whole nwEnd face | **2026: orange board** #b0622f (sunlit ≈ #c06a35, shade #855f46) over y 4.55–5.30, from u 7.45 round the corner to the end of nwEnd (2023 it was the dark brown band) | cream (#f3ead8) lower-case rounded script "caffè bene" ≈0.42 m high, preceded by the dark square "B" emblem; Mass Ave copy centred u≈17.5 (width ≈4.2 m), NW-end copy centred u≈4.1 from the corner | white "Café" window sign u≈10 y≈3.3 (2026 f8_0), door u≈19.3, menu A-board on the terrace at u≈20.5, posters on the NW-end glass | letters lit (signGlow), café interior warm (host shop glass) |

Pier between Ruby Nails and Caffè Bene: dark (#2c2d2f) at u 7.30–7.60 (2026 orange begins there; 2023 f8_3 shows a pier at
about one third of the wing). Second pier u 14.30–14.60.

## Changes vs OSM
- Both claimed POIs still trading (Ruby Nails listed on Fresha 2026; Caffè Bene orange fascia new in 2026-11 imagery).
- No unmapped shops on this block face. The SE-wing colonnade has no retail signage.

## Sources
- Mapillary (CC-BY-SA 4.0): 1128758986469705 (2026-11-04, NW wing frontal), 1823808235411123 (2026-11-04, lobby end),
  2330406781131664 (2026-11-18, NW end), 4591029281144564 (2026-11-04, NW corner from Huntington), 1277924330272654
  (2023-03-24), 2229929877216046 / 836803161383188 (2023-03-26 night), 1087204962185299, 357574043446952 (2023-03-24 SE wing),
  2220318688867593 (2026-11-04 SE wing).
- Commons Symphony-station headhouse photos (Pi.1415926535, CC BY-SA) were checked: the ground storey is not visible, so they are not used.
- Fresha listing (to confirm Ruby Nails is open; text only).

## Blender (2026-12-18 switch)
- Source `assets/blender/shopblocks/symphony-plaza-west-shops.blend`, generated headless by a bpy script
  (`.agent/spws/model.py`, not in the repo): fascia boards and piers are bevelled boxes, the lettering is extruded text
  meshes (DejaVu Sans Bold for "caffè bene", Liberation Sans Bold Italic for the "Nails" neon tube, with a bevel), the
  door frames are jamb/head/stile/push-bar parts, the AC louvres use an Array modifier, the A-board uses Solidify.
  Night: `lamp…` materials (letters, neon, LED border, pendant strips), `glassDoor` glass. Metre box-projected UVs on
  every mesh (meshes without a uv attribute caused a three.js shader error: `uv4294967295`).
- Export `assets/glb/shopblocks/symphony-plaza-west-shops.glb` (~190 KB). The JS module keeps the labels and the A-board
  collider; its geometry code stays as the `?noglb` fallback.
- Old JS-import .blend backed up to `.agent/spws/old-from-js.blend`.

## Uncertain
- Ruby Nails lettering text/style (illegible): modelled as window vinyl + neon only.
- Exact door positions (±0.5 m), exact pier positions (±0.4 m): taken from low-resolution panoramas.
