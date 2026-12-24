// `?empire=new&ready=yard-any-shape` (Home 30): a shipyard grown in a shape of her own. A slip of four Docks and a small house,
// then a broad head of Docks at its end and more down one side, by real edits: level 3, four Docks short of level 4.
import { defineScene } from '@/app/ready/scene';
import { buildTier, openYardCard, siteLook } from './tiers';

export default defineScene({
  id: 'yard-any-shape',
  name: 'A shipyard in a shape of her own',
  sees: 'A shipyard with a broad head and a wide side, level 3. Hold a Dock anywhere against it: it says how many more make level 4. Lay four, wherever you like, and it is.',
  from: 'voyage',
  make({ st, look }) {
    const s = buildTier(st, 2);
    if (!s) return look;
    // Counted across on the side its quay would go: past the second column, or past the first.
    const k = (n: number): number => (s.side > 0 ? n : 1 - n);
    for (const [i, n] of [[2, 0], [2, 1], [3, 0], [3, 1], [3, 2], [2, 2], [3, 3], [2, 3], [1, 2], [0, 2], [1, 3], [0, 3]] as const) st.b.block('dock', s.x + s.dx * i + s.ax * k(n), 0, s.z + s.dz * i + s.az * k(n));
    st.look();
    // WRITTEN: Blocks and gold for the next levels and a ship.
    st.grant({ setGold: 5000, setBlocks: 60 });
    return { ...siteLook(s), zoom: 3.6 };
  },
  up: openYardCard,
});
