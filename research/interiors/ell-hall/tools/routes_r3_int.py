"""Routes for walk_game_r3_int.mjs (the in-game check with the real walkable.heightAt / colliders.resolve):
prints JSON {name: {start_y, want, pts: [[x, z], ...]}} in world coordinates.  python3 -I routes_r3_int.py <repo>
With --probe: prints the r6.2 seam probe instead: {samples: [[u, v, x, z], ...], eu: [dx, dz], ev: [dx, dz]} (Curry plan
u in {3.4, 4.35, 5.2}, v 67.0 .. 72.0 every 0.1 (r6.7: VP - 1.5 .. VP + 3.5); eu / ev = world unit vectors of +u / +v), r6.2-brief E4.
r6.4 (review-r6.3 E4.7): u 2.9 / 5.5 -> 3.4 / 5.6 (u 2.9 is inside the new west nib / Curry west jamb u 2.7-3.16); v range
extended to 72.0 so the probe crosses the held-open leaves (VP + 1.65 .. 3.05) and the door line (VP + 3.05 .. 3.20).
r6.5 (curry-student-center/review-o-r2.md #5 / #7 / #8): leaves VP + 1.20 .. 2.30 (69.70-70.80), door line VP + 2.30 .. 2.45
(70.80-70.95), west nib / jamb face u 3.10. Probe u / v range unchanged (it still crosses leaves and door line).
r6.6 (curry-student-center/review-r6.5.md Ell 4, H6 / H9): u 5.6 -> 5.2 (5.6 is inside the east nib / Curry east jamb from
u 5.57); leaves VP + 1.06 .. 2.14 (69.56-70.64) at u 3.255 / 5.415, door line VP + 2.14 .. 2.29 (70.64-70.79). The CROSS-SEAM
route crosses the seam at u 4.35 (inside 3.4 .. 5.2).
r6.7 (curry-student-center/r6.7-brief.md §4 E2): VP 68.5 -> 63.05 (entry group rigid shift -5.45, V_ENT 57.40 -> 51.95). The
CROSS-SEAM routes start at the new canopy `in` W(3.4, 54.57) = V_ENT + 2.62 and keep the r6.2 V_ENT-relative path through the
inner sliding opening and the lobby; the probe runs v VP - 1.5 .. VP + 3.5 (61.55 .. 66.55). No hard-coded 68.5 is left.
r6.8 (curry-student-center/r6.8-brief.md §4 E2 / E7): the lower level is at F = plan.json levels.ground (-2.14): every 0.15
start / want is F, the probe JSON carries 'floor' (F) for walk_game_r3_int.mjs; Stair 1 / STAIR 2 legs follow the r6.8 stairs
(B u 40.30-41.56 -> "1" door u 40.40-41.30; STAIR 2 scissor U); + routes B -> Stair 1 -> "1" door -> E passage and back,
west vestibule -> STAIR 2 -> gallery -> W passage and back. The #44 seam teleport is gone (ell-hall.js): the tunnel <-> Ell
Ground routes must walk through Curry v 105.45.
r7.0 (curry-student-center/r7.0-brief.md §4 E6 / E7): F = levels.ground = -0.85 (main's grade); Stair 1 8 + 8 (same legs:
B u 40.95 is on the longer B landing u 39.50-42.68); STAIR 2 one straight flight of 16 along the west face u 0.60-2.00
(legs at u 1.3 from the vestibule up to the gallery v 6.4, then east beside the well to u 2.9). Route names keep "r6.8".
"""
import sys, json
args = [a for a in sys.argv[1:] if not a.startswith('--')]
repo = args[0] if args else '.'
sys.path.insert(0, repo + '/assets/blender/interiors/ell-hall')
import georef as G
import zone_tunnel as ZT
C = lambda u, v: G.CW(u, v)
E = lambda u, n: G.T(u, ZT.vax(u) + n)
P = lambda u, v: G.T(u, v)
VP = G.PLAN['tunnel_r3']['portal_v']
F = G.level('ground')                 # r7.0: -0.85 (r6.8 -2.14)
ST1_UP = [E(41.0, 0.0), E(40.95, -1.0), P(40.95, 12.0), P(45.2, 12.0), P(45.2, 10.6), P(40.85, 10.6), P(40.85, 9.6), P(40.85, 8.0)]
PASS_E = [P(40.85, 8.0), P(36.0, 8.0), P(29.5, 8.0), P(27.0, 6.6)]
LOBBY_X = [P(27.0, 6.6), P(20.0, 6.6), P(17.0, 7.8)]
PASS_W = [P(17.0, 7.8), P(10.0, 7.8), P(5.4, 7.6), P(4.3, 7.6), P(2.9, 8.0)]
WST_DN = [P(2.9, 8.0), P(2.9, 6.4), P(1.3, 6.4), P(1.3, 11.8), E(1.3, -1.5), E(1.3, 0.0), E(5.0, 0.0)]   # r7.0 straight flight
TUN_IN = [C(4.35, VP - 0.04), C(4.35, 90.0), C(4.35, 105.45), C(4.6, 110.0), E(5.0, 0.0), E(20.0, 0.0), E(37.5, 0.0), E(41.0, 0.0)]
B = lambda *legs: [p for i, leg in enumerate(legs) for p in (leg if i == 0 else leg[1:])]
R = {}
R['END-TO-END Curry portal -> tunnel -> Ground -> Stair 1 -> E passage -> lobby -> W passage -> W stair -> Ground'] = (F, F, B(TUN_IN, ST1_UP, PASS_E, LOBBY_X, PASS_W, WST_DN))
R['END-TO-END reverse'] = (F, F, B(list(reversed(WST_DN)), list(reversed(PASS_W)), list(reversed(LOBBY_X)), list(reversed(PASS_E)),
                                         list(reversed(ST1_UP)), [E(41.0, 0.0), E(20.0, 0.0), E(5.0, 0.0), C(4.6, 110.0), C(4.4, 105.0), C(4.4, VP + 0.3)]))
# r6.8 E7: the two stair routes on their own (B -> Stair 1 -> "1" door -> E passage, west vestibule -> STAIR 2 -> gallery -> W passage)
R['r6.8 Stair 1: Ground B -> "1" door -> E passage (1.75)'] = (F, 1.75, B([E(41.0, 0.0)], ST1_UP, [P(40.85, 8.0), P(36.0, 8.0)]))
R['r6.8 Stair 1 back: E passage -> "1" door -> B -> Ground'] = (1.75, F, B([P(36.0, 8.0), P(40.85, 8.0)], list(reversed(ST1_UP))))
R['r6.8 STAIR 2: W vestibule -> gallery -> W passage (1.75)'] = (F, 1.75, B([E(1.3, 0.0), E(1.3, -1.5)], list(reversed(WST_DN))[2:], list(reversed(PASS_W))[:3]))
R['r6.8 STAIR 2 back: W passage -> gallery -> W vestibule'] = (1.75, F, B(PASS_W[2:], WST_DN[:-2], [E(1.3, -1.5), E(1.3, 0.0)]))
R['r6.8 tunnel <-> Ell Ground through the old #44 seam (no teleport)'] = (F, F, [C(4.35, 100.0), C(4.35, 105.45), C(4.6, 110.0), E(5.0, 0.0), E(3.4, -0.2), E(5.0, 0.0), C(4.6, 110.0), C(4.35, 100.0)])
# r7.0 E7: tunnel <-> Curry L1 on its own (from the Curry lobby north of the party edge v ~57.4, lane A #46(b), through the
# portal seam VP into the tunnel to v 100 and back; stays south of the Blackman / Ell seam #44(a)(b))
R['r7.0 Curry L1 (VP - 1.5) -> portal -> tunnel v 100 -> back'] = (F, F, [C(4.35, VP - 1.5), C(4.35, VP + 6.0), C(4.35, 100.0), C(4.35, VP - 1.5)])
for eid, eu in (('N1', 19.37), ('N2', 23.22), ('N3', 27.07)):
    ent = [P(eu, -0.25), P(eu, 1.5), P(eu, 3.0)]
    R[f'{eid} -> W passage -> gallery'] = (1.75, 1.75, ent + [P(19.5 if eu < 25 else 25.5, 6.6), P(17.0, 7.8), P(10.0, 7.8), P(5.4, 7.6), P(3.0, 7.6)])
    R[f'{eid} -> E passage -> "1" door'] = (1.75, 1.75, ent + [P(26.5 if eu < 25 else 27.07, 6.6), P(29.5, 8.0), P(40.85, 8.0), P(40.85, 9.6), P(40.85, 10.4)])
R['r2 N1 -> foyer W'] = (1.75, 2.585, [P(19.37, -0.25), P(19.37, 3.0), P(20.22, 7.5), P(20.22, 9.7), P(20.22, 11.5)])
R['r2 N2 -> foyer C'] = (1.75, 2.585, [P(23.22, -0.25), P(23.22, 3.0), P(22.4, 4.0), P(22.4, 6.0), P(23.22, 7.5), P(23.22, 9.7), P(23.22, 11.5)])
R['r2 N3 -> foyer E'] = (1.75, 2.585, [P(27.07, -0.25), P(27.07, 3.0), P(26.22, 7.5), P(26.22, 9.7), P(26.22, 11.5)])
R['r2 foyer -> corridor W'] = (2.585, 2.585, [P(23.22, 11.5), P(12.0, 14.3), P(5.0, 14.3)])
R['r2 foyer -> corridor E'] = (2.585, 2.585, [P(23.22, 11.5), P(34.0, 14.3), P(41.5, 14.3)])
R['Ground junction -> east end (corridor clear of the r2 colliders)'] = (F, F, [E(5.0, 0.0), E(20.0, 0.0), E(45.3, 0.0)])
R['Ground junction -> west vestibule'] = (F, F, [E(5.0, 0.0), E(3.4, -0.2), E(1.2, -0.6)])
# r6.2 (r6.2-brief E4): cross-seam route Curry red-canopy entrance -> vestibule inner sliding opening -> entry lobby ->
# CSC portal (seam VP = tunnel_r3.portal_v) -> tunnel -> v 100 -> back. Stays south of the Blackman/Ell seam (lane A #44
# block, temporary teleport at v 104.4).
# r6.7 (r6.7-brief §2 / §3 C3 / §4 E2): V_ENT 51.95 (Curry zone_l1.V_ENT, NS_wall north face), VP = V_ENT + 11.10 = 63.05.
# Start = the new canopy teleport `in` W(3.4, 54.57) (brief §3 C3: centre of the outer door group V_ENT + 0.97 .. + 4.27);
# the slider / lobby waypoints are the r6.2 ones (V_ENT 57.40) moved rigidly with V_ENT (screen SCR_UNIT moves with V).
# Needs the r6.7 Curry GLB (door gap in WL_e1, slider, lobby / WALK_lobby to 63.05).
V_ENT = 51.95   # src: r6.7-brief §2 (Curry zone_l1.V_ENT)
XSEAM = [C(3.4, 54.57), C(4.9, V_ENT + 2.90), C(5.87, V_ENT + 2.95), C(6.75, V_ENT + 3.75), C(4.35, VP - 2.5), C(4.35, VP + 3.0), C(4.35, 100.0)]
R['r6.2 CROSS-SEAM Curry canopy -> inner sliding opening -> lobby -> portal -> tunnel v 100'] = (F, F, XSEAM)
R['r6.2 CROSS-SEAM reverse: tunnel v 100 -> portal -> lobby -> inner sliding opening -> canopy'] = (F, F, list(reversed(XSEAM)))
if '--probe' in sys.argv:
    import math
    x0, z0 = C(4.35, VP); xu, zu = C(5.35, VP); xv, zv = C(4.35, VP + 1.0)
    nu = math.hypot(xu - x0, zu - z0); nv = math.hypot(xv - x0, zv - z0)
    v0 = VP - 1.5                                   # r6.7 (brief §4 E2): v VP - 1.5 .. VP + 3.5 every 0.1
    smp = [[u, round(v0 + i * 0.1, 2)] + [round(q, 4) for q in C(u, v0 + i * 0.1)] for u in (3.4, 4.35, 5.2) for i in range(51)]
    print(json.dumps({'samples': smp, 'eu': [(xu - x0) / nu, (zu - z0) / nu], 'ev': [(xv - x0) / nv, (zv - z0) / nv], 'floor': F}))
    sys.exit(0)
print(json.dumps({k: {'y0': a, 'want': b, 'pts': [[round(x, 3), round(z, 3)] for x, z in pts]} for k, (a, b, pts) in R.items()}))
