// The first storm (Slice 06). Owner: Slice. It plays as the storm begins to gather, so it is also her warning.
//
//   0 to 3 s      behind her, into the wind it comes on: the light goes, and far over the water the first sheet of rain
//   3 to 5.7 s    over her masthead: lightning, twice, stands in the sea before the rain and shows what is coming
//   5.7 to 9 s    beside her, on her own level: her crew hold on; the sheet's front comes over the water and over her
//
// Told from her ship, ahead being where the wind comes from (whatever way she lies).

import { headingOf } from '@/empire/voyage/sailing';
import { clamp01 } from '@/life/motion/ease';
import type { PoseName } from '@/parts/people/pose';
import { rainSheets } from '@/render/rain-sheets';
import { stagedStorm, roughSeaOf } from '../../sea/hostile/rough-sea/acting';
import { SHEETS } from '../../sea/hostile/rough-sea/sheets';
import { STORM } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { calm } from '../calm';
import { defineFilm, type FilmKit } from '../film';
import lines from '../films.lines';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Shot } from '../shots';
import { FilmStorm, out } from './sea';

const CUT = { bolts: 3, deck: 5.7, end: 9 } as const;
/** The first sheet's front is over her. */
const HERE = 7.3;

function shots(k: FilmKit): readonly Shot[] {
  const her = herShape(k.stage, k.voyage), half = her.long / 2, up = her.rail(0), z = Math.max(1, her.long / 4);
  return [
    {
      till: CUT.bolts,
      from: { eye: [2.6 * z, up + 1.5 * z, -half - 3.4 * z], at: [1.5 * z, up + 1.35 * z, 6 * z], fov: 46 },
      to: { eye: [2.9 * z, up + 1.35 * z, -half - 2.7 * z], at: [1.7 * z, up + 1.45 * z, 6 * z], fov: 46 },
    },
    {
      till: CUT.deck,
      from: { eye: [-3.4 * z, up + 4.6 * z, -half - 6.2 * z], at: [0.6 * z, 1.6 * z, 9 * z], fov: 46 },
      to: { eye: [-3.4 * z, up + 4.2 * z, -half - 5.4 * z], at: [0.6 * z, 1.7 * z, 9 * z], fov: 46 },
    },
    {
      till: CUT.end,
      move: 'rest',
      from: { eye: [half + 2.7 * z, up + 1.2 * z, -1.9 * z], at: [0, up + 0.5 * z, 0.7 * z], fov: 36 },
      to: { eye: [half + 2.1 * z, up + 1.0 * z, -1.8 * z], at: [0, up + 0.45 * z, 0.2 * z], fov: 36 },
    },
  ];
}

export default defineFilm({
  id: 'storm',
  name: () => lines.line('films.storm'),
  seconds: CUT.end,
  named: 6.4,
  still: 7.9,
  due(k) {
    const s = roughSeaOf(k.stage)?.storm, wind = rainSheets();
    if (!s || s.k < 0.02 || !wind || stagedStorm(k.stage) || !calm(k)) return null;
    const b = k.voyage.boat;
    return { x: b.x, z: b.z, heading: headingOf(-wind.dirX, -wind.dirZ) };
  },
  shots,
  open(k, f) {
    const { stage, voyage } = k, her = herShape(stage, voyage), crew = new Crew(stage, her.crew), boat = voyage.boat as { speed: number }, speed = boat.speed;
    boat.speed = 0;
    const [ax, , az] = pointOf(f, [0, 0, 1]), wind = { dirX: f.x - ax, dirZ: f.z - az };
    const spot = (at: number, a: number, h: number): { at: number; x: number; z: number } => {
      const [x, , z] = pointOf(f, [a, 0, h]);
      return { at, x, z };
    };
    const [mx, , mz] = pointOf(f, [0, 0, 9]);
    const storm = new FilmStorm(stage, { x: mx, z: mz }, wind, STORM.gather + SHEETS.lead - HERE, [{ ...spot(1.5, -14, 44), far: true }, spot(3.45, 7.5, 17), spot(4.75, -2.5, 13)]);
    return {
      step(t, dt) {
        storm.step(t, dt);
        // (They face it; as it reaches them they turn from it and hold on.)
        const [x, , z] = pointOf(f, [0, 0, t < HERE - 0.4 ? 20 : -20]);
        crew.step(herFrame(stage, voyage), t < CUT.bolts ? LOOK : t < HERE - 0.5 ? BRACE : HOLD, x, z, dt);
      },
      // The light goes as it comes on.
      shade: (t) => out(0.12 + 0.78 * clamp01(t / 5.2), storm.flash()),
      close() {
        storm.close();
        crew.release();
        boat.speed = speed;
      },
    };
  },
});

const LOOK: readonly PoseName[] = ['look', 'stand'];
const BRACE: readonly PoseName[] = ['hat', 'look'];
const HOLD: readonly PoseName[] = ['cover', 'hat'];
