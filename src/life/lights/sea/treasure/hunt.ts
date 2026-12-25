// The treasure hunt as this town has it now (Sea 42): what the maps, the parchment and the ships' drawings ask. One a stage,
// kept by ./treasure.show.ts; no state of the rules is here. Owner: Sea.

import type { LifeStage } from '@/life/api';
import type { Keepsake, P } from './maps';
import type { Route } from './route';

export interface Hunt {
  /** The route of the map in hand as drawn, or null: none in hand, or none laid yet. */
  route: Route | null;
  /** Its X. */
  x: P | null;
  /** Where the next map lies, while none is in hand. */
  lead: P | null;
  /** The thing being held up over the chest now: not on her yet. */
  held: Keepsake | null;
  /** (Sea 45) What is being hauled up, and where, while the film of it is on (./dig.show.ts); `t` its seconds. `whale`: nothing is hauled, the old whale comes up there. */
  dig: { x: number; y: number; z: number; land: boolean; t: number; whale?: true } | null;
  /** How much further she sees now: a jar of fireflies by night (read by ../start.ts). */
  sees: number;
  /** The hidden pool, once it is hers. */
  pool: P | null;
}

const hunts = new WeakMap<LifeStage, Hunt>();
let inUse: Hunt | null = null;

export function huntOf(stage: LifeStage): Hunt {
  let h = hunts.get(stage);
  if (!h) hunts.set(stage, (h = { route: null, x: null, lead: null, held: null, dig: null, sees: 1, pool: null }));
  return (inUse = h);
}
/** The hunt of the town on the page (one to a page): the helm's chart, which has no stage at hand. */
export const huntNow = (): Hunt | null => inUse;
export function endHunt(stage: LifeStage): void {
  if (inUse === hunts.get(stage)) inUse = null;
  hunts.delete(stage);
}
