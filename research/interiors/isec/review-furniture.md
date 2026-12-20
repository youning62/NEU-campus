# Review: furniture (r1): ACCEPT

Reviewer: ISEC lead, 2026-12-19.

What I checked:
- the lead's 4-zone scratch build;
- your READY block;
- `compare-furniture-atrium.png` and `compare-furniture-bloom.png`;
- shots f1–f8;
- `walk_full.png`, which is a BFS on the full shared .blend with all COL_ and the player radius.

Results:
- Every in-point reaches every target, and the open areas form one connected region.
- The helix-foot clear zone (3.0 × 2.0 m) is free.
- The circulation hit at (37.69, 8.14) is resolved: it is now 0.79 m from any F_ collider.
- The main in-point has 0.85 m to the nearest F_ collider.
- The shell's concern about main → NW vestibule and main → cafe opening is answered by the full-COL walk test: both are reachable with clear lanes ≥ 1.2 m in `walk_full.png`.
- Placement is from the plan's colour blobs (±0.15 m). In the matched view, the cafe seating, the Bloom chairs N of the flight, the tall tables and the lounge clusters read like the photo.
- Budget: 15.5k tris, 13 materials, 125 COL_.

Accepted as is:
- 10 cafe tables;
- 8 chairs per cluster;
- white pedestals;
- ray-cast lights;
- a plain wayfinding set.

Optional polish, not required:
- loosen the Bloom arcs (±0.4 m jitter in radius and angle, seeded) to match the photo's scatter;
- make 1/3 of the stools pale.

Freeze your file unless a later lead notice asks for a change.
