// The small lights' scenes' one helper (World 22): her first boat a little way off a light's front, afloat, its island before her.
// eslint-disable-next-line no-restricted-imports -- a type only, as ../scenes.ts takes the kit
import type { SceneKit } from '@/app/ready/scene';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { inThe } from '@/life/lights/fighting/day';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { lieOff } from '../scenes';

/** How far off she lies (columns), and how far round the light the mist is off (WRITTEN: her lamp has not been there). */
const OFF = 25, SEEN = 58;

export function before(kit: SceneKit, n: number, part: 'day' | 'dusk', share: number, lit: readonly number[] = []): SceneKit['look'] {
  lieOff(kit, { n, lit });
  const { st, state } = kit;
  inThe(state, part, share);
  const l = st.e.lighthouses().find((q) => q.n === n);
  if (!l) return kit.look;
  st.field.look(l.x, l.z, SEEN);
  st.e.addSeaLight({ id: 'small-lights', x: l.x, z: l.z, reach: SEEN });
  st.look();
  const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, []);
  const toward = Math.atan2(l.off.z - l.z, l.off.x - l.x);
  for (let r = OFF; r >= 6; r -= 0.5) for (let k = 0; k <= 8; k++) for (const s of k ? [1, -1] : [1]) {
    const a = toward + (s * k * Math.PI) / 16, x = l.x + 0.5 + r * Math.cos(a), z = l.z + 0.5 + r * Math.sin(a), heading = headingOf(l.x + 0.5 - x, l.z + 0.5 - z);
    if (!hullFits(solid, x, z, heading)) continue;
    state.voyage = { x, z, heading };
    return { x, z, zoom: 2.2, on: 'boat' };
  }
  return kit.look;
}
