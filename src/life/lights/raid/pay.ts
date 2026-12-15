// Powers spent and Mend paid for, in Empire (design 11.2, 11.5; docs/lights/CONTRACTS.md, Stage 3). Owner: Defence.
//
// The Mischief tools ask the director's `gate` before Lightning, the Bomb, the Big One and Mend act
// (src/ui/mischief.ts); in Empire the gate is `gateFor` below, set by ./defence.system.ts. A power is
// spent through `usePower` and refused when none is held (the interface offers to buy one). Mend asks the
// rules its price for the building's damaged squares, pays in blocks when they are held, else in gold,
// and only then do the repairs begin (then the shell's next `see()`). A building already paid for (its
// scaffolding is up) is mended on for nothing. The Hand and the Mallet are free and never asked.

import type { CellKey } from '@/core/grid';
import type { Block } from '@/core/world';
import { phrase, t } from '@/i18n';
import { ruinMending } from '@/world/damage';
import type { DefenceEmpire, Power } from './empire';
import lines from './raid.lines';

export type GatedTool = 'torch' | 'bomb' | 'nuke' | 'mend';

/** The power each Mischief tool spends (the Lightning tool's id is still `torch`). */
export const POWER_OF: Readonly<Record<Exclude<GatedTool, 'mend'>, Power>> = { torch: 'lightning', bomb: 'bomb', nuke: 'big-one' };

/** Why a power cannot be used: none is held. */
export function notHeld(p: Power): string {
  return p === 'lightning' ? t('No lightning held: buy a strike first') : p === 'bomb' ? t('No bomb held: buy one first') : t('No Big One held: buy it first');
}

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

/**
 * (Lighthouses 09) The Big One is spent where it falls, so it breaks the stone there (a sealed lighthouse's cap:
 * src/life/lights/fighting/powers/README.md). The Mischief tool asks the gate before it drops (with no place), then
 * drops it at once: so the gate only asks that one is held and owes it, and the drop (the director's `drop`) spends
 * it through the powers' drawer at its point. With no drawer it is spent at the gate, as before.
 */
export function spentWhereItFalls(gate: (tool: GatedTool, cell: CellKey | null) => string | null, drawer: () => { held(name: string): number; usePower(name: string, at?: { x: number; z: number }): unknown } | null): { gate: (tool: GatedTool, cell: CellKey | null) => string | null; fell(point: readonly number[]): void } {
  let owed = false;
  return {
    gate(tool, cell) {
      const d = tool === 'nuke' ? drawer() : null;
      if (!d) return gate(tool, cell);
      if (d.held(POWER_OF.nuke) <= 0) return notHeld(POWER_OF.nuke);
      owed = true;
      return null;
    },
    fell(point) {
      if (!owed) return;
      owed = false;
      const x = point[0], z = point[2];
      const at = typeof x === 'number' && typeof z === 'number' && Number.isFinite(x) && Number.isFinite(z) ? { x, z } : undefined;
      drawer()?.usePower(POWER_OF.nuke, at);
    },
  };
}

/** The director's gate in Empire: a power spent, a mend paid for, or the reason not. */
export function gateFor(e: Pick<DefenceEmpire, 'usePower' | 'mendPrice' | 'payMend' | 'blocks' | 'gold'>, cellsOf: (c: CellKey) => readonly CellKey[], blockAt: (c: CellKey) => Block | undefined): (tool: GatedTool, cell: CellKey | null) => string | null {
  return (tool, cell) => {
    if (tool === 'mend') return cell === null ? phrase('click something that needs mending', {}) : payForMend(e, cellsOf(cell), blockAt);
    const power = POWER_OF[tool];
    return e.usePower(power) ? null : notHeld(power);
  };
}
