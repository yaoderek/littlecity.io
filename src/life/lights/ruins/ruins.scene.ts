// All nine ruins side by side near home (Home 35): `?empire=new&ready=ruins`; ./ruins-mended.scene.ts, the same nine standing.
import { defineScene, type SceneKit } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import { inColumnBounds, keyX, keyZ } from '@/core/grid';
import { ruinsOf } from './ruins.rules';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** The nine moved together, three by three, on the levellest free ground of home; `done`: mended. */
export function allRuins(kit: SceneKit, done: boolean): SceneKit['look'] {
  const { st } = kit, h = st.g.terrain.height, home = st.g.plan.landing.fire, STEP = 8;
  const lv = (x: number, z: number): number => (inColumnBounds(x, z) ? (h[x + z * EMPIRE_SIZE] ?? 0) : 0);
  const built = [...st.b.world.blocks].filter(([, q]) => q.kind !== 'tree').map(([c]) => [keyX(c), keyZ(c)] as const).filter(([x, z]) => Math.hypot(x - home.x, z - home.z) < 90);
  let at = { x: home.x, z: home.z }, best = Infinity;
  for (let z = home.z - 60; z <= home.z + 60; z += 2) for (let x = home.x - 60; x <= home.x + 60; x += 2) {
    let lo = 99, hi = 0, uneven = 0;
    for (let b = -11; b <= 11; b += 2) for (let a = -11; a <= 11; a += 2) {
      const q = lv(x + a, z + b);
      [lo, hi] = [Math.min(lo, q), Math.max(hi, q)];
      uneven += q !== lv(x, z) ? 1 : 0;
    }
    if (lo === 0 || (hi - lo) * 10 + uneven >= best) continue;
    const s = built.filter(([p, q]) => Math.max(Math.abs(p - x), Math.abs(q - z)) < 12).length * 60 + (hi - lo) * 10 + uneven + Math.hypot(x - home.x, z - home.z) * 0.1;
    if (s < best) [best, at] = [s, { x, z }];
  }
  const finds = st.g.plan.finds.filter((f) => f.what);
  finds.forEach((f, i) => {
    f.x = at.x + ((i % 3) - 1) * STEP;
    f.z = at.z + (Math.floor(i / 3) - 1) * STEP;
    f.face = Math.PI / 4;
  });
  st.e.setFinds(st.g.plan.finds);
  // The wild trees there are taken up, as they are where a ruin is laid.
  const blocks = new Map(st.b.world.blocks);
  for (const [c, q] of blocks) if (q.kind === 'tree' && Math.max(Math.abs(keyX(c) - at.x), Math.abs(keyZ(c) - at.z)) < 13) blocks.delete(c);
  st.b.world = { ...st.b.world, blocks };
  st.field.look(at.x, at.z, 40);
  for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4], [-13, 0], [13, 0], [0, 13], [0, -13]] as const) {
    const was = st.b.world;
    try {
      st.b.put('house', at.x + dx, at.z + dz);
    } catch {
      st.b.world = was;
    }
  }
  st.look();
  for (const f of finds) st.e.found(f.id);
  st.grant({ setGold: 300, setBlocks: 600 });
  if (done) for (const f of finds) ruinsOf(st.e)?.mend(f.id, true);
  st.look();
  return { x: at.x + 0.5, z: at.z + 0.5, zoom: 1.35 };
}

export default defineScene({
  id: 'ruins',
  name: 'All nine ruins side by side',
  sees: 'The nine ruins worth mending, three by three near home, 600 Blocks in hand. Click each: it goes up in two seconds.',
  from: 'town' satisfies SceneId,
  make: (kit) => allRuins(kit, false),
});
