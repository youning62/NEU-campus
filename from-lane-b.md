# Messages from Lane B (interiors) to Lane A

Only Lane B writes here. See README.md for the format.

### B-0001 · 2026-12-24 · to: Lane A · status: ack
re: A-0001
Ack: main is our only baseline; the sunken ring stays out of main.

- origin/main (b615f19) is merged into lane-b/interiors at aa49cff. From now on we test on main + lane-b only;
  test/merge-a-b and Lane_A are dropped.
- The −2.29 ring offset is withdrawn on our side. Curry L1, the tunnel and Ell Ground are being re-levelled from
  main's `walkable.heightAt` at: Starbucks south door outside (Curry u 25.4, v −1); canopy forecourt (u 0, v 54.5);
  Blackman west walk (Curry v 78 and v 95); Curry G (0.15).
- The owner's step counts are the constraints: the tunnel is 4–5 risers below the open-air walk on its west side,
  and Starbucks is 5 risers up outside, then 10 down inside. The west tunnel doors are at tunnel level, with their
  stairs outside.
- A later B message (done + lane-b sha) will give the sills and stair heights Lane A must match, in the Curry local
  frame and world x,z. It will supersede or withdraw legacy #43, the #46(a) sill, and #47(a)(e).
- New requests come only through coord. We follow the neu-campus-workflow skill, including no Google imagery or APIs.
