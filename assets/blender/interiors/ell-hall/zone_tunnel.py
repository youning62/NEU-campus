"""Ell Hall r3 zone TUNNEL (stub, no geometry yet). Owner: tunnel specialist. Brief: research/interiors/ell-hall/zone-tunnel.md.

The NU tunnel corridor from Curry's CSC portal (seam: the portal frame's north face, V_PORTAL = PLAN["tunnel_r3"]["portal_v"] ≈ Curry v 66) north along Blackman's west face to the Ell Ground
Floor junction, with the bookstore glass face (east side, shallow display only), the west-wall windows / EXIT door /
"Ell Hall" exterior door, the red "BLACKMAN AUDITORIUM" end wall and the stepped soffits with red beams.
Frame: CURRY plan (u, v) via G.cbox / G.cprism / G.cslab / G.cwalk / G.ccol / G.cstair (georef.py r3 section) south of
Ell's south face (Curry v 105.45); north of it, inside Ell, use the Ell helpers (G.pbox ...). Floor y = LV['tunnel'].
Object names: TUN_* (visible), COL_TUN_*, WALK_TUN_*, STAIR_TUN_*.
"""

def build(bk, G, M):
    # r3 skeleton: geometry is added by the tunnel specialist after the user answers the blocking questions in r3-brief.md
    return []
