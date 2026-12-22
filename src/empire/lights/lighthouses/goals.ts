// Which lights are goals (docs/studio/areas/lighthouses.md). Owner: Lighthouses. Pure.
//
//   near    Firstlight, the Fallen Tower, Wreckers' Rock: three small lights that teach
//   wonder  the wonders' own great lights, each held its own way
//   great   the Great Lighthouse, woken by six wonders lit
//
// The world still places the old chain's other lighthouses (a world once made is made the same). They are no goal:
// `standingLights` takes them out of the world's plan before anything reads it, but for those an old save has lit.
// The Red Fort stays (a fight worth its loot), and the Mole Light (its town lights it as it joins).

import { slotOf, type WonderSlot } from '@/world/big/chart';
import type { LighthousePlace } from '../../lights-api';
import { GREAT, MOLE, NEAR } from './tuning';

export type LightStep = 'near' | 'wonder' | 'great';
type Light = Pick<LighthousePlace, 'n' | 'kind'>;

/** Which step a light belongs to, or null: no goal. */
export function stepOf(l: Light): LightStep | null {
  if (l.n === GREAT.n || l.kind === 'great') return 'great';
  if (l.kind === 'wonder') return 'wonder';
  return NEAR.includes(l.n) ? 'near' : null;
}

/** The wonder a light is on (`wonder-colossus`: the Colossus's slot), or null: no wonder's light. */
export const wonderSlotOf = (id: string): WonderSlot | null => (id.startsWith('wonder-') ? (slotOf(id.slice(7)) ?? null) : null);

/** The world's plan without the old chain's lights that are no goal and that this save never lit. */
export function standingLights<P extends { finds: readonly { id: string }[]; lighthouses?: readonly (Light & { id: string })[] }>(plan: P, relit: readonly string[]): P {
  const gone = new Set((plan.lighthouses ?? []).filter((l) => stepOf(l) === null && l.kind !== 'fort' && l.n !== MOLE && !relit.includes(l.id)).map((l) => l.id));
  if (!gone.size) return plan;
  return { ...plan, finds: plan.finds.filter((f) => !gone.has(f.id)), lighthouses: plan.lighthouses!.filter((l) => !gone.has(l.id)) };
}
