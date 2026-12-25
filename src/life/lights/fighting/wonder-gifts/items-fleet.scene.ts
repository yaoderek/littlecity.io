// `?empire=new&ready=items-fleet` (Fighting 33): the giants' items on her ships, sailing together, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';
import { allGiven } from './gift-scene';
import gifts from './wonder-gifts.rules';

export default defineScene({
  id: 'items-fleet',
  name: 'A fleet changed by the giants’ items',
  sees: 'At the helm of her galleon with the Living Heart, grown green from stem to stern; with her a frigate under the Drowned Bell, an ironclad with the Colossus’s bronze fist on her bow, a cog in white and blue under the Sky Anchor’s isle, and a pathfinder as she was built; three Grey Court frigates ahead. The bell tolls and stars go round the enemies it dazes; the galleon’s holes grow shut; the cog’s isle flies out and drops its bomb. R takes the helm of the next ship. At home a ship’s own card moves the items from ship to ship.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['galleon', 'frigate', 'ironclad', 'cog', 'pathfinder']);
    if (!r) return kit.look;
    allGiven(kit);
    const g = contentOf(kit.st.e, gifts), id = (kind: string): number | null => kit.st.e.ships().find((s) => s.kind === kind)?.id ?? null;
    g?.fit('living-heart', id('galleon'), true);
    g?.fit('drowned-bell', id('frigate'), true);
    g?.fit('sky-anchor', id('cog'), true);
    g?.putFist(id('ironclad'));
    layPatrol(kit, r.her, [
      { kind: 'frigate', across: 0, along: 0 },
      { kind: 'frigate', across: -9, along: -4 },
      { kind: 'frigate', across: 9, along: -4 },
    ], 30);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
