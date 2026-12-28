// `?empire=new&ready=treasure-old-save` (World 25): a save of before, the fourth map in hand by the old rule, far off past enemies.
import { defineScene } from '@/app/ready/scene';
import { helmScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';

export default defineScene({
  id: 'treasure-old-save',
  name: 'An older save with a treasure map in hand',
  sees: 'Her frigate at sea off the first town, the fourth map in hand from a save of before. Its X is laid anew just past what she has explored, one to three minutes off, no enemy between. The flag, the fireflies and the striped sails are still hers, and her one quarter of the great map.',
  from: 'launch',
  make(kit) {
    const { st } = kit, town = st.g.plan.towns[0];
    if (!town) return kit.look;
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    const had = ['colours', 'fireflies', 'stripes'], spot = (x: number, z: number): object => ({ x, z, land: true, lie: { x: x + 3, z }, by: [{ x: 412, z: 96 }, { x: 652, z: 150 }, { x: 856, z: 440 }] });
    s.content = { ...s.content, treasure: { found: [...had, 'parrot'], dug: had, up: 'parrot', leg: 1, spots: { parrot: spot(573, 557) }, lead: null, purse: null } };
    st.e = st.fresh(s);
    st.e.meet(town.id);
    return helmScene(kit, 'treasure', ['frigate'], town.berth, town, { hull: 1, guns: 1, sails: 1 }, 70)?.look ?? kit.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
