"""ISEC zone 'shell' (prefix S_) -- LEAD STARTER (2026-12-19). The shell specialist owns this file from now on and replaces
the body completely (brief: research/interiors/isec/zone-shell.md). The starter only proves the pipeline: ground slab +
WALK_, the drum ground-glass line and the frontage wall with colliders, so the doors can be tested in the game.
"""

def build(bk, G, M, K):
    L = G.L
    slab = L['slab_outline']['pts']
    K.slab('S_floor', M['floor'], slab, [], -0.2, G.Y('floor'))
    K.walk_fill('S_floor', slab, G.Y('floor'))
    K.wall_along('S_drum_glass', M['glass'], L['perimeter']['drum_in0']['pts'], 0.04, G.Y('floor'), 5.25, inside=(30, 8))
    K.wall_along('S_frontage', M['wall_paint'], L['perimeter']['frontage']['pts'], 0.2, G.Y('floor'), 4.6, inside=(30, 0))
    K.wall_along('S_east_conn', M['glass'], L['perimeter']['east_connector_in']['pts'], 0.04, G.Y('floor'), 5.25, inside=(30, 8))
