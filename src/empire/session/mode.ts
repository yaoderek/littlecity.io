// Which empire the address asks for (docs/empire/CONTRACTS.md 3.2). Owner: Session.
//
//   ?empire=1                       the saved empire, or a new one
//   ?empire=new&seed=7              a fresh empire from that seed, kept in memory only
//     &rank=3 &coins=5000 &stock=99 &play=3600 &raid=now   (with empire=new) where it starts
//
// Free build never reads any of this: main.ts asks only to know whether the mode is Empire.

import type { Rank } from '../api';

export type EmpireAsk =
  | { kind: 'saved' }
  | {
      kind: 'new';
      seed: number;
      rank?: Rank;
      coins?: number;
      /** That many of every stock. */
      stock?: number;
      /** Seconds of play behind it. */
      play?: number;
      /** A raid is due at once. */
      raid?: boolean;
    };

const count = (v: string | null): number | undefined => {
  if (v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : undefined;
};

/** The empire the address asks for, or null: Free build. */
export function empireAsk(params: URLSearchParams): EmpireAsk | null {
  const v = params.get('empire');
  if (v === '1') return { kind: 'saved' };
  if (v !== 'new') return null;
  const ask: EmpireAsk = { kind: 'new', seed: (count(params.get('seed')) ?? 7) | 0 };
  const rank = count(params.get('rank'));
  if (rank !== undefined) ask.rank = Math.min(5, rank) as Rank;
  const coins = count(params.get('coins'));
  if (coins !== undefined) ask.coins = coins;
  const stock = count(params.get('stock'));
  if (stock !== undefined) ask.stock = stock;
  const play = count(params.get('play'));
  if (play !== undefined) ask.play = play;
  if (params.get('raid') === 'now') ask.raid = true;
  return ask;
}
