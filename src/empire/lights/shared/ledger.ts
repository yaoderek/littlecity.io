// Gold's ledger and the blocks' (design 7.1): paying and spending gold, blocks in and left, specials held,
// what an edit may cost, and buying blocks and specials. Owner: Platform.

import type { CellKey } from '@/core/grid';
import { isGrownGun } from '@/core/guns';
import type { Edit, World } from '@/core/world';
import { type EarnedWhy, type Empire, type EmpireEvents, SPECIAL_PIECES, type SpecialPiece } from '../../lights-api';
import { BLOCK_PRICE, COIN_SECONDS, COIN_SUMS, SPECIAL } from '../tuning';
import { comesWith, type Cost, editCost, spentIn, squaresToBlocks } from './blocks';
import type { Ctx } from './context';
import { hersIn, isWorlds } from './own';

/** The round sum a producer's coin is: the smallest of COIN_SUMS at least COIN_SECONDS of its rate. */
export function coinOf(rate: number): number {
  const want = rate * COIN_SECONDS;
  for (const c of COIN_SUMS) if (c >= want) return c;
  return COIN_SUMS[COIN_SUMS.length - 1]!;
}

export function installLedger(ctx: Ctx): void {
  const s = ctx.s;
  const emit = ctx.emit;
  function pay(gold: number, at: CellKey, why: EarnedWhy): void {
    if (gold <= 0) return;
    s.gold += gold;
    emit('earned', { at, gold, why });
  }
  function payGold(gold: number, at: CellKey, why: EarnedWhy): void {
    pay(gold, at, why);
  }
  function addBlocks(n: number, at: CellKey | null, why: EmpireEvents['blocks']['why']): void {
    if (n <= 0) return;
    s.blocksIn += n;
    emit('blocks', { at, n, why });
    emit('changed', null);
  }
  function blocksLeft(): number {
    if (!ctx.spent) return s.blocksIn - s.lost.blocks - squaresToBlocks(s.lost.squares);
    return s.blocksIn - ctx.spent.blocks - s.lost.blocks - squaresToBlocks(ctx.spent.squares + s.lost.squares);
  }
  function held(p: SpecialPiece): number {
    return (s.owned[p] ?? 0) - (ctx.spent?.specials[p] ?? 0) - (s.lost.specials[p] ?? 0);
  }
  function givePiece(p: SpecialPiece, n = 1): void {
    if (!SPECIAL_PIECES.includes(p) || !(n >= 1)) return;
    s.owned[p] = (s.owned[p] ?? 0) + Math.floor(n);
    emit('changed', null);
  }
  function writeOff(c: Cost): void {
    s.lost.blocks += c.blocks;
    s.lost.squares += c.squares;
    if (c.special) s.lost.specials[c.special] = (s.lost.specials[c.special] ?? 0) + 1;
  }
  function specialPrice(p: SpecialPiece): number {
    const { price, step } = SPECIAL[p];
    if (step) return Math.round(price * (1 + step * Math.max(0, (s.owned[p] ?? 0) - (s.lost.specials[p] ?? 0))));
    return Math.round(SPECIAL[p].price * SPECIAL[p].growth ** (s.bought.specials[p] ?? 0));
  }
  function blockPrice(n: number): number {
    let sum = 0;
    // The count bought is what is saved; the price is worked out from it (the first ten ease in).
    for (let i = s.bought.blocks; i < s.bought.blocks + n; i++) sum += BLOCK_PRICE.first * BLOCK_PRICE.growth ** i * Math.min(1, BLOCK_PRICE.ease.from + BLOCK_PRICE.ease.by * i);
    return Math.ceil(sum - 1e-9);
  }
  function allows(edits: readonly Edit[]): { ok: true; edits: readonly Edit[] } | { ok: false; why: 'blocks' | 'special' | 'gold' } {
    let blocks = 0;
    let squares = 0;
    const specials: Partial<Record<SpecialPiece, number>> = {};
    const base = ctx.spent ? ctx.spent.squares + s.lost.squares : s.lost.squares;
    const given = comesWith(edits);
    for (let i = 0; i < edits.length; i++) {
      const e = edits[i]!;
      if (given.size && e.type === 'placeBlock' && e.kind === 'dock' && given.has(e.cell)) continue;
      const c = editCost(ctx.world, edits[i]!);
      if (c.special) {
        const n = (specials[c.special] ?? 0) + 1;
        // (Fighting 48) The trees felled for it come first in the list and are no part laid of it: it is still to be bought.
        if (n > held(c.special)) return edits.slice(0, i).some((x) => x.type !== 'eraseBlock') ? { ok: true, edits: edits.slice(0, i) } : { ok: false, why: 'special' };
        specials[c.special] = n;
      }
      const b = blocks + c.blocks;
      const q = squares + c.squares;
      const extra = b + squaresToBlocks(base + q) - squaresToBlocks(base);
      if ((c.blocks > 0 || c.squares > 0) && extra > blocksLeft()) return i > 0 ? { ok: true, edits: edits.slice(0, i) } : { ok: false, why: 'blocks' };
      blocks = b;
      squares = q;
    }
    // Bridges past six squares in a span cost gold (Stage 5a).
    if (ctx.bridgeExtra(edits) > s.gold) return { ok: false, why: 'gold' };
    return { ok: true, edits };
  }
  /**
   * (Home 40) May the town go back (or on) to `to`, another moment of its own? Asked of the whole of it, what it gives back
   * and the world's own trees with it: priced piece by piece, a building set down over a wood could not be undone with the
   * last Block, for the trees it had felled were charged as hers. `more`: Blocks it would cost beside its pieces.
   */
  function affords(to: World, more = 0): ReturnType<Ctx['affords']> {
    const then = spentIn(to, s, ctx.natural), left = blocksLeft(), back = ctx.returning(to);
    for (const p of SPECIAL_PIECES) {
      const n = (s.owned[p] ?? 0) - (then.specials[p] ?? 0) - (s.lost.specials[p] ?? 0) + (back.specials[p] ?? 0);
      if (n < 0 && n < held(p)) return { ok: false, why: 'special', piece: p };
    }
    const after = s.blocksIn - then.blocks - s.lost.blocks - squaresToBlocks(then.squares + s.lost.squares - back.squares) + back.blocks - more;
    return after < 0 && after < left ? { ok: false, why: 'blocks' } : { ok: true };
  }
  /** What was written off and stands again in `to`: a ruin taken away, and that undone. */
  function returning(to: World): Cost & { specials: Partial<Record<SpecialPiece, number>> } {
    const out = { blocks: 0, squares: 0, special: null, specials: {} as Partial<Record<SpecialPiece, number>> };
    for (const [cell, o] of ctx.writtenOff) {
      if (to.blocks.get(cell)?.seq !== o.seq) continue;
      out.blocks += o.cost.blocks;
      out.squares += o.cost.squares;
      if (o.cost.special) out.specials[o.cost.special] = (out.specials[o.cost.special] ?? 0) + 1;
    }
    return out;
  }
  Object.assign(ctx, { affords, returning, writtenOff: new Map(), pay, payGold, addBlocks, blocksLeft, held, givePiece, writeOff, specialPrice, blockPrice, allows });
}

/** On the bar only while she holds one, never sold. */
const unsold = (p: SpecialPiece): boolean => p === 'boatyard' || isGrownGun(p);

export function ledgerApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const emit = ctx.emit;
  return {
    get gold() {
      return Math.floor(s.gold);
    },
    get blocks() {
      return ctx.blocksLeft();
    },
    specials() {
      const out: { piece: SpecialPiece; price: number; held: number }[] = [];
      for (const p of SPECIAL_PIECES) {
        const h = ctx.held(p);
        // (Home 37) The boathouse is no longer sold (there is one yard, the Shipyard): only one she has in hand is laid.
        // (Fighting 40) Nor is a gun that has grown: an upgrade makes it.
        if (unsold(p) && h <= 0) continue;
        if (SPECIAL[p].chapter <= s.chapter || h > 0) out.push({ piece: p, price: ctx.specialPrice(p), held: Math.max(0, h) });
      }
      return out;
    },
    blockPrice: ctx.blockPrice,
    allows: (edits) => ctx.allows(edits),
    affords: (to) => ctx.affords(to),
    hers: (b) => !isWorlds(b.seq, s),
    pieces: (w) => hersIn(w, s),
    buyBlocks(n) {
      if (!(n >= 1)) return false;
      n = Math.floor(n);
      const price = ctx.blockPrice(n);
      if (price > s.gold) return false;
      s.gold -= price;
      s.bought.blocks += n;
      s.eased = s.played;
      ctx.addBlocks(n, null, 'bought');
      return true;
    },
    buySpecial(p) {
      if (SPECIAL[p].chapter > s.chapter || unsold(p)) return false;
      const price = ctx.specialPrice(p);
      if (price > s.gold) return false;
      s.gold -= price;
      s.owned[p] = (s.owned[p] ?? 0) + 1;
      s.bought.specials[p] = (s.bought.specials[p] ?? 0) + 1;
      emit('changed', null);
      return true;
    },
  };
}
