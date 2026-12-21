# Ruggles upper level (level C): web photo sweep, 2026-12-21

Scope: pre-2025 state of the vault concourse and the flat-truss deck. Questions:
- Q1: FVM bank and customer service (CS) booth.
- Q2: fare-gate line.
- Q3: the long "NORTHEASTERN UNIV / COMMUTER RAIL / ORANGE LINE / BUSWAY" sign (user photo 05).
- Q4: other items.

Images are stored under `research/raw/interiors/ruggles-station/web-2026-12-21/`. That folder is git-ignored. Do not commit it or copy the files into committed paths, because most of them are all-rights-reserved.

About 200 images were kept in total:

| Folder | Files | Notes |
|---|---|---|
| (folder root) | 7 | Commons |
| flickr/ | 120 | Search thumbnails plus 8 large versions |
| subwaynut/ | 48 | |
| huntnews/ | 10 | |
| yelp/ | 7 | |
| gmaps/ | 8 | |
| screens/ | 4 | Google indoor-map screenshots |
| neunews/ | 1 | |

## Conventions

- Plan frame (U, V) as in `uv.py`: +U runs NE along the tracks; +V runs SE across the tracks. The vault axis is Uc(V) = 59.6 − 0.5533(V − 5.7).
- Heading is given as a plan direction (+U, −V and so on).
- Camera poses are estimates from the visible landmarks, about ±3 m.
- Google indoor-map positions were read from Playwright screenshots (1600×1200, map centre at pixel (800, 600), web-mercator), then converted to UV.
  - I checked them against four GTFS elevators: E848, E849, E850 and E851.
  - Google's floor plan is offset by about (−3, −1) in UV, with ±2 m scatter. All "corrected" values below add (+3, +1).

## Per-image list (the useful ones)

### Key images for Q1–Q3

| File | Source | Date | Licence | Shows | Camera (U,V) / heading | Q |
|---|---|---|---|---|---|---|
| huntnews/hn_2023_11_Ruggles_9_16_23_DarinZullo_5.jpg | huntnewsnu.com wp-json media "Ruggles" (Nov 2023 article) | 2023-09-16 | (c) Huntington News | Full-resolution original of user photo 04. Six freestanding "T Tickets" FVMs in a row and a round white booth ("CUSTOMER SERVICE / RUGGLES ... INFORMATION CENTER / mbta.com", green band) at the far-left end. An "ENTER ←" sign hangs above the row. A down escalator is behind a concrete parapet with mesh at right. Dunkin', a "COMMUTER RAIL TRACKS 1&3" sign and history boards are visible beyond the booth at left. | about (43, 19), heading −V (SE), slightly toward −U | Q1 |
| flickr/flickr_54251899550_L.jpg | flickr.com/photos/19144761@N00/54251899550 | 2022-01-23 | All rights reserved | OL gate line from the unpaid side. "ENTER HERE" sign; about 8 stainless gate cabinets; a barred swing gate at the left end; a stainless attendant booth at the right end. A big round column is behind at left; flat truss ceiling; "ORANGE LINE" signs beyond. | about (33, 27), heading −U | Q2 |
| subwaynut/sn_ruggels6.jpg | subwaynut.com/ct/ruggles (Orange Line page) | 2011-06-28 | (c) Jeremiah Cox / SubwayNut | The same gate line from the paid side. "EXIT HERE"; 8 cabinets, 7 aisles; a stainless booth at far left. Beyond the gates: the vault deck with a newsstand/kiosk and shops. | about (23, 28), heading +U | Q2 |
| subwaynut/sn_ruggels15.jpg | same | 2011-06-28 | (c) SubwayNut | Paid side. Elevator (E850) at left; the OL escalator/stair well with a tiled parapet in the centre; the stainless attendant booth beside it; the gates with "EXIT HERE" at right. A "Bank of America" sign is beyond the well. | about (20, 18), heading +U/+V | Q2, Q1 |
| subwaynut/sn_ruggels14.jpg | same | 2011-06-28 | (c) SubwayNut | OL escalator well: concrete parapet plus open mesh fence. The NW wall is a grid of glass block or translucent panels, not clear glazing. | paid side, heading −V | Q4 |
| screens/gmaps_indoor_z21_42.33665_-71.08935.png, gmaps_indoor_z21_crop_gates_fvm.png, gmaps_indoor_z20_*.png | Google Maps indoor map "Level 0" (current data, but the layout predates the 2026 CR gates) | captured 2026-12-21 | Google map data, reference only | Gate line of 8 yellow cabinets along V; an "i" booth at its NW end; a ticket icon; a 6.5 m × 0.9 m fixture (the FVM row) along V; a BoA pylon; a D-shaped kiosk (the CS booth); escalators; elevators; restrooms; a "Convenience Store" strip on the NE side. | plan view | Q1, Q2, Q4 |
| commons_Ruggles_John_Scott.jpg | commons.wikimedia.org/wiki/File:Ruggles_John_Scott.jpg | 2023-11-18 | see Commons page | Vault looking SE. NE side: "Ruggles Pizza & Cafe" on the shutters, with the Tubman monolith in front. SW side: lit Dunkin' Donuts sign and an "ORANGE LINE ♿ →" sign. Oars sculpture; OL totems. Signs "BUSWAY / COMMUTER RAIL TRACK 2" and "COMMUTER RAIL TRACKS 1&3". | about (55, 15), heading +V | Q3, Q4 |
| huntnews/hn_2022_12_IMG_3815.jpeg | huntnewsnu.com (Dec 2022) | 2022-12 | (c) Huntington News | From the bridge looking NW. Hanging sign "↑ ORANGE LINE / ↑ COMMUTER RAIL / BUSWAY ↘" (with ♿ and elevator icons), facing SE. History boards and a Roxbury map; Dunkin' at left (SW side); benches. | about (45, 62), heading −V | Q3, Q4 |
| huntnews/hn_2022_12_IMG_3813.jpeg | same | 2022-12 | (c) Huntington News | OL totem "FORSYTH ST / NORTHEASTERN UNIV →". The bridge side is a low concrete parapet with a tall steel grid and mesh frame, open with no glass. Tiled "ELEVATOR / BUSWAY" shaft (E848); "← BUSWAY" sign. | about (45, 50) | Q4 |
| flickr/flickr_54251710148_L.jpg | flickr.com/photos/19144761@N00/54251710148 | 2022-01-23 | All rights reserved | Vault looking SE. SW side: "COMMUTER RAIL TRACKS 1&3 / ORANGE LINE ←" sign and queue stanchions. NE side: stainless shutters, "BUSWAY / COMMUTER RAIL TRACK 2", "TRACK 2". OL totem in the middle. | about (57, 12), heading +V | Q3, Q4 |
| flickr/flickr_54251725964_L.jpg | flickr.com/photos/19144761@N00/54251725964 | 2022-01-23 | All rights reserved | Oars; Dunkin' kiosk on the right (SW) with stanchions; magenta fascia band. | vault, heading +V | Q4 |
| yelp/yelp_0u6XXDt2hHlcd8w9poV2Ug.jpg | s3-media0.fl.yelpcdn.com/bphoto/0u6XXDt2hHlcd8w9poV2Ug/o.jpg (found via MapQuest listing) | pre-2024 (undated) | (c) Yelp user | OL totem in the foreground. The gates are behind it under an "EXIT HERE" sign, by a big round column. Mesh fence at right; Dunkin' sign at far right. | unpaid deck, heading −U | Q2 |
| gmaps/gm_ruggles_25fd6eed70.jpg | Google Maps place photo (URL in gm_source_urls.txt) | about 2014–16 | (c) contributor | Bank of America ATM pylon directly in front of older FVMs ("USE CharlieTicket HERE", "NO CASH"). Parapet and mesh fence over a drop at right. Metro newspaper box. | near (40, 15), heading −U/−V | Q1 |
| commons_Ed_Markey_E-teXzqWUAARwuw.jpg | Commons (from a Sen. Markey tweet) | 2021-09-07 | see Commons page | Forsyth head: vault and fan lunette at left; white glazed "TRANSIT POLICE REPORTING" booth; BoA ATM far right; stair down at left. Signs "... SHUTTLES ↓ / ... N UNIV ↓" and "EXIT → FORSYTH ST / NORTHEASTERN". | about (50, 15), heading −V | Q4 |
| huntnews/hn_2024_10_MBTAReducedFares_*_1.jpg | huntnewsnu.com | 2024-09-10 | (c) Huntington News | FVM close-up (Tickets, Tap to Ride). | — | Q1 (FVM model) |

### Supporting images

- gmaps/gm_dunkin_f5f530b7c3.jpg and gm_dunkin_480095c6e7.jpg (Kai Malone, May 2022, Google Maps): the Dunkin' kiosk corner.
  - NW face: Dunkin' sign over grilled windows.
  - NE face: lit oval sign over the walk-up window counter.
  - Also visible: a hanging "↙ BUSWAY / ↙ COLUMBUS AVE" sign, an EXIT sign and a magenta fascia band. (Q4)
- gmaps/gm_dunkin_d0756ce26b.jpg: Dunkin' interior.
- gmaps/gm_ruggles_fb62907de6.jpg: oars vault.
- gmaps/gm_ruggles_5ab5cf2806.jpg: OL totem.
- flickr 28303315229 (4 Feb 2017): vault toward the SE, Dunkin' at right, totem, "COLUMBUS AVE / BUSES" sign.
- flickr 26209928038 (2017): toward the Forsyth lunette, with "ORANGE LINE ALL TRAINS" signs and the police booth.
- flickr 40051095092 (2017): ATM in a red frame by the windows.
- flickr 4583189256_L (4 May 2010): Dunkin' front with a "COLUMBUS AVE / BUSES" sign.
- flickr 42545869932_L (Ken Zirkel, 18 May 2018) and 49636050857_L (29 Feb 2020): bridge vault, benches, history boards.
- flickr 13701682694_L (24 Mar 2014): Paul Goodnight relief at the SE portal.
- commons_Ruggles_Paul_Goodnight.jpg (1 Oct 2023): SE portal relief under the fan lunette; mesh-grid side walls, not glass.
- subwaynut/sn_ruggels7–13 (2011): vault, history boards and SE portal.
- subwaynut/sn_ruggels26 (Dec 2011): glazed fan lunette of the vault end, seen from inside.
- subwaynut/sn_ruggels34 (Sep 2025): Dunkin' sign with the magenta band and a CR departure screen. Post-2025, for reference only.
- neunews/nn_2022_03_01_en-route.jpg: SE end of the vault and the history boards.
- commons_MBTA_bus_countdown_displays_at_Ruggles_March_2025.jpg: bus countdown screens.
- commons_Harriet_Tubman_aka_Moses_artwork_*_December_2025.jpg: the granite poem monolith (Samuel Allen).
- yelp_c3oFwaeFANQR7pSMRdJLgQ: a gate line under a low corrugated ceiling with a brick wall. Probably not level C; low confidence.

The full Flickr thumbnail index, with ids, owners and licences, is in flickr/flickr_search_index.txt. Licence code 0 means all rights reserved.

## Findings

### Q1: FVM bank and CS booth (medium confidence)

- Google indoor map (raw → corrected):
  - FVM row: a 6.5 m fixture along V at raw U ≈ 32.1–32.6, V 14.9–21.4. Corrected: U ≈ 35.5, V ≈ 16–22.5.
  - BoA ATM pylon at the NW end: raw (33.0, 13.0), corrected about (36, 14).
  - CS booth: a D-shaped kiosk about 2.5 m across, just SE of the row. Raw (32.6, 23.0), corrected about (35.6, 24.0).
- The row's back is on the NE-end parapet and mesh of the OL north escalator/stair well (ESC137 / S_OLN). The machines face +U (NE), toward the SW column row of the vault, which is about 10 m away.
- Supporting evidence:
  - OSM FVM node (38.0, 19.4) and ATM node (39.5, 16.5) are within 3–4 m.
  - Photo 04 geometry works from a camera at about (43, 19) looking SE: booth at far left, escalator parapet at right, Dunkin' beyond.
  - The old Google photo shows the BoA pylon in front of the FVMs, with a mesh-fenced drop beside them.
- Compared with the current r2.1 build (bank at V 27.5–32.6 facing SW, booth at (33.0, 35.4)): the photos point to a bank about 10 m further NW (V 16–22.5) facing NE, with the booth at about (35.6, 24).

### Q2: fare gates (high confidence for count and orientation; ±2 m for position)

- One OL gate line, pre-2025.
- 8 stainless cabinets (7 aisles), in a line running along V at U ≈ 27.5, V ≈ 24–32. This matches the GTFS OL fare node (29.0, 28.6).
- The paid side is −U (SW): the OL escalator and stair wells and E850.
- A stainless attendant booth stands at the NW end, about (28.6, 23.3).
- A barred swing (accessible) gate is at the SE end.
- From the SE end a barrier runs SE-ward to about (29, 36), closing the paid area against the well strip.
- Signs: "ENTER HERE" on the unpaid face, "EXIT HERE" on the paid face.
- There was no Commuter Rail gate line before 2026; CR was unpaid. The CR gates at (34.6, 34.8) / (32.3, 41.9) opened in August 2026, so leave them out of the pre-2025 state.

### Q3: long hanging sign (medium-high confidence)

- It hangs on the fascia beam between the SW-row columns, under the clerestory, NW of Dunkin' (about V 25–35).
- It faces SW, toward the deck, FVMs and gates. The arrows are: ← Northeastern Univ (NW, toward Forsyth) and → Busway (SE).
- Evidence: the Commons March 2025 frame matches photo 05, and the CS booth and an FVM are visible at its right.
- This confirms the r2.1 placement. The exact V is not pinned down.
- The sign must not sit across a walking path. Hung on the column-row fascia, it sits parallel to the row and clears the walkway.

### Q4: additional items not yet in our notes

- **Transit Police reporting booth:** white and glazed, near the Forsyth head, SW of the vault.
- **Second BoA ATM:** near the Forsyth head at about (60, 12) corrected.
- **Restrooms:** raw about (14–18, 11).
- **NE-side shop row:** stainless roll-down shutters, with "Ruggles Pizza & Cafe" (OSM (62, 38)). The Google "Convenience Store" strip covers corrected U 40–58, V 29–50.
- **Artwork:**
  - Harriet Tubman granite poem monolith in front of the NE shutters.
  - John Scott oars sculpture in the vault.
  - Paul Goodnight ceramic relief over the SE portal.
  - History boards ("Eighteenth and Nineteenth Centuries", "Twentieth Century", Roxbury map) along the bridge.
- **Dunkin' kiosk** (OSM (32.7, 44.5)): walk-up window counter on the NE face; lit signs on the NE and NW faces; grilled windows on the NW face; queue stanchions; magenta fascia band nearby (2022 and later).
- **Bridge and deck sides:** concrete parapet plus a tall steel grid with mesh infill. Open, with no clear glazing (matches the user's statement). Only the vault end lunettes are glazed.
- **Escalator and stair wells:** concrete or tiled parapet with mesh fence above.
- **Hanging signs by era:**
  - 2010–17: "ORANGE LINE ♿ ALL TRAINS →" and "COLUMBUS AVE / BUSES".
  - 2022–24: "↑ ORANGE LINE ↑ COMMUTER RAIL BUSWAY ↘", "COMMUTER RAIL TRACKS 1&3 / ORANGE LINE ←" (SW side), "BUSWAY / COMMUTER RAIL TRACK 2" (NE side) and "↙ BUSWAY ↙ COLUMBUS AVE" (at the Dunkin' corner).
  - Also present: "NO ROLLER BLADING OR SKATEBOARDS" on a column, and green EXIT signs.
- **Furniture:** OL map totems with direction strips; wooden benches; stainless bins; a newsstand/kiosk beyond the gates (2011); bus countdown screens.

## Host notes

| Host | Status |
|---|---|
| flickr.com and live.staticflickr.com | Work. The static host needs a browser user agent and a flickr Referer. |
| subwaynut.com, huntnewsnu.com (wp-json), news.northeastern.edu | Work. |
| Google Maps photos and indoor map (Playwright), lh3.googleusercontent.com | Work. |
| MapQuest, then the Yelp CDN | Works. |
| web.archive.org | Reachable now; not used. |
| commons.wikimedia.org API | Rate-limited (HTTP 429). HTML pages plus Special:FilePath with delays work. |
| Google web/image search | Captcha. |
| Foursquare | Login wall. |
| yelp.com, reddit.com | Site-level block for this IP. |
| universalhub.com, tripadvisor, wikiwand | HTTP 403. |
