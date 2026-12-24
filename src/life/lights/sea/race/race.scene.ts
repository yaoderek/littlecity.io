// `?empire=new&ready=race` (Sea 43): at the helm of a sloop by the start of the races off her Boatyard, the Heron beside her.
import { helmAt, layBoatyard, writtenBoats } from '@/app/ready/boatyard-kit';
import { defineScene } from '@/app/ready/scene';
import { key, keyX, keyZ } from '@/core/grid';
import { slipCells } from '@/empire/lights/sea/boatyard';
import { contentOf } from '@/empire/lights/shared/content';
import { headingOf } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { byDay } from '@/life/lights/ships/scenes/yard-kit';
import { layCourse, openBy } from './course';
import rules from './race.rules';

export default defineScene({
  id: 'race',
  name: 'Race the Heron',
  sees: 'By day, a sloop at the start buoy off the Boatyard, the Heron beside her under orange sails. E starts it: 3, 2, 1, then round the six striped buoys, the gold arrow over the next one, and back to the chequered flag. First home wins: 150 gold the first time, 300 the second (she sails harder), 600 the third.',
  from: 'voyage',
  make(kit) {
    const { st, look } = kit;
    const yard = layBoatyard(st, st.fire.x, st.fire.z, 1);
    if (!yard) return look;
    const [id] = writtenBoats(st, ['sloop']);
    // (The water as her voyage has it: the wrecks solid, and what is built.)
    const { solid } = solidOf(EMPIRE_SIZE, st.g.terrain.height, [], st.g.plan.finds.filter((f) => f.kind === 'wreck'));
    const mouth = slipCells(yard.house, yard.rot).at(-1)!, built = (x: number, z: number): boolean => st.b.world.blocks.has(key(Math.floor(x), 0, Math.floor(z)));
    const course = layCourse({ x: keyX(mouth) + 0.5, z: keyZ(mouth) + 0.5 }, openBy((x, z) => solid(x, z) || built(x, z)));
    if (id === undefined || !course) return look;
    for (const p of course) for (let i = -9; i <= 9; i += 3) for (let j = -9; j <= 9; j += 3) st.field.look(p.x + i, p.z + j);
    contentOf(st.e, rules)!.lay(yard.key, course);
    const a = course[0]!, b = course[1]!, d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d;
    // (The other side of the start from the Heron.)
    const x = a.x + uz * 3.6 - ux * 2, z = a.z - ux * 3.6 - uz * 2;
    helmAt(kit, id, { x, z, heading: headingOf(ux, uz) });
    st.look();
    return { x, z, zoom: 2.4, on: 'boat' };
  },
  up: (lc) => {
    byDay(lc);
    lc.sea?.takeHelm();
  },
});
