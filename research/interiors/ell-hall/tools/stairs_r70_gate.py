"""r7.0 E3 headroom gate for the two Ell stairs (research/interiors/curry-student-center/r7.0-brief.md §4 E3): headroom >= 2.05
over every tread (pitch line) and landing, from the PLAN and SECTION of the zone_stairs.py constants, before anything is built.
Pure python (no bpy). Same method as stairs_r68_gate.py (r6.8; its scissor STAIR 2 is gone), without the drawings.

  python3 -I research/interiors/ell-hall/tools/stairs_r70_gate.py <repo>

Walk surfaces = landings + pitch lines of the ramps; overheads = every slab / soffit / ceiling / bulkhead / door head that stands
over a walk surface. The built scene is checked again by zone_stairs.headroom_check() (ray casts) in the build log.
"""
import sys, json, pathlib
repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
sys.path.insert(0, str(repo / 'assets/blender/interiors/ell-hall'))
import zone_stairs as Z            # noqa: E402  (constants only; build() needs bpy)

LV = json.loads((repo / 'research/interiors/ell-hall/plan.json').read_text())['levels']
YB, YL = LV['ground'], LV['L2']
R = (YL - YB) / Z.N_RISE
G = Z.GOING

# ---------------------------------------------------------------- east (Stair 1), 8 + 8
YH_E = YB + Z.E_LOW_N * R
vn0, vn1, vs0, vs1 = Z.E_V0, Z.E_SPINE[0], Z.E_SPINE[1], Z.E_V1
UB1 = Z.E_R0
pitch_low_e = lambda u, v: YB + min(max((u - (UB1 - G / 2)) / G, 0), Z.E_LOW_N) * R
pitch_up_e = lambda u, v: YH_E + min(max((Z.E_LAND_U + G / 2 - u) / G, 0), Z.E_UP_N) * R
EAST_WALK = [   # name, u0, u1, v0, v1, y(u, v)
    ('E B landing', Z.E_U0, UB1 - G / 2, vs0, max(Z.cside(Z.E_BOPEN[0]), Z.cside(Z.E_BOPEN[1])) + 0.05, lambda u, v: YB),
    ('E lower flight (pitch)', UB1 - G / 2, Z.E_LAND_U + G / 2, vs0, vs1, pitch_low_e),
    ('E half landing', Z.E_LAND_U, Z.E_U1, Z.E_V0, Z.E_V1, lambda u, v: YH_E),
    ('E upper flight (pitch)', UB1 - G / 2, Z.E_LAND_U + G / 2, vn0, vn1, pitch_up_e),
    ('E "1" landing', Z.E_U0, UB1 - G / 2, Z.E_WV0 - 0.05, vn1, lambda u, v: YL),
]
EAST_OVER = [   # name, u0, u1, v0, v1, underside y(u, v)
    ('hall ceiling', Z.E_U0, Z.E_U1, Z.E_V0, Z.E_V1, lambda u, v: Z.E_CEIL - 0.05),
    ('corridor bulkhead over B (corridor side of v 12.70)', Z.E_BOPEN[0], Z.E_U1, Z.E_V1, 13.2, lambda u, v: YB + Z.GRND_BULK_REL),
    ('"1" door head', Z.E_DOOR[0], Z.E_DOOR[1], Z.E_WV0 - 0.05, Z.E_V0, lambda u, v: YL + Z.E_DOOR_H),
]

# ---------------------------------------------------------------- west (STAIR 2), one straight flight of 16
YS = YL - Z.W_SLAB
YLOW = YB + Z.W_LOW_REL
pitch_w = lambda u, v: YB + min(max((Z.W_B_V + G / 2 - v) / G, 0), Z.W_N) * R
WEST_WALK = [
    ('W B landing', Z.W_U0, Z.W_SU1, Z.W_B_V + G / 2, Z.W_OPEN_V + 0.05, lambda u, v: YB),
    ('W flight (pitch)', Z.W_U0, Z.W_SU1, Z.W_TV - G / 2, Z.W_B_V + G / 2, pitch_w),
    ('W gallery (north of the well)', Z.W_U0, Z.W_GU1, Z.W_GV0, Z.W_TV - G / 2, lambda u, v: YL),
    ('W gallery beside the well', Z.W_PAR[1], Z.W_GU1, Z.W_TV, Z.W_GS, lambda u, v: YL),
]
WEST_OVER = [
    ('gallery slab beside the well (u >= 2.00)', Z.W_SU1, Z.W_GU1, Z.W_TV, Z.W_GS, lambda u, v: YS),
    ('B low ceiling', Z.W_U0, Z.W_SU1, Z.W_B_V, Z.W_OPEN_V, lambda u, v: YLOW - 0.04),
    ('B bulkhead at v 11.25', Z.W_U0, Z.W_SU1, Z.W_B_V - 0.05, Z.W_B_V, lambda u, v: YLOW - 0.04),
    ('vestibule bulkhead at the B opening', Z.W_U0, Z.W_SU1, Z.W_OPEN_V - 0.05, Z.W_OPEN_V + 0.15, lambda u, v: YB + Z.GRND_CEIL_REL),
    ('gallery / stair ceiling', Z.W_U0, Z.W_GU1, Z.W_GV0, Z.W_B_V, lambda u, v: Z.W_CEIL - 0.05),
    ('gallery door head', Z.W_GU1, Z.W_GU1 + Z.T, Z.W_DOOR[0], Z.W_DOOR[1], lambda u, v: YL + Z.W_DOOR_H),
]
EPS = 0.005


def check(walks, overs, step=0.05):
    res = []
    for name, u0, u1, v0, v1, fy in walks:
        best = (1e9, None)
        nu, nv = max(1, round((u1 - u0) / step)), max(1, round((v1 - v0) / step))
        for i in range(nu + 1):
            for k in range(nv + 1):
                u, v = u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * k / nv
                y = fy(u, v)
                hs = [(oy - y, on) for on, a0, a1, b0, b1, f in overs
                      if a0 + EPS < u < a1 - EPS and b0 + EPS < v < b1 - EPS for oy in [f(u, v)] if oy > y + 1e-6]
                if hs:
                    h = min(hs)
                    if h[0] < best[0]: best = (h[0], (round(u, 2), round(v, 2), round(y, 3), h[1]))
        res.append((name, best[0], best[1]))
    return res


def main():
    print(f'r7.0 E3 gate: YB {YB} YL {YL} rise {R:.4f} x {Z.N_RISE}, going {G}; headroom >= {Z.HEADROOM_MIN}')
    allok = {}
    for tag, walks, overs in (('Stair 1 (east, 8 + 8)', EAST_WALK, EAST_OVER), ('STAIR 2 (west, straight 16)', WEST_WALK, WEST_OVER)):
        rs = check(walks, overs)
        ok = all(h >= Z.HEADROOM_MIN for _, h, _ in rs)
        allok[tag] = ok
        print(f'== {tag}: {"PASS" if ok else "FAIL"}')
        for name, h, at in rs:
            print(f'   {name:36s} min headroom {h:6.3f}  at {at}  {"OK" if h >= Z.HEADROOM_MIN else "FAIL"}')
    print(f'   E risers u {Z.E_R0} .. {Z.E_LAND_U} (lower) / {Z.E_LAND_U} .. {Z.E_R0} (upper), half landing y {YH_E:.3f}; '
          f'W risers v {Z.W_B_V} .. {Z.W_TV} ({Z.W_N})')
    print('GATE', 'PASS' if all(allok.values()) else 'FAIL', allok)
    return all(allok.values())


if __name__ == '__main__':
    sys.exit(0 if main() else 1)
