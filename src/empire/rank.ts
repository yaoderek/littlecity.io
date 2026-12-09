// Ranks (design 6.4): what each needs, what its gift ship brings, and which tray buttons and powers it
// has brought. Owner: Ledger. Pure.

import type { EarnerKind, EmpireState, Rank, StockId } from './api';
import { addStock } from './state';
import { CAPITAL_ISLANDS, CAPITAL_VILLAGES, LAND_FROM, PIECE_FROM, RANKS, STOCK_FROM } from './tuning';

/** What the rank test reads of the town (the home island's; for Capital, the empire's). */
export interface RankFacts {
  /** People on the home island. */
  people: number;
  /** People on every island of the empire. */
  peopleAll: number;
  /** Earner kinds on the home island: the staffed ones and all of them. */
  staffed: ReadonlySet<EarnerKind>;
  earners: ReadonlySet<EarnerKind>;
  /** Roles the home island holds (shape.roles). */
  roles: ReadonlySet<string>;
  /** Props by rule (contentsOf's `props`); null until the dressing is known. */
  props: ReadonlySet<string> | null;
  /** Islands settled, home included. */
  settled: number;
  /** A ship launched from a shipyard of the player's (a cog or a galleon). */
  launchedShip: boolean;
  /** A container port anywhere in the empire. */
  port: boolean;
  /** Settled islands besides home that are villages in their own right (villageOf). */
  villages?: number;
  /** A galleon of the player's has been launched. */
  galleon?: boolean;
}

/** Whether a region is a village in its own right (Capital, design 6.4): Village's people, a chapel, a shop and a wheat field on it. */
export function villageOf(people: number, v: { chapel: boolean; shop: boolean; wheat: boolean } | undefined): boolean {
  return !!v && people >= RANKS[2]!.people && v.chapel && v.shop && v.wheat;
}

/** One line of what a rank needs, for "The town asks" (the words are the interface's, through t()). */
export interface RankNeed {
  id: string;
  /** How far along: have / want (a yes-or-no need is 0/1 or 1/1). */
  have: number;
  want: number;
}

/** The needs of a rank, each with how far the town is along it. */
export function rankNeeds(rank: Rank, f: RankFacts): RankNeed[] {
  const yes = (id: string, ok: boolean): RankNeed => ({ id, have: ok ? 1 : 0, want: 1 });
  const row = RANKS[rank]!;
  const people: RankNeed = { id: rank === 5 ? 'people-all' : 'people', have: rank === 5 ? f.peopleAll : f.people, want: row.people };
  switch (rank) {
    case 0:
      return [];
    case 1:
      return [people, yes('staffed-stall', f.staffed.has('stall'))];
    case 2:
      return [people, yes('chapel', f.roles.has('chapel')), yes('shop', f.earners.has('shop')), yes('wheat-field', f.earners.has('wheat-field'))];
    case 3:
      return [people, yes('inn', f.earners.has('inn')), yes('quay', f.earners.has('quay')), yes('town-hall', f.roles.has('town-hall'))];
    case 4:
      return [
        people,
        yes('ship', f.launchedShip),
        yes('keep-or-temple', f.roles.has('keep') || f.roles.has('temple')),
        yes('market-cross', !!f.props?.has('D37.market-cross')),
      ];
    case 5:
      return [
        people,
        { id: 'islands', have: f.settled, want: CAPITAL_ISLANDS },
        { id: 'colonies-village', have: Math.min(CAPITAL_VILLAGES, f.villages ?? 0), want: CAPITAL_VILLAGES },
        yes('galleon', !!f.galleon),
        yes('port', f.port),
      ];
  }
}

export function rankMet(rank: Rank, f: RankFacts): boolean {
  return rankNeeds(rank, f).every((n) => n.have >= n.want);
}

/** The highest rank the facts reach from `from`, one step at a time (ranks are never skipped or lost). */
export function nextRank(from: Rank, f: RankFacts): Rank {
  let r = from;
  while (r < 5 && rankMet((r + 1) as Rank, f)) r = (r + 1) as Rank;
  return r;
}

/** A stock's tray button is there at this rank. */
export function stockKnown(rank: Rank, s: StockId): boolean {
  return rank >= STOCK_FROM[s];
}

/** A tray piece (a placed kind, floor or edge piece) is there at this rank. Blocks kinds have their own steps. */
export function pieceKnown(rank: Rank, piece: string, stock: StockId | null): boolean {
  const from = PIECE_FROM[piece];
  if (from !== undefined) return rank >= from;
  return stock ? stockKnown(rank, stock) : true;
}

export function landKnown(rank: Rank): boolean {
  return rank >= LAND_FROM;
}

/** The gift ship's crates open: the rank's pieces join `owned`. */
export function landGift(state: EmpireState, rank: Rank): void {
  // EMPIRE-REQUEST(town): the crates already opened one by one (giftCrate) are not given twice.
  const opened = state.giftOpened ?? [];
  const gift = { ...RANKS[rank]!.gift };
  for (const s of opened) delete gift[s];
  addStock(state.owned, gift);
  delete state.giftOpened;
}

/**
 * Brings a state to a rank with every gift up to it landed, as if the town had been founded and grown
 * there: the session's `&rank=` address and the simulator. Gifts already landed are not given twice.
 */
export function grantRank(state: EmpireState, rank: Rank): void {
  if (state.founded !== undefined && state.giftDue !== null) landGift(state, state.giftDue);
  const from = state.founded !== undefined ? state.rank + 1 : 0;
  for (let r = from; r <= rank; r++) landGift(state, r as Rank);
  state.founded ??= state.play;
  state.rank = Math.max(state.rank, rank) as Rank;
  state.giftDue = null;
}
