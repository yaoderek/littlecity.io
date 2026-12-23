// (Sea 35, Derek 2026-12-20: "when you go towards any shore with a dock, you can click E to moor the boat, and when
// you moor a boat, it's stuck") At the helm within reach of a dock of hers, or her berth at home, the word is "Moor":
// E and (Sea 37) she sails in by herself, the helm still held (W, S or steering takes her back), lies alongside it, her
// ropes go over and she is moored, and only then is the helm left (her fleet's `tie`, src/life/lights/fighting/fleet/fleet.rules.ts): she never moves by herself till her helm is
// taken again. The ring lies on the water where she will lie.

import { LAND_REACH } from '@/empire/voyage/voyage';
import lines from '../moor/moor.lines';
import { defineAct } from './act';

export default defineAct({
  name: 'moor',
  targets(w) {
    const d = w.dock?.() ?? null;
    return d ? [{ id: 'moor', x: d.x, z: d.z, reach: LAND_REACH + 2, r: 1.2 }] : [];
  },
  word: () => lines.line('moor.moor'),
  can: (w) => !!w.dock?.(),
  do: (w) => w.moor?.() ?? false,
});
