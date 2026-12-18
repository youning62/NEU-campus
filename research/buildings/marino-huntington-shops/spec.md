# Marino Center storefronts — shop block `marino-huntington-shops` (westvillage)

Module: `src/world/shopblocks/marino-huntington-shops.js` + `_marino-huntington-shops/atlas.js` (procedural 1024²
sign/window-graphics atlas). Host: `marino-center` (OSM w29871354, not modified). Facade frames as in
`research/buildings/marino-center/spec.md`: facade 0 u from A0 = (-95.0,-24.4), T = (0.895,-0.446), outward N = (0.446,0.895).
Gainsborough wing s along E4 (-131.6,-72.5) → E5 (-121.1,-53.4) → E6 (-117.3,-45.8), outward (-0.88,0.47).

claimsPois: `Tatte@-107,-26` (keyed, because the plain name would also claim the Mass Ave Tatte at 191,-696),
`Anna's Taqueria`, `Wollaston's Market@-120,-61`.

## References
Mapillary close-ups re-projected at 55° vfov, aimed at each storefront (`mapillary/close*.jpg`, poses in
`mapillary/close.json`; script `.agent/marino-huntington-shops/close.py`). Main refs: 2026-11-22/23 panoramas
1156555716743418 (bay 1), 1153962840384462 / 2230656714546004 / 29085997207737306 (colonnade), 1098495776524026 /
1689845206077737 / 1188382810307830 (Tatte), 965451599742402 / 3312983492425614 / 1663060901927913 (Wollaston's).
2017-10-11 panoramas 535352361184539 / 302138711421449 (bright red awnings back then, one red shop sign in bay 2).

## Per shop
| shop | position on the host | what was modelled | colours / text |
|---|---|---|---|
| Tatte | whole curved corner storefront (recessed 1.6 m, glass 0–4.3 m), CURVE[0] → facade 0 u 4.6 | warm interior hint on all glass (globe pendants, bakery counter), aluminium double door 1.8 × 2.4 m in curve segment [-104.0,-23.1]→[-100.8,-23.3] with pull bars + "TATTE / BAKERY & CAFE" vinyl + hours vinyl, A-frame chalkboard, 7 bistro tables with 2 chairs each | frame #cfd2d2, table tops #2f3a33, chairs #1c1f1d. No exterior sign is visible in any 2026 image, so none was invented. |
| Colonnade (5 bays between columns u 10.9 + 5.24k) | storefront glass u 10.4–40.0, y 0–3.45 | frosted film across the whole storefront below the transom; 5 shed awnings (u col+0.36 … next col−0.36, 4.55 m → 3.75 m, 0.9 m deep, valance 0.18, no lettering); double doors at u 13.52 (bay 1) and u 34.0 (bay 5) with frames and pull handles; black iron patio fence 2.7 m out (u 9.6 → 39.6, returns at both ends, gaps at both doors) | awning #b4625b (sampled #9d605c / #955c58 in overcast), film #5f9c9c→#6eaaa8 (sampled #2d4a4b in the dim panos), door frames #4a7676 |
| Anna's Taqueria | bay 1 (POI u 14.4) | **vacant per Mapillary Nov 2026** (blank awning, frosted film): no sign, no label. Kept in claimsPois so the legacy shops module does not draw it. | — |
| Wollaston's Market | Gainsborough openings s 0.5–7.1, 7.9–14.5, 15.3–21.8 (glass 0–3.7, recess 0.6) | 3 red awnings (opening ±0.1, 4.9 m → 3.95 m, 0.75 m deep, valance 0.3); the middle one printed "Wollaston's" (bold serif) + "your neighborhood grocer" (italic); dark interior with shelves (lit at night) on openings 1–2; logo vinyls + door (s 19.3) with push bars + hours vinyl in opening 3; patio fence 2.6 m out s 10.0 → E6 + 0.5 (gap s 18.6–20.0), 6 tables, A-frame | awning #b23d33 / valance #a5352c (sampled #ad574e shade, #ba6e60 sunlit), text #f6f1e8 |

Opening 4 (s 22.6–29.8, on E6) has no awning or signage in the photos and was left as the host models it.

## Paving (lead request)
The green in front of Wollaston's and at Tatte's west end is NOT an OSM grass area. It is the ground layer's
`amenity=university` campus fill (centroid 15.2,104.6, 370k m²), and osm.json has no `landuse=grass` near there. So no
`hidesAreas` entry is exported, because hiding the campus area would remove it everywhere. Instead I laid paving at
y 0.15 (vertex-coloured mesh, polygonOffset, +1 draw call):
- Gainsborough frontage: from opening 1 to 6.6 m up the sign-wall edge, out to the brick sidewalk edge measured on a
  top-down shot. Light concrete #b7b1a6, three mulch tree pits with granite edges at s 6.0, 13.3 and 20.5, and a
  planting bed with low shrubs in front of opening 1.
- Tatte: concrete pavers #bdb8ae from the recessed glass line to the sidewalk edge and the University sign planter.

## Night
Single atlas material with an emissive map: Tatte interior and globes, Wollaston's shelves, awning wordmark and
vinyls glow (emissive 0.07 by day → 1.07 at night). The colonnade film stays dark, since the units are vacant.
`night.png` (Tatte / Huntington corner), `night-wollastons.png`.

## Budget
3 draw calls (vertex-coloured paint mesh + atlas + paving), ≈9.2k triangles, one 1024² colour canvas + one 1024² emissive canvas.
