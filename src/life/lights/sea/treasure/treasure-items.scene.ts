// `?empire=new&ready=treasure-items` (Sea 45): what the maps gave her, on her ships, in a fight.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { layPatrol, patrolScene } from '../../fighting/foes/grey-navy/grey-patrol.scene';
import gifts from '../../fighting/wonder-gifts/wonder-gifts.rules';
import { MAPS } from './maps';

export default defineScene({
  id: 'treasure-items',
  name: 'What the treasure maps gave her, in a fight',
  sees: 'At the helm of her galleon with the golden cannon, two Grey Court frigates ahead: her second shot, and every tenth after it, is a golden ball that hits three times as hard. A frigate of hers has the parrot (it flies to each ship she hits and brings back gold), another the fishbowl, a cog the star kite. R takes the helm of the next ship: with the fishbowl, a shot that just misses her goes back to whoever fired it.',
  from: 'launch',
  make(kit) {
    const { st } = kit;
    const all = MAPS.map((m) => m.id);
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    s.content = { ...s.content, treasure: { found: all, dug: all, up: null, leg: 0, spots: {}, lead: null } };
    st.e = st.fresh(s);
    const r = patrolScene(kit, ['galleon', 'frigate', 'frigate', 'cog']);
    if (!r) return kit.look;
    const g = contentOf(st.e, gifts), ships = st.e.ships(), frigates = ships.filter((q) => q.kind === 'frigate');
    g?.fit('goldgun', ships.find((q) => q.kind === 'galleon')?.id ?? null, true);
    g?.fit('parrot', frigates[0]?.id ?? null, true);
    g?.fit('fishbowl', frigates[1]?.id ?? null, true);
    g?.fit('kite', ships.find((q) => q.kind === 'cog')?.id ?? null, true);
    // (Her next shot but one is the golden one.)
    const shot = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
    shot.content = { ...shot.content, gun: { ...(shot.content?.gun as object | undefined), shots: 8 } };
    st.e = st.fresh(shot);
    layPatrol(kit, r.her, [
      { kind: 'frigate', across: -5, along: 0 },
      { kind: 'frigate', across: 6, along: -3 },
    ], 26);
    return r.look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
