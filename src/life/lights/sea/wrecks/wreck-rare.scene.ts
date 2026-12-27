// `?empire=new&ready=wreck-rare` (Sea 50): a wreck that gives what the Shop never sells: the ship's cat. She has the golden net already.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import shop from '../shop/shop.rules';
import { fitted } from '../scenes';
import { shortOf } from './kit';
import rules, { WRECKS } from './wrecks.rules';

export default defineScene({
  id: 'wreck-rare',
  name: 'A wreck gives a ship’s cat',
  sees: 'At the helm of her first boat, the golden net over its rails, a fishing boat’s wreck ahead. Hold W and pass it close: a ship’s cat comes up. E brings it aboard; from then on it meows at wrecks and enemies nearby. The Shop has a shelf for what is found.',
  from: 'voyage',
  make(kit) {
    fitted(kit.st);
    contentOf(kit.st.e, rules)?.count(WRECKS.rare - 1);
    (contentOf(kit.st.e, shop)?.bag as { rare: string[] } | undefined)?.rare.push('goldnet');
    const f = kit.st.g.plan.finds.find((q) => q.id === 'wreck-1');
    return (f && shortOf(kit, { x: f.x + 0.5, z: f.z + 0.5 }, [4, 4.6, 5])) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
