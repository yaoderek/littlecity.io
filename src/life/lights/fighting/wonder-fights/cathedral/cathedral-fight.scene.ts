// `?empire=new&ready=cathedral-fight` (Fighting 25): the Drowned Cathedral's fight. By day, at the helm of her cog off the pillars that fell,
// two more cogs astern: the look round shows the whole of it; its bells toll as she comes near.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { atWonder } from '../colossus/colossus-fight.scene';
import cathedral, { type Choir } from './cathedral.rules';
import { DOOR, MIDDLE } from './place';

export const atCathedral = (kit: SceneKit, off: { x: number; z: number }, laid: Parameters<Choir['lay']>[0] = {}, kinds: readonly string[] = ['cog', 'cog', 'cog']): SceneKit['look'] =>
  atWonder(kit, 'cathedral', MIDDLE, off, { x: DOOR.x - 16 - MIDDLE.x, z: DOOR.z - MIDDLE.z }, kinds, () => contentOf(kit.st.e, cathedral)?.lay(laid));

export default defineScene({
  id: 'cathedral-fight',
  name: 'The Drowned Cathedral',
  sees: 'At the helm of her cog off the Drowned Cathedral, two cogs astern: the view swings round it, then back to her. Its bells toll and fog gathers. Sail in where the pillars fell, past the spire: the near wall goes, so you see into the nave. The light comes down on one bell after another: sail up close to them in that order. Ghost boats row in at the windows: shoot them or steer clear. Then the drowned choir rises before the west front: their song draws you to them, so sail away from it and fire back. Three verses, longer each time.',
  from: 'voyage',
  make(kit) {
    const look = atCathedral(kit, { x: 48, z: 0 });
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id).filter((id) => id !== 'cathedral');
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
