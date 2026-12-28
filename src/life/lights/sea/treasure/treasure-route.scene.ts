// `?empire=new&ready=treasure-route` (Sea 42, World 25): a treasure map in hand, as an ordinary mission.
import { defineScene } from '@/app/ready/scene';
import { helmIn } from '@/life/lights/lands/highlands.scene';
import { huntUpTo } from './scenes';

export default defineScene({
  id: 'treasure-route',
  name: 'A treasure map in hand',
  sees: 'Her boat at the helm with the third map in hand. The Missions have one plain row for it, after the others, with its gold and a “?”; M shows its pin just past what she has explored. No line on the sea. A click on the row points her there: a sail of one to three minutes. N shows the parchment.',
  from: 'voyage',
  make(kit) {
    const u = huntUpTo(kit, 'stripes', true);
    if (!u) return kit.look;
    return helmIn(kit, 'treasure', u.lead.x, u.lead.z, u.spot.x, u.spot.z, 60) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
