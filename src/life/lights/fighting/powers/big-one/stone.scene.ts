// The Big One's prepared scene (order 08a): `?empire=new&ready=power-stone`. A chapter 4 town, stone claimed 6
// columns off her berth (the rules' `claimStone`, as Lighthouse 9 will claim its sealed cap), and two Big Ones held:
// one dropped 10 columns off the stone through the powers' drawer, which breaks nothing.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { homePier } from '@/life/lights/fighting/fleet/scenes';
import powers from '../powers.rules';

export default defineScene({
  id: 'power-stone',
  name: 'The Big One breaks stone',
  sees: 'Her town with stone claimed 6 columns off her berth (nothing is drawn for it yet) and a Big One held; one more was already dropped 10 columns off the stone and it still stands. A Big One dropped within 6 columns of it breaks it; lightning, the bomb, fog and the wave never do.',
  from: 'voyage',
  make(kit) {
    const pier = homePier(kit.st, kit.seed);
    kit.st.grant({ gold: 2500 }); // (the Stage's empire is made again: the drawer is asked, and the stone claimed, after it)
    const p = contentOf(kit.st.e, powers);
    if (!p) return kit.look;
    const stone = { x: pier.x + 6, z: pier.z };
    p.claimStone('scene-stone', stone);
    p.buyPower('big-one');
    p.usePower('big-one', { x: stone.x + 10, z: stone.z });
    p.buyPower('big-one');
    return { x: stone.x, z: stone.z, zoom: 2.4 };
  },
});
