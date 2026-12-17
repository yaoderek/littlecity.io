// Ideas (Home 02): what the town has come to know, each a plain fact of the save. Owner: Home.
//
// Most ideas are read straight from numbers the save already keeps (a home stands, a Discovery made, more than
// two people). Only what no number shows is marked "once", in Home's own bag of the save
// (`s.content['@home']`, read and written untouched by the save; `@` can never be a piece of content's name).
// So an old save, which has no bag, knows whatever its numbers show: gold above 0, a seller standing or a
// chapter past the stall's means gold is known.
//
// The first sale (Home 06a5) is one more fact of the same kind, kept beside the ideas (it is not an idea the
// shell teaches or asks): the town has sold once it holds gold, has bought a Block with it, or is past the
// Stall's chapter, and it is marked `sold` in the bag the first time any of those is seen, so it stays sold
// when the gold is spent and the Block's price eases back. Until then a Discovery pays Blocks only.

import { CUT_IDEAS, type Idea, type ProducerKind } from '../../lights-api';
import type { Ctx } from '../shared/context';

/** Home's bag in the save. */
export const HOME_BAG = '@home';

/** The sellers: a load reaching one is sold at once, so one standing means gold is known. */
const SELLERS = new Set<ProducerKind>(['stall', 'shop', 'inn', 'bakery']);

/** The ideas the shell may teach (what only a tap shows: apples picked). */
const TAUGHT_BY_TAP = new Set<Idea>(['orchard']);

/** The chapter the stall's goal is passed by: a save past it has sold. */
const PAST_THE_STALL = 4;

interface Bag {
  once: Idea[];
  /** (Home 06a5) The first sale was seen. Missing in older saves: their numbers say it. */
  sold?: boolean;
}

export interface Ideas {
  knows(idea: Idea): boolean;
  /** Mark an idea known once (kept in the save). */
  mark(idea: Idea): void;
  /** The shell's mark for what only a tap shows (the orchard); the other ideas are facts and ignore it. */
  teach(idea: Idea): void;
  /** Looks for the ideas a look or a restaff may have shown (gold, a Block bought) and marks them once. */
  notice(): void;
  /** (Home 06a5) Whether the town has made its first sale; marked once seen (kept in the save). */
  sold(): boolean;
}

export function ideasOf(ctx: Ctx): Ideas {
  const s = ctx.s;
  function bag(): Bag | null {
    const b = s.content[HOME_BAG] as Partial<Bag> | undefined;
    return b && Array.isArray(b.once) ? (b as Bag) : null;
  }
  // (Slice 03b) An old save's marks of cut ideas (the almanac, the first chain, a wish, the Flag) and its Flag's
  // offer are dropped on load: nothing reads them now.
  {
    const b = s.content[HOME_BAG] as (Partial<Bag> & { flagOffered?: unknown }) | undefined;
    if (b && typeof b === 'object') {
      if (Array.isArray(b.once)) b.once = b.once.filter((i) => !CUT_IDEAS.includes(i));
      delete b.flagOffered;
    }
  }
  function marked(idea: Idea): boolean {
    return bag()?.once.includes(idea) ?? false;
  }
  function mark(idea: Idea): void {
    if (marked(idea)) return;
    const b = bag();
    if (b) b.once.push(idea);
    else s.content[HOME_BAG] = { ...((s.content[HOME_BAG] as object | undefined) ?? {}), once: [idea] };
  }
  /** What the numbers show now (marks aside). */
  function shows(idea: Idea): boolean {
    switch (idea) {
      case 'roof':
        return ctx.homes > 0 || s.houseAt !== null;
      case 'shape':
        return s.discovered.length > 0;
      case 'fire':
        return s.fire.level > 0 || s.chapter > 1;
      case 'people':
        return s.people > 2;
      case 'orchard':
        // (Platform 29) An orchard standing: what her Stall sells.
        return ctx.found.some((p) => p.kind === 'orchard');
      case 'gold':
        return s.gold > 0 || s.chapter >= PAST_THE_STALL || s.bought.blocks > 0 || ctx.found.some((p) => SELLERS.has(p.kind));
      case 'buying':
        return s.bought.blocks > 0;
    }
  }
  /** What a look shows that may go again (the seller pulled down): marked once seen. */
  const PASSING: readonly Idea[] = ['gold', 'buying'];
  function knows(idea: Idea): boolean {
    if (marked(idea)) return true;
    if (!shows(idea)) return false;
    if (PASSING.includes(idea)) mark(idea);
    return true;
  }
  function teach(idea: Idea): void {
    if (TAUGHT_BY_TAP.has(idea)) mark(idea);
  }
  function sold(): boolean {
    const b = s.content[HOME_BAG] as Partial<Bag> | undefined;
    if (b && typeof b === 'object' && b.sold === true) return true;
    if (!(s.gold > 0 || s.bought.blocks > 0 || s.chapter >= PAST_THE_STALL)) return false;
    s.content[HOME_BAG] = Object.assign(b && typeof b === 'object' ? b : { once: [] }, { sold: true });
    return true;
  }
  function notice(): void {
    for (const idea of PASSING) knows(idea);
    sold();
  }
  return { knows, mark, teach, notice, sold };
}
