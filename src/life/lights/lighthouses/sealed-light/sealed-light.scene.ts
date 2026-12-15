// The Sealed Light's prepared scenes (order Lighthouses 09). WRITTEN into the save the scene starts from: nothing
// here is bought, dropped or paid for.
//
// `?empire=new&ready=sealed-light`: chapter 6 (from the fleet's scene), 1 to 8 lit, gold for the Big One and the
// price both (GOLD), and her at the helm lying off number 9, her three cogs astern (the helm is the first boat's:
// a cog's is not taken from the sea yet): the Grey Court's tower capped in stone, its
// card and its tag naming the Big One and its price. Open the Tools drawer, tap the Big One (it is bought) and
// drop it by the tower: the cap breaks, and the Relight is offered.
// `?empire=new&ready=sealed-light-broken`: the same with the cap already broken: "Relight The Sealed Light · 4,000 gold".
// `?empire=new&ready=sealed-light-won`: broken and relit (by the rules, so its gift is given): the Monument piece
// is hers.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { CHAIN } from '@/empire/lights/lighthouses/tuning';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import fleet from '../../fighting/fleet/fleet.rules';
import { abreast } from '../../fighting/fleet/scenes';
import { lieOff } from '../firstlight/firstlight.scene';
import { N } from './sealed-light.rules';

/** Her gold: the price, and the Big One (1,000) with some over. */
export const GOLD = (CHAIN.gold[N - 1] ?? 4000) + 1200;
/** How far astern of her her cogs lie. */
const ASTERN = 5;

type Phase = 'sealed' | 'broken' | 'won';
type Look = SceneKit['look'];

/** The save for `phase`: lying off number 9 at the first boat's helm, her cogs astern, broken and relit as asked. */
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
  // Her three cogs by her, a little astern (the helm is the first boat's: the helm job takes her, `takeHelm(true)`).
  const f = contentOf(st.e, fleet);
  if (f) {
    const [dx, dz] = directionOf(at.heading);
    const cogs = f.ships().filter((s) => s.kind === 'cog');
    const spots = abreast(st, at.x - dx * ASTERN, at.z - dz * ASTERN, at.heading, cogs.length, 3.5);
    cogs.forEach((c, i) => spots[i] && f.lay(c.ship, spots[i]!.x, spots[i]!.z, at.heading));
    f.drop();
  }
  if (phase === 'won') st.e.relight(me.id);
  st.look();
  return look;
}

export default defineScene({
  id: 'sealed-light',
  name: 'The Sealed Light',
  sees: 'Chapter 6, 1 to 8 lit, 5,200 gold, at the helm lying off the Sealed Light (number 9), her three cogs astern: the Grey Court\'s pale round tower, its lantern capped in a stone dome, its door walled up, a grey pennant. Its card and tag: "Capped in stone: only a power from above breaks it. The Big One · 1,000 gold", no Relight. Drop the Big One by it from the Tools drawer: the cap breaks and "Relight The Sealed Light · 4,000 gold" is offered.',
  from: 'fleet',
  make: (kit) => setUp(kit, 'sealed'),
  up: (lc) => void lc.sea?.takeHelm(),
});
