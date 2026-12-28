// `?empire=new&ready=cathedral-fight` (Wonders 01; Fighting 25): the Drowned Cathedral. By day, at the helm of her cog on the open sea
// before it, alone: the look round shows the whole of it; its bell tolls as she comes near.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { atWonder } from '../colossus/colossus-fight.scene';
import cathedral, { type Choir } from './cathedral.rules';
import { BELL, MIDDLE } from './place';

export const atCathedral = (kit: SceneKit, off: { x: number; z: number }, laid: Parameters<Choir['lay']>[0] = {}, kinds: readonly string[] = ['cog']): SceneKit['look'] =>
  atWonder(kit, 'cathedral', MIDDLE, off, { x: BELL.x - MIDDLE.x, z: BELL.z - MIDDLE.z }, kinds, () => contentOf(kit.st.e, cathedral)?.lay(laid));
/** Never seen before: its look round shows the whole of it. */
export const unseen = (kit: SceneKit): void => {
  kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id).filter((id) => id !== 'cathedral');
};

export default defineScene({
  id: 'cathedral-fight',
  name: 'The Drowned Cathedral',
  sees: 'At the helm of her cog off the Drowned Cathedral, alone: the view swings round it, then back to her. A great bell hangs high on its spire, glowing. "Shoot the bell": sail nearer, aim up at it and fire. It swings and tolls, and ghost boats row at her. Shoot it again once it glows: the drowned choir rises under it, and their song draws her in. The third ring lights the cathedral. No need to sail in among its walls.',
  from: 'voyage',
  make(kit) {
    const look = atCathedral(kit, { x: 48, z: 0 });
    unseen(kit);
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
