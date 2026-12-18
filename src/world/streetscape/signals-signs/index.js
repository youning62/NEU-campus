// streetscape sub-module 'signals-signs' (owner: signals-signs agent; brief research/dispatch/streetscape/signals-signs.md).
// Called from streetscape.js via streetscape/_sub.js BEFORE the legacy scatter, so props placed here claim space
// (S.geo.occupy) and legacy random props avoid them. Keys listed in `disables` switch off legacy sections.
export const name = 'signals-signs';
export const disables = [];
/** @param ctx world ctx (legacy-filtered data) @param S shared streetscape services (see streetscape.js "S = {")*/
export async function build(ctx, S) {}
