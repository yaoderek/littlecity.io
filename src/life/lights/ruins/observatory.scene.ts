// The Observatory in ruins, to be mended (Home 35): `?empire=new&ready=ruin-observatory`.
import { defineScene, type SceneKit } from '@/app/ready/scene';
import type { SceneId } from '@/app/lights-ready';
import type { RuinWhat } from '@/world/big/ruins';

/** The view on a ruin of the plan, its mist cleared, a house or two of hers beside it, Blocks and gold in hand. */
export function atRuin(kit: SceneKit, what: RuinWhat): SceneKit['look'] {
  const { st } = kit, f = st.g.plan.finds.find((q) => q.what === what);
  if (!f) throw new Error(`no ruin '${what}' on this seed`);
  st.field.look(f.x, f.z, 24);
  // Two houses of hers beside it: their light is what lets her mend it.
  for (const [dx, dz] of [[-5, 0], [0, -5], [5, 0], [0, 5], [-4, -4], [4, -4]] as const) {
    const was = st.b.world;
    try {
      st.b.put('house', f.x + dx, f.z + dz);
      st.look();
      if (st.field.clear(f.x, f.z)) break;
    } catch {
      st.b.world = was;
    }
  }
  st.e.found(f.id);
  st.grant({ setGold: 300, setBlocks: 90 });
  st.look();
  return { x: f.x + 0.5, z: f.z + 0.5, zoom: 3 };
}

export default defineScene({
  id: 'ruin-observatory',
  name: 'A ruin worth mending: the Observatory',
  sees: 'The Observatory in ruins near home, 90 Blocks in hand. Click it: it goes up in two seconds, pays gold, and the map opens a long way round.',
  from: 'town' satisfies SceneId,
  make: (kit) => atRuin(kit, 'observatory'),
});
