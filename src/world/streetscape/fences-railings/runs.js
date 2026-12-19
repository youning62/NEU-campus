// fences-railings: verified fence / railing / wall runs (game coords, metres). Sources in research/streets/fences-railings/notes.md.
// Run kinds:
//   along: { road, a, b, side, off }  -> back-of-sidewalk line of OSM road `road`, between the projections of a and b,
//          on the side whose outward normal points to compass `side` ('N','S','E','W','NE',...); `off` = extra setback (m)
//          behind the back of the sidewalk (default 0.25).
//   p:     explicit polyline.
//   osm:   [x, z] + t -> the OSM barrier (ctx.data.barriers) of type t that passes nearest that point (<= 6 m).
// type: picket | iron | chain | screen | mural | parapet | wall | jersey | postchain | rail | mesh
// h = height above its base; gaps: 'stoops' leaves a 1.6 m opening at the middle of every building frontage.
export const RUNS = [
  // ---- Forsyth St, W side (Knowles Center / 416 Huntington front strip): black spear picket ~1.2 m, planted strip behind
  { id: 'forsyth-w', type: 'picket', h: 1.2, along: { road: 'Forsyth Street', a: [-117, 44], b: [-103, 86], side: 'W' }, src: 'mapillary:1148047130948716' },
  // ---- Huntington Ave / Forsyth St NW corner: demolished-building site behind a painted plywood mural hoarding (2026-11)
  { id: 'hunt-forsyth-mural-f', type: 'mural', h: 2.45, along: { road: 'Forsyth Street', a: [-122, 6], b: [-136, -46], side: 'W' }, src: 'mapillary:1474168741310588,1121575260670286' },
  { id: 'hunt-forsyth-mural-h', type: 'mural', h: 2.45, along: { road: 'Huntington Avenue', a: [-126, 9], b: [-157, 24], side: 'N' }, src: 'mapillary:1162201366499222' },
  { id: 'hunt-forsyth-screen', type: 'screen', h: 2.2, col: '#202322', along: { road: 'Forsyth Street', a: [-136, -47], b: [-142, -62], side: 'W' }, src: 'mapillary:964405886524202' },
  // ---- Saint Stephen St: low black iron front-yard fences (~0.95 m) with openings at the stoops
  // north side: yard line 1.9 m in front of the facades (ortho: planted yards + hedges behind the fence, 1.5-2.5 m);
  // openings + black stoop handrails only at stoops/walks seen in the panos (stoops.py ray-casts; else closed).
  // The Fenway Center frontage (x 86-142) is excluded: that fence belongs to the fenway-center module.
  { id: 'ststephen-n', type: 'iron', h: 0.95, gapsAt: [[-16, -155], [17, -173], [25, -177.5], [46, -187], [78, -205], [162, -275], [180.5, -295.5], [185, -300.5]], gapW: 1.7, stoopRails: true,
    excl: [[[84, -268], [144, -268], [144, -212], [84, -212]]],
    along: { road: 'Saint Stephen Street', a: [-4, -153], b: [236, -342], side: 'N', yard: 1.9 }, src: 'mapillary:1765509124536320,29708205758816669,1829640494908544,29979935178278803,1698354301887811,1831306168207904,1131334793013930,1923704122338712' },
  // south side (x 96-222): yard fences seen at 1131334793013930 / 1923704122338712; no stoop verified -> closed run
  { id: 'ststephen-s', type: 'iron', h: 0.95, along: { road: 'Saint Stephen Street', a: [96, -222], b: [222, -322], side: 'S', yard: 1.7 }, src: 'mapillary:1131334793013930,1923704122338712' },
  // parking-lot fences at St Stephen / Gainsborough end (OSM, confirmed 1153156297574006): black picket ~1.5 m
  { id: 'osm-lot-a', type: 'picket', h: 1.5, osm: [233, -350], t: 'fence', src: 'osm+mapillary:1153156297574006' },
  { id: 'osm-lot-b', type: 'picket', h: 1.5, osm: [236, -389], t: 'fence', src: 'osm' },
  // ---- Huntington Ave underpass beneath Mass Ave (OSM retaining walls): concrete parapet + black bar railing + piers
  { id: 'osm-underpass-w', type: 'parapet', h: 1.35, osm: [300, -280], t: 'retaining_wall', src: 'osm+mapillary:1175716224988540,1459557158943061' },
  { id: 'osm-underpass-e', type: 'parapet', h: 1.35, osm: [408, -384], t: 'retaining_wall', src: 'osm+mapillary:3713516372217494' },
  // ---- Columbus Ave NW side: Carter Playground perimeter, black picket ~1.5 m behind the SW Corridor path
  { id: 'columbus-carter', type: 'picket', h: 1.5, along: { road: 'Columbus Avenue', a: [300, 212], b: [452, 76], side: 'NW', off: 7.5 }, src: 'mapillary:1661990822088407' },
  // ---- Columbus Ave SE side at Ruggles St: construction site (2026-11): jersey barriers + green screen, then black scrim fence
  { id: 'columbus-site-jersey', type: 'jersey', h: 2.3, col: '#4d6b3c', along: { road: 'Columbus Avenue', a: [104, 396], b: [119, 379], side: 'SE' }, src: 'mapillary:1497062898994845' },
  { id: 'columbus-site-scrim', type: 'screen', h: 2.3, col: '#1e2120', along: { road: 'Columbus Avenue', a: [74, 429], b: [103.5, 396.5], side: 'SE' }, src: 'mapillary:1497062898994845' },
  // ---- OSM: Fenway parking-lot divider (chain-link) and Fens garden fences
  { id: 'osm-lot-fenway', type: 'chain', h: 1.8, osm: [0, -236], t: 'fence', src: 'osm+ortho' },
  { id: 'osm-fens-a', type: 'picket', h: 1.2, osm: [-185, -505], t: 'fence', src: 'osm+ortho' },
  { id: 'osm-fens-b', type: 'picket', h: 1.2, osm: [-146, -490], t: 'fence', src: 'osm+ortho' },
  { id: 'osm-walls-cs-a', type: 'wall', h: 0.6, osm: [400, -455], t: 'wall', src: 'osm' },
  { id: 'osm-walls-cs-b', type: 'wall', h: 0.6, osm: [383, -440], t: 'wall', src: 'osm' },
  { id: 'osm-walls-cs-c', type: 'wall', h: 0.6, osm: [393, -450], t: 'wall', src: 'osm' },
];

// OSM barriers drawn by other modules (never draw): Green Line portal ramp walls (greenline-track), Orange Line /
// SW Corridor trench walls and fences (greenline corridor.js).
export const OSM_SKIP = [[108, -110, 'retaining_wall'], [-80, 410, 'fence'], [-55, 425, 'fence'], [300, 20, 'wall'], [260, 40, 'wall'], [65, 300, 'wall']];
