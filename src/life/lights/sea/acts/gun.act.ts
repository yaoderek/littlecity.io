// The ship's gun (Fighting, order 02a): at the helm a foe afloat in reach wears the ring, its size the gun's ring
// now (wide as her side first faces it, tight once the crew has laid the gun: ./gun.rules.ts), and the word
// "Fire"; a click, E or Enter sends the balls of the side facing it. Else the word says what is lacking:
// "Loading" while the crew reloads, "No gun" with none aboard, "Turn her side" with the foe off her bow or stern.

import { contentOf } from '@/empire/lights/shared/content';
import { defineAct, type ActWorld } from './act';
import lines from './gun.lines';
import gun, { GUN, type GunHer } from './gun.rules';

/** What is at the helm (the real voyage says; an act's world that does not: the first boat). */
const craftOf = (w: ActWorld): GunHer['craft'] => (w.voyage as { craft?: GunHer['craft'] }).craft ?? { kind: 'first', ship: null };

export default defineAct({
  name: 'gun',
  targets(w) {
    const g = contentOf(w.empire, gun);
    if (!g) return [];
    const b = w.voyage.boat;
    g.her({ x: b.x, z: b.z, heading: b.heading, craft: craftOf(w) });
    return g.foes().map((f) => ({ id: f.id, x: f.x, z: f.z, reach: GUN.reach, r: g.ring(f.id), foe: true }));
  },
  word(w, target) {
    switch (contentOf(w.empire, gun)?.state(target.id)) {
      case 'fire':
        return lines.line('gun.fire');
      case 'loading':
        return lines.line('gun.loading');
      case 'none':
        return lines.line('gun.none');
      default:
        return lines.line('gun.side');
    }
  },
  can: (w, target) => contentOf(w.empire, gun)?.state(target.id) === 'fire',
  do: (w, target) => contentOf(w.empire, gun)?.fire(target.id) ?? false,
});
