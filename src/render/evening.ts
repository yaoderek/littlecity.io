// (Slice 06) The evening a film plays in: the picture alone (its light, its sky, how lit its lamps are) goes on from the hour
// it is toward night, and back when the film is over. The game's own clock never hears of it: nobody goes home, no day is
// counted, no save has it. Told once a frame by the film (src/life/lights/films/films.show.ts); nothing told, nothing
// changed. Free build never tells it.

import type { TimeSignal } from '@/life/api';
import { partPhases, timeAt } from '@/life/signals';

let told = 0;

/** How far on toward night: 0 the hour it is, 1 night itself. */
export function setEvening(k: number): void {
  told = Math.min(1, Math.max(0, k));
}

/** The hour the picture is drawn at. The same object back when no evening is told. Never lighter than it is. */
export function eveningOf(time: TimeSignal, k = told): TimeSignal {
  if (k <= 0 || time.part === 'night') return time;
  const { dusk, dawn } = partPhases(), end = dusk.end - 1e-6;
  if (time.part === 'day') return timeAt(dusk.start + (end - dusk.start) * k, time.seconds);
  if (time.part === 'dusk') return timeAt(time.phase + (end - time.phase) * k, time.seconds);
  // (Before sunrise the short way to the night is back.)
  return timeAt(time.phase + (dawn.start - time.phase) * k, time.seconds);
}
