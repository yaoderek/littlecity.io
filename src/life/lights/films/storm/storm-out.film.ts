// The first storm come out of (Slice 06, 08): a short breath, in one move. What stands behind her is the storm she was in. Owner: Slice.
//
//   0 to 2.5 s    from ahead of her, back past her: the rain stands behind her over the sea, a far bolt in it
//   2.5 to 5.2 s  from astern, past her crew: the light coming back over open water, and they wave it goodbye

import { headingOf } from '@/empire/voyage/sailing';
import { clamp01 } from '@/life/motion/ease';
import type { PoseName } from '@/parts/people/pose';
import { stagedStorm, roughSeaOf } from '../../sea/hostile/rough-sea/acting';
import roughLines from '../../sea/hostile/rough-sea/rough-sea.lines';
import { STORM } from '../../sea/hostile/rough-sea/rough-sea.rules';
import { momentOf } from '../../sound/hooks';
import { calm } from '../calm';
import { defineFilm, type FilmKit, type Place } from '../film';
import { Crew, herFrame, herShape } from '../her';
import { pointOf, type Shot } from '../shots';
import { FilmStorm, out } from './sea';

const CUT = { ahead: 2.5, end: 5.2 } as const;

function shots(k: FilmKit): readonly Shot[] {
  const her = herShape(k.stage, k.voyage), half = her.long / 2, up = her.rail(0), z = Math.max(1, her.long / 4);
  return [
    {
      till: CUT.ahead,
      from: { eye: [2.9 * z, up + 1.2 * z, half + 3.6 * z], at: [-0.9 * z, up + 1.2 * z, -5 * z], fov: 46 },
      to: { eye: [3.2 * z, up + 1.35 * z, half + 4.3 * z], at: [-0.9 * z, up + 1.2 * z, -5 * z], fov: 46 },
    },
    {
      till: CUT.end,
      into: 1.6,
      move: 'rest',
      from: { eye: [-2.2 * z, up + 2.0 * z, -half - 3.4 * z], at: [0.5 * z, up + 0.9 * z, 6 * z], fov: 44 },
      to: { eye: [-2.5 * z, up + 2.9 * z, -half - 4.3 * z], at: [0.6 * z, up + 0.9 * z, 6 * z], fov: 44 },
    },
  ];
}

/** Where the storm she is in is (null: she is in none). */
let inside: { x: number; z: number } | null = null;

export default defineFilm({
  id: 'storm-out',
  name: () => roughLines.line('rough-sea.passed'),
  seconds: CUT.end,
  // (Not named: the storm was.)
  named: Infinity,
  still: 4.4,
  due(k): Place | null {
    const r = roughSeaOf(k.stage), b = k.voyage.boat;
    if (!r || stagedStorm(k.stage)) return null;
    const s = r.storm;
    if (!k.voyage.helm) inside = null;
    else if (s && r.stormAt(b.x, b.z) > 0.6) inside = { x: s.x, z: s.z };
    if (!inside || (s && r.stormAt(b.x, b.z) > 0.02)) return null;
    const from = inside, off = Math.hypot(b.x - from.x, b.z - from.z);
    inside = null;
    // (Blown out over her head, or in a fight: no film, and it is still to come.)
    if (!s || !calm(k) || off < STORM.r * 0.6) return null;
    return { x: b.x, z: b.z, heading: headingOf(b.x - from.x, b.z - from.z) };
  },
  shots,
  open(k, f, again) {
    const { stage, voyage } = k, her = herShape(stage, voyage), crew = new Crew(stage, her.crew);
    const at = (a: number, h: number): { x: number; z: number } => {
      const [x, , z] = pointOf(f, [a, 0, h]);
      return { x, z };
    };
    // (Its near rim is just astern of her, its wind across the picture.)
    const mid = at(-4, -STORM.r - 9), a0 = at(0, 0), a1 = at(1, 0.4), far = at(-9, -26);
    const storm = !again ? null : new FilmStorm(stage, mid, { dirX: a1.x - a0.x, dirZ: a1.z - a0.z }, STORM.gather + 8, [{ at: 0.9, ...far, far: true }]);
    let told = false;
    return {
      step(t, dt) {
        storm?.step(t, dt);
        if (!told && t > CUT.ahead) {
          told = true;
          momentOf(stage, 'won');
        }
        const to = at(0, t < CUT.ahead + 0.5 ? 20 : -20);
        crew.step(herFrame(stage, voyage), t < CUT.ahead ? SPENT : GLAD, to.x, to.z, dt);
      },
      // The light comes back.
      shade: (t) => out(0.3 * clamp01((t + 1) / 1) * (1 - clamp01((t - 0.9) / 3)), storm?.flash() ?? 0),
      leave: () => crew.leave(),
      after: () => !crew.gone,
      close() {
        storm?.close();
        crew.release();
      },
    };
  },
});

const SPENT: readonly PoseName[] = ['stand', 'hat'];
const GLAD: readonly PoseName[] = ['wave', 'cheer'];
