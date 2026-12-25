// `?empire=new&ready=colossus-fleet` (2026-12-25, asked for by Derek): the Colossus first met by a fleet of different ships, each
// with gear of her own: its film, then the fight as they sail in.
import { defineScene } from '@/app/ready/scene';
import { fitOut, type Fitted } from '../../fleet/fit-out';
import { atColossus } from './colossus-fight.scene';

const FLEET: readonly Fitted[] = [
  { kind: 'galleon', gear: ['long', 'heavy', 'plating', 'pumps'], dye: 1, lanterns: true },
  { kind: 'ironclad', gear: ['heavy', 'swivel', 'plating', 'long', 'pumps'] },
  { kind: 'cog', gear: ['topsails'], item: 'sky-anchor' },
  { kind: 'frigate', gear: ['fire', 'swivel', 'kitesail'], dye: 4 },
  { kind: 'galleon', gear: ['copper'], item: 'living-heart' },
];

export default defineScene({
  id: 'colossus-fleet',
  name: 'The Colossus against a whole fleet',
  sees: 'At the helm of her galleon, an ironclad, a cog under the Sky Anchor’s isle, a frigate and a galleon grown green with the Living Heart with her, each fitted differently, off the harbour the Colossus stands over: its film plays; then sail in and it wakes and fights them all. R takes the helm of the next ship.',
  from: 'launch',
  make(kit) {
    const look = atColossus(kit, { x: 2, z: -44 }, { x: 0, z: 0 }, {}, FLEET.map((f) => f.kind));
    // (Never seen before: its film plays.)
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id).filter((id) => id !== 'colossus');
    fitOut(kit, FLEET);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
