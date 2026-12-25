// The first storm (Slice 06, 08). Owner: Slice. It plays as the storm begins to gather, so it is also her warning. One camera,
// and one storm, the very one she is in: it comes on as she watches, and she has her helm back in it, its rain on her, with
// its first lightning still some seconds off.
//
//   to 2.4 s      behind her, into the wind it comes on: the light goes, and far over the water the first sheet of rain
//   2.4 to 4.6 s  over her masthead: lightning, twice, stands in the sea before the rain and shows what is coming
//   4.6 to 7.6 s  beside her, on her own level: her crew hold on; the sheet's front comes over the water and over her
//
// Told from her ship, ahead being where the wind comes from (whatever way she lies).

import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { clamp01 } from '@/life/motion/ease';
import type { PoseName } from '@/parts/people/pose';
import { rainSheets } from '@/render/rain-sheets';
import { stagedStorm, roughSeaOf } from '../../sea/hostile/rough-sea/acting';
import { SHEETS } from '../../sea/hostile/rough-sea/sheets';
import roughSea, { STORM } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { calm } from '../calm';
import { defineFilm, type FilmKit } from '../film';
import lines from '../films.lines';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Shot } from '../shots';
import { FilmStorm, out } from './sea';

const CUT = { bolts: 2.4, deck: 4.6, end: 7.6 } as const;
/** Seconds the camera takes from each to the next. */
const GOES = 1.2;
/** The first sheet's front is over her; the storm gathers this much faster in the film than by itself. */
const HERE = 6.4, RATE = 1.25;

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
      into: GOES,
      from: { eye: [-3.4 * z, up + 4.6 * z, -half - 6.2 * z], at: [0.6 * z, 1.6 * z, 9 * z], fov: 46 },
      to: { eye: [-3.4 * z, up + 4.2 * z, -half - 5.4 * z], at: [0.6 * z, 1.7 * z, 9 * z], fov: 46 },
    },
    {
      till: CUT.end,
      into: GOES,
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
  named: 5.4,
  still: 7,
  due(k) {
    const s = roughSeaOf(k.stage)?.storm, wind = rainSheets();
    if (!s || s.k < 0.02 || !wind || stagedStorm(k.stage) || !calm(k)) return null;
    const b = k.voyage.boat;
    return { x: b.x, z: b.z, heading: headingOf(-wind.dirX, -wind.dirZ) };
  },
  shots,
  open(k, f, again) {
    const { stage, voyage } = k, her = herShape(stage, voyage), crew = new Crew(stage, her.crew);
    const [ax, , az] = pointOf(f, [0, 0, 1]), wind = { dirX: f.x - ax, dirZ: f.z - az };
    const spot = (at: number, a: number, h: number): { at: number; x: number; z: number } => {
      const [x, , z] = pointOf(f, [a, 0, h]);
      return { at, x, z };
    };
    const rules = contentOf(k.empire, roughSea), real = again ? null : (rules?.storm ?? null);
    const [mx, , mz] = pointOf(f, [0, 0, 9]);
    const storm = new FilmStorm(stage, { x: mx, z: mz }, wind, STORM.gather + SHEETS.lead - HERE * RATE, [{ ...spot(1.2, -14, 44), far: true }, spot(2.9, 7.5, 17), spot(4.1, -2.5, 13)], real, RATE, real ? rules : null);
    let hers = false;
    /** The storm is the rules' again, as far on as it has been seen. */
    const handOver = (): void => {
      if (hers) return;
      hers = true;
      if (real) rules?.shownTo(storm.since);
      storm.close();
    };
    return {
      step(t, dt) {
        if (!hers) storm.step(t, dt);
        // (They face it; as it reaches them they turn from it and hold on.)
        const [x, , z] = pointOf(f, [0, 0, t < HERE - 0.4 ? 20 : -20]);
        crew.step(herFrame(stage, voyage), t < CUT.bolts ? LOOK : t < HERE - 0.5 ? BRACE : HOLD, x, z, dt);
      },
      // The light goes as it comes on.
      shade: (t) => out(0.5 * clamp01(t / 5.2), storm.flash()),
      leave: () => crew.leave(),
      after() {
        handOver();
        return !crew.gone;
      },
      close() {
        handOver();
        crew.release();
      },
    };
  },
});

const LOOK: readonly PoseName[] = ['look', 'stand'];
const BRACE: readonly PoseName[] = ['hat', 'look'];
const HOLD: readonly PoseName[] = ['cover', 'hat'];
