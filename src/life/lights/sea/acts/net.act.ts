// Cast the net: a shoal she lies by. The crew throw a net over the bar, the gulls come down to it, and it comes
// back aboard with 25 gold of fish (./net.rules.ts; drawn by ./net.show.ts). Once a town day for each shoal:
// after that the word says the shoal is fished out for today.

import { contentOf } from '@/empire/lights/shared/content';
import { townActNear } from '@/life/lights/towns/hail';
import { defineAct } from './act';
import lines from './acts.lines';
import net from './net.rules';

export default defineAct({
  name: 'net',
  // (Neighbours 03) Not while a town's act is in reach: her pier's word is the one offered.
  targets: (w) =>
    townActNear(w)
      ? []
      : w.finds
          .filter((f) => f.kind === 'shoal' && w.status(f.id).found)
          .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: 4.5, r: 1.7 })),
  word: (w, target) => (contentOf(w.empire, net)?.fished(target.id) ? lines.line('acts.net-done') : lines.line('acts.net')),
  can: (w, target) => contentOf(w.empire, net)?.can(target.id) ?? false,
  do: (w, target) => contentOf(w.empire, net)?.cast(target.id, target.x, target.z) ?? false,
});
