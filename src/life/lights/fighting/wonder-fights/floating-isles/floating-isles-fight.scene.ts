// `?empire=new&ready=floating-isles-fight` (Fighting 25): the Floating Isles' fight. By day, at the helm of her cog off the isles, two
// more cogs astern: the look round shows all of them; their gliders go up as she comes near.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { atWonder } from '../colossus/colossus-fight.scene';
import isles from './floating-isles.rules';
import { MIDDLE } from './place';

export const atIsles = (kit: SceneKit, off: { x: number; z: number }, to: { x: number; z: number }, chains: Readonly<Record<number, number>> = {}, kinds: readonly string[] = ['cog', 'cog', 'cog']): SceneKit['look'] =>
  atWonder(kit, 'floating-isles', MIDDLE, off, to, kinds, () => contentOf(kit.st.e, isles)?.lay(chains));

export default defineScene({
  id: 'floating-isles-fight',
  name: 'The Floating Isles',
  sees: 'At the helm of her cog off the Floating Isles, two cogs astern: the view swings round them all, then back to her. Sail in: their gliders come. Rounds are drawn on the water where bombs will fall, in a row or in a ring with a gap: sail out. Then they fly low round her: shoot them down. Fire at a chain where it meets the sea: it breaks, the isle comes down with its village, and a tall wave runs out: turn her bow to it. Three isles down, the rest give in, and they all rise again.',
  from: 'voyage',
  make(kit) {
    const look = atIsles(kit, { x: -15, z: -50 }, { x: -15, z: -14 });
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id).filter((id) => id !== 'floating-isles');
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
