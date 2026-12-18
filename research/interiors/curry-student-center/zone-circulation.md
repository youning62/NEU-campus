# Zone brief: vertical circulation: every stair + the glass elevator (`zone_circulation.py`, prefix `VC_`)

Read `zone-common.md` first. Owned file: `assets/blender/interiors/curry-student-center/zone_circulation.py` (create it).
Notes/questions: `circulation-notes.md`. Scratch: `.agent/curry-student-center-circulation/`.

## Geometry source
`plan.json stairs[]` (rect, `rise_dir`, `y0`/`y1` level names, `src`, `conf`) and `elevators[]`. Official QP plan for
`pit_stair` (straight, 8 tread lines), `curved_stair` (arc at the pit's NW corner), `entry_stair` (QP: 6.2 m wide, 3 lanes,
2 intermediate handrails; narrowed to u 7.3..9.6 by the exterior court, see `width_plan`), WP for `wa_tier_steps`;
the rest are lead decisions at the exterior doors. Photos: `img/neu_m041v018x.jpg` + `img/curry-sabo-...jpg` (glass
balustrades with a round steel handrail, dark treads; glazed elevator tower with white mullions),
`img/West_Addition_Curry-e1734502159188.png` (WA stair: **glass treads lit green**, frameless glass balustrades both
sides, steel side stringers, round steel handrails on posts).

## Scope
For every entry in `stairs[]`: treads + risers (count = round(rise / 0.15..0.17); tread depth = rect length / count),
side stringers or cheeks, handrails both sides (`M['steel']` round 0.05 m at 0.9-1.0 m) and glass balustrades where a
side is open (`M['glass']`). Helpers: one `STAIR_VC_<id>` ramp over the flight via `G.ubox_dir(..., rise=rise_dir)`
from `G.Y(y0)` to `G.Y(y1)`; a WALK_ landing at the top where there isn't already floor; COL_ on open sides (the
player must not step off the side of a flight onto a lower floor except at its foot).
1. `pit_stair` (pit 0.0 → upper 1.05, -u): straight, dark treads `M['floor_dark']` with `M['steel']` nosings, glass
   balustrades both sides (it cuts through the bleachers; the quad zone leaves its rect free).
2. `curved_stair` (pit → upper, +v): build it as a fan/arc of 7 treads inside its rect (QP draws an arc); glass
   balustrade on the outer curve, solid inner cheek.
3. `entry_stair` (sill 0.15 → upper 1.05, -v): wide flight with 2 intermediate handrails when wide enough (QP), treads
   `M['floor_tile']`.
4. `sw_steps` (+u), `s_steps` (+v), `court_steps` (court 0.6 → 1.05, +u): short flights, `M['floor_tile']`, handrails.
5b. `wa_quad_s` and `wa_quad_n` (wa_mid 0.6 → upper 1.05, +u, at the gaps of `edge('west_edge')`): 3 risers,
   `M['carpet']` treads, handrails both sides, they are the walk-through between the West Addition and the Indoor Quad.
5. `wa_tier_steps` (wa_low 0.15 → wa_mid 0.6, +u, full length of the tier edge): 3 carpeted risers (`M['carpet']`),
   with 2 handrail posts every ~6 m.
6. `wa_stair` (wa_mid 0.6 → floor1 4.3, +v): the photo's **glass stair**: glass treads (`M['glass']` with a thin
   `M['accent_green']` lit tread edge or a green under-glow strip), steel stringers `M['steel']`, frameless glass
   balustrades both sides with round handrails. Mid landing optional if the run allows (rect is 9.4 m long).
7. **Glass elevator** `elevators[0]` (rect inside the kiosk block): a glazed shaft 0.0..4.6 (`M['glass']` + white
   mullions `M['trim_white']`), cab `M['steel']`, doors facing the upper level, call panel. COL_ around it. The atrium
   zone continues the shaft above 4.6.

## Budget
<= 12k tris.

## Acceptance
- Walk test: every flight can be walked up and down at a normal pace, no snagging, no falling through, top and bottom meet
  the neighbouring floors within 0.02 m; you can't walk off the open side of any flight.
- Shots: (a) WA glass stair from the middle tier (u -1.8, v 26, eye 2.3, yaw 28 = +v), compare with
  `img/West_Addition_Curry...png` → raw `compare-circulation-wa-stair.png`; (b) pit stair from the pit floor (u 18, v 28.7,
  eye 1.7, yaw 118 = -u); (c) entry stair from the entry hall (u 8.4, v 52, eye 1.85, yaw 208 = -v).
