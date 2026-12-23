"""Stearns Center: every exterior facade as real geometry (facade campaign, 2026-12-23).

  blender -b assets/blender/westvillage/stearns-center.blend --python research/buildings/stearns-center/facades.py

Idempotent: clears the .blend and rebuilds the building from the numbers below (spec.md has the sources):
  - box 27.38 x 17.77 m, frame E0 = N corner (-176.4, 71.2), EU toward the E corner, EV toward the W corner;
  - precast plinth 0-1.2 m, buff-grey brick podium 1.2-5.15 m with large recessed ground windows, smooth precast
    band 5.15-6.0 m (proud 6 cm), brick 6.0-20.0 m;
  - 7 recessed (0.22 m) vertical window strips per face, 1.25 m wide, 2.40 m pitch, centred; 4 floors of 3.11 m
    (6.0 / 9.11 / 12.22 / 15.34 / 18.45): per floor a dark spandrel 1.35 m and blue vision glass above;
  - parapet to 20.0 m + dark metal coping to 20.15 m, roof deck 19.4 m, penthouse and rooftop units;
  - Huntington (NW) face: two ground windows, engraved stone sign panel, a dark recess under it, wall lights.
"""
import bpy, os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib, fkit
importlib.reload(fkit)
from fkit import Builder, Frame, Rect, material, clear_scene, B

clear_scene()

# ------------------------------------------------------------------ plan
E0 = (-176.4, 71.2); EU = (0.4748, 0.8801); EV = (-0.8801, 0.4748); UL, VL = 27.38, 17.77
def G(u, v):
    return (E0[0] + u * EU[0] + v * EV[0], E0[1] + u * EU[1] + v * EV[1])
N_, E_, S_, W_ = G(0, 0), G(UL, 0), G(UL, VL), G(0, VL)

# ------------------------------------------------------------------ heights
PLINTH, BAND0, BAND1, TOPW, COPE, ROOF = 1.2, 5.15, 6.0, 20.0, 20.15, 19.4
FLOORS = [6.0, 9.11, 12.22, 15.34, 18.45]
SPAND = 1.35
STRIP_W, PITCH, RECESS = 1.25, 2.40, 0.22

# ------------------------------------------------------------------ materials (hex sampled from the photos; honest names)
M = {
    'brick': material('brick_buff_grey', '#d0cfca', 0.9),
    'precast': material('precast_buff', '#cdc6b6', 0.8),
    'plinth': material('precast_plinth', '#bdb8ad', 0.85),
    'frame': material('metal_frame_dark', '#2e3338', 0.45, 0.6),
    'glass': material('glassLitStearns', '#4d6a88', 0.12, 0.3),
    'spandrel': material('glass_spandrel_dark', '#26313d', 0.2, 0.3),
    'stone': material('stone_sign_panel', '#d3cbb9', 0.7),
    'letters': material('metal_letters_bronze', '#3a3128', 0.5, 0.4),
    'roof': material('roof_membrane_grey', '#c9c9c4', 0.95),
    'mech': material('metal_mech_grey', '#9a9da0', 0.55, 0.5),
    'lamp': material('lampStearnsWall', '#e8e2d0', 0.4, 0.0, emit='#ffd9a0', emit_strength=0.0),
}

bld = Builder('stearns_center')

# faces: a = left end seen from outside; layout of the ground storey per face
faces = {
    'huntington_nw': (N_, W_),     # Mapillary f3 (frontal 1130201803138281, close 1020732904398264)
    'cargill_sw': (W_, S_),        # no reference (2 m from Cargill Hall): inferred
    'courtyard_se': (S_, E_),      # Mapillary f1 (3505730932964888, far; ground hidden by trees)
    'plaza_ne': (E_, N_),          # Mapillary f2 (1275254904823253, oblique)
}

def strips_u(L):
    return [L / 2 + (k - 3) * PITCH for k in range(7)]

GW = dict(y0=1.45, y1=4.45)   # ground window sill / head (f3_0 rectified)

def ground_window(F, u0, u1):
    sh = Rect(u0, u1, GW['y0'], GW['y1'])
    w = u1 - u0
    F.window(sh, 0.18, M['brick'], M['frame'], M['glass'], fw=0.07, fd=0.1,
             mull_u=[u0 + w / 3, u0 + 2 * w / 3], mull_y=[GW['y0'] + 0.75], mw=0.06,
             sill=(M['precast'], 0.08, 0.05, 0.05))
    return sh

for name, (a, b) in faces.items():
    F = Frame(bld, a, b)
    L = F.L
    SU = strips_u(L)

    # ---- ground storey openings (podium wall 1.2-5.15 with holes)
    holes, extra = [], []
    if name == 'huntington_nw':
        holes.append(ground_window(F, 0.55, 4.15).pts())
        holes.append(ground_window(F, 12.9, 16.5).pts())
        # dark recess under the sign panel (louvred / planting niche, reads black in f3_0 and f3_1)
        rec = Rect(6.5, 11.5, 1.72, 2.12)
        F.window(rec, 0.3, M['brick'], M['frame'], M['glass'], fw=0.03, fd=0.05, back=M['frame'])
        holes.append(rec.pts())
    elif name == 'plaza_ne':
        # inferred from the oblique f2_0 (blank brick near the N corner, windows further south, trees)
        holes.append(ground_window(F, L / 2 - 5.4, L / 2 - 1.8).pts())
        holes.append(ground_window(F, L / 2 + 1.8, L / 2 + 5.4).pts())
    elif name == 'courtyard_se':
        # inferred: glazed double entrance under strips 3-5 with a flat canopy, windows either side (UNVERIFIED)
        holes.append(ground_window(F, SU[0] - 1.2, SU[1] + 1.2).pts())
        holes.append(ground_window(F, SU[5] - 1.2, SU[6] + 1.2).pts())
        door = Rect(L / 2 - 1.6, L / 2 + 1.6, 0.0, 3.0)
        F.window(door, 0.3, M['precast'], M['frame'], M['glass'], fw=0.08, fd=0.12,
                 mull_u=[L / 2 - 0.8, L / 2, L / 2 + 0.8], mull_y=[2.3], mw=0.07)
        F.box(L / 2 - 2.4, L / 2 + 2.4, 3.6, 3.85, 0.0, 1.6, M['frame'])        # canopy
    # plinth wall 0..1.2 (proud 0.04) - interrupted by the door on the courtyard face
    if name == 'courtyard_se':
        u0, u1 = L / 2 - 1.6, L / 2 + 1.6
        F.box(-0.04, u0, -0.3, PLINTH, -0.1, 0.04, M['plinth'], skip='k')
        F.box(u1, L + 0.04, -0.3, PLINTH, -0.1, 0.04, M['plinth'], skip='k')
        F.wall(0, L, PLINTH, BAND0, M['brick'], holes=holes,
               outline=[(0, PLINTH), (u0, PLINTH), (u0, 3.0), (u1, 3.0), (u1, PLINTH), (L, PLINTH), (L, BAND0), (0, BAND0)])
    else:
        F.box(-0.04, L + 0.04, -0.3, PLINTH, -0.1, 0.04, M['plinth'], skip='k')
        F.wall(0, L, PLINTH, BAND0, M['brick'], holes=holes)

    # ---- precast band (proud 6 cm), wraps the corners
    F.box(-0.06, L + 0.06, BAND0, BAND1, -0.1, 0.06, M['precast'], skip='k')

    # ---- upper wall with the 7 strips
    y0s, y1s = FLOORS[0] + 0.02, FLOORS[-1]
    strip_holes = []
    for u in SU:
        sh = Rect(u - STRIP_W / 2, u + STRIP_W / 2, y0s, y1s)
        strip_holes.append(sh.pts())
        F.reveal(sh.pts(), 0.0, -RECESS, M['brick'])
        F.ring(sh, 0.05, -RECESS, -RECESS + 0.08, M['frame'])
        for fi in range(4):
            f0, f1 = FLOORS[fi], FLOORS[fi + 1]
            gw = -RECESS + 0.035
            F.quad(u - STRIP_W / 2 + 0.05, u + STRIP_W / 2 - 0.05, max(f0, y0s + 0.05), f0 + SPAND, gw, M['spandrel'])
            F.quad(u - STRIP_W / 2 + 0.05, u + STRIP_W / 2 - 0.05, f0 + SPAND, min(f1, y1s - 0.05), gw, M['glass'])
            # floor-line rail and spandrel/vision transom: zones A/B only (floors 2-3); floors 4-5 (zone C, > 12 m)
            # keep just the coloured spandrel / vision panels in the framed strip (detail by height, 2026-12-23)
            if fi >= 2:
                continue
            if fi > 0:
                F.box(u - STRIP_W / 2 + 0.05, u + STRIP_W / 2 - 0.05, f0 - 0.06, f0 + 0.06, gw, gw + 0.07, M['frame'], skip='k')
            F.box(u - STRIP_W / 2 + 0.05, u + STRIP_W / 2 - 0.05, f0 + SPAND - 0.035, f0 + SPAND + 0.035, gw, gw + 0.06, M['frame'], skip='k')
        # wall light on the band top between strips (Huntington face only: f3_1 shows them under the piers)
    F.wall(0, L, BAND1, TOPW, M['brick'], holes=strip_holes)
    if name == 'huntington_nw':
        for k in range(7):
            u = SU[k] + 0.25
            F.box(u - 0.09, u + 0.09, BAND1 + 0.0, BAND1 + 0.14, 0.0, 0.16, M['lamp'], skip='k')

    # ---- parapet inner face, coping
    F.quad(0.35, L - 0.35, ROOF, TOPW, -0.35, M['brick'], facing=-1)
    F.box(-0.05, L + 0.05, TOPW, COPE, -0.4, 0.05, M['frame'], skip='k')

    # ---- sign panel + letters (Huntington)
    if name == 'huntington_nw':
        F.box(6.5, 11.5, 2.15, 4.15, 0.0, 0.06, M['stone'], skip='k')
        serif = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
        bld.text('STEARNS COOPERATIVE', serif, 0.3, F.P(9.0, 3.3, 0.061), F.T, (0, 0, 1), M['letters'], depth=0.01)
        bld.text('EDUCATION CENTER', serif, 0.3, F.P(9.0, 2.75, 0.061), F.T, (0, 0, 1), M['letters'], depth=0.01)

# ------------------------------------------------------------------ roof
inner = [G(0.35, 0.35), G(UL - 0.35, 0.35), G(UL - 0.35, VL - 0.35), G(0.35, VL - 0.35)]
bld.fill([B(x, z, ROOF) for x, z in inner], M['roof'], (0, 0, 1))
# penthouse (u 7-12, v 4.5-10.5) to 21.4 with a dark louvre band, rooftop units and ducts
def rbox(u0, u1, v0, v1, y0, y1, m):
    bld.prism([tuple(B(*G(u, v))[:2]) for u, v in [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]], y0, y1, m)
rbox(7.0, 12.0, 4.5, 10.5, ROOF, 21.4, M['mech'])
rbox(6.95, 12.05, 4.45, 10.55, 21.4, 21.55, M['frame'])
rbox(13.5, 16.5, 5.5, 8.0, ROOF, 20.9, M['mech'])
rbox(17.0, 19.6, 8.5, 11.5, ROOF, 20.7, M['mech'])
rbox(14.0, 14.6, 10.0, 10.6, ROOF, 21.2, M['frame'])
rbox(15.5, 16.1, 10.0, 10.6, ROOF, 21.2, M['frame'])
rbox(19.5, 20.4, 5.0, 5.9, ROOF, 19.9, M['mech'])

ob = bld.build()
print('STEARNS tris', bld.tris(), 'materials', len(bld.mats))
bpy.ops.wm.save_mainfile()
