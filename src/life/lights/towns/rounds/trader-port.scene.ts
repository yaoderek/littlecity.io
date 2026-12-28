// `?empire=new&ready=trader-port` (Sea 54): a trader lying at a port she won, the Colossus's, with her at a helm close by.
import { defineScene } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { SLOTS } from '@/world/big/chart';
import { atWonder } from '../../fighting/wonder-fights/colossus/colossus-fight.scene';
import { writeLit } from '../../lighthouses/scenes';
import { mooringOf, type RoundsBag } from './rounds.rules';

const PORT = 'colossus';

export default defineScene({
  id: 'trader-port',
  name: 'A trader at a port she won',
  sees: 'At the helm of her cog off the Colossus, hers already. A trader lies at anchor just ahead, crates on her deck: the bell, “A trader lies at The Colossus”. Sail up beside her: “Trader”, and E opens her stall, goods for ships of these far waters; E again shuts it. On the world map (M) a small ship marks where she lies. She stays five minutes, then sets sail for another port of yours.',
  from: 'voyage',
  make(kit) {
    const { st } = kit, q = SLOTS.find((s) => s.id === PORT)!, size = st.g.plan.size, h = st.g.terrain.height;
    const wet = (x: number, z: number): boolean => x >= 0 && z >= 0 && x < size && z < size && h[x + z * size] === 0 && !st.b.world.blocks.has(key(x, 0, z));
    const at = mooringOf(wet, { id: PORT, x: q.x, z: q.z, half: Math.ceil(q.across / 2) });
    if (!at) return kit.look;
    // She lies out from the wonder, the player further out, her bow on the trader.
    const d = Math.hypot(at.x - q.x, at.z - q.z), ux = (at.x - q.x) / d, uz = (at.z - q.z) / d;
    const look = atWonder(kit, PORT, q, { x: at.x - q.x + ux * 24, z: at.z - q.z + uz * 24 }, { x: at.x - q.x, z: at.z - q.z }, ['cog'], () => {});
    // WRITTEN: the Colossus and Babel won, the first town joined, some gold, a find to sell, and a trader come in at the Colossus.
    writeLit(kit, st.e.lighthouses().filter((l) => l.id === `wonder-${PORT}`).map((l) => l.n));
    const s = st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown>; played?: number; towns?: Record<string, object> };
    const town = st.g.plan.towns?.[0]?.id;
    if (town) s.towns = { ...s.towns, [town]: { ...s.towns?.[town], met: true, standing: 60, joined: true } };
    const bag: RoundsBag = { rovers: [{ x: at.x, z: at.z, heading: 200, at: PORT, leaves: (s.played ?? 0) + 300, to: null }], calls: { [PORT]: { n: 1, last: 0 } } };
    s.content = { ...s.content, conquest: { won: [PORT, 'babel'] }, 'colossus-fight': { won: true, chains: { west: 1, east: 1, wrist: 1 } }, 'wonder-gifts': { given: [PORT] }, rounds: bag, shop: { ...(s.content?.shop as object | undefined), rare: ['cat', 'wheel'] } };
    st.e = st.fresh(s);
    st.grant({ setGold: 8000 });
    st.look();
    return look;
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
