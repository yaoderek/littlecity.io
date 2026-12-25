// `?empire=new&ready=serpent-fleet` (2026-12-25, asked for by Derek): the sea serpent against a fleet of different ships, a
// submersible among them, each with gear of her own.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import deck from '../../sea/met/deck/deck.rules';
import { fitOut, type Fitted } from '../fleet/fit-out';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import { SERPENT_SCENE } from './serpent.scene';

const FLEET: readonly Fitted[] = [
  { kind: 'frigate', gear: ['heavy', 'swivel', 'kitesail'], dye: 1, lanterns: true },
  { kind: 'submersible', gear: ['copper'] },
  { kind: 'galleon', gear: ['long', 'fire', 'plating', 'pumps'], dye: 3 },
  { kind: 'galleon', gear: ['heavy'], item: 'drowned-bell' },
  { kind: 'whaler', gear: ['topsails'], dye: 5 },
];

export default defineScene({
  id: 'serpent-fleet',
  name: 'The sea serpent against a whole fleet',
  sees: 'At the helm of her frigate in the warm southern sea, a submersible, a galleon, another under the Drowned Bell and a harpoon longboat with her, each fitted differently: the sea serpent breaches off her bow. R takes the helm of the next ship: on the submersible F dives, on the longboat F throws her harpoon.',
  from: 'voyage',
  make(kit) {
    const s = kit.st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true } };
    kit.st.e = kit.st.fresh(s);
    kit.st.look();
    const r = helmScene(kit, 'serpent', FLEET.map((f) => f.kind), SERPENT_SCENE.at, SERPENT_SCENE.toward, { hull: 2, guns: 2, sails: 1 });
    if (!r) return kit.look;
    fitOut(kit, FLEET);
    contentOf(kit.st.e, deck)?.prepare('serpent', { x: r.her.x, z: r.her.z });
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
