// The Red Fort's sea, by the rules: `?empire=new&ready=fleet-fort` (order 06a; order 11: she leads). Chapter 6: her
// first boat out at sea at the helm, her gun fitted, a galleon and three cogs in her line astern, the water before
// them explored, five longships just out in the mist beyond (06c: they come out to her, and the fight is fought in
// the clear). Her ships fire by themselves, first at the one she fires at (fleet.sizing.test.ts: she wins four in five).

import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { directionOf } from '@/empire/voyage/sailing';
import longship from '../foes/longship/longship.rules';
import fleet from './fleet.rules';
import { inTheDay } from '../day';
import { abreast, astern, atTheHelm, FORT_SCENE, homePier, oneSquadAboard, outward } from './scenes';

export default defineScene({
  id: 'fleet-fort',
  name: 'Fleet against five longships',
  sees: 'At the helm of her first boat out at sea, a galleon and three cogs in her line astern, the water before them explored, five longships just out in the mist beyond. They come out to her: her ships follow her and fire by themselves, first at the one she fires at.',
  from: 'fleet',
  make(kit) {
    const { st, seed, look } = kit;
    inTheDay(kit.state);
    // WRITTEN: the galleon, launched from the same yard (a quarter of an hour of gold).
    oneSquadAboard(st, (s) => {
      const ships = s.ships as { id: number; kind: string; state: string; startedAt: number; yard: string; route: string | null }[];
      const id = Math.max(0, ...ships.map((x) => x.id)) + 1;
      ships.push({ id, kind: 'galleon', state: 'idle', startedAt: 0, yard: ships[0]?.yard ?? '', route: null });
      s.nextShip = id + 1;
    });
    const home = homePier(st, seed);
    const f = contentOf(st.e, fleet);
    if (!f) return look;
    const mine = f.ships().filter((s) => s.kind !== 'first').sort((a, b) => (a.kind === 'galleon' ? -1 : b.kind === 'galleon' ? 1 : 0));
    const out = 10, far = out + FORT_SCENE.fort;
    const h = outward(st, home.x, home.z, out - 2, far + 4);
    if (h === null) return look;
    const [dx, dz] = directionOf(h);
    const P = (k: number) => ({ x: home.x + dx * k, z: home.z + dz * k });
    // Her at the helm a little ahead, her ships in her line astern of her.
    const [me] = abreast(st, P(out + 2).x, P(out + 2).z, h, 1, 0);
    if (!me) return look;
    const spots = astern(st, me.x, me.z, h, mine.length, 6, 7); // (Fighting 12: 6 astern, from 4: as drawn, the galleon lay into her)
    atTheHelm(kit, me.x, me.z, h);
    const f2 = contentOf(st.e, fleet) ?? f;
    mine.forEach((s, i) => spots[i] && f2.lay(s.ship, spots[i]!.x, spots[i]!.z, h));
    // (Fighting 06c) The mist lifted over the water between: her look from the pier out to a column short of them,
    // so they lie just out in the mist and come out of it to her, and the fight is fought in the clear.
    for (let k = 0; k <= far - FORT_SCENE.edge - FORT_SCENE.seen; k++) st.field.look(Math.round(P(k).x), Math.round(P(k).z), FORT_SCENE.seen);
    st.look();
    const at = abreast(st, P(far).x, P(far).z, h, 5, FORT_SCENE.apart, (x, z) => !st.field.seen(Math.floor(x), Math.floor(z)));
    // Their home water: from behind them to `reach` past her ships, and (06c) wide enough to hold every one of them
    // and every ship of hers, for `abreast` lays them out sideways where the water allows, and a longship laid
    // outside her circle never leaves the shore she was laid on.
    const back = far + 6, front = out - FORT_SCENE.reach, mid = (back + front) / 2, c = P(mid);
    const r = Math.max((back - front) / 2, ...[...at, ...spots].map((p) => Math.hypot(p.x - c.x, p.z - c.z) + FORT_SCENE.reach));
    contentOf(st.e, longship)?.lay('fort', at.map((p) => ({ ...p, heading: (h + 180) % 360 })), { ...c, r });
    // The camera on her boat: the helm is taken as the page is up.
    return { ...look, x: me.x, z: me.z, zoom: 2.6, on: 'boat' };
  },
  up: (lc) => void lc.sea?.takeHelm(),
});
