// (World 13) The Iron Fleet's ships, drawn on the frigate's part by their looks (rig.ts IRON_LOOK). Never drawn in
// Free build; never a town ship's or hers.
//
//   the ironclad     a long low hull of iron over a red bottom, a brass band along it, a ram at the stem; amidships an
//                    armoured battery of iron, three black ports a side, a brass band round it; two funnels banded
//                    rust; two masts with course and topsail
//   the paint        Look 02's iron livery (./empire/livery.ts: iron, rust and brass) and the one style's finish (its
//                    plates' seams, the rust sheer strake, anchors: ./empire/finish.ts), its sails the style's cloth
//   the turret ship  shorter and lower, a round turret fore and aft on its centreline, two guns run out of each; one
//                    funnel between them, a mast forward of it
//   `lost`           (a bitmask of masts, fore 1, main 2) leaves a mast shot away as a stump; its funnels stand.
//
// Frame: afloat, +Z the bow.

import { compose, rotationX, translation } from '@/core/mat4';
import type { MeshBuilder } from '@/gen/mesh';
import { PALETTE, RAMPS } from '@/style/palette';
import { drawShipHull } from './hull';
import { drawMast, lantern, line, prism, shrouds } from './kit';
import type { ShipPaint } from './paint';
import { IRON_LOOK, ironFunnels, onMast, type ShipRig } from './rig';

/** Its hull's bands (boot top, the brass wale): the one style's finish reads them. */
export const IRON_BANDS = { boot: 0.07, wale: [0.3, 0.36] } as const;

export function drawIronclad(b: MeshBuilder, rig: ShipRig, paint: ShipPaint, look: number, lostBits = 0): void {
  const turret = look === IRON_LOOK.turret;
  const lost = (i: number): boolean => (lostBits & (1 << i)) !== 0;
  const hull = drawShipHull(b, rig.spec, paint, { boot: IRON_BANDS.boot, wale: [...IRON_BANDS.wale], waleOut: 0.02 });
  const deck = rig.spec.decks[0]!.y;

  // The ram: an iron beak at the stem, just over the water.
  b.with({ color: PALETTE.metal, ink: 'ram' }, () => {
    const z = hull.z(1, 0.05);
    prism(b, [[z - 0.3, -0.12], [z + 0.42, 0.04], [z + 0.4, 0.12], [z - 0.3, 0.26]], () => 0.09);
  });

  if (!turret) {
    // The battery: a box of iron amidships, its sides sloping in, three ports a side, a rail round its roof.
    const z0 = hull.z(0.33, deck), z1 = hull.z(0.67, deck), w = rig.spec.beam * 0.34;
    b.with({ color: paint.upper, ink: 'battery' }, () => {
      b.box([-w, deck, z0], [w, deck + 0.5, z1], { skip: ['bottom'] });
      b.box([-w + 0.06, deck + 0.5, z0 + 0.06], [w - 0.06, deck + 0.56, z1 - 0.06], { skip: ['bottom'] });
    });
    b.with({ color: PALETTE.ink, ink: 'ports' }, () => {
      for (let i = 0; i < 3; i++) {
        const z = z0 + ((i + 0.5) / 3) * (z1 - z0);
        for (const side of [1, -1]) b.box([side * w - 0.02, deck + 0.16, z - 0.1], [side * w + 0.02, deck + 0.34, z + 0.1]);
      }
    });
    b.with({ color: paint.trim, ink: 'battery-band' }, () => b.box([-w - 0.012, deck + 0.42, z0 - 0.012], [w + 0.012, deck + 0.47, z1 + 0.012], { skip: ['bottom', 'top'] }));
  } else {
    // Two turrets on the centreline, two guns run out of each over the bow and over the stern.
    for (const [t, dir] of [[0.78, 1], [0.24, -1]] as const) {
      const zc = hull.z(t, deck);
      b.with({ color: paint.upper, ink: `turret${dir}` }, () => b.at(translation(0, deck, zc), () => b.lathe([[0.44, 0], [0.44, 0.36], [0.38, 0.42], [0, 0.42]], { segments: 12 })));
      b.with({ color: paint.trim, ink: `turret-band${dir}` }, () => b.at(translation(0, deck, zc), () => b.lathe([[0.452, 0.27], [0.452, 0.32]], { segments: 12 })));
      b.with({ color: PALETTE.ink, ink: `guns${dir}` }, () => {
        for (const x of [-0.14, 0.14]) {
          b.at(compose(translation(x, deck + 0.2, zc + dir * 0.36), rotationX((dir * Math.PI) / 2)), () => b.lathe([[0.055, 0], [0.045, 0.5], [0.05, 0.52], [0, 0.52]], { segments: 6 }));
        }
      });
    }
  }

  // The funnels: black, banded red near the top, a black cap; standing on the deck.
  ironFunnels(look).forEach(([, top, z], i) => {
    b.with({ color: PALETTE.ink, ink: `funnel${i}` }, () => b.at(translation(0, deck, z), () => b.lathe([[0.17, 0], [0.17, top - deck - 0.12], [0.19, top - deck - 0.1], [0.19, top - deck], [0, top - deck]], { segments: 10 })));
    b.with({ color: paint.emblem, ink: `funnel-band${i}` }, () => b.at(translation(0, deck, z), () => b.lathe([[0.176, top - deck - 0.42], [0.176, top - deck - 0.24]], { segments: 10 })));
  });

  // Masts and their rigging (a mast shot away is a stump).
  rig.masts.forEach((m, i) => drawMast(b, lost(i) ? { ...m, head: m.foot + 0.55, top: null } : m, paint.spar, RAMPS.wood[7]!, `mast${i}`));
  b.with({ color: paint.rope, ink: 'rigging' }, () => {
    rig.masts.forEach((m, i) => {
      if (lost(i)) return;
      shrouds(b, onMast(m, (m.top ?? m.head * 0.6) - 0.04), (dz) => {
        const tt = hull.t(m.z + dz - 0.2);
        const y = hull.rail(tt);
        return [hull.outer(tt, y) + 0.03, y, hull.z(tt, y)];
      }, 2, 0.2);
    });
    const fore = rig.masts[0]!;
    if (!lost(0)) line(b, onMast(fore, fore.top! + 0.05), [0, rig.spec.rail(1) + 0.05, hull.z(1, rig.spec.rail(1))]);
    const main = rig.masts[1];
    if (main && !lost(0) && !lost(1)) line(b, onMast(main, main.top! + 0.05), onMast(fore, fore.foot + 0.4));
  });
  rig.lanterns.forEach(([x, y, z], i) => lantern(b, x, y, z, 0.08, `lantern${i}`));
}
