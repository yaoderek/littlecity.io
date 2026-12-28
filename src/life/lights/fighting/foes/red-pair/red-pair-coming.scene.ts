// `?empire=new&ready=red-pair-coming` (Home 41): the Red Sails' first coming, told while they are far off.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import pairs from './red-pair.rules';
import { pairScene } from './red-pair.scene';

export default defineScene({
  id: 'red-pair-coming',
  name: 'The Red Sails’ first coming',
  sees: 'At the helm of her frigate in the West Shallows’ channel by day. “Red Sails raiders to the …! Turn your guns to them, or sail away”: they go for her only some twelve seconds later. (With no frigate, and nothing sunk yet, they leave her home water alone.)',
  from: 'launch',
  make(kit) {
    const look = pairScene(kit, ['frigate', 'cog'], { hull: 1, guns: 1, sails: 0 });
    // (WRITTEN: not told of them yet.)
    if (contentOf(kit.st.e, pairs)) {
      const snap = kit.st.e.snapshot() as { content: Record<string, Record<string, unknown> | undefined> };
      Object.assign(snap.content['red-pair'] ?? {}, { said: null, bold: false });
      kit.st.e = kit.st.fresh(snap);
      kit.st.look();
    }
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
