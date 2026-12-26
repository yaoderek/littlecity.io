// `?empire=new&ready=big-field` (Home 39): a small wheat field and a big one side by side, each by a windmill, and Blocks to grow
// either: a field pays by its squares.
import { columnIndex, key } from '@/core/grid';
import { defineScene } from '@/app/ready/scene';
import { PAST_ORCHARD } from '@/app/ready/start/quiet-start.scene';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** The two fields and their mills on `w` by `d` of open ground: the big one eight by six, the small one two by two. */
const W = 14, D = 9;

export default defineScene({
  id: 'big-field',
  name: 'A big field and a small one',
  sees: 'Two wheat fields: one of 4 squares, one of 48, and the big one pays twelve times as much. The Garden is on the build bar under Nature: hold it beside the big field and it says what more it would pay and cost; scroll or [ ] for a bigger patch.',
  from: 'shipyard-town',
  make({ st, state }) {
    const h = st.g.terrain.height, { x: fx, z: fz } = st.fire, w = () => st.b.world;
    const open = (x: number, z: number): boolean => {
      const y = h[columnIndex(x, z)]!;
      if (y <= 0) return false;
      for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
        if (h[columnIndex(x + i, z + j)] !== y || !st.field.clear(x + i, z + j)) return false;
        const c = key(x + i, y, z + j), b = w().blocks.get(c);
        if ((b && b.kind !== 'tree') || w().floors.has(c)) return false;
      }
      return true;
    };
    let at: { x: number; z: number } | null = null, best = Infinity;
    for (let z = Math.max(1, fz - 40); z < Math.min(EMPIRE_SIZE - D - 1, fz + 40); z++) for (let x = Math.max(1, fx - 40); x < Math.min(EMPIRE_SIZE - W - 1, fx + 40); x++) {
      const d = Math.hypot(x + W / 2 - fx, z + D / 2 - fz);
      if (d < best && open(Math.floor(x), Math.floor(z))) [at, best] = [{ x: Math.floor(x), z: Math.floor(z) }, d];
    }
    if (!at) throw new Error('no open ground for two fields');
    const { x, z } = at, y = h[columnIndex(x, z)]!;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) if (w().blocks.has(key(x + i, y, z + j))) st.b.edit({ type: 'eraseBlock', cell: key(x + i, y, z + j) });
    st.grant({ setGold: 5000, setBlocks: 200 });
    // Small, on the left; big, with room to grow it.
    for (const [mx, mz] of [[x + 1, z + 2], [x + 5, z + 1]] as const) {
      st.e.buySpecial('windmill');
      st.b.block('windmill', mx, y, mz);
      st.look();
    }
    st.b.garden(x + 1, z + 3, x + 2, z + 4);
    st.b.garden(x + 5, z + 2, x + 12, z + 7);
    st.look();
    st.tick(1);
    st.grant({ setGold: 600, setBlocks: 40 });
    st.look();
    state.guide = { v: 1, taught: [...PAST_ORCHARD], off: false };
    return { x: x + 7, z: z + 4.5, zoom: 2.4 };
  },
});
