// Streetscape sub-module registry (owned by the streetscape lead). Order = placement priority:
// earlier modules claim sidewalk space first (big fixed items before small scatter).
import * as busStops from './bus-stops/index.js';
import * as signalsSigns from './signals-signs/index.js';
import * as fencesRailings from './fences-railings/index.js';
import * as lampsFurniture from './lamps-furniture/index.js';
import * as greenery from './greenery/index.js';

export const SUBS = [busStops, signalsSigns, fencesRailings, lampsFurniture, greenery];
