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
// Its bag (`state.content['first-shape']`): which of the two have been found. A town saved before this
// existed (play time on the clock and no bag) has both marked found and is paid nothing: nothing pops as an
// old town opens.

import { key, keyX, keyY, keyZ } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';

export const PAY = { first: 3, next: 2 } as const;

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
      const base = s.baseSeq ?? 0;
      const own = (b: { kind: string; seq: number; ruin?: unknown } | undefined): boolean => !!b && b.kind === 'house' && !b.ruin && b.seq >= base;
      for (const [k, b] of w.blocks) {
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
