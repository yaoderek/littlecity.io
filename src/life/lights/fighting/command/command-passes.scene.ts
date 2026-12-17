// `?empire=new&ready=command-passes` (Fighting 19): command passes. The Grey Court patrol's scene
// (../foes/grey-navy/grey-patrol.scene.ts): she at the helm of her frigate, a galleon and another frigate of hers
// astern, the patrol laid close off her bow, already in its reach; her frigate one hit from its last (Hull 2, as the
// patrol scene buys), so the Court, laying its guns on her weakest, sinks it within seconds. She does not go home: the
// nearest of her ships takes command ("The Defiant sinks. You take the Sovereign's helm"), her fleet follows the new
// ship, and the frigate she left settles and goes down where she was.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { UPGRADE } from '@/empire/lights/sea/upgrades';
import duel, { hullOf } from '../duel/duel.rules';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';

export default defineScene({
  id: 'command-passes',
  name: 'Her ship sinks: command passes to the next',
  sees: 'At the helm of her frigate in the Grey Court’s waters by day, a galleon and a frigate of hers astern; the Court’s patrol close off her bow, her frigate one hit from its last. Struck, it heels and goes down, and she is at once at the helm of the nearest ship of hers: "The … sinks. You take the …’s helm"; her fleet follows the new ship.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['frigate', 'galleon', 'frigate']);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'frigate', across: 0, along: 8 },
      { kind: 'frigate', across: -7, along: -4 },
      { kind: 'frigate', across: 7, along: -4 },
    ], 20);
    const ships = (kit.st.e.snapshot() as { ships: { id: number; kind: string }[] }).ships;
    const helm = ships[0];
    // (Upgraded Hull 2, as the patrol scene buys: one hit short of its last.)
    if (helm) contentOf(kit.st.e, duel)?.wounded({ kind: helm.kind, ship: helm.id }, hullOf(helm.kind) + 2 * UPGRADE.hull - 1);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
