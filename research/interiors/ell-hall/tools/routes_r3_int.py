"""Routes for walk_game_r3_int.mjs (the in-game check with the real walkable.heightAt / colliders.resolve):
prints JSON {name: {start_y, want, pts: [[x, z], ...]}} in world coordinates.  python3 -I routes_r3_int.py <repo>"""
import sys, json
repo = sys.argv[1] if len(sys.argv) > 1 else '.'
sys.path.insert(0, repo + '/assets/blender/interiors/ell-hall')
import georef as G
import zone_tunnel as ZT
C = lambda u, v: G.CW(u, v)
E = lambda u, n: G.T(u, ZT.vax(u) + n)
P = lambda u, v: G.T(u, v)
VP = G.PLAN['tunnel_r3']['portal_v']
ST1_UP = [E(42.0, 0.0), E(43.0, -1.0), E(43.1, -2.4), P(45.2, 12.0), P(45.2, 10.5), P(43.14, 10.6), P(43.14, 9.6), P(43.14, 8.0)]
PASS_E = [P(43.14, 8.0), P(36.0, 8.0), P(29.5, 8.0), P(27.0, 6.6)]
LOBBY_X = [P(27.0, 6.6), P(20.0, 6.6), P(17.0, 7.8)]
PASS_W = [P(17.0, 7.8), P(10.0, 7.8), P(5.4, 7.6), P(4.3, 7.6), P(1.3, 7.6)]
WST_DN = [P(1.3, 7.6), P(1.3, 9.0), P(1.3, 11.6), E(1.3, -0.5), E(2.6, 0.0), E(5.0, 0.0)]
TUN_IN = [C(4.35, VP - 0.04), C(4.35, 90.0), C(4.35, 105.45), C(4.6, 110.0), E(5.0, 0.0), E(20.0, 0.0), E(37.5, 0.0), E(42.0, 0.0)]
B = lambda *legs: [p for i, leg in enumerate(legs) for p in (leg if i == 0 else leg[1:])]
R = {}
R['END-TO-END Curry portal -> tunnel -> Ground -> Stair 1 -> E passage -> lobby -> W passage -> W stair -> Ground'] = (0.15, 0.15, B(TUN_IN, ST1_UP, PASS_E, LOBBY_X, PASS_W, WST_DN))
R['END-TO-END reverse'] = (0.15, 0.15, B(list(reversed(WST_DN)), list(reversed(PASS_W)), list(reversed(LOBBY_X)), list(reversed(PASS_E)),
                                         list(reversed(ST1_UP)), [E(42.0, 0.0), E(20.0, 0.0), E(5.0, 0.0), C(4.6, 110.0), C(4.4, 105.0), C(4.4, VP + 0.3)]))
for eid, eu in (('N1', 19.37), ('N2', 23.22), ('N3', 27.07)):
    ent = [P(eu, -0.25), P(eu, 1.5), P(eu, 3.0)]
    R[f'{eid} -> W passage -> gallery'] = (1.75, 1.75, ent + [P(19.5 if eu < 25 else 25.5, 6.6), P(17.0, 7.8), P(10.0, 7.8), P(5.4, 7.6), P(3.0, 7.6)])
    R[f'{eid} -> E passage -> "1" door'] = (1.75, 1.75, ent + [P(26.5 if eu < 25 else 27.07, 6.6), P(29.5, 8.0), P(43.14, 8.0), P(43.14, 9.6), P(43.14, 10.4)])
R['r2 N1 -> foyer W'] = (1.75, 2.585, [P(19.37, -0.25), P(19.37, 3.0), P(20.22, 7.5), P(20.22, 9.7), P(20.22, 11.5)])
R['r2 N2 -> foyer C'] = (1.75, 2.585, [P(23.22, -0.25), P(23.22, 3.0), P(22.4, 4.0), P(22.4, 6.0), P(23.22, 7.5), P(23.22, 9.7), P(23.22, 11.5)])
R['r2 N3 -> foyer E'] = (1.75, 2.585, [P(27.07, -0.25), P(27.07, 3.0), P(26.22, 7.5), P(26.22, 9.7), P(26.22, 11.5)])
R['r2 foyer -> corridor W'] = (2.585, 2.585, [P(23.22, 11.5), P(12.0, 14.3), P(5.0, 14.3)])
R['r2 foyer -> corridor E'] = (2.585, 2.585, [P(23.22, 11.5), P(34.0, 14.3), P(41.5, 14.3)])
R['Ground junction -> east end (corridor clear of the r2 colliders)'] = (0.15, 0.15, [E(5.0, 0.0), E(20.0, 0.0), E(45.3, 0.0)])
R['Ground junction -> west vestibule'] = (0.15, 0.15, [E(5.0, 0.0), E(3.4, -0.2), E(1.2, -0.6)])
print(json.dumps({k: {'y0': a, 'want': b, 'pts': [[round(x, 3), round(z, 3)] for x, z in pts]} for k, (a, b, pts) in R.items()}))
