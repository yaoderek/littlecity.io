// What is heard in the opening film (Slice 07, 09), against its clock. Played by ../../films/sound.ts. Pure. Owner: Slice.
//
// The night is nearly nothing: water, a timber, and the low note of the great lamp, which swells as its beam comes over them. It goes down
// with the lamp, and under it the wind begins: the storm comes up out of the dying light and never lets go, one swell with the drums
// running faster in it, to the great wave. The sea comes down, and runs up the sand, and back. Gulls; one
// note as the title begins.

import type { FilmScore, Hit } from '../../films/sound';
import { FILM, TITLE } from './beats';
import { AT } from './way';
import { beamOff, burns } from './world';

/** The drums: a stroke where something happens, and lighter ones running between them, faster as it goes. */
const BLOWS = [AT.sail, AT.bow, AT.speck, AT.bolt, AT.eye, AT.arm, AT.blow, AT.coil, AT.grip, AT.draw, AT.lands, AT.over] as const;
function drums(): Hit[] {
  const out: Hit[] = BLOWS.map((t, i) => [t, 'drum', 2 + 1.4 * (i / 11), 0.9]);
  BLOWS.forEach((from, i) => {
    const to = BLOWS[i + 1] ?? AT.falls, n = Math.round((to - from) / (0.36 - 0.013 * i));
    for (let k = 1; k < n; k++) {
      const t = from + ((to - from) * k) / n;
      // (None while something goes by under her, nor in the breath before the eye opens.)
      if (t < AT.under - 0.5 || t > AT.eye) out.push([t, 'drum', k % 3 === 0 ? 1.1 : 0.5, k % 3 === 0 ? 1.12 : 1.38]);
    }
  });
  return out;
}

export const SCORE: FilmScore = {
  hits: [
    [0.9, 'creak', 0.55, 0.82], [1.9, 'rope', 0.4, 0.8], [3, 'creak', 0.7, 0.76], [AT.pass[1] - 0.05, 'whale', 0.6, 0.52], [AT.pass[2] - 0.15, 'drum', 0.8, 0.6], [AT.pass[2], 'kraken-warn', 0.6, 0.62],
    [AT.wind - 0.3, 'thunder-far', 1.2, 0.7], [AT.wind + 0.4, 'rope', 1, 0.9], ...drums(),
    [AT.sail, 'snap', 2.4, 0.9], [AT.sail + 0.02, 'sail', 3, 1], [AT.sail + 0.4, 'thunder', 1.5, 1.1], [AT.bow - 0.3, 'splash-big', 2.3, 0.8], [AT.bow + 0.6, 'splash-big', 2.1, 0.6], [AT.speck - 0.4, 'creak', 1.6, 1.1],
    [AT.bolt, 'thunder', 2.9, 1], [AT.bolt + 0.02, 'snap', 1.5, 0.6], [AT.under - 0.7, 'kraken-up', 2.2, 0.6], [AT.under, 'whale', 1.5, 0.42], [AT.eye, 'kraken-call', 3.1, 0.9], [AT.eye + 0.8, 'thunder', 1.4, 0.8],
    [AT.arm, 'kraken-warn', 2.3, 1.15], [AT.blow, 'splash-big', 2.5, 0.7], [AT.blow + 0.02, 'hit-wood', 3.3, 0.7], [AT.blow + 0.08, 'snap', 2.7, 0.7], [AT.blow + 0.2, 'crumble', 1.7, 1.5], [AT.coil - 0.1, 'kraken-up', 1.7, 0.8], [AT.coil + 0.45, 'rope', 1.7, 0.6],
    [AT.grip, 'hit-wood', 2.6, 0.55], [AT.grip + 0.05, 'creak', 2.4, 0.6], [AT.grip + 0.3, 'splash-big', 2, 0.8], [AT.hang, 'creak', 1.6, 0.75], [AT.hang + 0.15, 'whale', 1.6, 0.4], [AT.draw, 'kraken-blow', 2.6, 0.8], [AT.thrown - 0.05, 'sail', 2.4, 0.7], [AT.lands, 'splash-big', 3.2, 0.55], [AT.lands + 0.03, 'hit-wood', 2.6, 0.6], [AT.lands + 0.4, 'thunder', 2, 0.7], [AT.lands + 1.2, 'creak', 1.5, 0.8], [AT.over, 'crumble', 2.6, 0.6],
    [AT.falls, 'crumble', 2.9, 0.55], [AT.falls + 0.05, 'thunder', 2.6, 0.7], [AT.falls + 0.35, 'splash-big', 3.1, 0.5], [AT.broke, 'splash-big', 2.2, 0.45], [FILM.touch, 'splash-big', 1.6, 0.6], [FILM.touch + 0.06, 'hit-wood', 1.6, 0.6], [FILM.touch + 0.5, 'creak', 0.9, 0.7],
    [FILM.sand - 0.3, 'gull', 0.9], [FILM.sand + 1.9, 'gull', 1.2], [FILM.length - 1.2, 'gull', 0.7],
  ],
  // (C, as the town's own pieces are: they go on from it.)
  notes: [[TITLE.from, 60, 0.95, 5], [TITLE.from + 0.01, 48, 0.6, 5], [FILM.sand + 1.9, 67, 0.6, 4], [FILM.sand + 3.3, 72, 0.7, 4], [FILM.sand + 3.32, 60, 0.45, 4]],
  still: [],
  beds: {
    sea: [[0.2, 0], [1.2, 1.7], [AT.out, 1.3], [AT.sail, 0.6], [AT.hang, 0.5], [AT.lands, 1.5], [AT.falls, 1.6], [AT.broke, 1.8], [FILM.touch, 1.9], [FILM.sand, 1.3], [FILM.length, 0.9]],
    wind: [[0.5, 0], [2, 0.1], [AT.falter, 0.18], [AT.out, 0.22], [AT.wind, 0.36], [AT.sail, 0.55], [AT.bolt, 0.5], [AT.under, 0.24], [AT.eye - 0.3, 0.3], [AT.blow, 0.6], [AT.hang, 0.4], [AT.lands, 0.95], [AT.top, 0.8], [AT.falls + 0.3, 1.1], [AT.broke, 0.8], [FILM.touch, 0.2], [FILM.sand, 0]],
    rough: [[AT.out + 0.4, 0], [AT.sail, 0.5], [AT.bolt, 0.55], [AT.under, 0.18], [AT.eye - 0.3, 0.25], [AT.blow, 0.65], [AT.hang, 0.5], [AT.lands, 1.4], [AT.top, 1.2], [AT.falls + 0.2, 1.8], [AT.broke, 1.9], [FILM.touch, 0.9], [FILM.sand, 0.1], [FILM.down, 0]],
    rain: [[AT.wind, 0], [AT.sail, 0.42], [AT.bolt, 0.42], [AT.under, 0.12], [AT.blow, 0.42], [AT.top, 0.3], [AT.falls + 1.2, 0]],
  },
  tone(t) {
    const on = burns(t), near = Math.exp(-((beamOff(t) / 0.34) ** 2)), third = t > AT.pass[2] - 0.5;
    // (It goes down in pitch as the lamp dies, like a wheel let go.)
    const down = t > AT.falter ? (t - AT.falter) / (AT.out - AT.falter) : 0;
    return { level: on * (0.035 + (third ? 0.27 : 0.13) * near), hz: 65.4 * (1 + 0.06 * near) * (1 - 0.32 * down) };
  },
};
