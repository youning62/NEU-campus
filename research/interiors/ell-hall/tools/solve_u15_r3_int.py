"""r3 integration I-7 (test only): re-solve U15 (photo15, 2000x1125, mirrored: higher plan u = image left) with the
focal length fixed to the iPhone 0.5x lens (hfov 108 deg -> f = 1000/tan(54 deg) = 726.5 px) and the camera kept on
the mat (v 0.4-1.9). Run twice: door wall at v 10.0 and at v 12.0 (the steps move with the door wall; the plinth,
east wall, office glass and coffer points do not). Usage: python3 solve_u15_r3_int.py <dir containing solve.py>
(solve.py = .agent/ell-r3/solve.py, Levenberg-Marquardt on (u, v, h, yaw, pitch, roll, f))."""
import sys, math
import numpy as np
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else '.')
from solve import solve, proj

F = 1000 / math.tan(math.radians(54))
FL, L = 1.76, 2.585            # lobby finished floor, foyer landing (plan levels)
H = L + 2.45                   # Blackman door head (2.45 m doors)

def points(vw):
    vs = vw - 0.6 - 4 * 0.33   # bottom riser (blackman_steps: landing 0.6, 5 risers, tread 0.33)
    old = [((27.22, L, vw), (877, 574)), ((25.22, L, vw), (983, 574)), ((24.22, L, vw), (1046, 573)),
           ((22.22, L, vw), (1162, 573)), ((24.22, H, vw), (1046, 432)), ((22.22, H, vw), (1162, 432)),
           ((21.22, L, vw), (1222, 572)),
           ((23.61, 2.32, 4.43), (993, 658)), ((22.83, 2.32, 4.43), (1079, 658))]   # statue plinth top front
    new = [((27.71, FL, vs), (806, 643)),        # east step end, bottom riser foot
           ((29.07, FL, 1.50), (186, 796)),      # slat wedge foot on the east wall
           ((29.07, FL + 2.67, 2.50), (309, 419)),   # office glass right edge, top
           ((24.94, 5.40, 3.30), (700, 262)),    # north coffer far edge, east corner
           ((21.50, 5.40, 3.30), (1250, 218))]   # north coffer far edge, west corner
    # plan (u, y, v) -> solver (x=u, y, z=v)
    return [((p[0], p[1], p[2]), px) for p, px in old + new]

def run(vw):
    pts = points(vw)
    best = None
    for yaw0 in (0.0, 0.1, -0.1):
        p, rms, res = solve(pts, [22.5, 1.2, 3.3, yaw0, -0.05, 0, F], fix=(6,))
        if best is None or rms < best[1]: best = (p, rms, res)
    p, rms, res = best
    out = {'free_v': (p.copy(), rms, res)}
    if not 0.4 <= p[1] <= 1.9:          # clamp: scan v on the mat, solve the rest
        cand = None
        for cv in np.arange(0.4, 1.9001, 0.05):
            q, r2, rs = solve(pts, [p[0], cv, p[2], p[3], p[4], p[5], F], fix=(1, 6))
            if cand is None or r2 < cand[1]: cand = (q, r2, rs)
        out['on_mat'] = cand
    else:
        out['on_mat'] = best
    return pts, out

for vw in (10.0, 12.0):
    pts, out = run(vw)
    for tag, (p, rms, res) in out.items():
        print(f'door wall v {vw:4.1f} [{tag:6s}] cam u {p[0]:.2f} v {p[1]:.2f} h {p[2]:.2f} (eye {p[2]-FL:.2f} above floor) '
              f'yaw {math.degrees(p[3]):.1f} pitch {math.degrees(p[4]):.1f} roll {math.degrees(p[5]):.1f} '
              f'f {p[6]:.0f} rms {rms:.1f} px  max {np.abs(res).max():.0f} px')
    p, rms, res = out['on_mat']
    print('   residuals (dx,dy) old 9 + new 5:', ' '.join(f'({a:+.0f},{b:+.0f})' for a, b in res))

# cross-check: the 9 r3 points alone (f fixed), then predict the 5 new off-plane points
for vw in (10.0, 12.0):
    pts = points(vw)
    p, rms, res = solve(pts[:9], [22.5, 1.0, 3.3, 0, -0.05, 0, F], fix=(6,))
    pr = proj(p, [w for w, _ in pts[9:]])
    print(f'old-9 only, door wall v {vw:4.1f}: cam u {p[0]:.2f} v {p[1]:.2f} h {p[2]:.2f} rms {rms:.1f} px; new-point '
          'errors ' + ' '.join(f'({q[0]-i[0]:+.0f},{q[1]-i[1]:+.0f})' for q, (_, i) in zip(pr, pts[9:])))
