// The wrecks' scenes' shared making (Sea 50): her first boat `off` columns short of a wreck, her bow to pass it close by. Owner: Sea.

// (The scenes' helper, as ../treasure/scenes.ts is: a type of the throwaway empire's kit.)
// eslint-disable-next-line no-restricted-imports
import type { SceneKit } from '@/app/ready/scene';
import { key } from '@/core/grid';
import { contentOf } from '@/empire/lights/shared/content';
import { clearAhead, directionOf, headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { areasOf } from '@/world/big/areas';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import areaRules from '../areas/areas.rules';

/** Lays her there, the water round it lit and the mist off it, and gives the scene's look; null: no way past it. `beside`: columns off its middle as she passes. */
export function shortOf({ st, state }: SceneKit, at: { x: number; z: number }, beside: readonly number[], offs: readonly number[] = [34, 28, 22]): { x: number; z: number; zoom: number; on: 'boat' } | null {
  st.field.look(Math.floor(at.x), Math.floor(at.z), 60);
  st.e.addSeaLight({ id: 'wreck-scene', x: Math.floor(at.x), z: Math.floor(at.z), reach: 60 });
  // (Its area found already: no name stands over the wreck.)
  const areas = contentOf(st.e, areaRules), map = areasOf(st.g.plan), fire = st.g.plan.landing.fire, cell = key(fire.x, 0, fire.z);
  areas?.begin(map, () => false, cell);
  for (const d of [0, 34, -34]) for (const e of [0, 34, -34]) areas?.discover(map.at(at.x + d, at.z + e), cell);
  st.look();
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, [], st.g.plan.finds.filter((f) => f.kind === 'wreck'));
  for (const off of offs)
    for (const b of beside)
      for (let k = 0; k < 48; k++) {
        const h = (k * 97.5) % 360, [fx, fz] = directionOf(h);
        for (const s of [1, -1]) {
          const x = at.x - fx * off - fz * b * s, z = at.z - fz * off + fx * b * s, heading = headingOf(fx, fz);
          if (!hullFits(solid, x, z, heading) || clearAhead(solid, x, z, heading, off + 16) < off + 16) continue;
          areas?.discover(map.at(x, z), cell);
          state.voyage = { x, z, heading };
          return { x, z, zoom: 2.4, on: 'boat' };
        }
      }
  return null;
}
