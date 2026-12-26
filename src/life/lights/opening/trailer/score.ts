// What is heard in the opening film (Look 06): its score, "The Lamp Goes Out", and the storm it sits in. Owner: Look.
//
// Both are made by tools/music/opening.py from this film's own beats (./way.ts AT, ./beats.ts FILM, TITLE), and played by
// ../../films/sound.ts. A film cut again needs them made again: `python3 tools/music/opening.py check` says what has moved.

import type { FilmScore } from '../../films/sound';
import { FILM } from './beats';
import { AT } from './way';

export const SCORE: FilmScore = {
  // (The two are mixed for each other at one level; the desk's music stands 3.5 dB under its sounds, by the player's first volumes.)
  tracks: [
    { file: 'music/empire/opening.mp3', under: 'music', rate: 32000, gain: 1.6 },
    { file: 'sound/empire/opening-storm.mp3', under: 'sounds', rate: 24000, gain: 1.07 },
  ],
  // The water goes on while the dark waits for the great lamp to be built.
  beds: { sea: [[0.1, 0], [0.8, 0.5], [AT.out, 0.5], [AT.sail, 0.2], [AT.falls, 0.2], [FILM.touch, 0.5], [FILM.sand, 0.6], [FILM.length, 0.5]] },
  ring: 4,
};
