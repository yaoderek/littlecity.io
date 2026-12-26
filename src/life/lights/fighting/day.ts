// (Fighting 12) A fight's prepared scene opens in the day: the sky a scene would take is its played seconds' phase,
// and a scene played on long (fleet-fort: a quarter of an hour of gold) opens at night, purple and hard to read.
// `readyScene` writes `state.sky` after a scene's `make` has run, so the scene lays it here as a property whose
// first write (that one) keeps its year and takes the day's phase; a plain property again from then on.

import { partPhases } from '@/life/signals';

/** The scene opens at a good moment of the day (as `&at=day` puts it: three tenths into the day). */
export const inTheDay = (state: Record<string, unknown>): void => inThe(state, 'day', 0.3);
/** (Fighting 41) …or in the night, or so far into any part of the day. */
export function inThe(state: Record<string, unknown>, part: 'day' | 'dusk' | 'night' | 'dawn', share: number): void {
  const p = partPhases()[part];
  const phase = p.start + (p.end - p.start) * share;
  Object.defineProperty(state, 'sky', {
    configurable: true,
    enumerable: true,
    get: () => undefined,
    set: (v: { year?: number } | undefined) =>
      Object.defineProperty(state, 'sky', { value: { ...v, phase }, writable: true, enumerable: true, configurable: true }),
  });
}
