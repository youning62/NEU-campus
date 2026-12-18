# Huntington Ave / Gainsborough St corner block (亨廷顿大道与盖恩斯伯勒街转角楼): spec, written before modelling

OSM: `w88160866` (outer) plus parts w244539334 (Huntington range W), w244539302 (central gable pavilion), w244539333
(Huntington range E), w244539311 (corner gable pavilion), w244539327 (Gainsborough range), w244539337 (rear flat block).
Addresses: 301 Huntington Ave (Huntington Wine & Spirits, signed "301" on its awning) and 38–48 Gainsborough St.
BPDA: BOS-0E3V2-DPLAX-2TIH0 (CyberCity LOD 1.5, covers this block) and BOS-AJWK7-9H35Q-PV3CY (LOD 1 extrusion).

## What the photos show (2026-11 panoramas)
This is one Victorian Gothic / Queen Anne red-brick commercial block, not a row of separate houses:
- a ground storey of storefronts between brick piers, with a projecting brick belt above it;
- two upper storeys of large 3×2-light windows with dark red-brown frames and moulded brick hoods;
- a corbelled brick eaves cornice, then a steep slate roof with gabled dormers;
- three steep Gothic gables: the central pavilion on Huntington, the corner pavilion facing the intersection, and a
  narrow pavilion on Gainsborough. Each has finials, and pinnacled brick piers flank them;
- a round turret corbelled out above the ground storey at the WEST end of the Huntington front, beside 303–307. It has
  a conical roof and a finial;
- a tall exterior brick chimney stack on Gainsborough near the corner.
Between 303–307's east canted bay and the turret is a one-storey brick infill holding Sal's Barber Shop. Behind it is a
deep open court between 303's east wall and our west wall. A black fire escape stands on our court wall.

**Brief corrections:** the brief's OSM heights (12 / 17 / 18 m) are wrong. Height and storey count are measured from
the rectified frontal photos f3_0 / f4_0 (scale from the OSM facade length). BPDA reads about 1.5 m higher (eave 15.0,
ridge 18.7). I followed the photos, because bay spacing against eave height is consistent across 3 images, and
compared with 303–307's 18.5 m parapet, our eave reads clearly lower (≈ 13 m).

## Frontage polyline (outward normals to the street), world x,z
P0 (169.7,-159.1) turret corner → P1 (187.7,-173.8) → P2 (191.7,-177.5) → P3 (202.6,-188.5) → P4 (202.6,-193.8) → P5 (179.8,-214.6)
| run | len | faces | content |
|---|---|---|---|
| A P0→P1 | 23.24 | SE (Huntington) | turret at u 1.3 (r 1.35, out 0.5); 4 bays at u 4.5, 9.67, 14.8, 19.9; dormers u 7.1, 12.2, 17.3, 20.6 |
| PAV P1→P2 | 5.45 | SE | central gable pavilion: round-arched entrance (1.7 m), one 2.4 m window per upper floor, gable with 3 small arched lights and an oculus, apex 18.3 m, finial; pinnacled piers both sides |
| B P2→P3 | 15.49 | SE | 3 bays at u 2.0, 6.9, 11.8; dormers u 4.5, 9.2 |
| C P3→P4 | 5.3 | E (corner) | corner gable pavilion: one 2.6 m window per upper floor, 2 round-arched lights in the gable, apex 19.0 m, finial; pinnacles at both corners |
| G P4→P5 | 30.86 | NE (Gainsborough) | windows u 3.2 (1.8 w), 8.0 (2.0), 12.3, 16.3 (2.6); chimney stack u 4.7–6.3 to 18.6 m; pavilion u 18.6–23.0 (narrow round-arched windows 0.9 m, gable apex 18.3); windows u 25.3, 29.0 (2.6); dormers u 10.0, 14.3, 28.0 |

Range depths (front to the rear flat block): A 7.6, B 7.7, G 8.8 m.

## Heights (m)
| item | y |
|---|---|
| storefront glazing | 0.15 – 3.9 (sign band 3.9 – 4.4) |
| brick belt over the shops | 4.4 – 4.75 |
| F2 windows | sill 5.3, head 7.5 (2.2 high) |
| F3 windows | sill 8.7, head 11.5 (2.8 high) |
| corbelled eaves cornice | 12.9 – 13.5 |
| slate roof | eave 13.5 → ridge 17.3 at mid-depth → back to 13.5 (rear flat roof level) |
| dormers | face base ≈ 14.1, eave 15.4, apex 16.4, paired lights 1.3 × 0.95 |
| rear flat block | deck 13.5, parapet 14.0; bulkhead (BPDA 20.9 box, scaled) 3 × 3 m to 16.3 at (178,-187); low box at (165,-186) |
| turret | corbel 3.6–5.0, drum to 13.5, cone to 17.6, finial to 18.2 |

## Colours (sunlit f4_0 rect, corrected)
Brick `#a0563f` (raw sunlit #955b4c, overcast close-up #9a4a3a); piers and moulded bands `#8f4a37`; slate `#5b6470`;
window frames `#4b3330`; shopfront frames `#232120`; finials and flashing dark metal `#3c3b3a`; court/rear brick
`#8e4c3a`; court floor gravel `#3d3b38`.

## Storefront shells (signs, awnings and POIs belong to the shop blocks)
sb-huntington-303-315:
- Sal's Barber Shop: infill front (166.7,-156.3)–(169.7,-159.1).
- Huntington Wine & Spirits (#301, "Craft Beer – Wine & Spirits", "Serving the neighborhood since 1936"): A1 (170.2,-159.5)–(174.7,-163.2), A2 (175.4,-163.7)–(178.8,-166.5), A3 (179.5,-167.1)–(182.8,-169.8).
- A4 (183.6,-170.4)–(187.0,-173.3): 2026-11 tenant "Fresh Pani…" (a panini / sandwich shop).

sb-gainsborough-corner:
- Symphony Market wraps the corner: B1 (192.3,-178.1)–(195.9,-181.8), B2 (196.8,-182.7)–(201.3,-187.2), corner face (202.6,-189.0)–(202.6,-193.3), G1 (201.0,-195.3)–(199.3,-196.8), G2 (197.7,-198.2)–(195.5,-200.3).
- G3 (194.8,-200.9)–(192.6,-203.0) and G4 (191.8,-203.6)–(189.4,-205.9): more black awnings, read as Symphony Market or other shops.
- G5 (185.2,-209.7)–(180.3,-214.2): Pavement Coffeehouse (the POI sits at u 25.3).
Entrances to the upper floors: the Huntington pavilion arch at (189.7,-175.6), and a door under the Gainsborough pavilion (u 20.8).

## Other facades
- Rear (NW, 42 m on Private Alley 234 / parking): never photographed. Brick, 2 rows of punched dark windows,
  parapet 14.0; the Gainsborough range ends there in a gable.
- Court (between 303's east wall and ours): the one-storey Sal's infill (front 5 m deep, roof 5.6) covers its mouth.
  The rest is open, floored with dark gravel at 0.3. Our court wall has punched windows and a 2-landing fire escape.
- NE light well (shared with 303, floored by 303): our wall only, with windows.
- Party walls with 303: 303 is taller and draws them; we skip ours.

## Sources
Mapillary (CC-BY-SA 4.0): 984148434769728 (frontal Huntington), 2975889342794079 (frontal Huntington E), 2882022345514495 and
2669494853479187 (corner), 1676524920529986 (corner, sunlit), 29153178864351092 and 1868124007515304 (Gainsborough),
1419854493673500 and 1110117195342532 (Sal's / turret), 1736575904707384 (Wine & Spirits "301"), 1464430795016136 (pavilion
arch close-up). Aerial: BPDA ortho `aerial.jpg`, Esri `aerial_esri.jpg` (reference only). Massing `bpda.png`.

## Notes (hand-written, after modelling)
- Built: 5 draw calls, 11.1k tris (log `[b/north/huntington-gainsborough-corner]`).
- Compares: compare-f3-984148434769728, compare-f4-2975889342794079, compare-f5-2669494853479187, compare-f6-29153178864351092,
  compare-f1-1110117195342532, compare-aerial, night-corner.png.
- Known deviations: eave 13.5 m from the photos, against BPDA 15.0; the rear and court facades are guessed (never photographed);
  upper-floor glass uses the shared atlas (some panes show blinds); there are no awnings or signs (shop-block scope);
  the Gainsborough storefront spans and the tenants of G3/G4 are approximate.
