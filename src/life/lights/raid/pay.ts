// Mend paid for, in Empire (design 11.2; docs/lights/CONTRACTS.md, Stage 3). Owner: Defence.
//
// The director's `gate` is asked before a building is mended (./mending/mending.show.ts); in Empire it is `gateFor` below,
// set by ./defence.system.ts. It asks the rules their price for the building's damaged squares, pays in blocks when they are
// held, else in gold, and only then do the repairs begin (then the shell's next `see()`). A building already paid for (its
// scaffolding is up) is mended on for nothing.

import type { CellKey } from '@/core/grid';
import type { Block } from '@/core/world';
import { phrase, t } from '@/i18n';
import { ruinMending } from '@/world/damage';
import type { DefenceEmpire } from './empire';
import lines from './raid.lines';

export type GatedTool = 'torch' | 'bomb' | 'nuke' | 'mend';

/** What mending a building costs now: its damaged squares, the rules' price, and whether it is already paid for (scaffolding up). */
export interface MendQuote {
  squares: number;
  blocks: number;
  gold: number;
  /** Already paid for: mending it on costs nothing. */
  paid: boolean;
  /** What it would be paid with now: blocks when enough are held, else gold, else null (it cannot be paid). */
  with: 'blocks' | 'gold' | null;
  /** A raid is on: Mend waits until the raiders are gone (Fighting 03a). */
  raid?: true;
}

/** The quote for a building, from its cells (the director's `cellsOf`) and the blocks there. Null: nothing there is damaged. */
export function quoteMend(e: Pick<DefenceEmpire, 'mendPrice' | 'blocks' | 'gold'>, cells: readonly CellKey[], blockAt: (c: CellKey) => Block | undefined): MendQuote | null {
  let squares = 0, paid = false;
  for (const c of cells) {
    const r = blockAt(c)?.ruin;
    if (!r) continue;
    squares++;
    if (ruinMending(r)) paid = true;
  }
  if (squares === 0) return null;
  const price = e.mendPrice(squares);
  if (price.raid) return { squares, blocks: price.blocks, gold: price.gold, paid, with: null, raid: true };
  const how = paid ? null : e.blocks >= price.blocks ? 'blocks' : e.gold >= price.gold ? 'gold' : null;
  return { squares, blocks: price.blocks, gold: price.gold, paid, with: how };
}

/** Pays for mending a building (blocks when held, else gold). Null when paid (or already paid for); else why not. */
export function payForMend(e: Pick<DefenceEmpire, 'mendPrice' | 'payMend' | 'blocks' | 'gold'>, cells: readonly CellKey[], blockAt: (c: CellKey) => Block | undefined): string | null {
  const q = quoteMend(e, cells, blockAt);
  if (!q) return phrase('that is not damaged', {});
  if (q.raid) return lines.line('raid.mendLater');
  if (q.paid) return null;
  if (e.payMend(q.squares, 'blocks') || e.payMend(q.squares, 'gold')) return null;
  return t('Not enough blocks or gold to mend this: {gold} gold', { gold: q.gold });
}

/** The director's gate in Empire: a mend paid for, or the reason not. (Home 45: no tool here throws lightning or bombs.) */
export function gateFor(e: Pick<DefenceEmpire, 'mendPrice' | 'payMend' | 'blocks' | 'gold'>, cellsOf: (c: CellKey) => readonly CellKey[], blockAt: (c: CellKey) => Block | undefined): (tool: GatedTool, cell: CellKey | null) => string | null {
  return (tool, cell) => (tool !== 'mend' ? '' : cell === null ? phrase('click something that needs mending', {}) : payForMend(e, cellsOf(cell), blockAt));
}
