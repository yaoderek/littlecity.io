// `?empire=new&ready=hard-fight` (Fighting 29): the fight to be proudest of. The fleet the Grey Court asks for (a galleon at
// her helm, two frigates with her, Hull and Guns 2) and a whole Grey Court patrol a few seconds off, coming
// on in the open water west of its island: its ship of the line holds her in front while two frigates sail wide round
// her flanks, their broadsides fall one after another, and one that limps away is covered. Sailed straight in and left
// lying, she loses every ship (./fair.test.ts); sailed well, she drives them off.
import { defineScene } from '@/app/ready/scene';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';

export const HARD = { ships: ['galleon', 'frigate', 'frigate'], ahead: 36 } as const;

export default defineScene({
  id: 'hard-fight',
  name: 'A hard fight: her fleet against a Grey Court patrol',
  sees: 'At the helm of her galleon by day, two frigates of hers beside her (Hull and Guns 2); a Grey Court patrol comes on: the ship of the line stands before her, a frigate goes wide round each flank, their broadsides fall one after another, a small red circle on the water where each ball will land. Turn hard out of them, never sit in one place, come in close under the ship of the line, and sink a flanker with all your ships (T).',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, HARD.ships);
    if (!r) return kit.look;
    layPatrol(kit, r.her, [
      { kind: 'line', across: 0, along: 0 },
      { kind: 'frigate', across: -8, along: 4 },
      { kind: 'frigate', across: 8, along: 4 },
      { kind: 'frigate', across: 3, along: -8 },
    ], HARD.ahead);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
