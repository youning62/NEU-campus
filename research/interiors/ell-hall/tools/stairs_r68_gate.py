"""r6.8 E3 feasibility gate for the two Ell stairs (research/interiors/curry-student-center/r6.8-brief.md §4 E3a / E3b):
headroom >= 2.05 over every tread (pitch line) and landing, from the PLAN and SECTION of the zone_stairs.py constants,
before anything is built. Pure python (no bpy); draws the plan and the sections with PIL.

  python3 -I research/interiors/ell-hall/tools/stairs_r68_gate.py <repo> [<outdir>]
      outdir default: <repo>/research/raw/interiors/ell-tunnel/r68   (reference images stay under research/raw/)

The model below is the stair geometry as zone_stairs.py builds it (walk surfaces = landings + pitch lines of the ramps;
overheads = every slab / soffit / ceiling / bulkhead / door head that stands over a walk surface). The built scene is
checked again by zone_stairs.headroom_check() (ray casts) in the build log.
"""
import sys, json, pathlib
repo = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else repo / 'research/raw/interiors/ell-tunnel/r68'
sys.path.insert(0, str(repo / 'assets/blender/interiors/ell-hall'))
import zone_stairs as Z            # noqa: E402  (constants only; build() needs bpy)

LV = json.loads((repo / 'research/interiors/ell-hall/plan.json').read_text())['levels']
YB, YL = LV['ground'], LV['L2']
R = (YL - YB) / Z.N_RISE
G = Z.GOING

# ---------------------------------------------------------------- east (Stair 1)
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

# ---------------------------------------------------------------- west (STAIR 2)
YH_W = YB + Z.W_LOW_N * R
YS = YL - Z.W_SLAB
YLOW = YB + Z.W_LOW_REL
pitch_low_w = lambda u, v: YB + min(max((Z.W_B_V + G / 2 - v) / G, 0), Z.W_LOW_N) * R
pitch_up_w = lambda u, v: YH_W + min(max((v - (Z.W_HV - G / 2)) / G, 0), Z.W_UP_N) * R


def up_soffit(u, v):
    """underside of the band-B upper-flight step blocks (zone_stairs: solid to YB north of the B landing, down to the low
    ceiling over it) -> only the part over the B landing is an overhead"""
    return YLOW


WEST_WALK = [
    ('W B landing', Z.W_U0, Z.W_AU1, Z.W_B_V + G / 2, Z.W_OPEN_V + 0.05, lambda u, v: YB),
    ('W lower flight (pitch, band A)', Z.W_AU0, Z.W_AU1, Z.W_HV - G / 2, Z.W_B_V + G / 2, pitch_low_w),
    ('W half landing', Z.W_U0, Z.W_AU1, Z.W_HN, Z.W_HV, lambda u, v: YH_W),
    ('W upper flight (pitch, band B)', Z.W_U0, Z.W_BU1, Z.W_HV - G / 2, Z.W_TV + G / 2, pitch_up_w),
    ('W top landing', Z.W_U0, Z.W_AU1, Z.W_TV, Z.W_TS, lambda u, v: YL),
    ('W walkway over band A', Z.W_SP[0], Z.W_AU1, Z.W_GS, Z.W_TV, lambda u, v: YL),
    ('W gallery', Z.W_U0, Z.W_GU1, Z.W_GV0, Z.W_GS, lambda u, v: YL),
]
WEST_OVER = [
    ('gallery slab (north of the well)', Z.W_U0, Z.W_GU1, Z.W_GV0, Z.W_HN, lambda u, v: YS),
    ('gallery slab over the half landing (band A)', Z.W_AU0, Z.W_GU1, Z.W_HN, Z.W_GS, lambda u, v: YS),
    ('well parapet on the spine line (hangs to the slab underside)', Z.W_SP[0], Z.W_SP[1], Z.W_HN, Z.W_HV, lambda u, v: YS),
    ('walkway slab', Z.W_AU0, Z.W_AU1, Z.W_GS, Z.W_TV, lambda u, v: YS),
    ('top landing slab', Z.W_U0, Z.W_AU1, Z.W_TV, Z.W_TS, lambda u, v: YS),
    ('B low ceiling', Z.W_U0, Z.W_AU1, Z.W_B_V, Z.W_OPEN_V, lambda u, v: YLOW - 0.04),
    ('band A bulkhead at v 11.25', Z.W_AU0, Z.W_AU1, Z.W_B_V - 0.05, Z.W_B_V, lambda u, v: YLOW - 0.04),
    ('upper-flight steps over B', Z.W_U0, Z.W_BU1, Z.W_B_V, Z.W_TV, up_soffit),
    ('vestibule bulkhead at the B opening', Z.W_U0, Z.W_AU1, Z.W_OPEN_V - 0.05, Z.W_OPEN_V + 0.15, lambda u, v: YB + Z.GRND_CEIL_REL),
    ('gallery / stair ceiling', Z.W_U0, Z.W_GU1, Z.W_GV0, Z.W_TS, lambda u, v: Z.W_CEIL - 0.05),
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
                # strictly inside an overhead (5 mm): an overhead whose edge lies ON the walk area's edge line is a wall
                # beside the flight (e.g. the corridor-side wall at v 12.70), not something over it
                hs = [(oy - y, on) for on, a0, a1, b0, b1, f in overs
                      if a0 + EPS < u < a1 - EPS and b0 + EPS < v < b1 - EPS for oy in [f(u, v)] if oy > y + 1e-6]
                if hs:
                    h = min(hs)
                    if h[0] < best[0]: best = (h[0], (round(u, 2), round(v, 2), round(y, 3), h[1]))
        res.append((name, best[0], best[1]))
    return res


def main():
    print(f'r6.8 E3 gate: YB {YB} YL {YL} rise {R:.4f} x {Z.N_RISE}, going {G}; headroom >= {Z.HEADROOM_MIN}')
    allok = {}
    for tag, walks, overs in (('E3a Stair 1 (east)', EAST_WALK, EAST_OVER), ('E3b STAIR 2 (west)', WEST_WALK, WEST_OVER)):
        rs = check(walks, overs)
        ok = all(h >= Z.HEADROOM_MIN for _, h, _ in rs)
        allok[tag] = ok
        print(f'== {tag}: {"PASS" if ok else "FAIL"}')
        for name, h, at in rs:
            print(f'   {name:36s} min headroom {h:6.3f}  at {at}  {"OK" if h >= Z.HEADROOM_MIN else "FAIL"}')
    # flights: rise / going / count
    print(f'   flights: E {Z.E_LOW_N} + {Z.E_UP_N} (risers u {Z.E_R0} .. {Z.E_LAND_U}), half landing y {YH_E:.3f}; '
          f'W {Z.W_LOW_N} + {Z.W_UP_N} (risers v {Z.W_B_V} .. {Z.W_HV} | {Z.W_HV} .. {Z.W_TV}), half landing y {YH_W:.3f}')
    draw(out)
    print('GATE', 'PASS' if all(allok.values()) else 'FAIL', allok)
    return all(allok.values())


# ---------------------------------------------------------------- drawings (PIL)
def draw(outdir):
    from PIL import Image, ImageDraw
    outdir.mkdir(parents=True, exist_ok=True)
    S = 90                                                          # px per metre

    def plan(fname, u0, u1, v0, v1, rects, lines, title):
        W, H = int((u1 - u0) * S) + 40, int((v1 - v0) * S) + 60
        im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
        P = lambda u, v: (20 + (u - u0) * S, 40 + (v - v0) * S)
        for (a0, a1, b0, b1, fill, lab) in rects:
            d.rectangle([P(a0, b0), P(a1, b1)], fill=fill, outline='black')
            if lab: d.text((P(a0, b0)[0] + 3, P(a0, b0)[1] + 3), lab, fill='black')
        for (pts, col) in lines:
            d.line([P(*p) for p in pts], fill=col, width=1)
        for u in range(int(u0) + 1, int(u1) + 1):
            d.text((P(u, v0)[0] - 6, 22), f'{u}', fill='grey')
        for v in range(int(v0) + 1, int(v1) + 1):
            d.text((2, P(u0, v)[1] - 5), f'{v}', fill='grey')
        d.text((20, 4), title, fill='black')
        im.save(outdir / fname)

    def section(fname, a0, a1, y0, y1, polys, lines, title, axis):
        W, H = int((a1 - a0) * S) + 40, int((y1 - y0) * S) + 60
        im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
        P = lambda a, y: (20 + (a - a0) * S, 40 + (y1 - y) * S)
        for pts, fill in polys:
            d.polygon([P(*p) for p in pts], fill=fill, outline='black')
        for pts, col in lines:
            d.line([P(*p) for p in pts], fill=col, width=2)
        for a in range(int(a0) + 1, int(a1) + 1):
            d.text((P(a, y0)[0] - 6, H - 14), f'{axis} {a}', fill='grey')
        for y in range(int(y0), int(y1) + 1):
            d.line([P(a0, y), P(a0 + 0.1, y)], fill='grey'); d.text((2, P(a0, y)[1] - 5), f'{y}', fill='grey')
        d.text((20, 4), title, fill='black')
        im.save(outdir / fname)

    # ---- east plan
    rE = [(Z.E_WU0, Z.E_WU1, Z.E_WV0, Z.cside(Z.E_WU1), (235, 235, 235), None),
          (Z.E_U0, Z.E_R0, vs0, vs1, (200, 230, 255), 'B landing (YB)'),
          (Z.E_R0, Z.E_LAND_U, vs0, vs1, (255, 240, 200), f'lower flight {Z.E_LOW_N}, rises +u'),
          (Z.E_LAND_U, Z.E_U1, Z.E_V0, Z.E_V1, (255, 210, 200), 'half'),
          (Z.E_R0, Z.E_LAND_U, vn0, vn1, (255, 240, 200), f'upper flight {Z.E_UP_N}, rises -u'),
          (Z.E_U0, Z.E_R0, vn0, vn1, (210, 255, 210), '"1" landing (1.75)'),
          (Z.E_U0, Z.E_LAND_U, Z.E_SPINE[0], Z.E_SPINE[1], (120, 120, 120), None),
          (Z.E_DOOR[0], Z.E_DOOR[1], Z.E_WV0, Z.E_V0, (60, 160, 160), None),
          (Z.E_BOPEN[0], Z.E_BOPEN[1], Z.E_V1, Z.cside(Z.E_BOPEN[1]), (60, 120, 220), None)]
    lE = [([(Z.E_R0 + G * k, vs0), (Z.E_R0 + G * k, vs1)], 'black') for k in range(Z.E_LOW_N)]
    lE += [([(Z.E_LAND_U - G * k, vn0), (Z.E_LAND_U - G * k, vn1)], 'black') for k in range(Z.E_UP_N)]
    lE += [([(u, Z.cside(u)) for u in (38.0, 46.5)], 'blue'), ([(38.0, 9.75), (39.3, 9.75)], 'grey')]
    plan('gate_plan_E_stair1.png', 38.0, 46.6, 9.2, 13.4, rE, lE,
         'r6.8 E3a Stair 1 plan (Ell u ->, v down): hall u 39.50-45.84; "1" door u 40.40-41.30 (teal), B opening 40.30-41.56 (blue); blue line = corridor north face')
    # ---- west plan
    rW = [(Z.W_U0, Z.W_GU1, Z.W_GV0, Z.W_HN, (230, 230, 230), 'gallery 1.75'),
          (Z.W_AU0, Z.W_GU1, Z.W_HN, Z.W_GS, (230, 230, 230), None),
          (Z.W_U0, Z.W_AU1, Z.W_B_V, Z.W_OPEN_V, (200, 230, 255), 'B landing'),
          (Z.W_AU0, Z.W_AU1, Z.W_HV, Z.W_B_V, (255, 240, 200), 'A: lower 10, rises -v'),
          (Z.W_U0, Z.W_BU1, Z.W_HV, Z.W_TV, (255, 225, 180), 'B: upper 14, rises +v'),
          (Z.W_U0, Z.W_AU1, Z.W_HN, Z.W_HV, (255, 210, 200), 'half -0.52'),
          (Z.W_U0, Z.W_AU1, Z.W_TV, Z.W_TS, (210, 255, 210), 'top landing 1.75'),
          (Z.W_SP[0], Z.W_SP[1], Z.W_HN, Z.W_TV, (120, 120, 120), None),
          (Z.W_RED[0], Z.W_RED[1], Z.W_HN - Z.T, Z.W_TS + Z.T, (220, 60, 60), None),
          (Z.W_U0, Z.W_RED[1], Z.W_HN - Z.T, Z.W_HN, (220, 60, 60), None)]
    lW = [([(Z.W_AU0, Z.W_B_V - G * k), (Z.W_AU1, Z.W_B_V - G * k)], 'black') for k in range(Z.W_LOW_N)]
    lW += [([(Z.W_U0, Z.W_HV + G * k), (Z.W_BU1, Z.W_HV + G * k)], 'black') for k in range(Z.W_UP_N)]
    lW += [([(u, Z.cside(u)) for u in (0.0, 5.0)], 'blue'), ([(Z.W_AU0, Z.W_GS), (Z.W_AU0, Z.W_TV)], 'green')]
    plan('gate_plan_W_stair2.png', 0.0, 5.2, 4.5, 14.2, rW, lW,
         'r6.8 E3b STAIR 2 plan: band B u 0.60-1.80 | spine | band A 1.92-3.22 | red wall; walkway 1.75 over A (green); well = band B v 7.53-9.01')
    # ---- sections
    def steps_u(start, n, d, y0):
        return [(start + d * k, y0 + k * R) for k in range(n + 1)]
    # east section along u through the south strip (lower flight) and the north strip (upper flight)
    pE = []
    for k in range(Z.E_LOW_N - 1):
        ua = Z.E_R0 + G * k; pE.append(([(ua, YB), (ua + G, YB), (ua + G, YB + (k + 1) * R), (ua, YB + (k + 1) * R)], (255, 220, 150)))
    pE.append(([(Z.E_LAND_U, YB), (Z.E_U1, YB), (Z.E_U1, YH_E), (Z.E_LAND_U, YH_E)], (255, 190, 180)))
    for j in range(Z.E_UP_N - 1):
        ub = Z.E_LAND_U - G * (j + 1); pE.append(([(ub, YB), (ub + G, YB), (ub + G, YH_E + (j + 1) * R), (ub, YH_E + (j + 1) * R)], (200, 200, 255)))
    pE.append(([(Z.E_U0, YB), (Z.E_R0, YB), (Z.E_R0, YL), (Z.E_U0, YL)], (180, 255, 180)))
    pE.append(([(Z.E_U0, Z.E_CEIL - 0.05), (Z.E_U1, Z.E_CEIL - 0.05), (Z.E_U1, Z.E_CEIL), (Z.E_U0, Z.E_CEIL)], (200, 200, 200)))
    lE2 = [([(Z.E_U0, YB + Z.HEADROOM_MIN), (UB1 - G / 2, YB + Z.HEADROOM_MIN)], 'red'),
           ([(UB1 - G / 2, YB + Z.HEADROOM_MIN), (Z.E_LAND_U + G / 2, YH_E + Z.HEADROOM_MIN)], 'red'),
           ([(UB1 - G / 2, YL + Z.HEADROOM_MIN), (Z.E_LAND_U + G / 2, YH_E + Z.HEADROOM_MIN)], 'magenta'),
           ([(Z.E_U0, YL + Z.HEADROOM_MIN), (UB1 - G / 2, YL + Z.HEADROOM_MIN)], 'magenta'),
           ([(39.0, YB + Z.GRND_BULK_REL), (46.2, YB + Z.GRND_BULK_REL)], 'blue')]
    section('gate_section_E_stair1.png', 39.0, 46.3, -2.5, 5.0, pE, lE2,
            'Stair 1 section (looking north, u ->): orange/peach = lower flight (south strip), blue = upper flight (north strip); '
            'red / magenta = pitch + 2.05; blue = corridor bulkhead YB+2.30', 'u')
    # west sections along v (north <- -> south as v increases to the right): band A (lower flight under the walkway / gallery)
    # and band B (upper flight, well, top landing), one sheet each
    slab = lambda a, b: ([(a, YS), (b, YS), (b, YL), (a, YL)], (160, 160, 160))
    pA = [slab(Z.W_GV0, Z.W_GS), slab(Z.W_GS, Z.W_TV), slab(Z.W_TV, Z.W_TS)]
    for k in range(Z.W_LOW_N - 1):
        vb = Z.W_B_V - G * (k + 1); pA.append(([(vb, YB), (vb + G, YB), (vb + G, YB + (k + 1) * R), (vb, YB + (k + 1) * R)], (255, 220, 150)))
    pA.append(([(Z.W_HN, YB), (Z.W_HV, YB), (Z.W_HV, YH_W), (Z.W_HN, YH_W)], (255, 190, 180)))
    pA.append(([(Z.W_B_V, YLOW - 0.04), (Z.W_OPEN_V, YLOW - 0.04), (Z.W_OPEN_V, YLOW), (Z.W_B_V, YLOW)], (200, 200, 200)))
    lA = [([(Z.W_HV - G / 2, YH_W + Z.HEADROOM_MIN), (Z.W_B_V + G / 2, YB + Z.HEADROOM_MIN)], 'red'),
          ([(Z.W_HN, YH_W + Z.HEADROOM_MIN), (Z.W_HV, YH_W + Z.HEADROOM_MIN)], 'red'),
          ([(Z.W_B_V + G / 2, YB + Z.HEADROOM_MIN), (Z.W_OPEN_V, YB + Z.HEADROOM_MIN)], 'red'),
          ([(4.5, Z.W_CEIL), (14.0, Z.W_CEIL)], 'grey')]
    section('gate_section_W_bandA.png', 4.5, 14.0, -2.5, 5.0, pA, lA,
            'STAIR 2 band A (u 1.92-3.22) along v: B landing (low ceiling) -> lower flight rising north -> half landing -0.52 under '
            'the gallery; grey = gallery / walkway / top landing slabs (underside 1.625); red = pitch / landing + 2.05', 'v')
    pB = [slab(Z.W_GV0, Z.W_HN), slab(Z.W_TV, Z.W_TS)]
    pB.append(([(Z.W_HN, YB), (Z.W_HV, YB), (Z.W_HV, YH_W), (Z.W_HN, YH_W)], (255, 190, 180)))
    for j in range(Z.W_UP_N - 1):
        va = Z.W_HV + G * j
        ybot = YB if va + G <= Z.W_B_V + 1e-6 else YLOW
        pB.append(([(va, ybot), (va + G, ybot), (va + G, YH_W + (j + 1) * R), (va, YH_W + (j + 1) * R)], (200, 200, 255)))
    pB.append(([(Z.W_B_V, YLOW - 0.04), (Z.W_OPEN_V, YLOW - 0.04), (Z.W_OPEN_V, YLOW), (Z.W_B_V, YLOW)], (200, 200, 200)))
    lB = [([(Z.W_HN, YH_W + Z.HEADROOM_MIN), (Z.W_HV - G / 2, YH_W + Z.HEADROOM_MIN)], 'red'),
          ([(Z.W_HV - G / 2, YH_W + Z.HEADROOM_MIN), (Z.W_TV + G / 2, YL + Z.HEADROOM_MIN)], 'magenta'),
          ([(Z.W_TV + G / 2, YL + Z.HEADROOM_MIN), (Z.W_TS, YL + Z.HEADROOM_MIN)], 'magenta'),
          ([(Z.W_B_V + G / 2, YB + Z.HEADROOM_MIN), (Z.W_OPEN_V, YB + Z.HEADROOM_MIN)], 'red'),
          ([(4.5, Z.W_CEIL), (14.0, Z.W_CEIL)], 'grey')]
    section('gate_section_W_bandB.png', 4.5, 14.0, -2.5, 5.0, pB, lB,
            'STAIR 2 band B (u 0.60-1.80) along v: half landing -> upper flight rising south (over the B landing its steps stop '
            'at the low ceiling) -> top landing 1.75; the well (v 7.53-9.01) is open to the ceiling; magenta = pitch + 2.05', 'v')
    print('drawings ->', outdir)


if __name__ == '__main__':
    sys.exit(0 if main() else 1)
