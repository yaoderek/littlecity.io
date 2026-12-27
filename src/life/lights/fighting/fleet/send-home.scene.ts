// `?empire=new&ready=send-home` (Home 32.5, Sea 48): three cogs of hers lying far out, one of them hurt, nobody at a helm,
// the view over them. Point at one: "Send home" on the card by her.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { homeBerth } from '@/life/lights/sea/scenes';
import { farFrom } from '@/life/lights/sea/moor/leave-far.scene';
import { sightOf, sweep } from '@/empire/voyage/voyage';
import fleet from './fleet.rules';
import { astern } from './scenes';

/** Columns from home, and the hits the hurt one has taken. */
const FAR = 160, HURT = 3;

export default defineScene({
  id: 'send-home',
  name: 'Send home',
  sees: 'Three cogs of hers lie 160 columns from home, one of them hurt. Point at one and click "Send home"; or take a helm and press H. The map (M) and the Fleet list have it too, with "All home". They find their way round the land and moor by themselves.',
  from: 'fleet',
  make({ st, seed, look }) {
    const at = farFrom(st, seed, FAR, 150, 215), berth = homeBerth(st, seed);
    if (!at) return look;
    sweep(st.field, { x: berth.x, z: berth.z }, { x: at.x, z: at.z }, sightOf('cog'));
    st.look();
    const cogs = contentOf(st.e, fleet)!.ships().filter((s) => s.ship !== 'first');
    // WRITTEN: one has been in a fight; the Sky Village near by was met before (its film took the first key pressed).
    const s = st.e.snapshot() as unknown as { content: Record<string, Record<string, unknown>> };
    s.content.duel = { ...s.content.duel, hits: { [cogs[1]!.key]: HURT } };
    s.content.films = { seen: { 'wonder-sky-village': { x: at.x, z: at.z, heading: at.heading } } };
    st.e = st.fresh(s as unknown as Record<string, unknown>);
    const f = contentOf(st.e, fleet)!, spots = [at, ...astern(st, at.x, at.z, at.heading, 2, 4, 6)];
    cogs.forEach((c, i) => spots[i] && f.lay(c.ship, spots[i]!.x, spots[i]!.z, at.heading));
    return { x: at.x, z: at.z, zoom: 2.2 };
  },
});
