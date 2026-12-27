// Take her (Fighting, order 05a): a beaten sloop lies still with her flag down; laid alongside (within 2.6 columns
// of her bow, middle or stern) the helm's act takes her, and she joins as a cog of the player's own
// (../../fighting/duel/duel.rules.ts: `take`). Crippled herself, she cannot take one: the word stays, the act does nothing.

import { contentOf } from '@/empire/lights/shared/content';
import duel, { DUEL } from '../../fighting/duel/duel.rules';
import lines from '../../fighting/duel/duel.lines';
import { defineAct, type ActWorld } from './act';
import { aloft } from '../glider/aloft';
import gun, { type GunHer } from './gun.rules';

const craftOf = (w: ActWorld): GunHer['craft'] => (w.voyage as { craft?: GunHer['craft'] }).craft ?? { kind: 'first', ship: null };

export default defineAct({
  name: 'take',
  targets(w) {
    const d = contentOf(w.empire, duel);
    if (!d) return [];
    // (Where she is, as the gun's act tells it: the duel reads her from there.)
    const b = w.voyage.boat;
    if (w.voyage.helm !== false && !aloft(w.empire)) contentOf(w.empire, gun)?.her({ x: b.x, z: b.z, heading: b.heading, craft: craftOf(w) });
    return d.prizes().map((p) => ({ id: p.id, x: p.x, z: p.z, reach: DUEL.board, r: 1.6 }));
  },
  word: () => lines.line('duel.take'),
  can: (w, target) => contentOf(w.empire, duel)?.canTake(target.id) ?? false,
  do: (w, target) => (contentOf(w.empire, duel)?.take(target.id) ?? null) !== null,
});
