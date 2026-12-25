// What a building of hers is and does, asked by the pointer resting on it (Home 31). Owner: Rules. Pure.
//
// Derek, 2026-12-24: "Hover a building of hers in the town: its name and what it makes." The numbers are the rules' own:
// a place's rate as it is paid, a works' Blocks a minute, a home's beds, and the guns the town's defence counts.

import type { CellKey } from '@/core/grid';
import { defendsWith } from '@/life/lights/fighting/town-attack/town';
import type { Tells } from '../../lights-api';
import type { Ctx } from '../shared/context';

/** `cells`: the whole structure `cell` is of (its id `id`), as the town's plan has it. Null: nothing of hers to tell of. */
export function tellsOf(ctx: Ctx, cell: CellKey, id: number | null, cells: readonly CellKey[]): Tells | null {
  if (!ctx.owner?.mine([cell])) return null;
  const found = ctx.found.find((f) => (id !== null && f.structure === id) || f.cells.includes(cell));
  const p = found && ctx.byKey.get(found.key);
  if (found && p) {
    // (Home 30: works side by side are one, and one of them makes for all.)
    const work = (p.work?.of !== undefined ? ctx.byKey.get(p.work.of) : p)?.work;
    return { kind: found.kind, cells: found.cells, gold: p.rate, blocks: work?.blocks ?? 0, people: 0, defends: false };
  }
  const home = id === null ? undefined : ctx.homeList.find((h) => h.id === id);
  if (home) return { kind: 'house', cells, gold: 0, blocks: 0, people: home.cap, defends: false };
  const gun = defendsWith(ctx, cells);
  return gun ? { kind: gun, cells, gold: 0, blocks: 0, people: 0, defends: true } : null;
}
