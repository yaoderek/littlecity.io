// The ranks as the interface words them (design 6.4): names, what the next one needs, what its gift ship
// brings. Owner: Interface.
//
// EMPIRE-REQUEST(interface): the numbers here are the design's table, copied until the ledger's
// src/empire/rank.ts lands; then `RANK_TABLE` is replaced by an import from it (docs/empire/requests/interface.md).
// Nothing else in the interface holds a rank number.

import type { EarnerKind, Rank, StockCount } from '@/empire/api';
import { t } from '@/i18n';

export interface RankRow {
  rank: Rank;
  /** People on the home island (Capital: on all islands). */
  people: number;
  /** Earners the town must have, staffed. */
  earners: readonly EarnerKind[];
  /** Almanac entries (GuideEntry ids) it must hold. */
  buildings: readonly (readonly string[])[];
  /** Islands settled, home included (Capital). */
  islands?: number;
  /** A ship launched from your shipyard (City). */
  ship?: boolean;
  /** The gift ship's cargo. */
  gift: StockCount;
  /** Tools and powers it brings, by tray item id. */
  brings: readonly string[];
}

export const RANK_TABLE: readonly RankRow[] = [
  { rank: 0, people: 0, earners: [], buildings: [], gift: { flag: 1, blocks: 16, stairs: 2, path: 30, fence: 10, garden: 6, tree: 4, stall: 1 }, brings: ['hand', 'mallet', 'mend'] },
  { rank: 1, people: 12, earners: ['stall'], buildings: [], gift: { fountain: 1, windmill: 1, plaza: 12, garden: 10, blocks: 12 }, brings: [] },
  { rank: 2, people: 35, earners: ['shop', 'wheat-field'], buildings: [['chapel']], gift: { blocks: 30, wall: 12, field: 12 }, brings: ['tower', 'arch', 'lighthouse', 'torch'] },
  { rank: 3, people: 80, earners: ['inn', 'quay'], buildings: [['town-hall']], gift: { marble: 12, pillar: 8, cannon: 2, blocks: 30 }, brings: ['raise', 'dig', 'level', 'bomb'] },
  { rank: 4, people: 160, earners: [], buildings: [['keep', 'temple'], ['market-cross']], ship: true, gift: { flag: 1, marble: 20, blocks: 40 }, brings: [] },
  { rank: 5, people: 400, earners: ['port'], buildings: [], islands: 3, gift: { flag: 2 }, brings: ['nuke'] },
];

/** Laying a keel on a shipyard's slip (design 8.2). */
export const KEEL_PRICES = { cog: 400, galleon: 1200 } as const;

/** The rank's name, on screen beside the coins. */
export function rankName(rank: Rank): string {
  return [t('Landing'), t('Hamlet'), t('Village'), t('Town'), t('City'), t('Capital')][rank]!;
}

/** The Blocks buttons that wait for a rank (design 6.4: Tower, Arch and Light come with Village). */
export function buttonRank(item: string): Rank {
  for (const row of RANK_TABLE) if (row.brings.includes(item)) return row.rank;
  return 0;
}
