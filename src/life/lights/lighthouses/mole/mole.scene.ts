// The Mole Light's prepared scene: `?empire=new&ready=mole`. Chapter 4 (from the trader's scene), numbers 1 to 4
// lit, 2,000 gold, the first boat lying off the Mole Light (number 5, `lieOff`); the town met, hailed and
// friendly. "Relight The Mole Light · 1,500 gold": lit, and she joins. WRITTEN into the save the scene starts
// from, never paid for.

import { defineScene } from '@/app/ready/scene';
import { lieOff } from '../firstlight/firstlight.scene';
import { metTown } from '@/life/lights/towns/join.scene';
import { moleTownOf, N } from './mole.rules';

export default defineScene({
  id: 'mole',
  name: 'The Mole Light',
  sees: 'The first boat lying off the Mole Light (number 5) with 2,000 gold, 1 to 4 lit; the Mole town is met and friendly. Relight the Mole Light: she joins, your Flag’s colours on her pole.',
  from: 'trader',
  make(kit) {
    const look = lieOff(kit, { n: N, gold: 2000, lit: [1, 2, 3, 4] });
    const { st } = kit;
    const place = st.e.lighthouses().find((l) => l.n === N) ?? null;
    const town = moleTownOf(place, st.g.plan.towns ?? []);
    if (!town) return look;
    const snap = st.e.snapshot() as { gold: number; towns: Record<string, { met: boolean; standing: number }>; content: Record<string, unknown> };
    metTown(snap, town.id, 60);
    st.e = st.fresh(snap as unknown as Record<string, unknown>);
    st.look();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
