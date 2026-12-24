// A fore-and-aft sail cut to its corners (rig.ts SailDef.cut): the Boatyard's boats' mainsails and headsails (Sea 43), in the
// Empire's canvas (../empire/cloth.ts). Owner: Sea.
//
//   cloth   from its luff aft, bellying to `side`, its seams running across; a headsail's clew lies out to the lee side
//   yard    what is always shown: a mainsail's boom and the sail stowed along it (hidden in the cloth once it is up); a
//           headsail's stay with the sail rolled along it

import type { Vec3 } from '@/core/mat4';
import type { ColorInput, MeshBuilder } from '@/gen/mesh';
import { ball } from '../../kit';
import { stick } from '../../boats/hull';
import { sheet } from '../empire/cloth';
import type { Livery } from '../empire/livery';
import type { SailDef } from '../rig';

const mix = (a: Vec3, c: Vec3, k: number): Vec3 => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];
/** A headsail's clew lies this far out to the lee side. */
const SHEETED = 0.42;

/** `stripes`: the cloths' colours from the foot up (a boat's own; none: the livery's cloth with its mark across). */
export function cutCloth(b: MeshBuilder, sail: SailDef, liv: Livery, side: number, stripes?: readonly ColorInput[]): void {
  const c = sail.cut!;
  const nu = 5, nv = stripes ? Math.max(6, stripes.length) : 8;
  const h = Math.max(0.3, c.head[1]);
  sheet(
    b, nv, nu,
    // (u runs up the sail, v from the luff aft: the seams between the cloths then lie across it.)
    (u, v) => {
      const luff = mix(c.tack, c.head, u), leech = mix(c.clew, c.peak, u);
      const p = mix(luff, leech, v);
      const out = c.stay ? side * SHEETED * v * (1 - u) : 0;
      return [out, p[1], p[2] - c.roach * Math.sin(Math.PI * u) * v];
    },
    [side, 0, 0],
    (u, v) => 0.012 + sail.belly * 1.45 * Math.sin(Math.PI * Math.min(1, v * 1.15 + 0.02)) ** 0.75 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) ** 0.7),
    (i) => (stripes ? stripes[Math.min(stripes.length - 1, Math.floor((i / nv) * stripes.length))]! : i === nv - 3 ? liv.emblem : liv.cloth),
    liv.seam, 'cloth',
    (y) => 0.06 + 0.18 * Math.min(1, Math.max(0, y / h)),
  );
}

export function cutFurl(b: MeshBuilder, sail: SailDef, liv: Livery): void {
  const c = sail.cut!;
  if (c.stay) {
    b.with({ color: liv.rope, ink: 'stay' }, () => stick(b, c.tack, c.head, 0.022));
    return;
  }
  const end: Vec3 = [0, c.clew[1], c.clew[2] - 0.12];
  b.with({ color: liv.spar, ink: 'yard' }, () => stick(b, [0, -0.03, 0.02], [0, end[1] - 0.03, end[2]], 0.055));
  b.with({ color: liv.cloth, ink: 'furl' }, () => ball(b, 0, c.clew[1] / 2 + 0.035, end[2] / 2, 0.045, 0.05, -end[2] / 2 - 0.05, 6, 8));
}
