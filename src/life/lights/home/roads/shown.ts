// What of her roads is lit up now (Home 39): said by the interface (src/ui/lights/works/roads-ui.ts), drawn by ./roads.show.ts.
import type { CellKey } from '@/core/grid';
import type { Served } from '@/empire/lights-api';
import type { LifeStage } from '@/life/api';

export interface RoadsShown {
  /** The buildings that sell whose roads and houses are lit; the same list while nothing of it changed. */
  served: readonly Served[];
}
const shown = new WeakMap<LifeStage, RoadsShown>();
const NONE: RoadsShown = { served: [] };

export function lightRoads(stage: LifeStage, s: RoadsShown | null): void {
  if (s) shown.set(stage, s);
  else shown.delete(stage);
}
export const roadsLit = (stage: LifeStage): RoadsShown => shown.get(stage) ?? NONE;

/** The squares of all of them, each once. */
export function squaresOf(served: readonly Served[]): CellKey[] {
  const out = new Set<CellKey>();
  for (const s of served) for (const c of s.road) out.add(c);
  return [...out];
}
