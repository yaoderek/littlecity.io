// Where she may moor (2026-12-30, Derek: "haverstock strait has like a TON of weird mooring ports that flicker around … in
// the middle of the strait, not even at the port"). Everything built on the water counted as a dock: a footbridge's span,
// an island's jetty, a wonder's walls. Now: a town's one port, a pier
// she won, and the docks she built, anywhere. Owner: Sea.

import { key } from '@/core/grid';
import type { World } from '@/core/world';
import { mineOf } from '@/world/big/relay';
import { worldsSeq } from '@/world/big/save';
import type { WorldTown } from '@/world/big/towns';

/** Columns from a town's berth its port reaches. */
export const PORT = 9;

/** Whether the column (x, z) is a dock she may moor at. `state`: her empire's as it opened, and `next` the number of the next piece then: whose a piece is; `won`: the piers she won. */
export function portOf(towns: readonly WorldTown[], world: () => World, state: unknown, next: number, won: () => readonly { x: number; z: number }[] = () => []): (x: number, z: number) => boolean {
  const { baseSeq, laid } = mineOf((state as Record<string, unknown> | undefined) ?? null), from = baseSeq ?? next;
  const by = (p: { x: number; z: number }, x: number, z: number): boolean => Math.hypot(p.x - x, p.z - z) <= PORT;
  return (x, z) => {
    const b = world().blocks.get(key(x, 0, z));
    return b?.kind === 'dock' && (!worldsSeq(b.seq, from, laid) || towns.some((t) => by(t.berth, x, z)) || won().some((p) => by(p, x, z)));
  };
}
