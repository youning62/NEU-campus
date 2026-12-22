"""Ruggles local frame used by lane A (src/world/b/columbus/ruggles-station.js), copied here (read only use).
U along the tracks (NE), 0 = SW roof edge; V across (SE), 0 = NW facade on the Northeastern side.
P(U,V) -> world (x east, z south, m). toUV(x,z) -> (U,V)."""
E1 = (0.6740604, -0.7386762); E2 = (0.7386762, 0.6740604); U0 = -304.2227; V0 = 200.9572
def P(U, V):
    return (E1[0]*(U+U0)+E2[0]*(V+V0), E1[1]*(U+U0)+E2[1]*(V+V0))
def toUV(x, z):
    return (x*E1[0]+z*E1[1]-U0, x*E2[0]+z*E2[1]-V0)
