# ISEC pose solves (site-photo-match pose_fit.py)

Panoramas (fetch_mapillary re-projections, 1280x720, vfov 70 -> hfov 102.4 and the stored pitch are exact; only x, z,
yaw (and eye where it helps) are free). Landmarks: OSM corners (w604056696 / w694280336) at BPDA heights and the band
lines (5.8 / 10.4 / 14.8 / 19.2 / 23.6 / 30.4).

| photo | landmarks | free | rms | verdict | compare |
|---|---|---|---|---|---|
| f3_1 1772213367373889 | lab S/E corner roof, notch corner roof, S trim | x z yaw | 15.0 px (1.17 %) | OK | compare-f3-drum-s |
| f5_0 1846573333211189 | lab S/E corner roof, notch corner, S trim | x z yaw | 9.2 px (0.72 %) | OK | compare-f5-drum-se-plaza |
| f6_0 4752248721670961 | S corner at bands 14.8/19.2/23.6, arc start at the same bands | x z eye yaw | 6.6 px (0.52 %) | OK (eye 3.27: rig on a pole) | compare-f6-se-columbus |
| f7_2 501062344575236 (dash-cam) | E corner bands, storefront base, glass-tower jog top/edges | | 0.4-0.7 % with labels 5.8/14.8/23.6, but adding the Columbus-garage S corner breaks every labelling (2.5-7.7 %) | UNSOLVED | none |
| f8_2 471943920691829 (dash-cam) | glass-tower jog, garage far corner | | hfov and distance trade off (all landmarks far) | UNSOLVED | none |
| f7_1 3252032634990382 (pano) | lab S/E corners, garage corner | | 2.6 % fixed eye; implausible free | UNSOLVED | none |

The NE face (f7-f9) therefore has no pose-solved compare: photo-requests.json #4 and #5 ask for clean photos.
What the f7_2 photo shows without a pose: at the E corner the panel folds span two storeys (fold lines at the soffit
5.8, then 14.8 and 23.6: band spacing / ground-storey height = 340 / 210 px = 1.6 = 9.0 / 5.8 at ~4 deg pitch);
the per-floor folds start where the ribbons open. Modelled as a blend over 6-12 m from the corner.

f6_0 back-projection (pose above) of the SE cut-out: left jamb x 0.85-1.4 m (model 1.0), straight head ends x 5.2
(arc r 1.3 -> 6.5), knee x 9.1 on the 5.8 band, post x 9.0-9.25, white frit row 4.0-5.5 m, band 10.4 meets the
S-curve at x 7.2.
