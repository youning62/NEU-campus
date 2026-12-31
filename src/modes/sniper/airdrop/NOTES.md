# 空投 Airdrop — interpretations (owner to confirm)

Choices made while implementing the owner's airdrop spec (2026-12-30) where the spec left room. Numbers live in
`airdropConfig.ts`; the rules summary is in `../README.md` (section 空投 Airdrop).

Already reported to the owner when the work started:
- Match target is score (lobby 目标分数 Score). Normal kill 1. A holder's kill or a kill with the last airdrop round 2.
  Bounty (killing a holder) 2. Both at once give the max, 2 (`points.stackMode: 'max'`; `'sum'` would add them).
- The cap of 1 counts uncollected crates and death drops together.
- A death drop's clock is frozen while it lies on the ground; the drop expires after 30 s.
- A holder cannot pick up a second item. Pickup progress is per player; the first to 1.0 s wins.
- Rifle items (Heavy, Pulse) have 3 rounds and no time limit; Sky Pack 20 s, Shadow Sprint 18 s.
- Shift / F become dash while Shadow Sprint is active (F is not inspect during that time).
- Lobby toggle + `?airdrop=0`; online play is host-authoritative; F9 debug panel (host / single player).

Found during implementation:
1. **Stalemate clock.** It keeps running while a crate or drop is on the map, so after 25 s with no kill a new crate
   comes as soon as the map is clear.
2. **Death drops.** A death drop is always created, even if a crate is already down. The cap only limits new spawns.
3. **Setting name.** The lobby label says Score, but the setting is still called `kills` (`?kills=N`).
4. **Crate collision.** The crate is not solid. Only the 4 boards block bullets, sight and movement.
5. **Bot fights:**
   - On the way to the crate, bots only fight enemies closer than 18 m.
   - At the overwatch spot, they shoot anyone they can see.
   - A contest bot inside the ring stays for the whole 1 s grab.
   - Bots holding Heavy or Pulse still knife enemies who come close.
6. **Scoreboard key.** Hold Q or ` in this version; knives v2 moves it to Tab / `.
7. **Landing area.** Landing is limited to the central lawn and the south brick plaza (23 of 61 grid spots), because
   hedges, benches and kerbs rule out the rest. The crate sits on the drawn surface; the brick paving is 0.15 m above
   the walk ground.
8. **Known rare case (not fixed).** A drop lying on top of a board floats once the board is removed.
9. **Which weapon turns gold.** Sky Pack golds whatever is in hand. Heavy and Pulse gold only the rifle. Shadow Sprint
   golds only the knife.
10. **Naming.** The item id `shadow_blade` comes from the owner's spec (影刃疾走). Its English label is **Shadow Sprint**
    rather than "Shadow Blade", because "Shadow Blade" is an item name in a commercial game and the title of another
    (originality rule for the game modes).
11. **Ring size.** Pickup radius 2.75 m, ring line width 0.22 m.
