"""Curry Student Center: official-plan trace -> plan.json (OWNED BY THE CURRY LEAD).
python3 -I research/interiors/curry-student-center/trace.py            # writes plan.json, prints the fit residuals

Sources (reference only, stored git-ignored under research/raw/interiors/curry-student-center/):
  QP  Indoor_Quad_Packet.pdf (eventvenues.sites.northeastern.edu/files/2026/02/), p8 "Indoor Quad: existing set-up",
      embedded image 1227x827 px (pdfimages -png -> plans/img/Indoor_Quad_Packet-000.png).  = FIRST FLOOR (entrance level):
      Quad upper level, pit opening with its furniture, bleachers, stairs, north lounge, canopy entry.
  WP  West_Addition_Packet.pdf (files/2026/04/), p10 "Ground Floor - Banquet/Buffet", 1857x1689 px (West_Addition_Packet-002.png).
      = WEST ADDITION ground floor: bottom tier (glass bump), middle tier, tier steps, end doors.  Its drawing of the area
      east of the old wall (food-court outline, 8 round tables) is an OLDER layout than QP (no bleachers) and is NOT used.
  WM  West_Addition_Packet.pdf p11 "Mezzanine - existing set-up" (West_Addition_Packet-003.png): mezzanine size only.
Packet text: Pit ~40'x78', upper floor ~70'x145'; WA tiers top 23'x65', middle 17'x95', bottom 25'x80'; mezz 65'x40';
pit has 3 wall TVs; Afterhours "shares the room with Starbucks".

Image px -> plan (u, v) by least-squares similarity transforms (image x -> -v, image y -> -u; the drawings are axis-aligned
with the building grid, west = image bottom, north = image left).  Control points: exterior doors / OSM outline corners.
Everything traced here is in IMAGE PIXELS and converted below, so a better fit only needs new control points.
"""
import json, math, pathlib

HERE = pathlib.Path(__file__).resolve().parent

def similarity(pts):
    """pts [((x, y), (u, v))] -> f(x, y) = (a x + b y + tx, b x - a y + ty), residuals"""
    import numpy as np
    A, r = [], []
    for (x, y), (u, v) in pts:
        A += [[x, y, 1, 0], [-y, x, 0, 1]]; r += [u, v]
    a, b, tx, ty = np.linalg.lstsq(np.array(A, float), np.array(r, float), rcond=None)[0]
    f = lambda x, y: (a * x + b * y + tx, b * x - a * y + ty)
    res = [math.dist(f(*p), q) for p, q in pts]
    return f, (float(a), float(b), float(tx), float(ty)), res

CTRL = {
    'QP': [  # (image px) -> (plan u, v)
        ((1072, 759), (0.0, 6.0)),     # SW door (single leaf, swings out) = exterior SW door / OSM steps end
        ((156, 730), (2.3, 52.0)),     # canopy double door = exterior canopy entrance centre
        ((875, 757), (0.0, 16.6)),     # old west wall at the WA bump's south end (QP<->WP column grid)
        ((372, 757), (0.0, 41.0)),     # old west wall at the WA bump's north end
        ((40, 400), (18.48, 57.64)),   # north party wall (OSM line, v only meaningful)
        ((1210, 190), (28.1, 0.0)),    # south facade line at the SE strip (v only meaningful)
    ],
    'WP': [
        ((560, 1648), (-11.5, 41.0)),  # bump NW outer corner = exterior PAVP
        ((1445, 1648), (-11.5, 16.6)), # bump SW outer corner
        ((1680, 1410), (-4.4, 10.6)),  # south return outer corner
        ((1445, 1410), (-4.5, 16.6)),  # re-entrant corner
    ],
}
T, PARAMS, RES = {}, {}, {}
for k, pts in CTRL.items():
    T[k], PARAMS[k], RES[k] = similarity(pts)

def P(k, x, y, nd=2):
    u, v = T[k](x, y); return [round(u, nd), round(v, nd)]

def R(k, x0, x1, y0, y1):
    """image px rect -> plan rect [u0, u1, v0, v1]"""
    (ua, va), (ub, vb) = T[k](x0, y0), T[k](x1, y1)
    return [round(min(ua, ub), 2), round(max(ua, ub), 2), round(min(va, vb), 2), round(max(va, vb), 2)]

def rnd(r): return [round(t, 2) for t in r]

# ------------------------------------------------------------------ levels (m, world y)
LEVELS = {   # r4 stacking (research/interiors/curry-student-center/stacking.md r4; stair-research.md)
    'grade': (0.0, 'game ground', 'verified'),
    'sill': (0.15, 'exterior door thresholds OUTSIDE (canopy, SW, S, West Addition); NW court outside landing = court 0.6', 'exterior'),
    'landing': (0.6, 'r4.1: only the NW court door keeps an inside landing (0.6 = the exterior court landing), 3 risers down to L1. The r4 0.75 landings are '
                      'WITHDRAWN: user: at the red canopy the steps are OUTSIDE (sunken forecourt, photo P5), "the other one is a slope"', 'exterior'),
    'u_land': (2.225, 'r4.1: mid landing of the canopy U-stair (2 x 12 risers x 0.1729, L1 0.15 -> F1 4.3)', 'user'),
    'L1': (0.15, 'USER 1st FLOOR = NEU Ground Floor (food court, Market, Starbucks/afterHOURS, Crossroads, bookstore side, WA dining tiers, Indoor Quad pit '
                 'and the whole atrium floor incl. the area under the First-floor strips): S1 directory, stair-research.md section 5', 'plan'),
    'pit': (0.15, 'Indoor Quad pit / atrium floor = L1 (QP pit-wall door into the food court; panorama Curry-Atrium: one floor round the bleacher island)', 'plan'),
    'court': (0.6, 'exterior NW court landing (outside)', 'exterior'),
    'wa_low': (0.15, 'WP bottom tier = L1', 'plan'),
    'wa_mid': (0.6, 'WP middle tier, 3 risers above the bottom tier', 'plan'),
    'bleacher_top': (1.75, 'top tier of the wooden bleacher island in the atrium (photo neu_m041v018x 5-6 tiers; panorama: island with floor all round). '
                           'NOT a floor: the r3 "L2 deck" at 1.75 is withdrawn', 'photo'),
    'L1_ceiling': (3.9, 'ceiling over L1 outside the atrium = underside of the First-floor slab (3.9-4.3)', 'provisional'),
    'ceiling': (3.9, 'DEPRECATED alias of L1_ceiling (r2/r3 code)', 'provisional'),
    'ell_foyer': (2.575, 'Ell Hall foyer / corridor_w level (ell-hall plan.json); arrival level of the Ell link', 'verified'),
    'F1': (4.3, 'USER 2nd FLOOR (walkable) = NEU "First Floor": Indoor Quad upper floor (QP strips: west, south, north lounge), gallery round the atrium, '
                'WA mezzanine, start of the Gallery 360 route to Ell (north side). One storey above L1: WA mezzanine slab = exterior slab band 4.3 (S1 puts the '
                'mezzanine on First); P1/P2 pit -> gallery ~3.3-3.6 m (+-0.5); P3 WA glass stair ~2 x 13 risers ~4.3-4.4; exterior First-floor windows 5.0-7.4', 'exterior'),
    'floor1': (4.3, 'alias of F1 (WA mezzanine)', 'exterior'),
    'upper': (4.3, 'DEPRECATED alias of F1 (r2 name of the Quad upper level)', 'exterior'),
    'L2': (4.3, 'DEPRECATED alias of F1 (r3 name of the Quad upper level; the 1.75 deck is withdrawn)', 'exterior'),
    'wa_ceiling': (7.0, 'exterior WA upper glass top 6.8, deck 7.4', 'exterior'),
    'link_ceiling': (7.0, 'Gallery 360 / Ell link ceiling (Blackman west wing roof deck 7.2)', 'inferred'),
    'F1_ceiling': (8.1, 'ceiling over F1 outside the atrium (NEU Floor 2 slab 8.1-8.5)', 'provisional'),
    'f2': (8.5, 'NEU Floor 2 = user 3rd floor (Ballroom 260, 228A/B, dance 242): VISIBLE ONLY (atrium balcony). Exterior 2-storey strips 9.0-15.6 start '
                'above it', 'provisional'),
    'f2_ceiling': (12.1, 'ceiling of NEU Floor 2 outside the atrium', 'provisional'),
    'f3': (12.5, 'NEU Floor 3 = user 4th floor (McLeod 318-322, 333, 348): VISIBLE ONLY (atrium balcony); behind the strip spandrel ~12.3', 'provisional'),
    'f4': (12.5, 'DEPRECATED: NEU Floor 4 is NOT in the atrium (photos/panorama show the gallery + 2 balconies only). Alias of f3 so old code runs; build no f4 balcony', 'provisional'),
    'skylight': (16.6, 'atrium skylight under the central high roof (main roof 16.7, high box 21.0)', 'provisional'),
}

def G_room(rooms, rid):
    return next(r['rect'] for r in rooms if r['id'] == rid)

def build():
    plan = json.loads((HERE / 'plan.json').read_text())
    out = {
        '_doc': ('Curry Student Center interior plan r4 (walkable: door landings 0.75 -> 4 steps down -> user 1st floor = NEU Ground L1 0.15; user 2nd floor = NEU First F1 4.3 + Gallery 360 link to Ell; see stacking.md r4), PLAN coordinates (u ENE along the south facade from the SW corner, v NNW), metres. '
                 'Traced from the official event-venue packets (see research/interiors/curry-student-center/trace.py, brief.md section 2); '
                 'regenerate with python3 -I research/interiors/curry-student-center/trace.py. Rects are [u0, u1, v0, v1]. '
                 'conf: plan (traced from QP/WP) | exterior | osm | photo | pano (YouVisit 360 panorama) | user | inferred (lead decision, no direct source) | provisional. '
                 'Anything with status NOT_FOUND is deliberately not built.'),
        'version': 4,
        'fit': {k: {'params_a_b_tx_ty': [round(p, 6) for p in PARAMS[k]], 'px_per_m': round(1 / math.hypot(*PARAMS[k][:2]), 2),
                    'rot_deg': round(math.degrees(math.atan2(PARAMS[k][1], PARAMS[k][0])), 2),
                    'residuals_m': [round(r, 2) for r in RES[k]],
                    'rms_m': round(math.sqrt(sum(r * r for r in RES[k]) / len(RES[k])), 2)} for k in T},
        'levels': {k: {'y': y, 'src': s, 'conf': c} for k, (y, s, c) in LEVELS.items()},
        'shell': plan['shell'],
    }
    # walkable tiling of the inset main outline at 'upper' (holes for pit/entry are cut by the zones)
    out['shell']['walk_rects'] = [[0.3, 50.1, 0.3, 40.7], [7.3, 50.1, 40.7, 46.2], [5.1, 48.6, 46.2, 57.1]]
    out['shell']['walk_rects_doc'] = 'rects tiling the inset main outline (zone shell cuts the pit, atrium void, entry hall, vestibules out of them)'

    # ---------------------------------------------------------------- doors (exterior positions are authoritative)
    doors = {d['id']: d for d in plan['doors']}
    doors['nw_court']['y'] = 0.6
    doors['west_addition']['note'] = ('WP shows the West Addition doors on the bump END faces (u ~ -8.4 at v 41 and v 16.6), '
                                      'not in the west face; the exterior has one door pair in the west face at v 27.6 (kept, request to lane A)')
    # r4: every street door opens onto an inside landing at 'landing' (0.75), then 4 risers DOWN to L1 (user). in-point y = landing.
    # Landing/step rects are door width + 0.2 each side, straight inward; the layout per door is NOT in any source (minimal choice),
    # the count (4) is the user's, the door positions are the exterior's.
    LAND = {   # r4.1: only the NW court door keeps an inside landing (exterior court landing 0.6) and 3 steps down to L1
        'nw_court': ([7.0, 8.8, 41.8, 44.0], [8.8, 9.64, 41.8, 44.0], [-1, 0],
                     'forced by the exterior: outside landing at 0.6 (lane A, 3 steps up from grade); inside 3 x 0.15 down to L1. Layout NOT FOUND (minimal)'),
    }
    NOSTEP = {   # r4.1: in-point directly on L1
        'nw_canopy': 'user + P5: the steps (and a ramp) are OUTSIDE the doors in a sunken forecourt (lane A exterior, requests.md #20 d); hall at L1',
        'south': 'user: "the other one is a slope"; S3 (NGN 2016) "ramp and stairs within Starbucks": most likely this door. Ramp position NOT FOUND, not built (flat game ground)',
        'southwest': 'no source for steps/ramp at this door: lands on L1',
        'west_addition': 'no source for steps/ramp at this door: lands on the WA bottom tier (L1)',
    }
    for did, note in NOSTEP.items():
        doors[did]['in_y'] = 0.15; doors[did]['steps_note'] = note
        doors[did].pop('landing', None); doors[did].pop('steps', None)
    for did, (lr, sr, rd, note) in LAND.items():
        d = doors[did]
        d['in_y'] = 0.6; d['landing'] = lr; d['steps'] = 'step_' + did; d['steps_note'] = note
    out['doors'] = list(doors.values())

    pit = R('QP', 413, 988, 178, 436)
    pit_floor = [P('QP', 413, 178), P('QP', 988, 178), P('QP', 988, 391), P('QP', 810, 391), P('QP', 810, 436), P('QP', 413, 436)]
    rooms = [
        dict(id='pit', name='Indoor Quad pit (atrium floor, L1)', rect=pit, poly=pit_floor, floor='L1',
             src='QP pit walls x413/988, y178; pit edge where the bleachers start y436 (dotted); 25 fair tables. r4: the pit is the L1 floor of the atrium '
                 '(panorama Curry-Atrium: tables + red sofas on one floor round the bleacher island)', conf='plan'),
        dict(id='bleachers', name='Bleacher island (wooden tiered seating), top tier at bleacher_top', rect=R('QP', 413, 810, 436, 509), floor='pit', top='bleacher_top',
             rise_dir=[-1, 0], src='QP dotted tier lines y436..509; photos neu_m041v018x, curry-sabo (wood, ~5-6 tiers); panorama Curry-Atrium (camera on the island, '
             'L1 floor visible behind its back edge, wood back face + guard)', conf='plan'),
        dict(id='kiosk', name='TV kiosk block (2-screen console at the foot of the bleachers, glass elevator inside)', rect=R('QP', 810, 988, 391, 481), floor='L1',
             src='QP solid edge y391 + dotted inner rectangles; photo neu_m041v018x', conf='plan'),
        dict(id='atrium', name='Atrium void over the pit (skylit; gallery on F1, balconies on NEU Floors 2 and 3)', rect=R('QP', 413, 988, 178, 525), floor='pit',
             top='skylight', src='packet text "high ceiling with natural light"; photos curry-sabo + neu_m041v018x; panorama Curry-Atrium (gallery + 2 balcony rings); '
             'BPDA central high box u 9.5-37.8', conf='plan'),
        # ---- user 2nd floor = NEU First (F1): the QP "upper floor" strips
        dict(id='quad', name='F1 west strip (Indoor Quad upper floor)', rect=[0.3, 11.64, 0.3, 40.7], floor='F1',
             src='QP area between the old west wall (y757) and the pit-edge rail (y525); 21 four-tops + 10 window tables. r4: on NEU First = user 2nd floor', conf='plan'),
        dict(id='lounge_n', name='F1 north lounge (red couches); Gallery 360 route starts at its NW corner', rect=[7.3, 29.08, 38.98, 57.1], floor='F1',
             src='QP x45..413, y227..610 (red sofas, dark seats); r4.1: the curved balustrade is a curved bench/low wall between the lounge and f1_arrival (both F1)', conf='plan'),
        dict(id='lobby_s', name='F1 south strip (between the void and the south facade)', rect=[0.3, 29.3, 0.3, 10.64], floor='F1',
             src='QP x988..1207, y190..757 (red couches, booth); r4: on F1', conf='plan'),
        dict(id='f1_plate', name='F1 walkable plate = quad + lounge_n + lobby_s + f1_arrival minus voids', rects=[[0.3, 11.64, 0.3, 40.7], [0.3, 29.3, 0.3, 10.64], [7.3, 29.08, 38.98, 57.1], [2.6, 7.3, 50.91, 57.1]],
             floor='F1', voids=['atrium', 'u_stair_well', 'curved_stair_top'], curved_stair_top=[18.35, 21.52, 38.98, 40.29], ceiling='F1_ceiling',
             east_edge_note='F1 east of u 29.3: NOT FOUND (CIE 144 / LGBTQA 101 positions unknown): closed wall, no rooms',
             src='QP upper floor (~70\'x145\' packet) on NEU First', conf='plan'),
        dict(id='u_stair_well', name='Canopy U-stair well (open from L1 to the F1 ceiling)', rect=[2.6, 7.3, 46.3, 50.91], floor='L1', top='F1_ceiling',
             src='USER (2026-12-19): the two-flight 180-degree stair is right inside the red-canopy main entrance = the QP wide stair. QP footprint: u 2.0-7.3 '
                 '(5.3 m, 3 lanes, 2 handrails), 6 treads ~0.31 between v 48.5 and v 50.86 (dotted ends); clipped to the interior inset u 2.6-7.3 and the court '
                 'wall v 46.3. Layout of the two flights / landing inside this well = INFERENCE (stacking.md 5.1)', conf='user'),
        dict(id='f1_arrival', name='F1 arrival gallery over the canopy entry hall (top of the U-stair -> lounge round the north end of the curved bench)',
             rect=[2.6, 7.3, 50.91, 57.1], floor='F1',
             src='INFERENCE: flight 2 tops out at v 50.91 on the west half; QP draws the area west of the curved bench as open floor at the plan level; joins the lounge '
                 'through the 1.4 m gap between the bench end (7.29, 55.67) and the north wall', conf='inferred'),
        dict(id='ground_under_f1', name='L1 floor under the F1 strips (west, south, north): open floor', rects=[[0.3, 11.64, 0.3, 40.7], [0.3, 29.3, 0.3, 10.64], [7.3, 29.08, 38.98, 57.1]],
             floor='L1', ceiling='L1_ceiling', contents='NOT FOUND except: panorama Curry-Atrium shows red sofa groups and tables on L1 under the south/south-west gallery '
             '(direction only, no distance): furniture = quad zone, only where a source places it', conf='pano'),
        dict(id='corridor_e', name='Corridor to the east wing (2 double doors at its end)', rect=rnd(R('QP', 255, 378, 48, 227)), floor='L1',
             src='QP top-left protrusion with 2 double doors at y48', conf='plan'),
        dict(id='entry_hall', name='Canopy entry hall (L1, door at L1; foot of the U-stair at v 50.91; F1 slab overhead)', rect=[2.6, 9.6, 50.91, 57.1], floor='L1', ceiling='L1_ceiling',
             src='QP recess x75..178, y610..730 behind the canopy door; clipped to the exterior (court u 0-7, v 41-46 is outside)', conf='plan'),
        dict(id='foodcourt', name='Food court (counters face east, kitchens back onto the pit wall)', rect=[29.6, 50.1, 10.5, 46.2], floor='L1',
             front_u=35.2, facing=[1, 0], kitchen_u=[29.6, 35.2],
             src='INFERRED layout (r2, accepted): QP pit east wall (u 29.3) with TVs, door at its S end, corridor at its N end; OSM vendor order; photos 011, 015', conf='inferred'),
        dict(id='starbucks_afterhours', name='Starbucks + afterHOURS (one room)', rect=[29.6, 50.1, 0.3, 10.5], floor='L1', poi=[38.1, 7.1],
             src='OSM POI Starbucks; Afterhours packet: shares the room with Starbucks, ground floor; photo afterHOURS.jpg', conf='osm'),
        dict(id='market', name='the Market', rect=[36.5, 44.0, 46.4, 52.5], floor='L1', poi=[18.1, 48.4], src='OSM POI (v 48.4)', conf='inferred'),
        dict(id='crossroads', name='Campus Crossroads corridor (bookstore side)', rect=[30.5, 36.5, 46.4, 57.4], floor='L1',
             src='OSM indoor footway (34.3,52.8)->(34.2,59.1); venue text "Ground Floor by Bookstore"', conf='osm'),
        dict(id='boh', name='Back of house (closed)', rect=[44.0, 50.1, 46.4, 57.1], floor='L1', src='remaining NE block', conf='inferred'),
        dict(id='wa_low', name='West Addition bottom tier (glass bump)', rect=[-11.2, -3.6, 16.9, 40.7], floor='wa_low',
             src='WP bump x560..1445, tier edge double line y1330..1355 -> u -3.3..-3.9; 25\'x80\' (packet)', conf='plan'),
        dict(id='wa_mid', name='West Addition middle tier', poly=[[-4.1, 10.9], [0.3, 10.9], [0.3, 40.7], [-3.6, 40.7], [-3.6, 16.9], [-4.1, 16.9]],
             floor='wa_mid', src='WP middle tier; r4: its east edge (u 0.3) drops 3 risers to L1 at wa_quad_n only (WP dash-dot route); elsewhere a 0.45 step face + rail', conf='plan'),
        dict(id='wa_mezz', name='West Addition mezzanine (loft) = NEU First (F1)', poly=[[-11.2, 16.9], [-3.0, 16.9], [-3.0, 38.4], [-0.3, 38.4], [-0.3, 40.7], [-11.2, 40.7]],
             floor='F1', src='WM 65\'x40\' loft; S1: "First Floor: West Addition Mezzanine"; slab = exterior slab band 3.6-4.3; glass balustrade (photo P3). '
             'Connection mezzanine <-> Quad F1 through the old west wall: NOT FOUND (not built)', conf='plan'),
        # ---- Curry -> Ell Hall: Gallery 360 (Ell Concourse) through Blackman's west wing
        dict(id='ell_link', name='Gallery 360 corridor (Curry F1 -> Ell Hall), flat at F1', rect=[7.4, 9.8, 57.1, 101.42], floor='F1', ceiling='link_ceiling', wall_t=0.2,
             src='S7 "north side of the first floor ... Ell Hall through Gallery 360"; S6 "Gallery 360 is on the first floor of Curry"; S5 "a corridor between Curry and Ell"; '
                 'Ell packet: Gallery hallway along the auditorium WEST side (= Blackman west wing, Curry u 2.3-9.9; auditorium block from Curry u 9.8); '
                 'panorama ell-gallery360: flat corridor, dark tile, white art walls, glass display on one side with daylight windows behind', conf='plan'),
        dict(id='gallery_display', name='Gallery 360 glass display zone (behind glass, not walkable)', rect=[2.6, 7.4, 58.0, 101.0], floor='F1', walkable=False,
             src='panorama ell-gallery360: floor-to-ceiling glass on one side, art on an old wall with daylight windows behind it (= the Blackman west facade, Curry u 2.3) '
                 'S5 "floor-to-ceiling glass walls". Depth = the wing width (no other wall seen)', conf='pano'),
        dict(id='link_foot', name='Ell link foot landing at the Ell foyer level (meets Ell corridor_w south leg)', rect=[7.4, 9.8, 104.5, 105.45], floor='ell_foyer',
             src='game artifact: the game ground is flat, Ell foyer 2.575 vs Curry F1 4.3 (in reality both sides sit on sloping ground); link_drop climbs it at the Ell end '
                 'so the gallery itself stays flat as the panorama shows', conf='inferred'),
        dict(id='elev_bridge_f1', name='F1 bridge from the west strip edge to the glass elevator', rect=[11.64, 13.98, 13.6, 15.6], floor='F1',
             src='needed for an F1 stop (QP elevator box 1.7 m inside the void edge); the bridge itself is NOT in any source', conf='inferred'),
    ]
    out['rooms'] = rooms

    # ---------------------------------------------------------------- partitions / edges (plan segments)
    out['edges'] = [
        dict(id='pit_wall_n', a=P('QP', 413, 178), b=P('QP', 413, 331), kind='wall', h_from='pit', h_to='ceiling', src='QP', conf='plan'),
        dict(id='pit_wall_e', a=P('QP', 413, 178), b=P('QP', 988, 178), kind='wall', h_from='pit', h_to='ceiling',
             note='east wall of the pit, 3 TVs, door at its south end (tv_v, door_v)', tv_v=[round(T['QP'](x, 178)[1], 2) for x in (530, 645, 762)],
             door_v=round(T['QP'](969, 178)[1], 2), door_open=True, door_note='OPEN double door, pit (L1) <-> food court (L1), same level', src='QP (TV rectangles on the wall; packet: 3 TVs, wall plates below them)', conf='plan'),
        dict(id='pit_wall_s', a=P('QP', 988, 178), b=P('QP', 988, 481), kind='wall', counter_u=round(P('QP', 988, 330)[0], 2), h_from='pit', h_to='ceiling', src='QP', conf='plan'),
        dict(id='pit_rail', a=P('QP', 385, 517), b=P('QP', 988, 517), kind='rail_counter', gap_v=None, level='F1',
             note='r4: F1 west gallery edge over the atrium (glass balustrade + counter rail with stools facing the void; no opening: the bleacher aisle stair now ends on the bleacher top 1.75)', src='QP double line y509..525 + stools', conf='plan'),
        dict(id='west_edge', a=[0.3, 10.9], b=[0.3, 40.7], kind='tier_edge', h_from='L1', h_to='wa_mid',
             gap_v=[[38.6, 40.5]], piers_v=[17.34, 24.99, 32.57],
             note='r4: old 1965 west wall line at L1, OPEN between the WA middle tier (0.6, upper side) and the L1 floor under the F1 west strip (0.15): 0.45 m step face '
                  '+ 1.07 m glass rail on the WA side, open at gap_v where wa_quad_n descends (WP dash-dot route); at F1 the old wall is closed (mezzanine link NOT FOUND); the exterior still renders '
                  'its brick wall on u = 0 (requests.md #10 asks lane A to hide it for y 0..7.4)',
             src='WP tier lines + dash-dot accessible route at the N end; QP window tables along it', conf='plan'),
        dict(id='curved_balustrade', pts=[P('QP', 80, 621), P('QP', 120, 625), P('QP', 160, 618), P('QP', 200, 600), P('QP', 228, 587)], kind='balustrade',
             level='F1', note='r4.1: curved solid bench / low wall at F1 between the lounge and the U-stair arrival gallery (same level both sides); 0.45-0.8 high per QP "bench" reading, 0.8 wide; open at both ends', src='QP', conf='plan'),
    ]

    # ---------------------------------------------------------------- stairs
    out['stairs'] = [
        # ---- 4 steps down inside every street door (user count; door positions = exterior; layout NOT FOUND, minimal straight flight)
        dict(id='step_nw_court', rect=LAND['nw_court'][1], rise_dir=LAND['nw_court'][2], y0='L1', y1='landing', risers=3, door='nw_court', src=LAND['nw_court'][3], conf='exterior'),
        # ---- the user's two-flight 180-degree stair (USER: right inside the red-canopy entrance = QP wide stair). L1 0.15 -> u_land 2.225 -> F1 4.3
        dict(id='u_stair_1', rect=[5.05, 7.3, 47.55, 50.91], rise_dir=[0, -1], y0='L1', y1='u_land', risers=12, open=True,
             src='USER (position: canopy entrance; form: 2 flights, 180 deg, one storey) + QP (footprint u 2.0-7.3, treads along v, drawn band v 48.5-50.86 incl. 6 treads, '
                 'dotted north edge v 50.86 = foot). INFERENCE: flight 1 on the east half rising -v (the QP drawn direction: from the hall toward the court side)', conf='user'),
        dict(id='u_stair_2', rect=[2.6, 4.85, 47.55, 50.91], rise_dir=[0, 1], y0='u_land', y1='F1', risers=12, open=True,
             src='as u_stair_1; INFERENCE: flight 2 on the west half rising +v, tops out on f1_arrival at v 50.91', conf='user'),
        # ---- L1 -> F1 (user 1st -> 2nd floor), sourced
        dict(id='curved_stair', rect=[18.35, 21.52, 33.85, 40.29], rise_dir=[0, 1], y0='L1', y1='F1', risers=23, curved=True, open=True,
             src='QP curved stair at the pit NW corner, top at v 40.29 (QP rect 35.11-40.29 = the part drawn); P1/P2: ONE flight of ~18-22 risers from the pit floor '
                 'to the gallery, dark carpet treads, frameless glass both sides, stainless rails, open; panorama Curry-Atrium (yaw -110): same single flight beside '
                 'the bleachers. 23 x 0.180, going 0.28; foot extended down-run to v 33.85 inside the void. Position +-0.6 m (QP fit)', conf='plan'),
        dict(id='pit_stair', rect=R('QP', 600, 647, 436, 509), rise_dir=[-1, 0], y0='L1', y1='bleacher_top', risers=10,
             src='QP straight stair, 8 tread lines = the bleacher aisle (P1, P2: aisle steps with handrails); ends on the bleacher top', conf='plan'),
        dict(id='wa_stair', rect=[-2.6, -1.0, 29.0, 38.4], rise_dir=[0, 1], y0='wa_mid', y1='F1', risers=23, open=True,
             src='photo P3 (West_Addition_Curry.png): open glass stair, green-lit glass treads, glass balustrade, WA dining -> WA mezzanine (First). r2 geometry kept '
                 '(accepted against the P3 compare). P3 shows TWO flights + mid landing; WM/WP draw a ~90-100 deg turn at the N end; plan position LOW '
                 '(WP fit +-3-4 m, outside the bump). Turn/position = question to the user', conf='photo'),
        dict(id='wa_tier_steps', rect=[-3.9, -3.3, 16.9, 40.7], rise_dir=[1, 0], y0='wa_low', y1='wa_mid', risers=3, src='WP tier edge double line', conf='plan'),
        dict(id='wa_quad_n', rect=[0.3, 1.14, 38.6, 40.5], rise_dir=[-1, 0], y0='L1', y1='wa_mid', risers=3,
             src='WP dash-dot accessible route at the N end of the tier edge; r4: WA middle tier 0.6 DOWN to the L1 floor under the F1 west strip', conf='plan'),
        # ---- Gallery 360 link: game-artifact drop at the Ell end
        dict(id='link_drop', rect=[7.4, 9.8, 101.42, 104.5], rise_dir=[0, -1], y0='ell_foyer', y1='F1', risers=11,
             src='GAME ARTIFACT (flat game ground): Curry F1 4.3 -> Ell foyer 2.575 at the Ell end of the link, so Gallery 360 stays flat (panorama). '
                 'No source shows steps here; S5 "walked down toward the corridor" and the Ell packet (concourse below the foyer) say real steps exist '
                 'somewhere on this route, position NOT FOUND', conf='inferred'),
    ]
    out['u_stair_landing'] = dict(rect=[2.6, 7.3, 46.3, 47.55], y='u_land', src='INFERENCE: mid landing against the court wall (v 46.3 inset), full well width', conf='inferred')
    out['not_found'] = [
        dict(id='u_stair_layout', what='exact layout of the canopy U-stair (which flight is first, landing depth, lanes; QP draws 3 lanes and 6 treads)',
             status='position = USER + QP; layout = INFERENCE (u_stair_1/2); confirm with a site photo from the canopy doors (G1)'),
        dict(id='steps_layout', what='the sunken 1st floor per door', status='canopy: steps + ramp OUTSIDE (user, P5; lane A #20 d); south: a slope (user, S3, ramp position NOT FOUND); SW, WA: NOT FOUND (land on L1); NW court: exterior 0.6 landing'),
        dict(id='elev_stops', what='glass elevator stops and door faces', status='NOT FOUND (S2: exists); L1 + F1 assumed (needed), bridge inferred'),
        dict(id='cie_lgbtqa', what='CIE 144, LGBTQA 101, WRBB, Pep Band, Deaf/HoH centre on First (Curry directory)', status='rooms confirmed on First, positions NOT FOUND: not built (F1 east of u 29.3 closed)'),
        dict(id='gameroom', what='game room (billiards panorama)', status='Paws Play Game Room is on the FOURTH floor (Curry directory, COE handbook p29, fetched 2026-12-19): out of scope, not built'),
        dict(id='link_curry_door', what='exact Curry-side opening of Gallery 360', status='north side of First (S7) + auditorium west side (Ell packet): u 7.4-9.8 at the north wall; door detail NOT FOUND'),
        dict(id='ballroom_228', what='Ballroom, 228A/B on NEU Floor 2 (user 3rd floor)', status='not walkable; positions NOT FOUND: not built (atrium back rooms only)'),
    ]
    out['elevators'] = [
        dict(id='elev_atrium', rect=R('QP', 860, 957, 418, 478), glass=True, stops=['L1', 'F1'], doors={'L1': [1, 0], 'F1': [-1, 0]}, bridge='elev_bridge_f1',
             src='QP dotted (glass) box inside the kiosk block; photo neu_m041v018x glass elevator; S2 "a glass elevator"; BPDA penthouse u 12.5-17.4. '
                 'r4: stops L1 + F1 only (other stops NOT FOUND and not walkable); door faces inferred', conf='provisional'),
    ]
    # ---------------------------------------------------------------- furniture anchors (image px -> plan points)
    pit_tab = [(x, y) for y in (230, 275) for x in (427, 487, 545, 604, 664, 724, 784, 843)] + \
              [(x, 186) for x in (427, 487, 545, 604, 664, 724, 784, 843)] + [(510, 322), (586, 322), (643, 322), (753, 318), (818, 318)] + \
              [(905, 198), (905, 243), (908, 290)]
    upper_tab = [(x, y) for y in (578, 624, 668) for x in (463, 533, 602, 668, 728, 790, 849)]
    window_tab = [(x, 746) for x in (287, 347, 437, 500, 594, 657, 756, 809, 889)]
    out['furniture'] = {
        'pit_tables_4top': [P('QP', x, y) for x, y in pit_tab],
        'upper_tables_4top': [P('QP', x, y) for x, y in upper_tab],
        'window_tables_2top': [P('QP', x, y) for x, y in window_tab],
        'red_sofa_groups': [R('QP', *r) for r in ((377, 410, 222, 290), (990, 1052, 222, 290), (980, 1040, 600, 665), (1068, 1106, 600, 665),
                                                   (105, 175, 372, 413), (196, 235, 345, 413), (105, 175, 475, 515), (196, 235, 445, 515), (80, 98, 548, 600))],
        'dark_seat_rows': [R('QP', *r) for r in ((80, 98, 348, 498), (105, 175, 323, 340), (105, 175, 493, 512), (105, 228, 585, 610))],
        'booth_room': R('QP', 897, 967, 590, 660),
        'columns_sq': [P('QP', x, y) for x, y in ((377, 200), (377, 303), (1025, 200), (1025, 303), (85, 337), (239, 337), (394.5, 337), (547.5, 337),
                                                   (700.5, 337), (855, 337), (85, 537), (239, 537), (394.5, 537), (547.5, 537), (700.5, 537), (855, 537),
                                                   (1008, 537), (985, 590), (1098.5, 590), (985, 675), (1098.5, 674.5), (239, 737.5), (394.5, 737.5),
                                                   (547.5, 737.5), (700.5, 737.5), (855, 737.5))],
        'columns_doc': '0.85 m square columns (25 ft bay along v = 7.6 m). In the atrium they rise as white columns (photos); elsewhere red cladding piers (photo 011).',
        'wa_columns_mid': [[-3.0, v] for v in (18.0, 25.5, 33.0)],
        'wa_columns_doc': 'WP "three columns mid-house" (mic inputs on them); placed on the tier edge at the 25 ft grid',
    }
    out['vendors'] = plan['vendors']
    out['vendor_notes'] = ('Stall order and v from OSM POIs (v 16.2..40.6); counters on u = foodcourt.front_u facing +u. NEU News 2026-01-30 shows '
                           'Choolaah Indian BBQ (use it for the first stall, OSM still says Chaat House) and Kigo Kitchen next to Popeyes '
                           '("LOUISIANA" sign). The Market is a separate shop (rooms.market).')
    (HERE / 'plan.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
    for k in T:
        print(k, out['fit'][k])
    print('pit', pit, 'atrium', rooms[3]['rect'], 'bleachers', rooms[1]['rect'])
    for s in out['stairs'][:2]: print(s['id'], s['rect'])
    print('elev', out['elevators'][0]['rect'], 'corridor_e', G_room(rooms, 'corridor_e'))

if __name__ == '__main__':
    build()
