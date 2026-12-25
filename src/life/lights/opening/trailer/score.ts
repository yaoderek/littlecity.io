// What is heard in the opening film (Slice 07), against its clock. Played by ../../films/sound.ts. Pure. Owner: Slice.
//
// The night is nearly nothing: water, a timber, and the low note of the great lamp, which swells as its beam comes over them. It goes down
// with the lamp; one breath with nothing in it at all. Then everything at once: a drum on every cut and between them, the wood, the wind,
// the thing itself. The great wave takes the drums away: only the sea, drawing back. Then the sea comes down, and there is no sound. Water;
// gulls; the first notes of the piano, one of them as the last stroke of the title is laid.

import type { FilmScore, Hit } from '../../films/sound';
import { beamOff, burns, NIGHT } from './night';
import { STORM_AT } from './storm';
import { FILM } from './beats';

const S = STORM_AT.from;
/** The storm's drums: a stroke on each cut, and lighter ones running between them, faster as it goes. */
const CUTS = [0, 0.6, 1.4, 2.7, 3.6, 4.7, 6.7, 7.4, 8.1, 8.55, 8.95] as const;
function drums(): Hit[] {
  const out: Hit[] = CUTS.map((t) => [S + t + 0.001, 'drum', 3.4, 0.9]);
  CUTS.forEach((from, i) => {
    const to = CUTS[i + 1] ?? 9.4, n = Math.round((to - from) / 0.23);
    // (None while something goes by under her, nor in the breath before the eye opens.)
    if (from === 3.6) return;
    for (let k = 1; k < n; k++) {
      const t = from + ((to - from) * k) / n;
      if (from === 4.7 && t < 5.05) continue;
      out.push([S + t, 'drum', k % 3 === 0 ? 1.2 : 0.6, k % 3 === 0 ? 1.12 : 1.38]);
    }
  });
  return out;
}

export const SCORE: FilmScore = {
  hits: [
    // The night.
    [1.7, 'creak', 0.55, 0.82], [5.2, 'rope', 0.4, 0.8], [6.7, 'creak', 0.7, 0.76], [8.1, 'whale', 0.5, 0.52], [10.2, 'creak', 0.45, 0.7], [11.35, 'drum', 0.6, 0.6], [11.5, 'kraken-warn', 0.5, 0.62],
    // The storm.
    ...drums(),
    [S, 'snap', 2.52, 0.9], [S + 0.02, 'sail', 3.15, 1], [S + 0.03, 'thunder', 1.68, 1.1],
    [S + 0.62, 'splash-big', 2.31, 0.8], [S + 0.8, 'creak', 2.31, 1.15],
    [S + 1.45, 'splash-big', 1.68, 0.55],
    [S + 2.7, 'thunder', 2.94, 1], [S + 2.72, 'snap', 1.47, 0.6],
    [S + 3.62, 'kraken-up', 2.31, 0.6], [S + 3.7, 'whale', 1.47, 0.42],
    [S + 5.02, 'kraken-call', 3.15, 0.9], [S + 5.05, 'drum', 2.94, 0.6], [S + 5.9, 'thunder', 1.47, 0.8],
    [S + 6.72, 'kraken-warn', 2.31, 1.15], [S + 7.36, 'splash-big', 2.73, 0.7],
    [S + 7.41, 'hit-wood', 3.36, 0.7], [S + 7.46, 'snap', 2.73, 0.7], [S + 7.55, 'crumble', 1.68, 1.5],
    [S + 8.12, 'clank', 1.05, 0.6], [S + 8.55, 'kraken-blow', 2.73, 0.8], [S + 8.97, 'splash-big', 2.94, 0.65], [S + 9.0, 'hit-wood', 2.1, 0.6],
    // It stands up. It is still. It falls.
    [S + 9.45, 'thunder-far', 2.31, 0.6], [S + 10.3, 'drum', 1.47, 0.5], [S + 11.1, 'drum', 1.89, 0.5], [S + 12.0, 'creak', 0.8, 0.7], [S + 12.35, 'drum', 0.5, 0.45],
    [S + 12.76, 'crumble', 2.94, 0.55], [S + 12.8, 'thunder', 2.73, 0.7], [S + 12.95, 'splash-big', 3.15, 0.5], [S + 13.4, 'splash-big', 3.15, 0.45],
    // The morning.
    [30.25, 'gull', 1], [31.55, 'gull', 1.3], [33.3, 'gull', 0.8],
  ],
  notes: [
    // (C, as the town's own pieces are: they go on from it.)
    [30.7, 48, 0.81, 4], [30.98, 55, 0.65, 4], [31.3, 64, 0.86, 3], [31.68, 67, 0.76, 3], [FILM.white + 3.34, 74, 1.19, 4], [33.1, 72, 0.81, 4], [33.12, 60, 0.54, 4],
  ],
  still: [NIGHT.out, S + 11.72, FILM.white - 0.1],
  beds: {
    sea: [[0.2, 0], [1.4, 1.7], [NIGHT.out - 0.05, 1.7], [NIGHT.out, 0], [29.7, 0], [30.8, 0.9], [FILM.length, 0.9]],
    wind: [[0.5, 0], [3, 0.1], [NIGHT.pass[2], 0.18], [NIGHT.out - 0.05, 0.18], [NIGHT.out, 0], [S - 0.05, 0], [S, 0.5], [S + 3.55, 0.5], [S + 3.6, 0.12], [S + 4.7, 0.15], [S + 5.1, 0.5], [S + 9.4, 0.5], [S + 11.6, 0.8], [S + 11.8, 0.09], [S + 12.7, 0.09], [S + 12.9, 1.1], [FILM.white - 0.1, 1.1], [FILM.white, 0]],
    rough: [[S - 0.05, 0], [S, 0.55], [S + 3.55, 0.55], [S + 3.6, 0.16], [S + 4.7, 0.16], [S + 5.1, 0.55], [S + 9.4, 0.6], [S + 11.55, 1.4], [S + 11.75, 0.03], [S + 12.7, 0.03], [S + 12.85, 1.8], [FILM.white - 0.1, 1.9], [FILM.white, 0]],
    rain: [[S - 0.05, 0], [S, 0.42], [S + 3.55, 0.42], [S + 3.6, 0.1], [S + 4.7, 0.12], [S + 5.1, 0.42], [S + 11.5, 0.42], [S + 11.7, 0], [FILM.white, 0]],
  },
  tone(t) {
    const on = burns(t), near = Math.exp(-((beamOff(t) / 0.34) ** 2)), third = t > NIGHT.pass[2] - 0.5;
    // (It goes down in pitch as the lamp dies, like a wheel let go.)
    const down = t > NIGHT.falter ? (t - NIGHT.falter) / (NIGHT.out - NIGHT.falter) : 0;
    return { level: on * (0.035 + (third ? 0.27 : 0.13) * near), hz: 65.4 * (1 + 0.06 * near) * (1 - 0.32 * down) };
  },
};
