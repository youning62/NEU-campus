# Region `east` — inventory, assignments, status

Lead: east region lead. Scope: Huntington Ave north side from Gainsborough St (Gainsborough/Huntington west corner and everything west of it = NORTH) and south side from the YMCA, east to Mass Ave incl. the Symphony
corner; Mass Ave from Burbank St south to Columbus Ave; Gainsborough St, Symphony Rd, Westland Ave, Burbank St, Edgerly Rd;
St Botolph St between Gainsborough St and Mass Ave. Selection rule: buildings whose street frontage (OSM addr:street or
nearest named street) is one of those streets within those limits; NEU core buildings (Ell, Dodge, Mugar, Curry, Richards,
Hayden, Robinson, Cullinane, Hurtig, Speare, Levine…), Hemenway St / St Stephen St frontages, Christian Science complex,
St Botolph St east of Mass Ave and Columbus Ave frontages are left to their regions.

Kit: `src/world/b/east/_kit/` — `index.js` (eastKit: materials incl. `K.mat(kind, hex)` measured-colour materials shared with
lib/facadeKit.js, one-draw-call paint atlas, shared sign atlas, `K.facadeKit(seed)`), `rowhouse.js` (bow fronts, stoops,
mansards, hoods, cornices), `storefront.js` (storefront bays, awnings, sign bands, blade signs). Briefs: `research/dispatch/east/<slug>.md`
(common rules `_common.md`, inlined into each brief). Dispatch through main (one agent per item).

Status legend: `brief` = brief written, `queued` = sent to main, `running`, `review`, `fix` (corrections sent), `done`.

## Items

| # | slug | type | module | OSM ids / claimed POIs | BPDA | status | compares |
|---|---|---|---|---|---|---|---|
| 1 | `symphony-hall` | building | `src/world/b/east/symphony-hall.js` | w29560864, w181035612 | BOS-383I7-LINV0-9U4AI | DONE (accepted r2; 12 draws/14.5k) | research/buildings/symphony-hall/compare-{massave,huntington,corner,rear,cohen,aerial}.png |
| 2 | `horticulture-hall` | building | `src/world/b/east/horticulture-hall.js` | w29741813 | BOS-WIQUB-J1Y16-WB7W2 | DONE (accepted r2; 10 draws/25.5k) | research/buildings/horticulture-hall/compare-{massave,huntington,nw,aerial}.png |
| 3 | `nec-jordan-hall` | building | `src/world/b/east/nec-jordan-hall.js` | w29551776 | BOS-B8RS9-8GY8J-DONID | DONE (accepted r2; 8 draws/23.5k) | research/buildings/nec-jordan-hall/compare-{huntington,gainsborough,corner-huntington-gainsborough,aerial}.png |
| 4 | `nec-gainsborough-33` | building | `src/world/b/east/nec-gainsborough-33.js` | w29617064 |  | DONE | |
| 5 | `nec-slpc` | building | `src/world/b/east/nec-slpc.js` | w818553218, w29870891 | BOS-8UAMS-10E6L-50H7T, BOS-GIZC8-X4G7X-Q151C | DONE (simple scope; accepted by main, commit dc9890a; 12/32.4k) | ab34dec66744fbf6b |
| 6 | `huntington-avenue-theatre` | building | `src/world/b/east/huntington-avenue-theatre.js` | w181035324, w181035325 | BOS-9RAC9-G86RH-OPXNE | DONE | |
| 7 | `huntington-270-280` | building | `src/world/b/east/huntington-270-280.js` | w29650810 | BOS-IDM03-DZM1P-74XMW, BOS-V8FPV-7UK12-DFA55 | DONE | |
| 8 | `the-lyra` | building | `src/world/b/east/the-lyra.js` | w1390810270, w181035326 | BOS-B2VAJ-0TN5C-PRK2A, BOS-QM5JA-P2R60-VVOG7 | DONE | |
| 9 | `symphony-plaza-west` | building | `src/world/b/east/symphony-plaza-west.js` | w181035322 | BOS-JN1C8-ZUUQQ-OLSTM | DONE | |
| 9b | `mass-ave-352-374` | building | `src/world/b/east/mass-ave-352-374.js` | w212126722, r15662655, r15662656, r15662657 | BOS-1M27T-N7S6M-O9031, BOS-JLYTM-D5FA1-TGB3U | DONE (simple scope; accepted by main, commit 8335135) | abf914b55c897f6df |
| 9c | `midtown-hotel` | building | `src/world/b/east/midtown-hotel.js` | r2416083 | BOS-KF7XE-KNW0Z-117WB (shared) | CANCELLED (scope cut; keep stand-in) | |
| 10 | `symphony-plaza-east` | building | `src/world/b/east/symphony-plaza-east.js` | w29719420, w181036055 | BOS-KF7XE-KNW0Z-117WB, BOS-LSZY3-E642P-16VVO | DONE | |
| 11 | `east-village` | building | `src/world/b/east/east-village.js` | w485216231, w694623408, w694623409, w694623410, w694623411 | BOS-CWR9H-W8FN1-BJQSM, BOS-WL0TT-K7KFZ-BQVWQ | DONE | research/buildings/east-village/compare-{stbotolph,entry,tower,aerial}.png |
| 12 | `ymca` | building | `src/world/b/east/ymca.js` | w29865786 | BOS-B8RS9-8GY8J-DONID, BOS-MGQHL-C0JII-DIPF1, BOS-WL0TT-K7KFZ-BQVWQ | DONE | |
| 13 | `hastings-hall` | building | `src/world/b/east/hastings-hall.js` | w668276987 | BOS-B8RS9-8GY8J-DONID | DONE | |
| 14 | `gainsborough-garage` | building | `src/world/b/east/gainsborough-garage.js` | w29719023 | BOS-5B85I-2701O-P02BT | simple (scope cut) | |
| 15 | `church-park` | building | `src/world/b/east/church-park.js` | w240473998, w240474000, w240474001, w240474005, w240474009, w240474012, w240474015, w240474016, w240474020, w240474021, w240474024, w240474026, w240474028, w240474029, w536526395, w830193303 | BOS-VSW46-T4ZQN-ZC7P7 | simple (scope cut) | |
| 16 | `westland-avenue-garage` | building | `src/world/b/east/westland-avenue-garage.js` | w536526399 | BOS-3A2EL-SOZYD-YZDEO | simple (scope cut) | |
| 17 | `symphony-station-headhouses` | building | `src/world/b/east/symphony-station-headhouses.js` | w849066327, w849066328, w849066330, w849066331, w849066332 |  | simple (scope cut) | |
| 18 | `huntington-337` | building | `src/world/b/east/huntington-337.js` | w88160454 | BOS-0E3V2-DPLAX-2TIH0 | DROPPED (north owns, 12-16 ruling) | |
| 19 | `huntington-319` | building | `src/world/b/east/huntington-319.js` | w88160451 | BOS-0E3V2-DPLAX-2TIH0 | DROPPED (north owns, 12-16 ruling) | |
| 20 | `huntington-303-335-row` | building | `src/world/b/east/huntington-303-335-row.js` | w88160448, w88160449, w88160453, w181033007, w181033006, w88160452 | BOS-0E3V2-DPLAX-2TIH0, BOS-AJWK7-9H35Q-PV3CY | DROPPED (north owns, 12-16 ruling) | |
| 21 | `huntington-gainsborough-corner` | building | `src/world/b/east/huntington-gainsborough-corner.js` | w88160866, w244539302, w244539311, w244539327, w244539333, w244539334, w244539337, r15661298, r15661299, r15661300, r15661301 | BOS-0E3V2-DPLAX-2TIH0 | DROPPED (north owns, 12-16 ruling) | |
| 22 | `gainsborough-north-side` | building | `src/world/b/east/gainsborough-north-side.js` | r9668015, r9668002, r9668001, r9668000, r9667999, r9667998, r9667997, r9667996, r9667995, r9667994, r9667993 | BOS-JZQZL-18AYF-SLTBM, BOS-WPF6U-FJISE-PX4TT | simple (scope cut) | |
| 23 | `gainsborough-south-side` | building | `src/world/b/east/gainsborough-south-side.js` | r9668003, r9668005, r9668007, r9668008, w1006562656, w1006562657 | BOS-5VN7I-64E15-3743B | simple (scope cut) | |
| 24 | `symphony-rd-north` | building | `src/world/b/east/symphony-rd-north.js` | r9668835, r9668839, r9668840, r9668841, r9668842, r9668843, r9668844, r9668845, r9668846, r9668847, r9668848, r9668849, r9668850, r9668851, r9668852, r9668853, r9668854, r9668855, r9668856, r9668857, r9668858, r9668859, r9668860, r9668861, r9668862, r9668863 | BOS-03WSG-A5AUM-RBVIX, BOS-7BXKP-VOU93-7HRTY, BOS-DXGD1-38MQ9-N3ENU, BOS-FQDJ7-6LWHV-5MGJ5, BOS-M5Z19-3WO3X-I66I4 | simple (scope cut) | |
| 25 | `symphony-rd-south` | building | `src/world/b/east/symphony-rd-south.js` | r15661290, r9667977, r9667978, r9667979, r9667980, r9667981, r9667982, r9667983, r9667984, r9667985, r9667986, r9667987, r9667988, r9667989, r9667990, r9667991, r9667992, r9668010, w808235552 | BOS-0UZJ6-FF8GQ-QF2QO, BOS-2PBM5-94PJN-3K7N6, BOS-3T3MK-0KB5R-TECFG, BOS-88IJ9-OO2WE-5IU17, BOS-N3UJ6-9KBAG-Y8W6L, BOS-TYCAK-998L4-UCQ5M, BOS-WPF6U-FJISE-PX4TT | simple (scope cut) | |
| 26 | `westland-ave-south` | building | `src/world/b/east/westland-ave-south.js` | r15661285, r15661286, r15661287, r15661288, r15661289, r9668821, r9668822, r9668823, r9668824, r9668825, r9668826, r9668827, r9668828, r9668829, r9668830, r9668832, r9668833, r9668834, w240473988, w240473993, w240473994, w240473995, w240473996, w240473997, w240474002, w240474003, w240474004, w240474007, w240474011, w240474019, w240474023, w240474025, w240474027, w966829843, w966829844 | BOS-2L5J3-ZJ5JP-YXWW7, BOS-5N56J-ZXM8B-JSZNW, BOS-9BE1Q-4JE1K-M5T1A, BOS-CUIBB-HH6TI-J81GU, BOS-KZ82D-G4EZ9-1AC88, BOS-Y4YZM-3AKA0-VOCMU | simple (scope cut) | |
| 27 | `westland-ave-north` | building | `src/world/b/east/westland-ave-north.js` | r9667937, r9667938, r9667939, r9667940, r9667941, r9667942, r9667943, r9667944, r9667945, r9667946, r9667947, r9667948, w29607936, w29948590 | BOS-3A2EL-SOZYD-YZDEO, BOS-NJ93A-X6ZGP-867S8, BOS-PHWCP-AG3GS-BXOPU, BOS-XX1OV-9SH6A-A4LPH | simple (scope cut) | |
| 28 | `burbank-st` | building | `src/world/b/east/burbank-st.js` | r15666809, r15666810, r15666811, r15666812, r9668119, r9668120, r9668121, r9668122, r9668123, r9668124, w29609761, w677147161 | BOS-3A2EL-SOZYD-YZDEO, BOS-FUPUU-LWBBT-K8APD, BOS-GAZ0W-9S9UF-XRNBP, BOS-JYOBV-9DBEX-FPK9Q, BOS-X12Y8-UHYAZ-R3H9Y | simple (scope cut) | |
| 29 | `mass-ave-351-367` | building | `src/world/b/east/mass-ave-351-367.js` | w89531582 | BOS-8DS26-7F2ON-H71NM | simple (scope cut) | |
| 30 | `mass-ave-station` | building | `src/world/b/east/mass-ave-station.js` | w29600101 | BOS-1U1A6-A6FN8-2SVKX, BOS-8DS26-7F2ON-H71NM | simple (scope cut) | |
| 31 | `mass-ave-west-395-435` | building | `src/world/b/east/mass-ave-west-395-435.js` | w29564623, w405512629, w405512650, w405512665, w405512687, w405512739, w405512774, w405512796, w405512833, w405512858, w405512884, w405512892, w405512935, w405512958, w405513004, w405513035, w405513069, w405513084, w405513094, w405513112 | BOS-AWRTG-TD0SU-CGQCS, BOS-JM0I7-H88RJ-YVDBR | simple (scope cut) | |
| 32 | `mass-ave-east-380-434` | building | `src/world/b/east/mass-ave-east-380-434.js` | w29714986, w405512969, w29553300, w405513111, w405513046, w405512943, w405512906, w1158745651, w405513129, r15666849 | BOS-4DBOF-13VEI-LPCKT, BOS-PRO2L-JSCL2-9EY02 | simple (scope cut) | |
| 33 | `huntington-303-337-north` | shopblock | `src/world/shopblocks/huntington-303-337-north.js` | Mamacitas, Wings Over Boston, Boston Shawarma, Poke Station, Amelia's Taqueria, Boston House of Pizza, Sal's Barber Shop, Huntington Wine & Spirits, Symphony Cleaners |  | DROPPED (north owns, 12-16 ruling) | |
| 34 | `gainsborough-huntington-corner-shops` | shopblock | `src/world/shopblocks/gainsborough-huntington-corner-shops.js` | Symphony Market, Pavement Coffeehouse, Our House East, Kang's Corner |  | DROPPED (north owns, 12-16 ruling) | |
| 35 | `huntington-263-289-north` | shopblock | `src/world/shopblocks/huntington-263-289-north.js` | Bank of America@220,-220, Gong Cha, College Convenience, Playa Bowls, The UPS Store, Panera Bread, Dunkin'@224,-225, Five Guys |  |  | DONE (accepted r1; seam fix 12-19, GLB 8/7.6k) | research/buildings/huntington-263-289-north/compare-1..9, game-night.png |
| 36 | `symphony-plaza-west-shops` | shopblock | `src/world/shopblocks/symphony-plaza-west-shops.js` | Ruby Nails, Caffé Bene |  | DONE | |
| 37 | `symphony-plaza-east-shops` | shopblock | `src/world/shopblocks/symphony-plaza-east-shops.js` | Campus Tan, Galleria Cleaners, Red Mango, Lucy Ethiopian Cafe, Rayburn Music, TECHCTR@BOSTON, UndergroundHipHop.com, Virtuosity |  | DONE | |
| 38 | `westland-ave-shops` | shopblock | `src/world/shopblocks/westland-ave-shops.js` | Ichiban Yakitori Sushi House, Oakleaf Cakes, The Westland, City of Boston Credit Union, Cappy's Pizza & Subs |  | simple (scope cut) | |
| 39 | `mass-ave-church-park-shops` | shopblock | `src/world/shopblocks/mass-ave-church-park-shops.js` | Saigon Fusion, Economy True Value Hardware, Fern Florist, CVS Pharmacy@215,-503, CVS Pharmacy@174,-523, Mumbai Spice Indian Restaurant, Energize, Bank of America@227,-469, United States Post Office@190,-569, Caffè Nero, Santander |  | simple (scope cut) | |
| 40 | `mass-ave-stbotolph-columbus-shops` | shopblock | `src/world/shopblocks/mass-ave-stbotolph-columbus-shops.js` | Farmer Horse Coffee, Cut-N-Edge, Darcy Barber Shop, Dunkin'@611,-113, New York Pizza |  | simple (scope cut) | |
| 41 | `matthews-arena-site` | building/site | `src/world/b/east/matthews-arena-site.js` | (none; OSM landuse=construction) | BPDA outdated (arena) | DONE (r1, 7/22.1k, 1.4 MB) | |
| SE1 | `st-botolph-east-row` | rowhouse group | `src/world/b/east/st-botolph-east-row.js` | w29650793 … (35 houses) — see brief | see brief | simple (scope cut) | |
| SE2 | `albemarle-blackwood` | rowhouse group | `src/world/b/east/albemarle-blackwood.js` | r15662658 … (18) — see brief | see brief | simple (scope cut) | |
| SE3 | `wellington-st` | rowhouse group | `src/world/b/east/wellington-st.js` | w29739885 … (27) — see brief | see brief | simple (scope cut) | |
| SE4 | `claremont-park` | rowhouse group | `src/world/b/east/claremont-park.js` | w405512691 … (38) — see brief | see brief | simple (scope cut) | |

## Dispatch order (priority)
symphony-hall, horticulture-hall, huntington-263-289-north (shop block + building), nec-jordan-hall, east-village, ymca,
(huntington-303-337-north dropped — north owns it)
huntington-avenue-theatre, the-lyra, symphony-plaza-west, symphony-plaza-east,
symphony-plaza-west-shops, symphony-plaza-east-shops, symphony-station-headhouses, nec-slpc, mass-ave-352-374, midtown-hotel, nec-gainsborough-33,
huntington-270-280, hastings-hall, church-park, mass-ave-church-park-shops, westland-avenue-garage, westland-ave-south,
westland-ave-shops, symphony-rd-north, symphony-rd-south, gainsborough-north-side, gainsborough-south-side, westland-ave-north,
burbank-st, mass-ave-west-395-435, mass-ave-east-380-434, mass-ave-351-367, mass-ave-station, mass-ave-stbotolph-columbus-shops,
gainsborough-garage, matthews-arena-site, st-botolph-east-row, albemarle-blackwood, wellington-st, claremont-park.

## Open issues / boundary questions
- **Matthews Arena site** — RESOLVED: main assigned it to east; demolished Feb–Mar 2026, excavation/foundation phase (asbestos delay, opening 2029). Brief `matthews-arena-site`. Old note: (238–262 St Botolph St, south side between Gainsborough St and Mass Ave): not in OSM, but BPDA still has
  models `BOS-R5NJL-346IX-4OO9E`, `BOS-ZOXG9-JGRN6-PHJ9P`, `BOS-6CLGX-0PRYB-TA58L`, `BOS-SWG2Q-RPJ5B-7KBE2` ("238 262 ST BOTOLPH ST"),
  and the 2023 ortho shows the arena's brown barrel roof. Northeastern is replacing the arena (demolition/construction ~2025–26).
  Needs a decision from main: model the current state (construction site / new arena) — which region owns it? (NEU core?)
- RESOLVED (BPDA v2, 2261/2303 matched; only w29617064 NEC 33 Gainsborough unmatched, BPDA 'History' — ortho 2023 still shows the building). Old note: BPDA export covers only part of the region (98 of ~215 OSM buildings auto-matched; e.g. East Village main outline, NEC 33
  Gainsborough, The Lyra, Mass Ave 395–435 row have no match). Request to model lead: verify/extend coverage (tiles G_5/G_6?).
- Small structures near Mass Ave/Westland (w2404739xx/w2404740xx at ≈(243–259, −371…−386)) assigned to westland-ave-south as
  the 2–6 Westland Ave block — verify.
- POIs inside institutions (NEC libraries/halls) are labelled by the building agents, not shop blocks.

- RESOLVED 2026-12-19 (263-289 parapet raised to 9.4 m). Old: Seam at 271 Huntington / Cohen Wing: heights differ (8.5 m vs 9.4 m) — align in a later pass (huntington-263-289-north vs symphony-hall).

## Log
- 2026-12-16: inventory, kit v1 (rowhouse/storefront/paint/sign atlas, facadeKit integration), 40 briefs written.
- 2026-12-16: main launched symphony-hall, horticulture-hall, huntington-263-289-north (3–4 concurrent per region). Matthews site brief added.
- 2026-12-16: OWNERSHIP RULING (main): Huntington Ave north side Forsyth St–Gainsborough St incl. the Gainsborough/Huntington west corner -> NORTH. Dropped briefs: huntington-303-335-row, huntington-303-337-north, huntington-319, huntington-337, huntington-gainsborough-corner, gainsborough-huntington-corner-shops. Removed w212127008 (Fenway Center part, north) from gainsborough-south-side.
- 2026-12-16: BPDA v2 ids written into all briefs + table.
- symphony-hall review 1: portico/massing/roof good; fix sent (Mass Ave recessed arcade bays + entrance arch surround, deeper marquee, attic openings, BSO letters smaller/set back, Huntington steps ≤0.6 m, check stray white canopy, combined build). Brief had Mass Ave/Huntington fronts swapped (portico = Huntington). 271 Huntington = cream 2-storey frame -> forwarded to huntington-263-289-north.
- horticulture-hall review 1 (10 calls/24.5k): close; fix sent (brick hue -> warm orange-tan, pilaster projection, dark doors, NW pediment end detail, Huntington frieze medallions, inscription size).
- horticulture-hall round 2 ACCEPTED.
- symphony-hall r2 ACCEPTED; huntington-263-289-north ACCEPTED (16 storefronts incl. OffCampus, DQB, Indian Street Food, El Jefe's, Omi). Cohen Wing frontage = symphony-hall (w181035612); shop block stops at its footprint.
- 2026-12-17 nec-jordan-hall review 1 (8 draws/21.5k): fix sent (stone colour/contrast, ground storey height, poster cases/fence, corner wing balcony+inscription, darker roof, re-shoot gainsborough/corner compares).
- 2026-12-17: running per main: east-village, ymca, the-lyra, huntington-avenue-theatre, symphony-plaza-west.
- east-village review 1 (10 draws/14.3k): fix sent (window size/stagger check, entry bay setback per photos, arcade overhang+piers, rooftop cooling towers, re-shoot with neighbours).
- nec-jordan-hall r2 ACCEPTED.
- 2026-12-17: launched nec-gainsborough-33, symphony-plaza-east.
- 2026-12-17 integration (post-restart, ground+buildings+streetscape+region:east+shopblocks): 9 modules, no errors, none over budget; 129 calls / 1.12M tris total. Overview /tmp scratch int3.png. Issue: shared sign atlas (2048²) overflows -> wraps and overwrites earlier lettering; kit fix in progress.
- 2026-12-17 kit: SharedSigns now 2048x4096, identical text+style deduped (BSO x7, repeated shop names), overflow no longer wraps/overwrites. Modules unchanged (rects are copies; v uses atlas height).
- 2026-12-17: nec-gainsborough-33 (7 draws/2.0k) and symphony-plaza-east (11/20.3k) build clean in integration; awaiting their reports.
- ymca r1 (9/17.1k): minor fix (portal glazing grid + doors, deeper stepped surround). Hastings gap: YMCA module excludes w668276987, so the west 21.6 m of the front stays empty until hastings-hall is built. Continuity section added to the hastings brief; asked main to launch it next.
- huntington-avenue-theatre r1 (9/13.5k): minor fix (light roof membrane + RTUs). The "264" bay belongs to huntington-270-280 (note added to that brief).
- Integration after the atlas fix: clean, no atlas warnings.
- 2026-12-17: ymca + theatre fixes relayed; hastings-hall launched.
- the-lyra r1 (12/8.6k): minor fix (NE band opaque black -> blue reflective glass w/ fins, lighter glass, darker lobby glazing + black frames). Height 108.6 m flat top accepted (BPDA = proposal). 250 Huntington rowhouses (w181035326) built in the-lyra.
- huntington-avenue-theatre r2 ACCEPTED (dark roof was legacy 270-280; roof spec added to huntington-270-280 brief).
- 2026-12-17: huntington-270-280 launched.
- 2026-12-18: restart; no git (main auto-pushes); interiors/UI lanes (src/world/interiors, src/ui) off-limits.
- ymca r2 ACCEPTED (10/17.9k).
- the-lyra r2 ACCEPTED (12/8.4k).
- symphony-plaza-west ACCEPTED (8/20.0k). Gaps found: w181035323 (station construction site) + w181035479 (verify) added to symphony-station-headhouses brief; NEW brief mass-ave-352-374 (Susan S. Bailis Assisted Living w212126722 + 196–200 St Botolph r15662655-7). Asked main whether South End rows E of Mass Ave (St Botolph 158–203, Albemarle, Blackwood, Wellington, Claremont Park; ~60 unclaimed OSM bldgs) are east's.
- 2026-12-18 RULING (main): South End rows E of Mass Ave are east's, queued last, lean budget (≤10 draws/60k each). Briefs written: st-botolph-east-row (35), albemarle-blackwood (18), wellington-st (27), claremont-park (38). Still unclaimed nearby: Cumberland St 17–31, Greenwich Park 20–40, Columbus Ave 537–569 (not in ruling).
- 2026-12-18: main: Cumberland 17–31, Greenwich Park 20–40, Columbus 537–569 stay legacy (LATER in main tracker).
- symphony-plaza-east r1 (11/20.3k): minor fix (SE slab warm beige vs white NW slab; 234–238 Huntington: warmer terracotta, balconettes, end-bay hoods, entrance pediment; NW stair orientation). w181036055 = separate early-1900s bldg built in SPE module.
- nec-gainsborough-33 r1 (7/2.0k): minor fix (Huntington ground passage opening + gate; banner back onto shared sign atlas, atlas wrap was already fixed 12-17).
- 2026-12-18 BLENDER SWITCH: all geometry in assets/blender/east/<slug>.blend (shop blocks assets/blender/shopblocks/); BLENDER SWITCH block prepended to all 40 briefs + _common.md. Resumed r1 fixes now apply to .blend.
- Integration (13 modules incl. hastings-hall 9/13.8k, huntington-270-280 10/13.2k): clean, no sign-atlas warnings.
- 271/Cohen seam DECIDED: fix huntington-263-289-north (raise the Huntington-front parapet to 9.4 m + Cohen cream band 7.75–9.4 at the NE end; roof deck stays 8.5 m per BPDA). Sent to main to launch.
- symphony-plaza-east r2 (Blender GLB 1.53 MB): fix (wing too dark in GLB, possible sRGB issue flagged to main; pediment relief; add w181035479 to SPE replaces — removed from station-headhouses brief).
- huntington-270-280 r1 ACCEPTED (Blender GLB 1.1 MB, 10/13.6k). Storefronts (Chase, Fenway Realty, property office) modelled in-building. NEC33 agent asked to check the legacy red-brick box at the alley.
- nec-gainsborough-33 r2 ACCEPTED (Blender, 6/2.3k, 399 KB). Red box at alley = 270-280 rear, no action.
- 2026-12-18 GLB darkening = colour space, fixed in main's loader (glb.js restore()). SPE r2 fix amended (no colour retune; revert any compensation). Briefs: keep material names, no compensation.
- hastings-hall r1 (Blender, 11 meshes/18.5k, 0.43 MB): fix (z-fighting shards at St Botolph base, re-pose St Botolph compare, 320 entrance surround/transom/rails; colour after colour-space revert). Front continuity with YMCA excellent; entrance at u 69.7 accepted.
- symphony-plaza-east r3 ACCEPTED (12/21.3k, 1.53 MB). symphony-plaza-east-shops cleared to launch.
- symphony-plaza-west-shops ACCEPTED (Blender, 4/11.5k, 55 KB): Ruby Nails (NW lobby end), Caffè Bene (NW end wrap).
- 2026-12-19 huntington-263-289-north seam fix ACCEPTED (GLB 8/7.6k, 936 KB): front parapet 9.4 m, Cohen band 7.75–9.4 at NE; seam closed (open issue resolved). Follow-up: parapet return 1 bay at Gainsborough corner unless refs show otherwise.
- hastings-hall r2 ACCEPTED (Blender, 11/18.7k, 448 KB). YMCA+Hastings Huntington front complete. St Botolph shards belong to Mugar (other region).
- east-village ACCEPTED (Blender GLB 1.63 MB). Polish nit for later: tower glass paler silvery-grey.
- symphony-plaza-east-shops ACCEPTED (Blender, 2/1.8k, 130 KB): Virtuosity, Rayburn Music (2023 awnings), TECHCTR frieze, unnamed Mass Ave shop. Closed: Lucy/Campus Tan/Galleria/Red Mango (corner demolished, hoarding -> station-headhouses). NEW brief midtown-hotel (r2416083, 220 Huntington, was unclaimed white box).
- 2026-12-19 SCOPE CUT (user via main): fine detail only for NEU main-campus buildings. All non-done east rows -> "simple (scope cut)": existing massing/JS stand-ins kept if height/footprint/colour roughly right. midtown-hotel cancelled. mass-ave-352-374 + nec-slpc wrap up at simple detail; accept on massing/height/colour only.
- 2026-12-19 main: matthews-arena-site approved (NEU). Bailis grey-glass box: covered by mass-ave-352-374 (running, simple) which replaces w212126722 -> red brick; if that agent fails, fallback = one-line re-colour, no agent.
- matthews-arena-site r1 ACCEPTED (fenced excavation, Dec 2026 state).
- mass-ave-352-374 ACCEPTED (simple scope, by main 8335135): Bailis red brick + limestone bands, slate mansard, corner tower; replaces w212126722 (grey-glass box gone).
- nec-slpc ACCEPTED (simple scope, by main dc9890a). EAST: no open items.
- 2026-12-19 FINAL REPORT sent to main. East closed: 19 DONE (incl. 3 shop blocks), 22 simple (scope cut), 1 cancelled, 6 dropped to north.
