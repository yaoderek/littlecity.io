// `?empire=new&ready=late-empire` (Home 43): everything won and a big town at home: streets of houses with one of every building
// that earns, every town and port joined, the forts, outposts and wonders hers. What building costs late in the game is measured
// here (tools/slow-frames.mjs `build:`), and that a conquered place is built on as home is.
//   &at-place=<id>   opens over that place (a town, fort, outpost or wonder) instead of home
//   &keep=1          is saved as a played game is, under an id of its own (src/app/lights.ts)
import { litLights, reachOut, tellSea, tillDay } from '@/app/ready/harbour-town';
import { defineScene } from '@/app/ready/scene';
import { setDown } from '@/app/ready/works-lots';
import { columnIndex, inColumnBounds, key } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import places from '@/empire/lights/places/places.rules';

export default defineScene({
  id: 'late-empire',
  name: 'Late in the game: everything won, a big town',
  sees: 'A big town at home with roads and every building that earns; every town, fort, outpost and wonder is yours. Build anywhere, also in the places you won.',
  from: 'shipyard-town',
  make({ st }) {
    tillDay(st);
    while (st.feedFire());
    const s = st.e.snapshot() as unknown as { nations: Record<string, unknown>; content: Record<string, unknown> };
    for (const n of st.g.plan.nations ?? []) s.nations[n.id] = { ...((s.nations[n.id] as object | undefined) ?? {}), noticed: true, beaten: true };
    const guarded = (contentOf(st.e, places)?.all() ?? []).filter((p) => p.kind === 'outpost');
    s.content.places = { ...((s.content.places as object | undefined) ?? {}), taken: guarded.map((p) => p.id), done: guarded.map((p) => p.id) };
    st.e = st.fresh(s);
    reachOut(st, 99, 0);
    litLights(st, st.e.lighthouses().filter((l) => l.kind !== 'great').map((l) => l.id));
    // Lighthouses of her own first: they carry the town out over the island.
    const h = st.g.terrain.height, { x: fx, z: fz } = { x: Math.floor(st.fire.x), z: Math.floor(st.fire.z) };
    const free = (x: number, z: number): number => {
      if (!inColumnBounds(x, z) || !st.field.clear(x, z)) return 0;
      const y = h[columnIndex(x, z)]!, b = st.b.world.blocks.get(key(x, y, z));
      return y > 0 && (!b || b.kind === 'tree') && !st.b.world.floors.has(key(x, y, z)) && Math.hypot(x - fx, z - fz) > 4 ? y : 0;
    };
    const put = (kind: 'house' | 'path', x: number, z: number, tall = 1): void => {
      const y = free(x, z);
      if (!y) return;
      if (st.b.world.blocks.has(key(x, y, z))) st.b.edit({ type: 'eraseBlock', cell: key(x, y, z) });
      if (kind === 'path') st.b.path([x, z], [x, z]);
      else for (let i = 0; i < tall; i++) st.b.block('house', x, y + i, z);
    };
    for (const kind of ['countinghouse', 'exchange', 'glassworks', 'mint', 'greatmarket', 'fishmarket'] as const) setDown(st, kind, st.fire);
    // Streets every fourth row, a cross street every twelfth column, houses along them: laid ring by ring as their light goes out.
    for (let r = 12; r <= 20; r += 4) {
      for (let z = fz - r; z <= fz + r; z++)
        for (let x = fx - r; x <= fx + r; x++) {
          const row = (z - fz + 400) % 4, col = (x - fx + 480) % 12;
          if (row === 0 || col === 0) put('path', x, z);
          else if ((row === 1 || row === 3) && (x + 400) % 3 === 0) put('house', x, z, 1 + ((x * 7 + z * 3) & 1));
        }
      st.look();
    }
    st.grant({ setGold: 200000, setBlocks: 2000 });
    tellSea(st);
    const want = new URLSearchParams(globalThis.location?.search ?? '').get('at-place');
    const all = [...(st.g.plan.towns ?? []), ...(st.g.plan.nations ?? []), ...(st.g.plan.wonders ?? []), ...guarded];
    const at = all.find((p) => p.id === want) ?? st.fire;
    return { x: at.x, z: at.z, zoom: want ? 1.4 : 1.6 };
  },
});
