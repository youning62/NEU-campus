"""Marino Center interior, zone STAIRS (prefix V_). Owner: stairs specialist. Brief: research/interiors/marino-center/zone-stairs.md
Builds (all positions from plan.json: stairs f1f2 / f2f3, void atrium; nothing hard-coded except local sizes):
  - f2f3 steel stair (K.stair_run floor_grey closed-riser steps + steel_dark nosings, soffit and stringers, sloped cable
    rails on both sides; solid ashlar mass f2..f3+1.1 from its +v side to the f1f2 opening), STAIR_V_f2f3 ramp;
  - f1f2 plain straight stair (K.stair_run, floor_grey) between wall_white stringer walls f1..f2+1.1 with wood handrails,
    cable rail on the F2 opening's foot-end edge (u = foot), top end open;
  - void guards (K.cable_rail) on F2 and F3, the F3 opening above f2f3, and an F2 guard under the f2f3 run (+ COL_ headroom stop).
"""
import math

RAIL = 1.07     # guard height (brief)
HAND = 0.90     # wall handrail height above the ramp line
STR_T = 0.06    # stringer thickness
POST = 1.5      # post spacing


def _sbox(K, G, name, mat, u0, u1, v0, v1, yb0, yt0, yb1, yt1):
    """Box spanning u0..u1, v0..v1 whose bottom / top heights vary linearly along u (yb0/yt0 at u0, yb1/yt1 at u1)."""
    import bmesh
    bv = K._bv
    verts = [bv(u0, v0, yb0), bv(u1, v0, yb1), bv(u1, v1, yb1), bv(u0, v1, yb0),
             bv(u0, v0, yt0), bv(u1, v0, yt1), bv(u1, v1, yt1), bv(u0, v1, yt0)]
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    o = K._mesh(name, mat, verts, faces)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    return o


def _sloped_rail(K, G, M, name, ua, ub, v0, v1, base, cables=5):
    """Post + cable guard along u (ua..ub) in the strip v0..v1; base(u) = height of the walking line (nosings).
    Posts stand on base(u); cables + wood handrail follow base(u) + RAIL."""
    L = abs(ub - ua); n = max(1, round(L / POST))
    lo, hi = min(ua, ub), max(ua, ub)
    for k in range(n + 1):
        u = min(max(lo + L * k / n, lo + 0.03), hi - 0.03)
        G.ubox(f'{name}_p{k}', M['steel_dark'], u - 0.025, u + 0.025, base(u) - 0.02, base(u) + RAIL - 0.05, v0, v0 + 0.05)
    for c in range(cables):
        dy = 0.12 + c * (RAIL - 0.3) / max(1, cables - 1) * 0.9
        _sbox(K, G, f'{name}_c{c}', M['steel_dark'], lo, hi, v0 + 0.019, v0 + 0.031,
              base(lo) + dy, base(lo) + dy + 0.012, base(hi) + dy, base(hi) + dy + 0.012)
    _sbox(K, G, f'{name}_h', M['wood_light'], lo, hi, v0 - 0.01, v0 + 0.06,
          base(lo) + RAIL - 0.07, base(lo) + RAIL, base(hi) + RAIL - 0.07, base(hi) + RAIL)


def _wall_handrail(K, G, M, name, lo, hi, v0, v1, wall_v, ramp, brackets=4):
    """Wall-mounted wood handrail (0.06 x 0.06) at ramp(u) + HAND in the strip v0..v1, with small steel brackets to wall_v."""
    _sbox(K, G, f'{name}_h', M['wood_light'], lo, hi, v0, v1,
          ramp(lo) + HAND - 0.06, ramp(lo) + HAND, ramp(hi) + HAND - 0.06, ramp(hi) + HAND)
    for k in range(brackets):
        u = lo + (hi - lo) * (k + 0.5) / brackets
        y = ramp(u) + HAND - 0.06
        G.ubox(f'{name}_b{k}', M['steel_dark'], u - 0.015, u + 0.015, y - 0.06, y, min(v0, v1, wall_v), max(v0, v1, wall_v))


def build(bk, G, M, K):
    import bpy  # noqa: F401  (bpy context used by the helpers)
    yf1, yf2, yf3 = G.Y('f1'), G.Y('f2'), G.Y('f3')

    # ------------------------------------------------------------------ f2f3: steel stair with closed risers, rises +u (review r1 #1-3)
    s = G.stair('f2f3')
    u0, u1, v0, v1 = s['rect']
    assert tuple(s['rise']) == (1, 0)
    n = s['risers']; y0, y1 = G.Y(s['y0']), G.Y(s['y1'])
    t, h = (u1 - u0) / n, (y1 - y0) / n
    ramp = lambda u: y0 + (u - u0) / (u1 - u0) * (y1 - y0)
    nose = lambda u: ramp(u) + h                      # line through the tread nosings
    # closed risers: K.stair_run floor_grey steps (+ STAIR_V_f2f3), steel_dark nosing strips 0.03 deep
    K.stair_run('V_f2f3', M, M['floor_grey'], u0, u1, v0, v1, y0, y1, (1, 0), n)
    for i in range(n):
        top = y0 + (i + 1) * h
        G.ubox(f'V_f2f3_nose_{i}', M['steel_dark'], u0 + i * t, u0 + i * t + 0.03, top, top + 0.006, v0 + STR_T, v1 - STR_T)
    # sloped steel soffit under the steps (hides the stair_run saw-tooth from F2) + stringers deep enough to cover its edge
    under = 2 * h + 0.03                               # lowest point of the stair body below the ramp line
    _sbox(K, G, 'V_f2f3_soffit', M['steel_dark'], u0, u1, v0 + STR_T, v1 - STR_T,
          ramp(u0) - under, ramp(u0) - h, ramp(u1) - under, ramp(u1) - h)
    str_d = h + 0.02 + under + 0.02
    for nm, a, b in (('s', v0, v0 + STR_T), ('n', v1 - STR_T, v1)):   # stringers (steel_dark), top just above the nosings
        _sbox(K, G, f'V_f2f3_stringer_{nm}', M['steel_dark'], u0, u1, a, b,
              nose(u0) + 0.02 - str_d, nose(u0) + 0.02, nose(u1) + 0.02 - str_d, min(nose(u1) + 0.02, y1 + 0.02))
    # -v side (void): sloped cable rail on the stringer, top = ramp + RAIL (6.07 at the foot = F2 guard, 10.57 at the top = F3 guard)
    _sloped_rail(K, G, M, 'V_f2f3_rail', u0, u1, v0, v0 + 0.05, lambda u: ramp(u))
    K.col_seg('COL_V_f2f3_rail', (u0, v0), (u1, v0), y0, y1 + 1.5, 0.15)          # also guards the void edge under the run
    # +v side: solid ashlar mass from v1 to the f1f2 opening (v 31.6), f2 .. f3 + 1.1 (also the F3 opening's +v guard)
    f12 = G.stair('f1f2')['rect']
    wt = f12[2] - v1
    G.ubox('V_f2f3_wall', M['ashlar'], u0, u1, y0, y1 + 1.1, v1, v1 + wt)
    K.col_seg('COL_V_f2f3_wall', (u0, v1), (u1, v1), y0, y1 + 1.1, wt)           # +u run: thickness to +v
    # wall side: free-standing sloped post + cable guard ~0.1 m in front of the ashlar (px2 yaw -90; review r1 #2)
    _sloped_rail(K, G, M, 'V_f2f3_wrail', u0, u1, v1 - 0.15, v1 - 0.10, lambda u: ramp(u))
    # F2 under the run: guard the void edge where the headroom is >= 2.1 m, COL_ stop where it gets lower
    low = max(str_d - h - 0.02, under)                 # stair body depth below the ramp line
    u_head = u0 + (2.1 + low) / (y1 - y0) * (u1 - u0)
    K.col_seg('COL_V_f2f3_under', (u_head, v1), (u_head, v0), yf2, yf2 + 1.9, 0.15)   # -v direction -> thickness +u
    void = [tuple(p) for p in G.void('atrium')['poly']]
    # the void edge that lies along the -v side of f2f3
    k_st = next(i for i in range(len(void)) if abs(void[i][1] - v0) < 0.1 and abs(void[(i + 1) % len(void)][1] - v0) < 0.1)
    a_st, b_st = void[k_st], void[(k_st + 1) % len(void)]         # (-7.55, 28.535) -> (-0.34, 28.5)
    K.cable_rail('V_f2under', M, [(u_head, v0), (b_st[0], v0)], yf2, h=RAIL, post=POST, col=True)

    # ------------------------------------------------------------------ f1f2: plain straight stair, rises -u
    s = G.stair('f1f2')
    a0, a1, b0, b1 = s['rect']
    assert tuple(s['rise']) == (-1, 0)
    m = s['risers']; z0, z1 = G.Y(s['y0']), G.Y(s['y1'])
    ww = 0.15                                                        # stringer wall thickness (inside the rect)
    K.stair_run('V_f1f2', M, M['floor_grey'], a0, a1, b0 + ww - 0.05, b1 - ww + 0.05, z0, z1, (-1, 0), m)
    ramp12 = lambda u: z0 + (a1 - u) / (a1 - a0) * (z1 - z0)
    for nm, c0, c1 in (('s', b0, b0 + ww), ('n', b1 - ww, b1)):
        G.ubox(f'V_f1f2_wall_{nm}', M['wall_white'], a0, a1, z0, z1 + 1.1, c0, c1)
        K.col_seg(f'COL_V_f1f2_wall_{nm}', (a0, c0), (a1, c0), z0, z1 + 1.1, ww)
    _wall_handrail(K, G, M, 'V_f1f2_whr_s', a0, a1, b0 + ww + 0.015, b0 + ww + 0.075, b0 + ww, ramp12)
    _wall_handrail(K, G, M, 'V_f1f2_whr_n', a0, a1, b1 - ww - 0.075, b1 - ww - 0.015, b1 - ww, ramp12)
    # F2 opening: the v-edges are guarded by the stringer walls (top f2 + 1.1); cable rail on the foot end (u = a1), top end open
    K.cable_rail('V_f1f2_end', M, [(a1, b1), (a1, b0)], yf2, h=RAIL, post=POST)   # -v run -> posts on the +u (slab) side

    # ------------------------------------------------------------------ void guards (void poly is clockwise: left = slab side)
    path = [void[(k_st + 1 + j) % len(void)] for j in range(len(void))]          # starts at b_st, ends at a_st
    K.cable_rail('V_void_f2', M, path, yf2, h=RAIL, post=POST)
    # F3: void + the opening above f2f3 (merged): continue from a_st to the stair's foot corner, then along u0 to v1
    K.cable_rail('V_void_f3', M, path + [(u0, v0), (u0, v1)], yf3, h=RAIL, post=POST)
