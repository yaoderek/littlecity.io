// `?empire=new&ready=fleet-sinking` (Fighting 17): a ship of her fleet struck and sunk. The Grey Court patrol's scene
// (../foes/grey-navy/grey-patrol.scene.ts), the patrol laid 24 columns off her bow, already in its reach, and her
// galleon one hit from its last, laid off her starboard bow where the helm's view sees it: the patrol lays its guns on
// her weakest, the galleon is struck, heels, settles by the stern and goes under ("One of your ships is sunk"), its
// wreckage left on the water.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import fleet from './fleet.rules';
import { openOf } from './scenes';
import duel, { hullOf } from '../duel/duel.rules';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';
import { UPGRADE } from '@/empire/lights/sea/upgrades';

export default defineScene({
  id: 'fleet-sinking',
  name: 'A ship of her fleet struck and sunk',
  sees: 'At the helm of her frigate in the Grey Court’s waters by day, a galleon and a frigate of hers astern; the Court’s patrol close off her bow, its broadsides laid on her galleon, one hit from its last. Struck, the galleon heels, settles by the stern and goes under: "One of your ships is sunk", its wreckage on the water.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon', 'frigate']);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'frigate', across: 0, along: 8 },
      { kind: 'frigate', across: -7, along: -4 },
      { kind: 'frigate', across: 7, along: -4 },
    ], 24);
    const ships = (kit.st.e.snapshot() as { ships: { id: number; kind: string }[] }).ships;
    const g = ships.find((s) => s.kind === 'galleon');
    // (Upgraded Hull 2, as the patrol scene buys: one hit short of its last.)
    if (g) contentOf(kit.st.e, duel)?.wounded({ kind: 'galleon', ship: g.id }, hullOf('galleon') + 2 * UPGRADE.hull - 1);
    // Off her starboard bow, in the helm's view.
    const [fx, fz] = directionOf(r.her.heading), open = openOf(kit.st);
    for (const k of [0, 2, -2, 4]) {
      const x = Math.floor(r.her.x + fx * (9 + k) - fz * 8) + 0.5, z = Math.floor(r.her.z + fz * (9 + k) + fx * 8) + 0.5;
      if (g && open(x, z)) {
        contentOf(kit.st.e, fleet)?.lay(g.id, x, z, r.her.heading);
        break;
      }
    }
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
