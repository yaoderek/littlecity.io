// The bread chain's field (Slice 04e). Owner: Slice.
//
// Derek, 2026-12-16: "Make the field pretty cheap: your default size is a batch of four [squares] for the field and it
// only costs one block to place. That way you can place more farms and fields. Otherwise blocks are unequal, because a
// house is a block too." So the Garden squares she lays cost Blocks: one Block for every four (FIELD.squares), rounded
// up, the first square of each four paying for the four. The Garden is picked up two by two (Slice 04d,
// src/ui/lights/index.ts `startLength`), so one field is one Block.
//
// The chain itself is the rules' own (src/empire/lights/home/chains.ts): four Garden squares or more within two of a
// Windmill are a wheat field (R-G01), its grain goes to the Windmill, the flour to the bakery, the loaves to her
// stall (worth 4 a load against the apples' 1.5). The bakery she builds plainly: a House right beside the Windmill
// (a Mill house, R-H03), which bakes in an Empire (src/empire/lights/home/gold.ts, L51). The Windmill costs Blocks
// (home/tuning.ts IN_BLOCKS). The guide asks for it step by step (src/ui/lights/guide/bread.ts).
//
// Which squares are hers: those her own hand laid, approved by `allows` (every edit of her hand asks it first,
// src/ui/lights/gate.ts) and Garden in the next world the rules are shown. Never the world's own gardens (the towns in
// the mist), nor a scene's. What they cost is spent outside the world (`s.lost.blocks`, as a Stall's Block is) and
// given back when a square of hers is taken up: what is charged always matches her squares standing.
//
// (Home 39) A field pays by its size, without end, so a square costs more the more she has: four for a Block up to the first
// FIELD.steps, then two, then one. What an older save had laid (`old`) stays as it was charged, and comes back at that.
//
// Its bag (`state.content['bread']`): her Garden squares (cell keys), the Blocks charged for them, and `old`.

import type { CellKey } from '@/core/grid';
import type { Edit, World } from '@/core/world';
import { editCost, squaresToBlocks } from '@/empire/lights/shared/blocks';
import { defineRules } from '@/empire/lights/shared/content';

/** Garden squares one Block lays (Derek: "a batch of four … only costs one block"); (Home 39) how many lie at each price: [up to, squares a Block]. */
export const FIELD = { squares: 4, steps: [[16, 4], [64, 2], [Infinity, 1]] } as const;

function price(n: number): number {
  let sum = 0, from = 0;
  for (const [to, each] of FIELD.steps) {
    sum += Math.max(0, Math.min(n, to) - from) / each;
    from = to;
  }
  return sum;
}
/** The Blocks `n` of her Garden squares cost, `old` of them laid before a bigger field cost more. */
export const fieldBlocks = (n: number, old = 0): number => (n <= old ? Math.ceil(Math.max(0, n) / FIELD.squares) : Math.ceil(old / FIELD.squares + price(n) - price(old) - 1e-9));

export interface BreadBag {
  /** Her Garden squares (cell keys). */
  mine: number[];
  /** Blocks charged for them so far (in `s.lost.blocks`). */
  charged: number;
  /** Squares laid before Home 39, at four for a Block. */
  old: number;
}

export interface Bread {
  /** Garden squares one Block lays. */
  readonly perBlock: number;
  /** Her Garden squares standing. */
  squares(): number;
  /** The Blocks one more patch of `n` squares costs now. */
  costOf(n: number): number;
}

const isGarden = (w: World | null, c: CellKey): boolean => w?.floors.get(c) === 'garden';

export default defineRules<BreadBag, Bread>({
  name: 'bread',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : null) as Record<string, unknown> | null;
    const mine = Array.isArray(o?.mine) ? [...new Set(o.mine.filter((c): c is number => typeof c === 'number' && Number.isInteger(c) && c >= 0))] : [];
    const charged = typeof o?.charged === 'number' && Number.isInteger(o.charged) && o.charged >= 0 ? o.charged : 0;
    const old = typeof o?.old === 'number' && Number.isInteger(o.old) && o.old >= 0 ? o.old : mine.length;
    return { mine, charged, old };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    const mine = new Set<number>(bag.mine);
    const costOf = (n: number): number => fieldBlocks(mine.size + n, bag.old) - fieldBlocks(mine.size, bag.old);
    /** Squares her hand was allowed to lay, each with the world it was asked against: hers once Garden in a later one. */
    const pending = new Map<CellKey, World | null>();
    /** Squares that were hers in this sitting and are no longer: an undo that lays one again makes it hers again. */
    const lifted = new Set<CellKey>();

    // Her hand's edits: the new Garden squares in them cost their Blocks, after what the rest costs.
    const allows = ctx.allows;
    ctx.allows = (edits: readonly Edit[]) => {
      const w = ctx.world;
      const fresh = new Set<CellKey>();
      let blocks = 0, squares = 0, cut = -1;
      for (let i = 0; i < edits.length; i++) {
        const e = edits[i]!;
        if (e.type === 'placeFloor' && e.floor === 'garden') {
          if (isGarden(w, e.cell) || mine.has(e.cell)) continue;
          fresh.add(e.cell);
        } else {
          const c = editCost(w, e);
          blocks += c.blocks;
          squares += c.squares;
        }
        const extra = costOf(fresh.size);
        if (extra > 0 && extra + blocks + squaresToBlocks(squares) > ctx.blocksLeft()) {
          cut = i;
          break;
        }
      }
      if (cut === 0) return { ok: false, why: 'blocks' };
      const asked = cut > 0 ? edits.slice(0, cut) : edits;
      const answer = allows(asked);
      if (!answer.ok) return answer;
      for (const e of answer.edits) if (e.type === 'placeFloor' && e.floor === 'garden' && !isGarden(w, e.cell)) pending.set(e.cell, w);
      return answer;
    };

    // (Home 40) An undo or a redo: the squares of hers it lifts are given back in the same breath as those it lays again.
    const affords = ctx.affords;
    ctx.affords = (to, more = 0) => {
      const w = ctx.world, laid = new Set<CellKey>();
      let stay = 0;
      for (const c of mine) if (isGarden(to, c)) stay++;
      for (const c of lifted) if (!mine.has(c) && isGarden(to, c)) laid.add(c);
      const answer = affords(to, more + fieldBlocks(stay + laid.size) - bag.charged);
      if (answer.ok) for (const c of laid) pending.set(c, w);
      return answer;
    };

    /** The world last looked through. */
    let seen: World | null = null;
    const look = (): boolean => {
      const w = ctx.world;
      if (!w || w === seen) return false;
      seen = w;
      let changed = false;
      for (const [c, at] of pending) {
        if (at === w) continue;
        pending.delete(c);
        if (isGarden(w, c) && !mine.has(c)) {
          mine.add(c);
          lifted.delete(c);
          changed = true;
        }
      }
      for (const c of mine)
        if (!isGarden(w, c)) {
          mine.delete(c);
          lifted.add(c);
          changed = true;
        }
      const want = fieldBlocks(mine.size, bag.old);
      if (want !== bag.charged) {
        s.lost.blocks += want - bag.charged;
        bag.charged = want;
        changed = true;
      }
      if (changed) {
        bag.mine = [...mine];
        ctx.emit('changed', null);
      }
      return changed;
    };

    return {
      tick: () => look(),
      api: {
        perBlock: FIELD.squares,
        squares: () => mine.size,
        costOf,
      },
    };
  },
});
