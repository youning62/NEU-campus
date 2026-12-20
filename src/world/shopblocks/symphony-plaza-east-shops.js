// Mass Ave east side / Huntington south side east of Mass Ave (Symphony Plaza East): storefront overlays on the
// accepted host src/world/b/east/symphony-plaza-east.js (NOT edited). All geometry is Blender-authored:
//   assets/blender/shopblocks/symphony-plaza-east-shops.blend -> assets/glb/shopblocks/symphony-plaza-east-shops.glb
// (script .agent/symphony-plaza-east-shops/build_blend.py). This module only owns POIs, labels and colliders.
//  - 234-238 Huntington (host wing): Virtuosity (NE shell) and Rayburn Music (SW shell) teal awnings, storefront frames,
//    doors; "TECHCTR @ BOSTON" frieze letters over the centre door; USPS box + grey box on the sidewalk.
//  - Tower Mass Ave NW slab, shell 2: white sign board over the door + lit OPEN sign (tenant name illegible in refs).
//  - Lucy Ethiopian Cafe / Campus Tan / Galleria Cleaners / Red Mango: in the low corner building (legacy w181035479),
//    demolished; construction site in the 2026-11 refs -> no storefronts, no labels. UndergroundHipHop.com: no street
//    presence in any ref -> no label.
// Research: research/buildings/symphony-plaza-east-shops/spec.md.
export const meta = {
  name: 'Mass Ave east side / Huntington south side east of Mass Ave (Symphony Plaza East)', zh: '交响广场东楼商铺', region: 'east',
  sources: ['mapillary:657893686529594', 'mapillary:3713516372217494', 'mapillary:371798168537000', 'mapillary:370533988646371',
    'mapillary:802204701674997', 'mapillary:229426118956415', 'mapillary:2020666108073270', 'mapillary:2436948693377602',
    'mapillary:1489164146431618', 'mapillary:4553139808268522', 'mapillary:1714276183678594', 'mapillary:701738935352134',
    'mapillary:1866204231220899', 'mapillary:851949423085691', 'mapillary:2368594570580014'],
};
export const claimsPois = ['Campus Tan@391,-331', 'Galleria Cleaners@393,-336', 'Red Mango@393,-339', 'Lucy Ethiopian Cafe@392,-326',
  'Rayburn Music@400,-355', 'TECHCTR@BOSTON@403,-358', 'UndergroundHipHop.com@408,-364', 'Virtuosity@402,-355'];
export const replaces = [];

// host wing front frame (symphony-plaza-east.js EF): u from the NE end, w outward (NW)
const A = [410.7, -366.2], B = [398.0, -352.0];
const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
const T = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], N = [-T[1], T[0]];
const at = (u, w) => [A[0] + T[0] * u + N[0] * w, A[1] + T[1] * u + N[1] * w];
const yaw = Math.atan2(N[0], N[1]);

export async function build(ctx) {
  const shop = (name, zh, u, radius = 6) => {
    const [x, z] = at(u, 1.5), [cx, cz] = at(u, 9.0);
    ctx.labels.add({ name, zh, kind: 'shop', x, z, radius, teleport: { x: cx, z: cz, yaw: Math.atan2(cx - x, cz - z) } });
  };
  shop('Virtuosity', '乐器行', 3.9);
  shop('Rayburn Music', '雷伯恩乐器行', 15.1);
  shop('TECHCTR@BOSTON', '科技中心办公楼', 9.53, 4);
  // sidewalk furniture (Blender: usps_mailbox, newsbox)
  { const [x, z] = at(12.45, 0.38); ctx.colliders.addBox(x, z, 0.52, 0.48, yaw, 0, 1.2); }
  { const [x, z] = at(7.8, 0.36); ctx.colliders.addBox(x, z, 0.5, 0.4, yaw, 0, 1.12); }
}
