// The hooks Home's two slots need (Home 08): the sky's part as the shell last told it, and the deck of
// visitors and events (`src/life/lights/home/visits/`). Owner: Home. Pure.
//
// The sky: `Empire.sky(part, progress)` (rules.ts) notes the part here, and counts each dawn and dusk begun,
// so a piece of content can say "at the next dawn" without a clock of its own. Not saved: a reload starts
// the count again, and nothing that is saved is counted by it.
//
// The deck: a visitor or event says it is dealt by calling `joinVisits(ctx, entry)` in its rules' install
// (nobody lists them). Each entry says how many calls it is owed now (facts reached, never the clock alone).
// The deck keeps them in the order they were called (two called at once: by name) and lets one into the
// town at a time, at the hour it comes (the next time that part of the sky begins): none before the town
// knows `people`, none while a raid or an assault is on. It stays until acted on, or leaves at its hour.
// Acted on, it stays until its `after` hour (or goes at once), and the next in line may come. Only what an
// entry leaves is saved (in its own bag); what is here now is said by the entry's `here()` on load.

import type { Ctx } from '../shared/context';
import { ideasOf } from './ideas';

export type Hour = 'dawn' | 'day' | 'dusk' | 'night';

interface SkyNote {
  part: Hour | null;
  /** Dawns and dusks begun since the rules were made (this session). */
  dawns: number;
  dusks: number;
}
const skies = new WeakMap<Ctx, SkyNote>();
const skyOf = (ctx: Ctx): SkyNote => {
  let n = skies.get(ctx);
  if (!n) skies.set(ctx, (n = { part: null, dawns: 0, dusks: 0 }));
  return n;
};

/** The shell told the rules the sky (rules.ts `sky`). */
export function heardSky(ctx: Ctx, part: Hour): void {
  const n = skyOf(ctx);
  if (n.part !== part) {
    if (part === 'dawn' && n.part !== null) n.dawns++;
    if (part === 'dusk' && n.part !== null) n.dusks++;
    n.part = part;
    deckOf(ctx).turned(part);
  }
}

/** The sky's part as last told (null: not yet told). */
export const skyPart = (ctx: Ctx): Hour | null => skyOf(ctx).part;

/** One visitor or event in the deck. */
export interface VisitEntry {
  /** Its content's name. */
  name: string;
  /** The hour it comes at (the next time that part of the sky begins). */
  comes: Hour;
  /** Not acted on, it leaves as this hour begins (null: it waits until it is acted on). */
  leaves: Hour | null;
  /** Acted on, it stays until this hour begins (null: it is gone at once). */
  after: Hour | null;
  /** Calls owed now: facts reached and not yet answered by a visit (0: none). */
  owed(): number;
  /** Is it in the town now (as saved: a piece lying on the sand)? Asked once, on load. */
  here?(): boolean;
  /** It comes. */
  arrive(): void;
  /** The one act, a tap: what it gives or asks. False: refused (it stays as it was). */
  act(): boolean;
  /** It has gone (acted on or not). */
  gone(acted: boolean): void;
}

/** The deck as the town reads it: `visitsOf(ctx)`, through a visitor's own rules api. */
export interface Visits {
  /** The one in the town now, or null. */
  readonly now: string | null;
  /** It has been acted on (and stays until its `after` hour). */
  readonly acted: boolean;
  /** Called and waiting, in order (not the one here). */
  readonly waiting: readonly string[];
  /** The entries, sorted by name. */
  readonly entries: readonly string[];
  /** May visitors come now (people known, no raid)? */
  open(): boolean;
  /** The one act on the visitor here: false if it is not here, already acted on, or refused. */
  act(name: string): boolean;
  /** A prepared scene: let this one come now if it is owed (whatever the hour). */
  bring(name: string): boolean;
}

interface Deck extends Visits {
  join(e: VisitEntry): void;
  /** Called facts are noticed (each entry's tick). */
  step(): void;
  turned(part: Hour): void;
}

const decks = new WeakMap<Ctx, Deck>();

/** The deck of an empire's rules (made on first ask). */
export function deckOf(ctx: Ctx): Deck {
  let d = decks.get(ctx);
  if (!d) decks.set(ctx, (d = makeDeck(ctx)));
  return d;
}

/** An entry says it is dealt: call in its rules' install. */
export function joinVisits(ctx: Ctx, entry: VisitEntry): Visits {
  const d = deckOf(ctx);
  d.join(entry);
  return d;
}

/** The deck, for a visitor's drawing (through its rules api) and the tests. */
export const visitsOf = (ctx: Ctx): Visits => deckOf(ctx);

function makeDeck(ctx: Ctx): Deck {
  const s = ctx.s;
  const ideas = ideasOf(ctx);
  const table = new Map<string, VisitEntry>();
  const queue: string[] = [];
  let here: { e: VisitEntry; acted: boolean } | null = null;
  const sorted = (): VisitEntry[] => [...table.values()].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const raidOn = (): boolean => !!s.raid.under || Object.values(s.nations).some((n) => !!n?.under);
  const open = (): boolean => ideas.knows('people') && !raidOn();
  /** Owed calls not yet in line join its end (two at once by name); one in line no longer owed leaves it. */
  function step(): void {
    for (let i = queue.length - 1; i >= 0; i--) if (!(table.get(queue[i]!)?.owed() ?? 0)) queue.splice(i, 1);
    for (const e of sorted()) if (e.owed() > 0 && !queue.includes(e.name) && here?.e !== e) queue.push(e.name);
  }
  function leave(acted: boolean): void {
    const h = here!;
    here = null;
    h.e.gone(acted);
  }
  function come(e: VisitEntry): void {
    queue.splice(queue.indexOf(e.name), 1);
    here = { e, acted: false };
    e.arrive();
  }
  return {
    join(e) {
      table.set(e.name, e);
      if (!here && e.here?.()) here = { e, acted: false };
    },
    step,
    turned(part) {
      step();
      if (here) {
        if (here.acted ? here.e.after === part : here.e.leaves === part) leave(here.acted);
        else return;
      }
      if (!open()) return;
      const next = queue.length ? table.get(queue[0]!) : undefined;
      if (next && next.comes === part) come(next);
    },
    get now() {
      return here?.e.name ?? null;
    },
    get acted() {
      return !!here?.acted;
    },
    get waiting() {
      return queue.slice();
    },
    get entries() {
      return sorted().map((e) => e.name);
    },
    open,
    act(name) {
      if (!here || here.e.name !== name || here.acted) return false;
      if (!here.e.act()) return false;
      here.acted = true;
      if (here.e.after === null) leave(true);
      return true;
    },
    bring(name) {
      step();
      const e = table.get(name);
      if (!e || here || !queue.includes(name)) return false;
      come(e);
      return true;
    },
  };
}
