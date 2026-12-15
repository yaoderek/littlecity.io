// The Sealed Light's prepared scenes (order Lighthouses 09). WRITTEN into the save the scene starts from: nothing
// here is bought, dropped or paid for.
//
// `?empire=new&ready=sealed-light`: chapter 6 (from the fleet's scene), 1 to 8 lit, gold for the Big One and the
// price both (GOLD), and her at the helm of a cog lying off number 9: the Grey Court's tower capped in stone, its
// card and its tag naming the Big One and its price. Open the Tools drawer, tap the Big One (it is bought) and
// drop it by the tower: the cap breaks, and the Relight is offered.
// `?empire=new&ready=sealed-light-broken`: the same with the cap already broken: "Relight The Sealed Light · 4,000 gold".
// `?empire=new&ready=sealed-light-won`: broken and relit (by the rules, so its gift is given): the Monument piece
// is hers.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import fleet from '../../fighting/fleet/fleet.rules';
import { homePier } from '../../fighting/fleet/scenes';
import { lieOff } from '../firstlight/firstlight.scene';
import { N } from './sealed-light.rules';

/** Her gold: the price, and the Big One (1,000) with some over. */
export const GOLD = (CHAIN.gold[N - 1] ?? 4000) + 1200;

type Phase = 'sealed' | 'broken' | 'won';
type Look = SceneKit['look'];

/** The save for `phase`: lying off number 9 at a cog's helm (the first boat at home), broken and relit as asked. */
export function setUp(kit: SceneKit, phase: Phase): Look {
  const look = lieOff(kit, { n: N, gold: GOLD, lit: [1, 2, 3, 4, 5, 6, 7, 8] });
  const { st, state } = kit;
  const me = st.e.lighthouses().find((l) => l.n === N);
  const at = state.voyage as { x: number; z: number; heading: number } | undefined;
  if (!me || !at) return look;
  if (phase !== 'sealed') {
    const snap = st.e.snapshot() as { content: Record<string, unknown> };
    snap.content['sealed-light'] = { broken: true };
    st.e = st.fresh(snap as unknown as Record<string, unknown>);
  }
  // Her at a cog's helm where the boat would lie; the first boat at home's pier.
  const pier = homePier(st, kit.seed);
  const f = contentOf(st.e, fleet);
  const cog = f?.ships().find((s) => s.kind === 'cog');
  if (f && cog && typeof cog.ship === 'number') {
    f.lay(cog.ship, at.x, at.z, at.heading);
    state.voyage = { x: pier.x, z: pier.z, heading: 0, craft: cog.ship, ships: { [cog.ship]: { x: at.x, z: at.z, heading: at.heading } } };
  }
  if (phase === 'won') st.e.relight(me.id);
  st.look();
  return look;
}

export default defineScene({
  id: 'sealed-light',
  name: 'The Sealed Light',
  sees: 'Chapter 6, 1 to 8 lit, 5,200 gold, at the helm of a cog lying off the Sealed Light (number 9): the Grey Court\'s pale round tower, its lantern capped in a stone dome, its door walled up, a grey pennant. Its card and tag: "Capped in stone: only a power from above breaks it. The Big One · 1,000 gold", no Relight. Drop the Big One by it from the Tools drawer: the cap breaks and "Relight The Sealed Light · 4,000 gold" is offered.',
  from: 'fleet',
  make: (kit) => setUp(kit, 'sealed'),
  up: (lc) => void lc.sea?.takeHelm(),
});
