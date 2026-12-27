// `?empire=new&ready=wreck-net` (Sea 50): the first wreck of a game, a fishing boat's, ahead of her first boat: a net comes out of it.
import { defineScene } from '@/app/ready/scene';
import { fitted } from '../scenes';
import { shortOf } from './kit';

export default defineScene({
  id: 'wreck-net',
  name: 'A wreck gives a net',
  sees: 'At the helm of her first boat, a fishing boat’s wreck ahead: a net and floats on it, a gull over it, a glint. Hold W and pass it close: a fishing net comes up out of the water and hangs by her. E puts it on her, and she can fish.',
  from: 'voyage',
  make(kit) {
    fitted(kit.st);
    const f = kit.st.g.plan.finds.find((q) => q.id === 'wreck-1');
    return (f && shortOf(kit, { x: f.x + 0.5, z: f.z + 0.5 }, [4, 4.6, 5])) ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
