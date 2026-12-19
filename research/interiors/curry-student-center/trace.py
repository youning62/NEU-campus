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
LEVELS = {   # r3 stacking (research/interiors/curry-student-center/stacking.md)
    'grade': (0.0, 'game ground', 'verified'),
    'sill': (0.15, 'exterior door thresholds (canopy, SW, S, West Addition) = L1', 'exterior'),
    'L1': (0.15, 'user 1st floor = NEU Ground floor (afterHOURS, Crossroads "Ground Floor"; food court at pit level via the QP pit-wall door)', 'plan'),
    'pit': (0.15, 'Indoor Quad pit floor = L1 (food-court level)', 'plan'),
    'court': (0.6, 'exterior NW court landing', 'exterior'),
    'wa_low': (0.15, 'WP bottom tier = exterior glass sill = L1', 'plan'),
    'wa_mid': (0.6, 'WP middle tier, 3 risers above the bottom tier', 'plan'),
    'L2': (1.75, 'Indoor Quad UPPER DECK = split level of the user 1st floor (NEU "first floor", packet: Quad "2 levels"); '
                 'QP pit stair/curved stair ~8-10 treads, bleachers 5-6 rows (photo). NOT the user 2nd floor (that is f2)', 'plan'),
    'upper': (1.75, 'alias of L2 (r1/r2 name)', 'plan'),
    'ell_foyer': (2.575, 'Ell Hall foyer / corridor level (ell-hall plan.json)', 'verified'),
    'floor1': (4.3, 'WA mezzanine = exterior slab band top 4.3', 'exterior'),
    'ceiling': (4.8, 'flat ceilings over L1/L2 outside the atrium (Floor 2 slab 4.8-5.2)', 'provisional'),
    'wa_ceiling': (7.0, 'exterior WA upper glass top 6.8, deck 7.4', 'exterior'),
    'u_land': (2.675, 'r3.1: mid landing of the main U-turn stair L1 -> f2 (2 x 15 risers)', 'inferred'),
    'f2': (5.2, 'USER 2nd FLOOR (walkable, r3.1) = NEU Floor 2 (Ballroom, 2nd Floor Suites 228A/B, seating, Ell link): a full storey above L1 '
                '(user: "one full storey, two flights, 180-degree turn"); exterior 2nd-floor windows 5.0-7.4', 'exterior'),
    'f2_ceiling': (8.6, 'ceiling of f2 outside the atrium (Floor 3 slab 8.6-9.0)', 'provisional'),
    'link_ceiling': (5.4, 'Ell link ceiling = Ell corridor ceiling (Blackman west wing roof deck 7.2, walls 7.8)', 'inferred'),
    'f3': (9.0, 'NEU Floor 3 (McLeod 318-322, 333, 348): bottom of the exterior 2-storey strips 9.0-15.6', 'provisional'),
    'f4': (12.8, 'NEU Floor 4 (434 CSC, 4th Floor Suites): behind the strip spandrel ~12.3', 'provisional'),
    'skylight': (16.6, 'atrium skylight under the central high roof (main roof 16.7, high box 21.0)', 'provisional'),
}

def build():
    plan = json.loads((HERE / 'plan.json').read_text())
    out = {
        '_doc': ('Curry Student Center interior plan r3.1 (walkable: user 1st floor = L1 0.15 + Quad upper deck L2 1.75; user 2nd floor = f2 5.2 + Ell link; see stacking.md), PLAN coordinates (u ENE along the south facade from the SW corner, v NNW), metres. '
                 'Traced from the official event-venue packets (see research/interiors/curry-student-center/trace.py, brief.md section 2); '
                 'regenerate with python3 -I research/interiors/curry-student-center/trace.py. Rects are [u0, u1, v0, v1]. '
                 'conf: plan (traced from QP/WP) | exterior | osm | photo | inferred (lead decision, no direct source) | provisional.'),
        'version': 3.1,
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
    out['doors'] = list(doors.values())

    pit = R('QP', 413, 988, 178, 436)
    pit_floor = [P('QP', 413, 178), P('QP', 988, 178), P('QP', 988, 391), P('QP', 810, 391), P('QP', 810, 436), P('QP', 413, 436)]
    rooms = [
        dict(id='pit', name='Indoor Quad pit (lower floor)', rect=pit, poly=pit_floor, floor='L1',
             src='QP pit walls x413/988, y178; pit edge where the bleachers start y436 (dotted); 25 fair tables', conf='plan'),
        dict(id='bleachers', name='Pit bleachers (wooden tiered seating)', rect=R('QP', 413, 810, 436, 509), floor='pit', top='upper',
             rise_dir=[-1, 0], src='QP dotted tier lines y436..509 between the pit floor and the upper-level rail; photos neu_m041v018x, curry-sabo (wood, ~5-6 tiers)', conf='plan'),
        dict(id='kiosk', name='TV kiosk block (2-screen console facing the pit)', rect=R('QP', 810, 988, 391, 481), floor='L2',
             src='QP solid edge y391 + dotted inner rectangles; photo neu_m041v018x (wood console, 2 screens, at the foot of the bleachers)', conf='plan'),
        dict(id='atrium', name='Atrium void over the pit (skylit, balconies on floors 2-4)', rect=R('QP', 413, 988, 178, 525), floor='pit',
             top='skylight', src='packet text "high ceiling with natural light"; photos curry-sabo + neu_m041v018x; BPDA central high box u 9.5-37.8', conf='plan'),
        dict(id='quad', name='Indoor Quad upper level (west strip = West Addition top tier)', rect=[0.3, 12.6, 0.3, 40.7], floor='L2',
             src='QP area between the old west wall (y757) and the pit-edge rail (y525); 21 four-tops + 10 window tables', conf='plan'),
        dict(id='lounge_n', name='North lounge (red couches) above the canopy entry', rect=[7.3, 26.6, 39.3, 57.1], floor='L2',
             src='QP x45..413, y227..610 (red sofas, dark seats); curved balustrade toward the entry hall', conf='plan'),
        dict(id='corridor_e', name='Corridor to the east wing (2 double doors at its end)', rect=rnd(R('QP', 255, 378, 48, 227)), floor='L1',
             src='QP top-left protrusion with 2 double doors at y48', conf='plan'),
        dict(id='lobby_s', name='South strip (between the pit and the south facade)', rect=[0.3, 29.3, 0.3, 10.5], floor='L2',
             src='QP x988..1207, y190..757 (red couches, booth); QP glazed line at v~4.6 vs exterior facade v 0 (exterior kept)', conf='plan'),
        dict(id='entry_hall', name='Canopy entry hall (L1, at the door sill)', rect=[2.6, 9.6, 48.6, 56.9], floor='L1',
             src='QP recess x75..178, y610..730 behind the canopy door + wide stair; shifted/clipped to the exterior (court u 0-7, v 41-46 is outside)', conf='plan'),
        dict(id='foodcourt', name='Food court (counters face east, kitchens back onto the pit wall)', rect=[29.6, 50.1, 10.5, 46.2], floor='L1',
             front_u=35.2, facing=[1, 0], kitchen_u=[29.6, 35.2],
             src='INFERRED: QP shows a solid pit east wall (u 29.3) with TVs, a door at its S end and a corridor to the E wing at its N end; '
                 'counters/kitchens are outside the venue drawings. OSM vendor v-order kept; OSM u (18-23) falls inside the pit and is rejected. '
                 'Photos 011 (corridor along counters), 015 (seating, big windows = east facade)', conf='inferred'),
        dict(id='starbucks_afterhours', name='Starbucks + afterHOURS (one room)', rect=[29.6, 50.1, 0.3, 10.5], floor='L1', poi=[38.1, 7.1],
             src='OSM POI Starbucks; Afterhours packet: "Afterhours shares the room with Starbucks", ground floor, 276 clear floor; photo afterHOURS.jpg (curved wood counter, ramp)', conf='osm'),
        dict(id='market', name='the Market', rect=[36.5, 44.0, 46.4, 52.5], floor='L1', poi=[18.1, 48.4],
             src='OSM POI (v 48.4); placed east of the corridor, toward the Crossroads exit', conf='inferred'),
        dict(id='crossroads', name='Campus Crossroads corridor (to Ell Hall / bookstore)', rect=[30.5, 36.5, 46.4, 57.4], floor='L1',
             src='OSM indoor footway (34.3,52.8)->(34.2,59.1); venue text', conf='osm'),
        dict(id='boh', name='Back of house (closed)', rect=[44.0, 50.1, 46.4, 57.1], floor='L1', src='remaining NE block', conf='inferred'),
        dict(id='wa_low', name='West Addition bottom tier (glass bump)', rect=[-11.2, -3.6, 16.9, 40.7], floor='wa_low',
             src='WP bump x560..1445, tier edge double line y1330..1355 -> u -3.3..-3.9; 25\'x80\' (packet)', conf='plan'),
        dict(id='wa_mid', name='West Addition middle tier', poly=[[-4.1, 10.9], [0.3, 10.9], [0.3, 40.7], [-3.6, 40.7], [-3.6, 16.9], [-4.1, 16.9]],
             floor='wa_mid', src='WP middle tier; open to the Quad strip (top tier) along u 0.3 since lane A removed the u = 0 collider '
                 '(WP puts the tier edge at u 2.9-4.7: 2.7 m QP/WP disagreement, QP wins)', conf='plan'),
        dict(id='wa_mezz', name='West Addition mezzanine (loft)', poly=[[-11.2, 16.9], [-3.0, 16.9], [-3.0, 38.4], [-0.3, 38.4], [-0.3, 40.7], [-11.2, 40.7]],
             floor='floor1', src='WM 65\'x40\' loft; slab = exterior slab band 3.6-4.3 (all bump faces); open edge u -3.0 with glass balustrade (photo West_Addition_Curry.png)', conf='plan'),
        dict(id='s_vestibule', name='South vestibule (L1): S door -> Starbucks/afterHOURS door + s_steps up', rects=[[23.9, 28.83, 0.3, 1.6], [26.9, 28.83, 1.6, 4.6]],
             floor='L1', src='stacking.md section 4 (S door at sill; afterHOURS on the ground floor)', conf='inferred'),
        dict(id='ell_link', name='Curry -> Ell Hall indoor link (Blackman west wing, Gallery hallway)', rect=[7.4, 9.8, 57.1, 105.45], floor='ell_foyer',
             head=[7.4, 9.8, 52.6, 57.1], head_note='link_steps inside Curry: f2 5.2 at v 52.6 down to 2.575 at v 57.1; f2 slab void over the head with rails; '
             'L1 entry hall walks underneath (underside >= 2.3)', ceiling='link_ceiling', wall_t=0.2,
             src='stacking.md section 6: Ell plan.json corridor_w + Blackman packet (Gallery hallway west of the auditorium); Blackman frame = Curry frame shifted (u-2.3, 105.45-v)', conf='inferred'),
        # ---- r3.1: user 2nd floor (f2, walkable) + the U-turn stair hall
        dict(id='u_stair_hall', name='Main U-turn stair L1 -> f2 (open, no enclosure; void through the f2 slab)', rect=[26.8, 30.4, 47.0, 53.4],
             floor='L1', src='user: full storey, 2 flights, 180-degree turn; position inferred (between corridor_e/food court and Crossroads)', conf='inferred'),
        dict(id='f2_plate', name='Floor 2 walkable plate (seating, lounges, gallery around the atrium)', outline='main_outline', floor='f2',
             voids=[[11.64, 29.08, 10.66, 38.98], [26.8, 30.4, 47.0, 53.4], [7.4, 9.8, 52.6, 57.4]], rail_on_voids=True, ceiling='f2_ceiling',
             src='exterior 2nd-floor windows 5.0-7.4; photo neu_m041v018x (people at the upper balcony rail a full storey above the pit)', conf='inferred'),
        dict(id='ballroom', name='CSC Ballroom (closed room, visible: double doors + glazing to the gallery)', rect=[31.0, 50.1, 8.0, 41.0], floor='f2', walkable=False,
             src='Ballroom-CSC_Layouts (~33 x 20 m, windows on one long side = east facade, stage at one short end); position inferred (east block)', conf='inferred'),
        dict(id='suites_228', name='2nd Floor Suites CSC 228A/B (closed, 2 doors)', rect=[0.3, 9.0, 14.0, 30.0], floor='f2', walkable=False,
             src='2nd Floor Suites packet: "directly across from the CSC Ballroom on the 2nd floor"; position inferred (west side, across the atrium)', conf='inferred'),
        dict(id='elev_bridge_f2', name='f2 bridge from the west gallery to the glass elevator', rect=[11.64, 13.98, 13.6, 15.6], floor='f2', conf='inferred'),
    ]
    out['rooms'] = rooms

    # ---------------------------------------------------------------- partitions / edges (plan segments)
    out['edges'] = [
        dict(id='pit_wall_n', a=P('QP', 413, 178), b=P('QP', 413, 331), kind='wall', h_from='pit', h_to='ceiling', src='QP', conf='plan'),
        dict(id='pit_wall_e', a=P('QP', 413, 178), b=P('QP', 988, 178), kind='wall', h_from='pit', h_to='ceiling',
             note='east wall of the pit, 3 TVs, door at its south end (tv_v, door_v)', tv_v=[round(T['QP'](x, 178)[1], 2) for x in (530, 645, 762)],
             door_v=round(T['QP'](969, 178)[1], 2), door_open=True, door_note='r3: OPEN double door, pit (L1) <-> food court (L1), same level', src='QP (TV rectangles on the wall; packet: 3 TVs, wall plates below them)', conf='plan'),
        dict(id='pit_wall_s', a=P('QP', 988, 178), b=P('QP', 988, 481), kind='wall', counter_u=round(P('QP', 988, 330)[0], 2), h_from='pit', h_to='ceiling', src='QP', conf='plan'),
        dict(id='pit_rail', a=P('QP', 385, 517), b=P('QP', 988, 517), kind='rail_counter', gap_v=rnd([T['QP'](647, 0)[1], T['QP'](600, 0)[1]]),
             note='upper-level edge: counter rail with bar stools facing the pit, opening at the straight stair', src='QP double line y509..525 + stools', conf='plan'),
        dict(id='west_edge', a=[0.3, 10.9], b=[0.3, 40.7], kind='tier_edge', h_from='wa_mid', h_to='upper',
             gap_v=[[11.2, 13.2], [38.2, 40.5]], piers_v=[17.34, 24.99, 32.57],
             note='old 1965 west wall line, now OPEN between the Quad strip (top tier, 1.05) and the WA middle tier (0.6): 0.45 m step face '
                  '+ 1.07 m glass rail on the upper side, open at gap_v where stairs wa_quad_s/wa_quad_n climb; the exterior still renders '
                  'its brick wall on u = 0 (requests.md #10 asks lane A to hide it for y 0..7.4)',
             src='WP tier lines + dash-dot accessible route at the N end; QP window tables along it', conf='plan'),
        dict(id='curved_balustrade', pts=[P('QP', 80, 621), P('QP', 120, 625), P('QP', 160, 618), P('QP', 200, 600), P('QP', 228, 587)], kind='balustrade',
             note='curved solid balustrade/bench between the north lounge (upper) and the entry hall (sill); 0.8 m wide', src='QP', conf='plan'),
    ]

    # ---------------------------------------------------------------- stairs
    out['stairs'] = [
        dict(id='pit_stair', rect=R('QP', 600, 647, 436, 509), rise_dir=[-1, 0], y0='L1', y1='L2', risers=10,
             src='QP straight stair, 8 tread lines', conf='plan'),
        dict(id='curved_stair', rect=R('QP', 388, 493, 331, 394), rise_dir=[0, 1], y0='L1', y1='L2', risers=10, curved=True,
             src='QP curved stair at the pit NW corner (~10 treads, drawn as an arc)', conf='plan'),
        dict(id='entry_stair', rect=[7.3, 9.6, 45.8, 48.6], rise_dir=[0, -1], y0='L1', y1='L2', risers=10, width_plan=6.2,
             src='QP wide stair (3 lanes, 2 handrails) x178..225, y603..727 between the canopy entry and the Quad strip; narrowed and moved '
                 'into u >= 7.3 because the exterior keeps u 0-7, v 41-46 as an open court', conf='plan'),
        dict(id='sw_steps', rect=[1.6, 4.4, 4.5, 7.5], rise_dir=[1, 0], y0='L1', y1='L2', risers=10, src='exterior SW door at sill (landing u 0.3-1.6 at sill, in-point there); QP draws no stair here', conf='inferred'),
        dict(id='s_steps', rect=[23.9, 26.9, 1.6, 4.6], rise_dir=[0, 1], y0='L1', y1='L2', risers=10, src='exterior S door at sill', conf='inferred'),
        dict(id='court_steps', rect=[8.6, 10.6, 41.4, 44.4], rise_dir=[1, 0], y0='court', y1='L2', risers=7, src='exterior NW court landing 0.6', conf='inferred'),
        dict(id='wa_tier_steps', rect=[-3.9, -3.3, 16.9, 40.7], rise_dir=[1, 0], y0='wa_low', y1='wa_mid', risers=3, src='WP tier edge double line', conf='plan'),
        dict(id='wa_quad_s', rect=[-1.7, 0.3, 11.2, 13.2], rise_dir=[1, 0], y0='wa_mid', y1='L2', risers=7, src='walk-through WA middle tier -> Quad strip (S end)', conf='inferred'),
        dict(id='wa_quad_n', rect=[-1.7, 0.3, 38.6, 40.5], rise_dir=[1, 0], y0='wa_mid', y1='L2', risers=7, src='WP dash-dot accessible route at the N end', conf='plan'),
        dict(id='wa_stair', rect=[-2.6, -1.0, 29.0, 38.4], rise_dir=[0, 1], y0='wa_mid', y1='floor1', risers=23,
             src='photo West_Addition_Curry.png (glass stair, green-lit glass treads, to the mezzanine); WM shows the stairs at its N end', conf='photo'),
        dict(id='lounge_stair', rect=[26.7, 29.5, 41.0, 43.4], rise_dir=[-1, 0], y0='L1', y1='L2', risers=10,
             src='r3: corridor_e (food court end doors, Crossroads) is at L1; stair from the north lounge (L2) down into it', conf='inferred'),
        dict(id='u_stair_a', rect=[26.8, 28.5, 47.0, 51.2], rise_dir=[0, 1], y0='L1', y1='u_land', risers=15,
             src='r3.1 main U-turn stair, flight 1 (user: 2 flights, 180-degree turn); landing [26.8, 30.4, 51.2, 53.0] at u_land', conf='inferred'),
        dict(id='u_stair_b', rect=[28.7, 30.4, 47.0, 51.2], rise_dir=[0, -1], y0='u_land', y1='f2', risers=15,
             src='r3.1 main U-turn stair, flight 2, arrives on f2 at v 47.0', conf='inferred'),
        dict(id='link_steps', rect=[7.4, 9.8, 52.6, 57.1], rise_dir=[0, -1], y0='ell_foyer', y1='f2', risers=16,
             src='r3.1 Ell link: f2 5.2 down to the Ell foyer level 2.575 INSIDE Curry, because the Blackman west wing roof deck is at 7.2 '
                 '(no headroom for a 5.2 corridor); game exterior is flat; in reality Curry Floor 2 ~ Ell Floor 2', conf='inferred'),
    ]
    out['elevators'] = [
        dict(id='elev_atrium', rect=R('QP', 860, 957, 418, 478), glass=True, stops=['L1', 'L2', 'f2', 'f3', 'f4'], doors={'L1': [1, 0], 'L2': [-1, 0], 'f2': [-1, 0]},
             src='QP dotted (glass) box inside the kiosk block; photo neu_m041v018x glass elevator; BPDA penthouse u 12.5-17.4', conf='provisional'),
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
    print('elev', out['elevators'][0]['rect'], 'corridor_e', rooms[6]['rect'])

if __name__ == '__main__':
    build()
