// `?empire=new&ready=fleet-sinking` (Fighting 17): a ship of her fleet struck and sunk. The Grey Court patrol's scene
// (../foes/grey-navy/grey-patrol.scene.ts), the patrol laid 24 columns off her bow, already in its reach, and her
// galleon astern one hit from its last: the patrol lays its guns on her weakest, the galleon is struck, heels, settles
// by the stern and goes under ("One of your ships is sunk"), its wreckage left on the water.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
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
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
