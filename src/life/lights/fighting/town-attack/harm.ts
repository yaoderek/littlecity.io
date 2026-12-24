// What an attack from the sea does to her town in the world (Fighting 30). The rules say which building is broken and when
// (./town-attack.rules.ts); this breaks it: the Free game's own damage, a half-ruin (stage 2: nobody lives or works there, its
// shape kept, mended for a price), of that building alone. A ball breaks it at once; a fire takes hold of it first and
// burns BURNS seconds, and is kept from spreading. A wall loses the place that was struck and those beside it.

import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { mischiefOf } from '@/life/mischief/director';
import type { LifeStage } from '@/life/api';
import { ruinStage } from '@/world/damage';

/** Seconds a building set alight burns before it is a ruin. */
export const BURNS = 14;
/** Squares of it that catch at first; one this far burnt is put out (the ruin keeps its shape). */
const CATCH = 3;
const HOLD_BURNT = 0.7;
const RUIN = 2;

interface Alight {
  cells: Set<CellKey>;
  left: number;
}

export class Harm {
  private alight: Alight[] = [];
  constructor(private readonly stage: LifeStage) {}

  /** A building of hers broken: struck down now, or set alight. */
  building(cell: CellKey, fire: boolean): void {
    const d = mischiefOf(this.stage);
    const cells = d.cellsOf(cell);
    if (!fire) return this.ruin(cells);
    let n = 0;
    for (const c of [...cells].sort((a, b) => keyY(b) - keyY(a))) {
      if (n < CATCH && d.engine.ignite(c)) n++;
    }
    // (Stone does not burn: it is struck down.)
    if (n === 0) return this.ruin(cells);
    this.alight.push({ cells: new Set(cells), left: BURNS });
  }

  /** The place of a wall that was struck. */
  wall(cell: CellKey): void {
    const x = keyX(cell), z = keyZ(cell);
    this.ruin(mischiefOf(this.stage).cellsOf(cell).filter((c) => Math.abs(keyX(c) - x) + Math.abs(keyZ(c) - z) <= 1));
  }

  private ruin(cells: Iterable<CellKey>): void {
    const { engine, town } = mischiefOf(this.stage);
    for (const c of cells) {
      engine.douse(c, 1);
      const at = ruinStage(town?.world.blocks.get(c)?.ruin);
      if (at < RUIN) engine.applyDamage(c, 'blast', RUIN - at);
    }
  }

  frame(dt: number): void {
    if (this.alight.length === 0) return;
    const { engine } = mischiefOf(this.stage);
    for (const f of engine.burning()) {
      const own = this.alight.some((a) => a.cells.has(f.cell));
      if (!own || f.burnt >= HOLD_BURNT) engine.douse(f.cell, 1);
    }
    for (const a of this.alight) if ((a.left -= dt) <= 0) this.ruin(a.cells);
    this.alight = this.alight.filter((a) => a.left > 0);
  }
}
