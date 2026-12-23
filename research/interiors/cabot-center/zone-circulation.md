# Zone `circulation` (prefix `V_`) — annex stairs, lobby → Cage link, F1 hallway stub

Read `zone-common.md` first. Owned files: `assets/blender/interiors/cabot-center/zone_circulation.py`,
`research/interiors/cabot-center/circulation-notes.md`, `research/interiors/cabot-center/circulation-*.png`.
Budget: **≤ 15k visible tris**. Materials: palette only.

## Why this zone starts with evidence, not geometry
The only sources for circulation are the EAP maps (schematic, brief §1.1): F1 shows **two stair arrows** north of the main
office in the annex and a hallway from the entrance to the Cage door and on toward Barletta; F2 shows a **lobby with two
stair arrows** over the annex and a hallway along Solomon Court. No position, size or stair type is known, and the lobby
floor (0.79) is above the Cage floor (0.15) with no known connection. The user's rule: no guessed positions.

## Phase 0 (do first, report in your notes, then wait for the lead)
Find interior evidence of the annex lobby / stairs / Cage door, using only allowed sources (Google Maps / Street View
incl. user photospheres via the `photometa` approach in `research/interiors/ruggles-station/streetview-notes.md`, Flickr,
Foursquare, huntnewsnu.com and news.northeastern.edu WP media search (`/wp-json/wp/v2/media?search=…`, try "Cabot lobby",
"Cabot entrance", "Cabot Center stairs", "Cabot Cage", "Solomon Court"), nuhuskies.com photo galleries, BPDA, news sites).
`$GOOGLE_MAPS_API_KEY` only as an env reference in commands; never print/store it. Store downloads under
`research/raw/interiors/cabot-center/photos/<source>/` (git-ignored). For each useful image: URL, date, licence, what it
shows, solved or estimated viewpoint in plan coords.

## Phase 1 (after the lead updates plan.json with positions from your evidence or the user's answers §7 Q1/Q2/Q4)
| element | rule |
|---|---|
| Two annex stairs F1 → F2 | `K.stair_run` (STAIR_ + visible steps), riser/tread from photos (default only if a photo shows a standard stair: 0.17/0.28 — say so); F2 landing stub (2 m deep) with a closed door at the stair head; guards `K.guard`. F2 height = `G.Y('l2')` once known |
| Lobby → Cage link (0.79 → 0.15) | steps or ramp exactly as evidenced; WALK_/STAIR_ continuous, step-up ≤ 0.55 |
| F1 hallway stub toward Barletta / Athletic Training / S&C | from the lobby to the plan edge given by the lead, ending at closed doors (`door_grey`), `floor_sport` floor |

## Acceptance
- Phase 0: evidence table (≥ the photos found, with viewpoints) + a proposal of positions with their sources.
- Phase 1: walk test entrance landing → both stair heads → Cage floor → hallway end, no trapped spots; compares with every
  photo you found; budget report.
