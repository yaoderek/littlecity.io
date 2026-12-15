// A reef's way through (World card K1): `?empire=new&ready=place-reef-through`. Her first boat in the Greenwood
// reef's first way, a third of the way in, her bow along it, the rock close on either side, the helm taken.

import { defineScene, type SceneKit } from '@/app/ready/scene';
import { headingOf } from '@/empire/voyage/sailing';
import { placeOf, poseOf } from '@/world/big/places';
import { REGIONS } from '@/world/big/regions';
import { offPlace, placeIn } from '../place.scene';
import { waysOf } from './reef.place';

/** Her boat in the way, where its first bend is, her bow on to the next. Null: no reef. */
function inTheWay(kit: SceneKit): SceneKit['look'] | null {
  // Laid off it first: its water lit, the mist cleared, a near wonder counted as seen.
  if (!offPlace(kit, 'reef')) return null;
  const p = placeIn(kit, 'reef')!;
  const rp = REGIONS.find((r) => r.id === p.region)!.places.find((q) => q.id === p.id)!;
  const A = placeOf('reef', p.variant)!.across;
  const { turn, mirror } = poseOf(rp, kit.seed);
  const on = ([x, z]: readonly [number, number]): [number, number] => {
    let a = mirror ? A - x : x, b = z;
    for (let q = 0; q < turn; q++) [a, b] = [A - b, a];
    return [a + p.box[0], b + p.box[1]];
  };
  const way = waysOf(p.variant)[0]!;
  const [x, z] = on(way[1]!), [nx, nz] = on(way[2]!);
  const heading = headingOf(nx - x, nz - z);
  kit.st.field.look(Math.floor(x), Math.floor(z));
  kit.st.look();
  kit.state.voyage = { x, z, heading };
  return { x, z, zoom: 2.4, on: 'boat' };
}

export default defineScene({
  id: 'place-reef-through',
  name: 'A reef’s way through',
  sees: 'Her boat at the helm inside Otter Reef’s way through, by day: warm rock and foam close on both sides, the way bending on ahead.',
  from: 'voyage',
  make: (kit) => inTheWay(kit) ?? kit.look,
  up: (lc) => void lc.sea?.takeHelm(),
});
