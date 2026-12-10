// Trees felled and growing back (design 9: "blocks; the tree regrows"). Owner: Jobs. Pure: the clock
// comes in.
//
// The tree block itself is never erased from the world (nothing in Empire deletes a placed block): a
// felled tree is a state of the jobs' own, keyed by its cell, kept in the empire's snapshot through
// `empire.kept('jobs')` (./types.ts). While it is felled the view draws a stump; after a minute a sapling
// shows and grows over five minutes of clock time (also while the game is closed) until it is the tree
// again, and the state is dropped. ./woods.ts draws it.

import type { CellKey } from '@/core/grid';

export const REGROW = {
  /** Clock ms the stump stands bare before a sapling shows. */
  stump: 60_000,
  /** Clock ms the sapling takes to grow back into the tree. */
  grow: 300_000,
  /** The sapling's size when it first shows (the tree's own is 1). */
  least: 0.14,
} as const;

export type TreeState = { phase: 'stump' } | { phase: 'sapling'; size: number } | { phase: 'grown' };

/** How a tree felled at `felledAt` (clock ms) stands at `now`. */
export function treeState(felledAt: number, now: number): TreeState {
  const t = now - felledAt;
  if (t < REGROW.stump) return { phase: 'stump' };
  const k = (t - REGROW.stump) / REGROW.grow;
  if (k >= 1) return { phase: 'grown' };
  // Quick at first, slowing as it fills out.
  const eased = 1 - (1 - k) ** 2;
  return { phase: 'sapling', size: REGROW.least + (1 - REGROW.least) * eased };
}

export interface Felled {
  /** When the tree at a cell was felled (clock ms), or null: it stands. */
  at(cell: CellKey): number | null;
  /** A tree is down. */
  fell(cell: CellKey, now: number): void;
  /** Forgets a cell (its tree block was erased by the player). */
  drop(cell: CellKey): void;
  /** Every felled cell, grown back ones included until swept. */
  cells(): CellKey[];
  /** Drops the trees grown back by `now`; returns their cells. */
  sweep(now: number): CellKey[];
  /** Changes whenever a tree is felled or grows back. */
  readonly version: number;
}

/** The felled trees kept in `store` (the empire's place for the jobs, or a plain object), under `felled`. */
export function felledOf(store: Record<string, unknown>): Felled {
  const raw = store.felled;
  const map: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (Number.isFinite(Number(k)) && typeof v === 'number' && Number.isFinite(v)) map[k] = v;
  }
  store.felled = map;
  let version = 0;
  return {
    at: (cell) => map[String(cell)] ?? null,
    fell(cell, now) {
      map[String(cell)] = now;
      version++;
    },
    drop(cell) {
      if (!(String(cell) in map)) return;
      delete map[String(cell)];
      version++;
    },
    cells: () => Object.keys(map).map(Number),
    sweep(now) {
      const out: CellKey[] = [];
      for (const [k, at] of Object.entries(map)) {
        if (treeState(at, now).phase !== 'grown') continue;
        delete map[k];
        out.push(Number(k));
      }
      if (out.length) version++;
      return out;
    },
    get version() {
      return version;
    },
  };
}
