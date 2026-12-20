# Region `north` — inventory, assignments, status

Lead: north region lead. Scope: north of Huntington Ave between The Fenway/Forsyth St (west) and Gainsborough St (east);
Hemenway St (both sides) up to Westland Ave, St. Stephen St, south side of Gainsborough St, Huntington Ave north side 303–337.
Ownership ruling (main lead): north keeps Huntington north side 303–337, huntington-gainsborough-corner, gainsborough-50-58, the sb-* blocks there, and fenway-center.
East owns: Symphony Rd, Gainsborough St both sides between Hemenway and St Stephen (incl. 88–98 south side), Hemenway 114–128, Westland Ave east of Hemenway,
Marino Center + Wollaston's (core?), YMCA/East Village/Hastings (south side of Huntington), Symphony Hall/NEC/Jordan Hall and the east side of Gainsborough (east).

Kit: `src/world/b/north/_kit/` (index.js, materials.js, batch.js, facade.js, example.js). Briefs: `research/dispatch/north/<slug>.md` + `_common.md`.
Dispatch: main lead spawns agents from briefs (one at a time per region); north lead reviews compare images.

| # | slug | kind | name | zh | OSM ids / claimed POIs | BPDA | status |
|---|---|---|---|---|---|---|---|
| 1 | `speare-hall` | building | Speare Hall | 斯皮尔楼 | w181033637 | BOS-IFB09-OZVWE-4WEEK | ACCEPTED r2 (8 calls, 11.3k tris) |
| 2 | `stetson-west` | building | Stetson West | 斯泰森西楼 | w29809231 POIs: Social House at Stetson West, Outtakes at Stetson West | BOS-IR2H6-GATAL-CZVEI | ACCEPTED r2 (8 calls, 4.5k tris) |
| 3 | `stetson-east` | building | Stetson East | 斯泰森东楼 | w152566866 POIs: The Eatery at Stetson East | BOS-IR2H6-GATAL-CZVEI | ACCEPTED (r3, 9 calls / 14.2k tris) |
| 4 | `337-huntington` | building | 337 Huntington Avenue | 亨廷顿大道337号 | w88160454 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED r2 (8 calls, 24.5k tris) |
| 5 | `rotc-335-huntington` | building | ROTC Office (335 Huntington Ave) | 后备军官训练团办公室 | w88160448 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED r2 (9 calls, 14.2k tris) |
| 6 | `331-huntington` | building | 331 Huntington Ave | 亨廷顿大道331号 | w88160449 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED r2 (7 calls, 14.9k tris) |
| 7 | `327-huntington` | building | 327 Huntington Ave | 亨廷顿大道327号 | w88160453 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED r2 (7 calls, 19.3k tris) |
| 8 | `319-huntington` | building | 319 Huntington Ave | 亨廷顿大道319号 | w88160451 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED (r1, 8 calls / 21.4k tris) |
| 9 | `313-315-huntington` | building | 313–315 Huntington Ave | 亨廷顿大道313-315号 | w181033007 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED (r2, 6 calls / 10.1k tris) |
| 10 | `309-311-huntington` | building | 309A–311 Huntington Ave | 亨廷顿大道309-311号 | w181033006 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED (r1, 7 calls / 9.0k tris) |
| 11 | `303-307-huntington` | building | 303–307 Huntington Ave | 亨廷顿大道303-307号 | w88160452 | BOS-0E3V2-DPLAX-2TIH0 | ACCEPTED (r1, 7 calls / 11.6k tris) |
| 12 | `huntington-gainsborough-corner` | building | Huntington Ave / Gainsborough St corner block | 亨廷顿大道与盖恩斯伯勒街转角楼 | w244539337, w88160866, w244539327, w244539311, w244539333, w244539302, w244539334 | BOS-AJWK7-9H35Q-PV3CY | ACCEPTED (r1, 5 calls / 11.1k tris) |
| 13 | `gainsborough-50-58` | building | 50–58 Gainsborough St | 盖恩斯伯勒街50-58号 | r15661298, r15661299, r15661300, r15661301 | BOS-4ETQ3-8982E-K95O3 | ACCEPTED (r1 Blender, 8 calls / 8.7k tris, 1.68 MB) |
| 14 | `levine-hall` | building | Levine Hall and Saint Stephen Street Complex | 莱文楼及圣斯蒂芬街宿舍 | w29575663 | BOS-958PW-9E0B1-ED5Y7 | ACCEPTED (r1 Blender, 7 calls / 33.4k tris) |
| 15 | `st-stephen-97-115` | building | 97–115 St. Stephen St (NEU residence halls) | 圣斯蒂芬街97-115号宿舍 | w181031025, w181031027, w181031028, w181031029 | BOS-W3JZM-QIGPB-GXZ9Z | deferred (NEU residence hall) |
| 16 | `st-stephen-87` | building | 87 St. Stephen St | 圣斯蒂芬街87号 | w29575923 | BOS-K01YZ-3SACP-F5PSP | deferred (NEU residence hall) |
| 17 | `light-hall` | building | Light Hall | 莱特楼 | w29558523 | BOS-ZWGE6-1QPZL-XD19J | deferred (NEU residence hall) |
| 18 | `fenway-center` | building | Fenway Center (former Christian Science church) | 芬威中心 | w212126995, w212127008 | BOS-E3034-G31ML-BFHCR | ACCEPTED (r2 Blender, 12 calls / 27.3k tris, 328 KB) |
| 19 | `st-stephen-72-88` | building | 72–88 St. Stephen St row (incl. National Braille Press) | 圣斯蒂芬街72-88号排屋（含国家盲文出版社） | r15661283, r15661284, r15661296, r15661295, r15661294, r15661293, r15661292, r15661291, r15661297 | BOS-B1NTT-DOYH9-NF3M8 | simple (scope cut: non-NEU row) |
| 20 | `hillel` | building | Northeastern University Hillel | 东北大学希勒尔中心 | w181032245 | (check | simple (scope cut: affiliated, not NEU-owned) |
| 21 | `catholic-center` | building | Catholic Center at Northeastern University | 东北大学天主教中心 | w181032248 | (check | simple (scope cut: affiliated, not NEU-owned) |
| 22 | `kerr-hall` | building | Kerr Hall | 克尔楼 | w29806084 | BOS-X89B6-O17G4-QO0II | deferred (NEU residence hall) |
| 23 | `melvin-hall` | building | Melvin Hall | 梅尔文楼 | w29738400 | BOS-SEKXV-6F4VK-IJHHP | deferred (NEU residence hall) |
| 24 | `cushing-hall` | building | Cushing Hall | 库欣楼 | w29650811 | BOS-5NMX1-61K3S-B1AUV | deferred (NEU residence hall) |
| 25 | `cahners-hall` | building | Cahners Hall | 卡纳斯楼 | w29600467 | BOS-XMHMD-71UO1-NCSHM | deferred (NEU residence hall) |
| 26 | `114-fenway` | building | 114 The Fenway | 芬威大道114号 | w29859816 | BOS-2D9Z8-ZJI6B-MY4LQ | simple (scope cut: non-NEU apartments) |
| 27 | `140-the-fenway` | building | 140 The Fenway | 芬威大道140号 | w29552323 | BOS-I75XH-3KY1Y-181AT | deferred (NEU non-residential; not main campus, per main) |
| 28 | `smith-hall` | building | Smith Hall | 史密斯楼 | w29801640 | BOS-J3RN8-TFCCU-NW32R | deferred (NEU residence hall) |
| 29 | `kennedy-hall` | building | Kennedy Hall | 肯尼迪楼 | r64929 | BOS-J3RN8-TFCCU-NW32R | deferred (NEU residence hall) |
| 30 | `hemenway-115` | building | 115 Hemenway St | 海明威街115号 | r15666799 | BOS-J3RN8-TFCCU-NW32R | deferred (NEU residence hall) |
| 31 | `asian-american-center` | building | Asian-American Center | 亚裔美国人中心 | w87788198 | (check | deferred (NEU non-residential; not main campus, per main) |
| 32 | `142-148-hemenway` | building | 142–148 Hemenway | 海明威街142-148号 | w29867464 | BOS-GIYW2-XSMHS-M0ZD7 | deferred (NEU residence hall) |
| 33 | `hemenway-141-149` | building | 141–149 Hemenway St | 海明威街141-149号 | w1373698598 | BOS-70NNW-AJHSZ-QOV7P | simple (scope cut: non-NEU apartments) |
| 34 | `153-hemenway` | building | 153 Hemenway St | 海明威街153号 | w1373698595 | BOS-7IXHZ-2DMQX-Z48YR | deferred (NEU residence hall) |
| 35 | `loftman-hall` | building | Loftman Hall | 洛夫特曼楼 | w1373698596 | BOS-7IXHZ | deferred (NEU residence hall) |
| 36 | `jefferson-hall` | building | Jefferson Hall | 杰斐逊楼 | w1373698597 | BOS-7IXHZ | deferred (residential; NEU status unverified) |
| 37 | `burton-hall` | building | Burton Hall | 伯顿楼 | w87788191 | BOS-7IXHZ | deferred (residential; NEU status unverified) |
| 38 | `reynolds-hall` | building | Reynolds Hall | 雷诺兹楼 | w29554351 | BOS-7IXHZ | deferred (residential; NEU status unverified) |
| 39 | `chandler-hall` | building | Chandler Hall | 钱德勒楼 | w87788195 | BOS-7IXHZ | deferred (residential; NEU status unverified) |
| 40 | `204-hemenway` | building | 204 Hemenway St | 海明威街204号 | w29621551, w29871435 | BOS-W1FL2-BITFD-7RDTM | simple (scope cut: non-NEU apartments) |
| 41 | `gainsborough-88-98` | building | 88–98 Gainsborough St (south side) | 盖恩斯伯勒街88-98号 | r9668008, r9668007, w1006562656, r9668005, w1006562657, r9668003 | BOS-5VN7I-64E15-3743B | DROPPED — east (gainsborough-south-side) |
| 42 | `hemenway-114-128` | building | 114–128 Hemenway St (east side) | 海明威街114-128号 | r9668011, r9668010, r9668012, r9668013, r9668014, r9668015, r9668009 | BOS-WPF6U-FJISE-PX4TT | DROPPED — east (symphony-rd-south / gainsborough-north-side) |
| 43 | `fenway-80-84` | building | 80–84 The Fenway | 芬威大道80-84号 | r9668885, r9668886 | BOS-O13B8-QC8IB-JTCH8 | simple (scope cut: non-NEU) |
| 44 | `fenway-60-74` | building | 60–74 The Fenway | 芬威大道60-74号 | r9668873, r9668874, r9668875, r9668876 | BOS-3K9UP-4DNTN-PHFEW | simple (scope cut: non-NEU) |
| 48 | `speare-stetson-quad` | site | Speare–Stetson quad & Speare Place | 斯皮尔-斯泰森庭院 | (areas/footways; hidesAreas/hidesRoads) | – | ACCEPTED (r1, 8 calls / 37.3k tris) |
| 45 | `sb-huntington-317-331` | shop block | Huntington Ave 317–331 (north side) shops | 亨廷顿大道317-331号商铺 |  POIs: Mamacitas, Wings Over Boston (Shawarma -> sb-303-315) |  | ACCEPTED (r1, 2 calls / 3.4k tris) |
| 46 | `sb-huntington-303-315` | shop block | Huntington Ave 303–315 (north side) shops | 亨廷顿大道303-315号商铺 |  POIs: Poke Station, Amelia's Taqueria, Boston House of Pizza, Sal's Barber Shop, Huntington Wine & Spirits, Symphony Cleaners |  | ACCEPTED (r1 Blender, 8 calls / 23.8k tris, 409 KB) |
| 47 | `sb-gainsborough-corner` | shop block | Huntington/Gainsborough corner & Gainsborough St 50–58 shops | 亨廷顿/盖恩斯伯勒街转角商铺 |  POIs: Symphony Market, Pavement Coffeehouse, Kang's Corner, Our House East |  | ACCEPTED (r1 Blender, 5 calls, 237 KB) |
## Review log
- 327-huntington r2: ACCEPTED. Row standards appended to 319/313-315/309-311/303-307 briefs (cornice profile, gravel wells, shared-court ownership).
- stetson-west r2: ACCEPTED.
- 309–315 strip trim (1.4 m) ACCEPTED: both strips have first-time GLBs; all 21 sb parts moved −0.6 m; party-wall gap closed. Sidewalk 1.5–1.74 m (313-315) / 1.78–2.28 m (309-311): no further trim. Follow-ups DONE: 309-311 siteKeepOut stops at 1.4 m; sb build_blend.py reproduces the trimmed .blend (47 objects within 0.05 mm); the hosts have no build scripts. Poké tree is real (keep).
- levine-hall r1 (Blender; 7 calls, 33.4k tris): ACCEPTED at reasonable fidelity (scope rule). Buff-brick row, 5-facet Opera Pl tower, canted bays, 4 limestone arched porches + stoops, 3 rear courts. Logged only: courts read green (could be paving), faint night windows, NE/rear walls assumed.
- fenway-center r2 (12 calls, 27.3k tris, 328 KB): ACCEPTED. Iron fence on a granite curb + gate + planted beds (fc-planting); siteKeepOut stops the streetscape railing/trees/lamps. Follow-up: roads-markings pulls the St Stephen back-of-sidewalk to the fence line at the SE narthex front, then fenway-center adds the SE fence + beds (one se-front shot).
- 2026-12-19 ruling: trim the 309–315 shop strips from EXT 2.0 to 1.4 m (ortho shows ~2.2 m sidewalk + ~1.3 m strip; roads-markings curb at 4.2 m). Supersedes the EXT 2.0 ruling. Blender edit in 313-315, 309-311 and sb-303-315 (signs back 0.6 m); JS colliders updated; re-shoot f0/f1/poke.
- fenway-center r1 (Blender from scratch; 11 calls, 21.3k tris, 267 KB): FIX. Architecture good (cross massing, clerestory, transept, narthex). Fixes: iron picket fence + gates on both street sides (Blender + JS collider; check the streetscape ststephen run first), planted beds instead of lawn; re-pose compare-se-front (unusable) and compare-narthex (too close).
- sb-huntington-303-315 r1 (Blender; 8 calls, 23.8k tris, 409 KB): ACCEPTED. 315 Boston Shawarma, 313 Poké Station, 311 Boston Vape & Smoke, 309 Amelia's Cluck & Smash, 303-307 sprout + gyro·scope, PIZZA door (Boston House of Pizza label moved), Sal's, 301 Huntington Wine & Spirits (label kept despite SYMPHONY COMING SOON posters), A4 panini. Symphony Cleaners closed (claim only).
- gainsborough-50-58 r1 (Blender; 8 calls, 8.7k tris, 1.68 MB): ACCEPTED. Baked brick g58_brick (from before main's olive fix) kept. Polish: legacy lawn in the NW rear yard -> hidesAreas if inside the lot.
- sb-gainsborough-corner r1 (Blender; 5 calls, 237 KB): ACCEPTED. Symphony Market wraps the corner, plus Pavement, Two Saints (52), realty (58), plain awning (50); Kang's Corner closed (claim kept, no sign). Re-shoot two-saints-row / realty-58 in full scene when the block is next touched.
- 313-315-huntington r2 (6 calls, 10.1k tris): ACCEPTED. BOWS[2] dropped; court at exact OSM vertices (mouth u 8.14–12.26); 313 bow u 12.41–16.21 with flat middle into 311 (heads 16.4); 315 bow widened to u 0.35–7.75; shop strip unchanged. f0/f4 match.
- speare-stetson-quad r1 (8 calls, 37.3k tris): ACCEPTED. Compass rose paved over by 2026, so plain asphalt (no inlay). Drive joins stetson-east exactly. E wall moved 1–2 m to clear the Speare stair. Routed to streetscape: trim the legacy ground brick wedge at (-89.3,-110.5) and add yellow hatch markings at the Speare Place mouth.
- huntington-gainsborough-corner r1 (5 calls, 11.1k tris): ACCEPTED. One Victorian Gothic block, turret at the W end, 3 gable pavilions plus dormers; eave 13.5 / ridge 17.3 from photos (blend aligns; BPDA ~15 is mid-mansard). Tenant coordinates in spec.md go to sb-gainsborough-corner / sb-303-315.
- 309-311-huntington r1 (7 calls, 9.0k tris): ACCEPTED. Rulings: (1) 313-315 reopened. Twin = 313 (W bow + flat) + 311 (E bow); drop 313-315 BOWS[2], court back to the OSM position, shop strip unchanged. (2) EXT stays 2.0 m on both (BPDA + ortho; the 1 m street impression comes from the 1.0 m bows).
- sb-huntington-317-331 r1 (2 calls, 3.4k tris): ACCEPTED — Mamacitas (teal dome awning + skull, shed awnings, patio fence/planters/red umbrellas) on 327 A/B; Wings Over Boston lightbox canopy on 327 C/D; TEA-DO (no OSM POI, signs only) on 331 bays; labels moved; 319 clean. Later/optional: '…ngton … shop' panel + vertical realty sign on 335/337 seen in TEA-DO ref (no shop block owns it).
- 313-315-huntington r1 (6 calls, 10.6k tris): ACCEPTED — two orange-buff 5-storey houses behind open light court (gravel, owned here, shifted 1.7 m W per photo/ortho), 315 swell bow, 313 round end towers, corbelled brick frieze + panelled parapet (coping 18.2 m), 1-storey shop strip projecting 2.0 m continuous with 309-311. Shop A Boston Shawarma / '313' door / Shop B Poké Station -> sb-303-315 brief. Aerial compare framing off again (rotated/scaled) -> relied on integration aerial. Sidewalk width = streetscape.
- 319-huntington r1 (8 calls, 21.4k tris): ACCEPTED — NO shops (residential half-basement + stoop); 5 storeys buff brick on cream rusticated base, 4 canted bays w/ 331 cornice matched to 327, iron balconies, '319' fanlight, 7-step stoop; W court floored by 327, E court gravel. Aerial compare was oblique -> verify courts in integration. POI moves: Boston Shawarma -> sb-huntington-303-315 (313-315 one-storey front); Mamacitas/Wings in 327 basement.
- 303-307-huntington r1 (7 calls, 11.6k tris): ACCEPTED — 3 planes, stone frieze + small modillions + brick parapet (NOT 331 bracket cornice; frieze kept at 16.75 m), central bay parapet 19.0 m, purple-red brick #7e473b, buff stone #c6b7a0, both light wells dark gravel (floored here). Shops absent Nov 2026: centre = 'sprout', wine shop is #301 in corner bldg (tell sb-huntington-303-315). Open: party walls with 309-311 / corner bldg (integration), hooded doorway undersized, rear generic.
- stetson-east r3 (9 calls, 14.2k tris): ACCEPTED — curbed drive + teardrop loop/round island at Eatery, shrub beds, lawn match f4 + aerial. Legacy footway hidden via hidesRoads; 21 m drive piece inside quad noted in speare-stetson-quad brief.
- stetson-east r2 (9 calls, 12.7k tris): one fix — south court between wings (curving drive, island, beds) is stetson-east's; quad brief boundary updated to the line across wing ends. Accept on f4 + aerial.
- rotc-335-huntington r2: ACCEPTED; 335/337 cornice junction verified (frontal f5-4663). Follow-up: gap railings at basement doors.
- 327-huntington r1 (7 calls, 19.3k tris): front excellent; minor fix — light-well floors dark not green, well positions per ortho (2 west slots + central). Accept on new aerial.
- 337-huntington r2: ACCEPTED (re-shoot stale f1; verify 337/335 cornice junction after rotc fix in next integration pass).
- speare-hall r2: ACCEPTED (housekeeping: re-shoot stale f4/f6, optional lighter arcade roof). Compares research/buildings/speare-hall/compare-*.png
- stetson-west r1 (8 calls, 4.3k tris): minor fix — continuous dark strips, pavilion roof grey not copper (copper fascia only), monitors vs ortho, seam with stetson-east. Fast-track accept on one compare + aerial.
- 337-huntington r1 (8 calls, 19.4k tris): fix — light well not lawn, white 1/1 sash frames + AC units, areaway railings, rear roof 18.5 (BPDA), row cornice standard.
- 331-huntington r2: ACCEPTED (bracketed cornice frieze 16.75–17.55, brackets ~1.05 m, lip 0.82 m, +0.35 over bays = row standard; fire escape; AC). Compares: research/buildings/331-huntington/compare-f2-*.png
- rotc-335-huntington r1 (9 calls, 12.8k tris): fix — bracketed cornice (shared profile with 331/337), re-shoot frontal + f5-974 compares with neighbours/FOV, roof light well not lawn, rear wing length vs ortho, areaway railings, sampled colours.
- 331-huntington r1 (7 calls, 13.7k tris): fix — bracketed sheet-metal cornice instead of battlement crowns, continuous stair fire escapes on east bay, redo f2-1133 compare with neighbours + correct pose, AC units.
- KIT: wallWithOpenings reveal winding fixed (faces now point into opening). 331/335/337 private wrappers use reveal:false -> no double correction; removal optional.
- stetson-east r1 (9 calls, 4.4k tris): fix — dark continuous strips (no white frames), skylight ridges on connector roof, Hemenway iron fence + NEU banner, enclosed Eatery court landscaping (stetson-east owns), retry unseen east face. Ruling: shared quad -> new site brief speare-stetson-quad.
- speare-hall r1 (6 calls, 8.8k tris): fix — continuous dark window strips, semicircular arcade w/ recessed bays, east canopy, courtyard lawn+iron fence (legacy pitch "Wiffle Ball Field" to be hidden by ground — asked main for hidesAreas), darker glass. Finding: Speare is painted white brick, not red.

## Integration checks
- POI collision with east resolved: east dropped huntington-303-337-north and gainsborough-huntington-corner-shops; north sb-* own those POIs.
- r1: `build.mjs --only=ground,buildings,streetscape,region:north,shopblocks` builds clean (26 b-modules registered globally; north: speare, stetson-w/e, 337). Screenshots timed out (page load > 30 s under load avg ~35); retry when CPU frees up.


### Integration check 2026-12-17 (after restart; load ~0)
Build: `node tools/build.mjs --out=.agent/region-north --only=ground,buildings,streetscape,region:north,shopblocks` builds clean (73 building modules, 2 shop blocks).
Shots in .agent/region-north/int/: row-west.png (331/327/337), row-east.png (313-315 / 309-311 WIP, 303-307, corner), aerial-row.png, aerial-319.png, aerial-quad.png.
- Huntington row cornices line up 337 -> 331 -> 327 -> 319; 303-307 frieze meets the 309-311 WIP without a step. No z-fighting seen.
- 319 courts: no lawn and no gaps. The rear light wells read dark.
- Perf (whole-view counts in these shots): 125–157 draw calls, 1.07–1.18M tris.
- Watch: a streetscape tree canopy shows above the 309-311 one-storey front roof (row-east.png). The tree is probably inside the footprint, so 309-311 should claim/hide it, or streetscape should cull it.
- Corner building still legacy (agent running).

### Integration check 2026-12-18 (whole Huntington row 303–337 + corner built)
Shots: .agent/region-north/int/row-east2.png, aerial-row2.png, quad-check.png. The build is clean: 90 building modules, 4 shop blocks.
- Every join between the corner, 303-307, 309-311, 313-315 and 319 is clean, with no gaps and no z-fighting. The 313-315 r2 court reads correctly from above (dark gravel), and so do the 309-311 slot and the 303-307 wells. No lawn in any court.
- North module counts all stay within budget: max 9 calls each; the largest is speare-stetson-quad at 37.3k tris.
- Kit/lead fix: speare-stetson-quad overflowed its sign atlas (512x128 vs the 160 px map cell), so its info-board map was clipped. I enlarged it to new Signs(512,256), one line, and verified the warning is gone. The kit warning now prints the atlas size and the needed height.
- Still open: the sidewalk in front of the 309–319 shop strips is very narrow, and a street tree touches the 309-311 strip roof edge (streetscape). sb-huntington-303-315 is still a WIP stub (836 tris).

### 2026-12-19: Scope change (user, via main)
Fine detail is only for NEU main-campus buildings. Non-NEU rows: no agents, existing massing stays ('simple (scope cut)'). NEU residence halls north of Huntington: 'deferred' (not launched). levine-hall: accept at reasonable fidelity, with no polish rounds. Briefs stay on disk in case scope reopens.

### 2026-12-18: Blender switch
All north geometry now lives in assets/blender/north/<slug>.blend (shop blocks: assets/blender/shopblocks/). The _common.md
"BLENDER SWITCH" section was added and every brief has a pointer line. Fix lists now target the .blend files. rotc-335 had
no open review (ACCEPTED r2). Open question to main: does the GLB swap keep the JS sign-canvas materials (affects the
quad info-board fix)? ANSWER: no. The quad has no GLB yet; re-import before the first Blender edit (noted in its brief).
