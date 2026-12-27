// The Northern Highlands' scene (World 10): `?empire=new&ready=highlands`. Her ship at the helm in the Crag Sound,
// the strait where the Hanging Crags' range meets Babel's Reach, her bow north up the sound: mountains rising
// out of the cold dark water on both hands.
//
// `helmIn` is every land scene's (./grey-court.scene.ts, ./warm-banks.scene.ts, ./stacks.scene.ts): her ship at the
// helm in one of the chart's waters, the mist cleared round her as if she had sailed there and the water lit (a sea
// light of the Sea rules' own, as a wonder's scene has: ../wonders/world-tree.scene.ts `offWonder`), her bow toward
// what is to be seen, every wonder's first look round already had (src/life/lights/sea/start.ts `firstVisit`: else one
// near would turn the helm's eye to it). Nothing is paid or fought for.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';

/** Open water round her (columns) where there is any. */
const OPEN = 6;
/** Columns of mist cleared round her. */
export const LANDS_CLEARED = 110;

/**
 * Her ship in open water as near (x, z) as a hull fits (with no land within OPEN, where there is such water), her bow toward (tx, tz); the mist cleared and the water lit
 * round her. Null: no water within reach.
 */
export function helmIn(kit: SceneKit, id: string, x: number, z: number, tx: number, tz: number, cleared = LANDS_CLEARED): { x: number; z: number; zoom: number; on: 'boat' } | null {
  const { st, state } = kit;
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const h = st.g.terrain.height;
  /** No land within OPEN columns: open water, not a pocket by a bank. */
  const open = (px: number, pz: number): boolean => {
    for (let dz = -OPEN; dz <= OPEN; dz++)
      for (let dx = -OPEN; dx <= OPEN; dx++) if (h[Math.floor(px) + dx + (Math.floor(pz) + dz) * EMPIRE_SIZE]) return false;
    return true;
  };
  for (let pass = 0; pass < 2; pass++)
    for (let r = 0; r <= 30; r += 2) {
      const n = r ? Math.ceil((r * Math.PI) / 2) : 1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const px = x + r * Math.cos(a),
          pz = z + r * Math.sin(a);
        const heading = headingOf(tx - px, tz - pz);
        if (!hullFits(solid, px, pz, heading) || (pass === 0 && !open(px, pz))) continue;
        st.field.look(Math.floor(px), Math.floor(pz), cleared);
        st.e.addSeaLight({ id: `lands:${id}`, x: Math.floor(px), z: Math.floor(pz), reach: cleared });
        st.look();
        state.voyage = { x: px, z: pz, heading };
        // (Her bow stays on the land: no wonder near takes the helm's eye for its first look round.)
        state.seaWondersSeen = (st.g.plan.wonders ?? []).map((w) => w.id);
        return { x: px, z: pz, zoom: 2.4, on: 'boat' };
      }
    }
  return null;
}

export default defineScene({
  id: 'highlands',
  name: 'The Northern Highlands',
  sees: 'Her ship at the helm in the Crag Sound, by day: the Hanging Crags and Babel Reach rising out of cold dark water either side, rock and pale tops above wooded slopes, the strait shoaling pale ahead.',
  from: 'voyage',
  make: (kit) => helmIn(kit, 'highlands', 768, 138, 774, 60) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
