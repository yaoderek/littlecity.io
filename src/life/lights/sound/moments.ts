// The moments (Look 05): a few notes of the game's piano for what happens once, in the key that is playing. Owner: Look.
//
// Each is written from its tonic, in half steps, and moved into the key of the music now. A glad one over a minor piece
// takes the major that shares its notes (its third), a sad one over a major piece the minor that does (its sixth), so
// neither ever sounds a note the music does not own.

import type { Key } from './pieces';

export type MomentId = 'light' | 'wonder' | 'launch' | 'lost' | 'won' | 'mission' | 'ground' | 'unlocked' | 'area';

/** A note: half steps from the tonic, when (seconds), how hard (0–1), how long it is held (seconds; 2.6 if left out). */
type Step = readonly [half: number, at: number, hard: number, held?: number];

interface Moment {
  glad: boolean;
  steps: readonly Step[];
}

export const MOMENTS: Readonly<Record<MomentId, Moment>> = {
  // A light lit: the chord opens upward, as the lamp does.
  light: { glad: true, steps: [[-12, 0, 0.5], [-5, 0.16, 0.42], [0, 0.32, 0.46], [4, 0.5, 0.5], [7, 0.7, 0.55], [12, 0.94, 0.62], [16, 1.3, 0.5]] },
  // A wonder first seen: wide and open, fifths, the ninth left hanging.
  wonder: { glad: true, steps: [[-12, 0, 0.5], [-5, 0, 0.4], [2, 0.6, 0.42], [7, 1.15, 0.48], [14, 1.8, 0.52], [16, 2.5, 0.42]] },
  // A ship launched: down the ways and up onto the water.
  launch: { glad: true, steps: [[7, 0, 0.46, 0.5], [4, 0.17, 0.42, 0.5], [0, 0.34, 0.46, 0.9], [-5, 0.51, 0.44], [0, 0.85, 0.5], [4, 0.85, 0.42], [7, 0.85, 0.44], [12, 0.88, 0.6]] },
  // A ship lost: the tune comes down, and the last note lies low.
  lost: { glad: false, steps: [[12, 0, 0.5, 1.2], [10, 0.55, 0.42, 1.2], [8, 1.1, 0.42, 1.2], [7, 1.65, 0.4], [3, 2.3, 0.34], [0, 2.3, 0.36], [-12, 2.36, 0.46]] },
  // A place won.
  won: { glad: true, steps: [[-12, 0, 0.54], [0, 0, 0.46], [7, 0.02, 0.48], [9, 0.36, 0.44, 0.6], [11, 0.54, 0.48, 0.6], [12, 0.78, 0.62], [16, 0.8, 0.5], [4, 0.8, 0.4], [-5, 0.8, 0.44]] },
  // (Home 36) New ground claimed: her light rolls out, soft and rising, no louder than the grass.
  ground: { glad: true, steps: [[0, 0, 0.3, 1.4], [7, 0.2, 0.32, 1.4], [9, 0.42, 0.34, 1.6], [14, 0.72, 0.38]] },
  // (Home 37) A kind of ship unlocked: her drawing unrolls, line by line, and the hull lights up (src/ui/lights/shipyard.css).
  unlocked: { glad: true, steps: [[0, 0.1, 0.3, 0.6], [4, 0.55, 0.32, 0.6], [7, 0.8, 0.34, 0.6], [11, 1.05, 0.36, 0.6], [0, 1.5, 0.46], [7, 1.5, 0.44], [12, 1.52, 0.58], [16, 1.6, 0.5]] },
  // (Sea 49) A new area: it rises with the mist, step by step, and stands open at the top.
  area: { glad: true, steps: [[-12, 0, 0.46], [0, 0, 0.36], [4, 0.3, 0.38], [7, 0.6, 0.42], [9, 0.88, 0.44], [12, 1.16, 0.52], [14, 1.44, 0.46], [16, 1.72, 0.56], [7, 1.74, 0.36], [19, 2.2, 0.48]] },
  // A mission done: two notes and their answer.
  mission: { glad: true, steps: [[7, 0, 0.42, 0.8], [12, 0.15, 0.5], [16, 0.32, 0.46]] },
};

export const momentIds = Object.keys(MOMENTS) as readonly MomentId[];

export interface Note {
  midi: number;
  at: number;
  hard: number;
  held: number;
}

const HELD = 2.6;

/** A moment's notes in this key. */
export function notesOf(id: MomentId, key: Key): Note[] {
  const m = MOMENTS[id];
  const tonic = m.glad ? (key.minor ? key.tonic + 3 : key.tonic) : key.minor ? key.tonic : key.tonic + 9;
  // The tonic nearest the middle of the piano, never so high that the top note is thin (G3 to F#4).
  const root = 55 + ((((tonic - 55) % 12) + 12) % 12);
  return m.steps.map(([half, at, hard, held]) => ({ midi: root + half, at, hard, held: held ?? HELD }));
}

/** How long a moment sounds before the music comes back up (seconds). */
export const lengthOf = (id: MomentId): number => Math.max(...MOMENTS[id].steps.map((s) => s[1])) + 1.4;
