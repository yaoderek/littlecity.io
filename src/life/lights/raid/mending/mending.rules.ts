// What is broken in her town, and Automend (Fighting 30). Pure. Derek, 2026-12-22: "that can affect your production + require
// mending. enable automend as a purchasable upgrade for a lot of gold."
//
//   lost       what each broken place of hers earned a second before it broke (a ruin earns nothing: ../../../../empire/lights/shared/look.ts),
//              kept till it earns again, so what is lost can be named and the dearest mended first
//   automend   bought once, for good; may be switched off. While it is on her builders mend what breaks one thing after
//              another, each for its price in Blocks or gold as her own Mend pays it (./mending.show.ts sees to it)
//
// Its bag (`state.content.mending`): { auto, on, lost }.

import type { CellKey } from '@/core/grid';
import { pierBroken } from '@/empire/lights/neighbours/rules';
import { defineRules } from '@/empire/lights/shared/content';
import { ruinUninhabitable } from '@/world/damage';

/** A goal for the middle of the game: some ten minutes of all a town earns then (7 to 11 gold a second), dearer than any stage of a great work. */
export const AUTOMEND = { price: 5000 } as const;

export interface Lost {
  cell: CellKey;
  kind: string;
  rate: number;
}
interface Bag {
  auto: boolean;
  on: boolean;
  lost: Lost[];
}
export interface Mending {
  /** What earned and is broken now. */
  readonly lost: readonly Lost[];
  /** Gold a second lost to it. */
  readonly rate: number;
  /** Every broken square of hers. */
  ruins(): Iterable<CellKey>;
  /** A pier of hers lies broken: no trader comes. */
  readonly pier: boolean;
  readonly auto: { readonly owned: boolean; readonly on: boolean; readonly price: number };
  /** Null: bought (and on); else how much gold is missing. */
  buy(): number | null;
  turn(on: boolean): void;
}

const NONE: readonly CellKey[] = [];
/** Seconds between looks. */
const EVERY = 0.5;

export default defineRules<Bag, Mending>({
  name: 'mending',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Partial<Bag>;
    const lost = Array.isArray(o.lost) ? o.lost.filter((l) => l && Number.isFinite(l.cell) && typeof l.kind === 'string' && Number.isFinite(l.rate)).slice(0, 200) : [];
    return { auto: o.auto === true, on: o.on !== false, lost };
  },
  install({ ctx, bag }) {
    /** What stood and earned at the last look. */
    let stood = new Map<CellKey, Lost>();
    let world = ctx.world, lookIn = 0;
    const broken = (c: CellKey): boolean => ruinUninhabitable(ctx.world?.blocks.get(c)?.ruin);
    function look(): void {
      const now = new Map<CellKey, Lost>();
      for (const f of ctx.found) {
        const p = ctx.byKey.get(f.key);
        if (p && f.kind !== 'route') now.set(f.anchor, { cell: f.anchor, kind: f.kind, rate: p.rate });
      }
      const was = bag.lost;
      const lost = was.filter((l) => !now.has(l.cell) && broken(l.cell));
      for (const [c, l] of stood) if (!now.has(c) && broken(c) && !lost.some((q) => q.cell === c)) lost.push(l);
      stood = now;
      if (lost.length !== was.length || lost.some((l, i) => l !== was[i])) {
        bag.lost = lost;
        ctx.emit('changed', null);
      }
    }
    return {
      api: {
        get lost() {
          return bag.lost;
        },
        get rate() {
          let n = 0;
          for (const l of bag.lost) n += l.rate;
          return n;
        },
        ruins: () => ctx.spent?.ruins.keys() ?? NONE,
        get pier() {
          return pierBroken(ctx);
        },
        get auto() {
          return { owned: bag.auto, on: bag.auto && bag.on, price: AUTOMEND.price };
        },
        buy() {
          if (bag.auto) return null;
          if (ctx.s.gold < AUTOMEND.price) return Math.ceil(AUTOMEND.price - ctx.s.gold);
          ctx.s.gold -= AUTOMEND.price;
          bag.auto = bag.on = true;
          ctx.emit('changed', null);
          return null;
        },
        turn(on) {
          bag.on = on;
          ctx.emit('changed', null);
        },
      },
      tick(dt) {
        lookIn -= dt;
        // (At once when the town changes: a place broken is told by what it earned the moment before.)
        if (world === ctx.world && lookIn > 0) return false;
        [world, lookIn] = [ctx.world, EVERY];
        if (ctx.world) look();
        return false;
      },
    };
  },
});
