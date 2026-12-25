// The World Tree's prepared scene (World 01): `?empire=new&ready=world-tree` (and `&at=dusk`). Chapter 3 (from
// the voyage's scene), her ship lying off the World Tree in the middle sea, on the side toward home, her bow to
// it, the helm taken. `offWonder` is every wonder's scene's (./cathedral.scene.ts too): WRITTEN into the save
// the scene starts from, where she lies, the mist cleared round the wonder (as if she had sailed there) and its
// water lit (a sea light of the Sea rules' own, `addSeaLight`: the middle sea has no light of the chain's yet,
// and her lamp would founder her there). Nothing is paid or fought for. `&at=dusk` is the shell's
// (src/app/lights-ready.ts).

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Columns of mist cleared round a wonder's middle. */
export const CLEARED = 76;

/**
 * Her ship `off` columns from the wonder `id`'s middle, on the side toward home's fire (turned by `turn` degrees
 * if asked), in open water, her bow to the wonder; the mist cleared round it. The look: on her. Null: no wonder
 * standing, or no water to lie in.
 */
export function offWonder(kit: SceneKit, id: string, off: number, turn = 0): { x: number; z: number; zoom: number; on: 'boat' } | null {
  const { st, state } = kit;
  const w = (st.g.plan.wonders ?? []).find((v) => v.id === id && v.built);
  if (!w) return null;
  st.field.look(w.x, w.z, CLEARED);
  // (Its glow lies on the water at its foot, as a light's does: the Great Lighthouse has a drawn tower in its middle.)
  const foot = id === 'great-lighthouse' ? st.e.lighthouses().find((l) => l.step === 'great') : undefined;
  st.e.addSeaLight({ id: `wonder:${id}`, x: foot?.x ?? w.x, z: foot?.z ?? w.z, reach: CLEARED });
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const fire = st.g.plan.landing.fire;
  const toward = Math.atan2(fire.z - w.z, fire.x - w.x) + (turn * Math.PI) / 180;
  for (let k = 0; k <= 12; k++) {
    for (const s of k === 0 ? [1] : [1, -1]) {
      const a = toward + s * k * (Math.PI / 24);
      for (const r of [off, off + 3, off + 6, off - 3]) {
        const x = w.x + r * Math.cos(a), z = w.z + r * Math.sin(a);
        const heading = headingOf(w.x - x, w.z - z);
        if (!hullFits(solid, x, z, heading)) continue;
        st.field.look(Math.floor(x), Math.floor(z));
        st.look();
        state.voyage = { x, z, heading };
        return { x, z, zoom: 2.4, on: 'boat' };
      }
    }
  }
  return null;
}

export default defineScene({
  id: 'world-tree',
  name: 'The World Tree',
  sees: 'Her ship off the World Tree in the middle sea, at the helm, by day: a trunk out of a root-island, boughs and hanging gardens with a village in them, and over them a crown thirty squares across, its lighthouse at the top.',
  from: 'voyage',
  make: (kit) => offWonder(kit, 'world-tree', 64) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
