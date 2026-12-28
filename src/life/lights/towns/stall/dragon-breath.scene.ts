// `?empire=new&ready=dragon-breath` (Sea 54): the duel's scene, with the dragon's head on her bow and the dragon sails set.
import { defineScene } from '@/app/ready/scene';
import { duelMake } from '@/life/lights/fighting/foes/sloop/duel.scene';
import { DRAGON } from '@/empire/lights/sea/gear';

export default defineScene({
  id: 'dragon-breath',
  name: 'The dragon’s head breathes fire',
  sees: 'Your first boat at sea with the dragon’s head on her bow and the dragon sails, a wreckers’ sloop ahead. Take the helm and sail at it bow first: from close by the head breathes a tongue of flame on it and it burns, every twelve seconds.',
  from: 'voyage',
  make(kit) {
    const look = duelMake(0)(kit), { st } = kit;
    // WRITTEN: what two visits of a trader sold her.
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> }, shop = (s.content?.shop ?? {}) as { looks?: Record<string, object> };
    s.content = { ...s.content, shop: { ...shop, own: ['dragonhead', 'dragonsails'], looks: { ...shop.looks, first: { dye: DRAGON } } } };
    st.e = st.fresh(s);
    st.look();
    return look;
  },
});
