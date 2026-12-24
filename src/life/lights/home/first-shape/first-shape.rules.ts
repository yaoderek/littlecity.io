// The first shape (Home 05: the second Block). A house of one Block is a roof; the second Block the player
// sets against it makes the first thing with a name of its own, whichever way it is set:
//
//   beside   two House Blocks side by side on one level   the Long house
//   top      one House Block on another                    the Tall house
//
// Each is a Discovery once (the town plays it as any other: a pencil line round it, its name, its Blocks)
// and pays Blocks, as every Discovery before gold does: PAY.first for whichever comes first, PAY.next for
// the other. They are the town's first two entries in the Empire's almanac (src/ui/lights/almanac.ts).
//
// The first roof is never a Discovery (Home 05c): it costs its Block and pays nothing, on any ground. A lone
// roof on the island's highest ground is the rules' Lookout cottage by where it stands, and paid 2 Blocks for
// the first Block ever set down. So while the town is of fewer than FIRST_FINDS Blocks the rules find nothing
// of their own (this content wraps `ctx.discover`, the one call shared/look.ts makes): the first Discovery is
// always the second Block's, one of the two shapes here. From the third Block on, whatever the town holds is
// found like anything else, told with its line and its name (a Lookout cottage too, if the house still
// stands alone up there). The hold is read from the town itself, so a town of two Blocks saved and opened
// again finds nothing silently as it opens.
//
// Its bag (`state.content['first-shape']`): which of the two have been found. A town saved before this
// existed (play time on the clock and no bag) has both marked found and is paid nothing: nothing pops as an
// old town opens.

import { key, keyX, keyY, keyZ } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';
import { isWorlds, hersIn } from '@/empire/lights/shared/own';

// (Slice 04b) The first pays four: with trees costing a Block each, the first orchard's four trees are hers after
// the second house and the stall (6 - 1 - 1 + 4 - 2 = 6).
export const PAY = { first: 4, next: 2 } as const;
/** The rules' own Discoveries begin with the town's third Block (the first roof and the first shape come before). */
export const FIRST_FINDS = 3;

export type Shape = 'beside' | 'top';
/** The entry a shape's Discovery is told as (`discovered.entry`), and its name's key in first-shape.lines.ts. */
export const SHAPE_ENTRY: Record<Shape, string> = { beside: 'first-shape.beside', top: 'first-shape.top' };
/** The shape an entry names, or null (any other Discovery). */
export const shapeOfEntry = (entry: string): Shape | null => (entry === SHAPE_ENTRY.beside ? 'beside' : entry === SHAPE_ENTRY.top ? 'top' : null);

export interface ShapeBag {
  beside: boolean;
  top: boolean;
}

export interface FirstShape {
  /** The shapes found so far, in the order beside, top. */
  found(): Shape[];
}

export default defineRules<ShapeBag, FirstShape>({
  name: 'first-shape',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : null) as Record<string, unknown> | null;
    // (`fresh`: no bag was saved. Not kept: see install.)
    const bag: ShapeBag & { fresh?: boolean } = { beside: o?.beside === true, top: o?.top === true };
    if (!o) Object.defineProperty(bag, 'fresh', { value: true, enumerable: false });
    return bag;
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    // A town from before this existed: both are old news.
    if ((bag as { fresh?: boolean }).fresh && s.played > 0) bag.beside = bag.top = true;
    // (Old towns are past it at once: their Blocks are down.)
    const discover = ctx.discover;
    ctx.discover = (shape, dressing, mask) => {
      if ((ctx.spent?.blocks ?? 0) < FIRST_FINDS) return;
      discover(shape, dressing, mask);
    };
    /** The town as last looked through: how many blocks, and the newest (nothing changed: nothing to look for). */
    let seenSize = -1, seenSeq = -1;
    const look = (): boolean => {
      const w = ctx.ownerWorld ?? ctx.world;
      if (!w || (bag.beside && bag.top)) return false;
      if (w.blocks.size === seenSize && w.nextSeq === seenSeq) return false;
      seenSize = w.blocks.size;
      seenSeq = w.nextSeq;
      // The newest House Block that makes each shape with an older one (the one the player just set).
      const newest: Record<Shape, { at: number; seq: number } | null> = { beside: null, top: null };
      const take = (shape: Shape, at: number, seq: number): void => {
        if (!newest[shape] || seq > newest[shape].seq) newest[shape] = { at, seq };
      };
      // Only Blocks the player set down count (the rules' own test, shared/look.ts): never the houses the
      // world came with (the towns in the mist, a ruin).
      const own = (b: { kind: string; seq: number; ruin?: unknown } | undefined): boolean => !!b && b.kind === 'house' && !b.ruin && !isWorlds(b.seq, s);
      for (const k of hersIn(w, s)) {
        const b = w.blocks.get(k)!;
        if (!own(b)) continue;
        const x = keyX(k), y = keyY(k), z = keyZ(k);
        for (const [dx, dy, dz, shape] of [[1, 0, 0, 'beside'], [0, 0, 1, 'beside'], [0, 1, 0, 'top']] as const) {
          const k2 = key(x + dx, y + dy, z + dz);
          const b2 = w.blocks.get(k2);
          if (!b2 || !own(b2)) continue;
          if (b2.seq > b.seq) take(shape, k2, b2.seq);
          else take(shape, k, b.seq);
        }
      }
      let changed = false;
      // Told in the order they were set down.
      const order: Shape[] = (newest.top?.seq ?? Infinity) < (newest.beside?.seq ?? Infinity) ? ['top', 'beside'] : ['beside', 'top'];
      for (const shape of order) {
        const hit = newest[shape];
        if (!hit || bag[shape]) continue;
        const blocks = bag.beside || bag.top ? PAY.next : PAY.first;
        bag[shape] = true;
        ctx.addBlocks(blocks, hit.at, 'discovery');
        ctx.emit('discovered', { entry: SHAPE_ENTRY[shape], at: hit.at, gold: 0, blocks });
        changed = true;
      }
      return changed;
    };
    return {
      tick: () => look(),
      api: {
        found: () => (['beside', 'top'] as const).filter((x) => bag[x]),
      },
    };
  },
});
