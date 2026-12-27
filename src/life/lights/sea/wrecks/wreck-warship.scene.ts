// `?empire=new&ready=wreck-warship` (Sea 50): the burnt galley with what a warship carried still in it.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { fitted } from '../scenes';
import { shortOf } from './kit';
import rules from './wrecks.rules';

export default defineScene({
  id: 'wreck-warship',
  name: 'A warship’s wreck',
  sees: 'At the helm of her first boat, a warship’s burnt wreck ahead, a gun and shot on it. Hold W and pass it close: an iron ram comes up and hangs by her. E puts it on her.',
  from: 'voyage',
  make(kit) {
    fitted(kit.st);
    contentOf(kit.st.e, rules)?.count(1);
    const p = (kit.st.g.plan.places ?? []).find((q) => q.id === 'burnt-galley');
    return (p && shortOf(kit, { x: p.x + 0.5, z: p.z + 0.5 }, [5.5, 6.2, 6.8])) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
