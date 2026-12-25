// (Neighbours 04) A survivor town's standing as the player sees it at the pier. Pure. Owner: Towns.
//
//   her pier life   by her stance, from her kind's entry (02): wary, her trader seldom and no crew on deck;
//                   neutral, her trader and her crew; friendly, as neutral and two of her boats fishing off the
//                   player's shore
//   a change        of stance is told once, in a line: "Haverstock calls you friend" (./trade.lines.ts)

import type { PierLife } from '@/empire/lights/neighbours/slots';
import type { TownState } from '@/empire/lights-api';
import lines from './trade.lines';

export type Stance = TownState['stance'];

const ORDER: Record<Stance, number> = { wary: 0, neutral: 1, friendly: 2 };

/** Her pier life when her town has no kind installed: as the harbour's. */
export const PIER_LIFE: Record<Stance, PierLife> = {
  wary: { trader: 'seldom', crew: false, fishers: false, ashore: false },
  neutral: { trader: 'calls', crew: true, fishers: false, ashore: false },
  friendly: { trader: 'calls', crew: true, fishers: true, ashore: true },
};

/** The line a change of stance is told in (null: no change, or not yet met). */
export function stanceLine(was: Stance | null, now: Stance, town: string): string | null {
  if (was === null || was === now) return null;
  const key = now === 'friendly' ? 'trade.friend' : now === 'wary' ? 'trade.wary' : ORDER[now] > ORDER[was] ? 'trade.warmer' : 'trade.cooler';
  return lines.line(key, { town });
}

/**
 * Each met town's stance as last seen, told once on a change. `step` takes the towns now and gives the lines to
 * say (none of a `quiet` one's; a town first seen, or met just now, says nothing: its stance is not a change).
 */
export class StanceWatch {
  private seen = new Map<string, Stance>();
  step(states: readonly Pick<TownState, 'id' | 'met' | 'stance'>[], name: (id: string) => string, quiet: (id: string) => boolean = () => false): string[] {
    const out: string[] = [];
    for (const s of states) {
      if (!s.met) continue;
      const line = stanceLine(this.seen.get(s.id) ?? null, s.stance, name(s.id));
      this.seen.set(s.id, s.stance);
      if (line && !quiet(s.id)) out.push(line);
    }
    return out;
  }
}
