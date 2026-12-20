# Region `westvillage` — inventory, assignments, status

Lead: westvillage region lead. Bounds: west of Forsyth St, south of Huntington Ave to Ruggles St / Parker St, plus assigned
outliers north of Huntington (Marino, 407 Huntington) and east of Forsyth (Cabot, Barletta). Centennial Common = core (site-core).
Region kit: `src/world/b/westvillage/_kit/` (index.js = getKit/builder/atlas/sign atlas + re-exports lib/facadeKit; specs.js = WV_SPECS; palette.js = PAL).
Briefs: `research/dispatch/westvillage/<slug>.md` (+ `_common.md`). Aerials: `research/regions/westvillage/aerial_{north,south}.jpg`.

Agents are spawned by main (region leads have no Agent tool); queue order = table order.

| # | slug | name | OSM ids (replaces) | refs | budget | status |
|---|---|---|---|---|---|---|
| 1 | `west-village-h` | West Village H | w87905235, w1008206602, w1008206603, w1008206604 | 15 mapillary | 150k | ACCEPTED (r2) — compares: compare-f1..f5, compare-aerial; 10 calls, 20.3k tris |
| 2 | `marino-center` | Marino Recreation Center | w29871354 | 12 mapillary | 150k | ACCEPTED (r3) — compares f0,f3,f4,f5,aerial; 12 calls, 6.4k tris |
| 3 | `west-village-a-north` | West Village A North | r11777452 | 9 mapillary | 150k | ACCEPTED (r3) — compare-north, compare-f5, compare-f6, compare-inner-esri, compare-aerial; 11 calls, 13.3k tris; on wvBand+wvSiding (join checked) |
| 4 | `west-village-a-south` | West Village A South | r11777451 | 21 mapillary | 60k | ACCEPTED (r2) — compare-f1..f8, aerial, night; 10 calls, 16.5k tris |
| 5 | `west-village-b` | West Village B | w29842451 | 12 mapillary | 60k | ACCEPTED (r2) — compare-quad-commons, compare-tower-west-commons, compare-aerial; 10 calls, 11.2k tris; SE entrance unverified |
| 6 | `west-village-c` | West Village C | w29621703 | 18 mapillary | 60k | ACCEPTED (r2, auto) — private stripe #b26a50/#934f3d 0.45 m, glass #34495a; 11 calls, 18.1k tris |
| 7 | `west-village-e` | West Village E | w29611936 | 12 mapillary | 60k | ACCEPTED (r2) — compare-f1 x2, f2 x2, f3, aerial, night-se; 11 calls, 11.1k tris; SE corner windows missing (minor) |
| 8 | `west-village-f` | West Village F | w240326472 | 22 mapillary | 60k | ACCEPTED (r1) — compare-f2-lawn, f5-leon-ne, aerial, night; 8 calls, 10.0k tris; minor: lawn glass pale, windows regularised |
| 9 | `west-village-g` | West Village G | w87905237 | 34 mapillary | 60k | ACCEPTED (r1) — compare-f13-368772954575007, f11, f5, f13-291248599329170, aerial, night; 8 calls, 19.1k tris; private salmon #cf987c (not wvBand); nit: coursing faint |
| 10 | `west-village-garage` | West Village Parking Garage | w181031026 | 5 mapillary | 60k | ACCEPTED (r2, auto, Blender GLB; 657b200) — brick apron at openings, garden polygon hidden, top-down aerial; deck 8.7 m; 9 calls |
| 11 | `willis-hall` | Willis Hall | w29860318 | 5 mapillary | 60k | ACCEPTED (r2) — compare-f2, compare-f1, compare-aerial; 9 calls, 9.4k tris |
| 12 | `behrakis-center` | Behrakis Health Sciences Center | w240326471 | 13 mapillary | 60k | ACCEPTED (r2) — compare-f2,f3,f4,f5, aerial, night-commons; 12 calls, 9.6k tris |
| 13 | `ryder-hall` | Ryder Hall | w240326474 | 11 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-north-commons, f1-north-nw, f2-west-leon, f2-sw-door, f3-south-sw, aerial, night-north; 10 calls, 52.3k tris; material follow-ups: light pyramid glass, brick recheck |
| 14 | `shillman-hall` | Shillman Hall | w29574944 | 10 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-arc-commons03, sw-tower-commons01, f1-29372103415746208, aerial, night; 11 calls, 18.7k tris; optional: darker glass/brick |
| 15 | `nightingale-hall` | Nightingale Hall | w88149479 | 15 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-forsyth-arc-s, ne-pavilion, f6-entrance, f4-awning, aerial, night-forsyth; 8 calls, 23.2k tris; optional: lighter glass, brick recheck, thin banners |
| 16 | `lake-hall` | Lake Hall | w88149480 | 6 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-corner-commons, f4-greenleaf, f5-leon-41a, f5-leon-entrance, aerial, night-corner; 11 calls, 47.4k tris, 1.1 MB |
| 17 | `holmes-hall` | Holmes Hall | w88149478 | 4 mapillary | 60k | ACCEPTED (r2, auto, Blender GLB) — segmental brick heads, unverified text removed; 11 calls, 35.9k tris |
| 18 | `meserve-hall` | Meserve Hall | w29650860 | 5 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-west-f10, west-f12, west-sw-f13, west-commons, south-mural, south-b60, se-commons, aerial; 12 calls, 41.3k tris |
| 19 | `heating-plant` | Northeastern Central Heating Plant (41 Leon St) | w29650865 | 1 mapillary | 60k | brief ready |
| 20 | `knowles-center` | Knowles Center (School of Law) | w29738909 | 10 mapillary | 60k | ACCEPTED (r2, auto) — compare-north-commons, f2, f1 x2, aerial, night |
| 21 | `stearns-center` | Stearns Center | w181027880 | 7 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-f3 x2, f2, f1, aerial; 9 calls, 9.5k tris; brick #d0cfca (Dockser family) |
| 22 | `cargill-hall` | Cargill Hall | w181027878 | 6 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-w-portal, wsw, nnw, huntington, n-mural, aerial, night-nw; 10 calls, 1.7k tris |
| 23 | `kariotis-hall` | Kariotis Hall | w181027881 | 5 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-sw x2, se, leon, aerial, night-plaza; 10 calls, 12.1k tris; optional: warmer stone |
| 24 | `dockser-hall` | Dockser Hall (School of Law) | w181027879 | 9 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-south, forsyth-north, forsyth-terrace, west, south-night, aerial; 10 calls, 12.3k tris; material tweak: darker strip glass |
| 25 | `cabot-center` | Cabot Physical Education Center | w29572600 | 15 mapillary | 60k | ACCEPTED (r2, Blender GLB) — compare-f5_3, f3_0, f0_0, aerial, night; 10 calls, 400 KB; nits: collage graphic, glass flat |
| 26 | `barletta-natatorium` | Barletta Natatorium | w181029628 | 9 mapillary | 60k | brief ready |
| 27 | `407-huntington` | 407 Huntington Avenue | w29615859 | 20 mapillary | 60k | ACCEPTED (r2, auto, Blender GLB) — brick #ad9c7f, limestone #c2bba9, arched W entrance, split roof; 12 calls, 34.1k tris |
| 28 | `rubenstein-hall` | Rubenstein Hall | r64073 | 26 mapillary | 60k | ACCEPTED (r1, Blender GLB) — compare-f5, court, f8, f9, aerial, night; 12 calls, 22.4k tris; optional: bigger limestone arch entrance, dark roof |
| 29 | `burstein-hall` | Burstein Hall | w29742597 | 6 mapillary | 60k | brief ready |
| 30 | `westvillage-landscape` | WV Quadrangle, courtyards, pitch, garage roof garden, lawns | – | aerial | 80k | brief ready |
| 31 | `marino-huntington-shops` (shop block) | Tatte, Anna's Taqueria, Wollaston's@-120,-61 | claimsPois | marino refs | 20k | ACCEPTED (r2, auto) — Anna's shown vacant, hidesAreas + paving |
| 32 | `westvillage-campus-shops` (shop block) | Dunkin', Subway, Wollaston's@-243,273, Santander, University Pizza, BoA ATM, Visitor Center | claimsPois | host refs | 25k | brief ready (late: needs hosts) |

## Notes / findings
- West Village A–H are **buff cast-stone** with blue-glass curtain bays (round 1 had red brick — wrong).
- BPDA models spanning several OSM buildings: A North+A South (BOS-XQKI8); E+garage+Behrakis (BOS-JWFTR); Kariotis+Dockser (BOS-VQO95); Cabot+Barletta (BOS-3IVZN); Lake/Nightingale/Holmes/Meserve (BOS-ZXZ8N, BOS-Y4TEM); Rubenstein+Burstein (BOS-QZZ5E).
- Cargill Hall BPDA height only 9.6 m (OSM est. 12) — verify.
- `tools/check-overlaps.py`: 0 overlaps (checked vs core Forsyth Building / Latinx, north 140 The Fenway, fenway MFA — all outside this region).

## Review log

- 2026-12-16: west-village-h, marino-center, west-village-a-north running. Early look at WV H compare-f2: massing, curtain wall + white precast low wing, bay counts good; game glass greyer/less reflective than the teal-blue reference (minor; revisit at final review).
- Open: legacy `src/world/campusSouth/landscape.js` still scatters trees/benches/planters in this region (REGIONS box −360..−130 × 110..390) — will double up with `westvillage-landscape`; ask main to disable that region once the landscape module lands.
- Review 1: marino-center → fix (dark teal reflective glass + thin silver mullions; fewer, set-back round columns at the curved corner; Gainsborough wing ribbon windows + recessed storefront piers + warmer precast; model the granite NEU sign wall forecourt; re-shoot). marino-huntington-shops cleared to launch.
- Review 1: west-village-h → fix (teal glass with a light line at every floor; podium step + fascia; north wing roof equipment; re-shoot f1 + aerial).
- Review 1: west-village-a-north → fix (less saturated salmon + horizontal coursing joints; rebuild the 2-storey portal with a grey metal-clad drum and glazed strip; light-framed ground glazing; white-banded glazed bays at the inner arc ends; walkable entrance; re-shoot f5/north/f6). Finding: WV is NOT uniformly buff. A North = salmon cast stone, H = white precast + teal glass. Added PAL.wvSalmon / wvWhite / wvTeal.
- Review 2: west-village-h → ACCEPTED (non-blocking: re-shoot f1 from the stored pose; ground storey could read darker).
- Review 2: marino-center → minor fix (facadeKit glass day-emissive washes out the dark teal: use a private dark glass material; near-black storefront glass on the Gainsborough ground floor). Geometry accepted; auto-accept once re-shot.
- Review 1: west-village-b → fix (uniform salmon with fine joints instead of contrasty stripes; thinner set-back mansard; lighter silver/louvred glass tower; lighter storefront; verify the entrance face; roof equipment).
- marino-center ACCEPTED (glass fix done: private #22383a glass with 0.06 day emissive). WV A North r2 → final minor fix (bigger soffit + siding drum; shop glazing base strip; paler glass), accept on completion.
- west-village-b ACCEPTED (r2).
- Review 1: marino-huntington-shops → small fix (Anna's vacant per Nov 2026 imagery: no sticker or label, keep the claim; hide the grass + pave in front of Wollaston's/Tatte), accept on completion. Patio furniture stays in the shop block.
- Review 1: willis-hall → fix (recount east bays (~11–12 per row vs 9); ground floor = recessed entrance + canopy, not storefront; wing in the same white masonry; dark joint strip ~2.5 m wide; warmer white).
- willis-hall ACCEPTED (r2). The agent's rectified count (7 openings per row; the wide windows have light side panes) corrected my 11–12 estimate.
- Integration check (2026-12-17): ground+buildings+streetscape+region:westvillage+shopblocks builds and renders with no page errors. Per-module: behrakis 12, marino 12, A-N 11, A-S 11, B 10, E 13 (over the 12-call budget, raise at review), G 8, H 10, willis 9, marino-shops 3 draw calls. Whole scene in this --only set: 135 calls, 1.31M tris.
- Review 1: west-village-a-south → small fix (f3 ground floor = punched paired windows, not storefront; white frames + pale glass; grey metal-siding passage walls; slightly stronger banding). Accept on completion. A North follow-up: start the side-wall windows above 23 m where A South abuts.
- Review 1: behrakis-center → small fix (check BPDA roof levels inside its own footprint; dark metal fascia over the colonnade). The two ground defects (asphalt drawn where a brick drive is; stray dark arc) were added to the westvillage-landscape brief.
- behrakis-center ACCEPTED (BPDA in its footprint: 36.0 m roof, penthouse added; dark fascia).
- west-village-a-north side-wall follow-up done (plain wall to 22.94 m; check-sw-partywall.png) → fully accepted. Requested knowles-center for the free slot.
- west-village-a-south ACCEPTED (r2).
- Kit: promoted A South's banded salmon stone and grey siding into _kit builtins `wvBand` / `wvSiding` (aliases 'wvasBand' / 'wvasSiding', so A South is unchanged; verified with a join shot). Asked for A North to switch 'wvaStone' → 'wvBand' so the join matches. Future WV A–G agents: use `wvBand` when the photos show banded salmon stone.
- Review 1: west-village-e → small fix (faceted bay windows on the NE block; dark, deeper Leon St soffit). Accept on completion. Note: WV E reads as red-brown brick in its photos (not salmon stone); the agent's material is fine.
- west-village-e ACCEPTED (r2): faceted bays on storeys 3–8 (storey 2 is the recessed base), dark soffit. Open minor item: SE corner windows.
- knowles-center r1 reviewed (compare-north-commons, f2, f1 x2, aerial, night): massing, bays, glazed-brick piers good. Fix: roof near-white→dark membrane; entrance bay glass too pale/flat→dark reflective with mullion grid; strip glass contrast; darker granite steps. Auto-accept on fix.
- west-village-f r1 accepted: buff cast stone #cbbd9f (not salmon), massing/aerial match. Minor open: lawn glass too pale, stagger regularised.
- west-village-c r1 reviewed (f6, f0, f5, quad-commons, aerial): massing/curve/tower good. C is red-brown banded brick, darker than A N/S wvBand salmon → keep private material. Fix list sent; auto-accept on fix.
- 2026-12-18: knowles-center r2 + west-village-c r2 auto-accepted; A North switched to wvBand/wvSiding. Running: G, Cabot, Shillman, Ryder, Nightingale, Lake.
- cabot-center r1 reviewed (f5_1, f5_3, f3_0, f0_0, aerial): steel+glass hall on cream base, massing good. Fix list sent; interior door trigger at (-16.0,21.8) vs exterior door at ~(-12.3,22.4) → move exterior door. Auto-accept on fix.
- west-village-g r1 accepted (keeps private #cf987c, slightly more orange than wvBand). Nit: coursing faint.
- 2026-12-18: BLENDER SWITCH — all geometry now in assets/blender/westvillage/<slug>.blend → assets/glb/westvillage/. _common.md + all briefs updated. Resumed: cabot (fixes + door u≈15.7), shillman, ryder, nightingale, lake, 407-huntington.
- cabot-center r2 (Blender) accepted; clerestory request dropped (f0_0 white wall = Barletta block in front). Door 2.7 m from interior trigger (r=4) OK.
- shillman-hall r1 (Blender) accepted; optional material tweak (glass ~#3b5670, brick ~#7d3a2c).
- ryder-hall r1 (Blender) accepted; material-only: pyramid glass light ~#b9c9d2, brick recheck after colour-space fix (~#94553f).
- nightingale-hall r1 (Blender) accepted. Flagged to lake-hall: jagged brick patches on neighbour in compare-f4-awning.
- 407-huntington r1 (Blender) reviewed (f0, f6, f7, f1, aerial): massing/towers good; fix brick colour + W entrance; auto-accept.
- marino-huntington-shops r1 fix auto-accepted (17 accepted).
- 407-huntington r2 auto-accepted. meserve-hall brief updated for Blender (cluster with nightingale/lake) and sent.
- Running: lake, meserve, holmes, rubenstein. Next slot: west-village-garage.
- lake-hall r1 accepted. Jagged brick traced to nightingale (z-fight at distance) → nightingale reopened, small fix. South Leon entrance: owner by footprint (w88149480 Lake vs w88149478 Holmes).
- Jagged brick = pipeline artifact (--only stub drew OSM box + GLB still loaded → z-fight); fixed by main in main.js/build.mjs. Nightingale back to ACCEPTED; trim offset kept. Integration-check note: include neighbours in --only, or rely on the stub fix.
- holmes-hall r1 reviewed (f1 x3, aerial, night): fix window heads + remove unverified frieze text; Meserve height vs Holmes party wall forwarded to meserve agent.
- rubenstein-hall r1 accepted; optional: limestone arched entrance enlarge, roof ~#55585a.
- 2026-12-19 scope: NEU buildings detailed (main-path visibility first, no polish rounds for minor ornament/unseen faces); campus-shops simple. _common.md + campus-shops brief updated. Garage running.
- meserve-hall r1 accepted (Holmes party wall agreed, 16.5 m).
- holmes-hall r2 committed → auto-accepted.
- west-village-garage r1: Leon face good; fix lawn (hidesAreas) + redo top-down aerial; deck 8.7 m for landscape.
- kariotis-hall + dockser-hall running; stearns next.
- dockser-hall r1 accepted; material-only glass tweak (~#3b5a66).
- west-village-garage r2 auto-accepted (657b200); stearns + cargill running.
- kariotis-hall r1 accepted.
- stearns-center r1 accepted.
- cargill-hall r1 accepted; stearns brick now #d0cfca.
