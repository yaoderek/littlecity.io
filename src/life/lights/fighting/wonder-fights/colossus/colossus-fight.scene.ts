// `?empire=new&ready=colossus-fight` (Fighting 25): the Colossus's fight. By day, at the helm of her cog off the mouth of its
// harbour, her bow on it, two more cogs of hers astern: the look round shows the whole of it, asleep; it wakes as she comes near.
//
// `atColossus` is every scene's of it (./colossus-won.scene.ts, ./colossus-under.scene.ts).
// WRITTEN: her three cogs; the chains as `chains` says; the kraken's once-ever line behind her.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { helmScene } from '../../foes/grey-navy/grey-patrol.scene';
import { homePier } from '../../fleet/scenes';
import { CLEARED } from '../../../wonders/world-tree.scene';
import colossus, { type Colossus } from './colossus.rules';
import { PLACE } from './place';

export function atColossus(kit: SceneKit, off: { x: number; z: number }, to: { x: number; z: number } = { x: 0, z: 0 }, chains: Parameters<Colossus['lay']>[0] = {}, kinds: readonly string[] = ['cog', 'cog', 'cog']): SceneKit['look'] {
  return atWonder(kit, 'colossus', PLACE.middle, off, to, kinds, () => contentOf(kit.st.e, colossus)?.lay(chains));
}

/** Her ships off a wonder with a fight, `off` from its middle `M`, her bow on `to`; `then` lays its fight as it is wanted. */
export function atWonder(kit: SceneKit, id: string, M: Readonly<{ x: number; z: number }>, off: { x: number; z: number }, to: { x: number; z: number }, kinds: readonly string[], then: () => void): SceneKit['look'] {
  const { st, seed } = kit;
  const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true } };
  st.e = st.fresh(s);
  st.look();
  homePier(st, seed);
  const r = helmScene(kit, id, kinds, { x: M.x + off.x, z: M.z + off.z }, { x: M.x + to.x, z: M.z + to.z }, { hull: 0, guns: 0, sails: 0 });
  // The mist cleared round the wonder, its water lit; what she saw on her way.
  st.field.look(Math.floor(M.x), Math.floor(M.z), CLEARED);
  st.e.addSeaLight({ id: `wonder:${id}`, x: M.x, z: M.z, reach: CLEARED });
  st.look();
  kit.state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
  then();
  return r?.look ?? kit.look;
}

export default defineScene({
  id: 'colossus-fight',
  name: 'The Colossus',
  sees: 'At the helm of her cog off the harbour the Colossus stands over, two cogs astern: the view swings round the whole of it, asleep in its chains, then back to her. Sail in. "The Colossus wakes!": it lifts its head, its eyes burn, and it swings a great iron ball on its chain. A lane or a round is drawn on the water before each blow: sail out of it, then fire at the ball while it lies in the sea. It stamps: turn her bow to the wave. A chain runs from the front of each ankle out over its headland to an iron post in the open water: fire at those too. In between its feet or in its harbour there is no hiding: a foot, its hand between its legs, stones and waves come at once. Each chain broken it is worse: slams in threes, its hand reaching down for her ship, stones torn off the headland, and at the last a roar. Three chains broken, it is free.',
  from: 'voyage',
  make(kit) {
    const look = atColossus(kit, { x: 2, z: -44 });
    // (Never seen before: its look round shows the whole of it, asleep.)
    kit.state.seaWondersSeen = (kit.st.g.plan.wonders ?? []).map((w) => w.id).filter((id) => id !== 'colossus');
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
