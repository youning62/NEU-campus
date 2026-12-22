"""Shared plan geometry for the ISEC / EXP landscape (game coords: x east, z south, metres).
Ports of exp.js fillet()/offset() and isec.js FULL so the site meets the buildings exactly."""
import math

# ---------------------------------------------------------------- ISEC footprint (isec.js FULL)
ISEC_FULL = [(171.7, 199.3), (174.9, 194.5), (191.8, 205.3), (188.9, 209.4), (201.0, 218.5), (215.0, 231.1), (233.7, 252.8), (216.7, 267.3), (203.8, 252.8), (202.1, 253.7), (200.2, 254.9), (202.2, 257.5), (202.1, 259.0), (201.9, 260.2), (200.8, 261.5), (199.1, 262.6), (193.2, 265.1), (188.3, 265.2), (183.2, 264.8), (178.3, 263.1), (174.0, 261.1), (170.0, 258.5), (165.7, 254.8), (162.3, 250.8), (163.0, 249.7), (161.3, 247.7), (159.7, 246.1), (155.2, 240.3), (152.4, 236.3), (149.6, 232.2), (147.6, 229.2), (146.5, 227.0), (146.4, 225.2), (146.7, 223.5), (147.4, 222.1), (148.8, 220.9), (150.7, 220.0), (152.8, 219.5), (154.8, 219.4), (156.9, 219.8), (158.9, 220.6), (161.3, 221.8), (162.2, 220.5), (163.6, 218.3), (162.1, 217.3), (160.4, 215.8)]

# ---------------------------------------------------------------- EXP footprint (exp.js P / RING.F with fillets)
EXP_P = {
    'N': (126.53, 257.41, 6), 'NN': (158.0, 286.8, 0.8), 'EN': (160.0, 285.1, 1.0), 'E': (170.43, 305.61, 7),
    'NC': (137.7, 331.4, 1.2), 'NB': (136.8, 330.1, 0.6), 'NI': (132.5, 333.7, 0.6), 'SN': (136.24, 339.23, 2.5),
    'S': (118.32, 352.0, 6), 'W': (91.43, 311.36, 6.5), 'NW': (107.4, 281.2, 14),
}
EXP_RING_F = ['N', 'NN', 'EN', 'E', 'NC', 'NB', 'NI', 'SN', 'S', 'W', 'NW']


def pip(q, poly):
    x, z = q; ins = False; n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: ins = not ins
    return ins


def _orient_out(p):
    a, b = p[0], p[1]; L = math.hypot(b[0] - a[0], b[1] - a[1])
    m = ((a[0] + b[0]) / 2 + (b[1] - a[1]) / L * 0.05, (a[1] + b[1]) / 2 - (b[0] - a[0]) / L * 0.05)
    return p[::-1] if pip(m, p) else p


def fillet(names, P=EXP_P):
    pts = [P[n] for n in names]; out = []; n = len(pts)
    for i in range(n):
        A, B, C = pts[i - 1], pts[i], pts[(i + 1) % n]
        r = B[2]
        if not r: out.append((B[0], B[1])); continue
        ax, az = A[0] - B[0], A[1] - B[1]; la = math.hypot(ax, az)
        cx, cz = C[0] - B[0], C[1] - B[1]; lc = math.hypot(cx, cz)
        u1 = (ax / la, az / la); u2 = (cx / lc, cz / lc)
        cs = max(-1, min(1, u1[0] * u2[0] + u1[1] * u2[1])); th = math.acos(cs) / 2
        if th > 1.52: out.append((B[0], B[1])); continue
        t = r / math.tan(th); tmax = 0.48 * min(la, lc)
        if t > tmax: t = tmax; r = t * math.tan(th)
        p1 = (B[0] + u1[0] * t, B[1] + u1[1] * t); p2 = (B[0] + u2[0] * t, B[1] + u2[1] * t)
        bx, bz = u1[0] + u2[0], u1[1] + u2[1]; bl = math.hypot(bx, bz); bx /= bl; bz /= bl
        d = r / math.sin(th); c = (B[0] + bx * d, B[1] + bz * d)
        a1 = math.atan2(p1[1] - c[1], p1[0] - c[0]); a2 = math.atan2(p2[1] - c[1], p2[0] - c[0])
        da = a2 - a1
        while da > math.pi: da -= 2 * math.pi
        while da < -math.pi: da += 2 * math.pi
        seg = max(2, math.ceil(abs(da) * r / 0.9))
        for k in range(seg + 1):
            a = a1 + da * k / seg; out.append((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r))
    return _orient_out(out)


def vnormals(p):
    n = len(p); out = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]
        l1 = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; l2 = math.hypot(c[0] - b[0], c[1] - b[1]) or 1
        n1 = ((b[1] - a[1]) / l1, -(b[0] - a[0]) / l1); n2 = ((c[1] - b[1]) / l2, -(c[0] - b[0]) / l2)
        mx, mz = n1[0] + n2[0], n1[1] + n2[1]; ml = math.hypot(mx, mz) or 1; mx /= ml; mz /= ml
        k = 1 / max(0.35, mx * n1[0] + mz * n1[1])
        out.append((mx, mz, k))
    return out


def offset(p, d):
    N = vnormals(p); return [(q[0] + N[i][0] * N[i][2] * d, q[1] + N[i][1] * N[i][2] * d) for i, q in enumerate(p)]


EXP_F = fillet(EXP_RING_F)

# NE face frame of EXP (N -> NN), E face (EN -> E)
NE_A = (126.53, 257.41); NE_B = (158.0, 286.8)
_L = math.hypot(NE_B[0] - NE_A[0], NE_B[1] - NE_A[1]); NE_T = ((NE_B[0] - NE_A[0]) / _L, (NE_B[1] - NE_A[1]) / _L)
NE_N = (NE_T[1], -NE_T[0])          # outward (toward ISEC / NE)
NE_LEN = _L
E_A = (160.0, 285.1); E_B = (170.43, 305.61)
_L = math.hypot(E_B[0] - E_A[0], E_B[1] - E_A[1]); E_T = ((E_B[0] - E_A[0]) / _L, (E_B[1] - E_A[1]) / _L)
E_N = (E_T[1], -E_T[0]); E_LEN = _L


def ne_pt(s, d):
    return (NE_A[0] + NE_T[0] * s + NE_N[0] * d, NE_A[1] + NE_T[1] * s + NE_N[1] * d)


def e_pt(s, d):
    return (E_A[0] + E_T[0] * s + E_N[0] * d, E_A[1] + E_T[1] * s + E_N[1] * d)


# EXP level-2 terrace stretch (shared with exp.js TERRACE): along the NE face from s0 to the NN corner, round the
# corner, and along the E face to sE1; recess depth REC of the level-2 glass behind the outer (F) line
TERR_S0, TERR_SE1, TERR_REC = 2.0, 12.0, 4.0
