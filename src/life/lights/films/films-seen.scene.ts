// `?empire=new&ready=films-seen` (Slice 06): the town, with every film seen: the Almanac shows each again. Owner: Slice.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf, headingOf } from '@/empire/voyage/sailing';
import { columnIndex } from '@/core/grid';
import { pierOf } from '@/app/lights-ready';
import { slotBox, slotOf } from '@/world/big/chart';
import { armedAtSea } from '../fighting/kraken/kraken.scene';
import rules from './films.rules';
import { FILM_LIST } from './index';

/** Off the Iron City, where its squadron was met (../fighting/iron-city/iron-fleet.scene.ts). */
const IRON = { x: 754.5, z: 392.7, heading: 25 } as const;

/** Off her pier, where an attack on the town lies: the way with the most open water before it (degrees, as a heading). */
function offPier(height: ArrayLike<number>, pier: { x: number; z: number }): { x: number; z: number; heading: number } {
  let best = { x: pier.x, z: pier.z, heading: 0 }, far = -1;
  for (let h = 0; h < 360; h += 10) {
    const [fx, fz] = directionOf(h);
    const wet = (d: number): boolean => [-2, 0, 2].every((a) => (height[columnIndex(Math.floor(pier.x + fx * d - fz * a), Math.floor(pier.z + fz * d + fx * a))] ?? 1) <= 0);
    let shore = 0;
    while (shore < 16 && !wet(shore)) shore++;
    let d = shore;
    while (d < 60 && wet(d)) d++;
    if (d - shore > far) [best, far] = [{ x: pier.x + fx * (shore + 11), z: pier.z + fz * (shore + 11), heading: h }, d - shore];
  }
  return best;
}

export default defineScene({
  id: 'films-seen',
  name: 'Films: every one seen, in the Almanac',
  sees: 'The town, by day. Open the Almanac on the right: "Seen at sea" lists every film. A name tapped plays its film again where it happened, with the ship she had then; after it, the town as it was, the Almanac still open.',
  from: 'launch',
  make(kit) {
    const { st, look } = kit, lay = kit.state.voyage, at = armedAtSea(kit), films = contentOf(st.e, rules);
    kit.state.voyage = lay; // (Her boat stays home: only the place is wanted.)
    if (!films) return look;
    const clear = (x: number, z: number, r: number, id: string): void => {
      st.field.look(x, z, r);
      st.e.addSeaLight({ id, x, z, reach: r });
    };
    for (const f of FILM_LIST) {
      const s = f.id.startsWith('wonder-') ? slotOf(f.id.slice(7)) : null;
      if (s) {
        const [x0, , x1] = slotBox(s), heading = headingOf(384 - s.x, 384 - s.z);
        clear(s.x, s.z, (x1 - x0) / 2 + 80, `film:${f.id}`);
        films.begin(f.id, { x: s.x, z: s.z, heading, kind: 'frigate', look: 3 });
      } else if (f.id === 'ironclad') {
        clear(IRON.x, IRON.z, 60, 'film:iron');
        films.begin(f.id, { ...IRON, kind: 'frigate', look: 3 });
      } else if (f.id === 'raid') films.begin(f.id, { ...offPier(st.g.terrain.height, pierOf(st)), kind: 'cog', look: 3 });
      else films.begin(f.id, { x: at.x, z: at.z, heading: 0, kind: f.id === 'kraken' ? 'first' : 'cog', look: 3 });
    }
    st.look();
    return look;
  },
});
