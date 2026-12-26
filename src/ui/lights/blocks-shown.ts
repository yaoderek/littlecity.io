// The number on the tray's Blocks tile (Derek, 2026-12-09: "the blocks counter does not go up and you get more
// blocks"). The rules count blocks the moment they are won; the cards fly to the tile after (a discovery's at
// once, the trader's as her crew sets each crate down). The tile used to jump at the count and then stand
// still while the cards landed. Now it rises as they land: each landing brings it its share of what is still
// owed; with nothing flying and nothing to come, it catches up within CATCH_UP_MS of the last change; a card
// that never comes holds it back at most WAIT_MOST_MS. Spending shows at once, and so does what an undo, a redo or
// an erase gives back (no card flies for it: the tile stood still for two seconds, as if an undo ate the blocks). Pure. Owner: Interface.

/** With no card flying and none to come, the tile equals the rules' count this long after the last change. */
export const CATCH_UP_MS = 2000;
/** Cards said to be coming hold the tile back at most this long after the last landing or change. */
export const WAIT_MOST_MS = 8000;

export interface Cards {
  flying: number;
  expected: number;
}

export interface ShownBlocks {
  readonly shown: number;
  /** Once a frame: the rules' count now and the cards on their way. True if `shown` changed. */
  update(rules: number, now: number, cards: Cards): boolean;
  /** `n` cards landed at the tile (with what is still flying or to come after them). True if `shown` rose. */
  landed(n: number, rules: number, now: number, cards: Cards): boolean;
  /** Blocks bought at the tile's own tag (no card flies): the tile shows the count at once. */
  catchUp(rules: number): void;
  /** `n` blocks given back by an undo, a redo or an erase: on the tile at once; what cards still owe waits for them. */
  back(n: number, rules: number): void;
}

export function createShownBlocks(start: number, now = 0): ShownBlocks {
  let shown = start;
  let was = start;
  /** When the tile last moved toward the count (or the count last rose). */
  let since = now;
  return {
    get shown() {
      return shown;
    },
    update(rules, t, cards) {
      const before = shown;
      if (rules > was) since = t;
      was = rules;
      if (rules < shown) shown = rules;
      else if (rules > shown) {
        const quiet = t - since;
        if ((cards.flying === 0 && cards.expected === 0 && quiet >= CATCH_UP_MS) || quiet >= WAIT_MOST_MS) shown = rules;
      }
      return shown !== before;
    },
    landed(n, rules, t, cards) {
      const owed = rules - shown;
      if (owed <= 0 || n <= 0) return false;
      const left = n + cards.flying + cards.expected;
      // The last card brings what is left; before it, each its share (rounded up: the tile never lags a card).
      shown += cards.flying + cards.expected === 0 ? owed : Math.min(owed, Math.ceil((owed * n) / left));
      since = t;
      return true;
    },
    catchUp(rules) {
      shown = rules;
      was = rules;
    },
    back(n, rules) {
      shown = Math.min(rules, shown + Math.max(0, n));
      was = rules;
    },
  };
}

export interface GivesBack {
  /** Does an undo, a redo or an erase; what it gives back is on the tile once the rules have looked at the town it left. */
  doing<T>(act: () => T): T;
  /** Once a frame, before the tile's `update`. */
  frame(): void;
}

/**
 * What an undo, a redo or an erase gives back, onto the tile. The rules read what is spent from the town, a frame or two
 * after an edit (src/app/main.ts `lookAtEdit`): what came back is their count then, less their count before the edit.
 */
export function createGivesBack(tile: ShownBlocks, o: {
  /** The rules' count. */
  count(): number;
  /** Has the rules look at the town now, if they have yet to. */
  looked?(): void;
  /** They have yet to. */
  owing?(): boolean;
  /** The tile rose. */
  rose?(n: number): void;
}): GivesBack {
  /** The count before the first such edit the rules have yet to look at; null: none waits. */
  let from: number | null = null;
  const settle = (): void => {
    if (from === null || o.owing?.()) return;
    const was = from, now = o.count();
    from = null;
    if (now <= was) return;
    tile.back(now - was, now);
    o.rose?.(now - was);
  };
  return {
    doing(act) {
      // What the edit before spent is counted first, and what it gave back put on the tile: undos quicker than the rules
      // look (the key held) would else keep the number still until the last.
      o.looked?.();
      settle();
      from ??= o.count();
      const done = act();
      settle();
      return done;
    },
    frame: settle,
  };
}
