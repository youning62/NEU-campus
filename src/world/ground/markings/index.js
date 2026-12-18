// ground sub-module 'roads-markings' (owner: roads-markings agent; brief research/dispatch/streetscape/roads-markings.md).
// Called from ground.js after all flat layers + curbs are built. `disablesLegacy` keys turn off parts of the
// legacy plan.js output in ground.js: 'white' (lane lines/crosswalks/stop bars/parking stalls), 'yellow'.
export const disablesLegacy = [];
/** @param ctx ctx  @param plan planGround() result  @param M ground materials  @param Y layer heights */
export async function build(ctx, plan, M, Y) {}
