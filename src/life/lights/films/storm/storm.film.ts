// The first storm (Slice 06, 08). Owner: Slice. It plays as the storm begins to gather, so it is also her warning. One camera,
// and one storm, the very one she is in: it comes on as she watches, and she has her helm back in it, its rain on her, with
// its first lightning still some seconds off.
//
//   to 2.4 s      behind her, into the wind it comes on: the light goes, a bank of cloud comes up over the sea, and under it rain
//   2.4 to 4.3 s  over her masthead: lightning, twice, stands in the sea before the rain and shows what is coming
//   4.3 to 9.4 s  low on the water at her side: a wall of water stands up behind her, comes on and lifts her (./wall.ts); on
//                 its crest, lightning behind her lights the whole sea; and it sinks away under her
//
// Told from her ship, ahead being where the wind comes from (whatever way she lies).

import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import type { PoseName } from '@/parts/people/pose';
import { rainSheets } from '@/render/rain-sheets';
import { stagedStorm, roughSeaOf } from '../../sea/hostile/rough-sea/acting';
import { SHEETS } from '../../sea/hostile/rough-sea/sheets';
import roughSea, { STORM } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { calm } from '../calm';
import { defineFilm, type FilmKit, type Place } from '../film';
import lines from '../films.lines';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Shot, type V3 } from '../shots';
import { FilmStorm } from './sea';
import { WALL, WallOfWater } from './wall';

const CUT = { bolts: 2.4, deck: 4.3, end: 9.4 } as const;
/** Seconds the camera takes from each to the next. */
const GOES = 1.2;
/** The first sheet's front is over her; the storm gathers this much faster in the film than by itself. */
const HERE = 6.4, RATE = 1.25;
/** Half the wall's length where the sea is open (columns); no less. */
const LONG = 27, SHORT = 10;

/** The wall: the way it runs (unit), across her beam from where there is most open sea; how tall; half its length. */
interface Runs {
  x: number;
  z: number;
  tall: number;
  half: number;
}
function runs(k: FilmKit, at: Place, wind: { x: number; z: number }): Runs {
  const her = herShape(k.stage, k.voyage), tall = Math.max(2.6, Math.min(6, her.long * 0.92)), [hx, hz] = directionOf(herHeading(k, at));
  let best: Runs | null = null, most = -Infinity;
  for (const s of [1, -1]) {
    const x = -hz * s, z = hx * s;
    // (Its whole length over open sea, from where it stands up to where it sinks; and water where the eye is.)
    let half = LONG;
    for (let e = 0; e <= LONG; e += 1.5) for (const o of [-e, e]) for (let d = -WALL.from * tall - 4; d < tall * 1.4; d += 2.5) if (e < half && k.voyage.solid(at.x + x * d + hx * o, at.z + z * d + hz * o)) half = e;
    const eye = k.voyage.solid(at.x + x * her.long * 1.9, at.z + z * her.long * 1.9) ? 30 : 0, score = half - eye + 3 * (x * wind.x + z * wind.z);
    if (score > most) [best, most] = [{ x, z, tall, half: Math.max(SHORT, half) }, score];
  }
  return best!;
}
/** The way her bow points as the film finds her. */
const herHeading = (k: FilmKit, at: Place): number => (Math.hypot(k.voyage.boat.x - at.x, k.voyage.boat.z - at.z) < 1 ? k.voyage.boat.heading : at.heading);

function shots(k: FilmKit, at: Place): readonly Shot[] {
  const her = herShape(k.stage, k.voyage), half = her.long / 2, up = her.rail(0), z = Math.max(1, her.long / 4);
  const [fx, fz] = directionOf(at.heading), w = runs(k, at, { x: -fx, z: -fz }), [hx, hz] = directionOf(herHeading(k, at));
  /** `off` columns from her the way the wall runs, `on` toward her bow, `u` up. */
  const by = (off: number, on: number, u: number): V3 => {
    const x = w.x * off + hx * on, y = w.z * off + hz * on;
    return [y * fx - x * fz, u, x * fx + y * fz];
  };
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
    // (Low at her side: she small under it; then up with her as it lifts her.)
    {
      till: 6.2,
      into: 1.3,
      from: { eye: by(2.05 * her.long, 0.75 * z, 0.75), at: by(0, 0.1 * z, 0.52 * her.long), fov: 46 },
      to: { eye: by(1.9 * her.long, 0.55 * z, 0.8), at: by(0, 0.1 * z, 0.6 * her.long), fov: 46 },
    },
    {
      till: CUT.end,
      into: 1.0,
      move: 'rest',
      from: { eye: by(1.9 * her.long, 0.45 * z, 1.0), at: by(0, 0, 0.95 * her.long), fov: 48 },
      to: { eye: by(2.0 * her.long, 0.2 * z, 1.7), at: by(0, 0, 0.85 * her.long), fov: 48 },
    },
  ];
}

export default defineFilm({
  id: 'storm',
  name: () => lines.line('films.storm'),
  seconds: CUT.end,
  named: 7.6,
  still: 7.2,
  sided: false,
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
    const w = runs(k, f, { x: wind.dirX, z: wind.dirZ }), wall = new WallOfWater(stage, { x: f.x, z: f.z }, w, w.tall, w.half);
    /** Behind her and the wall, as she is on its crest. */
    const behind = (on: number): { at: number; x: number; z: number } => ({ at: WALL.under + 0.1, x: f.x - w.x * 34 + w.z * on, z: f.z - w.z * 34 - w.x * on });
    const rules = contentOf(k.empire, roughSea), real = again ? null : (rules?.storm ?? null);
    const [mx, , mz] = pointOf(f, [0, 0, 9]);
    const storm = new FilmStorm(stage, { x: mx, z: mz }, wind, STORM.gather + SHEETS.lead - HERE * RATE, [{ ...spot(1.2, -14, 44), far: true }, spot(2.9, 7.5, 17), { ...behind(-9), great: true }, { ...behind(13), great: true }], real, RATE, real ? rules : null);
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
        wall.step(t, dt);
        // (They face it; as it reaches them they turn from it and hold on.)
        const [x, , z] = pointOf(f, [0, 0, t < HERE - 0.4 ? 20 : -20]);
        crew.step(herFrame(stage, voyage), t < CUT.bolts ? LOOK : t < HERE - 0.5 ? BRACE : HOLD, x, z, dt);
      },
      leave(skipped) {
        crew.leave();
        wall.leave(skipped ? 0.6 : 1.2);
      },
      after() {
        handOver();
        return !crew.gone || !wall.gone;
      },
      close() {
        handOver();
        wall.release();
        crew.release();
      },
    };
  },
});

const LOOK: readonly PoseName[] = ['look', 'stand'];
const BRACE: readonly PoseName[] = ['hat', 'look'];
const HOLD: readonly PoseName[] = ['cover', 'hat'];
