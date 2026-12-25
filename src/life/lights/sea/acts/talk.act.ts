// Talk: the shipwrecked on the rocks off the harbour's tip (Sea 46, ../rescue/rescue.rules.ts). A free act: the talk itself
// is the drawing's (../rescue/rescue.show.ts).

import { contentOf } from '@/empire/lights/shared/content';
import lines from '../rescue/rescue.lines';
import rescue, { RESCUE } from '../rescue/rescue.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'talk',
  targets: (w) => {
    const r = contentOf(w.empire, rescue);
    return r?.state === 'waiting' && r.at ? [{ id: 'rescue', x: r.at.x, z: r.at.z, reach: RESCUE.talk, r: 2.6 }] : [];
  },
  word: () => lines.line('rescue.talk'),
  can: (w) => contentOf(w.empire, rescue)?.state === 'waiting',
  do: (w) => contentOf(w.empire, rescue)?.ask() ?? false,
});
