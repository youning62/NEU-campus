"""Landmark coordinates (game x, z, y) on the Nightingale model, for pose_fit.py.
usage: python3 -I lm.py  -> prints window-jamb points per arc bay / Greenleaf bay (same layout as facades.py)."""
import math
P = [(-98.7, 168.1), (-72.0, 158.9), (-71.2, 160.7), (-70.4, 162.5), (-69.6, 164.3), (-68.9, 166.1), (-68.2, 167.9),
     (-67.5, 169.8), (-66.9, 171.6), (-66.3, 173.5), (-65.7, 175.4), (-65.1, 177.3), (-64.6, 179.2), (-64.2, 181.1),
     (-63.7, 183.0), (-63.3, 184.9), (-62.9, 186.8), (-62.6, 188.8), (-62.3, 190.7), (-62.0, 192.7), (-61.8, 194.6),
     (-61.6, 196.6), (-61.4, 198.5), (-61.2, 200.5), (-61.1, 202.4), (-61.1, 204.4), (-61.0, 206.4), (-61.0, 208.3),
     (-61.1, 210.3), (-61.2, 212.9)]
ARC = P[1:30]
L = [0.0]
for a, b in zip(ARC, ARC[1:]):
    L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
def at(s):
    for i in range(1, len(ARC)):
        if L[i] >= s or i == len(ARC) - 1:
            t = (s - L[i - 1]) / (L[i] - L[i - 1]); a, b = ARC[i - 1], ARC[i]
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
PV_END, NARROW = 8.45, 4.6
BW = (L[-1] - PV_END - NARROW) / 12
def arc_bay(i):
    s0 = PV_END + i * BW
    return s0, s0 + (BW if i < 12 else NARROW)
def arc_pt(s):
    return at(s)
ROWS = [(0, 1.5), (1.5, 5.2), (5.2, 8.7), (8.7, 12.2), (12.2, 15.7), (15.7, 19.2)]
def sill(r): return ROWS[r][0] + (0.55 if r == 1 else 0.7)
def spring(r): return sill(r) + (2.75 if r == 1 else 2.4)
if __name__ == '__main__':
    print('arc len', round(L[-1], 2), 'BW', round(BW, 3))
    for i in range(13):
        s0, s1 = arc_bay(i); c = (s0 + s1) / 2; w = 2.2
        l, r = arc_pt(c - w / 2), arc_pt(c + w / 2)
        print(f'bay{i} left({l[0]:.2f},{l[1]:.2f}) right({r[0]:.2f},{r[1]:.2f}) pier0({arc_pt(s0)[0]:.2f},{arc_pt(s0)[1]:.2f})')
    print('sill/spring', [(round(sill(r), 2), round(spring(r), 2)) for r in range(1, 6)])
