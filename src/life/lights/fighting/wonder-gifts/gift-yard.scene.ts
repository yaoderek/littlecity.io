// `?empire=new&ready=gift-yard` (Fighting 31): the wonders' gifts lost at sea, and built again at her shipyard for a price.
import { defineScene } from '@/app/ready/scene';
import { GIFTS_BAG } from '@/empire/lights/sea/gifts';
import { ironYard } from '@/life/lights/ships/scenes/her-ironclad.scene';
import { siteLook } from '@/life/lights/ships/scenes/tiers';
import { WONDER_GIFTS } from './gifts';

export default defineScene({
  id: 'gift-yard',
  name: 'A wonder’s ship lost, built again at the yard',
  sees: 'By day at her shipyard. Click it: the bell ship, the isle ship and the living ship are in its list, each for gold (one of each: with one at sea she is not offered). The Colossus’s fist went down with its ship: her galleon’s own card casts it again.',
  from: 'voyage',
  make(kit) {
    const at = siteLook(ironYard(kit, 5, ['galleon']), 2), { st } = kit;
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    s.content = { ...s.content, [GIFTS_BAG]: { given: WONDER_GIFTS.map((g) => g.wonder), fist: { on: null, lost: true } } };
    st.e = st.fresh(s);
    st.grant({ setGold: 20000, setBlocks: 400 });
    st.look();
    return { x: at.x, z: at.z, zoom: 1.7 };
  },
});
