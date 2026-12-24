// `?empire=new&ready=gift-fleet` (Fighting 31): all the wonders' gifts sailing together, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';
import { allGiven } from './gift-scene';
import gifts from './wonder-gifts.rules';

export default defineScene({
  id: 'gift-fleet',
  name: 'The wonders’ gifts sailing together',
  sees: 'At the helm of her galleon with the Colossus’s bronze fist on her bow, the bell ship, the isle ship and the living ship with her; three Grey Court frigates ahead. The bell tolls and stars go round the enemies it dazes, the isle flies out and drops its bomb, the living ship mends herself; sail straight into one of them for the fist.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['galleon', 'bellship', 'isleship', 'greenship']);
    if (!r) return kit.look;
    allGiven(kit);
    const ship = kit.st.e.ships().find((s) => s.kind === 'galleon');
    if (ship) contentOf(kit.st.e, gifts)?.putFist(ship.id);
    layPatrol(kit, r.her, [
      { kind: 'frigate', across: 0, along: 0 },
      { kind: 'frigate', across: -9, along: -4 },
      { kind: 'frigate', across: 9, along: -4 },
    ], 30);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
