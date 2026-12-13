// The Red Fort's sea, by the rules: `?empire=new&ready=fleet-fort` (order 06a). Chapter 6: a galleon and three
// cogs out at sea, picked, 25 columns from five longships holding their water. One `Fire at her` after another
// wins in four fights of five (fleet.sizing.test.ts); three cogs alone lose.

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import longship from '../foes/longship/longship.rules';
import fleet from './fleet.rules';
import { abreast, FLEET_SCENE, homePier, oneSquadAboard, outward } from './scenes';

export default defineScene({
  id: 'fleet-fort',
  name: 'Fleet against five longships',
  sees: 'A galleon and three cogs out at sea, all picked, 25 columns from five longships holding their water. Click one longship, then the next: the galleon and the cogs beat them; three cogs alone would not.',
  from: 'fleet',
  make({ st, seed, look }) {
    // WRITTEN: the galleon, launched from the same yard (a quarter of an hour of gold).
    oneSquadAboard(st, (s) => {
      const ships = s.ships as { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null }[];
      const id = Math.max(0, ...ships.map((x) => x.id)) + 1;
      ships.push({ id, kind: 'galleon', state: 'idle', startedAt: 0, yard: ships[0]?.yard ?? '', route: null });
      s.nextShip = id + 1;
    });
    const home = homePier(st, seed);
    const out = 10;
    const h = outward(st, home.x, home.z, out - 2, out + FLEET_SCENE.fort + 4);
    if (h === null) return look;
    const [dx, dz] = directionOf(h);
    const f = contentOf(st.e, fleet);
    if (!f) return look;
    const mine = f.ships().filter((s) => s.kind !== 'first').sort((a, b) => (a.kind === 'galleon' ? -1 : b.kind === 'galleon' ? 1 : 0));
    const spots = abreast(st, home.x + dx * out, home.z + dz * out, h, mine.length, FLEET_SCENE.apart);
    mine.forEach((s, i) => spots[i] && f.lay(s.ship, spots[i]!.x, spots[i]!.z, h));
    f.drop();
    for (const s of mine) f.add(s.ship);
    const far = { x: home.x + dx * (out + FLEET_SCENE.fort), z: home.z + dz * (out + FLEET_SCENE.fort) };
    const at = abreast(st, far.x, far.z, h, 5, FLEET_SCENE.apart);
    contentOf(st.e, longship)?.lay('fort', at.map((p) => ({ ...p, heading: (h + 180) % 360 })), { x: far.x, z: far.z, r: 15 });
    return { ...look, x: home.x + dx * (out + FLEET_SCENE.fort / 2), z: home.z + dz * (out + FLEET_SCENE.fort / 2) };
  },
});
