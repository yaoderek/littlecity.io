// `?empire=new&ready=gift-yard` (Fighting 31): the giants' items on a ship's card.
import { defineScene } from '@/app/ready/scene';
import { ITEMS_BAG } from '@/empire/lights/sea/items';
import { ironYard } from '@/life/lights/ships/scenes/her-ironclad.scene';
import { siteLook } from '@/life/lights/ships/scenes/tiers';
import { WONDER_GIFTS } from './gifts';

export default defineScene({
  id: 'gift-yard',
  name: 'The giants’ items on a ship’s card',
  sees: 'By day at her shipyard. Right-click the galleon: on her card are the giants’ items, one a ship: the Living Heart, the Drowned Bell and the Sky Anchor to put on, and the Colossus’s fist, gone down with its ship, to cast again.',
  from: 'voyage',
  make(kit) {
    const at = siteLook(ironYard(kit, 5, ['galleon']), 2), { st } = kit;
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    s.content = { ...s.content, [ITEMS_BAG]: { given: WONDER_GIFTS.map((g) => g.wonder), fist: { on: null, lost: true } } };
    st.e = st.fresh(s);
    st.grant({ setGold: 20000, setBlocks: 400 });
    st.look();
    return { x: at.x, z: at.z, zoom: 1.7 };
  },
});
