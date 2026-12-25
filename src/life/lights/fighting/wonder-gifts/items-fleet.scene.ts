// `?empire=new&ready=items-fleet` (Fighting 33): the giants' items on her ships, sailing together, a Grey Court patrol ahead.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../foes/grey-navy/grey-patrol.scene';
import { allGiven } from './gift-scene';
import gifts from './wonder-gifts.rules';

export default defineScene({
  id: 'items-fleet',
  name: 'A fleet changed by the giants’ items',
  sees: 'At the helm of her galleon with the Kraken’s Arm, dark violet, two great arms along her sides; with her a frigate in the Serpent’s Crest, green scales and a coral crest; a cog in white and blue under the Sky Anchor’s isle; a pathfinder under the Drowned Bell; and an ironclad cast in bronze with the Colossus’s fist on her bow; three Grey Court frigates ahead. G seizes an enemy near her; R takes the helm of the next ship, and G does what hers does. At home a ship’s own card moves the items from ship to ship.',
  from: 'launch',
  make(kit) {
    const r = patrolScene(kit, ['galleon', 'frigate', 'ironclad', 'cog', 'pathfinder']);
    if (!r) return kit.look;
    allGiven(kit);
    const g = contentOf(kit.st.e, gifts), id = (kind: string): number | null => kit.st.e.ships().find((s) => s.kind === kind)?.id ?? null;
    g?.fit('krakens-arm', id('galleon'), true);
    g?.fit('serpents-crest', id('frigate'), true);
    g?.fit('drowned-bell', id('pathfinder'), true);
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
