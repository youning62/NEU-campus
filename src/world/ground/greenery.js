// ground hook of the 'greenery' agent (brief research/dispatch/streetscape/greenery.md).
// patchData(data) runs BEFORE planGround: return a (shallow-copied) data object with stale OSM areas reclassified /
// replaced (e.g. the 'Ruggles Station Improvements' construction polygon -> lawns + drive + paving).
// build(...) runs after the flat layers: verge lawn strips, tree pits etc. as overlays.
export function patchData(data) { return data; }
export async function build(ctx, plan, M, Y) {}
