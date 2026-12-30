// A light lit, as it is heard (Look 05, Lighthouses 10): its few notes, then its horn, once each. Owner: Look.
//
// Won and lit in one breath (the last gun falls, E at its foot), the win's own notes are still sounding, or the fight's
// music is just ending: a light of hers waits its turn, a few seconds, and is never left out. What else is lit (a town
// by its hail, a place taken) is said by what won it: its notes only if nothing else is sounding.

import { powerOfLight } from '@/empire/lights/lighthouses/powers';
import { GREAT } from '@/empire/lights/lighthouses/tuning';
import type { Empire } from '@/empire/lights-api';
import type { At } from './hooks';

/** Seconds a light's notes wait their turn; its horn, after the lamp has caught. */
export const RELIT = { wait: 6, horn: 3.2 } as const;

export interface RelitEars {
  /** Its notes, now; false: something else is sounding. */
  notes(): boolean;
  /** Its horn, from where it stands, `wait` seconds from now. */
  horn(at: At, wait: number): void;
}

export function hearRelit(e: Pick<Empire, 'on'>, ears: RelitEars): { step(dt: number): void; off(): void } {
  /** Seconds the notes still wait; 0: none do. */
  let left = 0;
  const off = e.on('relit', ({ id, light }) => {
    // (Look 12) The Great Lighthouse has the game's ending, with music of its own (../films/ending).
    if (id === GREAT.id) return;
    left = !ears.notes() && powerOfLight(id) ? RELIT.wait : 0;
    const at = light as unknown as { x: number; z: number };
    ears.horn({ x: at.x, z: at.z, y: 3 }, RELIT.horn);
  });
  return {
    step(dt) {
      if (left <= 0) return;
      left = ears.notes() ? 0 : left - dt;
    },
    off,
  };
}
