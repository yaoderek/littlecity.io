// The wave's prepared scene (order 08a): `?empire=new&ready=power-wave`. The first boat out with her gun, the
// wreckers' sloop 6 columns ahead; a wave drawn through the sloop along her bow (bought and spent through the powers'
// drawer, the rules' own calls) has hit it once and carried it 8 columns on. A second wave held.
import { defineScene } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { lookAt, outWithSloop } from '../../guns/scenes';
import powers from '../powers.rules';

export default defineScene({
  id: 'power-wave',
  name: 'The wave',
  sees: 'The first boat out with her gun; the wreckers\' sloop, laid 6 columns ahead, has been caught by a wave drawn along her bow: one hit on it, carried 8 columns further off (never onto land). Take the helm and finish it. (The wave itself is not drawn yet.)',
  from: 'voyage',
  make(kit) {
    const out = outWithSloop(kit, [], { ahead: 6, turn: 180 });
    if (!out) return kit.look;
    kit.st.grant({ gold: 1000 }); // (the Stage's empire is made again: the drawer is asked after it)
    const p = contentOf(kit.st.e, powers);
    if (!p) return kit.look;
    p.buyPower('wave');
    p.usePower('wave', { ...out.at(4, 0), to: out.at(20, 0) });
    p.buyPower('wave');
    return lookAt(out, kit.look);
  },
});
