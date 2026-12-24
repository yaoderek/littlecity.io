// Race the Heron (Sea 43): at the start buoy off her Boatyard, E sets the two of them on the line and counts down. Its course and
// what it pays: ../race.

import { contentOf } from '@/empire/lights/shared/content';
import { num } from '@/i18n';
import { beginRace, racing } from '../race/race';
import lines from '../race/race.lines';
import races from '../race/race.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'race',
  targets(w) {
    const start = racing(w.empire) || w.voyage.helm === false ? null : contentOf(w.empire, races)?.course?.[0];
    return start ? [{ id: 'race-start', x: start.x, z: start.z, reach: 7, r: 1.5 }] : [];
  },
  word: (w) => lines.line('race.start', { n: num(contentOf(w.empire, races)?.prize ?? 0) }),
  can: () => true,
  do: (w) => beginRace(w.empire),
});
